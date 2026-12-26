// The islands of friends on my own chart. Whoever comes over brings the island that is their home along, and it is given a number in the sea of whoever they visit, land and what is put out on it, to sail to; and they take the host's home with them for theirs. It stays when they have gone, as they left it, until they come again. isles.js calls start, lay and page; together.js calls mine and take; made.js asks for `out`. Author: Cog.
// It is data and never code, and all of it comes in through `clean`, from a save as from a friend's page. S.chart = {key, share, L: [{isle: as in made.js, put: [[what, x, z, how large, turn]] from the middle of it, who: whose, key: theirs, t: when it came, out: 1 in my sea, 0 put away}]}
// An island is only changed by whoever brought it: they send a key of their own along, that goes no farther than to those they have met.
// A fleet is friends who share one chart: every home island in it lies on the same number for all of them. S.chart.fleet = {id, name}. Whenever two of a fleet meet, the visitor hands over what the host hasn't got, the host hands over the rest, and the visitor takes the host's numbers. So nobody has to be there all the time, and there is no server that keeps it. An island of the fleet has f: its id, and one that came by way of somebody else has no key till its owner is met.
"use strict";
const FLEET = (() => {
  // kept: how many friends' islands the chart has room for; out: how many of them can lie in the sea at once, on a phone and elsewhere; put: things on one
  const PHONE = matchMedia("(pointer:coarse)").matches,
    MOST = { kept: 24, out: PHONE ? 5 : 8, laid: 8, put: 24 };
  let H = null,
    unkept = false,
    kept = 0,
    rest = 0, // (and not before then)
    due = false; // (the sea is to be laid out anew, as soon as nobody is in the middle of something)
  const num = (v, lo, hi) => typeof v === "number" && v >= lo && v <= hi,
    KEY = /^[0-9a-z]{16}$/,
    fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), v => (v % 36).toString(36)).join("");
  const cleanPut = (L, r) =>
    (Array.isArray(L) ? L.slice(0, MOST.put) : []).filter(
      p =>
        Array.isArray(p) &&
        p.length === 5 &&
        WORDS.things.some(t => t.id === p[0]) &&
        num(p[1], -90, 90) &&
        num(p[2], -90, 90) &&
        Math.hypot(p[1], p[2]) < r + 24 &&
        num(p[3], 0.1, 4) &&
        num(p[4], -1e4, 1e4),
    );
  const cleanFleet = q => {
    const name = q && typeof q === "object" && KEY.test(q.id) && TOGETHER.clean(q.name, 24);
    return name ? { id: q.id, name } : null;
  };
  // one of them as it is kept, or null
  const clean = q => {
    if (!q || typeof q !== "object" || !(q.key === "" || KEY.test(q.key))) return null;
    const isle = MADE.cleanIsle(Object.assign({ x: 0, z: 0 }, q.isle));
    if (!isle) return null;
    return {
      isle,
      put: cleanPut(q.put, isle.r),
      who: TOGETHER.clean(q.who, 16) || "A friend",
      key: q.key,
      ...(KEY.test(q.f) ? { f: q.f } : null),
      t: num(q.t, 0, 1e14) ? q.t : 0,
      out: q.out ? 1 : 0,
    };
  };
  const chart = () => H.S.chart,
    // (the id of my fleet, or nothing)
    ours = () => (chart().fleet ? chart().fleet.id : ""),
    list = () => (H && chart() ? chart().L : []),
    of = id => list().find(e => e.isle.id === id) || null;
  const load = h => {
    H = Object.create(h);
    const q = (H.S.chart && typeof H.S.chart === "object" && H.S.chart) || {},
      seen = new Set((H.S.made ? H.S.made.isles : []).map(i => i.id));
    H.S.chart = {
      key: KEY.test(q.key) ? q.key : fresh(),
      share: q.share === 0 ? 0 : 1,
      fleet: cleanFleet(q.fleet),
      L: (Array.isArray(q.L) ? q.L.slice(0, MOST.kept) : [])
        .map(clean)
        .filter(e => e && !seen.has(e.isle.id) && seen.add(e.isle.id)),
    };
    let n = 0;
    for (const e of list()) if (e.out && ++n > MOST.out) e.out = 0;
  };
  // those that lie in my sea; and the numbers of those that are put away, which stay theirs
  const out = () =>
      list()
        .filter(e => e.out)
        .map(e => e.isle),
    taken = () =>
      new Set(
        list()
          .filter(e => !e.out && e.isle.n)
          .map(e => e.isle.n),
      );

  // ---- what goes to a friend: the island that is home, or the first one I raised, and what stands on it. Null if there is none, or it isn't to go
  const mine = () => {
    const L = H.S.made.isles,
      isle = L.find(i => i.id === H.S.home) || L[0];
    if (!isle || !chart().share) return null;
    const put = H.S.put
      .filter(p => Math.hypot(p[1] - isle.x, p[2] - isle.z) < isle.r + 20)
      .map(([n, x, z, k, yaw]) => [n, +(x - isle.x).toFixed(1), +(z - isle.z).toFixed(1), k, yaw]);
    return { t: "home", key: chart().key, f: ours() || undefined, isle, put: cleanPut(put, isle.r) };
  };
  // ---- and what comes from one. from: something that stays the same while they are over: one island each. True if it is on my chart now
  const came = new WeakMap();
  const take = (m, who, from) => {
    const e = clean({ isle: m.isle, put: m.put, key: m.key, f: m.f, who, t: Date.now(), out: 1 }),
      was = came.get(from);
    if (!e || !e.key || (was && was !== e.isle.id)) return false;
    const { id } = e.isle,
      old = of(id);
    // (somebody else's by its key, or my own come back to me)
    if (H.S.made.isles.some(i => i.id === id) || (old && old.key && old.key !== e.key)) return false;
    came.set(from, id);
    return file(e, old);
  };
  // written down: on the number it has here already, or the one it has with the rest of the fleet, or the next that is free
  const file = (e, old) => {
    const { who } = e;
    if (!old && list().length >= MOST.kept) {
      H.toast("Your chart has room for " + MOST.kept + " friends' islands. Take one off under Create, Islands.");
      return false;
    }
    // (it keeps the number it has here, and lies where that is)
    const k =
      old && old.isle.n && MADE.room(e.isle, old.isle)
        ? old.isle.n
        : MADE.numberFor(e.isle, e.f && e.f === ours() ? e.isle.n : 0);
    if (!k) return false;
    Object.assign(e.isle, CHART.at(k), { n: k });
    if (old) {
      e.out = old.out;
      const same = JSON.stringify([old.isle, old.put]) === JSON.stringify([e.isle, e.put]);
      if (!e.f) delete old.f;
      Object.assign(old, e);
      if (same) return (unkept = true);
    } else {
      chart().L.push(e);
      // (as many as the sea will hold: the one that came longest ago makes room)
      const L = list().filter(q => q.out);
      if (L.length > MOST.out) L.sort((a, b) => a.t - b.t)[0].out = 0;
    }
    // (a change is written down in a moment, with whatever comes after it)
    if (old) unkept = true;
    else H.keep();
    due = due || !!e.out;
    if (!old && e.out)
      H.toast(
        H.visiting()
          ? "It is on your chart at home, as place " + k + "."
          : "Place " + k + " on the chart. Sail over, or take the ferry on the map.",
        who + "'s island: " + e.isle.name,
      );
    return true;
  };

  // ---- a fleet
  const offers = new Map(); // (from: {id, name, who}: the fleets of those who are here)
  const ofFleet = () => list().filter(e => e.f && e.f === ours()),
    say = e => ({ t: "berth", f: ours(), isle: e.isle, put: e.put, who: e.who, at: e.t }),
    header = () => Object.assign({ t: "fleet" }, chart().fleet || { id: "", name: "" });
  // what a visitor says on coming in, and again when they join: their home, their fleet, and what they have of it if it is the host's too
  const hello = host => {
      const q = mine(),
        o = offers.get(host);
      return [header(), ...(q ? [q] : []), ...(o && o.id === ours() ? ofFleet().map(say) : [])];
    },
    // and a host, twice a second, to each: whatever is new. The numbers come last, when all that they are of is there
    told = new WeakMap(),
    news = to => {
      const L = [],
        k = told.get(to) || told.set(to, new Map()).get(to),
        o = offers.get(to),
        put = (id, m) => {
          const s = JSON.stringify(m);
          if (k.get(id) !== s) L.push(m);
          k.set(id, s);
        };
      put("fleet", header());
      if (!ours() || !o || o.id !== ours()) return L;
      const all = ofFleet(),
        home = mine();
      for (const e of all) if (came.get(to) !== e.isle.id) put(e.isle.id, say(e));
      put("berths", {
        t: "berths",
        f: ours(),
        n: Object.fromEntries(
          [...all.map(e => e.isle), ...(home ? [home.isle] : [])].filter(i => i.n).map(i => [i.id, i.n]),
        ),
      });
      return L;
    };
  // what they say. True: it was about fleets. host: it comes from the host of mine
  const heard = (m, who, from, host) => {
    if (m.t === "fleet") {
      const f = cleanFleet(m),
        was = offers.get(from);
      if (f) offers.set(from, Object.assign(f, { who }));
      else offers.delete(from);
      if (host && f && f.id === ours() && !(was && was.id === f.id)) for (const q of hello(from).slice(1)) from.send(q);
      H.news();
      return true;
    }
    if (m.t !== "berth" && m.t !== "berths") return false;
    const o = offers.get(from);
    if (!ours() || m.f !== ours() || !o || o.id !== ours()) return true;
    if (m.t === "berth") {
      const e = clean({ isle: m.isle, put: m.put, key: "", f: m.f, who: m.who, t: m.at, out: 1 }),
        old = e && of(e.isle.id);
      // (mine I know best, whoever has shown me theirs is believed and nobody else, and what I have may be newer)
      if (e && old && old.key && e.t > old.t) old.f = m.f;
      if (!e || H.S.made.isles.some(i => i.id === e.isle.id) || (old && (old.key || old.t >= e.t))) return true;
      if (!old && list().length >= MOST.kept) return true;
      e.t = Math.min(e.t, Date.now());
      file(e, old);
    } else if (host && m.n && typeof m.n === "object") {
      const n = Object.entries(m.n)
        .slice(0, MOST.kept + 1)
        .filter(([, n]) => CHART.good(n));
      if (new Set(n.map(q => q[1])).size === n.length) MADE.renumber(new Map(n));
      unkept = true;
    }
    return true;
  };
  const join = f => {
    chart().fleet = f ? { id: f.id, name: f.name } : null;
    if (!f) for (const e of list()) delete e.f;
    H.keep();
    // (a visitor tells the host at once. A host is asked for news twice a second)
    if (H.visiting()) H.tell(hello);
  };
  // on the page of friends, while some are here
  const fleetPage = p => {
    const { el } = H;
    for (const o of new Map([...offers.values()].map(o => [o.id, o])).values()) {
      if (o.id === ours()) p.append(el("p", "dim", "You and " + o.who + " sail with the same fleet, " + o.name + "."));
      else {
        const b = el("button", "", ours() ? "Join them, and leave " + chart().fleet.name : "Join them");
        b.onclick = () => (join(o), H.show("together"));
        p.append(
          el(
            "p",
            "",
            o.who +
              " sails with a fleet, " +
              o.name +
              ". In a fleet everybody has the same chart: the home of each of you lies on the same number for all.",
          ),
          el("div", "row", b),
        );
      }
    }
  };
  // under my islands: what fleet I am in, or a new one
  const mineFleet = () => {
    const { el } = H,
      act = (t, f, c = "") => {
        const b = el("button", c, t);
        b.onclick = f;
        return b;
      },
      f = chart().fleet;
    if (f) {
      const out = act("Leave it", () => {
        if (out.dataset.sure) {
          join(null);
          H.show("lands");
        } else {
          out.dataset.sure = 1;
          out.textContent = "Sure? Their islands stay on your chart";
        }
      });
      return [
        el("h3", "", "Your fleet: " + f.name),
        el(
          "p",
          "dim",
          "Friends join it under Friends, while you are together. Everybody's home then lies on the same number for all of you, and you get the islands of those you haven't met yet as well.",
        ),
        el("div", "row", out),
      ];
    }
    const name = el("input", ""),
      label = el("label", "", "Its name");
    name.id = label.htmlFor = "fleet-name";
    name.maxLength = 24;
    name.placeholder = "The Night Herons";
    name.autocomplete = "off";
    return [
      el("h3", "", "A fleet"),
      el("p", "dim", "Friends who share one chart: the home of each lies on the same number for all of them."),
      el("div", "set", label, name),
      el(
        "div",
        "row",
        act("Start a fleet", () => {
          join({ id: fresh(), name: TOGETHER.clean(name.value, 24) || name.placeholder });
          H.show("lands");
        }),
      ),
    ];
  };

  // ---- what stands on them, laid down; and the same as places in the sea, for those who are over
  const things = () =>
    list()
      .filter(e => e.out && B3_ISLES.L.some(i => i.made === e.isle || (i.made && i.id === e.isle.id)))
      .flatMap(({ isle, put }) =>
        put.map(([n, x, z, k, yaw]) => [n, +(x + isle.x).toFixed(1), +(z + isle.z).toFixed(1), k, yaw]),
      );
  // (those that lie in the sea now otherwise than on the chart)
  const coming = () => out().filter(q => !B3_ISLES.L.some(i => i.made === q));
  const lay = () => {
    due = false;
    const st = H.api.st;
    st.props = st.props.filter(p => p.fixed !== 3);
    for (const q of things()) {
      const p = H.api.place(...q);
      if (p) p.fixed = 3;
    }
  };

  // ---- the page: under my own, in Create, Islands
  const page = p => {
    const { el } = H,
      act = (t, f) => {
        const b = el("button", "", t);
        b.onclick = f;
        return b;
      },
      again = f => H.behind(() => (f(), H.keep(), MADE.again())),
      L = list(),
      n = L.filter(e => e.out).length;
    const tick = el("input", "");
    tick.type = "checkbox";
    tick.id = "share-home";
    tick.checked = !!chart().share;
    tick.onchange = () => {
      chart().share = tick.checked ? 1 : 0;
      H.keep();
    };
    const label = el(
      "label",
      "tick",
      tick,
      " Friends I play with get a copy of my home island for their sea, where whoever visits them sees it too. So do all who are in my fleet",
    );
    p.append(
      el("h3", "", "Friends' islands"),
      el(
        "p",
        "dim",
        L.length
          ? "As they were when you last met. " + n + " of " + L.length + " in your sea, " + MOST.out + " at the most."
          : "When a friend comes over, or you go to see one, the island that is their home comes to lie in your sea, for you to sail to.",
      ),
      ...L.map(e => {
        const row = el("div", "row");
        if (e.out) row.append(act("Go there", () => H.go(e.isle.id)));
        const b = act(e.out ? "Put away" : "Put in the sea", () => again(() => (e.out = e.out ? 0 : 1)));
        b.disabled = !e.out && n >= MOST.out;
        const off = act("Take off the chart", () => {
          if (off.dataset.sure) again(() => (chart().L = L.filter(q => q !== e)));
          else {
            off.dataset.sure = 1;
            off.textContent = "Sure? It comes back when you next meet";
          }
        });
        row.append(b, off);
        return el(
          "div",
          "pair",
          el(
            "div",
            "",
            el("b", "", e.isle.name),
            el("div", "dim", e.who + "'s" + (e.isle.n ? ", place " + e.isle.n : "")),
          ),
          row,
        );
      }),
      label,
      ...mineFleet(),
    );
  };
  return {
    MOST,
    load,
    // what isles.js adds to what made.js has given: visiting, behind
    start: h => {
      Object.assign(H, {
        visiting: h.visiting,
        behind: h.behind,
        calm: h.calm,
        news: h.news,
        tell: h.tell,
        under: h.under,
        toast: h.toast,
      });
      CHART.on((what, { isle, first }) => {
        const e = what === "landed" && first && !H.visiting() && of(isle.id);
        if (e) H.toast("Everything here is as " + e.who + " left it.", e.who + "'s island");
      });
    },
    tick: () => {
      if (unkept && Date.now() > kept) {
        unkept = false;
        kept = Date.now() + 5000;
        H.keep();
      }
      // (a friend who goes on changing theirs doesn't have mine laid out over and over, and no land comes up under a boat)
      if (!due || H.visiting() || Date.now() < rest || !H.calm() || H.under(coming())) return;
      due = false;
      rest = Date.now() + 2e4;
      MADE.again();
    },
    out,
    taken,
    of,
    // their maps, for the plotting table
    maps: () =>
      list()
        .filter(e => e.isle.map)
        .map(e => ({ name: e.isle.name + ", " + e.who + "'s", map: e.isle.map })),
    // whose island that place is on, "" if it is nobody's but mine
    whose: (x, z) => {
      const i = !H.visiting() && B3_ISLES.at(x, z, 1.8),
        e = i && of(i.id);
      return e ? e.who : "";
    },
    mine,
    take,
    hello,
    news,
    heard,
    join,
    fleetPage,
    // (nobody is here any more)
    alone: from => (from ? offers.delete(from) : offers.clear()),
    isles: () => list().map(e => e.isle),
    things,
    lay,
    page,
  };
})();
