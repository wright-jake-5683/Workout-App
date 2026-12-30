let nativeBridge = typeof window > "u" ? undefined : window.webkit?.messageHandlers?.kestrel,
  dbPromise;
function openJournalDb() {
  if (!dbPromise) {
    dbPromise = new Promise((e, a) => {
      const t = indexedDB.open("Kestrel-device-v1", 1);
      t.onupgradeneeded = () => t.result.createObjectStore("journal");
      t.onsuccess = () => {
        t.result.onversionchange = () => {
          t.result.close();
          dbPromise = undefined;
        };
        e(t.result);
      };
      t.onerror = () => a(t.error);
      t.onblocked = () => a(Error("Close other copies of Kestrel and retry."));
    });
    dbPromise.catch(() => {
      dbPromise = undefined;
    });
  }
  return dbPromise;
}
async function readJournal() {
  if (nativeBridge) {
    const a = await nativeBridge.postMessage({
      operation: "read",
    });
    return a ? JSON.parse(a) : null;
  }
  const e = await openJournalDb();
  return new Promise((a, t) => {
    const l = e.transaction("journal", "readonly"),
      o = l.objectStore("journal").get("current");
    o.onsuccess = () => a(o.result || null);
    o.onerror = () => t(o.error);
    l.onabort = () => t(l.error);
  });
}
async function writeJournal(e, a, t = false) {
  if (nativeBridge) {
    if (
      (await nativeBridge.postMessage({
        operation: t ? "replace" : "write",
        data: JSON.stringify({
          book: e,
          revision: a + 1,
        }),
      })) === "conflict"
    ) {
      throw Error("conflict");
    }
    return a + 1;
  }
  const l = await openJournalDb();
  return new Promise((o, s) => {
    let u = l.transaction("journal", "readwrite"),
      n = u.objectStore("journal"),
      r = n.get("current"),
      d = a + 1;
    r.onsuccess = () => {
      const f = r.result;
      if (!t && (f?.revision || 0) !== a) {
        s(Error("conflict"));
        u.abort();
        return;
      }
      d = (f?.revision || 0) + 1;
      n.put(
        {
          revision: d,
          book: e,
        },
        "current",
      );
    };
    u.oncomplete = () => o(d);
    u.onabort = () => s(u.error || Error("Device storage unavailable"));
  });
}
async function exportJournal(e) {
  const a = JSON.stringify(e, null, 2);
  if (nativeBridge) {
    await nativeBridge.postMessage({
      operation: "export",
      data: a,
    });
    return;
  }
  const t = new File([a], "Kestrel-journal.json", {
    type: "application/json",
  });
  if (
    navigator.canShare?.({
      files: [t],
    })
  ) {
    try {
      await navigator.share({
        files: [t],
      });
      return;
    } catch (o) {
      if (o.name === "AbortError") {
        return;
      }
    }
  }
  const l = document.createElement("a");
  l.href = URL.createObjectURL(t);
  l.download = t.name;
  document.body.appendChild(l);
  l.click();
  l.remove();
  setTimeout(() => URL.revokeObjectURL(l.href), 3e4);
}

export { nativeBridge, exportJournal, writeJournal, readJournal };
