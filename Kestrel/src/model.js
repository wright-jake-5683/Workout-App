import { MORE_EXERCISES } from "./moves.js";

const MEAL_SLOTS = ["Breakfast", "Lunch", "Dinner", "Snack"],
  WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  liftMove = (e, a, t = 8, l = 12, o = 90, s = "reps", u = 2) => ({
    name: e,
    sets: u,
    min: t,
    max: l,
    unit: s,
    rest: o,
    cue: a,
  }),
  cardioMove = (e, a, t) => liftMove(e, t, a, a, 0, "min", 1),
  LEG_PRESS = liftMove(
    "Leg press",
    "Place feet about shoulder-width apart. Keep your hips and back on the pad, lower slowly, then push through your whole foot. Keep your knees soft at the top.",
  ),
  CHEST_PRESS = liftMove(
    "Machine chest press",
    "Set handles at mid-chest. Keep shoulder blades on the pad, wrists straight and elbows slightly below shoulder height. Press smoothly, then return with control.",
  ),
  SEATED_ROW = liftMove(
    "Seated cable row",
    "Sit tall and brace. Draw the handle toward your lower ribs, pause, then reach forward without rocking your torso.",
  ),
  PULLDOWN = liftMove(
    "Lat pulldown",
    "Secure the thigh pad. With a comfortable grip, pull elbows down to your sides and bring the bar toward your upper chest. Return slowly without swinging.",
  ),
  LEG_CURL = liftMove(
    "Seated leg curl",
    "Line up knees with the machine pivot. Keep hips down and pull the roller toward the seat. Ease back to the start.",
    10,
    12,
    75,
  ),
  SHOULDER_PRESS = liftMove(
    "Machine shoulder press",
    "Set the handles just above your shoulders. Keep ribs down and back supported. Press up in a comfortable range, then lower slowly.",
  ),
  LATERAL_RAISE = liftMove(
    "Dumbbell lateral raise",
    "Use light weights. With soft elbows, lift slightly forward and out to shoulder level. Lower without shrugging or swinging.",
    10,
    15,
    60,
  ),
  WALK_CUE =
    "Walk at a pace where you can talk but singing is difficult. Start and finish with a few easier minutes. Reduce speed or time as needed.",
  GYM_WEEK = [
    {
      title: "Full Body Strength",
      mode: "Strength",
      minutes: 45,
      focus: "Build a base with supported pushes, pulls and leg work. Finish with shoulder and core control.",
      moves: [
        LEG_PRESS,
        CHEST_PRESS,
        PULLDOWN,
        LEG_CURL,
        LATERAL_RAISE,
        liftMove(
          "Dead bug",
          "Lie on your back with knees over hips, arms up. Slowly reach one arm and the opposite leg away while keeping your lower back steady. Alternate. Count reps per side.",
          6,
          10,
          60,
        ),
      ],
    },
    {
      title: "Cardio & Mobility",
      mode: "Cardio",
      minutes: 30,
      focus: "Use an easy pace to build endurance between strength days.",
      moves: [
        cardioMove("Incline treadmill walk", 20, WALK_CUE + " Use only a slight incline if comfortable."),
        cardioMove(
          "Hip mobility",
          5,
          "Use a stable support for gentle hip circles and slow alternating knee lifts. Switch sides frequently.",
        ),
        cardioMove(
          "Upper back rotations",
          5,
          "Lie on your side with knees bent and stacked. Open your top arm toward the opposite side, following it with your eyes. Move gently and switch sides halfway.",
        ),
      ],
    },
    {
      title: "Upper Body Focus",
      mode: "Strength",
      minutes: 45,
      focus: "Emphasize your back, chest and shoulders while keeping your legs active.",
      moves: [
        SEATED_ROW,
        SHOULDER_PRESS,
        liftMove(
          "Goblet squat",
          "Hold one light dumbbell at your chest. Sit back and down as far as you can comfortably, keeping heels down and knees in line with toes. Stand tall.",
        ),
        liftMove(
          "Incline dumbbell press",
          "Use a low incline. With feet planted and palms angled slightly inward, press above your chest. Lower until you feel a comfortable stretch.",
        ),
        liftMove(
          "Glute bridge",
          "Lie on your back with knees bent and feet flat. Brace gently, squeeze your glutes and lift your hips. Stop before your lower back arches.",
          10,
          15,
          60,
        ),
        liftMove(
          "Pallof press",
          "Set a cable at chest height. Stand sideways, hold the handle at your chest and press straight out without twisting. Return slowly. Count reps per side.",
          8,
          10,
          60,
        ),
      ],
    },
    {
      title: "Easy Cycling",
      mode: "Cardio",
      minutes: 25,
      focus: "Keep the effort comfortable. Save enough energy for tomorrow\u2019s lifts.",
      moves: [
        cardioMove(
          "Stationary bike",
          25,
          "Adjust the seat so your knee stays slightly bent at the bottom. Start at light resistance, then build to a pace where you can still speak. Ease off for the last few minutes.",
        ),
      ],
    },
    {
      title: "Legs & Core",
      mode: "Strength",
      minutes: 45,
      focus: "Train legs and trunk stability, then round out the week with a push, a pull and a loaded carry.",
      moves: [
        LEG_PRESS,
        liftMove(
          "Dumbbell Romanian deadlift",
          "Start very light. Soften your knees, send your hips back, and slide the weights down near your thighs. Stop before your back rounds. Stand by driving your hips forward. Ask a trainer to check your hinge.",
        ),
        CHEST_PRESS,
        SEATED_ROW,
        liftMove(
          "Farmer\u2019s carry",
          "Pick up two light dumbbells and walk slowly in a clear lane. Stay tall with ribs over hips and shoulders level. Set weights down with bent knees.",
          20,
          40,
          75,
          "sec",
        ),
        liftMove(
          "Front plank",
          "Rest on forearms and toes or knees. Keep hips in line with shoulders. Breathe normally and stop when your hips start to drop.",
          15,
          30,
          60,
          "sec",
        ),
      ],
    },
    {
      title: "Steady Endurance",
      mode: "Cardio",
      minutes: 30,
      focus: "Take your training outdoors or use the treadmill. Split the time into shorter walks if you prefer.",
      moves: [cardioMove("Brisk walk", 30, WALK_CUE)],
    },
    {
      title: "Rest & Recover",
      mode: "Rest",
      minutes: 0,
      focus: "Let your muscles recover. Keep meals regular and prioritize sleep. A gentle walk is optional if it feels good.",
      moves: [],
    },
  ],
  EXERCISES = [
    ...new Map(GYM_WEEK.flatMap((e) => e.moves).map((e) => [e.name, e])).values(),
    liftMove(
      "Assisted pull-up",
      "Use enough assistance for smooth reps. Pull elbows toward your ribs without swinging, then lower slowly. Record the assistance in your notes.",
      5,
      8,
    ),
    liftMove(
      "Cable biceps curl",
      "Use a low pulley. Keep elbows near your ribs and curl smoothly. Lower under control.",
      10,
      15,
      60,
    ),
    liftMove(
      "Rope triceps pressdown",
      "With elbows at your sides, press the rope down. Avoid leaning over it. Return slowly.",
      10,
      15,
      60,
    ),
    liftMove(
      "Incline push-up",
      "Use a stable raised surface. Keep your body in a straight line and bring your chest toward your hands, then press back up.",
      6,
      12,
      60,
    ),
    liftMove(
      "Bird dog",
      "On hands and knees, extend the opposite arm and leg while keeping your hips level. Return and switch. Count reps per side.",
      6,
      10,
      60,
    ),
    ...MORE_EXERCISES,
  ],
  recipe = (e, a, t, l, o, s, u) => ({
    name: a,
    photo: e,
    slot: MEAL_SLOTS[e % 4],
    kcal: t,
    p: l,
    c: o,
    f: s,
    recipe: u,
    portions: 1,
  }),
  RECIPES = [
    recipe(
      0,
      "Berry protein oats",
      525,
      32,
      68,
      15,
      "Cook \xBD cup dry oats with 1 cup 2% milk. Top with 150 g plain nonfat Greek yogurt, 1 cup berries and 1 tbsp almond butter.",
    ),
    recipe(
      1,
      "Chicken & rice bowl",
      655,
      47,
      77,
      19,
      "Layer 1\xBC cups cooked brown rice, 4 oz cooked chicken breast, 1 cup steamed broccoli, a handful of tomatoes and \xBC avocado. Finish with lemon and 1 tsp olive oil.",
    ),
    recipe(
      2,
      "Roasted salmon plate",
      660,
      41,
      63,
      27,
      "Serve a 5 oz cooked salmon fillet with 250 g roasted sweet potato and 1 cup green beans. Use 2 tsp olive oil for roasting. Season with lemon and pepper.",
    ),
    recipe(
      3,
      "Yogurt & granola",
      325,
      22,
      43,
      8,
      "Spoon 170 g plain Greek yogurt into a bowl. Top with \u2153 cup granola, \xBD cup raspberries and 1 tsp honey.",
    ),
    recipe(
      4,
      "Eggs & avocado toast",
      535,
      28,
      53,
      24,
      "Scramble 3 eggs in a nonstick skillet. Serve with 2 slices whole-grain toast, \xBC avocado and a small orange.",
    ),
    recipe(
      5,
      "Turkey avocado wrap",
      600,
      39,
      67,
      20,
      "Fill a large whole-wheat tortilla with 4 oz roast turkey, 2 tbsp hummus, spinach, tomato and \xBC avocado. Serve with a small apple.",
    ),
    recipe(
      6,
      "Turkey marinara pasta",
      685,
      46,
      83,
      19,
      "Toss 1\xBD cups cooked whole-grain pasta with 4 oz cooked lean ground turkey, \xBE cup marinara and a handful of spinach. Finish with 1 tbsp parmesan and 1 tsp olive oil.",
    ),
    recipe(
      7,
      "Apple & peanut butter",
      365,
      16,
      39,
      18,
      "Slice a medium apple and dip it in 2 tbsp peanut butter. Pair with 1 cup skim milk.",
    ),
    recipe(
      8,
      "Banana walnut oats",
      550,
      30,
      76,
      16,
      "Cook \xBD cup dry oats in 1 cup skim milk. Add a sliced banana, 150 g Greek yogurt, 2 tbsp chopped walnuts and cinnamon.",
    ),
    recipe(
      9,
      "Black bean burrito bowl",
      655,
      28,
      99,
      17,
      "Combine \xBE cup cooked rice, 1 cup cooked black beans, \xBD cup corn, \xBC avocado, salsa and \xBC cup grated cheddar. Finish with lime.",
    ),
    recipe(
      10,
      "Ginger tofu stir-fry",
      630,
      35,
      76,
      21,
      "Saut\xE9 200 g firm tofu in 2 tsp olive oil with ginger, broccoli and red pepper (2 cups). Add a splash of low-sodium soy sauce and serve over 1\xBC cups cooked rice.",
    ),
    recipe(
      11,
      "Hummus & pita",
      340,
      11,
      47,
      12,
      "Slice 1 whole-wheat pita into triangles. Serve with \xBC cup hummus and 1 cup carrot sticks.",
    ),
  ],
  MENU_ROTATION = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9, 10, 3],
    [0, 1, 6, 11],
    [4, 5, 2, 3],
    [8, 1, 10, 7],
    [0, 9, 6, 3],
  ],
  DEFAULT_PLAN = {
    gym: GYM_WEEK,
    menu: MENU_ROTATION.map((e) => e.map((a) => RECIPES[a])),
  },
  newJournal = (e) => ({
    plan: DEFAULT_PLAN,
    goals: {
      count: 36,
      metric: false,
      start: e,
      all: false,
    },
    days: {},
  });
