// Game rules. Bolts and crates are worked out from the journal every time, so unticking a set
// takes its reward back and ticking it again can't earn twice. Only choices are stored in
// `book.game`: what was opened, bought and equipped. Every chassis keeps its own record in `game.builds`: its items,
// what it's wearing, and the bolts earned while it was in use, which set its sector. Bolts to spend are shared.
import { ITEMS } from "./items.js";
import { addDays, daysBetween, dayView, fluidMl, weekOf } from "./model.js";

const REWARDS = { set: 5, exercise: 10, session: 25, class: 40, meal: 8, glass: 2, hydrated: 15, checkin: 10 },
  MAX_SETS = 40,
  MAX_MEALS = 5,
  FUEL_MEALS = 3,
  WEEK_DAYS = 5,
  GLASS_ML = 237,
  RARITIES = ["common", "rare", "epic", "legendary"],
  // Every accessory, ability and friend costs more than any paint, optic or spark, and every chassis more than those.
  STYLE_PRICES = { common: 180, rare: 420, epic: 900, legendary: 1800 },
  PRICES = {
    paint: STYLE_PRICES,
    lens: STYLE_PRICES,
    spark: STYLE_PRICES,
    accessory: { common: 2000, rare: 2600, epic: 3400, legendary: 4500 },
    ability: { common: 2400, rare: 3200, epic: 4400, legendary: 6000 },
    friend: { common: 2400, rare: 3200, epic: 4400, legendary: 6000 },
    chassis: { rare: 8000, epic: 12000, legendary: 18000 },
  },
  ODDS = { common: 60, rare: 27, epic: 10, legendary: 3 },
  SPECIAL_ODDS = { common: 0, rare: 65, epic: 27, legendary: 8 },
  ITEM_CHANCE = 0.55,
  // Week and Sector crates can hold something from the bigger categories. A chassis is never in a crate.
  UPGRADE_CHANCE = 0.12,
  UPGRADE_KINDS = ["accessory", "ability", "friend"];

const ITEM = Object.fromEntries(ITEMS.map((entry) => [entry.id, entry])),
  STARTER = {
    paint: "paint-rescue",
    lens: "lens-mint",
    spark: "spark-bolts",
    scene: "scene-workshop",
    accessory: "accessory-none",
    ability: "ability-none",
    friend: "friend-none",
    chassis: "chassis-scout",
  },
  KINDS = Object.keys(STARTER).filter((kind) => kind !== "chassis"),
  isStarter = (entry) => STARTER[entry.kind] === entry.id,
  COLLECTIBLE = ITEMS.filter((entry) => entry.kind !== "chassis" && !isStarter(entry)).length,
  SCENES = ITEMS.filter((entry) => entry.kind === "scene"),
  LOOT = ITEMS.filter((entry) => PRICES[entry.kind] === STYLE_PRICES && RARITIES.includes(entry.rarity)),
  UPGRADES = ITEMS.filter((entry) => UPGRADE_KINDS.includes(entry.kind) && RARITIES.includes(entry.rarity)),
  priceOf = (entry) => PRICES[entry.kind]?.[entry.rarity],
  // A chassis also needs a total earned across every chassis. Everything else only needs the bolts.
  boltsShort = (state, entry) => Math.max(0, (entry.needs || 0) - state.lifetime),
  // Anything can be previewed. Buying takes a price, enough bolts, and for a chassis the total earned.
  canBuy = (state, entry) => !state.owned.has(entry.id) && priceOf(entry) > 0 && state.bolts >= priceOf(entry) && !boltsShort(state, entry);

const newBuild = (today) => ({ built: today, owned: {}, equipped: {}, earned: 0 }),
  newGame = (today) => ({ since: today, chassis: STARTER.chassis, builds: { [STARTER.chassis]: newBuild(today) }, mark: 0, crates: {}, spent: 0, bonus: 0, dry: 0 });

