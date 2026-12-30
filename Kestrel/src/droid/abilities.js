import { TAU, clamp, ease, mix } from "./pen.js";

// Abilities play now and then, and when the droid is tapped. k = seconds in, d = length,
// w = 0..1 strength at the ends. `s` is the live stage: emit() adds particles. `shot` picks the moment and framing the collection shows.
const ABILITIES = {
  none: null,
  resize: {
    shot: { k: 1.2 },
    seconds: 4.6,
    move(p, k, d, w) {
      const small = ease(k / 0.5) * (1 - ease((k - 1.9) / 0.45)),
        big = ease((k - 2) / 0.4) * (1 - ease((k - 3.7) / 0.5));
      p.scale += -0.5 * small + 0.24 * big;
      p.y += Math.abs(Math.sin(k * 9)) * 26 * small;
      p.happy = small;
      p.crouch += big * 0.15;
    },
  },
  shield: {
    seconds: 5,
    move(p, k, d, w) {
      p.arm += w;
      p.aL += 1.5 * w;
      p.aR += 1.5 * w;
      p.y += 10 * w;
    },
    front({ pen, col }, k, d, w) {
      const r = 196 * ease(w) * (1 + Math.sin(k * 5) * 0.012);
      pen.fade(0.13 * w, () => pen.disc(0, -172, r, col.eye));
      pen.fade(0.85 * w, () => pen.ring(0, -172, r, 5, col.eyeHot));
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4 + k * 0.35,
          q = r * (0.35 + ((i * 37) % 55) / 100),
          hit = Math.max(0, Math.sin(k * 3 - i)) ** 4;
        pen.fade((0.12 + hit * 0.55) * w, () => pen.ring(Math.cos(a) * q, -172 + Math.sin(a) * q, 17, 3, col.eyeHot));
      }
      for (const [i, a] of [-2.5, -0.9].entries()) pen.fade(0.6 * w, () => pen.ring(0, -172, r - 13, 6, "#ffffff", a, a + 0.35 - i * 0.12));
    },
  },
  rocket: {
    seconds: 4.8,
    move(p, k, d, w) {
      p.crouch += ease(k / 0.35) * (1 - ease((k - 0.45) / 0.15)) * 0.7;
      const up = ease((k - 0.45) / 0.9) * (1 - ease((k - 3.7) / 0.9));
      p.y += up * (92 + Math.sin(k * 6) * 9);
      p.rot += Math.sin(k * 2.6) * 0.13 * up;
      p.arm += up;
      p.aL += (0.9 + Math.sin(k * 14) * 0.1) * up;
      p.aR += (0.9 + Math.sin(k * 14 + 1) * 0.1) * up;
    },
    back({ pen, col, height }, k, d, w, s) {
      if (height < 8) return;
      for (const x of [-52, 50]) {
        const long = 58 + Math.sin(k * 60 + x) * 12;
        pen.shape(`M${x - 17} -8Q${x - 11} ${long * 0.6} ${x} ${long}Q${x + 11} ${long * 0.6} ${x + 17} -8Z`, "#ff7a2e");
        pen.shape(`M${x - 9} -8Q${x - 5} ${long * 0.35} ${x} ${long * 0.62}Q${x + 5} ${long * 0.35} ${x + 9} -8Z`, "#ffe08a");
      }
      if (Math.random() < 0.5) s.emit(1, { x: (Math.random() - 0.5) * 120, y: -4, vx: (Math.random() - 0.5) * 130, vy: -14, size: 13, color: "#8d9099", life: 0.9, grow: 14, alpha: 0.35 });
    },
  },
  laser: {
    seconds: 4,
    move(p, k, d, w) {
      p.head += (0.2 - ease(k / d) * 0.34) * w;
      p.lookX -= 0.8 * w;
      p.crouch += 0.14 * w;
      p.y += Math.sin(k * 70) * 0.8 * w;
    },
    face({ pen, col }, eyes, k, d, w, s) {
      const on = clamp((k - 0.5) * 5) * clamp((d - 0.4 - k) * 5);
      if (!on) return;
      for (const [x, y, r] of eyes.slice(0, 2)) {
        const end = [x - 620, y + 20];
        pen.fade(0.3 * on, () => pen.line([[x, y], end], r * 0.9, col.eye));
        pen.line([[x, y], end], r * (0.34 + Math.sin(k * 50) * 0.05) * on, col.eye);
        pen.line([[x, y], end], r * 0.13 * on, "#ffffff");
        pen.disc(x, y, r * 0.5 * on, "#ffffff");
      }
    },
  },
  hologram: {
    shot: { k: 1, x: -40 },
    seconds: 6,
    move(p, k, d, w) {
      p.arm += w;
      p.aL += 1.3 * w;
      p.bL += 0.5 * w;
      p.long += 0.8 * w;
      p.lookX -= 0.8 * w;
      p.lookY -= 0.3 * w;
      p.head += 0.05 * w;
    },
    hand({ pen, col }, [x, y], k, d, w) {
      const which = Math.floor((k / d) * 3),
        turn = Math.cos(k * 2.6),
        up = y - 58 + Math.sin(k * 2) * 4;
      pen.fade(0.2 * w, () => pen.poly([[x - 5, y - 8], [x + 5, y - 8], [x + 50, up - 34], [x - 50, up - 34]], col.eye));
      pen.fade(0.92 * w, () =>
        pen.at(x, up - 12, 0, () => {
          if (which === 0) {
            pen.line([[-26, 0], [26, 0]], 8, col.eyeHot);
            for (const s of [-1, 1]) pen.box(s * 30 - 7, -21, 14, 42, 5, col.eye);
          } else if (which === 1) pen.shape("M0 26C-46 -4 -30 -34 0 -12C30 -34 46 -4 0 26Z", col.eye);
          else {
            pen.shape("M-20 -26H20V-8Q18 12 0 14Q-18 12 -20 -8Z", col.eye);
            pen.line([[0, 12], [0, 24]], 7, col.eye);
            pen.line([[-14, 27], [14, 27]], 7, col.eyeHot);
          }
        }, Math.abs(turn) < 0.12 ? 0.12 : turn, 1),
      );
    },
  },
  zerog: {
    seconds: 7,
    move(p, k, d, w) {
      p.y += (86 + Math.sin(k * 1.5) * 16) * w;
      p.rot += Math.sin(k * 0.95) * 0.32 * w;
      p.arm += w;
      p.aL += (1.4 + Math.sin(k * 1.3) * 0.5) * w;
      p.aR += (1.4 + Math.cos(k * 1.1) * 0.5) * w;
      p.fL += Math.max(0, Math.sin(k * 1.2)) * 22 * w;
      p.fR += Math.max(0, Math.cos(k * 1.4)) * 22 * w;
      p.head -= Math.sin(k * 0.8) * 0.1 * w;
    },
    ground({ pen, col }, k, d, w) {
      for (let i = 0; i < 9; i++) {
        const x = Math.sin(i * 2.3) * 190,
          y = -(34 + ((i * 53) % 190)) * ease(w) - Math.sin(k * 1.6 + i) * 8;
        pen.fade(w, () => pen.at(x, y, k * 0.6 + i, () => pen.poly([[-10, -5], [2, -11], [12, -2], [6, 9], [-8, 7]], i % 2 ? "#6c7180" : "#8b91a1"), 0.6 + (i % 3) * 0.3, 0.6 + (i % 3) * 0.3));
      }
      for (let i = 0; i < 3; i++) {
        const q = (k * 0.5 + i / 3) % 1;
        pen.fade((1 - q) * 0.5 * w, () => {
          pen.g.beginPath();
          pen.g.ellipse(0, -q * 40, 60 + q * 120, 12 + q * 22, 0, 0, TAU);
          pen.g.strokeStyle = col.eye;
          pen.g.lineWidth = 4;
          pen.g.stroke();
        });
      }
    },
  },
  echo: {
    shot: { k: 1.2 },
    seconds: 4.4,
    ghosts: true,
    move(p, k, d, w) {
      p.shift += Math.sin(k * 5.2) * 108 * w;
      p.rot += Math.cos(k * 5.2) * 0.16 * w;
      p.walk += 0.8 * w;
      p.phase += k * 15;
      p.lookX += Math.cos(k * 5.2) * w;
    },
  },
  storm: {
    shot: { k: 0.8, units: 520, y: -215 },
    seconds: 5.4,
    move(p, k, d, w) {
      p.arm += w;
      p.aL += 1.85 * w;
      p.aR += 1.85 * w;
      p.bL += 0.8 * w;
      p.bR += 0.8 * w;
      p.long += 1.1 * w;
      p.lookY -= 0.8 * w;
      p.y += Math.random() * 3 * (k % 1.2 > 1 ? 1 : 0);
      p.happy = k > d - 1.2 ? 1 : 0;
    },
    ground({ pen, col }, k, d, w) {
      const y = -398;
      const hit = (k + 0.5) % 1.2;
      if (k > 0.7 && hit < 0.26) {
        const seed = Math.floor((k + 0.5) / 1.2) * 7,
          bolt = [[Math.sin(seed) * 60, y + 24]];
        for (let i = 1; i < 6; i++) bolt.push([Math.sin(seed + i * 2.7) * 44, y + 24 + i * 24]);
        pen.fade(0.35, () => pen.line(bolt, 22, "#a9d8ff"));
        pen.line(bolt, 9, "#ffe27a");
        pen.line(bolt, 4, "#ffffff");
        pen.fade(0.4, () => pen.disc(0, -170, 190, "#cfe8ff"));
      }
      pen.fade(w, () => {
        for (const [x, r] of [[-104, 34], [96, 36], [-52, 48], [42, 52], [-4, 44]]) pen.disc(x + Math.sin(k) * 8, y - r * 0.2 + 8, r, "#3f465c");
        for (const [x, r] of [[-104, 31], [96, 33], [-52, 45], [42, 49], [-4, 41]]) pen.disc(x + Math.sin(k) * 8, y - r * 0.2, r, "#66708c");
      });
      for (let i = 0; i < 12; i++) {
        const q = (k * 1.9 + i * 0.37) % 1;
        pen.fade(0.5 * w, () => pen.line([[-120 + i * 21, y + 34 + q * 340], [-124 + i * 21, y + 50 + q * 340]], 4, "#84afff"));
      }
    },
  },
  phoenix: {
    seconds: 6.4,
    move(p, k, d, w) {
      p.y += (70 + Math.sin(k * 5) * 12) * w;
      p.arm += w;
      p.aL += (1.8 + Math.sin(k * 5) * 0.35) * w;
      p.aR += (1.8 + Math.sin(k * 5) * 0.35) * w;
      p.rot += Math.sin(k * 1.6) * 0.08 * w;
    },
    back({ pen }, k, d, w, s) {
      const flap = Math.sin(k * 5) * 0.28;
      for (const side of [-1, 1])
        pen.at(side * 40, -200, side * (flap - 0.1), () =>
          pen.fade(w, () => {
            const lick = (n) => Math.sin(k * 11 + n) * 9;
            pen.shape(`M0 30Q50 -110 190 ${-150 + lick(0)}Q170 -110 ${204 + lick(1)} -84Q160 -70 ${182 + lick(2)} -26Q130 -30 ${140 + lick(3)} 22Q80 6 0 60Z`, "#ff5a1f");
            pen.shape(`M0 32Q50 -76 158 ${-116 + lick(1)}Q138 -84 ${160 + lick(2)} -60Q124 -50 ${138 + lick(3)} -14Q80 -10 0 50Z`, "#ff9a2e");
            pen.shape(`M0 34Q46 -44 118 ${-78 + lick(2)}Q100 -50 ${112 + lick(3)} -28Q70 -6 0 44Z`, "#ffe27a");
          }), side, 1);
      if (w > 0.5) s.emit(1, { x: (Math.random() - 0.5) * 300, y: -160 - Math.random() * 120, vx: 0, vy: 90, size: 6, color: Math.random() < 0.5 ? "#ffb03d" : "#ff5a1f", life: 0.9 });
    },
  },
  bubbles: {
    seconds: 5,
    shot: { k: 2.4 },
    move(p, k, d, w) {
      p.head += Math.sin(k * 2) * 0.08 * w;
      p.lookY -= 0.5 * w;
      p.lookX -= 0.4 * w;
      p.happy = k > d - 1.4 ? 1 : 0;
      p.crouch += (0.1 + Math.sin(k * 6) * 0.05) * w;
    },
    front({ pen, col }, k, d, w) {
      for (let i = 0; i < 13; i++) {
        const q = (k * 0.42 + i * 0.619) % 1,
          x = -120 - q * 60 + Math.sin(i * 2.4 + k * 1.6) * 42 + ((i * 47) % 260) * q,
          y = -190 - q * 230,
          r = (9 + (i % 4) * 5) * Math.min(1, q * 5);
        pen.fade(w * Math.min(1, (1 - q) * 3), () => {
          pen.fade(0.18, () => pen.disc(x, y, r, col.eyeHot));
          pen.ring(x, y, r, 2.6, i % 3 ? col.eyeHot : "#ffc4ea");
          pen.ring(x, y, r * 0.62, 2.6, "#ffffff", 3.6, 4.5);
        });
      }
    },
  },
  hearts: {
    seconds: 4.2,
    shot: { k: 1.9 },
    move(p, k, d, w) {
      p.happy = 1;
      p.arm += w;
      p.aL += 1.25 * w;
      p.aR += 1.25 * w;
      p.bL += 1.5 * w;
      p.bR += 1.5 * w;
      p.y += Math.abs(Math.sin(k * 6)) * 14 * w;
      p.rot += Math.sin(k * 6) * 0.05 * w;
    },
    front({ pen }, k, d, w) {
      for (let i = 0; i < 12; i++) {
        const q = (k * 0.55 + i * 0.618) % 1,
          s = (0.5 + (i % 3) * 0.25) * Math.min(1, q * 4);
        pen.fade(w * Math.min(1, (1 - q) * 2.5), () =>
          pen.at(Math.sin(i * 1.9) * 150, -150 - q * 250, Math.sin(k * 3 + i) * 0.25, () => pen.shape("M0 18C-34 -4 -22 -26 0 -9C22 -26 34 -4 0 18Z", ["#ff5470", "#ff8fb0", "#ffc4d4"][i % 3]), s, s),
        );
      }
    },
  },
  spotlight: {
    seconds: 5,
    shot: { k: 2.2 },
    move(p, k, d, w) {
      p.arm += w;
      const bow = ease((k - 2.6) / 0.5) * (1 - ease((k - 3.8) / 0.5));
      p.aL += (1.5 + bow * 0.2) * w;
      p.aR += (1.5 - bow * 0.9) * w;
      p.rot -= bow * 0.18;
      p.hy += bow * 14;
      p.crouch += bow * 0.35;
      p.long += 0.5 * w;
      p.happy = k > 1 ? 1 : 0;
    },
    ground({ pen }, k, d, w) {
      const x = Math.sin(k * 5) * 30 * (1 - ease(k / 1.4));
      pen.fade(0.13 * w, () => pen.poly([[x - 26, -640], [x + 26, -640], [170, 4], [-170, 4]], "#fff3c4"));
      pen.fade(0.16 * w, () => pen.poly([[x - 14, -640], [x + 14, -640], [120, 4], [-120, 4]], "#fff3c4"));
      pen.fade(0.45 * w, () => pen.disc(0, 4, 168, "#fff3c4", 19));
      for (let i = 0; i < 10; i++) pen.fade(w * 0.7 * Math.abs(Math.sin(k * 1.5 + i * 1.3)), () => pen.disc(Math.sin(i * 2.7) * 130, -60 - ((i * 41) % 300), 3, "#fff8dc"));
    },
  },
  juggle: {
    seconds: 5.2,
    shot: { k: 2.05 },
    move(p, k, d, w) {
      p.arm += w;
      p.long += 0.7 * w;
      p.aL += (1.15 + Math.sin(k * 9) * 0.14) * w;
      p.aR += (1.15 - Math.sin(k * 9) * 0.14) * w;
      p.bL += 0.9 * w;
      p.bR += 0.9 * w;
      p.lookY -= 0.9 * w;
      p.lookX += Math.sin(k * 4.5) * 0.7 * w;
      p.crouch += Math.abs(Math.sin(k * 9)) * 0.1 * w;
    },
    front({ pen, col }, k, d, w) {
      const reach = 160;
      for (let i = 0; i < 4; i++) {
        const q = (k * 0.72 + i / 4) % 1,
          back = q > 0.72,
          u = back ? (q - 0.72) / 0.28 : q / 0.72,
          x = back ? reach - u * reach * 2 : -reach + u * reach * 2,
          y = back ? -215 + Math.sin(u * Math.PI) * 26 : -215 - 4 * u * (1 - u) * 190;
        pen.fade(w, () => {
          pen.disc(x, y, 15, mix(["#ff5470", "#ffd24a", "#5fa8ff", col.eye][i], "#1f2330", 0.3));
          pen.disc(x - 1.5, y - 2, 12.5, ["#ff5470", "#ffd24a", "#5fa8ff", col.eye][i]);
          pen.disc(x - 5, y - 6, 3, "#ffffff");
        });
      }
    },
  },
  disco: {
    seconds: 6,
    shot: { k: 2.6, units: 540, y: -215 },
    move(p, k, d, w) {
      const b = Math.sin(k * 6.4);
      p.arm += w;
      p.long += 0.8 * w;
      p.aL += (1.4 + clamp(b * 1.7, -1, 1) * 0.7) * w;
      p.aR += (1.4 - clamp(b * 1.7, -1, 1) * 0.7) * w;
      p.shift += b * 18 * w;
      p.rot += b * 0.09 * w;
      p.head -= b * 0.13 * w;
      p.crouch += Math.abs(Math.cos(k * 6.4)) * 0.22 * w;
      p.happy = 1;
      p.notes = w;
    },
    ground({ pen }, k, d, w) {
      const colors = ["#ff5470", "#ffd24a", "#5fd9f5", "#b58bff", "#6ff0a0"],
        drop = -420 - 120 * (1 - ease(w));
      for (let i = -3; i < 3; i++) for (const row of [0, 1]) {
        const y0 = -10 + row * 15,
          s = (n) => n * (44 + row * 9),
          t0 = (n) => n * (53 + row * 9);
        pen.fade(w * (0.45 + 0.55 * (Math.sin(k * 6.4 + i * 1.7 + row * 2) > 0)), () => pen.poly([[s(i), y0], [s(i + 1) - 3, y0], [t0(i + 1) - 3, y0 + 13], [t0(i), y0 + 13]], colors[(i + row * 2 + Math.floor(k * 2) + 10) % 5]));
      }
      for (let i = 0; i < 4; i++) {
        const a = Math.sin(k * 1.2 + i * 1.5) * 1.1;
        pen.fade(0.13 * w, () => pen.poly([[0, drop], [Math.sin(a - 0.12) * 520, drop + Math.cos(a - 0.12) * 520], [Math.sin(a + 0.12) * 520, drop + Math.cos(a + 0.12) * 520]], colors[i]));
      }
      pen.fade(w, () => {
        pen.line([[0, drop - 260], [0, drop - 28]], 3, "#8b91a1");
        pen.disc(0, drop, 32, "#8b91a8");
        pen.disc(-2, drop - 2, 29, "#c8cfe2");
        for (let i = 0; i < 16; i++) {
          const a = k * 1.6 + i * 2.4,
            y = -21 + (i % 5) * 10.5,
            r = Math.sqrt(29 * 29 - y * y) * Math.sin(a);
          if (Math.cos(a) > 0) pen.box(r - 4, drop + y - 5, 8, 8, 1.5, i % 3 ? "#ffffff" : colors[i % 5]);
        }
      });
    },
  },
  magnet: {
    seconds: 5.4,
    shot: { k: 2.6 },
    move(p, k, d, w) {
      p.arm += w;
      p.long += 0.6 * w;
      p.aL += 1.7 * w;
      p.aR += 1.7 * w;
      p.y += 12 * w + Math.sin(k * 30) * 1.2 * w;
      p.lookX += Math.cos(k * 3) * w;
      p.lookY += Math.sin(k * 3) * 0.6 * w;
    },
    ground: (c, k, d, w) => scrap(c, k, w, false),
    front: (c, k, d, w) => scrap(c, k, w, true),
  },
  tornado: {
    seconds: 4.6,
    shot: { k: 2.2 },
    move(p, k, d, w) {
      p.spin += ease((k - 0.4) / (d - 1)) * TAU * 6;
      p.arm += w;
      p.aL += 1.5 * w;
      p.aR += 1.5 * w;
      p.y += (26 + Math.sin(k * 4) * 8) * w;
      p.lid += 0.3 * w;
    },
    front({ pen }, k, d, w) {
      const { g } = pen;
      for (let i = 0; i < 9; i++) {
        const y = -4 - i * 42,
          r = 62 + i * 15,
          a = k * 11 + i * 0.9;
        for (const [turn, color, wide] of [[0, "#dfe6f2", 9], [2.4, "#a9b4c8", 6]])
          pen.fade(0.55 * w, () => {
            g.beginPath();
            g.ellipse(Math.sin(k * 5 + i * 0.6) * 12, y, r, r * 0.17, 0, a + turn, a + turn + 1.9);
            g.lineWidth = wide;
            g.lineCap = "round";
            g.strokeStyle = color;
            g.stroke();
          });
      }
    },
  },
  ice: {
    seconds: 5.6,
    shot: { k: 2.3 },
    move(p, k, d, w) {
      const s = Math.sin(k * 2.2);
      p.shift += s * 96 * w;
      p.rot += Math.cos(k * 2.2) * 0.16 * w;
      p.arm += w;
      p.aL += (1.5 + Math.cos(k * 2.2) * 0.3) * w;
      p.aR += (1.5 - Math.cos(k * 2.2) * 0.3) * w;
      p.fR += 26 * w * Math.max(0, Math.cos(k * 2.2));
      p.fL += 26 * w * Math.max(0, -Math.cos(k * 2.2));
      p.happy = k > 3 ? 1 : 0;
    },
    ground({ pen }, k, d, w) {
      const r = 205 * ease(w);
      pen.disc(0, 7, r, "#5f9fc4", 22);
      pen.disc(0, 4, r * 0.98, "#bfe8fa", 19);
      pen.fade(0.7, () => {
        for (const [x, y, l] of [[-90, 0, 50], [30, 9, 70], [-20, -5, 34], [96, 1, 30]]) if (r > 150) pen.line([[x, y], [x + l, y - 2]], 3, "#ffffff");
      });
      for (let i = 0; i < 20; i++) {
        const q = (k * 0.22 + i * 0.37) % 1;
        pen.fade(w * 0.85, () => pen.disc(Math.sin(i * 2.9) * 190 + Math.sin(k + i) * 12, -430 + q * 430, 3 + (i % 3), "#ffffff"));
      }
    },
  },
  trampoline: {
    seconds: 5.4,
    shot: { k: 1.75, units: 580, y: -255 },
    move(p, k, d, w) {
      const q = (k * 0.92) % 1,
        air = 4 * q * (1 - q);
      p.y += (34 + air * 135) * w;
      p.squash += (Math.max(0, 1 - Math.min(q, 1 - q) * 8) * 0.1 - 0.03) * w;
      p.arm += w;
      p.aL += (0.8 + air * 1.2) * w;
      p.aR += (0.8 + air * 1.2) * w;
      if (k > 1.087 * 2 && k < 1.087 * 3) p.flip += ease((k - 2.174) / 1.087) * TAU;
      p.happy = 1;
    },
    ground({ pen, col }, k, d, w) {
      const q = (k * 0.92) % 1,
        dip = Math.max(0, 1 - Math.min(q, 1 - q) * 9) * 18;
      pen.fade(w, () => {
        for (const x of [-118, -60, 60, 118]) pen.line([[x, -26], [x * 1.08, 4]], 8, "#4a4d57");
        pen.disc(0, -26, 140, col.accentLow, 16);
        pen.disc(0, -30, 138, col.accent, 15);
        pen.disc(0, -30, 116, "#1b1d26", 11);
        pen.shape(`M-116 -30Q0 ${-30 + dip * 2} 116 -30Q0 ${-18 + dip * 2} -116 -30Z`, "#2f3342");
      });
    },
  },
  parasol: {
    seconds: 5.6,
    shot: { k: 2.6, units: 540, y: -270 },
    move(p, k, d, w) {
      const up = ease(k / 0.8) * (1 - ease((k - 1.4) / (d - 2)));
      p.y += up * 150;
      p.rot += Math.sin(k * 2.4) * 0.12 * w;
      p.shift += Math.sin(k * 1.2) * 34 * w;
      p.arm += w;
      p.long += 0.9 * w;
      p.aR += 1.95 * w;
      p.bR += 0.95 * w;
      p.aL += 1.3 * w;
      p.lookY += 0.6 * w;
    },
    hand({ pen, hands, col }, _, k, d, w) {
      const [x, y] = hands[1];
      pen.fade(w, () =>
        pen.at(x, y, Math.sin(k * 2.4 + 0.6) * 0.1, () => {
          pen.line([[0, 14], [0, -86]], 6, "#c8a06a");
          pen.shape("M-96 -58Q-84 -134 0 -138Q84 -134 96 -58Q72 -72 48 -58Q24 -72 0 -58Q-24 -72 -48 -58Q-72 -72 -96 -58Z", col.accent);
          pen.shape("M-48 -58Q-40 -122 0 -138Q40 -122 48 -58Q24 -72 0 -58Q-24 -72 -48 -58Z", "#fff4e4");
          pen.disc(0, -140, 6, col.joint);
        }),
      );
    },
  },
  portal: {
    seconds: 4.6,
    shot: { k: 0.75, units: 480 },
    move(p, k) {
      const into = ease((k - 0.7) / 0.5),
        out = ease((k - 1.9) / 0.5),
        home = ease((k - 3.1) / 1);
      p.lookX += k < 1.2 ? -1 : 0;
      p.shift += k < 1.55 ? -130 * into : 130 * (1 - home);
      p.scale *= k < 1.55 ? 1 - into * 0.7 : 0.3 + out * 0.7;
      p.alpha = k < 1.55 ? 1 - ease((k - 0.95) / 0.25) : ease((k - 1.85) / 0.25);
      p.y += k < 1.55 ? into * 60 : (1 - out) * 60;
      p.walk += home > 0 && home < 1 ? 0.8 : 0;
      p.phase += k * 12;
      p.happy = k > 2.2 && k < 3.2 ? 1 : 0;
    },
    ground({ pen }, k) {
      const { g } = pen;
      for (const [x, color, hot, from, to] of [[-172, "#5fa8ff", "#cfe6ff", 0, 1.6], [172, "#ff9a3c", "#ffe3b8", 1.3, 3]]) {
        const s = ease((k - from) / 0.4) * (1 - ease((k - to) / 0.35));
        if (s <= 0.01) continue;
        pen.at(x, -150, 0, () => {
          pen.fade(0.25, () => pen.disc(0, 0, 58, color, 158));
          pen.disc(0, 0, 44, color, 142);
          pen.disc(0, 0, 32, "#12131c", 126);
          for (let i = 0; i < 5; i++) {
            const a = k * 5 + i * 1.26;
            g.beginPath();
            g.ellipse(0, 0, 38, 134, 0, a, a + 0.6);
            g.lineWidth = 6;
            g.lineCap = "round";
            g.strokeStyle = hot;
            g.stroke();
          }
        }, s, s);
      }
    },
  },
  fireworks: {
    seconds: 6,
    shot: { k: 2.35, units: 560, y: -250 },
    move(p, k, d, w) {
      p.lookY -= w;
      p.lookX += Math.sin(k * 2) * 0.8 * w;
      p.arm += w;
      p.long += 0.9 * w;
      p.aL += (1.75 + Math.sin(k * 8) * 0.1) * w;
      p.aR += (1.75 - Math.sin(k * 8) * 0.1) * w;
      p.bL += 0.8 * w;
      p.bR += 0.8 * w;
      p.y += Math.abs(Math.sin(k * 5)) * 12 * w;
      p.happy = 1;
    },
    ground({ pen }, k, d, w) {
      const colors = [["#ff5470", "#ffc4d0"], ["#ffd24a", "#fff3c4"], ["#5fd9f5", "#d8f8ff"], ["#b58bff", "#eadcff"], ["#6ff0a0", "#dcffe8"]];
      for (let i = 0; i < 8; i++) {
        const q = (k - i * 0.62) / 1.5;
        if (q <= 0 || q >= 1) continue;
        const x = Math.sin(i * 2.3 + 0.7) * 160,
          top = -330 - ((i * 57) % 110),
          [color, hot] = colors[i % 5];
        if (q < 0.3) {
          const y = -40 + (top + 40) * ease(q / 0.3);
          pen.line([[x, y + 26], [x, y]], 5, hot);
          continue;
        }
        const u = (q - 0.3) / 0.7,
          r = 88 * (1 - (1 - u) ** 3);
        pen.fade((1 - u) * 1.4 * Math.max(w, 0.4), () => {
          for (let n = 0; n < 14; n++) {
            const a = (n * TAU) / 14 + i,
              far = r * (n % 2 ? 1 : 0.62),
              sag = u * u * 26;
            pen.line([[x + Math.cos(a) * far * 0.72, top + Math.sin(a) * far * 0.72 + sag * 0.6], [x + Math.cos(a) * far, top + Math.sin(a) * far + sag]], 5, n % 2 ? color : hot);
          }
        });
      }
    },
  },
  hoverboard: {
    seconds: 6,
    shot: { k: 2 },
    move(p, k, d, w) {
      const s = Math.sin(k * 1.9);
      p.shift += s * 105 * w;
      p.y += (52 + Math.sin(k * 3.8) * 16) * w;
      p.rot += Math.cos(k * 1.9) * 0.15 * w;
      p.crouch += (0.32 + Math.sin(k * 3.8) * 0.12) * w;
      p.arm += w;
      p.aL += (1.5 + s * 0.4) * w;
      p.aR += (1.5 - s * 0.4) * w;
      p.lookX += Math.cos(k * 1.9) * w;
    },
    back({ pen, col }, k, d, w) {
      pen.fade(w, () => {
        pen.fade(0.35, () => pen.disc(0, 26, 116, col.eye, 14));
        for (const x of [-62, 62]) pen.shape(`M${x - 18} 12L${x} ${38 + Math.sin(k * 40 + x) * 7}L${x + 18} 12Z`, col.eyeHot);
        pen.shape("M-128 -8Q-112 16 -84 16H84Q112 16 128 -8Q108 2 84 2H-84Q-108 2 -128 -8Z", col.accentLow);
        pen.shape("M-128 -8Q-110 8 -84 8H84Q110 8 128 -8Q106 0 84 0H-84Q-106 0 -128 -8Z", col.accent);
      });
    },
  },
  cloak: {
    seconds: 5,
    shot: { k: 0.72 },
    move(p, k, d) {
      const gone = ease((k - 0.5) / 0.6) * (1 - ease((k - 3.3) / 0.5));
      p.alpha = 1 - gone * 0.93;
      p.shift += Math.sin(clamp((k - 1.2) / 2.1) * TAU) * 85;
      p.walk += gone * 0.7;
      p.phase += k * 11;
      p.lookX += k < 0.6 ? Math.sin(k * 14) : 0;
      p.y += Math.sin(clamp((k - 3.6) / 0.5) * Math.PI) * 26;
      p.happy = k > 3.6 ? 1 : 0;
    },
    ground({ pen, col }, k, d, w, s) {
      const gone = ease((k - 0.5) / 0.6) * (1 - ease((k - 3.3) / 0.5)),
        x = Math.sin(clamp((k - 1.2) / 2.1) * TAU) * 85;
      for (let i = 0; i < 16; i++) {
        const y = -14 - i * 20,
          wide = 46 + Math.sin(i * 0.9) * 26 + (i > 8 ? 34 : 0),
          q = Math.sin(k * 7 + i * 1.1);
        pen.fade(gone * (0.16 + Math.max(0, q) * 0.4), () => pen.line([[x - wide + q * 8, y], [x + wide + q * 8, y]], 3.4, i % 3 ? col.eye : col.eyeHot));
      }
    },
  },
  quake: {
    seconds: 4,
    shot: { k: 1.5 },
    move(p, k) {
      const up = clamp((k - 0.4) / 0.75),
        hit = clamp((k - 1.12) / 0.12) * Math.max(0, 1 - (k - 1.24) / 0.8),
        down = ease((k - 2.6) / 0.6);
      p.crouch += Math.sin(clamp(k / 0.5) * Math.PI) * 0.7 + hit * 0.8;
      p.y += (up < 1 ? Math.sin(up ** 0.9 * Math.PI) : 0) * 190;
      p.squash += hit * 0.08;
      p.shift += Math.sin(k * 60) * 5 * hit;
      p.arm += up * (1 - down);
      p.aL += (2 - 1.3 * ease((k - 1) / 0.25)) * up * (1 - down);
      p.aR += (2 - 1.3 * ease((k - 1) / 0.25)) * up * (1 - down);
      p.lid += hit * 0.4;
      p.land = k > 1.15 && k < 1.24;
    },
    ground({ pen, col }, k, d) {
      const t = k - 1.15;
      if (t < 0) return;
      const fade = 1 - ease((k - d + 0.8) / 0.7),
        grow = ease(t / 0.18);
      pen.fade(fade, () => {
        for (const s of [-1, 1])
          for (const [far, y] of [[210, 6], [160, 16], [180, -5]]) {
            const x = (n) => s * (30 + far * n * grow);
            pen.line([[x(0), 2], [x(0.3), y * 0.4 - 4], [x(0.55), y * 0.6 + 4], [x(1), y]], 6, "#0c0d11");
            pen.line([[x(0), 2], [x(0.3), y * 0.4 - 4], [x(0.55), y * 0.6 + 4]], 2.6, col.accent);
          }
      });
      for (let i = 0; i < 10; i++) {
        const q = t / (0.9 + (i % 3) * 0.12),
          x = Math.sin(i * 2.1) * (70 + q * 150);
        if (q < 1) pen.at(x, -(4 * q * (1 - q)) * (90 + (i % 4) * 34), k * 5 + i, () => pen.poly([[-10, -6], [3, -11], [12, -1], [5, 9], [-8, 7]], i % 2 ? "#6c7180" : "#8b91a1"));
      }
      if (t < 0.6) pen.fade((1 - t / 0.6) * 0.7, () => {
        pen.g.beginPath();
        pen.g.ellipse(0, 2, 60 + t * 380, 9 + t * 42, 0, 0, TAU);
        pen.g.lineWidth = 6;
        pen.g.strokeStyle = "#ffffff";
        pen.g.stroke();
      });
    },
  },
  blade: {
    seconds: 5,
    shot: { k: 1.1, units: 520, x: -40, y: -205 },
    move(p, k, d, w) {
      const a = swing(k);
      p.arm += w;
      p.long += 0.7 * w;
      p.aL += (1.5 + a * 0.55) * w;
      p.bL += 0.35 * w;
      p.aR += 0.8 * w;
      p.rot += a * 0.08 * w;
      p.crouch += (0.24 + Math.abs(a) * 0.1) * w;
      p.lookX -= 0.8 * w;
      p.lid += 0.25 * w;
    },
    hand({ pen, col }, [x, y], k, d, w) {
      const long = 175 * ease((k - 0.45) / 0.25) * ease((d - 0.4 - k) / 0.25),
        lean = (n) => -0.75 + swing(n) * 1.15;
      for (const [back, alpha] of [[0.09, 0.14], [0.06, 0.2], [0.03, 0.3]])
        if (long > 9) pen.at(x, y, lean(k - back), () => pen.fade(alpha, () => pen.line([[0, -18], [0, -18 - long]], 16, col.eye)));
      pen.at(x, y, lean(k), () => {
        if (long > 3) {
          pen.fade(0.35, () => pen.line([[0, -18], [0, -18 - long]], 24, col.eye));
          pen.line([[0, -18], [0, -18 - long]], 13, col.eye);
          pen.line([[0, -18], [0, -18 - long]], 6, "#ffffff");
        }
        pen.fade(w, () => {
          pen.slab(-7, -20, 14, 42, 5, "#c8ccd6", "#7f8696", 6);
          pen.box(-10, -22, 20, 8, 3, "#4a4d57");
          pen.disc(0, 2, 3.4, "#ff5470");
        });
      });
    },
  },
  singularity: {
    seconds: 6.6,
    shot: { k: 3, units: 560, y: -240 },
    move(p, k, d, w) {
      p.arm += w;
      p.long += 1.1 * w;
      p.aL += 1.85 * w;
      p.aR += 1.85 * w;
      p.bL += 0.85 * w;
      p.bR += 0.85 * w;
      p.lookY -= w;
      p.y += (18 + Math.sin(k * 2) * 6) * w;
      p.rot += Math.sin(k * 1.4) * 0.05 * w;
    },
    ground({ pen, col }, k, d, w) {
      const { g } = pen,
        y = -412,
        s = ease(w);
      for (let i = 0; i < 26; i++) {
        const q = 1 - ((k * 0.42 + i * 0.137) % 1),
          a = i * 2.4 + (1 - q) * 9,
          r = 34 + q * 250;
        pen.fade(w * Math.min(1, (1 - q) * 3), () => pen.disc(Math.cos(a) * r, y + Math.sin(a) * r * 0.62, 2.5 + q * 5, ["#ffb35c", "#ff6fae", "#8f7bff", col.eyeHot][i % 4]));
      }
      const disc = (from, to) => {
        for (const [r, wide, color] of [[92, 9, "#ff6f3c"], [74, 9, "#ffb35c"], [58, 6, "#fff0c4"]]) {
          g.beginPath();
          g.ellipse(0, y, r * s, r * 0.24 * s, -0.16, from, to);
          g.lineWidth = wide * s;
          g.strokeStyle = color;
          g.stroke();
        }
      };
      pen.fade(w, () => {
        disc(Math.PI, TAU);
        pen.fade(0.5, () => pen.disc(0, y, 50 * s, "#ffcf8a"));
        pen.disc(0, y, 44 * s, "#050508");
        disc(0, Math.PI);
      });
    },
  },
  timewarp: {
    seconds: 6.4,
    ghosts: true,
    shot: { k: 2.6, units: 520, y: -200 },
    move(p, k, d, w) {
      // Runs forward, freezes, then rewinds along the same path.
      const at = k < 2.6 ? k : k < 3.4 ? 2.6 : Math.max(0, 2.6 - (k - 3.4));
      p.shift += Math.sin(at * 3.6) * 92 * w;
      p.y += Math.abs(Math.sin(at * 7.2)) * 38 * w;
      p.rot += Math.cos(at * 3.6) * 0.12 * w;
      p.walk += 0.8 * w * (k > 2.6 && k < 3.4 ? 0 : 1);
      p.phase += at * 12;
      p.arm += w;
      p.aL += (1.4 + Math.sin(at * 7) * 0.5) * w;
      p.aR += (1.4 - Math.sin(at * 7) * 0.5) * w;
    },
    ground({ pen, col }, k, d, w) {
      const r = 186 * ease(w),
        hand = k < 2.6 ? k * 2.4 : k < 3.4 ? 6.24 : 6.24 - (k - 3.4) * 3.2;
      pen.at(0, -186, 0, () => {
        pen.fade(0.12 * w, () => pen.disc(0, 0, r, col.eye));
        pen.fade(0.75 * w, () => {
          pen.ring(0, 0, r, 5, col.eye);
          pen.ring(0, 0, r * 0.86, 2, col.eye);
          for (let i = 0; i < 12; i++) {
            const a = (i * TAU) / 12;
            pen.line([[Math.sin(a) * r * 0.88, -Math.cos(a) * r * 0.88], [Math.sin(a) * r * (i % 3 ? 0.95 : 0.99), -Math.cos(a) * r * (i % 3 ? 0.95 : 0.99)]], i % 3 ? 4 : 8, col.eyeHot);
          }
          pen.line([[0, 0], [Math.sin(hand) * r * 0.8, -Math.cos(hand) * r * 0.8]], 6, col.eyeHot);
          pen.line([[0, 0], [Math.sin(hand / 12) * r * 0.55, -Math.cos(hand / 12) * r * 0.55]], 9, col.eyeHot);
        });
      });
    },
  },
};

