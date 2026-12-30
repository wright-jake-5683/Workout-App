// The droid's body forms. Each one reads the same pose, so every move works on every chassis.
// `c` carries { pen, col, p (pose), t, sway, roll, wear, neck, back, hands }.
import { TAU, clamp, knee } from "./pen.js";

const CROUCH = 52;

// Special optics swap the plain ring for a shape. r is the radius it has to fit in.
function iris({ pen, col, t }, x, y, r) {
  const { g } = pen,
    spokes = (n, near, far, width, turn = 0, color = col.eye) => {
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n + turn;
        pen.line([[x + Math.cos(a) * r * near, y + Math.sin(a) * r * near], [x + Math.cos(a) * r * far, y + Math.sin(a) * r * far]], r * width, color);
      }
    },
    star = (n, out, into, turn, color) => pen.poly(Array.from({ length: n * 2 }, (_, i) => [x + Math.sin((i * Math.PI) / n + turn) * r * (i % 2 ? into : out), y - Math.cos((i * Math.PI) / n + turn) * r * (i % 2 ? into : out)]), color),
    scaled = (path, color, s = 1) => pen.at(x, y, 0, () => pen.shape(path, color), (r / 30) * s, (r / 30) * s);
  switch (col.iris) {
    case "slit":
      pen.disc(x, y, r * 0.98, col.eye);
      pen.fade(0.4, () => pen.ring(x, y, r * 0.78, r * 0.16, col.eyeHot));
      return pen.disc(x, y, r * 0.24, "#0d1016", r * 0.86);
    case "target":
      pen.ring(x, y, r * 0.88, r * 0.16, col.eye);
      pen.ring(x, y, r * 0.5, r * 0.16, col.eye);
      return pen.disc(x, y, r * 0.2, col.eyeHot);
    case "grid":
      for (let i = 0; i < 9; i++) pen.box(x + ((i % 3) - 1.42) * r * 0.54, y + (Math.floor(i / 3) - 1.42) * r * 0.54, r * 0.44, r * 0.44, r * 0.08, Math.sin(t * 2.4 + i * 2.1) > -0.2 ? col.eye : col.eyeHot);
      return;
    case "heart":
      return scaled("M0 27C-46 -4 -30 -34 0 -13C30 -34 46 -4 0 27Z", col.eye, 0.95 + Math.sin(t * 5) * 0.06);
    case "plus":
      pen.line([[x - r * 0.62, y], [x + r * 0.62, y]], r * 0.44, col.eye);
      return pen.line([[x, y - r * 0.62], [x, y + r * 0.62]], r * 0.44, col.eye);
    case "clover":
      for (let i = 0; i < 4; i++) pen.disc(x + Math.cos(i * 1.5708 + 0.785) * r * 0.44, y + Math.sin(i * 1.5708 + 0.785) * r * 0.44, r * 0.42, col.eye);
      return pen.disc(x, y, r * 0.2, col.eyeHot);
    case "gear":
      spokes(8, 0.6, 0.86, 0.26, t * 0.6);
      pen.ring(x, y, r * 0.54, r * 0.26, col.eye);
      return pen.disc(x, y, r * 0.16, col.eyeHot);
    case "star":
      star(5, 1, 0.45, Math.sin(t) * 0.2, col.eye);
      return pen.disc(x, y, r * 0.18, col.eyeHot);
    case "spiral":
      g.beginPath();
      for (let i = 0; i <= 44; i++) {
        const a = i * 0.34 - t * 1.6;
        g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r * 0.92 * (i / 44), y + Math.sin(a) * r * 0.92 * (i / 44));
      }
      g.lineWidth = r * 0.17;
      g.lineCap = "round";
      g.strokeStyle = col.eye;
      return g.stroke();
    case "flake":
      spokes(6, 0, 0.88, 0.13, t * 0.2);
      return spokes(6, 0.5, 0.72, 0.2, t * 0.2, col.eyeHot);
    case "atom":
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.ellipse(x, y, r * 0.92, r * 0.34, (i * Math.PI) / 3 + t * 0.4, 0, TAU);
        g.lineWidth = r * 0.1;
        g.strokeStyle = col.eye;
        g.stroke();
      }
      return pen.disc(x, y, r * 0.22, col.eyeHot);
    case "cross":
      pen.ring(x, y, r * 0.66, r * 0.11, col.eye);
      spokes(4, 0.42, 1, 0.13);
      return pen.disc(x, y, r * 0.12, col.eyeHot);
    case "eclipse":
      spokes(12, 0.8, 0.96 + Math.sin(t * 3) * 0.05, 0.09, t * 0.15, col.eyeHot);
      pen.disc(x, y, r * 0.74, col.eye);
      return pen.disc(x + r * 0.08, y - r * 0.04, r * 0.6, "#0d1016");
    case "flame":
      scaled("M3 -32C6 -14 26 -6 21 13C16 32 -16 32 -21 11C-25 -4 -10 -7 -10 -19C-2 -17 6 -22 3 -32Z", col.eye, 0.9 + Math.sin(t * 9) * 0.05);
      return scaled("M1 -8C3 2 12 5 10 15C7 25 -8 25 -10 14C-11 6 -2 3 1 -8Z", col.eyeHot);
    case "gem":
      scaled("M-14 -21H14L28 -4L0 28L-28 -4Z", col.eye);
      return scaled("M-14 -21L-9 -4H9L14 -21L9 -4L0 28L-9 -4Z", col.eyeHot);
  }
}
function eye(c, x, y, r) {
  const { pen, col, p } = c,
    { g } = pen,
    open = 1 - clamp(p.lid);
  pen.disc(x, y, r, col.frame);
  pen.disc(x, y, r * 0.86, "#10161d");
  if (p.happy > 0.5) {
    pen.ring(x, y + r * 0.22, r * 0.46, r * 0.17, col.eye, Math.PI * 1.08, Math.PI * 1.92);
    return;
  }
  g.save();
  g.beginPath();
  g.arc(x, y, r * 0.86, 0, TAU);
  g.clip();
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12 + 0.2;
    pen.line([[x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75], [x + Math.cos(a) * r * 0.81, y + Math.sin(a) * r * 0.81]], 1.3, i === 10 ? col.joint : "#5b6675");
  }
  const lx = x + p.lookX * r * 0.2,
    ly = y + p.lookY * r * 0.2;
  pen.disc(lx, ly, r * 0.66, col.eyeLow);
  if (col.iris) iris(c, lx + p.lookX * r * 0.06, ly + p.lookY * r * 0.06, r * 0.56);
  else {
  pen.ring(lx, ly, r * 0.54, r * 0.1, col.eye);
  pen.disc(lx + p.lookX * r * 0.1, ly + p.lookY * r * 0.1, r * 0.25, col.eyeLow);
  pen.disc(lx + p.lookX * r * 0.12, ly + p.lookY * r * 0.12, r * 0.17, col.eyeHot);
  }
  if (open < 0.98) {
    const lid = r * 0.9 * (1 - open);
    pen.box(x - r, y - r, r * 2, lid + r * 0.12, 0, col.frameLow);
    pen.box(x - r, y + r * 0.9 - lid, r * 2, lid + r * 0.2, 0, col.frameLow);
    if (open < 0.12) pen.line([[x - r * 0.6, y], [x + r * 0.6, y]], 3, col.ink);
  }
  g.restore();
}
// Glowing screen eyes for visors.
function bar(c, x, y, w, h) {
  const { pen, col, p } = c,
    lx = x + p.lookX * 6,
    ly = y + p.lookY * 4;
  if (p.happy > 0.5) pen.line([[lx - w / 2, ly + h * 0.2], [lx, ly - h * 0.3], [lx + w / 2, ly + h * 0.2]], w * 0.36, col.eye);
  else {
    const tall = Math.max(3, h * (1 - clamp(p.lid)));
    if (col.iris) return pen.at(lx, ly, 0, () => iris(c, 0, 0, Math.max(w, h) * 0.56), 1, Math.max(0.1, 1 - clamp(p.lid)));
    pen.box(lx - w / 2, ly - tall / 2, w, tall, w / 2, col.eye);
    pen.box(lx - w / 4, ly - tall / 2 + tall * 0.12, w / 2, tall * 0.4, w / 4, col.eyeHot);
  }
}
function antenna(c, x, y, lean, long = 32) {
  const { pen, col, sway } = c;
  pen.at(x, y, lean + sway * 0.9, () => {
    pen.line([[0, 0], [0, -long]], 5, col.shellLow, "butt");
    pen.disc(0, -long - 4, 8, col.accent);
    pen.disc(1.5, -long - 5, 4, col.joint);
  });
  pen.box(x - 9, y - 7, 18, 18, 6, col.frameLow);
}
function battery(c, x, y, w = 60, h = 30) {
  const { pen, col, t } = c,
    lit = 2 + Math.round(1 + Math.sin(t * 0.9));
  pen.box(x, y, w, h, 9, col.ink);
  for (let i = 0; i < 4; i++) pen.box(x + 7 + i * ((w - 11) / 4), y + 7, (w - 11) / 4 - 4, h - 14, 3, i < lit ? col.eye : col.frameLow);
}
function vents(c, x, y, w, n = 3) {
  for (let i = 0; i < n; i++) c.pen.box(x, y + i * 12, w, 5, 2.5, c.col.ink);
}
// Telescoping arms. Angles are measured from hanging straight down, opening outward.
function arms(c, left, right, long = 40, width = 13, always = false) {
  const { pen, col, p } = c,
    out = always ? 1 : clamp(p.arm);
  c.hands = [left, right].map((at, i) => {
    const side = i ? 1 : -1,
      a = i ? p.aR : p.aL,
      b = a + (i ? p.bR : p.bL),
      reach = long * out * (1 + p.long * (always ? 0.3 : 1)),
      elbow = [at[0] + side * Math.sin(a) * reach, at[1] + Math.cos(a) * reach],
      hand = [elbow[0] + side * Math.sin(b) * reach, elbow[1] + Math.cos(b) * reach];
    if (out > 0.04) {
      pen.tube(at, elbow, width, col.frame, col.frameLow);
      pen.tube(elbow, hand, width, col.frame, col.frameLow);
      pen.disc(...elbow, width * 0.85, col.ink);
      pen.disc(...elbow, width * 0.5, col.joint);
      const tip = [hand[0] + side * Math.sin(b) * width * 0.9, hand[1] + Math.cos(b) * width * 0.9];
      pen.tube([hand[0] - side * Math.sin(b) * width * 0.6, hand[1] - Math.cos(b) * width * 0.6], tip, width * 1.45, col.accent, col.accentLow);
    }
    return hand;
  });
}
// Foot positions for walkers: planted, stepping with the gait, or lifted by a move.
function feet(c, spots, stride = 30) {
  const { p } = c;
  return spots.map(([x, y], i) => {
    const phase = p.phase + i * Math.PI + (i > 1 ? Math.PI : 0),
      lift = Math.max(0, Math.sin(phase)) * 20 * p.walk + (i % 2 ? p.fR : p.fL);
    return [x - Math.cos(phase) * stride * p.walk * c.stepDir, y - lift, lift];
  });
}
function shoe(c, [x, y], near) {
  const { pen, col } = c;
  pen.slab(x - 45, y - 3, 68, 22, 10, col.accent, col.accentLow, 7);
  pen.slab(x - 34, y - 14, 54, 27, 12, near ? col.shell : col.frame, near ? col.shellLow : col.frameLow, 7);
}
function birdLeg(c, hip, foot, near) {
  const { pen, col } = c,
    bend = knee(hip, foot, 77, 75, -1),
    mid = [bend[0] + (foot[0] - bend[0]) * 0.32, bend[1] + (foot[1] - bend[1]) * 0.32];
  pen.line([bend, foot], 16, col.ink, "butt");
  pen.line([bend, foot], 10, col.joint, "butt");
  shoe(c, foot, near);
  pen.tube(mid, foot, 27, near ? col.shell : col.frame, near ? col.shellLow : col.frameLow);
  pen.disc(...foot, 13, col.ink);
  pen.disc(...foot, 7, col.frame);
  if (near) pen.tube(hip, bend, 29, col.frame, col.frameLow);
  else pen.line([hip, bend], 29, col.frameLow);
  pen.disc(...bend, 18, col.ink);
  pen.disc(...bend, 12.5, near ? col.accent : col.accentLow);
  pen.disc(bend[0] + 1, bend[1] - 1, 5.5, col.joint);
}

