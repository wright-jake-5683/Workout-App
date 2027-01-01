// Checks that battle scoring is fair between different workouts, that only completed sets count, and that the
// database decides battles correctly. Run: npm test
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { LENGTHS, battleReport, dayEffort, trainingLoad } from "../src/battle.js";
import { buyItem, collectPrize, gameState, newGame, openCrate, ITEMS } from "../src/game.js";
import { addDays, dayView, newJournal, newRun, waterEntry, weekdayIndex } from "../src/model.js";
import { BODY_TYPES, GOALS, TYPES, goalPlan } from "../src/plans.js";
import { parseJournal } from "../src/schema.js";
import { setKey, skipKey, warmupFor } from "../src/warmup.js";
import { createDatabase } from "./friends-server.mjs";

const { db, rpc, signUp, ownerInvite } = await createDatabase(),
  fails = (promise, code) => assert.rejects(promise, (error) => error.message.includes(code) || assert.fail("Expected " + code + ", got " + error.message)),
  day = (n) => addDays(new Date().toISOString().slice(0, 10), n),
  today = day(0),
  join = async (handle) => {
    const code = await ownerInvite(),
      id = await signUp(handle + "@example.com", code);
    await rpc(id, "join_kestrel", { code, handle, name: handle });
    return id;
  },
  befriend = async (a, b) => {
    await rpc(a, "ask_friend", { handle: b.handle });
    await rpc(b.id, "accept_friend", { person: a });
  },
  load = { plan: Array(7).fill(9), recent: 0 },
  battles = (person) => rpc(person, "my_battles"),
  report = (person, days, device = person, now = today) => rpc(person, "report_sets", { device, days, today: now }),
  // Moves a battle in time, since the tests can't wait.
  moveTo = (id, start) => db.query("update kestrel.battles set start_day = $2 where id = $1", [id, start]);

// --- Scoring
const complete = (work) => {
    const run = newRun(work, 0);
    return { run: { ...run, end: 1, sets: run.sets.map((list) => list.map((set) => ({ ...set, done: true }))) } };
  },
  base = { ...newJournal(today), game: newGame(today) },
  plans = [["Starter", base.plan.gym], ...TYPES.map((type) => [type.name, type.gym]), ...GOALS.flatMap((goal) => Object.keys(BODY_TYPES).map((body) => [goal.name + " " + body, goalPlan(goal, body).gym]))],
  handicap = async (l, start, days) => Number((await db.query("select kestrel.handicap($1, $2, $3, $4) as n", [l.plan, l.recent, start, days])).rows[0].n);

// Two people who both finish their own plan come out about even, whatever the plans are.
for (const { days, name } of LENGTHS) {
  const scores = [];
  for (const [plan, gym] of plans)
    for (let offset = 1; offset <= (days === 3 ? 7 : 1); offset++) {
      const book = { ...base, plan: { ...base.plan, gym } },
        start = addDays(today, offset),
        weight = await handicap(trainingLoad(book, today), start, days);
      let score = 0;
      for (let n = 0; n < days; n++) score += Math.min(200, Math.round(5 * dayEffort(complete(gym[weekdayIndex(addDays(start, n))])) * weight));
      scores.push([score, plan]);
    }
  const values = scores.map(([score]) => score),
    fair = 45 * days,
    [low, high] = [Math.min(...values), Math.max(...values)];
  // The 3-day extremes are weeks where the handicap reaches its limit.
  assert.ok(low >= fair * 0.9 && high <= fair * 1.1, name + ": " + low + " to " + high + " around " + fair);
}
// Doing half of it scores about half, and doing more than the plan scores more.
const strength = base.plan.gym[0],
  whole = complete(strength),
  half = { run: { ...whole.run, sets: whole.run.sets.map((list, n) => list.map((set) => ({ ...set, done: n % 2 === 0 }))) } };
assert.ok(dayEffort(half) > 0.35 * dayEffort(whole) && dayEffort(half) < 0.65 * dayEffort(whole));
// An easy plan doesn't help someone who trains hard: what they've been doing is used instead.
const busy = { ...base, plan: { ...base.plan, gym: base.plan.gym.map(() => base.plan.gym[6]) }, days: Object.fromEntries(Array.from({ length: 28 }, (_, n) => [addDays(today, -n - 1), complete(strength)])) };
assert.equal(await handicap(trainingLoad(base, today), day(1), 7) < 1.2, true);
assert.ok((await handicap(trainingLoad(busy, today), day(1), 7)) < 1, "recent training counts");
assert.equal(await handicap({ plan: Array(7).fill(0), recent: 0 }, day(1), 7), 3, "nothing planned is the top handicap, not an error");

