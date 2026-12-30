// Checks the reward rules and the calorie estimate without a browser. Run: npm test
import assert from "node:assert/strict";
import { newJournal, newRun, dayView, waterEntry, addDays, energyOut, setMealLogged } from "../src/model.js";
import { ITEMS, REWARDS, STARTER, priceOf, boltsShort, canBuy, equipItem, gameState, newGame, openCrate, buyItem, tallyDay, crateStatus } from "../src/game.js";
import { parseJournal } from "../src/schema.js";

const monday = "2026-12-28",
  book = { ...newJournal(monday), game: newGame(monday) },
  withDay = (b, date, patch) => ({ ...b, days: { ...b.days, [date]: { ...b.days[date], ...patch } } }),
  work = dayView(book, monday).work,
  run = newRun(work, 0),
  check = (r, n) => ({ ...r, sets: r.sets.map((list) => list.map((set) => ({ ...set, done: n-- > 0 }))) });

// Ticking and unticking nets zero.
const one = gameState(withDay(book, monday, { run: check(run, 1) }), monday).lifetime;
assert.equal(one, REWARDS.set);
assert.equal(gameState(withDay(book, monday, { run: check(run, 0) }), monday).lifetime, 0);

// A finished workout earns one crate; a barely started one doesn't.
const total = run.sets.flat().length,
  finished = withDay(book, monday, { run: { ...check(run, total), end: 1 } });
assert.equal(crateStatus(gameState(finished, monday), monday, "train"), "ready");
assert.equal(crateStatus(gameState(withDay(book, monday, { run: { ...check(run, 1), end: 1 } }), monday), monday, "train"), "locked");

// Water pays up to the goal, never past it. Meals are capped. Future days earn nothing.
const water = (n) => tallyDay({ intake: Array.from({ length: n }, () => waterEntry(16, false)) }, 1893).bolts;
assert.ok(water(2) < water(4));
assert.equal(water(4), water(40));
const foods = dayView(book, monday).foods;
let day = {};
foods.forEach((_, i) => (day = { ...day, ...setMealLogged(day, foods, i, 1) }));
assert.ok(tallyDay({ ...day, eaten: [0, 1, 2, 3, 4, 5, 6, 7] }, 1893).bolts <= 5 * REWARDS.meal);
assert.equal(gameState(withDay(book, addDays(monday, 3), { run: check(run, 5) }), monday).lifetime, 0);

// Opening uses the crate up, special crates always hold something, and dry spells end after two.
let state = gameState(finished, monday),
  welcome = state.crates.find((c) => c.kind === "welcome"),
  opened = openCrate(state, welcome, monday, () => 0.99);
assert.ok(opened.found);
assert.ok(!gameState({ ...finished, game: opened.game }, monday).crates.some((c) => c.id === "welcome"));
let plain = { ...finished, game: { ...book.game, dry: 2 } };
assert.ok(openCrate(gameState(plain, monday), state.crates.find((c) => c.kind === "train"), monday, () => 0.99).found);
for (let i = 0, b = book; i < 400; i++) {
  const s = gameState(b, monday),
    r = openCrate(s, { id: "t" + i, kind: "train" }, monday);
  if (r.found) assert.ok(!s.owned.has(r.found.id), "no duplicates");
  b = { ...b, game: r.game };
}
assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);

// Prices: every accessory, ability and friend beats every paint, optic and spark, and every chassis beats those.
const span = (...kinds) => ITEMS.filter((i) => kinds.includes(i.kind) && i.rarity !== "starter").map(priceOf),
  style = span("paint", "lens", "spark"),
  upgrades = span("accessory", "ability", "friend"),
  bodies = span("chassis");
assert.ok([...style, ...upgrades, ...bodies].every((price) => price > 0));
assert.ok(Math.min(...upgrades) > Math.max(...style));
assert.ok(Math.min(...bodies) > Math.max(...upgrades));
assert.ok(ITEMS.filter((i) => i.kind === "chassis" && i.rarity !== "starter").every((i) => i.needs > 5000));
assert.ok(boltsShort(state, ITEMS.find((i) => i.id === "chassis-roller")) > 0);

// Buying takes the full price, a chassis its earned total too, and scenes and owned things are never for sale.
const wallet = (bolts, lifetime = bolts, owned = []) => ({ bolts, lifetime, owned: new Set(owned) }),
  sale = (id) => ITEMS.find((i) => i.id === id),
  mint = sale("paint-mint"),
  roller = sale("chassis-roller");
