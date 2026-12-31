// Weekly workout plans: the generator behind character and goal plans, the ready-made training types,
// and how a plan is put into the journal.
import { EXERCISES, GYM_WEEK, weeklyCredits } from "./model.js";
import { INFO, parseDose } from "./moves.js";
import { BUILDS } from "./characters.js";
import { warmupFor, warmupMinutes, warmSetsFor } from "./warmup.js";

// How a plan moves forward: [weeks, name, first week, what the guide says].
const TRACKS = {
  lift: [
    ["Weeks 1\u20132", "Learn the lifts", 1, "Start with light weights and leave a day between hard sessions where you can. Warm up with 5\u201310 easy minutes, then practice each movement with little resistance. Use one or two sets and stop with a few good reps left. For a new machine, ask staff to check your setup."],
    ["Weeks 3\u20136", "Add reps", 3, "Work toward every listed set. If the range is 8\u201312 reps, try 8 clean reps per set, then add one rep at the next session if you feel ready. Rest for the listed interval or longer if needed."],
    ["Weeks 7\u201312", "Add load", 7, "When you can reach the top of the range with good form for two sessions, try the smallest weight increase and return to the low end. If form slips or fatigue persists, use less weight or fewer sets. Stop for pain, dizziness or unusual shortness of breath."],
  ],
  skill: [
    ["Weeks 1\u20132", "Clean reps", 1, "Pick the easiest version of each movement that you can do well. Raise your hands, bend your knees or use your feet to help. Stop each set with two or three good reps left."],
    ["Weeks 3\u20136", "Add reps", 3, "Add a rep or a few seconds at a time until you reach the top of the range in every set. Keep the same version until then."],
    ["Weeks 7\u201312", "Harder versions", 7, "Once you own the top of the range for two sessions, move to a harder version and return to the low end. Change one exercise at a time. Rest longer for skills like handstands. Stop for joint pain."],
  ],
  cardio: [
    ["Weeks 1\u20132", "Build the habit", 1, "Keep every easy session easy enough to talk. Shorten a session or walk part of it before you skip it."],
    ["Weeks 3\u20136", "Add minutes", 3, "Add about 5 minutes to one or two sessions each week. Keep the hard days hard and the easy days easy."],
    ["Weeks 7\u201312", "Add pace", 7, "Add a round to your intervals or make the hard parts a little faster. Take a lighter week whenever your legs feel heavy for several days. Stop for chest pain, dizziness or unusual shortness of breath."],
  ],
  mobility: [
    ["Weeks 1\u20132", "Find your range", 1, "Move slowly and stay where you can breathe easily. A stretch should feel mild, never sharp."],
    ["Weeks 3\u20136", "Hold longer", 3, "Work toward the longer hold or the higher rep count. Relax a little further each time you breathe out."],
    ["Weeks 7\u201312", "Add control", 7, "Pause at the end of each range and tense the muscles you are stretching for a few seconds. Strength at the end of a range is what makes it last."],
  ],
  power: [
    ["Weeks 1\u20132", "Learn to land", 1, "Jump low and hold each landing for two seconds with bent knees. Use a soft, even surface. Stop when your landings get loud."],
    ["Weeks 3\u20136", "Add height", 3, "Jump a little higher or farther with full rest between sets. Every rep should be fast. Tired jumps do not count."],
    ["Weeks 7\u201312", "Add rebounds", 7, "Link two or three jumps and spend less time on the ground. Keep a day or two between jump sessions. Stop for shin, knee or heel pain."],
  ],
};

const KESTIS_PLAN = {
  name: "Kestis strength plan",
  summary: "Three full-body gym sessions build your back, shoulders, legs and grip. Easy conditioning days support endurance.",
  track: "lift",
  source: "character",
  gym: GYM_WEEK,
};
const REST_DAY = GYM_WEEK[6],
  LIBRARY = new Map(EXERCISES.map((move) => [move.name, move]));

const
  joinWords = (words) => (words.length > 1 ? words.slice(0, -1).join(", ") + " and " + words.at(-1) : (words[0] ?? ""));

