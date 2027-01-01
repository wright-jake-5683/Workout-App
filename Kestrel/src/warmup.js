// Warm-ups, worked out from whatever a workout holds. Nothing is stored in the plan, so saved plans, custom
// workouts and new ones all get them. What someone ticks is kept in the run's `warm` list.
import { EXERCISES } from "./model.js";
import { INFO } from "./moves.js";

const drill = (name, dose, unit, cue, more) => ({ name, sets: 1, min: dose, max: dose, unit, rest: 0, cue, ...more }),
  known = (name, dose) => drill(name, dose, "reps", EXERCISES.find((move) => move.name === name).cue),
  PULSE = drill("Easy cardio", 5, "min", "Walk, pedal or row at a pace where you can still talk. No machine nearby? March in place and swing your arms. You should feel warmer, not tired."),
  // Part of the first exercise's own time, so it adds nothing to the session.
  EASY_START = drill("Easy start", 5, "min", "Do the first 5 minutes of your first exercise at its easiest pace, then build up. This is part of its time, not extra.", { within: true }),
  MARCH = drill("March in place", 2, "min", "Lift your knees gently and let your arms swing. Breathe slowly and loosen your shoulders."),
  ARM_CIRCLES = drill("Arm circles", 10, "reps", "Stand tall with your arms out. Start with small circles and make them bigger. Count reps in each direction."),
  LEG_SWINGS = drill("Leg swings", 10, "reps", "Hold a wall or rail. Swing one leg forward and back in a relaxed arc without arching your back. Count reps per side."),
  BLADE_SQUEEZE = drill("Shoulder blade squeeze", 10, "reps", "Let your arms hang. Draw your shoulder blades back and down, pause for a second, then let them slide forward."),
  SQUATS = known("Bodyweight squat", 10),
  HINGES = known("Bodyweight good morning", 10),
  BRIDGES = known("Glute bridge", 10),
  CAT_COW = known("Cat-cow", 8),
  WALL_SLIDES = known("Wall slide", 10),
  ANKLES = known("Ankle rocks", 10),
  BIRD_DOG = known("Bird dog", 6),
  // What gets each area ready, best first.
  READY = {
    squat: [SQUATS, ANKLES],
    hinge: [HINGES, BRIDGES],
    glutes: [BRIDGES, HINGES],
    calves: [ANKLES],
    chest: [ARM_CIRCLES, WALL_SLIDES],
    shoulders: [WALL_SLIDES, ARM_CIRCLES],
    delts: [ARM_CIRCLES, WALL_SLIDES],
    biceps: [ARM_CIRCLES],
    triceps: [ARM_CIRCLES],
    row: [BLADE_SQUEEZE, CAT_COW],
    lat: [BLADE_SQUEEZE, CAT_COW],
    core: [BIRD_DOG, CAT_COW],
    carry: [BLADE_SQUEEZE, BIRD_DOG],
    power: [SQUATS, LEG_SWINGS, ARM_CIRCLES],
    circuit: [SQUATS, ARM_CIRCLES, LEG_SWINGS],
    steady: [LEG_SWINGS, ANKLES],
    long: [LEG_SWINGS, ANKLES],
    interval: [LEG_SWINGS, ANKLES],
    drill: [CAT_COW, ARM_CIRCLES],
    hold: [CAT_COW, LEG_SWINGS],
  },
  // For workouts made of exercises Kestrel doesn't know.
  USUAL = { Strength: ["squat", "chest", "row"], Cardio: ["steady"], Mobility: ["drill"] },
  plain = (name) => name.trim().toLowerCase().replace(/\u2019/g, "'"),
  BY_NAME = new Map(Object.entries(INFO).map(([name, info]) => [plain(name), { name, ...info }])),
  infoFor = (move) => BY_NAME.get(plain(move.name));

// The general warm-up that opens a day: something to raise the pulse, then drills for what's coming.
function warmupFor(work) {
  if (work.mode === "Rest" || !work.moves.length) return [];
  const infos = work.moves.map(infoFor),
    planned = new Set(work.moves.map((move) => plain(move.name))),
    found = [...new Set(infos.filter(Boolean).map((info) => info.area))],
    areas = found.length ? found : USUAL[work.mode],
    limit = work.mode === "Strength" ? 3 : 2,
    drills = [];
  for (let turn = 0; turn < 3; turn++)
    for (const area of areas) {
      const next = READY[area][turn];
      if (next && drills.length < limit && !drills.includes(next) && !planned.has(plain(next.name))) drills.push(next);
    }
  if (work.mode === "Mobility") return [MARCH, ...drills];
  // Interval sessions already open with easy minutes of their own.
  if (work.mode === "Cardio" && infos[0]?.area === "interval") return drills;
  return [work.mode === "Cardio" && work.moves[0].unit === "min" && work.moves[0].min >= 10 ? EASY_START : PULSE, ...drills];
}
const warmupMinutes = (list) => Math.ceil(list.reduce((sum, item) => sum + (item.within ? 0 : item.unit === "min" ? item.min : 0.75), 0));

