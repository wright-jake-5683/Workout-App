// How the droid moves. Moves add to a living idle pose with a weight that eases in and out, so any move can
// follow any other without a cut. The director deals them from a shuffled bag and varies speed and size.
import { TAU, clamp, ease, lerp } from "./pen.js";

const rest = () => ({
  y: 0, shift: 0, scale: 1, crouch: 0, squash: 0, rot: 0, flip: 0, spin: 0,
  head: 0, hx: 0, hy: 0, lookX: 0, lookY: 0, lid: 0, happy: 0,
  arm: 0, long: 0, aL: 0, aR: 0, bL: 0, bR: 0, fL: 0, fR: 0,
  walk: 0, phase: 0, rope: null, bells: 0, bar: 0, zz: 0, notes: 0, alpha: 1,
});
const bump = (k, a, b) => (k < a || k > b ? 0 : Math.sin(((k - a) / (b - a)) * Math.PI)),
  hop = (k) => 4 * k * (1 - k),
  both = (p, a, b = 0) => {
    p.aL += a;
    p.aR += a;
    p.bL += b;
    p.bR += b;
  };
// A jump with anticipation, stretch and a soft landing. k runs 0..1.
function leap(p, k, high) {
  const air = clamp((k - 0.24) / 0.5);
  p.y += hop(air) * high;
  p.crouch += bump(k, 0, 0.3) * 0.75 + bump(k, 0.72, 1) * 0.6;
  p.squash += bump(k, 0.74, 0.92) * 0.07 - bump(k, 0.22, 0.42) * 0.07;
  p.head += bump(k, 0.68, 1) * 0.08 - bump(k, 0.2, 0.5) * 0.06;
}

