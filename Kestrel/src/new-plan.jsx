import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  CopyIcon,
  DumbbellIcon,
  MoonIcon,
  PencilIcon,
  PencilRulerIcon,
  TargetIcon,
  UndoIcon,
} from "lucide-react";
import { useApp, Sheet, MODE_ICONS } from "./ui.jsx";
import { WorkoutFields, workoutProblem, tidyWorkout, openInvalidMove } from "./workouts.jsx";
import { GYM_WEEK, WEEKDAYS, prescription } from "./model.js";
import { BUILDS, searchCharacters } from "./characters.js";
import {
  BODY_TYPES,
  FOCUS,
  GOALS,
  KESTIS_PLAN,
  REST_DAY,
  TYPES,
  activePlan,
  characterPlan,
  describeWeek,
  goalFor,
  goalPlan,
  keptDates,
  restorePlan,
  startPlan,
  trackFor,
} from "./plans.js";
import { warmSetsFor, warmupFor } from "./warmup.js";

const WAYS = [
    ["character", "Choose your Character", "Name a character whose look you want. Kestrel builds a week around that physique.", ClapperboardIcon],
    ["goal", "Workout Goal", "Ready-made plans for a goal, matched to your body type.", TargetIcon],
    ["type", "Workout Type", "Ready-made plans by style, from calisthenics to powerlifting.", DumbbellIcon],
    ["week", "Custom Workout", "Build your own week, one day at a time.", PencilRulerIcon],
  ],
  TITLES = {
    choose: "New workout plan",
    character: "Choose your Character",
    look: "Build your plan",
    goal: "Workout Goal",
    type: "Workout Type",
    week: "Custom Workout",
    preview: "Review your plan",
  },
  GEAR = { 2: "Full gym", 1: "Dumbbells", 0: "Bodyweight" },
  LEVELS = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" },
  MAX_FOCUS = 3,
  BLANK_PLAN = { source: "custom", name: "", summary: "", gym: Array(7).fill(REST_DAY) },
  BLANK_DAY = { title: "", mode: "Strength", minutes: 45, focus: "", moves: [] },
  isTraining = (day) => day.mode !== "Rest";

// A half-built custom plan survives closing the sheet, until the app is closed.
let unfinished = null;

