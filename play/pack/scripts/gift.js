// Giving a critter away: one body offers one of its own to somebody beside it, who takes it or doesn't, and nothing is owed in return. The same act for whoever plays, for one who lives here and is played by an agent, and for friends who are over: only whose bag it comes out of, and into, differs (whoever plays: S.bugs; the others: keepers.js). An only critter stays, and so does the one that is with you alone.
//   GIFT.near(who, b)           to whom who could give one just now: [{key, name, page, who}]. who: "" whoever plays here, or one who lives here; b: its body
//   GIFT.give(who, b, key, m)   offers m. "" or why not
//   GIFT.answer(who, yes)       to what was offered to who
//   GIFT.tells(who, b), .act(who, b, words)   the same in words, for an agent (seat.js, bot.js). act gives null for what isn't about gifts
//   GIFT.asked()                an offer to whoever plays here, as a button; GIFT.page(p, what) the page in the book
// Nobody is lost and nobody is there twice, whenever the line goes, and no third one who is over can take or spoil it. d is the gift's own number, which others may hear. The words are secret, and each is said only once it is true:
//   1. giver says "offer", with the critter and two words: `it`, for it has left me, and `off`, for it won't come about. Whoever wants it writes all of that down (S.gifts.due[d]), saves, and says "yes" with a word of their own, `got`.
//   2. giver takes it out of the bag, puts it by (S.gifts.sent[d]), saves that, and says "it" with that word.
//   3. the other puts the critter they were shown into their bag, writes that they had it (S.gifts.had[d]) in the same save, and says "thanks" with `got`. Only then does the giver forget it.
// If the line goes in between, the giver says "gave" to whoever is over, the one who waits for that number says "here", and it goes on with 2. The critter itself is never sent again, so nobody gets it by asking. Between two on one page all of it happens in one go.
// friends.js and bag.js lead to it; isles.js calls start, tick, asked, page; together.js brings what the other page says to `heard`. Author: Chaz's side.
"use strict";
const GIFT = (() => {
  const WAITS = 60, // (how long an offer stands)
    AGAIN = 4,
    SHY = 30, // (so long after a no the same one isn't asked again)
    NEAR = 60,
    KEEPS = 100, // (how many past ones are remembered, so that a late word finds its answer)
    MOST = 60, // (as many as one who lives here has room for: keepers.js)
    ID = /^[0-9a-f]{32}$/;
  let H = null,
    T = 0,
    againT = 1,
    came = 0,
    said = "", // (how the last one went, for the page)
    pick = null; // (what is chosen on the page: {to, m})
  const offers = new Map(), // mine, by who gives: {d, who, to, m, as, till}
    asked = new Map(), // to somebody here, by who is asked: {d, page, name, m, till}
    shy = new Map(),
    spent = new Map(), // the word for "off" of offers that are over, by their numbers: somebody may only just have said yes
    calm = new Map(), // till when nobody here is asked again by the same: a page, or one who lives on this one
    ends = new Map(), // how it ended, in words, by who gave or was asked
    has = (o, k) => typeof k === "string" && Object.hasOwn(o, k),
    obj = v => !!v && typeof v === "object" && !Array.isArray(v),
    word = v => typeof v === "string" && ID.test(v),
    make = () => [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, "0")).join(""),
    plain = t => String(t).replace(/\s+/g, " ").slice(0, 200),
    nm = m => (has(CRITTERS.KINDS, m.k) ? DUEL.nm(m) : "A critter from a pack"),
    line = m => plain(nm(m) + (m.name ? ", " + CRITTERS.KINDS[m.k].name : "") + ", level " + m.lv + (m.s ? ", shiny" : "")), // prettier-ignore
    bag = who => (who ? KEEPERS.book(who) : BUGS.mine()),
    // (page: null for this one. `to` and `from` are together.js's own words in a message)
    tell = (page, a, q) => {
      const m = Object.assign({ t: "gift", a }, q);
      if (page === null) heard(null, m);
      else H.tell(page, m);
    },
    title = who => (who ? H.title(who) : H.me()),
    note = (who, t) => {
      t = plain(t); // (names come from other pages, and none of them may look like a line of its own)
      ends.set(who, t);
      if (who) H.nudge(who, t);
      else {
        said = t;
        if (H.at() === "gift") draw();
        else H.toast(t, "A gift");
      }
    };

  // ---- what is kept (out of a save it may be anything)
  let known = null;
  const store = () => {
    if (H.S.gifts !== known || !known) {
      const q = obj(H.S.gifts) ? H.S.gifts : {},
        who = v => typeof v.who === "string" && !(v.who in {}),
        of = (o, f) => Object.fromEntries(Object.entries(obj(o) ? o : {}).filter(([k, v]) => ID.test(k) && obj(v) && f(v))); // prettier-ignore
      known = H.S.gifts = {
        sent: of(q.sent, v => obj(v.c) && typeof v.c.k === "string" && word(v.it) && word(v.got) && who(v)),
        due: of(q.due, v => obj(v.c) && word(v.it) && word(v.off) && word(v.got) && who(v)),
        had: of(q.had, v => word(v.it) && word(v.got)),
      };
    }
    return known;
  };
  const trim = o => {
    for (const k of Object.keys(o).slice(0, -KEEPS)) delete o[k];
  };

  // ---- the bags
  const place = (who, m) => {
      for (const l of ["team", "box"]) {
        const i = bag(who)[l].indexOf(m);
        if (i >= 0) return [l, i];
      }
      return null;
    },
    // why one can't be given away
    cant = (who, m) => {
      const S = bag(who);
      return CRITTERS.all(S).length < 2
        ? "The only one"
        : S.team.length === 1 && S.team[0] === m
          ? "The only one along"
          : !who && CARE.away(m)
            ? "Out on a trip"
            : CRITTERS.sound(m)
              ? ""
              : "Won't leave";
    },
    busy = who => (who ? MINDING.busy(who) : BUGS.on || !!TRADE.state),
    copy = v => JSON.parse(JSON.stringify(v)),
    // the bag as it is now, to go back to when it can't be saved
    before = who => {
      const S = bag(who),
        L = ["team", "box"].map(k => S[k].slice()),
        BOOKS = ["seen", "got", "gold", "dex", "log"],
        was = copy(BOOKS.map(k => S[k] || null));
      return () => {
        ["team", "box"].forEach((k, i) => S[k].splice(0, S[k].length, ...L[i]));
        BOOKS.forEach((k, i) => {
          if (was[i]) S[k] = was[i];
          else delete S[k];
        });
      };
    };

  // ---- who is there
  const all = () => [...H.people().map(p => ({ page: p.id, who: "", name: p.name, b: p.b })), ...H.others()],
    near = (who, b = H.body()) =>
      [...(who ? [{ page: null, who: "", name: H.me(), b: H.body() }] : []), ...all()]
        .filter(p => !(p.page === null && p.who === who) && p.b && Math.hypot(p.b.x - b.x, p.b.z - b.z) < NEAR)
        // (two of one name are told apart by a number)
        .map((p, i, L) => {
          const n = L.slice(0, i).filter(q => q.name === p.name).length;
          return { page: p.page, who: p.who, name: p.name + (n ? " " + (n + 1) : ""), key: (p.page === null ? "" : p.page) + "/" + p.who }; // prettier-ignore
        });

  // ---- giving
  const give = (who, b, key, m) => {
    const to = near(who, b).find(p => p.key === key),
      no = !to ? "They aren't beside you." : offers.has(who) ? "You are offering one already." : busy(who) ? "Not in the middle of something else." : !m || !place(who, m) ? "That one isn't yours." : cant(who, m); // prettier-ignore
    if (no) return no;
    if (shy.get(who + ">" + key) > T) return "They have only just said no. Leave them be for a bit.";
    const o = { d: make(), it: make(), off: make(), who, to, m, till: T + WAITS };
    // (this is what they see, and what goes: it must still be just that when they say yes)
    o.c = CRITTERS.sound(m);
    o.as = JSON.stringify(o.c);
    offers.set(who, o);
    ends.delete(who);
    said = "";
    tell(to.page, "offer", { d: o.d, whom: to.who, as: who, c: o.c, it: o.it, off: o.off });
    return "";
  };
  // an offer that has come to nothing
  const over = o => {
    offers.delete(o.who);
    spent.set(o.d, o);
    if (spent.size > KEEPS) spent.delete(spent.keys().next().value);
  };
  const drop = (o, why) => {
    if (offers.get(o.who) !== o) return;
    over(o);
    if (why) note(o.who, why);
  };
  const back = who => {
    const o = offers.get(who);
    if (!o) return false;
    over(o);
    tell(o.to.page, "back", { d: o.d });
    return true;
  };
  // (a number that was heard, used again for something else, would write over what is waited for)
  const used = d => has(store().due, d) || has(store().had, d) || has(store().sent, d);
  const mine = d => [...offers.values()].find(o => o.d === d);
  // 2. they want it: out of the bag with it, and only when that is saved does it go
  const sends = (page, d, w) => {
    const q = store(),
      o = mine(d);
    // (said twice, or again after the line went)
    if (has(q.sent, d)) return tell(page, "it", { d, w: q.sent[d].it });
    if (!o) return spent.has(d) && tell(page, "off", { d, w: spent.get(d).off });
    if (o.to.page !== page) return;
    const at = place(o.who, o.m);
    if (!at || cant(o.who, o.m) || busy(o.who) || JSON.stringify(CRITTERS.sound(o.m)) !== o.as) {
      tell(page, "off", { d, w: o.off });
      return drop(o, "It didn't come about: " + nm(o.m) + " can't go just now.");
    }
    const undo = before(o.who);
    bag(o.who)[at[0]].splice(at[1], 1);
    const e = o.who ? null : DEX.note("gave", o.m, { of: o.to.name, later: true });
    q.sent[d] = { c: o.c, it: o.it, got: w, who: o.who, name: o.to.name, on: CLOCK.now() };
    if (!H.keep()) {
      undo();
      delete q.sent[d];
      tell(page, "off", { d, w: o.off });
      return drop(o, UNKEPT);
    }
    if (e) DEX.tell(e);
    offers.delete(o.who);
    H.log(title(o.who) + " gave " + nm(o.c) + " to " + o.to.name + ".");
    note(o.who, nm(o.c) + " goes to live with " + o.to.name + ".");
    if (!o.who) BAG.changed();
    tell(page, "it", { d, w: o.it });
  };
  const UNKEPT = "That didn't work: the isles can't be kept in this browser just now. Everybody has what they had.";

  // ---- getting
  const answer = (who, yes) => {
    const o = asked.get(who);
    if (!o) return "Nobody offers you one just now.";
    asked.delete(who);
    if (!yes) {
      calm.set(o.by, T + SHY);
      tell(o.page, "no", { d: o.d, why: "not" });
      return "";
    }
    if (used(o.d)) return "Nobody offers you that one any more.";
    if (who && CRITTERS.all(bag(who)).length >= MOST) {
      tell(o.page, "no", { d: o.d, why: "full" });
      return "No more fit: let some go first.";
    }
    const q = store(),
      w = make();
    q.due[o.d] = { c: o.m, it: o.it, off: o.off, got: w, who, name: o.name };
    trim(q.due);
    if (!H.keep()) {
      delete q.due[o.d];
      tell(o.page, "no", { d: o.d, why: "not" });
      return UNKEPT;
    }
    tell(o.page, "yes", { d: o.d, w });
    return "";
  };
  // 3. it is here
  const lands = (page, d, w) => {
    const q = store();
    if (has(q.had, d)) return q.had[d].it === w && tell(page, "thanks", { d, w: q.had[d].got });
    // (its kind has to be here: till then it is asked for again)
    if (!has(q.due, d) || q.due[d].it !== w || !CRITTERS.sound(q.due[d].c)) return;
    const { c, got: mine, who, name } = q.due[d],
      S = bag(who),
      undo = before(who),
      got =
        CRITTERS.receive(S, c, "gift", name, CLOCK.now()) ||
        CRITTERS.receive(S, Object.assign({}, c, { id: CRITTERS.newId() }), "gift", name, CLOCK.now());
    if (S.team.length < BUGS.book.TEAM && !busy(who)) S.team.push(got);
    else S.box.unshift(got);
    let e = null;
    if (who) S.seen[got.k] = S.got[got.k] = 1;
    else e = DEX.note("got", got, { of: name, later: true });
    q.had[d] = { it: w, got: mine };
    trim(q.had);
    const due = q.due[d];
    delete q.due[d];
    if (!H.keep()) {
      // (not saved: it is asked for again)
      undo();
      delete q.had[d];
      q.due[d] = due;
      return;
    }
    if (e) DEX.tell(e);
    tell(page, "thanks", { d, w: mine });
    note(who, nm(got) + " is yours now, from " + name + ".");
    if (!who) {
      H.glad();
      BAG.changed();
    }
  };

  // ---- what comes from the other page, or from this one (null)
  const heard = (page, m) => {
    if (!obj(m) || !word(m.d)) return;
    const d = m.d,
      q = store(),
      p = page === null ? null : H.people().find(p => p.id === page),
      o = mine(d);
    if (m.a === "offer") {
      const no = why => tell(page, "no", { d, why }),
        who = typeof m.whom === "string" ? m.whom : null,
        as = typeof m.as === "string" ? m.as : "",
        c = CRITTERS.sound(m.c);
      if ((page !== null && !p) || who === null || !word(m.it) || !word(m.off) || used(d)) return;
      const by = page === null ? "/" + as : page;
      // (whoever is of the isles I visit is no guest's to speak for, and none here is on a visit)
      if (who && !H.sits(who)) return no("busy");
      // (a no holds for a while, and nobody is asked by one page again and again)
      if (calm.get(by) > T || asked.has(who) || busy(who) || (!who && H.busy())) return no("busy");
      if (!c || CRITTERS.all(bag(who)).some(x => x.id === c.id)) return no("cant");
      const name = plain(as && !(as in {}) && !page ? H.title(as) : page === null ? H.me() : p.name);
      asked.set(who, { d, page, by, name, m: c, it: m.it, off: m.off, till: T + WAITS });
      if (who)
        H.nudge(who, name + " wants to give you a critter: " + line(c) + ". Answer with critters: take gift or leave gift."); // prettier-ignore
      else {
        said = "";
        H.toast(line(c) + ". It is yours if you want it.", name + " has a critter for you");
        H.chime();
      }
    } else if (m.a === "yes" && word(m.w)) sends(page, d, m.w);
    else if (m.a === "no" && o && o.to.page === page) {
      if (m.why === "not") shy.set(o.who + ">" + o.to.key, T + SHY);
      drop(
        o,
        o.to.name +
          (m.why === "cant"
            ? " can't take that one."
            : m.why === "full"
              ? " has no room for more."
              : m.why === "late"
                ? " didn't answer."
                : m.why === "busy"
                  ? " is in the middle of something."
                  : " would rather not just now."),
      );
    } else if (m.a === "back") {
      for (const [who, a] of asked)
        if (a.d === d && a.page === page) {
          asked.delete(who);
          calm.set(a.by, T + 10);
          if (H.at() === "gift") draw();
        }
    } else if (m.a === "off" && has(q.due, d) && q.due[d].off === m.w) {
      const { who, name } = q.due[d];
      delete q.due[d];
      H.keep();
      note(who, "It didn't come about. " + name + " has it still.");
    } else if (m.a === "it") lands(page, d, m.w);
    // (somebody has put one by for whoever waits for it)
    else if (m.a === "gave") {
      if (has(q.due, d) || has(q.had, d)) tell(page, "here", { d });
    } else if (m.a === "here" && has(q.sent, d)) tell(page, "it", { d, w: q.sent[d].it });
    else if (m.a === "thanks" && has(q.sent, d) && q.sent[d].got === m.w) {
      delete q.sent[d];
      H.keep();
    }
  };

  // ---- in words
  const tells = (who, b) => {
    const o = [],
      a = asked.get(who),
      f = offers.get(who),
      L = CRITTERS.all(bag(who)).filter(m => !cant(who, m)),
      N = near(who, b);
    if (ends.has(who)) o.push(ends.get(who));
    ends.delete(who);
    if (a) o.push(plain(JSON.stringify(a.name) + " wants to give you " + line(a.m) + "."), "- take gift (it is yours then, and you owe nothing)", "- leave gift (say no, thank you)"); // prettier-ignore
    if (f)
      o.push(plain("You offer " + line(f.c) + " to " + JSON.stringify(f.to.name) + ", who hasn't answered yet."), "- keep gift (take the offer back)"); // prettier-ignore
    else if (L.length && N.length && !busy(who))
      o.push(
        ...N.slice(0, 4).map(p => plain("- give ID to " + p.name + " (a present: they take it or not, and it is theirs for good)")), // prettier-ignore
        plain("ID is one of: ") + L.slice(0, 16).map(m => plain(m.id + " " + line(m))).join("; ") + ".", // prettier-ignore
      );
    return o.join("\n");
  };
  const act = async (who, b, what) => {
    const s = String(what).trim().replace(/\s+/g, " "),
      g = /^give (\S+) to (.+)$/i.exec(s),
      r = (ok, text) => ({ ok, text: [text, tells(who, b)].filter(Boolean).join("\n") }),
      a = s.toLowerCase();
    if (g) {
      // (the whole name, or as much of it as only one of them has: "Ann" for "Ann (agent)")
      const n = g[2].toLowerCase().replace(/^"(.*)"$/, "$1"),
        L = near(who, b),
        nx = p => plain(p.name).toLowerCase(),
        begins = L.filter(p => nx(p).startsWith(n)),
        p = L.find(p => nx(p) === n) || (begins.length === 1 ? begins[0] : null),
      why = p ? give(who, b, p.key, CRITTERS.all(bag(who)).find(m => m.id === g[1])) : "Nobody of that name is beside you."; // prettier-ignore
      if (why) return r(false, why);
      // (till they have answered, or for as long as a call may take)
      const till = performance.now() + 40000,
        o = offers.get(who);
      while (o && offers.get(who) === o && performance.now() < till) await new Promise(ok => setTimeout(ok, 150));
      return r(true, "");
    }
    if (a === "take gift" || a === "leave gift") {
      const why = answer(who, a === "take gift");
      return r(!why, why || (a === "leave gift" ? "You say no, thank you." : ""));
    }
    if (a === "keep gift") return back(who) ? r(true, "You keep it.") : r(false, "You aren't offering one.");
    return null;
  };

  // ---- the page
  const draw = () => {
    if (H.at() !== "gift") return;
    const p = document.getElementById("page"),
      on = [...p.querySelectorAll("button")].indexOf(document.activeElement),
      top = p.scrollTop;
    H.show("gift", pick);
    p.scrollTop = top;
    const e = p.querySelectorAll("button")[on];
    if (e) (e.disabled ? p : e).focus({ preventScroll: true });
  };
  const page = (p, what) => {
    const { el } = H,
      b = (t, f, c = "") => {
        const e = el("button", c, t);
        e.onclick = f;
        return e;
      },
      it = m => [
        H.face(BUGS.skin(m), 96),
        el("b", m.s ? "shiny" : "", nm(m)),
        BUGS.book.nature(CRITTERS.KINDS[m.k].t),
        el("span", "", " Level " + m.lv),
      ],
      a = asked.get(""),
      f = offers.get(""),
      status = t => {
        const e = el("p", "answer", t);
        e.role = "status";
        return e;
      };
    if (a) {
      const lent = TRADE.passing(a.m);
      p.append(
        status(a.name + " has a critter for you. You owe nothing for it."),
        el("div", "grid", el("div", "it", ...it(a.m), el("small", "", a.m.m.map(v => CRITTERS.MOVES[v].name).join(" · ")))), // prettier-ignore
        ...(lent ? [el("p", "lent", lent)] : []),
        el(
          "div",
          "row",
          b("Take it", () => {
            const why = answer("", true);
            if (why) said = why;
            draw();
          }, "go"), // prettier-ignore
          b("No, thank you", () => (answer("", false), document.getElementById("book").close())),
        ),
      );
      return;
    }
    if (f) {
      p.append(
        status("Waiting for " + f.to.name + "."),
        el("div", "grid", el("div", "it", ...it(f.c))),
        el(
          "div",
          "row",
          b("Keep it after all", () => (back(""), draw())),
        ),
      );
      return;
    }
    pick = Object.assign({ to: null, m: null }, what);
    const N = near("", H.body()),
      // (whoever was chosen from further off comes up again once they are near)
      to = N.find(p => p.key === pick.to) || (N.length === 1 && !pick.to ? N[0] : null),
      m = pick.m && place("", pick.m) && !cant("", pick.m) ? pick.m : null,
      go = b(m && to ? "Give " + nm(m) + " to " + to.name : "Give it", () => {
        const why = give("", H.body(), to.key, m);
        if (why) said = why;
        draw();
      }, "go"); // prettier-ignore
    go.id = "giftgo";
    go.disabled = !m || !to;
    p.append(
      status(said || (N.length ? "Pick one of yours. If they take it, it is theirs for good." : "Nobody is beside you. Walk up to them first.")), // prettier-ignore
      ...(N.length > 1
        ? [
            el("h3", "", "To whom"),
            el(
              "div",
              "row",
              ...N.map(p => {
                const e = b(p.name, () => ((pick.to = p.key), (said = ""), draw()));
                e.setAttribute("aria-pressed", String(!!to && to.key === p.key));
                return e;
              }),
            ),
          ]
        : []),
      el("div", "row", go),
      el("h3", "", "Yours"),
      el(
        "div",
        "grid",
        ...CRITTERS.all(bag("")).map(q => {
          const why = cant("", q),
            e = el("button", "it", ...it(q), ...(why ? [el("small", "", why)] : []));
          e.disabled = !!why;
          e.setAttribute("aria-pressed", String(m === q));
          e.onclick = () => ((pick.m = m === q ? null : q), (said = ""), draw());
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
        here = page => page === null || P.some(p => p.id === page);
      for (const o of [...offers.values()])
        if (!here(o.to.page)) drop(o, "The line to " + o.to.name + " went. You have " + nm(o.c) + " still.");
        else if (o.who && !H.sits(o.who)) back(o.who);
        else if (T > o.till + 5) {
          back(o.who);
          note(o.who, o.to.name + " didn't answer.");
        }
      for (const [who, a] of [...asked])
        if (T > a.till || !here(a.page) || (who && !H.sits(who))) {
          asked.delete(who);
          calm.set(a.by, T + 10);
          if (here(a.page)) tell(a.page, "no", { d: a.d, why: "late" });
          if (!who && H.at() === "gift") draw();
        }
      if (P.length > came) againT = Math.min(againT, 0.3);
      came = P.length;
      if ((againT -= dt) < 0) {
        againT = AGAIN;
        for (const d of Object.keys(store().sent)) for (const page of [null, ...P.map(p => p.id)]) tell(page, "gave", { d }); // prettier-ignore
      }
    },
    heard,
    near,
    give,
    answer,
    back,
    tells,
    act,
    page,
    asked: () => (asked.has("") ? ["A gift from " + asked.get("").name, () => H.show("gift")] : null),
    offered: who => asked.get(who) || null,
    // whatever lies between me and somebody, in words, for the bag
    words: () =>
      Object.values(store().sent)
        .filter(q => !q.who)
        .map(q => nm(q.c) + " is on its way to " + plain(q.name) + ", and gets there when you two next meet."),
  };
})();
