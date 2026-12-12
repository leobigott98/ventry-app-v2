alter table public.push_preferences
  drop constraint push_preferences_kind_check,
  add constraint push_preferences_kind_check check (kind in (
    'visit_waiting', 'entry_registered', 'credential_rejected', 'call_incoming', 'call_missed', 'visit_approved', 'visit_declined'
  ));

alter table public.notification_events
  drop constraint notification_events_kind_check,
  add constraint notification_events_kind_check check (kind in (
    'visit_waiting', 'entry_registered', 'credential_rejected', 'call_incoming', 'call_missed', 'test', 'visit_approved', 'visit_declined'
  ));

alter policy notification_events_own on public.notification_events using (
  auth_user_id = (select auth.uid()) and public.has_active_community_role(community_id)
  and (resident_id is null or resident_id = public.current_community_resident_id(community_id))
  and (kind not in ('visit_approved', 'visit_declined') or public.has_active_community_role(community_id, array['admin', 'guard']))
);

create or replace function public.set_push_preference(p_community uuid, p_kind text, p_enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_active_community_role(p_community)
    or (p_kind in ('visit_approved', 'visit_declined')
        and not public.has_active_community_role(p_community, array['admin', 'guard'])) then
    raise exception 'active membership with permission required' using errcode = '42501';
  end if;
  insert into public.push_preferences (community_id, auth_user_id, kind, enabled)
  values (p_community, auth.uid(), p_kind, p_enabled)
  on conflict (community_id, auth_user_id, kind) do update set enabled = excluded.enabled;
end $$;

create function ventry_push.notify_visit_response() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform ventry_push.enqueue(new.community_id, m.auth_user_id, null,
    case new.status when 'approved' then 'visit_approved' else 'visit_declined' end,
    new.id::text, new.id, 'confirmation')
  from public.community_memberships m
  where m.community_id = new.community_id and m.auth_user_id = new.requested_by
    and m.is_active and m.role in ('admin', 'guard');
  return new;
end $$;

revoke all on function ventry_push.notify_visit_response() from public, anon, authenticated;

create trigger push_visit_response after update of status on public.visit_confirmations
for each row when (old.status = 'pending' and new.status in ('approved', 'declined'))
execute function ventry_push.notify_visit_response();

create or replace function ventry_push.claim_deliveries(p_vapid_key text, p_event uuid)
returns table (delivery_id uuid, lease_id uuid, event_id uuid, kind text, target_id uuid, ttl integer,
  endpoint text, p256dh text, auth_secret text)
language sql security definer set search_path = '' as $$
  with eligible as (
    select d.id, extract(epoch from (expiry.at - now()))::integer as ttl
    from ventry_push.deliveries d join public.notification_events e on e.id = d.event_id
    join public.push_subscriptions s on s.id = d.subscription_id
    cross join lateral (select e.created_at + case
      when e.kind = 'call_incoming' then interval '30 seconds'
      when e.kind in ('visit_waiting', 'visit_approved', 'visit_declined') then interval '15 minutes'
      else interval '1 hour' end as at) expiry
    where d.state = 'pending' and d.attempts < 5 and d.next_attempt_at <= now()
      and (p_event is null or e.id = p_event) and s.state = 'active' and s.updated_at = d.subscription_version
      and s.vapid_key = p_vapid_key and (s.expires_at is null or s.expires_at > now())
      and exists (select 1 from public.community_memberships m
        where m.community_id = e.community_id and m.auth_user_id = e.auth_user_id and m.is_active
          and (case when m.role = 'resident' then m.resident_id end) is not distinct from e.resident_id
          and (e.kind not in ('visit_approved', 'visit_declined') or m.role in ('admin', 'guard'))
          and (e.resident_id is null or exists (select 1 from public.residents r where r.id = e.resident_id and r.is_active)))
      and coalesce((select p.enabled from public.push_preferences p
        where p.community_id = e.community_id and p.auth_user_id = e.auth_user_id and p.kind = e.kind), true)
      and (e.kind <> 'visit_waiting' or exists (select 1 from public.visit_confirmations v
        where v.id = e.target_id and v.status = 'pending' and v.expires_at > now()))
      and expiry.at > now()
    order by case when e.kind = 'call_incoming' then 0 else 1 end, d.next_attempt_at
    limit 20 for update of d skip locked
  ), claimed as (
    update ventry_push.deliveries d set attempts = attempts + 1, lease = gen_random_uuid(), next_attempt_at = now() + interval '45 seconds'
    from eligible q where d.id = q.id returning d.*, q.ttl
  )
  select d.id, d.lease, e.id, e.kind, e.target_id, greatest(1, d.ttl), s.endpoint, s.p256dh, s.auth_secret
  from claimed d join public.notification_events e on e.id = d.event_id
  join public.push_subscriptions s on s.id = d.subscription_id;
$$;
