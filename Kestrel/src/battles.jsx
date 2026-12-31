import { useState } from "react";
import { SwordsIcon, CheckIcon, XIcon, BoltIcon, ShuffleIcon, TrophyIcon, ChevronRightIcon } from "lucide-react";
import { useApp, Sheet } from "./ui.jsx";
import { Avatar } from "./droid.jsx";
import { SocialGate, OldNews, Confirm, Problem, useTask } from "./friends.jsx";
import { collectPrize } from "./game.js";
import { LENGTHS, trainingLoad } from "./battle.js";
import { lookOf } from "./card.js";
import { daysBetween, formatDay } from "./model.js";
import { call } from "./social.js";

const lengthOf = (battle) => LENGTHS.find((length) => length.days === battle.days).name,
  bolts = (n) => n.toLocaleString("en-US") + (n === 1 ? " bolt" : " bolts"),
  nameOf = (battle) => battle.them?.name || "Someone who left",
  incoming = (battle) => battle.status === "waiting" && !battle.sent,
  uncollected = (battle, state) => battle.reward > 0 && state.game.prizes?.[battle.id] == null,
  // Challenges to answer and prizes to collect.
  battleNews = (social, state) => (social.battles || []).filter((battle) => incoming(battle) || uncollected(battle, state)).length,
  RESULTS = { won: "You won", lost: "You lost", draw: "A draw", none: "Nobody scored" };

function timing(battle, today) {
  if (battle.start > today) return daysBetween(today, battle.start) === 1 ? "Starts tomorrow" : "Starts " + formatDay(battle.start);
  const left = daysBetween(today, battle.end) + 1;
  return left > 1 ? left + " days left" : left === 1 ? "Last day" : "Waiting for final scores";
}

function useCollect() {
  const { state, write, toast } = useApp();
  return (battle) => {
    write("game", collectPrize(state.game, battle));
    toast(bolts(battle.reward) + " added");
  };
}

function Versus({ battle }) {
  const { state } = useApp(),
    { me, them } = battle,
    total = me.score + them.score,
    ahead = me.score === them.score ? "" : me.score > them.score ? "me" : "them";
  return (
    <div className="versus">
      <div className="versusSides">
        <span>
          <Avatar look={state.look} />
          <strong>You</strong>
        </span>
        <span className="versusScore">
          <b className={ahead === "me" ? "ahead" : ""}>{me.score.toLocaleString("en-US")}</b>
          <SwordsIcon aria-label="against" />
          <b className={ahead === "them" ? "ahead" : ""}>{them.score.toLocaleString("en-US")}</b>
        </span>
        <span>
          {them.look ? <Avatar look={lookOf(them)} /> : <i className="avatar" />}
          <strong>{nameOf(battle)}</strong>
        </span>
      </div>
      <div className="versusBar" aria-hidden="true">
        <i style={{ width: (total ? (me.score / total) * 100 : 50) + "%" }} />
      </div>
    </div>
  );
}

