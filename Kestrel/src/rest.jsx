// The rest timer. The countdown lives in the run, so it survives closing a sheet, changing tab and reloading.
import { useEffect, useState, useSyncExternalStore } from "react";
import { BellIcon, BellOffIcon, TimerIcon } from "lucide-react";
import { useApp } from "./ui.jsx";
import { clockTime, nextSet, startRest } from "./model.js";
import { nextWarmup } from "./warmup.js";
import { nativeBridge } from "./storage.js";

// How long "Rest over" stays up.
const LINGER = 8e3,
  MUTE_KEY = "kestrel-rest-muted";
let audio,
  muted = false;
try {
  muted = localStorage.getItem(MUTE_KEY) === "yes";
} catch {
  // Starts with sound on.
}
const listeners = new Set(),
  subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  useMuted = () => useSyncExternalStore(subscribe, () => muted);
function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? "yes" : "no");
  } catch {
    // Lasts until the app closes.
  }
  listeners.forEach((listener) => listener());
}
// Call from a tap: browsers only let a page make sound later if it got ready during one.
function beginRest(seconds, move) {
  if (seconds && !muted) {
    try {
      audio ??= new AudioContext();
      if (audio.state !== "running") audio.resume().catch(() => {});
    } catch {
      // No sound here. The timer still shows.
    }
  }
  return startRest(seconds, move);
}
function chime() {
  if (muted) return;
  navigator.vibrate?.([180, 90, 180]);
  if (audio?.state !== "running") return;
  [660, 660, 990].forEach((pitch, n) => {
    const from = audio.currentTime + n * 0.2,
      tone = audio.createOscillator(),
      level = audio.createGain();
    tone.frequency.value = pitch;
    level.gain.setValueAtTime(0.0001, from);
    level.gain.exponentialRampToValueAtTime(0.35, from + 0.015);
    level.gain.exponentialRampToValueAtTime(0.0001, from + (n === 2 ? 0.45 : 0.16));
    tone.connect(level).connect(audio.destination);
    tone.start(from);
    tone.stop(from + 0.5);
  });
}
const restEnd = (run) => (run && !run.end && run.restUntil) || 0;

function useRest(run) {
  const until = restEnd(run),
    [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (Date.now() >= until + LINGER) return;
    const tick = () => {
        setNow(Date.now());
        if (Date.now() >= until + LINGER) clearInterval(timer);
      },
      timer = setInterval(tick, 250);
    tick();
    return () => clearInterval(timer);
  }, [until]);
  const left = Math.max(0, Math.ceil((until - now) / 1e3)),
    // The clock above can be a moment behind when a rest has just started.
    total = Math.max(1, run?.restTotal || left);
  return { left: Math.min(left, total), total, shown: !!until && now < until + LINGER };
}
function upNext(run) {
  const next = nextSet(run);
  if (!next) return "";
  const { name, sets } = run.work.moves[next.move],
    warm = nextWarmup(run, next.move);
  return name + (warm?.steps ? ", warm-up " + (warm.step + 1) + " of " + warm.steps.length : ", set " + (next.set + 1) + " of " + sets);
}
// `change` saves a patch to the run.
function RestTimer({ run, change, docked = false }) {
  const { left, total, shown } = useRest(run),
    quiet = useMuted();
  if (!shown) return null;
  const next = upNext(run),
    shift = (seconds) => {
      const until = Math.max(Date.now(), run.restUntil) + seconds * 1e3;
      change(until <= Date.now() ? { restUntil: 0 } : { restUntil: until, restTotal: Math.max(1, total + seconds) });
    };
  return (
    <div className={"restTimer" + (docked ? " docked" : "") + (left ? "" : " over")} role="group" aria-label="Rest timer">
      <TimerIcon />
      <div className="restText">
        <strong role={left ? "timer" : "status"}>{left ? clockTime(left) : "Rest over"}</strong>
        {next && <small>{"Next: " + next}</small>}
      </div>
      <button type="button" disabled={!left} aria-label="15 seconds less" onClick={() => shift(-15)}>
        −15
      </button>
      <button type="button" aria-label="15 seconds more" onClick={() => shift(15)}>
        +15
      </button>
      <button
        type="button"
        aria-pressed={!quiet}
        aria-label="Sound when rest is over"
        onClick={() => setMuted(!quiet)}
      >
        {quiet ? <BellOffIcon /> : <BellIcon />}
      </button>
      <button type="button" className="restSkip" onClick={() => change({ restUntil: 0 })}>
        {left ? "Skip" : "OK"}
      </button>
      <i aria-hidden="true" style={{ transform: "scaleX(" + left / total + ")" }} />
    </div>
  );
}
// Sits above the navigation on every page while someone rests, and sounds the alert wherever they are in the app.
function RestDock() {
  const { book, patchDay, modal } = useApp(),
    [date, day] = Object.entries(book.days).reduce((best, entry) => (restEnd(entry[1].run) > restEnd(best[1]?.run) ? entry : best), []),
    run = day?.run,
    until = restEnd(run),
    next = until ? upNext(run) : "",
    quiet = useMuted();
  // In the Xcode app iOS holds an alert for the same moment, for when the phone is locked by then. Nothing is
  // cancelled as time runs out, only when the rest is changed, skipped or replaced.
  useEffect(() => {
    nativeBridge?.postMessage(until > Date.now() ? { operation: "restSchedule", at: until, next, sound: !quiet } : { operation: "restCancel" }).catch(() => {});
  }, [until, next, quiet]);
  useEffect(() => {
    const wait = until - Date.now();
    if (wait <= 0) return;
    let lock,
      over = false;
    const free = () => {
        over = true;
        lock?.release().catch(() => {});
      },
      timer = setTimeout(() => {
        free();
        // A phone that slept through the end shouldn't beep minutes later, or repeat the alert iOS just gave.
        if (Date.now() - until < (nativeBridge ? 1e3 : 5e3)) chime();
      }, wait);
    // A locked phone pauses the page, so keep the screen on for the length of a rest where that's possible.
    navigator.wakeLock
      ?.request("screen")
      .then((held) => {
        lock = held;
        if (over) free();
      })
      .catch(() => {});
    return () => {
      clearTimeout(timer);
      free();
    };
  }, [until]);
  // Guided sets show the same timer inside the sheet.
  return until && modal !== "session" ? <RestTimer docked run={run} change={(more) => patchDay(date, { run: { ...run, ...more } })} /> : null;
}

export { RestDock, RestTimer, beginRest };
