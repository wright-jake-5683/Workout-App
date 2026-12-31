// Battle scoring on this side: how much effort the completed sets took. Only sets count. Crates, meals, water, classes,
// check-ins and the bonuses for finishing an exercise or a workout are never looked at here, and neither are prizes.
// The server turns effort into a score (supabase/migrations): 5 bolts per unit, times a handicap fixed at the start.
import { addDays, dayView, weekdayIndex } from "./model.js";

// Has to match kestrel.prize in the migration. Longer battles pay more per day too.
const LENGTHS = [
    { days: 3, name: "3 days", prize: 300 },
    { days: 7, name: "1 week", prize: 800 },
    { days: 30, name: "1 month", prize: 4000 },
  ],
  SECONDS = { reps: 4, sec: 1, min: 60 },
  // An average strength set: 10 or so reps and its rest. That's worth 1.
  UNIT = 120,
  DAY_LIMIT = 60,
  round = (n) => Math.round(n * 100) / 100;

// A set is worth the time it takes with its rest, so one 30-minute ride and a dozen lifts come out about even. The weight
// lifted isn't used: it says more about the person than the effort. What's typed in can't pass twice the plan.
const setEffort = (move, value) => (Math.min(value, move.max * 2) * SECONDS[move.unit] + Math.min(move.rest, 120)) / UNIT;

function dayEffort(day) {
  const { run } = day || {};
  if (!run) return 0;
  return round(Math.min(DAY_LIMIT, run.sets.reduce((sum, list, n) => sum + list.reduce((all, set) => all + (set.done ? setEffort(run.work.moves[n], set.reps) : 0), 0), 0)));
}

// What this person usually does, for the handicap: the effort planned for each weekday and the recent daily average.
function trainingLoad(book, today) {
  const plan = Array(7).fill(0);
  for (let n = 1; n <= 7; n++) {
    const date = addDays(today, n),
      { work, regular } = dayView(book, date);
    // A class that stands in for the workout has no sets to complete.
    if (regular) plan[weekdayIndex(date)] = round(Math.min(DAY_LIMIT, work.moves.reduce((sum, move) => sum + move.sets * setEffort(move, move.min), 0)));
  }
  let done = 0;
  for (let n = 1; n <= 28; n++) done += dayEffort(book.days[addDays(today, -n)]);
  return { plan, recent: round(done / 28) };
}

// Effort for each day of the battles that are running. Null when there's nothing to report.
function battleReport(book, battles, today) {
  const running = (battles || []).filter((battle) => battle.status === "running" && battle.start <= today);
  if (!running.length) return null;
  const days = {},
    from = running.map((battle) => battle.start).sort()[0];
  for (let date = from; date <= today; date = addDays(date, 1)) {
    const effort = dayEffort(book.days[date]);
    if (effort) days[date] = effort;
  }
  return { days, today };
}

export { LENGTHS, setEffort, dayEffort, trainingLoad, battleReport };
