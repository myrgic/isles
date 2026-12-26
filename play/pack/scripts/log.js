// What has happened, in one place, and commands to try things out with. Any part of the game writes to LOG and hangs its commands on DEV; neither needs to know who reads them. README.md, "The log and the console".
//   LOG.write(kind, text, more)   kind: a short word, such as "critter" or "trade"; text: one line for a person; more: a few numbers and short words by name, or nothing
//   LOG.list({kind, last})        what there is, the oldest first: [{at, kind, text, more}]
//   LOG.on(f)                     f(entry) for each new one, f(null) once some were taken away; gives back what ends it
//   DEV.command(name, {say, use, home, run})   run(args) gives back what to answer, or a promise of it, or throws what is wrong
//   DEV.control(label, {options, get, set, home})   something to be turned on the panel: options [[value, word], ...], all of it text
//   DEV.run(line)                 as if somebody had typed it: a promise of {ok, text}
// The log stays in this browser and goes nowhere. Whatever opens something (a visit link, a key, an address) is taken out before it is written: `plain`. Author: Cog.
"use strict";
const LOG = (() => {
  const SOME = 300, // so many of a kind are kept, and the oldest go
    MANY = { chat: 1000 },
    KINDS = 40,
    NAME = SLOTS.at("isles.log"), // (each isles have their own)
    // (these have their place, however many others there are)
    OURS = ["game", "chat", "talk", "notice", "journal", "place", "friend", "fault", "dev"],
    L = [],
    count = new Map(),
    ears = new Set();
  // Addresses, and any long run of letters and figures: a code of a visit, the key to a seat, a token
  const plain = (v, n) =>
    String(v)
      .slice(0, 4000)
      // (what has no width goes first, or it could hide a code from what follows)
      .replace(/\p{Cf}+/gu, "")
      .replace(/[\p{Cc}\s]+/gu, " ")
      .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S*/gi, "[address]")
      .replace(/#?\bvisit=\S*/gi, "[link]")
      .replace(/[\w+/=~-]{20,}/g, "[hidden]")
      .trim()
      .slice(0, n);
  const extra = o => {
    const out = {};
    if (!o || typeof o !== "object") return out;
    for (const [k, v] of Object.entries(o).slice(0, 8)) {
      if (!/^[a-z]\w{0,15}$/i.test(k)) continue;
      if (typeof v === "string") out[k] = plain(v, 80);
      else if (typeof v === "boolean" || Number.isFinite(v)) out[k] = v;
    }
    return out;
  };
  const most = kind => MANY[kind] || SOME;
  // the oldest of a kind make room
  const room = kind => {
    for (let n = count.get(kind) - most(kind); n > 0; n--) {
      L.splice(
        L.findIndex(e => e.kind === kind),
        1,
      );
      count.set(kind, count.get(kind) - 1);
    }
  };

  // ---- kept in a drawer of its own, so that the save never has to share its room. Each entry is added by itself: two pages open at once don't write over each other
  let db = null,
    due = [],
    timer = 0,
    added = 0;
  const store = mode => db.transaction("log", mode).objectStore("log"),
    // last: the page is going. What isn't committed by then is lost with it
    flush = last => {
      clearTimeout(timer);
      timer = 0;
      if (!db || !due.length) return;
      // (another tab began these isles again: what happens here is none of theirs)
      if (!SLOTS.same()) return void (due = []);
      try {
        const s = store("readwrite");
        for (const e of due) s.add(e);
        added += due.length;
        due = [];
        if (last) {
          if (s.transaction.commit) s.transaction.commit();
        } else if (added > 400) {
          added = 0;
          tidy(s);
        }
      } catch (e) {
        db = null; // (it won't have it: then the log lasts as long as the page)
      }
    },
    // f(all that are kept) is told, once what is over the measure is gone
    tidy = (s, f) => {
      const keys = s.getAllKeys(),
        all = s.getAll();
      all.onsuccess = () => {
        const n = new Map(),
          good = [];
        for (let i = all.result.length - 1; i >= 0; i--) {
          const e = all.result[i],
            k = e && e.kind;
          n.set(k, (n.get(k) || 0) + 1);
          if (typeof k !== "string" || typeof e.text !== "string" || !(e.at > 0) || n.get(k) > most(k))
            s.delete(keys.result[i]);
          else good.push(e);
        }
        if (f) f(good.reverse());
      };
    };
  const ready = new Promise(done => {
    try {
      const q = indexedDB.open(NAME, 1);
      q.onupgradeneeded = () => q.result.createObjectStore("log", { autoIncrement: true });
      q.onerror = q.onblocked = done;
      q.onsuccess = () => {
        db = q.result;
        db.onversionchange = () => {
          db.close();
          db = null;
        };
        try {
          tidy(store("readwrite"), old => {
            L.unshift(...old);
            for (const e of old) count.set(e.kind, (count.get(e.kind) || 0) + 1);
            for (const k of [...count.keys()]) room(k);
            flush();
            tell(null);
            done();
          });
        } catch (e) {
          db = null;
          done();
        }
      };
    } catch (e) {
      done(); // (a page that may keep nothing)
    }
  });
  addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => document.hidden && flush(true));

  // (whoever listens and stumbles doesn't take the game with them)
  const tell = e => {
    for (const f of ears)
      try {
        f(e);
      } catch (x) {
        console.error(x);
      }
  };
  const write = (kind, text, more) => {
    const t = plain(text, 400);
    if (!t) return;
    if (
      typeof kind !== "string" ||
      !/^[a-z]{1,16}$/.test(kind) ||
      (!count.has(kind) && !OURS.includes(kind) && count.size >= KINDS)
    )
      kind = "other";
    const e = { at: Date.now(), kind, text: t },
      m = extra(more);
    if (Object.keys(m).length) e.more = m;
    L.push(e);
    count.set(kind, (count.get(kind) || 0) + 1);
    room(kind);
    due.push(e);
    if (!db && due.length > 2000) due.shift();
    if (!timer) timer = setTimeout(() => flush(), 2000);
    tell(e);
  };
  // what went wrong, wherever it was. The same thing over and over is said once
  const wrong = new Set();
  const fault = (what, where) => {
    const t = String((what && what.message) || what || "Something went wrong");
    if (wrong.has(t) || wrong.size > 100) return;
    wrong.add(t);
    write("fault", t, where);
  };
  addEventListener("error", e => e.message && fault(e.error || e.message, { line: e.lineno, column: e.colno }));
  addEventListener("unhandledrejection", e => fault(e.reason));
  return {
    write,
    plain,
    ready,
    list: ({ kind, last } = {}) => {
      const M = kind ? L.filter(e => e.kind === kind) : L.slice();
      return last ? M.slice(-last) : M;
    },
    get kinds() {
      return [...count.keys()].sort();
    },
    on: f => {
      ears.add(f);
      return () => ears.delete(f);
    },
    // isles were deleted, and their log goes with them: their number may be taken again
    drop: id =>
      new Promise(done => {
        try {
          const q = indexedDB.deleteDatabase(SLOTS.at("isles.log", id));
          q.onsuccess = q.onerror = q.onblocked = () => done();
        } catch (e) {
          done();
        }
      }),
    // all of it goes, here and in the drawer
    clear: () => {
      L.length = 0;
      due = [];
      count.clear();
      wrong.clear();
      tell(null);
      return new Promise(done => {
        if (!db || !SLOTS.same()) return done();
        const q = store("readwrite").clear();
        q.onsuccess = q.onerror = () => done();
      });
    },
  };
})();