// Warm-up, a minute to set up each exercise, then the sets with their rests. Rounded to 5 minutes.
// A warm-up set takes about a minute with its short rest.
function estimateMinutes(session) {
  const seconds = session.moves.reduce((sum, move) => {
    const mid = (move.min + move.max) / 2,
      work = move.unit === "min" ? mid * 60 : move.unit === "sec" ? mid : mid * 4;
    return sum + move.sets * (work + move.rest) + (move.unit === "min" ? 0 : 45);
  }, 0);
  return Math.max(10, Math.round((seconds / 60 + warmupMinutes(warmupFor(session)) + warmSetsFor(session).flat().length) / 5) * 5);
}
const makeDay = (title, mode, focus, moves) => ({ title, mode, minutes: estimateMinutes({ mode, moves }), focus, moves });

// Generator

// Main lifts come first in a day. Everything after them uses the `extra` range.
const STYLES = {
    heavy: { main: "4x4-6@150", extra: "3x8-10@90" },
    size: { main: "3x6-10@120", extra: "3x10-15@60" },
    athletic: { main: "3x5-8@120", extra: "3x8-12@60" },
    lean: { main: "3x8-12@75", extra: "3x12-15@45" },
  },
  FULL_DAYS = [
    ["squat", "chest", "lat", "shoulders", "core"],
    ["hinge", "shoulders", "row", "squat", "core"],
    ["squat", "row", "chest", "glutes", "carry"],
  ],
  UPPER_DAYS = [
    ["chest", "row", "shoulders", "lat", "triceps"],
    ["shoulders", "lat", "chest", "row", "biceps"],
  ],
  LOWER_DAYS = [
    ["squat", "hinge", "glutes", "calves", "core"],
    ["hinge", "squat", "glutes", "calves", "core"],
  ],
  PUSH_DAY = ["chest", "shoulders", "chest", "delts", "triceps"],
  PULL_DAY = ["lat", "row", "delts", "biceps", "carry"],
  FOCUS = {
    shoulders: { name: "Shoulders", areas: ["delts", "shoulders"], on: ["upper", "push"] },
    chest: { name: "Chest", areas: ["chest"], on: ["upper", "push"] },
    back: { name: "Back", areas: ["row", "lat"], on: ["upper", "pull"] },
    arms: { name: "Arms", areas: ["biceps", "triceps"], on: ["upper", "push", "pull"] },
    grip: { name: "Grip", areas: ["carry"], on: ["upper", "pull"] },
    core: { name: "Core", areas: ["core"], on: ["upper", "lower", "push", "pull"] },
    glutes: { name: "Glutes", areas: ["glutes"], on: ["lower"] },
    legs: { name: "Legs", areas: ["squat", "hinge"], on: ["lower"] },
  },
  // Weekday slots, Monday first. Strength days are spread out and the rest go in the gaps.
  STRENGTH_SLOTS = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5] },
  OTHER_SLOTS = { 1: [0, 4, 5, 1], 2: [1, 5, 4, 2], 3: [1, 5, 3], 4: [5, 2], 5: [3] };

function strengthDays(count) {
  const letter = (n, of) => (of > 1 ? " " + "ABC"[n] : "");
  if (count <= 3) return FULL_DAYS.slice(0, count).map((areas, n) => ({ title: "Full Body" + letter(n, count), on: "any", areas }));
  const upper = UPPER_DAYS.map((areas, n) => ({ title: "Upper Body" + letter(n, count === 4 ? 2 : 1), on: "upper", areas })),
    lower = LOWER_DAYS.map((areas, n) => ({ title: "Lower Body" + letter(n, count === 4 ? 2 : 1), on: "lower", areas }));
  return count === 4
    ? [upper[0], lower[0], upper[1], lower[1]]
    : [upper[0], lower[0], { title: "Push Day", on: "push", areas: PUSH_DAY }, { title: "Pull Day", on: "pull", areas: PULL_DAY }, { title: "Leg Day", on: "lower", areas: LOWER_DAYS[1] }];
}

