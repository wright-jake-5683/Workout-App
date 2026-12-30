// Measures clipping and jank in the exercise demos without drawing them.
//   node scripts/audit-demos.mjs [demoId ...]
// Every pose is sampled through its loop. Limbs are treated as tapered tubes, the trunk as a stack of
// ellipses and equipment as rods and boxes. Overlaps deeper than LIMIT metres are listed.
import { auditKit } from "../src/demos/engine.js";
import { DEMOS } from "../src/demos/library.js";

const { poseAt, limbCurve, radiusAt, THIGH_R, SHIN_R, ARM_R, FOREARM_R, CAST, mix } = auditKit;
const STEPS = 72;
const LIMIT = 0.022;
const only = process.argv.slice(2);
const athlete = CAST.reduce((a, b) => (b.build > a.build ? b : a));

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.sqrt(dot(a, a));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

class Recorder {
  constructor() {
    this.view = [0, 0, 1];
    this.solids = [];
    this.group = null;
    this.layer = 0;
  }
  rod(a, b, r) {
    this.solids.push({ a, b, r });
  }
  ball(a, r) {
    this.solids.push({ a, b: a, r });
  }
  box(c, size, _tone, x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1]) {
    this.solids.push({ c, half: size.map((v) => v / 2), axes: [x, y, z], mat: size[1] < 0.03 });
  }
  shadow() {}
}

function solidDepth(solid, p, r) {
  if (solid.axes) {
    const d = sub(p, solid.c);
    const q = solid.axes.map((axis, i) => Math.abs(dot(d, axis)) - solid.half[i]);
    const outside = Math.hypot(...q.map((v) => Math.max(v, 0)));
    return r - (outside || Math.max(...q));
  }
  const ab = sub(solid.b, solid.a);
  const t = dot(ab, ab) ? clamp(dot(sub(p, solid.a), ab) / dot(ab, ab)) : 0;
  // Wide, short rods are drawn as discs with flat ends.
  if (solid.r > 0.03 && len(ab) < solid.r * 2.4 && len(ab) > 0) {
    const axis = ab.map((v) => v / len(ab));
    const along = dot(sub(p, solid.a), axis);
    const radial = len(sub(sub(p, solid.a), axis.map((v) => v * along)));
    const q = [Math.max(-along, along - len(ab)), radial - solid.r];
    const outside = Math.hypot(...q.map((v) => Math.max(v, 0)));
    return r - (outside || Math.max(...q));
  }
  return r + solid.r - len(sub(p, add(solid.a, ab, t)));
}

// Half width and half depth of the trunk by height above the hip.
const b = athlete.build;
const TRUNK = [
  [-0.09, 0.1, 0.08],
  [-0.035, 0.15, 0.112],
  [0.06, 0.142, 0.118],
  [0.17, 0.136, 0.116],
  [0.3, 0.15 * Math.sqrt(b), 0.12],
  [0.42, 0.176 * b, 0.13 * Math.sqrt(b)],
  [0.51, 0.17 * b, 0.112 * Math.sqrt(b)],
  [0.565, 0.105, 0.078],
];
function trunkDepth(fig, p, r) {
  const d = sub(p, fig.hip);
  const h = dot(d, fig.up);
  if (h < TRUNK[0][0] || h > TRUNK.at(-1)[0]) return -1;
  const i = TRUNK.findIndex((row, k) => k && h <= row[0]);
  const t = (h - TRUNK[i - 1][0]) / (TRUNK[i][0] - TRUNK[i - 1][0]);
  const w = TRUNK[i - 1][1] + (TRUNK[i][1] - TRUNK[i - 1][1]) * t;
  const q = TRUNK[i - 1][2] + (TRUNK[i][2] - TRUNK[i - 1][2]) * t;
  const x = dot(d, fig.right);
  const z = dot(d, fig.forward);
  const k = Math.hypot(x / w, z / q);
  return r - (k ? ((k - 1) * Math.hypot(x, z)) / k : -Math.min(w, q));
}

function body(fig) {
  const parts = [];
  const tube = (curve, radii, name, side) =>
    parts.push({ name, side, points: curve.map((p, i) => [p, radiusAt(radii, i)]) });
  fig.legs.forEach((leg, side) => {
    const [thigh, shin] = limbCurve(leg.hip, leg.knee, mix(leg.foot, leg.knee, 0.04));
    tube(thigh, THIGH_R, "thigh", side);
    tube(shin, SHIN_R, "shin", side);
    const [arm, fore] = limbCurve(leg.shoulder, leg.elbow, mix(leg.hand, leg.elbow, 0.1));
    tube(arm, ARM_R.map((r) => r * b), "arm", side);
    tube(fore, FOREARM_R.map((r) => r * Math.sqrt(b)), "fore", side);
    parts.push({ name: "hand", side, points: [[leg.hand, leg.palm ? 0.034 : 0.058]] });
    parts.push({ name: "foot", side, points: [[add(leg.foot, leg.toe, 0.0), 0.05], [add(leg.foot, leg.toe, 0.12), 0.045]] });
  });
  const head = add(add(add(fig.torso, fig.up, 0.085), fig.headU, 0.153), fig.headF, 0.03);
  parts.push({ name: "head", side: -1, points: [[head, 0.146]] });
  return parts;
}

const SKIP = new Set(["thigh>shin", "shin>thigh", "arm>fore", "fore>arm", "fore>hand", "hand>fore", "shin>foot", "foot>shin", "arm>hand", "hand>arm"]);
const HOLDS = { hand: 0.075, foot: 0.07 }; // hands wrap grips and feet press on plates

