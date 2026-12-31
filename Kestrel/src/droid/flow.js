// Plays the keyframed moves in clips/. Keys run along smooth curves, and every part then chases its curve on a
// spring of its own: the hips lead, the head follows, and arms, ears and tails settle last. The springs keep
// their speed from one clip to the next, so moves run together without passing through a stiff neutral pose.
//
// A clip is { d: seconds, channel: [time, value, time, value, ...], ... }. Channels are the pose fields in
// motion.js and start and end at zero without saying so. Short forms and extras:
//   a, b, ear       both arms, forearms or ears at once
//   hop: [[takeoff, airtime, height]]   a real jump, with its wind-up and landing added
//   osc: [[channel, hz, size, from, to, phase]]   a wave that swells in and out
//   cue: [[time, kind, x, y]]   a puff of particles
//   spin, flip      in whole turns, holding the last key
//   gym, tap        also dealt on Workouts, or when the droid is tapped
import { TAU, clamp, ease } from "./pen.js";

// [stiffness in rad/s, damping]. Under 1 swings past and settles.
const SPRINGS = {
    shift: [15, 1], bx: [13, 0.72], crouch: [18, 0.68], squash: [24, 0.6], rot: [12, 0.66], pitch: [12, 0.75], scale: [12, 0.8],
    head: [11, 0.55], hx: [12, 0.62], hy: [13, 0.6], lookX: [24, 1], lookY: [24, 1], lid: [32, 1],
    arm: [15, 1], long: [11, 0.75], aL: [11.5, 0.58], aR: [10.8, 0.58], bL: [9.6, 0.5], bR: [9, 0.5],
    ant: [9, 0.32], tail: [8, 0.45], curl: [6.5, 0.45], earL: [16, 0.4], earR: [15, 0.4],
    wing: [10, 0.6], wingFar: [9, 0.6], fold: [9, 0.85], jaw: [20, 0.75], glow: [9, 1], roll: [11, 1],
    bells: [12, 1], bar: [12, 1],
  },
  // Feet have to land when they say they do.
  FOOT = [26, 0.95],
  // These follow their curve exactly.
  DIRECT = new Set(["y", "spin", "flip", "front", "happy", "notes", "zz"]),
  PAIRS = { a: ["aL", "aR"], b: ["bL", "bR"], ear: ["earL", "earR"] },
  EXTRAS = new Set(["d", "hop", "osc", "cue", "gym", "tap"]),
  // On-off and whole-turn channels aren't scaled from one performance to the next.
  FIXED = new Set(["spin", "flip", "front", "happy", "notes", "zz", "arm", "lid", "bells", "bar", "fold"]),
  CUES = new Set(["dust", "steam", "spark", "note", "heart", "smoke", "ember", "zz"]);
for (const name of ["f0", "f1", "f2", "f3", "s0", "s1", "s2", "s3"]) SPRINGS[name] = FOOT;

// A smooth curve through the keys that never bulges past them, so a held pose really holds.
function track(keys, end, open) {
  const at = [],
    v = [];
  if (keys[0] > 0) at.push(0), v.push(0);
  for (let i = 0; i < keys.length; i += 2) at.push(keys[i]), v.push(keys[i + 1]);
  if (!open && at.at(-1) < end) at.push(end), v.push(0);
  const n = at.length,
    slope = Array.from({ length: n - 1 }, (_, i) => (v[i + 1] - v[i]) / (at[i + 1] - at[i])),
    m = v.map((_, i) => {
      const [p, q] = [slope[i - 1], slope[i]];
      if (!i || i === n - 1 || p * q <= 0) return 0;
      const [h, g] = [at[i] - at[i - 1], at[i + 1] - at[i]];
      return (3 * (h + g)) / ((2 * g + h) / p + (g + 2 * h) / q);
    });
  return { at, v, m };
}
function sample({ at, v, m }, k) {
  const last = at.length - 1;
  if (k <= at[0]) return v[0];
  if (k >= at[last]) return v[last];
  let i = 0;
  while (k > at[i + 1]) i++;
  const h = at[i + 1] - at[i],
    q = (k - at[i]) / h,
    r = 1 - q;
  return v[i] * (1 + 2 * q) * r * r + v[i + 1] * (3 - 2 * q) * q * q + h * q * r * (m[i] * r - m[i + 1] * q);
}

const ready = new WeakMap();
function compile(clip) {
  let made = ready.get(clip);
  if (made) return made;
  made = { tracks: [], waves: [] };
  for (const [name, keys] of Object.entries(clip))
    if (!EXTRAS.has(name)) for (const channel of PAIRS[name] || [name]) made.tracks.push([channel, track(keys, clip.d, name === "spin" || name === "flip")]);
  for (const [name, ...wave] of clip.osc || []) for (const channel of PAIRS[name] || [name]) made.waves.push([channel, ...wave]);
  ready.set(clip, made);
  return made;
}