// Builds seven days from a description of the person and the look.
//   strength: how many lifting days. other: the other days, by kind. focus: keys of FOCUS.
//   gear and level match INFO in moves.js. lowImpact leaves out running and jumping.
function buildWeek({ style, strength, other = [], focus = [], gear = 2, level = 1, power, finisher, bodyweight, run, lowImpact }) {
  const used = new Map(),
    focused = {},
    // New lifters start with moderate reps even on a heavy plan.
    dose = STYLES[level === 1 && style === "heavy" ? "size" : style];

  // Takes the exercise that suits this person best and has come up least this week.
  function take(area, day, slot) {
    let best = null,
      low = Infinity;
    for (const { name } of EXERCISES) {
      const info = INFO[name];
      if (info.area !== area || info.gear > gear || info.level > level || (lowImpact && info.impact) || day.includes(name)) continue;
      const score = (used.get(name) || 0) * 3 + (level - info.level) * 2 - (slot < 2 && info.load ? 2 : 0) + (bodyweight ? info.gear * 3 : (gear - info.gear) * 1.5) - (run && info.impact ? 6 : 0);
      if (score < low) [best, low] = [name, score];
    }
    if (best) {
      used.set(best, (used.get(best) || 0) + 1);
      day.push(best);
    }
    return best;
  }
  function fill(areas) {
    const day = [];
    areas.forEach((area, slot) => take(area, day, slot) || (area === "biceps" && take("lat", day, slot)));
    return day.map((name) => LIBRARY.get(name));
  }
  function prescribe(move, index) {
    const { area, gear: needs, load } = INFO[move.name],
      loaded = needs > 0 && move.unit === "reps" && !["core", "power"].includes(area) && load !== "own",
      opener = index < 2 && !!load,
      range = loaded && (opener || load !== "bar") ? parseDose(opener ? dose.main : dose.extra) : move,
      // Beginners do one set less of everything. Advanced lifters do one more of the lifts that open the day.
      sets = level === 1 ? Math.max(2, range.sets - 1) : range.sets + (level === 3 && index < 2 ? 1 : 0);
    return { ...move, min: range.min, max: range.max, rest: range.rest, sets };
  }
  // Alternates between a focus's areas through the week, and matches arm work to push and pull days.
  function focusArea(key, on) {
    if (key === "arms" && on === "push") return "triceps";
    if (key === "arms" && on === "pull") return "biceps";
    const { areas } = FOCUS[key];
    focused[key] = (focused[key] ?? -1) + 1;
    return areas[focused[key] % areas.length];
  }
  const lifting = strengthDays(strength).map(({ title, on, areas }) => {
    const extras = focus.filter((key) => on === "any" || FOCUS[key].on.includes(on)),
      slots = [...areas.slice(0, -1), ...extras.map((key) => focusArea(key, on)), areas.at(-1)],
      jump = power ? fill(["power"]) : [],
      moves = [...jump, ...fill(slots).map(prescribe), ...(finisher ? fill(["circuit"]).map((move) => ({ ...move, sets: level + 1 })) : [])];
    return makeDay(
      title,
      "Strength",
      { any: "Train your whole body, starting with the biggest lifts.", upper: "Train your chest, back, shoulders and arms.", push: "Train your chest, shoulders and triceps.", pull: "Train your back, biceps and grip.", lower: "Train your legs, hips and core." }[on] +
        (extras.length ? " There is extra work for your " + joinWords(extras) + "." : ""),
      moves,
    );
  });
  const minutes = (moves, count) => moves.map((move) => (["steady", "long", "interval"].includes(INFO[move.name].area) ? { ...move, min: count, max: count } : move)),
    KINDS = {
      steady: () => makeDay("Easy Cardio", "Cardio", "Keep a pace where you can talk. This helps you recover and builds your engine.", minutes(fill(["steady", "drill"]), 15 + 10 * level)),
      long: () => makeDay("Long & Easy", "Cardio", "Go slower than you think you need to. Time matters more than distance.", minutes(run && !lowImpact && level > 1 ? fill(["long"]) : fill(["steady"]), 25 + 10 * level)),
      interval: () => makeDay("Intervals", "Cardio", "Short, strong efforts with easy recovery between them.", minutes(fill(["interval", "drill"]), 15 + 5 * level)),
      circuit: () => makeDay("Conditioning Circuit", "Cardio", "Move from one exercise to the next at a pace you can repeat.", fill(["circuit", "circuit", "circuit", "core"])),
      mobility: () => makeDay("Mobility & Recovery", "Mobility", "Move slowly and breathe. Nothing here should hurt.", fill(["drill", "drill", "drill", "hold", "hold", "hold"])),
    },
    week = Array(7).fill(REST_DAY);
  lifting.forEach((day, n) => (week[STRENGTH_SLOTS[strength][n]] = day));
  other.forEach((kind, n) => (week[OTHER_SLOTS[strength][n]] = KINDS[kind]()));
  return week;
}

