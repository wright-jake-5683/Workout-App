import { useState } from "react";
import {
  BikeIcon,
  BicepsFlexedIcon,
  Flower2Icon,
  ActivityIcon,
  CheckIcon,
  PencilIcon,
  PlusIcon,
  TimerIcon,
  CalendarPlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useApp, useDay, SectionHead, Sheet } from "./ui.jsx";
import { CLASSES, weekdayIndex, formatDay, scheduleClass, WEEKDAYS } from "./model.js";
import { ClassDemoButton } from "./demos/player.jsx";

const CLASS_ICONS = {
    Cycling: BikeIcon,
    HIIT: BicepsFlexedIcon,
    Yoga: Flower2Icon,
    Other: ActivityIcon,
  },
  BLANK_CLASS = {
    title: "",
    minutes: 45,
    format: "Other",
    details: "",
    strength: false,
  };
function useClassLibrary() {
  const { book } = useApp();
  return [...CLASSES, ...(book.plan.extraClasses || [])];
}
function ClassIcon({ item }) {
  const Icon = CLASS_ICONS[item.format] || ActivityIcon;
  return (
    <span className={"classIcon " + item.format}>
      <Icon aria-hidden="true" />
    </span>
  );
}
function ScheduledClasses() {
  const { open, today, d: t, book } = useApp(),
    { slots } = useDay();
  return (
    <div className="scheduled">
      {slots.map((s, u) => {
        const n = book.plan.classes?.[weekdayIndex(t)]?.some((r) => r.id === s.id);
        return (
          <div key={s.id} className="scheduledClass">
            <button className="classLabel" onClick={() => open(s.log ? "classLog" : "editClass", u)}>
              <ClassIcon item={s} />
              <span>
                <strong>{s.title}</strong>
                <small>
                  {s.log?.minutes ?? s.minutes}
                  {" min \xB7 "}
                  {s.replace ? "Substitute" : s.format}
                  {n ? " \xB7 Weekly" : ""}
                </small>
              </span>
            </button>
            {t <= today ? (
              <button
                className={"classLog" + (s.log ? " yes" : "")}
                onClick={() => open("classLog", u)}
                aria-label={(s.log ? "Review " : "Log ") + s.title}
              >
                {s.log ? (
                  <>
                    <CheckIcon />
                    Logged
                  </>
                ) : (
                  "Log"
                )}
              </button>
            ) : (
              <button className="circle small" onClick={() => open("editClass", u)} aria-label={"Edit " + s.title}>
                <PencilIcon />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
function ClassPanel({ compact = false }) {
  const { open } = useApp(),
    { slots, totalMinutes, regular, work, replaces } = useDay();
  if (compact && !slots.length) {
    return null;
  }
  const n = !!slots.length;
  return (
    <section className={"panel classPanel" + (compact ? " brief" : "")}>
      <SectionHead title={n ? "Classes on your plan" : "Group classes"}>
        <button className="link" onClick={() => open("classes")}>
          <PlusIcon />
          {n ? "Add class" : "Browse"}
        </button>
      </SectionHead>
      {n ? (
        <>
          <ScheduledClasses />
          <div className="classTotal">
            <span>
              {regular
                ? work.title + " + " + (slots.length === 1 ? "class" : "classes")
                : replaces
                  ? "Replaces " + work.title
                  : "Classes only"}
            </span>
            <b>
              {totalMinutes}
              {" min "}
              {slots.some((r) => r.log) ? "planned" : "total"}
            </b>
          </div>
        </>
      ) : (
        <>
          <p className="caption">Add a class to this day or use it in place of the workout.</p>
          <div className="classOptions">
            {CLASSES.map((r, d) => (
              <button key={r.title} onClick={() => open("addClass", d)}>
                <ClassIcon item={r} />
                <strong>{r.title}</strong>
                <small>
                  {r.minutes}
                  {" min"}
                </small>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
function ClassesSheet() {
  const { d: e, open } = useApp(),
    { slots, work, regular } = useDay(),
    s = useClassLibrary();
  return (
    <Sheet title="Group classes">
      <div className="classDay">
        <b>
          {formatDay(e, {
            weekday: "long",
            month: "short",
            day: "numeric",
          })}
        </b>
        <small>{regular ? work.title + " \xB7 " + work.minutes + " min" : slots.length ? "Class day" : "Rest day"}</small>
      </div>
      {!!slots.length && <ScheduledClasses />}
      <div className="stack tight">
        <h3>Choose a class</h3>
        <div className="classLibrary">
          {s.map((u, n) => {
            const r = slots.findIndex((d) => d.title === u.title);
            return (
              <button
                key={u.title}
                className="classChoice"
                onClick={() => (r === -1 ? open("addClass", n) : open(slots[r].log ? "classLog" : "editClass", r))}
              >
                <ClassIcon item={u} />
                <span>
                  <strong>{u.title}</strong>
                  <small>{u.details || u.format}</small>
                  <span className="classMeta">
                    {u.minutes}
                    {" min"}
                    {r !== -1 ? " \xB7 On this day" : ""}
                  </span>
                </span>
                {r !== -1 ? <CheckIcon /> : <PlusIcon />}
              </button>
            );
          })}
        </div>
      </div>
      <button className="secondary" onClick={() => open("addClass", -1)}>
        <PlusIcon />
        Custom class
      </button>
    </Sheet>
  );
}
function ClassEditor() {
  const {
      book,
      d: a,
      index,
      modal,
      write,
      close,
      toast,
      open,
      today,
    } = useApp(),
    { day, work, slots } = useDay(),
    y = useClassLibrary(),
    c = modal === "editClass" ? slots[index] : undefined,
    B = c ?? y[index] ?? BLANK_CLASS,
    [S, _] = useState({
      ...B,
    }),
    [h, L] = useState(!!c?.replace),
    [v, I] = useState(false),
    [A, W] = useState(false),
    [M, E] = useState(""),
    [z, F] = useState(false),
    [Le, be] = useState(true),
    $ = !c && index === -1,
    fe = !!c && book.plan.classes?.[weekdayIndex(a)]?.some((de) => de.id === c.id),
    se = slots.filter((de) => de.id !== c?.id),
    ee = !day.run && !se.some((de) => de.replace) && work.mode !== "Rest",
    Z = work.mode !== "Rest" && (!h || A) && !se.some((de) => de.replace),
    xe = se.reduce((de, Je) => de + Je.minutes, 0) + (Z ? work.minutes : 0) + (A ? 0 : S.minutes),
    ie = (de) => {
      _({
        ...S,
        ...de,
      });
      E("");
    };
  function wa(de = false) {
    const Je = S.title.trim();
    if (!de && (!Je || !Number.isInteger(S.minutes) || S.minutes < 1 || S.minutes > 360)) {
      return E("Enter a class name and 1\u2013360 minutes.");
    }
    if (!de && $ && Le && y.some((Ce) => Ce.title.toLowerCase() === Je.toLowerCase())) {
      return E("That class is already in your library. Select it in Group classes.");
    }
    const Ve = c?.id ?? globalThis.crypto?.randomUUID?.() ?? "slot-" + Date.now() + "-" + Math.random().toString(36).slice(2),
      Ja = {
        title: Je,
        minutes: S.minutes,
        format: S.format,
        strength: S.strength,
        details: S.details.trim(),
      },
      gl = {
        ...Ja,
        id: Ve,
        replace: ee && h,
        since: c?.since ?? a,
        log:
          z && a <= today
            ? {
                minutes: S.minutes,
                notes: "",
              }
            : undefined,
      };
    try {
      let Ce = scheduleClass(book, a, weekdayIndex(a), Ve, de ? undefined : gl, v),
        pa = Ce.plan;
      if (!de && $ && Le) {
        pa = {
          ...(pa || book.plan),
          extraClasses: [...(book.plan.extraClasses || []), Ja],
        };
      }
      if (pa) {
        write("plan", pa);
      }
      if (Ce.day) {
        write(a, Ce.day);
      }
      close();
      toast(de ? "Class removed" : z ? "Class logged" : v ? "Weekly plan updated" : Je + " saved for " + formatDay(a));
    } catch (Ce) {
      E(Ce instanceof Error ? Ce.message : "Check this class and try again.");
    }
  }
  return c?.log ? (
    <ClassLogSheet />
  ) : (
    <Sheet title={c ? "Edit class" : $ ? "Custom class" : "Plan a class"}>
      <form
        className="stack"
        onSubmit={(de) => {
          de.preventDefault();
          if (!A) {
            wa();
          }
        }}
      >
        {!$ && !c ? (
          <div className="classIntro">
            <ClassIcon item={S} />
            <div>
              <h3>{S.title}</h3>
              <p className="caption">{S.details}</p>
            </div>
          </div>
        ) : (
          <>
            <label>
              Class name
              <input
                required
                maxLength={52}
                value={S.title}
                onChange={(de) =>
                  ie({
                    title: de.target.value,
                  })
                }
                placeholder="Class name"
              />
            </label>
            <label>
              Workout description
              <textarea
                maxLength={420}
                rows={2}
                value={S.details}
                onChange={(de) =>
                  ie({
                    details: de.target.value,
                  })
                }
                placeholder="Optional"
              />
            </label>
          </>
        )}
        <ClassDemoButton title={S.title} />
        <div className="two">
          <label>
            Duration (min)
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={360}
              required
              value={S.minutes || ""}
              onChange={(de) =>
                ie({
                  minutes: +de.target.value,
                })
              }
            />
          </label>
          <label>
            Activity
            <select
              value={S.format}
              onChange={(de) =>
                ie({
                  format: de.target.value,
                })
              }
            >
              {Object.keys(CLASS_ICONS).map((de) => (
                <option key={de}>{de}</option>
              ))}
            </select>
          </label>
        </div>
        {ee ? (
          <div>
            <div className="fieldname">How should it fit?</div>
            <div className="segmented">
              <button
                type="button"
                aria-pressed={!h}
                onClick={() => {
                  L(false);
                  E("");
                }}
              >
                Add to day
              </button>
              <button
                type="button"
                aria-pressed={h}
                onClick={() => {
                  L(true);
                  E("");
                }}
              >
                Replace workout
              </button>
            </div>
          </div>
        ) : (
          <p className="caption">
            {day.run
              ? "Your logged workout stays intact. You can still add a class."
              : work.mode === "Rest"
                ? "This will be a class day."
                : "This class will go alongside the existing substitute."}
          </p>
        )}
        <div className="classResult">
          <TimerIcon />
          <div>
            <b>
              {formatDay(a)}
              {" \xB7 "}
              {xe}
              {" min total"}
            </b>
            <small>
              {A
                ? Z
                  ? "Keep " + work.title
                  : se.length
                    ? "Keep the other classes"
                    : "Return to rest"
                : h
                  ? "Replaces " + work.title
                  : Z
                    ? "Keep " + work.title + (se.length ? " and other classes" : "")
                    : se.length
                      ? "Keep your other classes"
                      : "Class only"}
            </small>
          </div>
        </div>
        <div className="stack tight">
          <div className="fieldname">Apply to</div>
          <div className="segmented">
            <button
              type="button"
              aria-pressed={!v}
              onClick={() => {
                I(false);
                E("");
              }}
            >
              {formatDay(a)}
              {" only"}
            </button>
            <button
              type="button"
              aria-pressed={v}
              onClick={() => {
                I(true);
                E("");
              }}
            >
              {"Every "}
              {WEEKDAYS[weekdayIndex(a)]}
            </button>
          </div>
          {v && (
            <p className="caption">Updates the weekly class plan. Saved class logs and one-day class changes stay in place.</p>
          )}
        </div>
        {!A && (
          <div>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={S.strength}
                onChange={(de) =>
                  ie({
                    strength: de.target.checked,
                  })
                }
              />
              Count toward strength goals
            </label>
            {$ && (
              <label className="checkbox">
                <input type="checkbox" checked={Le} onChange={(de) => be(de.target.checked)} />
                Save in my class library
              </label>
            )}
            {a <= today && (
              <label className="checkbox">
                <input type="checkbox" checked={z} onChange={(de) => F(de.target.checked)} />
                {"Also log attendance for "}
                {formatDay(a)}
              </label>
            )}
          </div>
        )}
        {M && (
          <p role="alert" className="error">
            {M}
          </p>
        )}
        {A ? (
          <div className="stack">
            <strong>
              {"Remove "}
              {S.title} {v ? "from the weekly plan" : "from " + formatDay(a)}?
            </strong>
            <div className="two">
              <button type="button" className="secondary" onClick={() => W(false)}>
                Cancel
              </button>
              <button type="button" className="secondary danger" onClick={() => wa(true)}>
                Remove
              </button>
            </div>
          </div>
        ) : (
          <>
            <button className="primary">
              <CalendarPlusIcon />
              {z ? "Save and log class" : c ? "Save changes" : h ? "Save substitution" : "Add class"}
            </button>
            {c ? (
              <button
                className="link danger center"
                type="button"
                onClick={() => {
                  I(!!fe && v);
                  W(true);
                }}
              >
                <Trash2Icon />
                Remove class
              </button>
            ) : (
              <button className="link center" type="button" onClick={() => open("classes")}>
                Choose another class
              </button>
            )}
          </>
        )}
      </form>
    </Sheet>
  );
}
function ClassLogSheet() {
  const { d: e, today, index, patch, close, toast, open } = useApp(),
    { slots } = useDay(),
    r = slots[index],
    [d, f] = useState(r?.log?.minutes ?? r?.minutes),
    [x, y] = useState(r?.log?.notes ?? ""),
    [c, B] = useState(false);
  if (!r) {
    return (
      <Sheet title="Group class">
        <p>Reopen this day to see the current class list.</p>
      </Sheet>
    );
  }
  function S(_ = false) {
    if (!(e > today || (!_ && (!d || d > 360 || d < 1)))) {
      patch({
        classes: slots.map((h) =>
          h.id === r.id
            ? {
                ...h,
                log: _
                  ? undefined
                  : {
                      minutes: d,
                      notes: x.trim(),
                    },
              }
            : h,
        ),
      });
      close();
      toast(_ ? "Attendance cleared, class still planned" : "Class saved to history");
    }
  }
  return (
    <Sheet title={r.log ? "Class summary" : "Log class"}>
      <div className="classIntro">
        <ClassIcon item={r} />
        <div>
          <h3>{r.title}</h3>
          <small>
            {formatDay(e)}
            {" \xB7 "}
            {r.minutes}
            {" min planned"}
          </small>
        </div>
      </div>
      <p>{r.details || r.format}</p>
      <ClassDemoButton title={r.title} />
      {e <= today && (
        <form
          className="stack"
          onSubmit={(_) => {
            _.preventDefault();
            if (!c) {
              S();
            }
          }}
        >
          <label>
            Minutes attended
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={360}
              required
              value={d || ""}
              onChange={(_) => f(+_.target.value)}
            />
          </label>
          <label>
            Class notes
            <textarea rows={2} maxLength={600} value={x} placeholder="Optional" onChange={(_) => y(_.target.value)} />
          </label>
          <p className="caption">
            {r.strength
              ? "Counts toward both strength and all-workout goals."
              : "Counts toward all-workout goals. Strength-only goals stay unchanged."}
          </p>
          {c ? (
            <div className="stack">
              <b>Clear attendance and keep the class on your plan?</b>
              <div className="two">
                <button type="button" className="secondary" onClick={() => B(false)}>
                  Cancel
                </button>
                <button type="button" className="secondary danger" onClick={() => S(true)}>
                  Clear log
                </button>
              </div>
            </div>
          ) : (
            <>
              <button className="primary">
                <CheckIcon />
                {r.log ? "Update class log" : "Mark complete"}
              </button>
              {r.log ? (
                <button type="button" className="link center danger" onClick={() => B(true)}>
                  Undo attendance
                </button>
              ) : (
                <button type="button" className="link center" onClick={() => open("editClass", index)}>
                  Edit planned class
                </button>
              )}
            </>
          )}
        </form>
      )}
    </Sheet>
  );
}

export { ClassPanel, ClassesSheet, ClassEditor, ClassLogSheet };
