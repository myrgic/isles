// Eidolons: those who live here and belong to somebody, and for whom an agent can think. Cog is Slowbrow's and Wingnut is Vroku's (W.eidolons). By themselves they live here like everybody else. Whoever they belong to says so on their own isles, and can then wake one, talk to it, call it over, say what it may do, and let it rest again; it is the same body all the while, so there is never a second one.
// Who thinks for one is a driver, {name, start(seat), stop()}, given a seat (seat.js) and nothing more. There is one here, for an agent of one's own anywhere: it comes in by the friends' door (together.js, asMind) with a key that opens this one seat, and its calls go through the same seat.call as anybody's. Others are given in from outside with EIDOLONS.driver: the public page has none.
// Kept in S.eidolons, {id: {mine, may, persona, out}}, and the keys apart from the journal, which people save and pass on. For a script: EIDOLONS.wake(id, driver), .rest(id). isles.js calls start, tick, page. Author: Cog.
"use strict";
const EIDOLONS = (() => {
  const KEYS = "isles.minds",
    LETTERS = "abcdefghijkmnpqrstuvwxyz23456789",
    KEY = /^[a-km-np-z2-9]{24}$/,
    DOES = { go: "Walk about", do: "Fish, wave, sit and the like", say: "Speak" };
  let H = null,
    A = null,
    shown = "";
  const $ = i => document.getElementById(i),
    drivers = [],
    now = new Map(); // id: {seat, driver}
  const all = () => Object.keys(H.words.eidolons).filter(k => Object.hasOwn(H.words.names, k)),
    known = id => typeof id === "string" && all().includes(id),
    of = id => {
      const L = H.S.eidolons || (H.S.eidolons = {}),
        o = L[id] || (L[id] = {});
      if (!Array.isArray(o.may)) o.may = SEAT.ASKED.slice();
      return o;
    },
    title = id => H.cap(H.name(id)),
    persona = id => {
      const t = of(id).persona;
      return typeof t === "string" ? t : H.words.eidolons[id].persona;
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
          localStorage.setItem(KEYS, JSON.stringify(L));
        } catch (e) {}
      }
      return L[id];
    };
  // (whoever has the old one is not let in again if this one is claimed once more)
  const drop = id => {
    const L = keys();
    delete L[id];
    try {
      localStorage.setItem(KEYS, JSON.stringify(L));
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
    if (!known(id) || !of(id).mine) throw new Error("Nobody of yours is called that.");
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
      const id = m.e,
        ok = known(id) && of(id).mine && of(id).out && H.S.me !== id && typeof m.k === "string" && m.k === keyOf(id);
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
      n.seat
        .call(m.name, m.args)
        .catch(() => ({ text: "That went wrong in the game.", isError: true }))
        .then(r => {
          c.busy--;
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
      if ($("book").open && $("page").dataset.tab === "eidolon" && !$("page").contains(typing()))
        H.show("eidolon", shown);
      else if (list && list.isConnected) list.replaceChildren(...lines(shown));
    });
  };
  const typing = () => {
    const e = document.activeElement;
    return e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== "checkbox" ? e : null;
  };
  let list = null;
  const lines = id => {
    const n = now.get(id),
      SAYS = { spoke: title(id) + ": ", heard: "", told: "You, in a note: ", did: "" };
    return (n ? n.seat.log.slice(-12) : []).map(e => H.el("li", e.kind, SAYS[e.kind] + e.text));
  };
  const state = id => {
    const n = now.get(id);
    return !of(id).mine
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
  // the row of them, for the page of friends
  const row = () =>
    H.el(
      "div",
      "",
      H.el("h3", "", "Eidolons"),
      H.el("p", "dim", "They belong to somebody, and an agent can think for them."),
      H.el(
        "div",
        "grid close",
        ...all().map(id => {
          const b = button("", () => H.show("eidolon", id));
          b.className = "it";
          b.replaceChildren(
            H.face(id),
            H.el("b", "", title(id)),
            H.el(
              "span",
              "",
              now.has(id) ? "Awake" : of(id).mine ? "Yours" : H.cap(H.name(H.words.eidolons[id].of)) + "'s",
            ),
          );
          return b;
        }),
      ),
    );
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
        button("Back", () => H.show("friends")),
      ),
      el("div", "eidolon", H.face(id, 128), el("div", "", el("h3", "", title(id)), el("p", "", state(id)))),
    );
    if (H.N.visiting()) {
      p.append(el("p", "dim", "You are out visiting. " + title(id) + " is at home, and so is this page."));
      return;
    }
    if (!o.mine) {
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
            // (an agent from outside would be back in a moment: its door is shut as well)
            if (n.driver.link) {
              o.out = 0;
              H.keep();
            }
            rest(id);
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
      ...SEAT.ASKED.map(k => {
        const c = el("input", "");
        c.type = "checkbox";
        c.checked = o.may.includes(k);
        c.onchange = () => {
          o.may = SEAT.ASKED.filter(j => (j === k ? c.checked : o.may.includes(j)));
          H.keep();
        };
        return el("label", "tick", c, " " + DOES[k]);
      }),
      el(
        "p",
        "dim",
        "The game holds an agent to this, whatever it has been told. It never gets at your journal, your boat or your settings.",
      ),
    );

    // an agent of one's own
    const c = el("input", "");
    c.type = "checkbox";
    c.id = "outside";
    c.checked = !!o.out;
    c.onchange = set(() => {
      o.out = c.checked ? 1 : 0;
      if (!o.out && n && n.driver.link) rest(id);
    });
    p.append(el("h3", "", "An agent of your own"), el("label", "tick", c, " It may come and think for " + title(id)));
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
          "It comes in by your door, which has to be open, with this page in front. The key works like a password for " +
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
        button("Not mine after all", () => {
          rest(id);
          drop(id);
          delete H.S.eidolons[id];
          H.keep();
          again();
        }),
      ),
    );
  };

  return {
    start: h => {
      H = h;
      A = h.api;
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
    row,
    page,
    changed,
    awake: id => now.has(id),
    // (whoever plays has become one of them: nobody else thinks for that body now)
    tick: () => {
      for (const id of [...now.keys()]) if (H.S.me === id) rest(id);
    },
  };
})();