function scout(c) {
  const { pen, col, p } = c,
    drop = p.crouch * CROUCH,
    body = (draw) => pen.at(0, -165 + drop, p.rot, draw),
    [far, near] = feet(c, [[-55, -27], [54, -19]]),
    turn = Math.sin(p.rot),
    hip = (x, y) => [x - y * turn, -165 + drop + y + x * turn];
  c.back(20, -205 + drop, 120);
  birdLeg(c, hip(-31, 38), far, false);
  body(() => pen.box(-46, 28, 96, 24, 8, col.frameLow));
  if (p.arm > 0.04) body(() => arms(c, [-52, 4], [66, 4]));
  c.handBase = [0, -165 + drop, p.rot];
  body(() => {
    pen.slab(30, -46, 45, 78, 13, col.accent, col.accentLow, 6);
    vents(c, 45, -29, 21);
    pen.slab(-63, -40, 101, 74, 22, col.shell, col.shellLow, 10);
    battery(c, -49, -22, 61, 30);
  });
  birdLeg(c, hip(45, 26), near, true);
  pen.hub(...hip(45, 26), 25, col.frame, col.joint, col);
  c.neck(-14, -182 + drop, 88);
  pen.at(-12 + p.hx - 38 * turn, -200 + drop + p.hy, p.rot * 0.5 + p.head, () => {
    antenna(c, -96, -112, -0.42);
    antenna(c, 51, -118, 0.08);
    pen.slab(-126, -116, 232, 124, 38, col.shell, col.shellLow, 15);
    pen.slab(-83, -122, 88, 15, 7, col.accent, col.accentLow, 3);
    pen.box(-128, -102, 188, 98, 32, col.frameLow);
    pen.box(-125, -104, 184, 90, 30, col.ink);
    eye(c, -82, -57, 35);
    eye(c, 11, -62, 42);
    pen.box(-44, -66, 14, 10, 5, col.accent);
    pen.slab(62, -110, 44, 86, 15, col.accent, col.accentLow, 9);
    pen.box(73, -87, 22, 42, 9, col.ink);
    pen.box(79, -78, 10, 24, 3, col.joint);
    c.wear({ top: [-28, -119, 104, 228, 18], eyes: [[-82, -57, 35], [11, -62, 42]], ears: [-134, 86, -66] });
  });
}

