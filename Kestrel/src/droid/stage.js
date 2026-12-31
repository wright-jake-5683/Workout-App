// Runs one droid on a canvas: idle life, moves, walking about, friend, ability and particles.
import { Pen, TAU, clamp, ease, lerp, palette } from "./pen.js";
import { ABILITIES } from "./abilities.js";
import { ACCESSORIES } from "./accessories.js";
import { CHASSIS, eye } from "./chassis.js";
import { CLIPS } from "./clips/index.js";
import { Flow, dealer, perform } from "./flow.js";
import { FRIENDS } from "./friends.js";
import { ENTRANCES, MOVES, pickEntrance, rest } from "./motion.js";

const pick = (table, item, fallback) => table[item?.id?.split("-")[1]] ?? table[fallback],
  between = (a, b) => a + Math.random() * (b - a),
  FADE = 0.38,
  // Where each body rests when it tips onto its rear (or, the other way, its front).
  PIVOT = { scout: 50, roller: 20, skimmer: 0, treads: 92, strider: 120, lynx: 84, titan: 54, wyvern: 44 };

// Draws a droid in pose `p` with its feet at (0, 0).
function drawDroid(pen, look, p, live, extra = {}) {
  const { g } = pen,
    wearing = pick(ACCESSORIES, look.accessory, "none"),
    { ability } = extra,
    body = look.chassis?.id.split("-")[1] || "scout",
    c = {
      pen,
      p,
      live,
      col: palette(look, live.t),
      t: live.t,
      sway: live.sway,
      lean: live.lean,
      roll: live.roll + p.roll,
      stepDir: live.stepDir,
      height: p.y,
      hands: [],
      handBase: [0, -160, 0],
      neck: (x, y, w) => wearing.neck && pen.at(x, y, 0, () => wearing.neck(c, w)),
      back: (x, y, tall) => wearing.back && pen.at(x, y, 0, () => wearing.back(c, tall)),
      wear({ top, eyes, ears }) {
        wearing.face?.(c, eyes);
        wearing.ears?.(c, ears, top[1]);
        if (wearing.head) pen.at(top[0], top[1], 0, () => wearing.head(c, top[2], top[3], top[4] || 0));
        ability?.def.face?.(c, eyes, ability.k, ability.d, ability.w, live);
      },
    };
  g.save();
  g.translate(p.shift, -p.y);
  const turn = Math.cos(live.facing + p.spin),
    wide = Math.abs(turn) < 0.14 ? 0.14 * (turn < 0 ? -1 : 1) : turn;
  g.scale(p.scale * wide * (1 + p.squash), p.scale * (1 - p.squash));
  if (p.flip) {
    g.translate(0, -150);
    g.rotate(p.flip);
    g.translate(0, 150);
  }
  if (p.pitch) {
    const x = PIVOT[body] * Math.sign(p.pitch);
    g.translate(x, 0);
    g.rotate(p.pitch);
    g.translate(-x, 0);
  }
  g.globalAlpha *= p.alpha;
  ability?.def.back?.(c, ability.k, ability.d, ability.w, live);
  if (p.flames) ABILITIES.rocket.back({ ...c, height: 99 }, live.t, 1, 1, live);
  if (p.rope) rope(c, false);
  pick(CHASSIS, look.chassis, "scout")(c);
  pen.at(...c.handBase, () => {
    if (!c.hands.length) return;
    if (p.bells > 0.05)
      for (const [x, y] of c.hands)
        pen.fade(p.bells, () => {
          pen.line([[x - 17, y], [x + 17, y]], 7, "#c8ccd6");
          for (const s of [-1, 1]) pen.slab(x + s * 21 - 7, y - 17, 14, 34, 5, c.col.accent, c.col.accentLow, 6);
        });
    // The bar passes behind the head.
    if (p.bar > 0.05)
      pen.fade(p.bar, () => {
        g.globalCompositeOperation = "destination-over";
        const [a, b] = c.hands,
          y = (a[1] + b[1]) / 2 - 6;
        pen.line([[a[0] - 52, y], [b[0] + 52, y]], 8, "#c8ccd6");
        for (const [x, s] of [[a[0], -1], [b[0], 1]]) {
          pen.box(x + s * 42 - 7, y - 36, 14, 72, 6, c.col.accent);
          pen.box(x + s * 56 - 6, y - 25, 12, 50, 5, c.col.frame);
        }
      });
    if (ability?.def.hand) ability.def.hand(c, c.hands[0], ability.k, ability.d, ability.w);
  });
  if (p.rope) rope(c, true);
  ability?.def.front?.(c, ability.k, ability.d, ability.w);
  g.restore();
}
function rope(c, front) {
  const { p, pen } = c,
    { a, w } = p.rope,
    near = Math.sin(a) < 0;
  // The rope starts behind the droid, passes overhead, and comes down in front.
  if (near !== front) return;
  const long = pickHands(c),
    v = Math.cos(a),
    ctrl = v > 0 ? v * ((long[0][1] * -1 + 10) / 0.75) : v * ((390 + long[0][1]) / 0.75);
  pen.fade(w, () => {
    const { g } = pen;
    g.beginPath();
    g.moveTo(...long[0]);
    g.bezierCurveTo(long[0][0] - 16, long[0][1] + ctrl, long[1][0] + 16, long[1][1] + ctrl, ...long[1]);
    g.lineWidth = 5.5;
    g.lineCap = "round";
    g.strokeStyle = c.col.joint;
    g.stroke();
  });
}
function pickHands(c) {
  if (c.hands.length) {
    const [x, y, r] = c.handBase,
      place = ([a, b]) => [x + a * Math.cos(r) - b * Math.sin(r), y + a * Math.sin(r) + b * Math.cos(r)];
    c.live.rope = c.hands.map(place);
  }
  return c.live.rope || [[-130, -170], [130, -170]];
}

