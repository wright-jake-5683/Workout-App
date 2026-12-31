import { useEffect, useRef, useState } from "react";
import {
  BoltIcon,
  PackageIcon,
  PackageOpenIcon,
  FlameIcon,
  LockIcon,
  CheckIcon,
  DumbbellIcon,
  UtensilsIcon,
  DropletsIcon,
  UsersRoundIcon,
  MoonIcon,
  SparklesIcon,
  ChevronRightIcon,
} from "lucide-react";
import { useApp, Sheet, Meter } from "./ui.jsx";
import { Droid, Portrait, SparkSwatch } from "./droid.jsx";
import { Scene } from "./scene.jsx";
import { celebrate } from "./celebrate.jsx";
import { formatFluid } from "./model.js";
import { ITEMS, SCENES, STARTER, UPGRADE_CHANCE, priceOf, boltsShort, canBuy, isStarter, COLLECTIBLE, ODDS, SPECIAL_ODDS, RARITIES, ITEM_CHANCE, REWARDS, WEEK_DAYS, crateStatus, openCrate, buyItem, equipItem, missions } from "./game.js";

const KINDS = [
  ["paint", "Paint"],
  ["lens", "Optics"],
  ["spark", "Sparks"],
  ["scene", "Scenes"],
  ["accessory", "Accessories"],
  ["ability", "Abilities"],
  ["friend", "Friends"],
  ["chassis", "Chassis"],
];
const NOTES = {
  paint: "Plating colors.",
  lens: "The glow in its eyes.",
  spark: "What flies out when you log something.",
  scene: "A new backdrop with every sector this chassis reaches.",
  accessory: "Something to wear. Fits every chassis.",
  ability: "A special move it shows off now and then. Tap the droid to set it off.",
  friend: "Company for the droid.",
  chassis: "A whole new body with a collection of its own. Everything you earn goes to the chassis you’re using, and each one keeps what it has. Never found in crates.",
};
const RARITY_NAMES = { starter: "Starter", common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary", sector: "Sector reward" },
  KIND_NAMES = { paint: "paint", lens: "optics", spark: "sparks", scene: "scene", accessory: "accessory", ability: "ability", friend: "friend", chassis: "chassis" };

function Bolts({ children }) {
  return (
    <span className="bolts">
      <BoltIcon aria-hidden="true" />
      {children.toLocaleString("en-US")}
      <span className="srOnly"> bolts</span>
    </span>
  );
}
const plural = (n, word) => n.toLocaleString("en-US") + " " + word + (n === 1 ? "" : "s"),
  wheel = (colors) => `conic-gradient(${[...colors, colors[0]].join(", ")})`,
  PORTRAITS = ["lens", "accessory", "ability", "friend", "chassis"];
// How a chassis would look if you switched to it: in its own colors.
const ownLook = (state, entry) =>
  entry.kind === "chassis" ? Object.fromEntries(Object.keys(STARTER).map((kind) => [kind, ITEMS.find((item) => item.id === (state.bodies[entry.id]?.worn[kind] || STARTER[kind]))])) : state.look;
function Swatch({ entry, look }) {
  if (PORTRAITS.includes(entry.kind)) return <Portrait entry={entry} look={look} />;
  if (entry.kind === "spark") return <SparkSwatch entry={entry} />;
  if (entry.kind === "scene")
    return (
      <i className="swatch sceneSwatch">
        <Scene scene={entry} />
      </i>
    );
  const accent = entry.prism ? wheel(["#ff5c8a", "#ffcf5c", "#6ff0c0", "#5fa8ff", "#b58bff"]) : entry.cycle ? wheel(entry.cycle) : "";
  return (
    <i
      className="swatch"
      style={{ background: accent ? `linear-gradient(125deg, ${entry.shell} 48%, transparent 49%), ` + accent : `linear-gradient(125deg, ${entry.shell} 52%, ${entry.accent} 53%)` }}
    />
  );
}
function DroidStage({ look, page, eager, children }) {
  return (
    <div className="droidStage">
      <Scene scene={look.scene} />
      <Droid look={look} page={page} roam={0.16} tall={470} eager={eager} />
      {children}
    </div>
  );
}

function Missions() {
  const { book, today, state, go, open } = useApp(),
    { train, meals, water } = missions(book, today, state.target),
    fuel = crateStatus(state, today, "fuel"),
    rows = [
      train
        ? {
            Icon: train.kind === "class" ? UsersRoundIcon : DumbbellIcon,
            title: train.title,
            detail: train.kind === "class" ? "Log the class" : train.value + " of " + train.total + " sets",
            reward: "Workout crate",
            ...train,
            act: () => go("Workouts", today),
          }
        : { Icon: MoonIcon, title: "Rest day", detail: "Nothing to finish. Rest is part of the plan.", done: true, value: 1, total: 1, act: () => go("Workouts", today) },
      {
        Icon: UtensilsIcon,
        title: "Log three meals",
        detail: meals.value + " of " + meals.total + " meals",
        reward: "Half of the Fuel crate",
        ...meals,
        act: () => go("Nutrition", today),
      },
      {
        Icon: DropletsIcon,
        title: "Drink your water",
        detail: formatFluid(water.value, book.goals.metric) + " of " + formatFluid(water.total, book.goals.metric),
        reward: "Other half of the Fuel crate",
        ...water,
        act: () => go("Nutrition", today),
      },
    ];
  return (
    <section className="hangarBlock">
      <div className="row heading">
        <h2>Today</h2>
        {fuel === "ready" && (
          <button className="link" onClick={() => open("crate", -1, today + ":fuel")}>
            Fuel crate ready
          </button>
        )}
      </div>
      <div className="missions">
        {rows.map(({ Icon, title, detail, reward, value, total, done, act }) => (
          <button key={title} className={"mission" + (done ? " done" : "")} onClick={act}>
            <i>{done ? <CheckIcon /> : <Icon />}</i>
            <span>
              <strong>{title}</strong>
              <small>
                {detail}
                {reward && !done ? " · " + reward : ""}
              </small>
              {!done && <Meter value={value} total={total} label={title} />}
            </span>
            <ChevronRightIcon />
          </button>
        ))}
      </div>
    </section>
  );
}

// How many pieces show before "Show all".
const FIRST = 18;
function Collection({ kind, setKind }) {
  const { state, today, write, toast, open } = useApp(),
    rank = (entry) => RARITIES.indexOf(entry.rarity),
    items = ITEMS.filter((entry) => entry.kind === kind).sort((a, b) => rank(a) - rank(b)),
    { chassis } = state.look,
    mine = items.filter((entry) => !isStarter(entry) && state.owned.has(entry.id)).length,
    [only, setOnly] = useState(false),
    [all, setAll] = useState(false),
    listed = only ? items.filter((entry) => state.owned.has(entry.id)) : items,
    shown = all || listed.length <= FIRST + 3 ? listed : listed.filter((entry, n) => n < FIRST || state.look[kind].id === entry.id);
  useEffect(() => {
    setAll(false);
  }, [kind]);
  function choose(entry) {
    if (state.owned.has(entry.id)) {
      if (state.look[kind].id === entry.id) return;
      write("game", equipItem(state, entry, today));
      if (kind === "chassis") toast(entry.name + " is out, with " + plural(state.bodies[entry.id]?.collected || 0, "item") + " of its own");
      return;
    }
    open("preview", -1, entry.id);
  }
  return (
    <section className="hangarBlock">
      <div className="row heading">
        <h2>Collection</h2>
        <button className="link" onClick={() => open("odds")}>
          How crates work
        </button>
      </div>
      <div className="segmented kinds">
        {KINDS.map(([id, name]) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>
            {name}
          </button>
        ))}
      </div>
      <p className="caption kindNote">{NOTES[kind] + " Tap one you don’t have to preview it."}</p>
      {kind !== "chassis" && (
        <div className="row owner">
          <span>
            <b>{chassis.name}</b> {"has " + mine + " of " + items.filter((entry) => !isStarter(entry)).length}
          </span>
          <button className="ownedOnly" type="button" aria-pressed={only} onClick={() => setOnly(!only)}>
            Owned only
          </button>
        </div>
      )}
      <div className={"collection" + (PORTRAITS.includes(kind) && kind !== "lens" ? " portraits" : "")}>
        {shown.map((entry) => {
          const owned = state.owned.has(entry.id),
            on = state.look[kind].id === entry.id;
          return (
            <button key={entry.id} className={"piece " + entry.rarity + (owned ? "" : " locked") + (on ? " on" : "")} aria-pressed={owned ? on : undefined} aria-haspopup={owned ? undefined : "dialog"} onClick={() => choose(entry)}>
              <Swatch entry={entry} look={ownLook(state, entry)} />
              <strong>{entry.name}</strong>
              <small>
                {kind === "chassis" && owned ? (
                  <>
                    {on ? "In use" : "Tap to use"}
                    <span className="gate">{(state.bodies[entry.id]?.collected || 0) + " of " + COLLECTIBLE + " items"}</span>
                  </>
                ) : on ? (
                  "Equipped"
                ) : owned ? (
                  "Tap to equip"
                ) : entry.kind === "scene" ? (
                  <>
                    <LockIcon /> {"Sector " + (SCENES.indexOf(entry) + 1)}
                  </>
                ) : boltsShort(state, entry) ? (
                  <>
                    <Bolts>{priceOf(entry)}</Bolts>
                    <span className="gate">
                      <LockIcon /> {"Earn " + entry.needs.toLocaleString("en-US")}
                    </span>
                  </>
                ) : (
                  <Bolts>{priceOf(entry)}</Bolts>
                )}
              </small>
            </button>
          );
        })}
      </div>
      {shown.length < listed.length && (
        <button className="secondary full showAll" onClick={() => setAll(true)}>
          {"Show all " + listed.length}
        </button>
      )}
    </section>
  );
}

