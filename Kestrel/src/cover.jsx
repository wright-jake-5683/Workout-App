import { useRef, useState, useEffect } from "react";
import { FilmIcon, PlayIcon, PauseIcon } from "lucide-react";
import { useApp } from "./ui.jsx";
import { Droid } from "./droid.jsx";
import { Scene } from "./scene.jsx";

const COVER_KEY = "kestrel-cover-v1";
function coverStore(e) {
  return new Promise((a, t) => {
    const l = indexedDB.open(COVER_KEY, 1);
    l.onupgradeneeded = () => l.result.createObjectStore("cover");
    l.onerror = () => t(l.error);
    l.onsuccess = () => {
      const o = l.result,
        s = o.transaction("cover", e === undefined ? "readonly" : "readwrite"),
        u = s.objectStore("cover"),
        n = e === undefined ? u.get("movie") : null;
      if (e === null) {
        u.delete("movie");
      } else {
        if (e) {
          u.put(e, "movie");
        }
      }
      s.oncomplete = () => {
        o.close();
        a(n?.result);
      };
      s.onabort = () => {
        o.close();
        t(s.error);
      };
    };
  });
}
function CoverSettings() {
  const e = useRef(null),
    [a, t] = useState(false),
    [l, o] = useState(""),
    [s, u] = useState(false);
  useEffect(() => {
    coverStore()
      .then((r) => u(!!r))
      .catch(() => {});
  }, []);
  async function n(r) {
    t(true);
    o("");
    try {
      if (r) {
        if (r.size > 24e6) {
          throw Error("Choose a smaller video, up to 24 MB.");
        }
        const d = document.createElement("video"),
          f = URL.createObjectURL(r);
        try {
          d.muted = true;
          d.playsInline = true;
          await new Promise((x, y) => {
            const c = setTimeout(() => y(Error("Couldn\u2019t open this video. Try an MP4.")), 12e3);
            d.onloadedmetadata = () => {
              clearTimeout(c);
              if (d.videoWidth) {
                x();
              } else {
                y(Error("Choose a video with a picture."));
              }
            };
            d.onerror = () => {
              clearTimeout(c);
              y(Error("Choose a playable video such as an MP4."));
            };
            d.src = f;
            d.load();
          });
        } finally {
          URL.revokeObjectURL(f);
        }
        await coverStore({
          bytes: await r.arrayBuffer(),
          type: r.type || "video/mp4",
        });
      } else {
        await coverStore(null);
      }
      u(!!r);
      o(r ? "Video saved. Open Today to see it." : "Droid cover restored.");
      window.dispatchEvent(new Event(COVER_KEY));
    } catch (d) {
      o(
        d instanceof Error && !(d instanceof DOMException)
          ? d.message
          : "Couldn\u2019t save the video on this device. Check available space.",
      );
    } finally {
      t(false);
    }
  }
  return (
    <section className="stack tight">
      <h3>Home screen video</h3>
      <p className="caption">
        Replace the droid animation on Today with a short, silent loop. It stays in this app on this device, separate from journal
        backups. Up to 24 MB.
      </p>
      <input
        type="file"
        ref={e}
        hidden
        accept="video/*"
        onChange={(r) => {
          const d = r.target.files?.[0];
          if (d) {
            n(d);
          }
          r.target.value = "";
        }}
      />
      <button type="button" disabled={a} className="secondary" onClick={() => e.current?.click()}>
        <FilmIcon />
        {a ? "Saving\u2026" : s ? "Replace video" : "Choose video"}
      </button>
      {s && (
        <button className="link" disabled={a} onClick={() => n(null)}>
          Remove cover video
        </button>
      )}
      {l && <p role="status">{l}</p>}
    </section>
  );
}
function HomeMovie() {
  const [e, a] = useState(""),
    [t, l] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches),
    { look } = useApp().state,
    u = useRef(null);
  useEffect(() => {
    let n = "",
      r = 0;
    function d() {
      const f = ++r;
      coverStore()
        .then((x) => {
          if (f === r) {
            if (n) {
              URL.revokeObjectURL(n);
            }
            n = x
              ? URL.createObjectURL(
                  new Blob([x.bytes], {
                    type: x.type,
                  }),
                )
              : "";
            a(n);
          }
        })
        .catch(() => {});
    }
    d();
    window.addEventListener(COVER_KEY, d);
    return () => {
      r++;
      window.removeEventListener(COVER_KEY, d);
      if (n) {
        URL.revokeObjectURL(n);
      }
    };
  }, []);
  useEffect(() => {
    const n = u.current;
    if (n) {
      n.muted = true;
      if (t) {
        n.pause();
      } else {
        n.play().catch(() => {
          if (u.current === n && n.paused) {
            l(true);
          }
        });
      }
    }
  }, [e, t]);
  return e ? (
    <>
      <video
        key={e}
        ref={u}
        muted
        loop
        playsInline
        preload="auto"
        src={e}
        className="coverMovie"
        aria-label="Personal home video"
        onError={() => a("")}
      />
      <button className="frost clipSwitch" aria-label={t ? "Play cover" : "Pause cover"} onClick={() => l(!t)}>
        {t ? <PlayIcon /> : <PauseIcon />}
      </button>
    </>
  ) : (
    <div className="coverMovie scoutCover droidCover">
      <Scene scene={look.scene} />
      <Droid look={look} page="today" place={(width) => (width > 620 ? 0.74 : 0.68)} roam={0.1} tall={450} />
    </div>
  );
}
function WorkoutDroid() {
  const { look } = useApp().state;
  return (
    <div className="featureModel workoutDroid">
      <Droid look={look} page="workouts" mood="gym" roam={0.12} tall={450} />
    </div>
  );
}

export { HomeMovie, WorkoutDroid, CoverSettings };
