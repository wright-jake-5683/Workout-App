-- Testing only: starts, ends or removes a battle without waiting for its days to pass.
--
-- Run this whole file once in Supabase's SQL Editor. Then run one line at a time, with a username in place of 'ann':
--
--   select kestrel.test_battle('ann', 'start');   -- an accepted battle starts today, so sets done now count
--   select kestrel.test_battle('ann', 'end');     -- it ends now, with the scores it has
--   select kestrel.test_battle('ann', 'won');     -- it ends now and ann wins. Also 'lost', 'draw' or 'none'
--   select kestrel.test_battle('ann', 'remove');  -- deletes ann's newest battle, for both people
--
-- 'won', 'lost', 'draw' and 'none' make a pretend 3-day battle against nobody if there isn't one going, so one account
-- is enough. The others use a real battle. Each works on the newest battle that fits, and says what it did.
--
-- Only someone with access to the database can call it. The app can't. It isn't a migration, so it never gets installed
-- by itself. To take it out when testing is finished:
--
--   drop function kestrel.test_battle(text, text);

create or replace function kestrel.test_battle(username text, action text) returns text language plpgsql set search_path = '' as $$
declare
  who kestrel.profiles;
  b kestrel.battles;
  rival text;
  mine integer;
  theirs integer;
begin
  select p.* into who from kestrel.profiles p where p.handle = lower(ltrim(trim(username), '@'));
  if who.id is null then raise exception 'Nobody has the username %', username; end if;
  if action is null or action not in ('start', 'end', 'won', 'lost', 'draw', 'none', 'remove') then
    raise exception 'Use start, end, won, lost, draw, none or remove';
  end if;

  select x.* into b from kestrel.battles x join kestrel.fighters f on f.battle = x.id
    where f.person = who.id and (action = 'remove' or (x.start_day is not null and not f.gave_up and not kestrel.is_over(x)))
    order by x.created_at desc limit 1 for update of x;

  if b.id is null and action in ('won', 'lost', 'draw', 'none') then
    insert into kestrel.battles (days, prize, open, start_day) values (3, kestrel.prize(3), false, current_date) returning * into b;
    insert into kestrel.fighters (battle, side, person, plan, recent, weight)
      values (b.id, 1, who.id, array_fill(9, array[7]), 0, 1), (b.id, 2, null, array_fill(9, array[7]), 0, 1);
  elsif b.id is null then
    raise exception '% has no battle to %. A challenge has to be accepted first.', who.handle, action;
  end if;
  select coalesce('@' || p.handle, 'nobody') into rival
    from kestrel.fighters f left join kestrel.profiles p on p.id = f.person where f.battle = b.id and f.person is distinct from who.id;
  rival := coalesce(rival, 'nobody');

  if action = 'remove' then
    delete from kestrel.battles x where x.id = b.id;
    return format('Removed the %s-day battle between @%s and %s.', b.days, who.handle, rival);
  end if;

  if action = 'start' then
    -- The earliest day it still is anywhere, so it has started whatever the time zone.
    update kestrel.battles x set start_day = ((now() - interval '12 hours') at time zone 'UTC')::date where x.id = b.id returning * into b;
    return format('The %s-day battle between @%s and %s has started. It ends after %s.', b.days, who.handle, rival, kestrel.last_day(b));
  end if;

  -- Far enough back that the time for late reports has passed too.
  update kestrel.battles x set start_day = (now() at time zone 'UTC')::date - b.days - 1 where x.id = b.id returning * into b;
  if action <> 'end' then
    mine := case action when 'won' then 120 when 'lost' then 80 when 'draw' then 100 else 0 end;
    theirs := case action when 'won' then 80 when 'lost' then 120 when 'draw' then 100 else 0 end;
    update kestrel.fighters f set gave_up = false, reports = jsonb_build_object('test', jsonb_build_object(b.start_day::text,
      case when f.person = who.id then mine else theirs end / (5 * f.weight))) where f.battle = b.id;
  end if;
  select kestrel.score(f) into mine from kestrel.fighters f where f.battle = b.id and f.person = who.id;
  select kestrel.score(f) into theirs from kestrel.fighters f where f.battle = b.id and f.person is distinct from who.id;
  return format('The %s-day battle is over: @%s %s, %s %s. Prize: %s bolts.', b.days, who.handle, mine, rival, theirs, b.prize);
end $$;

revoke all on function kestrel.test_battle(text, text) from public, anon, authenticated;
