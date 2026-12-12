create schema ventry_intercom;
revoke all on schema ventry_intercom from public, anon, authenticated;
grant usage on schema ventry_intercom to authenticated, ventry_push_worker;

create table public.intercom_calls (
  id uuid primary key,
  community_id uuid not null references public.communities(id) on delete cascade,
  unit_id uuid not null,
  resident_id uuid not null,
  guard_membership_id uuid not null,
  resident_membership_id uuid not null,
  guard_user_id uuid not null,
  resident_user_id uuid not null,
  room_name text not null unique default ('ventry-' || gen_random_uuid()::text),
  status text not null default 'ringing' check (status in ('ringing','answered','rejected','missed','ended','failed')),
  created_at timestamptz not null default clock_timestamp(),
  ring_expires_at timestamptz not null,
  answered_at timestamptz,
  connected_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds >= 0),
  reason text,
  last_actor text check (last_actor in ('guard','resident')),
  guard_key bytea not null,
  resident_key bytea,
  push_event_id uuid,
  room_sid text,
  guard_sid text,
  resident_sid text,
  guard_media_at timestamptz,
  resident_media_at timestamptz,
  guard_present boolean not null default false,
  resident_present boolean not null default false,
  disconnect_at timestamptz,
  deadline_at timestamptz not null,
  cleanup_at timestamptz,
  cleanup_by timestamptz
);

create unique index intercom_guard_active on public.intercom_calls(guard_membership_id) where status in ('ringing','answered');
create unique index intercom_resident_active on public.intercom_calls(resident_membership_id) where status in ('ringing','answered');
create index intercom_deadlines on public.intercom_calls(deadline_at) where status in ('ringing','answered');
create index intercom_cleanup on public.intercom_calls(cleanup_at) where cleanup_at is not null;
create index intercom_retention on public.intercom_calls(ended_at) where ended_at is not null;
create index intercom_community on public.intercom_calls(community_id);

create table public.intercom_call_audit (
  id bigint generated always as identity primary key,
  call_id uuid not null references public.intercom_calls(id) on delete cascade,
  status text not null,
  occurred_at timestamptz not null,
  actor text,
  reason text,
  unique (call_id, status)
);

create table ventry_intercom.webhook_receipts (
  event_id text primary key,
  call_id uuid not null references public.intercom_calls(id) on delete cascade
);
create index intercom_webhook_call on ventry_intercom.webhook_receipts(call_id);

alter table public.intercom_calls enable row level security;
alter table public.intercom_call_audit enable row level security;
alter table ventry_intercom.webhook_receipts enable row level security;
revoke all on public.intercom_calls, public.intercom_call_audit from public, anon, authenticated;
grant select (id, community_id, unit_id, resident_id, guard_membership_id, resident_membership_id,
  status, created_at, ring_expires_at, answered_at, connected_at, ended_at, duration_seconds, reason)
  on public.intercom_calls to authenticated;
grant select on public.intercom_call_audit to authenticated;

