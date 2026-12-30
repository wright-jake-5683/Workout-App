import { useState } from "react";
import { UsersRoundIcon, DumbbellIcon, UtensilsIcon, ScaleIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useApp, SectionHead, GoalPanel, Sheet, Meter } from "./ui.jsx";
import { IntakeWeek } from "./diary.jsx";
import {
  sortedDays,
  diaryCount,
  weekOf,
  formatDate,
  dayView,
  showWeight,
  showLength,
  measurementLog,
  roundTo,
  daysBetween,
  formatDay,
  toKg,
  toCm,
  weightForecast,
  goalForecast,
} from "./model.js";
import { unitLabel } from "./settings.jsx";

function unitNames(e) {
  return {
    wt: e ? "kg" : "lb",
    dist: e ? "cm" : "in",
  };
}
function ProgressPage() {
  const { book, today, open, go, select } = useApp(),
    s = book.goals,
    [u, n] = useState(7),
    r = sortedDays(book).filter(
      ([S, _]) => S <= today && (_.run || _.classes?.some((h) => h.log) || _.kg || _.cm || _.note || diaryCount(_)),
    ),
    { wt, dist } = unitNames(s.metric),
    x = weekOf(today)
      .map((S) => book.days[S])
      .filter((S) => S?.run?.end),
    y = weekOf(today).flatMap((S) => book.days[S]?.classes?.filter((_) => _.log) ?? []),
    c = y.reduce((S, _) => S + _.log.minutes, 0),
    B = x.reduce((S, _) => S + _.run.sets.flat().filter((h) => h.done).length, 0);
  return (
    <div className="gridpage progresspage">
      <div className="stack">
        <section className="panel stack">
          <SectionHead title="This week" />
          <div className="statline">
            <div>
              <b>{x.length + y.length}</b>
              <small>Workouts</small>
            </div>
            <div>
              <b>{x.filter((S) => S.run?.work.mode === "Strength").length + y.filter((S) => S.strength).length}</b>
              <small>Strength</small>
            </div>
            <div>
              <b>{B}</b>
              <small>Sets done</small>
            </div>
            <div>
              <b>{weekOf(today).reduce((S, _) => S + diaryCount(book.days[_]), 0)}</b>
              <small>{"Food & drink"}</small>
            </div>
          </div>
          {!!y.length && (
            <div className="row">
              <span className="inline">
                <UsersRoundIcon size={19} />
                {y.length} {y.length === 1 ? "class" : "classes"}
                {" attended"}
              </span>
              <b>
                {c}
                {" min"}
              </b>
            </div>
          )}
        </section>
        <IntakeWeek />
        <Measurements />
        <StrengthLog />
        <section className="panel stack loghistory">
          <SectionHead title="Log history" />
          {!r.length && <p>Workouts, meals and check-ins appear here as you record them.</p>}
          <div className="list">
            {r.slice(0, u).map(([S, _]) => (
              <div key={S} className="stack history">
                <strong>{formatDate(S)}</strong>
                {_.run && (
                  <button
                    onClick={() => {
                      select(S);
                      open("session");
                    }}
                    className="row"
                  >
                    <span className="inline">
                      <DumbbellIcon />
                      {_.run.work.title}
                    </span>
                    <small>
                      {_.run.end
                        ? _.run.sets.flat().filter((h) => h.done).length +
                          (_.run.sets.flat().filter((h) => h.done).length === 1 ? " set" : " sets")
                        : "Resume"}
                    </small>
                  </button>
                )}
                {_.classes?.map(
                  (h, L) =>
                    h.log && (
                      <button
                        key={h.id}
                        onClick={() => {
                          select(S);
                          open("classLog", L);
                        }}
                        className="row"
                      >
                        <span className="inline">
                          <UsersRoundIcon />
                          {h.title}
                        </span>
                        <small>
                          {h.log.minutes}
                          {" min"}
                        </small>
                      </button>
                    ),
                )}
                {!!diaryCount(_) && (
                  <button onClick={() => go("Nutrition", S)} className="row">
                    <span className="inline">
                      <UtensilsIcon />
                      {diaryCount(_)} {diaryCount(_) === 1 ? "item" : "items"}
                    </span>
                    <small>
                      {dayView(book, S).logged.kcal}
                      {" kcal"}
                    </small>
                  </button>
                )}
                {!!(_.kg || _.cm || _.note) && (
                  <button
                    className="row"
                    onClick={() => {
                      select(S);
                      open("checkin", 1);
                    }}
                  >
                    <span className="inline">
                      <ScaleIcon />
                      {[_.kg && showWeight(_.kg, s.metric) + " " + wt, _.cm && showLength(_.cm, s.metric) + " " + dist, _.note]
                        .filter(Boolean)
                        .join(" \xB7 ")}
                    </span>
                    <PencilIcon size={17} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {r.length > u && (
            <button className="secondary" onClick={() => n(u + 12)}>
              Show earlier entries
            </button>
          )}
        </section>
      </div>
      <div className="stack">
        <GoalPanel />
        <BodyGoalPanel />
      </div>
    </div>
  );
}
function Measurements() {
  const { book, open } = useApp(),
    t = book.goals.metric,
    [l, o] = useState("kg"),
    s = measurementLog(book, l).slice(-30),
    u = s.map((B) => (l === "kg" ? showWeight(B.v, t) : showLength(B.v, t))),
    n = l === "kg" ? unitNames(t).wt : unitNames(t).dist,
    r = Math.min(...u),
    d = Math.max(...u),
    f = roundTo(u.at(-1) - u[0]),
    x = (B) =>
      s.length === 1 ? 160 : 10 + (300 * daysBetween(s[0].day, s[B].day)) / Math.max(1, daysBetween(s[0].day, s.at(-1).day)),
    y = (B) => (d === r ? 56 : 100 - (84 * (u[B] - r)) / (d - r)),
    c = s.map((B, S) => x(S) + "," + y(S)).join(" ");
  return (
    <section className="panel stack measures">
      <SectionHead title="Measurements">
        <button className="link" onClick={() => open("checkin")}>
          <PlusIcon />
          Log
        </button>
      </SectionHead>
      <div className="segmented">
        <button aria-pressed={l === "kg"} onClick={() => o("kg")}>
          Weight
        </button>
        <button aria-pressed={l === "cm"} onClick={() => o("cm")}>
          Waist
        </button>
      </div>
      {s.length ? (
        <>
          <div className="row">
            <h2>
              {u.at(-1)} {n}
            </h2>
            {s.length > 1 && (
              <span>
                {f > 0 ? "+" : ""}
                {f} {n}
                {" since "}
                {formatDay(s[0].day)}
              </span>
            )}
          </div>
          {s.length > 1 ? (
            <div className="chart">
              <svg viewBox="0 0 320 116" role="img" aria-label={"Recent measurements in " + n + ": " + u.join(", ")}>
                <defs>
                  <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#fb733d" stopOpacity=".28" />
                    <stop offset="100%" stopColor="#fb733d" stopOpacity=".01" />
                  </linearGradient>
                </defs>
                {[16, 58, 100].map((B) => (
                  <line key={B} x1={10} x2={310} y1={B} y2={B} stroke="#37393c" strokeDasharray="3,4" />
                ))}
                <polygon points={"10,112 " + c + " 310,112"} fill="url(#area)" />
                <polyline points={c} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
                {s.map((B, S) => (
                  <circle key={S} cx={x(S)} cy={y(S)} r={3} fill="var(--accent)" stroke="#1a1b1c">
                    <title>
                      {formatDate(B.day)}
                      {" \xB7 "}
                      {u[S]} {n}
                    </title>
                  </circle>
                ))}
              </svg>
              <div className="row caption">
                <span>
                  {formatDay(s[0].day)}
                  {" \xB7 "}
                  {u[0]} {n}
                </span>
                <span>
                  {formatDay(s.at(-1).day)}
                  {" \xB7 "}
                  {u.at(-1)} {n}
                </span>
              </div>
            </div>
          ) : (
            <p className="caption">
              {"First check-in on "}
              {formatDate(s[0].day)}. Add another date to plot a trend.
            </p>
          )}
        </>
      ) : (
        <p>
          {"Check in under similar conditions each time. Your "}
          {l === "kg" ? "weight" : "waist measurement"}
          {" trend will appear here."}
        </p>
      )}
    </section>
  );
}
function CheckinSheet() {
  const { book, d: a, index, today, write, close, toast } = useApp(),
    n = book.goals.metric,
    [r, d] = useState(index === 1 && a <= today ? a : today),
    [f, x] = useState(false),
    y = book.days[r] || {},
    { wt, dist } = unitNames(n),
    S = y.kg || y.cm || y.note;
  function _(h) {
    write(r, {
      ...y,
      ...h,
    });
    close();
    toast("Check-in " + (f ? "removed" : "saved"));
  }
  return (
    <Sheet title="Body check-in">
      <label>
        Date
        <input
          type="date"
          value={r}
          max={today}
          onChange={(h) => {
            if (h.target.value && h.target.value <= today) {
              d(h.target.value);
              x(false);
            }
          }}
        />
      </label>
      <form
        key={r}
        className="stack"
        onSubmit={(h) => {
          h.preventDefault();
          const L = new FormData(h.currentTarget),
            v = Number(L.get("w")),
            I = Number(L.get("waist")),
            A = String(L.get("note")).trim();
          if (!v && !I && !A) {
            toast("Add a measurement or note.");
            return;
          }
          _({
            kg: v ? toKg(v, n) : undefined,
            cm: I ? toCm(I, n) : undefined,
            note: A,
          });
        }}
      >
        <div className="two">
          <label>
            Weight ({wt})
            <input
              name="w"
              type="number"
              min={n ? 20 : 44}
              max={n ? 450 : 990}
              step="any"
              inputMode="decimal"
              defaultValue={y.kg ? showWeight(y.kg, n) : ""}
              placeholder="Optional"
            />
          </label>
          <label>
            Waist ({dist})
            <input
              name="waist"
              type="number"
              min={n ? 25 : 10}
              max={n ? 360 : 142}
              step="any"
              inputMode="decimal"
              defaultValue={y.cm ? showLength(y.cm, n) : ""}
              placeholder="Optional"
            />
          </label>
        </div>
        <label>
          Notes
          <textarea name="note" maxLength={480} placeholder="Energy, sleep, or how your lifts felt…" defaultValue={y.note} />
        </label>
        <p className="caption">
          One check-in per day. Editing this date updates its existing entry. Change measurement units in Settings.
        </p>
        <button className="primary" type="submit">
          {S ? "Update check-in" : "Save check-in"}
        </button>
        {S && !f && (
          <button className="link center danger" type="button" onClick={() => x(true)}>
            Delete check-in
          </button>
        )}
        {f && (
          <div className="two">
            <button type="button" className="secondary" onClick={() => x(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="secondary danger"
              onClick={() =>
                _({
                  kg: undefined,
                  cm: undefined,
                  note: undefined,
                })
              }
            >
              Confirm delete
            </button>
          </div>
        )}
      </form>
    </Sheet>
  );
}
function BodyGoalPanel() {
  const { book, today, open } = useApp(),
    l = weightForecast(book, today),
    o = book.goals,
    { wt } = unitNames(o.metric);
  return (
    <section className="panel stack bodygoal">
      <SectionHead title="Weight goal">
        {l && (
          <button className="link" onClick={() => open("body")}>
            <PencilIcon />
            Edit
          </button>
        )}
      </SectionHead>
      {l ? (
        <>
          <div className="row">
            <b>
              {showWeight(l.current, o.metric)} {wt}
              {" now"}
            </b>
            <span className="muted">
              {"Goal \xB7 "}
              {showWeight(l.to, o.metric)} {wt}
            </span>
          </div>
          <Meter value={l.percent} total={100} label="Weight goal" />
          {l.range && (
            <div>
              <small>Estimated window</small>
              <h3>
                {formatDate(l.range.early)}
                {" \u2013 "}
                {formatDate(l.range.late)}
              </h3>
            </div>
          )}
          <p>{l.message}</p>
          <button className="secondary" onClick={() => open("weightHelp")}>
            How this is estimated
          </button>
        </>
      ) : (
        <>
          <p>
            Optional for adults 20 and over. Set a weight goal to see a rough date range, or stick with your training goal and
            track your strength.
          </p>
          <button className="secondary" onClick={() => open("body")}>
            <ScaleIcon />
            Set weight goal
          </button>
        </>
      )}
    </section>
  );
}
function BodyGoalSheet() {
  const { book, today, close, write, toast } = useApp(),
    s = book.goals,
    u = s.metric,
    n = measurementLog(book, "kg").at(-1),
    r = s.body,
    { wt, dist } = unitNames(u),
    [x, y] = useState(n ? String(showWeight(n.v, u)) : r ? String(showWeight(r.from, u)) : ""),
    [c, B] = useState(r ? String(showWeight(r.to, u)) : ""),
    [S, _] = useState(r ? String(showLength(r.height, u)) : ""),
    [h, L] = useState(""),
    [v, I] = useState(false);
  function A() {
    const W = toCm(+S, u),
      M = toKg(+x, u),
      E = toKg(+c, u);
    if (Math.abs(M - E) < 0.04) {
      return L("For maintenance, use the training goal and regular check-ins instead.");
    }
    if (Math.min(M, E) / (W / 100) ** 2 < 18.5) {
      return L(
        "This height and weight combination needs individual advice before setting a weight target. Check your entries or speak with a clinician.",
      );
    }
    write("goals", {
      ...s,
      body: {
        from: M,
        to: E,
        height: W,
        start: today,
      },
    });
    write(today, {
      ...book.days[today],
      kg: M,
    });
    close();
    toast("Weight goal saved");
  }
  return (
    <Sheet title="Weight goal">
      <p>Start a new estimate using today’s weight. This also updates today’s check-in. Other dates stay in your history.</p>
      <form
        className="stack"
        onSubmit={(W) => {
          W.preventDefault();
          A();
        }}
      >
        <div className="two">
          <label>
            Today ({wt})
            <input
              type="number"
              inputMode="decimal"
              min={u ? 25 : 55}
              max={u ? 450 : 990}
              step="any"
              value={x}
              required
              onChange={(W) => y(W.target.value)}
            />
          </label>
          <label>
            Goal ({wt})
            <input
              type="number"
              inputMode="decimal"
              min={u ? 25 : 55}
              max={u ? 450 : 990}
              step="any"
              value={c}
              required
              onChange={(W) => B(W.target.value)}
            />
          </label>
        </div>
        <label>
          Height ({dist})
          <input
            type="number"
            inputMode="decimal"
            min={u ? 100 : 40}
            max={u ? 250 : 98}
            step="any"
            required
            value={S}
            onChange={(W) => _(W.target.value)}
            placeholder={u ? "Total centimeters" : "Total inches"}
          />
        </label>
        <p className="caption">
          Use the training goal instead if you’re pregnant, nursing, managing an eating disorder or need medical guidance for
          weight changes. This tool uses a basic BMI screen and cannot determine your ideal weight.
        </p>
        <label className="checkbox">
          <input type="checkbox" required />
          I’m at least 20 and weight tracking is appropriate for me.
        </label>
        {h && <p className="error">{h}</p>}
        <button className="primary">Save weight goal</button>
        {r && !v && (
          <button type="button" className="link danger center" onClick={() => I(true)}>
            Remove weight goal
          </button>
        )}
        {v && (
          <div className="stack">
            <p>Remove the estimate and keep your check-ins?</p>
            <div className="two">
              <button type="button" className="secondary" onClick={() => I(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="secondary danger"
                onClick={() => {
                  write("goals", {
                    ...s,
                    body: undefined,
                  });
                  close();
                }}
              >
                Remove goal
              </button>
            </div>
          </div>
        )}
      </form>
    </Sheet>
  );
}
function GoalSheet() {
  const { book, today, write, close, toast } = useApp(),
    [s, u] = useState(book.goals),
    n = goalForecast(
      {
        ...book,
        goals: s,
      },
      today,
    );
  return (
    <Sheet title="Training goal">
      <form
        className="stack"
        onSubmit={(r) => {
          r.preventDefault();
          write("goals", s);
          close();
          toast("Training goal updated");
        }}
      >
        <label>
          What counts
          <select
            value={s.all ? "all" : "strength"}
            onChange={(r) =>
              u({
                ...s,
                all: r.target.value === "all",
              })
            }
          >
            <option value="strength">Strength sessions only</option>
            <option value="all">All workouts</option>
          </select>
        </label>
        <div className="two">
          <label>
            Target sessions
            <input
              required
              type="number"
              inputMode="numeric"
              value={s.count || ""}
              min={1}
              max={365}
              onChange={(r) =>
                u({
                  ...s,
                  count: Math.min(365, Math.max(0, Math.floor(+r.target.value))),
                })
              }
            />
          </label>
          <label>
            Starting date
            <input
              type="date"
              value={s.start}
              max={today}
              onChange={(r) => {
                if (r.target.value && r.target.value <= today) {
                  u({
                    ...s,
                    start: r.target.value,
                  });
                }
              }}
              required
            />
          </label>
        </div>
        <div className="stack callout">
          <b>
            {n.frequency}
            {" scheduled per week"}
          </b>
          <p>
            {n.done}
            {" logged since "}
            {formatDate(s.start)}
            {". "}
            {n.remaining
              ? n.estimate
                ? "Estimated finish around " + formatDate(n.estimate) + "."
                : n.planned
                  ? "Forecast paused until your pace picks up."
                  : "Schedule matching workouts to see an estimate."
              : "Goal complete."}
          </p>
        </div>
        <p className="caption">
          To change frequency, edit your weekly schedule in Workouts. Set a new starting date to begin another goal without losing
          your history.
        </p>
        <button className="primary">Save goal</button>
      </form>
    </Sheet>
  );
}
function ForecastSheet() {
  const { book, today, open } = useApp(),
    l = goalForecast(book, today);
  return (
    <Sheet title="Your timeline">
      <div className="stack callout">
        <small>{l.remaining ? "Estimated finish" : "Goal reached"}</small>
        <h2>{l.estimate ? formatDate(l.estimate) : "Estimate paused"}</h2>
        <p>
          {l.remaining} {book.goals.all ? "workouts" : "strength sessions"}
          {" left \xB7 "}
          {l.frequency}
          {" scheduled per week"}
        </p>
      </div>
      <h3>Based on your calendar</h3>
      <p>
        {l.planned
          ? "At your scheduled frequency, the milestone falls on " + formatDate(l.planned) + "."
          : "Your schedule needs more matching sessions."}
        {
          " Each completed workout and attended class counts once. A substitute takes the place of the original workout. An extra class counts separately. For strength goals, only strength workouts and classes marked for strength count."
        }
      </p>
      <h3>Based on your pace</h3>
      <p>
        {l.rate === null
          ? "After 14 days, your last two to four full weeks of logging also count."
          : "You averaged " +
            roundTo(l.rate, 2) +
            " qualifying workouts per week over the last " +
            l.completeWeeks +
            " full weeks."}
        {" If your recent pace is slower than your plan, the forecast uses the later date. With no recent sessions, it pauses."}
      </p>
      <p className="caption">
        This is a workout milestone. How your body changes depends on training, nutrition, recovery and genetics.
      </p>
      <button className="secondary" onClick={() => open("goal")}>
        <PencilIcon />
        Edit training goal
      </button>
    </Sheet>
  );
}
function WeightHelp() {
  return (
    <Sheet title="Weight estimates">
      <p>
        Each estimate divides the remaining weight change by a range of weekly rates, starting today. Your target is optional.
      </p>
      <p>
        For planning, Kestrel assumes about 0.25–0.5% of current weight per week for loss and 0.1–0.25% for gain, with an upper
        limit of 0.45 kg (about 1 lb) per week. These are conservative modeling choices. Weight gained can include fat and water.
      </p>
      <p>
        After four weigh-ins spanning at least two weeks in the last 35 days, the app fits a line through them. The most recent
        entry must be within 10 days. The range uses 75–125% of your observed pace, capped to avoid projecting rapid change.
      </p>
      <p>
        A flat or reversed trend pauses the forecast. Daily fluctuations and changes to your routine can shift it. Estimates
        beyond two years are withheld.
      </p>
      <p className="caption">
        {"Read about "}
        <a target="_blank" rel="noreferrer" href="https://www.cdc.gov/healthy-weight-growth/losing-weight/">
          gradual weight loss
        </a>
        {", "}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/healthy-ways-to-gain-weight/"
        >
          weight gain
        </a>
        {" and "}
        <a target="_blank" rel="noreferrer" href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html">
          adult BMI screening
        </a>
        .
      </p>
    </Sheet>
  );
}
function StrengthLog() {
  const { book, select, open } = useApp(),
    [l, o] = useState(""),
    s = book.goals.metric,
    u = sortedDays(book).flatMap(([x, y]) => {
      const c = y.run;
      return !c?.end || c.work.mode !== "Strength"
        ? []
        : c.work.moves.flatMap((B, S) => {
            const _ = c.sets[S].filter((h) => h.done);
            return _.length
              ? [
                  {
                    date: x,
                    name: B.name,
                    unit: B.unit,
                    sets: _,
                  },
                ]
              : [];
          });
    }),
    n = Array.from(new Set(u.map((x) => x.name))),
    r = n.includes(l) ? l : n[0],
    d = u.filter((x) => x.name === r),
    f = unitNames(s).wt;
  return n.length ? (
    <section className="panel stack performance">
      <SectionHead title="Exercise history" />
      <label>
        Compare logged sets
        <select value={r} onChange={(x) => o(x.target.value)}>
          {n.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <div className="list">
        {d.slice(0, 10).map((x, y) => (
          <button
            key={y}
            className="performanceRow"
            onClick={() => {
              select(x.date);
              open("session");
            }}
          >
            <small>{formatDate(x.date)}</small>
            <span>
              {x.sets
                .map((c) => (c.kg ? showWeight(c.kg, s) + " " + f + " \xD7 " : "") + c.reps + " " + unitLabel(c.reps, x.unit))
                .join("   \xB7   ")}
            </span>
          </button>
        ))}
      </div>
      <p className="caption">
        {d.length === 1
          ? "Log this exercise again to compare your reps and loads across sessions."
          : "Up to 10 recent sessions, newest first. Tap a date for the full workout."}
      </p>
    </section>
  ) : null;
}

export { GoalSheet, CheckinSheet, BodyGoalSheet, ForecastSheet, WeightHelp, ProgressPage };
