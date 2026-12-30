import { useRef, useEffect, useState } from "react";
import {
  DumbbellIcon,
  CalendarDaysIcon,
  ChevronLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  FlameIcon,
  ZapIcon,
  ArrowUpRightIcon,
  UsersRoundIcon,
  WindIcon,
  EllipsisIcon,
  Clock3Icon,
} from "lucide-react";
import { useAthlete, mountDemo, useOpenDemo } from "./demos/player.jsx";
import { stepPhase, demosForClass, demoForMove } from "./demos/library.js";
import { useApp, useDay, useWorkoutAction, SectionHead, GoalPanel, WeeklySchedule, Sheet, Ring } from "./ui.jsx";
import { weekOf, formatDay, addDays, dayView, WEEKDAYS, energyOut, restingBurn, showWeight, showLength, toKg, toCm } from "./model.js";
import { useHealth, connectHealth } from "./health.js";
import { HomeMovie, WorkoutDroid } from "./cover.jsx";

function DemoPreview({ demo, small = false, paused = false }) {
  const l = useAthlete(demo),
    o = useRef(null);
  useEffect(() => {
    const s = o.current;
    if (!demo || !s) {
      return;
    }
    let u = mountDemo(s, demo, l),
      n = matchMedia("(prefers-reduced-motion: reduce)"),
      r = 0,
      d = 0,
      f = stepPhase(demo.id, 1),
      x = true,
      y = (_) => {
        if (_ - d >= 40) {
          f = (f + Math.min(90, _ - d) / 1e3 / demo.seconds) % 1;
          u(f, 0);
          d = _;
        }
        r = requestAnimationFrame(y);
      };
    function c() {
      cancelAnimationFrame(r);
      if (!small && !paused && x && !document.querySelector("dialog.demoSheet[open]") && !n.matches) {
        r = requestAnimationFrame(y);
      }
    }
    if ((u(f, 0), small)) {
      return;
    }
    const B = new IntersectionObserver(([_]) => {
      x = _.isIntersecting;
      c();
    });
    B.observe(s);
    const S = new MutationObserver(() => c());
    S.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    n.addEventListener("change", c);
    return () => {
      B.disconnect();
      S.disconnect();
      cancelAnimationFrame(r);
      n.removeEventListener("change", c);
    };
  }, [demo, small, paused, l]);
  return demo ? (
    <canvas
      ref={o}
      className={small ? "still" : "motion"}
      width={small ? 144 : 640}
      height={small ? 108 : 480}
      role="img"
      aria-label={demo.name}
    />
  ) : (
    <span className={small ? "still" : "motion fallback"}>
      <DumbbellIcon />
    </span>
  );
}
function previewDemo(e) {
  if (e.main) {
    return demosForClass(e.main.title)[0];
  }
  const a = e.work.moves;
  return demoForMove(
    a.find((t) => demoForMove(t)?.id === "squat") ||
      a.find((t) => !!demoForMove(t)) || {
        name: "",
      },
  );
}
function HomeCover() {
  const { open, d: a, today, book, select, go } = useApp(),
    {
      totalMinutes,
      regular,
      main,
      work,
      slots,
      day,
      finished,
    } = useDay(),
    c = finished ? Math.round((day.run?.elapsed || 0) / 60) + slots.reduce((S, _) => S + (_.log?.minutes || 0), 0) : totalMinutes,
    B = weekOf(a);
  return (
    <section className="sun homeCover" aria-label="Training overview">
      <div className="row coverTop">
        <button className="toToday" onClick={() => select(today)}>
          Today
        </button>
        <button className="frost" onClick={() => open("calendar")}>
          <CalendarDaysIcon />
          {formatDay(a)}
        </button>
      </div>
      <div className="orbitWeek">
        <button aria-label="Previous week" onClick={() => select(addDays(a, -7))}>
          <ChevronLeftIcon />
        </button>
        {B.map((S, _) => {
          const h = dayView(book, S);
          return (
            <button
              key={S}
              onClick={() => select(S)}
              aria-pressed={a === S}
              aria-label={WEEKDAYS[_] + ", " + formatDay(S) + ", " + (h.finished ? "complete" : h.main?.title || h.work.mode)}
              className={(S === today ? "now " : "") + (h.finished ? "finished" : "")}
            >
              <i>{h.finished ? <CheckIcon /> : Number(S.slice(-2))}</i>
              {WEEKDAYS[_].slice(0, 3)}
            </button>
          );
        })}
        <button aria-label="Next week" onClick={() => select(addDays(a, 7))}>
          <ChevronRightIcon />
        </button>
      </div>
      <div className="road">
        <HomeMovie />
        <svg className="roadArc" viewBox="0 0 200 200" aria-hidden="true">
          <path d="M10 208 Q45 66 205 21" fill="none" stroke="#ffe499" strokeWidth="5" />
          <path d="M0 204 Q40 54 204 9" fill="none" stroke="#fff7d2" strokeDasharray="1 3" />
          <circle cx="134" cy="47" r="6" fill="#dc690c" stroke="white" strokeWidth="3" />
        </svg>
        <div key={a} className="reading">
          <div>
            {c || regular ? (
              <>
                {c}
                <small>min</small>
              </>
            ) : (
              "Rest"
            )}
          </div>
          <span>
            {finished
              ? "Training logged"
              : regular || main
                ? a === today
                  ? "Planned today"
                  : "Planned training"
                : "Recovery day"}
          </span>
          <button className="frost" onClick={() => go("Workouts", a)}>
            <ZapIcon fill="currentColor" />
            {main?.format || work.mode}
            <ArrowUpRightIcon />
          </button>
        </div>
      </div>
    </section>
  );
}
function EnergyCard() {
  const { book, d: date, today, go, open } = useApp(),
    { logged, planned, eaten, intake } = useDay(),
    [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 6e4);
    return () => clearInterval(timer);
  }, []);
  const ahead = date > today,
    live = date === today,
    health = useHealth(date),
    out = energyOut(book, date, today, now, health.day),
    measured = out.source === "health",
    hasFood = eaten.length > 0 || intake.some((entry) => entry.kind !== "Water"),
    eatenKcal = ahead ? planned.kcal : logged.kcal,
    burned = ahead ? out.fullDay : out.soFar,
    // A full turn is the whole day's burn, so the outer ring fills as the day goes on.
    scale = Math.max(1, eatenKcal, burned, out.fullDay || 0),
    gap = eatenKcal - burned,
    count = (value) => value.toLocaleString("en-US");
  return (
    <section className="panel energyCard">
      <SectionHead title="Calories in vs. out">
        <button className="link" onClick={() => go("Nutrition", date)}>
          {ahead ? "Plan meals" : "Log food"}
        </button>
      </SectionHead>
      <div className="energyMain">
        <Ring
          size={132}
          width={13}
          arcs={[
            {
              parts: [
                { to: burned / scale, color: "#b9f0dc" },
                { to: (ahead ? burned : burned - out.training) / scale, color: "var(--mint)" },
              ],
            },
            { parts: [{ to: eatenKcal / scale, color: "var(--accent)" }] },
          ]}
          aria-hidden="true"
        >
          <FlameIcon />
        </Ring>
        <div className="energyStats">
          {[
            ["in", "In", eatenKcal, ahead ? "Planned menu" : live ? "Eaten so far" : "Eaten"],
            ["out", "Out", burned, ahead ? "Expected burn" : live ? "Burned so far" : "Burned"],
          ].map(([kind, name, value, note]) => (
            <div key={kind} className={"energyStat " + kind}>
              <span>
                <b>{name}</b> {note}
              </span>
              <strong>
                {count(value)} <small>kcal</small>
              </strong>
            </div>
          ))}
        </div>
      </div>
      <p className="energyNet">
        {!ahead && !hasFood ? (
          live ? "No food logged yet today." : "No food was logged this day."
        ) : (
          <>
            <b>
              {count(Math.abs(gap))}
              {" kcal "}
              {gap < 0 ? "under" : "over"}
            </b>
            {" what you" + (ahead ? "’d burn" : live ? "’ve burned so far" : " burned")}
          </>
        )}
      </p>
      <div className="energyFoot">
        <small>
          {ahead || !out.training ? "" : count(out.resting) + " at rest + " + count(out.training) + (measured && !out.logged ? " active. " : " training. ")}
          {live ? "About " + count(out.fullDay) + " by the end of the day." : ""}
        </small>
        <button className="link" onClick={() => open("burn")}>
          {measured ? "Apple Health" : health.status === "ask" ? "Use Apple Health" : out.detailed ? "Estimate" : out.known ? "Improve estimate" : "Rough estimate. Add your weight"}
        </button>
      </div>
    </section>
  );
}
function HealthConnect() {
  const { d: date, book, today } = useApp(),
    { status, day } = useHealth(date),
    [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  if (status === "unavailable") return null;
  if (status === "ask") {
    return (
      <div className="stack callout">
        <strong>Use Apple Health</strong>
        <p>Kestrel can read your active and resting energy from your iPhone and Apple Watch. It only reads, and the numbers stay out of your journal and backups.</p>
        <button
          type="button"
          className="primary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setFailed(false);
            connectHealth(date)
              .catch(() => setFailed(true))
              .finally(() => setBusy(false));
          }}
        >
          Connect Apple Health
        </button>
        {failed && <p role="alert">Couldn’t open Apple Health. Check that the app was built with the HealthKit capability.</p>}
      </div>
    );
  }
  const out = energyOut(book, date, today, new Date(), day);
  return (
    <div className="stack callout">
      <strong>{out.source === "health" ? "Using Apple Health" : "No Apple Health data for this day"}</strong>
      <p>
        {out.source === "health"
          ? (out.measured ? "Active and resting energy both come from Health." : "Active energy comes from Health. Resting energy is estimated from the details below, because Health has little or none for this day.") +
            (out.logged ? " Your logged training is higher than the active energy Health recorded, so it’s used instead." : "")
          : "The estimate below is used instead. If you expected data, open the Health app, tap your profile, then Apps, and check that Kestrel can read active and resting energy."}
      </p>
    </div>
  );
}
function BurnSheet() {
  const { book, today, write, patchDay, close, toast } = useApp(),
    { goals } = book,
    metric = goals.metric,
    saved = goals.energy,
    base = restingBurn(book, today),
    height = saved?.height ?? goals.body?.height,
    [kg, setKg] = useState(base.known ? String(showWeight(base.kg, metric)) : ""),
    [tall, setTall] = useState(height ? String(showLength(height, metric)) : ""),
    [age, setAge] = useState(saved?.age ? String(saved.age) : ""),
    [sex, setSex] = useState(saved?.sex || "");
  return (
    <Sheet title="Calories burned">
      <HealthConnect />
      <p>
        {"Without Apple Health, resting burn comes from your weight" + (base.detailed ? ", height, age and sex. " : ". Height, age and sex make it more accurate. ")}
        Training adds an average for each kind of workout, scaled to the sets or minutes you log. Expect it to be off by 10–20% either way.
      </p>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          const next = toKg(+kg, metric);
          if (!base.known || Math.abs(next - base.kg) > 0.06) patchDay(today, { kg: next });
          write("goals", { ...goals, energy: +tall && +age && sex ? { height: toCm(+tall, metric), age: Math.round(+age), sex } : undefined });
          close();
          toast("Estimate updated");
        }}
      >
        <div className="two">
          <label>
            {"Weight (" + (metric ? "kg" : "lb") + ")"}
            <input type="number" inputMode="decimal" step="any" min={metric ? 25 : 55} max={metric ? 400 : 880} required value={kg} onChange={(event) => setKg(event.target.value)} />
          </label>
          <label>
            {"Height (" + (metric ? "cm" : "in") + ")"}
            <input type="number" inputMode="decimal" step="any" min={metric ? 90 : 36} max={metric ? 250 : 98} placeholder="Optional" value={tall} onChange={(event) => setTall(event.target.value)} />
          </label>
          <label>
            Age
            <input type="number" inputMode="numeric" min="13" max="110" placeholder="Optional" value={age} onChange={(event) => setAge(event.target.value)} />
          </label>
          <label>
            Sex
            <select value={sex} onChange={(event) => setSex(event.target.value)}>
              <option value="">Not set</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>
        </div>
        <p className="caption">The formula (Mifflin-St Jeor) only has female and male versions. A new weight is saved as today’s check-in. Everything stays in your journal.</p>
        <button className="primary">Save</button>
      </form>
    </Sheet>
  );
}
function TodayPage() {
  return (
    <div className="homeLayout">
      <div className="stack">
        <HomeCover />
        <EnergyCard />
      </div>
      <div className="stack">
        <WeeklySchedule />
        <GoalPanel />
      </div>
    </div>
  );
}
function WorkoutCover() {
  const { open, go, d: t, select } = useApp(),
    o = useDay(),
    { day, work, main, slots } = o,
    { start, rest, future, label } = useWorkoutAction(),
    c = previewDemo(o),
    S = main ? slots.indexOf(main) : -1,
    Icon = main ? UsersRoundIcon : work.mode === "Strength" ? DumbbellIcon : WindIcon;
  return (
    <section key={t} className="sun workoutCover">
      <div className="row coverTop">
        <button className="frost" aria-label="Back to overview" onClick={() => go("Today", t)}>
          <ChevronLeftIcon />
        </button>
        <div className="inline">
          <button className="frost" aria-label="Previous day" onClick={() => select(addDays(t, -1))}>
            <ChevronLeftIcon />
          </button>
          <button className="frost" onClick={() => open("calendar")}>
            {formatDay(t, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </button>
          <button className="frost" aria-label="Next day" onClick={() => select(addDays(t, 1))}>
            <ChevronRightIcon />
          </button>
        </div>
        <button
          className="frost"
          aria-label="Workout options"
          onClick={() => open(main ? (main.log ? "classLog" : "editClass") : "options", S)}
        >
          <EllipsisIcon />
        </button>
      </div>
      <WorkoutDroid />
      <h1>{main?.title || work.title}</h1>
      <div className="chips">
        {(!rest || main) && (
          <span>
            <Clock3Icon />
            {main?.minutes ?? work.minutes}
            {" min"}
          </span>
        )}
        {!main && !rest && (
          <span>
            <DumbbellIcon />
            {work.moves.length}
            {" exercises"}
          </span>
        )}
        <span>
          <Icon />
          {main?.format || work.mode}
        </span>
      </div>
      <div className="pillAction">
        {main ? (
          <button onClick={() => open(future ? "editClass" : "classLog", S)}>
            {main.log ? "Class log" : future ? "Edit class" : "Log class"}
          </button>
        ) : (future || rest) && !day.run ? (
          <button onClick={() => open("work")}>Edit workout</button>
        ) : (
          <button onClick={start}>{label}</button>
        )}
        {!c && (
          <button aria-label="Browse classes" onClick={() => open("classes")}>
            <UsersRoundIcon />
          </button>
        )}
      </div>
    </section>
  );
}

export { WorkoutCover, DemoPreview, TodayPage, BurnSheet };
