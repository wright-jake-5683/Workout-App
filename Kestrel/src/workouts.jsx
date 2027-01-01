import { useState, useRef, useEffect } from "react";
import {
  PencilIcon,
  ChevronDownIcon,
  BookOpenIcon,
  DumbbellIcon,
  TimerIcon,
  PlusIcon,
  ChevronUpIcon,
  Trash2Icon,
  PauseIcon,
  PlayIcon,
  CheckIcon,
  Clock3Icon,
  PackageIcon,
  UndoIcon,
} from "lucide-react";
import { useApp, useDay, useWorkoutAction, SectionHead, WeeklySchedule, Sheet, RepeatChoice, MODE_ICONS, Meter } from "./ui.jsx";
import { WorkoutCover, DemoPreview } from "./today.jsx";
import { DemoButton, BrowseDemos, DemoPicker } from "./demos/player.jsx";
import { demoForMove } from "./demos/library.js";
import {
  prescription,
  WEEKDAYS,
  weekdayIndex,
  formatDay,
  GYM_WEEK,
  EXERCISES,
  runSeconds,
  newRun,
  endRun,
  showWeight,
  toKg,
  clockTime,
  lastSets,
} from "./model.js";
import { INFO } from "./moves.js";
import { ClassPanel } from "./classes.jsx";
import { crateStatus } from "./game.js";
import { MAX_WARM_SETS, SKIP_DRILLS, autoWarmSets, nextWarmup, setKey, skipKey, toggleWarm, warmSetText } from "./warmup.js";
import { DrillList, WarmSets, WarmupPanel, useWarm, useWorkingKg } from "./prepare.jsx";
import { RestTimer, beginRest } from "./rest.jsx";

