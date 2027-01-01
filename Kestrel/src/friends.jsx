import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  UserPlusIcon,
  MessageCircleIcon,
  SendHorizontalIcon,
  TicketIcon,
  CheckIcon,
  XIcon,
  FlameIcon,
  DumbbellIcon,
  BoltIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  LoaderCircleIcon,
  UsersRoundIcon,
  ShareIcon,
  LogInIcon,
  LogOutIcon,
  SwordsIcon,
} from "lucide-react";
import { useApp, Sheet } from "./ui.jsx";
import { Avatar } from "./droid.jsx";
import { DroidStage } from "./hangar.jsx";
import { sectorName } from "./game.js";
import { lookOf, makeCard, freshness } from "./card.js";
import { call, requestCode, confirmCode, newNonce, EVERY } from "./social.js";

const plural = (n, word) => n.toLocaleString("en-US") + " " + word + (n === 1 ? "" : "s"),
  clock = (at) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  dayName = (at) => {
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5);
    return days <= 0 ? "Today" : days === 1 ? "Yesterday" : new Date(at).toLocaleDateString("en-US", days < 7 ? { weekday: "long" } : { month: "short", day: "numeric" });
  };

// Runs one request at a time and keeps what went wrong.
function useTask() {
  const [busy, setBusy] = useState(false),
    [problem, setProblem] = useState(""),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function run(work) {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      await work();
    } catch (error) {
      if (alive.current) setProblem(error.message);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return { busy, problem, run, setProblem };
}
const Problem = ({ children }) =>
  children ? (
    <p className="problem" role="alert">
      {children}
    </p>
  ) : null;

// A question before something that can't be undone. It opens at the end of a sheet, so it scrolls itself into view.
function Confirm({ title, children, problem, busy, action, onCancel, onConfirm }) {
  const box = useRef(null);
  useEffect(() => {
    // Braces matter: some browsers return a promise here, which React would take for a cleanup function.
    box.current.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div ref={box} className="callout stack confirm">
      <b>{title}</b>
      <p>{children}</p>
      <Problem>{problem}</Problem>
      <div className="two">
        <button className="secondary" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <button className="primary" disabled={busy} onClick={onConfirm}>
          {action}
        </button>
      </div>
    </div>
  );
}

function Stats({ card }) {
  const { today } = useApp(),
    { streak } = freshness(card, today);
  return (
    <dl className="friendStats">
      {[
        [FlameIcon, "Day streak", streak == null ? "\u2013" : streak.toLocaleString("en-US")],
        [DumbbellIcon, "Workouts", card.workouts.toLocaleString("en-US")],
        [BoltIcon, "Bolts earned", card.bolts.toLocaleString("en-US")],
      ].map(([Icon, name, value]) => (
        <div key={name}>
          <dt>
            <Icon aria-hidden="true" />
            {name}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Signing in with an emailed code. People with an invite go through the same two steps, and their code creates the account.
function SignIn({ title, lead }) {
  const { state } = useApp(),
    [joining, setJoining] = useState(false),
    [invite, setInvite] = useState(rememberedInvite),
    [email, setEmail] = useState(""),
    [code, setCode] = useState(""),
    [sent, setSent] = useState(false),
    { busy, problem, run, setProblem } = useTask();
  const ask = () =>
    run(async () => {
      await requestCode(email.trim(), joining ? invite.trim() : undefined);
      if (joining) rememberInvite(invite.trim());
      setCode("");
      setSent(true);
    });
  return (
    <div className="friendsIntro">
      <DroidStage look={state.look} page="friends" />
      <div className="stack">
        <h1>{title}</h1>
        <p className="muted">{lead}</p>
        {sent ? (
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              run(() => confirmCode(email.trim(), code));
            }}
          >
            <label>
              {"Code sent to " + email.trim()}
              <input value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" autoComplete="one-time-code" required minLength={6} autoFocus />
            </label>
            <Problem>{problem}</Problem>
            <button className="primary" disabled={busy || code.length < 6}>
              {busy ? "Checking\u2026" : "Continue"}
            </button>
            <div className="row">
              <button
                type="button"
                className="link"
                onClick={() => {
                  setSent(false);
                  setProblem("");
                }}
              >
                <ChevronLeftIcon />
                Change email
              </button>
              <button type="button" className="link" disabled={busy} onClick={ask}>
                Send a new code
              </button>
            </div>
          </form>
        ) : (
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              ask();
            }}
          >
            <div className="segmented">
              {[
                [false, "Sign in"],
                [true, "I have an invite"],
              ].map(([value, name]) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={joining === value}
                  onClick={() => {
                    setJoining(value);
                    setProblem("");
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            {joining && (
              <label>
                Invite code
                <input value={invite} onChange={(event) => setInvite(event.target.value.toUpperCase())} placeholder="ABCDE-FGHJK" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} required />
              </label>
            )}
            <label>
              Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} required />
            </label>
            <Problem>{problem}</Problem>
            <button className="primary" disabled={busy}>
              {busy ? "Sending\u2026" : "Email me a code"}
            </button>
            {!joining && <p className="caption">Kestrel is invite only. New here? Ask a friend on Kestrel for an invite.</p>}
          </form>
        )}
      </div>
    </div>
  );
}
// The invite is needed again after the email is confirmed, which may be after a reload.
function rememberedInvite() {
  try {
    return sessionStorage.getItem("kestrel-invite") || "";
  } catch {
    return "";
  }
}
function rememberInvite(code) {
  try {
    sessionStorage.setItem("kestrel-invite", code);
  } catch {}
}

function ProfileFields({ name, setName, handle, setHandle }) {
  return (
    <>
      <label>
        Name
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="nickname" maxLength={30} required />
      </label>
      <label>
        Username
        <input value={handle} onChange={(event) => setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={3} maxLength={20} required />
        <small>Friends add you with this. Letters, numbers and underscores.</small>
      </label>
    </>
  );
}

function Join() {
  const { state, social } = useApp(),
    [invite, setInvite] = useState(rememberedInvite),
    [name, setName] = useState(""),
    [handle, setHandle] = useState(""),
    { busy, problem, run } = useTask();
  return (
    <div className="friendsIntro">
      <DroidStage look={state.look} page="friends" />
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            await social.act("join_kestrel", { code: invite, handle, name });
            rememberInvite("");
          });
        }}
      >
        <h1>Set up your profile</h1>
        <ProfileFields {...{ name, setName, handle, setHandle }} />
        <label>
          Invite code
          <input value={invite} onChange={(event) => setInvite(event.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} required />
        </label>
        <p className="caption">Friends will see your name, username, droid, sector, day streak, bolts earned and number of workouts.</p>
        <Problem>{problem}</Problem>
        <button className="primary" disabled={busy}>
          {busy ? "Joining\u2026" : "Join"}
        </button>
        <button type="button" className="link center" onClick={social.signOut}>
          Use a different email
        </button>
      </form>
    </div>
  );
}

function Requests() {
  const { social, toast } = useApp(),
    { busy, problem, run } = useTask();
  if (!social.incoming.length && !social.outgoing.length) return null;
  return (
    <section className="hangarBlock">
      <div className="row heading">
        <h2>Requests</h2>
      </div>
      <Problem>{problem}</Problem>
      {social.incoming.map((person) => (
        <div key={person.id} className="friendRow">
          <span className="friendText">
            <strong>{person.name}</strong>
            <small>{"@" + person.handle + " wants to be friends"}</small>
          </span>
          <button className="circle" aria-label={"Decline " + person.name} disabled={busy} onClick={() => run(() => social.act("remove_friend", { person: person.id }))}>
            <XIcon />
          </button>
          <button
            className="circle accept"
            aria-label={"Accept " + person.name}
            disabled={busy}
            onClick={() =>
              run(async () => {
                await social.act("accept_friend", { person: person.id });
                toast("You and " + person.name + " are friends");
              })
            }
          >
            <CheckIcon />
          </button>
        </div>
      ))}
      {social.outgoing.map((person) => (
        <div key={person.id} className="friendRow">
          <span className="friendText">
            <strong>{"@" + person.handle}</strong>
            <small>Hasn’t answered yet</small>
          </span>
          <button className="link" aria-label={"Cancel request to @" + person.handle} disabled={busy} onClick={() => run(() => social.act("remove_friend", { person: person.id }))}>
            Cancel
          </button>
        </div>
      ))}
    </section>
  );
}

function FriendList() {
  const { social, open } = useApp();
  return (
    <section className="hangarBlock">
      <div className="row heading">
        <h2>{social.friends.length ? plural(social.friends.length, "friend") : "No friends yet"}</h2>
      </div>
      {!social.friends.length && <p className="muted">Invite someone, or add a person who’s already here by their username.</p>}
      {social.friends.map((friend) => (
        <div key={friend.id} className="friendRow">
          <button className="friendOpen" onClick={() => open("friend", -1, friend.id)}>
            <Avatar look={lookOf(friend.card)} />
            <span className="friendText">
              <strong>{friend.name}</strong>
              <small className={friend.unread ? "unread" : ""}>{friend.last ? (friend.last.mine ? "You: " : "") + friend.last.body : "@" + friend.handle}</small>
            </span>
          </button>
          <button className="circle chatButton" aria-label={"Message " + friend.name + (friend.unread ? ", " + friend.unread + " unread" : "")} onClick={() => open("chat", -1, friend.id)}>
            <MessageCircleIcon />
            {friend.unread > 0 && <b className="newsCount">{Math.min(99, friend.unread)}</b>}
          </button>
        </div>
      ))}
    </section>
  );
}

// Friends and battles both need an account. This shows the way in until there is one.
function SocialGate({ title, lead, children }) {
  const { social } = useApp();
  if (social.phase === "ready") return children;
  if (social.phase === "out") return <SignIn title={title} lead={lead} />;
  if (social.phase === "joining") return <Join />;
  return (
    <div className="friendsWait stack">
      {social.phase === "stuck" ? (
        <>
          <p role="alert">{social.trouble}</p>
          <button className="secondary" onClick={social.refresh}>
            Try again
          </button>
          <button className="link center" onClick={social.signOut}>
            Sign out
          </button>
        </>
      ) : (
        <LoaderCircleIcon className="spin" aria-label="Loading" />
      )}
    </div>
  );
}
function OldNews() {
  const { social } = useApp();
  return social.trouble ? (
    <button className="notice" onClick={social.refresh}>
      {social.trouble + " Showing what was here last time."}
    </button>
  ) : null;
}

const FriendsPage = () => (
  <SocialGate title="Friends" lead="See each other’s droids, compare streaks and send messages. Friends never see your food, weight or notes.">
    <FriendsHome />
  </SocialGate>
);
function FriendsHome() {
  const { state, social, book, today, open } = useApp();
  return (
    <>
      <div className="pagehead row">
        <h1>Friends</h1>
        <button className="primary compact" onClick={() => open("addFriend")}>
          <UserPlusIcon />
          Add friend
        </button>
      </div>
      <OldNews />
      <div className="hangar">
        <div className="hangarSide">
          <Requests />
          <FriendList />
        </div>
        <section className="hangarHero" aria-label="Your profile">
          <DroidStage look={state.look} page="friends" />
          <button className="friendRow friendOpen" onClick={() => open("account")}>
            <span className="friendText">
              <strong>{social.me.name}</strong>
              <small>{"@" + social.me.handle + " \xB7 What friends see"}</small>
            </span>
            <span className="link">Account</span>
            <ChevronRightIcon />
          </button>
          <Stats card={makeCard(book, state, today)} />
        </section>
      </div>
    </>
  );
}

const useFriend = () => {
  const { social, extra } = useApp();
  return social.friends.find((friend) => friend.id === extra);
};
function Gone() {
  const { close } = useApp();
  return (
    <Sheet title="Friend">
      <p>You’re not friends with this person anymore.</p>
      <button className="primary" onClick={close}>
        Done
      </button>
    </Sheet>
  );
}

function FriendSheet() {
  const { social, today, open, close, toast } = useApp(),
    friend = useFriend(),
    [asking, setAsking] = useState("");
  if (!friend) return <Gone />;
  const look = lookOf(friend.card),
    { age } = freshness(friend.card, today),
    wearing = [look.paint, look.accessory, look.ability, look.friend].filter((item) => !item.id.endsWith("-none")).map((item) => item.name);
  return (
    <Sheet title={friend.name}>
      <DroidStage look={look} page="friend" />
      <div className="friendTitle">
        <h3>{look.chassis.name + " \xB7 Sector " + (friend.card.sector + 1)}</h3>
        <p className="muted">{sectorName(friend.card.sector) + " \xB7 " + wearing.join(", ")}</p>
      </div>
      <Stats card={friend.card} />
      <p className="caption">
        {"@" + friend.handle + (age == null ? "" : " \xB7 Updated " + (age === 0 ? "today" : age === 1 ? "yesterday" : age + " days ago"))}
      </p>
      <button className="primary" onClick={() => open("chat", -1, friend.id)}>
        <MessageCircleIcon />
        {friend.unread ? "Read " + plural(friend.unread, "new message") : "Message"}
      </button>
      {social.battles && (
        <button className="secondary" onClick={() => open("newBattle", -1, friend.id)}>
          <SwordsIcon />
          Challenge to a battle
        </button>
      )}
      {asking ? (
        <Confirm
          title={(asking === "block" ? "Block " : "Remove ") + friend.name + "?"}
          action={asking === "block" ? "Block" : "Remove"}
          onCancel={() => setAsking("")}
          onConfirm={() => {
            close();
            social.act(asking === "block" ? "block_person" : "remove_friend", { person: friend.id }).then(
              () => toast(friend.name + (asking === "block" ? " is blocked" : " removed")),
              (error) => toast(error.message),
            );
          }}
        >
          {"This deletes your messages for both of you." +
            (asking === "block" ? " They won\u2019t be told, and can\u2019t find you or send you a request. If you\u2019re in a battle together, you give it up." : " You can add each other again later.")}
        </Confirm>
      ) : (
        <div className="friendActions">
          <button className="link" onClick={() => setAsking("remove")}>
            Remove friend
          </button>
          <button className="link" onClick={() => setAsking("block")}>
            Block
          </button>
        </div>
      )}
    </Sheet>
  );
}

function ChatSheet() {
  const { social, open, extra: id } = useApp(),
    friend = useFriend(),
    [messages, setMessages] = useState(null),
    // Sent from here but not confirmed yet, or failed.
    [pending, setPending] = useState([]),
    [more, setMore] = useState(false),
    [draft, setDraft] = useState(""),
    { busy, problem, run, setProblem } = useTask(),
    list = useRef(null),
    newest = useRef(null),
    fetching = useRef(false),
    // How far the reader is from the end, so new messages don't pull them away from old ones.
    fromEnd = useRef(0),
    here = !!friend;

  function add(found) {
    if (found.length) newest.current = Math.max(newest.current || 0, found.at(-1).id);
    setMessages((now) => [...new Map([...(now || []), ...found].map((message) => [message.id, message])).values()].sort((a, b) => a.id - b.id));
    setPending((now) => now.filter((message) => !found.some((entry) => entry.nonce === message.nonce)));
  }
  async function look() {
    if (fetching.current || document.hidden) return;
    fetching.current = true;
    try {
      const first = newest.current == null,
        page = await call("open_chat", first ? { friend: id } : { friend: id, after: newest.current });
      if (first) {
        newest.current = 0;
        setMore(page.more);
      }
      add(page.messages);
      if (first || page.messages.some((message) => !message.mine)) social.markRead(id);
      setProblem("");
    } catch (error) {
      setProblem(error.message);
      if (["not_friends", "signed_out"].includes(error.code)) social.refresh();
    } finally {
      fetching.current = false;
    }
  }
  useEffect(() => {
    if (!here) return;
    look();
    const timer = setInterval(look, EVERY.chat);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [here]);
  useLayoutEffect(() => {
    const box = list.current;
    if (box) box.scrollTop = box.scrollHeight - box.clientHeight - (fromEnd.current < 60 ? 0 : fromEnd.current);
  }, [messages, pending]);

  async function post(message) {
    setPending((now) => [...now.filter((entry) => entry.nonce !== message.nonce), { ...message, failed: "" }]);
    try {
      const sent = await call("send_message", { friend: id, body: message.body, nonce: message.nonce });
      // Someone else's message may have landed just before this one, so the next look starts from where it was.
      setPending((now) => now.filter((entry) => entry.nonce !== message.nonce));
      setMessages((now) => [...(now || []).filter((entry) => entry.id !== sent.id), sent].sort((a, b) => a.id - b.id));
    } catch (error) {
      setPending((now) => now.map((entry) => (entry.nonce === message.nonce ? { ...entry, failed: error.message } : entry)));
    }
  }
  function send(event) {
    event?.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    fromEnd.current = 0;
    post({ body, nonce: newNonce() });
  }
  const earlier = () =>
    run(async () => {
      const box = list.current;
      const page = await call("open_chat", { friend: id, before: messages[0].id });
      // Keeps the message being read where it is while older ones go in above it.
      fromEnd.current = Math.max(60, box.scrollHeight - box.scrollTop - box.clientHeight);
      setMore(page.more);
      setMessages((now) => [...page.messages, ...now]);
    });

  if (!friend) return <Gone />;
  const shown = [...(messages || []), ...pending.map((message) => ({ ...message, id: message.nonce, mine: true, waiting: !message.failed }))];
  return (
    <Sheet title={friend.name}>
      <div className="chat">
        <button className="link chatProfile" onClick={() => open("friend", -1, friend.id)}>
          View profile
        </button>
        <div
          ref={list}
          className="chatList"
          role="log"
          aria-label={"Messages with " + friend.name}
          tabIndex={0}
          onScroll={({ currentTarget: box }) => {
            fromEnd.current = box.scrollHeight - box.scrollTop - box.clientHeight;
          }}
        >
          {!messages && !problem && <LoaderCircleIcon className="spin" aria-label="Loading" />}
          {more && (
            <button className="link center" disabled={busy} onClick={earlier}>
              Earlier messages
            </button>
          )}
          {messages && !shown.length && <p className="muted chatEmpty">{"Say hi to " + friend.name + "."}</p>}
          {shown.map((message, n) => {
            const day = message.at ? dayName(message.at) : "Today",
              before = shown[n - 1];
            return (
              <div key={message.id} className={"chatLine" + (message.mine ? " mine" : "")}>
                {(!before || (before.at ? dayName(before.at) : "Today") !== day) && <small className="chatDay">{day}</small>}
                <p>
                  <span className="srOnly">{(message.mine ? "You" : friend.name) + ": "}</span>
                  {message.body}
                </p>
                {message.failed ? (
                  <button className="link" onClick={() => post(message)}>
                    {message.failed + " Tap to try again."}
                  </button>
                ) : (
                  <small>{message.waiting ? "Sending\u2026" : clock(message.at)}</small>
                )}
              </div>
            );
          })}
        </div>
        <Problem>{problem}</Problem>
        <form className="chatForm" onSubmit={send}>
          <textarea
            rows={1}
            value={draft}
            maxLength={2000}
            placeholder="Message"
            aria-label={"Message to " + friend.name}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends with a keyboard. On a phone it adds a line, and the button sends.
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && matchMedia("(hover: hover)").matches) send(event);
            }}
          />
          <button className="circle accept" aria-label="Send" disabled={!draft.trim()}>
            <SendHorizontalIcon />
          </button>
        </form>
      </div>
    </Sheet>
  );
}

// A new code is shown once, because only its hash is stored.
function InviteMaker() {
  const { social } = useApp(),
    [code, setCode] = useState(""),
    [note, setNote] = useState(""),
    { busy, problem, run } = useTask();
  async function share() {
    const text = "Join me on Kestrel. Open Friends, choose \u201CI have an invite\u201D and enter " + code + ". It works once and lasts 7 days.";
    if (navigator.share) {
      try {
        return await navigator.share({ text });
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied. Paste it into a message.");
    } catch {
      setNote("Couldn\u2019t copy it. Select the code above instead.");
    }
  }
  if (!social.me.canInvite) return <p className="caption">Inviting is switched off right now.</p>;
  return code ? (
    <div className="callout stack inviteCode">
      <output>{code}</output>
      <p>Works once, for 7 days. Whoever uses it becomes your friend here. Share it now, because it won’t be shown again.</p>
      <button className="primary" onClick={share}>
        <ShareIcon />
        Share invite
      </button>
      {note && <p role="status">{note}</p>}
    </div>
  ) : (
    <>
      <Problem>{problem}</Problem>
      <button className="secondary" disabled={busy} onClick={() => run(async () => setCode(await social.act("new_invite")))}>
        <TicketIcon />
        Create an invite
      </button>
    </>
  );
}

function AddFriendSheet() {
  const { social } = useApp(),
    [handle, setHandle] = useState(""),
    [done, setDone] = useState(""),
    { busy, problem, run } = useTask();
  return (
    <Sheet title="Add friend">
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          setDone("");
          run(async () => {
            const name = handle.trim().replace(/^@/, ""),
              result = await social.act("ask_friend", { handle: name });
            setDone(result === "friends" ? "You and @" + name + " are friends." : "Request sent to @" + name + ".");
            setHandle("");
          });
        }}
      >
        <label>
          Their username
          <input value={handle} onChange={(event) => setHandle(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={21} required />
        </label>
        <Problem>{problem}</Problem>
        {done && <p role="status">{done}</p>}
        <button className="primary" disabled={busy || !handle.trim()}>
          <UserPlusIcon />
          Send request
        </button>
        <p className="caption">{"Your username is @" + social.me.handle + "."}</p>
      </form>
      <h3>Not on Kestrel yet?</h3>
      <InviteMaker />
    </Sheet>
  );
}

function AccountSheet() {
  const { social, open, close, toast } = useApp(),
    { me } = social,
    [name, setName] = useState(me?.name || ""),
    [handle, setHandle] = useState(me?.handle || ""),
    [leaving, setLeaving] = useState(false),
    { busy, problem, run } = useTask();
  if (!me) return null;
  return (
    <Sheet title="Account">
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            await social.act("save_profile", { handle, name });
            close();
            toast("Profile saved");
          });
        }}
      >
        <ProfileFields {...{ name, setName, handle, setHandle }} />
        <Problem>{problem}</Problem>
        <button className="primary" disabled={busy || (name.trim() === me.name && handle === me.handle)}>
          Save
        </button>
      </form>
      <h3>Invites</h3>
      <InviteMaker />
      {social.invites.map((invite) => (
        <div key={invite.id} className="friendRow">
          <span className="friendText">
            <strong>Unused invite</strong>
            <small>{"Made " + dayName(invite.at).toLowerCase() + ", " + clock(invite.at) + " \xB7 Ends " + new Date(invite.expires).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small>
          </span>
          <button className="link" aria-label="Cancel this invite" disabled={busy} onClick={() => run(() => social.act("cancel_invite", { invite: invite.id }))}>
            Cancel
          </button>
        </div>
      ))}
      {social.blocked.length > 0 && (
        <>
          <h3>Blocked</h3>
          {social.blocked.map((person) => (
            <div key={person.id} className="friendRow">
              <span className="friendText">
                <strong>{"@" + person.handle}</strong>
              </span>
              <button className="link" aria-label={"Unblock @" + person.handle} disabled={busy} onClick={() => run(() => social.act("unblock_person", { person: person.id }))}>
                Unblock
              </button>
            </div>
          ))}
        </>
      )}
      <h3>{social.email || "Signed in"}</h3>
      <p className="caption">Your journal stays on this device either way. Signing out or deleting the account doesn’t touch it.</p>
      {leaving ? (
        <Confirm
          title="Delete your account?"
          action="Delete"
          busy={busy}
          problem={problem}
          onCancel={() => setLeaving(false)}
          onConfirm={() =>
            run(async () => {
              await call("delete_account");
              close();
              await social.signOut();
              toast("Account deleted");
            })
          }
        >
          This removes your profile, friends and messages for good, including from your friends’ phones. Your journal and droid stay on this device.
        </Confirm>
      ) : (
        <>
          <button
            className="secondary"
            onClick={() => open("signOut")}
          >
            <LogOutIcon />
            Sign out
          </button>
          <button className="link center" onClick={() => setLeaving(true)}>
            Delete account
          </button>
        </>
      )}
    </Sheet>
  );
}