const swing = (k) => Math.sin(Math.max(0, k - 0.7) * 5.2) * clamp((k - 0.7) * 3);
// Bits of metal circling the droid. Half are drawn behind it and half in front.
function scrap({ pen, col }, k, w, front) {
  for (let i = 0; i < 12; i++) {
    const a = k * (2.2 + (i % 3) * 0.3) + i * 0.9;
    if (Math.sin(a) > 0 !== front) continue;
    const r = 330 - ease(w) * (160 - (i % 4) * 16),
      size = 0.85 + Math.sin(a) * 0.22;
    pen.fade(w, () =>
      pen.at(Math.cos(a) * r, -64 - ((i * 67) % 250) + Math.sin(a) * 18, k * 3 + i, () => {
        if (i % 3 === 0) {
          pen.ring(0, 0, 11, 7, "#c8ccd6");
          for (let n = 0; n < 6; n++) pen.line([[Math.cos(n * 1.047) * 13, Math.sin(n * 1.047) * 13], [Math.cos(n * 1.047) * 17, Math.sin(n * 1.047) * 17]], 6, "#c8ccd6");
        } else if (i % 3 === 1) {
          pen.line([[0, -4], [0, 16]], 7, "#8b91a1", "butt");
          pen.box(-10, -13, 20, 10, 3, "#c8ccd6");
        } else {
          pen.ring(0, 0, 9, 6, col.joint);
        }
      }, size, size),
    );
  }
}

export { ABILITIES };