function HangarPage() {
  const { state, open } = useApp(),
    { sector, crates, look } = state,
    [kind, setKind] = useState("paint"),
    unlock = SCENES[sector.index + 1];
  return (
    <div className="hangar">
      <div className="hangarMain">
        <section className="hangarHero" aria-label="Your scout droid">
          <DroidStage look={look} page="hangar">
            <div className="stageTop">
              <Bolts>{state.bolts}</Bolts>
              <span className="streak" title="Days in a row with something logged. One missed day a week is forgiven.">
                <FlameIcon aria-hidden="true" />
                {state.momentum} {state.momentum === 1 ? "day" : "days"}
              </span>
            </div>
          </DroidStage>
          <button className={"primary full crateButton" + (crates.length ? " ready" : "")} disabled={!crates.length} onClick={() => open("crate")}>
            <PackageIcon />
            {crates.length ? (crates.length === 1 ? "Open your crate" : "Open " + crates.length + " crates") : "Finish a workout to earn a crate"}
          </button>
        </section>
        <section className="hangarBlock journey">
          <div className="row">
            <strong>
              {look.chassis.name + " · Sector " + (sector.index + 1)}
              <small>{sector.name}</small>
            </strong>
            <strong className="next">
              {sector.cost - sector.into}
              {" bolts to go"}
              <small>{sector.next}</small>
            </strong>
          </div>
          <Meter value={sector.into} total={sector.cost} label={"Distance to " + sector.next} />
          <p className="caption">{(unlock ? "Reaching it unlocks a new scene and a crate with a guaranteed item." : "Every new sector brings a crate with a guaranteed item.") + (Object.keys(state.bodies).length > 1 ? " Each chassis travels on its own." : "")}</p>
        </section>
      </div>
      <div className="hangarSide">
        <Missions />
        <section className="hangarBlock weekBlock">
          <div className="row">
            <strong>
              Week crate
              <small>{state.week >= WEEK_DAYS ? "Earned this week" : "Log something on " + WEEK_DAYS + " days this week. Rest days count."}</small>
            </strong>
            <span className="weekDots" role="img" aria-label={state.week + " of " + WEEK_DAYS + " days"}>
              {Array.from({ length: WEEK_DAYS }, (_, n) => (
                <i key={n} className={n < state.week ? "lit" : ""} />
              ))}
            </span>
          </div>
        </section>
        <Collection kind={kind} setKind={setKind} />
      </div>
    </div>
  );
}

