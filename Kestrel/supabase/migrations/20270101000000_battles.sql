-- Battles: two people, a set number of days, and whoever earns the most from completed sets wins a prize.
--
-- The app sends effort per day, worked out from completed sets only (src/battle.js). Everything that decides a result
-- happens here: the handicap, the daily limits, the closing time, who won and what they get. The journal stays on the
-- device, so the server has to trust the sets that are reported. The daily limits cap what a false report can do.

create table kestrel.battles (
  id uuid primary key default gen_random_uuid(),
  days integer not null check (days in (3, 7, 30)),
  prize integer not null,
  open boolean not null, -- looking for anyone, rather than one friend
  created_at timestamptz not null default now(),
  start_day date -- empty until someone accepts
);
create index on kestrel.battles (days, created_at) where open and start_day is null;

create table kestrel.fighters (
  battle uuid not null references kestrel.battles on delete cascade,
  side integer not null check (side in (1, 2)), -- 1 sent the challenge
  person uuid references kestrel.profiles on delete set null, -- empty once their account is deleted
  plan numeric[], -- effort planned for Monday to Sunday
  recent numeric, -- average effort a day over the last four weeks
  weight numeric, -- the handicap, fixed when the battle is agreed
  reports jsonb not null default '{}', -- {device: {day: effort}}
  done boolean not null default false, -- has reported since the last day ended
  gave_up boolean not null default false,
  primary key (battle, side)
);
create unique index on kestrel.fighters (battle, person);
create index on kestrel.fighters (person);

alter table kestrel.battles enable row level security;
alter table kestrel.fighters enable row level security;


-- Helpers

create function kestrel.prize(days integer) returns integer language sql immutable set search_path = '' as $$
  select case days when 3 then 300 when 7 then 800 when 30 then 4000 end;
$$;

-- The phone says what day it is there, within what's possible somewhere on Earth right now.
create function kestrel.local_day(today date) returns date language sql stable set search_path = '' as $$
  select least(greatest(coalesce(today, (now() at time zone 'UTC')::date), ((now() - interval '12 hours') at time zone 'UTC')::date), ((now() + interval '14 hours') at time zone 'UTC')::date);
$$;

create function kestrel.last_day(b kestrel.battles) returns date language sql immutable set search_path = '' as $$
  select b.start_day + b.days - 1;
$$;

-- Twelve hours after the last day has ended everywhere, so a phone that was offline can still report.
create function kestrel.closes_at(b kestrel.battles) returns timestamptz language sql immutable set search_path = '' as $$
  select (kestrel.last_day(b) + 2)::timestamp at time zone 'UTC';
$$;

create function kestrel.is_over(b kestrel.battles) returns boolean language sql stable set search_path = '' as $$
  select b.start_day is not null and (now() >= kestrel.closes_at(b)
    or (select bool_and(f.done or f.gave_up) from kestrel.fighters f where f.battle = b.id));
$$;

-- Evens out how much two people train: the less effort someone's own plan holds on these exact dates, the more each set
-- counts. Finishing your plan is worth about the same for everyone. If they've been doing more than they plan, that
-- counts instead, so an easy plan made just for the battle doesn't help.
create function kestrel.handicap(plan numeric[], recent numeric, start_day date, days integer) returns numeric language sql immutable set search_path = '' as $$
  select round(least(3, greatest(0.4, coalesce(9.0 * days / nullif(greatest(
    (select sum(plan[extract(isodow from start_day + n)::integer]) from generate_series(0, days - 1) n), recent * days), 0), 3))), 2);
$$;

-- Five bolts for a set of average effort, times the handicap, up to 200 a day. With several devices, each day uses the
-- one that saw the most, because a second device with an empty journal shouldn't wipe out the first.
create function kestrel.score(f kestrel.fighters) returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(least(200, round(5 * day.effort * f.weight))), 0)::integer
  from (select d.key, max(d.value::numeric) as effort from jsonb_each(f.reports) r, jsonb_each_text(r.value) d group by d.key) day;
$$;

