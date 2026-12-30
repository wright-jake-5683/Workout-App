import { TAU } from "./pen.js";

// Friends sit at their own feet, or float around y = 0. f = { t, vx, glee, dir }.
function dots(pen, x, y, gap, r, lid = 0) {
  for (const s of [-1, 1]) pen.disc(x + s * gap, y, r, "#1f2330", Math.max(1, r * (1 - lid)));
  if (lid < 0.5) for (const s of [-1, 1]) pen.disc(x + s * gap - r * 0.3, y - r * 0.35, r * 0.32, "#ffffff");
}
const blink = (t) => (t % 3.7 > 3.55 ? 1 : 0),
  // Leg swing that only shows while it moves.
  walk = (f, far) => Math.sin(f.t * 12) * Math.min(1, Math.abs(f.vx) / 40) * far;
const FRIENDS = {
  none: null,
  pip: {
    draw(pen, f, col) {
      pen.disc(0, -27, 27, col.shellLow);
      pen.disc(-2, -29, 25, col.shell);
      pen.at(0, -27, f.roll / 27, () => {
        pen.line([[-23, 0], [23, 0]], 9, col.accent, "butt");
        pen.disc(0, 0, 9, col.joint);
      });
      pen.box(-18, -72, 36, 27, 12, col.ink);
      pen.disc(-5 + f.dir * -3, -59, 8, col.eye, blink(f.t) ? 1 : 8);
      pen.line([[8, -72], [12, -88]], 4, col.shellLow);
      pen.disc(12, -90, 5, col.accent);
    },
  },
  snail: {
    draw(pen, f) {
      const s = Math.sin(f.t * 3) * 3;
      pen.shape(`M-44 0Q-50 -20 -36 -20L20 -14Q48 -10 ${52 + s} 0Z`, "#f0c9a0");
      pen.disc(10, -31, 28, "#7a5bd6");
      pen.ring(10, -31, 18, 7, "#b79bff", 0.4, 5.2);
      pen.ring(12, -30, 7, 6, "#b79bff", 2, 7);
      for (const x of [-42, -30]) {
        pen.line([[x, -16], [x - 4, -40 + s * 0.6]], 5, "#f0c9a0");
        pen.disc(x - 4, -43 + s * 0.6, 7, "#ffffff");
        pen.disc(x - 6, -43 + s * 0.6, 3.6, "#1f2330", blink(f.t) ? 0.6 : 3.6);
      }
    },
  },
  zip: {
    air: true,
    draw(pen, f, col) {
      for (const s of [-1, 1]) {
        pen.line([[0, -8], [s * 40, -20]], 7, col.frame);
        pen.fade(0.4, () => pen.disc(s * 40, -28, 25, "#dfe9ff", 4 + 2 * Math.sin(f.t * 50 + s)));
        pen.disc(s * 40, -24, 6, col.accent);
      }
      pen.slab(-27, -24, 54, 42, 19, col.accent, col.accentLow, 8);
      pen.disc(-4, -4, 15, col.ink);
      pen.disc(-6, -4, 9, col.eye, blink(f.t) ? 1 : 9);
      pen.disc(-8, -6, 3, "#ffffff");
    },
  },
  cloud: {
    air: true,
    draw(pen, f) {
      const puff = Math.sin(f.t * 2) * 2;
      for (const [x, y, r] of [[-26, 4, 20], [24, 5, 21], [-6, -9, 27 + puff], [14, -5, 21]]) pen.disc(x, y + 5, r, "#a9bdd8");
      for (const [x, y, r] of [[-26, 2, 19], [24, 3, 20], [-6, -11, 26 + puff], [14, -7, 20]]) pen.disc(x, y, r, "#eef4ff");
      dots(pen, -6, -5, 11, 4.5, blink(f.t));
      pen.ring(-6, 0, 5, 2.5, "#1f2330", 0.3, 2.8);
      pen.disc(-24, 3, 5, "#ffc2d1", 3);
      pen.disc(12, 3, 5, "#ffc2d1", 3);
      if (f.glee) for (let i = 0; i < 4; i++) pen.line([[-22 + i * 14, 30 + ((f.t * 70 + i * 9) % 26)], [-24 + i * 14, 37 + ((f.t * 70 + i * 9) % 26)]], 4, "#84c5ff");
    },
  },
  mochi: {
    draw(pen, f) {
      const tail = Math.sin(f.t * 3) * 12,
        step = Math.sin(f.t * 12) * Math.min(1, Math.abs(f.vx) / 40) * 8;
      pen.line([[24, -22], [44, -36], [42 + tail, -62]], 9, "#e09a4c");
      for (const x of [-18, 18]) pen.line([[x, -14], [x + (x < 0 ? step : -step), -4]], 11, "#f7b765");
      pen.slab(-30, -44, 60, 38, 18, "#f7b765", "#e09a4c", 7);
      pen.at(-16, -52, Math.sin(f.t * 1.3) * 0.08, () => {
        pen.poly([[-27, -14], [-22, -42], [-4, -24]], "#f7b765");
        pen.poly([[27, -14], [22, -42], [4, -24]], "#e09a4c");
        pen.slab(-30, -30, 60, 42, 20, "#f7b765", "#e09a4c", 6);
        dots(pen, -3, -9, 12, 5.5, blink(f.t));
        pen.disc(-3, -1, 3.4, "#ff7f9b");
        for (const s of [-1, 1]) pen.line([[-3 + s * 18, 1], [-3 + s * 34, s * 1 - 2]], 2, "#fff3df");
      });
      for (const x of [2, 13]) pen.line([[x, -42], [x + 1, -32]], 5, "#d98a35");
    },
  },
  luma: {
    air: true,
    draw(pen, f) {
      const pulse = Math.sin(f.t * 2.4),
        k = 1 + pulse * 0.07;
      pen.fade(0.18, () => pen.disc(0, -6, 48 + pulse * 5, "#ff9df0"));
      for (let i = -2; i <= 2; i++) pen.line([0, 1, 2, 3].map((n) => [i * 10 + Math.sin(f.t * 3 + n * 0.9 + i) * 5, n * 14]), 5, i % 2 ? "#ffb8f3" : "#c6a3ff");
      pen.at(0, 2, 0, () => {
        pen.shape("M-32 0A32 36 0 0 1 32 0Q22 8 14 0Q7 8 0 0Q-7 8 -14 0Q-22 8 -32 0Z", "#e58cf0");
        pen.shape("M-24 -6A25 26 0 0 1 8 -28Q-12 -22 -16 -5Z", "#ffd0fa");
      }, k, 2 - k);
      dots(pen, -3, -9, 9, 4, blink(f.t));
    },
  },
  kes: {
    air: true,
    draw(pen, f) {
      const flap = Math.sin(f.t * 13) * (Math.sin(f.t * 0.9) > 0.45 ? 0.15 : 0.75);
      pen.at(8, -8, flap + 0.2, () => pen.shape("M0 4Q18 -44 72 -52Q58 -26 30 2Z", "#8a4a2b"));
      pen.shape("M20 0L70 6L66 16L22 14Z", "#6b7488");
      pen.line([[62, 6], [60, 15]], 7, "#1f2330", "butt");
      pen.shape("M-30 -8Q-14 -30 14 -16Q36 -4 28 12Q0 24 -20 12Z", "#f0dcc0");
      for (const [x, y] of [[-2, 4], [8, 8], [16, 3], [4, -3]]) pen.disc(x, y, 2.2, "#6b3a22");
      pen.disc(-28, -16, 16, "#7d889e");
      pen.shape("M-42 -14L-54 -8Q-50 -3 -40 -6Z", "#ffcf5c");
      pen.disc(-32, -18, 5, "#ffcf5c");
      pen.disc(-33, -18, 3.5, "#1f2330", blink(f.t) ? 0.5 : 3.5);
      pen.line([[-28, -8], [-26, 0]], 4, "#1f2330");
      pen.at(2, -8, -flap, () => {
        pen.shape("M-10 4Q12 -48 70 -66Q62 -34 40 -14Q24 2 4 12Z", "#c96f3b");
        pen.shape("M36 -48Q52 -60 70 -66Q62 -34 40 -14Z", "#2a2e3a");
      });
    },
  },
  ember: {
    air: true,
    draw(pen, f) {
      const w = Math.sin(f.t * 3) * 8,
        flap = Math.sin(f.t * 15) * 0.55;
      pen.line([[14, 4], [36, 14 + w * 0.5], [54, 2 - w], [68, 8 - w]], 11, "#d4432f");
      pen.poly([[64, -4 - w], [84, 6 - w], [66, 20 - w]], "#ffcf5c");
      for (const low of [true, false])
        pen.at(low ? 10 : 2, -10, (low ? 0.3 : -0.1) - flap, () => pen.shape("M0 4L20 -44L58 -46Q46 -34 48 -22Q32 -24 28 -8Q14 -10 0 4Z", low ? "#c98612" : "#ffb03d"));
      pen.slab(-20, -14, 42, 36, 17, "#ff6b4a", "#d4432f", 7);
      pen.shape("M-18 -4H-2V14Q-14 16 -18 6Z", "#ffd9a0");
      pen.poly([[-22, -40], [-12, -58], [-8, -38]], "#ffcf5c");
      pen.poly([[-38, -38], [-36, -56], [-24, -40]], "#ffcf5c");
      pen.slab(-50, -44, 48, 36, 16, "#ff6b4a", "#d4432f", 7);
      dots(pen, -28, -28, 9, 5, blink(f.t));
      const puff = f.t % 5;
      if (puff < 0.8) for (let i = 0; i < 4; i++) pen.fade(1 - puff / 0.8, () => pen.disc(-58 - puff * 40 * (0.6 + i * 0.25), -20 + Math.sin(i * 4) * 8 * puff, 9 - i * 1.4, i % 2 ? "#ffcf5c" : "#ff8a3c"));
    },
  },
  mouse: {
    draw(pen, f) {
      const step = walk(f, 5);
      pen.shape(`M26 -10Q56 -4 52 -${30 + Math.sin(f.t * 2) * 6}`, null, "#e8a9b4", 4);
      for (const x of [-12, 14]) pen.disc(x + (x < 0 ? step : -step), -4, 7, "#e8a9b4", 5);
      pen.shape("M-44 -14Q-20 -44 10 -38Q34 -32 30 -8Q0 0 -34 -8Z", "#9aa0ae");
      pen.shape("M-44 -14Q-20 -44 10 -38Q26 -34 28 -20Q-6 -12 -44 -14Z", "#b6bcc9");
      pen.disc(-2, -44, 14, "#9aa0ae");
      pen.disc(-2, -44, 9, "#f0b8c4");
      pen.disc(-20, -44, 13, "#b6bcc9");
      pen.disc(-20, -44, 8, "#f7c9d3");
      pen.disc(-45, -14, 4.5, "#ff8fa8");
      dots(pen, -28, -24, 6, 4, blink(f.t));
      for (const y of [-14, -9]) pen.line([[-34, y], [-20, y - 2]], 1.8, "#eef0f5");
    },
  },
  turtle: {
    draw(pen, f) {
      const step = walk(f, 6);
      pen.slab(-58, -36 + Math.sin(f.t * 1.4) * 2, 34, 27, 13, "#a4d07a", "#7dab55", 5);
      dots(pen, -46, -24, 6, 3.6, blink(f.t));
      for (const x of [-20, 22]) pen.slab(x - 9 + (x < 0 ? step : -step), -13, 21, 14, 6, "#a4d07a", "#7dab55", 4);
      pen.poly([[34, -10], [50, -6], [34, -4]], "#7dab55");
      pen.shape("M-36 -9Q-34 -58 2 -58Q38 -58 40 -9Z", "#3f7a5a");
      pen.shape("M-32 -14Q-30 -54 2 -54Q32 -54 36 -14Z", "#57a077");
      for (const [x, y, r] of [[2, -38, 10], [-18, -26, 7.5], [22, -26, 7.5]]) pen.disc(x, y, r, "#8fd0a0");
      pen.slab(-40, -16, 84, 10, 5, "#e8d49a", "#c4a860", 4);
    },
  },
  bee: {
    air: true,
    draw(pen, f) {
      const flap = Math.sin(f.t * 40) * 0.35;
      for (const [x, r] of [[2, -0.3], [18, 0.35]]) pen.at(x, -18, r + flap, () => pen.fade(0.6, () => pen.disc(0, -20, 12, "#dff1ff", 23)));
      pen.poly([[32, -6], [46, 0], [32, 7]], "#2a2e3a");
      pen.disc(2, 3, 35, "#c98f1f", 25);
      pen.disc(1, 0, 34, "#ffc93f", 23);
      for (const x of [6, 21]) pen.line([[x, -19 + (x > 10 ? 4 : 0)], [x + 2, 20 - (x > 10 ? 5 : 0)]], 8, "#2a2e3a", "butt");
      for (const x of [-20, -10]) {
        pen.line([[x, -18], [x - 5, -34]], 3, "#2a2e3a");
        pen.disc(x - 5, -36, 4, "#2a2e3a");
      }
      dots(pen, -16, -3, 7, 4.4, blink(f.t));
      pen.disc(-27, 6, 4, "#ff9d8a", 3);
    },
  },
  pebble: {
    draw(pen, f, col) {
      const step = walk(f, 4);
      for (const x of [-15, 15]) pen.slab(x - 11, -13 + (x < 0 ? Math.max(0, -step) : Math.max(0, step)) * -1, 22, 14, 6, "#7f8696", "#5e6473", 5);
      pen.at(0, -38, Math.sin(f.t * 1.5) * 0.04, () => {
        pen.shape("M-32 -4L-24 -32L4 -38L30 -24L34 6L20 28H-20L-34 14Z", "#6b7283");
        pen.shape("M-32 -4L-24 -32L4 -38L26 -26L22 12L-22 18L-34 10Z", "#9097a8");
        pen.shape("M-24 -32L4 -38L26 -26Q0 -20 -24 -32Z", "#6fae5a");
        pen.box(-20, -14, 10, 13 * (blink(f.t) ? 0.15 : 1), 4, col.eye);
        pen.box(0, -14, 10, 13 * (blink(f.t) ? 0.15 : 1), 4, col.eye);
        pen.line([[10, 6], [18, 14], [14, 22]], 3, "#5e6473");
      });
      for (const s of [-1, 1]) pen.disc(s * 42, -28 + Math.sin(f.t * 2 + s) * 3 - (f.glee ? 12 : 0), 10, "#7f8696");
    },
  },
  dog: {
    draw(pen, f) {
      const wag = Math.sin(f.t * (f.glee ? 16 : 7)) * 0.4,
        step = walk(f, 8);
      pen.at(30, -36, 0.6 + wag, () => pen.line([[0, 0], [0, -24]], 11, "#a8683c"));
      for (const x of [-18, 20]) pen.line([[x, -14], [x + (x < 0 ? step : -step), -4]], 12, "#f1dcc0");
      pen.slab(-30, -46, 66, 39, 19, "#c98a55", "#a8683c", 7);
      pen.slab(-34, -24, 26, 18, 8, "#f1dcc0", "#d9bf9c", 5);
      pen.at(-22, -58, Math.sin(f.t * 1.2) * 0.07, () => {
        pen.slab(-30, -26, 56, 44, 20, "#c98a55", "#a8683c", 6);
        pen.slab(-39, -4, 34, 23, 11, "#f7e8d2", "#d9bf9c", 5);
        pen.disc(-37, -1, 6, "#2a2326", 5);
        dots(pen, -11, -9, 10, 4.6, blink(f.t));
        pen.at(18, -22, 0.12 + wag * 0.2, () => pen.slab(-8, 0, 20, 36, 10, "#8a4f2c", "#6b3a1f", 5));
        if (f.glee) pen.slab(-27, 15, 11, 16, 5, "#ff8fa0", "#e0607a", 4);
      });
      pen.line([[-36, -38], [-8, -36]], 6, "#e2414f");
      pen.disc(-26, -32, 5, "#ffcf5c");
    },
  },
  bunny: {
    draw(pen, f) {
      const hop = Math.abs(Math.sin(f.t * 9)) * Math.min(1, Math.abs(f.vx) / 50) * 12;
      pen.at(0, -hop, 0, () => {
        pen.disc(30, -18, 11, "#ffffff");
        pen.disc(4, -22, 31, "#cbbfd0", 24);
        pen.disc(2, -24, 30, "#efe6f0", 23);
        pen.slab(4, -14, 34, 15, 7, "#efe6f0", "#cbbfd0", 4);
        pen.slab(-28, -11, 19, 12, 6, "#efe6f0", "#cbbfd0", 4);
        for (const [x, a] of [[-8, 0.22], [-22, -0.1]])
          pen.at(x, -58, a + Math.sin(f.t * 1.8 + x) * 0.07, () => {
            pen.disc(0, -22, 10, "#efe6f0", 28);
            pen.disc(0, -20, 5, "#ffb3cb", 20);
          });
        pen.disc(-18, -44, 23, "#cbbfd0", 21);
        pen.disc(-19, -46, 22, "#f8f1f9", 20);
        dots(pen, -24, -48, 8, 4.6, blink(f.t));
        pen.disc(-30, -40, 3.4, "#ff8fa8");
        pen.disc(-10, -38, 4.6, "#ffc9da", 3);
      });
    },
  },
  duck: {
    draw(pen, f) {
      const step = walk(f, 6),
        tilt = Math.sin(f.t * 7) * Math.min(1, Math.abs(f.vx) / 50) * 0.1;
      for (const x of [-4, 14]) pen.shape(`M${x + (x < 0 ? step : -step)} -10L${x - 14 + (x < 0 ? step : -step)} 0H${x + 8 + (x < 0 ? step : -step)}Z`, "#ff9a3c");
      pen.at(0, -8, tilt, () => {
        pen.shape("M-30 -18Q-26 8 10 6Q44 4 46 -30Q28 -20 6 -26Q-26 -32 -30 -18Z", "#e0a81f");
        pen.shape("M-30 -18Q-26 2 10 0Q40 -2 46 -30Q28 -20 6 -26Q-26 -32 -30 -18Z", "#ffd24a");
        pen.shape("M-6 -18Q14 -26 30 -14Q18 0 2 -4Z", "#f0b92e");
        pen.shape("M-42 -40L-62 -34Q-58 -26 -40 -28Z", "#ff9a3c");
        pen.disc(-24, -40, 21, "#e0a81f");
        pen.disc(-25, -42, 20, "#ffd24a");
        pen.line([[-22, -61], [-14, -70]], 5, "#ffd24a");
        dots(pen, -31, -45, 7, 4.4, blink(f.t));
      });
    },
  },
  hedgehog: {
    draw(pen, f) {
      const step = walk(f, 5);
      for (const x of [-16, 16]) pen.disc(x + (x < 0 ? step : -step), -4, 8, "#c99a72", 5);
      for (let i = 0; i < 11; i++) {
        const a = -2.75 + i * 0.29,
          long = 44 + (i % 2) * 6 + (f.glee ? 5 : 0);
        pen.poly([[8 + Math.cos(a - 0.17) * 28, -20 + Math.sin(a - 0.17) * 26], [8 + Math.cos(a) * long, -20 + Math.sin(a) * long * 0.95], [8 + Math.cos(a + 0.17) * 28, -20 + Math.sin(a + 0.17) * 26]], i % 2 ? "#5a4236" : "#7a5a48");
      }
      pen.shape("M-24 -20Q-18 -50 10 -50Q42 -46 40 -8Q8 0 -24 -8Z", "#6b4f40");
      pen.shape("M-50 -12Q-40 -40 -14 -38Q-4 -20 -10 -6Q-34 0 -50 -12Z", "#ecc9a0");
      pen.disc(-50, -14, 5, "#2a2326");
      dots(pen, -28, -23, 7, 4, blink(f.t));
      pen.disc(-20, -13, 4.5, "#f0a08a", 3);
    },
  },
  penguin: {
    draw(pen, f) {
      const waddle = Math.sin(f.t * 9) * Math.min(1, Math.abs(f.vx) / 50) * 0.13,
        flap = f.glee ? Math.sin(f.t * 18) * 0.5 + 0.7 : 0.15;
      for (const s of [-1, 1]) pen.disc(s * 12, -4, 11, "#ff9a3c", 5);
      pen.at(0, -4, waddle, () => {
        for (const s of [-1, 1]) pen.at(s * 24, -46, -s * flap, () => pen.disc(s * 4, 16, 7, "#232a3f", 20));
        pen.slab(-29, -72, 58, 72, 28, "#33405f", "#232a3f", 6);
        pen.slab(-24, -50, 40, 48, 19, "#ffffff", "#dce3ee", 5);
        pen.disc(-14, -50, 12, "#ffffff");
        pen.disc(5, -50, 12, "#ffffff");
        dots(pen, -6, -51, 9, 4.4, blink(f.t));
        pen.poly([[-14, -45], [2, -45], [-10, -36]], "#ff9a3c");
        pen.slab(-30, -34, 58, 10, 5, "#e2414f", "#b92c3a", 4);
        pen.slab(12, -32, 11, 24, 5, "#e2414f", "#b92c3a", 4);
      });
    },
  },
  ghost: {
    air: true,
    draw(pen, f) {
      const hem = (i) => Math.sin(f.t * 4 + i * 1.6) * 4;
      pen.fade(0.92, () => {
        pen.shape(`M-30 -10Q-30 -46 0 -46Q30 -46 30 -10V${28 + hem(0)}Q20 ${18 + hem(1)} 12 ${30 + hem(1)}Q2 ${18 + hem(2)} -6 ${30 + hem(2)}Q-14 ${18 + hem(3)} -30 ${28 + hem(3)}Z`, "#f4f6ff");
        pen.shape(`M14 -40Q30 -32 30 -10V${28 + hem(0)}Q22 ${20 + hem(1)} 16 ${26 + hem(1)}Q20 -10 14 -40Z`, "#cdd6f5");
      });
      dots(pen, -7, -18, 10, 5.4, blink(f.t));
      if (f.glee) pen.disc(-7, -3, 6, "#1f2330", 8);
      else pen.ring(-7, -8, 5, 2.6, "#1f2330", 0.3, 2.8);
      for (const x of [-22, 9]) pen.disc(x, -9, 5, "#ffc2d1", 3);
    },
  },
  fox: {
    draw(pen, f) {
      const step = walk(f, 9),
        w = Math.sin(f.t * 2.4) * 8;
      pen.shape(`M22 -26Q58 -16 66 ${-44 + w}Q74 ${-74 + w} 50 ${-78 + w}Q44 -48 18 -40Z`, "#d9602a");
      pen.shape(`M66 ${-46 + w}Q74 ${-74 + w} 50 ${-78 + w}Q48 ${-66 + w} 50 ${-56 + w}Z`, "#fff4e4");
      for (const x of [-20, 18]) pen.line([[x, -16], [x + (x < 0 ? step : -step), -4]], 10, "#6b4038");
      pen.slab(-32, -42, 62, 32, 16, "#ee7a3a", "#c4521f", 6);
      pen.at(-22, -54, Math.sin(f.t * 1.1) * 0.07, () => {
        for (const s of [-1, 1]) {
          pen.poly([[s * 25, -10], [s * 22, -46], [s * 3, -24]], s < 0 ? "#ee7a3a" : "#d9602a");
          pen.poly([[s * 20, -18], [s * 19, -36], [s * 9, -24]], "#3a2a2a");
        }
        pen.shape("M-30 -16Q0 -36 28 -16Q28 4 -4 20Q-30 6 -30 -16Z", "#ee7a3a");
        pen.shape("M-30 -10Q-14 -8 -5 8Q6 -8 28 -10Q24 6 -4 20Q-28 8 -30 -10Z", "#fff4e4");
        pen.disc(-5, 17, 4.5, "#2a2326");
        dots(pen, -3, -10, 13, 4.5, blink(f.t));
      });
    },
  },
  owl: {
    air: true,
    draw(pen, f) {
      const flap = Math.sin(f.t * 8) * 0.5;
      for (const s of [1, -1]) pen.at(s * 22, -10, s * -flap, () => {
        pen.shape("M0 -8Q36 -30 62 -14Q56 4 46 4Q44 16 32 14Q24 24 0 14Z", s > 0 ? "#6b4a38" : "#7d5743");
      }, s, 1);
      for (const x of [-9, 9]) pen.line([[x, 26], [x, 34]], 6, "#ffb03d");
      pen.slab(-29, -38, 58, 68, 27, "#96694f", "#6b4a38", 7);
      pen.shape("M-18 0Q0 -8 18 0Q18 24 0 26Q-18 24 -18 0Z", "#ecd6b4");
      for (const [x, y] of [[-8, 6], [6, 6], [-1, 14]]) pen.line([[x - 3, y], [x, y + 4], [x + 3, y]], 2.6, "#96694f");
      for (const s of [-1, 1]) {
        pen.poly([[s * 28, -26], [s * 25, -50], [s * 8, -36]], "#7d5743");
        pen.disc(s * 13, -19, 15, "#ecd6b4");
        pen.disc(s * 13 - 1, -19, 10, "#ffb03d");
        pen.disc(s * 13 - 2, -19, 6, "#1f2330", blink(f.t) ? 0.8 : 6);
      }
      pen.poly([[-6, -13], [6, -13], [0, -1]], "#ff9a3c");
    },
  },
  planet: {
    air: true,
    draw(pen, f) {
      const { g } = pen,
        half = (from, to, color, width) => {
          g.beginPath();
          g.ellipse(0, -4, 52, 13, -0.24, from, to);
          g.lineWidth = width;
          g.strokeStyle = color;
          g.stroke();
        },
        a = f.t * 1.6;
      half(Math.PI, TAU, "#c98f3a", 8);
      pen.disc(0, -4, 31, "#4a55b0");
      g.save();
      g.beginPath();
      g.arc(-2, -6, 29, 0, TAU);
      g.clip();
      pen.disc(-2, -6, 29, "#7f8bff");
      for (const [y, h] of [[-24, 6], [-2, 5], [14, 7]]) pen.box(-40, y, 80, h, 3, "#9fa9ff");
      g.restore();
      dots(pen, -7, -12, 9, 4.6, blink(f.t));
      pen.ring(-7, -5, 4.5, 2.4, "#1f2330", 0.3, 2.8);
      half(0, Math.PI, "#ffd28a", 8);
      pen.disc(Math.cos(a) * 58, -4 + Math.sin(a) * 26, 6, "#ffe9c8");
    },
  },
  axolotl: {
    air: true,
    draw(pen, f) {
      const swim = Math.sin(f.t * 3) * 6;
      pen.shape(`M20 -12Q52 -20 78 ${-10 + swim}Q60 ${14 + swim * 0.6} 20 10Z`, "#ff9dbd");
      pen.shape(`M22 -4Q52 -8 78 ${-10 + swim}Q56 ${6 + swim * 0.5} 22 6Z`, "#ffc4d6");
      for (const x of [-4, 24]) pen.line([[x, 8], [x + 7, 20 + Math.sin(f.t * 5 + x) * 3]], 7, "#ff9dbd");
      pen.slab(-26, -17, 62, 32, 15, "#ffc4d6", "#ff9dbd", 6);
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const a = -0.75 + i * 0.5,
            q = Math.sin(f.t * 3.2 + i) * 0.09,
            root = [-26 + s * 25, -14 + i * 6],
            tip = [root[0] + s * Math.cos(a + q) * 27, root[1] + Math.sin(a + q) * 27];
          pen.line([root, tip], 6, "#e0507f");
          pen.disc(...tip, 5, "#ff7fa6");
        }
      pen.disc(-26, -6, 31, "#ff9dbd", 23);
      pen.disc(-27, -8, 30, "#ffd3e0", 22);
      dots(pen, -29, -10, 15, 4.4, blink(f.t));
      pen.ring(-29, -7, 7, 2.6, "#b03a62", 0.4, 2.7);
      for (const x of [-49, -10]) pen.disc(x, -1, 5, "#ff9dbd", 3);
    },
  },
  phoenix: {
    air: true,
    draw(pen, f) {
      const flap = Math.sin(f.t * 9) * 0.55,
        lick = (i) => Math.sin(f.t * 8 + i) * 5;
      for (const [i, color] of ["#ff4a1f", "#ff9a2e", "#ffe27a"].entries()) pen.shape(`M12 4Q${46 - i * 8} ${10 + i * 6} ${76 - i * 17} ${26 + i * 3 + lick(i)}Q${44 - i * 8} ${26 + i * 2} 8 16Z`, color);
      pen.at(8, -10, flap + 0.15, () => pen.shape("M0 4Q14 -48 66 -60Q60 -42 52 -34Q56 -26 40 -18Q36 -4 26 4Z", "#d93a1c"));
      pen.shape("M-28 -8Q-10 -32 16 -18Q34 -6 24 12Q0 24 -18 12Z", "#ff6a2a");
      pen.shape("M-24 2Q-8 -8 6 14Q-10 20 -18 12Z", "#ffd36a");
      pen.disc(-26, -20, 17, "#ff8a3c");
      for (let i = 0; i < 3; i++) pen.shape(`M${-30 + i * 7} -34Q${-32 + i * 9} ${-50 - i * 3 + lick(i)} ${-18 + i * 11} ${-56 + i * 5 + lick(i)}Q${-20 + i * 9} -40 ${-22 + i * 7} -32Z`, ["#ffe27a", "#ff9a2e", "#ff4a1f"][i]);
      pen.shape("M-41 -20L-56 -13Q-50 -8 -38 -11Z", "#ffe27a");
      dots(pen, -31, -22, 6, 4, blink(f.t));
      pen.at(2, -8, -flap, () => {
        pen.shape("M-10 4Q8 -50 62 -68Q58 -48 50 -42Q54 -30 38 -26Q40 -12 24 -8Q18 4 4 12Z", "#ff4a1f");
        pen.shape("M-4 2Q10 -34 44 -46Q42 -34 32 -28Q32 -16 18 -10Q12 2 4 8Z", "#ffb03d");
      });
    },
  },
  unicorn: {
    draw(pen, f) {
      const step = walk(f, 9),
        w = Math.sin(f.t * 2.2) * 6,
        mane = ["#ff8fc4", "#b58bff", "#6fc8ff"];
      mane.forEach((color, i) => pen.shape(`M28 ${-40 + i * 6}Q${58 - i * 3} ${-40 + i * 4} ${56 + w - i * 5} ${-8 + i * 2}`, null, color, 8));
      for (const x of [-20, -8, 16, 26]) {
        const at = x + (x === -20 || x === 16 ? step : -step);
        pen.line([[x, -20], [at, -6]], 10, x === -8 || x === 26 ? "#cfd0e4" : "#ffffff");
        pen.line([[at - 2, -3], [at + 3, -3]], 8, "#ffcf5c");
      }
      pen.slab(-30, -48, 64, 34, 17, "#ffffff", "#d9daea", 6);
      pen.line([[-22, -36], [-30, -58]], 20, "#ffffff");
      pen.at(-34, -66, Math.sin(f.t * 1.3) * 0.06, () => {
        pen.poly([[-6, -14], [-20, -48], [6, -18]], "#ffcf5c");
        pen.line([[-9, -26], [1, -24]], 3, "#fff3c8");
        pen.poly([[4, -14], [16, -32], [18, -10]], "#ffffff");
        pen.slab(-28, -18, 50, 34, 16, "#ffffff", "#d9daea", 6);
        pen.slab(-33, -4, 26, 20, 9, "#ffe1ea", "#f5bccd", 5);
        dots(pen, -4, -4, 8, 4.4, blink(f.t));
        mane.forEach((color, i) => pen.shape(`M${2 + i * 6} -20Q${24 + i * 5} -16 ${20 + i * 5} ${14 + i * 6 + w * 0.4}`, null, color, 8));
      });
      for (let i = 0; i < 3; i++) pen.fade(Math.max(0, Math.sin(f.t * 3 + i * 2.1)), () => pen.disc(48 + i * 9, -52 + i * 15, 3.4, "#fff3c8"));
    },
  },
};

export { FRIENDS };
