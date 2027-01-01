import { z } from "zod";

const text = z.string().max(8192),
  amount = z.number().finite().nonnegative(),
  positive = amount.positive(),
  positiveInt = positive.int(),
  dayKey = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((e) => {
      const a = new Date(e + "T00:00:00Z");
      return Number.isFinite(+a) && a.toISOString().slice(0, 10) === e;
    }),
  moveSchema = z.object({
    name: text,
    demo: text.optional(),
    sets: positiveInt.max(15),
    min: positiveInt,
    max: positiveInt,
    unit: z.enum(["reps", "min", "sec"]),
    rest: amount,
    cue: text,
    // How many warm-up sets, when someone has chosen. Otherwise warmup.js decides.
    warmup: amount.int().max(4).optional(),
  }),
  workoutSchema = z.object({
    title: text,
    mode: z.enum(["Rest", "Strength", "Cardio", "Mobility"]),
    minutes: amount,
    focus: text,
    moves: z.array(moveSchema).max(20),
  }),
  mealSchema = z.object({
    name: text,
    slot: text,
    photo: z.number().int().min(-1).max(11),
    kcal: amount,
    p: amount,
    c: amount,
    f: amount,
    recipe: text,
    portions: positive,
  }),
  classSchema = z.object({
    title: text,
    minutes: positiveInt.max(360),
    format: z.enum(["Cycling", "Yoga", "HIIT", "Other"]),
    details: text,
    strength: z.boolean(),
  }),
  scheduledClassSchema = classSchema.extend({
    id: text,
    replace: z.boolean(),
    since: dayKey,
    log: z
      .object({
        minutes: positiveInt.max(360),
        notes: text,
      })
      .optional(),
  }),
  classListSchema = z
    .array(scheduledClassSchema)
    .max(12)
    .refine((e) => e.filter((a) => a.replace).length <= 1 && new Set(e.map((a) => a.id)).size === e.length),
  runSchema = z
    .object({
      work: workoutSchema,
      sets: z
        .array(
          z
            .array(
              z.object({
                reps: amount,
                kg: amount.nullable(),
                done: z.boolean(),
              }),
            )
            .max(15),
        )
        .max(20),
      start: amount,
      elapsed: amount,
      end: amount.optional(),
      restUntil: amount.optional(),
      restTotal: amount.optional(),
      restMove: amount.int().optional(),
      // Warm-ups ticked or skipped. They stay out of `sets`, so they never count as working sets.
      warm: z.array(text).max(200).optional(),
      notes: text,
    })
    .refine((e) => e.sets.length === e.work.moves.length && e.sets.every((a, t) => a.length === e.work.moves[t].sets)),
  intakeSchema = z
    .object({
      name: z.string().trim().min(1).max(100),
      slot: text,
      kind: z.enum(["Food", "Drink", "Water"]),
      unit: z.string().min(1).max(24),
      amount: positive.max(1e5),
      basis: positive.min(0.01).max(1e5),
      kcal: amount,
      p: amount,
      c: amount,
      f: amount,
    })
    .refine((e) => e.kind === "Food" || e.unit === "ml" || e.unit === "fl oz")
    .refine((e) => e.kind !== "Water" || !(e.kcal || e.p || e.c || e.f)),
  daySchema = z.object({
    served: z.record(z.string().regex(/^(?:[0-9]|1[0-9]|2[0-4])$/), positive).optional(),
    intake: z.array(intakeSchema).max(200).optional(),
    classes: classListSchema.optional(),
    work: workoutSchema.optional(),
    run: runSchema.optional(),
    foods: z.array(mealSchema).max(25).optional(),
    eaten: z.array(amount.int().max(24)).max(25).optional(),
    kg: positive.optional(),
    cm: positive.optional(),
    note: text.optional(),
  }),
  gymSchema = z.array(workoutSchema).length(7),
  // The chosen plan's name and description. Missing until someone picks a plan: the starter week has its own.
  programSchema = z.object({
    source: z.enum(["character", "goal", "type", "custom"]),
    name: text,
    summary: text,
    track: z.enum(["lift", "skill", "cardio", "mobility", "power"]),
    start: dayKey,
  }),
  planSchema = z.object({
    gym: gymSchema,
    program: programSchema.optional(),
    // The plan before this one, for switching back.
    previous: z
      .object({
        gym: gymSchema,
        program: programSchema.optional(),
        goal: z.object({ start: dayKey, count: positiveInt.max(365), all: z.boolean() }),
      })
      .optional(),
    menu: z.array(z.array(mealSchema).max(25)).length(7),
    classes: z.record(z.string().regex(/^[0-6]$/), classListSchema).optional(),
    extraClasses: z.array(classSchema).optional(),
  }),
  goalsSchema = z.object({
    start: dayKey,
    count: positiveInt.max(365),
    metric: z.boolean(),
    all: z.boolean(),
    cal: positive.optional(),
    protein: positive.optional(),
    waterMl: positive.optional(),
    body: z
      .object({
        start: dayKey,
        from: positive,
        to: positive,
        height: positive,
      })
      .refine((e) => e.from !== e.to)
      .optional(),
    energy: z
      .object({
        height: positive.max(300),
        age: positiveInt.max(120),
        sex: z.enum(["female", "male"]),
      })
      .optional(),
  }),
  wornSchema = z.object({ paint: text, lens: text, spark: text, scene: text, accessory: text, ability: text, friend: text, chassis: text }).partial(),
  gameSchema = z.object({
    since: dayKey,
    // One list for everything, from before each chassis kept its own record.
    owned: z.record(text, dayKey).optional(),
    equipped: wornSchema.optional(),
    chassis: text.optional(),
    builds: z.record(text, z.object({ built: dayKey, owned: z.record(text, dayKey), equipped: wornSchema, earned: z.number().finite() })).optional(),
    mark: amount.optional(),
    crates: z.record(text, text),
    spent: amount,
    bonus: amount,
    dry: amount.int(),
    // Battle prizes collected, by battle.
    prizes: z.record(text, amount).optional(),
  }).refine((game) => !game.builds || (game.mark != null && !!game.builds[game.chassis]), "Unknown chassis"),
  journalSchema = z.object({
    plan: planSchema,
    goals: goalsSchema,
    game: gameSchema.optional(),
    days: z.record(dayKey, daySchema),
  });
function parseJournal(e) {
  if (e.length > 32e6) {
    throw Error("File too large");
  }
  const a = JSON.parse(e);
  return journalSchema.parse(a);
}

export { parseJournal };
