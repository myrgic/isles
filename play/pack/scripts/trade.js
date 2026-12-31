// Swapping critters with a friend who is over, one for one: each puts one down, both see both, and nothing changes hands before both have agreed to just these two. friends.js offers it; isles.js calls start, tick, asked, page; together.js brings what the other page says to `heard`. For a script: TRADE.ask(id), .asked(), .put(critter), .agree(), .stop(), .state.
// Nobody is lost and nobody is there twice, whenever the line goes. Whoever asked for the trade is `first`, and has the word on it:
//   1. first writes down that there is to be a swap (S.trades.said[deal] = "open") and says "hold".
//   2. second takes their critter out of their bag, puts it by (S.trades.held[deal]), saves that, and says "held".
//   3. first gives and takes in one save, writes "done", and says so. This one save is the moment at which it has happened.
//   4. second takes what they were to get, forgets what was put by, saves, and says "thanks"; and first may forget it as well.
// If the line goes, or a page is shut, at 1 or 2, second doesn't know whether 3 came about, and mustn't guess: the critter stays put by, and `held` is said again and again to whoever is over, till first says which it was. First, when it is no longer in the middle of that very swap, says "not", and never does it afterwards.
// Others may be over too, and hear `held`. So "hold" brings three words made by chance, for "done", "not" and "thanks", and each of these counts only with its own word. First gives away the one that is true and never the other: whoever passes it on can say nothing but the truth. Author: Cog.
"use strict";
const TRADE = (() => {
  const WAITS = 40,
    SLOW = 20,
    AGAIN = 4,
    // (what they have just put down is to be looked at before it can be agreed to)
    CALM = 0.8,
    // what is written down in the bag of who was met and had
    BOOKS = ["seen", "got", "gold", "dex", "log"];
  let H = null,
    T = 0,
    againT = 1,
    came = 0,
    // the one that is going on: {id, name, first, is: "asking" | "open" | "swapping", mine, theirs, n, m: how often each has put something down or taken it up, ok: I agree, theirOk: [their n, my n] they agreed to, deal, note, got}
    live = null,
    asked = null; // {id, name, till}
  const has = (o, k) => Object.hasOwn(o, k),
    obj = v => !!v && typeof v === "object" && !Array.isArray(v),
    whole = v => Number.isInteger(v) && v >= 0 && v < 1e6,
    ID = /^[0-9a-f]{32}$/,
    newDeal = () => [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, "0")).join(""),
    bag = () => BUGS.mine(),
    nm = m => (has(CRITTERS.KINDS, m.k) ? BUGS.book.nm(m) : "A critter from a pack"),
    tell = (id, a, q) => H.tell(id, Object.assign({ t: "trade", a }, q)),
    copy = v => JSON.parse(JSON.stringify(v));

  const words = w => Array.isArray(w) && w.length === 3 && w.every(t => typeof t === "string" && ID.test(t));

  // ---- what is kept beside the bag (out of a save it may be anything)
  let known = null;
  const store = () => {
    const S = H.S;
    if (S.trades !== known || !known) {
      const q = obj(S.trades) ? S.trades : {},
        of = (o, f) => Object.fromEntries(Object.entries(obj(o) ? o : {}).filter(([k, v]) => ID.test(k) && f(v)));
      known = S.trades = {
        held: of(q.held, v => obj(v) && obj(v.c) && obj(v.got) && typeof v.c.k === "string" && words(v.w)),
        said: of(q.said, v => obj(v) && (v.is === "open" || v.is === "done") && words(v.w)),
      };
    }
    return known;
  };
  const holds = () => Object.values(store().held),
    place = m => {
      for (const l of ["team", "box"]) {
        const i = bag()[l].indexOf(m);
        if (i >= 0) return [l, i];
      }
      return null;
    },
    // where it was, or as near to that as there is room
    lay = (m, at) => {
      const S = bag(),
        [l, i] = Array.isArray(at) && whole(at[1]) ? at : ["box", 0];
      // (its pack may have gone, or changed, meanwhile: aside, till it is there again)
      if (!CRITTERS.sound(m)) (S.aside || (S.aside = [])).push(m);
      else if (l === "team" && S.team.length < BUGS.book.TEAM) S.team.splice(Math.min(i, S.team.length), 0, m);
      else S.box.splice(l === "box" ? Math.min(i, S.box.length) : 0, 0, m);
    },
    // the bag as it is now, to go back to when it can't be saved
    before = () => {
      const S = bag(),
        L = ["team", "box", "aside"].map(k => [k, S[k] && S[k].slice()]),
        was = copy(BOOKS.map(k => S[k] || null));
      return () => {
        for (const [k, l] of L)
          if (l) S[k].splice(0, S[k].length, ...l);
          else delete S[k];
        BOOKS.forEach((k, i) => {
          if (was[i]) S[k] = was[i];
          else delete S[k];
        });
      };
    },
    // that very one is mine already, or was until a moment ago
    mine = id => [...CRITTERS.all(bag()), ...(bag().aside || []), ...holds().map(h => h.c)].some(m => m && m.id === id),
    // why one can't be given away
    cant = m =>
      CARE.away(m)
        ? "Out on a trip"
        : bag().team.length === 1 && bag().team[0] === m
          ? "The only one with you"
          : CRITTERS.sound(m)
            ? ""
            : "Won't leave";

  // ---- the two of them at it
  // (drawn anew while somebody is at it: what they were on, and how far down, stays)
  const draw = () => {
    if (H.at() !== "trade") return;
    const p = document.getElementById("page"),
      on = [...p.querySelectorAll("button")].indexOf(document.activeElement),
      top = p.scrollTop;
    H.show("trade");
    p.scrollTop = top;
    const e = p.querySelectorAll("button")[on];
    if (e) (e.disabled ? p : e).focus({ preventScroll: true });
  };
  const over = why => {
    const l = live;
    live = null;
    if (l && H.at() === "trade") H.show("friend", { id: l.id, note: why });
    else if (l && why) H.toast(why, "No swap");
  };
  const begin = (id, name, first, is) => {
    live = {
      id,
      name,
      first,
      is,
      till: T + WAITS + 5,
      calm: 0,
      mine: null,
      theirs: null,
      n: 0,
      m: 0,
      ok: false,
      theirOk: null,
    };
    live.note = "";
    H.show("trade");
  };
  const both = () =>
    live.ok && live.mine && live.theirs && live.theirOk && live.theirOk[0] === live.m && live.theirOk[1] === live.n;
  // whatever changes on the table, nobody has agreed to it yet
  const put = m => {
    if (!live || live.is !== "open" || (m && (cant(m) || !place(m)))) return false;
    live.mine = m || null;
    live.n++;
    live.ok = false;
    live.theirOk = null;
    live.note = "";
    const c = m ? CRITTERS.sound(m) : null;
    // (this is what they see, and what I agree to give: it must still be just that when it goes)
    live.as = JSON.stringify(c);
    tell(live.id, "put", { n: live.n, c });
    draw();
    return true;
  };
  const agree = () => {
    if (!live || live.is !== "open" || !live.mine || !live.theirs || live.ok || T < live.calm) return false;
    if (!still()) {
      const m = live.mine;
      if (!put(m)) put(null);
      return false;
    }
    live.ok = true;
    tell(live.id, "ok", { n: live.n, m: live.m });
    hold();
    draw();
    return true;
  };
  const still = () =>
    live.mine &&
    place(live.mine) &&
    !cant(live.mine) &&
    JSON.stringify(CRITTERS.sound(live.mine)) === live.as &&
    live.theirs &&
    CRITTERS.sound(live.theirs) &&
    !mine(live.theirs.id);
  const back = note => {
    live.is = "open";
    live.deal = null;
    live.ok = false;
    live.theirOk = null;
    live.note = note || "";
    draw();
  };
  // 1. first: both have said yes to the same two
  const hold = () => {
    if (!live.first || !both()) return;
    const q = store(),
      d = newDeal(),
      w = [newDeal(), newDeal(), newDeal()],
      ok = still();
    if (ok) {
      q.said[d] = { is: "open", w };
      if (H.keep()) {
        // (this is what I agreed to have, whatever they put down from now on)
        live.has = copy(live.theirs);
        live.is = "swapping";
        live.till = T + SLOW;
        live.deal = d;
        tell(live.id, "hold", { d, w, n: live.n, m: live.m });
        return;
      }
      delete q.said[d];
    }
    tell(live.id, "off", {});
    back(ok ? UNKEPT : "Something has changed. Look once more, both of you.");
  };
  const UNKEPT = "That didn't work: your isles can't be kept in this browser just now. Both have what they had.";
  // 2. second: out of the bag with it, and only when that is saved is it said
  const held = m => {
    const q = store();
    if (
      live &&
      live.is === "open" &&
      !live.first &&
      live.ok &&
      words(m.w) &&
      m.n === live.m &&
      m.m === live.n &&
      still()
    ) {
      const at = place(live.mine),
        c = live.mine;
      bag()[at[0]].splice(at[1], 1);
      q.held[m.d] = { c, at, w: m.w, got: copy(live.theirs), who: live.name, on: Date.now() };
      if (H.keep()) {
        live.is = "swapping";
        live.till = T + SLOW;
        live.deal = m.d;
        tell(live.id, "held", { d: m.d });
        BAG.changed();
        draw();
        return;
      }
      delete q.held[m.d];
      lay(c, at);
      back(UNKEPT);
    }
    tell(live.id, "off", { d: m.d });
  };
  // one goes and one comes, for the dex and the critters' log. (Told to all the world only once it is saved: `done`)
  const noted = (gave, got, who) =>
    [DEX.note("gave", gave, { of: who, later: true }), DEX.note("got", got, { of: who, later: true })].filter(Boolean);
  const done = (d, gave, got, who, L) => {
    L.forEach(DEX.tell);
    H.log("Swapped " + nm(gave) + " for " + nm(got) + ", with " + who + ".");
    if (live && live.deal === d) {
      live.theirs = live.mine = null;
      live.n++;
      live.got = got;
      back(nm(got) + " is yours now.");
      tell(live.id, "put", { n: live.n, c: null });
    }
    if (!live || live.got !== got || H.at() !== "trade")
      H.toast(nm(got) + " is yours now, and " + nm(gave) + " is with " + who + ".", "The swap came about");
    H.glad();
    draw();
  };
  // 3. first: the one save that makes it so
  const commit = (id, d) => {
    const q = store(),
      S = bag(),
      s = has(q.said, d) && q.said[d];
    if (!s) return; // (another's, and theirs to answer)
    if (s.is === "done") return tell(id, "done", { d, w: s.w[0] });
    if (live && live.first && live.deal === d) {
      if (live.id !== id) return; // (it isn't settled yet, and nobody else's)
      const got = still() && CRITTERS.receive(S, live.has, "trade", live.name, Date.now());
      if (got) {
        const gave = live.mine,
          [l, i] = place(gave),
          undo = before();
        S[l][i] = got;
        const L = noted(gave, got, live.name);
        s.is = "done";
        if (H.keep()) {
          tell(id, "done", { d, w: s.w[0] });
          done(d, gave, got, live.name, L);
          BAG.changed();
          return;
        }
        undo();
        s.is = "open";
      }
      back(got ? UNKEPT : "That didn't work, and both have what they had.");
    }
    tell(id, "not", { d, w: s.w[1] });
  };
  // 4. second hears which it was
  const settled = (id, d, came, w) => {
    const q = store(),
      h = has(q.held, d) && q.held[d];
    if (h && w === h.w[came ? 0 : 1]) {
      const undo = before();
      let got = null,
        L = [];
      if (came) {
        // (its kind has to be here: till then it is asked for again)
        if (!CRITTERS.sound(h.got)) return;
        got =
          CRITTERS.receive(bag(), h.got, "trade", h.who, Date.now()) ||
          CRITTERS.receive(bag(), Object.assign({}, h.got, { id: CRITTERS.newId() }), "trade", h.who, Date.now());
        lay(got, h.at);
        L = noted(h.c, got, h.who);
      } else lay(h.c, h.at);
      delete q.held[d];
      if (!H.keep()) {
        // (not saved: it stays put by, and is asked for again)
        undo();
        q.held[d] = h;
        return;
      }
      tell(id, "thanks", { d, w: h.w[2] });
      if (came) done(d, h.c, got, h.who, L);
      else if (live && live.deal === d) back("That didn't work, and both have what they had.");
      else H.toast("The swap with " + h.who + " didn't come about.", nm(h.c) + " is back");
      BAG.changed();
    }
  };

  // ---- what comes from the other page
  const heard = (id, m) => {
    if (!m || typeof m !== "object") return;
    const p = H.people().find(p => p.id === id),
      with1 = live && live.id === id,
      d = typeof m.d === "string" && ID.test(m.d) ? m.d : null;
    if (m.a === "held" && d) commit(id, d);
    else if ((m.a === "done" || m.a === "not") && d) settled(id, d, m.a === "done", m.w);
    else if (m.a === "thanks" && d) {
      const q = store().said;
      if (has(q, d) && m.w === q[d].w[2] && !(live && live.deal === d)) {
        delete q[d];
        H.keep();
      }
    } else if (m.a === "ask" && p) {
      // (both asked at once: whoever has the smaller number is first, and it is a yes on both sides)
      if (with1 && live.is === "asking") {
        live.first = H.me() < id;
        live.is = "open";
        draw();
      } else if (live || H.busy()) tell(id, "no", { why: "busy" });
      else if (!bag().team.length) tell(id, "no", { why: "none" });
      else {
        asked = { id, name: p.name, till: T + WAITS };
        H.toast("One of theirs for one of yours.", p.name + " wants to swap critters");
        H.chime();
      }
    } else if (m.a === "bye") {
      if (asked && asked.id === id) asked = null;
      if (with1 && live.is !== "swapping") over(live.name + " has got up from it.");
    } else if (m.a === "hold" && d && !with1) tell(id, "off", { d, gone: 1 });
    else if (!with1) return;
    else if (m.a === "no" && live.is === "asking")
      over(
        live.name +
          (m.why === "none"
            ? " has no critters yet."
            : m.why === "late"
              ? " didn't answer."
              : m.why === "not"
                ? " would rather not just now."
                : " is in the middle of something."),
      );
    else if (m.a === "yes" && live.is === "asking") {
      live.is = "open";
      draw();
    } else if (m.a === "put" && whole(m.n) && live.is !== "asking") {
      // (it may have been on its way while I said "hold": then "off" comes right behind it)
      live.m = m.n;
      live.ok = false;
      live.theirOk = null;
      live.theirs = null;
      if (m.c) live.note = "";
      live.calm = T + CALM;
      const c = m.c ? CRITTERS.sound(m.c) : null;
      if (c && !mine(c.id)) live.theirs = c;
      else if (m.c) {
        live.note = live.name + " put down one that isn't known here.";
        tell(id, "cant", { n: m.n });
      }
      draw();
    } else if (m.a === "cant" && m.n === live.n && live.is === "open" && live.mine) {
      const t = nm(live.mine);
      put(null);
      live.note = t + " can't go there: " + live.name + " doesn't have the pack it comes from.";
      draw();
    } else if (m.a === "ok" && whole(m.n) && whole(m.m) && live.is === "open") {
      live.theirOk = [m.n, m.m];
      hold();
      draw();
    } else if (m.a === "hold" && d) held(Object.assign({}, m, { d }));
    else if (m.a === "off") {
      if (d && live.deal !== d) return;
      if (d) delete store().said[d];
      if (live.is === "swapping" && !live.first) return;
      if (m.gone) over(live.name + " has got up from it.");
      else back("Not yet: look once more, both of you.");
    }
  };

  // ---- beginning and ending
  const ask = id => {
    const p = H.people().find(p => p.id === id);
    if (!p || live) return;
    if (asked && asked.id === id) return yes();
    begin(id, p.name, true, "asking");
    tell(id, "ask", {});
  };
  const yes = () => {
    const q = asked;
    if (!q || live) return;
    asked = null;
    begin(q.id, q.name, false, "open");
    tell(q.id, "yes", {});
  };
  const no = () => {
    if (asked) tell(asked.id, "no", { why: "not" });
    asked = null;
  };
  // (in the middle of a swap there is no getting up: it is over in a moment, one way or the other)
  const stop = () => {
    if (!live || live.is === "swapping") return false;
    tell(live.id, "bye", {});
    live = null;
    return true;
  };

  // ---- the page
  // one that needs a pack that is here for the visit only. At home a critter waits out of sight (S.bugs.aside) till the pack of its kind is there; a move whose pack is missing is forgotten (CRITTERS.heal). In words; "" if all of it can stay
  const passing = m => {
    const gone = q => q.pack && !PACKS.on().some(o => o.pack.id === q.pack),
      kind = CRITTERS.KINDS[m.k],
      moves = m.m.map(v => CRITTERS.MOVES[v]).filter(gone);
    if (!gone(kind) && !moves.length) return "";
    const id = gone(kind) ? kind.pack : moves[0].pack,
      own = PACKS.list.find(q => q.pack.id === id),
      name = own ? own.pack.name : LEND.called(id) || id;
    // (a move goes with the line itself, before anybody could turn the pack on: no advice helps there)
    if (!gone(kind))
      return (
        nm(m) +
        " knows " +
        moves.map(q => q.name).join(" and ") +
        " from the pack " +
        name +
        ", which isn't on at your isles. At home it forgets that, for good."
      );
    return (
      nm(m) +
      " needs the pack " +
      name +
      ", which isn't on at your isles. At home it waits out of sight till that pack is there. " +
      (own ? "Turn it on there, under Settings, Packs." : "To take the pack along, press Keep it under Connect.")
    );
  };
  const page = p => {
    const { el } = H,
      b = (t, f, c = "") => {
        const e = el("button", c, t);
        e.onclick = f;
        return e;
      };
    if (!live) {
      p.append(el("p", "", "Nobody is here to swap with."));
      return;
    }
    const l = live,
      what = m => [
        H.face(BUGS.skin(m), 96),
        el("b", m.s ? "shiny" : "", nm(m)),
        BUGS.book.nature(CRITTERS.KINDS[m.k].t),
        el("span", "", " Level " + m.lv),
      ],
      slot = (title, m, none, ok) =>
        el(
          "div",
          "lies" + (ok ? " yes" : ""),
          el("h3", "", title),
          m
            ? el(
                "div",
                "it",
                ...what(m),
                el("small", "", m.m.map(v => CRITTERS.MOVES[v].name).join(" · ")),
                ...(m.name ? [el("small", "", CRITTERS.KINDS[m.k].name + ", called " + m.name)] : []),
              )
            : el("div", "it slot", none),
        ),
      word = el(
        "p",
        "answer",
        l.note ||
          (l.is === "asking"
            ? "Asking " + l.name + "…"
            : l.is === "swapping"
              ? "They change hands…"
              : l.ok
                ? "Waiting for " + l.name + "."
                : l.theirOk && l.mine && l.theirs
                  ? l.name + " agrees. It's up to you."
                  : l.mine && l.theirs
                    ? "Look at both. It is done when both of you have agreed."
                    : "Each of you puts one down."),
      );
    word.role = "status";
    if (l.is === "asking") {
      p.append(
        word,
        el(
          "div",
          "row",
          b("Never mind", () => (stop(), H.show("friend", { id: l.id }))),
        ),
      );
      return;
    }
    const go = b("Swap them", agree, "go");
    go.id = "swapgo";
    go.disabled = l.is !== "open" || !l.mine || !l.theirs || l.ok || T < l.calm;
    const none = b("Leave it", () => (stop(), H.show("friend", { id: l.id })));
    none.disabled = l.is === "swapping";
    p.append(
      el(
        "div",
        "swapping",
        slot("You give", l.mine, "Pick one of yours", l.ok),
        slot(l.name + " gives", l.theirs, l.name + " is choosing", !!l.theirOk),
      ),
      ...(l.theirs && passing(l.theirs) ? [el("p", "lent", passing(l.theirs))] : []),
      word,
      el("div", "row", go, none),
      el("h3", "", "Yours"),
      el(
        "div",
        "grid",
        ...CRITTERS.all(bag()).map(m => {
          const why = cant(m),
            e = el("button", "it", ...what(m), ...(why ? [el("small", "", why)] : []));
          e.disabled = !!why || l.is !== "open";
          e.setAttribute("aria-pressed", String(l.mine === m));
          e.onclick = () => put(l.mine === m ? null : m);
          return e;
        }),
      ),
    );
  };
  return {
    start: h => {
      H = h;
      store();
    },
    tick: dt => {
      T += dt;
      const P = H.people(),
        here = id => P.some(p => p.id === id);
      if (asked && (T > asked.till || !here(asked.id))) {
        if (here(asked.id)) tell(asked.id, "no", { why: "late" });
        asked = null;
      }
      // (the book was shut, or turned to another page)
      if (live && live.is !== "swapping" && H.at() !== "trade") stop();
      if (live && live.calm && T >= live.calm) {
        live.calm = 0;
        draw();
      }
      if (live && (!here(live.id) || (live.is === "swapping" && T > live.till))) {
        const h = live.is === "swapping" && !live.first && store().held[live.deal];
        over(
          h
            ? "The line went just then. " +
                nm(h.c) +
                " is safe, and it is settled when you and " +
                live.name +
                " next meet."
            : "The line to " + live.name + " went. Everybody has what they had.",
        );
      } else if (live && live.is === "asking" && T > live.till) {
        tell(live.id, "bye", {});
        over(live.name + " didn't answer.");
      }
      // (somebody has just come over: they may be who it waits for)
      if (P.length > came) againT = Math.min(againT, 0.3);
      came = P.length;
      if ((againT -= dt) < 0) {
        againT = AGAIN;
        for (const d of P.length ? Object.keys(store().held) : [])
          for (const p of P) if (!live || live.deal !== d || live.id === p.id) tell(p.id, "held", { d });
      }
    },
    heard,
    ask,
    passing,
    // somebody waits for an answer
    asked: () => (asked ? ["Swap with " + asked.name, yes] : null),
    yes,
    no,
    put,
    agree,
    stop,
    page,
    get state() {
      return live;
    },
    // whatever lies between me and somebody, in words, for the bag
    words: () =>
      holds().map(
        h =>
          nm(h.c) +
          " lies between you and " +
          (typeof h.who === "string" ? h.who : "a friend") +
          ", where the line went in the middle of a swap. When you two next meet, you have it back, or " +
          nm(h.got) +
          " in its place.",
      ),
  };
})();
