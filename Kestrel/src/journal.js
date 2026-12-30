import { useState, useRef, useCallback, useEffect } from "react";
import { writeJournal, readJournal } from "./storage.js";
import { newJournal, todayKey } from "./model.js";

function useJournal() {
  const [e, a] = useState(null),
    [t, l] = useState("loading"),
    o = useRef(null),
    s = useRef(0),
    u = useRef(false),
    n = useRef(false),
    r = useCallback(async (y = false) => {
      if (!(u.current || !o.current)) {
        u.current = true;
        l("saving");
        try {
          for (; n.current;) {
            const c = o.current;
            s.current = await writeJournal(c, s.current, y);
            y = false;
            n.current = o.current !== c;
          }
          l("saved");
        } catch (c) {
          l(c.message === "conflict" ? "conflict" : "offline");
        } finally {
          u.current = false;
        }
      }
    }, []),
    d = useCallback(
      (y) => {
        o.current = y;
        a(y);
        n.current = true;
        r();
      },
      [r],
    ),
    f = useCallback(async () => {
      if (u.current || n.current) {
        return;
      }
      const y = s.current;
      try {
        const c = await readJournal();
        if (n.current || y !== s.current) {
          return;
        }
        if (c) {
          if (!o.current || s.current !== c.revision) {
            o.current = c.book;
            s.current = c.revision;
            a(c.book);
          }
          l("saved");
        } else {
          if (o.current) {
            l("conflict");
            return;
          }
          d(newJournal(todayKey()));
        }
      } catch {
        l(o.current ? "offline" : "failed");
      }
    }, [d]);
  useEffect(() => {
    f();
    const y = () => {
      if (!document.hidden) {
        f();
      }
    };
    function c(B) {
      d(B.detail);
    }
    window.addEventListener("kestrel-import", c);
    document.addEventListener("visibilitychange", y);
    return () => {
      window.removeEventListener("kestrel-import", c);
      document.removeEventListener("visibilitychange", y);
    };
  }, [f, d]);
  function x(y, c) {
    const B = o.current;
    if (B) {
      d(
        y === "plan" || y === "goals" || y === "game"
          ? { ...B, [y]: c }
          : { ...B, days: { ...B.days, [y]: c } },
      );
    }
  }
  return {
    book: e,
    status: t,
    save: x,
    retry: () => (n.current ? r() : f()),
    resolve: (y) => {
      if (y) {
        n.current = true;
        r(true);
      } else {
        location.reload();
      }
    },
  };
}

export { useJournal };