// Only completed sets count. Everything else that earns bolts leaves the report alone.
const running = [{ status: "running", start: today, end: day(6) }],
  effortOf = (b) => battleReport(b, running, today).days[today] || 0,
  withDay = (patch) => ({ ...base, days: { [today]: patch } });
assert.equal(effortOf(withDay({ run: newRun(strength, 0) })), 0, "starting a workout scores nothing");
assert.equal(effortOf(withDay({ eaten: [0, 1, 2], intake: Array.from({ length: 8 }, () => waterEntry(16, false)), kg: 80, classes: [{ id: "x", title: "Ride", minutes: 45, format: "Cycling", details: "", strength: false, replace: false, since: today, log: { minutes: 45, notes: "" } }] })), 0, "food, water, check-ins and classes score nothing");
const trained = withDay(whole),
  before = effortOf(trained);
assert.ok(before > 0);
assert.equal(effortOf(withDay({ run: { ...whole.run, end: undefined } })), before, "the bonus for finishing doesn't count");
const firstDrill = warmupFor(strength)[0];
assert.ok(firstDrill, "a strength day opens with a warm-up");
assert.equal(effortOf(withDay({ run: { ...newRun(strength, 0), warm: ["drill:" + firstDrill.name, setKey(0, 0), skipKey(1)] } })), 0, "warm-ups score nothing");
assert.equal(effortOf(withDay({ run: { ...whole.run, warm: [setKey(0, 0)] } })), before, "warm-up sets add nothing to the working sets");
let state = gameState(trained, today),
  opened = trained;
while (state.crates.length) {
  opened = { ...opened, game: openCrate(state, state.crates[0], today, () => 0.99).game };
  state = gameState(opened, today);
}
assert.ok(opened.game.bonus > 0, "the crates held bolts");
assert.equal(effortOf(opened), before, "bolts from crates don't count toward a battle");
assert.equal(battleReport(trained, [{ status: "running", start: day(1), end: day(3) }], today), null, "nothing is sent before the start");

// A prize is paid once, can be spent, moves nothing else, and survives an export.
const won = { id: randomUUID(), reward: 800 },
  paid = { ...opened, game: collectPrize(opened.game, won) },
  after = gameState(paid, today);
assert.equal(after.bolts, state.bolts + 800);
assert.equal(after.lifetime, state.lifetime);
assert.equal(effortOf(paid), before, "neither do prizes");
assert.equal(collectPrize(paid.game, won), paid.game);
assert.equal(collectPrize(parseJournal(JSON.stringify(paid)).game, won).bonus, paid.game.bonus);
assert.equal(collectPrize(paid.game, { id: randomUUID(), reward: 0 }), paid.game);

// --- The database
const ann = await join("ann"),
  ben = await join("ben"),
  cat = await join("cat"),
  dan = await join("dan");
await befriend(ann, { id: ben, handle: "ben" });
await befriend(ann, { id: cat, handle: "cat" });

for (const { days, prize } of LENGTHS) assert.equal((await db.query("select kestrel.prize($1) as n", [days])).rows[0].n, prize, "the app and the database agree on prizes");
assert.ok(LENGTHS.every((length, n) => !n || length.prize / length.days > LENGTHS[n - 1].prize / LENGTHS[n - 1].days), "longer pays more, per day too");

// Challenging a friend.
await fails(rpc(ann, "challenge_friend", { friend: dan, days: 7, ...load }), "not_friends");
await fails(rpc(ann, "challenge_friend", { friend: ben, days: 5, ...load }), "bad_plan");
await fails(rpc(ann, "challenge_friend", { friend: ben, days: 7, plan: Array(7).fill(999), recent: 0 }), "bad_plan");
await rpc(ann, "challenge_friend", { friend: ben, days: 7, ...load });
await fails(rpc(ben, "challenge_friend", { friend: ann, days: 3, ...load }), "already_battling");
let [mine] = await battles(ann),
  [his] = await battles(ben);
assert.deepEqual([mine.status, mine.sent, mine.prize, mine.them.name, his.sent, his.them.name], ["waiting", true, 800, "ben", false, "ann"]);
await fails(rpc(ann, "accept_battle", { battle: mine.id, ...load, today }), "battle_gone");
await fails(rpc(cat, "accept_battle", { battle: mine.id, ...load, today }), "battle_gone");
await rpc(cat, "leave_battle", { battle: mine.id });
assert.equal((await battles(ann)).length, 1, "a stranger can't cancel it");
await rpc(ben, "accept_battle", { battle: mine.id, plan: Array(7).fill(18), recent: 0, today });
[mine] = await battles(ann);
assert.deepEqual([mine.status, mine.start, mine.end], ["running", day(1), day(7)], "it starts tomorrow and runs seven full days");
assert.deepEqual([mine.me.weight, mine.them.weight], [1, 0.5], "training twice as much halves the handicap");