function shadow(pen, x, high, wide = 124) {
  const k = 1 / (1 + Math.max(0, high) / 190);
  pen.fade(0.5 * k + 0.1, () => pen.disc(x, 5, wide * (0.55 + 0.45 * k), "#0b0c0f", 13 * (0.6 + 0.4 * k)));
}

/* `place` is where the droid lives across the canvas (0..1) and `roam` how far it may wander, `tall` is how many
   units fit in the height, and `mood` weights the moves. `eager` shows its ability right away and often, for previews. */
function mountDroid(canvas, { look, page = "hangar", place = 0.5, roam = 0.08, tall = 440, mood = "play", friendSide = -1, eager = false, still = false }) {
  const g = canvas.getContext("2d"),
    pen = new Pen(g),
    seeds = Array.from({ length: 6 }, () => Math.random() * 100),
    names = Object.keys(MOVES),
    shared = mood === "gym" ? [...names.filter((name) => MOVES[name].gym), "hop", "wave", "stretch", "dance", "spin"] : [...names.filter((name) => !MOVES[name].gym), "curls", "squats", "rope", "box"],
    flow = new Flow(),
    decks = {};
  let width = 1,
    height = 1,
    unit = 1,
    frame = 0,
    last = 0,
    running = false,
    acts = [],
    ability = null,
    bits = [],
    trail = [],
    gaze = { x: 0, y: 0, until: 0 },
    pointer = null,
    nextBlink = 1.5,
    blinkAt = -9,
    nextMove = still ? Infinity : 0,
    nextAbility = eager ? 0 : between(6, 14),
    nextStroll = between(7, 12),
    lastBob = 0;
  const live = {
      t: Math.random() * 20,
      x: 0,
      goal: 0,
      speed: 0,
      facing: 0,
      faceGoal: 0,
      home: 0,
      sway: 0,
      swaySpeed: 0,
      lean: 0,
      roll: 0,
      phase: 0,
      stepDir: 1,
      lookX: 0,
      lookY: 0,
      emit(n, bit) {
        for (let i = 0; i < n && bits.length < 120; i++) bits.push({ grow: 0, alpha: 1, ...bit, x: live.x + bit.x, age: 0 });
      },
    },
    began = live.t,
    friend = { x: 170 * friendSide, y: 0, vx: 0, vy: 0, roll: 0, dir: 1, hopAt: -9 },
    span = () => width / unit,
    edge = () => span() * roam;

  // Every body has moves of its own, mixed with the ones they all share. "rest" is what it does between exercises.
  function deck(use) {
    const body = CLIPS[look.chassis?.id.split("-")[1]] ? look.chassis.id.split("-")[1] : "scout",
      clips = CLIPS[body];
    return (decks[use + body] ||= { clips, deal: dealer([...Object.keys(clips).filter((name) => use === "play" || (use === "rest" ? !clips[name].gym : clips[name][use])), ...(use === "tap" ? ["hop", "spin", "wave", "backflip", "shimmy", "bounce"] : use === "rest" ? [] : shared)], use + "-" + body) });
  }
  function move(use, name) {
    const { clips, deal } = deck(use),
      next = deal();
    if (!clips[next]) return start(MOVES[next], name || next);
    // Now and then it turns to face the other way first.
    if (!name && Math.random() < 0.28) live.home = live.home ? 0 : Math.PI;
    startClip(clips[next], name || next);
  }
  function startClip(clip, name) {
    const r = perform();
    acts.push({ clip: true, def: clip, name, k: 0, d: clip.d, r });
  }
  function start(def, name, seconds) {
    acts.push({
      def,
      name,
      k: 0,
      d: seconds ?? def.seconds * between(0.92, 1.12),
      r: { side: Math.random() < 0.5 ? -1 : 1, speed: between(0.85, 1.18), size: between(0.8, 1.2) },
    });
  }
  function useAbility() {
    const def = pick(ABILITIES, look.ability, "none");
    if (def && !ability) ability = { def, k: 0, d: def.seconds };
    return !!def;
  }
  function enter(name) {
    const def = ENTRANCES[name];
    live.x = def.from ? def.from * (span() * (def.from > 0 ? 1 - place : place) + 130) : 0;
    live.goal = 0;
    start(def, name, def.seconds);
    acts[0].entrance = true;
    friend.x = live.x + 230 * friendSide * (def.from ? 1 : 1.6);
    nextMove = live.t + def.seconds + (def.from ? 2.6 : 0.5);
  }

  function step(dt) {
    live.t += dt;
    const { t } = live,
      age = t - began,
      p = rest();
    // Walking eases off as it nears its mark, and faces where it's going.
    const gap = live.goal - live.x,
      want = Math.abs(gap) < 2 ? 0 : clamp(gap * 2.2, -150, 150) * (Math.abs(gap) > 260 ? 1.5 : 1);
    live.speed += (want - live.speed) * Math.min(1, dt * 5);
    live.x += live.speed * dt;
    if (Math.abs(live.speed) > 24) live.faceGoal = live.speed > 0 ? Math.PI : 0;
    else if (Math.abs(gap) < 3 && live.faceGoal !== live.home && (t > nextMove - 0.4 || acts.some((act) => act.clip))) live.faceGoal = live.home;
    live.facing += (live.faceGoal - live.facing) * Math.min(1, dt * 7);
    const heading = Math.cos(live.facing) < 0 ? -1 : 1;
    // Wheels, balls and treads turn the way the droid is going, whichever way it faces.
    live.roll += live.speed * heading * dt;
    live.lean += (clamp(live.speed / 1100, -0.2, 0.2) * heading - live.lean) * Math.min(1, dt * 6);
    live.phase += (Math.abs(live.speed) * dt) / 19;
    live.stepDir = 1;
    p.walk = clamp(Math.abs(live.speed) / 95);
    p.phase = live.phase;
    p.rot += live.lean;
    p.crouch += Math.abs(Math.sin(live.phase)) * 0.09 * p.walk;

    // Idle: breathing and drifting from waves that never line up the same way twice.
    const wave = (i, f) => Math.sin(t * f + seeds[i]) * 0.6 + Math.sin(t * f * 1.73 + seeds[i] * 2.1) * 0.4;
    p.crouch += 0.075 + Math.sin(t * 1.9) * 0.055;
    p.head += wave(0, 0.61) * 0.085 - 0.02;
    p.hx += wave(1, 0.47) * 6;
    p.hy += Math.sin(t * 1.9 - 0.7) * 3.4;
    p.rot += wave(2, 0.39) * 0.022;
    p.shift += wave(3, 0.33) * 4;
    p.bx += wave(4, 0.42) * 5;
    if (t > gaze.until) gaze = { x: between(-1, 1), y: between(-0.6, 0.6), until: t + between(0.7, 2.8) };
    const watch = pointer && t < pointer.until ? pointer : null,
      seen = watch ? { x: clamp((watch.x - live.x) / 210, -1, 1), y: clamp((watch.y + 240) / 190, -1, 1) } : gaze;
    live.lookX += (seen.x * (watch ? heading : 1) - live.lookX) * Math.min(1, dt * 11);
    live.lookY += (seen.y - live.lookY) * Math.min(1, dt * 11);
    // A clip that aims the eyes takes over from idle glances, but not from a pointer.
    const free = watch ? 1 : 1 - flow.own;
    p.lookX += live.lookX * free;
    p.lookY += live.lookY * free;
    p.head += live.lookX * 0.035;
    if (t > nextBlink) {
      blinkAt = t;
      nextBlink = t + (Math.random() < 0.22 ? 0.32 : between(1.8, 5));
    }
    p.lid += Math.sin(clamp((t - blinkAt) / 0.17) * Math.PI);

    // What to do next
    const busy = acts.some((act) => act.k < act.d - FADE) || ability || Math.abs(gap) > 30;
    if (!busy && t > nextMove) {
      if (age > nextAbility && useAbility()) nextAbility = age + (eager ? between(6, 8) : between(20, 32));
      else if (age > nextStroll && roam) {
        const far = edge();
        live.goal = live.goal > far * 0.3 ? between(-far, -far * 0.2) : live.goal < -far * 0.3 ? between(far * 0.2, far) : between(-far, far);
        nextStroll = age + between(10, 18);
      } else move(mood !== "gym" ? "play" : Math.random() < 0.6 ? "gym" : "rest");
      // Half the time the next move flows straight on. Otherwise it stands and breathes for a moment.
      const { d = 0 } = acts.at(-1) || {};
      nextMove = t + d + (Math.random() < 0.5 ? -FADE : between(0.3, 1.8));
    }
    for (const act of acts) {
      act.k += dt * (act.clip ? act.r.speed : 1);
      if (act.clip) {
        for (const [at, kind, x, y] of act.def.cue || []) if (at > act.k - dt * act.r.speed && at <= act.k) puff(kind, x, y, heading);
        continue;
      }
      const { k, d } = act,
        w = act.entrance ? 1 : ease(k / FADE) * ease((d - k) / FADE);
      act.def.run(p, Math.min(k, d), d, w, act.r);
    }
    flow.apply(p, acts.filter((act) => act.clip), dt, Math.cos(live.facing));
    // Feet step and wheels turn whenever a clip carries the droid along.
    if (p.y < 6 && Math.abs(flow.speed) > 4) {
      p.walk = clamp(p.walk + Math.abs(flow.speed) / 95);
      live.phase += (Math.abs(flow.speed) * dt) / 19;
      if (Math.abs(flow.speed) > Math.abs(live.speed)) live.stepDir = flow.speed * heading > 0 ? -1 : 1;
    }
    live.roll += flow.speed * heading * dt;
    // Loose arms swing behind the body.
    p.aL -= live.sway * 0.45;
    p.aR += live.sway * 0.45;
    acts = acts.filter((act) => act.k < act.d);
    if (ability) {
      ability.k += dt;
      ability.w = ease(ability.k / 0.5) * ease((ability.d - ability.k) / 0.5);
      if (ability.k >= ability.d) {
        ability = null;
        nextMove = t + 0.6;
      } else ability.def.move(p, ability.k, ability.d, ability.w);
    }
    if (p.runs) live.roll -= dt * 260 * p.runs;
    p.lid = clamp(p.lid);
    p.lookX = clamp(p.lookX, -1.3, 1.3);
    p.lookY = clamp(p.lookY, -1.3, 1.3);

    // Antennas, scarves and ears trail behind the body.
    const push = p.head * 0.9 + p.rot * 0.7 + (p.shift + p.bx + live.x) * 0.008 - p.y * 0.0016,
      pull = (push - (live.push ?? push)) / Math.max(dt, 0.004);
    live.push = push;
    live.swaySpeed += (-live.sway * 150 - live.swaySpeed * 8 - clamp(pull, -9, 9) * 5) * dt;
    live.sway = clamp(live.sway + live.swaySpeed * dt, -0.8, 0.8);

    effects(p, dt);
    moveFriend(p, dt);
    live.pose = p;
  }

  // Particles a clip calls for. x and y are in the droid's own space, facing left.
  function puff(kind, x = 0, y = -4, heading) {
    const p = live.pose || rest(),
      at = { x: p.shift + x * heading, y: y - p.y },
      many = { dust: 6, steam: 4, spark: 8, smoke: 5, ember: 9 }[kind] || 1,
      { eye } = palette(look, live.t);
    for (let i = 0; i < many; i++) {
      const near = { x: at.x + between(-14, 14), y: at.y + between(-8, 8) };
      live.emit(
        1,
        {
          dust: { ...near, x: at.x + between(-60, 60), vx: between(-120, 120), vy: between(6, 44), size: between(6, 12), color: "#8d9099", life: between(0.4, 0.8), grow: 16, alpha: 0.3 },
          steam: { ...near, vx: between(-46, 46), vy: between(50, 120), size: between(7, 13), color: "#dfe5ee", life: between(0.6, 1.1), grow: 18, alpha: 0.32 },
          spark: { ...near, vx: between(-210, 210), vy: between(-30, 210), size: between(3, 6), color: i % 2 ? "#ffcf5c" : eye, life: between(0.3, 0.7) },
          smoke: { ...near, vx: between(-120, -50) * heading, vy: between(10, 60), size: between(8, 15), color: "#8d9099", life: between(0.7, 1.2), grow: 20, alpha: 0.35 },
          ember: { ...near, vx: between(-340, -150) * heading, vy: between(-40, 60), size: between(6, 13), color: i % 3 ? "#ff7a2e" : "#ffe08a", life: between(0.35, 0.65), grow: 8 },
          note: { ...at, vx: between(-20, 20), vy: 62, size: 34, color: eye, life: 1.3, text: Math.random() < 0.5 ? "\u266A" : "\u266B" },
          heart: { ...at, vx: between(-18, 18), vy: 56, size: 30, color: "#ff6f7d", life: 1.4, text: "\u2665" },
          zz: { ...at, vx: 16, vy: 40, size: 26, color: "#c9d2e6", life: 1.9, text: "z", grow: 9 },
        }[kind],
      );
    }
  }

  function effects(p, dt) {
    const dust = (n, power = 1) => {
      for (let i = 0; i < n; i++) live.emit(1, { x: p.shift + between(-90, 90), y: -2, vx: between(-130, 130) * power, vy: between(8, 46), size: between(6, 12), color: "#8d9099", life: between(0.4, 0.8), grow: 16, alpha: 0.3 });
    };
    if (p.land || (lastBob > 26 && p.y < 5)) dust(p.land ? 3 : 7, clamp(lastBob / 60, 0.5, 1));
    if (lastBob <= 26 || p.y < 5 || p.y > lastBob) lastBob = p.y;
    if (p.skid) dust(1);
    if (p.sneeze) live.emit(3, { x: -120, y: -230, vx: between(-320, -120), vy: between(-60, 70), size: 5, color: "#ffcf5c", life: 0.6 });
    if (p.zz && Math.random() < dt * 1.5) live.emit(1, { x: -40, y: -330, vx: 16, vy: 40, size: 26, color: "#c9d2e6", life: 1.9, text: "z", grow: 9 });
    if (p.notes > 0.8 && Math.random() < dt * 2.4) live.emit(1, { x: between(-150, 150), y: between(-330, -200), vx: between(-20, 20), vy: 58, size: 34, color: palette(look, live.t).eye, life: 1.3, text: Math.random() < 0.5 ? "\u266A" : "\u266B" });
    for (const b of bits) {
      b.age += dt;
      b.x += b.vx * dt;
      b.y -= b.vy * dt;
      b.vx *= 1 - 1.8 * dt;
      b.size += b.grow * dt;
    }
    bits = bits.filter((b) => b.age < b.life);
  }

  // The friend trails the droid on a soft leash and hops along a beat later.
  function moveFriend(p, dt) {
    const def = pick(FRIENDS, look.friend, "none");
    if (!def) return;
    const { t } = live,
      goal = live.x + p.shift * 0.15 + friendSide * (def.air ? 176 + Math.sin(t * 0.7) * 26 : 172),
      high = def.air ? -228 + Math.sin(t * 1.9) * 15 + Math.sin(t * 0.83) * 24 - p.y * 0.35 : 0;
    friend.vx += ((goal - friend.x) * 11 - friend.vx * 5.4) * dt;
    friend.x += friend.vx * dt;
    if (!friend.landed) (friend.y = high - 60), (friend.landed = true);
    if (def.air) {
      friend.vy += ((high - friend.y) * 12 - friend.vy * 5) * dt;
      friend.y += friend.vy * dt;
    } else {
      if (p.y > 30 && t - friend.hopAt > 0.75) friend.hopAt = t + 0.12;
      friend.y = -hop01((t - friend.hopAt) / 0.55) * 42;
    }
    friend.roll += friend.vx * dt;
    if (Math.abs(friend.vx) > 26) friend.dir = friend.vx > 0 ? -1 : 1;
    else if (friendSide < 0) friend.dir = -1;
    friend.turn = lerp(friend.turn ?? friend.dir, friend.dir, Math.min(1, dt * 7));
    friend.glee = p.happy > 0.5 || !!ability;
  }

  function draw() {
    const p = live.pose,
      dx = width * place,
      ground = height - 22 * unit;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);
    g.translate(dx, ground);
    g.scale(unit, unit);
    const pal = palette(look, live.t),
      friendly = pick(FRIENDS, look.friend, "none");
    shadow(pen, live.x + p.shift, p.y, 124 * p.scale);
    if (friendly) shadow(pen, friend.x, friendly.air ? 150 : -friend.y, 44);
    if (p.beam) {
      pen.fade(p.beam * 0.5, () => pen.box(live.x - 120, -620, 240, 626, 30, pal.eye));
      pen.fade(p.beam * 0.8, () => pen.box(live.x - 60, -620, 120, 626, 30, pal.eyeHot));
    }
    g.save();
    g.translate(live.x, 0);
    const scene = { pen, col: pal, height: p.y };
    if (ability) ability.def.ground?.(scene, ability.k, ability.d, ability.w, live);
    if (ability?.def.ghosts) {
      trail.unshift({ ...p });
      trail.length = Math.min(trail.length, 26);
      for (const n of [24, 16, 8]) if (trail[n]) pen.fade((0.42 - n * 0.012) * ability.w, () => drawDroid(pen, look, { ...trail[n] }, live));
    } else trail = [];
    drawDroid(pen, look, p, live, { ability });
    g.restore();
    if (friendly) {
      const turn = friend.turn ?? 1;
      pen.at(friend.x, friend.y, friendly.air ? clamp(friend.vx / 900, -0.25, 0.25) : 0, () => friendly.draw(pen, { t: live.t, vx: friend.vx, roll: friend.roll * (turn < 0 ? -1 : 1), dir: 1, glee: friend.glee }, pal), Math.abs(turn) < 0.15 ? 0.15 : turn, 1);
    }
    for (const b of bits)
      pen.fade(b.alpha * Math.min(1, (1 - b.age / b.life) * 1.8), () => {
        if (!b.text) return pen.disc(b.x, b.y, b.size, b.color);
        g.font = `700 ${b.size}px DM, sans-serif`;
        g.fillStyle = b.color;
        g.fillText(b.text, b.x, b.y);
      });
  }

  function resize(at) {
    if (at != null) place = at;
    const box = canvas.getBoundingClientRect(),
      ratio = Math.min(2, window.devicePixelRatio || 1);
    if (!box.width || !box.height) return;
    width = canvas.width = Math.round(box.width * ratio);
    height = canvas.height = Math.round(box.height * ratio);
    unit = height / tall;
    canvas.unit = unit / ratio;
    if (live.pose) draw();
  }
  function tick(now) {
    frame = 0;
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(dt);
    draw();
    frame = requestAnimationFrame(tick);
  }
  function setRunning(on) {
    if (still) return;
    if (on && !running) {
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!on) {
      running = false;
      cancelAnimationFrame(frame);
    }
  }

  resize();
  if (still) {
    step(0.001);
    live.pose = { ...live.pose, lid: 0 };
    friend.x = 172 * friendSide;
    draw();
  } else {
    canvas.entrance = pickEntrance(page);
    enter(canvas.entrance);
    step(0.001);
    draw();
  }
  return {
    resize,
    setRunning,
    // Used by the checks to run time forward without waiting for it.
    advance(seconds, onFrame) {
      for (let s = 0; s < seconds; s += 1 / 60) {
        step(1 / 60);
        onFrame?.(live, acts, ability);
      }
      draw();
    },
    force(name) {
      const { clips } = deck("play");
      acts = [];
      if (clips[name]) startClip(clips[name], name);
      else start(MOVES[name] || ENTRANCES[name], name);
    },
    dress(next) {
      const changed = Object.keys(next).find((kind) => next[kind]?.id !== look[kind]?.id);
      look = next;
      if (!changed) return;
      if (still) return draw();
      if (changed === "ability") {
        ability = null;
        useAbility();
      } else if (!ability && !acts.some((act) => act.entrance || act.name === "react")) start(MOVES[changed === "chassis" ? "spin" : "bounce"], "react");
    },
    // Looks toward a touch, and reacts when it lands on the droid.
    point(x, y, tapped) {
      const box = canvas.getBoundingClientRect(),
        at = { x: (x - box.left) / canvas.unit - (box.width * place) / canvas.unit, y: (y - box.top - box.height) / canvas.unit };
      pointer = { ...at, until: live.t + 1.6 };
      if (!tapped || still || Math.abs(at.x - live.x) > 140 || acts.some((act) => act.entrance)) return;
      if (ability || acts.some((act) => act.name === "poke")) return;
      if (!useAbility()) move("tap", "poke");
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
    },
  };
}
const hop01 = (k) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));

