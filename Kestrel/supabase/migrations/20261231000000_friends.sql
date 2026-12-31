-- Accounts, invites, friends and messages.
--
-- The tables live in their own schema, which the web API doesn't expose, and nobody is granted access to them. The app
-- can only call the functions at the end of this file. Each one works out who is asking from the login token, checks
-- that the account is active, and touches only what that person may see.
-- Errors are short codes. src/social.js turns them into sentences.

create schema kestrel;
revoke all on schema kestrel from public;

create table kestrel.settings (
  one boolean primary key default true check (one),
  inviting boolean not null default true,
  invite_limit integer check (invite_limit >= 0) -- per person; empty means no limit
);
insert into kestrel.settings default values;

create table kestrel.profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null check (char_length(name) between 1 and 30 and name = btrim(name) and name !~ '[[:cntrl:]]'),
  -- What friends see: the droid and a few totals. Never food, weight or notes.
  card jsonb not null default '{}' check (jsonb_typeof(card) = 'object' and octet_length(card::text) <= 2000),
  can_invite boolean not null default true,
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);

create table kestrel.invites (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  created_by uuid references kestrel.profiles on delete cascade, -- empty for one made in the dashboard
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  cancelled_at timestamptz,
  used_at timestamptz,
  used_by uuid references kestrel.profiles on delete set null
);
create index on kestrel.invites (created_by);
create index on kestrel.invites (used_by);

-- One row per pair, whoever asked, so two people can't end up with two friendships.
create table kestrel.friendships (
  low uuid not null references kestrel.profiles on delete cascade,
  high uuid not null references kestrel.profiles on delete cascade,
  asked_by uuid not null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  low_read bigint not null default 0,
  high_read bigint not null default 0,
  primary key (low, high),
  check (low < high),
  check (asked_by in (low, high))
);
create index on kestrel.friendships (high);

create table kestrel.blocks (
  blocker uuid not null references kestrel.profiles on delete cascade,
  blocked uuid not null references kestrel.profiles on delete cascade,
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index on kestrel.blocks (blocked);

-- A conversation belongs to its friendship and is deleted with it.
create table kestrel.messages (
  id bigint generated always as identity primary key,
  low uuid not null,
  high uuid not null,
  sender uuid not null,
  body text not null check (char_length(body) between 1 and 2000),
  nonce uuid not null, -- chosen by the app, so sending again after a dropped connection can't post twice
  sent_at timestamptz not null default now(),
  foreign key (low, high) references kestrel.friendships on delete cascade,
  unique (sender, nonce),
  check (sender in (low, high))
);
create index on kestrel.messages (low, high, id);
create index on kestrel.messages (sender, sent_at);

-- A second lock on the door, in case the schema is ever exposed: with no policies, nothing gets through.
alter table kestrel.settings enable row level security;
alter table kestrel.profiles enable row level security;
alter table kestrel.invites enable row level security;
alter table kestrel.friendships enable row level security;
alter table kestrel.blocks enable row level security;
alter table kestrel.messages enable row level security;


-- Helpers. The app can't call these.

-- The person asking. A disabled account keeps its login token for a while, so this is checked every time.
create function kestrel.me() returns uuid language plpgsql stable set search_path = '' as $$
declare
  person kestrel.profiles;
begin
  select * into person from kestrel.profiles where id = auth.uid();
  if person.id is null then raise exception 'no_profile'; end if;
  if person.disabled_at is not null then raise exception 'disabled'; end if;
  return person.id;
end $$;

create function kestrel.hash_code(code text) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(regexp_replace(upper(code), '[^A-Z0-9]', '', 'g'), 'UTF8')), 'hex');
$$;

-- An invite that still works. Switching inviting off, or disabling whoever sent it, also stops codes already sent.
create function kestrel.open_invite(code text) returns uuid language sql stable set search_path = '' as $$
  select i.id
  from kestrel.invites i left join kestrel.profiles p on p.id = i.created_by
  where i.code_hash = kestrel.hash_code(code)
    and i.used_at is null and i.cancelled_at is null and i.expires_at > now()
    and (i.created_by is null or (p.disabled_at is null and p.can_invite and (select inviting from kestrel.settings)));
$$;

-- Makes a code. Only its hash is kept, so it can be shown just this once. For the first account, run
-- `select kestrel.make_invite(null);` in the dashboard's SQL editor.
create function kestrel.make_invite(owner uuid) returns text language plpgsql set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := uuid_send(gen_random_uuid());
  code text := '';
  n integer;
