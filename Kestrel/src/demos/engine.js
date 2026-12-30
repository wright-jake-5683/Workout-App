const INK = "#1c1b1d";
const tone = (i, p) => ({
  lit: i,
  shade: p,
});
const TONES = {
  cream: tone("#f3eee6", "#bdb5ab"),
  slate: tone("#64748f", "#465268"),
  steel: tone("#b4b7be", "#82868f"),
  pad: tone("#5b5e66", "#44464d"),
  base: tone("#7d818a", "#595c64"),
  dark: tone("#494b52", "#35373c"),
  hair: tone("#8a4a2f", "#5f301f"),
  skin: tone("#f0b48f", "#cd8763"),
  orange: tone("#ff783d", "#cf4f20"),
  ember: tone("#d9592a", "#a33d18"),
  gold: tone("#efbb60", "#bf8636"),
};
const CAST = [
  {
    name: "Finn",
    gender: "man",
    build: 1.17,
    style: "quiff",
    ...TONES,
  },
  {
    name: "Mira",
    gender: "woman",
    build: 1.02,
    style: "buns",
    skin: tone("#b96b49", "#89422e"),
    hair: tone("#412d3a", "#271c25"),
    cream: tone("#70d2b0", "#388c81"),
    slate: tone("#71668b", "#514a70"),
    orange: tone("#ffbc55", "#d67930"),
  },
  {
    name: "Jules",
    gender: "man",
    build: 1.24,
    style: "curls",
    skin: tone("#935038", "#693524"),
    hair: tone("#30232a", "#191720"),
    cream: tone("#ff995c", "#d25532"),
    slate: tone("#69849c", "#41526e"),
    orange: tone("#a4eddd", "#61abaf"),
  },
  {
    name: "Tess",
    gender: "woman",
    build: 0.98,
    style: "knot",
    skin: tone("#edac7c", "#bf7256"),
    hair: tone("#e9b359", "#a06133"),
    cream: tone("#bb9bff", "#8264bf"),
    slate: tone("#496779", "#334453"),
    orange: tone("#ff8452", "#ca472a"),
  },
  {
    name: "Ren",
    gender: "man",
    build: 1.13,
    style: "crop",
    skin: tone("#d89368", "#aa6040"),
    hair: tone("#303443", "#1a1d27"),
    cream: tone("#80baff", "#4e7dc4"),
    slate: tone("#878b94", "#525864"),
    orange: tone("#ffde79", "#dc963e"),
  },
  {
    name: "Nia",
    gender: "woman",
    build: 1.06,
    style: "pony",
    skin: tone("#c4835b", "#955337"),
    hair: tone("#442840", "#261832"),
    cream: tone("#f08b9d", "#b95271"),
    slate: tone("#56787d", "#354b59"),
    orange: tone("#ffe094", "#e89e46"),
  },
];
const GROUND = "#17181a";
const MOUTH = "#5a1d12";
const STEEL = TONES.steel;
const PAD = TONES.pad;
const BASE = TONES.base;
const DARK = TONES.dark;
const ORANGE = TONES.orange;
const GOLD = TONES.gold;
const TIMING = {
  bobSeconds: 1.35,
  blinkSeconds: 4,
  blinkLength: 0.13,
};
const LIGHT = [0.62, -0.78];
const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];
const SIDES = [-1, 1];
const addScaled = (i, p, m = 1) => [i[0] + p[0] * m, i[1] + p[1] * m, i[2] + p[2] * m];
const offset = (i, p = 0, m = 0, g = 0) => [i[0] + p, i[1] + m, i[2] + g];
const scale = (i, p) => [i[0] * p, i[1] * p, i[2] * p];
const sub = (i, p) => addScaled(i, p, -1);
const dot = (i, p) => i[0] * p[0] + i[1] * p[1] + i[2] * p[2];
const cross = (i, p) => [i[1] * p[2] - i[2] * p[1], i[2] * p[0] - i[0] * p[2], i[0] * p[1] - i[1] * p[0]];
const len = (i) => Math.sqrt(dot(i, i));
const unit = (i) => scale(i, 1 / (len(i) || 1));
const perp = (i, p) => unit(addScaled(i, p, -dot(i, p)));
const mix = (i, p, m = 0.5) => addScaled(i, sub(p, i), m);
const dirTo = (i, p) => unit(sub(p, i));
const rad = (i) => (i * Math.PI) / 180;
const heading = (i) => [Math.cos(rad(i)), Math.sin(rad(i)), 0];
const lerp = (i, p, m) => i + (p - i) * m;
const clamp = (i, p = 0, m = 1) => Math.max(p, Math.min(m, i));
const fract = (i) => i - Math.floor(i);
function smooth(i) {
  const p = clamp(i);
  return p * p * (3 - 2 * p);
}
const hexRgb = (i) => [1, 3, 5].map((p) => parseInt(i.slice(p, p + 2), 16));
const mixCache = new Map();
function mixColor(i, p, m) {
  const g = Math.round(clamp(m) * 24);
  if (!g) {
    return i;
  }
  if (g === 24) {
    return p;
  }
  const C = i + p + g;
  if (!mixCache.has(C)) {
    const b = hexRgb(i),
      k = hexRgb(p);
    mixCache.set(C, "rgb(" + b.map((R, N) => Math.round(lerp(R, k[N], g / 24))).join(",") + ")");
  }
  return mixCache.get(C);
}
function repCurve(i) {
  const p = 0.97 * smooth((i - 0.05) / 0.35) + 0.03 * smooth((i - 0.32) / 0.18),
    m = 0.97 * smooth((i - 0.53) / 0.4) + 0.03 * smooth((i - 0.83) / 0.15);
  return p - m;
}
// Two-bone solve that eases into full extension. A plain solve snaps the joint straight in the last few
// millimetres, which reads as a twitch, so the reach is softened and the bones stretch by under 1%.
function solveJoint(from, to, hint, upper = 0.31, lower = 0.33) {
  const line = sub(to, from),
    along = unit(line),
    reach = len(line) || 0.001,
    soft = 0.035,
    knee = upper + lower - soft,
    eased = reach > knee ? knee + soft * (1 - Math.exp((knee - reach) / soft)) : reach,
    base = (eased * eased + upper * upper - lower * lower) / (2 * eased),
    lift = Math.sqrt(Math.max(0, upper * upper - base * base));
  return addScaled(addScaled(from, along, (base * reach) / eased), perp(hint, along), lift);
}
const solveKnee = (i, p, m = X) => solveJoint(i, p, m, 0.43, 0.435);
function makeFigure(i, p = 0, m, g = p) {
  const C = m?.up ?? heading(90 - p),
    b = m?.forward ?? heading(-p),
    k = m?.right ?? Z,
    R = addScaled(i, C, 0.54),
    N = SIDES.map((D) => {
      const U = addScaled(R, k, 0.188 * D),
        H = addScaled(i, k, 0.097 * D),
        ae = offset(H, 0, -0.852, 0.06 * D),
        ce = addScaled(addScaled(U, C, -0.628), k, 0.061 * D);
      return {
        hip: H,
        knee: solveKnee(H, ae),
        foot: ae,
        toe: X,
        shoulder: U,
        elbow: solveJoint(U, ce, scale(b, -1)),
        hand: ce,
      };
    });
  return {
    hip: i,
    torso: R,
    up: C,
    forward: b,
    right: k,
    legs: N,
    headU: m ? C : heading(90 - g),
    headF: m ? b : heading(-g),
  };
}
function placeHand(i, p, m) {
  i.hand = p;
  i.elbow = solveJoint(i.shoulder, p, m);
}
function placeFoot(i, p, m = X, g = X) {
  i.foot = p;
  i.knee = solveKnee(i.hip, p, m);
  i.toe = g;
}
const TURN = Math.PI * 2;
function addCapsule(i, p, m, g, C) {
  const b = g[0] - p[0],
    k = g[1] - p[1],
    R = Math.hypot(b, k);
  if (R <= Math.abs(m - C) + 1e-4) {
    const [U, H] = m > C ? [p, m] : [g, C];
    i.moveTo(U[0] + H, U[1]);
    i.arc(U[0], U[1], H, 0, TURN);
    i.closePath();
    return;
  }
  const N = Math.atan2(k, b),
    D = Math.acos((m - C) / R);
  i.moveTo(p[0] + m * Math.cos(N + D), p[1] + m * Math.sin(N + D));
  i.arc(p[0], p[1], m, N + D, N - D + TURN);
  i.arc(g[0], g[1], C, N - D, N + D);
  i.closePath();
}
function convexHull(i) {
  const p = i.slice().sort((C, b) => C[0] - b[0] || C[1] - b[1]),
    m = (C, b, k) => (b[0] - C[0]) * (k[1] - C[1]) - (b[1] - C[1]) * (k[0] - C[0]),
    g = (C) => {
      const b = [];
      for (const k of C) {
        for (; b.length > 1 && m(b[b.length - 2], b[b.length - 1], k) <= 0;) b.pop();
        b.push(k);
      }
      b.pop();
      return b;
    };
  return g(p).concat(g(p.reverse()));
}
// A light outline of an item for overlap tests: its convex hull, thinned to a dozen corners.
function silhouette(points) {
  if (points.length < 3) return points;
  const hull = convexHull(points),
    step = Math.max(1, hull.length / 12);
  return Array.from({ length: Math.min(12, hull.length) }, (_, i) => hull[Math.floor(i * step)]);
}
// How far two outlines overlap on screen, in pixels. Zero or less means they are apart.
function overlapDepth(p, q) {
  const box = Math.min(p.x1 - q.x0, q.x1 - p.x0, p.y1 - q.y0, q.y1 - p.y0);
  if (box <= 0) return 0;
  let depth = box;
  const reach = p.margin + q.margin,
    test = (x, y) => {
      const size = Math.hypot(x, y);
      if (size < 1e-6) return true;
      let [lowP, highP, lowQ, highQ] = [1 / 0, -1 / 0, 1 / 0, -1 / 0];
      for (const point of p.outline) {
        const d = (point[0] * x + point[1] * y) / size;
        lowP = Math.min(lowP, d);
        highP = Math.max(highP, d);
      }
      for (const point of q.outline) {
        const d = (point[0] * x + point[1] * y) / size;
        lowQ = Math.min(lowQ, d);
        highQ = Math.max(highQ, d);
      }
      depth = Math.min(depth, highP - lowQ + reach, highQ - lowP + reach);
      return depth > 0;
    };
  if (!test((p.x0 + p.x1 - q.x0 - q.x1) / 2, (p.y0 + p.y1 - q.y0 - q.y1) / 2)) return 0;
  for (const { outline } of [p, q])
    for (let i = 0; i < outline.length && outline.length > 1; i++) {
      const a = outline[i],
        b = outline[(i + 1) % outline.length];
      if (!test(a[1] - b[1], b[0] - a[0])) return 0;
    }
  return depth;
}
function addPolygon(i, p) {
  p.forEach((m, g) => (g ? i.lineTo(m[0], m[1]) : i.moveTo(m[0], m[1])));
  i.closePath();
}
function paint(i, p, m, g, C = [p]) {
  if (((i.fillStyle = m.lit), i.fill(p), !(g < 0.4))) {
    i.save();
    i.clip(p);
    i.fillStyle = m.shade;
    i.fill(p);
    i.translate(LIGHT[0] * g, LIGHT[1] * g);
    i.fillStyle = m.lit;
    for (const b of C) i.fill(b);
    i.restore();
  }
}
const LAYER_MAT = 0;
const LAYER_MAIN = 2;
class Scene {
  constructor(p, m, g, C = false, memory = null) {
    this.memory = memory;
    const b = rad(g.yaw),
      k = rad(g.elevation);
    this.right = [Math.cos(b), 0, -Math.sin(b)];
    this.view = [Math.sin(b) * Math.cos(k), Math.sin(k), Math.cos(b) * Math.cos(k)];
    this.up = cross(this.view, this.right);
    this.scale = m / g.span;
    this.originX = p / 2 - dot(this.right, g.center) * this.scale;
    this.originY = m / 2 + dot(this.up, g.center) * this.scale;
    this.measuring = C;
    this.items = [];
    this.layer = LAYER_MAIN;
    this.group = null;
    this.shadows = [];
  }
  at(p) {
    return [this.originX + dot(p, this.right) * this.scale, this.originY - dot(p, this.up) * this.scale, dot(p, this.view)];
  }
  ellipse(p, m, g = 36) {
    let C = this.at(p),
      b = 0,
      k = 0,
      R = 0;
    for (const H of m) {
      const ae = dot(H, this.right) * this.scale,
        ce = -dot(H, this.up) * this.scale;
      b += ae * ae;
      k += ae * ce;
      R += ce * ce;
    }
    const N = Math.sqrt(Math.max(b, 1e-9)),
      D = k / N,
      U = Math.sqrt(Math.max(R - D * D, 1e-9));
    return Array.from(
      {
        length: g,
      },
      (H, ae) => {
        const ce = Math.cos((ae * TURN) / g),
          le = Math.sin((ae * TURN) / g);
        return [C[0] + N * ce, C[1] + D * ce + U * le];
      },
    );
  }
  add(p, m, g, C, b) {
    let k = 1 / 0,
      R = 1 / 0,
      N = -1 / 0,
      D = -1 / 0;
    for (const H of p) {
      k = Math.min(k, H[0]);
      N = Math.max(N, H[0]);
      R = Math.min(R, H[1]);
      D = Math.max(D, H[1]);
    }
    const U = {
      x0: k - m,
      y0: R - m,
      x1: N + m,
      y1: D + m,
      proxy: g,
      draw: C,
      tag: b,
      layer: this.layer,
      group: this.group,
      margin: m,
      outline: silhouette(p),
    };
    if (g.box) {
      U.depth = dot(g.box, this.view);
    } else {
      U.a = this.at(g.a);
      U.b = this.at(g.b);
      U.depth = (U.a[2] + U.b[2]) / 2;
    }
    this.items.push(U);
    return U;
  }
  rod(p, m, g, C) {
    if (len(sub(m, p)) < g * 2.4 && g > 0.03) {
      return this.disc(p, m, g, C);
    }
    const k = g * this.scale,
      R = this.at(p),
      N = this.at(m);
    this.add(
      [R, N],
      k,
      {
        a: p,
        b: m,
        r: g,
      },
      (D) => {
        const U = new Path2D();
        addCapsule(U, R, k, N, k);
        paint(D, U, C, k * 0.75);
      },
    );
  }
  disc(p, m, g, C) {
    const b = dirTo(p, m),
      k = perp(Math.abs(b[1]) > 0.9 ? X : Y, b),
      R = cross(b, k),
      N = [p, m].map((H) => this.ellipse(H, [scale(k, g), scale(R, g)])),
      D = dot(b, this.view),
      U = len(sub(m, p)) / 2;
    this.add(
      N.flat(),
      0,
      {
        box: mix(p, m),
        axes: [b, k, R],
        half: [U, g * 0.86, g * 0.86],
      },
      (H) => {
        const ae = new Path2D();
        if ((addPolygon(ae, convexHull(N.flat())), (H.fillStyle = C.shade), H.fill(ae), Math.abs(D) < 0.03)) {
          return;
        }
        const ce = new Path2D();
        addPolygon(ce, N[D > 0 ? 1 : 0]);
        H.fillStyle = C.lit;
        H.fill(ce);
      },
    );
  }
  ball(p, m, g) {
    const C = m * this.scale,
      b = this.at(p);
    this.add(
      [b],
      C,
      {
        a: p,
        b: p,
        r: m,
      },
      (k) => {
        const R = new Path2D();
        addCapsule(R, b, C, b, C);
        paint(k, R, g, C * 0.6);
      },
    );
  }
  box(p, m, g, C = X, b = Y, k = Z, R = 0.016) {
    const N = [C, b, k],
      D = m.map((le) => le / 2),
      U = Math.min(R, Math.min(...D) * 0.8),
      H = (le, Se, Ae, oe) =>
        this.at(addScaled(addScaled(addScaled(p, C, Se * (D[0] - le)), b, Ae * (D[1] - le)), k, oe * (D[2] - le))),
      ae = [];
    for (const le of SIDES) for (const Se of SIDES) for (const Ae of SIDES) ae.push(H(U, le, Se, Ae));
    const ce = U * this.scale;
    this.add(
      ae,
      ce,
      {
        box: p,
        axes: N,
        half: D,
      },
      (le) => {
        const Se = convexHull(ae),
          Ae = new Path2D();
        Se.forEach((oe, ke) => addCapsule(Ae, oe, ce, Se[(ke + 1) % Se.length], ce));
        addPolygon(Ae, Se);
        le.fillStyle = g.shade;
        le.fill(Ae);
        le.save();
        le.clip(Ae);
        for (let oe = 0; oe < 3; oe++) {
          const ke = dot(N[oe], this.view);
          if (Math.abs(ke) < 0.02) {
            continue;
          }
          const Oe = Math.sign(ke),
            ma = scale(N[oe], Oe),
            it = clamp(ma[1]) * 0.85 + clamp(dot(ma, this.right)) * 0.45 + clamp(ke * Oe) * 0.5,
            $e = [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([ol, ha]) => {
              const xt = [0, 0, 0];
              xt[oe] = Oe;
              xt[(oe + 1) % 3] = ol;
              xt[(oe + 2) % 3] = ha;
              return H(0, ...xt);
            }),
            $a = new Path2D();
          addPolygon($a, $e);
          le.fillStyle = le.strokeStyle = mixColor(g.shade, g.lit, smooth((it - 0.12) / 0.42));
          le.fill($a);
          le.lineWidth = 0.75;
          le.stroke($a);
        }
        le.restore();
      },
    );
  }
  shadow(p, m, g) {
    this.shadows.push(this.ellipse(p, [scale(X, m), scale(Z, g), scale(Y, 0.045)], 48));
  }
  render(p) {
    const m = new Path2D();
    for (const N of this.shadows) addPolygon(m, N);
    p.fillStyle = GROUND;
    p.fill(m);
    this.sort(this.items).forEach((item) => item.draw(p));
  }
  // Back-to-front order. Only pairs that really overlap on screen constrain each other, weighted by how
  // deeply they overlap. When parts are interlocked and no order is exact, the shallowest overlap gives way,
  // so an order change is never a visible flicker.
  sort(items) {
    const count = items.length,
      infront = items.map(() => []),
      behind = items.map(() => []),
      held = new Array(count).fill(0);
    for (let i = 0; i < count; i++)
      for (let j = i + 1; j < count; j++) {
        const first = items[i],
          second = items[j],
          depth = overlapDepth(first, second);
        if (depth < 0.4) continue;
        const order = this.compare(first, second);
        if (!order) continue;
        const weight = depth * (first.tag && second.tag ? 3 : 1),
          [back, front] = order > 0 ? [i, j] : [j, i];
        infront[back].push([front, weight]);
        behind[front].push(back);
        held[front] += weight;
      }
    const left = new Set(items.keys()),
      sorted = [];
    // Everything still to be drawn that sits behind an item, directly or not.
    const beneath = (item) => {
      const found = new Set([item]);
      for (const i of found) for (const j of behind[i]) if (left.has(j)) found.add(j);
      return found;
    };
    while (left.size) {
      let next = -1,
        ready = [...left].filter((i) => held[i] < 1e-6);
      if (!ready.length) {
        // Interlocked parts: narrow down to the knot itself, never something that merely sits in front of it.
        let knot = beneath(left.values().next().value);
        for (const i of [...knot]) {
          const inner = beneath(i);
          if (inner.size < knot.size) knot = inner;
        }
        ready = [...knot];
      }
      for (const i of ready) {
        const gap = next < 0 ? -1 : held[i] - held[next];
        if (gap < -1e-6 || (gap < 1e-6 && items[i].depth < items[next].depth)) next = i;
      }
      left.delete(next);
      for (const [front, weight] of infront[next]) held[front] -= weight;
      sorted.push(items[next]);
    }
    return sorted;
  }
  compare(p, m) {
    if (p.layer !== m.layer) {
      return m.layer - p.layer;
    }
    if (p.layer !== LAYER_MAIN || (p.group && p.group === m.group)) {
      return 1;
    }
    if (p.tag && m.tag) {
      const g = this.bodyRule(p, m);
      if (g) {
        return g;
      }
    }
    return p.proxy.box || m.proxy.box ? this.separate(p, m) : compareCapsules(p, m);
  }
  separate(p, m) {
    let g = -1 / 0,
      C = 1;
    for (const { proxy } of [p, m])
      if (proxy.box) {
        for (const k of proxy.axes) {
          const R = dot(k, this.view),
            [N, D] = extentAlong(p.proxy, k),
            [U, H] = extentAlong(m.proxy, k),
            ae = U - D,
            ce = N - H,
            le = Math.max(ae, ce);
          if (Math.abs(R) < 0.025) {
            if (le > 0.002) {
              return 0;
            }
            continue;
          }
          if (!(le <= g)) {
            g = le;
            if (le < -0.015 && Math.abs(ae - ce) < 0.012) {
              C = 1;
            } else {
              C = (ae > ce ? 1 : -1) * Math.sign(R);
            }
          }
        }
      }
    return g < 0.01 && p.tag?.part === "hand" ? -1 : g < 0.01 && m.tag?.part === "hand" ? 1 : C;
  }
  bodyRule(p, m) {
    const g = this.bodyOrder(p.tag, m.tag);
    return g || -this.bodyOrder(m.tag, p.tag);
  }
  // Keeps the last answer until the value is clearly past the limit, so a joint swinging
  // right at a threshold doesn't flicker between front and back.
  past(key, value, limit, slack) {
    const before = this.memory?.get(key),
      now = value > limit + (before === undefined ? 0 : before ? -slack : slack);
    this.memory?.set(key, now);
    return now;
  }
  bodyOrder(p, m) {
    let { fig } = p,
      C = p.side === m.side,
      b = dot(fig.up, this.view);
    switch (p.part + ">" + m.part) {
      case "pelvis>torso":
      case "torso>neck":
        return b < -0.5 ? -1 : 1;
      case "neck>head":
        return dot(fig.headU, this.view) < -0.55 ? -1 : 1;
      case "torso>head":
        return b < -0.3 ? -1 : 1;
      case "pelvis>neck":
      case "pelvis>head":
        return b < -0.2 ? -1 : 1;
      case "pelvis>thigh":
        return 1;
      case "torso>thigh":
        if (!this.past("hips", b, -0.3, 0.12)) return 1; // seen from below the hips
        return this.past("thigh" + m.i, dot(dirTo(fig.legs[m.i].hip, fig.legs[m.i].knee), this.view), 0.5, 0.12) ? 1 : -1;
      case "torso>arm": {
        const R = fig.legs[m.i],
          N = m.side * 0.188 * dot(fig.right, this.view),
          D = dot(sub(R.elbow, R.shoulder), this.view) * 0.4;
        return this.past("arm" + m.i, N + D, -0.06, 0.05) ? 1 : -1;
      }
      case "thigh>shin":
        return C ? (dot(sub(fig.legs[p.i].foot, fig.legs[p.i].hip), this.view) > 0 ? 1 : -1) : 0;
      case "arm>fore":
        return C ? (dot(sub(fig.legs[p.i].hand, fig.legs[p.i].shoulder), this.view) > -0.06 ? 1 : -1) : 0;
      case "fore>hand":
        return C ? (dot(dirTo(fig.legs[p.i].elbow, fig.legs[p.i].hand), this.view) > -0.75 ? 1 : -1) : 0;
      case "shin>shoe":
        return C ? (dot(dirTo(fig.legs[p.i].knee, fig.legs[p.i].foot), this.view) > -0.55 ? 1 : -1) : 0;
      default:
        return 0;
    }
  }
}
function extentAlong(i, p) {
  if (i.box) {
    const b = dot(i.box, p),
      k = i.axes.reduce((R, N, D) => R + Math.abs(dot(N, p)) * i.half[D], 0);
    return [b - k, b + k];
  }
  const m = dot(i.a, p),
    g = dot(i.b, p),
    C = i.r * 0.7;
  return [Math.min(m, g) - C, Math.max(m, g) + C];
}
function compareCapsules(i, p) {
  let [m, g, C, b] = [i.a, i.b, p.a, p.b],
    k = [g[0] - m[0], g[1] - m[1]],
    R = [b[0] - C[0], b[1] - C[1]],
    N = [m[0] - C[0], m[1] - C[1]],
    D = k[0] ** 2 + k[1] ** 2 + 1e-6,
    U = R[0] ** 2 + R[1] ** 2 + 1e-6,
    H = k[0] * R[0] + k[1] * R[1],
    ae = k[0] * N[0] + k[1] * N[1],
    ce = R[0] * N[0] + R[1] * N[1],
    le = D * U - H * H,
    Se = le > 1e-4 * D * U ? clamp((H * ce - U * ae) / le) : 0.5,
    Ae = clamp((H * Se + ce) / U);
  Se = clamp((H * Ae - ae) / D);
  const oe = C[2] + (b[2] - C[2]) * Ae + (p.lift || 0) - (m[2] + (g[2] - m[2]) * Se + (i.lift || 0));
  return Math.abs(oe) < 1e-4 ? 1 : oe;
}
const THIGH_R = [0.108, 0.104, 0.092, 0.083, 0.078, 0.075];
const SHIN_R = [0.075, 0.076, 0.074, 0.07, 0.056, 0.044];
const ARM_R = [0.062, 0.06, 0.054, 0.05, 0.048, 0.046];
const FOREARM_R = [0.046, 0.048, 0.048, 0.046, 0.041, 0.034];
const SLEEVE_R = [0.077, 0.077, 0.072];
const LIMB_STEPS = 12;
function limbCurve(i, p, m) {
  const g = mix(p, i, 0.3),
    C = mix(p, m, 0.3),
    b = addScaled(p, sub(p, mix(g, C)), 0.3),
    k = (D) => mix(mix(g, b, D), mix(b, C, D), D),
    R = Array.from(
      {
        length: LIMB_STEPS + 1,
      },
      (D, U) => {
        const H = (U / LIMB_STEPS) * 1.6;
        return H < 1 ? mix(i, g, H) : k((H - 1) / 1.2);
      },
    ),
    N = Array.from(
      {
        length: LIMB_STEPS + 1,
      },
      (D, U) => {
        const H = (U / LIMB_STEPS) * 1.6;
        return H < 0.6 ? k(0.5 + H / 1.2) : mix(C, m, H - 0.6);
      },
    );
  return [R, N];
}
function radiusAt(i, p) {
  const m = (p / LIMB_STEPS) * (i.length - 1),
    g = Math.min(Math.floor(m), i.length - 2);
  return lerp(i[g], i[g + 1], smooth(m - g) * 0.5 + (m - g) * 0.5);
}
function drawLimb(i, p, m, g, C) {
  let b = p.map((N, D) => N.map((U, H) => [i.at(U), radiusAt(m[D], H) * i.scale])),
    k = (N) => {
      const D = new Path2D();
      for (let U = 1; U < N.length; U++) addCapsule(D, N[U - 1][0], N[U - 1][1], N[U][0], N[U][1]);
      return D;
    },
    R;
  b.forEach((N, D) => {
    const U = p[D],
      H = m[D][2];
    i.add(
      N.map((ae) => ae[0]),
      Math.max(...m[D]) * i.scale,
      {
        a: U[0],
        b: U[U.length - 1],
        r: H,
      },
      (ae) => {
        R ??= b.map(k);
        paint(ae, k(N), g.skin, H * i.scale * 0.62, R);
        g.extra?.(ae, D, k);
      },
      C[D],
    );
  });
}
function drawFigure(i, p, m, g = CAST[0]) {
  let { hip, torso, up, forward, right, legs } = p,
    U = (oe, ke) => ({
      part: oe,
      i: ke,
      side: SIDES[ke],
      fig: p,
    }),
    H = (oe, ke = 0, Oe = 0, ma = hip) => addScaled(addScaled(addScaled(ma, up, oe), forward, ke), right, Oe),
    ae = (oe, ke, Oe, ma, it, $e) => {
      const $a = oe.map(([ol, ...ha]) => i.ellipse(ol, ha));
      i.add(
        $a.flat(),
        0,
        ma,
        (ol) => {
          const ha = new Path2D();
          if ($a.length === 1) {
            addPolygon(ha, convexHull($a[0]));
          }
          for (let xt = 1; xt < $a.length; xt++) addPolygon(ha, convexHull($a[xt - 1].concat($a[xt])));
          paint(ol, ha, ke, Oe * i.scale);
          $e?.(ol, ha);
        },
        it,
      );
    },
    ce = (oe) => smooth((-oe * dot(right, i.view) - 0.15) / 0.5),
    le = (oe, ke, Oe, ma = 0.05, it = 0) => [H(oe, it), scale(right, ke), scale(forward, Oe), scale(up, ma)],
    Se = g.build,
    Ae = 1 + 0.028 * m.bob;
  ae(
    [le(0.05, 0.142, 0.118, 0.07), le(-0.035, 0.15, 0.112, 0.07, -0.01)],
    g.slate,
    0.05,
    {
      a: H(0.05),
      b: H(-0.04),
      r: 0.1,
    },
    U("pelvis"),
  );
  ae(
    [
      le(0.06, 0.142, 0.122, 0.035),
      le(0.17, 0.136, 0.116, 0.05, 0.006),
      le(0.3, 0.15 * Math.sqrt(Se), 0.12 * Ae, 0.05, 0.012),
      le(0.42, 0.176 * Se, 0.13 * Ae * Math.sqrt(Se), 0.05, 0.012),
      le(0.51, 0.17 * Se, 0.112 * Math.sqrt(Se), 0.045, 0.002),
      le(0.565, 0.105, 0.078, 0.03),
    ],
    g.cream,
    0.062,
    {
      a: H(0.12),
      b: H(0.48),
      r: 0.11,
    },
    U("torso"),
    (oe, ke) => {
      if (dot(up, i.view) < -0.1) {
        return;
      }
      oe.save();
      oe.clip(ke);
      const Oe = new Path2D();
      addPolygon(Oe, i.ellipse(H(0.592, 0.008), [scale(right, 0.085), scale(forward, 0.075), scale(up, 0.026)]));
      oe.fillStyle = g.orange.lit;
      oe.fill(Oe);
      oe.restore();
    },
  );
  legs.forEach((oe, ke) => {
    const Oe = SIDES[ke],
      ma = ce(Oe),
      it = tone(mixColor(g.slate.lit, g.slate.shade, ma * 0.85), mixColor(g.slate.shade, "#343d4e", ma)),
      $e = tone(
        mixColor(g.skin.lit, g.skin.shade, ma * 0.45),
        mixColor(g.skin.shade, mixColor(g.skin.shade, "#301918", 0.4), ma * 0.6),
      ),
      $a = tone(
        mixColor(g.cream.lit, g.cream.shade, ma * 0.9),
        mixColor(g.cream.shade, mixColor(g.cream.shade, "#37324c", 0.4), ma),
      ),
      ol = mix(oe.foot, oe.knee, 0.04);
    drawLimb(
      i,
      limbCurve(oe.hip, oe.knee, ol),
      [THIGH_R, SHIN_R],
      {
        skin: it,
      },
      [U("thigh", ke), U("shin", ke)],
    );
    const ha = mix(oe.hand, oe.elbow, 0.1),
      xt = limbCurve(oe.shoulder, oe.elbow, ha),
      Mn = dirTo(oe.shoulder, oe.elbow),
      ne = [addScaled(oe.shoulder, Mn, -0.012), addScaled(oe.shoulder, Mn, 0.07), addScaled(oe.shoulder, Mn, 0.15)];
    drawLimb(
      i,
      xt,
      [ARM_R.map((Ge) => Ge * Se), FOREARM_R.map((Ge) => Ge * Math.sqrt(Se))],
      {
        skin: $e,
        extra: (Ge, Ma, La) => {
          if (Ma) {
            return;
          }
          const sl = La(ne.map((yl, ul) => [i.at(yl), SLEEVE_R[ul] * Se * i.scale]));
          paint(Ge, sl, $a, 0.036 * i.scale);
        },
      },
      [U("arm", ke), U("fore", ke)],
    );
    drawHand(i, ae, oe, $e, U("hand", ke));
    drawShoe(i, ae, oe, ma, U("shoe", ke), g);
  });
  drawHead(i, ae, p, m, U, g);
}
function drawHand(i, p, m, g, C) {
  const b = dirTo(m.elbow, m.hand),
    k = perp(Math.abs(b[1]) > 0.9 ? X : Y, b),
    R = cross(b, k);
  if (m.palm) {
    const D = addScaled(m.hand, m.palm, 0.034),
      U = perp(Math.abs(m.palm[2]) > 0.9 ? X : Z, m.palm),
      H = cross(m.palm, U);
    p(
      [
        [addScaled(D, m.palm, -0.02), scale(m.palm, 0.05), scale(U, 0.046), scale(H, 0.034)],
        [addScaled(D, m.palm, 0.035), scale(m.palm, 0.045), scale(U, 0.042), scale(H, 0.024)],
      ],
      g,
      0.02,
      {
        a: D,
        b: D,
        r: 0.03,
      },
      C,
    );
    return;
  }
  const N = m.hand;
  p(
    [[N, scale(b, 0.064), scale(k, 0.06), scale(R, 0.06)]],
    g,
    0.024,
    {
      a: N,
      b: N,
      r: 0.05,
    },
    C,
    (D) => {
      const U = i.at(N),
        H = 0.026 * i.scale;
      D.strokeStyle = g.shade;
      D.lineWidth = Math.max(1, 0.009 * i.scale);
      D.lineCap = "round";
      D.beginPath();
      D.arc(U[0] + H * 0.25, U[1] - H * 0.1, H, 0.35 * Math.PI, 1.55 * Math.PI);
      D.stroke();
    },
  );
}
function drawShoe(i, p, m, g, C, b) {
  let { foot, toe } = m,
    N = Math.abs(toe[2]) > 0.99 ? Y : unit(cross(Z, toe)),
    D = unit(cross(toe, N)),
    U = (Se, Ae) => addScaled(addScaled(foot, toe, Se), N, Ae),
    H = (Se, Ae, oe, ke, Oe) => [U(Se, Ae), scale(toe, oe), scale(N, ke), scale(D, Oe)],
    ae = tone(mixColor(TONES.cream.lit, TONES.cream.shade, g), mixColor(TONES.cream.shade, "#918a82", g)),
    ce = [H(-0.028, -0.071, 0.042, 0.017, 0.045), H(0.128, -0.071, 0.05, 0.016, 0.052)],
    le = U(0.045, -0.04);
  p(
    [H(-0.012, -0.012, 0.052, 0.05, 0.048), H(0.045, -0.038, 0.06, 0.042, 0.05), H(0.13, -0.054, 0.05, 0.03, 0.05)],
    ae,
    0.018,
    {
      a: U(-0.02, -0.03),
      b: U(0.13, -0.05),
      r: 0.035,
    },
    {
      ...C,
      center: le,
    },
    (Se) => {
      const Ae = new Path2D();
      addPolygon(Ae, convexHull(ce.flatMap(([oe, ...ke]) => i.ellipse(oe, ke))));
      Se.fillStyle = mixColor(b.orange.lit, b.orange.shade, g);
      Se.fill(Ae);
    },
  );
}
function visibleArc(i, p) {
  let m = i.length,
    g = 0,
    C = -1;
  for (let b = 0; b < m; b++) {
    if (p[b] || !p[(b + 1) % m]) {
      continue;
    }
    let k = 0;
    for (; k < m && !p[(b - k + m) % m];) k++;
    if (k > C) {
      C = k;
      g = b + 1;
    }
  }
  return Array.from(
    {
      length: m,
    },
    (b, k) => (g + k) % m,
  )
    .filter((b) => p[b])
    .map((b) => i[b]);
}
function drawHead(i, p, m, g, C, b) {
  let k = rad(1.8 * g.bob),
    R = unit(addScaled(scale(m.headF, Math.cos(k)), m.headU, Math.sin(k))),
    N = unit(addScaled(scale(m.headU, Math.cos(k)), m.headF, -Math.sin(k))),
    D = unit(cross(R, N)),
    U = rad(24) * dot(D, i.view) * smooth(dot(R, i.view) + 0.75) * smooth((N[1] - 0.55) / 0.35);
  R = unit(addScaled(scale(R, Math.cos(U)), D, Math.sin(U)));
  D = unit(cross(R, N));
  const H = [0.15, 0.161, 0.138],
    ae = addScaled(addScaled(addScaled(m.torso, m.up, 0.085), N, 0.153 + 0.003 * g.bob), R, 0.03);
  p(
    [
      [addScaled(m.torso, m.up, 0.012), scale(m.forward, 0.054), scale(m.right, 0.056), scale(m.up, 0.03)],
      [addScaled(ae, N, -0.09), scale(R, 0.052), scale(D, 0.054), scale(N, 0.03)],
    ],
    tone(b.skin.shade, b.skin.shade),
    0,
    {
      a: m.torso,
      b: addScaled(ae, N, -0.08),
      r: 0.05,
    },
    C("neck"),
  );
  const ce = (ne, Ge = 1) =>
      addScaled(addScaled(addScaled(ae, R, ne[0] * H[0] * Ge), N, ne[1] * H[1] * Ge), D, ne[2] * H[2] * Ge),
    le = unit([dot(R, i.view) / H[0], dot(N, i.view) / H[1], dot(D, i.view) / H[2]]),
    Se = (ne, Ge) => [Math.cos(rad(ne)) * Math.cos(rad(Ge)), Math.sin(rad(ne)), Math.cos(rad(ne)) * Math.sin(rad(Ge))],
    Ae = (ne, Ge, Ma = 1) => {
      let La = perp(Math.abs(ne[1]) > 0.8 ? [-1, 0, 0] : Y, ne),
        sl = cross(ne, La),
        yl = 60,
        ul = Array.from(
          {
            length: yl,
          },
          (Ll, is) => {
            const xo = (is * TURN) / yl,
              El = rad(Ge(xo));
            return addScaled(
              addScaled(scale(ne, Math.cos(El)), La, Math.sin(El) * Math.cos(xo)),
              sl,
              Math.sin(El) * Math.sin(xo),
            );
          },
        ),
        Lo = ul.map((Ll) => dot(Ll, le) >= 0),
        An = ul;
      if (Lo.includes(false)) {
        const Ll = perp(Math.abs(le[1]) > 0.8 ? X : Y, le),
          is = cross(le, Ll),
          xo = (Ul) => Math.acos(clamp(dot(Ul, ne), -1, 1)) <= rad(Ge(Math.atan2(dot(Ul, sl), dot(Ul, La)))),
          El = Array.from(
            {
              length: 90,
            },
            (Ul, Mc) => {
              const Li = (Mc * TURN) / 90;
              return addScaled(scale(Ll, Math.cos(Li)), is, Math.sin(Li));
            },
          ),
          vl = visibleArc(El, El.map(xo)),
          ds = visibleArc(ul, Lo);
        if (!vl.length && !ds.length) {
          return null;
        }
        if (vl.length && ds.length) {
          const Ul = ds[ds.length - 1];
          if (len(sub(Ul, vl[0])) > len(sub(Ul, vl[vl.length - 1]))) {
            vl.reverse();
          }
        }
        An = ds.concat(vl);
      }
      const vo = new Path2D();
      addPolygon(
        vo,
        An.map((Ll) => i.at(ce(Ll, Ma))),
      );
      return vo;
    },
    oe = (ne, Ge, Ma) => {
      const La = Se(ne, Ge);
      if (dot(La, le) < 0.1) {
        return null;
      }
      const sl = ce(La, 1.01),
        yl = unit(addScaled(addScaled(scale(R, La[0] / H[0]), N, La[1] / H[1]), D, La[2] / H[2])),
        ul = perp(N, yl),
        Lo = cross(yl, ul);
      return Ma.map(([An, vo]) => i.at(addScaled(addScaled(sl, Lo, -An), ul, vo)));
    },
    ke = (ne) => ne.map(([Ge, Ma, La, sl]) => [i.at(ce([Ge, Ma, La])), sl * i.scale]),
    Oe = (ne) => {
      const Ge = new Path2D();
      for (let Ma = 1; Ma < ne.length; Ma++) addCapsule(Ge, ne[Ma - 1][0], ne[Ma - 1][1], ne[Ma][0], ne[Ma][1]);
      return Ge;
    },
    ma = i.ellipse(ae, [scale(R, H[0]), scale(N, H[1]), scale(D, H[2])], 56),
    it = i.ellipse(ce([0.2, -0.46, 0]), [scale(R, 0.107), scale(N, 0.095), scale(D, 0.104)], 40),
    $e = g.lag,
    $a = ke([
      [-0.45, 0.98, -0.2, 0.034],
      [0.1, 1.04, -0.12, 0.05],
      [0.62, 0.93, 0.05, 0.048],
      [0.93, 0.7, 0.3, 0.032],
      [0.99, 0.55, 0.52, 0.014],
    ]),
    ol = [
      ke([
        [0.42, 1.12, 0.05, 0.026],
        [0.6 + $e[0] * 0.5, 1.33 + $e[1] * 0.5, 0.12, 0.013],
        [0.76 + $e[0], 1.42 + $e[1], 0.15, 0.005],
      ]),
      ke([
        [0.1, 1.16, 0, 0.026],
        [0.2 + $e[0] * 0.5, 1.33 + $e[1] * 0.5, 0.05, 0.012],
        [0.34 + $e[0], 1.42 + $e[1], 0.07, 0.005],
      ]),
    ],
    ha = i.scale,
    xt = (ne) => {
      const Ge = b.hair,
        Ma = (Ee, ze) => {
          if (Ee) {
            ne.fillStyle = ze;
            ne.beginPath();
            Ee.forEach((bt, ql) => (ql ? ne.lineTo(bt[0], bt[1]) : ne.moveTo(bt[0], bt[1])));
            ne.closePath();
            ne.fill();
          }
        },
        La = (Ee, ze, bt = Ge) => {
          const ql = i.at(ce(Ee)),
            Km = new Path2D();
          Km.arc(ql[0], ql[1], ze * ha, 0, TURN);
          paint(ne, Km, bt, ze * 0.46 * ha);
        },
        sl = (Ee) => {
          if (b.style === "buns") {
            for (const ze of SIDES) {
              const bt = [-0.42, 0.89 + 0.15 * $e[1], ze * 0.85];
              if (dot(bt, le) < 0 === Ee) {
                La([-0.32, 0.74, ze * 0.68], 0.053, b.orange);
                La(bt, 0.062);
              }
            }
          }
          if (b.style === "pony" && dot([-1.04, 0.6, 0], le) < 0 === Ee) {
            const bt = ke([
              [-0.67, 0.73, 0, 0.038],
              [-1, 0.65, 0, 0.05],
              [-1.25 + 0.3 * $e[0], 0.15, 0, 0.057],
              [-1.27 + 0.6 * $e[0], -0.35 + 0.3 * $e[1], 0, 0.036],
              [-1.38 + 0.8 * $e[0], -0.48 + 0.5 * $e[1], 0, 0.009],
            ]);
            paint(ne, Oe(bt), Ge, 0.027 * ha);
            La([-0.8, 0.71, 0], 0.039, b.orange);
          }
          if (b.style === "knot") {
            const ze = [-0.57 + 0.27 * $e[0], 1.09 + 0.17 * $e[1], 0];
            if (dot(ze, le) < 0 === Ee) {
              La(ze, 0.067);
              La([-0.42, 0.87, 0], 0.049, b.orange);
            }
          }
        };
      sl(true);
      const yl = () => {
          if (b.style === "curls") {
            for (let Ee = 0; Ee < 9; Ee++) {
              const ze = (Ee * TURN) / 9;
              La([0.58 * Math.cos(ze), 0.87 + 0.1 * Math.sin(3 * ze) + 0.12 * $e[1], 0.63 * Math.sin(ze)], 0.053);
            }
            La([0.05, 1.05, 0], 0.055);
            return;
          }
          if (b.style === "quiff") {
            ne.fillStyle = Ge.lit;
            ol.forEach((Ee) => ne.fill(Oe(Ee)));
            paint(ne, Oe($a), Ge, 0.02 * ha);
          }
        },
        ul = le[0] * 0.6 + le[1] * 0.75 < -0.15;
      if (ul) {
        yl();
      }
      const Lo = new Path2D();
      addPolygon(Lo, it);
      if (le[0] > -0.55) {
        paint(ne, Lo, b.skin, 0.018 * ha);
      }
      const vo = new Path2D();
      addPolygon(vo, ma);
      paint(ne, vo, Ge, 0.05 * ha);
      const Ll = Ae([-0.25, -0.968, 0], () => 47);
      if (Ll) {
        ne.fillStyle = b.skin.shade;
        ne.fill(Ll);
      }
      const is = Ae(Se(-16, 0), (Ee) => 71 - 11 * Math.cos(Ee) + 5 * Math.sin(Ee) ** 2);
      if (is) {
        paint(ne, is, b.skin, 0.022 * ha, [is, Lo]);
      }
      for (const Ee of SIDES) {
        const ze = unit([-0.12, -0.12, Ee]);
        if (dot(ze, le) < 0.12) {
          continue;
        }
        const ql = ce(ze, 1);
        Ma(i.ellipse(ql, [scale(R, 0.026), scale(N, 0.036), scale(D, 0.016)], 24), b.skin.lit);
        Ma(i.ellipse(ce(ze, 1.06), [scale(R, 0.013), scale(N, 0.02), scale(D, 0.004)], 20), b.skin.shade);
      }
      const xo = unit([-0.24, 0.97, 0]),
        El = Ae(xo, () => 71, 1.015);
      if (El) {
        paint(ne, El, b.orange, 0.02 * ha);
      }
      const vl = Ae(xo, () => 57, 1.03);
      if (vl) {
        paint(ne, vl, Ge, 0.03 * ha);
      }
      ne.save();
      ne.clip(vo);
      const ds = (Ee, ze) =>
        Array.from(
          {
            length: 20,
          },
          (bt, ql) => [Ee * Math.cos((ql * TURN) / 20), ze * Math.sin((ql * TURN) / 20)],
        );
      for (const Ee of SIDES) {
        Ma(oe(-6, 24 * Ee, ds(0.0135, lerp(0.024, 0.0026, g.blink))), INK);
        const ze = oe(15 + 4 * g.effort, 25 * Ee, [
          [-0.023, -0.004],
          [0, 0.01],
          [0.023, -0.004],
        ]);
        if (ze) {
          ne.strokeStyle = Ge.shade;
          ne.lineWidth = Math.max(1, 0.0075 * ha);
          ne.lineCap = ne.lineJoin = "round";
          ne.beginPath();
          ne.moveTo(ze[0][0], ze[0][1]);
          ne.quadraticCurveTo(ze[1][0], ze[1][1], ze[2][0], ze[2][1]);
          ne.stroke();
        }
      }
      const Ul = lerp(0.044, 0.018, g.effort),
        Mc = lerp(0.02, -0.004, g.effort),
        Li = lerp(0.034, 0.02, g.effort),
        rx = lerp(0.002, 0.018, g.effort),
        Qm = Array.from(
          {
            length: 13,
          },
          (Ee, ze) => ze / 6 - 1,
        ),
        Wm = (Ee, ze) => [Ul * Ee, Mc * Ee * Ee + ze * Math.sqrt(1 - Ee * Ee)];
      Ma(oe(-31, 0, [...Qm.map((Ee) => Wm(Ee, rx)), ...Qm.reverse().map((Ee) => Wm(Ee, -Li))]), MOUTH);
      ne.restore();
      if (!ul) {
        yl();
      }
      sl(false);
    },
    Mn = ma.concat(
      it,
      $a.map((ne) => ne[0]),
      ol.flat().map((ne) => ne[0]),
    );
  i.add(
    Mn,
    0.02 * ha,
    {
      a: ae,
      b: ae,
      r: 0.12,
    },
    xt,
    C("head"),
  );
}
const bar = (i, p, m, g, C, b) => i.rod(addScaled(p, m, -g), addScaled(p, m, g), C, b);
function floorShadow(i, p = 0, m = 0.72, g = 0, C = Math.max(0.12, m * 0.45)) {
  i.shadow([p, 0, g], m, C);
}
function footShadows(i, p) {
  for (const m of p.legs) i.shadow([m.foot[0] + 0.04, 0, m.foot[2]], 0.2, 0.12);
}
function dumbbell(i, p, m = X, g = 0.085) {
  bar(i, p, m, 0.1, 0.019, TONES.steel);
  for (const C of SIDES) {
    const b = addScaled(p, m, 0.108 * C);
    bar(i, b, m, 0.036, g, TONES.orange);
    bar(i, addScaled(b, m, 0.04 * C), m, 0.014, g * 0.62, TONES.ember);
  }
}
function mat(i, p = 0, m = 2.05) {
  i.layer = LAYER_MAT;
  i.box([p, 0.011, 0], [m, 0.022, 0.73], PAD, X, Y, Z, 0.009);
  for (const g of SIDES) i.box([p + m * 0.45 * g, 0.0235, 0], [0.035, 0.003, 0.72], TONES.orange);
  i.layer = LAYER_MAIN;
  i.shadow([p, 0, 0], m * 0.55, 0.52);
}
function post(i, p, m, g = 0) {
  i.box([p, 0.035, g], [0.17, 0.07, 0.5], DARK, X, Y, Z, 0.03);
  i.rod([p, 0.06, g], [p, m, g], 0.036, BASE);
  floorShadow(i, p, 0.3, g);
}
function cable(i, p, m) {
  bar(i, p, Z, 0.026, 0.072, DARK);
  bar(i, p, Z, 0.032, 0.034, TONES.gold);
  i.rod(p, m, 0.0095, GOLD);
}
function seat(i, p, m = true, g = 0.69) {
  let { up, forward, hip } = p,
    R = hip[1] - 0.146,
    N = hip[0];
  i.group = "seat";
  for (const D of [-0.17, 0.32]) i.box([N + D, 0.033, 0], [0.1, 0.067, 0.5], DARK, X, Y, Z, 0.03);
  if (
    (i.box([N + 0.075, 0.05, 0], [0.51, 0.07, 0.125], BASE),
    i.box([N + 0.05, R * 0.5, 0], [0.09, R, 0.09], STEEL),
    i.box([N + 0.097, R, 0], [0.46, 0.085, 0.37], PAD, X, Y, Z, 0.036),
    (i.group = null),
    m)
  ) {
    const D = addScaled(addScaled(hip, forward, -0.178), up, g * 0.5 - 0.04);
    i.rod(offset(hip, -0.15, -0.19), addScaled(D, forward, -0.06), 0.035, BASE);
    i.box(addScaled(D, forward, -0.05), [0.042, g * 0.9, 0.2], BASE, forward, up, Z);
    i.box(D, [0.082, g, 0.344], PAD, forward, up, Z, 0.036);
  }
  floorShadow(i, N + 0.04, 0.62);
}
function seatWithFeet(i, p, m = true) {
  seat(i, p, m);
  p.legs.forEach((g, C) => {
    const b = SIDES[C];
    placeFoot(g, [p.hip[0] + 0.463, 0.085, b * 0.171], [1, 1, 0.05 * b]);
    floorShadow(i, p.hip[0] + 0.515, 0.2, 0.17 * b);
  });
}
function seatHandles(i, p) {
  p.legs.forEach((m, g) => {
    const C = SIDES[g],
      b = offset(p.hip, 0.116, 0.022, C * 0.243);
    i.rod(offset(p.hip, 0.05, -0.17, C * 0.145), offset(b, 0.03, -0.035), 0.026, STEEL);
    bar(i, b, X, 0.095, 0.026, DARK);
    placeHand(m, b, [-1, -0.2, 0.25 * C]);
  });
}
function weightStack(i, p, m, g, C = 0) {
  i.group = "stack";
  post(i, p, m, C);
  const b = Math.min(0.24, m * 0.2) * g;
  for (let k = 0; k < 7; k++) {
    const R = k > 3;
    i.box([p, 0.115 + 0.066 * k + (R ? b : 0), C], [0.125, 0.056, 0.23], k === 6 ? ORANGE : R ? STEEL : PAD, X, Y, Z, 0.012);
  }
  i.group = null;
}
function handleBar(i, p, m, g) {
  bar(i, p, m, g, 0.019, STEEL);
  for (const C of SIDES) bar(i, addScaled(p, m, (g - 0.082) * C), m, 0.087, 0.026, ORANGE);
  i.ball(p, 0.03, DARK);
}
function stand(i, p, m = 0.164, g = 0) {
  p.legs.forEach((C, b) => {
    const k = SIDES[b];
    placeFoot(C, [g, 0.085, m * k], [1, 0, 0.16 * k]);
    floorShadow(i, g + 0.045, 0.22, m * k);
  });
}
function pressLevers(i, p, m) {
  p.legs.forEach((g, C) => {
    const b = SIDES[C],
      k = offset(g.hand, 0, 0, 0.109 * b),
      R = offset(p.hip, -0.29, m ? 0.151 : 0.11, 0.244 * b),
      N = offset(R, m ? 0 : 0.381, m ? 0.143 : -0.211, 0.145 * b),
      D = offset(mix(N, k, 0.48), m ? -0.123 : 0.124, m ? 0.154 : -0.034, 0.053 * b);
    i.rod(offset(p.hip, 0, -0.168), R, 0.031, BASE);
    i.rod(R, N, 0.033, BASE);
    i.rod(N, D, 0.027, STEEL);
    i.rod(D, k, 0.027, STEEL);
    bar(i, N, Z, 0.048, 0.052, DARK);
    bar(i, N, Z, 0.054, 0.032, TONES.gold);
    bar(i, offset(g.hand, 0, 0, 0.03 * b), Z, 0.1, 0.025, ORANGE);
  });
}
function bikeRig(i, p, m) {
  const g = [0.165, 0.354, 0],
    C = [0, 0.974, 0],
    b = [0.758, 1.315, 0],
    k = [0.608, 0.405, 0],
    R = (i.view?.[2] ?? 1) < 0 ? -1 : 1;
  for (const D of [-0.24, 0.716]) i.box([D, 0.04, 0], [0.1, 0.08, 0.55], DARK, X, Y, Z, 0.034);
  i.box([0.238, 0.095, 0], [1.013, 0.07, 0.09], BASE);
  i.rod([-0.172, 0.096, 0], C, 0.042, STEEL);
  i.rod(addScaled(g, dirTo(g, C), 0.13), C, 0.04, BASE);
  i.rod([0.735, 0.8, 0], b, 0.042, STEEL);
  for (const D of SIDES) i.rod([0.7, 0.09, 0.125 * D], [0.735, 0.8, 0.045 * D], 0.028, STEEL);
  i.group = "wheel";
  bar(i, k, Z, 0.055, 0.267, DARK);
  bar(i, k, Z, 0.058, 0.222, TONES.orange);
  bar(i, k, Z, 0.061, 0.186, PAD);
  i.box([-0.075, 0.972, 0], [0.15, 0.06, 0.2], DARK, X, Y, Z, 0.03);
  i.box([0.07, 0.968, 0], [0.19, 0.05, 0.062], DARK, X, Y, Z, 0.024);
  for (const D of [0, 60, 120]) {
    const U = heading(-720 * p + D);
    bar(i, offset(k, 0, 0, 0.07 * R), U, 0.15, 0.011, STEEL);
  }
  bar(i, k, Z, 0.085, 0.05, TONES.gold);
  i.group = null;
  i.rod(addScaled(g, dirTo(g, [0.735, 0.86, 0]), 0.13), [0.735, 0.86, 0], 0.045, BASE);
  bar(i, b, Z, 0.292, 0.028, DARK);
  bar(i, g, Z, 0.055, 0.12, BASE);
  bar(i, g, Z, 0.075, 0.065, STEEL);
  const N = TURN * p;
  m.legs.forEach((D, U) => {
    const H = SIDES[U],
      ae = offset(g, 0, 0, 0.113 * H),
      ce = addScaled(ae, [Math.sin(N), Math.cos(N), 0], 0.165 * H);
    i.rod(ae, ce, 0.021, STEEL);
    i.box(offset(ce, 0, 0, H * 0.043), [0.155, 0.028, 0.118], ORANGE);
    placeFoot(D, offset(ce, -0.083, 0.1, 0.04 * H), [1, 0.5, 0.03 * H]);
    placeHand(D, offset(b, 0, 0.018, 0.234 * H), [-0.6, -1, 0.12 * H]);
  });
  floorShadow(i, 0.24, 0.82);
}
const legPress = (i, p) => {
  const m = makeFigure([-0.32, 0.556, 0], -24, undefined, -17);
  seat(i, m, true, 0.815);
  seatHandles(i, m);
  const g = lerp(0.325, 0.531, p),
    C = [g, 0.53, 0];
  for (const b of SIDES) {
    const k = 0.192 * b;
    i.box([0.79, 0.092, k], [0.1, 0.18, 0.09], DARK, X, Y, Z, 0.03);
    i.rod([-0.025, 0.167, k], [0.7, 0.167, k], 0.029, STEEL);
    i.group = "carriage" + b;
    i.rod([g + 0.185, 0.19, k], [g + 0.185, 0.45, k], 0.033, BASE);
    i.box([g + 0.15, 0.167, k], [0.17, 0.09, 0.09], BASE);
    i.group = null;
  }
  i.box(offset(C, 0.112, 0.048), [0.07, 0.49, 0.61], ORANGE, X, Y, Z, 0.03);
  for (let b = 0; b < 5; b++) i.box(offset(C, 0.074, -0.12 + b * 0.085), [0.008, 0.022, 0.5], TONES.ember);
  floorShadow(i, 0.45, 0.5);
  m.legs.forEach((b, k) => {
    const R = SIDES[k];
    placeFoot(b, offset(C, 0, 0, R * 0.159), [0.12, 1, 0.174 * R], Y);
  });
  return m;
};
const chestPress = (i, p) => {
  const m = makeFigure([0, 0.57, 0], -7);
  seatWithFeet(i, m);
  m.legs.forEach((g, C) => {
    const b = SIDES[C],
      k = offset(m.torso, lerp(0.262, 0.617, p), -0.064, lerp(0.302, 0.22, p) * b);
    placeHand(g, k, [-0.7, -0.76, b]);
  });
  pressLevers(i, m, false);
  return m;
};
const pulldown = (i, p) => {
  const m = makeFigure([-0.136, 0.56, 0], -10, undefined, -6);
  seatWithFeet(i, m, false);
  const g = offset(m.torso, lerp(0.146, 0.177, p), lerp(0.598, -0.033, p), 0),
    C = [-0.052, 1.94, 0];
  weightStack(i, 0.64, 1.94, p);
  i.rod([0.64, 1.94, 0], C, 0.036, BASE);
  cable(i, C, g);
  i.rod([0.64, 0.69, 0], [0.16, 0.69, 0], 0.022, STEEL);
  bar(i, [0.152, 0.69, 0], Z, 0.231, 0.068, PAD);
  handleBar(i, g, Z, 0.425);
  m.legs.forEach((b, k) => {
    const R = SIDES[k];
    placeHand(b, offset(g, 0, 0, 0.336 * R), [-0.34, -0.85, 0.78 * R]);
  });
  return m;
};
const legCurl = (i, p) => {
  const m = makeFigure([-0.373, 0.722, 0], -10);
  seat(i, m);
  seatHandles(i, m);
  const g = [0.054, 0.675, 0],
    C = heading(lerp(-7, -101, p)),
    b = heading(lerp(-97, -191, p)),
    k = addScaled(addScaled(g, C, 0.341), b, 0.109);
  bar(i, k, Z, 0.253, 0.066, ORANGE);
  bar(i, [0.003, 0.828, 0], Z, 0.205, 0.057, PAD);
  m.legs.forEach((R, N) => {
    const D = SIDES[N];
    i.rod([-0.22, 0.553, 0.24 * D], offset(g, 0, 0, 0.24 * D), 0.026, STEEL);
    i.rod(offset(g, 0, 0, 0.252 * D), offset(k, 0, 0, 0.252 * D), 0.021, STEEL);
    i.rod(offset(g, 0, 0, 0.221 * D), [0.003, 0.828, 0.221 * D], 0.023, BASE);
    bar(i, offset(g, 0, 0, 0.253 * D), Z, 0.033, 0.04, TONES.gold);
    R.knee = offset(g, 0, 0, 0.118 * D);
    R.foot = addScaled(R.knee, C, 0.435);
    R.toe = scale(b, -1);
  });
  return m;
};
const lateralRaise = (i, p) => {
  const m = makeFigure([0, 0.94, 0]);
  stand(i, m);
  const g = rad(lerp(7, 91, p)),
    C = rad(lerp(10, 85, p));
  m.legs.forEach((b, k) => {
    const R = SIDES[k];
    b.elbow = offset(b.shoulder, 0.058, -0.303 * Math.cos(g), R * 0.303 * Math.sin(g));
    b.hand = offset(b.elbow, 0.103, -0.313 * Math.cos(C), R * 0.313 * Math.sin(C));
    dumbbell(i, b.hand, X, 0.074);
  });
  return m;
};
const deadBug = (i, p, m) => {
  mat(i, -0.015, 2.22);
  const g = makeFigure([0.018, 0.138, 0], -90),
    C = repCurve((m * 2) % 1);
  g.legs.forEach((b, k) => {
    const R = (k === 0) == m < 0.5 ? C : 0,
      N = C - R;
    b.knee = addScaled(b.hip, heading(lerp(90, 20, N)), 0.43);
    b.foot = addScaled(b.knee, heading(lerp(0, 1, N)), 0.435);
    b.toe = heading(lerp(82, 31, N));
    const D = heading(lerp(90, 168, R));
    b.elbow = addScaled(b.shoulder, D, 0.31);
    b.hand = addScaled(b.elbow, D, 0.33);
  });
  return g;
};
function gait(i, p, m) {
  const g = m === "carry",
    C = m === "tread",
    b = C ? 0.192 : 0,
    k = TURN * p,
    R = g ? 0.225 : 0.25,
    N = makeFigure([-0.05, 0.9 + b + 0.036 * Math.sin(k) ** 2, 0], g ? 0 : 5, undefined, 0);
  if (C) {
    const D = heading(4),
      U = heading(94);
    i.box([0, 0.12, 0], [1.72, 0.1, 0.8], BASE, D, U, Z, 0.04);
    i.box([0, 0.18, 0], [1.68, 0.025, 0.66], PAD, D, U, Z);
    for (const H of SIDES) {
      i.box([0.702, 0.087, 0.31 * H], [0.17, 0.174, 0.093], DARK);
      i.rod([0.704, 0.17, 0.385 * H], [0.591, 1.34, 0.385 * H], 0.031, STEEL);
      i.rod([0.604, 1.26, 0.385 * H], [0.399, 1.22, 0.385 * H], 0.031, DARK);
    }
    i.box([0.599, 1.375, 0], [0.084, 0.17, 0.8], BASE, heading(25), heading(115), Z, 0.034);
    i.rod([0.551, 1.37, -0.1], [0.551, 1.37, 0.1], 0.02, ORANGE);
    floorShadow(i, 0.02, 0.92);
  }
  for (let D = 0; D < 8; D++) {
    const U = ((((D - 6 * p) % 8) + 8) % 8) * 0.202 - 0.808;
    if (C) {
      i.box([U, 0.194 + 0.07 * U, 0], [0.02, 0.004, 0.62], STEEL);
    } else {
      if (Math.abs(U) < 0.72) {
        i.rod([U - 0.045, 0, -0.3], [U + 0.045, 0, -0.3], 0.013, tone("#54565d", "#54565d"));
      }
    }
  }
  N.legs.forEach((D, U) => {
    const H = SIDES[U],
      ae = H * Math.cos(k),
      ce = Math.max(0, -H * Math.sin(k)),
      le = -0.05 + R * ae,
      Se = C ? 0.07 * le : 0,
      Ae = (C ? 4 : 0) + Math.min(0, 20 * ae - 5) * ce;
    placeFoot(D, [le, b + 0.086 + 0.096 * ce ** 1.3 + Se, 0.1 * H], [1, 0.25, 0], heading(Ae));
    if (g) {
      D.elbow = offset(D.shoulder, -0.025 * ae, -0.3, 0.068 * H);
      D.hand = offset(D.elbow, 0.022 - 0.018 * ae, -0.327, 0.036 * H);
      dumbbell(i, D.hand, X, 0.09);
    } else {
      // Elbows ride wide enough for the hands to clear the hips and thighs.
      D.elbow = addScaled(D.shoulder, unit(offset(heading(-93 - 27 * ae), 0, 0, 0.21 * H)), 0.31);
      D.hand = addScaled(D.elbow, unit(offset(heading(-52 - 32 * ae), 0, 0, 0.12 * H)), 0.33);
    }
    if (!C) {
      floorShadow(i, le + 0.028, 0.22 - 0.07 * ce, 0.1 * H);
    }
  });
  return N;
}
const hipMobility = (i, p, m) => {
  const g = makeFigure([0, 0.945, 0]);
  for (const C of SIDES) post(i, 0.54, 1.115, 0.332 * C);
  bar(i, [0.54, 1.105, 0], Z, 0.404, 0.032, STEEL);
  g.legs.forEach((C, b) => {
    const k = SIDES[b];
    placeHand(C, [0.528, 1.125, 0.248 * k], [-0.55, -1, 0.11 * k]);
    const R = (b === 0) == m < 0.5 ? (m * 2) % 1 : 0,
      N = smooth(R / 0.32) - smooth((R - 0.56) / 0.43),
      D = smooth((R - 0.245) / 0.335) - smooth((R - 0.588) / 0.38),
      U = rad(80 * N),
      H = rad(39 * D);
    placeFoot(C, [0, 0.086, 0.112 * k]);
    if (R) {
      // Peel the foot off the floor from its planted position so the loop has no seam.
      const ae = [Math.sin(U) * Math.cos(H), -Math.cos(U), k * Math.sin(U) * Math.sin(H)],
        knee = addScaled(C.hip, ae, 0.43),
        lifted = smooth(N / 0.3);
      C.knee = addScaled(C.hip, dirTo(C.hip, mix(C.knee, knee, lifted)), 0.43);
      C.foot = addScaled(C.knee, dirTo(C.knee, mix(C.foot, addScaled(knee, heading(-90 - 7 * N), 0.435), lifted)), 0.435);
      C.toe = heading(-17 * N);
    }
  });
  footShadows(i, g);
  return g;
};
const openBook = (i, p) => {
  mat(i, 0, 2.01);
  const m = rad(81 * p),
    g = Math.sin(m),
    C = Math.cos(m),
    b = makeFigure([0.038, 0.2, 0], -90, {
      up: [-1, 0, 0],
      forward: [0, g, C],
      right: [0, -C, g],
    });
  i.box([-0.78, 0.042, 0.003], [0.29, 0.045, 0.36], TONES.steel, X, Y, Z, 0.034);
  b.legs.forEach((k, R) => {
    const N = SIDES[R];
    if (
      ((k.hip = offset(b.hip, 0, -N * 0.094, 0)),
      (k.knee = offset(k.hip, 0.16, 0, 0.398)),
      (k.foot = offset(k.knee, 0.411, 0, -0.143)),
      (k.toe = Z),
      N === 1)
    ) {
      k.shoulder = offset(b.torso, 0, -0.125 * C, 0.156 * g);
      // The lower arm rests on the mat while the chest opens above it.
      const drop = 0.088 - k.shoulder[1];
      k.elbow = offset(k.shoulder, 0, drop, Math.sqrt(0.31 ** 2 - drop ** 2));
      k.hand = offset(k.elbow, 0, -0.003, 0.33);
    } else {
      const D = rad(162 * p - 12),
        U = [0, Math.sin(D), Math.cos(D)];
      k.elbow = addScaled(k.shoulder, U, 0.31);
      k.hand = addScaled(k.elbow, U, 0.33);
    }
  });
  return b;
};
const seatedRow = (i, p) => {
  const m = makeFigure([-0.441, 0.536, 0], -3);
  seat(i, m, false);
  const g = offset(m.torso, lerp(0.58, 0.245, p), -0.182);
  weightStack(i, 0.766, 1.075, p);
  cable(i, [0.696, 0.879, 0], g);
  bar(i, g, Z, 0.145, 0.018, STEEL);
  m.legs.forEach((C, b) => {
    const k = SIDES[b],
      R = [0.328, 0.244, 0.145 * k];
    placeFoot(C, R, [0.3, 1, 0.08 * k], heading(72));
    i.rod([0.71, 0.11, 0.116 * k], offset(R, 0.11), 0.037, BASE);
    i.box(offset(R, 0.096, 0.02), [0.05, 0.34, 0.19], PAD, heading(-18), heading(72), Z, 0.024);
    const N = offset(g, 0, 0, k * 0.15);
    placeHand(C, N, [-1, -0.62, 0.85 * k]);
    bar(i, N, Y, 0.088, 0.025, ORANGE);
  });
  return m;
};
const shoulderPress = (i, p) => {
  const m = makeFigure([0, 0.57, 0], -9, undefined, -4);
  seatWithFeet(i, m);
  m.legs.forEach((g, C) => {
    const b = SIDES[C],
      k = offset(m.torso, lerp(0.176, 0.074, p), lerp(0.115, 0.62, p), lerp(0.392, 0.279, p) * b);
    placeHand(g, k, [0.15, -0.69, b]);
  });
  pressLevers(i, m, true);
  return m;
};
function squat(i, p, m = false) {
  const g = [-0.023 - 0.262 * p, 0.939 - (m ? 0.233 : 0.359) * p, 0],
    C = makeFigure(g, 3 + p * (m ? 25 : 30), undefined, 6 * p);
  if ((stand(i, C, 0.187), m)) {
    const b = heading(68);
    for (const k of C.legs) {
      const side = Math.sign(k.shoulder[2]);
      k.elbow = addScaled(k.shoulder, unit(offset(b, 0, 0, 0.2 * side)), 0.31);
      k.hand = addScaled(k.elbow, unit(offset(b, 0, 0, 0.1 * side)), 0.33);
      k.palm = b;
    }
  } else {
    const b = addScaled(addScaled(C.torso, C.forward, 0.224), C.up, -0.114);
    dumbbell(i, b, Y, 0.095);
    C.legs.forEach((k, R) => placeHand(k, offset(b, 0, 0.04, 0.082 * SIDES[R]), [0.11, -1, 0.29 * SIDES[R]]));
  }
  return C;
}
const inclinePress = (i, p) => {
  const m = makeFigure([0.171, 0.557, 0], -59);
  seat(i, m, true, 0.895);
  m.legs.forEach((g, C) => {
    const b = SIDES[C],
      k = offset(m.torso, lerp(0.099, 0.025, p), lerp(0.215, 0.62, p), lerp(0.415, 0.214, p) * b);
    placeFoot(g, [0.618, 0.086, b * 0.224], [1, 0.5, 0.29 * b]);
    floorShadow(i, 0.66, 0.2, 0.22 * b);
    placeHand(g, k, [0.41, -0.51, b]);
    dumbbell(i, k, unit([0.307 * b, 0, 1]));
  });
  return m;
};
const bridge = (i, p) => {
  mat(i, -0.06);
  const m = makeFigure(addScaled([-0.46, 0.154, 0], heading(26 * p), 0.54), -90 - 26 * p, undefined, -90);
  m.legs.forEach((g, C) => {
    const b = SIDES[C];
    placeFoot(g, [0.549, 0.102, 0.137 * b], [0, 1, 0.04 * b]);
    g.elbow = offset(g.shoulder, 0.296, -0.088, 0.026 * b);
    g.hand = offset(g.elbow, 0.326, -0.012, 0.021 * b);
    g.palm = X;
  });
  return m;
};
const pallof = (i, p) => {
  const m = makeFigure([0, 0.924, 0]);
  stand(i, m, 0.209);
  const g = offset(m.torso, lerp(0.225, 0.6, p), -0.108, 0);
  weightStack(i, 0.292, 1.615, p * 0.6, -1.01);
  cable(i, [0.292, g[1], -0.953], g);
  i.rod(offset(g, 0, 0, -0.075), offset(g, 0, 0, 0.075), 0.026, ORANGE);
  m.legs.forEach((C, b) => placeHand(C, offset(g, 0, 0, 0.04 * SIDES[b]), [-0.4, -1, 0.95 * SIDES[b]]));
  return m;
};
const bikeRide = (i, p, m) => {
  const g = makeFigure([0, 1.11, 0], 25, undefined, 5);
  bikeRig(i, m, g);
  return g;
};
const hinge = (i, p) => {
  const m = makeFigure([-0.045 - 0.268 * p, 0.941 - 0.113 * p, 0], 4 + 59 * p);
  stand(i, m, 0.152);
  m.legs.forEach((g, C) => {
    const b = SIDES[C],
      k = [0.165 + 0.055 * p, m.torso[1] - 0.598, 0.224 * b];
    placeHand(g, k, [-0.74, -1, 0.47 * b]);
    dumbbell(i, k, unit([0.35 * b, 0, 1]), 0.083);
  });
  return m;
};
const plank = (i, p, m, g) => {
  mat(i, 0, 2.27);
  const C = smooth(m / 0.22) - smooth((m - 0.77) / 0.23),
    b = makeFigure([0.128, 0.139 + 0.161 * C + 0.004 * g * C, 0], 65 + 18 * C, undefined, 82);
  b.legs.forEach((k, R) => {
    const N = SIDES[R];
    k.foot = [-0.724, 0.196, 0.117 * N];
    k.toe = heading(-88);
    k.knee = mix(offset(k.hip, -0.424, -0.059), mix(k.hip, k.foot, 0.495), C);
    k.elbow = offset(k.shoulder, 0, -0.312, 0.01 * N);
    k.hand = offset(k.elbow, 0.327, -0.011);
  });
  return b;
};
const assistedPullup = (i, p) => {
  const m = makeFigure([-0.04, 0.897 + 0.47 * p, 0], -5, undefined, -8),
    g = [0.055, 2.015, 0];
  for (const C of SIDES) {
    post(i, 0.432, 2.033, 0.46 * C);
    i.rod(offset(g, 0, 0, C * 0.46), [0.432, 2.033, C * 0.46], 0.034, BASE);
    i.box([0.219, 0.21, 0.387 * C], [0.409, 0.087, 0.141], BASE);
  }
  i.box([-0.14, 0.224, 0], [0.105, 0.414, 0.1], DARK);
  i.box([-0.14, m.hip[1] - 0.687, 0], [0.069, 0.252 + 0.51 * p, 0.069], STEEL);
  i.box([-0.22, m.hip[1] - 0.555, 0], [0.5, 0.03, 0.42], DARK);
  i.box([-0.22, m.hip[1] - 0.52, 0], [0.53, 0.066, 0.43], ORANGE, X, Y, Z, 0.03);
  floorShadow(i, 0.05, 0.5);
  bar(i, g, Z, 0.468, 0.021, STEEL);
  m.legs.forEach((C, b) => {
    const k = SIDES[b];
    bar(i, offset(g, 0, 0, 0.36 * k), Z, 0.087, 0.028, DARK);
    C.knee = offset(C.hip, 0, -0.43);
    C.foot = offset(C.knee, -0.43, 0.054);
    C.toe = heading(-106);
    placeHand(C, offset(g, 0, 0, 0.331 * k), [-0.53, -0.82, k]);
  });
  return m;
};
function cableArms(i, p, m) {
  const g = makeFigure([-0.265, 0.935, 0], m ? 7 : 1, undefined, m ? 6 : 0);
  stand(i, g, 0.148, -0.25);
  const C = [0.537, m ? 1.902 : 0.218, 0];
  weightStack(i, m ? 0.597 : 0.64, m ? 1.94 : 0.871, p);
  const b = heading(m ? lerp(14, -76, p) : lerp(-73, 61, p));
  g.legs.forEach((R, N) => {
    const D = SIDES[N];
    R.elbow = offset(R.shoulder, 0.026, -0.309, D * 0.019);
    R.hand = offset(addScaled(R.elbow, b, 0.321), 0, 0, D * (m ? lerp(-0.11, 0.012, p) : -0.033));
  });
  const k = mix(g.legs[0].hand, g.legs[1].hand);
  if (m) {
    const R = addScaled(k, dirTo(k, C), lerp(0.258, 0.17, p));
    cable(i, C, R);
    for (const N of g.legs) {
      i.rod(R, addScaled(N.hand, dirTo(R, N.hand), 0.075), 0.018, STEEL);
      i.ball(addScaled(N.hand, dirTo(R, N.hand), 0.085), 0.034, ORANGE);
    }
  } else {
    cable(i, C, offset(k, 0.017));
    handleBar(i, k, Z, 0.247);
  }
  return g;
}
const POSES = {
  legPress: {
    pose: legPress,
  },
  chestPress: {
    pose: chestPress,
  },
  pulldown: {
    pose: pulldown,
  },
  legCurl: {
    pose: legCurl,
  },
  lateralRaise: {
    pose: lateralRaise,
  },
  deadBug: {
    pose: deadBug,
  },
  treadmill: {
    pose: (i, p, m) => gait(i, m, "tread"),
    cyclic: true,
  },
  hipMobility: {
    pose: hipMobility,
  },
  openBook: {
    pose: openBook,
  },
  seatedRow: {
    pose: seatedRow,
  },
  shoulderPress: {
    pose: shoulderPress,
  },
  squat: {
    pose: (i, p) => squat(i, p),
  },
  inclinePress: {
    pose: inclinePress,
  },
  bridge: {
    pose: bridge,
  },
  pallof: {
    pose: pallof,
  },
  bikeRide: {
    pose: bikeRide,
    cyclic: true,
  },
  hinge: {
    pose: hinge,
  },
  carry: {
    pose: (i, p, m) => gait(i, m, "carry"),
    cyclic: true,
  },
  plank: {
    pose: plank,
  },
  walk: {
    pose: (i, p, m) => gait(i, m, "walk"),
    cyclic: true,
  },
  assistedPullup: {
    pose: assistedPullup,
  },
  curl: {
    pose: (i, p) => cableArms(i, p, false),
  },
  pressdown: {
    pose: (i, p) => cableArms(i, p, true),
  },
  pushUp: {
    pose: (i, p) => {
      const m = [-0.879, 0.203, 0],
        g = lerp(43, 27, p),
        C = heading(g),
        b = makeFigure(addScaled(m, C, 0.857), 90 - g),
        k = 0.526;
      for (const R of SIDES) {
        i.box([0.522, 0.033, 0.347 * R], [0.53, 0.065, 0.127], DARK, X, Y, Z, 0.03);
        i.box([0.522, k * 0.46, 0.347 * R], [0.09, 0.865 * k, 0.1], STEEL);
      }
      i.box([0.529, k - 0.045, 0], [0.43, 0.09, 0.882], PAD, X, Y, Z, 0.036);
      floorShadow(i, 0.53, 0.5);
      i.shadow([-0.82, 0, 0], 0.24, 0.22);
      b.legs.forEach((R, N) => {
        const D = SIDES[N];
        R.knee = addScaled(R.hip, C, -0.43);
        R.foot = offset(m, 0, 0, 0.097 * D);
        R.toe = heading(-61);
        placeHand(R, [0.366, k + 0.03, 0.244 * D], [-1, -0.43, 0.647 * D]);
        R.palm = X;
      });
      return b;
    },
  },
  birdDog: {
    pose: (i, p, m) => {
      mat(i, 0.179, 2.224);
      const g = makeFigure([-0.145, 0.519, 0], 75, undefined, 84),
        C = repCurve((m * 2) % 1);
      g.legs.forEach((b, k) => {
        const R = SIDES[k],
          N = (k === 0) == m < 0.5 ? C : 0,
          D = C - N;
        b.knee = addScaled(b.hip, heading(lerp(-90, -190, D)), 0.43);
        b.foot = addScaled(b.knee, heading(lerp(-181, -188, D)), 0.435);
        b.toe = heading(lerp(177, 184, D));
        const U = heading(lerp(-88.5, 9, N));
        b.elbow = addScaled(b.shoulder, U, 0.31);
        b.hand = offset(addScaled(b.elbow, U, 0.325), 0, 0, 0.021 * R);
        b.palm = heading(9 * N);
      });
      return g;
    },
  },
  chair: {
    pose: (i, p) => squat(i, p, true),
  },
};
const NULL_SCENE = {
  rod() {},
  box() {},
  ball() {},
  shadow() {},
};
const TWO_SIDED = new Set(["deadBug", "birdDog", "hipMobility"]);
const EFFORT_ON_RETURN = new Set(["squat", "hinge", "pushUp", "chair"]);
function poseAt(i, p, m) {
  const g = Math.max(1, Math.round(p.seconds / TIMING.bobSeconds)),
    C = Math.sin(TURN * g * m);
  return POSES[p.id].pose(i, repCurve(m), m, C);
}
const frameCache = new Map();
function frameFor(i, p) {
  const m = i.id + ":" + p;
  if (!frameCache.has(m)) {
    let g = {
        center: [0, 0, 0],
        span: 1,
        yaw: i.view.yaw + p * 15,
        elevation: i.view.elevation,
      },
      C = 1 / 0,
      b = 1 / 0,
      k = -1 / 0,
      R = -1 / 0;
    for (let N = 0; N < 12; N++) {
      const D = new Scene(0, 1, g, true),
        U = poseAt(D, i, N / 12);
      drawFigure(D, U, {
        bob: 0,
        blink: 0,
        effort: 0,
        lag: [0, 0],
      });
      for (const H of D.items) {
        C = Math.min(C, H.x0);
        k = Math.max(k, H.x1);
        b = Math.min(b, H.y0);
        R = Math.max(R, H.y1);
      }
    }
    frameCache.set(m, {
      x: (C + k) / 2,
      y: 0.5 - (b + R) / 2,
      span: Math.max(R - b, (k - C) * 0.75) * 1.15,
    });
  }
  return frameCache.get(m);
}
function cameraFor(i, p) {
  const m = (((p % 360) + 360) % 360) / 15,
    g = Math.floor(m),
    C = frameFor(i, g % 24),
    b = frameFor(i, (g + 1) % 24),
    k = m - g,
    R = rad(i.view.yaw + p),
    N = rad(i.view.elevation),
    D = [Math.cos(R), 0, -Math.sin(R)],
    U = [-Math.sin(R) * Math.sin(N), Math.cos(N), -Math.cos(R) * Math.sin(N)];
  return {
    center: addScaled(scale(D, lerp(C.x, b.x, k)), U, lerp(C.y, b.y, k)),
    span: lerp(C.span, b.span, k),
    yaw: i.view.yaw + p,
    elevation: i.view.elevation,
  };
}
function drawFrame(ctx, width, height, demo, phase, turn, athlete, memory) {
  const scene = new Scene(width, height, cameraFor(demo, turn), false, memory),
    figure = poseAt(scene, demo, phase),
    earlier = poseAt(NULL_SCENE, demo, fract(phase - 0.12 / demo.seconds)),
    bobs = Math.max(1, Math.round(demo.seconds / TIMING.bobSeconds)),
    blinks = Math.max(1, Math.round(demo.seconds / TIMING.blinkSeconds)),
    sinceBlink = fract(phase * blinks - 0.66) * (demo.seconds / blinks),
    repPhase = (TWO_SIDED.has(demo.id) ? fract(phase * 2) : phase) - (EFFORT_ON_RETURN.has(demo.id) ? 0.49 : 0),
    drift = sub(figure.torso, earlier.torso),
    sway = Math.sin(TURN * bobs * phase - 1.2);
  drawFigure(
    scene,
    figure,
    {
      bob: Math.sin(TURN * bobs * phase),
      blink: sinceBlink < TIMING.blinkLength ? Math.sin((Math.PI * sinceBlink) / TIMING.blinkLength) ** 0.5 : 0,
      effort: POSES[demo.id].cyclic ? 0 : smooth((repPhase - 0.06) / 0.1) - smooth((repPhase - 0.36) / 0.1),
      lag: [
        clamp(-3.2 * dot(drift, figure.headF) - 0.05 * sway, -0.32, 0.32),
        clamp(-3.2 * dot(drift, figure.headU) + 0.05 * sway, -0.28, 0.28),
      ],
    },
    CAST[athlete],
  );
  ctx.clearRect(0, 0, width, height);
  scene.render(ctx);
}
export const demoEngine = {
  names: CAST.map((athlete) => athlete.name),
  mount(canvas, demo, athlete = 0) {
    const ctx = canvas.getContext("2d");
    const memory = new Map();
    return (phase, turn) => drawFrame(ctx, canvas.width, canvas.height, demo, phase, turn, athlete, memory);
  },
};
// Geometry used by scripts/audit-demos.mjs.
export const auditKit = { poseAt, limbCurve, radiusAt, THIGH_R, SHIN_R, ARM_R, FOREARM_R, CAST, mix, Scene, cameraFor, drawFigure };
