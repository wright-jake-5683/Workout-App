import { useState } from "react";
import { PlusIcon, CheckIcon, MinusIcon, PencilIcon, ReplaceIcon, Trash2Icon, PackageIcon, DropletsIcon, UndoIcon } from "lucide-react";
import { useApp, useDay, useMealToggle, Sheet, DishPhoto, RepeatChoice, Meter, Ring, SectionHead } from "./ui.jsx";
import { entryIcon, amountLabel } from "./diary.jsx";
import { crateStatus, missions } from "./game.js";
import {
  sumMacros,
  servedMeal,
  setMealLogged,
  weekdayIndex,
  shiftServed,
  formatDay,
  RECIPES,
  MEAL_SLOTS,
  ML_PER_OZ,
  WEEKDAYS,
  asPortions,
  dayView,
  formatFluid,
  waterEntry,
  weekOf,
} from "./model.js";

function DaySummary({ ahead }) {
  const { open, d: date, state, today, book } = useApp(),
    { planned, logged, cal, protein } = useDay(),
    now = ahead ? planned : logged,
    left = cal - now.kcal,
    fuel = crateStatus(state, date, "fuel"),
    { meals, water } = missions(book, date, state.target);
  return (
    <section className="daySummary" aria-label="Daily nutrition">
      <SectionHead title={ahead ? "Planned" : "Eaten"}>
        <button className="link" onClick={() => open("nutrition")}>
          <PencilIcon />
          Targets
        </button>
      </SectionHead>
      <div className="summaryMain">
        <Ring
          size={136}
          width={12}
          arcs={[{ parts: [{ to: now.kcal / Math.max(1, cal), color: "var(--accent)" }] }]}
          role="progressbar"
          aria-label="Calories"
          aria-valuemin={0}
          aria-valuemax={cal || 1}
          aria-valuenow={Math.min(cal, now.kcal)}
        >
          <strong>{now.kcal.toLocaleString("en-US")}</strong>
          <small>{ahead && !book.goals.cal ? "kcal" : "of " + cal.toLocaleString("en-US")}</small>
        </Ring>
        <div className="macroRow">
          {[
            ["Protein", now.p, protein, "var(--mint)"],
            ["Carbs", now.c, planned.c, "var(--blue)"],
            ["Fat", now.f, planned.f, "var(--gold)"],
          ].map(([name, value, total, color]) => (
            <div key={name}>
              <div className="row">
                <span>{name}</span>
                <b>
                  {value}
                  <small>{" / " + total + " g"}</small>
                </b>
              </div>
              <Meter value={value} total={total} color={color} label={name} />
            </div>
          ))}
        </div>
      </div>
      {!ahead && (
        <div className="row summaryFoot">
          <span>{Math.abs(left).toLocaleString("en-US") + " kcal " + (left < 0 ? "over" : "left")}</span>
          {date >= state.game.since && date <= today && (
            <button className={"fuel " + fuel} disabled={fuel !== "ready"} onClick={() => open("crate", -1, date + ":fuel")}>
              <PackageIcon aria-hidden="true" />
              {fuel === "ready" ? "Open Fuel crate" : fuel === "opened" ? "Fuel crate opened" : "Fuel crate: " + meals.value + "/" + meals.total + " meals" + (water.done ? ", water done" : " and water")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
function MealSection({ slot, foods, entries, ahead }) {
  const { open } = useApp(),
    { eaten, day, foods: all } = useDay(),
    toggle = useMealToggle(),
    counted = sumMacros([
      ...foods.filter((n) => ahead || eaten.includes(n)).map((n) => (ahead ? all[n] : servedMeal(day, all, n))),
      ...entries.map(({ entry }) => asPortions(entry)),
    ]).kcal;
  return (
    <section className="mealSection">
      <div className="row">
        <h3>{slot === "Drink" ? "Drinks" : slot}</h3>
        <span className="muted numeric">{counted ? counted.toLocaleString("en-US") + " kcal" : ""}</span>
        <button className="link" aria-label={"Add to " + (slot === "Drink" ? "drinks" : slot.toLowerCase())} onClick={() => (ahead ? open("meal", -1, slot) : open("intake", -1, slot === "Drink" ? undefined : slot))}>
          <PlusIcon />
          Add
        </button>
      </div>
      {foods.map((n) => {
        const on = eaten.includes(n),
          food = on ? servedMeal(day, all, n) : all[n];
        return (
          <div key={"plan" + n} className={"mealRow" + (on ? " logged" : "")}>
            <button className="mealText" onClick={() => open(ahead ? "meal" : "mealinfo", n)}>
              <DishPhoto food={food} />
              <span>
                <strong>{food.name}</strong>
                <small>{(on || ahead ? "" : "Planned · ") + Math.round(food.kcal * food.portions) + " kcal · " + Math.round(food.p * food.portions) + " g protein"}</small>
              </span>
            </button>
            {ahead ? (
              <button className="mealCheck edit" aria-label={"Swap " + food.name} onClick={() => open("meal", n, "swap")}>
                <ReplaceIcon />
              </button>
            ) : (
              <button className={"mealCheck" + (on ? " on" : "")} aria-pressed={on} aria-label={(on ? "Unlog " : "Log ") + food.name} onClick={() => toggle(n)}>
                <CheckIcon />
              </button>
            )}
          </div>
        );
      })}
      {entries.map(({ entry, n }) => (
        <div key={"entry" + n} className="mealRow logged">
          <button className="mealText" onClick={() => open("intake", n)}>
            <span className="dish placeholder" data-kind={entry.kind}>
              {entryIcon(entry)}
            </span>
            <span>
              <strong>{entry.name}</strong>
              <small>{Math.round((entry.kcal * entry.amount) / entry.basis) + " kcal · " + amountLabel(entry)}</small>
            </span>
          </button>
          <button className="mealCheck edit" aria-label={"Edit " + entry.name} onClick={() => open("intake", n)}>
            <PencilIcon />
          </button>
        </div>
      ))}
      {!foods.length && !entries.length && <p className="caption">{ahead ? "Nothing planned." : "Nothing here yet."}</p>}
    </section>
  );
}
function WaterSection() {
  const { book, patch, open } = useApp(),
    { intake, waterMl } = useDay(),
    { metric, waterMl: goal } = book.goals,
    last = intake.findLastIndex((entry) => entry.kind === "Water");
  return (
    <section className="mealSection water">
      <div className="row">
        <h3>Water</h3>
        <span className="muted numeric">{formatFluid(waterMl, metric) + (goal ? " of " + formatFluid(goal, metric) : "")}</span>
        {goal ? (
          last >= 0 && (
            <button className="link" onClick={() => patch({ intake: intake.filter((_, n) => n !== last) })}>
              <UndoIcon />
              Undo
            </button>
          )
        ) : (
          <button className="link" onClick={() => open("nutrition")}>
            Set goal
          </button>
        )}
      </div>
      {!!goal && <Meter label="Water logged" value={waterMl} total={goal} color="var(--blue)" />}
      <div className="waterButtons">
        {(metric ? [250, 500, 750] : [8, 12, 16]).map((size) => (
          <button key={size} disabled={intake.length >= 200} onClick={() => patch({ intake: [...intake, waterEntry(size, metric)] })}>
            <DropletsIcon />
            {"+ " + size + (metric ? " ml" : " oz")}
          </button>
        ))}
      </div>
    </section>
  );
}
function DayMeals() {
  const { d: date, today } = useApp(),
    { foods, intake } = useDay(),
    ahead = date > today,
    slotOf = (slot) => (MEAL_SLOTS.includes(slot) ? slot : "Snack"),
    entries = ahead ? [] : intake.map((entry, n) => ({ entry, n })),
    drinks = entries.filter(({ entry }) => entry.kind === "Drink");
  return (
    <>
      <DaySummary ahead={ahead} />
      <div className="mealList">
        {ahead && <p className="caption">{"You can log this day on " + formatDay(date) + ". For now, tap a meal to change it."}</p>}
        {MEAL_SLOTS.map((slot) => (
          <MealSection
            key={slot}
            slot={slot}
            ahead={ahead}
            foods={foods.flatMap((food, n) => (slotOf(food.slot) === slot ? [n] : []))}
            entries={entries.filter(({ entry }) => entry.kind === "Food" && slotOf(entry.slot) === slot)}
          />
        ))}
        {drinks.length > 0 && <MealSection slot="Drink" foods={[]} entries={drinks} />}
        {!ahead && <WaterSection />}
      </div>
    </>
  );
}
function WeekPlan() {
  const { d: date, today, book, select, open } = useApp();
  return (
    <div className="weekPlan">
      <p className="caption">Tap a day, then a meal to swap it. You can change one date or repeat it every week.</p>
      {weekOf(date).map((day, n) => {
        const { foods, planned } = dayView(book, day),
          on = day === date,
          order = foods.map((food, index) => ({ food, index })).sort((a, b) => MEAL_SLOTS.indexOf(a.food.slot) - MEAL_SLOTS.indexOf(b.food.slot));
        return (
          <section key={day} className={"planDay" + (on ? " open" : "")}>
            <button className="planHead" aria-expanded={on} onClick={() => select(day)}>
              <span>
                <strong>{day === today ? "Today" : WEEKDAYS[n]}</strong>
                <small>{formatDay(day)}</small>
              </span>
              {!on && (
                <span className="planDishes">
                  {order.slice(0, 5).map(({ food, index }) => (
                    <DishPhoto key={index} food={food} />
                  ))}
                </span>
              )}
              <span className="planTotal">
                <b>{planned.kcal.toLocaleString("en-US")}</b>
                <small>{" kcal · " + planned.p + " g protein"}</small>
              </span>
            </button>
            {on && (
              <div>
                {order.map(({ food, index }) => (
                  <div key={index} className="mealRow">
                    <button className="mealText" onClick={() => open("meal", index)}>
                      <DishPhoto food={food} />
                      <span>
                        <small>{food.slot}</small>
                        <strong>{food.name}</strong>
                        <small>{Math.round(food.kcal * food.portions) + " kcal · " + Math.round(food.p * food.portions) + " g protein"}</small>
                      </span>
                    </button>
                    <button className="mealCheck edit" aria-label={"Swap " + food.name} onClick={() => open("meal", index, "swap")}>
                      <ReplaceIcon />
                    </button>
                  </div>
                ))}
                <button className="secondary full" onClick={() => open("meal", -1)}>
                  <PlusIcon />
                  {"Add a meal to " + WEEKDAYS[n]}
                </button>
              </div>
            )}
          </section>
        );
      })}
      <p className="caption">
        Portions are examples. Adjust them to your appetite and training, and ask a dietitian for personal targets.{" "}
        <button className="textLink" onClick={() => open("guide")}>
          Nutrition guide
        </button>
      </p>
    </div>
  );
}
function NutritionPage() {
  const [mode, setMode] = useState("log");
  return (
    <div className={"nutritionPage " + mode}>
      <div className="segmented mode">
        {[
          ["log", "Log day"],
          ["plan", "Plan week"],
        ].map(([id, name]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
            {name}
          </button>
        ))}
      </div>
      {mode === "log" ? <DayMeals /> : <WeekPlan />}
    </div>
  );
}
function MacroLine({ f: e }) {
  const a = sumMacros([e]);
  return (
    <div className="statline">
      {[
        ["kcal", a.kcal],
        ["Protein", a.p + "g"],
        ["Carbs", a.c + "g"],
        ["Fat", a.f + "g"],
      ].map(([t, l]) => (
        <div key={t}>
          <b>{l}</b>
          <small>{t}</small>
        </div>
      ))}
    </div>
  );
}
function MealInfo() {
  const { index, open, close, d: l, today, patch, toast } = useApp(),
    { foods, eaten, day } = useDay(),
    f = useMealToggle(),
    [x, y] = useState(() => (foods[index] ? String(servedMeal(day, foods, index).portions) : "1")),
    c = foods[index];
  return c ? (
    <Sheet title={c.slot}>
      <div className="mealhead inline">
        <DishPhoto food={c} />
        <div>
          <h2>{c.name}</h2>
          <small>
            {c.portions} {c.portions === 1 ? "serving" : "servings"}
            {" \xB7 Estimated nutrition"}
          </small>
        </div>
      </div>
      <MacroLine
        f={{
          ...c,
          portions: l <= today ? +x : c.portions,
        }}
      />
      {c.recipe && (
        <div className="stack">
          <h3>For one serving</h3>
          <p className="preserve">{c.recipe}</p>
          {c.portions !== 1 && (
            <p className="caption">
              {"Multiply these quantities by "}
              {c.portions}
              {" for the planned portion."}
            </p>
          )}
        </div>
      )}
      {l <= today && (
        <form
          className="stack"
          onSubmit={(B) => {
            B.preventDefault();
            patch(setMealLogged(day, foods, index, +x));
            close();
            toast("Diary updated");
          }}
        >
          <label>
            Servings consumed
            <input
              type="number"
              inputMode="decimal"
              min=".01"
              max="100"
              step="any"
              required
              value={x}
              onChange={(B) => y(B.target.value)}
            />
          </label>
          <small>Totals reflect the amount consumed. The planned portion stays the same.</small>
          <button className="primary">
            <CheckIcon />
            {eaten.includes(index) ? "Update serving" : "Log meal"}
          </button>
          {eaten.includes(index) && (
            <button
              type="button"
              className="link danger center"
              onClick={() => {
                f(index);
                close();
              }}
            >
              <MinusIcon />
              Remove from log
            </button>
          )}
        </form>
      )}
      <button className="secondary" onClick={() => open("meal", index)}>
        <PencilIcon />
        Edit or swap meal
      </button>
    </Sheet>
  ) : null;
}
const BLANK_MEAL = {
  name: "",
  slot: "Snack",
  kcal: 0,
  p: 0,
  c: 0,
  f: 0,
  recipe: "",
  photo: -1,
  portions: 1,
};
function MealEditor() {
  const { d: e, book, write, index, close, patch, toast, today, extra } = useApp(),
    { foods, eaten, day } = useDay(),
    x = index < 0,
    y = foods[index],
    [c, B] = useState(y || { ...BLANK_MEAL, slot: extra || BLANK_MEAL.slot }),
    [S, _] = useState(false),
    [h, L] = useState(false),
    [v, I] = useState(!x && eaten.includes(index)),
    [A, W] = useState(x || extra === "swap"),
    M = c,
    [E, z] = useState(0);
  function F($) {
    B($);
    W(false);
    z((fe) => fe + 1);
    requestAnimationFrame(() =>
      document.querySelector("dialog[open]")?.scrollTo({
        top: 0,
      }),
    );
  }
  function Le($) {
    B((fe) => ({
      ...fe,
      ...$,
    }));
  }
  function be($ = false) {
    let fe = x ? [...foods, M] : foods.map((Z, xe) => (xe === index ? M : Z)),
      se = x ? fe.length - 1 : index,
      ee = eaten.filter((Z) => Z !== se);
    if ($) {
      fe = fe.filter((Z, xe) => xe !== se);
      ee = ee.map((Z) => (Z > se ? Z - 1 : Z));
    } else {
      if (v) {
        ee = [...ee, se];
      }
    }
    if (S) {
      write("plan", {
        ...book.plan,
        menu: book.plan.menu.map((Z, xe) => (xe === weekdayIndex(e) ? fe : Z)),
      });
    }
    if (!S || day.foods || ee.length) {
      patch({
        foods: S && !ee.length ? undefined : fe,
        eaten: ee,
        served: shiftServed(day, se, $),
      });
    }
    close();
    toast($ ? "Meal removed" : S ? "Weekly menu updated" : v ? "Meal saved and logged" : "Meal saved");
  }
  return (
    <Sheet title={x ? "Add a meal" : "Edit or swap meal"} wide>
      <form
        className="stack"
        onSubmit={($) => {
          $.preventDefault();
          be();
        }}
      >
        <RepeatChoice meal value={S} onChange={_} />
        {S && (
          <p className="caption">
            {"This copies the full menu for "}
            {formatDay(e)}
            {" to the weekly plan. Logged checkmarks stay with this date."}
          </p>
        )}
        <button className="secondary" type="button" onClick={() => W(!A)}>
          <ReplaceIcon />
          {A ? "Hide recipes" : "Choose a different recipe"}
        </button>
        {A && (
          <div className="recipes">
            <button
              type="button"
              onClick={() => {
                F({
                  ...BLANK_MEAL,
                  slot: M.slot,
                });
              }}
            >
              <span className="dish placeholder">
                <PlusIcon />
              </span>
              Custom meal
            </button>
            {RECIPES.map(($, fe) => (
              <button
                key={fe}
                type="button"
                onClick={() => {
                  F({
                    ...$,
                    slot: x && !extra ? $.slot : M.slot,
                  });
                }}
              >
                <DishPhoto food={$} />
                {$.name}
              </button>
            ))}
          </div>
        )}
        <label>
          Meal
          <input
            maxLength={64}
            placeholder="Meal name"
            required
            value={M.name}
            onChange={($) =>
              Le({
                name: $.target.value,
                photo: -1,
              })
            }
          />
        </label>
        <div className="two">
          <label>
            Meal type
            <select
              value={M.slot}
              onChange={($) =>
                Le({
                  slot: $.target.value,
                })
              }
            >
              {MEAL_SLOTS.map(($) => (
                <option key={$}>{$}</option>
              ))}
            </select>
          </label>
          <label>
            Servings
            <input
              key={E}
              type="number"
              inputMode="decimal"
              min=".1"
              step="any"
              max="20"
              defaultValue={M.portions || ""}
              required
              onChange={($) =>
                Le({
                  portions: +$.target.value,
                })
              }
            />
          </label>
        </div>
        <label>
          Ingredients for one serving
          <textarea
            maxLength={850}
            rows={4}
            placeholder="Amounts and preparation"
            value={M.recipe}
            onChange={($) =>
              Le({
                recipe: $.target.value,
              })
            }
          />
        </label>
        <div className="stack tight">
          <h3>Nutrition per serving</h3>
          <p className="caption">
            When changing ingredients, update the estimates from your food labels. Totals scale automatically with servings.
          </p>
        </div>
        <div className="two">
          {["kcal", "p", "c", "f"].map(($, fe) => (
            <label key={$}>
              {["Energy (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)"][fe]}
              <input
                value={M[$] || ""}
                placeholder="0"
                type="number"
                inputMode="decimal"
                required={fe === 0}
                min={fe === 0 ? 1 : 0}
                step="any"
                max={fe === 0 ? 9999 : 1e3}
                onChange={(se) =>
                  Le({
                    [$]: +se.target.value,
                  })
                }
              />
            </label>
          ))}
        </div>
        <MacroLine f={M} />
        {e <= today && (
          <label className="checkbox">
            <input type="checkbox" checked={v} onChange={($) => I($.target.checked)} />
            {"Log this meal for "}
            {formatDay(e)}
          </label>
        )}
        <button className="primary" disabled={!M.name.trim() || !M.kcal || (!y && foods.length >= 25)}>
          {v ? "Save and log meal" : "Save meal"}
        </button>
        {!x &&
          (h ? (
            <div className="stack callout">
              <b>
                {"Remove "}
                {y.name}
                {" from "}
                {S ? "the weekly menu" : formatDay(e)}?
              </b>
              <div className="two">
                <button type="button" className="secondary" onClick={() => L(false)}>
                  Cancel
                </button>
                <button type="button" className="secondary danger" onClick={() => be(true)}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="link danger center" onClick={() => L(true)}>
              <Trash2Icon />
              Remove meal
            </button>
          ))}
      </form>
    </Sheet>
  );
}
function NutritionTargets() {
  const { book, write, toast, close } = useApp(),
    { planned } = useDay(),
    s = book.goals,
    u = s.metric ? 1 : ML_PER_OZ,
    [n, r] = useState(s.waterMl ? String(+(s.waterMl / u).toFixed(2)) : ""),
    [d, f] = useState(s.cal?.toString() || ""),
    [x, y] = useState(s.protein?.toString() || "");
  return (
    <Sheet title="Nutrition targets">
      <p>
        By default, the dashboard compares what you log with that day’s menu. Enter personal daily targets if you have them. Leave
        energy or protein blank to follow the menu. Leave water blank for no water goal.
      </p>
      <form
        className="stack"
        onSubmit={(c) => {
          c.preventDefault();
          write("goals", {
            ...s,
            cal: +d || undefined,
            protein: +x || undefined,
            waterMl: +n * u || undefined,
          });
          close();
          toast("Nutrition targets saved");
        }}
      >
        <label>
          Daily energy (kcal)
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={15e3}
            placeholder={"Menu \xB7 " + planned.kcal}
            value={d}
            onChange={(c) => f(c.target.value)}
          />
        </label>
        <label>
          Daily protein (g)
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={800}
            placeholder={"Menu \xB7 " + planned.p}
            value={x}
            onChange={(c) => y(c.target.value)}
          />
        </label>
        <label>
          Daily water ({s.metric ? "ml" : "fl oz"})
          <input
            type="number"
            inputMode="decimal"
            min=".1"
            step="any"
            placeholder="Optional"
            value={n}
            onChange={(c) => r(c.target.value)}
          />
        </label>
        <p className="caption">
          Only plain water counts toward the water goal. Your targets update the dashboard. Edit meal portions separately. Carbs
          and fat always follow the menu. Use personal targets appropriate for your health and activity.
        </p>
        <button className="primary">Save targets</button>
        <button
          className="link center"
          type="button"
          onClick={() => {
            f("");
            y("");
          }}
        >
          Use menu totals
        </button>
      </form>
    </Sheet>
  );
}

export { NutritionTargets, MealEditor, MealInfo, NutritionPage };
