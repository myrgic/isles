// Packs with friends (packs.js has the packs themselves): the host says what the isles are played with, and what a friend lacks comes over from the host, for the visit. What one has to have is there before the welcome: till then they wait at the door, seen by nobody.
// The host's word on each pack that is on, in the save (S.lend: {id: "give" | "need" | "keep"}): friends get it as they come; nobody comes in without it; or nothing is said of it. A pack that is not to be handed on ("share": false) is never sent, whatever the save says: friends need to have it already, or aren't told of it. One with ready-made shapes (meshes.js) says that of itself always, and is sent all the same if its host says so and both play a dev version (DEV): 2026-12-26. A release neither sends one nor takes one.
// What goes over: {t: "packs", L: [{id, name, version, sum, size, need, give, made: it has ready-made shapes}]} from the host as somebody comes; {t: "want", id, n} and {t: "part", id, n, x}: a piece of its text, a few on their way at once, for one message holds 64 KB; {t: "got", L: [ids]} once there is all that one has to have. A pack from a friend is somebody else's word like the rest: its sum has to be right, and it goes through the same check as a file does (PACKS.check). It is data, never run. Author: Cog.
"use strict";
const LEND = (() => {
  const PIECE = 16000, // (letters. Each may be three bytes, or two if it is a quote)
    PATIENCE = 20000, // (for the next piece)
    WAIT = 180, // seconds: whoever is at the door for longer than that gives up their seat
    AHEAD = 6, // pieces asked for before the first of them is there
    // (asked when it is wanted, for the pack is there after its scripts. A build that doesn't say what it is counts as a release)
    DEV = () => !!(ENGINE.pack && ENGINE.pack.build) && ENGINE.pack.build.release === false,
    MOST = () => Math.ceil((PACKS.MOST.all + (DEV() ? PACKS.MOST.file : 0)) / PIECE) * 2; // pieces for one friend
  let H = null,
    T = null, // {send(m): to the host, home(why)}, while I am over
    got = [], // what this visit is played with: {id, name, version, text: "" if it is mine anyway}
    parts = new Map(), // the pieces I wait for, by pack and number: {ok(text), no()}
    under = null, // a large one on its way: {name, of: how much of it is here, 0 to 1}
    last = 0, // when the newest piece came
    visit = 0;
  const facts = new WeakMap(); // {sum, text} of a pack of mine
  const fact = async q => {
    if (!facts.has(q)) {
      // (the shapes count as well. A release has no text for one that has any, and so nothing to send)
      const text = PACKS.textOf(q),
        shapes = PACKS.shapes(q),
        sum = q.pack.shapes && !shapes ? q.sum : await PACKS.sumOf({ text, shapes });
      facts.set(q, { sum, text: q.pack.shapes ? (DEV() && PACKS.whole(q)) || "" : text });
    }
    return facts.get(q);
  };

  // ---- the host
  const kept = () => {
      const s = H.S.lend;
      return s && typeof s === "object" && !Array.isArray(s) ? s : {};
    },
    // can it be sent at all?
    sends = p => p.share || (DEV() && !!p.shapes),
    // (the first is how it is till the host says otherwise)
    ways = p => (p.share ? ["give", "need", "keep"] : sends(p) ? ["keep", "give", "need"] : ["keep", "need"]),
    // (to send one with shapes is a word of its own, "dev give": "need" from before, or from a release, meant that friends need to have it already)
    mark = p => (p.shapes && DEV() ? "dev " : ""),
    way = p => {
      const v = Object.hasOwn(kept(), p.id) ? String(kept()[p.id]) : "",
        w = v.startsWith(mark(p)) ? v.slice(mark(p).length) : "";
      return ways(p).includes(w) ? w : ways(p)[0];
    },
    choose = (p, w) => {
      H.S.lend = Object.assign({}, kept(), { [p.id]: mark(p) + w });
      H.keep();
    };
  const told = () => PACKS.on().filter(q => way(q.pack) !== "keep" && facts.has(q));
  // somebody comes. True if they have to wait till they have all they need
  const greet = l => {
    const L = told().map(q => ({
      id: q.pack.id,
      name: q.pack.name,
      version: q.pack.version,
      sum: facts.get(q).sum,
      size: facts.get(q).text.length || 1,
      need: way(q.pack) === "need",
      give: sends(q.pack) && !!facts.get(q).text,
      made: !!q.pack.shapes,
    }));
    l.lent = 0;
    l.since = 0;
    if (L.length) l.send({ t: "packs", L });
    return L.some(q => q.need);
  };
  // from a friend. True if it was for me; l.ready once they have what they need
  const asked = (l, m) => {
    if (m.t === "got") {
      const L = Array.isArray(m.L) ? m.L : [];
      l.ready = told().every(q => way(q.pack) !== "need" || L.includes(q.pack.id));
      return true;
    }
    if (m.t !== "want") return false;
    const q = told().find(q => q.pack.id === m.id && sends(q.pack));
    if (!q || !Number.isInteger(m.n) || m.n < 0 || l.lent >= MOST()) return true;
    const x = facts.get(q).text.slice(m.n * PIECE, (m.n + 1) * PIECE);
    if (!x) return true;
    l.lent++;
    l.since = 0;
    l.send({ t: "part", id: m.id, n: m.n, x });
    return true;
  };

  // ---- the friend
  const piece = (id, n) =>
    new Promise((ok, no) => {
      // (as long as others come, this one is only waiting its turn)
      const from = performance.now(),
        late = () => {
          const left = Math.max(from, last) + PATIENCE - performance.now();
          if (left > 0) t = setTimeout(late, left);
          else (end(), no(new Error("nothing came")));
        };
      let t = setTimeout(late, PATIENCE);
      const k = id + " " + n,
        end = () => (clearTimeout(t), parts.get(k) === p && parts.delete(k)),
        p = {
          ok: x => ((last = performance.now()), end(), ok(x)),
          no: () => (end(), no(new Error("the visit is over"))),
        };
      parts.set(k, p);
      T.send({ t: "want", id, n });
    });
  const fetch = async q => {
    const L = [],
      N = Math.ceil(q.size / PIECE),
      U = under;
    let n = 0,
      here = 0;
    const some = async () => {
      while (n < N) {
        const k = n++;
        try {
          L[k] = await piece(q.id, k);
        } catch (e) {
          n = N; // (the others need not go on)
          throw e;
        }
        here++;
        if (U) U.of = here / N;
      }
    };
    await Promise.all(Array.from({ length: Math.min(AHEAD, N) }, some));
    const text = L.join(""),
      bad = new Error("it came over damaged");
    if (text.length !== q.size) throw bad;
    const r = PACKS.check(text, DEV());
    if (r.problems) throw new Error(r.problems[0]);
    // (one with shapes adds up as it does where it is kept: the pack, then the shapes)
    if ((await (r.pack.shapes ? PACKS.sumOf(r) : PACKS.sum(text))) !== q.sum) throw bad;
    if (r.pack.shapes && !r.shapes) throw new Error("its shapes didn't come along");
    if (r.pack.id !== q.id) throw new Error("it is another one");
    const forged = await COURIER.wrong(r.raw);
    if (forged) throw new Error(forged);
    if (r.shapes) {
      const no = await MESHES.check(r.shapes);
      if (no.length) throw new Error(no[0]);
    }
    return { pack: r.pack, text, shapes: r.shapes };
  };
  const clean = L =>
    (Array.isArray(L) ? L.slice(0, PACKS.MOST.packs) : [])
      .filter(
        q =>
          q &&
          typeof q === "object" &&
          PACKS.isId(q.id) &&
          /^[0-9a-f]{64}$/.test(q.sum) &&
          Number.isInteger(q.size) &&
          q.size > 0,
      )
      .map(q => ({
        id: q.id,
        name: TOGETHER.clean(q.name, 32) || q.id,
        version: TOGETHER.clean(q.version, 12),
        sum: q.sum,
        size: q.size,
        need: q.need === true,
        give: q.give === true && (DEV() || q.made !== true),
      }));
  const come = async L => {
    const now = visit,
      stale = () => now !== visit || !T;
    // (what one has to have comes first)
    L.sort((a, b) => b.need - a.need);
    const own = new Map();
    for (const q of PACKS.list) own.set(q.pack.id + " " + (await fact(q)).sum, q.pack);
    if (stale()) return;
    const mine = q => own.get(q.id + " " + q.sum);
    // (what is too large to be had is as good as not given: whoever needs it is told so)
    let big = DEV() ? PACKS.MOST.file : 0;
    for (const q of L)
      if (q.give && q.size > PACKS.MOST.bytes && !mine(q)) {
        if (q.size > big) q.give = false;
        else big -= q.size;
      }
    const lack = L.filter(q => q.need && !q.give && !mine(q));
    if (lack.length) {
      const n = lack.map(q => q.name + (q.version ? " (" + q.version + ")" : "")).join(", ");
      T.home(
        "They play with " +
          n +
          ", and that can't be sent. Ask them for the file, load it under Settings, Packs, and come again.",
      );
      return;
    }
    const needs = L.filter(q => q.need);
    let left = needs.length;
    for (const q of L) {
      try {
        const p = mine(q),
          large = !p && q.give && q.size > PACKS.MOST.bytes;
        if (large) {
          under = { name: q.name, of: 0 };
          H.toast(Math.ceil(q.size / 1e6) + " MB, which takes a while.", "Fetching " + q.name);
        }
        const r = p ? { pack: p, text: "" } : q.give ? await fetch(q) : null;
        if (stale()) return;
        under = null;
        if (!r) continue;
        const why = PACKS.borrow(r.pack, r.shapes);
        if (why) throw new Error(why);
        got.push({ id: q.id, name: r.pack.name, version: r.pack.version, text: r.text });
        if (large) H.toast("It is here, for as long as you're over.", r.pack.name);
        if (r.text) LOG.write("pack", "Got the pack " + r.pack.name + " for this visit.", { id: q.id });
      } catch (e) {
        if (stale()) return;
        under = null;
        LOG.write("pack", "The pack " + q.name + " didn't come: " + e.message, { id: q.id });
        if (q.need) {
          T.home("They play with " + q.name + ", and it didn't come over. Knock again in a moment.");
          return;
        }
      }
      if (q.need && !--left) T.send({ t: "got", L: needs.map(q => q.id) });
    }
    TOGETHER.redraw();
  };
  // from the host. True if it was for me
  const heard = (m, to) => {
    if (m.t === "part") {
      const p = typeof m.id === "string" && Number.isInteger(m.n) && parts.get(m.id + " " + m.n);
      if (p && typeof m.x === "string" && m.x && m.x.length <= PIECE) p.ok(m.x);
      return true;
    }
    if (m.t !== "packs") return false;
    // (once a visit)
    if (T) return true;
    T = to;
    const L = clean(m.L);
    if (L.some(q => q.need && q.give)) H.toast("Fetching what they play with.", "At their door");
    come(L).catch(e => LOG.write("pack", "The packs didn't come: " + e.message));
    return true;
  };
  const over = () => {
    visit++;
    T = null;
    for (const p of [...parts.values()]) p.no();
    under = null;
    got = [];
    PACKS.giveBack();
  };

  // ---- what is seen of it
  // the host's word on a pack, on the page of the packs
  const WORD = {
      give: "Friends get it when they come",
      need: "Nobody comes in without it",
      keep: "Friends aren't told of it",
    },
    choice = p => {
      const s = H.el(
          "select",
          "",
          ...ways(p).map(w => {
            const o = H.el(
              "option",
              "",
              (w === "need" && !sends(p) ? "Friends need to have it already" : WORD[w]) +
                (p.shapes && w !== "keep" && sends(p) ? " (dev versions only)" : ""),
            );
            o.value = w;
            return o;
          }),
        ),
        l = H.el("label", "", "With friends");
      s.id = "lend-" + p.id;
      l.htmlFor = s.id;
      s.setAttribute("aria-label", "With friends: " + p.name);
      s.value = way(p);
      s.onchange = () => choose(p, s.value);
      return H.el("div", "set", l, s);
    };
  // on the page of the friends, while I am over
  const page = () =>
    got.length || under
      ? [
          H.el("h3", "", "They play with"),
          ...(under
            ? [H.el("div", "pair", under.name, H.el("span", "dim", "on its way, " + Math.floor(under.of * 100) + "%"))]
            : []),
          ...got.map(q => {
            const row = H.el("div", "pair", q.name);
            if (!q.text) row.append(H.el("span", "dim", "you have it"));
            else {
              const b = H.el("button", "", "Keep it");
              b.setAttribute("aria-label", "Keep " + q.name);
              b.onclick = async () => {
                b.disabled = true;
                // (one that its own author made anew takes the place of the one I have)
                const older = PACKS.list.some(o => o.pack.id === q.id && !COURIER.newer(JSON.parse(q.text), o.pack)),
                  r = older
                    ? { problems: ["You have another version of it. Remove that one first, under Settings, Packs."] }
                    : await PACKS.add(q.text);
                if (!r.problems) q.text = "";
                H.toast(
                  r.problems ? r.problems[0] : r.more || "It is there once your isles have loaded again.",
                  q.name,
                );
                TOGETHER.redraw();
              };
              row.append(b);
            }
            return row;
          }),
        ]
      : [];
  return {
    WAIT,
    greet,
    asked,
    heard,
    over,
    choice,
    page,
    way,
    choose,
    get got() {
      return got.map(q => q.id);
    },
    // a pack that is here only for the visit, in words; "" if it isn't
    called: id => (got.find(q => q.id === id) || { name: "" }).name,
    // (as the game begins: what the packs add up to is worked out before anybody comes)
    start: h => {
      H = h;
      return Promise.all(PACKS.on().map(fact));
    },
  };
})();