// Warm-up sets: [share of the working weight, reps], by how many there are.
const RAMPS = [[], [[0.5, 8]], [[0.5, 8], [0.7, 4]], [[0.4, 8], [0.6, 5], [0.8, 3]], [[0.4, 8], [0.55, 5], [0.7, 3], [0.85, 2]]],
  MAX_WARM_SETS = RAMPS.length - 1,
  // Raises and arm work are light enough to go without.
  PATTERN = { squat: "legs", hinge: "legs", glutes: "legs", chest: "push", shoulders: "push", row: "pull", lat: "pull" },
  // Exercises where a share of the working weight makes no sense.
  EASIER = {
    "Weighted pull-up": "Bodyweight",
    "Pull-up": "Feet assisted",
    "Chin-up": "Feet assisted",
    "Parallel bar dip": "Assisted",
    "Assisted pull-up": "More assistance",
    "Push-up": "Hands raised",
    "Decline push-up": "Feet on floor",
    "Kettlebell swing": "Lighter bell",
    "Medicine ball slam": "Easy throws",
    "Medicine ball chest pass": "Easy throws",
  },
  BARBELL = new Set(["Deadlift", "Paused bench press", "Back squat", "Front squat", "Barbell Romanian deadlift", "Bench press", "Overhead press", "Barbell row", "Barbell hip thrust"].map(plain));

// How many warm-up sets each exercise needs. Heavy lifts get the most, and less is needed once a muscle has worked.
function autoWarmSets(work) {
  const areas = new Set(),
    patterns = new Set();
  return work.moves.map((move) => {
    const info = infoFor(move),
      pattern = PATTERN[info?.area];
    if (!info || move.unit !== "reps") return 0;
    if (info.area === "power") {
      // Small hops are a warm-up already. Otherwise only the first jump or throw of the day needs one.
      if (info.name === "Pogo hop" || areas.has("power")) return 0;
      areas.add("power");
      return 1;
    }
    if (!pattern) return 0;
    const fresh = !patterns.has(pattern),
      repeat = areas.has(info.area),
      bar = info.load === "bar" || info.load === "own",
      full = bar ? (move.min <= 6 ? 3 : 2) : info.load ? (move.min <= 6 ? 2 : 1) : info.gear > 0 || info.level > 1 ? 1 : 0;
    patterns.add(pattern);
    areas.add(info.area);
    if (fresh || !full) return full;
    if (!info.load) return 0;
    return Math.max(bar || !repeat ? 1 : 0, full - (repeat ? 2 : 1));
  });
}
// The steps for each exercise: { share, reps } of the working weight, or { note, reps } for an easier version.
// `warmup` on an exercise is someone's own choice of how many.
function warmSetsFor(work) {
  if (work.mode === "Rest") return work.moves.map(() => []);
  const auto = autoWarmSets(work);
  return work.moves.map((move, n) => {
    const info = infoFor(move),
      ramp = RAMPS[Math.min(MAX_WARM_SETS, move.warmup ?? auto[n])],
      note = EASIER[info?.name] ?? (move.unit !== "reps" ? "Easy effort" : info?.area === "power" ? "Half effort" : info?.gear === 0 ? "Easier version" : null);
    return ramp.map(([share, reps]) => (note ? { note, reps: move.unit === "reps" ? Math.min(reps, move.min) : Math.max(1, Math.round(move.min / 2)) } : { share, reps: Math.min(reps, move.max) }));
  });
}
// A share of the working weight as something you can load: 5 lb or 2.5 kg steps, and never less than an empty bar.
function warmLoad(move, share, kg, metric) {
  const perUnit = metric ? 1 : 2.20462262,
    step = metric ? 2.5 : 5,
    bar = BARBELL.has(plain(move.name)) ? (metric ? 20 : 45) : 0,
    working = kg * perUnit;
  return Math.min(+working.toFixed(1), Math.max(bar, step, Math.round((working * share) / step) * step));
}
// "95 lb × 5" once a working weight is known, "60% × 5" before that.
function warmSetText(move, step, kg, metric) {
  const load = step.note ?? (kg ? warmLoad(move, step.share, kg, metric) + (metric ? " kg" : " lb") : Math.round(step.share * 100) + "%");
  return load + " \xD7 " + step.reps + (move.unit === "reps" ? "" : " " + move.unit);
}

// Ticks. Skipping counts as dealt with, so guided sets don't ask twice.
const drillKey = (item) => "drill:" + item.name,
  setKey = (move, step) => "set:" + move + ":" + step,
  SKIP_DRILLS = "skip:drills",
  skipKey = (move) => "skip:" + move,
  toggleWarm = (warm = [], key) => (warm.includes(key) ? warm.filter((entry) => entry !== key) : [...warm, key]);

// What guided sets should show before working set `set` of exercise `move`, or null.
function nextWarmup(run, move) {
  const warm = run.warm || [],
    started = run.sets.flat().some((set) => set.done);
  if (!started && !warm.includes(SKIP_DRILLS) && !warm.some((key) => key.startsWith("set:")) && warmupFor(run.work).some((item) => !warm.includes(drillKey(item)))) return { drills: true };
  if (run.sets[move].some((set) => set.done) || warm.includes(skipKey(move))) return null;
  const steps = warmSetsFor(run.work)[move],
    step = steps.findIndex((_, n) => !warm.includes(setKey(move, n)));
  return step < 0 ? null : { step, steps };
}

export { warmupFor, warmupMinutes, autoWarmSets, warmSetsFor, warmSetText, warmLoad, nextWarmup, toggleWarm, drillKey, setKey, skipKey, SKIP_DRILLS, MAX_WARM_SETS };
