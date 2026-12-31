import { createContext, useContext, useRef, useEffect } from "react";
import {
  XIcon,
  BookOpenIcon,
  DumbbellIcon,
  FootprintsIcon,
  MoonIcon,
  WindIcon,
  PlusIcon,
  ChevronLeftIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  CheckIcon,
  PencilIcon,
  UtensilsIcon,
  UsersRoundIcon,
} from "lucide-react";
import {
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
  daysBetween,
} from "./model.js";
import { TRACKS, activePlan, describeWeek } from "./plans.js";

const TABS = ["Today", "Workouts", "Battle", "Hangar", "Nutrition", "Progress"],
  AppContext = createContext(null),
  useApp = () => useContext(AppContext),
  useDay = () => {
    const { book, d: a } = useApp();
    return dayView(book, a);
  };
function useWorkoutAction() {
  const { d: e, today, open, patch, go } = useApp(),
    { day, work } = useDay(),
    n = work.mode === "Rest",
    r = e > today;
  return {
    start: () => {
      if (day.run) {
        open("session");
        return;
      }
      if (n || r) {
        go("Workouts", e);
        return;
      }
      patch({
        run: newRun(work),
      });
      open("session");
    },
    rest: n,
    future: r,
    label: day.run
      ? day.run.end
        ? "View summary"
        : "Resume workout"
      : n
        ? "View recovery"
        : r
          ? "View workout"
          : "Start workout",
  };
}
function Brand() {
  return (
    <span className="brand">
      <svg viewBox="10 22 112 84" aria-hidden="true">
        <path fill="currentColor" d="M13 29h43l13 16L98 30h19L81 62 53 98l3-28-18-15h19L29 44ZM78 73l25 24H76L65 90Z" />
      </svg>
      KESTREL
    </span>
  );
}
function Sheet({ title, children, wide = false }) {
  const { close } = useApp(),
    o = useRef(null);
  useEffect(() => {
    const s = o.current,
      u = document.body.style.overflow;
    s.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      s.close();
      document.body.style.overflow = u;
    };
  }, []);
  return (
    <dialog
      ref={o}
      className={wide ? "wide" : ""}
      onCancel={(s) => {
        s.preventDefault();
        close();
      }}
      onClick={(s) => {
        if (s.target === o.current) {
          close();
        }
      }}
      aria-label={title}
    >
      <div className="sheet">
        <div className="sheettop row">
          <h2>{title}</h2>
          <button type="button" className="circle" onClick={close} aria-label="Close">
            <XIcon />
          </button>
        </div>
        <div className="sheetbody stack">{children}</div>
      </div>
    </dialog>
  );
}
function SectionHead({ title, children }) {
  return (
    <div className="row heading">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
function Meter({ value, total, color = "var(--accent)", label }) {
  return (
    <div
      className="meter"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total || 1}
      aria-valuenow={Math.min(total, value)}
    >
      <span
        style={{
          width: percentOf(value, total) + "%",
          background: color,
        }}
      />
    </div>
  );
}
const MODE_ICONS = {
  Strength: DumbbellIcon,
  Cardio: FootprintsIcon,
  Rest: MoonIcon,
  Mobility: WindIcon,
};
function PageHead() {
  const { d: e, today, tab, select, book, open } = useApp(),
    u = weekOf(e),
    n = e === today;
  return (
    <>
      <div className="pagehead row">
        <div className="pagetitle">
          <h1>
            {tab === "Today" && !n
              ? formatDay(e, {
                  weekday: "long",
                })
              : tab}
          </h1>
          {tab !== "Progress" && (
            <span className="muted datelong">
              {formatDay(e, {
                weekday: tab === "Today" && !n ? undefined : "long",
                month: "long",
                day: "numeric",
              })}
            </span>
          )}
        </div>
        {tab === "Progress" ? (
          <button className="primary compact" onClick={() => open("checkin")}>
            <PlusIcon />
            Check in
          </button>
        ) : (
          <div className="inline dater">
            {!n && (
              <button className="link current" onClick={() => select(today)}>
                Today
              </button>
            )}
            <button className="circle small prev" aria-label="Previous week" onClick={() => select(addDays(e, -7))}>
              <ChevronLeftIcon />
            </button>
            <button className="datebutton" onClick={() => open("calendar")}>
              <CalendarDaysIcon size={17} />
              <span className="range">{formatDay(u[0]) + " \u2013 " + formatDay(u[6])}</span>
              <span className="datecompact">
                {formatDay(e, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </button>
            <button className="circle small next" aria-label="Next week" onClick={() => select(addDays(e, 7))}>
              <ChevronRightIcon />
            </button>
          </div>
        )}
      </div>
      {tab !== "Progress" && (
        <div className="daystrip">
          {u.map((r, d) => {
            const { work, slots, main, finished } = dayView(book, r);
            return (
              <button
                key={r}
                className={"day" + (e === r ? " active" : "") + (r === today ? " now" : "")}
                aria-label={
                  WEEKDAYS[d] +
                  ", " +
                  formatDay(r) +
                  ", " +
                  (finished
                    ? "complete"
                    : (main?.title ?? work.mode) +
                      (slots.length ? " \xB7 " + slots.length + " class" + (slots.length > 1 ? "es" : "") : ""))
                }
                aria-pressed={e === r}
                onClick={() => select(r)}
              >
                <span>{WEEKDAYS[d].slice(0, 3)}</span>
                <b>{+r.slice(-2)}</b>
                <span className={"ind " + (slots.length ? "Class" : work.mode)}>
                  {finished ? <CheckIcon size={13} strokeWidth={3.6} /> : <i />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
function DishPhoto({ food }) {
  return food.photo >= 0 ? (
    <img className="dish" width="62" height="62" src={"./dish-" + food.photo + ".webp"} alt="" />
  ) : (
    <span className="dish placeholder">
      <UtensilsIcon />
    </span>
  );
}
function useMealToggle() {
  const { patch, d: a, today, toast } = useApp(),
    { foods, eaten, day } = useDay();
  return (n) => {
    if (a > today) {
      toast("You can log this meal on " + formatDay(a) + ".");
      return;
    }
    const r = eaten.includes(n);
    patch(setMealLogged(day, foods, n, r ? undefined : foods[n].portions));
    toast(r ? "Meal removed from log" : "Logged " + Math.round(foods[n].kcal * foods[n].portions) + " kcal");
  };
}
// Progress as an arc. `arcs` run from the outside in: { from, to } as shares of a full turn.
function Ring({ size = 92, width = 9, gap = 4, arcs, children, ...rest }) {
  return (
    <div className="ring" style={{ width: size, height: size }} {...rest}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {arcs.map(({ parts }, n) => {
          const r = size / 2 - width / 2 - n * (width + gap);
          return (
            <g key={n}>
              <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={width} stroke="var(--track)" />
              {parts.map(({ to, color }, i) => {
                const share = Math.max(0, Math.min(1, to || 0));
                return share > 0 ? (
                  <circle key={i} className="arc" cx={size / 2} cy={size / 2} r={r} strokeWidth={width} stroke={color} pathLength="100" strokeDasharray={share * 100 + " 100"} />
                ) : null;
              })}
            </g>
          );
        })}
      </svg>
      <span>{children}</span>
    </div>
  );
}
// The plan in use: its name, description and where the person is in it.
function PlanSummary() {
  const { book, today, open } = useApp(),
    { name, summary, track, start } = activePlan(book),
    phases = TRACKS[track],
    week = Math.floor(daysBetween(start, today) / 7) + 1,
    phase = phases.findLastIndex(([, , from]) => week >= from);
  return (
    <div className="planSummary">
      <div className="row">
        <h3>{name}</h3>
        {week > 0 && <span className="muted">{"Week " + week}</span>}
      </div>
      {summary && <p>{summary}</p>}
      <small>{describeWeek(book.plan.gym)}</small>
      <ol className="phases">
        {phases.map(([when, title], n) => (
          <li key={title} className={n < phase ? "past" : n === phase ? "now" : ""} aria-current={n === phase ? "step" : undefined}>
            <strong>{title}</strong>
            <small>{when}</small>
          </li>
        ))}
      </ol>
      <div className="planActions">
        <button className="secondary" onClick={() => open("guide")}>
          <BookOpenIcon />
          How to progress
        </button>
        <button className="secondary" onClick={() => open("newPlan")}>
          <PlusIcon />
          New plan
        </button>
      </div>
    </div>
  );
}
function GoalPanel() {
  const { book, today, open, tab } = useApp(),
    o = goalForecast(book, today),
    { goals } = book,
    u = goals.all ? "Workouts" : "Strength sessions";
  return (
    <section className="panel goal">
      <SectionHead title={tab === "Today" ? "Training goals" : "Training goal"}>
        <button className="link" onClick={() => open("goal")}>
          <PencilIcon />
          Edit
        </button>
      </SectionHead>
      <div className="goalmain">
        <Ring
          arcs={[{ parts: [{ to: o.done / goals.count, color: "var(--accent)" }] }]}
          role="progressbar"
          aria-label={u}
          aria-valuemin={0}
          aria-valuemax={goals.count || 1}
          aria-valuenow={Math.min(goals.count, o.done)}
        >
          <b className="percent">{o.remaining ? Math.min(99, Math.round(percentOf(o.done, goals.count))) : 100}%</b>
        </Ring>
        <div>
          <div className="goalcount">
            <strong>{o.done}</strong>
            {" / "}
            {goals.count}
          </div>
          <div className="muted">{u}</div>
        </div>
      </div>
      <div className="goalfoot row">
        <span>
          <CalendarDaysIcon size={17} />
          {o.remaining ? (o.estimate ? "Est. finish" : "Estimate paused") : "Completed"}
        </span>
        <button onClick={() => open("forecast")}>{o.estimate ? formatDate(o.estimate) : "See why"}</button>
      </div>
      {tab === "Progress" && (
        <button className="secondary full" onClick={() => open("forecast")}>
          How the timeline works
        </button>
      )}
      {tab === "Today" && <PlanSummary />}
    </section>
  );
}
function WeeklySchedule() {
  const { d: e, today, book, go, open, tab } = useApp(),
    o = weekOf(e),
    // An unfinished session from another week would otherwise have no way back in from Home.
    stray =
      tab === "Today" &&
      Object.keys(book.days)
        .filter((date) => book.days[date].run && !book.days[date].run.end && !o.includes(date))
        .sort()
        .at(-1);
  return (
    <section className="panel">
      <SectionHead title="Weekly schedule">
        <button className="link" onClick={() => open("guide")}>
          Plan guide
        </button>
      </SectionHead>
      <div>
        {o.map((s, u) => {
          const { day, work, slots, totalMinutes, regular, finished } = dayView(book, s),
            Icon = finished ? CheckIcon : slots.length ? UsersRoundIcon : MODE_ICONS[work.mode],
            c = slots.length ? [...(regular ? [work.title] : []), ...slots.map((B) => B.title)].join(" + ") : work.title;
          return (
            <button key={s} className={"schedule row" + (s === e ? " sel" : "") + (finished ? " done" : "")} onClick={() => go("Workouts", s)}>
              <i className="chip">
                <Icon />
              </i>
              <span>
                <strong>{c}</strong>
                <small>{s === today ? "Today" : WEEKDAYS[u]}</small>
              </span>
              {day.run && !day.run.end ? (
                <small className="resume">Resume</small>
              ) : (
                <small>{finished ? "Done" : totalMinutes ? totalMinutes + " min" : "Off"}</small>
              )}
            </button>
          );
        })}
        {stray && (
          <button className="schedule row" onClick={() => go("Workouts", stray)}>
            <i className="chip">
              <DumbbellIcon />
            </i>
            <span>
              <strong>{book.days[stray].run.work.title}</strong>
              <small>{formatDay(stray)}</small>
            </span>
            <small className="resume">Resume</small>
          </button>
        )}
      </div>
      {tab === "Workouts" && (
        <button className="secondary full newPlan" onClick={() => open("newPlan")}>
          <PlusIcon />
          New workout plan
        </button>
      )}
    </section>
  );
}
function RepeatChoice({ value, onChange, meal = false }) {
  const { d: l } = useApp();
  return (
    <div>
      <div className="fieldname">Apply changes to</div>
      <div className="segmented">
        <button type="button" aria-pressed={!value} onClick={() => onChange(false)}>
          {formatDay(l)}
          {" only"}
        </button>
        <button type="button" aria-pressed={value} onClick={() => onChange(true)}>
          {"Every "}
          {WEEKDAYS[weekdayIndex(l)]}
        </button>
      </div>
      {value && (
        <p className="caption">
          {"Updates the weekly "}
          {meal ? "menu" : "schedule"}
          {". Other dates with saved "}
          {meal ? "meal changes or logs" : "workouts"}
          {" stay as they are."}
        </p>
      )}
    </div>
  );
}

export {
  useApp,
  useDay,
  SectionHead,
  Sheet,
  Brand,
  useWorkoutAction,
  GoalPanel,
  WeeklySchedule,
  RepeatChoice,
  MODE_ICONS,
  Meter,
  Ring,
  useMealToggle,
  DishPhoto,
  AppContext,
  TABS,
  PageHead,
};
