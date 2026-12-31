// Accounts, friends, messages and battles. The rules live in supabase/migrations; this signs in, calls them and keeps the
// latest answer on the device so the Friends page still opens offline. The journal itself is never sent.
import { useCallback, useEffect, useRef, useState } from "react";
import { GoTrueClient, isAuthRetryableFetchError } from "@supabase/auth-js";
import { BACKEND } from "./backend.js";
import { battleReport } from "./battle.js";
import { parseCard } from "./card.js";
import { nativeBridge } from "./storage.js";

const ENABLED = !!(BACKEND.url && BACKEND.key),
  SNAPSHOT = "kestrel-friends",
  DEVICE = "kestrel-device",
  // How often to look for changes while the app is on screen.
  EVERY = { page: 12e3, elsewhere: 6e4, chat: 4e3 },
  SAY = {
    offline: "You\u2019re offline. Try again when you have a connection.",
    unavailable: "Friends is unavailable right now. Your journal still works.",
    signed_out: "You\u2019ve been signed out. Sign in again.",
    disabled: "This account has been switched off.",
    invite_invalid: "That invite doesn\u2019t work. It may have been used, cancelled or expired.",
    invite_limit: "You\u2019ve used all your invites.",
    inviting_off: "Inviting is switched off right now.",
    no_account: "No account uses that email. To join, you need an invite from someone on Kestrel.",
    bad_email: "Check the email address and try again.",
    bad_code: "That code is wrong or has expired.",
    wait: "Too many tries. Wait a minute, then try again.",
    handle_taken: "That username is taken.",
    bad_handle: "Use 3 to 20 letters, numbers or underscores for the username.",
    bad_name: "Enter a name of up to 30 characters.",
    not_found: "Nobody uses that username.",
    thats_you: "That\u2019s your own username.",
    you_blocked: "You blocked this person. Unblock them under Account first.",
    too_many: "You have too many unanswered requests. Take one back first.",
    request_gone: "That request is no longer there.",
    not_friends: "You\u2019re not friends anymore, so you can\u2019t message each other.",
    slow_down: "You\u2019re sending messages too quickly. Wait a moment.",
    battle_limit: "You already have three battles going. Finish one or take back a challenge first.",
    already_battling: "You two already have a battle or a challenge waiting.",
    battle_gone: "That challenge was taken back or has expired.",
    bad_message: "Messages can be up to 2,000 characters.",
  };

class SocialError extends Error {
  constructor(code) {
    super(SAY[code] || "Something went wrong. Try again.");
    this.code = code;
  }
}

// The iPhone app keeps the login in the Keychain. Browsers use local storage.
const keychain = {
    getItem: async (key) => (await nativeBridge.postMessage({ operation: "loginRead", key })) || null,
    setItem: (key, data) => nativeBridge.postMessage({ operation: "loginWrite", key, data }),
    removeItem: (key) => nativeBridge.postMessage({ operation: "loginClear", key }),
  },
  auth = ENABLED
    ? new GoTrueClient({
        url: BACKEND.url + "/auth/v1",
        headers: { apikey: BACKEND.key },
        storageKey: "kestrel-login",
        detectSessionInUrl: false,
        ...(nativeBridge ? { storage: keychain } : {}),
      })
    : null;

function snapshot() {
  try {
    return JSON.parse(localStorage.getItem(SNAPSHOT)) || null;
  } catch {
    return null;
  }
}
function keepSnapshot(data) {
  try {
    if (data) localStorage.setItem(SNAPSHOT, JSON.stringify(data));
    else localStorage.removeItem(SNAPSHOT);
  } catch {}
}

async function call(name, args = {}, open = false, again = true) {
  const headers = { apikey: BACKEND.key, "content-type": "application/json" };
  if (!open) {
    const { data, error } = await auth.getSession();
    // Being offline with an expired token isn't the same as being signed out: the login is still there.
    if (!data.session) throw new SocialError(error && isAuthRetryableFetchError(error) ? "offline" : "signed_out");
    headers.authorization = "Bearer " + data.session.access_token;
  }
  let response;
  try {
    response = await fetch(BACKEND.url + "/rest/v1/rpc/" + name, { method: "POST", headers, body: JSON.stringify(args), signal: AbortSignal.timeout(15e3) });
  } catch {
    throw new SocialError("offline");
  }
  const text = await response.text().catch(() => "");
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {}
  if (response.ok) return body;
  // A phone whose clock is off can hold an expired token without knowing it, so a fresh one gets a try first.
  if (response.status === 401) {
    if (open || !again) throw new SocialError("signed_out");
    const { error } = await auth.refreshSession();
    if (error) throw new SocialError(isAuthRetryableFetchError(error) ? "offline" : "signed_out");
    return call(name, args, open, false);
  }
  if (response.status === 404) throw new SocialError("missing");
  // A paused project or a broken gateway answers with a 5xx.
  throw new SocialError(response.status >= 500 ? "unavailable" : body?.message);
}

function authError(error, codes = {}) {
  if (isAuthRetryableFetchError(error)) return new SocialError("offline");
  if (error.status === 429) return new SocialError("wait");
  return new SocialError(codes[error.code] || codes.other || error.code);
}
// Emails a code. With an invite, this also creates the login. Without one, the email has to be known already.
async function requestCode(email, invite) {
  if (invite && !(await call("check_invite", { code: invite }, true))) throw new SocialError("invite_invalid");
  const { error } = await auth.signInWithOtp({ email, options: invite ? { shouldCreateUser: true, data: { invite } } : { shouldCreateUser: false } });
  if (error) throw authError(error, { otp_disabled: "no_account", signup_disabled: "no_account", user_not_found: "no_account", validation_failed: "bad_email", email_address_invalid: "bad_email", other: invite && error.status === 403 ? "invite_invalid" : undefined });
}
async function confirmCode(email, token) {
  const { error } = await auth.verifyOtp({ email, token, type: "email" });
  if (error) throw authError(error, { other: "bad_code" });
}