const ML_PER_OZ = 29.5735295625,
  fluidMl = (e) => (e.unit === "ml" ? e.amount : e.unit === "fl oz" ? e.amount * ML_PER_OZ : 0),
  formatFluid = (e, a) => (a ? Math.round(e) + " ml" : +(e / ML_PER_OZ).toFixed(1) + " fl oz"),
  asPortions = (e) => ({
    ...e,
    portions: e.amount / e.basis,
  }),
  diaryCount = (e) => (e?.intake?.length || 0) + (e?.eaten?.length || 0),
  mealToEntry = (e) => ({
    name: e.name,
    slot: e.slot,
    kind: "Food",
    amount: e.portions,
    basis: 1,
    unit: "serving",
    kcal: e.kcal,
    p: e.p,
    c: e.c,
    f: e.f,
  });
function waterEntry(e, a) {
  return {
    name: "Water",
    kind: "Water",
    slot: "Drink",
    unit: a ? "ml" : "fl oz",
    basis: e,
    amount: e,
    kcal: 0,
    p: 0,
    c: 0,
    f: 0,
  };
}
const quickDrink = (e, a, t, l = 0, o = 0) => ({
    ...waterEntry(250, true),
    kind: "Drink",
    name: e,
    kcal: a,
    c: t,
    p: l,
    f: o,
  }),
  quickFood = (e, a, t, l, o, s, u = 1) => ({
    kind: "Food",
    slot: "Snack",
    name: e,
    kcal: a,
    p: t,
    c: l,
    f: o,
    unit: s,
    basis: u,
    amount: u,
  }),
  QUICK_PICKS = [
    quickDrink("2% milk", 129, 12, 9, 5),
    quickDrink("Chocolate milk (2%)", 190, 27, 8, 5),
    quickDrink("Orange juice", 116, 26, 2),
    quickDrink("Black coffee", 3, 0),
    quickDrink("Latte", 101, 7, 5, 6),
    quickDrink("Brewed tea", 3, 1),
    quickDrink("Lemon iced tea", 91, 23),
    quickDrink("Cola", 110, 28),
    quickDrink("Orange soda", 126, 32),
    quickFood("Roasted chicken breast", 119, 25, 0, 2, "g", 75),
    quickFood("Hard-boiled egg", 78, 6, 1, 5, "large"),
    quickFood("Cooked white rice", 109, 2, 24, 0, "g", 83),
    quickFood("Cooked brown rice", 115, 3, 24, 1, "g", 103),
    quickFood("Whole wheat bread", 86, 3, 16, 1, "slice"),
    quickFood("Baked Atlantic salmon", 155, 17, 0, 9, "g", 75),
    quickFood("Black beans, canned with liquid", 162, 11, 29, 1, "g", 178),
    quickFood("Natural peanut butter", 184, 7, 7, 16, "g", 31),
    quickFood("Almonds", 208, 8, 7, 18, "g", 36),
    quickFood("Plain instant oatmeal", 112, 4, 20, 2, "packet"),
    quickFood("Banana", 110, 1, 30, 0, "medium"),
    quickFood("Apple", 130, 1, 34, 0, "large"),
    quickFood("Avocado", 50, 1, 3, 4.5, "g", 30),
    quickFood("Cantaloupe", 50, 1, 12, 0, "g", 134),
    quickFood("Nectarine", 60, 1, 15, 0.5, "medium"),
  ];
