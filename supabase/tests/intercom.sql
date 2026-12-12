-- Run on a disposable database containing the migrations. Fixtures roll back.
begin;

create function pg_temp.intercom_id(p int) returns uuid language sql immutable as $$
  select ('e5000000-0000-4000-8000-' || lpad(p::text, 12, '0'))::uuid
$$;

create function pg_temp.intercom_actor(p int) returns text language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.intercom_id(p), 'role', 'authenticated')::text, true)
$$;

create function pg_temp.intercom_call(p_call int, p_action text, p_key int default null, p_resident int default null)
returns jsonb language sql as $$
  select public.intercom_call(pg_temp.intercom_id(1), pg_temp.intercom_id(p_call), p_action,
    pg_temp.intercom_id(p_resident), pg_temp.intercom_id(p_key))
$$;

insert into auth.users (id, email)
select pg_temp.intercom_id(n), 'intercom-' || n || '@example.com' from generate_series(11, 15) n;
insert into public.communities (id, name, address, location_label, planned_unit_count, access_policy_mode,
  gate_operation_mode, admin_contact_name, admin_contact_phone, created_by_email)
select pg_temp.intercom_id(n), 'Test ' || n, 'Test', 'Test', 2, 'invitation_only',
  '24_7_guarded', 'Admin Test', '+58000', 'intercom-admin@example.com' from generate_series(1, 2) n;
insert into public.units (id, community_id, identifier)
values (pg_temp.intercom_id(21), pg_temp.intercom_id(1), '4-A'),
  (pg_temp.intercom_id(22), pg_temp.intercom_id(1), '4-B'),
  (pg_temp.intercom_id(23), pg_temp.intercom_id(2), '4-C');
insert into public.residents (id, community_id, unit_id, full_name, phone)
values (pg_temp.intercom_id(31), pg_temp.intercom_id(1), pg_temp.intercom_id(21), 'Resident A', '+58001'),
  (pg_temp.intercom_id(32), pg_temp.intercom_id(1), pg_temp.intercom_id(22), 'Neighbor', '+58002'),
  (pg_temp.intercom_id(33), pg_temp.intercom_id(2), pg_temp.intercom_id(23), 'Other community', '+58003'),
  (pg_temp.intercom_id(34), pg_temp.intercom_id(1), pg_temp.intercom_id(21), 'Without account', '+58004');
insert into public.community_memberships (id, community_id, resident_id, auth_user_id, email, full_name, role)
select pg_temp.intercom_id(n), pg_temp.intercom_id(c), pg_temp.intercom_id(r), pg_temp.intercom_id(a),
  'intercom-' || a || '@example.com', 'Test ' || n, role
from (values (41,1,null,11,'guard'), (42,1,31,12,'resident'), (43,1,32,13,'resident'),
  (44,2,33,14,'resident'), (45,1,null,15,'admin')) m(n,c,r,a,role);

set local role authenticated;
select pg_temp.intercom_actor(11);
do $$
declare result jsonb;
begin
  if (select count(*) from public.intercom_recipients(pg_temp.intercom_id(1))) <> 2
    or exists (select 1 from public.intercom_recipients(pg_temp.intercom_id(2))) then
    raise exception 'recipient directory crossed a community or included a resident without Auth';
  end if;
  begin
    perform pg_temp.intercom_call(51, 'create', 61, 33);
    raise exception 'guard called a resident in another community';
  exception when insufficient_privilege then null;
  end;
  result := pg_temp.intercom_call(51, 'create', 61, 31);
  if result #>> '{call,status}' is distinct from 'ringing' or result ->> 'pushEventId' is null
    or pg_temp.intercom_call(51, 'create', 61, 31) ->> 'pushEventId' is distinct from result ->> 'pushEventId' then
    raise exception 'call was not persisted and enqueued idempotently';
  end if;
  if pg_temp.intercom_call(52, 'create', 62, 31) ->> 'conflict' is distinct from 'busy'
    or pg_temp.intercom_call(51, 'token', 61) ->> 'room' is not null then
    raise exception 'parallel ringing call or premature token';
  end if;
  begin
    perform pg_temp.intercom_call(51, 'answer', 61);
    raise exception 'guard answered the call';
  exception when insufficient_privilege then null;
  end;