begin
  -- Skips the two bytes of a uuid that aren't fully random.
  foreach n in array array[0, 1, 2, 3, 4, 5, 9, 10, 11, 12] loop
    code := code || substr(letters, (get_byte(bytes, n) & 31) + 1, 1);
  end loop;
  insert into kestrel.invites (code_hash, created_by) values (kestrel.hash_code(code), owner);
  return substr(code, 1, 5) || '-' || substr(code, 6);
end $$;

create function kestrel.clean_handle(handle text) returns text language plpgsql immutable set search_path = '' as $$
declare
  cleaned text := lower(regexp_replace(btrim(coalesce(handle, '')), '^@', ''));
begin
  if cleaned !~ '^[a-z0-9_]{3,20}$' then raise exception 'bad_handle'; end if;
  if cleaned in ('admin', 'kestrel', 'support', 'moderator', 'official') then raise exception 'handle_taken'; end if;
  return cleaned;
end $$;

create function kestrel.clean_name(name text) returns text language plpgsql immutable set search_path = '' as $$
declare
  cleaned text := btrim(regexp_replace(coalesce(name, ''), '[[:cntrl:][:space:]]+', ' ', 'g'));
begin
  if char_length(cleaned) not between 1 and 30 then raise exception 'bad_name'; end if;
  return cleaned;
end $$;

create function kestrel.message_json(m kestrel.messages, viewer uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'body', m.body, 'mine', m.sender = viewer, 'at', m.sent_at, 'nonce', m.nonce);
$$;


-- Signing up

-- Supabase runs this before creating a login (Authentication > Hooks > Before User Created), so nobody can sign up
-- without a working invite. The invite isn't used up until the emailed code is confirmed, in join_kestrel.
create function public.require_invite(event jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if kestrel.open_invite(coalesce(event #>> '{user,user_metadata,invite}', '')) is null then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'invite_invalid'));
  end if;
  return '{}';
end $$;

create function public.check_invite(code text) returns boolean language sql stable security definer set search_path = '' as $$
  select kestrel.open_invite(code) is not null;
$$;

-- Turns a confirmed email into an account. Whoever sent the invite becomes the first friend.
create function public.join_kestrel(code text, handle text, name text) returns void language plpgsql security definer set search_path = '' as $$
declare
  person uuid := auth.uid();
  invite uuid := kestrel.open_invite(code);
  host uuid;
begin
  if person is null then raise exception 'signed_out'; end if;
  if exists (select from kestrel.profiles p where p.id = person) then return; end if;
  if invite is null then raise exception 'invite_invalid'; end if;
  begin
    insert into kestrel.profiles (id, handle, name) values (person, kestrel.clean_handle(join_kestrel.handle), kestrel.clean_name(join_kestrel.name));
  exception when unique_violation then raise exception 'handle_taken';
  end;
  -- If two people use one code at once, the second waits here for the first and then finds it used.
  update kestrel.invites i set used_at = now(), used_by = person where i.id = invite and i.used_at is null and i.cancelled_at is null returning i.created_by into host;
  if not found then raise exception 'invite_invalid'; end if;
  if host is not null then
    insert into kestrel.friendships (low, high, asked_by, accepted_at) values (least(person, host), greatest(person, host), host, now());
  end if;
end $$;

-- Also works for an account that is disabled or never finished joining.
create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'signed_out'; end if;
  delete from auth.users where id = auth.uid();
end $$;


-- Your profile and invites

create function public.save_profile(handle text, name text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update kestrel.profiles p set handle = kestrel.clean_handle(save_profile.handle), name = kestrel.clean_name(save_profile.name) where p.id = kestrel.me();
exception when unique_violation then raise exception 'handle_taken';
end $$;

create function public.publish_card(card jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  update kestrel.profiles p set card = publish_card.card where p.id = kestrel.me();
end $$;

create function public.new_invite() returns text language plpgsql security definer set search_path = '' as $$
declare
  person uuid := kestrel.me();
  rules kestrel.settings;
begin
  select * into rules from kestrel.settings;
  -- Holds this person's row so that two taps can't both slip under the limit.
  if not (select p.can_invite from kestrel.profiles p where p.id = person for update) or not rules.inviting then raise exception 'inviting_off'; end if;
  if rules.invite_limit <= (select count(*) from kestrel.invites i where i.created_by = person and i.cancelled_at is null and (i.used_at is not null or i.expires_at > now())) then
    raise exception 'invite_limit';
  end if;
  return kestrel.make_invite(person);
end $$;

create function public.cancel_invite(invite uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update kestrel.invites i set cancelled_at = now() where i.id = invite and i.created_by = kestrel.me() and i.used_at is null;
end $$;


-- Friends

-- Everything the Friends page shows, in one request. `me` is null until the person has joined.
create function public.my_social() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  person uuid := auth.uid();
begin
  if person is null then raise exception 'signed_out'; end if;
  if not exists (select from kestrel.profiles p where p.id = person) then return jsonb_build_object('me', null); end if;
  person := kestrel.me();
  return (
    with pairs as (
      select f.*, case when f.low = person then f.high else f.low end as other, case when f.low = person then f.low_read else f.high_read end as seen
      from kestrel.friendships f where person in (f.low, f.high)
    ), known as (
      select pairs.*, p.handle, p.name, p.card from pairs join kestrel.profiles p on p.id = pairs.other where p.disabled_at is null
    )
    select jsonb_build_object(
      'me', (select jsonb_build_object('id', p.id, 'handle', p.handle, 'name', p.name, 'card', p.card, 'canInvite', p.can_invite and (select inviting from kestrel.settings)) from kestrel.profiles p where p.id = person),
      'friends', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', k.other, 'handle', k.handle, 'name', k.name, 'card', k.card, 'since', k.accepted_at,
          'unread', (select count(*) from kestrel.messages m where m.low = k.low and m.high = k.high and m.id > k.seen and m.sender <> person),
          'last', (select kestrel.message_json(m, person) from kestrel.messages m where m.low = k.low and m.high = k.high order by m.id desc limit 1)
        ) order by lower(k.name), k.handle) from known k where k.accepted_at is not null), '[]'),
      -- Requests show a name only. The droid and the numbers are for friends.
      'incoming', coalesce((select jsonb_agg(jsonb_build_object('id', k.other, 'handle', k.handle, 'name', k.name) order by k.created_at) from known k where k.accepted_at is null and k.asked_by <> person), '[]'),
      'outgoing', coalesce((select jsonb_agg(jsonb_build_object('id', k.other, 'handle', k.handle) order by k.created_at) from known k where k.accepted_at is null and k.asked_by = person), '[]'),
      'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'handle', p.handle) order by p.handle) from kestrel.blocks b join kestrel.profiles p on p.id = b.blocked where b.blocker = person), '[]'),
      'invites', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'at', i.created_at, 'expires', i.expires_at) order by i.created_at desc) from kestrel.invites i
        where i.created_by = person and i.used_at is null and i.cancelled_at is null and i.expires_at > now()), '[]')
    )
  );