// run(p, k, d, w, r): k seconds in, d length, w weight, r = { side, speed, size } for this performance.
const MOVES = {
  lookout: { seconds: 3.4, run(p, k, d, w, r) {
    const s = Math.sin((k / d) * TAU) * r.side;
    p.lookX += s * w;
    p.head += s * 0.13 * w;
    p.hx += s * 12 * w;
    p.hy -= 6 * w;
  } },
  curious: { seconds: 2.8, run(p, k, d, w, r) {
    p.head += 0.24 * r.side * w;
    p.hx += -10 * w;
    p.lookY += Math.sin(k * 3) * 0.4 * w;
    p.rot -= 0.06 * w;
    p.lid += bump(k, 1, 1.2) + bump(k, 1.35, 1.55);
  } },
  hop: { seconds: 1.3, run: (p, k, d, w, r) => leap(p, k / d, 74 * r.size) },
  bounce: { seconds: 2.9, run(p, k, d, w, r) {
    leap(p, ((k / d) * 3) % 1, 40 * r.size);
    p.happy = 1;
  } },
  dance: { seconds: 5.4, run(p, k, d, w, r) {
    const b = k * 5.2 * r.speed,
      s = Math.sin(b);
    p.shift += s * 16 * w;
    p.rot += s * 0.1 * w;
    p.head -= s * 0.17 * w;
    p.crouch += (0.16 + Math.abs(Math.cos(b)) * 0.26) * w;
    p.arm += w;
    p.aL += (1.5 + Math.sin(b) * 0.9) * w;
    p.aR += (1.5 - Math.sin(b) * 0.9) * w;
    p.bL += 0.7 * w;
    p.bR += 0.7 * w;
    p.long += 0.5 * w;
    p.fL += Math.max(0, Math.sin(b)) * 18 * w;
    p.fR += Math.max(0, -Math.sin(b)) * 18 * w;
    p.happy = 1;
    p.notes = w;
  } },
  groove: { seconds: 4.6, run(p, k, d, w, r) {
    const b = k * 6.4 * r.speed;
    p.hy += Math.abs(Math.sin(b)) * 15 * w;
    p.head += Math.sin(b) * 0.09 * w;
    p.crouch += Math.abs(Math.sin(b)) * 0.18 * w;
    p.fR += Math.max(0, Math.sin(b * 2)) * 11 * w;
    p.lid += 0.45 * w;
    p.notes = w;
  } },
  spin: { seconds: 2, run(p, k, d, w, r) {
    p.crouch += bump(k, 0, 0.45) * 0.5 + bump(k, 1.4, 1.9) * 0.4;
    p.spin += ease((k - 0.35) / 1.1) * TAU * r.side;
    p.y += hop(clamp((k - 0.35) / 1.1)) * 34;
    p.arm += bump(k, 0.2, 1.8);
    both(p, 1.5 * bump(k, 0.2, 1.8));
    p.happy = k > 1.2 ? 1 : 0;
  } },
  backflip: { seconds: 1.9, run(p, k, d) {
    const q = k / d,
      air = clamp((q - 0.26) / 0.46);
    leap(p, q, 170);
    p.flip += ease(air) * TAU;
  } },
  wave: { seconds: 3, run(p, k, d, w, r) {
    const a = w * (1.8 + Math.sin(k * 9) * 0.06),
      b = (0.75 + Math.sin(k * 9) * 0.5) * w;
    p.arm += w;
    p.long += 1.1 * w;
    if (r.side < 0) (p.aL += a), (p.bL += b), (p.aR += 0.3 * w);
    else (p.aR += a), (p.bR += b), (p.aL += 0.3 * w);
    p.head += r.side * -0.1 * w;
    p.happy = 1;
  } },
  stretch: { seconds: 4.4, run(p, k, d, w, r) {
    const s = Math.sin((k / d) * TAU) * r.side;
    p.arm += w;
    p.long += 1.3 * w;
    both(p, 2.05 * w, 0.85 * w);
    p.rot += s * 0.2 * w;
    p.head += s * 0.12 * w;
    p.crouch -= 0.16 * w;
    p.lid += 0.7 * w * Math.abs(s);
  } },
  sneeze: { seconds: 2.6, run(p, k) {
    const wind = ease(k / 1.2) * (1 - ease((k - 1.2) / 0.1)),
      blow = bump(k, 1.22, 1.9);
    p.head -= wind * -0.16 + blow * 0.24;
    p.hy += -wind * 10 + blow * 20;
    p.hx += wind * 10 - blow * 22;
    p.lid += wind * 0.8 + blow;
    p.crouch += blow * 0.35;
    p.shift += blow * 9;
    p.sneeze = k > 1.24 && k < 1.34;
  } },
  doze: { seconds: 5.6, run(p, k, d, w) {
    const wake = ease((k - 4.5) / 0.22),
      deep = w * (1 - wake);
    p.lid += deep;
    p.head += (0.17 + Math.sin(k * 2) * 0.02) * deep * -1;
    p.hy += 16 * deep;
    p.crouch += 0.34 * deep;
    p.zz = k > 1 && k < 4.4 ? 1 : 0;
    p.y += bump(k, 4.5, 4.9) * 22;
    p.lookX += Math.sin((k - 4.7) * 9) * wake * w;
  } },
  balance: { seconds: 4.6, run(p, k, d, w, r) {
    const wob = Math.sin(k * 7) * 0.05 + Math.sin(k * 3.1) * 0.06;
    if (r.side < 0) p.fL += 46 * w;
    else p.fR += 46 * w;
    p.arm += w;
    p.aL += (1.55 + wob * 5) * w;
    p.aR += (1.55 - wob * 5) * w;
    p.rot += (r.side * 0.06 + wob) * w;
    p.head -= wob * 1.6 * w;
  } },
  march: { seconds: 4, run(p, k, d, w, r) {
    const b = k * 6.5 * r.speed;
    p.fL += Math.max(0, Math.sin(b)) * 36 * w;
    p.fR += Math.max(0, -Math.sin(b)) * 36 * w;
    p.crouch += Math.abs(Math.cos(b)) * 0.12 * w;
    p.arm += w;
    p.aL += (0.55 - Math.sin(b) * 0.5) * w;
    p.aR += (0.55 + Math.sin(b) * 0.5) * w;
    p.bL += 0.9 * w;
    p.bR += 0.9 * w;
  } },
  shimmy: { seconds: 1.8, run(p, k, d, w) {
    p.rot += Math.sin(k * 26) * 0.05 * w;
    p.head += Math.sin(k * 26 + 1) * 0.08 * w;
    p.lid += 0.8 * w;
  } },
  // Workouts
  rope: { seconds: 6.6, gym: true, run(p, k, d, w, r) {
    const b = k * 1.75 * r.speed,
      q = (b + 0.02) % 1,
      air = clamp((q - 0.2) / 0.6);
    p.y += hop(air) * 44 * w;
    p.crouch += (0.12 + bump(q, 0.8, 1) * 0.32 + bump(q, 0, 0.2) * 0.32) * w;
    p.arm += w;
    both(p, (1.48 + Math.sin(b * TAU) * 0.09) * w);
    p.rope = { a: (b - 0.5) * TAU, w };
  } },
  squats: { seconds: 5.6, gym: true, run(p, k, d, w, r) {
    const s = (1 - Math.cos((k / d) * TAU * 3)) / 2;
    p.crouch += s * 1.05 * w;
    p.arm += w;
    both(p, (0.5 + s * 1) * w, 0.1 * w);
    p.rot -= s * 0.07 * w;
    p.lid += s * 0.35 * w;
  } },
  curls: { seconds: 5.6, gym: true, run(p, k, d, w, r) {
    const b = (k / d) * TAU * 3,
      l = (1 - Math.cos(b)) / 2,
      q = (1 + Math.cos(b)) / 2;
    p.arm += w;
    both(p, 0.62 * w);
    p.bL += l * 2 * w;
    p.bR += q * 2 * w;
    p.rot += (l - 0.5) * 0.07 * w;
    p.lookX += (q - l) * 0.6 * w;
    p.bells = w;
  } },
  press: { seconds: 5.4, gym: true, run(p, k, d, w, r) {
    const s = (1 - Math.cos((k / d) * TAU * 3)) / 2;
    p.arm += w;
    p.long += (1 + s * 0.95) * w;
    both(p, lerp(1.72, 2.2, s) * w, lerp(1.35, 0.8, s) * w);
    p.crouch += (1 - s) * 0.2 * w;
    p.lookY -= s * 0.6 * w;
    p.bar = w;
  } },
  jacks: { seconds: 4.8, gym: true, run(p, k, d, w, r) {
    const q = (k * 1.6 * r.speed) % 1,
      s = (1 - Math.cos(q * TAU)) / 2;
    p.y += Math.abs(Math.sin(q * TAU)) * 30 * w;
    p.crouch += Math.max(0, Math.cos(q * TAU * 2)) * 0.2 * w;
    p.arm += w;
    p.long += s * 1.1 * w;
    both(p, (0.3 + s * 1.75) * w, s * 0.7 * w);
  } },
  box: { seconds: 4.4, gym: true, run(p, k, d, w, r) {
    const b = k * 7.5 * r.speed,
      l = Math.max(0, Math.sin(b)) ** 2,
      q = Math.max(0, -Math.sin(b)) ** 2;
    p.arm += w;
    p.aL += lerp(0.95, 1.6, l) * w;
    p.bL += lerp(1.7, 0, l) * w;
    p.aR += lerp(0.95, 1.6, q) * w;
    p.bR += lerp(1.7, 0, q) * w;
    p.shift += (q - l) * 13 * w;
    p.rot += (q - l) * 0.1 * w;
    p.crouch += (0.2 + Math.abs(Math.sin(b)) * 0.1) * w;
    p.lid += 0.3 * w;
  } },
  sprint: { seconds: 4.4, gym: true, run(p, k, d, w, r) {
    p.walk += w;
    p.phase += k * 15 * r.speed;
    p.rot -= 0.13 * w;
    p.y += Math.abs(Math.sin(k * 15 * r.speed)) * 12 * w;
    p.arm += w;
    p.aL += (0.6 + Math.sin(k * 15 * r.speed) * 0.55) * w;
    p.aR += (0.6 - Math.sin(k * 15 * r.speed) * 0.55) * w;
    p.bL += 1.3 * w;
    p.bR += 1.3 * w;
    p.runs = w;
  } },
};

