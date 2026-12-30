// Flat-shaded drawing helpers shared by every droid part. Units are the droid's own: the ground is y = 0,
// up is negative, and the scout is about 330 tall.
const TAU = Math.PI * 2,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, k) => a + (b - a) * k,
  ease = (k) => ((k = clamp(k)), k * k * (3 - 2 * k)),
  hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  mix = (a, b, k) => {
    const [x, y] = [hexToRgb(a), hexToRgb(b)];
    return "#" + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, "0")).join("");
  };
function hueHex(h, s = 0.85, l = 0.62) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return "#" + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

// Fades through a list of colors and back to the first.
function drift(colors, t) {
  const at = t % colors.length,
    i = Math.floor(at);
  return mix(colors[i], colors[(i + 1) % colors.length], ease(at - i));
}

function palette(look, t = 0) {
  const { paint, lens } = look,
    accent = paint.prism ? hueHex((t * 0.06) % 1) : paint.cycle ? drift(paint.cycle, t * 0.35) : paint.accent,
    shell = paint.shell,
    frame = paint.frame || "#5f6f8c",
    eye = lens.prism ? hueHex((t * 0.09 + 0.5) % 1, 0.8, 0.68) : lens.cycle ? drift(lens.cycle, t * 0.5) : lens.color;
  return {
    accent,
    accentLow: mix(accent, "#5a1206", 0.32),
    shell,
    shellLow: mix(shell, "#4a4038", 0.3),
    frame,
    frameLow: mix(frame, "#1f2330", 0.38),
    ink: "#1f2330",
    joint: paint.joint || "#efbb60",
    eye,
    iris: lens.iris,
    eyeHot: mix(eye, "#ffffff", 0.45),
    eyeLow: mix(eye, "#0d1d22", 0.82),
  };
}

class Pen {
  constructor(g) {
    this.g = g;
  }
  box(x, y, w, h, r, fill) {
    const { g } = this;
    g.beginPath();
    g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
    g.fillStyle = fill;
    g.fill();
  }
  // A box with its underside in shade.
  slab(x, y, w, h, r, light, low, depth = 9) {
    this.box(x, y, w, h, r, low);
    this.box(x, y, w, h - depth, r, light);
  }
  disc(x, y, r, fill, ry = r) {
    const { g } = this;
    g.beginPath();
    g.ellipse(x, y, Math.max(0, r), Math.max(0, ry), 0, 0, TAU);
    g.fillStyle = fill;
    g.fill();
  }
  ring(x, y, r, width, color, from = 0, to = TAU) {
    const { g } = this;
    g.beginPath();
    g.arc(x, y, Math.max(0, r), from, to);
    g.lineWidth = width;
    g.lineCap = "round";
    g.strokeStyle = color;
    g.stroke();
  }
  line(points, width, color, cap = "round") {
    const { g } = this;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.lineWidth = width;
    g.lineCap = cap;
    g.lineJoin = "round";
    g.strokeStyle = color;
    g.stroke();
  }
  shape(d, fill, stroke, width = 4) {
    const { g } = this,
      path = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(path);
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.lineJoin = g.lineCap = "round";
      g.stroke(path);
    }
  }
  poly(points, fill) {
    const { g } = this;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  // A limb with the light coming from the upper left.
  tube(a, b, width, light, low) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      n = Math.hypot(dx, dy) || 1;
    let nx = -dy / n,
      ny = dx / n;
    if (nx + ny > 0) [nx, ny] = [-nx, -ny];
    const o = width * 0.15;
    this.line([a, b], width, low);
    this.line(
      [
        [a[0] + nx * o, a[1] + ny * o],
        [b[0] + nx * o, b[1] + ny * o],
      ],
      width * 0.68,
      light,
    );
  }
  hub(x, y, r, outer, inner, core) {
    this.disc(x, y, r, core.ink);
    this.disc(x, y, r * 0.76, outer);
    this.disc(x, y, r * 0.4, inner);
  }
  at(x, y, rot, draw, sx = 1, sy = 1) {
    const { g } = this;
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
    if (sx !== 1 || sy !== 1) g.scale(sx, sy);
    draw();
    g.restore();
  }
  fade(alpha, draw) {
    if (alpha <= 0.004) return;
    const { g } = this;
    g.save();
    g.globalAlpha *= Math.min(1, alpha);
    draw();
    g.restore();
  }
}

// Two-bone reach. `bend` picks which way the joint points.
function knee(hip, foot, upper, lower, bend) {
  let dx = foot[0] - hip[0],
    dy = foot[1] - hip[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(upper - lower) + 1, upper + lower - 0.5),
    along = (upper * upper - lower * lower + d * d) / (2 * d),
    out = Math.sqrt(Math.max(0, upper * upper - along * along)),
    n = Math.hypot(dx, dy) || 1;
  dx /= n;
  dy /= n;
  return [hip[0] + dx * along - dy * out * bend, hip[1] + dy * along + dx * out * bend];
}

export { TAU, clamp, lerp, ease, mix, hueHex, palette, Pen, knee };