// Choose your character. `line` is what the look is known for, when Kestrel knows it.
function characterPlan({ name, line, build, focus, days, gear, level }) {
  const look = BUILDS[build],
    [strength, others] = look.split[days],
    label = name.trim();
  return {
    source: "character",
    name: label + " plan",
    summary: `Inspired by ${label}: ${line || look.line}.` + (focus.length ? ` Extra work goes to your ${joinWords(focus)}.` : ""),
    track: look.track,
    gym: buildWeek({ ...look, strength, other: Array.from({ length: others }, (_, n) => look.other[n % look.other.length]), focus, gear, level }),
  };
}

// Workout goal. Every goal has a version for each body type.
const BODY_TYPES = { slim: "Slim", medium: "Medium", large: "Larger" },
  GOALS = [
    {
      id: "muscle",
      name: "Build muscle",
      hint: "Add size with steady lifting volume",
      track: "lift",
      slim: { style: "size", strength: 4, focus: ["back", "chest", "legs"], level: 2, about: "Four lifting days and no scheduled cardio, so more of what you eat goes toward growth. Suits a slim build that finds it hard to gain." },
      medium: { style: "size", strength: 4, other: ["steady"], focus: ["shoulders", "arms"], level: 2, about: "Four lifting days with extra shoulder and arm work, plus one easy cardio day. Suits a medium build that wants more shape." },
      large: { style: "size", strength: 3, other: ["steady", "steady"], focus: ["back", "legs"], level: 1, lowImpact: true, about: "Three full-body days on supported lifts and two low-impact cardio days. Suits a larger build that wants muscle without extra strain on the joints." },
    },
    {
      id: "lean",
      name: "Lose fat",
      hint: "Keep muscle while you burn more",
      track: "lift",
      slim: { style: "size", strength: 3, other: ["steady"], focus: ["core", "glutes"], level: 1, about: "Three lifting days to hold on to muscle and one easy cardio day. Suits a slim build that wants to get firmer, not lighter." },
      medium: { style: "lean", strength: 3, other: ["interval", "steady"], focus: ["core"], level: 1, finisher: true, about: "Three brisk lifting days with a short finisher, one interval day and one easy cardio day. Suits a medium build that wants to lean out." },
      large: { style: "lean", strength: 3, other: ["steady", "steady", "mobility"], focus: ["back"], level: 1, lowImpact: true, about: "Three full-body days, two low-impact cardio days and a mobility day. No running or jumping. Suits a larger build that is getting started." },
    },
    {
      id: "strong",
      name: "Get stronger",
      hint: "Lift heavier on the big movements",
      track: "lift",
      slim: { style: "heavy", strength: 3, focus: ["back", "legs"], level: 2, about: "Three full-body barbell days with long rests and four days to recover. Suits a slim build that needs a base of strength." },
      medium: { style: "heavy", strength: 4, focus: ["back", "legs"], level: 2, about: "Two upper and two lower days built on barbell lifts. Suits a medium build that is ready for more weekly work." },
      large: { style: "heavy", strength: 3, other: ["steady", "mobility"], focus: ["back", "core"], level: 2, lowImpact: true, about: "Three barbell days, one low-impact cardio day and one mobility day. Suits a larger build with strength to use and conditioning to gain." },
    },
    {
      id: "endurance",
      name: "Build endurance",
      hint: "Go longer without getting tired",
      track: "cardio",
      slim: { style: "athletic", strength: 2, other: ["interval", "long", "steady"], focus: ["legs", "core"], level: 2, run: true, about: "Three running days and two strength days to keep your legs durable. Suits a slim build that takes well to running." },
      medium: { style: "lean", strength: 2, other: ["steady", "long", "interval"], focus: ["core"], level: 1, run: true, about: "Two easy sessions, one interval day and two strength days. Suits a medium build that is working up to regular running." },
      large: { style: "lean", strength: 2, other: ["steady", "long", "interval"], focus: ["glutes", "core"], level: 1, lowImpact: true, about: "Three low-impact cardio days on a bike or treadmill and two strength days. Suits a larger build that wants stamina without the pounding." },
    },
    {
      id: "wellbeing",
      name: "Feel fit and mobile",
      hint: "A bit of everything, easy to keep up",
      track: "lift",
      slim: { style: "size", strength: 2, other: ["mobility", "steady"], focus: ["back", "glutes"], level: 1, about: "Two strength days, one mobility day and one easy cardio day. Suits a slim build that wants strength for daily life." },
      medium: { style: "lean", strength: 2, other: ["mobility", "steady", "mobility"], focus: ["core"], level: 1, about: "Two strength days, two mobility days and one easy cardio day. Suits a medium build that sits a lot." },
      large: { style: "lean", strength: 2, other: ["steady", "mobility", "steady"], focus: ["back"], level: 1, lowImpact: true, about: "Two supported strength days, two low-impact cardio days and one mobility day. Suits a larger build that wants to move more comfortably." },
    },
  ];
