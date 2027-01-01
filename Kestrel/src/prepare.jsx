// Warm-ups on the Workouts page and in guided sets.
import { useState } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useApp, useDay } from "./ui.jsx";
import { DemoPreview } from "./today.jsx";
import { DemoButton } from "./demos/player.jsx";
import { demoForMove } from "./demos/library.js";
import { lastSets, newRun } from "./model.js";
import { drillKey, setKey, toggleWarm, warmSetText, warmSetsFor, warmupFor, warmupMinutes } from "./warmup.js";
import { beginRest } from "./rest.jsx";

const doseText = (item) => item.min + " " + item.unit;

// The first tick starts the session, like the first working set does.
function useWarm() {
  const { patch, d: date, today } = useApp(),
    { day, work } = useDay(),
    warm = day.run?.warm || [];
  return {
    warm,
    locked: date > today || !!day.run?.end,
    tap(key, move) {
      const run = day.run || newRun(work),
        rest = move == null || warm.includes(key) ? {} : beginRest(Math.min(60, work.moves[move].rest || 45), move);
      patch({ run: { ...run, warm: toggleWarm(warm, key), ...rest } });
    },
  };
}
// The heaviest weight entered today, or else last time, so warm-up sets can show a weight and not a percentage.
function useWorkingKg() {
  const { book, d: date } = useApp(),
    { day, work } = useDay();
  return (move) => {
    const heaviest = (sets) => Math.max(0, ...sets.map((set) => set.kg || 0));
    return heaviest(day.run?.sets[move] || []) || heaviest(lastSets(book, date, work.moves[move]));
  };
}
function DrillList() {
  const { work } = useDay(),
    { warm, locked, tap } = useWarm();
  return (
    <div className="list">
      {warmupFor(work).map((item) => {
        const done = warm.includes(drillKey(item));
        return (
          <div key={item.name} className={"exerciseLine" + (done ? " cleared" : "")}>
            <details>
              <summary>
                <DemoPreview small demo={demoForMove(item)} />
                <span>
                  <strong>{item.name}</strong>
                  <small>{doseText(item)}</small>
                </span>
              </summary>
              <p>{item.cue}</p>
              <div className="lineTools">
                <DemoButton move={item} />
              </div>
            </details>
            <button type="button" className={"setButton drillCheck" + (done ? " full" : "")} aria-pressed={done} aria-label={item.name + " done"} disabled={locked} onClick={() => tap(drillKey(item))}>
              <CheckIcon />
            </button>
          </div>
        );
      })}
    </div>
  );
}
// Folds away once it's done. It also starts folded if the working sets have begun, but never folds as one is
// ticked, since the list would jump under the finger.
function WarmupPanel() {
  const { day, work } = useDay(),
    { warm } = useWarm(),
    list = warmupFor(work),
    done = list.filter((item) => warm.includes(drillKey(item))).length,
    [started] = useState(() => !!day.run?.sets.flat().some((set) => set.done));
  if (!list.length || (day.run?.end && !done)) return null;
  return (
    <details className="warmup" open={!started && done < list.length}>
      <summary>
        <span>
          <strong>Warm-up</strong>
          <small>
            {done ? done + " of " + list.length + " done" : list.length + " moves \xB7 about " + (warmupMinutes(list) + (list[0].within ? list[0].min : 0)) + " min"}
          </small>
        </span>
        <ChevronDownIcon />
      </summary>
      <DrillList />
    </details>
  );
}
function WarmSets({ index }) {
  const { book } = useApp(),
    { day, work } = useDay(),
    { warm, locked, tap } = useWarm(),
    kg = useWorkingKg()(index),
    move = work.moves[index],
    steps = warmSetsFor(work)[index],
    isDone = (n) => warm.includes(setKey(index, n));
  if (!steps.length || (day.run?.end && !steps.some((_, n) => isDone(n)))) return null;
  return (
    <div className="warmSets" role="group" aria-label={"Warm-up sets, " + move.name}>
      <span>Warm-up</span>
      {steps.map((step, n) => {
        const text = warmSetText(move, step, kg, book.goals.metric);
        return (
          <button key={n} type="button" aria-pressed={isDone(n)} aria-label={"Warm-up set " + (n + 1) + ", " + text} disabled={locked} onClick={() => tap(setKey(index, n), index)}>
            {isDone(n) && <CheckIcon />}
            {text}
          </button>
        );
      })}
    </div>
  );
}

export { DrillList, WarmSets, WarmupPanel, doseText, useWarm, useWorkingKg };