function Option({ Icon, title, note, meta, onClick }) {
  return (
    <button type="button" className="classChoice" onClick={onClick}>
      {Icon && (
        <span className="classIcon">
          <Icon />
        </span>
      )}
      <span className="optionText">
        <strong>{title}</strong>
        <small>{note}</small>
        {meta && <span className="classMeta">{meta}</span>}
      </span>
      <ChevronRightIcon />
    </button>
  );
}
function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label}>
      <div className="fieldname">{label}</div>
      <div className="segmented">
        {options.map(([key, name]) => (
          <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
function CharacterStep({ onPick }) {
  const [text, setText] = useState(""),
    found = searchCharacters(text),
    typed = text.trim();
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (typed) onPick(found[0]?.exact || found.length === 1 ? found[0] : { name: typed });
      }}
    >
      <label>
        Who do you want to look like?
        <input
          value={text}
          maxLength={40}
          required
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="next"
          placeholder="Spider-Man, Lara Croft, Kratos…"
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <div className="classLibrary" aria-live="polite">
        {found.map((character) => (
          <Option key={character.name} title={character.name} note={BUILDS[character.build].name} onClick={() => onPick(character)} />
        ))}
        {typed && !found[0]?.exact && (
          <Option
            title={"Use \u201c" + typed + "\u201d"}
            note={found.length ? "None of these? Describe the build yourself." : "Kestrel doesn\u2019t know this one. Describe the build and it can still make the plan."}
            onClick={() => onPick({ name: typed })}
          />
        )}
      </div>
      <p className="caption">Film, TV, game, comic and anime characters all work. The lookup happens on your device.</p>
    </form>
  );
}
function LookStep({ character, look, setLook, onDone }) {
  const set = (patch) => setLook({ ...look, ...patch });
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        // The character's own description only fits the build it was written for.
        onDone(characterPlan({ ...look, name: character.name, line: look.build === character.build ? character.line : undefined }));
      }}
    >
      <div>
        <h3>{character.name}</h3>
        <p>{character.line ? character.line[0].toUpperCase() + character.line.slice(1) + "." : "Pick the build that looks closest, then the areas that stand out."}</p>
      </div>
      <label>
        Build
        <select required value={look.build} onChange={(event) => set({ build: event.target.value, focus: character.focus ?? BUILDS[event.target.value]?.focus ?? [] })}>
          <option value="" disabled>
            Choose the closest build…
          </option>
          {Object.entries(BUILDS).map(([key, build]) => (
            <option key={key} value={key}>
              {build.name}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label="Areas to emphasize">
        <div className="fieldname">{"Areas to emphasize (up to " + MAX_FOCUS + ")"}</div>
        <div className="focusChips">
          {Object.entries(FOCUS).map(([key, { name }]) => {
            const on = look.focus.includes(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                disabled={!on && look.focus.length >= MAX_FOCUS}
                onClick={() => set({ focus: on ? look.focus.filter((entry) => entry !== key) : [...look.focus, key] })}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>
      <Choice label="Training days a week" options={[3, 4, 5, 6].map((days) => [days, days])} value={look.days} onChange={(days) => set({ days })} />
      <Choice label="Equipment" options={[2, 1, 0].map((gear) => [gear, GEAR[gear]])} value={look.gear} onChange={(gear) => set({ gear })} />
      {look.gear < 2 && <p className="caption">{(look.gear ? "Dumbbells, a bench" : "A sturdy bench or step") + " and a bar to hang from cover everything in the plan."}</p>}
      <Choice label="Experience" options={[1, 2, 3].map((level) => [level, LEVELS[level]])} value={look.level} onChange={(level) => set({ level })} />
      <button className="primary">Create plan</button>
    </form>
  );
}
function GoalStep({ body, setBody, onDone }) {
  return (
    <>
      <Choice label="Your body type" options={Object.entries(BODY_TYPES)} value={body} onChange={setBody} />
      <div className="classLibrary">
        {GOALS.map((goal) => {
          const plan = goalPlan(goal, body);
          return <Option key={goal.id} title={goal.name} note={plan.summary} meta={describeWeek(plan.gym)} onClick={() => onDone(plan)} />;
        })}
      </div>
    </>
  );
}
function WeekStep({ plan, change, editDay, onDone }) {
  const { book } = useApp(),
    [problem, setProblem] = useState(""),
    empty = !plan.gym.some(isTraining);
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (!plan.name.trim()) return setProblem("Name your plan first.");
        if (empty) return setProblem("Add at least one training day.");
        onDone();
      }}
    >
      <label>
        Plan name
        <input value={plan.name} required maxLength={46} placeholder="My plan" onChange={(event) => change({ name: event.target.value })} />
      </label>
      <label>
        Description
        <textarea
          rows={3}
          maxLength={300}
          value={plan.summary}
          placeholder="What is this plan for? It shows in Training goals."
          onChange={(event) => change({ summary: event.target.value })}
        />
      </label>
      <div>
        <h3>Your week</h3>
        <small>{describeWeek(plan.gym)}</small>
        <div className="weekDays">
          {plan.gym.map((day, n) => {
            const Icon = MODE_ICONS[day.mode];
            return (
              <button key={n} type="button" className="schedule row" onClick={() => editDay(n)}>
                <i className="chip">
                  <Icon />
                </i>
                <span>
                  <strong>{isTraining(day) ? day.title : "Rest"}</strong>
                  <small>{WEEKDAYS[n]}</small>
                </span>
                <small>{isTraining(day) ? day.minutes + " min" : "Add workout"}</small>
              </button>
            );
          })}
        </div>
      </div>
      {empty && (
        <button type="button" className="secondary" onClick={() => change({ gym: book.plan.gym })}>
          <CopyIcon />
          Start from my current week
        </button>
      )}
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      <button className="primary">Review plan</button>
    </form>
  );
}
const TEMPLATES = [["Kestis strength plan", GYM_WEEK], ...TYPES.map((type) => [type.name, type.gym])].map(([name, gym]) => [name, [...new Set(gym.filter(isTraining))]]);
function DayStep({ gym, index, onSave }) {
  const [work, setWork] = useState(isTraining(gym[index]) ? gym[index] : BLANK_DAY),
    [openMove, setOpenMove] = useState(null),
    [problem, setProblem] = useState(""),
    others = [...new Set(gym.filter((day, n) => n !== index && isTraining(day)))],
    groups = [...(others.length ? [["This plan", others]] : []), ...TEMPLATES];
  return (
    <form
      className="stack"
      onInvalidCapture={(event) => openInvalidMove(event, setOpenMove)}
      onSubmit={(event) => {
        event.preventDefault();
        if (work.mode === "Rest") return onSave(work.title.trim() ? tidyWorkout(work) : REST_DAY);
        const found = workoutProblem(work);
        if (!found) return onSave(work);
        if (found.move >= 0) setOpenMove(found.move);
        setProblem(found.text);
      }}
    >
      <label>
        Start from
        <select
          value=""
          onChange={(event) => {
            const [group, day] = event.target.value.split(":");
            setWork(groups[group][1][day]);
            setOpenMove(null);
            setProblem("");
          }}
        >
          <option value="" disabled>
            Copy a ready-made workout…
          </option>
          {groups.map(([name, days], group) => (
            <optgroup key={name} label={name}>
              {days.map((day, n) => (
                <option key={n} value={group + ":" + n}>
                  {day.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <WorkoutFields
        work={work}
        change={(patch) => {
          setWork((current) => ({ ...current, ...patch }));
          setProblem("");
        }}
        openMove={openMove}
        setOpenMove={setOpenMove}
      />
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      <button className="primary">{"Save " + WEEKDAYS[index]}</button>
      {isTraining(gym[index]) && (
        <button type="button" className="secondary" onClick={() => onSave(REST_DAY)}>
          <MoonIcon />
          Make it a rest day
        </button>
      )}
    </form>
  );
}
function PreviewStep({ plan, onStart, onEdit }) {
  const { book, today } = useApp(),
    [newGoal, setNewGoal] = useState(true),
    goal = goalFor(book, plan.gym, today),
    warmSets = plan.gym.map(warmSetsFor),
    joinNames = (list) => list.map((item, n) => (n ? item.name.toLowerCase() : item.name)).join(", "),
    kept = keptDates(book, today).length;
  return (
    <>
      <div className="stack tight">
        <h3>{plan.name}</h3>
        {plan.summary && <p>{plan.summary}</p>}
        <small>{describeWeek(plan.gym)}</small>
      </div>
      <div className="planWeek">
        {plan.gym.map((day, n) =>
          isTraining(day) ? (
            <details key={n}>
              <summary>
                <span>
                  <strong>{day.title}</strong>
                  <small>{WEEKDAYS[n] + " \xB7 " + day.minutes + " min"}</small>
                </span>
                <ChevronDownIcon />
              </summary>
              {day.focus && <p>{day.focus}</p>}
              <ul>
                <li className="row">
                  <span>{"Warm-up: " + joinNames(warmupFor(day))}</span>
                </li>
                {day.moves.map((move, m) => (
                  <li key={m} className="row">
                    <span>{move.name}</span>
                    <small>{prescription(move) + (warmSets[n][m].length ? " + " + warmSets[n][m].length + " warm-up" : "")}</small>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <div key={n} className="restDay">
              <strong>Rest</strong>
              <small>{WEEKDAYS[n]}</small>
            </div>
          ),
        )}
      </div>
      <label className="checkbox">
        <input type="checkbox" checked={newGoal} onChange={(event) => setNewGoal(event.target.checked)} />
        {"Start a new 12-week goal: " + goal.count + (goal.all ? " workouts" : " strength sessions")}
      </label>
      <p className="caption">
        {"This replaces your weekly workouts. " + (newGoal ? "The goal count restarts from today. " : "") + "Your history, meals and classes stay."}
        {kept > 0 && " " + (kept === 1 ? "One date" : kept + " dates") + " with a workout already saved or logged from today on will keep it."}
        {plan.source === "character" && " The plan trains toward the look. Your frame, food, sleep and time decide how close you get."}
      </p>
      <button className="primary" onClick={() => onStart(newGoal)}>
        <CheckIcon />
        Start this plan
      </button>
      <button className="secondary" onClick={onEdit}>
        <PencilIcon />
        Edit before starting
      </button>
    </>
  );
}
function NewPlanSheet() {
  const { book, today, write, close, toast } = useApp(),
    [trail, setTrail] = useState(["choose"]),
    // Answers live here so going back keeps them.
    [character, setCharacter] = useState(null),
    [look, setLook] = useState(null),
    [bodyType, setBodyType] = useState("medium"),
    [plan, setPlan] = useState(null),
    // The plan open in the week builder: a new one, or a ready-made one being changed.
    [draft, setDraft] = useState(unfinished ?? BLANK_PLAN),
    [dayIndex, setDayIndex] = useState(0),
    body = useRef(null),
    step = trail.at(-1),
    current = activePlan(book),
    previous = book.plan.previous,
    go = (next) => setTrail([...trail, next]),
    back = () => setTrail(trail.slice(0, -1)),
    review = (next) => {
      setPlan(next);
      go("preview");
    },
    changeDraft = (patch) => {
      const next = { ...draft, ...patch };
      if (next.source === "custom") unfinished = next;
      setDraft(next);
    };
  // Each step starts at the top, with the keyboard and screen reader in it.
  useEffect(() => {
    if (trail.length > 1 || body.current?.dataset.moved) {
      body.current.dataset.moved = "yes";
      body.current.focus({ preventScroll: true });
      body.current.closest("dialog").scrollTo({ top: 0 });
    }
  }, [step]);
  function save({ plan: nextPlan, goals }, message) {
    write("plan", nextPlan);
    write("goals", goals);
    close();
    toast(message);
  }
  return (
    <Sheet title={step === "day" ? WEEKDAYS[dayIndex] : TITLES[step]} wide>
      <div ref={body} tabIndex={-1} className="stack planStep">
        {step !== "choose" && (
          <button type="button" className="link stepBack" onClick={back}>
            <ArrowLeftIcon />
            Back
          </button>
        )}
        {step === "choose" && (
          <>
            <div className="classLibrary">
              {WAYS.map(([key, title, note, Icon]) => (
                <Option
                  key={key}
                  Icon={Icon}
                  title={title}
                  note={note}
                  meta={key === "week" && unfinished ? "Continue where you left off" : undefined}
                  onClick={() => {
                    if (key === "week") setDraft(unfinished ?? BLANK_PLAN);
                    go(key);
                  }}
                />
              ))}
            </div>
            <div className="stack callout">
              <div>
                <small>Current plan</small>
                <strong>{current.name}</strong>
              </div>
              {previous && (
                <button
                  className="secondary"
                  onClick={() => {
                    const name = previous.program?.name ?? KESTIS_PLAN.name;
                    save(restorePlan(book), "Switched back to " + name);
                  }}
                >
                  <UndoIcon />
                  {"Switch back to " + (previous.program?.name ?? KESTIS_PLAN.name)}
                </button>
              )}
              {book.plan.program && previous?.program && (
                <button className="link" onClick={() => review(KESTIS_PLAN)}>
                  Use the original Kestis plan
                </button>
              )}
            </div>
          </>
        )}
        {step === "character" && (
          <CharacterStep
            onPick={(next) => {
              setCharacter(next);
              setLook({ build: next.build ?? "", focus: next.focus ?? [], days: look?.days ?? 4, gear: look?.gear ?? 2, level: look?.level ?? 1 });
              go("look");
            }}
          />
        )}
        {step === "look" && <LookStep character={character} look={look} setLook={setLook} onDone={review} />}
        {step === "goal" && <GoalStep body={bodyType} setBody={setBodyType} onDone={review} />}
        {step === "type" && (
          <div className="classLibrary">
            {TYPES.map((type) => (
              <Option key={type.name} title={type.name} note={type.hint} meta={describeWeek(type.gym)} onClick={() => review({ ...type, name: type.name + " plan" })} />
            ))}
          </div>
        )}
        {step === "week" && (
          <WeekStep
            plan={draft}
            change={changeDraft}
            editDay={(n) => {
              setDayIndex(n);
              go("day");
            }}
            onDone={() => review({ ...draft, name: draft.name.trim(), track: draft.track ?? trackFor(draft.gym) })}
          />
        )}
        {step === "day" && (
          <DayStep
            gym={draft.gym}
            index={dayIndex}
            onSave={(day) => {
              changeDraft({ gym: draft.gym.map((entry, n) => (n === dayIndex ? day : entry)) });
              back();
            }}
          />
        )}
        {step === "preview" && (
          <PreviewStep
            plan={plan}
            onStart={(newGoal) => {
              if (plan.source === "custom") unfinished = null;
              save(startPlan(book, plan, today, newGoal), plan.name + " started");
            }}
            onEdit={() => {
              if (trail.at(-2) === "week") return back();
              setDraft(plan);
              go("week");
            }}
          />
        )}
      </div>
    </Sheet>
  );
}

export { NewPlanSheet };