end $$;

select pg_temp.intercom_actor(13);
do $$
begin
  if exists (select id from public.intercom_calls) or exists (select 1 from public.intercom_call_audit)
    or pg_temp.intercom_call(51, 'read') is not null then raise exception 'neighbor can read call'; end if;
  begin
    perform pg_temp.intercom_call(51, 'token', 61);
    raise exception 'neighbor accessed a token for another unit';
  exception when insufficient_privilege then null;
  end;
end $$;

select pg_temp.intercom_actor(14);
do $$
begin
  if exists (select id from public.intercom_calls) or exists (select 1 from public.intercom_call_audit) then
    raise exception 'cross-community call leak';
  end if;
  begin
    perform public.intercom_call(pg_temp.intercom_id(2), pg_temp.intercom_id(51), 'token', null, pg_temp.intercom_id(61));
    raise exception 'cross-community token';
  exception when insufficient_privilege then null;
  end;
end $$;

select pg_temp.intercom_actor(15);
do $$
begin
  if exists (select id from public.intercom_calls) or exists (select 1 from public.intercom_recipients(pg_temp.intercom_id(1))) then
    raise exception 'admin obtained participant permissions';
  end if;
end $$;

select pg_temp.intercom_actor(12);
do $$
begin
  if (select count(id) from public.intercom_calls) <> 1
    or pg_temp.intercom_call(51, 'answer', 63) #>> '{call,status}' is distinct from 'answered'
    or pg_temp.intercom_call(51, 'answer', 64) ->> 'conflict' is distinct from 'answered'
    or pg_temp.intercom_call(51, 'token', 64) ->> 'conflict' is distinct from 'token'
    or pg_temp.intercom_call(51, 'token', 63) ->> 'identity' is distinct from 'resident'
    or pg_temp.intercom_call(51, 'end', 64) #>> '{call,status}' is distinct from 'answered' then
    raise exception 'a second tab changed the accepted call or obtained its token';
  end if;
  begin
    perform room_name from public.intercom_calls;
    raise exception 'RLS read exposed room names';
  exception when insufficient_privilege then null;
  end;
  begin
    perform ventry_intercom.maintenance();
    raise exception 'authenticated client used worker operations';
  exception when insufficient_privilege then null;
  end;
end $$;
select pg_temp.intercom_actor(11);
do $$
begin
  if pg_temp.intercom_call(51, 'token', 61) ->> 'identity' is distinct from 'guard' then
    raise exception 'guard cannot join the accepted call';
  end if;
end $$;

reset role;
-- Supply deterministic provider times without sleeping and verify replay and reconnect.
update public.intercom_calls set created_at = clock_timestamp() - interval '35 seconds',
  answered_at = clock_timestamp() - interval '30 seconds', deadline_at = clock_timestamp() + interval '15 seconds'
where id = pg_temp.intercom_id(51);
do $$
declare
  c public.intercom_calls;
  t timestamptz := clock_timestamp();