// Ticks the next set from the plan, starting the session if needed.
function useSetTap() {
  const { patch, d: date, today, toast } = useApp(),
    { day, work } = useDay();
  return {
    complete(index) {
      if (date > today) return toast("You can log this workout on " + formatDay(date) + ".");
      const run = day.run || newRun(work),
        next = run.sets[index].findIndex((set) => !set.done);
      if (run.end || next < 0) return;
      const left = run.sets.flat().filter((set) => !set.done).length - 1,
        kg = run.sets[index][next].kg ?? run.sets[index][next - 1]?.kg ?? null;
      patch({
        run: {
          ...run,
          sets: run.sets.map((list, n) => (n === index ? list.map((set, m) => (m === next ? { ...set, kg, done: true } : set)) : list)),
          ...beginRest(left ? run.work.moves[index].rest : 0, index),
        },
      });
    },
    undo(index) {
      const last = day.run.sets[index].findLastIndex((set) => set.done);
      patch({ run: { ...day.run, restUntil: 0, sets: day.run.sets.map((list, n) => (n === index ? list.map((set, m) => (m === last ? { ...set, done: false } : set)) : list)) } });
    },
  };
}
function SetButton({ move, sets, locked, onTap }) {
  const done = sets.filter((set) => set.done).length,
    full = done === sets.length;
  return (
    <button
      type="button"
      className={"setButton" + (full ? " full" : "")}
      disabled={locked || full}
      aria-label={full ? move.name + ", all sets done" : "Complete set " + (done + 1) + " of " + sets.length + ", " + move.name}
      onClick={onTap}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        {sets.map((set, n) => {
          const gap = sets.length > 1 ? 5 : 0,
            size = 100 / sets.length;
          return (
            <circle
              key={n}
              cx="24"
              cy="24"
              r="21"
              pathLength="100"
              className={set.done ? "lit" : ""}
              strokeDasharray={size - gap + " " + (100 - size + gap)}
              strokeDashoffset={-(n * size + gap / 2)}
            />
          );
        })}
      </svg>
      {full ? (
        <CheckIcon />
      ) : (
        <span>
          {done}
          <small>/{sets.length}</small>
        </span>
      )}
    </button>
  );
}
function WorkoutTrack() {
  const { d: date, today, state, open, patch } = useApp(),
    { day, work } = useDay(),
    sets = (day.run || newRun(work, 0)).sets,
    total = sets.flat().length,
    done = sets.flat().filter((set) => set.done).length,
    status = crateStatus(state, date, "train");
  if (date > today || !total) return null;
  return (
    <section className={"track" + (done === total ? " complete" : "")}>
      <div className="row">
        <strong>
          {status === "opened" ? "Crate opened" : status === "ready" ? "You earned a crate" : done === total ? "Every set done" : done ? total - done + " sets to your crate" : "Tap a ring after each set"}
        </strong>
        <span className="muted numeric">
          {done}
          {" / "}
          {total}
          {" sets"}
        </span>
      </div>
      <div className="trackLine" aria-hidden="true">
        {sets.map((list, n) => (
          <span key={n} style={{ flex: list.length }}>
            {list.map((set, m) => (
              <i key={m} className={set.done ? "lit" : ""} />
            ))}
          </span>
        ))}
        <PackageIcon className={status} />
      </div>
      {status === "ready" ? (
        <button className="primary full" onClick={() => open("crate", -1, date + ":train")}>
          <PackageIcon />
          Open crate
        </button>
      ) : done === total && !day.run?.end ? (
        <button className="primary full" onClick={() => patch({ run: endRun(day.run) })}>
          <CheckIcon />
          Finish workout
        </button>
      ) : null}
    </section>
  );
}
function WorkoutsPage() {
  const { open, d: date, today, patch } = useApp(),
    { work, day, main } = useDay(),
    { rest } = useWorkoutAction(),
    { complete, undo } = useSetTap(),
    sets = (day.run || newRun(work, 0)).sets,
    listed = !main || !!day.run;
  return (
    <>
      <div className="gridpage">
        <div className="stack">
          <WorkoutCover />
          {listed && !rest && <WarmupPanel key={date} />}
          {listed && (
            <section className="planList">
              <SectionHead title={rest ? "Recovery" : "Exercise plan"}>
                {!day.run && (
                  <button className="link" onClick={() => open("work")}>
                    <PencilIcon />
                    Edit
                  </button>
                )}
              </SectionHead>
              {rest && <p>{work.focus}</p>}
              {!rest && (
                <>
                  <WorkoutTrack />
                  <div className="list">
                    {work.moves.map((s, u) => (
                      <div key={u} className={"exerciseLine" + (sets[u].every((set) => set.done) ? " cleared" : "")}>
                        <details>
                          <summary>
                            <DemoPreview small demo={demoForMove(s)} />
                            <span>
                              <strong>{s.name}</strong>
                              <small>
                                {prescription(s)}
                                {s.rest ? " \xB7 " + s.rest + "s rest" : ""}
                              </small>
                            </span>
                          </summary>
                          <p>{s.cue || "Move at a controlled pace through a comfortable range."}</p>
                          <div className="lineTools">
                            <DemoButton move={s} />
                            {day.run && !day.run.end && sets[u].some((set) => set.done) && (
                              <button type="button" className="link" onClick={() => undo(u)}>
                                <UndoIcon />
                                Undo last set
                              </button>
                            )}
                            {day.run && !day.run.end && s.rest > 0 && (
                              <button type="button" className="link" onClick={() => patch({ run: { ...day.run, ...beginRest(s.rest, u) } })}>
                                <TimerIcon />
                                Start rest
                              </button>
                            )}
                            {day.run && (
                              <button type="button" className="link" onClick={() => open("session")}>
                                <PencilIcon />
                                Weight and reps
                              </button>
                            )}
                          </div>
                        </details>
                        <SetButton move={s} sets={sets[u]} locked={!!day.run?.end || date > today} onTap={() => complete(u)} />
                        <WarmSets index={u} />
                      </div>
                    ))}
                  </div>
                  <details className="prep">
                    <summary>
                      Training notes
                      <ChevronDownIcon />
                    </summary>
                    <p>{work.focus}</p>
                    {work.mode === "Strength" && (
                      <p className="callout">
                        Warm-up sets show a share of the weight you’ll use for your working sets, or the weight itself once Kestrel
                        knows it. They don’t count toward your sets. Pick a load that leaves you able to do 2–3 more clean reps. One
                        working set per exercise is fine to start.
                      </p>
                    )}
                  </details>
                </>
              )}
            </section>
          )}
        </div>
        <div className="stack">
          <ClassPanel />
          <WeeklySchedule />
        </div>
      </div>
      <section className="moreHelp">
        <h2>Additional Help</h2>
        <BrowseDemos />
      </section>
    </>
  );
}
function WorkoutOptions() {
  const { go, open, d: t } = useApp(),
    { day, work } = useDay();
  return (
    <Sheet title={work.title}>
      <p>
        {WEEKDAYS[weekdayIndex(t)]}
        {" \xB7 "}
        {formatDay(t)}
        {" \xB7 "}
        {work.mode}
      </p>
      <button className="secondary" onClick={() => go("Workouts", t)}>
        <DumbbellIcon />
        View workout plan
      </button>
      {day.run ? (
        <button className="secondary" onClick={() => open("session")}>
          <TimerIcon />
          {day.run.end ? "View saved workout" : "Resume session"}
        </button>
      ) : (
        <button className="secondary" onClick={() => open("work")}>
          <PencilIcon />
          Edit or swap workout
        </button>
      )}
      <button className="secondary" onClick={() => open("classes")}>
        <PlusIcon />
        Add or substitute a class
      </button>
      <button className="secondary" onClick={() => open("guide")}>
        <BookOpenIcon />
        Training guide
      </button>
    </Sheet>
  );
}
const BLANK_MOVE = {
  name: "",
  sets: 2,
  min: 8,
  max: 12,
  unit: "reps",
  rest: 90,
  cue: "",
};
const EXERCISE_GROUPS = [
  ["Legs and hips", ["squat", "hinge", "glutes", "calves"]],
  ["Chest, shoulders and arms", ["chest", "shoulders", "delts", "biceps", "triceps"]],
  ["Back", ["row", "lat"]],
  ["Core and grip", ["core", "carry"]],
  ["Power", ["power"]],
  ["Cardio", ["steady", "long", "interval", "circuit"]],
  ["Mobility", ["drill", "hold"]],
];
// What still has to be fixed before a workout can be saved, or null. `move` is the exercise to open.
function workoutProblem(work) {
  if (!work.title.trim()) return { text: "Name this workout first." };
  if (work.mode === "Rest") return null;
  if (!work.minutes || !work.moves.length) return { text: "Add a duration and at least one exercise." };
  const move = work.moves.findIndex((z) => !z.name.trim() || !z.sets || !z.min || z.max < z.min);
  return move < 0 ? null : { move, text: "Check exercise " + (move + 1) + ". Add a name and make sure the high target is at least the low target." };
}
const tidyWorkout = (work) => (work.mode === "Rest" ? { ...work, minutes: 0, moves: [] } : work);
// The browser can't point at a field inside a closed exercise, so open the first one it complains about.
function openInvalidMove(event, setOpenMove) {
  const details = event.target.closest("details");
  if (!details) return;
  setOpenMove(Array.from(event.currentTarget.querySelectorAll("details")).indexOf(details));
  details.open = true;
}
// Name, type, length, notes and exercises. Used for one date and for each day of a custom plan.
function WorkoutFields({ work: r, change: h, openMove: y, setOpenMove: c }) {
  const _ = useRef(null),
    A = r.mode === "Rest",
    autoWarm = autoWarmSets(r);
  function L(M, E) {
    h({
      moves: r.moves.map((z, F) =>
        M === F
          ? {
              ...z,
              ...E,
            }
          : z,
      ),
    });
  }
  function v(M) {
    c(r.moves.length);
    h({
      moves: [...r.moves, M],
    });
    setTimeout(
      () =>
        _.current?.scrollIntoView({
          block: "center",
        }),
      60,
    );
  }
  function I(M, E) {
    const z = [...r.moves];
    [z[M], z[E]] = [z[E], z[M]];
    h({
      moves: z,
    });
    c(E);
  }
  return (
    <>
      <label>
        Workout name
        <input
          value={r.title}
          required
          maxLength={46}
          onChange={(M) =>
            h({
              title: M.target.value,
            })
          }
        />
      </label>
      <div className="two">
        <label>
          Type
          <select
            value={r.mode}
            onChange={(M) =>
              h({
                mode: M.target.value,
              })
            }
          >
            {Object.keys(MODE_ICONS).map((M) => (
              <option key={M}>{M}</option>
            ))}
          </select>
        </label>
        {!A && (
          <label>
            Minutes
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={360}
              required
              value={r.minutes || ""}
              onChange={(M) =>
                h({
                  minutes: +M.target.value,
                })
              }
            />
          </label>
        )}
      </div>
      <label>
        Focus or notes
        <textarea
          maxLength={450}
          rows={2}
          value={r.focus}
          onChange={(M) =>
            h({
              focus: M.target.value,
            })
          }
        />
      </label>
      {!A && (
        <>
          <h3>Exercises</h3>
          {r.moves.map((M, E) => (
            <details key={E} className="moveedit" ref={y === E ? _ : null} open={y === E}>
              <summary
                onClick={(z) => {
                  z.preventDefault();
                  c(y === E ? null : E);
                }}
              >
                <span>
                  <strong>{M.name || "New exercise"}</strong>
                  <small>{prescription(M)}</small>
                </span>
                <ChevronDownIcon />
              </summary>
              <div className="stack">
                <label>
                  Exercise name
                  <input
                    maxLength={55}
                    required
                    value={M.name}
                    onChange={(z) =>
                      L(E, {
                        name: z.target.value,
                      })
                    }
                  />
                </label>
                <div className="two">
                  <label>
                    Sets
                    <input
                      type="number"
                      min="1"
                      max="15"
                      inputMode="numeric"
                      value={M.sets || ""}
                      required
                      onChange={(z) =>
                        L(E, {
                          sets: +z.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    Measure
                    <select
                      value={M.unit}
                      onChange={(z) =>
                        L(E, {
                          unit: z.target.value,
                        })
                      }
                    >
                      <option value="reps">Reps</option>
                      <option value="sec">Seconds</option>
                      <option value="min">Minutes</option>
                    </select>
                  </label>
                </div>
                <div className="three">
                  {["min", "max", "rest"].map((z, F) => (
                    <label key={F}>
                      {["Low", "High", "Rest (sec)"][F]}
                      <input
                        type="number"
                        inputMode="numeric"
                        min={F === 2 ? 0 : 1}
                        max={3600}
                        required={F !== 2}
                        value={M[z] || ""}
                        placeholder="0"
                        onChange={(Le) =>
                          L(E, {
                            [z]: +Le.target.value,
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <label>
                  Warm-up sets
                  <select value={M.warmup ?? ""} onChange={(z) => L(E, { warmup: z.target.value === "" ? undefined : +z.target.value })}>
                    <option value="">{"Automatic (" + (autoWarm[E] || "none") + ")"}</option>
                    {Array.from({ length: MAX_WARM_SETS + 1 }, (_, n) => (
                      <option key={n} value={n}>
                        {n || "None"}
                      </option>
                    ))}
                  </select>
                </label>
                <DemoPicker
                  move={M}
                  change={(z) =>
                    L(E, {
                      demo: z,
                    })
                  }
                />
                <label>
                  Form cues
                  <textarea
                    maxLength={460}
                    value={M.cue}
                    onChange={(z) =>
                      L(E, {
                        cue: z.target.value,
                      })
                    }
                  />
                </label>
                <div className="row">
                  <div className="inline">
                    <button
                      type="button"
                      className="circle"
                      disabled={E === 0}
                      onClick={() => I(E, E - 1)}
                      aria-label="Move up"
                    >
                      <ChevronUpIcon />
                    </button>
                    <button
                      type="button"
                      className="circle"
                      disabled={E === r.moves.length - 1}
                      onClick={() => I(E, E + 1)}
                      aria-label="Move down"
                    >
                      <ChevronDownIcon />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="link danger"
                    onClick={() => {
                      h({
                        moves: r.moves.filter((z, F) => F !== E),
                      });
                      c(null);
                    }}
                  >
                    <Trash2Icon />
                    Remove
                  </button>
                </div>
              </div>
            </details>
          ))}
          {r.moves.length < 20 && (
            <label>
              Add exercise
              <select
                value=""
                onChange={(M) => {
                  if (M.target.value) {
                    v(+M.target.value < 0 ? BLANK_MOVE : EXERCISES[+M.target.value]);
                  }
                }}
              >
                <option value="">Select an exercise…</option>
                <option value="-1">Custom exercise</option>
                {EXERCISE_GROUPS.map(([group, areas]) => (
                  <optgroup key={group} label={group}>
                    {EXERCISES.map(
                      (M, E) =>
                        areas.includes(INFO[M.name].area) && (
                          <option key={E} value={E}>
                            {M.name}
                          </option>
                        ),
                    )}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
        </>
      )}
    </>
  );
}
function WorkoutEditor() {
  const { d: e, book, write, patch, close, toast } = useApp(),
    { work, day } = useDay(),
    [r, d] = useState(work),
    [f, x] = useState(false),
    [y, c] = useState(null),
    [B, S] = useState(""),
    h = (M) => {
      d((E) => ({
        ...E,
        ...M,
      }));
      S("");
    };
  function W() {
    const problem = workoutProblem(r);
    if (problem) {
      if (problem.move >= 0) c(problem.move);
      return S(problem.text);
    }
    const E = tidyWorkout(r);
    if (f) {
      write("plan", {
        ...book.plan,
        gym: book.plan.gym.map((z, F) => (F === weekdayIndex(e) ? E : z)),
      });
    }
    if (!f || day.work) {
      patch({
        work: f ? undefined : E,
      });
    }
    close();
    toast(f ? "Weekly workout updated" : "Workout saved for " + formatDay(e));
  }
  return (
    <Sheet title="Edit workout" wide>
      <form
        className="stack"
        onInvalidCapture={(M) => openInvalidMove(M, c)}
        onSubmit={(M) => {
          M.preventDefault();
          W();
        }}
      >
        <RepeatChoice value={f} onChange={x} />
        <label>
          Swap workout
          <select
            value=""
            onChange={(M) => {
              if (!M.target.value) {
                return;
              }
              const E = +M.target.value;
              d(
                E === -1
                  ? {
                      title: "",
                      focus: "",
                      minutes: 30,
                      mode: "Strength",
                      moves: [],
                    }
                  : E === -2
                    ? book.plan.gym[weekdayIndex(e)]
                    : GYM_WEEK[E],
              );
              c(null);
            }}
          >
            <option value="">Choose a template…</option>
            <option value="-1">New custom workout</option>
            <option value="-2">Current weekly workout</option>
            {GYM_WEEK.map((M, E) => (
              <option key={E} value={E}>
                {M.title}
              </option>
            ))}
          </select>
        </label>
        <WorkoutFields work={r} change={h} openMove={y} setOpenMove={c} />
        {B && <p className="error">{B}</p>}
        <button className="primary">Save workout</button>
      </form>
    </Sheet>
  );
}
function NumberField({ value, onValue, label, placeholder, decimal = false }) {
  const [s, u] = useState(value?.toString() ?? ""),
    n = useRef(false);
  useEffect(() => {
    if (!n.current) {
      u(value?.toString() ?? "");
    }
  }, [value]);
  return (
    <input
      aria-label={label}
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      value={s}
      placeholder={placeholder}
      onFocus={(r) => {
        n.current = true;
        r.target.select();
      }}
      onBlur={() => {
        n.current = false;
        u(value?.toString() ?? "");
      }}
      onChange={(r) => {
        const d = r.target.value.replace(",", ".");
        if ((decimal ? /^\d{0,4}(\.\d{0,2})?$/ : /^\d{0,4}$/).test(d)) {
          u(d);
          onValue(d === "" || d === "." ? null : Number(d));
        }
      }}
    />
  );
}
// Guided sets open with the day's warm-up, then each exercise's warm-up sets.
function GuidedDrills({ next, showAll }) {
  const { patch } = useApp(),
    { day, work } = useDay(),
    { warm } = useWarm(),
    begun = warm.some((key) => key.startsWith("drill:"));
  return (
    <Sheet title="Warm-up" wide>
      <p>Tick each one as you go. When the list is done, {next} is next.</p>
      <DrillList />
      <button className="primary full" onClick={() => patch({ run: { ...day.run, warm: toggleWarm(warm, SKIP_DRILLS) } })}>
        {begun ? "Continue to " + next : "Skip warm-up"}
      </button>
      <button className="secondary full" onClick={showAll}>
        {"All sets & workout notes"}
      </button>
    </Sheet>
  );
}
function GuidedWarmSet({ index, step, steps, showAll }) {
  const { book, patch } = useApp(),
    { day, work } = useDay(),
    { warm, tap } = useWarm(),
    kg = useWorkingKg()(index),
    move = work.moves[index],
    change = (more) => patch({ run: { ...day.run, ...more } });
  return (
    <Sheet title={move.name} wide>
      <div key={"warm" + index + "-" + step} className="guided">
        <section className="sun trainingScene">
          <div>{"Warm-up set " + (step + 1) + " of " + steps.length}</div>
          <div className="segments">
            {steps.map((_, n) => (
              <i key={n} className={n < step ? "filled" : n === step ? "current" : ""} />
            ))}
          </div>
          <DemoPreview demo={demoForMove(move)} paused={!day.run.start} />
          <strong>{warmSetText(move, steps[step], kg, book.goals.metric)}</strong>
          <small>{steps[step].share ? Math.round(steps[step].share * 100) + "% of your working weight" : "Keep it easy"}</small>
        </section>
        <RestTimer run={day.run} change={change} />
        <p className="caption">{move.cue}</p>
        <button className="primary full" onClick={() => tap(setKey(index, step), index)}>
          <CheckIcon />
          Complete warm-up set
        </button>
        <button className="secondary full" onClick={() => change({ warm: toggleWarm(warm, skipKey(index)) })}>
          Skip to working sets
        </button>
        <button className="secondary full" onClick={showAll}>
          {"All sets & workout notes"}
        </button>
      </div>
    </Sheet>
  );
}
function SessionSheet() {
  const { d: e, book, patch, close, toast, open, state } = useApp(),
    { day } = useDay(),
    [u, n] = useState(null),
    [r, d] = useState(Date.now()),
    f = day.run,
    [x, y] = useState(false),
    c = f?.sets.flat().filter((F) => !F.done).length;
  if (
    (useEffect(() => {
      document.querySelector("dialog[open]")?.scrollTo({
        top: 0,
      });
    }, [f?.end, x, c === 0]),
    useEffect(() => {
      if (!f?.start) {
        return;
      }
      const F = setInterval(() => d(Date.now()), 1e3);
      return () => clearInterval(F);
    }, [f?.start]),
    !f)
  ) {
    return null;
  }
  const { metric } = book.goals,
    S = !!f.end,
    _ = metric ? "kg" : "lb",
    h = f.sets.flat().length,
    L = f.sets.flat().filter((F) => F.done).length,
    I = Math.max(0, runSeconds(f, r)),
    A = (F) =>
      patch({
        run: {
          ...f,
          ...F,
        },
      }),
    W = () => {
      patch({
        run: endRun(f),
      });
      n(null);
      toast("Session saved");
    },
    M = () => {
      patch({
        run: undefined,
      });
      close();
      toast("Workout log cleared");
    },
    z = f.sets
      .flatMap((F, Le) =>
        F.map((be, $) => ({
          i: Le,
          j: $,
          set: be,
        })),
      )
      .find((F) => !F.set.done);
  if (z && !S && !x) {
    let { i: F, j: Le, set } = z,
      $ = f.work.moves[F],
      fe = demoForMove($),
      se = (ie, wa = false) => {
        d(Date.now());
        A({
          sets: f.sets.map((de, Je) =>
            Je === F
              ? de.map((Ve, Ja) =>
                  Ja === Le
                    ? {
                        ...Ve,
                        ...ie,
                      }
                    : Ve,
                )
              : de,
          ),
          ...(wa
            ? {
                ...beginRest(L + 1 < h ? $.rest : 0, F),
              }
            : {}),
        });
      },
      ee = set.kg === null ? null : showWeight(set.kg, metric),
      Z = (ie) =>
        se({
          kg: ie === null ? null : toKg(ie, metric),
        }),
      xe = () => {
        d(Date.now());
        A({
          elapsed: runSeconds(f),
          start: f.start ? 0 : Date.now(),
        });
      };
    const warm = nextWarmup(f, F);
    if (warm) return warm.drills ? <GuidedDrills next={$.name} showAll={() => y(true)} /> : <GuidedWarmSet index={F} {...warm} showAll={() => y(true)} />;
    return (
      <Sheet title={$.name} wide>
        <div key={F + "-" + Le} className="guided">
          <section className="sun trainingScene">
            <div>
              {"Set "}
              {Le + 1}
              {" of "}
              {$.sets}
            </div>
            <div className="segments">
              {f.sets[F].map((ie, wa) => (
                <i key={wa} className={ie.done ? "filled" : wa === Le ? "current" : ""} />
              ))}
            </div>
            <DemoPreview demo={fe} paused={!f.start} />
            <svg viewBox="0 0 360 70" aria-hidden="true">
              <path d="M-10 64 Q180 -45 370 64" fill="none" stroke="#ffffff77" strokeWidth="3" />
              <path
                d="M-10 64 Q180 -45 370 64"
                fill="none"
                stroke="white"
                strokeLinecap="round"
                strokeWidth="4"
                pathLength="100"
                strokeDasharray={Math.max(2, (L / h) * 100) + " 100"}
              />
            </svg>
            <strong>
              {set.reps} {$.unit}
            </strong>
            <small>
              {ee != null ? ee + " " + _ + " \xB7 " : ""}
              {prescription($)}
            </small>
          </section>
          <div className="row sessionInfo">
            <button className="circle" aria-label={f.start ? "Pause timer" : "Continue timer"} onClick={xe}>
              {f.start ? <PauseIcon /> : <PlayIcon />}
            </button>
            <span>{clockTime(I)}</span>
            <span>
              {L}/{h}
              {" sets"}
            </span>
            <DemoButton move={$} />
          </div>
          <RestTimer run={f} change={A} />
          <p className="caption">{$.cue}</p>
          <div className="adjust">
            <div>
              <button
                aria-label="Decrease count"
                onClick={() =>
                  se({
                    reps: Math.max(1, set.reps - 1),
                  })
                }
              >
                −
              </button>
              <label>
                <NumberField
                  value={set.reps || null}
                  label={$.unit}
                  onValue={(ie) =>
                    se({
                      reps: ie || 0,
                    })
                  }
                />
                {$.unit}
              </label>
              <button
                aria-label="Increase count"
                onClick={() =>
                  se({
                    reps: Math.min(9999, set.reps + 1),
                  })
                }
              >
                +
              </button>
            </div>
            {$.unit !== "min" && (
              <div>
                <button aria-label="Decrease load" onClick={() => Z(Math.max(0, (ee || 0) - (metric ? 1 : 2.5)) || null)}>
                  −
                </button>
                <label>
                  <NumberField decimal value={ee} label="Load" placeholder="—" onValue={Z} />
                  {_}
                </label>
                <button aria-label="Increase load" onClick={() => Z(Math.min(9999, (ee || 0) + (metric ? 1 : 2.5)))}>
                  +
                </button>
              </div>
            )}
          </div>
          <button
            className="primary full"
            disabled={!set.reps}
            onClick={() =>
              se(
                {
                  done: true,
                },
                true,
              )
            }
          >
            <CheckIcon />
            Complete set
          </button>
          <button className="secondary full" onClick={() => y(true)}>
            {"All sets & workout notes"}
          </button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet title={S ? "Workout summary" : f.work.title} wide>
      <div className="sessiontop stack">
        {!z && !S && L > 0 && (
          <button className="primary full" onClick={W}>
            Save completed workout
          </button>
        )}
        {z && !S && (
          <button className="link" onClick={() => y(false)}>
            Back to guided sets
          </button>
        )}
        <div className="row">
          <span className="inline">
            <Clock3Icon size={19} />
            <b className="numeric">{clockTime(I)}</b>
            {!S && (
              <button
                className="circle small"
                aria-label={f.start ? "Pause timer" : "Continue timer"}
                onClick={() => {
                  d(Date.now());
                  A({
                    elapsed: runSeconds(f),
                    start: f.start ? 0 : Date.now(),
                  });
                }}
              >
                {f.start ? <PauseIcon /> : <PlayIcon />}
              </button>
            )}
          </span>
          <span>
            {L}
            {" / "}
            {h}
            {" sets"}
          </span>
        </div>
        <Meter value={L} total={h} label="Completed sets" />
        <RestTimer run={f} change={A} />
      </div>
      {S ? (
        <p className="callout">
          {f.work.title}
          {" \xB7 "}
          {formatDay(e)}
          {" \xB7 "}
          {L === h ? "All sets complete" : "Partial session saved"}
        </p>
      ) : (
        <p className="caption">
          {formatDay(e)}
          {" \xB7 "}
          {f.work.mode === "Strength"
            ? "Warm up first. Enter the load per dumbbell or the total shown on the machine. Leave bodyweight loads blank. "
            : ""}
          Adjust the actual numbers, then check each set. Close to resume later.
        </p>
      )}
      {f.work.moves.map((F, Le) => {
        const fe = lastSets(book, e, F),
          se = f.sets[Le],
          ee = F.unit === "min";
        return (
          <div key={Le} className="setblock stack">
            <div className="row">
              <h3>{F.name}</h3>
              <DemoButton move={F} />
            </div>
            <small>
              {prescription(F)}
              {F.rest ? " \xB7 " + F.rest + "s rest" : ""}
            </small>
            {!S && F.cue && (
              <details>
                <summary>
                  Form cues
                  <ChevronDownIcon />
                </summary>
                <p>{F.cue}</p>
              </details>
            )}
            {!S && !!fe.length && (
              <p className="caption">
                {"Last time \xB7 "}
                {fe.map((Z) => (Z.kg != null ? showWeight(Z.kg, metric) + " " + _ + " \xD7 " : "") + Z.reps).join(", ")} {F.unit}
              </p>
            )}
            <WarmSets index={Le} />
            <div className={"sets" + (ee ? " timed" : "")}>
              <div className="setgrid labels">
                <span>Set</span>
                {!ee && <span>Load ({_})</span>}
                <span>{F.unit === "reps" ? "Reps" : F.unit === "min" ? "Minutes" : "Seconds"}</span>
                <span>Done</span>
              </div>
              {se.map((Z, xe) => {
                const ie = (de, Je = false) =>
                    A({
                      sets: f.sets.map((Ve, Ja) =>
                        Ja === Le
                          ? Ve.map((gl, Ce) =>
                              xe === Ce
                                ? {
                                    ...gl,
                                    ...de,
                                  }
                                : gl,
                            )
                          : Ve,
                      ),
                      ...(Je
                        ? {
                            ...beginRest(F.rest, Le),
                          }
                        : {}),
                    }),
                  wa = F.name + ", set " + (xe + 1);
                return (
                  <div key={xe} className={"setgrid" + (Z.done ? " complete" : "")}>
                    <b>{xe + 1}</b>
                    {!ee &&
                      (S ? (
                        <span>{Z.done && Z.kg != null ? showWeight(Z.kg, metric) : "\u2014"}</span>
                      ) : (
                        <NumberField
                          decimal
                          label={wa + " load"}
                          value={Z.kg == null ? null : showWeight(Z.kg, metric)}
                          placeholder="—"
                          onValue={(de) =>
                            ie({
                              kg: de === null ? null : toKg(de, metric),
                            })
                          }
                        />
                      ))}
                    {S ? (
                      <span>{Z.done ? Z.reps : "\u2014"}</span>
                    ) : (
                      <NumberField
                        label={wa + " " + F.unit}
                        value={Z.reps || null}
                        onValue={(de) =>
                          ie({
                            reps: de || 0,
                            done: de ? Z.done : false,
                          })
                        }
                      />
                    )}
                    {S ? (
                      <span>{Z.done ? <CheckIcon className="mint" /> : "\u2014"}</span>
                    ) : (
                      <button
                        className="setcheck"
                        aria-pressed={Z.done}
                        aria-label={"Complete " + wa}
                        disabled={!Z.reps}
                        onClick={() => {
                          d(Date.now());
                          ie(
                            {
                              done: !Z.done,
                            },
                            !Z.done && L + 1 < h && F.rest > 0,
                          );
                        }}
                      >
                        <CheckIcon />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {S ? (
        f.notes && <p>{f.notes}</p>
      ) : (
        <label>
          Workout notes
          <textarea
            value={f.notes}
            maxLength={900}
            placeholder="How did these sets feel?"
            onChange={(F) =>
              A({
                notes: F.target.value,
              })
            }
          />
        </label>
      )}
      {u ? (
        <div className="stack callout">
          <strong>{u === "discard" ? "Remove this workout log?" : "Finish with " + L + " of " + h + " sets?"}</strong>
          <p>
            {u === "discard"
              ? "The planned workout will stay on the schedule."
              : "Only checked sets will count. This counts as one completed session."}
          </p>
          <div className="two">
            <button className="secondary" onClick={() => n(null)}>
              Cancel
            </button>
            <button className="primary" onClick={u === "discard" ? M : W}>
              {u === "discard" ? "Remove log" : "Save session"}
            </button>
          </div>
        </div>
      ) : (
        <>
          {S ? (
            <>
              {crateStatus(state, e, "train") === "ready" && (
                <button className="primary full" onClick={() => open("crate", -1, e + ":train")}>
                  <PackageIcon />
                  Open your crate
                </button>
              )}
              <button className={crateStatus(state, e, "train") === "ready" ? "secondary full" : "primary full"} onClick={close}>
                Done
              </button>
              <button
                className="secondary"
                onClick={() =>
                  A({
                    end: undefined,
                    start: 0,
                  })
                }
              >
                <PencilIcon />
                Edit logged sets
              </button>
            </>
          ) : (
            <button disabled={!L} className="primary full" onClick={() => (L === h ? W() : n("finish"))}>
              Finish workout
            </button>
          )}
          <button className="link danger center" onClick={() => n("discard")}>
            {S ? "Delete workout log" : "Discard session"}
          </button>
        </>
      )}
    </Sheet>
  );
}

export { WorkoutFields, workoutProblem, tidyWorkout, openInvalidMove, WorkoutEditor, SessionSheet, WorkoutOptions, WorkoutsPage };