end $$;

-- Asks by exact username. If they had already asked you, you're friends right away. Someone who blocked you looks the
-- same as someone who doesn't exist.
create function public.ask_friend(handle text) returns text language plpgsql security definer set search_path = '' as $$
declare
  person uuid := kestrel.me();
  other uuid;
  done timestamptz;
begin
  select p.id into other from kestrel.profiles p where p.handle = lower(regexp_replace(btrim(ask_friend.handle), '^@', '')) and p.disabled_at is null;
  if other = person then raise exception 'thats_you'; end if;
  if other is null or exists (select from kestrel.blocks b where b.blocker = other and b.blocked = person) then raise exception 'not_found'; end if;
  if exists (select from kestrel.blocks b where b.blocker = person and b.blocked = other) then raise exception 'you_blocked'; end if;
  if (select count(*) from kestrel.friendships f where f.asked_by = person and f.accepted_at is null) >= 50 then raise exception 'too_many'; end if;
  insert into kestrel.friendships as f (low, high, asked_by) values (least(person, other), greatest(person, other), person)
  on conflict (low, high) do update set accepted_at = coalesce(f.accepted_at, case when f.asked_by <> person then now() end)
  returning f.accepted_at into done;
  return case when done is null then 'sent' else 'friends' end;
end $$;