// Scores: only days inside the battle, and never the future.
await report(ann, { [today]: 12, [day(1)]: 12 });
assert.equal((await battles(ann))[0].me.score, 0, "nothing counts before it starts");
await moveTo(mine.id, day(-2));
await report(ann, { [day(-3)]: 12, [day(-2)]: 12, [today]: 4, [day(5)]: 12, junk: 5, [day(-1)]: "12" });
await report(ben, { [day(-2)]: 12 });
[mine] = await battles(ann);
assert.deepEqual([mine.me.score, mine.them.score], [80, 30]);
await report(ann, { [day(-2)]: 12 });
assert.equal((await battles(ann))[0].me.score, 60, "unticking takes it back");
await report(ann, {}, randomUUID());
assert.equal((await battles(ann))[0].me.score, 60, "a second device with an empty journal changes nothing");
await report(ann, { [day(-2)]: 12, [day(-1)]: 1e6 });
assert.equal((await battles(ann))[0].me.score, 260, "a day is worth 200 at most");
await report(cat, { [day(-2)]: 12 });
assert.equal((await battles(ben))[0].them.score, 260, "nobody else can change it");

// It ends once both have reported after the last day, and then it's final.
await moveTo(mine.id, day(-7));
await report(ann, { [day(-7)]: 12 });
assert.equal((await battles(ann))[0].status, "running", "still waiting for Ben");
await report(ben, { [day(-7)]: 14 });
[mine] = await battles(ann);
[his] = await battles(ben);
assert.deepEqual([mine.status, mine.result, mine.reward, his.result, his.reward], ["over", "won", 800, "lost", 0]);
await report(ben, { [day(-7)]: 60, [day(-6)]: 60 });
assert.equal((await battles(ben))[0].result, "lost", "a late report changes nothing");
await rpc(ben, "leave_battle", { battle: mine.id });
assert.equal((await battles(ann)).length, 1);
// Without a last report, time ends it.
const versus = async (a, b, days, start) => {
  await rpc(a, "challenge_friend", { friend: b, days, ...load });
  const { id } = (await battles(a))[0];
  await rpc(b, "accept_battle", { battle: id, ...load, today });
  await moveTo(id, start);
  return id;
};
const find = async (person, id) => (await battles(person)).find((battle) => battle.id === id);
let id = await versus(ann, ben, 3, day(-2));
await report(ann, { [day(-2)]: 10 });
await report(ben, { [day(-2)]: 10 });
assert.equal((await find(ann, id)).status, "running");
await moveTo(id, day(-6));
assert.deepEqual([(await find(ann, id)).result, (await find(ann, id)).reward, (await find(ben, id)).reward], ["draw", 150, 150], "a tie splits the prize");
id = await versus(ann, ben, 3, day(-6));
assert.deepEqual([(await find(ann, id)).result, (await find(ann, id)).reward], ["none", 0], "no sets, no prize");

// Giving up hands over the win but doesn't bring it forward, and the winner still has to complete a set.
id = await versus(ann, ben, 30, day(-1));
await report(ben, { [day(-1)]: 20 });
await rpc(ben, "leave_battle", { battle: id });
assert.deepEqual([(await find(ben, id)).result, (await find(ann, id)).status, (await find(ann, id)).reward], ["lost", "running", 0]);
await report(ann, { [day(-1)]: 1 });
await moveTo(id, day(-40));
assert.deepEqual([(await find(ann, id)).result, (await find(ann, id)).reward], ["won", 4000]);

// Three at a time.
await rpc(ann, "find_battle", { days: 3, ...load, today });
assert.equal(await rpc(ann, "find_battle", { days: 3, ...load, today }), "waiting", "searching twice is one search");
await rpc(ann, "find_battle", { days: 7, ...load, today });
await rpc(ann, "challenge_friend", { friend: cat, days: 3, ...load });
await fails(rpc(ann, "challenge_friend", { friend: ben, days: 3, ...load }), "battle_limit");
await fails(rpc(ann, "find_battle", { days: 30, ...load, today }), "battle_limit");

// Random opponents: same length only, never someone blocked or already in a battle with you.
assert.equal(await rpc(dan, "find_battle", { days: 30, ...load, today }), "waiting");
await db.query("insert into kestrel.blocks values ($1, $2)", [ben, ann]);
assert.equal(await rpc(ben, "find_battle", { days: 3, ...load, today }), "waiting");
await db.query("delete from kestrel.blocks");
assert.equal(await rpc(cat, "find_battle", { days: 3, ...load, today }), "matched", "Ann waited longest, but has a challenge out to Cat, so it's Ben");
const met = (await battles(cat)).find((battle) => battle.open);
assert.equal(met.them.name, "ben");
assert.equal(await rpc(dan, "find_battle", { days: 3, ...load, today }), "matched");
const stranger = (await battles(dan)).find((battle) => battle.status === "running");
assert.deepEqual(Object.keys(stranger.them).sort(), ["friend", "gaveUp", "id", "look", "name", "score", "weight"], "a stranger sees no username or totals");
assert.deepEqual([stranger.them.name, stranger.them.friend], ["ann", false]);
await db.query("update kestrel.battles set created_at = now() - interval '4 days' where open and start_day is null");
assert.equal(await rpc(cat, "find_battle", { days: 7, ...load, today }), "waiting", "a search nobody answered runs out");