create function ventry_intercom.participant(p_community uuid, p_unit uuid, p_resident uuid, p_guard uuid, p_recipient uuid,
  p_guard_user uuid, p_resident_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select m.role
  from public.community_memberships m
  join public.residents r on r.id = p_resident and r.community_id = p_community and r.unit_id = p_unit and r.is_active
  join public.units u on u.id = p_unit and u.community_id = p_community and u.is_active
  where m.community_id = p_community and m.auth_user_id = (select auth.uid()) and m.is_active
    and ((m.id = p_guard and m.role = 'guard' and m.auth_user_id = p_guard_user)
      or (m.id = p_recipient and m.role = 'resident' and m.auth_user_id = p_resident_user and m.resident_id = r.id))
  limit 1
$$;

create policy intercom_participant_read on public.intercom_calls for select to authenticated
using (ventry_intercom.participant(community_id, unit_id, resident_id, guard_membership_id, resident_membership_id,
  guard_user_id, resident_user_id) is not null);
create policy intercom_audit_read on public.intercom_call_audit for select to authenticated
using (exists (select 1 from public.intercom_calls c where c.id = call_id));

create function ventry_intercom.audit_transition() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status = old.status then return new; end if;
  insert into public.intercom_call_audit (call_id, status, occurred_at, actor, reason)
  values (new.id, new.status, coalesce(new.ended_at, new.answered_at, new.created_at), new.last_actor, new.reason);
  if new.status <> 'ringing' and new.push_event_id is not null then
    update ventry_push.deliveries set state = 'skipped', lease = null
    where event_id = new.push_event_id and state = 'pending';
  end if;
  if new.status = 'missed' then
    perform ventry_push.notify_call(new.community_id, m.auth_user_id, new.id, 'call_missed')
    from public.community_memberships m
    join public.residents r on r.id = new.resident_id and r.community_id = new.community_id
      and r.unit_id = new.unit_id and r.is_active
    where m.id = new.resident_membership_id and m.community_id = new.community_id
      and m.role = 'resident' and m.resident_id = new.resident_id and m.is_active and m.auth_user_id = new.resident_user_id;
  end if;
  return new;
end $$;
create trigger intercom_status_audit after insert or update of status on public.intercom_calls
for each row execute function ventry_intercom.audit_transition();

create function ventry_intercom.finish(p_id uuid, p_status text, p_reason text, p_actor text, p_at timestamptz)
returns public.intercom_calls language sql set search_path = '' as $$
  update public.intercom_calls c set status = p_status, reason = p_reason, last_actor = p_actor,
    ended_at = greatest(c.created_at, p_at),
    duration_seconds = case when c.connected_at is not null then
      greatest(0, floor(extract(epoch from (least(p_at, coalesce(c.disconnect_at, p_at)) - c.connected_at))))::integer
      else 0 end,
    cleanup_at = case when c.status = 'answered' then clock_timestamp() end,
    cleanup_by = case when c.status = 'answered' then clock_timestamp() + interval '12 minutes' end,
    guard_key = '\x'::bytea, resident_key = null
  where c.id = p_id
  returning c.*
$$;

create function ventry_intercom.binding_active(p_call public.intercom_calls)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.residents r
    join public.units u on u.id = r.unit_id and u.id = p_call.unit_id and u.community_id = r.community_id and u.is_active
    join public.community_memberships m on m.id = p_call.resident_membership_id and m.community_id = r.community_id
      and m.auth_user_id = p_call.resident_user_id and m.resident_id = r.id and m.role = 'resident' and m.is_active
    join public.community_memberships g on g.id = p_call.guard_membership_id and g.community_id = r.community_id
      and g.auth_user_id = p_call.guard_user_id and g.role = 'guard' and g.is_active
    join auth.users ra on ra.id = m.auth_user_id
    join auth.users ga on ga.id = g.auth_user_id
    where r.id = p_call.resident_id and r.community_id = p_call.community_id and r.is_active
  )
$$;

-- Callers take a row lock before evaluating the deadline.
create function ventry_intercom.expire(p_call public.intercom_calls, p_at timestamptz default clock_timestamp())
returns public.intercom_calls language plpgsql set search_path = '' as $$
begin
  if p_call.status not in ('ringing','answered') then return p_call; end if;
  if not ventry_intercom.binding_active(p_call) then
    return ventry_intercom.finish(p_call.id, 'failed', 'participant_unavailable', null, p_at);
  end if;
  if p_call.deadline_at > p_at then return p_call; end if;
  if p_call.status = 'ringing' then
    return ventry_intercom.finish(p_call.id, 'missed', 'timeout', null, p_call.ring_expires_at);
  elsif p_call.connected_at is null then
    return ventry_intercom.finish(p_call.id, 'failed', 'connection_timeout', null, p_call.deadline_at);
  elsif p_call.disconnect_at is not null then
    return ventry_intercom.finish(p_call.id, 'ended', 'connection_lost', null, p_call.disconnect_at);
  end if;
  return ventry_intercom.finish(p_call.id, 'ended', 'time_limit', null, p_call.deadline_at);
end $$;