function roller(c) {
  const { pen, col, p, roll } = c,
    drop = p.crouch * 22,
    R = 66;
  c.back(24, -205 + drop, 110);
  pen.disc(0, -R, R, col.shellLow);
  pen.at(0, -R, 0, () => {
    const { g } = pen;
    g.save();
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.clip();
    pen.disc(-5, -6, R, col.shell);
    g.rotate(roll / R);
    for (let i = 0; i < 3; i++) {
      g.rotate(TAU / 3);
      pen.disc(R * 0.72, 0, 27, col.accentLow);
      pen.disc(R * 0.72, 0, 21, col.accent);
      pen.disc(R * 0.72, 0, 8, col.joint);
    }
    pen.hub(0, 0, 20, col.frame, col.joint, col);
    g.restore();
  });
  pen.at(0, -128 + drop, p.rot, () => {
    if (p.arm > 0.04) arms(c, [-60, -26], [60, -26]);
    pen.slab(-70, -6, 140, 24, 12, col.frame, col.frameLow, 8);
    pen.slab(-58, -58, 116, 58, 24, col.accent, col.accentLow, 9);
    battery(c, -31, -44, 62, 28);
    c.neck(0, -60, 84);
    pen.at(p.hx, -58 + p.hy, p.head, () => {
      antenna(c, 38, -106, 0.35, 40);
      pen.shape("M-92 0V-26A92 88 0 0 1 92 -26V0A14 14 0 0 1 78 12H-78A14 14 0 0 1 -92 0Z", col.shellLow);
      pen.shape("M-92 -4V-26A92 88 0 0 1 92 -26V-4A10 10 0 0 1 82 2H-82A10 10 0 0 1 -92 -4Z", col.shell);
      pen.shape("M-60 -92A92 88 0 0 1 60 -92L50 -80A76 74 0 0 0 -50 -80Z", col.accent);
      eye(c, -22, -44, 40);
      pen.disc(46, -34, 13, col.ink);
      pen.disc(46 + p.lookX * 3, -34 + p.lookY * 3, 6, col.eye);
      c.wear({ top: [0, -112, 96, 172], eyes: [[-22, -44, 40], [46, -34, 14]], ears: [-92, 92, -26] });
    });
  });
  c.handBase = [0, -128 + drop, p.rot];
}