// A still portrait of one item for the collection.
function drawThumb(canvas, look, item) {
  const g = canvas.getContext("2d"),
    pen = new Pen(g),
    { width, height } = canvas,
    name = item.id.split("-")[1],
    live = { t: 1.2, sway: 0, lean: 0, roll: 12, facing: 0, stepDir: 1, emit() {} },
    p = rest();
  p.crouch = 0.08;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, width, height);
  const frame = (units, x, y) => {
    const u = height / units;
    g.setTransform(u, 0, 0, u, width / 2 - x * u, height * 0.5 - y * u);
  };
  if (name === "none") {
    frame(100, 0, 0);
    pen.ring(0, 0, 20, 5, "#6d7078");
    pen.line([[-13, 13], [13, -13]], 5, "#6d7078");
  } else if (item.kind === "lens") {
    frame(76, 0, 0);
    eye({ pen, p, t: live.t, col: palette(look, live.t) }, 0, 0, 38);
  } else if (item.kind === "friend") {
    const def = FRIENDS[name];
    frame(150, name === "kes" ? 10 : ["ember", "phoenix", "axolotl", "fox"].includes(name) ? 14 : 0, def.air ? -6 : -40);
    def.draw(pen, { t: 1.2, vx: 0, roll: 0, dir: 1, glee: false }, palette(look, 1.2));
  } else if (item.kind === "accessory") {
    const { low, wide, tall } = ACCESSORIES[name];
    if (wide) frame(440, 6, -185);
    else if (tall) frame(450, 20, -205);
    else frame(low ? 260 : 300, -16, low ? -196 : -282);
    drawDroid(pen, look, p, live);
  } else if (item.kind === "ability") {
    const def = ABILITIES[name],
      { k = def.seconds * 0.45, units = 440, x = 0, y } = def.shot || {},
      ability = { def, k, d: def.seconds, w: 1 };
    def.move(p, k, def.seconds, 1);
    p.shift *= 0.3;
    frame(units, x, y ?? -170 - p.y * 0.8);
    def.ground?.({ pen, col: palette(look, 1.2), height: p.y }, k, def.seconds, 1, live);
    if (def.ghosts) for (const [far, a] of [[-90, 0.2], [-50, 0.4]]) pen.fade(a, () => drawDroid(pen, look, { ...p, shift: p.shift + far }, live));
    drawDroid(pen, look, p, live, { ability });
  } else {
    frame(name === "wyvern" ? 410 : 390, name === "wyvern" ? 30 : 0, -168);
    drawDroid(pen, look, p, live);
  }
}

export { mountDroid, drawThumb, drawDroid };
