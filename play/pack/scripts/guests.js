// What friends who are over may do on somebody's isles, and how it is asked for. The isles are the host's: a visitor's page asks, the host's page looks at what was asked and does it, and what comes of it goes out to everybody (together.js: "do" to the host, "trust" and "crop" from the host).
// Two levels. A guest works in the patch at home. Somebody trusted does whatever the host can do out there: puts things out, carries them about and takes them in, and works in Mossy's garden. The host says who is, on the page Friends under Connect, and it holds for the next time they come as well: a name is anybody's to take, so whoever is trusted is given a word nobody could guess, which their page keeps (S.words, by whose isles) and says when it comes again; the host's page keeps it in S.trusted. Taking the trust back throws the word away.
"use strict";
const GUESTS = (() => {
  // so many things of theirs can stand about at once, and so often can something be asked for
  const MOST = 60,
    PACE = 14;
  let H = null,
    A = null,
    mine = false, // (whether I am trusted where I am)
    said = false;
  const trusted = new Set(), // those who are over, by their number
    wordOf = new Map(), // which word each of them has
    KEPT = 40,
    lately = new Map();
  const num = (v, a, b) => (typeof v === "number" && v >= a && v <= b ? v : null),
    N = () => TOGETHER;
  const crop = () => ({ t: "crop", p: PATCH.said(), g: GREEN.said() });

  const WORD = /^[0-9a-f]{32}$/,
    word = () => [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, "0")).join(""),
    // {a word: who has it}, or {whose isles: the word I have there}
    book = k => (H.S[k] && typeof H.S[k] === "object" && !Array.isArray(H.S[k]) ? H.S[k] : (H.S[k] = {}));

  // ---- the host's side
  const trust = (i, on) => {
    if (N().role !== "host" || !N().people.has(i)) return;
    const S = book("trusted");
    let w = wordOf.get(i);
    if (on) {
      trusted.add(i);
      if (!w) wordOf.set(i, (w = word()));
      S[w] = N().who(i);
      for (const k of Object.keys(S).slice(0, -KEPT)) delete S[k];
    } else {
      trusted.delete(i);
      wordOf.delete(i);
      if (w) delete S[w];
    }
    H.keep();
    N().tell(i, { t: "trust", on: on ? 1 : 0, w: on ? w : undefined });
    H.toast(
      on ? "They can put things out and take them in, and work in both gardens." : "They're a guest again.",
      N().who(i),
    );
    LOG.write("friend", N().who(i) + (on ? " is trusted." : " is a guest again."));
    N().redraw();
  };
  const DO = {
    // somebody who was trusted before is back
    word: (i, m) => {
      const S = book("trusted");
      if (typeof m.w !== "string" || !WORD.test(m.w) || !Object.hasOwn(S, m.w) || trusted.has(i)) return;
      wordOf.set(i, m.w);
      trusted.add(i);
      S[m.w] = N().who(i);
      H.keep();
      N().tell(i, { t: "trust", on: 1, again: 1 });
      LOG.write("friend", N().who(i) + " is trusted, as before.");
      N().redraw();
    },
    patch: (i, m) => PATCH.asked(m.q, N().who(i)),
    // from here on only who is trusted
    beds: (i, m) => trusted.has(i) && GREEN.asked(m.q),
    put: (i, m) => {
      const [t, x, z, k, yaw] = Array.isArray(m.a) ? m.a : [];
      if (!trusted.has(i) || !H.words.things.some(q => q.id === t)) return;
      if (
        [
          num(x, -B3_ISLES.FAR, B3_ISLES.FAR),
          num(z, -B3_ISLES.FAR, B3_ISLES.FAR),
          num(k, 0.1, 4),
          num(yaw, -1e4, 1e4),
        ].includes(null)
      )
        return;
      if (A.st.props.filter(p => !p.fixed).length >= MOST + 40) return;
      if (!H.put(t, x, z, k, yaw)) return;
      LOG.write("friend", N().who(i) + " put something out: " + H.nameOf(t) + ".");
    },
    lift: (i, m) => {
      const [t, x, z] = Array.isArray(m.a) ? m.a : [];
      if (
        !trusted.has(i) ||
        num(x, -B3_ISLES.FAR, B3_ISLES.FAR) === null ||
        num(z, -B3_ISLES.FAR, B3_ISLES.FAR) === null
      )
        return;
      const p = A.st.props.find(p => !p.fixed && p.name === t && Math.hypot(p.x - x, p.z - z) < 1.5);
      if (!p) return;
      H.lift(p);
      LOG.write("friend", N().who(i) + " picked something up: " + H.nameOf(t) + ".");
    },
  };
  const asked = (i, m) => {
    // (somebody who asks for more than hands could do is not heard for a while)
    const q = lately.get(i) || { t: 0, n: 0 },
      now = performance.now() / 1000;
    q.n = Math.max(0, q.n - (now - q.t) * PACE) + 1;
    q.t = now;
    lately.set(i, q);
    if (q.n > PACE * 3 || !Object.hasOwn(DO, m.k) || AWAY.on) return;
    DO[m.k](i, m);
  };
  const gone = i => {
    trusted.delete(i);
    wordOf.delete(i);
    lately.delete(i);
  };

  // ---- the visitor's
  const told = m => {
    if (m.t === "crop") {
      PATCH.heard(m.p);
      GREEN.heard(m.g);
      // (the first thing one hears there: now the word is said, if I have one)
      const w = book("words")[N().at];
      if (!said && w) ask("word", { w });
      said = true;
      return;
    }
    const on = m.on === 1,
      W = book("words");
    if (N().at && (!on || (typeof m.w === "string" && WORD.test(m.w)))) {
      if (on) W[N().at] = m.w;
      else delete W[N().at];
      for (const k of Object.keys(W).slice(0, -KEPT)) delete W[k];
      H.keep();
    }
    if (on === mine) return;
    mine = on;
    if (on) SOUND.prize();
    H.toast(on ? "Put things out, move them, and work in both gardens, as if it were yours." : "You're a guest again.", N().who(0) + (on ? " trusts you" : "")); // prettier-ignore
  };
  const ask = (k, q) => N().visiting() && N().send(Object.assign({ t: "do", k }, q));
  const home = () => {
    mine = said = false;
    PATCH.left();
    GREEN.left();
  };

  return {
    start: h => {
      H = h;
      A = h.api;
    },
    crop,
    // (the host's patch or garden is another than it was)
    cropped: () => N().role === "host" && N().send(crop()),
    trust,
    trusts: i => trusted.has(i),
    asked,
    told,
    ask,
    gone,
    home,
    // whether I may do here what whoever lives here may
    get may() {
      return !N().visiting() || mine;
    },
    get trusted() {
      return N().visiting() && mine;
    },
  };
})();
