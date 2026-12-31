// The first evening: whoever is new here walks, talks, fishes and takes the boat out, each once, and then raises an island, puts something out on it and asks somebody to live there. From then on that island is home: the game opens there and friends land there. A card in the corner says what comes next; Skip ends it for good. What counts as done is told by isles.js (did) or seen here (tick), in whatever order it happens. Kept in S.eve while it lasts; a save without it (every older one) never sees any of this. isles.js calls start, begin, tick, did, act, raising. Author: Cog.
"use strict";
const EVENING = (() => {
  const $ = i => document.getElementById(i),
    KEYS = ["walk", "talk", "fish", "sail", "raise", "things", "neighbour"],
    PAGE =
      "That is a page of the game with buttons, for whoever can press them in a browser: Create, Islands. Everything else can be done without it.",
    // what is said, by touch, with a controller, and with keys; w: in words
    STEPS = {
      walk: {
        t: "Have a look round",
        s: {
          touch: "Put your thumb on the left of the picture and walk a little. Drag on the right to look round.",
          padded: "Walk with the left stick, and look round with the right one.",
          keys: "Walk with W A S D or the arrows. Two fingers on a trackpad, or the right mouse button held, look round.",
        },
        w: "Go somewhere, such as the dock.",
      },
      talk: {
        t: "Say hello",
        s: "Go up to somebody. The big button says what you can do there.",
        w: "Go to somebody by name, and do what is offered there.",
      },
      fish: {
        t: "Catch a fish",
        s: "Stand by the water and press Fish. When something bites, press it again, and keep at it till it's in.",
        w: "Go to the dock, do Fish, set a reflex (when it bites, pull), and wait until something is caught.",
      },
      sail: {
        t: "Take the boat out",
        s: "It lies at the landing stage. Get in, and steer out onto open water.",
        w: "Go to the boat, do what gets you in, and go to an island.",
      },
      raise: {
        t: "Raise your own island",
        s: "There's room for one of your own. Pick a kind and a name. You can change it whenever you like.",
        go: "Raise my island",
        w: PAGE,
      },
      things: {
        t: "Make it yours",
        s: "Put out two things you like, wherever you like.",
        go: "Put things out",
        w: PAGE,
      },
      neighbour: {
        t: "Ask somebody over to live",
        s: "Choose one of the islanders, or make somebody new.",
        go: "Choose a neighbour",
        w: PAGE,
      },
    },
    FAR = 26, // (how far to walk)
    ENOUGH = 2; // (things put out)
  let H = null,
    walked = 0,
    was = null,
    look = 0,
    drawn = "";
  const eve = () => (H && H.S.eve) || null,
    at = () => KEYS.find(k => !eve().did[k]);
  // out of a save, or a file: only what we know
  const clean = q => {
    if (!q || typeof q !== "object" || !q.did || typeof q.did !== "object") return undefined;
    const did = {};
    for (const k of KEYS) if (q.did[k]) did[k] = 1;
    return { did, who: typeof q.who === "string" ? q.who.slice(0, 24) : "" };
  };
  SAVE.part("eve", clean);
  const how = () => {
    const c = document.body.classList;
    return c.contains("padded") ? "padded" : c.contains("touch") ? "touch" : "keys";
  };
  const draw = () => {
    const box = $("eve"),
      E = eve(),
      k = E && !H.visiting() ? at() : null,
      sign = k ? k + how() : "";
    if (sign === drawn) return;
    drawn = sign;
    box.hidden = !k;
    if (!k) return box.replaceChildren();
    const { el } = H,
      q = STEPS[k],
      row = el("div", "row"),
      skip = el("button", "skip", "Skip all this");
    if (q.go) {
      const b = el("button", "go", q.go);
      b.onclick = () => H.open(k);
      row.append(b);
    }
    skip.onclick = end;
    row.append(skip);
    const face = H.face(E.who),
      n = KEYS.indexOf(k);
    box.replaceChildren(
      ...(face ? [face] : []),
      el(
        "div",
        "",
        el("span", "dim", n + 1 + " of " + KEYS.length),
        el("b", "", q.t),
        el("p", "", typeof q.s === "string" ? q.s : q.s[how()]),
        row,
      ),
    );
  };
  // skipped, wherever it had got to. An island that is raised already stays, and stays home
  const end = () => {
    if (!eve()) return;
    delete H.S.eve;
    draw();
    H.toast(
      H.home()
        ? "The game opens on " + H.home() + " from now on, and friends who come over land there."
        : "Whenever you'd like an island of your own, it's under Create.",
      "As you like",
    );
    H.keep();
  };
  // that has been done. Once the island is there, nobody is asked for what came before it
  const did = k => {
    const E = eve();
    if (!E || E.did[k] || H.visiting()) return;
    for (const o of k === "raise" ? KEYS.slice(0, KEYS.indexOf(k) + 1) : [k]) E.did[o] = 1;
    if (!at()) {
      delete H.S.eve;
      H.done();
    } else H.pling();
    draw();
    H.keep();
  };
  return {
    clean,
    did,
    end,
    // home was chosen by hand: an island there is already, or Hearth Isle after all, and then that was it
    chose: id => {
      if (!eve()) return;
      if (id) return did("raise");
      delete H.S.eve;
      draw();
    },
    // (in Settings as well: a controller can't get at the card)
    part: () => {
      if (!eve() || H.visiting()) return [];
      const b = H.el("button", "", "Skip the first evening");
      b.onclick = () => {
        end();
        b.remove();
      };
      return [b];
    },
    get on() {
      return !!eve();
    },
    start: h => {
      H = h;
      drawn = "";
      draw();
    },
    begin: who => {
      H.S.eve = { did: {}, who };
      walked = 0;
      was = null;
      draw();
    },
    // (out on the water, with nobody over: the one time that land may be raised from a boat)
    raising: () => !!eve() && at() === "raise",
    // the same as the button on the card, for the keys and a controller
    // the same for whoever reads (feet.js): "" when there is nothing to do any more
    words: () => {
      const k = eve() && !H.visiting() ? at() : null;
      return k ? "Your first evening, " + (KEYS.indexOf(k) + 1) + " of " + KEYS.length + ": " + STEPS[k].t + ". " + STEPS[k].w : ""; // prettier-ignore
    },
    act: () => {
      const k = eve() && !H.visiting() ? at() : null;
      return k && STEPS[k].go ? [STEPS[k].go, () => H.open(k)] : null;
    },
    tick: dt => {
      if (!eve()) return;
      if (H.visiting()) return draw();
      const m = H.api.st.me;
      if (was && !H.adrift()) {
        const d = Math.hypot(m.x - was[0], m.z - was[1]);
        if (d < 5) walked += d; // (more than that at once is no walking)
      }
      was = [m.x, m.z];
      if ((look -= dt) > 0) return;
      look = 0.5;
      if (walked > FAR) did("walk");
      if (H.atSea()) did("sail");
      // the island sank again, and what stood on it and who lived there with it: another one, then
      if (eve().did.raise && !H.S.home) for (const k of KEYS.slice(KEYS.indexOf("raise"))) delete eve().did[k];
      if (H.S.home && H.out() >= ENOUGH) did("things");
      draw();
    },
  };
})();