// How this performance differs from the last one: tempo, where it lingers, and how far each part goes.
const perform = (random = Math.random) => ({ speed: 0.9 + random() * 0.2, linger: (random() - 0.5) * 0.05, size: 0.9 + random() * 0.18, gain: {}, random });
const gain = (r, channel) => (FIXED.has(channel) ? 1 : (r.gain[channel] ??= r.size * (0.92 + r.random() * 0.16)));

// Where a clip wants every channel to be `k` seconds in. `aims` go through springs, `now` is used as it is.
function aim(clip, k, r, aims, now) {
  const { tracks, waves } = compile(clip),
    add = (to, channel, value) => (to[channel] = (to[channel] || 0) + value);
  k += Math.sin((k / clip.d) * TAU) * r.linger * clip.d;
  for (const [channel, curve] of tracks) {
    const whole = channel === "spin" || channel === "flip" ? TAU : 1;
    add(DIRECT.has(channel) ? now : aims, channel, sample(curve, k) * whole * gain(r, channel));
  }
  for (const [channel, hz, size, from, to, phase = 0] of waves) {
    const edge = Math.min(0.45, (to - from) / 2.5),
      w = ease((k - from) / edge) * ease((to - k) / edge),
      s = Math.sin((k - from) * hz * TAU + phase);
    // A foot taps. It can't swing below the floor.
    if (w) add(now, channel, (channel[0] === "f" && channel.length === 2 ? Math.max(0, s) : s) * size * w * gain(r, channel));
  }
  for (const [off, air, high] of clip.hop || []) {
    const q = clamp((k - off) / air),
      power = clamp(high / 70, 0.3, 1.1),
      swell = (a, b) => (k <= a || k >= b ? 0 : Math.sin(((k - a) / (b - a)) * Math.PI) ** 2);
    add(now, "y", 4 * q * (1 - q) * high * gain(r, "y"));
    add(now, "crouch", (swell(off - 0.42, off + 0.08) * 0.62 + swell(off + air - 0.04, off + air + 0.5) * 0.6) * power);
    add(now, "squash", (swell(off + air - 0.03, off + air + 0.3) * 0.07 - swell(off - 0.08, off + air * 0.6) * 0.06) * power);
    add(now, "head", (swell(off + air, off + air + 0.55) * 0.07 - swell(off - 0.05, off + air * 0.8) * 0.05) * power);
  }
}

// The springs for one droid.
class Flow {
  parts = {};
  own = 0;
  speed = 0;
  // Adds the clips that are playing to the pose. `heading` runs from 1 facing left to -1 facing right, so a droid
  // that turns part way through a clip crosses over instead of jumping.
  apply(p, acts, dt, heading) {
    const aims = {},
      now = {};
    for (const { def, k, r } of acts) aim(def, Math.min(k, def.d), r, aims, now);
    const { parts } = this,
      looks = "lookX" in aims || "lookY" in aims ? 1 : 0;
    for (const name in aims) parts[name] ||= { x: 0, v: 0 };
    this.own += (looks - this.own) * Math.min(1, dt * 7);
    const before = parts.shift?.x || 0,
      steps = Math.ceil(dt / 0.009),
      h = dt / steps;
    for (const name in parts) {
      const part = parts[name],
        to = aims[name] || 0,
        [w, z] = SPRINGS[name];
      for (let i = 0; i < steps; i++) {
        part.v += ((to - part.x) * w * w - 2 * z * w * part.v) * h;
        part.x += part.v * h;
      }
      if (!to && Math.abs(part.x) < 1e-4 && Math.abs(part.v) < 1e-3) {
        delete parts[name];
        continue;
      }
      if (name === "shift") p.shift += part.x * heading;
      else p[name] += part.x;
    }
    for (const name in now) p[name] += name === "shift" ? now[name] * heading : now[name];
    this.speed = (((parts.shift?.x || 0) - before) / dt) * heading;
    for (const name of ["f0", "f1", "f2", "f3", "fold", "jaw", "arm"]) p[name] = Math.max(0, p[name]);
    return p;
  }
}

// Deals names so that four in five others play before one comes back, and remembers what has played
// when the page is opened again.
const kept = {};
function dealer(names, key, random = Math.random) {
  const place = "kestrel-moves-" + key,
    wait = Math.min(names.length - 1, Math.floor(names.length * 0.8));
  if (!kept[place])
    try {
      kept[place] = JSON.parse(localStorage.getItem(place));
    } catch {}
  return () => {
    // Another droid on the page may have dealt since, so the list is shared.
    const played = (Array.isArray(kept[place]) ? kept[place] : []).filter((name) => names.includes(name)).slice(-wait),
      fresh = names.filter((name) => !played.includes(name)),
      pick = fresh[Math.floor(random() * fresh.length)];
    kept[place] = [...played, pick];
    try {
      localStorage.setItem(place, JSON.stringify(kept[place]));
    } catch {}
    return pick;
  };
}

export { Flow, SPRINGS, DIRECT, EXTRAS, PAIRS, CUES, aim, compile, dealer, perform };
