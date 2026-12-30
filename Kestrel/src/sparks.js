// Shapes for the burst when something is logged. Each fits a circle of about `size` and uses the current fill and stroke color.
const TAU = Math.PI * 2,
  FLOATY = ["bubble", "ember", "heart", "ghost", "moon", "ring", "butterfly", "feather", "note"],
  FLIPS = ["paper", "coin", "scale"];

const SHAPES = {
  streak: (g, s) => line(g, s * 0.8, [[0, -s * 1.6], [0, s * 1.6]]),
  paper: (g, s) => g.rect(-s, -s * 0.6, s * 2, s * 1.2),
  square: (g, s) => g.rect(-s, -s, s * 2, s * 2),
  petal: (g, s) => g.ellipse(0, 0, s * 1.3, s * 0.7, 0, 0, TAU),
  star: (g, s) => spikes(g, s, 4, 1.6, 0.45),
  nova: (g, s) => spikes(g, s, 4, 1.6, 0.45),
  triangle: (g, s) => poly(g, s, [[0, -1.5], [1.4, 1], [-1.4, 1]]),
  bolt: (g, s) => poly(g, s, [[0.5, -2], [-1, 0.3], [-0.1, 0.3], [-0.5, 2], [1, -0.4], [0.1, -0.4]]),
  gem: (g, s) => poly(g, s, [[-0.8, -1.1], [0.8, -1.1], [1.5, -0.2], [0, 1.6], [-1.5, -0.2]]),
  crown: (g, s) => poly(g, s, [[-1.4, 1], [-1.6, -0.9], [-0.7, 0], [0, -1.4], [0.7, 0], [1.6, -0.9], [1.4, 1]]),
  snow: (g, s) => {
    for (let i = 0; i < 3; i++) line(g, 1.5, [[Math.cos((i * TAU) / 6) * s * 1.5, Math.sin((i * TAU) / 6) * s * 1.5], [-Math.cos((i * TAU) / 6) * s * 1.5, -Math.sin((i * TAU) / 6) * s * 1.5]]);
  },
  ember: (g, s) => disc(g, 0, 0, s),
  coin: (g, s) => disc(g, 0, 0, s),
  bubble: (g, s) => ringOf(g, s, 1.5),
  ring: (g, s) => ringOf(g, s * 1.3, s * 0.35),
  donut: (g, s) => ringOf(g, s, s * 0.95),
  heart(g, s) {
    g.moveTo(0, s * 1.3);
    g.bezierCurveTo(-s * 2.4, -s * 0.3, -s * 1.1, -s * 1.8, 0, -s * 0.6);
    g.bezierCurveTo(s * 1.1, -s * 1.8, s * 2.4, -s * 0.3, 0, s * 1.3);
  },
  drop(g, s) {
    g.moveTo(0, -s * 1.7);
    g.bezierCurveTo(s * 1.6, s * 0.2, s * 1.1, s * 1.4, 0, s * 1.4);
    g.bezierCurveTo(-s * 1.1, s * 1.4, -s * 1.6, s * 0.2, 0, -s * 1.7);
  },
  flame(g, s) {
    g.moveTo(s * 0.2, -s * 1.8);
    g.bezierCurveTo(s * 0.4, -s * 0.8, s * 1.4, -s * 0.2, s * 1.1, s * 0.7);
    g.bezierCurveTo(s * 0.8, s * 1.6, -s * 0.8, s * 1.6, -s * 1.1, s * 0.6);
    g.bezierCurveTo(-s * 1.3, -s * 0.2, -s * 0.5, -s * 0.4, -s * 0.5, -s);
    g.bezierCurveTo(-s * 0.1, -s * 0.9, s * 0.3, -s * 1.2, s * 0.2, -s * 1.8);
  },
  clover(g, s) {
    for (let i = 0; i < 4; i++) disc(g, Math.cos((i * TAU) / 4 + 0.78) * s * 0.75, Math.sin((i * TAU) / 4 + 0.78) * s * 0.75, s * 0.72);
  },
  flower(g, s) {
    for (let i = 0; i < 5; i++) disc(g, Math.cos((i * TAU) / 5) * s * 0.85, Math.sin((i * TAU) / 5) * s * 0.85, s * 0.6);
  },
  paw(g, s) {
    g.ellipse(0, s * 0.5, s * 0.95, s * 0.75, 0, 0, TAU);
    for (const [x, y] of [[-1.1, -0.5], [-0.4, -1.1], [0.4, -1.1], [1.1, -0.5]]) disc(g, x * s, y * s, s * 0.38);
  },
  fish(g, s) {
    g.ellipse(-s * 0.3, 0, s * 1.2, s * 0.75, 0, 0, TAU);
    poly(g, s, [[0.7, 0], [1.8, -0.9], [1.8, 0.9]]);
  },
  note(g, s) {
    g.ellipse(-s * 0.5, s, s * 0.7, s * 0.5, -0.3, 0, TAU);
    g.rect(-s * 0.05, -s * 1.5, s * 0.3, s * 2.5);
    poly(g, s, [[0.2, -1.5], [1.2, -0.9], [1.1, -0.1], [0.2, -0.7]]);
  },
  feather(g, s) {
    g.moveTo(-s * 1.7, s * 1.1);
    g.quadraticCurveTo(-s * 1.1, -s * 1.1, s * 1.7, -s * 1.2);
    g.quadraticCurveTo(s * 1.1, s * 0.9, -s * 1.1, s * 0.6);
    g.closePath();
  },
  butterfly(g, s) {
    for (const x of [-1, 1]) {
      g.moveTo(0, 0);
      g.ellipse(x * s * 0.85, -s * 0.55, s * 0.85, s * 0.7, x * 0.5, 0, TAU);
      g.moveTo(0, 0);
      g.ellipse(x * s * 0.65, s * 0.7, s * 0.6, s * 0.55, 0, 0, TAU);
    }
  },
  moon(g, s) {
    g.arc(0, 0, s * 1.4, 0.7, TAU - 0.7);
    g.quadraticCurveTo(-s * 0.5, 0, Math.cos(0.7) * s * 1.4, Math.sin(0.7) * s * 1.4);
  },
  gear(g, s) {
    for (let i = 0; i < 28; i++) {
      const r = s * (Math.floor(i / 2) % 2 ? 0.95 : 1.4),
        a = ((i + 0.5) * TAU) / 28;
      g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.moveTo(s * 0.45, 0);
    g.arc(0, 0, s * 0.45, 0, TAU, true);
  },
  ghost(g, s) {
    g.moveTo(-s * 1.1, s * 1.4);
    g.lineTo(-s * 1.1, -s * 0.3);
    g.arc(0, -s * 0.3, s * 1.1, Math.PI, 0);
    g.lineTo(s * 1.1, s * 1.4);
    g.lineTo(s * 0.55, s * 0.9);
    g.lineTo(0, s * 1.4);
    g.lineTo(-s * 0.55, s * 0.9);
    g.closePath();
    for (const x of [-0.4, 0.4]) {
      g.moveTo(x * s + s * 0.22, -s * 0.3);
      g.arc(x * s, -s * 0.3, s * 0.22, 0, TAU, true);
    }
  },
  planet(g, s) {
    disc(g, 0, 0, s);
    g.fill();
    g.beginPath();
    g.ellipse(0, 0, s * 1.8, s * 0.5, -0.4, 0, TAU);
    g.lineWidth = Math.max(1, s * 0.3);
    g.stroke();
    return true;
  },
  scale(g, s) {
    g.moveTo(-s, -s);
    g.lineTo(s, -s);
    g.bezierCurveTo(s * 1.3, s * 0.6, s * 0.4, s * 1.2, 0, s * 1.6);
    g.bezierCurveTo(-s * 0.4, s * 1.2, -s * 1.3, s * 0.6, -s, -s);
  },
};
function poly(g, s, points) {
  points.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * s, y * s));
  g.closePath();
}
function spikes(g, s, n, out, into) {
  for (let i = 0; i < n * 2; i++) g[i ? "lineTo" : "moveTo"](Math.cos((i * TAU) / (n * 2)) * s * (i % 2 ? into : out), Math.sin((i * TAU) / (n * 2)) * s * (i % 2 ? into : out));
  g.closePath();
}
function disc(g, x, y, r) {
  g.moveTo(x + r, y);
  g.arc(x, y, r, 0, TAU);
}
// These two draw themselves, so there's nothing left to fill.
function line(g, width, points) {
  points.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y));
  g.lineWidth = width;
  g.lineCap = "round";
  g.stroke();
  g.beginPath();
}
function ringOf(g, r, width) {
  g.arc(0, 0, r, 0, TAU);
  g.lineWidth = width;
  g.stroke();
  g.beginPath();
}

function drawSpark(g, shape, size, color) {
  g.fillStyle = g.strokeStyle = color;
  g.beginPath();
  if (!SHAPES[shape](g, size)) g.fill();
}

export { SHAPES, FLOATY, FLIPS, drawSpark };