// Games saved before each chassis had its own record kept one list of items. That all belongs to the Scout.
function withBuilds(game, lifetime) {
  if (game.builds) return game;
  const { owned = {}, equipped = {}, ...rest } = game,
    bodies = Object.keys(owned).filter((id) => ITEM[id]?.kind === "chassis"),
    { chassis: wearing, ...worn } = equipped,
    active = bodies.includes(wearing) ? wearing : STARTER.chassis,
    behind = active === STARTER.chassis ? 0 : lifetime;
  return {
    ...rest,
    chassis: active,
    mark: behind,
    builds: {
      ...Object.fromEntries(bodies.map((id) => [id, newBuild(owned[id])])),
      [STARTER.chassis]: { ...newBuild(game.since), owned: Object.fromEntries(Object.entries(owned).filter(([id]) => !bodies.includes(id))), equipped: worn, earned: behind },
    },
  };
}

// Rewards stop at the goal, and the goal used here is bounded, so drinking more never pays more.
const waterTarget = (book) => Math.max(1000, Math.min(3000, book.goals.waterMl || 64 * 29.5735295625));

function tallyDay(day = {}, target) {
  const sets = day.run?.sets || [],
    done = sets.flat().filter((set) => set.done).length,
    total = sets.flat().length,
    cleared = sets.filter((list) => list.length && list.every((set) => set.done)).length,
    classes = (day.classes || []).filter((entry) => entry.log).length,
    meals = (day.eaten?.length || 0) + (day.intake || []).filter((entry) => entry.kind === "Food").length,
    water = (day.intake || []).reduce((sum, entry) => sum + (entry.kind === "Water" ? fluidMl(entry) : 0), 0),
    hydrated = water >= target - 1,
    trained = !!day.run?.end && done > 0 && done * 2 >= total,
    fueled = meals >= FUEL_MEALS && hydrated,
    checkin = day.kg != null || day.cm != null;
  return {
    done,
    total,
    classes,
    meals,
    water,
    hydrated,
    trained,
    fueled,
    active: !!(done || classes || meals || water || checkin),
    bolts:
      Math.min(MAX_SETS, done) * REWARDS.set +
      cleared * REWARDS.exercise +
      (trained ? REWARDS.session : 0) +
      Math.min(2, classes) * REWARDS.class +
      Math.min(MAX_MEALS, meals) * REWARDS.meal +
      Math.floor((Math.min(water, target) + 1) / GLASS_ML) * REWARDS.glass +
      (hydrated ? REWARDS.hydrated : 0) +
      (checkin ? REWARDS.checkin : 0),
  };
}

const sectorCost = (index) => Math.min(1000, 350 + index * 150),
  sectorName = (index) => SCENES[index % SCENES.length].name + (index >= SCENES.length ? " " + (Math.floor(index / SCENES.length) + 1) : "");

function sectorAt(lifetime) {
  let index = 0,
    into = lifetime;
  while (into >= sectorCost(index)) into -= sectorCost(index++);
  return { index, into, cost: sectorCost(index), name: sectorName(index), next: sectorName(index + 1) };
}

const CRATE_LABELS = {
  welcome: "Welcome crate",
  train: "Workout crate",
  class: "Class crate",
  fuel: "Fuel crate",
  week: "Week crate",
  sector: "Sector crate",
};
const crate = (id, kind, date) => ({ id, kind, date, label: CRATE_LABELS[kind], special: ["welcome", "week", "sector"].includes(kind) });

// Consecutive active days. One missed day in any run of seven is forgiven, and today
// doesn't count against the run until it's over.
function momentum(active, today, since) {
  let count = 0,
    lastMiss = null;
  for (let date = active.has(today) ? today : addDays(today, -1); date >= since; date = addDays(date, -1)) {
    if (active.has(date)) count++;
    else if (lastMiss && daysBetween(date, lastMiss) < 7) break;
    else if (!active.has(addDays(date, -1))) break;
    else lastMiss = date;
  }
  return count;
}