// Your droid with something it doesn't have yet. Nothing is saved unless you buy it.
function PreviewSheet() {
  const { state, today, write, toast, close, extra } = useApp(),
    entry = ITEMS.find((item) => item.id === extra),
    { kind } = entry,
    look = { ...ownLook(state, entry), [kind]: entry },
    price = priceOf(entry),
    ready = canBuy(state, entry),
    toEarn = boltsShort(state, entry),
    toGo = Math.max(0, price - state.bolts),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
    // Sparks and abilities are all movement, so with Reduce Motion on their picture says more than a still droid.
    still = calm && (kind === "spark" || kind === "ability"),
    stage = useRef(null),
    canvas = useRef(null);
  function burst() {
    const box = stage.current.getBoundingClientRect();
    celebrate(canvas.current, { spark: entry, big: true, text: false, at: { x: box.left + box.width / 2, y: box.top + box.height / 2 } });
  }
  useEffect(() => {
    if (kind !== "spark" || calm) return;
    const timer = setTimeout(burst, 500);
    return () => clearTimeout(timer);
  }, []);
  function buy() {
    if (!ready) return;
    write("game", buyItem(state, entry, today));
    close();
    toast(kind === "chassis" ? entry.name + " is yours. It starts a new collection." : entry.name + " added to your " + state.look.chassis.name);
  }
  const have = "You have " + plural(state.bolts, "bolt") + ". ";
  return (
    <Sheet title="Preview">
      <canvas ref={canvas} className="celebration" popover="manual" aria-hidden="true" />
      <div ref={stage} className={"crateStage " + entry.rarity}>
        {still ? (
          <div className="prizeIcon">
            <Swatch entry={entry} look={look} />
          </div>
        ) : (
          <DroidStage look={look} page="preview" eager={kind === "ability"} />
        )}
      </div>
      <div className="prizeText">
        <span className={"rarity " + entry.rarity}>{kind === "scene" ? RARITY_NAMES.sector : RARITY_NAMES[entry.rarity] + " " + KIND_NAMES[kind]}</span>
        <h3>{entry.name}</h3>
        <p>
          {kind === "scene"
            ? "Reach sector " + (SCENES.indexOf(entry) + 1) + " with the " + state.look.chassis.name + " to unlock it."
            : ready
              ? have + (kind === "chassis" ? "Buying it brings it out with a new collection of its own." : "Buying it equips it on your " + state.look.chassis.name + ".")
              : toEarn
                ? "Earn " + plural(toEarn, "more bolt") + " in total to unlock it." + (toGo ? " " + have + "It costs " + price.toLocaleString("en-US") + "." : "")
                : have + "Earn " + toGo.toLocaleString("en-US") + " more to buy it" + (kind === "chassis" ? "." : ", or find it in a crate.")}
        </p>
      </div>
      {kind === "spark" && !calm && (
        <button className="secondary" onClick={burst}>
          <SparklesIcon />
          Play again
        </button>
      )}
      {price > 0 && (
        <button className="primary" disabled={!ready} onClick={buy}>
          {ready ? <BoltIcon /> : <LockIcon />}
          {"Buy for " + plural(price, "bolt")}
        </button>
      )}
    </Sheet>
  );
}