begin
  select * into c from public.intercom_calls where id = pg_temp.intercom_id(51);
  perform ventry_intercom.webhook('join-g', 'participant_joined', c.room_name, 'RM_test', 'guard', 'PG_1', t - interval '28 seconds');
  perform ventry_intercom.webhook('join-r', 'participant_joined', c.room_name, 'RM_test', 'resident', 'PR_1', t - interval '26 seconds');
  perform ventry_intercom.webhook('leave-r', 'participant_left', c.room_name, 'RM_test', 'resident', 'PR_1', t - interval '19 seconds');
  perform ventry_intercom.webhook('rejoin-r', 'participant_joined', c.room_name, 'RM_test', 'resident', 'PR_2', t - interval '10 seconds');
  perform ventry_intercom.webhook('leave-r', 'participant_left', c.room_name, 'RM_test', 'resident', 'PR_1', t - interval '19 seconds');
  perform ventry_intercom.webhook('late-leave', 'participant_left', c.room_name, 'RM_test', 'resident', 'PR_1', t - interval '2 seconds');
  select * into c from public.intercom_calls where id = c.id;
  if c.status <> 'answered' or c.connected_at is distinct from t - interval '26 seconds'
    or c.disconnect_at is not null or not c.resident_present then raise exception 'reconnect or replay corrupted call'; end if;
  perform ventry_intercom.webhook('leave-g', 'participant_left', c.room_name, 'RM_test', 'guard', 'PG_1', t - interval '5 seconds');
  if (select status from public.intercom_calls where id = c.id) <> 'answered' then
    raise exception 'brief connection loss ended the call';
  end if;
  perform ventry_intercom.webhook('room-end', 'room_finished', c.room_name, 'RM_test', null, null, t);
  if (select status from public.intercom_calls where id = c.id) <> 'ended'
    or (select duration_seconds from public.intercom_calls where id = c.id) <> 21 then
    raise exception 'room finish did not reconcile duration';
  end if;
end $$;

set local role authenticated;
select pg_temp.intercom_actor(11);
select pg_temp.intercom_call(52, 'create', 62, 31);
select pg_temp.intercom_actor(12);
do $$
begin
  if pg_temp.intercom_call(52, 'reject') #>> '{call,status}' is distinct from 'rejected'
    or pg_temp.intercom_call(52, 'answer', 63) ->> 'conflict' is distinct from 'answered' then
    raise exception 'rejected call could be answered';
  end if;
end $$;
select pg_temp.intercom_actor(11);
select pg_temp.intercom_call(53, 'create', 61, 31);
do $$
begin
  if pg_temp.intercom_call(53, 'end', 61) #>> '{call,reason}' is distinct from 'cancelled' then
    raise exception 'guard cancellation was not persisted';
  end if;
end $$;
select pg_temp.intercom_call(54, 'create', 61, 31);
reset role;
update public.intercom_calls set deadline_at = now() - interval '1 second',
  ring_expires_at = now() - interval '1 second', created_at = now() - interval '31 seconds'
where id = pg_temp.intercom_id(54);

set local role ventry_push_worker;
select count(*) from ventry_intercom.maintenance();
reset role;
do $$
begin
  if (select status from public.intercom_calls where id = pg_temp.intercom_id(54)) <> 'missed'
    or (select count(*) from public.notification_events where kind = 'call_missed' and target_id = pg_temp.intercom_id(54)) <> 1
    or (select count(*) from public.intercom_call_audit where call_id = pg_temp.intercom_id(54) and status = 'missed') <> 1 then
    raise exception 'unattended timeout was not audited and enqueued';
  end if;
  if exists (select 1 from public.visitor_entries where community_id = pg_temp.intercom_id(1))
    or exists (select 1 from public.invitations where community_id = pg_temp.intercom_id(1)) then
    raise exception 'a call granted physical access';
  end if;
end $$;

set local role authenticated;
select pg_temp.intercom_actor(11);
select pg_temp.intercom_call(55, 'create', 61, 31);
select pg_temp.intercom_actor(12);
select pg_temp.intercom_call(55, 'answer', 63);
reset role;
update public.residents set unit_id = pg_temp.intercom_id(22) where id = pg_temp.intercom_id(31);
set local role authenticated;
select pg_temp.intercom_actor(11);
do $$
begin
  begin
    perform pg_temp.intercom_call(55, 'token', 61);
    raise exception 'resident moved units and old call still yielded a token';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select count(*) from ventry_intercom.maintenance();
do $$
begin
  if (select reason from public.intercom_calls where id = pg_temp.intercom_id(55)) is distinct from 'participant_unavailable' then
    raise exception 'worker did not close the call after a unit change';
  end if;
end $$;

rollback;
