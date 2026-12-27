// A constellation: a place that is always there and keeps one chart, and packs, for friends (constellation-server.js, which anybody can run). To the game it is one more friend of the same fleet: what it says goes through FLEET.heard like a friend's word, and what I say to it is what I would say on a visit (FLEET.hello). So islands get from one to another though the two are never there at the same time, and its numbers hold.
// Whoever joins sails with its fleet, and is in one at a time. It also says whose door is open just now, so that nobody has to pass links about; the visit itself goes from browser to browser as always.
// Nothing is asked of the net before somebody joins, and nothing while the page is out of sight or its player out visiting. The link is a key: it lies beside the save, which people pass on, and goes into no log.
// For a script: CONSTELLATION.join(link), .leave(), .sync(). isles.js calls start and tick, made.js the page. Author: Cog.
"use strict";
const CONSTELLATION = (() => {
  const KEPT = "isles.constellation",
    EVERY = 10000,
    LATE = 120000,
    PATIENCE = 15000,
    MOST = { doors: 32, packs: 24, text: 3e6 },
    LINK = /^(https?:\/\/[^\s/#?@]+)\/#constellation=([a-km-np-z2-9]{26})$/;
  let H = null,
    at = null, // {url, secret}: where it is
    now = null, // what it said last: {id, name, doors, packs}
    have = "",
    told = "",
    trouble = "",
    next = 0,
    pause = EVERY,
    busy = null,
    turn = 0, // (goes up whenever one joins or leaves: an answer to somebody who has gone since counts for nothing)
    role = "",
    box = null,
    drawn = "";
  // what FLEET takes for the friend it hears this from. What it would say back goes with the next question
  const friend = { keeper: true, send: () => (told = "") },
    // (two tabs of the same isles are two doors)
    tab = Math.random().toString(36).slice(2, 10);
  const read = t => {
    const m = LINK.exec(String(t).trim());
    if (!m) throw new Error("That isn't a link to a constellation. Copy all of it.");
    const { protocol, hostname } = new URL(m[1]);
    if (protocol === "http:" && !["localhost", "127.0.0.1"].includes(hostname) && location.protocol === "https:")
      throw new Error(
        "A browser reaches one at http:// on this computer alone. Ask for a link that begins with https://.",
      );
    return { url: m[1], secret: m[2] };
  };
  const ask = async (to, path, method = "GET", body) => {
    let r;
    try {
      r = await fetch(to.url + "/v1/" + path, {
        method,
        body,
        headers: { authorization: "Bearer " + to.secret, "x-isles-key": FLEET.seal },
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(PATIENCE),
      });
    } catch (e) {
      throw new Error("It doesn't answer just now.");
    }
    const t = await r.text().catch(() => "");
    if (t.length > MOST.text) throw new Error("It said more than anybody could take in.");
    if (r.ok) return t;
    let why = "";
    try {
      why = TOGETHER.clean(JSON.parse(t).error, 120);
    } catch (e) {}
    throw new Error(why || "It doesn't answer just now.");
  };
  const sorted = (v, n, f) => (Array.isArray(v) ? v.slice(0, n) : []).map(f).filter(Boolean);
  // what it says, held to what we know. It is somebody else's word like the rest
  const clean = q => {
    const f = q && q.frame,
      name = q && TOGETHER.clean(q.name, 24);
    if (!q || q.isles !== "constellation/1" || !/^[0-9a-z]{16}$/.test(q.id) || !name || !f)
      throw new Error("That is no constellation this game knows how to talk to.");
    // (the first rule had no islands wider than their places, and up to that the two are the same. A constellation that goes by it takes no wider ones. And one from before the sea grew has the same numbers as ever, only nearer to each other)
    if (
      !["hexagons/1", "hexagons/2"].includes(f.chart) ||
      ![630, CHART.APART].includes(f.apart) ||
      f.places !== CHART.PLACES
    )
      throw new Error("Its chart is laid out in another way than ours. One of the two needs a newer version.");
    return {
      id: q.id,
      name,
      sum: typeof q.sum === "string" ? q.sum.slice(0, 64) : "",
      m: Array.isArray(q.m) ? q.m.slice(0, FLEET.MOST.kept + 4) : [],
      doors: sorted(q.doors, MOST.doors, d =>
        d && /^[a-km-np-z2-9]{24}$/.test(d.door)
          ? { who: TOGETHER.clean(d.who, 16) || "A friend", door: d.door }
          : null,
      ),
      packs: sorted(q.packs, MOST.packs, p =>
        p && PACKS.isId(p.id) && /^[0-9a-f]{64}$/.test(p.sum)
          ? {
              id: p.id,
              name: TOGETHER.clean(p.name, 32) || p.id,
              version: TOGETHER.clean(p.version, 12),
              sum: p.sum,
              mine: p.mine === true,
              key: typeof p.seal === "string" ? p.seal : "",
              n: p.n,
            }
          : null,
      ),
      why: sorted(q.why, 4, t => TOGETHER.clean(t, 120)),
    };
  };
  const talk = async to => {
    const mine = turn,
      m = FLEET.hello(friend).filter(q => q.t !== "fleet" && q.f && now && q.f === now.id),
      said = JSON.stringify(m),
      r = clean(
        JSON.parse(
          await ask(
            to,
            "sync",
            "POST",
            JSON.stringify({
              key: FLEET.seal,
              tab,
              home: FLEET.home,
              who: TOGETHER.myName,
              door: (TOGETHER.role !== "visitor" && TOGETHER.door) || "",
              have,
              m: said === told ? [] : m,
            }),
          ),
        ),
      );
    if (mine !== turn) return null;
    // (it is another one now, at the same address)
    if (now && now.id !== r.id)
      throw new Error("Another constellation is at that address now. Leave this one, and join again.");
    told = said;
    return r;
  };
  const takeIn = r => {
    now = r;
    // (I went out visiting while it answered: it is asked again when I'm back)
    if (H.visiting()) return;
    for (const m of r.m) if (m && typeof m === "object") FLEET.heard(m, r.name, friend, true);
    have = r.sum;
    // (it has lost my island, or somebody took it out: it gets it again)
    const b = r.m.find(m => m && m.t === "berths");
    if (b && FLEET.home && !(b.n && b.n[FLEET.home])) told = "";
    if (r.why.length) trouble = r.why[0];
  };
  const sync = () =>
    (busy =
      busy ||
      (async () => {
        const mine = turn;
        try {
          const r = await talk(at);
          if (!r) return;
          trouble = "";
          takeIn(r);
          pause = EVERY;
          await carry(mine);
        } catch (e) {
          if (mine !== turn) return;
          trouble = e.message;
          pause = Math.min(LATE, pause * 2);
        } finally {
          busy = null;
          next = Date.now() + pause;
          draw();
        }
      })());
  // sealed packs go to and fro by themselves (courier.js): what is newer here than I have it, what I have newer, and what is new to me. Each is tried once while the page is open
  const tried = new Set();
  const carry = async mine => {
    for (const p of now.packs) {
      if (!p.key || H.visiting()) continue;
      const w = COURIER.wants(p, true),
        k = [at.url, w, p.id, p.n].join(" ");
      if (!w || tried.has(k)) continue;
      tried.add(k);
      try {
        if (w === "give") {
          const q = PACKS.list.find(q => q.pack.id === p.id);
          await ask(at, "packs/" + p.id, "PUT", PACKS.textOf(q));
          next = 0;
        } else {
          const t = await ask(at, "packs/" + p.id);
          if (mine !== turn) return;
          await COURIER.arrive(t, now.name, { fleet: true });
        }
      } catch (e) {
        LOG.write("pack", "The pack " + p.name + ": " + e.message, { id: p.id });
      }
      if (mine !== turn) return;
    }
  };
  const keep = () => {
    try {
      SLOTS.put(KEPT, at ? JSON.stringify({ url: at.url, secret: at.secret, id: now.id, name: now.name }) : "");
    } catch (e) {}
  };
  const forget = () => {
    // (my island and my door go from there with me, if it can be told)
    const bye = ask(at, "sync", "POST", JSON.stringify({ key: FLEET.seal, tab, home: "", m: [] })).catch(() => {});
    turn++;
    at = now = null;
    have = told = trouble = "";
    pause = EVERY;
    FLEET.alone(friend);
    return bye;
  };
  const join = async link => {
    const to = read(link);
    if (H.visiting()) throw new Error("Go home first: you're out visiting.");
    if (busy) await busy;
    await leave();
    const r = await talk(to);
    if (!r) return;
    at = to;
    now = r;
    keep();
    FLEET.join({ id: r.id, name: r.name });
    takeIn(r);
    LOG.write("friend", "Joined the constellation " + r.name + ".");
    H.toast("Your home gets its place on the chart you share.", r.name);
    // (and at once again, for now it can be told what I have)
    await sync();
  };
  // the islands stay on my chart, as with any fleet
  const leave = () => {
    if (!at) return;
    const f = FLEET.fleet;
    if (f && now && f.id === now.id) FLEET.join(null);
    LOG.write("friend", "Left the constellation " + now.name + ".");
    const bye = forget();
    keep();
    return bye;
  };

  // ---- the page, under my islands
  const act = (t, f, label) => {
    const b = H.el("button", "", t);
    if (label) b.setAttribute("aria-label", label);
    b.onclick = async () => {
      b.disabled = true;
      trouble = "";
      try {
        await f();
      } catch (e) {
        trouble = e.message;
      }
      b.disabled = false;
      draw(true);
    };
    return b;
  };
  const fetchPack = async p => {
    const t = await ask(at, "packs/" + p.id);
    if ((await PACKS.sum(t)) !== p.sum) throw new Error("It came over damaged. Try again in a moment.");
    const r = await PACKS.add(t);
    if (r.problems) throw new Error(r.problems[0]);
    H.toast(r.more || "It is there once your isles have loaded again: Settings, Packs.", p.name);
  };
  const packRows = () => {
    const own = PACKS.list,
      of = id => own.find(q => q.pack.id === id),
      row = (name, dim, ...b) =>
        H.el("div", "pair", H.el("div", "", H.el("b", "", name), H.el("div", "dim", dim)), H.el("div", "row", ...b)),
      gives = q => q.pack.share !== false && !q.pack.shapes,
      put = q =>
        act(
          now.packs.some(p => p.id === q.pack.id) ? "Bring it up to date" : "Put it there",
          async () => {
            await ask(at, "packs/" + q.pack.id, "PUT", PACKS.textOf(q));
            await sync();
          },
          "Put there: " + q.pack.name,
        );
    return [
      ...now.packs.map(p => {
        const q = of(p.id),
          same = q && q.sum === p.sum,
          // (it is on its way into the game already)
          due = COURIER.waiting.some(o => o.id === p.id && o.seal.key === p.key && o.seal.n >= p.n);
        return row(
          p.name,
          (p.version ? "Version " + p.version + ". " : "") +
            (same
              ? "You have it"
              : due
                ? "It is here once your isles have loaded again"
                : q
                  ? "Yours is another version"
                  : ""),
          ...(same || due
            ? []
            : p.mine && q && gives(q)
              ? [put(q)]
              : [act(q ? "Take this one" : "Get it", () => fetchPack(p), "Get " + p.name)]),
          ...(p.mine
            ? [
                act(
                  "Take it away",
                  async () => {
                    await ask(at, "packs/" + p.id, "DELETE");
                    await sync();
                  },
                  "Take away: " + p.name,
                ),
              ]
            : []),
        );
      }),
      ...own
        .filter(q => gives(q) && !now.packs.some(p => p.id === q.pack.id))
        .map(q => row(q.pack.name, "Only you have it", put(q))),
    ];
  };
  const parts = () => {
    const { el } = H,
      oops = trouble ? [el("div", "oops", trouble)] : [];
    if (!at) {
      const i = el("input", ""),
        l = el("label", "", "Its link");
      i.id = l.htmlFor = "constellation";
      i.autocomplete = "off";
      i.spellcheck = false;
      return [
        el("h3", "", "A constellation"),
        el(
          "p",
          "dim",
          "A place that keeps one chart and packs for friends, also while nobody is there. Whoever hosts it has its link. Whoever joins gives it a copy of their home island, and sails with its fleet" +
            (FLEET.fleet ? " in place of " + FLEET.fleet.name : "") +
            ".",
        ),
        ...oops,
        el("div", "set", l, i),
        el(
          "div",
          "row",
          act("Join it", () => join(i.value)),
        ),
      ];
    }
    const L = [
      el("h3", "", "Your constellation: " + now.name),
      el(
        "p",
        "dim",
        "Everybody in it finds everybody's home on the same number. While your door is open, all of them can see that and come over.",
      ),
      ...oops,
      ...now.doors.map(d =>
        el(
          "div",
          "pair",
          el("b", "", d.who + "'s door is open"),
          act("Visit", () => TOGETHER.visit(d.door), "Visit " + d.who),
        ),
      ),
    ];
    const packs = packRows();
    if (packs.length) L.push(el("h3", "", "Packs in " + now.name), ...packs);
    const out = el("button", "", "Leave it");
    out.onclick = () => {
      if (out.dataset.sure) {
        leave();
        draw(true);
      } else {
        out.dataset.sure = 1;
        out.textContent = "Sure? You need its link to come back";
      }
    };
    L.push(el("div", "row", out));
    return L;
  };
  // (what somebody is typing in, or has just reached for, isn't pulled away: only when there is something else to say)
  const draw = force => {
    if (!box || !box.isConnected) return;
    const s = JSON.stringify([at && [now.name, now.doors, now.packs], trouble, PACKS.list.map(q => q.sum)]);
    if (!force && s === drawn) return;
    const on = box.contains(document.activeElement) ? document.activeElement : null,
      is = b => b.getAttribute("aria-label") || b.textContent;
    if (!force && on && (on.tagName === "INPUT" || on.dataset.sure)) return;
    drawn = s;
    box.replaceChildren(...parts());
    // (whoever goes by keys or by a controller stays where they were)
    if (on) [...box.querySelectorAll("button")].find(b => is(b) === is(on))?.focus();
  };
  const page = p => {
    box = H.el("div", "");
    p.append(box);
    draw(true);
  };
  return {
    join,
    leave,
    sync,
    page,
    // (what its fleet goes by, "" if I am in none)
    get id() {
      return at && now ? now.id : "";
    },
    get name() {
      return at ? now.name : "";
    },
    get doors() {
      return at ? now.doors : [];
    },
    start: h => {
      H = h;
      let q = null;
      try {
        q = JSON.parse(localStorage.getItem(SLOTS.at(KEPT)) || "null");
        const f = FLEET.fleet;
        // (whoever has gone over to another fleet since has left it)
        if (!q || !f || f.id !== q.id) return;
        at = read(q.url + "/#constellation=" + q.secret);
        now = { id: q.id, name: TOGETHER.clean(q.name, 24) || f.name, doors: [], packs: [] };
      } catch (e) {
        at = now = null;
      }
    },
    tick: () => {
      // (whenever a visit is over FLEET has forgotten who sails with whom, and is told once more)
      if (TOGETHER.role !== role) {
        role = TOGETHER.role;
        have = "";
      }
      if (!at || busy || Date.now() < next || document.hidden || H.visiting()) return;
      const f = FLEET.fleet;
      if (!f || f.id !== now.id) {
        // (left by way of the fleet)
        forget();
        keep();
        draw(true);
        return;
      }
      sync();
    },
  };
})();
