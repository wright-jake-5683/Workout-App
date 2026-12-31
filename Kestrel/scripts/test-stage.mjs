// Runs the droid's own director for minutes at a time on every chassis and checks that nothing jumps, breaks or
// comes round again too soon. Run: npm test
import assert from "node:assert/strict";
import { CLIPS } from "../src/droid/clips/index.js";
import { STARTER } from "../src/game.js";
import { ITEMS } from "../src/items.js";

const store = {},
  noop = () => {},
  context = new Proxy({ globalAlpha: 1 }, { get: (o, key) => (key in o ? o[key] : noop), set: (o, key, value) => ((o[key] = value), true) }),
  item = (id) => ITEMS.find((entry) => entry.id === id);
globalThis.Path2D = class {};
globalThis.window = { devicePixelRatio: 1 };
globalThis.requestAnimationFrame = globalThis.cancelAnimationFrame = noop;
globalThis.localStorage = { getItem: (key) => store[key] ?? null, setItem: (key, value) => (store[key] = value) };
const { mountDroid } = await import("../src/droid/stage.js");

// The most each part may move in one frame while the chassis's own moves play.
const LIMIT = { shift: 14, bx: 9, crouch: 0.25, rot: 0.09, head: 0.16, hx: 14, hy: 14, aL: 0.6, aR: 0.6, bL: 0.7, bR: 0.7, wing: 0.35, tail: 0.45 },
  MINUTES = 8;
for (const body of Object.keys(CLIPS))
  for (const mood of ["play", "gym"]) {
    const look = Object.fromEntries(Object.entries({ ...STARTER, chassis: "chassis-" + body }).map(([kind, id]) => [kind, item(id)])),
      canvas = { getContext: () => context, getBoundingClientRect: () => ({ width: 390, height: 300 }) },
      seen = new Set(),
      played = {},
      at = body + " " + mood;
    let last = null,
      own = 0,
      soonest = Infinity;
    mountDroid(canvas, { look, mood }).advance(MINUTES * 60, (live, acts, ability) => {
      const pose = { ...live.pose },
        doing = () => at + " during " + acts.map((act) => act.name + " " + act.k.toFixed(2)).join(" and "),
        clips = !ability && acts.every((act) => act.clip);
      for (const act of acts) {
        if (seen.has(act) || act.entrance) continue;
        seen.add(act);
        own += act.clip ? 1 : 0;
        if (act.name in played) soonest = Math.min(soonest, live.t - played[act.name]);
        played[act.name] = live.t;
      }
      for (const key in pose) if (typeof pose[key] === "number") assert.ok(Number.isFinite(pose[key]), key + " " + doing());
      if (clips && last?.clips) for (const key in LIMIT) assert.ok(Math.abs(pose[key] - last.pose[key]) <= LIMIT[key], key + " jumps by " + (pose[key] - last.pose[key]).toFixed(2) + " " + doing());
      last = { pose, clips };
    });
    assert.ok(own > seen.size * 0.35, at + " plays enough of its own moves: " + own + " of " + seen.size);
    assert.ok(soonest > (mood === "gym" ? 60 : 240), at + " repeats after " + Math.round(soonest) + "s");
  }
console.log("Every chassis runs for " + MINUTES + " minutes on Today and Workouts without a jump or an early repeat");
