// The dex and the critters' log: which kinds you have met, how often, where first and how far along; and what happened to your critters, one line at a time. Only the keeping and the words: bag.js shows it, bugs.js and whoever else has something to tell calls note. Kept in S.bugs: dex {kind: {met, got, on, at, first, from, best, late, had, likes}} and log [{t, a, k, i, n, at, lv, s, of, x}], the newest first. Author: Cog.
//
//   DEX.note(a, m, {of, x, later})   a: one of SAYS; m: the critter; of: who else was in it; x: what it was before; later: it may yet be taken back (S.bugs.dex and log as they were), so DEX.tell(what note gave) once it is certain
"use strict";
const DEX = (() => {
  const a1 = n => (/^[AEIOU]/.test(n) ? "an " : "a ") + n,
    lv = e => (e.lv ? ", level " + e.lv : ""),
    shiny = e => (e.s ? "shiny " : ""),
    kind = e => (Object.hasOwn(KINDS, e.k) ? KINDS[e.k].name : e.n || "critter"),
    // what each says of itself
    SAYS = {
      first: e => e.n + " came along with you, your first",
      caught: e => "You caught " + (e.s ? "a shiny " + kind(e) : a1(kind(e))) + lv(e),
      beat: e => "Yours got the better of a wild " + shiny(e) + kind(e) + lv(e),
      gone: e => "A wild " + shiny(e) + kind(e) + " got away",
      level: e => e.n + " reached level " + e.lv,
      grew: e => (e.x || "One of yours") + " grew into " + (Object.hasOwn(KINDS, e.k) ? a1(kind(e)) : "something else"),
      won: e => "You won against " + (e.of || "somebody") + " at the table, with " + e.n + " in front",
      lost: e => (e.of || "Somebody") + " won against you at the table",
      likes: e => kind(e) + " likes " + (e.x || "that") + " best",
      got: e => e.n + " came to you" + (e.of ? " from " + e.of : ""),
      gave: e => e.n + " went to live with " + (e.of || "somebody else"),
    },
    // which of them make a kind one that you have had
    HAD = ["first", "caught", "grew", "got"],
    KINDS = CRITTERS.KINDS;
  let H = null;
  const mine = () => {
      const S = H.S.bugs || (H.S.bugs = CRITTERS.heal());
      // (one that was put together by hand may lack them)
      if (!S.dex) S.dex = {};
      if (!S.log) S.log = [];
      return S;
    },
    name = m => (typeof m.name === "string" && m.name.slice(0, CRITTERS.NAME)) || (KINDS[m.k] || { name: "?" }).name,
    // what is known of a kind, to be written in. (late, had: it was seen, or yours, before anybody wrote that down, so when it first was can't be told. Asked for before seen and got are set)
    fresh = k => {
      const S = mine(),
        q = { met: 0, got: 0 };
      if (S.seen[k]) q.late = 1;
      if (S.got[k]) q.had = 1;
      return q;
    },
    page = k => {
      const D = mine().dex;
      return Object.hasOwn(D, k) ? D[k] : (D[k] = fresh(k));
    };
  // somebody of that kind was seen. wild: out there, which is what is counted
  const see = (m, wild) => {
    const S = mine(),
      q = page(m.k);
    S.seen[m.k] = 1;
    if (wild) q.met++;
    if (!q.on && !q.late) {
      q.on = Date.now();
      q.at = H.at();
    }
  };
  // what its kind likes best has been found out (food: in words). True if nobody knew
  const likes = (m, food) => {
    const q = page(m.k);
    if (q.likes) return false;
    q.likes = 1;
    note("likes", m, { x: food });
    return true;
  };
  const words = e => SAYS[e.a](e) + ".",
    place = e => (typeof e.at === "string" ? H.isleName(e.at) : "");
  // into the log of everything that happens, which can't be taken back
  const tell = e =>
    LOG.write(
      "critter",
      words(e),
      Object.assign({ what: e.a, kind: e.k, level: e.lv, place: place(e) }, e.s ? { shiny: true } : null),
    );
  const note = (a, m, o = {}) => {
    if (!Object.hasOwn(SAYS, a) || !m || !Object.hasOwn(KINDS, m.k)) return null;
    const S = mine(),
      had = HAD.includes(a),
      e = { t: Date.now(), a, k: m.k, n: name(m), at: H.at(), lv: m.lv };
    if (m.s) e.s = 1;
    // (a wild one is nobody's, and has no story)
    if (m.id && !["beat", "gone"].includes(a)) e.i = m.id;
    if (o.of) e.of = String(o.of).slice(0, 24);
    if (o.x) e.x = String(o.x).slice(0, 24);
    if (had) {
      const q = page(m.k);
      see(m);
      S.seen[m.k] = S.got[m.k] = 1;
      if (m.s) (S.gold || (S.gold = {}))[m.k] = 1;
      q.got++;
      if (!q.first && !q.had) {
        q.first = e.t;
        q.from = e.at;
      }
    }
    if (had || a === "level") {
      const q = page(m.k);
      q.best = Math.max(q.best || 0, m.lv);
    }
    // (one level after another is one line: how far it got)
    const last = S.log[0];
    if (a === "level" && last && last.a === "level" && last.i === e.i) Object.assign(last, e);
    else S.log.unshift(e);
    S.log.length = Math.min(S.log.length, CRITTERS.LINES);
    if (!o.later) tell(e);
    return e;
  };
  // the numbers they go by, in the order they are written in: ours from 1 on, and each pack's from 1 on
  const no = k => {
    const from = KINDS[k].pack;
    return (
      Object.keys(KINDS)
        .filter(q => KINDS[q].pack === from)
        .indexOf(k) + 1
    );
  };
  // all there is to tell of a kind. since: how long the oldest of those you have has been with you, where nobody wrote down which was the first
  const of = k => {
    const S = mine(),
      q = Object.assign({}, Object.hasOwn(S.dex, k) ? S.dex[k] : fresh(k));
    for (const m of CRITTERS.all(S).filter(m => m.k === k)) {
      const f = m.from;
      if (!q.first && f && Number.isFinite(f.on) && !(q.since <= f.on)) q.since = f.on;
      q.best = Math.max(q.best || 0, m.lv);
    }
    return q;
  };
  return {
    // h: {S, at: where one is, isleName}
    start: h => (H = h),
    note,
    tell,
    see,
    likes,
    of,
    no,
    words,
    place,
    // what happened, the newest first: all of it, or to one of them. (What a later version wrote and this one can't say is left out)
    log: m => mine().log.filter(e => Object.hasOwn(SAYS, e.a) && (!m || e.i === m.id)),
  };
})();
DEV.command("critter", {
  use: "KIND [LEVEL] [shiny]",
  say: "one of that kind is yours",
  home: true,
  run: ([k, lv = "5", s]) => {
    const S = ISLES.S.bugs || BUGS.mine(),
      n = +lv;
    if (!Object.hasOwn(CRITTERS.KINDS, k || ""))
      throw new Error("There is no critter " + (k || "without a name") + ".");
    if (!Number.isInteger(n) || n < 1 || n > CRITTERS.TOP) throw new Error("A level is 1 to " + CRITTERS.TOP + ".");
    if (BUGS.on) throw new Error("Not in the middle of a battle.");
    const m = CRITTERS.make(k, n, s === "shiny");
    m.from = { on: Date.now(), at: "hearth", how: "gift" };
    const L = S.team.length < BUGS.book.TEAM ? S.team : S.box;
    L.push(m);
    DEX.note("got", m, { of: "the console" });
    ISLES.keep();
    return CRITTERS.KINDS[k].name + (L === S.team ? " comes along with you." : " is at home.");
  },
});
