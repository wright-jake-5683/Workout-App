import { useState } from "react";
import {
  ScaleIcon,
  DropletsIcon,
  UtensilsIcon,
  PlusIcon,
  UsersRoundIcon,
  DumbbellIcon,
  TargetIcon,
  FlameIcon,
  BookOpenIcon,
  ChevronRightIcon,
} from "lucide-react";
import { useApp, Sheet } from "./ui.jsx";
import { dayView, formatDay, measurementLog, addDays, formatFluid, waterEntry } from "./model.js";
import { CoverSettings } from "./cover.jsx";
import { JournalBackup } from "./offline.jsx";

function unitLabel(e, a) {
  return e === 1 && a === "reps" ? "rep" : a;
}
function QuickLog() {
  const { d: e, today, open, go, book, select, patchDay } = useApp(),
    u = e > today ? today : e,
    { day, intake, waterMl } = dayView(book, u),
    { metric } = book.goals;
  return (
    <Sheet title="Quick log">
      <p>
        {u === today ? "Today \xB7 " : ""}
        {formatDay(u, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      </p>
      <button
        className="secondary"
        onClick={() => {
          select(u);
          open("checkin", 1);
        }}
      >
        <ScaleIcon />
        Body check-in
      </button>
      <button
        className="primary"
        onClick={() => {
          select(u);
          open("intake");
        }}
      >
        <UtensilsIcon />
        Log food or drink
      </button>
      <div className="waterButtons" role="group" aria-label={"Water, " + formatFluid(waterMl, metric) + " so far"}>
        {(metric ? [250, 500, 750] : [8, 12, 16]).map((size) => (
          <button key={size} disabled={intake.length >= 200} onClick={() => patchDay(u, { intake: [...intake, waterEntry(size, metric)] })}>
            <DropletsIcon />
            {"+ " + size + (metric ? " ml" : " oz")}
          </button>
        ))}
      </div>
      <button className="secondary" onClick={() => go("Nutrition", u)}>
        <UtensilsIcon />
        Meals
      </button>
      <button
        className="secondary"
        onClick={() => {
          select(u);
          open("meal", -1);
        }}
      >
        <PlusIcon />
        Plan a meal
      </button>
      <button
        className="secondary"
        onClick={() => {
          select(u);
          open("classes");
        }}
      >
        <UsersRoundIcon />
        Add or log a class
      </button>
      <button
        className="secondary"
        onClick={() => {
          select(u);
          if (day.run) {
            open("session");
          } else {
            go("Workouts", u);
          }
        }}
      >
        <DumbbellIcon />
        {day.run ? (day.run.end ? "Review workout" : "Resume workout") : "Open workout"}
      </button>
    </Sheet>
  );
}
function SettingsSheet() {
  const { book, write, status, open, toast } = useApp(),
    s = book.goals;
  return (
    <Sheet title="Settings">
      <label>
        Units
        <select
          value={s.metric ? "metric" : "us"}
          onChange={(u) => {
            write("goals", {
              ...s,
              metric: u.target.value === "metric",
            });
            toast("Units updated");
          }}
        >
          <option value="us">US · lb and inches</option>
          <option value="metric">Metric · kg and cm</option>
        </select>
      </label>
      <div className="settingslist">
        {[
          ["goal", "Training goal", TargetIcon],
          ["body", "Weight goal", ScaleIcon],
          ["nutrition", "Nutrition targets", FlameIcon],
          ["guide", "Plan guide", BookOpenIcon],
        ].map(([u, n, Icon]) => (
          <button key={u} className="row" onClick={() => open(u)}>
            <span className="inline">
              <Icon />
              {n}
            </span>
            <ChevronRightIcon />
          </button>
        ))}
      </div>
      <CoverSettings />
      <JournalBackup book={book} status={status} />
    </Sheet>
  );
}
function PlanGuide() {
  const { book } = useApp(),
    a = measurementLog(book, "kg").at(-1)?.v;
  return (
    <Sheet title="Kestis training plan" wide>
      <p>
        The aim is a lean, athletic build inspired by Cal Kestis. Pulls and carries train your back and grip. Presses and raises
        develop your shoulders and chest. Leg and core work help you move and stay stable. Your results will be individual.
      </p>
      <h3>Weeks 1–2 · Learn the lifts</h3>
      <p>
        Start with the three gym days, leaving a day between them. Warm up with 5–10 easy minutes, then practice each movement
        with little resistance. Use one or two sets and stop with a few good reps left. For a new machine, ask staff to check your
        setup.
      </p>
      <h3>Weeks 3–6 · Add reps</h3>
      <p>
        Work toward two sets per lift. For 8–12 reps, try 8 clean reps per set, then add one rep at the next session if you feel
        ready. Rest for the listed interval or longer if needed.
      </p>
      <h3>Weeks 7–12 · Add load gradually</h3>
      <p>
        When you can reach the top of the range with good form for two sessions, try the smallest weight increase and return to
        the low end. If form slips or fatigue persists, use less weight or fewer sets. Stop for pain, dizziness or unusual
        shortness of breath.
      </p>
      <h3>Group classes</h3>
      <p>
        Choose Classes on any day. Add a class alongside the workout, or replace it for the day or each week. Each class logs
        separately. Remove a substitute to reveal the original workout. To change a class after you log it, undo attendance first.
      </p>
      <h3>Conditioning and recovery</h3>
      <p>
        Build up from the scheduled cardio at your own pace. For general adult health, aim toward 150 minutes of moderate activity
        per week. A few brisk walks outside the gym can help. Take rest days and prioritize sleep.
      </p>
      <h3>Keep meals simple</h3>
      <p>
        Batch-cook a grain and a protein, keep frozen vegetables on hand, and mix and match fruit, dairy, beans and healthy fats.
        The menu is a starting example. Adjust portions to your hunger, energy needs and training. Check ingredient labels for
        accurate nutrition.
      </p>
      <p>
        For most healthy adults who exercise, a common protein range is 1.4–2.0 g per kg of body weight per day.
        {a
          ? " Based on your last weight, that\u2019s about " + Math.round(a * 1.4) + "\u2013" + Math.round(a * 2) + " g per day."
          : ""}
        {" Personal needs vary. If a health condition affects exercise or diet, get individual guidance."}
      </p>
      <h3>Review every four weeks</h3>
      <p>
        Compare your reps and loads, energy, recovery and optional measurements. You can improve strength and change body
        composition while weight stays stable. Completing 36 strength sessions is a good point to reassess the plan.
      </p>
      <div className="references">
        <a target="_blank" rel="noreferrer" href="https://acsm.org/resistance-training-guidelines-update-2026/">
          ACSM · Resistance training
        </a>
        <a target="_blank" rel="noreferrer" href="https://www.cdc.gov/physical-activity-basics/guidelines/adults.html">
          CDC · Activity guidelines
        </a>
        <a target="_blank" rel="noreferrer" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/">
          ISSN · Protein and exercise
        </a>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://www.cdc.gov/healthy-weight-growth/about/tips-for-balancing-food-activity.html"
        >
          CDC · Eating and activity
        </a>
      </div>
    </Sheet>
  );
}
function CalendarSheet() {
  const { d: e, select, close, today } = useApp(),
    [o, s] = useState(e);
  function u(n) {
    select(n);
    close();
  }
  return (
    <Sheet title="Choose a date">
      <label>
        Plan date
        <input type="date" value={o} required onChange={(n) => s(n.target.value)} />
      </label>
      <button className="primary" disabled={!o} onClick={() => u(o)}>
        Show day
      </button>
      <div className="two">
        <button className="secondary" onClick={() => u(addDays(e, -7))}>
          Previous week
        </button>
        <button className="secondary" onClick={() => u(addDays(e, 7))}>
          Next week
        </button>
      </div>
      <button className="link center" onClick={() => u(today)}>
        Back to today
      </button>
    </Sheet>
  );
}

export { unitLabel, SettingsSheet, PlanGuide, QuickLog, CalendarSheet };