assert.ok(!canBuy(wallet(priceOf(mint) - 1), mint));
assert.ok(canBuy(wallet(priceOf(mint)), mint));
assert.ok(!canBuy(wallet(priceOf(mint), 0, [mint.id]), mint));
assert.ok(!canBuy(wallet(priceOf(roller), roller.needs - 1), roller));
assert.ok(!canBuy(wallet(priceOf(roller) - 1, roller.needs), roller));
assert.ok(canBuy(wallet(priceOf(roller), roller.needs), roller));
for (const i of ITEMS.filter((i) => i.kind === "scene" || i.rarity === "starter")) assert.ok(!canBuy(wallet(1e6), i), i.id);

// Crates never hold a chassis or a scene. Daily and Welcome crates stick to paint, optics and sparks.
for (const kind of ["train", "welcome", "week", "sector"]) {
  const kinds = new Set();
  for (let i = 0; i < 1500; i++) {
    const { found } = openCrate(state, { id: "k" + i, kind, special: kind !== "train" }, monday);
    if (found) kinds.add(found.kind);
  }
  assert.ok(!kinds.has("chassis") && !kinds.has("scene"), kind);
  assert.equal(kinds.has("friend"), kind === "week" || kind === "sector", kind);
}

// Saves from before the new categories still load with the starter pieces, and new pieces survive a round trip.
const { builds: _, chassis: __, mark: ___, ...flat } = book.game,
  older = { ...book, game: { ...flat, owned: { "paint-mint": monday }, equipped: { paint: "paint-mint" } } };
assert.equal(gameState(older, monday).look.paint.id, "paint-mint");
assert.equal(gameState(older, monday).look.chassis.id, STARTER.chassis);

// Each chassis keeps its own items, outfit and sector.
const item = (id) => ITEMS.find((i) => i.id === id),
  reload = (b) => parseJournal(JSON.stringify(b)),
  play = (b, act, id, date = monday) => reload({ ...b, game: act(gameState(b, date), item(id), date) }),
  days = (b, from, n) => Array.from({ length: n }, (_, i) => addDays(from, i)).reduce((all, date) => withDay(all, date, { run: { ...check(run, total), end: 1 } }), b),
  later = addDays(monday, 30);
let garage = play(days(book, monday, 10), buyItem, "paint-mint", later);
garage = play(garage, buyItem, "friend-kes", later);
const scout = gameState(garage, later);
assert.ok(scout.sector.index > 0);
garage = play(garage, buyItem, "chassis-lynx", later);
let lynx = gameState(garage, later);
assert.equal(lynx.look.chassis.id, "chassis-lynx");
assert.deepEqual([lynx.look.paint.id, lynx.look.friend.id, lynx.look.scene.id], [STARTER.paint, STARTER.friend, STARTER.scene]);
assert.ok(!lynx.owned.has("paint-mint") && !lynx.owned.has("friend-kes"));
assert.equal(lynx.sector.index, 0);
assert.equal(lynx.bodies["chassis-lynx"].collected, 0);
assert.deepEqual(lynx.bodies[STARTER.chassis].sector, scout.sector);
assert.equal(lynx.lifetime, scout.lifetime);
// The same item can be earned again on another chassis, by buying it or from a crate.
garage = play(garage, buyItem, "paint-gold", later);
garage = days(garage, addDays(monday, 10), 10);
lynx = gameState(garage, later);
assert.ok(lynx.sector.index > 0);
assert.ok(lynx.crates.some((c) => c.id === "sector:lynx:1"));
assert.deepEqual(lynx.bodies[STARTER.chassis].sector, scout.sector);
const lynxCrate = openCrate(lynx, lynx.crates.find((c) => c.id === "sector:lynx:1"), later);
garage = reload({ ...garage, game: lynxCrate.game });
assert.ok(garage.game.builds["chassis-lynx"].owned[lynxCrate.found.id] && !garage.game.builds[STARTER.chassis].owned[lynxCrate.found.id]);
garage = play(garage, equipItem, STARTER.chassis, later);
const home = gameState(garage, later);
assert.deepEqual([home.look.paint.id, home.look.friend.id], ["paint-mint", "friend-kes"]);
assert.ok(!home.owned.has("paint-gold"));
assert.deepEqual(home.sector, scout.sector);
garage = play(garage, equipItem, "chassis-lynx", later);
assert.equal(gameState(garage, later).look.paint.id, "paint-gold");
assert.deepEqual(gameState(garage, later).sector, lynx.sector);
// Taking an entry back after a switch never breaks the save.
assert.equal(gameState(reload({ ...garage, days: {} }), later).sector.index, 0);