// Works without a secure context, unlike crypto.randomUUID.
function newNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

// Tells this copy's reports apart from another device's on the same account.
function deviceId() {
  try {
    const id = localStorage.getItem(DEVICE) || newNonce();
    localStorage.setItem(DEVICE, id);
    return id;
  } catch {
    return (deviceId.spare ||= newNonce());
  }
}

/* phase: "off" with no backend, "loading", "out" (signed out), "joining" (email confirmed, no profile yet) or "ready".
   `trouble` is why the last refresh failed; whatever was fetched before stays on screen. */
function useSocial(card, onPage, book, today) {
  const [user, setUser] = useState(undefined),
    [data, setData] = useState(() => (ENABLED ? snapshot() : null)),
    [trouble, setTrouble] = useState(""),
    latest = useRef(0),
    userId = user?.id;

  const forget = useCallback(() => {
      latest.current++;
      keepSnapshot(null);
      setData(null);
      setTrouble("");
      setUser(null);
    }, []),
    refresh = useCallback(async () => {
      const turn = ++latest.current;
      try {
        const [next, battles] = await Promise.all([
          call("my_social"),
          // Null when the database doesn't have battles yet. Undefined when this one request failed.
          call("my_battles").catch((error) => (error.code === "missing" ? null : undefined)),
        ]);
        // A slower, older answer mustn't undo a newer one.
        if (turn !== latest.current) return;
        for (const friend of next.friends || []) friend.card = parseCard(friend.card);
        if (next.me) next.me.card = parseCard(next.me.card);
        for (const battle of battles || []) if (battle.them) battle.them.look = parseCard({ look: battle.them.look }).look;
        setData((now) => {
          next.battles = battles === undefined ? now?.battles : battles;
          keepSnapshot(next.me ? next : null);
          return next;
        });
        setTrouble("");
      } catch (error) {
        if (turn !== latest.current) return;
        if (error.code === "signed_out") forget();
        else setTrouble(error.message);
      }
    }, [forget]);

  useEffect(() => {
    if (!auth) return;
    const { data: listener } = auth.onAuthStateChange((event, session) => {
      if (session) setUser((now) => (now?.id === session.user.id ? now : session.user));
      else if (event === "SIGNED_OUT") forget();
      // Opening offline with an expired token reports no session. The snapshot shows that someone is signed in.
      else setUser((now) => now || (snapshot() ? { id: snapshot().me.id } : null));
    });
    return () => listener.subscription.unsubscribe();
  }, [forget]);

  useEffect(() => {
    if (!userId) return;
    // Someone else signed in on this device, so the last person's friends go.
    setData((now) => (now?.me && now.me.id !== userId ? null : now));
    refresh();
    const look = () => !document.hidden && refresh(),
      timer = setInterval(look, onPage ? EVERY.page : EVERY.elsewhere);
    document.addEventListener("visibilitychange", look);
    addEventListener("online", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
      removeEventListener("online", look);
    };
  }, [userId, onPage, refresh]);

  // Share the card a few seconds after it stops changing, so ticking off a set doesn't send one request per tap.
  const mine = card && JSON.stringify(card),
    shared = data?.me && JSON.stringify(data.me.card);
  useEffect(() => {
    if (!userId || !mine || !shared || mine === shared) return;
    const timer = setTimeout(() => {
      call("publish_card", { card: JSON.parse(mine) }).then(
        () => setData((now) => (now?.me ? { ...now, me: { ...now.me, card: JSON.parse(mine) } } : now)),
        () => {},
      );
    }, 4e3);
    return () => clearTimeout(timer);
  }, [userId, mine, shared]);

  // Completed sets, for the battles that are running. Only sent when something changed since the last report.
  const report = data?.me && book ? battleReport(book, data.battles, today) : null,
    effort = report && JSON.stringify(report),
    reported = useRef("");
  useEffect(() => {
    if (!userId || !effort || reported.current === userId + effort) return;
    const timer = setTimeout(async () => {
      try {
        await call("report_sets", { device: deviceId(), ...JSON.parse(effort) });
        reported.current = userId + effort;
        refresh();
      } catch {
        // The next refresh brings this back.
      }
    }, 3e3);
    return () => clearTimeout(timer);
  }, [userId, effort, data, refresh]);

  const act = useCallback(
      async (name, args) => {
        const result = await call(name, args);
        await refresh();
        return result;
      },
      [refresh],
    ),
    markRead = useCallback((id) => setData((now) => now && { ...now, friends: now.friends?.map((friend) => (friend.id === id ? { ...friend, unread: 0 } : friend)) }), []),
    signOut = useCallback(async () => {
      // "local" signs out this device only. It clears the login here even when the server can't be reached.
      await auth.signOut({ scope: "local" }).catch(() => {});
      forget();
    }, [forget]);

  const me = data?.me,
    friends = me ? data.friends : [],
    incoming = me ? data.incoming : [];
  return {
    phase: !ENABLED ? "off" : user === undefined ? "loading" : !user ? "out" : me ? "ready" : data ? "joining" : trouble ? "stuck" : "loading",
    email: user?.email,
    me,
    friends,
    incoming,
    outgoing: me ? data.outgoing : [],
    blocked: me ? data.blocked : [],
    invites: me ? data.invites : [],
    battles: me ? data.battles : null,
    news: friends.reduce((sum, friend) => sum + friend.unread, 0) + incoming.length,
    trouble,
    refresh,
    act,
    markRead,
    signOut,
    forget,
  };
}

export { useSocial, call, requestCode, confirmCode, newNonce, EVERY };