function audit(demo) {
  const worst = new Map();
  const note = (key, depth, phase, allow = 0) => {
    if (depth - allow < LIMIT) return;
    const seen = worst.get(key);
    if (!seen || seen.depth < depth) worst.set(key, { depth, phase, from: Math.min(seen?.from ?? 1, phase), n: (seen?.n ?? 0) + 1 });
    else seen.n++;
  };
  const track = [];
  for (let step = 0; step < STEPS; step++) {
    const phase = step / STEPS;
    const scene = new Recorder();
    const fig = poseAt(scene, demo, phase);
    const parts = body(fig);
    track.push(fig.legs.flatMap((l) => [l.hand, l.elbow, l.foot, l.knee]).concat([fig.hip, fig.torso]));
    fig.legs.forEach((leg, i) => {
      for (const [n, p, q, want] of [["thigh", leg.hip, leg.knee, 0.43], ["shin", leg.knee, leg.foot, 0.435], ["arm", leg.shoulder, leg.elbow, 0.31], ["fore", leg.elbow, leg.hand, 0.33]]) {
        const off = Math.abs(len(sub(p, q)) - want);
        if (off > 0.012) note(`${n}${i} length off`, off + LIMIT, phase);
      }
      const bend = dot(sub(leg.knee, mix(leg.hip, leg.foot, 0.5)), fig.forward);
      if (bend < -0.03 && demo.id !== "openBook") note(`knee${i} bends backwards`, -bend, phase);
    });
    for (const part of parts) {
      for (const [p, r] of part.points) {
        note(`${part.name}${part.side} > floor`, r - p[1], phase, part.name === "foot" ? 0.03 : 0.012);
        if (part.name !== "thigh" && part.name !== "arm" && part.name !== "head") note(`${part.name}${part.side} > trunk`, trunkDepth(fig, p, r), phase, 0.008);
        if (part.name === "arm" && len(sub(p, fig.legs[part.side].shoulder)) > 0.2) note(`arm${part.side} > trunk`, trunkDepth(fig, p, r), phase, 0.03);
        if (part.name === "thigh" && len(sub(p, fig.legs[part.side].hip)) > 0.24) note(`thigh${part.side} > trunk`, trunkDepth(fig, p, r), phase, 0.03);
        scene.solids.forEach((solid, i) => {
          if (solid.mat && ["hand", "foot", "fore", "arm"].includes(part.name)) return;
          if (part.name === "fore" && len(sub(p, fig.legs[part.side].hand)) < 0.09) return; // wrist above a grip
          if (part.name === "thigh" && demo.id === "bikeRide" && solid.axes) return; // legs straddle the saddle
          note(`${part.name}${part.side} > gear${i} ${solid.axes ? "box" : "rod"}`, solidDepth(solid, p, r), phase, HOLDS[part.name] ?? 0.02);
        });
      }
    }
    // The hips and back press into pads, so only look for the trunk being well inside something.
    for (const h of [0, 0.15, 0.3, 0.45]) scene.solids.forEach((solid, i) => note(`trunk > gear${i} ${solid.axes ? "box" : "rod"}`, solidDepth(solid, add(fig.hip, fig.up, h), 0.115), phase, 0.03));
    for (let i = 0; i < parts.length; i++)
      for (let j = i + 1; j < parts.length; j++) {
        const [a, c] = [parts[i], parts[j]];
        if (a.side === c.side && SKIP.has(a.name + ">" + c.name)) continue;
        if (a.name === "thigh" && c.name === "thigh") continue; // hips meet by design
        let deep = -1;
        for (const [p, r] of a.points) for (const [q, s] of c.points) deep = Math.max(deep, r + s - len(sub(p, q)));
        note(`${a.name}${a.side} > ${c.name}${c.side}`, deep, phase, a.name === "hand" && c.name === "hand" ? 0.05 : 0.01);
      }
  }
  // Jank: a joint whose speed jumps far more between frames than its own typical motion.
  const names = ["L", "R"].flatMap((s) => ["hand", "elbow", "foot", "knee"].map((n) => n + s)).concat(["hip", "torso"]);
  const dt = demo.seconds / STEPS;
  names.forEach((name, k) => {
    const speed = track.map((f, i) => sub(track[(i + 1) % STEPS][k], f).map((v) => v / dt));
    const jerk = speed.map((v, i) => len(sub(speed[(i + 1) % STEPS], v)) / dt);
    const peak = Math.max(...jerk);
    const typical = [...jerk].sort((x, y) => x - y)[Math.floor(STEPS * 0.8)];
    if (peak > 9 && peak > typical * 4) worst.set(`${name} jerks`, { depth: peak, phase: jerk.indexOf(peak) / STEPS, n: 1, jerk: true });
  });
  return worst;
}

let total = 0;
for (const demo of DEMOS) {
  if (only.length && !only.includes(demo.id)) continue;
  const found = [...audit(demo)].sort((x, y) => y[1].depth - x[1].depth);
  total += found.length;
  console.log(`${found.length ? "✗" : "✓"} ${demo.id}`);
  for (const [key, v] of found) console.log(v.jerk ? `    ${key}: ${v.depth.toFixed(0)} m/s² at ${v.phase.toFixed(2)}` : `    ${key}: ${(v.depth * 100).toFixed(1)} cm at ${v.phase.toFixed(2)} (${v.n} of ${STEPS} frames)`);
}
console.log(total ? `${total} findings` : "No clipping found");