create function ventry_intercom.recipients(p_community uuid)
returns table (id uuid, full_name text, identifier text, building text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.full_name, u.identifier, u.building
  from public.residents r
  join public.units u on u.id = r.unit_id and u.community_id = r.community_id and u.is_active
  join public.community_memberships m on m.community_id = r.community_id and m.resident_id = r.id
    and m.is_active and m.role = 'resident'
  join auth.users a on a.id = m.auth_user_id
  where r.community_id = p_community and r.is_active
    and public.has_active_community_role(p_community, array['guard'])
  order by r.full_name, r.id
$$;
create function public.intercom_recipients(p_community uuid)
returns table (id uuid, full_name text, identifier text, building text)
language sql stable set search_path = '' as $$
  select * from ventry_intercom.recipients(p_community)
$$;

create function ventry_intercom.call_view(p_call public.intercom_calls, p_key bytea) returns jsonb
language sql set search_path = '' as $$
  select jsonb_build_object(
    'id', p_call.id, 'status', p_call.status, 'communityName', c.name,
    'residentName', r.full_name, 'unit', concat_ws(' · ', u.building, u.identifier),
    'remainingMs', greatest(0, ceil(extract(epoch from (p_call.ring_expires_at - clock_timestamp())) * 1000)),
    'connectedAt', p_call.connected_at, 'durationSeconds', p_call.duration_seconds,
    'reason', p_call.reason,
    'canJoin', p_call.status = 'answered' and p_key is not null and p_key =
      case when m.role = 'guard' then p_call.guard_key else p_call.resident_key end
  )
  from public.communities c
  join public.residents r on r.id = p_call.resident_id and r.community_id = c.id
  join public.units u on u.id = p_call.unit_id and u.community_id = c.id
  join public.community_memberships m on m.community_id = c.id and m.auth_user_id = auth.uid()
    and m.id in (p_call.guard_membership_id, p_call.resident_membership_id)
  where c.id = p_call.community_id
$$;

create function ventry_intercom.call(p_community uuid, p_id uuid, p_action text, p_resident uuid, p_key uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_call public.intercom_calls;
  v_me public.community_memberships;
  v_recipient public.community_memberships;
  v_unit uuid;
  v_side text;
  v_at timestamptz;
  v_key bytea := sha256(convert_to(p_key::text, 'UTF8'));
begin
  select * into v_me from public.community_memberships
  where community_id = p_community and auth_user_id = auth.uid() and is_active and role in ('guard','resident')
  order by id limit 1;
  if not found then raise exception 'membership unavailable' using errcode = '42501'; end if;

  if p_action = 'create' then
    if v_me.role <> 'guard' or p_key is null or p_id is null then
      raise exception 'caller unavailable' using errcode = '42501';
    end if;
    select m.* into v_recipient from public.community_memberships m
    join auth.users a on a.id = m.auth_user_id
    where m.community_id = p_community and m.resident_id = p_resident and m.is_active and m.role = 'resident';
    select r.unit_id into v_unit from public.residents r
    join public.units u on u.id = r.unit_id and u.community_id = r.community_id and u.is_active
    where r.id = p_resident and r.community_id = p_community and r.is_active;
    if v_recipient.id is null or v_unit is null then raise exception 'recipient unavailable' using errcode = '42501'; end if;

    perform pg_advisory_xact_lock(hashtextextended(v_me.id::text, 116));
    perform pg_advisory_xact_lock(hashtextextended(v_recipient.id::text, 117));
    select * into v_call from public.intercom_calls where id = p_id for update;
    if found then
      if v_call.guard_membership_id <> v_me.id or v_call.resident_id <> p_resident
        or v_call.community_id <> p_community or v_call.unit_id <> v_unit then
        raise exception 'call unavailable' using errcode = '42501';
      end if;
      v_call := ventry_intercom.expire(v_call);
      return jsonb_build_object('call', ventry_intercom.call_view(v_call, v_key), 'pushEventId', v_call.push_event_id);
    end if;

    for v_call in select * from public.intercom_calls
      where (guard_membership_id = v_me.id or resident_membership_id = v_recipient.id)
        and status in ('ringing','answered')
      order by id for update
    loop
      v_call := ventry_intercom.expire(v_call);
      if v_call.status in ('ringing','answered') then
        return jsonb_build_object('conflict', 'busy');
      end if;
    end loop;

    v_at := clock_timestamp();
    if (select count(*) from public.intercom_calls
      where guard_membership_id = v_me.id and created_at > v_at - interval '1 minute') >= 6 then
      return jsonb_build_object('conflict', 'rate');
    end if;
    insert into public.intercom_calls (id, community_id, unit_id, resident_id, guard_membership_id,
      resident_membership_id, guard_user_id, resident_user_id, guard_key, created_at, ring_expires_at, deadline_at, last_actor)
    values (p_id, p_community, v_unit, p_resident, v_me.id, v_recipient.id, v_me.auth_user_id, v_recipient.auth_user_id, v_key,
      v_at, v_at + interval '30 seconds', v_at + interval '30 seconds', 'guard')
    returning * into v_call;
    update public.intercom_calls set push_event_id =
      ventry_push.notify_call(p_community, v_recipient.auth_user_id, p_id, 'call_incoming')
    where id = p_id returning * into v_call;
    return jsonb_build_object('call', ventry_intercom.call_view(v_call, v_key), 'pushEventId', v_call.push_event_id);
  end if;

  if p_action = 'read' and p_id is null then
    select id into p_id from public.intercom_calls
    where community_id = p_community and status in ('ringing','answered')
      and (guard_membership_id = v_me.id or resident_membership_id = v_me.id)
    limit 1;
    if not found then return null; end if;
  end if;
  select * into v_call from public.intercom_calls where id = p_id and community_id = p_community for update;
  if found then
    v_side := ventry_intercom.participant(v_call.community_id, v_call.unit_id, v_call.resident_id,
      v_call.guard_membership_id, v_call.resident_membership_id, v_call.guard_user_id, v_call.resident_user_id);
  end if;
  if v_side is null then
    if p_action = 'read' then return null; end if;
    raise exception 'call unavailable' using errcode = '42501';
  end if;

  v_at := clock_timestamp();
  v_call := ventry_intercom.expire(v_call, v_at);
  case p_action
    when 'read' then null;
    when 'answer' then
      if v_side <> 'resident' or v_key is null then raise exception 'resident required' using errcode = '42501'; end if;
      if v_call.status = 'ringing' then
        update public.intercom_calls set status = 'answered', last_actor = v_side, resident_key = v_key,
          answered_at = v_at, deadline_at = v_at + interval '45 seconds'
        where id = p_id returning * into v_call;
      elsif v_call.status <> 'answered' or v_call.resident_key is distinct from v_key then
        return jsonb_build_object('conflict', 'answered', 'call', ventry_intercom.call_view(v_call, v_key));
      end if;
    when 'reject' then
      if v_side <> 'resident' then raise exception 'resident required' using errcode = '42501'; end if;
      if v_call.status = 'ringing' then
        v_call := ventry_intercom.finish(p_id, 'rejected', 'rejected', v_side, v_at);
      end if;
    when 'end' then
      if v_call.status = 'ringing' and v_side = 'guard' then
        v_call := ventry_intercom.finish(p_id, 'ended', 'cancelled', v_side, v_at);
      elsif v_call.status = 'answered' and v_key is not null and v_key =
        (case when v_side = 'guard' then v_call.guard_key else v_call.resident_key end) then
        v_call := ventry_intercom.finish(p_id, 'ended', 'hangup', v_side, v_at);
      end if;
    when 'token' then
      if v_call.status = 'answered' and v_key is not null and v_key =
        (case when v_side = 'guard' then v_call.guard_key else v_call.resident_key end) then
        return jsonb_build_object('room', v_call.room_name, 'identity', v_side);
      end if;
      return jsonb_build_object('conflict', 'token');
    else raise exception 'invalid call action' using errcode = '22023';
  end case;
  return jsonb_build_object('call', ventry_intercom.call_view(v_call, v_key));
end $$;

create function public.intercom_call(p_community uuid, p_id uuid, p_action text, p_resident uuid, p_key uuid)
returns jsonb language sql set search_path = '' as $$
  select ventry_intercom.call(p_community, p_id, p_action, p_resident, p_key)
$$;

create function ventry_intercom.webhook(p_event_id text, p_event text, p_room text, p_room_sid text,
  p_actor text, p_sid text, p_at timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_call public.intercom_calls;
  v_at timestamptz;
  v_present boolean := p_event = 'participant_joined';
  v_closed boolean;
begin
  select * into v_call from public.intercom_calls where room_name = p_room for update;
  if not found or v_call.answered_at is null then return false; end if;
  v_closed := v_call.status <> 'answered';
  if v_closed and p_event = 'room_finished' then return false; end if;
  -- A stale token may recreate a closed room. Older, delayed events can still finalize its duration.
  if v_closed and (p_at > v_call.ended_at or v_call.room_sid is not null and v_call.room_sid <> p_room_sid) then
    return v_present;
  end if;
  if p_room_sid is null or p_at is null or p_at < date_trunc('second', v_call.answered_at)
    or v_call.room_sid is not null and v_call.room_sid <> p_room_sid then return false; end if;
  insert into ventry_intercom.webhook_receipts (event_id, call_id) values (p_event_id, v_call.id) on conflict do nothing;
  if not found then return false; end if;

  v_at := greatest(v_call.answered_at, least(p_at, clock_timestamp()));
  if p_event = 'room_finished' then
    if v_call.room_sid is null or v_at < greatest(v_call.guard_media_at, v_call.resident_media_at) then return false; end if;
    perform ventry_intercom.finish(v_call.id,
      case when v_call.connected_at is null then 'failed' else 'ended' end, 'room_closed', null, v_at);
    return true;
  end if;
  if p_event not in ('participant_joined','participant_left') or p_sid is null then return false; end if;

  if p_actor = 'guard' and (v_call.guard_media_at is null or v_at >= v_call.guard_media_at)
    and (v_present or v_call.guard_sid is null or v_call.guard_sid = p_sid)
    and not (v_present and not v_call.guard_present and p_sid = coalesce(v_call.guard_sid, '')) then
    v_call.guard_sid := p_sid;
    v_call.guard_present := v_present;
    v_call.guard_media_at := v_at;
  elsif p_actor = 'resident' and (v_call.resident_media_at is null or v_at >= v_call.resident_media_at)
    and (v_present or v_call.resident_sid is null or v_call.resident_sid = p_sid)
    and not (v_present and not v_call.resident_present and p_sid = coalesce(v_call.resident_sid, '')) then
    v_call.resident_sid := p_sid;
    v_call.resident_present := v_present;
    v_call.resident_media_at := v_at;
  else return false;
  end if;

  if not v_closed and v_at > v_call.deadline_at then
    v_call := ventry_intercom.expire(v_call);
    return v_call.status <> 'answered';
  end if;

  if v_call.guard_present and v_call.resident_present then
    v_call.connected_at := coalesce(v_call.connected_at, greatest(v_call.guard_media_at, v_call.resident_media_at));
    v_call.disconnect_at := null;
    v_call.deadline_at := v_call.answered_at + interval '30 minutes';
  elsif v_call.connected_at is not null then
    v_call.disconnect_at := least(v_call.disconnect_at, v_at);
    v_call.deadline_at := least(v_call.answered_at + interval '30 minutes', v_call.disconnect_at + interval '20 seconds');
  end if;
  update public.intercom_calls set room_sid = p_room_sid,
    guard_sid = v_call.guard_sid, resident_sid = v_call.resident_sid,
    guard_media_at = v_call.guard_media_at, resident_media_at = v_call.resident_media_at,
    guard_present = v_call.guard_present, resident_present = v_call.resident_present,
    connected_at = v_call.connected_at, disconnect_at = v_call.disconnect_at, deadline_at = v_call.deadline_at,
    duration_seconds = case when v_closed and v_call.connected_at is not null then
      greatest(0, floor(extract(epoch from (least(v_call.ended_at, v_call.disconnect_at) - v_call.connected_at))))::integer
      else v_call.duration_seconds end
  where id = v_call.id;
  return v_closed and v_present;
end $$;

create function ventry_intercom.maintenance()
returns table (room text, lease_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare v_call public.intercom_calls;
begin
  for v_call in select * from public.intercom_calls
    where status in ('ringing','answered') and (deadline_at <= now() or not ventry_intercom.binding_active(intercom_calls))
    order by deadline_at limit 50 for update skip locked
  loop
    perform ventry_intercom.expire(v_call);
  end loop;
  delete from public.intercom_calls c where c.ended_at < now() - interval '90 days';
  return query
    with pending as (
      select id from public.intercom_calls where cleanup_at <= now()
      order by cleanup_at limit 10 for update skip locked
    )
    update public.intercom_calls c set cleanup_at = now() + interval '30 seconds'
    from pending p where c.id = p.id returning c.room_name, c.cleanup_at;
end $$;

create function ventry_intercom.cleaned(p_room text, p_lease timestamptz)
returns void language sql security definer set search_path = '' as $$
  -- LiveKit can refresh a connected participant's token for ten minutes.
  update public.intercom_calls set
    cleanup_at = case when cleanup_by <= now() then null else cleanup_by end
  where room_name = p_room and cleanup_at = p_lease
$$;

revoke all on all functions in schema ventry_intercom from public, anon, authenticated;
grant execute on function ventry_intercom.participant(uuid, uuid, uuid, uuid, uuid, uuid, uuid),
  ventry_intercom.recipients(uuid), ventry_intercom.call(uuid, uuid, text, uuid, uuid) to authenticated;
grant execute on function ventry_intercom.webhook(text, text, text, text, text, text, timestamptz),
  ventry_intercom.maintenance(), ventry_intercom.cleaned(text, timestamptz) to ventry_push_worker;
revoke all on function public.intercom_recipients(uuid), public.intercom_call(uuid, uuid, text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.intercom_recipients(uuid), public.intercom_call(uuid, uuid, text, uuid, uuid) to authenticated;