function gameState(book, today) {
  const saved = book.game || newGame(today),
    target = waterTarget(book),
    activeDays = new Set(),
    earned = [crate("welcome", "welcome", saved.since)],
    weeks = {};
  let lifetime = 0;
  for (const date of Object.keys(book.days).sort()) {
    if (date < saved.since || date > today) continue;
    const tally = tallyDay(book.days[date], target);
    lifetime += tally.bolts;
    if (tally.active) {
      activeDays.add(date);
      const monday = weekOf(date)[0];
      weeks[monday] = (weeks[monday] || 0) + 1;
      if (weeks[monday] === WEEK_DAYS) earned.push(crate(monday + ":week", "week", monday));
    }
    if (tally.trained) earned.push(crate(date + ":train", "train", date));
    if (tally.classes) earned.push(crate(date + ":class", "class", date));
    if (tally.fueled) earned.push(crate(date + ":fuel", "fuel", date));
  }
  const game = withBuilds(saved, lifetime),
    active = game.chassis,
    bodies = Object.fromEntries(
      Object.entries(game.builds).map(([id, build]) => {
        // Bolts count toward the chassis in use when they were earned.
        const sector = sectorAt(Math.max(0, build.earned + (id === active ? lifetime - game.mark : 0)));
        for (let n = 1; n <= sector.index; n++) earned.push(crate(id === STARTER.chassis ? "sector:" + n : "sector:" + id.slice(8) + ":" + n, "sector", today));
        return [id, { sector, collected: Object.keys(build.owned).length + Math.min(sector.index, SCENES.length - 1), worn: build.equipped }];
      }),
    ),
    { sector } = bodies[active],
    build = game.builds[active],
    owned = new Set([
      ...KINDS.map((kind) => STARTER[kind]),
      STARTER.chassis,
      ...Object.keys(game.builds),
      ...Object.keys(build.owned),
      ...SCENES.slice(0, sector.index + 1).map((entry) => entry.id),
    ]),
    pick = (kind) => ITEM[owned.has(build.equipped[kind]) ? build.equipped[kind] : STARTER[kind]] || ITEM[STARTER[kind]],
    look = { ...Object.fromEntries(KINDS.map((kind) => [kind, pick(kind)])), chassis: ITEM[active] || ITEM[STARTER.chassis] };
  return {
    game,
    lifetime,
    bolts: Math.max(0, lifetime + game.bonus - game.spent),
    sector,
    bodies,
    crates: earned.filter((entry) => !game.crates[entry.id]),
    owned,
    look,
    momentum: momentum(activeDays, today, game.since),
    week: weeks[weekOf(today)[0]] || 0,
    target,
  };
}

function crateStatus(state, date, kind) {
  const id = date + ":" + kind;
  return state.crates.find((entry) => entry.id === id) ? "ready" : state.game.crates[id] ? "opened" : "locked";
}

function rollItem(owned, special, random, items = LOOT) {
  const odds = special ? SPECIAL_ODDS : ODDS,
    left = (rarity) => items.filter((entry) => entry.rarity === rarity && !owned.has(entry.id));
  let roll = random() * 100,
    index = 0;
  for (; index < RARITIES.length - 1 && roll >= odds[RARITIES[index]]; index++) roll -= odds[RARITIES[index]];
  // A finished tier rolls over to the next one that still has something new.
  const order = [index, ...RARITIES.keys()].filter((n) => left(RARITIES[n]).length);
  if (!order.length) return null;
  const pool = left(RARITIES[order[0]]);
  return pool[Math.floor(random() * pool.length)];
}

