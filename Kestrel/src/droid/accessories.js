// Things to wear. Accessories hang off anchor points every chassis provides.
import { TAU, mix } from "./pen.js";

// A hat drawn for a head 96 wide, sitting on y = 0.
const hat = (draw) => ({ head: (c, w) => c.pen.at(0, 4, 0, () => draw(c), w / 96, w / 96) }),
  big = (eyes) => eyes.reduce((a, b) => (b[2] > a[2] ? b : a));
function band(pen, l, r, y, top, width, color) {
  const { g } = pen;
  g.beginPath();
  g.ellipse((l + r) / 2, y, (r - l) / 2 + 6, y - top + 16, 0, Math.PI, TAU);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}

// head(c, w, wide, shift): drawn at the top of the head, w = its width. face(c, eyes), ears(c, [left, right, y], top),
// neck(c, w), back(c, tall). low, wide and tall choose how the collection frames it.
const ACCESSORIES = {
  none: {},
  band: {
    head({ pen, sway }, w, wide, shift) {
      const l = shift - wide / 2 - 2;
      pen.line([[l + wide, 16], [l + wide + 22, 24 + sway * 50], [l + wide + 30, 44 + sway * 70]], 8, "#b92c48");
      pen.slab(l, 4, wide + 4, 23, 8, "#ff5470", "#b92c48", 6);
      pen.box(l, 11, wide + 4, 4, 2, "#ffffff");
    },
  },
  bowtie: {
    low: 1,
    neck({ pen }, w) {
      const s = w / 88;
      pen.at(0, 4, 0, () => {
        pen.shape("M0 0L-30 -17Q-36 0 -30 17Z", "#e8354a");
        pen.shape("M0 0L30 -17Q36 0 30 17Z", "#c22439");
        pen.box(-8, -9, 16, 18, 6, "#ff6b7c");
      }, s, s);
    },
  },
  flower: {
    head({ pen, t }, w) {
      pen.at(w * 0.3, 0, Math.sin(t * 1.6) * 0.12, () => {
        pen.line([[0, 4], [3, -18]], 5, "#5fae5a");
        for (let i = 0; i < 6; i++) pen.disc(3 + Math.cos((i * TAU) / 6) * 13, -28 + Math.sin((i * TAU) / 6) * 13, 10, i % 2 ? "#ffd1e4" : "#ff9cc4");
        pen.disc(3, -28, 9, "#ffcf5c");
      });
    },
  },
  cap: {
    head({ pen }, w) {
      const s = w / 96;
      pen.at(0, 6, -0.03, () => {
        pen.shape("M-46 0V-10A46 40 0 0 1 46 -10V0Z", "#3f7bea");
        pen.shape("M-6 -50A46 40 0 0 1 46 -10V0H14Q12 -30 -6 -50Z", "#2c5cbb");
        pen.shape("M-40 -8H-20Q-46 -14 -88 -2Q-94 6 -84 8H-30Z", "#2c5cbb");
        pen.disc(0, -50, 6, "#ffffff");
      }, s, s);
    },
  },
  beanie: {
    head({ pen, sway }, w) {
      const s = w / 96;
      pen.at(0, 8, 0, () => {
        pen.shape("M-48 -8A48 54 0 0 1 48 -8Z", "#4fae8f");
        for (const x of [-26, 0, 26]) pen.line([[x, -14], [x * 0.55, -50]], 5, "#3a8a70");
        pen.slab(-54, -18, 108, 22, 10, "#f5eee4", "#cfc4b5", 6);
        pen.disc(sway * 14, -66, 15, "#f5eee4");
      }, s, s);
    },
  },
  headphones: {
    ears({ pen, col }, [l, r, y], top) {
      band(pen, l, r, y, top, 13, "#2a2e3a");
      for (const x of [l, r]) {
        pen.slab(x - 15, y - 30, 30, 62, 14, "#8b6cff", "#5b41c4", 8);
        pen.disc(x, y - 1, 8, col.eye);
      }
    },
  },
  shades: {
    face({ pen }, eyes) {
      const { g } = pen;
      pen.line(eyes.map(([x, y]) => [x, y - 6]), 8, "#0c0e13");
      for (const [x, y, r] of eyes) {
        const k = r * 1.02;
        pen.box(x - k, y - k * 0.72, k * 2, k * 1.4, k * 0.45, "#0c0e13");
        g.save();
        g.beginPath();
        g.roundRect(x - k, y - k * 0.72, k * 2, k * 1.4, k * 0.45);
        g.clip();
        pen.fade(0.3, () => pen.line([[x - k * 0.7, y + k], [x + k * 0.4, y - k]], k * 0.35, "#8fd3ff"));
        g.restore();
      }
    },
  },
  party: {
    head({ pen, t, sway }, w) {
      pen.at(0, 4, 0.12 + sway * 0.3, () => {
        const h = w * 0.86;
        pen.poly([[-w * 0.29, 0], [w * 0.29, 0], [0, -h]], "#ff6fae");
        pen.line([[-w * 0.2, -h * 0.2], [w * 0.13, -h * 0.5]], 7, "#ffe27a", "butt");
        pen.line([[-w * 0.05, -h * 0.02], [w * 0.21, -h * 0.25]], 7, "#7fe3ff", "butt");
        for (let i = 0; i < 8; i++) pen.line([[0, -h], [Math.cos(i * 0.785 + t) * 14, -h + Math.sin(i * 0.785 + t) * 14]], 4, i % 2 ? "#ffe27a" : "#ffffff");
      });
    },
  },
  scarf: {
    low: 1,
    neck({ pen, t, lean, sway }, w) {
      const wind = Math.sin(t * 2.6) * 7 - lean * 90 - sway * 40;
      pen.line([[w * 0.32, 8], [w * 0.52 + wind * 0.4, 32], [w * 0.6 + wind, 62 + Math.sin(t * 2.6 + 1) * 4]], 19, "#c33b3b");
      pen.line([[w * 0.3, 8], [w * 0.36 + wind * 0.5, 38], [w * 0.38 + wind, 74]], 19, "#ef5350");
      pen.slab(-w * 0.56, -9, w * 1.12, 27, 13, "#ef5350", "#c33b3b", 8);
      for (const x of [-0.3, 0, 0.3]) pen.line([[w * x - 4, -4], [w * x + 4, 8]], 5, "#ffe1b8");
    },
  },
  cape: {
    wide: 1,
    back({ pen, t, lean, sway, height }, tall) {
      const blow = 34 + Math.sin(t * 2.1) * 8 + Math.abs(lean) * 130 + sway * 30,
        up = Math.min(60, (height || 0) * 0.5);
      pen.shape(`M-46 0H34Q${70 + blow * 0.6} ${tall * 0.45 - up * 0.4} ${62 + blow} ${tall - up}Q${30 + blow * 0.7} ${tall - 14 - up} ${10 + blow * 0.5} ${tall + 4 - up}Q${-14 + blow * 0.2} ${tall - 12 - up} -40 ${tall - up * 0.6}Z`, "#8f1f3d");
      pen.shape(`M-46 0H18Q${46 + blow * 0.6} ${tall * 0.45 - up * 0.4} ${34 + blow} ${tall - up}Q${10 + blow * 0.7} ${tall - 14 - up} ${-6 + blow * 0.5} ${tall - 2 - up}L-40 ${tall - up * 0.6}Z`, "#c92f55");
    },
    neck({ pen }, w) {
      pen.slab(-w * 0.52, -6, w * 1.04, 15, 7, "#e8b04a", "#a87a24", 5);
    },
  },
  wizard: {
    head({ pen, t, sway }, w) {
      const h = w * 1.05,
        tip = 24 + sway * 40;
      pen.shape(`M${-w * 0.4} 4Q${-w * 0.16} ${-h * 0.7} ${tip} ${-h}Q${w * 0.22} ${-h * 0.5} ${w * 0.4} 4Z`, "#5b3fb8");
      pen.disc(0, 4, w * 0.74, "#47309a", 11);
      pen.disc(0, 1, w * 0.72, "#6a4bd0", 9);
      pen.line([[-w * 0.37, -6], [w * 0.37, -6]], 9, "#efbb60", "butt");
      for (const [x, y, k] of [[-0.1, 0.35, 0], [0.12, 0.52, 2], [0, 0.72, 4]]) pen.fade(0.55 + 0.45 * Math.sin(t * 3 + k), () => pen.disc(w * x, -h * y, 5, "#ffe9a8"));
    },
  },
  crown: {
    head({ pen, t }, w) {
      const k = w * 0.4;
      pen.shape(`M${-k} 6L${-k * 1.15} ${-k}L${-k * 0.5} ${-k * 0.45}L0 ${-k * 1.25}L${k * 0.5} ${-k * 0.45}L${k * 1.15} ${-k}L${k} 6Z`, "#ffcf5c");
      pen.box(-k, -6, k * 2, 14, 5, "#d79a2b");
      [[-1.15, -1, "#5fd9f5"], [0, -1.25, "#ff5470"], [1.15, -1, "#5fd9f5"]].forEach(([x, y, color], i) => {
        pen.disc(k * x, k * y, 7, color);
        pen.fade(Math.max(0, Math.sin(t * 2.4 + i * 2)) ** 6, () => pen.disc(k * x, k * y, 11, "#ffffff"));
      });
      for (const x of [-0.55, 0, 0.55]) pen.disc(k * x, 1, 4, "#e8354a");
    },
  },
  halo: {
    head({ pen, t }, w) {
      const y = -34 + Math.sin(t * 1.8) * 5,
        { g } = pen;
      for (const [width, color, alpha] of [[17, "#ffe9a8", 0.25], [8, "#ffd24f", 1], [3, "#fff8dc", 1]]) {
        pen.fade(alpha, () => {
          g.beginPath();
          g.ellipse(0, y, w * 0.5, 13, 0, 0, TAU);
          g.lineWidth = width;
          g.strokeStyle = color;
          g.stroke();
        });
      }
    },
  },
  tie: {
    low: 1,
    neck({ pen, sway }, w) {
      pen.at(0, -2, 0, () => {
        pen.at(0, 8, sway * 0.4, () => {
          pen.shape("M-8 0H8L15 46L0 62L-15 46Z", "#3f63c8");
          pen.line([[-11, 24], [10, 14]], 6, "#8fb0ff", "butt");
          pen.line([[-13, 44], [13, 32]], 6, "#8fb0ff", "butt");
        });
        pen.shape("M-12 -8H12L8 10H-8Z", "#2c4796");
      }, w / 88, w / 88);
    },
  },
  bandana: {
    low: 1,
    neck({ pen, sway }, w) {
      pen.at(0, 0, sway * 0.15, () => {
        pen.shape("M-50 -8H50L4 46Q0 50 -4 46Z", "#c8202f");
        pen.slab(-54, -14, 108, 17, 8, "#e2414f", "#a51a28", 5);
        for (const [x, y] of [[-26, 8], [0, 10], [26, 8], [-13, 22], [13, 22], [0, 35]]) pen.disc(x, y, 3.4, "#ffe3dc");
      }, w / 96, w / 96);
    },
  },
  bell: {
    low: 1,
    neck({ pen, sway }, w) {
      pen.slab(-w * 0.52, -10, w * 1.04, 18, 9, "#3f7bea", "#2c5cbb", 5);
      pen.at(0, 4, sway * 0.9, () => {
        pen.disc(0, 14, 14, "#d79a2b");
        pen.disc(-1, 12, 13, "#ffcf5c");
        pen.line([[-9, 15], [9, 15]], 3, "#8a5f14");
        pen.disc(0, 21, 3.4, "#8a5f14");
      });
    },
  },
  sprout: {
    head({ pen, t, sway }) {
      pen.at(0, 4, Math.sin(t * 1.5) * 0.08 + sway * 0.7, () => {
        pen.line([[0, 0], [2, -22], [0, -34]], 6, "#5f9a45");
        pen.shape("M0 -32Q-8 -62 -42 -54Q-34 -26 0 -32Z", "#8ccf5a");
        pen.shape("M0 -34Q6 -66 38 -64Q36 -34 0 -34Z", "#6fb545");
        pen.line([[-4, -36], [-28, -48]], 2.5, "#5f9a45");
        pen.line([[5, -38], [26, -54]], 2.5, "#4c8a34");
      });
    },
  },
  straw: hat(({ pen }) => {
    pen.disc(0, 1, 86, "#c99a4a", 13);
    pen.disc(0, -3, 84, "#ecc877", 11);
    pen.shape("M-42 -6Q-42 -50 0 -50Q42 -50 42 -6Q0 4 -42 -6Z", "#f4d78c");
    pen.shape("M-42 -18Q0 -8 42 -18V-6Q0 4 -42 -6Z", "#d8483f");
  }),
  bucket: hat(({ pen }) => {
    pen.shape("M-40 -48Q0 -58 40 -48L48 -14H-48Z", "#8fae6a");
    pen.shape("M-50 -18H50L70 8Q0 20 -70 8Z", "#6f8c50");
    pen.line([[-52, -6], [52, -6]], 2.5, "#b7d08f");
    pen.line([[-60, 4], [60, 4]], 2.5, "#b7d08f");
  }),
  hardhat: hat(({ pen, t }) => {
    pen.shape("M-50 -4A50 50 0 0 1 50 -4Z", "#ffc62e");
    pen.shape("M10 -53A50 50 0 0 1 50 -4H26Q26 -34 10 -53Z", "#dba117");
    pen.box(-9, -58, 18, 50, 8, "#ffdf7a");
    pen.slab(-66, -9, 126, 14, 7, "#ffc62e", "#b98410", 5);
    pen.disc(-28, -24, 11, "#4a4d57");
    pen.disc(-28, -24, 7, Math.sin(t * 3) > -0.6 ? "#fff8d0" : "#c9b46a");
  }),
  earmuffs: {
    ears({ pen }, [l, r, y], top) {
      band(pen, l, r, y, top, 9, "#f4f1ea");
      for (const x of [l, r]) {
        for (let i = 0; i < 9; i++) pen.disc(x + Math.cos((i * TAU) / 9) * 16, y + Math.sin((i * TAU) / 9) * 20, 9, i % 2 ? "#ffb3cb" : "#ff9dbd");
        pen.disc(x, y, 17, "#ffc9da");
      }
    },
  },
  propeller: hat(({ pen, t }) => {
    for (const [a, b, color] of [[-46, -16, "#e2414f"], [-16, 16, "#ffd24a"], [16, 46, "#3f7bea"]]) pen.shape(`M${a} 0Q${a * 0.9} -46 0 -48Q${b * 0.9} -46 ${b} 0Z`, color);
    pen.slab(-50, -8, 100, 13, 6, "#4fae8f", "#3a8a70", 4);
    pen.line([[0, -46], [0, -62]], 5, "#4a4d57");
    const s = Math.cos(t * 13) * 44;
    pen.line([[-s, -64], [0, -62]], 9, "#ff8a5c");
    pen.line([[0, -62], [s, -60]], 9, "#ffb38a");
    pen.disc(0, -63, 6, "#4a4d57");
  }),
  chef: hat(({ pen, sway }) => {
    pen.at(0, -26, sway * 0.4, () => {
      for (const [x, y, r] of [[-32, -28, 25], [32, -28, 25], [0, -42, 30]]) pen.disc(x, y + 4, r, "#cfd3dc");
      for (const [x, y, r] of [[-32, -30, 24], [32, -30, 24], [0, -44, 29]]) pen.disc(x, y, r, "#ffffff");
      pen.box(-38, -30, 76, 34, 4, "#ffffff");
      for (const x of [-18, 0, 18]) pen.line([[x, -20], [x * 0.9, 2]], 3, "#dfe2e9");
    });
    pen.slab(-42, -26, 84, 28, 7, "#ffffff", "#cfd3dc", 6);
  }),
  cowboy: hat(({ pen }) => {
    pen.shape("M-38 -8L-32 -52Q-20 -64 0 -50Q20 -64 32 -52L38 -8Z", "#a8683c");
    pen.shape("M6 -52Q20 -64 32 -52L38 -8H16Z", "#8a5230");
    pen.shape("M-94 -22Q-60 6 0 4Q60 6 94 -22Q80 18 0 18Q-80 18 -94 -22Z", "#8a5230");
    pen.shape("M-94 -22Q-60 0 0 -2Q60 0 94 -22Q80 10 0 11Q-80 10 -94 -22Z", "#b87545");
    pen.line([[-37, -13], [0, -8], [37, -13]], 7, "#4a2c1c", "butt");
    pen.disc(0, -9, 6, "#ffcf5c");
  }),
  monocle: {
    face({ pen, sway }, eyes) {
      const [x, y, r] = big(eyes);
      pen.fade(0.18, () => pen.disc(x, y, r, "#dff6ff"));
      pen.ring(x, y, r * 1.02, Math.max(4, r * 0.15), "#efbb60");
      pen.fade(0.7, () => pen.ring(x, y, r * 0.78, r * 0.09, "#ffffff", 3.6, 4.5));
      const end = [x + r * 1.5 + sway * 30, y + r * 2.1];
      pen.shape(`M${x + r} ${y + r * 0.3}Q${x + r * 1.7} ${y + r} ${end[0]} ${end[1]}`, null, "#d79a2b", 3.5);
    },
  },
  eyepatch: {
    face({ pen }, eyes) {
      const [x, y, r] = eyes.length > 1 ? eyes[0] : big(eyes),
        k = r * 1.05;
      pen.line([[x - k * 1.1, y - k * 1.15], [x + k * 2.3, y - k * 0.75]], Math.max(4, k * 0.16), "#101218");
      pen.shape(`M${x - k} ${y - k * 0.8}Q${x} ${y - k * 1.15} ${x + k} ${y - k * 0.8}Q${x + k * 1.05} ${y + k * 0.7} ${x} ${y + k}Q${x - k * 1.05} ${y + k * 0.7} ${x - k} ${y - k * 0.8}Z`, "#101218");
      pen.fade(0.25, () => pen.line([[x - k * 0.5, y - k * 0.45], [x + k * 0.3, y - k * 0.6]], k * 0.14, "#ffffff"));
      const s = k * 0.3;
      pen.line([[x - s, y - s * 0.4], [x + s, y + s * 1.3]], s * 0.4, "#f4f1ea");
      pen.line([[x + s, y - s * 0.4], [x - s, y + s * 1.3]], s * 0.4, "#f4f1ea");
    },
  },
  specs: {
    face({ pen }, eyes) {
      const { g } = pen;
      for (let i = 1; i < eyes.length; i++) {
        const [a, b] = [eyes[i - 1], eyes[i]];
        pen.line([[a[0] + a[2], a[1] - 4], [b[0] - b[2], b[1] - 4]], 7, "#c8302f");
      }
      for (const [x, y, r] of eyes) {
        const k = r * 1.04;
        g.beginPath();
        g.roundRect(x - k, y - k * 0.9, k * 2, k * 1.8, k * 0.3);
        g.fillStyle = "#dff6ff1f";
        g.fill();
        g.lineWidth = Math.max(5, r * 0.2);
        g.strokeStyle = "#e2414f";
        g.stroke();
      }
    },
  },
  backpack: {
    wide: 1,
    back({ pen, sway }, tall) {
      const h = tall * 0.84;
      pen.at(26, 2, sway * 0.12, () => {
        pen.slab(12, -20, 58, 20, 10, "#d8b06a", "#a8823f", 6);
        pen.slab(0, 0, 80, h, 22, "#4f8f6a", "#376b4d", 9);
        pen.slab(26, h * 0.45, 50, h * 0.42, 12, "#6fb58a", "#4f8f6a", 7);
        pen.line([[34, h * 0.6], [68, h * 0.6]], 4, "#376b4d");
        pen.line([[8, h * 0.24], [76, h * 0.24]], 7, "#d8b06a", "butt");
        pen.box(46, h * 0.2, 13, 13, 3, "#f3e3b0");
      });
    },
  },
  lei: {
    low: 1,
    neck({ pen, sway }, w) {
      const colors = ["#ff7fae", "#ffd24a", "#ff9c6b", "#c08bff", "#ffffff"];
      for (let i = 0; i < 9; i++) {
        const k = i / 8,
          x = (k - 0.5) * w * 1.1 + sway * 10 * Math.sin(k * Math.PI),
          y = Math.sin(k * Math.PI) * w * 0.36 - 6;
        for (let j = 0; j < 5; j++) pen.disc(x + Math.cos((j * TAU) / 5 + i) * 6, y + Math.sin((j * TAU) / 5 + i) * 6, 5.4, colors[i % 5]);
        pen.disc(x, y, 3.6, i % 5 === 1 ? "#ff8a3d" : "#ffe27a");
      }
    },
  },
  viking: hat(({ pen }) => {
    for (const s of [-1, 1])
      pen.at(s * 40, -22, 0, () => {
        pen.shape("M-6 12Q42 14 48 -44Q26 -20 -6 -14Z", "#f5e9cf");
        pen.shape("M18 8Q42 0 48 -44Q34 -22 14 -14Z", "#d8c49a");
      }, s, 1);
    pen.shape("M-48 0A48 52 0 0 1 48 0Z", "#8b95a8");
    pen.shape("M12 -51A48 52 0 0 1 48 0H22Q26 -30 12 -51Z", "#6b7488");
    pen.box(-8, -54, 16, 54, 6, "#d79a2b");
    pen.slab(-53, -10, 106, 17, 7, "#efbb60", "#b9822a", 5);
    for (const x of [-38, -19, 19, 38]) pen.disc(x, -3, 3.6, "#8a5f14");
  }),
  pirate: hat(({ pen }) => {
    pen.shape("M-88 -2Q-74 -46 -40 -40Q0 -84 40 -40Q74 -46 88 -2Q40 -18 0 -18Q-40 -18 -88 -2Z", "#343a4e");
    pen.shape("M-88 -2Q-40 -24 0 -24Q40 -24 88 -2Q40 14 0 10Q-40 14 -88 -2Z", "#4a5168");
    pen.shape("M-88 -2Q-40 -22 0 -22Q40 -22 88 -2", null, "#efbb60", 4);
    pen.disc(0, -42, 12, "#f4f1ea");
    pen.box(-7, -36, 14, 12, 3, "#f4f1ea");
    for (const s of [-1, 1]) pen.disc(s * 4.6, -42, 3.2, "#1b1d26");
  }),
  tophat: hat(({ pen }) => {
    pen.disc(0, 1, 68, "#0f1015", 10);
    pen.disc(0, -2, 66, "#2b2d38", 8);
    pen.shape("M-42 -84H42L37 -4Q0 6 -37 -4Z", "#23252f");
    pen.shape("M16 -84H42L37 -4Q28 0 18 1Z", "#171820");
    pen.disc(0, -84, 42, "#343745", 7);
    pen.shape("M-39 -26Q0 -16 39 -26L37 -6Q0 4 -37 -6Z", "#c8202f");
  }),
  butterfly: {
    wide: 1,
    back({ pen, t, height }) {
      const flap = 0.78 + Math.sin(t * (height > 20 ? 12 : 3)) * 0.22;
      for (const s of [1, -1])
        pen.at(s > 0 ? 14 : -34, 26, 0, () => {
          pen.shape("M0 0Q30 -104 118 -92Q136 -30 62 2Q112 22 86 74Q34 74 0 10Z", "#3f3780");
          pen.shape("M10 -8Q38 -88 106 -80Q118 -34 54 -6Z", "#6f7bff");
          pen.shape("M10 8Q92 18 78 62Q38 62 10 8Z", "#ff8fc4");
          for (const [x, y, r] of [[82, -58, 12], [58, -38, 8], [58, 38, 8]]) pen.disc(x, y, r, "#ffe27a");
        }, s * flap * 1.5, 1.4);
    },
  },
  balloons: {
    tall: 1,
    back({ pen, t, sway, lean }) {
      [[104, -128, "#ff5c6b", "#c93a4c", 0], [146, -92, "#ffd24a", "#d3a21f", 1.7], [92, -62, "#5fa8ff", "#3a78cc", 3.1]].forEach(([x, y, light, low, k]) => {
        const dx = x + Math.sin(t * 1.3 + k) * 6 - lean * 120 - sway * 30,
          dy = y + Math.sin(t * 1.7 + k) * 4;
        pen.shape(`M28 40Q${dx * 0.5} 20 ${dx} ${dy + 32}`, null, "#c8ccd6", 2.4);
        pen.poly([[dx - 6, dy + 37], [dx + 6, dy + 37], [dx, dy + 27]], low);
        pen.disc(dx, dy, 26, low, 31);
        pen.disc(dx - 2, dy - 2, 23, light, 28);
        pen.fade(0.5, () => pen.disc(dx - 9, dy - 12, 5, "#ffffff", 8));
      });
    },
  },
  vr: {
    face({ pen, t, col }, eyes) {
      const l = Math.min(...eyes.map(([x, , r]) => x - r)) - 5,
        r = Math.max(...eyes.map(([x, , q]) => x + q)) + 5,
        y = eyes.reduce((s, e) => s + e[1], 0) / eyes.length,
        h = Math.max(...eyes.map((e) => e[2])) * 2.15;
      pen.slab(l, y - h / 2, r - l, h, h * 0.3, "#f4f6fb", "#b8bfce", h * 0.12);
      pen.box(l + 7, y - h * 0.32, r - l - 14, h * 0.5, h * 0.2, "#141722");
      const scan = l + 16 + ((Math.sin(t * 1.8) + 1) / 2) * (r - l - 32);
      pen.line([[l + 16, y - h * 0.07], [r - 16, y - h * 0.07]], h * 0.07, col.eyeLow);
      pen.line([[Math.max(l + 14, scan - 12), y - h * 0.07], [Math.min(r - 14, scan + 12), y - h * 0.07]], h * 0.1, col.eyeHot);
    },
  },
  wings: {
    wide: 1,
    back({ pen, t, height }) {
      const flap = Math.sin(t * (height > 20 ? 10 : 1.8)) * (height > 20 ? 0.3 : 0.07);
      for (const s of [1, -1])
        pen.at(s > 0 ? 16 : -36, 22, s * -flap, () => {
          for (const [x, y, k, color] of [[1, 0, 1, "#c9d6ea"], [0, -5, 0.86, "#e6eefa"], [0, -8, 0.6, "#ffffff"]])
            pen.shape(`M0 14Q${20 * k} ${-90 * k} ${136 * k + x} ${-104 * k + y}Q${132 * k} ${-76 * k} ${116 * k} ${-66 * k}Q${124 * k} ${-46 * k} ${98 * k} ${-36 * k}Q${104 * k} ${-14 * k} ${76 * k} ${-6 * k}Q${70 * k} ${18 * k} 0 34Z`, color);
        }, s * 1.4, 1.3);
    },
  },
  antlers: {
    head({ pen, t }, w) {
      const glow = 0.75 + Math.sin(t * 2) * 0.25;
      for (const s of [-1, 1])
        pen.at(s * w * 0.3, 2, 0, () => {
          const branch = [[[0, 0], [10, -30], [34, -52], [38, -88]], [[10, -30], [-8, -56]], [[34, -52], [60, -66]], [[37, -72], [22, -92]]];
          pen.fade(0.25 * glow, () => branch.forEach((b) => pen.line(b, 17, "#6ff0d8")));
          branch.forEach((b) => pen.line(b, 7, "#a8fff0"));
          for (const [x, y] of [[38, -88], [-8, -56], [60, -66], [22, -92]]) pen.disc(x, y, 5 + glow * 2, "#ffffff");
        }, s, 1);
    },
  },
  orbit: {
    head({ pen, t }, w) {
      const R = w * 0.95,
        spots = [[0, 11, "#ff9a6b"], [2.2, 8, "#6fc8ff"], [4.3, 14, "#c08bff"]].map(([k, r, color]) => [t * 1.1 + k, r, color]);
      pen.at(0, -24, -0.12, () => {
        const { g } = pen;
        pen.fade(0.45, () => {
          g.beginPath();
          g.ellipse(0, 0, R, 17, 0, 0, TAU);
          g.lineWidth = 3;
          g.strokeStyle = "#ffe9a8";
          g.stroke();
        });
        for (const [a, r, color] of spots.sort((a, b) => Math.sin(a[0]) - Math.sin(b[0]))) {
          const near = 0.82 + Math.sin(a) * 0.2;
          pen.disc(Math.cos(a) * R, Math.sin(a) * 17, r * near, mix(color, "#1f2330", 0.3));
          pen.disc(Math.cos(a) * R - 1.5, Math.sin(a) * 17 - 1.5, r * near * 0.82, color);
          if (color === "#c08bff") pen.line([[Math.cos(a) * R - r * 1.6, Math.sin(a) * 17 + 3], [Math.cos(a) * R + r * 1.6, Math.sin(a) * 17 - 3]], 3, "#ffe27a");
        }
      });
    },
  },
  blaze: {
    head({ pen, t }, w) {
      const k = w * 0.44;
      for (const [size, color] of [[1, "#ff4a1f"], [0.72, "#ff9a2e"], [0.44, "#ffe27a"]])
        for (let i = -2; i <= 2; i++) {
          const h = (Math.abs(i) === 2 ? 34 : i ? 48 : 64) * size * (0.86 + Math.sin(t * 9 + i * 2.1) * 0.14),
            x = i * k * 0.44,
            lick = Math.sin(t * 6 + i) * 6 * size;
          pen.shape(`M${x - 14 * size} 0Q${x - 16 * size} ${-h * 0.45} ${x + lick} ${-h - 6}Q${x + 16 * size} ${-h * 0.45} ${x + 14 * size} 0Z`, color);
        }
      pen.slab(-k, -7, k * 2, 15, 6, "#ffcf5c", "#b9822a", 5);
      for (const x of [-0.6, 0, 0.6]) pen.disc(k * x, 0, 4.5, "#ff3d2e");
    },
  },
};

export { ACCESSORIES };