const DEV = (() => {
  const C = new Map(),
    K = new Map();
  let H = null; // {on(), set(v), away()}: isles.js
  const command = (name, c) => {
    if (!/^[a-z][a-z0-9-]{0,23}$/.test(name)) throw new Error("not a name for a command: " + name);
    if (C.has(name)) throw new Error("there is a command " + name + " already");
    if (typeof c.run !== "function" || !c.say) throw new Error(name + " needs `run`, and `say`, what it does");
    C.set(name, c);
  };
  const control = (label, c) => {
    if (K.has(label)) throw new Error("there is a control " + label + " already");
    K.set(label, { ...c, label });
  };
  const turn = (label, v) => {
    const c = K.get(label);
    if (c && H && H.on() && !(c.home && H.away()) && c.options.some(o => o[0] === v)) c.set(v);
  };
  // words, and "several words" as one
  const words = line => [...line.matchAll(/"([^"]*)"|(\S+)/g)].map(m => (m[1] === undefined ? m[2] : m[1]));
  // Only what is typed here gets this far. Nothing that comes from a friend's page may be handed to it
  const run = async line => {
    line = String(line).trim().slice(0, 400);
    const [name = "", ...args] = words(line),
      c = C.get(name.toLowerCase());
    let ok = true,
      text;
    try {
      if (!H || !H.on()) throw new Error("Developer mode is off. It is switched on in Settings.");
      if (!name) return { ok, text: "" };
      LOG.write("dev", "> " + line);
      if (!c) throw new Error("There is no command " + name + ". `help` names them all.");
      if (c.home && H.away()) throw new Error(name + " works on your own isles only.");
      const r = await c.run(args);
      text = r === undefined || r === null ? "Done." : Array.isArray(r) ? r.join("\n") : String(r);
    } catch (e) {
      ok = false;
      text = String((e && e.message) || e);
    }
    LOG.write("dev", text, ok ? null : { failed: true });
    return { ok, text };
  };
  const about = ([n, c]) => n + (c.use ? " " + c.use : "") + ": " + c.say;
  command("help", {
    say: "what there is, or what one of them does",
    use: "[command]",
    run: ([n]) => {
      if (n && !C.has(n)) throw new Error("There is no command " + n + ".");
      return [...C]
        .filter(q => !n || q[0] === n)
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(about);
    },
  });
  command("log", {
    say: "the last that happened, all of it or of one kind",
    use: "[kind] [how many]",
    run: a => {
      const n = a.find(q => /^\d+$/.test(q)),
        kind = a.find(q => !/^\d+$/.test(q));
      if (kind && !LOG.kinds.includes(kind)) throw new Error("Nothing of that kind. There is: " + LOG.kinds.join(", "));
      // (what the console said itself would only be said again)
      const L = LOG.list({ kind }).filter(e => kind || e.kind !== "dev");
      return L.slice(-(n || 20)).map(
        e =>
          new Date(e.at).toTimeString().slice(0, 8) +
          " " +
          e.kind +
          ": " +
          (e.more && e.more.who ? e.more.who + ": " : "") +
          e.text,
      );
    },
  });
  return {
    command,
    control,
    turn,
    run,
    get controls() {
      return [...K.values()];
    },
    start: h => (H = h),
    get on() {
      return !!H && H.on();
    },
    set: v => H.set(!!v),
    get names() {
      return [...C.keys()].sort();
    },
  };
})();
