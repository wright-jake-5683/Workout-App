import { useState, useEffect, useRef } from "react";
import { SmartphoneIcon, CloudOffIcon, CheckIcon, FileDownIcon, FileUpIcon } from "lucide-react";
import { nativeBridge, exportJournal } from "./storage.js";
import { parseJournal } from "./schema.js";

let IS_DEVICE_EDITION = true,
  readiness = nativeBridge ? "ready" : "installing",
  READINESS_EVENT = "kestrel-readiness",
  setReadiness = (e) => {
    readiness = e;
    window.dispatchEvent(new Event(READINESS_EVENT));
  };
async function prepareOffline() {
  if (!nativeBridge) {
    if (!navigator.serviceWorker || !window.isSecureContext) {
      setReadiness("failed");
      return;
    }
    try {
      const e = new URL("./", location.href),
        a = await navigator.serviceWorker.getRegistration(e.href),
        t =
          a?.active && a.scope === e.href
            ? a
            : await navigator.serviceWorker.register("./offline-worker.js", {
                scope: "./",
              });
      if ((a?.active && navigator.onLine && t.update().catch(() => {}), t.scope !== e.href)) {
        throw Error("Unexpected cache scope");
      }
      const l = await navigator.serviceWorker.ready;
      if (l.scope !== e.href || !l.active) {
        throw Error("Offline cache is unavailable");
      }
      const o = new MessageChannel();
      o.port1.onmessage = (s) => {
        setReadiness(s.data === true ? "ready" : "failed");
        o.port1.close();
      };
      l.active.postMessage("verify", [o.port2]);
      if (navigator.storage?.persist) {
        navigator.storage.persist().catch(() => false);
      }
    } catch {
      setReadiness("failed");
    }
  }
}
function useReadiness() {
  const [e, a] = useState(readiness);
  useEffect(() => {
    const t = () => a(readiness);
    t();
    const l = setTimeout(() => {
      if (readiness === "installing") {
        setReadiness("failed");
      }
    }, 3e4);
    window.addEventListener(READINESS_EVENT, t);
    return () => {
      window.removeEventListener(READINESS_EVENT, t);
      clearTimeout(l);
    };
  }, []);
  return e;
}
function OfflineNotice() {
  const e = useReadiness(),
    [a, t] = useState(() => {
      try {
        return localStorage.getItem("kestrel-installed") === "yes";
      } catch {
        return false;
      }
    });
  if (nativeBridge || (e === "ready" && a)) {
    return null;
  }
  const l = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  return (
    <div className={"offlineNotice " + e}>
      {e === "ready" ? <SmartphoneIcon /> : <CloudOffIcon />}
      <div>
        <strong>
          {e === "ready" ? "Offline ready" : e === "installing" ? "Preparing offline access\u2026" : "Offline setup incomplete"}
        </strong>
        <small>
          {e === "ready"
            ? l
              ? "This copy saves to your device. Back up in Settings."
              : "On iPhone, use Safari\u2019s Share menu to add this app to your Home Screen. Open the icon online once before logging."
            : "Keep this screen open with an internet connection. If setup fails, reopen online in Safari."}
        </small>
      </div>
      {e === "ready" ? (
        <button
          className="link"
          onClick={() => {
            try {
              localStorage.setItem("kestrel-installed", "yes");
            } catch {}
            t(true);
          }}
        >
          Got it
        </button>
      ) : e === "failed" ? (
        <button className="link" onClick={() => location.reload()}>
          Retry
        </button>
      ) : null}
    </div>
  );
}
function JournalBackup({ book, status }) {
  const [t, l] = useState(null),
    [o, s] = useState(""),
    u = useRef(null),
    n = useReadiness();
  async function r(d) {
    try {
      if ((s(""), l(null), d.size > 32e6)) {
        throw Error("Size");
      }
      l(parseJournal(await d.text()));
    } catch {
      s("Choose a valid Kestrel journal JSON file. Your current journal has not changed.");
    }
  }
  return (
    <>
      <div className="stack tight">
        <h3 className="inline">
          {nativeBridge ? <SmartphoneIcon /> : n === "ready" ? <CheckIcon className="mint" /> : <CloudOffIcon />}
          {nativeBridge
            ? "On this iPhone"
            : n === "ready"
              ? "Offline ready"
              : n === "failed"
                ? "Offline setup incomplete"
                : "Preparing offline access"}
        </h3>
        <p className="caption">
          {"This journal stays on this device and does not sync with the website. "}
          {status === "saved"
            ? "All changes saved."
            : status === "saving"
              ? "Saving\u2026"
              : "Check your storage and export a backup."}
        </p>
        <p className="caption">
          Export regularly and before removing the app{nativeBridge ? "" : " or clearing website data"}. Anyone with access to
          this unlocked device may see your journal.
        </p>
      </div>
      <div className="stack">
        <button
          className="secondary"
          onClick={() => {
            s("");
            exportJournal(book).catch(() => s("Couldn\u2019t open the share sheet. Try again."));
          }}
        >
          <FileDownIcon />
          Export journal as JSON
        </button>
        <input
          ref={u}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={(d) => {
            const f = d.target.files?.[0];
            d.target.value = "";
            if (f) {
              r(f);
            }
          }}
        />
        <button className="secondary" disabled={status !== "saved"} onClick={() => u.current?.click()}>
          <FileUpIcon />
          Import journal
        </button>
        {t && (
          <div className="stack callout">
            <b>Replace the journal on this device?</b>
            <p>
              {"This backup has "}
              {Object.keys(t.days).length}
              {
                " dated entries. Importing replaces this copy, including goals and the weekly plan. Export first to keep your current data."
              }
            </p>
            <div className="two">
              <button className="secondary" onClick={() => l(null)}>
                Cancel
              </button>
              <button
                className="primary"
                disabled={status !== "saved"}
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("kestrel-import", {
                      detail: t,
                    }),
                  );
                  l(null);
                  s("Backup loaded. Check the save status above.");
                }}
              >
                Import now
              </button>
            </div>
          </div>
        )}
        {o && <p role="status">{o}</p>}
      </div>
    </>
  );
}

export { JournalBackup, IS_DEVICE_EDITION, OfflineNotice, prepareOffline };