function skimmer(c) {
  const { pen, col, p, t } = c,
    bob = Math.sin(t * 2.3) * 7 - 34 + p.crouch * 34,
    glow = 0.75 + 0.25 * Math.sin(t * 21);
  c.back(26, -190 + bob, 104);
  for (const x of [-54, 54])
    pen.at(x, -62 + bob, p.rot, () => {
      pen.fade(0.35, () => pen.shape("M-22 0Q0 " + 74 * glow + " 22 0Z", col.eye));
      pen.shape("M-12 0Q0 " + 46 * glow + " 12 0Z", col.eyeHot);
      pen.slab(-25, -22, 50, 26, 9, col.frame, col.frameLow, 8);
    });
  pen.at(0, -112 + bob, p.rot + c.lean * 0.5, () => {
    if (p.arm > 0.04) arms(c, [-84, -8], [84, -8], 36);
    pen.shape("M-116 0Q-108 -36 0 -38Q108 -36 116 0Q96 42 0 44Q-96 42 -116 0Z", col.accentLow);
    pen.shape("M-116 0Q-108 -36 0 -38Q108 -36 116 0Q90 28 0 30Q-90 28 -116 0Z", col.accent);
    for (let i = -2; i <= 2; i++) pen.disc(i * 40, 11 - Math.abs(i) * 4, 7, i === Math.round(t * 3) % 5 - 2 ? col.eyeHot : col.ink);
    pen.slab(-72, -58, 144, 34, 15, col.shell, col.shellLow, 9);
    c.neck(0, -52, 100);
    pen.at(p.hx * 0.6, -56 + p.hy, p.head * 0.8, () => {
      pen.shape("M-66 4V-46A66 66 0 0 1 66 -46V4Z", col.ink);
      pen.fade(0.2, () => pen.shape("M-66 4V-46A66 66 0 0 1 66 -46V4Z", col.eye));
      eye(c, -28, -36, 24);
      eye(c, 26, -38, 28);
      pen.fade(0.4, () => pen.line([[-46, -66], [-30, -88], [-8, -98]], 7, "#ffffff"));
      pen.box(-15, -124, 30, 15, 7, col.accent);
      antenna(c, 0, -120, 0, 24);
      c.wear({ top: [0, -112, 92, 116], eyes: [[-28, -36, 24], [26, -38, 28]], ears: [-68, 68, -40] });
    });
  });
  c.handBase = [0, -112 + bob, p.rot + c.lean * 0.5];
}

