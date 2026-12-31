import { useEffect, useRef } from "react";
import { STARTER } from "./game.js";
import { drawSpark } from "./sparks.js";
import { drawThumb, mountDroid } from "./droid/stage.js";

// The droid is drawn live, so it never repeats itself. It arrives differently on every page load,
// watches the pointer, reacts to a tap, and holds still when Reduce Motion is on.
function Droid({ look, page, place = 0.5, roam, tall, mood, friendSide, eager, label }) {
  const host = useRef(null),
    stage = useRef(null);
  useEffect(() => {
    const box = host.current,
      canvas = document.createElement("canvas"),
      still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.append(canvas);
    const droid = (stage.current = mountDroid(canvas, {
      look,
      page,
      roam,
      tall,
      mood,
      friendSide,
      eager,
      still,
      place: typeof place === "function" ? place(box.clientWidth) : place,
    }));
    let visible = true;
    const wake = () => droid.setRunning(visible && !document.hidden),
      watcher = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        wake();
      }),
      sizer = new ResizeObserver(() => droid.resize(typeof place === "function" ? place(box.clientWidth) : place)),
      point = (event) => {
        const { target, clientX: x, clientY: y } = event,
          area = box.getBoundingClientRect(),
          inside = x >= area.left && x <= area.right && y >= area.top && y <= area.bottom;
        if (!(target instanceof Element) || target.closest("dialog") !== box.closest("dialog")) return;
        droid.point(x, y, inside && event.type === "pointerdown" && !target.closest("button, a, input"));
      };
    wake();
    watcher.observe(box);
    sizer.observe(box);
    document.addEventListener("visibilitychange", wake);
    addEventListener("pointerdown", point, { passive: true });
    addEventListener("pointermove", point, { passive: true });
    return () => {
      droid.stop();
      watcher.disconnect();
      sizer.disconnect();
      document.removeEventListener("visibilitychange", wake);
      removeEventListener("pointerdown", point);
      removeEventListener("pointermove", point);
      canvas.remove();
    };
  }, []);
  useEffect(() => stage.current?.dress(look), Object.values(look).map((item) => item.id));
  return <div ref={host} className="droid" role="img" aria-label={label || describe(look)} />;
}
function describe({ chassis, paint, accessory, friend }) {
  const extras = [accessory, friend].filter((item) => item.id !== STARTER[item.kind]).map((item) => item.name);
  return chassis.name + " droid in " + paint.name + (extras.length ? " with " + extras.join(" and ") : "");
}
// A portrait of one item, worn by your own droid.
function Portrait({ entry, look }) {
  const ref = useRef(null),
    round = entry.kind === "lens",
    plain = { ...look, accessory: undefined, friend: undefined, ability: undefined, chassis: entry.kind === "accessory" ? look.chassis : undefined };
  useEffect(() => drawThumb(ref.current, { ...plain, [entry.kind]: entry }, entry), [entry.id, look.paint.id, look.lens.id, look.chassis.id]);
  return <canvas ref={ref} className={round ? "swatch" : "portrait"} width={round ? 96 : 176} height={round ? 96 : 176} aria-hidden="true" />;
}
// A whole droid as it's dressed, small enough for a list.
function Avatar({ look }) {
  const ref = useRef(null);
  useEffect(() => drawThumb(ref.current, look, look.chassis), Object.values(look).map((item) => item.id));
  return <canvas ref={ref} className="avatar" width="168" height="168" aria-hidden="true" />;
}
// Six bits of a spark in its own colors.
function SparkSwatch({ entry }) {
  const ref = useRef(null);
  useEffect(() => {
    const g = ref.current.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 96, 96);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      g.setTransform(1, 0, 0, 1, 48 + Math.cos(a) * 29, 48 + Math.sin(a) * 29);
      if (entry.shape === "streak") g.rotate(a + Math.PI / 2);
      drawSpark(g, entry.shape, 6.4, entry.colors[i % entry.colors.length]);
    }
  }, [entry.id]);
  return <canvas ref={ref} className="swatch sparkSwatch" width="96" height="96" aria-hidden="true" />;
}

export { Droid, Avatar, Portrait, SparkSwatch };