function goalPlan(goal, bodyType) {
  const { about, ...week } = goal[bodyType];
  return { source: "goal", name: goal.name + " plan", summary: about, track: goal.track, gym: buildWeek({ gear: 2, ...week }) };
}

// Workout type. "Back squat 5x5@180" is an exercise from the library with its own sets, reps and rest.
const pick = (line) => {
    const [, name, dose] = line.match(/^(.+?)(?: (\d+x\S+))?$/),
      base = LIBRARY.get(name);
    if (!base) throw new Error("Unknown exercise: " + name);
    return dose ? { ...base, ...parseDose(dose) } : base;
  },
  day = (title, mode, focus, ...lines) => makeDay(title, mode, focus, lines.map(pick)),
  easyDay = day("Easy Cardio", "Cardio", "Keep a pace where you can talk. This helps you recover for the next hard day.", "Brisk walk 1x30m"),
  looseDay = day("Mobility & Recovery", "Mobility", "Move slowly and breathe. Nothing here should hurt.", "Cat-cow", "World\u2019s greatest stretch", "90/90 hip switch", "Couch stretch", "Child\u2019s pose"),
  TYPES = [
    {
      name: "Strength training",
      hint: "Three balanced gym days",
      summary: "Three full-body gym days cover every major movement with moderate reps. One easy cardio day rounds it out. A good first plan.",
      track: "lift",
      gym: [
        day("Squat & Press", "Strength", "Start with your legs while you are fresh, then press and pull.", "Goblet squat 3x8-10@90", "Dumbbell bench press 3x8-10@90", "Seated cable row 3x8-12@90", "Seated leg curl 2x10-12@75", "Front plank 3x20-40s@60"),
        REST_DAY,
        day("Hinge & Pull", "Strength", "Train the back of your body. Keep your spine still and move from your hips.", "Dumbbell Romanian deadlift 3x8-10@90", "Lat pulldown 3x8-12@90", "Dumbbell shoulder press 3x8-10@90", "Walking lunge 2x8-10@75", "Pallof press 2x8-10@60"),
        REST_DAY,
        day("Full Body", "Strength", "Repeat the main patterns with new exercises and finish with a carry.", "Leg press 3x8-12@90", "Incline dumbbell press 3x8-12@90", "One-arm dumbbell row 3x8-12@75", "Barbell hip thrust 3x8-12@90", "Farmer\u2019s carry 3x20-40s@75"),
        easyDay,
        REST_DAY,
      ],
    },
    {
      name: "Powerlifting",
      hint: "Heavier squat, bench and deadlift",
      summary: "Four days built around the squat, bench press and deadlift, with low reps and long rests. Best if you already know the barbell lifts.",
      track: "lift",
      gym: [
        day("Squat Day", "Strength", "Work up to your sets with several lighter warm-ups. Leave two reps in reserve.", "Back squat 5x5@180", "Barbell Romanian deadlift 3x6-8@150", "Bulgarian split squat 3x8-10@90", "Hanging knee raise 3x8-12@75"),
        day("Bench Day", "Strength", "Keep your upper back tight on every rep. Use a spotter or safety bars.", "Bench press 5x5@180", "Barbell row 4x6-8@120", "Overhead press 3x6-8@120", "Overhead dumbbell extension 3x10-12@60", "Face pull 3x12-15@60"),
        REST_DAY,
        day("Deadlift Day", "Strength", "Reset between reps. End the set when your back position changes.", "Deadlift 4x4@210", "Front squat 3x5-6@150", "Pull-up 3x5-8@120", "Side plank 3x20-40s@45"),
        day("Bench Volume", "Strength", "Lighter than Bench Day. Practice the pause and keep the bar moving evenly.", "Paused bench press 4x4-5@150", "Dumbbell bench press 3x8-10@90", "One-arm dumbbell row 4x8-10@75", "Dumbbell rear delt raise 3x12-15@60", "Hammer curl 3x10-12@60"),
        looseDay,
        REST_DAY,
      ],
    },
    {
      name: "Bodybuilding",
      hint: "Push, pull and legs for size",
      summary: "Push, pull and leg days with an upper and lower day to finish the week. Moderate weights and short rests give each muscle plenty of work.",
      track: "lift",
      gym: [
        day("Push", "Strength", "Chest, shoulders and triceps. Control the way down.", "Bench press 4x6-10@120", "Incline dumbbell press 3x8-12@90", "Machine shoulder press 3x8-12@90", "Dumbbell lateral raise 4x12-15@60", "Rope triceps pressdown 3x10-15@60"),
        day("Pull", "Strength", "Back and biceps. Lead each pull with your elbows.", "Lat pulldown 4x8-12@90", "Seated cable row 4x8-12@90", "Dumbbell pullover 3x10-12@75", "Face pull 3x12-15@60", "Dumbbell curl 3x10-15@60"),
        day("Legs", "Strength", "Quads, hamstrings, glutes and calves.", "Leg press 4x8-12@120", "Dumbbell Romanian deadlift 4x8-12@90", "Walking lunge 3x10-12@75", "Seated leg curl 3x10-15@60", "Standing calf raise 4x12-20@45"),
        REST_DAY,
        day("Upper Body", "Strength", "A second, lighter pass over your upper body.", "Dumbbell bench press 3x10-12@75", "One-arm dumbbell row 3x10-12@75", "Dumbbell shoulder press 3x10-12@75", "Dumbbell rear delt raise 3x12-15@60", "Hammer curl 3x10-12@60", "Overhead dumbbell extension 3x10-15@60"),
        day("Lower Body", "Strength", "Hips first, then finish your legs and core.", "Barbell hip thrust 4x8-12@90", "Goblet squat 3x10-15@75", "Bulgarian split squat 3x8-12@75", "Standing calf raise 4x12-20@45", "Hanging knee raise 3x8-12@60"),
        REST_DAY,
      ],
    },
    {
      name: "Calisthenics",
      hint: "Bodyweight strength and skills",
      summary: "Pull-ups, push-ups, single-leg work and holds. Four bodyweight days and one mobility day. All you need is a bar to hang from and a bench.",
      track: "skill",
      gym: [
        day("Push Skills", "Strength", "Start with the hardest press while your shoulders are fresh.", "Pike push-up 4x5-8@120", "Push-up 4x8-15@75", "Close-hand incline push-up 3x8-12@60", "Plank shoulder tap 3x8-12@60", "Hollow hold 3x15-30s@60"),
        day("Pull Skills", "Strength", "Use your feet to help if you cannot finish the reps cleanly.", "Pull-up 4x3-8@120", "Inverted row 4x6-12@75", "Chin-up 3x3-8@120", "Dead hang 3x20-45s@60", "Hanging knee raise 3x8-12@60"),
        REST_DAY,
        day("Legs & Core", "Strength", "Slow single-leg work makes light loads feel heavy.", "Split squat 4x8-12@75", "Single-leg hip hinge 3x8-12@60", "Single-leg glute bridge 3x8-12@60", "Standing calf raise 3x15-20@45", "Side plank 3x20-40s@45"),
        day("Full Body Flow", "Strength", "Lighter sets of everything. Focus on smooth, quiet reps.", "Foot-assisted pull-up 3x6-10@75", "Push-up 3x8-12@60", "Bodyweight squat 3x15-20@60", "Inverted row 3x8-12@75", "Hollow hold 3x15-30s@60"),
        looseDay,
        REST_DAY,
      ],
    },
    {
      name: "Plyometrics",
      hint: "Jumping, landing and speed",
      summary: "Two jumping days and one throwing day build spring and speed, with strength work to protect your joints. Best if you already train and your knees and ankles feel good.",
      track: "power",
      gym: [
        day("Jump & Land", "Strength", "Every rep is fast and every landing is quiet. Rest fully between sets.", "Pogo hop 3x15-20@60", "Box jump 4x3-5@120", "Broad jump 3x3-5@120", "Goblet squat 3x6-8@90", "Front plank 3x20-40s@60"),
        easyDay,
        day("Upper Body Power", "Strength", "Throw hard, then build the strength behind it. Your legs get a break.", "Medicine ball chest pass 4x6-8@75", "Medicine ball slam 4x6-10@75", "Push-up 3x8-12@75", "One-arm dumbbell row 3x8-10@75", "Side plank 2x20-40s@45"),
        REST_DAY,
        day("Side to Side", "Strength", "Hold each landing before you move again.", "Pogo hop 3x15-20@60", "Skater hop 4x5-6@90", "Squat jump 3x5-6@90", "Dumbbell Romanian deadlift 3x8-10@90", "Standing calf raise 3x12-15@45"),
        looseDay,
        REST_DAY,
      ],
    },
    {
      name: "HIIT",
      hint: "Short, hard intervals",
      summary: "Three short interval sessions with one strength day and one easy day between them. Sessions stay brief because the effort is high.",
      track: "cardio",
      gym: [
        day("Bodyweight Circuit", "Cardio", "Work hard for each set, then use the full rest.", "Jump rope 4x30-45s@45", "Bodyweight squat 4x15-20@40", "Mountain climber 4x20-40s@40", "Shadow boxing 4x40-60s@40"),
        easyDay,
        day("Strength Support", "Strength", "Steady lifting keeps your joints and muscles ready for the hard days.", "Goblet squat 3x8-12@75", "Incline push-up 3x8-12@60", "Seated cable row 3x8-12@75", "Glute bridge 3x12-15@60", "Dead bug 2x6-10@45"),
        REST_DAY,
        day("Bike Sprints", "Cardio", "Push hard for the short efforts and spin easily between them.", "Bike intervals 1x25m"),
        day("Power Circuit", "Cardio", "Stay smooth. Slow down before your form does.", "Kettlebell swing 4x12-15@60", "Step-up 4x30-45s@40", "Burpee 4x20-30s@60", "Front plank 3x20-40s@45"),
        REST_DAY,
      ],
    },
    {
      name: "Endurance",
      hint: "Running and steady cardio",
      summary: "Two easy sessions, one interval day and one long day build your engine. One strength day keeps your legs durable. Swap any run for cycling or rowing.",
      track: "cardio",
      gym: [
        day("Easy Run", "Cardio", "Stay at a pace where you can talk.", "Easy run 1x25m", "Ankle rocks"),
        day("Runner\u2019s Strength", "Strength", "Single-leg strength and calves help your knees and ankles cope with more miles.", "Split squat 3x8-12@60", "Dumbbell Romanian deadlift 3x8-12@75", "Standing calf raise 3x12-20@45", "One-arm dumbbell row 3x8-12@60", "Side plank 2x20-40s@45"),
        day("Intervals", "Cardio", "The hard minutes should feel strong, not desperate.", "Walk-run intervals 1x25m", "Hip mobility"),
        REST_DAY,
        day("Easy Cross-Training", "Cardio", "Give your legs a break from the ground.", "Stationary bike 1x30m"),
        day("Long Run", "Cardio", "Go slower than you think you need to. Walk whenever you like.", "Long run 1x45m"),
        REST_DAY,
      ],
    },
    {
      name: "Mobility",
      hint: "Hips, shoulders and spine",
      summary: "Four short sessions for your hips, shoulders, spine and ankles, plus one light strength day so new range comes with control. Little or no equipment.",
      track: "mobility",
      gym: [
        day("Hips & Ankles", "Mobility", "Open your hips and ankles for easier squats and stairs.", "Hip mobility", "90/90 hip switch", "Ankle rocks", "Couch stretch", "Deep squat hold"),
        day("Shoulders & Spine", "Mobility", "Loosen your upper back so your shoulders move freely.", "Cat-cow", "Thread the needle", "Wall slide", "Upper back rotations", "Child\u2019s pose"),
        REST_DAY,
        day("Strength in Range", "Strength", "Use the range you have opened. Move slowly.", "Goblet squat 3x8-10@75", "Dumbbell Romanian deadlift 3x8-10@75", "Plank shoulder tap 3x8-10@60", "Glute bridge 2x10-15@60", "Dead bug 2x6-10@45"),
        day("Full Body Flow", "Mobility", "Link the movements together and follow your breath.", "World\u2019s greatest stretch 3x4-6@20", "Downward dog 3x30-45s@20", "Chair pose", "Cat-cow", "Figure-four stretch"),
        day("Long Holds", "Mobility", "Settle into each position and let your breathing slow down.", "Couch stretch 2x45-90s@15", "Standing hamstring stretch 2x45-60s@15", "Figure-four stretch 2x45-90s@15", "Child\u2019s pose 2x60-90s@15"),
        REST_DAY,
      ],
    },
    {
      name: "Functional fitness",
      hint: "Lift, carry, swing and move",
      summary: "Mixed sessions of lifting, carrying, swinging and conditioning. Four varied days and a mobility day for strength you can use outside the gym.",
      track: "lift",
      gym: [
        day("Lift & Carry", "Strength", "Lift well, then carry with a tall posture.", "Goblet squat 4x8-10@75", "One-arm dumbbell row 3x8-12@75", "Farmer\u2019s carry 4x30-40s@60", "Push-up 3x8-12@60", "Side plank 2x20-40s@45"),
        day("Engine Day", "Cardio", "Settle into a pace you could hold for another round.", "Rowing intervals 1x20m", "Mountain climber 3x20-40s@40"),
        REST_DAY,
        day("Swing & Press", "Strength", "Snap your hips on the swings and keep the presses strict.", "Kettlebell swing 4x10-15@75", "Dumbbell shoulder press 3x8-10@75", "Walking lunge 3x8-12@75", "Inverted row 3x6-12@75", "Suitcase carry 3x20-40s@60"),
        day("Mixed Circuit", "Cardio", "Move from one exercise to the next without rushing.", "Step-up 4x30-45s@40", "Medicine ball slam 4x8-10@60", "Shadow boxing 4x40-60s@40", "Dead hang 3x15-40s@45"),
        looseDay,
        REST_DAY,
      ],
    },
  ].map((type) => ({ ...type, source: "type" }));