function treads(c) {
  const { pen, col, p, roll } = c,
    drop = p.crouch * 46,
    belt = 250;
  c.back(34, -190 + drop, 120);
  for (const [dx, dy, low] of [[16, -9, true], [0, 0, false]])
    pen.at(dx, dy, 0, () => {
      pen.box(-112, -66, 224, 66, 33, low ? "#12151d" : col.ink);
      if (low) return;
      for (let i = 0; i < 9; i++) {
        const at = ((((i * belt) / 9 + roll) % belt) + belt) % belt;
        if (at < 178) {
          pen.box(-89 + at - 5, -69, 10, 7, 2, col.frameLow);
          pen.box(89 - at - 5, -4, 10, 7, 2, col.frameLow);
        }
      }
      pen.box(-98, -54, 196, 42, 21, col.frameLow);
      for (const x of [-72, -24, 24, 72])
        pen.at(x, -33, roll / 18, () => {
          pen.disc(0, 0, 20, col.accentLow);
          pen.disc(0, 0, 15, col.accent);
          for (let i = 0; i < 3; i++) pen.disc(Math.cos((i * TAU) / 3) * 8, Math.sin((i * TAU) / 3) * 8, 3, col.ink);
        });
    });
  pen.at(4, -66, p.rot, () => {
    pen.tube([0, 0], [0, -150 + drop], 20, col.frame, col.frameLow);
    if (p.arm > 0.04) arms(c, [-62, -52 + drop * 0.3], [62, -52 + drop * 0.3]);
    pen.slab(-72, -84 + drop * 0.3, 144, 84 - drop * 0.3, 18, col.shell, col.shellLow, 11);
    pen.slab(-72, -84 + drop * 0.3, 144, 18, 9, col.accent, col.accentLow, 5);
    battery(c, -52, -54 + drop * 0.3, 62, 30);
    vents(c, 28, -52 + drop * 0.3, 28);
    c.handBase = [4, -66, p.rot];
    c.neck(0, -96 + drop, 62);
    pen.at(p.hx - 8, -128 + drop + p.hy, p.head, () => {
      antenna(c, 66, -76, 0.25, 44);
      pen.slab(-96, -80, 184, 88, 30, col.shell, col.shellLow, 13);
      pen.box(-100, -64, 162, 52, 24, col.ink);
      bar(c, -58, -38, 20, 32);
      bar(c, 10, -38, 20, 32);
      pen.slab(64, -68, 32, 56, 12, col.accent, col.accentLow, 8);
      pen.shape("M-92 -76H40L30 -94H-74Z", col.accent);
      c.wear({ top: [-20, -92, 96, 180, 16], eyes: [[-58, -38, 26], [10, -38, 26]], ears: [-98, 84, -40] });
    });
  });
}