function CrateSheet() {
  const { state, today, write, close, go, extra } = useApp(),
    [phase, setPhase] = useState("closed"),
    [prize, setPrize] = useState(null),
    [current, setCurrent] = useState(() => state.crates.find((entry) => entry.id === extra) || state.crates[0]),
    stage = useRef(null),
    canvas = useRef(null),
    timer = useRef(0),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
    rest = state.crates.filter((entry) => entry.id !== current?.id);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase !== "open" || !prize) return;
    const box = stage.current.getBoundingClientRect(),
      { found } = prize;
    celebrate(canvas.current, {
      spark: found?.kind === "spark" ? found : state.look.spark,
      big: true,
      text: false,
      at: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
    });
  }, [phase]);
  if (!current) {
    return (
      <Sheet title="Crates">
        <p>No crates waiting. Finish a workout, log a class, or log three meals and hit your water goal to earn one.</p>
        <button className="primary" onClick={close}>
          Done
        </button>
      </Sheet>
    );
  }
  function reveal() {
    if (phase !== "closed") return;
    const result = openCrate(state, current, today);
    write("game", result.game);
    setPrize(result);
    setPhase("shaking");
    timer.current = setTimeout(() => setPhase("open"), calm ? 0 : 950);
  }
  const found = prize?.found,
    preview = found && found.kind !== "spark" ? { ...state.look, [found.kind]: found } : null,
    equipped = found && state.look[found.kind].id === found.id;
  return (
    <Sheet title={current.label}>
      <canvas ref={canvas} className="celebration" popover="manual" aria-hidden="true" />
      <div ref={stage} className={"crateStage " + phase + " " + (phase === "open" ? found?.rarity || "plain" : "")}>
        {phase !== "open" ? (
          <button className="crateBox" onClick={reveal} aria-label="Open crate">
            <svg viewBox="0 0 160 140" aria-hidden="true">
              <path d="M18 54h124v70a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8Z" fill="#c4491c" />
              <path d="M18 54h124v16H18Z" fill="#a5380f" />
              <path d="M30 78h100v42H30Z" fill="none" stroke="#e9682f" strokeWidth="5" strokeLinejoin="round" />
              <g className="lid">
                <path d="M12 34a8 8 0 0 1 8-8h120a8 8 0 0 1 8 8v22H12Z" fill="#ff783d" />
                <path d="M12 46h136v10H12Z" fill="#dc5c25" />
                <path d="M64 26h32v30H64Z" fill="#f5eee4" />
              </g>
              <circle cx="80" cy="62" r="15" fill="#2a2e3a" />
              <circle className="latch" cx="80" cy="62" r="8" fill="#70d2b0" />
            </svg>
          </button>
        ) : preview ? (
          <DroidStage look={preview} page="crate" />
        ) : (
          <div className="prizeIcon">{found ? <Swatch entry={found} look={state.look} /> : <BoltIcon />}</div>
        )}
      </div>
      <div className="prizeText" aria-live="polite">
        {phase === "open" ? (
          <>
            {found && <span className={"rarity " + found.rarity}>{RARITY_NAMES[found.rarity] + " " + KIND_NAMES[found.kind]}</span>}
            <h3>{found ? found.name : prize.bolts + " bolts"}</h3>
            <p>{found ? "Added to your " + state.look.chassis.name + ", plus " + prize.bolts + " bolts." : state.game.dry >= 2 ? "Your next crate is guaranteed to hold an item." : "Spend them on anything in your collection."}</p>
          </>
        ) : (
          <p>{phase === "shaking" ? "Opening…" : "Tap the crate to open it."}</p>
        )}
      </div>
      {phase === "open" && (
        <>
          {found && (
            <button className={equipped ? "secondary" : "primary"} disabled={equipped} onClick={() => write("game", equipItem(state, found, today))}>
              {equipped ? <CheckIcon /> : <SparklesIcon />}
              {equipped ? "Equipped" : "Equip now"}
            </button>
          )}
          {rest.length > 0 && (
            <button
              className={found ? "secondary" : "primary"}
              onClick={() => {
                setCurrent(rest[0]);
                setPrize(null);
                setPhase("closed");
              }}
            >
              <PackageOpenIcon />
              {"Next crate (" + rest.length + " left)"}
            </button>
          )}
          <button className="link center" onClick={() => go("Hangar")}>
            Go to the Hangar
          </button>
        </>
      )}
    </Sheet>
  );
}