// Reading and changing the journal

const activePlan = (book) => book.plan.program ?? { ...KESTIS_PLAN, start: book.goals.start };

// "3 strength days and 2 cardio days a week · about 45 min each"
function describeWeek(gym) {
  const training = gym.filter((entry) => entry.mode !== "Rest"),
    kinds = ["Strength", "Cardio", "Mobility"].map((mode) => [training.filter((entry) => entry.mode === mode).length, mode.toLowerCase()]).filter(([count]) => count);
  if (!training.length) return "No training days yet";
  return joinWords(kinds.map(([count, kind]) => count + " " + kind + (count > 1 ? " days" : " day"))) + " a week \u00b7 about " + Math.round(training.reduce((sum, entry) => sum + entry.minutes, 0) / training.length / 5) * 5 + " min each";
}
// Phases and advice for a week someone put together themselves, from whatever it holds most of.
function trackFor(gym) {
  const count = (mode) => gym.filter((entry) => entry.mode === mode).length;
  return count("Strength") >= Math.max(count("Cardio"), count("Mobility")) ? "lift" : count("Cardio") >= count("Mobility") ? "cardio" : "mobility";
}
// A twelve-week session goal. Strength sessions are counted unless the plan has too few of them.
function goalFor(book, gym, today) {
  const plan = { ...book.plan, gym },
    all = book.goals.all || weeklyCredits(plan, false) < 2;
  return { start: today, count: Math.max(1, Math.min(365, 12 * weeklyCredits(plan, all))), all };
}
// Remembers the plan being replaced, so one tap brings it back.
const keepCurrent = ({ plan, goals: { start, count, all } }) => ({ gym: plan.gym, program: plan.program, goal: { start, count, all } });

// Returns the journal's new `plan` and `goals`. Logged days, dates with their own workout, meals and classes stay.
function startPlan(book, { gym, name, summary, track, source }, today, newGoal = true) {
  return {
    plan: { ...book.plan, gym, program: { source, name: name.trim(), summary: summary.trim(), track, start: today }, previous: keepCurrent(book) },
    goals: newGoal ? { ...book.goals, ...goalFor(book, gym, today) } : book.goals,
  };
}
function restorePlan(book) {
  const { gym, program, goal } = book.plan.previous;
  return { plan: { ...book.plan, gym, program, previous: keepCurrent(book) }, goals: { ...book.goals, ...goal } };
}
// Dates from today on that keep a workout of their own.
const keptDates = (book, today) => Object.keys(book.days).filter((date) => date >= today && (book.days[date].work || book.days[date].run));

export {
  TRACKS,
  KESTIS_PLAN,
  REST_DAY,
  FOCUS,
  BODY_TYPES,
  GOALS,
  TYPES,
  characterPlan,
  goalPlan,
  activePlan,
  describeWeek,
  trackFor,
  goalFor,
  startPlan,
  restorePlan,
  keptDates,
};