// Entrances: how the droid turns up when a page opens. `from` places it off its mark.
const ENTRANCES = {
  drop: { seconds: 1.5, run(p, k) {
    const fall = clamp(k / 0.5);
    p.y += (1 - fall * fall) * 520;
    p.crouch += bump(k, 0.46, 1.05) * 1.1;
    p.squash += bump(k, 0.46, 0.8) * 0.13;
    p.y += bump(k, 0.86, 1.2) * 18;
    p.head += bump(k, 0.5, 1.3) * 0.12;
    p.land = k > 0.5 && k < 0.56;
  } },
  stroll: { seconds: 0.1, from: 1, run() {} },
  strollBack: { seconds: 0.1, from: -1, run() {} },
  dash: { seconds: 1.7, run(p, k, d, w, r) {
    const q = 1 - (1 - clamp(k / 1.05)) ** 3;
    p.shift += (1 - q) * 640 * r.side;
    p.walk += 1 - ease((k - 0.7) / 0.4);
    p.phase += q * 26;
    p.rot += r.side * (-0.2 * (1 - ease((k - 0.6) / 0.25)) + 0.16 * bump(k, 0.75, 1.5));
    p.skid = k > 0.6 && k < 1;
  } },
  tumble: { seconds: 1.8, run(p, k, d, w, r) {
    const q = 1 - (1 - clamp(k / 1.2)) ** 2;
    p.shift += (1 - q) * 560 * r.side;
    p.flip -= (1 - q) * TAU * 2 * r.side;
    p.crouch += (1 - ease((k - 0.9) / 0.4)) * 0.9 + bump(k, 1.25, 1.7) * 0.25;
    p.y += bump(k, 0.95, 1.45) * 34;
  } },
  jets: { seconds: 2.4, run(p, k) {
    const q = ease(k / 1.7);
    p.y += (1 - q) * 470 + Math.sin(k * 9) * 6 * (1 - q);
    p.rot += Math.sin(k * 3) * 0.12 * (1 - q);
    p.crouch += bump(k, 1.6, 2.2) * 0.6;
    p.arm += 1 - ease((k - 1.7) / 0.5);
    both(p, 1.2 * (1 - ease((k - 1.7) / 0.5)));
    p.flames = k < 1.62;
  } },
  beam: { seconds: 1.7, run(p, k) {
    const q = ease(k / 0.9);
    p.alpha = q;
    p.scale *= 0.82 + 0.18 * q;
    p.y += (1 - q) * 40;
    p.beam = 1 - ease((k - 0.8) / 0.6);
    p.lid += 1 - ease((k - 0.9) / 0.3);
  } },
  boot: { seconds: 3, run(p, k) {
    const up = ease((k - 0.9) / 0.6);
    p.crouch += (1 - up) * 0.95;
    p.hy += (1 - up) * 20;
    p.head -= (1 - up) * 0.2;
    p.lid += 1 - ease((k - 0.55) / 0.2) + bump(k, 0.8, 0.95) + bump(k, 1.05, 1.2);
    p.y += bump(k, 1.4, 1.85) * 20;
    p.lookX += Math.sin((k - 1.7) * 6) * ease((k - 1.6) / 0.3) * (1 - ease((k - 2.6) / 0.4));
  } },
  pop: { seconds: 1.5, run(p, k) {
    p.y += (hop(clamp(k / 0.85)) * 250 - (1 - ease(k / 0.42)) * 330);
    p.spin += ease(k / 0.85) * TAU;
    p.crouch += bump(k, 0.8, 1.3) * 0.9;
    p.happy = 1;
    p.land = k > 0.85 && k < 0.91;
  } },
};

