// Checks the plan generator, the ready-made plans, the character search and how a plan enters the journal. Run: npm test
import assert from "node:assert/strict";
import { EXERCISES, GYM_WEEK, dayView, newJournal, newRun, goalForecast } from "../src/model.js";
import { INFO } from "../src/moves.js";
import { BUILDS, CHARACTERS, searchCharacters } from "../src/characters.js";
import { BODY_TYPES, FOCUS, GOALS, TRACKS, TYPES, activePlan, characterPlan, describeWeek, goalPlan, keptDates, restorePlan, startPlan, trackFor } from "../src/plans.js";
import { parseJournal } from "../src/schema.js";

const monday = "2026-12-28",
  book = newJournal(monday),
  reload = (b) => parseJournal(JSON.stringify(b)),
  plainCopy = (value) => JSON.parse(JSON.stringify(value)),
  count = (gym, mode) => gym.filter((day) => day.mode === mode).length;

// The library: unique names, and every exercise is described for the generator.
assert.equal(new Set(EXERCISES.map((move) => move.name)).size, EXERCISES.length);
assert.deepEqual(EXERCISES.map((move) => move.name).filter((name) => !INFO[name]), []);
assert.deepEqual(Object.keys(INFO).filter((name) => !EXERCISES.some((move) => move.name === name)), []);
for (const move of EXERCISES) assert.ok(move.sets && move.min && move.max >= move.min && move.name.length <= 55 && move.cue.length <= 460, move.name);

// Every plan can be saved and read back unchanged, and every training day is worth showing up for.
function checkPlan(plan, label) {
  const started = { ...book, ...startPlan(book, plan, monday) };
  assert.deepEqual(reload(started), plainCopy(started), label);
  assert.ok(TRACKS[plan.track] && plan.name && plan.summary.length <= 300, label);
  assert.ok(plan.gym.some((day) => day.mode === "Rest"), label);
  for (const day of plan.gym.filter((entry) => entry.mode !== "Rest")) {
    const names = day.moves.map((move) => move.name),
      where = label + ", " + day.title;
    assert.ok(day.minutes >= 10 && day.minutes <= 90, where + " takes " + day.minutes);
    assert.ok(names.length >= (day.mode === "Strength" ? 4 : 1), where);
    assert.equal(new Set(names).size, names.length, where + " repeats an exercise");
    assert.ok(day.title.length <= 46 && day.focus.length <= 450, where);
  }
}
for (const type of TYPES) checkPlan(type, type.name);
for (const goal of GOALS) {
  const versions = Object.keys(BODY_TYPES).map((body) => goalPlan(goal, body));
  versions.forEach((plan, n) => checkPlan(plan, goal.name + " " + n));
  assert.equal(new Set(versions.map((plan) => JSON.stringify(plan.gym))).size, 3, goal.name + " differs by body type");
  // Larger builds never get running or jumping.
  for (const move of versions[2].gym.flatMap((day) => day.moves)) assert.ok(!INFO[move.name].impact, move.name);
}
for (const build of Object.keys(BUILDS))
  for (const days of [3, 4, 5, 6])
    for (const gear of [0, 1, 2])
      for (const level of [1, 2, 3]) {
        const plan = characterPlan({ name: "Test", build, focus: BUILDS[build].focus, days, gear, level }),
          label = [build, days, gear, level].join(" ");
        checkPlan(plan, label);
        assert.equal(plan.gym.filter((day) => day.mode !== "Rest").length, days, label);
        for (const move of plan.gym.flatMap((day) => day.moves)) assert.ok(INFO[move.name].gear <= gear && INFO[move.name].level <= level, label + ": " + move.name);
      }

// Characters: valid entries, forgiving search, and different looks give different weeks.
for (const { name, build, focus } of CHARACTERS) {
  assert.ok(BUILDS[build] && focus.length <= 3 && focus.every((key) => FOCUS[key]), name);
  assert.equal(searchCharacters(name)[0].name, name);
  assert.ok(searchCharacters(name)[0].exact, name);
}
for (const [typed, name] of [["spiderman", "Spider-Man"], ["SPIDER MAN", "Spider-Man"], ["batmn", "Batman"], ["the hulk", "Hulk"], ["tchalla", "Black Panther"], ["T'Challa", "Black Panther"], ["Clark Kent", "Superman"]])
  assert.equal(searchCharacters(typed)[0]?.name, name, typed);
assert.deepEqual(searchCharacters("someone nobody knows"), []);
assert.deepEqual(searchCharacters("  "), []);
const planFor = (typed) => characterPlan({ ...searchCharacters(typed)[0], days: 5, gear: 2, level: 2 });
assert.notDeepEqual(planFor("Hulk").gym, planFor("Spider-Man").gym);
assert.ok(count(planFor("The Flash").gym, "Cardio") > count(planFor("Hulk").gym, "Cardio"));
assert.match(planFor("Hulk").summary, /^Inspired by Hulk: /);

// Until a plan is chosen, the card describes the starter week.
assert.equal(activePlan(book).name, "Kestis strength plan");
assert.equal(activePlan(reload(book)).start, monday);

// Starting a plan changes the week, the description and the goal. Logged days, meals and other goals stay.
const today = "2027-01-06",
  run = { ...newRun(GYM_WEEK[0], 0), end: 1 },
  before = { ...book, goals: { ...book.goals, metric: true, protein: 120 }, days: { [monday]: { run }, "2027-01-08": { work: GYM_WEEK[0] } } },
  hulk = planFor("Hulk"),
  after = { ...before, ...startPlan(before, hulk, today) };
assert.equal(activePlan(after).name, "Hulk plan");
assert.equal(activePlan(after).start, today);
assert.deepEqual(after.plan.menu, before.plan.menu);
assert.equal(dayView(after, monday).work.title, GYM_WEEK[0].title);
assert.equal(dayView(after, "2027-01-08").work.title, GYM_WEEK[0].title);
assert.deepEqual(keptDates(after, today), ["2027-01-08"]);
assert.equal(dayView(after, "2027-01-11").work.title, hulk.gym[0].title);
assert.deepEqual([after.goals.start, after.goals.count, after.goals.all], [today, 12 * count(hulk.gym, "Strength"), false]);
assert.ok(after.goals.metric && after.goals.protein === 120);
assert.equal(goalForecast(after, today).done, 0);
assert.equal(startPlan(before, hulk, today, false).goals, before.goals);

// A plan with little lifting counts every workout, so the goal can still be reached.
const mobility = TYPES.find((type) => type.name === "Mobility"),
  loose = { ...before, ...startPlan(before, mobility, today) };
assert.deepEqual([loose.goals.all, loose.goals.count], [true, 60]);
assert.ok(goalForecast(loose, today).planned);

// Switching back returns the old week, description and goal, and switching again undoes that.
const restored = { ...after, ...restorePlan(after) };
assert.equal(activePlan(restored).name, "Kestis strength plan");
assert.deepEqual([restored.plan.gym, restored.goals], [before.plan.gym, before.goals]);
assert.deepEqual(reload(restored), plainCopy(restored));
assert.equal(activePlan({ ...restored, ...restorePlan(restored) }).name, "Hulk plan");

// Weeks people put together themselves.
assert.equal(trackFor(GYM_WEEK), "lift");
assert.equal(trackFor(mobility.gym), "mobility");
assert.equal(describeWeek(GYM_WEEK), "3 strength days and 3 cardio days a week \u00b7 about 35 min each");
assert.equal(describeWeek(Array(7).fill(GYM_WEEK[6])), "No training days yet");
console.log("Workout plans OK");
