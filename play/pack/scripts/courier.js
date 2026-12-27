// How packs get about by themselves (packs.js has the packs, lend.js lends one for a visit). Their author makes them wherever they like, in a repository of their own say, and isles-pack.js puts them into one sealed file. From then on it doesn't matter who hands it over: a friend, somebody of the fleet, a constellation or a page on the net. Each of them can pass a newer version on, and none of them can make one.
// The seal: {key, n, sig} in the pack. key is the author's open key (P-256), n goes up with every version, and sig is theirs over all the rest. Whoever has a pack takes a newer one by itself only if the same key sealed it. The first copy says which key that is, and its player has loaded that one by hand or is in a fleet with whoever had it (crew.js: its leader has said yes to both). The secret half never comes near the game.
// What comes is checked like any file (PACKS.check), waits in localStorage and is put in place when the isles are next loaded (settle), for nothing is to change under anybody's feet. One that is new to me comes only from my fleet, if I let it, and is off till I turn it on. One that I removed doesn't come back by itself.
// Between two who play together: {t: "shelf", f: 1 if to one of the fleet, L: [{id, key, n, size}]}: what I could hand over. The host says it first, and the guest answers. That is what I have on, and what I have newer than they do; and to one of the fleet who has its leader's yes, what came from others as well, on or off. {t: "pull", id, n, k} asks for a piece, {t: "bit", id, n, k, x} is one. "share": false goes nowhere, nor does one that its player keeps to themself (LEND.way).
// Following: an address where a pack lies, looked at now and then. isles-pack.js serve is one on one's own computer, looked at all the time. The address is this device's own business, goes to nobody, and must hold no password.
// packs.js calls wrong, newer, settle and the page, together.js news and heard, constellation.js wants and arrive, isles.js start and tick. Author: Cog.
"use strict";
const COURIER = (() => {
  const KEPT = "isles1packs.post",
    PIECE = 16000, // (letters, as in lend.js)
    AHEAD = 4,
    PATIENCE = 20000,
    MOST = { follow: 12, news: 8 }, // (addresses; and packs that are new to me, from one friend in one visit)
    SOON = 2000, // (on one's own computer)
    LATER = 6e5,
    CURVE = { name: "ECDSA", namedCurve: "P-256" };
  let H = null,
    next = 0,
    busy = false,
    reloading = false;

  // ---- the seal
  const isSeal = s =>
      !!s &&
      typeof s === "object" &&
      Object.keys(s).sort().join() === "key,n,sig" &&
      /^[A-Za-z0-9_-]{87}$/.test(s.key) &&
      /^[A-Za-z0-9_-]{86}$/.test(s.sig) &&
      Number.isInteger(s.n) &&
      s.n > 0 &&
      s.n < 1e11,
    same = (a, b) => !!a && !!b && a.id === b.id && isSeal(a.seal) && isSeal(b.seal) && a.seal.key === b.seal.key,
    // is a the same author's, and newer than b?
    newer = (a, b) => same(a, b) && a.seal.n > b.seal.n,
    bytes = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)),
    // (as isles-pack.js shows it, for two to compare)
    mark = key => key.slice(2, 14).replace(/(.{4})(?=.)/g, "$1 ");
  // what is signed, letter for letter as isles-pack.js has it
  const words = ({ seal: { key, n }, ...rest }) =>
    new TextEncoder().encode("isles pack/1\n" + JSON.stringify({ ...rest, seal: { key, n } }));
  // is that seal good for nothing? In words; "" for a good one, and for a pack that has none
  const wrong = async raw => {
    if (!raw || !raw.seal) return "";
    try {
      const key = await crypto.subtle.importKey("raw", bytes(raw.seal.key), CURVE, false, ["verify"]);
      if (await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, bytes(raw.seal.sig), words(raw)))
        return "";
    } catch (e) {}
    return "Somebody has changed it since its author sealed it. Ask for a whole one, or take the seal out and give it an id of its own.";
  };

  // ---- what is kept: {come: [{pack, sum, by}] on their way in, gone: [id + " " + key] that I removed, from: [{url, id, key}] that I follow, fleet: 0 if nothing new is to come from there}
  const read = () => {
      let q = null;
      try {
        q = JSON.parse(localStorage.getItem(KEPT));
      } catch (e) {}
      const L = v => (Array.isArray(v) ? v : []);
      q = q && typeof q === "object" ? q : {};
      return {
        come: L(q.come).filter(c => c && c.pack && PACKS.isId(c.pack.id) && isSeal(c.pack.seal)),
        gone: L(q.gone).filter(t => typeof t === "string"),
        from: L(q.from).filter(f => f && typeof f.url === "string" && PACKS.isId(f.id) && typeof f.key === "string"),
        fleet: q.fleet === 0 ? 0 : 1,
      };
    },
    // (read again each time, for another tab may have written since)
    change = f => {
      const q = read();
      f(q);
      try {
        localStorage.setItem(KEPT, JSON.stringify(q));
        return true;
      } catch (e) {
        return false;
      }
    },
    nameOf = (id, key) => id + " " + key;

  // the newest I have of that id, in place or waiting
  const known = id => {
    const a = (PACKS.list.find(q => q.pack.id === id) || {}).pack,
      b = (read().come.find(q => q.pack.id === id) || {}).pack;
    return newer(b, a) || !a ? b : a;
  };
  const goes = q => !!q.pack.seal && q.pack.share && LEND.way(q.pack) !== "keep";
  // what is to be done about one that somebody else has: "take" it, "give" them mine, or nothing. fleet: they are of mine
  const wants = (p, fleet) => {
    const mine = known(p.id),
      it = { id: p.id, seal: { key: p.key, n: p.n, sig: "A".repeat(86) } };
    if (!mine) {
      const q = read();
      return fleet && q.fleet && !q.gone.includes(nameOf(p.id, p.key)) && !RESIDENTS.whose(p.id) ? "take" : "";
    }
    if (newer(it, mine)) return "take";
    const have = PACKS.list.find(q => q.pack.id === p.id);
    return have && goes(have) && newer(have.pack, it) ? "give" : "";
  };
  // is there room left for the save to grow? That comes before anybody's pack
  const roomy = () => {
    const k = KEPT + ".room";
    try {
      localStorage.setItem(k, " ".repeat(400000));
      return true;
    } catch (e) {
      return false;
    } finally {
      localStorage.removeItem(k);
    }
  };
  // one has come, as text. Nothing is believed of it but what its seal bears out. It says what became of it: "" (I have it, or it isn't for me), "newer" or "new"; or throws what is wrong
  const arrive = async (text, by, { fleet = false, own = false } = {}) => {
    const r = PACKS.check(text);
    if (r.problems) throw new Error(r.problems[0]);
    if (!r.raw) return "";
    const why = await wrong(r.raw);
    if (why) throw new Error(why);
    const { pack } = r,
      is = { id: pack.id, key: pack.seal.key, n: pack.seal.n };
    if (!own && !pack.share) return "";
    if (wants(is, fleet) !== "take") return "";
    const sum = await PACKS.sum(r.text),
      fresh = !known(pack.id);
    let full = false;
    const kept = change(q => {
      q.come = [...q.come.filter(c => c.pack.id !== pack.id), { pack: r.raw, sum, by: own ? "" : by }];
      const L = [...PACKS.list.filter(o => !q.come.some(c => c.pack.id === o.pack.id)), ...q.come];
      // (what nobody asked for takes up half of the room at the most)
      full = L.length > PACKS.MOST.packs || PACKS.weight(L) > PACKS.MOST.all / (fresh && !own ? 2 : 1);
      if (full) q.come = q.come.filter(c => c.pack.id !== pack.id);
    });
    if (!full && !roomy()) {
      change(q => (q.come = q.come.filter(c => c.pack.id !== pack.id)));
      full = true;
    }
    if (full || !kept) throw new Error("There is no room for it beside the others.");
    LOG.write("pack", pack.name + ", version " + pack.version + ", came from " + by + ".", { id: pack.id });
    H.toast(
      fresh
        ? "It came with your fleet, from " +
            by +
            ". Once your isles have loaded again you can turn it on under Settings, Packs."
        : "Version " + pack.version + " came from " + by + ". It is there once your isles have loaded again.",
      pack.name,
    );
    return fresh ? "new" : "newer";
  };
  // as the game begins: what has come takes its place among what is kept.
  const settle = (L, most) => {
    const { come } = read();
    let moved = false;
    if (!come.length) return { L, moved };
    L = L.slice();
    for (const c of come) {
      const k = L.findIndex(q => q && q.pack && q.pack.id === c.pack.id);
      if (k < 0 && L.length >= most.packs) continue;
      if (k >= 0 && !newer(c.pack, L[k].pack)) continue;
      // (new: nobody here has said yes to it yet, in any of the isles on this device)
      L[k < 0 ? L.length : k] = {
        sum: c.sum,
        pack: c.pack,
        // (whoever brought the first one: a newer one doesn't make mine theirs)
        by: k < 0 ? c.by : L[k].by,
        ...((k < 0 || L[k].new) && { new: 1 }),
      };
      moved = true;
    }
    return { L, moved };
  };
  // (only once they are written down in their place)
  const settled = () => change(q => (q.come = []));
  // its player removed it, or loaded one by hand
  const dropped = q => {
      if (!q || !q.pack.seal) return;
      const k = nameOf(q.pack.id, q.pack.seal.key);
      change(p => {
        p.gone = [...p.gone.filter(t => t !== k), k].slice(-100);
        p.come = p.come.filter(c => c.pack.id !== q.pack.id);
        p.from = p.from.filter(f => f.id !== q.pack.id);
      });
    },
    wanted = pack =>
      change(p => {
        p.gone = p.gone.filter(t => !t.startsWith(pack.id + " "));
        p.come = p.come.filter(c => c.pack.id !== pack.id || newer(c.pack, pack));
        p.from = p.from.filter(f => f.id !== pack.id || (pack.seal && f.key === pack.seal.key));
      });

  // ---- between two who play together
  const lines = new WeakMap(),
    line = l => {
      if (!lines.has(l))
        lines.set(l, {
          said: "",
          L: [],
          shown: new Map(),
          left: 0,
          parts: new Map(),
          busy: false,
          new: 0,
          tried: new Set(),
        });
      return lines.get(l);
    };
  const shelf = l => {
    const s = line(l),
      f = FLEET.with(l),
      L = PACKS.list.filter(
        // (one that I have put away myself is told to nobody, unless they have it too)
        q =>
          goes(q) &&
          ((f && q.by) ||
            PACKS.on().includes(q) ||
            s.L.some(p => newer(q.pack, { id: p.id, seal: { key: p.key, n: p.n, sig: q.pack.seal.sig } }))),
      );
    s.shown = new Map(L.map(q => [q.pack.id, q]));
    if (!s.left) s.left = Math.ceil(PACKS.MOST.all / PIECE) * 3;
    return {
      t: "shelf",
      f: f ? 1 : 0,
      L: L.map(q => ({ id: q.pack.id, key: q.pack.seal.key, n: q.pack.seal.n, size: PACKS.textOf(q).length })),
    };
  };
  // the host's, to each friend, twice a second: whatever is new of it
  const news = l => {
    const m = shelf(l),
      s = line(l),
      t = JSON.stringify(m);
    if (t === s.said) return []; // (an empty one is said as well, for the guest answers it)
    s.said = t;
    return [m];
  };
  const clean = L =>
    (Array.isArray(L) ? L.slice(0, PACKS.MOST.packs) : [])
      .filter(
        p =>
          p &&
          typeof p === "object" &&
          PACKS.isId(p.id) &&
          isSeal({ key: p.key, n: p.n, sig: "A".repeat(86) }) &&
          Number.isInteger(p.size) &&
          p.size > 0 &&
          p.size <= PACKS.MOST.bytes,
      )
      .map(({ id, key, n, size }) => ({ id, key, n, size }));
  const piece = (l, p, k) =>
    new Promise((ok, no) => {
      const { parts } = line(l),
        at = [p.id, p.n, k].join(" "),
        t = setTimeout(() => (parts.delete(at), no(new Error("nothing came"))), PATIENCE);
      parts.set(at, x => (clearTimeout(t), parts.delete(at), ok(x)));
      l.send({ t: "pull", id: p.id, n: p.n, k });
    });
  const pull = async (l, p) => {
    const L = [],
      N = Math.ceil(p.size / PIECE);
    let n = 0;
    const some = async () => {
      while (n < N) {
        const k = n++;
        L[k] = await piece(l, p, k);
      }
    };
    await Promise.all(Array.from({ length: Math.min(AHEAD, N) }, some));
    return L.join("");
  };
  const look = async (l, who) => {
    const s = line(l);
    if (s.busy) return;
    s.busy = true;
    try {
      for (;;) {
        const p = s.L.find(p => !s.tried.has(p.id + " " + p.n) && wants(p, FLEET.with(l)) === "take");
        if (!p) return;
        s.tried.add(p.id + " " + p.n);
        if (!known(p.id) && ++s.new > MOST.news) continue;
        try {
          await arrive(await pull(l, p), who, { fleet: FLEET.with(l) });
        } catch (e) {
          LOG.write("pack", "The pack " + p.id + " didn't come from " + who + ": " + e.message, { id: p.id });
        }
      }
    } finally {
      s.busy = false;
    }
  };
  // say what I could hand over, if that has changed since I said it last
  const answer = l => {
    for (const m of news(l)) l.send(m);
  };
  // whether they are of my fleet has changed. (Not before they have shown their shelf: a game from before this has none)
  const again = l => {
    const s = line(l);
    if (!s.who) return;
    answer(l);
    look(l, s.who);
  };
  // True if it was for me. host: it is the host of mine who says it
  const heard = (m, who, l, host) => {
    if (m.t === "shelf") {
      const s = line(l);
      s.L = clean(m.L);
      s.who = who;
      if (host) answer(l);
      look(l, who);
      return true;
    }
    if (m.t === "pull") {
      const s = line(l),
        q = typeof m.id === "string" && s.shown.get(m.id);
      if (!q || q.pack.seal.n !== m.n || !Number.isInteger(m.k) || m.k < 0 || s.left <= 0) return true;
      const x = PACKS.textOf(q).slice(m.k * PIECE, (m.k + 1) * PIECE);
      if (!x) return true;
      s.left--;
      l.send({ t: "bit", id: m.id, n: m.n, k: m.k, x });
      return true;
    }
    if (m.t !== "bit") return false;
    const f =
      typeof m.id === "string" &&
      Number.isInteger(m.n) &&
      Number.isInteger(m.k) &&
      line(l).parts.get([m.id, m.n, m.k].join(" "));
    if (f && typeof m.x === "string" && m.x && m.x.length <= PIECE) f(m.x);
    return true;
  };

  // ---- following an address
  const near = u => u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname);
  const address = t => {
    let u;
    try {
      u = new URL(String(t).trim());
    } catch (e) {
      throw new Error("That is no address. Copy all of it, from https:// on.");
    }
    if (u.protocol !== "https:" && !near(u)) throw new Error("It has to begin with https://, or be on this computer.");
    if (u.username || u.password || /token|secret|passw|signature|credential/i.test(u.search))
      throw new Error(
        "There is a password in that address, and the game keeps none. Put the finished file somewhere that needs none.",
      );
    u.hash = "";
    return u;
  };
  const get = async url => {
    let r;
    try {
      r = await fetch(url, {
        credentials: "omit",
        cache: "no-cache",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(15000),
      });
    } catch (e) {
      throw new Error("Nothing answers there, or it doesn't let a page read it.");
    }
    if (!r.ok) throw new Error("There is nothing to be had there (" + r.status + ").");
    // (no more is taken in than a pack can be, whatever is sent)
    const parts = [],
      from = r.body.getReader();
    for (let n = 0; ;) {
      const { done, value } = await from.read();
      if (done) break;
      if ((n += value.length) > PACKS.MOST.bytes * 4) {
        from.cancel().catch(() => {});
        throw new Error("That is far too large for a pack.");
      }
      parts.push(value);
    }
    return new Blob(parts).text();
  };
  const follow = async t => {
    const u = address(t),
      { from } = read();
    if (from.length >= MOST.follow && !from.some(f => f.url === u.href))
      throw new Error(MOST.follow + " addresses are as many as fit. Stop following one first.");
    const text = await get(u.href),
      c = PACKS.check(text);
    if (c.problems) return c;
    if (!c.raw)
      throw new Error(
        "That pack has no seal, so nobody could tell whose the next version is. isles-pack.js makes one with a seal.",
      );
    const mine = PACKS.list.find(q => q.pack.id === c.pack.id),
      r = mine && PACKS.textOf(mine) === c.text ? { pack: c.pack } : await PACKS.add(text);
    if (r.problems) return r;
    const f = { url: u.href, id: r.pack.id, key: r.pack.seal.key };
    if (!change(q => (q.from = [...q.from.filter(o => o.id !== f.id), f])))
      throw new Error("This browser has no room to remember that.");
    return r;
  };
  const state = new Map(); // (by address: {t: when it is looked at next, text: what was there last, why: what was wrong})
  const watch = async () => {
    for (const f of read().from) {
      const s = state.get(f.url) || state.set(f.url, { t: 0, text: "", why: "" }).get(f.url);
      if (s.t > Date.now()) continue;
      const here = near(new URL(f.url));
      s.t = Date.now() + (here ? SOON : LATER);
      try {
        const text = await get(f.url);
        if (text === s.text) continue;
        s.text = text;
        const { raw, problems } = PACKS.check(text);
        if (problems) throw new Error(problems[0]);
        if (!raw || raw.id !== f.id || raw.seal.key !== f.key)
          throw new Error("What lies there now isn't by the same author.");
        const came = await arrive(text, here ? "your own computer" : new URL(f.url).hostname, { own: true });
        s.why = "";
        if (came && here) reloading = true;
      } catch (e) {
        if (s.why !== e.message) LOG.write("pack", "Following " + f.id + ": " + e.message, { id: f.id });
        if (here && s.why !== e.message && s.text) H.toast(e.message, f.id);
        s.why = e.message;
      }
    }
  };

  // ---- the page of the packs
  // a line or two on one of them
  const about = q => {
    const { el } = H,
      { seal, id } = q.pack;
    if (!seal) return [];
    const { come, from } = read(),
      c = come.find(c => c.pack.id === id),
      f = from.find(f => f.id === id),
      L = [
        el(
          "p",
          "dim",
          "Sealed by its author, " +
            mark(seal.key) +
            ". Newer versions come from whoever has one, and only the author can make them." +
            (q.by ? " This one came from " + q.by + "." : ""),
        ),
      ];
    if (c) L.push(el("p", "", "A newer version is here, and waits for the isles to be loaded again."));
    if (f) {
      const s = state.get(f.url),
        b = el("button", "", "Stop following");
      b.setAttribute("aria-label", "Stop following: " + q.pack.name);
      b.onclick = () => {
        change(p => (p.from = p.from.filter(o => o.id !== id)));
        L[L.length - 1].remove();
      };
      L.push(
        el(
          "div",
          "pair",
          el("div", "", el("div", "dim", "Follows " + new URL(f.url).host + (s && s.why ? ". " + s.why : ""))),
          el("div", "row", b),
        ),
      );
    }
    return L;
  };
  const page = (told, draw) => {
    const { el } = H,
      i = el("input", ""),
      l = el("label", "", "Follow an address"),
      go = el("button", "", "Follow"),
      tick = el("input", "");
    i.id = l.htmlFor = "follow";
    i.autocomplete = "off";
    i.spellcheck = false;
    i.placeholder = "https://";
    go.onclick = async () => {
      go.disabled = true;
      try {
        const r = await follow(i.value);
        told(r);
        if (!r.problems) i.value = "";
      } catch (e) {
        told({ problems: [e.message] });
      }
      go.disabled = false;
      draw();
    };
    tick.type = "checkbox";
    tick.id = "fleet-packs";
    tick.checked = !!read().fleet;
    tick.onchange = () => change(q => (q.fleet = tick.checked ? 1 : 0));
    const { come } = read(),
      fresh = come.filter(c => !PACKS.list.some(q => q.pack.id === c.pack.id));
    return [
      ...fresh.map(c =>
        el(
          "p",
          "",
          (TOGETHER.clean(c.pack.name, 32) || c.pack.id) +
            " came with your fleet, from " +
            c.by +
            ". Load the isles again, and you can turn it on.",
        ),
      ),
      el("h3", "", "Packs that keep themselves up to date"),
      el(
        "p",
        "dim",
        "Where somebody puts the newest version of their pack, or you put yours while you make it. The game looks there now and then.",
      ),
      el("div", "set", l, i),
      el("div", "row", go),
      el(
        "label",
        "tick",
        tick,
        " New packs of my fleet, once its leader has said yes to me, and of my constellation come to me by themselves, and are off till I turn them on",
      ),
    ];
  };
  return {
    isSeal,
    same,
    newer,
    wrong,
    mark,
    wants,
    arrive,
    settle,
    settled,
    dropped,
    wanted,
    goes,
    news,
    heard,
    again,
    follow,
    about,
    page,
    // those that are here and not in place yet
    get waiting() {
      return read().come.map(c => c.pack);
    },
    start: h => (H = h),
    tick: () => {
      if (reloading && !TOGETHER.on() && !H.visiting() && FLEET.calm()) {
        reloading = false;
        H.keep();
        location.reload();
        return;
      }
      if (busy || Date.now() < next || document.hidden || H.visiting()) return;
      busy = true;
      next = Date.now() + SOON;
      watch()
        .catch(() => {})
        .finally(() => (busy = false));
    },
  };
})();
