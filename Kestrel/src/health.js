// Apple Health energy, available only inside the Xcode app. Kept in memory, never in the journal.
import { useEffect, useSyncExternalStore } from "react";
import { nativeBridge } from "./storage.js";
import { todayKey, weekOf } from "./model.js";

let state = { status: "unavailable", days: {} };
const listeners = new Set(),
  update = (next) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
  },
  subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  ask = (operation, more) => nativeBridge.postMessage({ operation, ...more }),
  known = (status) => (["ask", "connected"].includes(status) ? status : "unavailable");

async function refreshHealth(date) {
  if (!nativeBridge) return;
  try {
    const status = known(await ask("healthStatus"));
    if (status !== "connected") return update({ status, days: {} });
    const week = weekOf(date),
      today = todayKey(),
      to = week[6] < today ? week[6] : today;
    const read = week[0] <= to ? JSON.parse(await ask("healthRead", { from: week[0], to })) : {},
      days = { ...state.days };
    // Replace the whole week, so data removed or no longer shared disappears here too.
    for (const day of week) delete days[day];
    update({ status, days: { ...days, ...read } });
  } catch {
    // Health is locked with the phone. The last reading, or the estimate, stays on screen.
  }
}
async function connectHealth(date) {
  update({ status: known(await ask("healthConnect")) });
  await refreshHealth(date);
}
function useHealth(date) {
  const health = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (!nativeBridge) return;
    const refresh = () => !document.hidden && refreshHealth(date),
      timer = setInterval(refresh, 3e5);
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [date]);
  return { status: health.status, day: health.days[date] };
}

export { useHealth, connectHealth };