// In the header on every page. Shows how many messages and requests are waiting.
function FriendsButton() {
  const { social, tab, go } = useApp();
  if (social.phase === "off") return null;
  return (
    <button className="circle friendsButton" aria-label={"Friends" + (social.news ? ", " + social.news + " new" : "")} aria-current={tab === "Friends" ? "page" : undefined} onClick={() => go("Friends")}>
      <UsersRoundIcon />
      {social.news > 0 && <b className="newsCount">{Math.min(99, social.news)}</b>}
    </button>
  );
}

// Signs in or out from any page. Signing in happens on the Friends page.
function SignButton() {
  const { social, go, open } = useApp(),
    out = social.phase === "out",
    name = out ? "Sign in" : "Sign out";
  if (social.phase === "off") return null;
  return (
    <button
      className="circle signButton"
      aria-label={name}
      title={name}
      disabled={social.phase === "loading" && !social.email}
      onClick={() => {
        if (!out) return open("signOut");
        go("Friends");
        requestAnimationFrame(() => document.querySelector(".friendsIntro input[type=email]")?.focus());
      }}
    >
      {out ? <LogInIcon /> : <LogOutIcon />}
    </button>
  );
}
// Asks first, because getting back in takes an emailed code.
function SignOutSheet() {
  const { social, close, toast } = useApp();
  return (
    <Sheet title="Sign out?">
      <p>{"Your journal and droid stay on this device. To sign back in, you\u2019ll need a code sent to " + (social.email || "your email") + "."}</p>
      <div className="two">
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          onClick={() => {
            close();
            social.signOut();
            toast("Signed out");
          }}
        >
          Sign out
        </button>
      </div>
    </Sheet>
  );
}

export { SocialGate, OldNews, Confirm, Problem, useTask, FriendsPage, FriendsButton, SignButton, SignOutSheet, FriendSheet, ChatSheet, AddFriendSheet, AccountSheet };
