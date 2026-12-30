import { createContext, useContext, useState, useRef, useEffect } from "react";
import {
  PlayIcon,
  CirclePlayIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  XIcon,
  PauseIcon,
  RotateCcwIcon,
  OrbitIcon,
  ChevronDownIcon,
} from "lucide-react";
import { demoEngine } from "./engine.js";
import { DEMOS, demoForMove, demosForClass, stepPhase, stepAt } from "./library.js";

const UNUSED_ARC = Array.from(
  {
    length: 9,
  },
  (e, a) => {
    const t = ((a - 4) * Math.PI) / 8;
    return [(1 + Math.sin(t)) * 0.5, Math.cos(t)];
  },
);
const CAST = demoEngine.names;
function athleteOfDay(e, a) {
  const t = Math.floor(Date.parse(a + "T00:00:00Z") / 864e5),
    l = DEMOS.findIndex((o) => o.id === e.id);
  return (((t + l) % CAST.length) + CAST.length) % CAST.length;
}
function mountDemo(e, a, t = 0) {
  return demoEngine.mount(e, a, t);
}
const DemoDate = createContext("1970-01-01");
function useAthlete(e) {
  const a = useContext(DemoDate);
  return e ? athleteOfDay(e, a) : 0;
}
const DemoContext = createContext(() => {}),
  useOpenDemo = () => useContext(DemoContext);
