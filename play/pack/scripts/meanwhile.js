// What the friends did while you were away: a few fish, a talk by the fire, now and then something left for you. It is worked out at once when the game opens.
//   MEANWHILE.back()   what is told of it, a list of sentences, and it is in the save by then. null: you were hardly gone
// For isles.js: MEANWHILE.start({S, ...}) before that. S is asked for each time, for the save may be another one by then.
"use strict";
const MEANWHILE = (() => {
  const W = WORDS;
  let H, rnd, one, cap, name, pairOf, gift, log;
  const back = () => {
    const m = H.S.last ? Math.min(1440, (Date.now() - H.S.last) / 6e4) : 0;
    if (m < 10) return null;
    const N = Object.keys(W.names).filter(n => n !== H.S.me),
      out = [],
      n = Math.min(9, Math.floor(m / 11)),
      got = {};
    for (let i = 0; i < n; i++) {
      const L = W.fish.filter(f => (!f.at || f.at.includes("hearth")) && f.w > 8);
      let r = rnd(L.reduce((s, f) => s + f.w, 0));
      const f = L.find(f => (r -= f.w) <= 0) || L[0],
        by = one(N),
        cm = Math.round(rnd(f.cm[0], f.cm[1])),
        q = H.S.fish[f.id] || (H.S.fish[f.id] = { n: 0, best: 0, first: Date.now() });
      q.n++;
      if (cm > q.best) {
        q.best = cm;
        q.by = by;
      }
      (got[by] = got[by] || []).push("a " + f.name.toLowerCase());
    }
    for (const b in got) {
      const L = [...new Set(got[b])];
      out.push(
        cap(name(b)) + " caught " + (L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L[L.length - 1] : L[0]) + ".",
      );
    }
    const [a, b] = N.slice().sort(() => Math.random() - 0.5),
      p = pairOf(a, b);
    H.S.bonds[p] = Math.min(50, (H.S.bonds[p] || 0) + Math.min(8, Math.ceil(m / 60)));
    out.push(
      cap(name(a)) +
        " and " +
        name(b) +
        " " +
        one([
          "talked until the fire went out.",
          "went to look at a rock, and agreed about it.",
          "had a small argument about soup. It's fine now.",
          "built a sandcastle, and then a better one.",
        ]),
    );
    const trip = CARE.word();
    if (trip) out.unshift(trip);
    if (H.S.put.length || m > 120) out.push(one(W.prints));
    if (m > 90) {
      const t = gift();
      if (t) out.push("Somebody has left you something: " + t.name.toLowerCase() + ".");
    }
    out.forEach(log);
    return out;
  };
  return {
    start: q => {
      H = q;
      ({ rnd, one, cap, name, pairOf, gift, log } = q);
    },
    back,
  };
})();