function strider(c) {
  const { pen, col, p, t } = c,
    drop = p.crouch * 56,
    top = -172 + drop + Math.sin(t * 1.7) * 2,
    spots = feet(c, [[-128, 0], [-66, -8], [128, 0], [66, -8]], 24),
    leg = (i, near) => {
      const side = i < 2 ? -1 : 1,
        hip = [side * (near ? 88 : 52), top + (near ? 34 : 22)],
        foot = spots[i],
        joint = [-1, 1].map((way) => knee(hip, foot, near ? 78 : 92, 132, way)).sort((a, b) => a[1] - b[1])[0];
      pen.tube(joint, foot, near ? 15 : 12, near ? col.shell : col.frame, near ? col.shellLow : col.frameLow);
      pen.poly([[foot[0] - 12, foot[1] - 14], [foot[0] + 12, foot[1] - 14], [foot[0], foot[1] + 3]], near ? col.accent : col.accentLow);
      pen.tube(hip, joint, near ? 21 : 16, col.frame, col.frameLow);
      pen.disc(...joint, near ? 14 : 11, col.ink);
      pen.disc(...joint, near ? 9 : 7, near ? col.accent : col.accentLow);
    };
  leg(1, false);
  leg(3, false);
  c.back(30, top - 44, 110);
  pen.at(0, top, p.rot, () => {
    if (p.arm > 0.04) arms(c, [-60, 22], [60, 22], 34, 11);
    c.handBase = [0, top, p.rot];
    pen.box(-40, 34, 80, 28, 14, col.frameLow);
    pen.at(p.hx * 0.5, p.hy * 0.7, p.head * 0.8, () => {
      antenna(c, -50, -62, -0.5, 26);
      antenna(c, 50, -62, 0.5, 26);
      pen.disc(0, 0, 100, col.shellLow, 72);
      pen.disc(0, -5, 99, col.shell, 66);
      pen.shape("M-72 -48Q0 -96 72 -48L58 -36Q0 -74 -58 -36Z", col.accent);
      pen.box(-88, -30, 158, 60, 30, col.ink);
      eye(c, -46, 0, 32);
      eye(c, 16, -5, 23);
      eye(c, 50, 10, 13);
      c.neck(0, 52, 84);
      c.wear({ top: [0, -72, 96, 160], eyes: [[-46, 0, 32], [16, -5, 23]], ears: [-98, 98, -4] });
    });
  });
  leg(0, true);
  leg(2, true);
}

function lynx(c) {
  const { pen, col, p, t, sway } = c,
    drop = p.crouch * 48,
    y = -128 + drop,
    paws = feet(c, [[-50, -8], [-24, -14], [84, -8], [58, -14]], 26),
    leg = (i, near) => {
      const hind = i > 1,
        hip = [hind ? 72 - (near ? 0 : 14) : -44 + (near ? 0 : 16), y + 14 + (hind ? -1 : 1) * p.rot * 60],
        bend = knee(hip, paws[i], 62, 66, hind ? -1 : 1);
      pen.tube(bend, paws[i], 19, near ? col.shell : col.frame, near ? col.shellLow : col.frameLow);
      pen.slab(paws[i][0] - 28, paws[i][1] - 9, 44, 18, 9, near ? col.accent : col.accentLow, col.accentLow, 5);
      pen.tube(hip, bend, 27, near ? col.frame : col.frameLow, col.frameLow);
      pen.disc(...bend, 11, col.ink);
      pen.disc(...bend, 7, near ? col.accent : col.accentLow);
    };
  // Tail
  let x0 = 98,
    y0 = y - 10,
    a = 0.1;
  const tail = [[x0, y0]];
  for (let i = 0; i < 9; i++) {
    a += (i < 5 ? 0.36 : -0.34) + Math.sin(t * (2.2 + p.happy * 5) - i * 0.6) * 0.1 - sway * 0.3;
    x0 += Math.cos(a) * 15;
    y0 -= Math.sin(a) * 15;
    tail.push([x0, y0]);
  }
  pen.line(tail, 15, col.frameLow);
  pen.line(tail, 8, col.frame);
  pen.disc(...tail.at(-1), 13, col.accent);
  leg(1, false);
  leg(3, false);
  if (p.arm > 0.04) pen.at(-20, y, 0, () => arms(c, [-34, -8], [34, -8], 32, 11));
  c.handBase = [-20, y, 0];
  pen.at(16, y, p.rot, () => {
    pen.slab(-88, -44, 180, 78, 36, col.shell, col.shellLow, 13);
    pen.shape("M-26 -44H56L44 -24H-14Z", col.accent);
    battery(c, 6, -14, 56, 26);
  });
  c.back(-30, y - 40, 92);
  leg(2, true);
  leg(0, true);
  c.neck(-62, y - 38, 72);
  pen.at(-66 + p.hx, y - 44 + p.hy - p.rot * 40, p.head, () => {
    for (const s of [-1, 1])
      pen.at(s * 46 - 4, -92, s * 0.22 + sway * 0.4 * s + (p.lid > 0.6 ? s * 0.3 : 0), () => {
        pen.shape("M-24 12L" + s * 4 + " -50L24 12Z", s < 0 ? col.accent : col.accentLow);
        pen.shape("M-12 10L" + s * 3 + " -28L12 10Z", col.ink);
      });
    pen.slab(-80, -96, 152, 100, 42, col.shell, col.shellLow, 14);
    pen.box(-76, -78, 130, 52, 25, col.ink);
    eye(c, -44, -52, 24);
    eye(c, 18, -53, 26);
    pen.shape("M-24 -20L-2 -20L-13 -8Z", col.accent);
    for (const s of [-1, 1]) for (const k of [0, 1]) pen.line([[-13 + s * 38, -14 + k * 8], [-13 + s * 72, -18 + k * 14]], 2.5, col.frame);
    c.wear({ top: [-4, -96, 70, 150], eyes: [[-44, -52, 24], [18, -53, 26]], ears: [-80, 70, -50] });
  });
}