// An old save with a bought chassis: its items stay with the Scout, and nothing opened comes back.
const legacy = { ...days(book, monday, 10), game: { ...flat, owned: { "chassis-titan": monday, "paint-mint": monday }, equipped: { chassis: "chassis-titan", paint: "paint-mint" }, crates: { "sector:1": "bolts" } } },
  moved = gameState(reload(legacy), later);
assert.equal(moved.look.chassis.id, "chassis-titan");
assert.equal(moved.look.paint.id, STARTER.paint);
assert.ok(!moved.crates.some((c) => c.id === "sector:1") && moved.crates.some((c) => c.id === "sector:2"));
assert.equal(gameState(play(legacy, equipItem, STARTER.chassis, later), later).look.paint.id, "paint-mint");

// Three times the first collection, chassis aside.
const count = (kind) => ITEMS.filter((i) => i.kind === kind && !i.id.endsWith("-none")).length;
assert.deepEqual(["paint", "lens", "spark", "scene", "accessory", "ability", "friend", "chassis"].map(count), [60, 45, 39, 42, 39, 27, 24, 8]);

// One missed day is forgiven, two in a row end the run.
const active = (...offsets) => offsets.reduce((b, n) => withDay(b, addDays(monday, n), { intake: [waterEntry(8, false)] }), book);
assert.equal(gameState(active(0, 1, 3, 4), addDays(monday, 4)).momentum, 4);
assert.equal(gameState(active(0, 1, 4), addDays(monday, 4)).momentum, 1);
assert.ok(gameState(active(0, 1, 2, 3, 4), addDays(monday, 4)).crates.some((c) => c.kind === "week"));

// The game and energy profile survive export and import.
const saved = { ...finished, goals: { ...finished.goals, energy: { height: 178, age: 30, sex: "male" } }, game: buyItem(state, ITEMS[1], monday) };
assert.deepEqual(parseJournal(JSON.stringify(saved)), JSON.parse(JSON.stringify(saved)));
parseJournal(JSON.stringify(newJournal(monday)));

// Resting burn: 10*80 + 6.25*178 - 5*30 + 5 = 1767.5, times 1.2.
const weighed = withDay(saved, monday, { kg: 80 });
assert.equal(energyOut(weighed, addDays(monday, 1), addDays(monday, 9)).resting, 2121);
assert.ok(energyOut(weighed, monday, monday, new Date(2026, 11, 28, 12)).resting < 1100);

// Apple Health: active energy replaces the workout estimate rather than adding to it.
const past = addDays(monday, 9),
  health = energyOut(finished, monday, past, undefined, { active: 600, resting: 1700 });
assert.equal(health.soFar, 2300);
assert.equal(energyOut(finished, monday, past, undefined, { active: 1, resting: 1700 }).training, energyOut(finished, monday, past).training);
assert.equal(energyOut(weighed, addDays(monday, 1), past, undefined, { active: 300 }).soFar, 1768 + 300);
assert.equal(energyOut(weighed, monday, past, undefined, {}).source, "estimate");
assert.equal(energyOut(weighed, addDays(past, 1), past, undefined, { active: 300 }).source, "estimate");

// Everything on sale has a drawing.
const { ACCESSORIES, ABILITIES, FRIENDS } = await Promise.all(["accessories", "abilities", "friends"].map((name) => import(`../src/droid/${name}.js`))).then((all) => Object.assign({}, ...all)),
  { CHASSIS } = await import("../src/droid/chassis.js"),
  { bag, pickEntrance } = await import("../src/droid/motion.js");
for (const [kind, table] of Object.entries({ accessory: ACCESSORIES, ability: ABILITIES, friend: FRIENDS, chassis: CHASSIS }))
  assert.deepEqual(ITEMS.filter((i) => i.kind === kind).map((i) => i.id.slice(kind.length + 1)).sort(), Object.keys(table).sort());

const { SHAPES } = await import("../src/sparks.js");
for (const { shape } of ITEMS.filter((i) => i.kind === "spark")) assert.ok(SHAPES[shape], shape);

// A page never opens the same way twice running, and moves don't repeat back to back.
for (let i = 0, last; i < 200; i++) {
  const next = pickEntrance("test");
  assert.notEqual(next, last);
  last = next;
}
const deal = bag(["a", "b", "c"]);
for (let i = 0, last; i < 200; i++) {
  const next = deal();
  assert.notEqual(next, last);
  last = next;
}
console.log("Game rules, calorie estimate and journal format OK");