function recentItems(e) {
  const a = new Set(),
    t = [];
  for (const l of Object.keys(e.days).sort().reverse())
    for (const o of [...(e.days[l].intake || [])].reverse()) {
      const s = o.kind + o.name.toLowerCase() + o.unit;
      if ((!a.has(s) && o.kind !== "Water" && (t.push(o), a.add(s)), t.length >= 30)) {
        return t;
      }
    }
  return t;
}
function servedMeal(e, a, t) {
  return {
    ...a[t],
    portions: e.served?.[t] ?? a[t].portions,
  };
}
function setMealLogged(e, a, t, l) {
  const o = (e.eaten || []).filter((u) => u !== t),
    s = {
      ...e.served,
    };
  delete s[t];
  if (l != null) {
    o.push(t);
    if (l !== a[t].portions) {
      s[t] = l;
    }
  }
  return {
    foods: a,
    eaten: o,
    served: Object.keys(s).length ? s : undefined,
  };
}
function shiftServed(e, a, t) {
  const l = {};
  for (const [o, s] of Object.entries(e.served || {})) {
    const u = Number(o);
    if (u !== a) {
      l[t && u > a ? u - 1 : u] = s;
    }
  }
  return Object.keys(l).length ? l : undefined;
}
const CLASSES = [
  {
    title: "The Ride",
    minutes: 45,
    format: "Cycling",
    strength: false,
    details: "Indoor cycling with climbs and fast sprint intervals on a stationary bike.",
  },
  {
    title: "GladiatorHIIT (HIITZone)",
    minutes: 45,
    format: "HIIT",
    strength: true,
    details: "A team-based strength and endurance workout with pushing, pulling, lifting and driving movements.",
  },
  {
    title: "Yoga Body Sculpt",
    minutes: 60,
    format: "Yoga",
    strength: false,
    details: "A strength-focused vinyasa flow for the glutes, thighs and core.",
  },
];
function dayPlan(e, a, t) {
  const l = e.days[a] || {},
    o = l.run?.work || l.work || e.plan.gym[t],
    s = e.plan.classes?.[t] || [],
    u = l.classes ?? s.filter((y) => y.since <= a && !(y.replace && (l.run || l.work))),
    n = !l.run && u.some((y) => y.replace),
    r = o.mode !== "Rest" && !n,
    d = r ? undefined : (u.find((y) => y.replace) ?? u[0]),
    f = (r ? o.minutes : 0) + u.reduce((y, c) => y + c.minutes, 0),
    x = (r || !!u.length) && (!r || !!l.run?.end) && u.every((y) => y.log);
  return {
    work: o,
    slots: u,
    regular: r,
    main: d,
    totalMinutes: f,
    finished: x,
    replaces: n,
  };
}
function plannedCredits(e, a, t, l) {
  return Number(a && (l || e.mode === "Strength")) + t.filter((o) => l || o.strength).length;
}
function loggedCredits(e, a) {
  return (
    Number(!!e.run?.end && (a || e.run.work.mode === "Strength")) +
    (e.classes?.filter((t) => t.log && (a || t.strength)).length || 0)
  );
}
function weeklyCredits(e, a) {
  return e.gym.reduce((t, l, o) => {
    const s = e.classes?.[o] || [];
    return t + plannedCredits(l, l.mode !== "Rest" && !s.some((u) => u.replace), s, a);
  }, 0);
}
function replaceClass(e, a, t) {
  const l = e.filter((s) => s.id !== a);
  if (!t) {
    return l;
  }
  if (t.replace && l.some((s) => s.replace)) {
    throw new Error("This day already has a substitute. Edit that class or add this one alongside it.");
  }
  if (l.some((s) => s.title.trim().toLowerCase() === t.title.trim().toLowerCase())) {
    throw new Error("This class is already on the schedule.");
  }
  if (l.length >= 12) {
    throw new Error("Remove a class before adding another.");
  }
  const o = e.findIndex((s) => s.id === a);
  l.splice(o < 0 ? l.length : o, 0, t);
  return l;
}
function scheduleClass(e, a, t, l, o, s) {
  const u = e.days[a] || {},
    { slots } = dayPlan(e, a, t);
  if (slots.find((_) => _.id === l)?.log) {
    throw new Error("Undo the class log before changing this class.");
  }
  if (o?.replace && u.run) {
    throw new Error("A workout is already logged or in progress. Add the class alongside it.");
  }
  const d = replaceClass(slots, l, o);
  if (!s) {
    return {
      day: {
        ...u,
        classes: d,
      },
    };
  }
  const f = e.plan.classes || {},
    x = f[t]?.find((_) => _.id === l),
    y = o
      ? {
          ...o,
          log: undefined,
          since: x?.since ?? a,
        }
      : undefined,
    c = replaceClass(f[t] || [], l, y),
    B = {
      ...e.plan,
      classes: {
        ...f,
        [t]: c,
      },
    },
    S = u.classes !== undefined || !!u.work || !!o?.log;
  return {
    plan: B,
    day: S
      ? {
          ...u,
          classes: d,
        }
      : undefined,
  };
}
const todayKey = (e = new Date()) =>
    [e.getFullYear(), String(e.getMonth() + 1).padStart(2, "0"), String(e.getDate()).padStart(2, "0")].join("-"),
  parseDay = (e) => new Date(e + "T12:00:00");