function titan(c) {
  const { pen, col, p, t } = c,
    drop = p.crouch * 48,
    y = -190 + drop,
    [far, near] = feet(c, [[-54, -10], [54, -4]], 28),
    leg = (hip, foot, front) => {
      const bend = knee(hip, [foot[0], foot[1] - 18], 58, 54, 1);
      pen.tube(hip, bend, 38, front ? col.frame : col.frameLow, col.frameLow);
      pen.tube(bend, [foot[0], foot[1] - 24], 42, front ? col.shell : col.frame, front ? col.shellLow : col.frameLow);
      pen.disc(...bend, 19, col.ink);
      pen.disc(...bend, 13, front ? col.accent : col.accentLow);
      pen.slab(foot[0] - 44, foot[1] - 20, 82, 26, 11, front ? col.accent : col.accentLow, col.accentLow, 9);
    };
  c.back(10, y - 62, 160);
  leg([-34, y + 66], far, false);
  leg([36, y + 66], near, true);
  pen.at(0, y, p.rot, () => {
    pen.box(-52, 34, 104, 42, 16, col.frameLow);
    c.handBase = [0, y, p.rot];
    // Fists hang by the hips until a move needs them.
    const { aL, aR } = p;
    p.aL = aL + 0.28;
    p.aR = aR + 0.28;
    arms(c, [-104, -44], [104, -44], 54, 26, true);
    p.aL = aL;
    p.aR = aR;
    pen.shape("M-96 -66Q-104 -78 -88 -80H88Q104 -78 96 -66L66 40Q62 50 50 50H-50Q-62 50 -66 40Z", col.shellLow);
    pen.shape("M-96 -68Q-104 -78 -88 -80H88Q104 -78 96 -68L64 28Q60 36 50 36H-50Q-60 36 -64 28Z", col.shell);
    pen.shape("M-60 -80H60L30 -44H-30Z", col.accent);
    pen.disc(0, -12, 25, col.ink);
    pen.disc(0, -12, 17 + Math.sin(t * 3) * 1.5, col.eye);
    pen.disc(0, -12, 9, col.eyeHot);
    for (const s of [-1, 1]) {
      pen.disc(s * 106, -58, 41, col.accentLow);
      pen.disc(s * 106 - 3, -63, 38, col.accent);
      pen.disc(s * 106, -58, 13, col.ink);
      pen.disc(s * 106, -58, 7, col.joint);
    }
    c.neck(0, -80, 84);
    pen.at(p.hx * 0.6, -78 + p.hy, p.head * 0.8, () => {
      antenna(c, 30, -72, 0.4, 24);
      pen.slab(-50, -76, 100, 80, 26, col.shell, col.shellLow, 10);
      pen.box(-54, -52, 96, 30, 14, col.ink);
      bar(c, -28, -37, 26, 13);
      bar(c, 16, -37, 26, 13);
      pen.slab(-14, -90, 28, 30, 9, col.accent, col.accentLow, 5);
      c.wear({ top: [0, -80, 74, 104], eyes: [[-28, -37, 18], [16, -37, 18]], ears: [-52, 52, -36] });
    });
  });
}