create function kestrel.check_plan(plan numeric[], recent numeric) returns void language plpgsql immutable set search_path = '' as $$
begin
  if plan is null or recent is null or array_ndims(plan) <> 1 or cardinality(plan) <> 7 or array_position(plan, null) is not null
    or (select bool_or(n not between 0 and 60) from unnest(plan) n) or recent not between 0 and 60 then
    raise exception 'bad_plan';
  end if;
end $$;

create function kestrel.blocked(a uuid, b uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select from kestrel.blocks x where (x.blocker, x.blocked) in ((a, b), (b, a)));
$$;

-- Whether two people have a battle that's running or waiting for an answer.
create function kestrel.battling(a uuid, b uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (
    select from kestrel.battles x join kestrel.fighters f on f.battle = x.id and f.person = a join kestrel.fighters g on g.battle = x.id and g.person = b
    where not kestrel.is_over(x) and (x.start_day is not null or x.created_at > now() - interval '7 days'));
$$;

-- At most three at a time, counting challenges sent, because the same sets count in all of them. Holding the person's
-- row stops two taps from both slipping under the limit.
create function kestrel.check_room(who uuid) returns void language plpgsql set search_path = '' as $$
begin
  perform from kestrel.profiles p where p.id = who for update;
  if (select count(*) from kestrel.fighters f join kestrel.battles b on b.id = f.battle
      where f.person = who and not f.gave_up and not kestrel.is_over(b)
        and (b.start_day is not null or (f.side = 1 and b.created_at > now() - case when b.open then interval '3 days' else interval '7 days' end))) >= 3 then
    raise exception 'battle_limit';
  end if;
end $$;

-- Starts on the next whole day, so both get the same number of full days and nothing done earlier counts.
create function kestrel.begin_battle(which uuid, today date) returns void language plpgsql set search_path = '' as $$
declare
  b kestrel.battles;
begin
  update kestrel.battles x set start_day = kestrel.local_day(today) + 1 where x.id = which returning * into b;
  update kestrel.fighters f set weight = kestrel.handicap(f.plan, f.recent, b.start_day, b.days) where f.battle = which;
end $$;

-- An unanswered challenge goes when the friendship or either account does. Leaving a running battle is giving up.
create function kestrel.drop_challenges() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from kestrel.battles b where b.start_day is null
    and exists (select from kestrel.fighters f where f.battle = b.id and f.person = old.low) and exists (select from kestrel.fighters f where f.battle = b.id and f.person = old.high);
  return old;
end $$;
create trigger drop_challenges after delete on kestrel.friendships for each row execute function kestrel.drop_challenges();

create function kestrel.leave_battles() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from kestrel.battles b where exists (select from kestrel.fighters f where f.battle = b.id and f.person = old.id)
    and (b.start_day is null or exists (select from kestrel.fighters f where f.battle = b.id and f.person is null));
  update kestrel.fighters f set gave_up = true from kestrel.battles b where b.id = f.battle and f.person = old.id and not kestrel.is_over(b);
  return old;
end $$;
create trigger leave_battles before delete on kestrel.profiles for each row execute function kestrel.leave_battles();


-- What the app calls

create function public.my_battles() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  -- The app asks for this along with my_social, so someone who hasn't finished joining just has none.
  if not exists (select from kestrel.profiles p where p.id = me) then return '[]'; end if;
  me := kestrel.me();
  return coalesce((
    select jsonb_agg(to_jsonb(r) - 'sort' order by r.sort desc) from (
      select b.id, b.days, b.open, me_.side = 1 as sent, b.start_day as start, kestrel.last_day(b) as "end", kestrel.closes_at(b) as closes,
        s.status, b.created_at as sort,
        jsonb_build_object('score', s.mine, 'weight', me_.weight, 'gaveUp', me_.gave_up) as me,
        case when them.side is not null then jsonb_build_object(
          'id', them.person, 'name', p.name, 'look', p.card -> 'look', 'score', s.theirs, 'weight', them.weight, 'gaveUp', them.gave_up,
          -- Usernames and the rest of the card stay between friends.
          'friend', exists (select from kestrel.friendships x where x.low = least(me, them.person) and x.high = greatest(me, them.person) and x.accepted_at is not null)
        ) end as them,
        o.result,
        b.prize as prize,
        case o.result when 'won' then b.prize when 'draw' then b.prize / 2 else 0 end as reward
      from kestrel.fighters me_
      join kestrel.battles b on b.id = me_.battle
      left join kestrel.fighters them on them.battle = b.id and them.side <> me_.side
      left join kestrel.profiles p on p.id = them.person
      cross join lateral (select
        kestrel.score(me_) as mine, coalesce(kestrel.score(them), 0) as theirs,
        case when b.start_day is null then 'waiting' when kestrel.is_over(b) or me_.gave_up then 'over' else 'running' end as status
      ) s
      cross join lateral (select case
        when s.status <> 'over' then null
        when me_.gave_up then 'lost'
        when s.mine = 0 and (s.theirs = 0 or them.gave_up) then 'none'
        when them.gave_up or s.mine > s.theirs then 'won'
        when s.mine < s.theirs then 'lost'
        else 'draw' end as result
      ) o
      where me_.person = me
        and (b.start_day is not null or b.created_at > now() - case when b.open then interval '3 days' else interval '7 days' end)
      order by (s.status = 'over'), b.created_at desc limit 60
    ) r), '[]');
end $$;

create function public.challenge_friend(friend uuid, days integer, plan numeric[], recent numeric) returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kestrel.me();
  made uuid;
begin
  perform kestrel.check_plan(plan, recent);
  if kestrel.prize(days) is null then raise exception 'bad_plan'; end if;
  if not exists (select from kestrel.friendships f join kestrel.profiles p on p.id = friend
      where f.low = least(me, friend) and f.high = greatest(me, friend) and f.accepted_at is not null and p.disabled_at is null) then
    raise exception 'not_friends';
  end if;
  perform kestrel.check_room(me);
  -- One pair at a time, so two people challenging each other at once don't end up with two battles.
  perform pg_advisory_xact_lock(hashtextextended(least(me, friend)::text || greatest(me, friend)::text, 1));
  if kestrel.battling(me, friend) then raise exception 'already_battling'; end if;
  insert into kestrel.battles (days, prize, open) values (days, kestrel.prize(days), false) returning id into made;
  insert into kestrel.fighters (battle, side, person, plan, recent) values (made, 1, me, plan, recent), (made, 2, friend, null, null);
end $$;

-- Joins whoever has waited longest for a battle of this length, or starts waiting.
create function public.find_battle(days integer, plan numeric[], recent numeric, today date) returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kestrel.me();
  found_battle uuid;
begin
  perform kestrel.check_plan(plan, recent);
  if kestrel.prize(days) is null then raise exception 'bad_plan'; end if;
  perform kestrel.check_room(me);
  -- One search at a time for each length, or two people searching together would both start waiting.
  perform pg_advisory_xact_lock(find_battle.days, 2);
  if exists (select from kestrel.battles b join kestrel.fighters f on f.battle = b.id
      where b.open and b.start_day is null and b.days = find_battle.days and f.person = me and b.created_at > now() - interval '3 days') then
    return 'waiting';
  end if;
  select b.id into found_battle
  from kestrel.battles b join kestrel.fighters f on f.battle = b.id join kestrel.profiles p on p.id = f.person
  where b.open and b.start_day is null and b.days = find_battle.days and b.created_at > now() - interval '3 days'
    and p.id <> me and p.disabled_at is null and not kestrel.blocked(me, p.id) and not kestrel.battling(me, p.id)
  order by b.created_at limit 1 for update of b;
  if found_battle is null then
    insert into kestrel.battles (days, prize, open) values (find_battle.days, kestrel.prize(find_battle.days), true) returning id into found_battle;
    insert into kestrel.fighters (battle, side, person, plan, recent) values (found_battle, 1, me, find_battle.plan, find_battle.recent);
    return 'waiting';
  end if;
  insert into kestrel.fighters (battle, side, person, plan, recent) values (found_battle, 2, me, find_battle.plan, find_battle.recent);
  perform kestrel.begin_battle(found_battle, today);
  return 'matched';
end $$;

create function public.accept_battle(battle uuid, plan numeric[], recent numeric, today date) returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kestrel.me();
begin
  perform kestrel.check_plan(plan, recent);
  perform kestrel.check_room(me);
  -- Waits for a cancel that's happening at the same moment, then finds nothing.
  perform from kestrel.battles b join kestrel.fighters f on f.battle = b.id and f.side = 2
    where b.id = accept_battle.battle and f.person = me and b.start_day is null and b.created_at > now() - interval '7 days' for update of b;
  if not found then raise exception 'battle_gone'; end if;
  update kestrel.fighters f set plan = accept_battle.plan, recent = accept_battle.recent where f.battle = accept_battle.battle and f.side = 2;
  perform kestrel.begin_battle(accept_battle.battle, today);
end $$;

-- Takes back or turns down a challenge, or gives up a running battle. Giving up doesn't end it early, or two friends
-- could hand each other prizes without waiting.
create function public.leave_battle(battle uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kestrel.me();
  b kestrel.battles;
begin
  select x.* into b from kestrel.battles x where x.id = leave_battle.battle and exists (select from kestrel.fighters f where f.battle = x.id and f.person = me) for update;
  if b.id is null then return; end if;
  if b.start_day is null then
    delete from kestrel.battles x where x.id = b.id;
  elsif not kestrel.is_over(b) then
    update kestrel.fighters f set gave_up = true where f.battle = b.id and f.person = me;
  end if;
end $$;

-- Effort per day from this device, for every running battle at once. It replaces what the device said before, so
-- unticking a set takes it back. Days outside a battle are ignored, and a finished battle no longer changes.
create function public.report_sets(device uuid, days jsonb, today date) returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kestrel.me();
  here date := kestrel.local_day(today);
  b kestrel.battles;
  kept jsonb;
begin
  if device is null or jsonb_typeof(days) is distinct from 'object' or octet_length(days::text) > 4000 then raise exception 'bad_plan'; end if;
  for b in
    select x.* from kestrel.battles x join kestrel.fighters f on f.battle = x.id
    where f.person = me and not f.gave_up and x.start_day <= here and not kestrel.is_over(x) order by x.id for update of x
  loop
    -- Someone else's last report may have finished it while this waited.
    continue when kestrel.is_over(b);
    select coalesce(jsonb_object_agg(d.key, least(60, greatest(0, (d.value #>> '{}')::numeric))), '{}') into kept
    from jsonb_each(report_sets.days) d
    where jsonb_typeof(d.value) = 'number' and d.key ~ '^\d{4}-\d{2}-\d{2}$' and d.key between b.start_day::text and least(kestrel.last_day(b), here)::text;
    update kestrel.fighters f set
      reports = case when f.reports ? device::text or (select count(*) from jsonb_object_keys(f.reports)) < 8 then f.reports || jsonb_build_object(device::text, kept) else f.reports end,
      done = here > kestrel.last_day(b)
    where f.battle = b.id and f.person = me;
  end loop;
end $$;

-- Now also works on someone you've only met in a battle, and gives up any battle you're in together.
create or replace function public.block_person(person uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  mine uuid := kestrel.me();
begin
  if not exists (select from kestrel.friendships f where f.low = least(mine, person) and f.high = greatest(mine, person))
    and not exists (select from kestrel.fighters f join kestrel.fighters g on g.battle = f.battle where f.person = mine and g.person = block_person.person and g.person <> mine) then
    raise exception 'not_friends';
  end if;
  insert into kestrel.blocks (blocker, blocked) values (mine, person) on conflict do nothing;
  update kestrel.fighters f set gave_up = true from kestrel.battles b
    where b.id = f.battle and f.person = mine and b.start_day is not null and not kestrel.is_over(b) and exists (select from kestrel.fighters g where g.battle = b.id and g.person = block_person.person);
  delete from kestrel.friendships f where f.low = least(mine, person) and f.high = greatest(mine, person);
end $$;


-- Who may call what

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'kestrel' or (n.nspname = 'public' and p.proname in ('my_battles', 'challenge_friend', 'find_battle', 'accept_battle', 'leave_battle', 'report_sets'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function
  public.my_battles(), public.challenge_friend(uuid, integer, numeric[], numeric), public.find_battle(integer, numeric[], numeric, date),
  public.accept_battle(uuid, numeric[], numeric, date), public.leave_battle(uuid), public.report_sets(uuid, jsonb, date)
to authenticated;
