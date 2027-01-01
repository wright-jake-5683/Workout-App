import { createRoot } from "react-dom/client";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  HouseIcon,
  DumbbellIcon,
  UtensilsIcon,
  ChartNoAxesCombinedIcon,
  LoaderCircleIcon,
  PlusIcon,
  SettingsIcon,
  WarehouseIcon,
  SwordsIcon,
} from "lucide-react";
import { IntakeSheet } from "./diary.jsx";
import { ClassesSheet, ClassEditor, ClassLogSheet } from "./classes.jsx";
import { SettingsSheet, PlanGuide, QuickLog, CalendarSheet } from "./settings.jsx";
import { GoalSheet, CheckinSheet, BodyGoalSheet, ForecastSheet, WeightHelp, ProgressPage } from "./progress.jsx";
import { NutritionTargets, MealEditor, MealInfo, NutritionPage } from "./nutrition.jsx";
import { WorkoutEditor, SessionSheet, WorkoutOptions, WorkoutsPage } from "./workouts.jsx";
import { NewPlanSheet } from "./new-plan.jsx";
import { useJournal } from "./journal.js";
import { todayKey } from "./model.js";
import { Brand, AppContext, TABS, PageHead, Sheet } from "./ui.jsx";
import { IS_DEVICE_EDITION, OfflineNotice, prepareOffline } from "./offline.jsx";
import { TodayPage, BurnSheet } from "./today.jsx";
import { HangarPage, CrateSheet, OddsSheet, PreviewSheet } from "./hangar.jsx";
import { Celebration } from "./celebrate.jsx";
import { FriendsPage, FriendsButton, SignButton, SignOutSheet, FriendSheet, ChatSheet, AddFriendSheet, AccountSheet } from "./friends.jsx";
import { BattlePage, BattleSheet, NewBattleSheet, AcceptSheet, FairnessSheet, battleNews } from "./battles.jsx";
import { useSocial } from "./social.js";
import { makeCard } from "./card.js";
import { gameState, newGame } from "./game.js";
import { DemoProvider } from "./demos/player.jsx";
import { RestDock } from "./rest.jsx";

const TAB_ICONS = [HouseIcon, DumbbellIcon, SwordsIcon, WarehouseIcon, UtensilsIcon, ChartNoAxesCombinedIcon],
  SHEETS = {
    burn: BurnSheet,
    crate: CrateSheet,
    odds: OddsSheet,
    preview: PreviewSheet,
    intake: IntakeSheet,
    classes: ClassesSheet,
    addClass: ClassEditor,
    editClass: ClassEditor,
    classLog: ClassLogSheet,
    settings: SettingsSheet,
    goal: GoalSheet,
    checkin: CheckinSheet,
    body: BodyGoalSheet,
    nutrition: NutritionTargets,
    meal: MealEditor,
    mealinfo: MealInfo,
    work: WorkoutEditor,
    guide: PlanGuide,
    newPlan: NewPlanSheet,
    log: QuickLog,
    calendar: CalendarSheet,
    session: SessionSheet,
    options: WorkoutOptions,
    forecast: ForecastSheet,
    weightHelp: WeightHelp,
    friend: FriendSheet,
    chat: ChatSheet,
    addFriend: AddFriendSheet,
    account: AccountSheet,
    signOut: SignOutSheet,
    battle: BattleSheet,
    newBattle: NewBattleSheet,
    acceptBattle: AcceptSheet,
    fairness: FairnessSheet,
  };