const BattlePage = () => (
  <SocialGate title="Battle" lead="Challenge a friend or a random opponent. Whoever earns the most from completed sets wins a pile of bolts. Your food, weight and notes stay private.">
    <BattleHome />
  </SocialGate>
);
function BattleHome() {
  const { social, state, today, open } = useApp(),
    { busy, problem, run } = useTask(),
    collect = useCollect(),
    { battles } = social,
    challenges = (battles || []).filter((battle) => battle.status === "waiting"),
    running = (battles || []).filter((battle) => battle.status === "running"),
    over = (battles || []).filter((battle) => battle.status === "over");
  const drop = (battle) => run(() => social.act("leave_battle", { battle: battle.id }));
  return (
    <>
      <div className="pagehead row">
        <h1>Battle</h1>
        {battles && (
          <button className="primary compact" onClick={() => open("newBattle")}>
            <SwordsIcon />
            New battle
          </button>
        )}
      </div>
      <OldNews />
      {!battles ? (
        <p className="muted">Battles aren’t available right now. Your friends and journal still work.</p>
      ) : (
        <div className="battles">
          <Problem>{problem}</Problem>
          {challenges.length > 0 && (
            <section className="hangarBlock">
              <div className="row heading">
                <h2>Challenges</h2>
              </div>
              {challenges.map((battle) => (
                <div key={battle.id} className="friendRow">
                  {battle.them?.look && <Avatar look={lookOf(battle.them)} />}
                  <span className="friendText">
                    <strong>{battle.open ? "Looking for an opponent" : nameOf(battle)}</strong>
                    <small>{lengthOf(battle) + " \xB7 " + bolts(battle.prize) + (battle.sent && !battle.open ? " \xB7 Waiting" : "")}</small>
                  </span>
                  {battle.sent ? (
                    <button className="link" disabled={busy} aria-label={battle.open ? "Stop looking" : "Take back challenge to " + nameOf(battle)} onClick={() => drop(battle)}>
                      Cancel
                    </button>
                  ) : (
                    <>
                      <button className="circle" aria-label={"Decline " + nameOf(battle)} disabled={busy} onClick={() => drop(battle)}>
                        <XIcon />
                      </button>
                      <button className="circle accept" aria-label={"Accept " + nameOf(battle)} disabled={busy} onClick={() => open("acceptBattle", -1, battle.id)}>
                        <CheckIcon />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </section>
          )}
          <section className="hangarBlock">
            <div className="row heading">
              <h2>{running.length ? "Running" : "No battle running"}</h2>
              <button className="link" onClick={() => open("fairness")}>
                How scoring works
              </button>
            </div>
            {!running.length && <p className="muted">Pick a length and challenge someone. The one who earns the most from completed sets takes the prize.</p>}
            {running.map((battle) => (
              <button key={battle.id} className="battleCard" onClick={() => open("battle", -1, battle.id)}>
                <Versus battle={battle} />
                <span className="row">
                  <span>{battle.them.gaveUp ? nameOf(battle) + " gave up" : timing(battle, today)}</span>
                  <span className="bolts">
                    <BoltIcon aria-hidden="true" />
                    {battle.prize.toLocaleString("en-US")}
                    <span className="srOnly"> bolts to win</span>
                  </span>
                </span>
              </button>
            ))}
          </section>
          {over.length > 0 && (
            <section className="hangarBlock">
              <div className="row heading">
                <h2>Results</h2>
              </div>
              {over.map((battle) => (
                <div key={battle.id} className="friendRow">
                  <button className="friendOpen" onClick={() => open("battle", -1, battle.id)}>
                    {battle.them.look ? <Avatar look={lookOf(battle.them)} /> : <i className="avatar" />}
                    <span className="friendText">
                      <strong>{RESULTS[battle.result] + (battle.result === "none" ? "" : " \xB7 " + battle.me.score.toLocaleString("en-US") + "\u2013" + battle.them.score.toLocaleString("en-US"))}</strong>
                      <small>{nameOf(battle) + " \xB7 " + lengthOf(battle) + " \xB7 " + formatDay(battle.end)}</small>
                    </span>
                  </button>
                  {uncollected(battle, state) ? (
                    <button className="primary compact" onClick={() => collect(battle)}>
                      {"Collect " + battle.reward.toLocaleString("en-US")}
                    </button>
                  ) : battle.reward > 0 ? (
                    <small>{"+" + battle.reward.toLocaleString("en-US")}</small>
                  ) : (
                    <ChevronRightIcon className="muted" />
                  )}
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </>
  );
}

function BattleSheet() {
  const { social, state, today, extra, open, close, toast } = useApp(),
    battle = social.battles?.find((entry) => entry.id === extra),
    collect = useCollect(),
    [asking, setAsking] = useState("");
  if (!battle?.them) {
    return (
      <Sheet title="Battle">
        <p>This battle is no longer here.</p>
        <button className="primary" onClick={close}>
          Done
        </button>
      </Sheet>
    );
  }
  const { me, them, status } = battle,
    name = nameOf(battle),
    done = status === "over";
  function leave(kind) {
    close();
    social.act(...(kind === "block" ? ["block_person", { person: them.id }] : ["leave_battle", { battle: battle.id }])).then(
      () => toast(kind === "block" ? name + " is blocked" : "You gave up the battle"),
      (error) => toast(error.message),
    );
  }
  return (
    <Sheet title={done ? RESULTS[battle.result] : lengthOf(battle) + " battle"}>
      <Versus battle={battle} />
      <dl className="battleFacts">
        {[
          ["Dates", formatDay(battle.start) + " \u2013 " + formatDay(battle.end)],
          !done && ["Time", timing(battle, today)],
          ["Prize", bolts(battle.prize)],
          ["Your sets count", "\xD7" + me.weight],
          [name + "\u2019s sets count", "\xD7" + them.weight],
        ]
          .filter(Boolean)
          .map(([term, value]) => (
            <div key={term} className="row">
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      {!done && today > battle.end && (
        <p className="caption">{"Ends once you’ve both opened Kestrel, or on " + new Date(battle.closes).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }) + " at the latest."}</p>
      )}
      {!done && them.gaveUp && <p className="callout">{name + " gave up. The prize is yours when the time is up, as long as you’ve completed a set."}</p>}
      {done && me.gaveUp && <p className="caption">You gave this one up.</p>}
      {done && battle.result === "draw" && <p className="caption">Same score, so you split the prize.</p>}
      {done && uncollected(battle, state) && (
        <button className="primary" onClick={() => collect(battle)}>
          <TrophyIcon />
          {"Collect " + bolts(battle.reward)}
        </button>
      )}
      <button className="secondary" onClick={() => open("fairness")}>
        How scoring works
      </button>
      {asking ? (
        <Confirm
          title={asking === "block" ? "Block " + name + "?" : "Give up?"}
          action={asking === "block" ? "Block" : "Give up"}
          onCancel={() => setAsking("")}
          onConfirm={() => leave(asking)}
        >
          {asking === "block"
            ? "You won\u2019t be matched again, and they won\u2019t be told." + (done ? "" : " You also give up this battle.") + (them.friend ? " This removes them as a friend and deletes your messages for both of you." : "")
            : name + " can then win with a single set. You can\u2019t take this back."}
        </Confirm>
      ) : (
        <div className="friendActions">
          {!done && (
            <button className="link" onClick={() => setAsking("leave")}>
              Give up
            </button>
          )}
          {them.id && (
            <button className="link" onClick={() => setAsking("block")}>
              {"Block " + name}
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}

function NewBattleSheet() {
  const { social, book, today, extra, close, toast } = useApp(),
    [days, setDays] = useState(7),
    [rival, setRival] = useState(() => (social.friends.some((friend) => friend.id === extra) ? extra : social.friends[0]?.id || "random")),
    { busy, problem, run } = useTask(),
    friend = social.friends.find((entry) => entry.id === rival);
  return (
    <Sheet title="New battle">
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            const load = trainingLoad(book, today);
            let found;
            if (friend) await call("challenge_friend", { friend: friend.id, days, ...load });
            else found = await call("find_battle", { days, ...load, today });
            await social.refresh();
            close();
            toast(friend ? "Challenge sent to " + friend.name : found === "matched" ? "Opponent found. It starts tomorrow." : "Looking for an opponent");
          });
        }}
      >
        <fieldset className="battleLengths">
          <legend className="fieldname">How long?</legend>
          {LENGTHS.map((length) => (
            <button key={length.days} type="button" aria-pressed={days === length.days} onClick={() => setDays(length.days)}>
              <strong>{length.name}</strong>
              <span className="bolts">
                <BoltIcon aria-hidden="true" />
                {length.prize.toLocaleString("en-US")}
                <span className="srOnly"> bolts to the winner</span>
              </span>
            </button>
          ))}
        </fieldset>
        <fieldset className="battleRivals">
          <legend className="fieldname">Against</legend>
          {social.friends.map((entry) => (
            <button key={entry.id} type="button" aria-pressed={rival === entry.id} onClick={() => setRival(entry.id)}>
              <Avatar look={lookOf(entry.card)} />
              <strong>{entry.name}</strong>
              {rival === entry.id && <CheckIcon />}
            </button>
          ))}
          <button type="button" aria-pressed={!friend} onClick={() => setRival("random")}>
            <i className="avatar">
              <ShuffleIcon />
            </i>
            <strong>
              Random opponent
              <small>They’ll see your name and droid</small>
            </strong>
            {!friend && <CheckIcon />}
          </button>
        </fieldset>
        <p className="caption">It starts the day after {friend ? "they accept" : "someone is found"}, so you both get the same full days.</p>
        <Problem>{problem}</Problem>
        <button className="primary" disabled={busy}>
          <SwordsIcon />
          {friend ? "Challenge " + friend.name : "Find an opponent"}
        </button>
      </form>
    </Sheet>
  );
}

function AcceptSheet() {
  const { social, book, today, extra, close, toast } = useApp(),
    { busy, problem, run } = useTask(),
    battle = social.battles?.find((entry) => entry.id === extra && incoming(entry));
  if (!battle) {
    return (
      <Sheet title="Challenge">
        <p>{problem || "This challenge is no longer here."}</p>
        <button className="primary" onClick={close}>
          Done
        </button>
      </Sheet>
    );
  }
  return (
    <Sheet title={nameOf(battle) + " challenged you"}>
      <p>{"A " + lengthOf(battle).replace("3 days", "3-day").replace("1 week", "one-week").replace("1 month", "one-month") + " battle for " + bolts(battle.prize) + ", starting tomorrow. Whoever earns the most from completed sets wins."}</p>
      <p className="caption">Your score is shared with them. Your workouts, weights and notes aren’t.</p>
      <Problem>{problem}</Problem>
      <button
        className="primary"
        disabled={busy}
        onClick={() =>
          run(async () => {
            await call("accept_battle", { battle: battle.id, ...trainingLoad(book, today), today }).catch(async (error) => {
              await social.refresh();
              throw error;
            });
            await social.refresh();
            close();
            toast("It’s on. The battle starts tomorrow.");
          })
        }
      >
        <SwordsIcon />
        Accept
      </button>
      <button
        className="secondary"
        disabled={busy}
        onClick={() =>
          run(async () => {
            await social.act("leave_battle", { battle: battle.id });
            close();
          })
        }
      >
        Decline
      </button>
    </Sheet>
  );
}

function FairnessSheet() {
  return (
    <Sheet title="How scoring works">
      <p>Only completed sets score. Crates, meals, water, classes, check-ins and the bonuses for finishing a workout don’t count. Neither do bolts you already have.</p>
      <h3>Different workouts</h3>
      <p>A set is worth the time it takes with its rest. An average strength set is worth about 5, and a 30-minute walk counts as one long set worth about 75. The weight you lift doesn’t matter.</p>
      <h3>Different schedules</h3>
      <p>
        Your sets are multiplied by between 0.4 and 3, depending on how much you train. Finishing your plan is worth about the same whether that’s three short days or six long ones. The number is fixed when the battle is agreed. If you’ve been doing more than your plan says, that’s used instead.
      </p>
      <h3>Limits</h3>
      <p>Extra sets count, up to 200 a day. Unticking a set takes it back. Scores rely on both of you logging honestly.</p>
      <h3>The end</h3>
      <p>Days follow your own clock. Open Kestrel after the last day to send your final sets. The winner takes the whole prize, and a draw splits it. You can be in three battles at once.</p>
    </Sheet>
  );
}

export { BattlePage, BattleSheet, NewBattleSheet, AcceptSheet, FairnessSheet, battleNews };
