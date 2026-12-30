import { useState } from "react";
import { DropletsIcon, CupSodaIcon, UtensilsIcon, PlusIcon, ChevronRightIcon, CheckIcon, Trash2Icon } from "lucide-react";
import {
  MEAL_SLOTS,
  formatDay,
  mealToEntry,
  servedMeal,
  diaryCount,
  sumMacros,
  asPortions,
  roundTo,
  formatFluid,
  waterEntry,
  addDays,
  dayView,
  recentItems,
  QUICK_PICKS,
  RECIPES,
  setMealLogged,
  ML_PER_OZ,
} from "./model.js";
import { useApp, useDay, SectionHead, Meter, Sheet } from "./ui.jsx";

const amountLabel = (e, a = e.amount) => a + " " + e.unit + (e.unit === "serving" && a !== 1 ? "s" : ""),
  entryIcon = (e) => (e.kind === "Water" ? <DropletsIcon /> : e.kind === "Drink" ? <CupSodaIcon /> : <UtensilsIcon />);
function IntakeWeek() {
  const { book, today, go } = useApp(),
    o = today,
    s = Array.from(
      {
        length: 7,
      },
      (r, d) => {
        const f = addDays(o, d - 6);
        return {
          date: f,
          ...dayView(book, f),
        };
      },
    ),
    u = s.filter((r) => r.eaten.length || r.intake.some((d) => d.kind !== "Water"));
  if (!u.length) {
    return null;
  }
  const n = Math.max(1, ...s.map((r) => r.logged.kcal));
  return (
    <section className="panel stack">
      <SectionHead title="Food, last 7 days" />
      <div className="row">
        <b>
          {Math.round(u.reduce((r, d) => r + d.logged.kcal, 0) / u.length)}
          {" kcal"}
        </b>
        <b>
          {Math.round(u.reduce((r, d) => r + d.logged.p, 0) / u.length)}
          {" g protein"}
        </b>
      </div>
      <small>
        {"Daily average across "}
        {u.length} {u.length === 1 ? "day" : "days"}
        {" with food or drinks logged. Water alone doesn\u2019t count."}
      </small>
      <div className="intakeChart">
        {s.map((r) => (
          <button
            key={r.date}
            aria-label={formatDay(r.date) + ", " + r.logged.kcal + " kcal"}
            onClick={() => go("Nutrition", r.date)}
          >
            <span>{u.includes(r) ? r.logged.kcal : "\u2013"}</span>
            <i>
              <b
                style={{
                  height: (100 * r.logged.kcal) / n + "%",
                }}
              />
            </i>
            {formatDay(r.date, {
              weekday: "short",
            })}
          </button>
        ))}
      </div>
    </section>
  );
}
function IntakeSheet() {
  const { book, d: a, today, patch, index, close, toast, extra: slot } = useApp(),
    { day, intake, foods, eaten } = useDay(),
    x = book.goals.metric,
    y = intake[index],
    [c, B] = useState(y),
    [S, _] = useState(""),
    [h, L] = useState(false),
    [v, I] = useState("All"),
    [A, W] = useState(y ? String(y.kcal) : ""),
    [M, E] = useState(-1);
  if (a > today) {
    return (
      <Sheet title="Food diary">
        <p>
          {"You can log on "}
          {formatDay(a)}.
        </p>
      </Sheet>
    );
  }
  function z(Z, xe = false, ie = -1) {
    E(ie);
    // Opened from a meal's "Add" button, new food goes into that meal.
    B(slot && !y && ie < 0 && Z.kind === "Food" ? { ...Z, slot } : Z);
    W(xe ? "" : String(Z.kcal));
    requestAnimationFrame(() => document.querySelector("dialog[open]")?.scrollTo(0, 0));
  }
  function F(Z = false) {
    if (!c || a > today) {
      return;
    }
    const xe = {
        ...c,
        name: c.name.trim(),
        basis: c.kind === "Water" ? c.amount : c.basis,
        kcal: +A,
      },
      ie = y ? intake.flatMap((wa, de) => (de === index ? (Z ? [] : [xe]) : [wa])) : [...intake, xe];
    patch({
      intake: ie,
    });
    close();
    toast(Z ? "Entry removed" : y ? "Entry updated" : "Logged " + xe.name);
  }
  if (!c) {
    const Z = S.trim().toLowerCase(),
      xe = recentItems(book),
      ie = (Ve) =>
        (v === "All" || (v === "Drinks" ? Ve.kind !== "Food" : Ve.kind === "Food")) && Ve.name.toLowerCase().includes(Z),
      wa = [
        waterEntry(x ? 250 : 8, x),
        ...QUICK_PICKS,
        ...RECIPES.filter((Ve) => !foods.some((Ja) => Ja.name === Ve.name)).map(mealToEntry),
      ],
      de = (Ve) => ({
        ...waterEntry(x ? 250 : 8, x),
        kind: Ve,
        name: S.trim(),
        ...(Ve === "Food"
          ? {
              basis: 1,
              amount: 1,
              unit: "serving",
              slot: "Snack",
            }
          : {}),
      }),
      // Adding to dinner shouldn't offer the planned breakfast.
      fits = (item, planned) => !planned || !slot || item.slot === slot,
      Je = (Ve, Ja, gl = false) =>
        Ja.some((item) => ie(item) && fits(item, gl)) && (
          <div className="intakeGroup">
            <h3>{Ve}</h3>
            {Ja.map(
              (Ce, pa) =>
                ie(Ce) &&
                fits(Ce, gl) && (
                  <button key={pa} className="intakeRow" onClick={() => z(Ce, false, gl ? pa : -1)}>
                    <i data-kind={Ce.kind}>{entryIcon(Ce)}</i>
                    <span>
                      <b>{Ce.name}</b>
                      <small>
                        {amountLabel(Ce)}
                        {gl && eaten.includes(pa) ? " \xB7 Already logged" : ""}
                      </small>
                    </span>
                    <span>
                      {Math.round((Ce.kcal * Ce.amount) / Ce.basis)}
                      {" kcal"}
                    </span>
                    <ChevronRightIcon />
                  </button>
                ),
            )}
          </div>
        );
    return (
      <Sheet title={(slot || "Log") + " \xB7 " + formatDay(a)}>
        <input
          type="search"
          aria-label="Find food or drink"
          placeholder="Search or enter an item name"
          value={S}
          maxLength={100}
          onChange={(Ve) => _(Ve.target.value)}
        />
        <div className="two">
          <button className="secondary" onClick={() => z(de("Food"), true)}>
            <PlusIcon />
            Food
          </button>
          <button className="secondary" onClick={() => z(de("Drink"), true)}>
            <PlusIcon />
            Drink
          </button>
        </div>
        <div className="diaryFilters">
          {["All", "Food", "Drinks"].map((Ve) => (
            <button key={Ve} aria-pressed={v === Ve} onClick={() => I(Ve)}>
              {Ve}
            </button>
          ))}
        </div>
        {Je("Recent", xe.filter(ie).slice(0, Z ? 30 : 5))}
        {Je("On your plan", foods.map(mealToEntry), true)}
        {Je("Quick picks", wa)}
        {![...wa, ...xe, ...foods.map(mealToEntry)].some(ie) && (
          <p>No match. Tap + Food or + Drink to use the nutrition label.</p>
        )}
        <small>
          Quick picks are estimates from the FDA, Health Canada and your meal plan. Adjust them to your label or recipe.
        </small>
      </Sheet>
    );
  }
  const Le = c.kind === "Water",
    be = c.kind === "Food",
    $ = sumMacros([
      asPortions({
        ...c,
        basis: c.basis || 1,
        kcal: +A,
      }),
    ]),
    fe = M >= 0 ? mealToEntry(foods[M]) : undefined,
    se =
      fe && !eaten.includes(M) && +A === fe.kcal && ["name", "slot", "unit", "basis", "p", "c", "f"].every((Z) => c[Z] === fe[Z]),
    ee = (Z) =>
      B({
        ...c,
        ...Z,
      });
  return (
    <Sheet title={(y ? "Edit entry" : "Log " + c.kind.toLowerCase()) + " \xB7 " + formatDay(a)}>
      <form
        className="stack"
        onSubmit={(Z) => {
          if ((Z.preventDefault(), se)) {
            patch(setMealLogged(day, foods, M, c.amount));
            close();
            toast("Meal logged");
            return;
          }
          F();
        }}
      >
        {!y && (
          <button className="link" type="button" onClick={() => B(undefined)}>
            ‹ Choose another item
          </button>
        )}
        {!Le && (
          <label>
            Name
            <input
              value={c.name}
              required
              maxLength={100}
              placeholder={be ? "Food name" : "Drink name"}
              onChange={(Z) =>
                ee({
                  name: Z.target.value,
                })
              }
            />
          </label>
        )}
        {be && (
          <label>
            Meal
            <select
              value={c.slot}
              onChange={(Z) =>
                ee({
                  slot: Z.target.value,
                })
              }
            >
              {MEAL_SLOTS.map((Z) => (
                <option key={Z}>{Z}</option>
              ))}
            </select>
          </label>
        )}
        <div className="two">
          <label>
            Amount consumed
            <input
              type="number"
              inputMode="decimal"
              min=".01"
              max="100000"
              step="any"
              required
              value={c.amount || ""}
              onChange={(Z) =>
                ee({
                  amount: +Z.target.value,
                })
              }
            />
          </label>
          <label>
            Unit
            <select
              value={c.unit}
              onChange={(Z) => {
                const xe = Z.target.value;
                if (be) {
                  if ((xe === "g" && c.unit === "oz") || (xe === "oz" && c.unit === "g")) {
                    const ie = xe === "g" ? 28.349523125 : 0.035273961949580414;
                    ee({
                      unit: xe,
                      basis: Math.max(0.01, roundTo(c.basis * ie, 4)),
                      amount: Math.max(0.01, roundTo(c.amount * ie, 4)),
                    });
                  } else {
                    ee({
                      unit: xe,
                      basis: 0,
                    });
                  }
                } else {
                  const ie = xe === "ml" ? ML_PER_OZ : 1 / ML_PER_OZ;
                  ee({
                    unit: xe,
                    basis: Math.max(0.01, roundTo(c.basis * ie, 4)),
                    amount: Math.max(0.01, roundTo(c.amount * ie, 4)),
                  });
                }
              }}
            >
              {Array.from(new Set(be ? ["serving", "g", "oz", "piece", "cup", "tbsp", "tsp", c.unit] : ["ml", "fl oz"])).map(
                (Z) => (
                  <option key={Z}>{Z}</option>
                ),
              )}
            </select>
          </label>
        </div>
        {!Le && (
          <>
            <label>
              Serving size ({c.unit})
              <input
                type="number"
                required
                inputMode="decimal"
                step="any"
                min=".01"
                max="100000"
                value={c.basis || ""}
                onChange={(Z) =>
                  ee({
                    basis: +Z.target.value,
                  })
                }
              />
            </label>
            <small>
              {c.basis
                ? "Enter the label values for " +
                  amountLabel(c, c.basis) +
                  ". Totals scale to the amount you consumed. Blank macros count as zero."
                : "Enter the serving size that matches the nutrition values in this unit."}
            </small>
            <div className="two">
              <label>
                Calories (kcal)
                <input
                  type="number"
                  required
                  inputMode="decimal"
                  min="0"
                  max="99999"
                  step="any"
                  value={A}
                  onChange={(Z) => W(Z.target.value)}
                />
              </label>
              {["p", "c", "f"].map((Z, xe) => (
                <label key={Z}>
                  {["Protein", "Carbs", "Fat"][xe]}
                  {" (g)"}
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="10000"
                    step="any"
                    placeholder="0"
                    value={c[Z] || ""}
                    onChange={(ie) =>
                      ee({
                        [Z]: +ie.target.value,
                      })
                    }
                  />
                </label>
              ))}
            </div>
            {c.basis > 0 && (
              <div className="statline diaryTotals" aria-live="polite">
                {[
                  ["kcal", $.kcal],
                  ["Protein", $.p + "g"],
                  ["Carbs", $.c + "g"],
                  ["Fat", $.f + "g"],
                ].map(([Z, xe]) => (
                  <div key={Z}>
                    <b>{xe}</b>
                    <small>{Z}</small>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        {M >= 0 && !se && (
          <small>
            {eaten.includes(M)
              ? "This meal is already logged. Saving adds another entry."
              : "This adjusted portion will be logged separately. Leave the planned meal unchecked."}
          </small>
        )}
        {!y && intake.length >= 200 && !se && <p>Daily log full. Edit an existing entry.</p>}
        <button className="primary" disabled={!c.name.trim() || (!y && intake.length >= 200 && !se)}>
          <CheckIcon />
          {y ? "Save changes" : se ? "Log planned meal" : "Add to diary"}
        </button>
        {y &&
          (h ? (
            <div className="two">
              <button type="button" className="secondary" onClick={() => L(false)}>
                Cancel
              </button>
              <button type="button" className="secondary danger" onClick={() => F(true)}>
                Confirm removal
              </button>
            </div>
          ) : (
            <button type="button" className="link danger center" onClick={() => L(true)}>
              <Trash2Icon />
              Remove entry
            </button>
          ))}
      </form>
    </Sheet>
  );
}

export { IntakeWeek, IntakeSheet, entryIcon, amountLabel };