function App() {
  const { book, status, save, retry, resolve } = useJournal(),
    [s, u] = useState("Today"),
    [n, r] = useState(""),
    [d, f] = useState(""),
    [x, y] = useState(null),
    [c, B] = useState(-1),
    [S, _] = useState(""),
    [extra, setExtra] = useState(undefined),
    h = useRef(null),
    state = useMemo(() => (book && d ? gameState(book, d) : null), [book, d]),
    card = useMemo(() => (state ? makeCard(book, state, d) : null), [state]),
    social = useSocial(card, s === "Friends" || s === "Battle", book, d);
  // Existing journals join the game on first launch. Earlier days aren't counted. Older games get a record per chassis.
  useEffect(() => {
    if (state && !book.game?.builds) save("game", state.game);
  }, [book, d]);
  useEffect(() => {
    const z = todayKey();
    r(z);
    f(z);
    let F = z,
      Le = setInterval(() => {
        const be = todayKey();
        if (be !== F) {
          const $ = F;
          F = be;
          f(be);
          if (!document.querySelector("dialog[open]")) {
            r((fe) => (fe === $ ? be : fe));
          }
        }
      }, 3e4);
    return () => clearInterval(Le);
  }, []);
  function L(z) {
    _(z);
    if (h.current) {
      clearTimeout(h.current);
    }
    h.current = setTimeout(() => _(""), 2400);
  }
  function v() {
    y(null);
  }
  function I(z, F = -1, more) {
    B(F);
    setExtra(more);
    y(z);
  }
  function A(z, F) {
    v();
    u(z);
    if (F) {
      r(F);
    } else {
      if (z === "Today" && s === "Today") {
        r(d);
      }
    }
    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }
  if (!book || !n) {
    return (
      <main className="splash stack">
        <Brand />
        {status === "failed" || status === "sign-in" ? (
          <>
            <p>
              {IS_DEVICE_EDITION
                ? "Couldn\u2019t open your device journal. Check available storage and try again."
                : status === "sign-in"
                  ? "Sign in to open your private journal."
                  : "Connect to the internet to open your journal."}
            </p>
            <button className="secondary" onClick={() => location.reload()}>
              Reload
            </button>
          </>
        ) : (
          <LoaderCircleIcon className="spin" />
        )}
      </main>
    );
  }
  function patchDay(date, z) {
    save(date, {
      ...book.days[date],
      ...z,
    });
  }
  const W = (z) => patchDay(n, z);
  const M = x && SHEETS[x],
    E = {
      Today: TodayPage,
      Workouts: WorkoutsPage,
      Nutrition: NutritionPage,
      Progress: ProgressPage,
      Hangar: HangarPage,
      Friends: FriendsPage,
      Battle: BattlePage,
    }[s];
  return (
    <DemoProvider date={n}>
      <AppContext.Provider
        value={{
          book,
          status,
          d: n,
          today: d,
          tab: s,
          index: c,
          modal: x,
          go: A,
          select: r,
          open: I,
          close: v,
          toast: L,
          write: save,
          patch: W,
          patchDay,
          extra,
          state,
          social,
        }}
      >
        <header className={"bar tab" + s}>
          <div className="shell topbar">
            <button className="logobutton" onClick={() => A("Today", d)} aria-label="Kestrel home">
              <Brand />
            </button>
            <nav aria-label="Main navigation">
              {TABS.map((z, F) => {
                const Le = TAB_ICONS[F],
                  news = z === "Battle" ? battleNews(social, state) : 0;
                // Battles need a server, like Friends.
                if (z === "Battle" && social.phase === "off") return null;
                return (
                  <button key={z} aria-current={z === s ? "page" : undefined} onClick={() => A(z, z === "Today" ? d : undefined)}>
                    <Le />
                    <span>{z}</span>
                    {news > 0 && (
                      <b className="crateCount" aria-label={news + (news === 1 ? " battle needs" : " battles need") + " you"}>
                        {Math.min(9, news)}
                      </b>
                    )}
                    {z === "Hangar" && state.crates.length > 0 && (
                      <b className="crateCount" aria-label={state.crates.length + " crates to open"}>
                        {Math.min(9, state.crates.length)}
                      </b>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="tools inline">
              <button className="quick" aria-label="Quick log" onClick={() => I("log")}>
                <PlusIcon />
                <span>
                  <span className="quickWord">Quick </span>log
                </span>
              </button>
              <FriendsButton />
              <button className="circle" aria-label="Settings" onClick={() => I("settings")}>
                <SettingsIcon />
              </button>
              <SignButton />
            </div>
          </div>
        </header>
        <main className={"shell main tab" + s}>
          <OfflineNotice />
          {status === "conflict" && (
            <button className="notice" onClick={() => I("conflict")}>
              {IS_DEVICE_EDITION
                ? "Your journal changed in another window. Resolve to save."
                : "Changes on another device. Resolve to save."}
            </button>
          )}
          {status === "offline" && (
            <button className="notice" onClick={() => retry()}>
              {IS_DEVICE_EDITION
                ? "Device save failed. Free up space, then tap to retry."
                : "Sync unavailable. Tap to retry before closing."}
            </button>
          )}
          {status === "sign-in" && (
            <button className="notice" onClick={() => location.reload()}>
              Sign back in to sync changes.
            </button>
          )}
          <div key={s} className="tabView">
            {(s === "Nutrition" || s === "Progress") && <PageHead />}
            <E />
          </div>
        </main>
        <RestDock />
        {M && <M key={x} />}
        {x === "conflict" && (
          <Sheet title="Resolve changes">
            <p>
              {IS_DEVICE_EDITION
                ? "This journal changed in another window. Select the copy to keep."
                : "Another device saved a change to the same journal entry. Choose which version to keep for the pending changes."}
            </p>
            <button
              className="secondary"
              onClick={() => {
                resolve(true);
                v();
              }}
            >
              Keep this device’s changes
            </button>
            <button className="secondary" onClick={() => resolve(false)}>
              Load saved version
            </button>
          </Sheet>
        )}
        <Celebration
          state={state}
          onCrate={(fresh) => L(fresh.length > 1 ? fresh.length + " crates earned. Open them in the Hangar." : fresh[0].label + " earned. Open it in the Hangar.")}
        />
        {S && !x && (
          <div role="status" className="toast">
            {S}
          </div>
        )}
      </AppContext.Provider>
    </DemoProvider>
  );
}
createRoot(document.getElementById("kestrel")).render(<App />);
prepareOffline();
