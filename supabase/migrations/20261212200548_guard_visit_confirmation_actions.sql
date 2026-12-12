alter table public.visit_confirmations add column handled_at timestamptz;

create function public.handle_visit_confirmation(
  p_community uuid, p_id uuid, p_action text, p_access_type text, p_notes text
) returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  v_visit public.visit_confirmations;
  v_resident public.residents;
  v_entry_id uuid;
  v_email text := lower(auth.jwt() ->> 'email');
  v_notes text := nullif(btrim(p_notes), '');
  v_handled_at timestamptz;
begin
  if auth.uid() is null or coalesce(v_email, '') = ''
    or not public.has_active_community_role(p_community, array['admin', 'guard']) then
    raise exception 'guard membership required' using errcode = '42501';
  end if;
  if p_action is null or p_action not in ('entry', 'rejection')
    or p_access_type is null or p_access_type not in ('visitor', 'delivery', 'service_provider', 'frequent_visitor')
    or length(v_notes) > 500 then
    raise exception 'invalid visit action' using errcode = '22023';
  end if;

  select * into v_visit from public.visit_confirmations
  where community_id = p_community and id = p_id and requested_by = auth.uid()
  for update;
  if not found then raise exception 'confirmation unavailable' using errcode = '42501'; end if;

  if v_visit.status is distinct from (case when p_action = 'entry' then 'approved' else 'declined' end) then
    raise exception 'resident decision does not permit this action' using errcode = '55000';
  end if;
  if v_visit.handled_at is not null then return v_visit.handled_at; end if;

  select * into v_resident from public.residents where id = v_visit.resident_id and community_id = p_community;
  v_handled_at := clock_timestamp();
  if p_action = 'entry' then
    if v_visit.expires_at <= v_handled_at
      or v_resident.is_active is distinct from true then
      raise exception 'approval expired or resident inactive' using errcode = '55000';
    end if;
    insert into public.visitor_entries (
      community_id, resident_id, unit_id, visitor_name, access_type, registration_source, notes, created_by_email
    ) values (
      p_community, v_visit.resident_id, v_resident.unit_id, v_visit.visitor_name, p_access_type, 'unannounced', v_notes, v_email
    ) returning id into v_entry_id;
  end if;

  insert into public.access_events (
    community_id, visitor_entry_id, resident_id, unit_id, visitor_name, access_type,
    access_event_type, event_status, event_direction, event_source, event_label, notes, details, created_by_email
  ) values (
    p_community, v_entry_id, v_visit.resident_id, v_resident.unit_id, v_visit.visitor_name, p_access_type,
    case when p_action = 'entry' then 'unannounced_registered' else 'validation_failed' end,
    case when p_action = 'entry' then 'entered' else 'rejected' end,
    case when p_action = 'entry' then 'entry' else 'validation' end,
    'unannounced', case when p_action = 'entry' then 'Entrada sin invitación aprobada' else 'Visita sin invitación rechazada' end,
    v_notes, jsonb_build_object('visitConfirmationId', v_visit.id, 'residentDecision', v_visit.status), v_email
  );

  update public.visit_confirmations set handled_at = v_handled_at where id = v_visit.id;
  return v_handled_at;
end $$;

revoke all on function public.handle_visit_confirmation(uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.handle_visit_confirmation(uuid, uuid, text, text, text) to authenticated;
