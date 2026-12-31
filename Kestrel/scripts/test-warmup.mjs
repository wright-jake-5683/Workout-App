// Checks the warm-ups, the warm-up sets, and that neither changes what counts as training. Run: npm test
import assert from "node:assert/strict";
import { EXERCISES, GYM_WEEK, addDays, endRun, lastSets, newJournal, newRun, nextSet, startRest, weekOf } from "../src/model.js";
import { TYPES } from "../src/plans.js";
import { parseJournal } from "../src/schema.js";
import { tallyDay } from "../src/game.js";
import { SKIP_DRILLS, autoWarmSets, drillKey, nextWarmup, setKey, skipKey, toggleWarm, warmLoad, warmSetText, warmSetsFor, warmupFor } from "../src/warmup.js";

const move = (name, more) => ({ ...EXERCISES.find((entry) => entry.name === name), ...more }),
  lift = (...moves) => ({ title: "Test", mode: "Strength", minutes: 30, focus: "", moves }),
  week = [GYM_WEEK, ...TYPES.map((type) => type.gym)].flat();

// Every training day opens with a warm-up that doesn't repeat the workout, and rest days have none.
for (const day of week) {
  const list = warmupFor(day);
  if (day.mode === "Rest") {
    assert.deepEqual(list, []);
    continue;
  }
  assert.ok(list.length >= 2 && list.length <= 4, day.title + " has " + list.length);
  const names = [...list, ...day.moves].map((entry) => entry.name);
  assert.equal(new Set(names).size, names.length, day.title + " repeats an exercise");
  assert.ok(list.every((entry) => entry.cue && entry.min), day.title);
  assert.equal(warmSetsFor(day).length, day.moves.length);
}
// Workouts Kestrel knows nothing about still get one, and an empty workout doesn't.
assert.equal(warmupFor(lift({ ...move("Leg press"), name: "Sled thing" })).length, 4);
assert.deepEqual(warmupFor(lift()), []);

// Heavy barbell lifts ramp up most. Later lifts for the same muscles need less, and light or core work needs none.
assert.deepEqual(autoWarmSets(lift(move("Back squat", { min: 5, max: 5 }), move("Leg press"), move("Seated leg curl"), move("Front plank"))), [3, 0, 0, 0]);
assert.deepEqual(autoWarmSets(lift(move("Leg press"), move("Machine chest press"), move("Dumbbell lateral raise"))), [1, 1, 0]);
assert.deepEqual(autoWarmSets(lift(move("Pogo hop"), move("Box jump"), move("Broad jump"))), [0, 1, 0]);
assert.deepEqual(autoWarmSets(lift(move("Lat pulldown"), move("Face pull"))), [1, 0]);
// Someone's own number wins, for any exercise, including none.
assert.deepEqual(warmSetsFor(lift(move("Back squat", { warmup: 0 }), move("Front plank", { warmup: 2 }))).map((steps) => steps.length), [0, 2]);
for (const day of week) for (const steps of warmSetsFor(day)) for (const [n, step] of steps.entries()) assert.ok(step.reps >= 1 && (step.note || (step.share < 1 && (!n || step.share > steps[n - 1].share))), day.title);

// Weights land on real plates, never under the empty bar or over the working weight.
const squat = move("Back squat"),
  kg = 200 / 2.20462262;
assert.equal(warmLoad(squat, 0.4, kg, false), 80);
assert.equal(warmLoad(squat, 0.4, 100, true), 40);
assert.equal(warmLoad(squat, 0.4, 25, true), 20);
assert.equal(warmLoad(move("Goblet squat"), 0.5, 2, true), 2);
assert.equal(warmSetText(squat, { share: 0.55, reps: 5 }, 0, false), "55% \xD7 5");
assert.equal(warmSetText(squat, { share: 0.6, reps: 5 }, kg, false), "120 lb \xD7 5");
assert.equal(warmSetText(move("Pull-up"), { note: "Feet assisted", reps: 4 }, kg, false), "Feet assisted \xD7 4");

// Guided order: the general warm-up, then each exercise's warm-up sets, then the working sets.
const work = lift(move("Back squat", { min: 5, max: 5 }), move("Bench press")),
  run = newRun(work, 0),
  drills = warmupFor(work).map(drillKey),
  tick = (r, m, s) => ({ ...r, sets: r.sets.map((list, n) => list.map((set, k) => (n === m && k <= s ? { ...set, done: true } : set))) });
assert.deepEqual(nextWarmup(run, 0), { drills: true });
assert.equal(nextWarmup({ ...run, warm: drills }, 0).step, 0);
assert.equal(nextWarmup({ ...run, warm: [SKIP_DRILLS] }, 0).step, 0);
assert.equal(nextWarmup({ ...run, warm: [SKIP_DRILLS, setKey(0, 0)] }, 0).step, 1);
assert.equal(nextWarmup({ ...run, warm: [SKIP_DRILLS, skipKey(0)] }, 0), null);
assert.equal(nextWarmup(tick(run, 0, 0), 0), null);
assert.equal(nextWarmup(tick(run, 0, 0), 1).step, 0);
assert.deepEqual(toggleWarm(toggleWarm(undefined, "a"), "a"), []);

// Rest: the timer names the next set of the same exercise first, then whatever is left.
assert.deepEqual(nextSet({ ...tick(run, 1, 0), restMove: 1 }), { move: 1, set: 1 });
assert.deepEqual(nextSet({ ...tick(run, 1, 9), restMove: 1 }), { move: 0, set: 0 });
assert.equal(nextSet(tick(tick(run, 0, 9), 1, 9)), null);
const rest = startRest(90, 0);
assert.ok(Math.abs(rest.restUntil - Date.now() - 9e4) < 1e3 && rest.restTotal === 90);
assert.equal(startRest(0, 0).restUntil, 0);

// Warm-ups are saved with the run, earn nothing and never count as sets. Older journals still load.
const monday = weekOf("2026-12-31")[0],
  warmed = { ...run, ...rest, warm: [...drills, setKey(0, 0)] },
  book = { ...newJournal(monday), days: { [monday]: { run: warmed } } },
  saved = parseJournal(JSON.stringify(book));
assert.deepEqual(saved.days[monday].run, JSON.parse(JSON.stringify(warmed)));
assert.deepEqual(tallyDay({ run: warmed }, 2000), tallyDay({ run }, 2000));
assert.equal(parseJournal(JSON.stringify({ ...book, days: { [monday]: { run } } })).days[monday].run.warm, undefined);
assert.equal(parseJournal(JSON.stringify({ ...book, days: { [monday]: { work: lift(move("Back squat", { warmup: 2 })) } } })).days[monday].work.moves[0].warmup, 2);

// Last time's sets come from the latest finished workout before the date.
const done = endRun({ ...tick(run, 0, 1), sets: tick(run, 0, 1).sets.map((list) => list.map((set) => ({ ...set, kg: 100 }))) }),
  past = { ...book, days: { [monday]: { run: done } } };
assert.equal(lastSets(past, addDays(monday, 1), work.moves[0]).length, 2);
assert.deepEqual(lastSets(past, monday, work.moves[0]), []);
assert.deepEqual(lastSets(past, addDays(monday, 1), move("Deadlift")), []);
console.log("Warm-ups and rest OK");
