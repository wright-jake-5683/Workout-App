// Runs the real migration in an in-memory Postgres and checks who can do what, then checks the shared card.
// Run: npm test
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { makeCard, parseCard, lookOf, freshness } from "../src/card.js";
import { gameState, newGame, STARTER } from "../src/game.js";
import { newJournal, newRun, dayView } from "../src/model.js";
import { createDatabase } from "./friends-server.mjs";

const { db, as, rpc, signUp, ownerInvite } = await createDatabase(),
  fails = (promise, code) => assert.rejects(promise, (error) => error.message.includes(code) || assert.fail("Expected " + code + ", got " + error.message)),
  social = (person) => rpc(person, "my_social"),
  names = (list) => list.map((entry) => entry.handle),
  join = async (handle, code) => {
    const id = await signUp(handle + "@example.com", code);
    await rpc(id, "join_kestrel", { code, handle, name: handle.toUpperCase() });
    return id;
  },
  say = (from, to, body, nonce = randomUUID()) => rpc(from, "send_message", { friend: to, body, nonce });

// Signing up takes a working invite, and each one works once.
await fails(signUp("nobody@example.com", undefined), "invite_invalid");
await fails(signUp("nobody@example.com", "AAAAA-AAAAA"), "invite_invalid");
const ann = await join("ann", await ownerInvite());
assert.deepEqual((await social(ann)).friends, [], "an invite from the dashboard has nobody to befriend");
const forBen = await rpc(ann, "new_invite");
assert.match(forBen, /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
assert.equal((await db.query("select count(*)::int as n from kestrel.invites where code_hash like '%' || $1 || '%'", [forBen])).rows[0].n, 0, "only the hash is stored");
assert.equal(await rpc(null, "check_invite", { code: " " + forBen.toLowerCase().replace("-", " ") }), true, "typed loosely, it still works");
// Two people hold logins from the same code. Only the first to finish gets in.
const late = await signUp("late@example.com", forBen),
  ben = await join("ben", forBen);
await fails(rpc(late, "join_kestrel", { code: forBen, handle: "late", name: "Late" }), "invite_invalid");
assert.equal((await social(late)).me, null, "a login without an invite has no profile");
for (const [name, args] of [["new_invite"], ["ask_friend", { handle: "ann" }], ["open_chat", { friend: ann }], ["publish_card", { card: {} }]]) await fails(rpc(late, name, args), "no_profile");
assert.deepEqual(names((await social(ann)).friends), ["ben"], "the inviter becomes the first friend");
assert.deepEqual(names((await social(ben)).friends), ["ann"]);
// Expired and cancelled codes stop working, and only their owner can cancel them.
const old = await rpc(ann, "new_invite");
await db.query("update kestrel.invites set expires_at = now() - interval '1 second' where code_hash = kestrel.hash_code($1)", [old]);
assert.equal(await rpc(null, "check_invite", { code: old }), false);
const spare = await rpc(ann, "new_invite"),
  [{ id: spareId }] = (await social(ann)).invites;
await rpc(ben, "cancel_invite", { invite: spareId });
assert.equal(await rpc(null, "check_invite", { code: spare }), true);
await rpc(ann, "cancel_invite", { invite: spareId });
assert.equal(await rpc(null, "check_invite", { code: spare }), false);
// The limit and both off switches.
const held = await rpc(ben, "new_invite");
await db.query("update kestrel.settings set invite_limit = 1");
await fails(rpc(ben, "new_invite"), "invite_limit");
await db.query("update kestrel.settings set invite_limit = null, inviting = false");
await fails(rpc(ben, "new_invite"), "inviting_off");
assert.equal(await rpc(null, "check_invite", { code: held }), false, "switching inviting off stops codes already sent");
await db.query("update kestrel.settings set inviting = true");
await db.query("update kestrel.profiles set can_invite = false where id = $1", [ben]);
await fails(rpc(ben, "new_invite"), "inviting_off");
await db.query("update kestrel.profiles set can_invite = true where id = $1", [ben]);

// Usernames.
const cat = await join("cat", await ownerInvite()),
  dan = await join("dan", await ownerInvite());
await fails(rpc(cat, "save_profile", { handle: "ANN", name: "Cat" }), "handle_taken");
await fails(rpc(cat, "save_profile", { handle: "admin", name: "Cat" }), "handle_taken");
await fails(rpc(cat, "save_profile", { handle: "a b", name: "Cat" }), "bad_handle");
await fails(rpc(cat, "save_profile", { handle: "cat", name: " \n " }), "bad_name");
await rpc(cat, "save_profile", { handle: "@Cat_1", name: "  Cat\nCat " });
assert.deepEqual([(await social(cat)).me.handle, (await social(cat)).me.name], ["cat_1", "Cat Cat"]);

// Requests. The other side has to agree, and nobody can accept for them.
await rpc(ann, "publish_card", { card: { streak: 3 } });
await fails(rpc(ann, "ask_friend", { handle: "ann" }), "thats_you");
await fails(rpc(ann, "ask_friend", { handle: "zoe" }), "not_found");
assert.equal(await rpc(ann, "ask_friend", { handle: "@CAT_1" }), "sent");
assert.equal(await rpc(ann, "ask_friend", { handle: "cat_1" }), "sent", "asking twice doesn't count as an answer");
await fails(rpc(ann, "accept_friend", { person: cat }), "request_gone");
await fails(rpc(dan, "accept_friend", { person: ann }), "request_gone");
await fails(say(ann, cat, "hi"), "not_friends");
await fails(rpc(ann, "open_chat", { friend: cat }), "not_friends");
const [asked] = (await social(cat)).incoming;
assert.deepEqual(Object.keys(asked).sort(), ["handle", "id", "name"], "a request doesn't show the card");
await rpc(cat, "accept_friend", { person: ann });
assert.deepEqual((await social(cat)).friends[0].card, { streak: 3 });
assert.equal(await rpc(dan, "ask_friend", { handle: "cat_1" }), "sent");
assert.equal(await rpc(cat, "ask_friend", { handle: "dan" }), "friends", "asking each other is a yes");

// Messages reach the two people in the conversation and nobody else.
const nonce = randomUUID(),
  first = await say(ann, ben, "  Leg day?  ", nonce);
assert.equal(first.body, "Leg day?");
assert.equal((await say(ann, ben, "Leg day?", nonce)).id, first.id, "sending again after a lost reply doesn't post twice");
await say(ann, ben, "Six?");
assert.equal((await social(ben)).friends[0].unread, 2);
assert.equal((await social(ann)).friends.find((friend) => friend.id === ben).unread, 0);
let chat = await rpc(ben, "open_chat", { friend: ann });
assert.deepEqual(chat.messages.map((message) => [message.body, message.mine]), [["Leg day?", false], ["Six?", false]]);
assert.equal((await social(ben)).friends[0].unread, 0, "opening the chat reads it");
await say(ben, ann, "See you there");
assert.deepEqual((await rpc(ann, "open_chat", { friend: ben, after: chat.messages.at(-1).id })).messages.map((message) => message.body), ["See you there"]);
await fails(rpc(cat, "open_chat", { friend: ben }), "not_friends");
await fails(say(cat, ben, "hello"), "not_friends");
assert.equal((await social(cat)).friends.find((friend) => friend.id === ann).last, null, "no sight of Ann's other chat");
await fails(say(ann, ben, " \n "), "bad_message");
await fails(say(ann, ben, "x".repeat(2001)), "bad_message");
for (let n = 0; n < 28; n++) await say(ann, ben, "Message " + n);
await fails(say(ann, ben, "one more"), "slow_down");
// Paging back finds every message once.
await db.query("insert into kestrel.messages (low, high, sender, body, nonce) select least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid), $2::uuid, 'Old ' || n, gen_random_uuid() from generate_series(1, 40) n", [ann, ben]);
chat = await rpc(ann, "open_chat", { friend: ben });
assert.deepEqual([chat.messages.length, chat.more], [50, true]);
const earlier = await rpc(ann, "open_chat", { friend: ben, before: chat.messages[0].id });
assert.deepEqual([earlier.messages.length, earlier.more], [21, false]);
assert.equal((await social(ann)).friends.find((friend) => friend.id === ben).unread, 0, "paging back doesn't lose the place");

// Blocking ends it, hides the blocker, and can be undone.
await rpc(ann, "block_person", { person: ben });
assert.equal((await db.query("select count(*)::int as n from kestrel.messages")).rows[0].n, 0, "the conversation goes with the friendship");
await fails(say(ben, ann, "hey"), "not_friends");
await fails(rpc(ben, "ask_friend", { handle: "ann" }), "not_found");
await fails(rpc(ann, "ask_friend", { handle: "ben" }), "you_blocked");
assert.deepEqual([names((await social(ann)).blocked), (await social(ben)).blocked], [["ben"], []]);
await fails(rpc(dan, "block_person", { person: ann }), "not_friends");
await rpc(ann, "unblock_person", { person: ben });
assert.equal(await rpc(ben, "ask_friend", { handle: "ann" }), "sent");
await rpc(ben, "remove_friend", { person: ann });
assert.deepEqual((await social(ann)).incoming, [], "a request can be taken back");

// A switched-off account is locked out at once and disappears for its friends.
await db.query("update kestrel.profiles set disabled_at = now() where id = $1", [dan]);
for (const [name, args] of [["my_social"], ["ask_friend", { handle: "ann" }], ["open_chat", { friend: cat }], ["new_invite"]]) await fails(rpc(dan, name, args), "disabled");
assert.deepEqual(names((await social(cat)).friends), ["ann"]);
await fails(say(cat, dan, "you there?"), "not_friends");
await fails(rpc(ann, "ask_friend", { handle: "dan" }), "not_found");

// Oversized or odd cards are turned away.
await fails(rpc(cat, "publish_card", { card: { junk: "x".repeat(3000) } }), "profiles_card_check");
await fails(rpc(cat, "publish_card", { card: [1] }), "profiles_card_check");

// Deleting an account takes everything with it.
await say(cat, ann, "bye");
await rpc(cat, "delete_account");
assert.equal((await db.query("select (select count(*) from auth.users where id = $1) + (select count(*) from kestrel.profiles where id = $1) + (select count(*) from kestrel.messages) as n", [cat])).rows[0].n, 0);

// Nobody reaches the tables or the helpers directly, and a stranger gets one function.
for (const role of ["anon", "authenticated"])
  for (const query of ["select * from kestrel.profiles", "select * from kestrel.messages", "insert into kestrel.friendships (low, high, asked_by) values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid())", "select kestrel.make_invite(null)", "select public.require_invite('{}')"])
    await fails(as(role, ann, (tx) => tx.query(query)), "permission denied");
const open = (await db.query("select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'kestrel') and has_function_privilege('anon', p.oid, 'execute')")).rows;
assert.deepEqual(open.map((row) => row.name), ["check_invite"]);
// Every function that skips the access rules pins its search path, so it can't be tricked into calling a lookalike.
assert.equal((await db.query("select count(*)::int as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'kestrel') and not coalesce(p.proconfig::text like '%search_path=%', false)")).rows[0].n, 0);

// The card carries the droid and totals, and nothing private.
const today = "2026-12-31",
  blank = newJournal(today),
  run = newRun(dayView(blank, today).work, 0),
  private_ = { kg: 81.5, note: "SECRET", foods: [], intake: [{ name: "SECRET", slot: "Lunch", kind: "Food", unit: "g", amount: 1, basis: 1, kcal: 777, p: 0, c: 0, f: 0 }] },
  book = { ...blank, game: newGame(today), days: { [today]: { ...private_, run: { ...run, notes: "SECRET", end: 1 } }, "2027-01-05": { run: { ...run, end: 1 } } } },
  card = makeCard(book, gameState(book, today), today);
assert.deepEqual(Object.keys(card).sort(), ["bolts", "day", "look", "sector", "streak", "workouts"]);
assert.deepEqual([card.workouts, card.streak, card.look.chassis], [1, 1, STARTER.chassis]);
assert.doesNotMatch(JSON.stringify(card), /SECRET|777|81\.5/);
assert.ok(JSON.stringify(card).length < 1500, "fits the database's limit");
// It survives the trip through the database, whatever order the keys come back in.
await rpc(ann, "publish_card", { card });
assert.equal(JSON.stringify(parseCard((await social(ann)).me.card)), JSON.stringify(card));
// Cards from other versions, or made by hand, still draw.
for (const odd of [null, {}, "x", { look: null }, { look: { paint: "paint-from-the-future", chassis: "paint-mint" }, streak: -4, bolts: "many", day: "soon" }]) {
  const look = lookOf(parseCard(odd));
  assert.deepEqual(Object.fromEntries(Object.entries(look).map(([kind, entry]) => [kind, entry.id])), STARTER);
}
assert.deepEqual(freshness(card, today), { age: 0, streak: 1 });
assert.deepEqual(freshness(card, "2027-01-20"), { age: 20, streak: null }, "an old streak isn't shown as a live one");
assert.deepEqual(freshness(parseCard({}), today), { age: null, streak: null });

await db.close();
console.log("Friends: invites, requests, messages, blocking and the shared card all hold");
