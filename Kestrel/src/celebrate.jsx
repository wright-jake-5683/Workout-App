import { useEffect, useRef } from "react";
import { FLIPS, FLOATY, drawSpark } from "./sparks.js";

const TAU = Math.PI * 2;
let touch = null;
if (typeof window < "u") {
  addEventListener("pointerdown", (event) => (touch = { x: event.clientX, y: event.clientY, at: Date.now() }), true);
}
function origin() {
  if (touch && Date.now() - touch.at < 1500) return touch;
  const box = document.activeElement?.getBoundingClientRect();
  return box?.width && box.width < innerWidth * 0.95
    ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    : { x: innerWidth / 2, y: innerHeight / 2 };
}

// Draws over everything, including open sheets, and never takes a tap.
function celebrate(canvas, { spark, amount, big = false, at = origin(), text = true }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
    ratio = Math.min(2, devicePixelRatio || 1),
    ctx = canvas.getContext("2d"),
    count = calm ? 0 : (big ? 54 : 16) * (spark.shape === "nova" ? 1.5 : 1),
    floaty = FLOATY.includes(spark.shape),
    bits = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * TAU + Math.random() * 0.5,
        speed = (big ? 210 : 120) * (0.45 + Math.random() * 0.9);
      return {
        x: at.x,
        y: at.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (floaty ? 30 : 90),
        size: (big ? 4.4 : 3.2) * (0.7 + Math.random() * 0.7),
        turn: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 9,
        life: 0.6 + Math.random() * (big ? 0.8 : 0.35),
        color: spark.colors[i % spark.colors.length],
      };
    }),
    run = { bits, at, began: performance.now(), length: big ? 1.5 : 1.05, spark, floaty, calm, label: text && amount ? "+" + amount : "" };
  canvas.runs = [...(canvas.runs || []).slice(-4), run];
  // Re-enter the top layer so the burst sits above a sheet opened since the last one.
  if (canvas.showPopover) {
    if (canvas.matches(":popover-open")) canvas.hidePopover();
    canvas.showPopover();
  }
  if (canvas.busy) return;
  canvas.busy = true;
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  let last = performance.now();
  const frame = (now) => {
    const step = Math.min(0.04, (now - last) / 1000);
    last = now;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    canvas.runs = canvas.runs.filter((entry) => (now - entry.began) / 1000 < entry.length);
    for (const entry of canvas.runs) {
      const age = (now - entry.began) / 1000,
        { shape } = entry.spark;
      for (const bit of entry.bits) {
        const left = 1 - age / bit.life;
        if (left <= 0) continue;
        bit.vx *= 1 - 2.1 * step;
        bit.vy = bit.vy * (1 - 1.6 * step) + (entry.floaty ? -70 : 330) * step;
        bit.x += bit.vx * step;
        bit.y += bit.vy * step;
        bit.turn += bit.spin * step;
        ctx.save();
        ctx.globalAlpha = Math.min(1, left * 2.2);
        ctx.strokeStyle = bit.color;
        ctx.translate(bit.x, bit.y);
        if (shape === "streak") {
          ctx.lineWidth = bit.size * 0.7;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-bit.vx * 0.055, -bit.vy * 0.055);
          ctx.stroke();
        } else {
          ctx.rotate(bit.turn);
          if (FLIPS.includes(shape)) ctx.scale(1, Math.cos(bit.turn * 2));
          drawSpark(ctx, shape, bit.size * (shape === "ember" ? left : 1), bit.color);
        }
        ctx.restore();
      }
      if (entry.label) {
        const rise = entry.calm ? 34 : 34 + 34 * (1 - (1 - Math.min(1, age / 0.7)) ** 3),
          x = Math.max(36, Math.min(innerWidth - 36, entry.at.x));
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (entry.length - age) * 3));
        ctx.font = "700 " + (entry.length > 1.2 ? 30 : 23) + "px DM, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 5;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#101112";
        ctx.fillStyle = "#ffcf5c";
        ctx.strokeText(entry.label, x, Math.max(34, entry.at.y - rise));
        ctx.fillText(entry.label, x, Math.max(34, entry.at.y - rise));
        ctx.restore();
      }
    }
    if (canvas.runs.length && canvas.isConnected) requestAnimationFrame(frame);
    else {
      canvas.busy = false;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (canvas.matches?.(":popover-open")) canvas.hidePopover();
    }
  };
  requestAnimationFrame(frame);
}

// Watches the bolt total, so every way of logging celebrates the same way.
function Celebration({ state, onCrate }) {
  const canvas = useRef(null),
    before = useRef(null);
  useEffect(() => {
    const reset = () => (before.current = null);
    window.addEventListener("kestrel-import", reset);
    return () => window.removeEventListener("kestrel-import", reset);
  }, []);
  useEffect(() => {
    const was = before.current,
      gained = was ? state.lifetime - was.lifetime : 0,
      fresh = was ? state.crates.filter((entry) => !was.seen.has(entry.id)) : [];
    before.current = {
      lifetime: state.lifetime,
      seen: new Set([...(was?.seen || []), ...state.crates.map((entry) => entry.id)]),
    };
    if (gained > 0) celebrate(canvas.current, { spark: state.look.spark, amount: gained, big: gained >= 15 });
    if (fresh.length) onCrate(fresh);
  }, [state]);
  return <canvas ref={canvas} className="celebration" popover="manual" aria-hidden="true" />;
}

export { Celebration, celebrate };
