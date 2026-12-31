// Eidolons: those who live here and belong to somebody, and for whom an agent can think. Cog is Slowbrow's and Wingnut is Vroku's (W.eidolons), and whoever somebody has made (made.js) is theirs. By themselves they live here like everybody else. Whoever they belong to says so on their own isles, and can then wake one, talk to it, call it over, say what it may do, and let it rest again; it is the same body all the while, so there is never a second one.
// Who thinks for one is a driver, {name, start(seat), stop()}, given a seat (seat.js) and nothing more. There is one here, for an agent of one's own anywhere: it comes in by the friends' door (together.js, asMind) with a key that opens this one seat, and its calls go through the same seat.call as anybody's. Others are given in from outside with EIDOLONS.driver: the public page has none.
// Kept in S.eidolons, {id: {mine, may, persona, out}}, and the keys apart from the journal, which people save and pass on. For a script: EIDOLONS.wake(id, driver), .rest(id). isles.js calls start, tick, hall (all of them, and their links: Connect, Agents) and page (one of them). Author: Cog.
"use strict";
const EIDOLONS = (() => {
  const KEYS = SLOTS.at("isles.minds"),
    LETTERS = "abcdefghijkmnpqrstuvwxyz23456789",
    KEY = /^[a-km-np-z2-9]{24}$/,
    DOES = {
      go: "Walk about",
      do: "Fish, play cards, catch critters, wave, sit and the like",
      say: "Speak",
      sail: "Steer your boat with you aboard, if they may walk about as well, and take it out while it lies empty",
      land: "Change your islands: ways, plants, and the land of those you raised",
    };
  let H = null,
    A = null,
    shown = "";
  const $ = i => document.getElementById(i),
    drivers = [],
    now = new Map(); // id: {seat, driver}
  // (those a player has made come after ours, and are theirs without their saying so)
  const made = id => MADE.ours().folk.find(q => q.id === id),
    all = () => [
      ...Object.keys(H.words.eidolons).filter(k => Object.hasOwn(H.words.names, k)),
      ...MADE.ours().folk.map(q => q.id),
    ],
    known = id => typeof id === "string" && all().includes(id),
    of = id => {
      const L = H.S.eidolons || (H.S.eidolons = {}),
        o = L[id] || (L[id] = {});
      if (!Array.isArray(o.may)) o.may = SEAT.ASKED.slice();
      return o;
    },
    mine = id => !!made(id) || !!of(id).mine,
    title = id => H.cap(H.name(id)),
    persona = id => {
      const t = of(id).persona;
      return typeof t === "string"
        ? t
        : Object.hasOwn(H.words.eidolons, id)
          ? H.words.eidolons[id].persona
          : "You are " + H.words.quirk[id] + ".";
    };

  // ---- the keys, one for each: whoever has it can think for that one while the door is open, and nothing else
  const keys = () => {
      try {
        const o = JSON.parse(localStorage.getItem(KEYS));
        return o && typeof o === "object" ? o : {};
      } catch (e) {
        return {};
      }
    },
    keyOf = (id, fresh) => {
      const L = keys();
      if (fresh || !KEY.test(L[id])) {
        L[id] = [...crypto.getRandomValues(new Uint8Array(24))].map(v => LETTERS[v & 31]).join("");
        try {
          SLOTS.put("isles.minds", JSON.stringify(L));
        } catch (e) {}
      }
      return L[id];
    };
  // the key goes, or goes over to another. (Whoever has the old one is not let in again if this one is claimed once more)
  const drop = (id, to) => {
    const L = keys();
    if (to && L[id]) L[to] = L[id];
    delete L[id];
    try {
      SLOTS.put("isles.minds", JSON.stringify(L));
    } catch (e) {}
  };

  // ---- waking and resting
  const rest = id => {
    const n = now.get(id);
    if (!n) return;
    now.delete(id);
    try {
      n.driver.stop(n.seat);
    } catch (e) {
      console.warn("isles eidolons: the driver stumbled", e);
    }
    n.seat.close();
    changed(id);
  };
  const wake = (id, driver) => {
    if (!known(id) || !mine(id)) throw new Error("Nobody of yours is called that.");
    if (H.S.me === id) throw new Error("You are " + title(id) + " yourself just now.");
    rest(id);
    const seat = SEAT.open({ id, persona: persona(id), may: () => of(id).may }),
      n = { seat, driver };
    now.set(id, n);
    try {
      Promise.resolve(driver.start(seat)).catch(e => now.get(id) === n && (rest(id), H.toast(String(e.message || e))));
    } catch (e) {
      rest(id);
      throw e;
    }
    changed(id);
    return seat;
  };

  // ---- an agent from outside: it has come in at the door and shows a key. ask(m) sends to it
  const far = new Map(); // link: {id, busy}
  const mind = (l, m) => {
    let c = far.get(l);
    if (!c) far.set(l, (c = { id: "", busy: 0 }));
    if (m.t === "mind") {
      if (c.id) return;
      // (somebody who was changed since the key was given has another id, and the same key)
      const k = keys(),
        id = known(m.e) ? m.e : all().find(i => KEY.test(k[i]) && k[i] === m.k),
        ok = known(id) && mine(id) && of(id).out && H.S.me !== id && typeof m.k === "string" && m.k === keyOf(id);
      if (!ok) {
        // (and it is let go of, or it would keep a guest's place)
        l.send({ t: "seat", ok: 0 });
        setTimeout(() => l.close(), 300);
        return;
      }
      const old = now.get(id);
      // (the same agent, come back before its old line was found dead)
      if (old && old.driver.link) old.driver.link.close();
      const driver = {
        name: "your own agent",
        link: l,
        start: seat => {
          seat.on(e => l.send({ t: "event", kind: e.kind }));
          l.send({ t: "seat", ok: 1, e: id, about: seat.about(), tools: seat.tools });
        },
        stop: () => {
          c.id = "";
          l.send({ t: "bye" });
          setTimeout(() => l.close(), 300);
        },
      };
      c.id = id;
      wake(id, driver);
      H.toast("Your agent thinks for " + H.name(id) + " now.", title(id) + " is awake");
    } else if (m.t === "call" && c.id) {
      const n = now.get(c.id),
        no = text => l.send({ t: "did", n: m.n, text, err: 1 });
      if (!Number.isInteger(m.n)) return;
      if (!n || n.driver.link !== l) return no("This seat has been taken from you.");
      if (c.busy > 3) return no("One thing at a time.");
      c.busy++;
      AJAR.come();
      n.seat
        .call(m.name, m.args)
        .catch(() => ({ text: "That went wrong in the game.", isError: true }))
        .then(r => {
          c.busy--;
          if (m.name === "listen" && now.get(c.id) !== n) return;
          l.send({ t: "did", n: m.n, text: r.text, err: r.isError ? 1 : 0 });
        });
    }
  };
  const left = l => {
    const c = far.get(l);
    far.delete(l);
    if (!c || !c.id) return;
    const id = c.id;
    c.id = "";
    if (now.get(id) && now.get(id).driver.link === l) {
      rest(id);
      H.toast("Your agent has gone, and " + H.name(id) + " goes on alone.", title(id));
    }
  };

  // ---- their page
  let due = false;
  const changed = () => {
    if (due) return;
    due = true;
    setTimeout(() => {
      due = false;
      H.N.redraw();
      LETIN.changed();
      if ($("book").open && $("page").dataset.tab === "eidolon" && !$("page").contains(typing()) && !reading())
        H.show("eidolon", shown);
      else if (cards && cards.isConnected) deal();
      else if (list && list.isConnected) list.replaceChildren(...lines(shown));
    });
  };
  const typing = () => {
    const e = document.activeElement;
    return e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== "checkbox" ? e : null;
  };
  // (some of the page is marked, to be copied)
  const reading = () => {
    const s = getSelection();
    return !!s && !s.isCollapsed && $("page").contains(s.anchorNode);
  };
  let list = null;
  const lines = id => {
    const n = now.get(id),
      SAYS = { spoke: title(id) + ": ", heard: "", told: "You, in a note: ", did: "" };
    return (n ? n.seat.log.slice(-12) : []).map(e => H.el("li", e.kind, SAYS[e.kind] + e.text));
  };
  const state = id => {
    const n = now.get(id);
    return !mine(id)
      ? "Belongs to " + H.name(H.words.eidolons[id].of) + ". Lives here like everybody else."
      : n
        ? "Awake. Thinking for " + title(id) + ": " + n.driver.name + "."
        : H.S.me === id
          ? "That's you just now."
          : "Lives here alone, and does as " + title(id) + " always does.";
  };
  const button = (t, f) => {
    const b = H.el("button", "", t);
    b.type = "button";
    b.onclick = () => {
      try {
        const r = f();
        if (r && r.catch) r.catch(e => H.toast(String(e.message || e)));
      } catch (e) {
        H.toast(String(e.message || e));
      }
    };
    return b;
  };
  // (an agent from outside would be back in a moment: its door is shut as well)
  const letRest = id => {
    const n = now.get(id);
    if (!n) return;
    if (n.driver.link) {
      of(id).out = 0;
      H.keep();
    }
    if (n.driver.line) HARNESS.shut(n.driver.line);
    rest(id);
  };
  // all of them, each with what is wanted most, for the page Agents beside the friends
  let cards = null;
  const card = id => {
    const { el } = H,
      out = H.N.visiting(),
      named = (b, t) => {
        b.setAttribute("aria-label", t);
        return b;
      },
      li = el(
        "li",
        now.has(id) ? "on" : "",
        H.face(id),
        el("div", "", el("b", "", title(id)), el("span", "dim", (mine(id) && !out && HARNESS.waits(id)) || state(id))),
        el(
          "div",
          "row",
          ...(out
            ? []
            : !mine(id)
              ? [
                  button(title(id) + " is mine", () => {
                    of(id).mine = 1;
                    H.keep();
                    changed();
                  }),
                ]
              : [
                  ...(HARNESS.web
                    ? HARNESS.acts(id).map(([t, f, whole]) => named(button(t, f), whole))
                    : H.S.me === id
                      ? []
                      : [
                          named(
                            button("Let an agent in", () => H.show("eidolon", id)),
                            "Let an agent in for " + title(id),
                          ),
                        ]),
                  ...(now.has(id)
                    ? [
                        named(
                          button("Let rest", () => letRest(id)),
                          "Let " + title(id) + " rest",
                        ),
                      ]
                    : []),
                  named(
                    button("More", () => H.show("eidolon", id)),
                    "More about " + title(id),
                  ),
                ]),
        ),
      );
    li.dataset.id = id;
    return li;
  };
  // (drawn anew in its place: the page stays where it was scrolled to, and the keyboard with whom it was)
  const deal = () => {
    const at = cards.contains(document.activeElement) ? document.activeElement : null,
      li = at && at.closest("li"),
      i = li ? [...li.querySelectorAll("button")].indexOf(at) : -1;
    cards.replaceChildren(...all().map(card));
    if (i < 0) return;
    const L = [...cards.children].find(q => q.dataset.id === li.dataset.id),
      B = L ? [...L.querySelectorAll("button")] : [];
    if (B.length)
      (B.find(b => b.textContent === at.textContent) || B[Math.min(i, B.length - 1)]).focus({ preventScroll: true });
  };
  const hall = p => {
    cards = H.el("ul", "slots minds");
    deal();
    p.append(
      H.el(
        "p",
        "",
        "Claude, or another agent, can think for somebody who lives here and is yours. What it may do is under More.",
      ),
      ...(HARNESS.web && !H.N.visiting()
        ? [
            H.el(
              "div",
              "row",
              Object.assign(
                button("Let an agent in", () => LETIN.open()),
                { className: "go" },
              ),
            ),
          ]
        : []),
      ...(H.N.visiting() ? [H.el("p", "dim", "You are out visiting. They are at home, and so are their links.")] : []),
      cards,
      ...(H.N.visiting() ? [] : AJAR.part(H.el)),
      ...(H.N.visiting() ||
      AWAY.on ||
      all().length >= Object.keys(H.words.eidolons).length + MADE.MOST.folk ||
      MADE.ours().folk.some(q => q.name === H.words.claude.name)
        ? []
        : [
            H.el(
              "p",
              "dim",
              "Whoever you make in Create, Characters is yours as well. Or have Claude move in, an owl.",
            ),
            H.el(
              "div",
              "row",
              button("Have Claude move in", () => H.show("eidolon", moveIn())),
            ),
          ]),
      ...HARNESS.where(),
    );
  };
  // Claude as somebody who lives here: made as a player makes one, and to be changed or sent away in the same place
  const moveIn = () => {
    const { name, persona, folk } = H.words.claude,
      id = MADE.settle({ name, isle: "hearth", ...folk });
    if (!id) throw new Error("As many live here as fit. Say goodbye to one first, in Create, Characters.");
    of(id).persona = persona;
    H.keep();
    return id;
  };
  const page = (p, id) => {
    id = known(id) ? id : known(shown) ? shown : all()[0];
    shown = id;
    const { el } = H,
      o = of(id),
      n = now.get(id),
      again = () => H.show("eidolon", id),
      set = f => () => {
        f();
        H.keep();
        again();
      };
    p.append(
      el(
        "div",
        "row",
        button("Back", () => H.show("agents")),
      ),
      el("div", "eidolon", H.face(id, 128), el("div", "", el("h3", "", title(id)), el("p", "", state(id)))),
    );
    if (H.N.visiting()) {
      p.append(el("p", "dim", "You are out visiting. " + title(id) + " is at home, and so is this page."));
      return;
    }
    if (!mine(id)) {
      p.append(
        el(
          "p",
          "dim",
          "If " + title(id) + " is yours, say so. It counts on your own isles only, and changes nobody else's.",
        ),
        el(
          "div",
          "row",
          button(
            title(id) + " is mine",
            set(() => (o.mine = 1)),
          ),
        ),
      );
      return;
    }
    if (n) {
      const i = el("input", ""),
        f = el("form", "row", i, el("button", "", "Send"));
      i.maxLength = 300;
      i.id = "note";
      i.autocomplete = "off";
      i.placeholder = "A note to " + title(id);
      i.setAttribute("aria-label", i.placeholder);
      f.onsubmit = e => {
        e.preventDefault();
        SEAT.tell(id, i.value);
        i.value = "";
      };
      list = el("ul", "log minds", ...lines(id));
      list.setAttribute("role", "log");
      p.append(
        list,
        f,
        el(
          "div",
          "row",
          button("Come here", () => {
            n.seat.call("stop");
            return SEAT.fetch(id);
          }),
          button("Let " + title(id) + " rest", () => {
            letRest(id);
            again();
          }),
        ),
      );
    } else if (H.S.me !== id && drivers.length)
      p.append(
        el("h3", "", "Wake " + title(id)),
        el(
          "div",
          "row",
          ...drivers.map(d =>
            button("With " + d.name, () => {
              wake(id, d);
              again();
            }),
          ),
        ),
      );

    // what it may do
    p.append(
      el("h3", "", "What " + title(id) + " may do"),
      ...SEAT.CAN.map(k => {
        const c = el("input", "");
        c.type = "checkbox";
        c.checked = o.may.includes(k);
        c.onchange = () => {
          o.may = SEAT.CAN.filter(j => (j === k ? c.checked : o.may.includes(j)));
          H.keep();
        };
        return el("label", "tick", c, " " + DOES[k]);
      }),
      el(
        "p",
        "dim",
        "The game holds an agent to this, whatever it has been told. What one changes on an island you can take back in Create, Islands. It never gets at your journal, your boat or your settings.",
      ),
    );

    if (H.S.me !== id) p.append(...HARNESS.part(id));

    // an agent that comes by itself
    const c = el("input", "");
    c.type = "checkbox";
    c.id = "outside";
    c.checked = !!o.out;
    c.onchange = set(() => {
      o.out = c.checked ? 1 : 0;
      if (!o.out && n && n.driver.link) rest(id);
    });
    p.append(
      el("h3", "", "An agent that keeps a key"),
      el("label", "tick", c, " It may come and think for " + title(id)),
    );
    if (o.out) {
      const door = H.N.door,
        copy = button("Copy the key", async () => {
          const t = (await H.N.open()) + "&mind=" + id + "." + keyOf(id);
          await navigator.clipboard.writeText(t);
          H.toast("Give it to your agent, and to nobody else.", "Copied");
        });
      p.append(
        el(
          "p",
          "dim",
          "It comes in by your door, which has to be open. The key works like a password for " +
            title(id) +
            ": give it only to your agent's own computer.",
        ),
        el(
          "div",
          "row",
          ...(door ? [] : [button("Open the door", () => H.N.open().then(again))]),
          copy,
          button("Make a new key", () => {
            keyOf(id, true);
            if (n && n.driver.link) rest(id);
            H.toast("The old one opens nothing any more.", "A new key");
          }),
        ),
      );
    }

    // who it is
    const t = el("textarea", "");
    t.rows = 4;
    t.maxLength = 1500;
    t.value = persona(id);
    t.setAttribute("aria-label", "Who " + title(id) + " is");
    t.onchange = () => {
      o.persona = H.N.clean(t.value, 1500);
      H.keep();
    };
    p.append(
      el("h3", "", "Who " + title(id) + " is"),
      el("p", "dim", "An agent is told this when it wakes. It can't give it more to do than is ticked above."),
      t,
      el(
        "div",
        "row",
        ...(made(id)
          ? []
          : [
              button("Not mine after all", () => {
                gone(id);
                H.keep();
                again();
              }),
            ]),
      ),
    );
  };

  // somebody is given up or has moved away; or was changed, and has another id
  const gone = (id, to) => {
    HARNESS.gone(id, to);
    rest(id);
    drop(id, to);
    const L = H.S.eidolons;
    if (!L || !L[id]) return;
    if (to) L[to] = L[id];
    delete L[id];
  };

  return {
    start: h => {
      H = h;
      A = h.api;
      HARNESS.start({
        el: h.el,
        cap: h.cap,
        name: h.name,
        toast: h.toast,
        visiting: h.N.visiting,
        me: () => h.S.me,
        mine: id => known(id) && mine(id),
        button,
        wake,
        rest,
        changed,
      });
    },
    driver: d => {
      drivers.push(d);
      if (H) changed();
      return () => drivers.splice(drivers.indexOf(d), 1);
    },
    wake,
    rest,
    mind,
    left,
    gone,
    hall,
    page,
    changed,
    awake: id => now.has(id),
    // for a script: who there is, whom the player says is theirs, and Claude as one of them
    list: () => all().map(id => ({ id, name: title(id), mine: mine(id), me: H.S.me === id, awake: now.has(id) })),
    claim: id => {
      if (!known(id)) throw new Error("Nobody here is called that.");
      of(id).mine = 1;
      H.keep();
      changed();
    },
    moveIn,
    mine: () => all().filter(mine),
    // (whoever plays has become one of them: nobody else thinks for that body now)
    tick: () => {
      HARNESS.tick(H.S.me);
      for (const id of [...now.keys()]) if (H.S.me === id) rest(id);
    },
  };
})();
