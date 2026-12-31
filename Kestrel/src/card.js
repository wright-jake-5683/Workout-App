// The card friends see: the droid, and a few totals. Nothing about food, water, weight or notes goes in it.
import { z } from "zod";
import { ITEMS, STARTER } from "./game.js";
import { daysBetween } from "./model.js";

const count = z.number().int().nonnegative().max(1e9).catch(0),
  // A friend may run a newer Kestrel, so an item this copy doesn't know becomes the starter one.
  wearing = (kind) => z.string().catch(STARTER[kind]).transform((id) => (ITEMS.some((entry) => entry.kind === kind && entry.id === id) ? id : STARTER[kind])),
  lookSchema = z.object(Object.fromEntries(Object.keys(STARTER).map((kind) => [kind, wearing(kind)]))),
  cardSchema = z.object({
    look: z.preprocess((look) => look ?? {}, lookSchema),
    sector: count,
    streak: count,
    bolts: count,
    workouts: count,
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).catch(""),
  });

const parseCard = (card) => cardSchema.parse(card && typeof card === "object" ? card : {});

function makeCard(book, state, today) {
  const days = Object.entries(book.days).filter(([date]) => date <= today);
  return parseCard({
    look: Object.fromEntries(Object.keys(STARTER).map((kind) => [kind, state.look[kind].id])),
    sector: state.sector.index,
    streak: state.momentum,
    bolts: state.lifetime,
    workouts: days.reduce((sum, [, day]) => sum + (day.run?.end ? 1 : 0) + (day.classes || []).filter((entry) => entry.log).length, 0),
    day: today,
  });
}

const lookOf = (card) => Object.fromEntries(Object.entries(card.look).map(([kind, id]) => [kind, ITEMS.find((entry) => entry.id === id)]));

// A card is only as fresh as the last time its owner opened Kestrel, so an old streak isn't shown as a live one.
// Time zones can put a friend's day one ahead.
function freshness(card, today) {
  if (!card.day) return { age: null, streak: null };
  const age = Math.max(0, daysBetween(card.day, today));
  return { age, streak: age <= 2 ? card.streak : null };
}

export { parseCard, makeCard, lookOf, freshness };