// Blocking a stranger gives up the battle. Unfriending withdraws a challenge.
await rpc(dan, "block_person", { person: ann });
assert.equal((await find(dan, stranger.id)).result, "lost");
assert.equal((await find(ann, stranger.id)).them.gaveUp, true);
await fails(rpc(dan, "block_person", { person: ben }), "not_friends");
await fails(rpc(dan, "block_person", { person: dan }), "not_friends");
await rpc(ann, "remove_friend", { person: cat });
assert.equal((await battles(cat)).some((battle) => battle.status === "waiting" && !battle.open), false);

// Deleting an account leaves the other person their battle, under no name.
await moveTo(met.id, today);
await report(cat, { [today]: 5 });
await rpc(ben, "delete_account");
const left = await find(cat, met.id);
assert.deepEqual([left.status, left.them.name, left.them.id, left.them.gaveUp], ["running", null, null, true]);
assert.equal((await battles(ann)).filter((battle) => battle.result === "won").length, 2, "earlier wins stay");
await rpc(cat, "delete_account");
assert.equal((await db.query("select count(*)::int as n from kestrel.battles b where not exists (select from kestrel.fighters f where f.battle = b.id and f.person is not null)")).rows[0].n, 0, "nothing is left once both have gone");

// The testing tool gives each ending on request, and keeps working as the rules change.
await db.exec(await readFile(new URL("../supabase/testing/battle-tools.sql", import.meta.url), "utf8"));
const eve = await join("eve"),
  fay = await join("fay"),
  tool = async (name, action) => (await db.query("select kestrel.test_battle($1, $2) as said", [name, action])).rows[0].said;
await befriend(eve, { id: fay, handle: "fay" });
await fails(tool("nobody-here", "end"), "Nobody has the username");
await fails(tool("eve", "win"), "Use start");
await fails(tool("eve", "start"), "no battle to start");
for (const [action, mineWorth, theirsWorth] of [["won", 300, 0], ["lost", 0, 300], ["draw", 150, 150], ["none", 0, 0]]) {
  // Alone, then against a friend with a different handicap.
  await tool("eve", action);
  assert.deepEqual([(await battles(eve))[0].result, (await battles(eve))[0].reward, (await battles(eve))[0].them.name], [action, mineWorth, null]);
  await tool("eve", "remove");
  await rpc(eve, "challenge_friend", { friend: fay, days: 3, ...load });
  const made = (await battles(eve))[0].id;
  await fails(tool("eve", "end"), "no battle to end");
  await rpc(fay, "accept_battle", { battle: made, plan: Array(7).fill(21), recent: 0, today });
  await tool("@Eve", action);
  assert.deepEqual([(await find(eve, made)).result, (await find(eve, made)).reward, (await find(fay, made)).reward], [action, mineWorth, theirsWorth]);
  await tool("eve", "remove");
  assert.equal((await battles(fay)).length, 0);
}
await rpc(eve, "challenge_friend", { friend: fay, days: 7, ...load });
await rpc(fay, "accept_battle", { battle: (await battles(eve))[0].id, ...load, today });
await tool("eve", "start");
const started = (await battles(eve))[0];
assert.ok(started.status === "running" && started.start <= day(0) && started.end >= day(5));
await report(eve, { [started.start]: 12 });
await report(fay, { [started.start]: 7 });
await tool("fay", "end");
assert.deepEqual([(await battles(eve))[0].result, (await battles(eve))[0].me.score, (await battles(eve))[0].them.score, (await battles(eve))[0].reward], ["won", 60, 35, 800], "ending keeps the real scores");
await fails(rpc(eve, "test_battle", { username: "eve", action: "won" }), "does not exist");

// Nobody can call the parts that decide a battle.
const open = (await db.query("select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'kestrel') and (has_function_privilege('anon', p.oid, 'execute') or (n.nspname = 'kestrel' and has_function_privilege('authenticated', p.oid, 'execute')))")).rows;
assert.deepEqual(open.map((row) => row.name), ["check_invite"]);
await fails(rpc(null, "my_battles"), "permission denied");

await db.close();
console.log("Battles: " + plans.length + " plans score within 10% of each other, only sets count, and every ending pays correctly");