// Adds an item to the chassis in use.
const changeBuild = (game, patch) => ({ ...game, builds: { ...game.builds, [game.chassis]: { ...game.builds[game.chassis], ...patch } } }),
  keepItem = (game, entry, today) => changeBuild(game, { owned: { ...game.builds[game.chassis].owned, [entry.id]: today } }),
  wearItem = (game, entry) => changeBuild(game, { equipped: { ...game.builds[game.chassis].equipped, [entry.kind]: entry.id } });

// Puts the current chassis away with everything it has, and brings out another with its own things.
function swapChassis({ game, lifetime }, id, today) {
  if (id === game.chassis) return game;
  const { builds, chassis, mark } = game;
  return {
    ...game,
    chassis: id,
    mark: lifetime,
    builds: { ...builds, [chassis]: { ...builds[chassis], earned: builds[chassis].earned + lifetime - mark }, [id]: builds[id] || newBuild(today) },
  };
}

// Returns the result plus the game to save. Saving happens before the reveal, so closing early keeps the prize.
function openCrate(state, entry, today, random = Math.random) {
  const { game } = state,
    certain = entry.special || game.dry >= 2,
    upgrade = ["week", "sector"].includes(entry.kind) && random() < UPGRADE_CHANCE && rollItem(state.owned, false, random, UPGRADES),
    found = upgrade || (certain || random() < ITEM_CHANCE ? rollItem(state.owned, entry.special, random) : null),
    bolts = Math.round((found ? 10 + random() * 20 : 40 + random() * 60) / 5) * 5;
  return {
    found,
    bolts,
    game: {
      ...(found ? keepItem(game, found, today) : game),
      crates: { ...game.crates, [entry.id]: found?.id || "bolts" },
      bonus: game.bonus + bolts,
      dry: found ? 0 : game.dry + 1,
    },
  };
}

// Adds a battle prize once, however often it's tapped or the page is reloaded. Like bolts from crates it can be spent, but
// it isn't earned: it doesn't move the sector, and no battle counts it.
const collectPrize = (game, { id, reward }) => (game.prizes?.[id] != null || !(reward > 0) ? game : { ...game, bonus: game.bonus + reward, prizes: { ...game.prizes, [id]: reward } });

const equipItem = (state, entry, today) => (entry.kind === "chassis" ? swapChassis(state, entry.id, today) : wearItem(state.game, entry)),
  buyItem = (state, entry, today) => ({
    ...(entry.kind === "chassis" ? swapChassis(state, entry.id, today) : wearItem(keepItem(state.game, entry, today), entry)),
    spent: state.game.spent + priceOf(entry),
  });

function missions(book, date, target) {
  const view = dayView(book, date),
    tally = tallyDay(book.days[date], target),
    sets = view.day.run ? tally.total : view.work.moves.reduce((sum, move) => sum + move.sets, 0);
  return {
    tally,
    train: view.main
      ? { kind: "class", title: view.main.title, value: Number(!!view.main.log), total: 1, unit: "class", done: !!view.main.log }
      : view.work.mode === "Rest"
        ? null
        : { kind: "train", title: view.work.title, value: tally.done, total: sets, unit: "sets", done: tally.trained },
    meals: { value: Math.min(FUEL_MEALS, tally.meals), total: FUEL_MEALS, done: tally.meals >= FUEL_MEALS },
    water: { value: Math.min(tally.water, target), total: target, done: tally.hydrated },
  };
}

export {
  REWARDS,
  RARITIES,
  PRICES,
  priceOf,
  boltsShort,
  canBuy,
  isStarter,
  COLLECTIBLE,
  UPGRADE_CHANCE,
  ODDS,
  SPECIAL_ODDS,
  ITEM_CHANCE,
  WEEK_DAYS,
  FUEL_MEALS,
  ITEMS,
  STARTER,
  SCENES,
  newGame,
  waterTarget,
  tallyDay,
  sectorAt,
  sectorName,
  gameState,
  crateStatus,
  openCrate,
  buyItem,
  equipItem,
  collectPrize,
  missions,
};