// Deals names without repeats, and never starts a new bag with the one it just finished.
function bag(names, random = Math.random) {
  let left = [],
    last = null;
  return () => {
    if (!left.length) {
      left = [...names];
      for (let i = left.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [left[i], left[j]] = [left[j], left[i]];
      }
      if (left.length > 1 && left.at(-1) === last) left.unshift(left.pop());
    }
    return (last = left.pop());
  };
}
// Remembers the last few entrances per page so a reload always brings a different one.
const memory = {};
function pickEntrance(page, random = Math.random) {
  const key = "kestrel-entrance-" + page;
  let seen = memory[key];
  if (!seen) {
    try {
      seen = JSON.parse(localStorage.getItem(key));
    } catch {}
  }
  seen = Array.isArray(seen) ? seen : [];
  const names = Object.keys(ENTRANCES),
    fresh = names.filter((name) => !seen.includes(name)),
    pick = (fresh.length ? fresh : names)[Math.floor(random() * (fresh.length || names.length))];
  memory[key] = [pick, ...seen.filter((name) => name !== pick)].slice(0, names.length - 3);
  try {
    localStorage.setItem(key, JSON.stringify(memory[key]));
  } catch {}
  return pick;
}

export { rest, MOVES, ENTRANCES, bag, pickEntrance };
