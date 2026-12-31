// A friend who is over, chosen: by a click or a tap on them, with the button that comes when they stand near, or from the list under Connect. Then a page in the book says who they are and what the two of you can do. Each thing to do is a line in WAYS; what it does is elsewhere (bugs.js). isles.js calls start, tick, near, about, page. Author: Cog.
"use strict";
const FRIENDS = (() => {
  // as far off as somebody can still be pressed in the picture, and as near as a button for them comes up
  const SEEN = 170,
    NEAR = 17;
  let H = null,
    A = null,
    open = null; // whose page is open: their number
  const all = () => H.people(),
    of = id => all().find(p => p.id === id),
    far = p => Math.hypot(p.b.x - A.st.me.x, p.b.z - A.st.me.z),
    choose = id => {
      if (!of(id)) return;
      H.show("friend", { id });
      // (what was pressed in the list is gone with it, and the keyboard goes on from here)
      const p = document.getElementById("page");
      if (!p.contains(document.activeElement)) p.focus();
    },
    offer = p => Object.assign(["Meet " + p.name, () => choose(p.id)], { on: p.b }),
    // (what is done out there wants the book shut)
    out = f => () => {
      document.getElementById("book").close();
      f();
    };
  // {t, sub, no: why not just now, go}
  const WAYS = [
    p => ({
      t: "Battle",
      sub: "Your critters against theirs, wherever you are, and all of them at one level.",
      no: H.cant(),
      go: out(() => BUGS.challenge(p.id)),
    }),
    p => ({
      t: "Swap critters",
      sub: "One of yours for one of theirs, once both of you have agreed.",
      no: BUGS.mine().team.length ? "" : "You have none yet.",
      go: () => TRADE.ask(p.id),
    }),
    p => ({
      t: "Give a critter",
      sub: "One of yours, for good, if they want it. You get nothing back but thanks.",
      no: CRITTERS.all(BUGS.mine()).length > 1 ? "" : "You need two at the least: the last one stays with you.",
      go: () => H.show("gift", { to: p.id + "/" }),
    }),
    () => ({ t: "Say something", sub: "Everybody who is over hears it.", go: out(H.talk) }),
    p => ({
      t: "Wave",
      sub: "They see it, if they look.",
      go: out(() => {
        const m = A.st.me;
        m.look = Math.atan2(p.b.x - m.x, p.b.z - m.z);
        A.strike(m, "wave");
      }),
    }),
  ];
  const page = (p, id, note) => {
    const q = of(id),
      el = H.el;
    open = q ? id : null;
    if (note) {
      const e = el("p", "answer", note);
      e.role = "status";
      p.append(e);
    }
    if (!q) {
      p.append(el("p", "", "They have gone home."));
      return;
    }
    const at = H.isleAt(q.b);
    p.append(
      el(
        "div",
        "abroad",
        H.face(q.as, 96),
        el("p", "", H.cap(H.name(q.as)) + (at ? ", on " + at + "." : ", out on the water.")),
      ),
      el(
        "div",
        "grid ways",
        ...WAYS.map(w => w(q)).map(w => {
          const b = el("button", "it", el("b", "", w.t), el("small", "", w.no || w.sub));
          b.disabled = !!w.no;
          b.onclick = w.go;
          return b;
        }),
      ),
      VOICE.menu(q),
    );
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      document.getElementById("book").addEventListener("close", () => (open = null));
    },
    // whoever's page is open may go home meanwhile
    tick: () => {
      if (open === null || of(open)) return;
      open = null;
      if (document.getElementById("page").dataset.tab === "friend") document.getElementById("book").close();
    },
    choose,
    page,
    title: id => (of(id) ? of(id).name : "Friends over"),
    // the nearest one within reach on foot, as an offer. Whoever sits in a boat already has one of their own
    near: () => {
      const p = all()
        .filter(p => p.on < 0 && far(p) < NEAR)
        .sort((a, b) => far(a) - far(b))[0];
      return p ? offer(p) : null;
    },
    // all of them that can be seen, for a click
    about: () =>
      all()
        .filter(p => far(p) < SEEN)
        .map(offer),
  };
})();