function addDays(e, a) {
  const t = parseDay(e);
  t.setDate(t.getDate() + a);
  return todayKey(t);
}
const daysBetween = (e, a) => Math.round((+parseDay(a) - +parseDay(e)) / 864e5),
  weekdayIndex = (e) => (parseDay(e).getDay() + 6) % 7,
  weekOf = (e) =>
    Array.from(
      {
        length: 7,
      },
      (a, t) => addDays(e, t - weekdayIndex(e)),
    ),
  formatDay = (
    e,
    a = {
      month: "short",
      day: "numeric",
    },
  ) => parseDay(e).toLocaleDateString("en-US", a),
  formatDate = (e) =>
    formatDay(e, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  roundTo = (e, a = 1) => +e.toFixed(a),
  showWeight = (e, a) => roundTo(a ? e : e * 2.20462262),
  toKg = (e, a) => (a ? e : e / 2.20462262),
  showLength = (e, a) => roundTo(a ? e : e / 2.54),
  toCm = (e, a) => (a ? e : e * 2.54),
  clampTo = (e, a = 0, t = 100) => Math.max(a, Math.min(t, e)),
  percentOf = (e, a) => (a > 0 ? clampTo((e / a) * 100) : 0),
  prescription = (e) => e.sets + " \xD7 " + e.min + (e.min === e.max ? "" : "\u2013" + e.max) + " " + e.unit,
  clockTime = (e) =>
    [
      Math.floor(e / 3600) || "",
      Math.floor((e % 3600) / 60)
        .toString()
        .padStart(2, "0"),
      Math.floor(e % 60)
        .toString()
        .padStart(2, "0"),
    ]
      .filter((a) => a !== "")
      .join(":"),
  sumMacros = (e, a) => {
    const t = (l) => Math.round(e.reduce((o, s, u) => o + (a && !a.includes(u) ? 0 : s[l] * s.portions), 0));
    return {
      kcal: t("kcal"),
      p: t("p"),
      c: t("c"),
      f: t("f"),
    };
  };
function newRun(e, a = Date.now()) {
  return {
    start: a,
    elapsed: 0,
    work: e,
    notes: "",
    sets: e.moves.map((t) =>
      Array.from(
        {
          length: t.sets,
        },
        () => ({
          kg: null,
          reps: t.min,
          done: false,
        }),
      ),
    ),
  };
}
const runSeconds = (e, a = Date.now()) => e.elapsed + (e.start ? Math.max(0, Math.floor((a - e.start) / 1e3)) : 0);
// Rest after a set. `move` is the exercise it follows, so the timer can say what's next.
const startRest = (seconds, move) => ({ restUntil: seconds ? Date.now() + 1e3 * seconds : 0, restTotal: seconds, restMove: move }),
  // The next unfinished set, staying on the exercise being rested from while it has sets left.
  nextSet = (run) => {
    const open = (list) => list?.some((set) => !set.done),
      move = open(run.sets[run.restMove]) ? run.restMove : run.sets.findIndex(open);
    return move < 0 ? null : { move, set: run.sets[move].findIndex((set) => !set.done) };
  },
  // The sets logged for an exercise the last time it was done before `date`.
  lastSets = (book, date, move) => {
    const same = (entry) => entry.name === move.name && entry.unit === move.unit,
      run = sortedDays(book).find(([day, entry]) => day < date && entry.run?.end && entry.run.work.moves.some(same))?.[1].run;
    return run?.sets[run.work.moves.findIndex(same)].filter((set) => set.done) ?? [];
  };
const endRun = (run) => ({ ...run, end: Date.now(), elapsed: runSeconds(run), start: 0, restUntil: 0 });
function dayView(e, a) {
  const t = e.days[a] || {},
    l = weekdayIndex(a),
    o = dayPlan(e, a, l),
    s = t.foods || e.plan.menu[l],
    u = t.eaten || [],
    n = t.intake || [],
    r = n.reduce((y, c) => y + (c.kind === "Water" ? fluidMl(c) : 0), 0),
    d = n.reduce((y, c) => y + (c.kind === "Food" ? 0 : fluidMl(c)), 0),
    f = sumMacros(s),
    x = sumMacros([...s.flatMap((y, c) => (u.includes(c) ? [servedMeal(t, s, c)] : [])), ...n.map(asPortions)]);
  return {
    day: t,
    intake: n,
    waterMl: r,
    drinksMl: d,
    ...o,
    foods: s,
    eaten: u,
    planned: f,
    logged: x,
    cal: e.goals.cal || f.kcal,
    protein: e.goals.protein || f.p,
  };
}
const sortedDays = (e) => Object.entries(e.days).sort(([a], [t]) => t.localeCompare(a));
function goalForecast(e, a) {
  let { start, count, all } = e.goals,
    s = sortedDays(e)
      .filter(([B]) => B >= start && B <= a)
      .flatMap(([B, S]) => Array(loggedCredits(S, all)).fill(B)),
    u = Math.max(0, Math.min(365, count) - s.length),
    n = weeklyCredits(e.plan, all),
    r = clampTo(Math.floor(daysBetween(start, a) / 7), 0, 4),
    d = s.filter((B) => B >= addDays(a, -r * 7) && B < a).length,
    f = r >= 2 ? d / r : null,
    x = "",
    y = "",
    c = u;
  if (!u) {
    y = x = s[s.length - count];
  } else {
    for (let B = 0; B <= 7 * Math.min(365, count) + 366; B++) {
      const S = addDays(a, B);
      if (S < start) {
        continue;
      }
      const { work, regular, slots } = dayPlan(e, S, weekdayIndex(S));
      if (
        ((c -= plannedCredits(
          work,
          regular && !e.days[S]?.run?.end,
          slots.filter((v) => !v.log),
          all,
        )),
        c <= 0)
      ) {
        x = S;
        break;
      }
    }
    if (((y = x), f === 0 && (y = ""), f && x)) {
      const B = addDays(a, Math.ceil((7 * u) / f) - 1);
      if (B > y) {
        y = B;
      }
    }
  }
  return {
    done: s.length,
    remaining: u,
    frequency: n,
    planned: x,
    estimate: y,
    rate: f,
    completeWeeks: r,
  };
}
function measurementLog(e, a) {
  return sortedDays(e)
    .filter(([, t]) => t[a] != null)
    .map(([t, l]) => ({
      day: t,
      v: l[a],
    }))
    .reverse();
}
// Rounded METs above rest, from the Compendium of Physical Activities. The resting burn already covers the first MET.
const ACTIVITY_METS = { Strength: 2.5, Cardio: 3.5, Mobility: 1.3, Rest: 0 },
  CLASS_METS = { Cycling: 7, HIIT: 7, Yoga: 1.8, Other: 4 };
function restingBurn(book, date) {
  const weights = measurementLog(book, "kg"),
    kg = weights.filter((entry) => entry.day <= date).at(-1)?.v ?? weights[0]?.v ?? book.goals.body?.from,
    { height, age, sex } = book.goals.energy || {},
    weight = kg ?? 75;
  // Mifflin-St Jeor when the profile is complete, otherwise about 22 kcal per kg. Both add 20% for a day's light movement.
  return {
    kg: weight,
    known: kg != null,
    detailed: kg != null && !!(height && age && sex),
    kcal: 1.2 * (height && age && sex ? 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161) : 22 * weight),
  };
}
// `health` is that day's { active, resting } from Apple Health, when there is any.
function energyOut(book, date, today, now = new Date(), health) {
  const { day, work, slots, regular } = dayView(book, date),
    rest = restingBurn(book, date),
    burn = (mets, minutes) => (mets * rest.kg * minutes) / 60,
    share = date < today ? 1 : date > today ? 0 : (now.getHours() * 60 + now.getMinutes()) / 1440;
  let done = 0,
    planned = 0;
  if (regular || day.run) {
    const sets = day.run?.sets.flat() || [],
      part = sets.length ? sets.filter((set) => set.done).length / sets.length : 0,
      // The timer can be left running or skipped by ticking sets from the plan, so keep it near the planned length.
      minutes = clampTo(day.run ? runSeconds(day.run) / 60 : 0, work.minutes * part * 0.6, work.minutes * part * 1.4);
    done += burn(ACTIVITY_METS[work.mode], minutes);
    if (!day.run?.end) planned += Math.max(0, burn(ACTIVITY_METS[work.mode], work.minutes * (1 - part)));
  }
  for (const slot of slots) {
    if (slot.log) done += burn(CLASS_METS[slot.format], slot.log.minutes);
    else planned += burn(CLASS_METS[slot.format], slot.minutes);
  }
  if (date <= today && health?.active > 0) {
    // Health's active energy already includes everyday movement, so the estimate drops its extra 20%.
    const base = rest.kcal / 1.2,
      measured = health.resting >= base * share * 0.7,
      resting = Math.round(measured ? health.resting : base * share),
      // Active energy may already include a logged workout, so take the larger and never add them.
      // The logged one wins when nothing tracked the session, like a phone left in a locker.
      training = Math.round(Math.max(health.active, done));
    return {
      ...rest,
      source: "health",
      measured,
      logged: done > health.active,
      resting,
      training,
      soFar: resting + training,
      fullDay: Math.round(resting + training + (date < today ? 0 : base * (1 - share) + planned)),
    };
  }
  return {
    ...rest,
    source: "estimate",
    resting: Math.round(rest.kcal * share),
    training: Math.round(done),
    soFar: Math.round(rest.kcal * share) + Math.round(done),
    fullDay: Math.round(rest.kcal + done + (date < today ? 0 : planned)),
  };
}
function weightForecast(e, a) {
  const t = e.goals.body;
  if (!t) {
    return;
  }
  let { start, from, to, height } = t,
    n = measurementLog(e, "kg").filter((I) => I.day >= start && I.day <= a),
    r = n.at(-1)?.v ?? from,
    d = Math.sign(to - from),
    f = (to - r) * d,
    x = clampTo((100 * (r - from)) / (to - from)),
    y = {
      current: r,
      percent: x,
      records: n,
      from,
      to,
    };
  if (Math.min(r, from, to) / Math.pow(height / 100, 2) < 18.5) {
    return {
      ...y,
      message:
        "A weight estimate isn\u2019t appropriate at this height and weight. Check your entries and seek individual advice.",
      range: null,
    };
  }
  if (f <= 0) {
    return {
      ...y,
      message: "Target crossed. Review your goal before making any changes.",
      range: null,
    };
  }
  let c = Math.min(d === 1 ? 0.0025 * r : 0.005 * r, 0.45),
    B = c,
    S = d === 1 ? Math.min(0.001 * r, c * 0.6) : c * 0.5,
    _ = "Planning range from your latest weight. Log at least 4 measurements spanning 14 days to see a trend.",
    h = n.filter((I) => daysBetween(I.day, a) <= 35);
  if (h.length >= 4 && daysBetween(h[0].day, h.at(-1).day) >= 14 && daysBetween(h.at(-1).day, a) <= 10) {
    const I = h.map((E) => daysBetween(h[0].day, E.day) / 7),
      A = I.reduce((E, z) => E + z) / I.length,
      W = h.reduce((E, z) => E + z.v, 0) / I.length,
      M = h.reduce((E, z, F) => E + (I[F] - A) * (z.v - W), 0) / I.reduce((E, z) => E + (z - A) ** 2, 0);
    if (M * d < 0.02) {
      return {
        ...y,
        message:
          "Your recent trend is flat or moving away from this goal. A finish date would be unreliable. Check back after a few more weigh-ins.",
        range: null,
      };
    }
    B = Math.min(c, 1.25 * M * d);
    S = Math.min(c * 0.75, 0.75 * M * d);
    _ =
      "Based on your recent trend of " +
      (M > 0 ? "+" : "") +
      roundTo(M * (e.goals.metric ? 1 : 2.20462), 2) +
      (e.goals.metric ? " kg" : " lb") +
      "/week. Fast changes are capped in the forecast.";
  } else {
    if (n.length && daysBetween(n.at(-1).day, a) > 10) {
      _ = "Planning range only. Log a fresh weight to update the estimate.";
    }
  }
  const L = Math.ceil((7 * f) / B),
    v = Math.ceil((7 * f) / S);
  return v > 730
    ? {
        ...y,
        message: "This goal is too far out to forecast reliably. Try a smaller milestone and review your trend in four weeks.",
        range: null,
      }
    : {
        ...y,
        message: _,
        range: {
          early: addDays(a, L),
          late: addDays(a, v),
          first: L,
          last: v,
          fast: B,
          slow: S,
        },
      };
}

export {
  weeklyCredits,
  endRun,
  startRest,
  nextSet,
  lastSets,
  fluidMl,
  restingBurn,
  energyOut,
  dayView,
  newRun,
  percentOf,
  weekOf,
  formatDay,
  addDays,
  WEEKDAYS,
  setMealLogged,
  goalForecast,
  formatDate,
  weekdayIndex,
  EXERCISES,
  CLASSES,
  scheduleClass,
  newJournal,
  todayKey,
  prescription,
  GYM_WEEK,
  runSeconds,
  showWeight,
  toKg,
  clockTime,
  sortedDays,
  MEAL_SLOTS,
  mealToEntry,
  servedMeal,
  diaryCount,
  sumMacros,
  asPortions,
  roundTo,
  formatFluid,
  waterEntry,
  recentItems,
  QUICK_PICKS,
  RECIPES,
  ML_PER_OZ,
  shiftServed,
  showLength,
  measurementLog,
  daysBetween,
  toCm,
  weightForecast,
};