function DemoProvider({ children, date }) {
  const [t, l] = useState(null);
  return (
    <DemoDate.Provider value={date}>
      <DemoContext.Provider value={l}>
        {children}
        {t && <DemoSheet request={t} close={() => l(null)} />}
      </DemoContext.Provider>
    </DemoDate.Provider>
  );
}
function DemoButton({ move }) {
  const a = useContext(DemoContext),
    t = demoForMove(move);
  return t ? (
    <button
      type="button"
      className="watchDemo"
      aria-label={"Watch " + t.name + " demo"}
      onClick={() =>
        a({
          demo: t,
        })
      }
    >
      <PlayIcon fill="currentColor" />
      Demo
    </button>
  ) : null;
}
function BrowseDemos() {
  const e = useContext(DemoContext);
  return (
    <button type="button" className="browseDemos panel" onClick={() => e({})}>
      <CirclePlayIcon />
      <span>
        Exercise demos
        <small>
          {DEMOS.length}
          {" animations \xB7 Rotate and slow down"}
        </small>
      </span>
      <ChevronRightIcon />
    </button>
  );
}
function ClassDemoButton({ title }) {
  const a = useContext(DemoContext);
  return demosForClass(title).length ? (
    <button
      className="secondary"
      type="button"
      onClick={() =>
        a({
          group: title,
        })
      }
    >
      <CirclePlayIcon />
      View sample movements
    </button>
  ) : null;
}
function DemoPicker({ move, change }) {
  return (
    <div className="linkDemo">
      <label>
        Exercise demo
        <select value={move.demo ?? ""} onChange={(t) => change(t.target.value)}>
          <option value="">Match by name</option>
          <option value="none">No demo</option>
          {DEMOS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <DemoButton move={move} />
    </div>
  );
}
function DemoThumb({ d: e }) {
  const a = useAthlete(e),
    t = useRef(null);
  useEffect(() => {
    const l = t.current,
      o = () => mountDemo(l, e, a)(stepPhase(e.id, 1), 0);
    if (!("IntersectionObserver" in window)) {
      o();
      return;
    }
    const s = new IntersectionObserver((u) => {
      if (u.some((n) => n.isIntersecting)) {
        s.disconnect();
        o();
      }
    });
    s.observe(l);
    return () => s.disconnect();
  }, [e, a]);
  return <canvas width="168" height="126" ref={t} aria-hidden="true" />;
}
const DEMO_FILTERS = ["All", ...new Set(DEMOS.map((e) => e.category))];
function DemoSheet({ request, close }) {
  const [t, l] = useState(request.demo),
    [o, s] = useState("All"),
    [u, n] = useState(""),
    r = useRef(null),
    d = useRef(0),
    f = request.group
      ? demosForClass(request.group)
      : DEMOS.filter(
          (c) =>
            (o === "All" || c.category === o) &&
            c.name.toLowerCase().replaceAll("\u2019", "'").includes(u.trim().toLowerCase().replaceAll("\u2019", "'")),
        ),
    x = t?.name || request.group || "Exercise demos",
    y = t && !request.demo ? () => l(undefined) : undefined;
  useEffect(() => {
    const c = r.current,
      B = document.body.style.overflow;
    c.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      c.close();
      document.body.style.overflow = B;
    };
  }, []);
  useEffect(() => {
    r.current.scrollTop = t ? 0 : d.current;
  }, [t]);
  return (
    <dialog
      ref={r}
      className="demoSheet"
      aria-label={x}
      onCancel={(c) => {
        c.preventDefault();
        (y || close)();
      }}
      onClick={(c) => {
        if (c.target === r.current) {
          close();
        }
      }}
    >
      <div className="sheettop row">
        {y && (
          <button className="circle" aria-label="Back to demos" onClick={y}>
            <ChevronLeftIcon />
          </button>
        )}
        <h2>{x}</h2>
        <button className="circle" aria-label="Close demos" onClick={close}>
          <XIcon />
        </button>
      </div>
      {t ? (
        <DemoPlayer d={t} />
      ) : (
        <div className="demoLibrary">
          {request.group ? (
            <p>These examples show movements you can practice. Your instructor’s routine may vary.</p>
          ) : (
            <>
              <input
                aria-label="Search exercises"
                type="search"
                placeholder="Search exercises"
                value={u}
                onChange={(c) => n(c.target.value)}
              />
              <div className="demoFilters">
                {DEMO_FILTERS.map((c) => (
                  <button key={c} onClick={() => s(c)} aria-pressed={o === c}>
                    {c}
                  </button>
                ))}
              </div>
            </>
          )}
          {!f.length && <p>No matching exercises. Try a shorter name or select All.</p>}
          <div className="list">
            {f.map((c) => (
              <button
                key={c.id}
                className="demoResult"
                onClick={() => {
                  d.current = r.current.scrollTop;
                  l(c);
                }}
              >
                <DemoThumb d={c} />
                <span>
                  {c.name}
                  <small>
                    {c.category}
                    {" \xB7 "}
                    {Math.ceil(c.seconds)}
                    {" sec"}
                  </small>
                </span>
                <CirclePlayIcon />
              </button>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
function DemoPlayer({ d: e }) {
  const a = useAthlete(e),
    [t, l] = useState(0),
    o = (a + t) % CAST.length,
    s = useRef(null),
    u = useRef(null),
    n = useRef(0),
    r = useRef(0),
    d = useRef(null),
    [f, x] = useState(0),
    [y, c] = useState(1),
    [B, S] = useState("Auto"),
    [_, h] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches),
    L = useRef(() => {});
  useEffect(() => {
    const A = mountDemo(s.current, e, o);
    L.current = () => {
      A(n.current, r.current);
      u.current.value = String(Math.round(n.current * 1e3));
      x(stepAt(e.id, n.current));
    };
    L.current();
    return () => {
      L.current = () => {};
    };
  }, [e, o]);
  useEffect(() => {
    if (!_) {
      return;
    }
    let A = 0,
      W = performance.now();
    function M(E) {
      if (E - W >= 32) {
        const z = Math.min(E - W, 90);
        W = E;
        n.current = (n.current + (z * y) / 1e3 / e.seconds) % 1;
        L.current();
      }
      A = requestAnimationFrame(M);
    }
    A = requestAnimationFrame(M);
    return () => cancelAnimationFrame(A);
  }, [e, _, y]);
  function v(A, W = false) {
    h(W);
    n.current = A;
    L.current();
  }
  function I(A) {
    r.current = A === "Auto" ? 0 : (A === "Front" ? 90 : A === "Back" ? -90 : 0) - e.view.yaw;
    S(A);
    L.current();
  }
  return (
    <div className="demoPlayer">
      <div className="demoStage">
        <canvas
          width="672"
          height="504"
          ref={s}
          role="img"
          aria-label={e.name + " demonstration. The three steps below describe the movement."}
          onPointerDown={(A) => {
            if (A.isPrimary) {
              d.current = {
                x: A.clientX,
                a: r.current,
                id: A.pointerId,
              };
              A.currentTarget.setPointerCapture(A.pointerId);
            }
          }}
          onPointerMove={(A) => {
            const W = d.current;
            if (!(!W || W.id !== A.pointerId)) {
              r.current = W.a + ((W.x - A.clientX) * 265) / A.currentTarget.clientWidth;
              S("Custom");
              L.current();
            }
          }}
          onLostPointerCapture={() => {
            d.current = null;
          }}
        />
        <div className="demoBadge">
          {"3D \xB7 "}
          {e.category}
        </div>
      </div>
      <div className="demoControls">
        <input
          ref={u}
          type="range"
          min="0"
          max="1000"
          defaultValue="0"
          aria-label="Move through the demonstration"
          onChange={(A) => v(+A.currentTarget.value / 1e3)}
        />
        <div className="row">
          <button className="circle demoPlay" aria-label={_ ? "Pause demo" : "Play demo"} onClick={() => h(!_)}>
            {_ ? <PauseIcon fill="currentColor" /> : <PlayIcon fill="currentColor" />}
          </button>
          <button className="circle" aria-label="Replay demo" onClick={() => v(0, true)}>
            <RotateCcwIcon />
          </button>
          <button className="demoSpeed" aria-pressed={y === 0.5} aria-label="Half speed" onClick={() => c(y === 1 ? 0.5 : 1)}>
            {y === 1 ? "1\xD7" : "0.5\xD7"}
          </button>
          <label className="cameraControl">
            <OrbitIcon />
            {B === "Auto" ? "Angle" : B}
            <ChevronDownIcon />
            <select aria-label="Camera angle" value={B} onChange={(A) => I(A.target.value)}>
              <option value="Auto">Recommended</option>
              <option value="Side">Side</option>
              <option value="Front">Front</option>
              <option value="Back">Back</option>
              {B === "Custom" && (
                <option disabled value="Custom">
                  Custom view
                </option>
              )}
            </select>
          </label>
        </div>
      </div>
      <button
        className="castSwap"
        type="button"
        onClick={() => l((A) => (A + 1) % CAST.length)}
        aria-label={"Switch athlete, currently " + CAST[o]}
      >
        <span aria-live="polite">{CAST[o]}</span>
        {" Switch athlete "}
        <RotateCcwIcon size={15} />
      </button>
      <p className="demoHint">Drag to rotate · Tap a step to pause there</p>
      <div className="demoSteps">
        {e.steps.map((A, W) => (
          <button key={W} aria-current={f === W ? "step" : undefined} onClick={() => v(stepPhase(e.id, W))}>
            <b>{W + 1}</b>
            <span>{A}</span>
          </button>
        ))}
      </div>
      <details className="extraCue">
        <summary>
          Form tips
          <ChevronDownIcon />
        </summary>
        <p>{e.cue}</p>
        <p>
          Use a comfortable range and stop if you feel pain. If the equipment looks different, ask a trainer to show you the
          setup.
        </p>
      </details>
    </div>
  );
}

export { ClassDemoButton, useAthlete, mountDemo, useOpenDemo, DemoButton, BrowseDemos, DemoPicker, DemoProvider };
