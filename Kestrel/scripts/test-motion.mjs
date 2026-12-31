// Plays every clip on the body it was written for and checks that it moves smoothly, stays above the floor and
// comes back to rest, and that moves are dealt without early repeats. Run: npm test
import assert from "node:assert/strict";
import { CHASSIS } from "../src/droid/chassis.js";
import { CLIPS } from "../src/droid/clips/index.js";
import { CUES, DIRECT, EXTRAS, Flow, PAIRS, SPRINGS, aim, dealer, perform } from "../src/droid/flow.js";
import { MOVES, rest } from "../src/droid/motion.js";
import { Pen } from "../src/droid/pen.js";

const STEP = 1 / 60,
  pose = Object.keys(rest()),
  even = () => ({ speed: 1, linger: 0, size: 1, gain: {}, random: () => 0.5 }),
  // How much of each part's usual range it may cover in one frame before it reads as a snap.
  LIMIT = { shift: 9, bx: 6, crouch: 0.17, rot: 0.06, pitch: 0.05, head: 0.1, hx: 8, hy: 10, aL: 0.42, aR: 0.42, bL: 0.5, bR: 0.5, tail: 0.32, curl: 0.2, wing: 0.24, wingFar: 0.24, fold: 0.13, y: 11, f0: 14, f1: 14, f2: 14, f3: 14, s0: 14, s1: 14, s2: 14, s3: 14 },
  problems = [],
  flag = (ok, ...words) => ok || problems.push(words.join(" "));

// A canvas that only tracks where things land, to catch hands and NaN going where they shouldn't.
globalThis.Path2D = class {};
const canvas = () => {
  const bad = { nan: 0 };
  const watch = (...n) => n.some((v) => typeof v === "number" && !Number.isFinite(v)) && bad.nan++;
  return { bad, g: new Proxy({ globalAlpha: 1 }, { get: (o, k) => (k in o ? o[k] : watch), set: (o, k, v) => ((o[k] = v), true) }) };
};
function drawOn(body, p, t) {
  const { bad, g } = canvas(),
    col = Object.fromEntries(["accent", "accentLow", "shell", "shellLow", "frame", "frameLow", "ink", "joint", "eye", "eyeHot", "eyeLow"].map((k) => [k, "#000000"])),
    c = { pen: new Pen(g), p, live: {}, col, t, sway: 0, lean: 0, roll: p.roll, stepDir: 1, height: p.y, hands: [], handBase: [0, -160, 0], neck() {}, back() {}, wear() {} };
  CHASSIS[body](c);
  const [, y, r] = c.handBase;
  return { nan: bad.nan, low: p.arm > 0.5 || body === "titan" ? Math.max(-999, ...c.hands.map(([a, b]) => y + a * Math.sin(r) + b * Math.cos(r))) : -999 };
}