function OddsSheet() {
  const percent = (value) => Math.round(value) + "%";
  return (
    <Sheet title="How crates work">
      <p>Bolts and crates come only from what you log. Nothing here costs money, and unticking an entry takes its bolts back.</p>
      <table className="odds">
        <tbody>
          {[
            ["Each set", REWARDS.set],
            ["Every set of an exercise", REWARDS.exercise],
            ["Finished workout", REWARDS.session],
            ["Class", REWARDS.class],
            ["Meal, up to five a day", REWARDS.meal],
            ["Glass of water, up to your goal", REWARDS.glass],
            ["Water goal reached", REWARDS.hydrated],
            ["Body check-in", REWARDS.checkin],
          ].map(([name, value]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>
                <Bolts>{value}</Bolts>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>What’s inside</h3>
      <p>
        {"Workout, class and Fuel crates hold an item " +
          percent(ITEM_CHANCE * 100) +
          " of the time and extra bolts otherwise. After two without an item, the next one is guaranteed. Welcome, Week and Sector crates always hold an item. You never get duplicates."}
      </p>
      <p>
        {"Crates hold paint, optics and sparks. Week and Sector crates also have a " +
          percent(UPGRADE_CHANCE * 100) +
          " chance of an accessory, ability or friend instead, at the Daily odds below. A chassis is never in a crate."}
      </p>
      <h3>One collection per chassis</h3>
      <p>
        Items go to the chassis you’re using when you open the crate or buy them. Another chassis starts with the basics, travels its own sectors and builds up its own set. Switch back and everything is where you left it. Bolts are shared.
      </p>
      <table className="odds">
        <thead>
          <tr>
            <th scope="col">If it holds an item</th>
            <th scope="col">Daily</th>
            <th scope="col">Guaranteed</th>
          </tr>
        </thead>
        <tbody>
          {RARITIES.map((rarity) => (
            <tr key={rarity}>
              <th scope="row" className={"rarity " + rarity}>
                {RARITY_NAMES[rarity]}
              </th>
              <td>{percent(ODDS[rarity])}</td>
              <td>{percent(SPECIAL_ODDS[rarity])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="caption">
        Meals pay the same whatever the calories, and water stops paying at your goal. A workout counts once you finish it with at least half its sets done.
      </p>
    </Sheet>
  );
}

export { DroidStage, HangarPage, CrateSheet, OddsSheet, PreviewSheet, Bolts };