function wyvern(c) {
  const { pen, col, p, t, sway } = c,
    drop = p.crouch * 44,
    y = -136 + drop,
    air = clamp((c.height || 0) / 60),
    flap = Math.sin(t * (2 + air * 12)) * (0.13 + air * 0.4) + p.arm * 0.35,
    [far, near] = feet(c, [[-22, -8], [40, -4]], 24),
    wing = (x, low) =>
      pen.at(x, y - 44, (low ? 0.1 : 0) - flap + p.rot, () => {
        const skin = low ? col.accentLow : col.accent;
        pen.shape("M0 0L58 -92L150 -118Q132 -84 142 -58Q116 -58 112 -30Q86 -34 76 -6Q50 -18 26 16Z", skin);
        pen.line([[0, 0], [58, -92], [150, -118]], 11, low ? col.frameLow : col.frame);
        pen.line([[58, -92], [112, -30]], 6, low ? col.frameLow : col.frame);
        pen.line([[58, -92], [76, -6]], 6, low ? col.frameLow : col.frame);
        pen.disc(58, -92, 10, col.ink);
        pen.disc(58, -92, 6, col.joint);
      }),
    leg = (hip, foot, front) => {
      const bend = knee(hip, foot, 52, 58, -1);
      pen.tube(bend, foot, 17, front ? col.shell : col.frame, front ? col.shellLow : col.frameLow);
      for (const k of [-24, -10, 4]) pen.poly([[foot[0] + k, foot[1] - 8], [foot[0] + k + 12, foot[1] - 6], [foot[0] + k - 5, foot[1] + 8]], front ? col.joint : col.frameLow);
      pen.tube(hip, bend, 32, front ? col.frame : col.frameLow, col.frameLow);
    };
  wing(38, true);
  const tail = [[42, y + 24]];
  for (let i = 1; i < 9; i++) tail.push([42 + i * 17, y + 24 + Math.sin(i * 0.55 + 0.4) * 34 - i * i * 0.4 + Math.sin(t * 1.9 - i * 0.55) * i * 1.9 - sway * i * 5]);
  tail.forEach(([x, z], i) => i && pen.tube(tail[i - 1], [x, z], 34 - i * 3, col.shell, col.shellLow));
  const tip = tail.at(-1);
  pen.poly([[tip[0] - 8, tip[1] - 17], [tip[0] + 34, tip[1] - 4], [tip[0] - 6, tip[1] + 14]], col.accent);
  leg([-14, y + 34], far, false);
  c.back(26, y - 50, 92);
  pen.at(4, y, p.rot, () => {
    pen.slab(-54, -66, 108, 122, 48, col.shell, col.shellLow, 12);
    for (let i = 0; i < 4; i++) pen.box(-50, -34 + i * 21, 48 - i * 3, 15, 7, col.accent);
    pen.disc(24, -20, 14, col.ink);
    pen.disc(24, -20, 9, col.eye);
  });
  leg([34, y + 34], near, true);
  if (p.arm > 0.04) pen.at(0, y, 0, () => arms(c, [-40, -20], [44, -20], 30, 11));
  c.handBase = [0, y, 0];
  const head = [-44 + p.hx, y - 122 + p.hy];
  pen.tube([-8, y - 46], [-24 + p.hx * 0.5, y - 92], 40, col.frame, col.frameLow);
  c.neck(-20, y - 70, 58);
  pen.at(...head, p.head + p.rot * 0.4, () => {
    for (const s of [0, 1]) pen.at(38 + s * 22, -28 + s * 8, 0.75 + sway * 0.2, () => pen.shape("M-11 6Q-4 -34 14 -56Q16 -20 11 6Z", s ? col.joint : col.frame));
    pen.shape("M-104 8Q-108 -20 -76 -26L-30 -48Q34 -62 58 -24Q70 18 34 40Q-10 50 -60 40Q-100 34 -104 8Z", col.shellLow);
    pen.shape("M-104 4Q-108 -20 -76 -26L-30 -48Q34 -62 58 -24Q66 8 34 24Q-10 34 -60 28Q-100 24 -104 4Z", col.shell);
    pen.shape("M-96 -16L-30 -48Q0 -56 24 -50L10 -36Q-30 -30 -92 -10Z", col.accent);
    pen.line([[-98, 14], [-52, 19], [-14, 10]], 4, col.ink);
    pen.disc(-90, -6, 4, col.ink);
    eye(c, 4, -12, 26);
    c.wear({ top: [8, -52, 72, 84], eyes: [[4, -12, 26], [-44, -14, 14]], ears: [-6, 62, -8] });
  });
  wing(20, false);
}

const CHASSIS = { scout, roller, skimmer, treads, strider, lynx, titan, wyvern };

export { CHASSIS, CROUCH, eye };