assert.deepEqual(Object.keys(CLIPS).sort(), Object.keys(CHASSIS).sort());
const everything = new Map();
let still = 0;
let total = 0;
for (const [body, clips] of Object.entries(CLIPS)) {
  const names = Object.keys(clips);
  // Whatever a body already draws badly standing still isn't a move's fault.
  still = drawOn(body, rest(), 0).nan;
  assert.equal(names.length, 50, body);
  assert.ok(names.filter((name) => clips[name].gym).length >= 9, body + " training moves");
  assert.ok(names.filter((name) => clips[name].tap).length >= 6, body + " tap moves");
  for (const name of names) {
    const clip = clips[name],
      at = body + "." + name,
      channels = Object.keys(clip).filter((key) => !EXTRAS.has(key)),
      used = [...channels, ...(clip.osc || []).map(([key]) => key)].flatMap((key) => PAIRS[key] || [key]);
    total++;
    flag(!MOVES[name], at, "shares a name with a common move");
    flag(clip.d >= 3 && clip.d <= 8, at, "lasts", clip.d);
    // In-depth: several parts at work, not one thing wobbling.
    flag(new Set(used).size >= 4, at, "only moves", new Set(used).size, "parts");
    for (const key of used) flag(pose.includes(key) && (key in SPRINGS || DIRECT.has(key)), at, "has no channel", key);
    for (const key of channels) {
      const keys = clip[key];
      flag(keys.length % 2 === 0 && keys.every(Number.isFinite), at, key, "is malformed");
      for (let i = 0; i < keys.length; i += 2) flag(keys[i] >= 0 && keys[i] <= clip.d && (!i || keys[i] > keys[i - 2]), at, key, "is out of order at", keys[i]);
      if (key === "spin" || key === "flip") flag(Number.isInteger(keys.at(-1)), at, key, "ends part way round");
    }
    for (const [key, , , from, to] of clip.osc || []) flag(from >= 0 && to <= clip.d && to > from, at, key, "wave runs past the end");
    for (const [when, kind] of clip.cue || []) flag(CUES.has(kind) && when < clip.d, at, "cue", kind, when);
    for (const [off, air] of clip.hop || []) flag(off > 0.15 && off + air < clip.d, at, "hop at", off);

    // Play it through, then let it settle.
    const flow = new Flow(),
      r = even(),
      path = [];
    let last = null;
    for (let k = STEP; k < clip.d + 1.6; k += STEP) {
      const p = flow.apply(rest(), k < clip.d ? [{ def: clip, k, r }] : [], STEP, 1);
      for (const key of pose) {
        if (typeof p[key] !== "number") continue;
        flag(Number.isFinite(p[key]), at, key, "is not a number at", k.toFixed(2));
        if (last && LIMIT[key]) flag(Math.abs(p[key] - last[key]) <= LIMIT[key], at, key, "snaps by", (p[key] - last[key]).toFixed(2), "at", k.toFixed(2));
      }
      flag(p.y > -8 && p.y < 125, at, "is at height", p.y.toFixed(0), "at", k.toFixed(2));
      flag(Math.abs(p.shift) < 82, at, "strays", p.shift.toFixed(0));
      if (Math.round(k * 60) % 6 === 0) {
        const { nan, low } = drawOn(body, { ...p, crouch: p.crouch + 0.08 }, k);
        flag(nan <= still, at, "draws NaN at", k.toFixed(2));
        flag(low - p.y < 6, at, "hand is", (low - p.y).toFixed(0), "under the floor at", k.toFixed(2));
        if (k < clip.d) path.push(p);
      }
      last = p;
    }
    for (const key of pose) if (key in LIMIT) flag(Math.abs(last[key]) < LIMIT[key] * 0.1, at, key, "never settles");

    everything.set(at, path);
  }
  // No two moves on a body follow the same path.
  const range = { shift: 60, bx: 30, crouch: 1, rot: 0.2, head: 0.25, hx: 25, hy: 30, aL: 1.5, aR: 1.5, bL: 1.5, bR: 1.5, y: 60, f0: 50, f1: 50, f2: 50, f3: 50, s0: 40, s1: 40, s2: 40, s3: 40, tail: 0.8, curl: 0.8, wing: 0.7, fold: 0.8, jaw: 1, lookX: 1, lookY: 1, pitch: 0.2, glow: 1, spin: 3, flip: 3 },
    paths = names.map((name) => [name, everything.get(body + "." + name)]);
  for (let i = 0; i < paths.length; i++)
    for (let j = 0; j < i; j++) {
      let far = 0;
      for (let n = 0; n < 40; n++) {
        const [a, b] = [paths[i][1], paths[j][1]].map((path) => path[Math.floor((n / 40) * path.length)]);
        for (const key in range) far += ((a[key] - b[key]) / range[key]) ** 2;
      }
      flag(Math.sqrt(far / 40) > 0.45, body, paths[i][0], "looks like", paths[j][0], Math.sqrt(far / 40).toFixed(2));
    }
}
if (problems.length) {
  console.error(problems.length + " problems:\n" + problems.slice(0, 400).join("\n"));
  process.exit(1);
}
assert.equal(total, 400);

// Two performances of one clip differ, and the springs come out the same at any frame rate.
const [a, b] = [1, 2].map(() => {
  const to = {};
  aim(CLIPS.scout.peekOverWall, 2.4, perform(), to, {});
  return to;
});
assert.notDeepEqual(a, b);
const at = (dt) => {
  const flow = new Flow(),
    r = even();
  let p;
  for (let n = 1; n <= Math.round(2.4 / dt); n++) p = flow.apply(rest(), [{ def: CLIPS.lynx.archedBack, k: n * dt, r }], dt, 1);
  return p;
};
for (const key of ["crouch", "hy", "tail", "rot"]) assert.ok(Math.abs(at(1 / 30)[key] - at(1 / 120)[key]) < 0.06 * Math.max(1, Math.abs(at(1 / 120)[key])), key);

// Going from one clip straight into another never jumps.
const flow = new Flow(),
  r = even();
let before = null;
for (let k = STEP; k < 9; k += STEP) {
  const acts = [{ def: CLIPS.titan.coreCharge, k, r }, { def: CLIPS.titan.heavyStomp, k: k - 5.62, r }].filter((act) => act.k > 0 && act.k < act.def.d),
    p = flow.apply(rest(), acts, STEP, 1);
  if (before) for (const key of ["aL", "bL", "bx", "rot", "crouch"]) assert.ok(Math.abs(p[key] - before[key]) <= LIMIT[key], key + " at " + k);
  before = p;
}

// Four in five others play before a move comes back, even when the page is reopened, and nothing is left out.
const store = {};
globalThis.localStorage = { getItem: (key) => store[key] ?? null, setItem: (key, value) => (store[key] = value) };
const names = Array.from({ length: 60 }, (_, i) => "m" + i),
  dealt = [];
for (let visit = 0; visit < 100; visit++) {
  // A new key each time stands in for a fresh page reading what the last one saved.
  store["kestrel-moves-v" + visit] = store["kestrel-moves-v" + (visit - 1)] ?? null;
  const deal = dealer(names, "v" + visit);
  for (let i = 0; i < 6; i++) dealt.push(deal());
}
for (let i = 0; i < dealt.length; i++) assert.ok(!dealt.slice(Math.max(0, i - 48), i).includes(dealt[i]), "early repeat");
assert.equal(new Set(dealt).size, names.length);
store["kestrel-moves-broken"] = "{not json";
assert.ok(names.includes(dealer(names, "broken")()));
console.log("All " + total + " chassis moves play smoothly and don't repeat early");