create function public.accept_friend(person uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  mine uuid := kestrel.me();
begin
  update kestrel.friendships f set accepted_at = coalesce(f.accepted_at, now()) where f.low = least(mine, person) and f.high = greatest(mine, person) and (f.asked_by = person or f.accepted_at is not null);
  if not found then raise exception 'request_gone'; end if;
end $$;

-- Ends a friendship, turns down a request or takes one back. The conversation goes too.
create function public.remove_friend(person uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  mine uuid := kestrel.me();
begin
  delete from kestrel.friendships f where f.low = least(mine, person) and f.high = greatest(mine, person);
end $$;

create function public.block_person(person uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  mine uuid := kestrel.me();
begin
  -- Only someone you have a friendship or a request with, so ids can't be used to look people up.
  if not exists (select from kestrel.friendships f where f.low = least(mine, person) and f.high = greatest(mine, person)) then raise exception 'not_friends'; end if;
  insert into kestrel.blocks (blocker, blocked) values (mine, person) on conflict do nothing;
  delete from kestrel.friendships f where f.low = least(mine, person) and f.high = greatest(mine, person);
end $$;

create function public.unblock_person(person uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from kestrel.blocks b where b.blocker = kestrel.me() and b.blocked = person;
end $$;


-- Messages

-- With `after`, what's new since that message. Otherwise the latest page, or the page before `before`.
-- What you've been sent counts as read once it has been fetched here.
create function public.open_chat(friend uuid, after bigint default null, before bigint default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  mine uuid := kestrel.me();
  a uuid := least(mine, friend);
  b uuid := greatest(mine, friend);
  page constant integer := 50;
  found_ids bigint[];
begin
  if not exists (select from kestrel.friendships f join kestrel.profiles p on p.id = friend where f.low = a and f.high = b and f.accepted_at is not null and p.disabled_at is null) then
    raise exception 'not_friends';
  end if;
  if after is not null then
    select array_agg(x.id) into found_ids from (select m.id from kestrel.messages m where m.low = a and m.high = b and m.id > after order by m.id limit page) x;
  else
    select array_agg(x.id) into found_ids from (select m.id from kestrel.messages m where m.low = a and m.high = b and (before is null or m.id < before) order by m.id desc limit page) x;
  end if;
  if found_ids is null then return jsonb_build_object('messages', '[]'::jsonb, 'more', false); end if;
  update kestrel.friendships f set
    low_read = case when mine = a then greatest(f.low_read, (select max(n) from unnest(found_ids) n)) else f.low_read end,
    high_read = case when mine = b then greatest(f.high_read, (select max(n) from unnest(found_ids) n)) else f.high_read end
  where f.low = a and f.high = b and (select max(n) from unnest(found_ids) n) > case when mine = a then f.low_read else f.high_read end;
  return jsonb_build_object(
    'messages', (select jsonb_agg(kestrel.message_json(m, mine) order by m.id) from kestrel.messages m where m.id = any (found_ids)),
    'more', cardinality(found_ids) = page
  );
end $$;

create function public.send_message(friend uuid, body text, nonce uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  mine uuid := kestrel.me();
  a uuid := least(mine, friend);
  b uuid := greatest(mine, friend);
  words text := btrim(send_message.body, E' \t\r\n');
  sent kestrel.messages;
begin
  -- Holding the pair's row keeps ids in the order they're saved, so asking for "after" never skips a message.
  perform from kestrel.friendships f where f.low = a and f.high = b and f.accepted_at is not null for update;
  if not found or exists (select from kestrel.profiles p where p.id = friend and p.disabled_at is not null) then raise exception 'not_friends'; end if;
  select * into sent from kestrel.messages m where m.sender = mine and m.nonce = send_message.nonce;
  if sent.id is null then
    if words is null or char_length(words) not between 1 and 2000 then raise exception 'bad_message'; end if;
    if (select count(*) from kestrel.messages m where m.sender = mine and m.sent_at > now() - interval '1 minute') >= 30 then raise exception 'slow_down'; end if;
    insert into kestrel.messages (low, high, sender, body, nonce) values (a, b, mine, words, send_message.nonce) returning * into sent;
  end if;
  return kestrel.message_json(sent, mine);
end $$;


-- Who may call what. Supabase lets everyone call new functions in `public`, so this starts by taking that back.
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'kestrel' or (n.nspname = 'public' and p.proname in (
      'require_invite', 'check_invite', 'join_kestrel', 'delete_account', 'save_profile', 'publish_card', 'new_invite', 'cancel_invite',
      'my_social', 'ask_friend', 'accept_friend', 'remove_friend', 'block_person', 'unblock_person', 'open_chat', 'send_message'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.require_invite(jsonb) to supabase_auth_admin;
grant execute on function public.check_invite(text) to anon, authenticated;
grant execute on function
  public.join_kestrel(text, text, text), public.delete_account(), public.save_profile(text, text), public.publish_card(jsonb),
  public.new_invite(), public.cancel_invite(uuid), public.my_social(), public.ask_friend(text), public.accept_friend(uuid),
  public.remove_friend(uuid), public.block_person(uuid), public.unblock_person(uuid), public.open_chat(uuid, bigint, bigint),
  public.send_message(uuid, text, uuid)
to authenticated;
