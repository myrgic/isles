// What a critter is, as data: a kind of them (BUGDATA.bugs, or brought along by a data pack), and one that belongs to somebody, with an id that stays with it for life. Everything that keeps, mends, gives away or takes in a critter goes through here, so that there is one answer to "is that a critter?". No page, no clock and no picture: battles are bugs.js, how one is as a pet is pet.js, what is shown is bag.js. The formats: "Critters as data" in README.md. Author: Cog.
//
//   a kind   {name, t: nature, title, is: [health, hit, guard, quick], learns: [[level, move]], grows: [into, at], where: [places], hours, often, big, say, turn, deep, model, pal, pack}
//   one      {id, k: kind, lv, xp, m: [its moves], s: 1 if shiny, name, holds: a food (snacks.js), from: {on, at, how, of}}
"use strict";
const CRITTERS = (() => {
  const { bugs: KINDS, moves: MOVES, natures: NATURES } = BUGDATA,
    // the furthest one gets, how many moves it has, how long its name may be
    TOP = 40,
    MOVE = 4,
    TEAM = 4, // (as bugs.js has it)
    NAME = 14,
    // how much of the log is kept (dex.js)
    LINES = 200,
    // and how many battles are kept, to be watched again
    BOUTS = 6,
    // (an id is also an act's in pet.js, which holds it to the same)
    ID = /^[\w-]{1,24}$/,
    // what a pack brings has the pack's name in front, so that no two packs mean another thing by one word, and none can take the place of ours
    // (a word that every object answers to is nobody's id)
    named = v => typeof v === "string" && ID.test(v) && !(v in {}),
    PACK = /^[a-z][a-z0-9-]{0,31}$/,
    WORD = /^[a-z][a-z0-9_-]{0,31}$/,
    HOW = ["self", "ram", "drop", "toss", "spin", "lob", "bite", "wind", "leaf", "beam", "flash"],
    BENDS = ["hit", "guard", "quick", "aim"],
    has = (o, k) => typeof k === "string" && Object.hasOwn(o, k),
    obj = v => !!v && typeof v === "object" && !Array.isArray(v),
    whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
    real = (v, a, b) => Number.isFinite(v) && v >= a && v <= b,
    text = (v, n) => typeof v === "string" && v.trim().length > 0 && v.length <= n;

  // ---- one of them
  const newId = () => {
      const b = new Uint8Array(8);
      crypto.getRandomValues(b);
      return [...b].map(v => v.toString(16).padStart(2, "0")).join("");
    },
    // the last four it could have learnt by then
    can = (k, lv) => {
      const L = [];
      for (const [at, m] of KINDS[k].learns) if (at <= lv && !L.includes(m)) L.push(m);
      return L.slice(-MOVE);
    },
    next = m => 10 + m.lv * 7 + Math.floor(m.lv * m.lv * 0.7),
    make = (k, lv, s) => Object.assign({ id: newId(), k, lv, xp: 0, m: can(k, lv) }, s ? { s: 1 } : null),
    all = S => (S ? [...S.team, ...S.box] : []);

  // ---- what is kept: {team, box, seen, got, won, aside, dex, log, …}. Whatever a save holds becomes something the rest can work with, and nobody is lost by it: one whose kind isn't here (its pack isn't loaded) waits in `aside` just as it is, and is back at home when its kind is
  const heal = x => {
    const S = obj(x) ? x : {},
      ids = new Set(),
      list = v => (Array.isArray(v) ? v.filter(m => obj(m) && typeof m.k === "string") : []),
      [team, box, aside] = ["team", "box", "aside"].map(n => list(S[n]));
    const stood = m => (whole(m.place, 0, TEAM - 1) ? m.place : TEAM),
      fit = m => {
        // (two with one id would be one pet, and one of them could be given away twice)
        if (!named(m.id) || ids.has(m.id)) m.id = newId();
        ids.add(m.id);
        if (!has(KINDS, m.k)) return false;
        if (!Number.isFinite(m.lv)) m.lv = 1;
        m.lv = Math.max(1, Math.floor(m.lv));
        if (!Number.isFinite(m.xp) || m.xp < 0) m.xp = 0;
        m.m = (Array.isArray(m.m) ? m.m : []).filter((v, i, L) => has(MOVES, v) && L.indexOf(v) === i).slice(0, MOVE);
        if (!m.m.length) m.m = can(m.k, m.lv);
        if (m.holds !== undefined && !SNACKS.ok(m.holds)) delete m.holds;
        return true;
      };
    const out = [],
      // (who goes along comes first: where two have one id, that one keeps it)
      // (and whoever waits knows its place there, for when the pack is back)
      T = team.filter((m, i) => fit(m) || ((m.place = i), out.push(m), false)),
      B = box.filter(m => fit(m) || (delete m.place, out.push(m), false)),
      back = aside.filter(m => fit(m) || (out.push(m), false)).sort((a, b) => stood(a) - stood(b));
    for (const m of back) {
      const i = stood(m);
      delete m.place;
      if (i < TEAM && T.length < TEAM) T.splice(i, 0, m);
      else B.push(m);
    }
    S.team = T;
    S.box = B;
    // (whoever has some has one along, or they would be offered their first again)
    if (!S.team.length && S.box.length) S.team.push(S.box.shift());
    if (out.length) S.aside = out;
    else delete S.aside;
    for (const n of ["seen", "got", "won"]) if (!obj(S[n])) S[n] = {};
    // (what dex.js writes down)
    if (!obj(S.dex)) S.dex = {};
    for (const [k, q] of Object.entries(S.dex)) {
      if (!obj(q)) {
        delete S.dex[k];
        continue;
      }
      for (const n of ["met", "got"]) if (!whole(q[n], 0, 1e9)) q[n] = 0;
      for (const n of ["on", "first", "best"]) if (q[n] !== undefined && !real(q[n], 0, 1e14)) delete q[n];
      for (const n of ["at", "from"]) if (q[n] !== undefined && typeof q[n] !== "string") delete q[n];
    }
    S.log = (Array.isArray(S.log) ? S.log : []).filter(
      e => obj(e) && real(e.t, 0, 1e14) && [e.a, e.k, e.n].every(v => typeof v === "string"),
    );
    S.log.length = Math.min(S.log.length, LINES);
    for (const e of S.log) {
      for (const n of ["of", "x", "at", "i"]) if (typeof e[n] !== "string") delete e[n];
      if (!whole(e.lv, 1, 1e4)) delete e.lv;
    }
    // (whether one can be played is for record.js to say, each time)
    S.bouts = (Array.isArray(S.bouts) ? S.bouts : [])
      .filter(e => obj(e) && real(e.t, 0, 1e14) && typeof e.how === "string" && obj(e.r))
      .slice(0, BOUTS);
    if (!S.bouts.length) delete S.bouts;
    const chase = v => obj(v) && typeof v.k === "string" && Number.isFinite(v.n);
    if (S.run && !(chase(S.run) && has(KINDS, S.run.k))) {
      // (whom I am after out of a pack that isn't here waits as well)
      if (chase(S.run) && S.run.k.includes(":")) S.later = S.run;
      delete S.run;
    }
    if (S.later && !chase(S.later)) delete S.later;
    if (S.later && !S.run && has(KINDS, S.later.k)) {
      S.run = S.later;
      delete S.later;
    }
    return S;
  };

  // ---- from one page to another
  // where it came from, as far as that can be read
  const origin = f => {
    const q = {};
    if (!obj(f)) return null;
    if (real(f.on, 0, 1e14)) q.on = f.on;
    if (typeof f.at === "string" && f.at.length <= 40) q.at = f.at;
    if (["caught", "first", "trade", "gift"].includes(f.how)) q.how = f.how;
    if (text(f.of, 24)) q.of = f.of;
    return Object.keys(q).length ? q : null;
  };
  // one that came from somewhere else: a clean copy with nothing in it but what belongs there, or null if it isn't one or its kind isn't here
  const sound = x => {
    if (!obj(x) || !has(KINDS, x.k) || !whole(x.lv, 1, TOP) || !Array.isArray(x.m)) return null;
    if (!x.m.length || x.m.length > MOVE || !x.m.every((v, i) => has(MOVES, v) && x.m.indexOf(v) === i)) return null;
    if (!named(x.id)) return null;
    const m = { id: x.id, k: x.k, lv: x.lv, xp: 0, m: x.m.slice() },
      from = origin(x.from),
      born = origin(x.born);
    if (whole(x.xp, 0, next(m))) m.xp = Math.min(x.xp, next(m) - 1);
    if (x.s) m.s = 1;
    if (SNACKS.ok(x.holds)) m.holds = x.holds;
    if (text(x.name, NAME)) m.name = x.name.trim();
    if (from) m.from = from;
    if (born) m.born = born;
    return m;
  };
  // it changes hands. S: my S.bugs; x: what the other page sent; how: trade or gift; of: from whom; on: when. The critter as it is mine now, not yet put anywhere; null if it isn't sound, or if I have that very one already
  const receive = (S, x, how, of, on) => {
    const m = sound(x);
    if (!m || [...all(S), ...((S && S.aside) || [])].some(q => q.id === m.id)) return null;
    // (where it was first met stays with it, however many hands it goes through)
    if (!m.born && m.from) m.born = m.from;
    m.from = origin({ on, how, of: typeof of === "string" ? of.slice(0, 24) : "" }) || {};
    return m;
  };

  // ---- kinds from somewhere else
  // a pack's own word for something is pack:word everywhere else. Within it, its own go before ours
  const full = (pack, k, own) => (typeof k === "string" && !k.includes(":") && has(own, k) ? pack + ":" + k : k);
  // book: {moves: {word: move}, kinds: {word: kind}, wild: {place: [from, to]}}, as in bugdata.js. What is wrong with it, in words: all of it, not only the first.
  // A kind looks like `model`, a shape that is there, or has one of its own: in HD_MONS as pack:word before it is added, and among `shapes` (words) if it is only on its way there
  const check = (pack, book, shapes = []) => {
    const bad = [],
      no = (at, why) => bad.push(at + ": " + why);
    if (typeof pack !== "string" || !PACK.test(pack))
      return ["the pack's name: small letters, digits and -, 32 at most"];
    if (!obj(book)) return ["there is no book"];
    const moves = obj(book.moves) ? book.moves : {},
      kinds = obj(book.kinds) ? book.kinds : {};
    if (!Object.keys(kinds).length && !Object.keys(moves).length) no("the book", "neither kinds nor moves");
    for (const n of ["moves", "kinds"]) if (book[n] !== undefined && !obj(book[n])) no(n, "{word: …}");
    if (Object.keys(kinds).length > 1200 || Object.keys(moves).length > 1200) no("the book", "1200 of each at most");
    const nature = t => has(NATURES, t),
      // (its own and ours, and never another pack's: that may be taken out, or change)
      theirs = (own, T, k) => has(own, k) || (has(T, k) && !T[k].pack);
    for (const [w, q] of Object.entries(moves)) {
      const at = "move " + w;
      if (!WORD.test(w)) no(at, "a word is small letters, digits, _ and -");
      if (!obj(q)) {
        no(at, "isn't a move");
        continue;
      }
      if (!text(q.name, 24)) no(at, "name: 1 to 24 letters");
      if (!text(q.say, 160)) no(at, "say: 1 to 160 letters");
      if (q.t !== "" && !nature(q.t)) no(at, "t: a nature, or nothing: " + Object.keys(NATURES).join(", "));
      if (!whole(q.p, 0, 200)) no(at, "p: how hard, 0 to 200");
      if (!whole(q.a, 1, 100)) no(at, "a: out of a hundred, how often it lands");
      if (!HOW.includes(q.how)) no(at, "how: one of " + HOW.join(", "));
      if (q.n !== undefined && !whole(q.n, 2, 5)) no(at, "n: how many times, 2 to 5");
      if (q.c !== undefined && !(Array.isArray(q.c) && q.c.length === 2 && q.c.every(c => /^#[0-9a-f]{6}$/i.test(c))))
        no(at, "c: two colours, as #rrggbb");
      const e = q.more;
      if (e === undefined ? q.p === 0 : !obj(e)) no(at, "more: a move that doesn't hurt has to do something else");
      else if (e) {
        // (each that is there has to be right, and not only one of them)
        const EACH = {
            me: v => BENDS.includes(v) && by,
            foe: v => BENDS.includes(v) && by && e.me === undefined,
            by: () => by && (e.me !== undefined || e.foe !== undefined),
            sleep: v => v === 1,
            heal: v => real(v, 0.05, 1),
            drink: v => real(v, 0.05, 1),
          },
          by = whole(e.by, -3, 3) && e.by !== 0,
          L = Object.entries(e);
        if (!L.length || !L.every(([k, v]) => has(EACH, k) && EACH[k](v)))
          no(
            at,
            "more: {me or foe: " +
              BENDS.join(" / ") +
              ", by: -3 to 3}, {sleep: 1}, {heal: 0.05 to 1} or {drink: 0.05 to 1}",
          );
      }
    }
    for (const [w, q] of Object.entries(kinds)) {
      const at = "kind " + w;
      if (!WORD.test(w)) no(at, "a word is small letters, digits, _ and -");
      if (!obj(q)) {
        no(at, "isn't a kind");
        continue;
      }
      if (!text(q.name, 20)) no(at, "name: 1 to 20 letters");
      if (!text(q.title, 48)) no(at, "title: 1 to 48 letters");
      if (!text(q.say, 160)) no(at, "say: 1 to 160 letters");
      if (!nature(q.t)) no(at, "t: a nature: " + Object.keys(NATURES).join(", "));
      if (q.knack !== undefined && !has(BUGDATA.knacks, q.knack))
        no(at, "knack: one of " + Object.keys(BUGDATA.knacks).join(", "));
      if (!(Array.isArray(q.is) && q.is.length === 4 && q.is.every(v => whole(v, 1, 255))))
        no(at, "is: [health, hit, guard, quick], each 1 to 255");
      if (
        !Array.isArray(q.learns) ||
        q.learns.length > 60 ||
        !q.learns.every(l => Array.isArray(l) && l.length === 2 && whole(l[0], 1, TOP) && typeof l[1] === "string")
      )
        no(at, "learns: [[level, move], …], 60 at most");
      else {
        if (!q.learns.some(l => l[0] === 1)) no(at, "learns: something from level 1 on");
        for (const [, v] of q.learns) if (!theirs(moves, MOVES, v)) no(at, "learns: there is no move " + v);
      }
      if (q.grows !== undefined) {
        if (!Array.isArray(q.grows) || q.grows.length !== 2 || !whole(q.grows[1], 2, TOP))
          no(at, "grows: [into, level]");
        else if (!theirs(kinds, KINDS, q.grows[0])) no(at, "grows: there is no kind " + q.grows[0]);
        else {
          // (round and round for ever would be a page that never opens)
          const been = new Set();
          for (let k = w; has(kinds, k) && obj(kinds[k]) && Array.isArray(kinds[k].grows); k = kinds[k].grows[0]) {
            if (been.has(k)) {
              no(at, "grows: comes round to " + k + " again");
              break;
            }
            been.add(k);
          }
        }
      }
      if (!Array.isArray(q.where) || !q.where.every(p => typeof p === "string" && p.length <= 40))
        no(at, "where: a list of places, and an empty one if it isn't met");
      if (
        q.hours !== undefined &&
        !(Array.isArray(q.hours) && q.hours.length && q.hours.every(h => typeof h === "string"))
      )
        no(at, "hours: a list, or left out");
      if (!real(q.often, 0, 10)) no(at, "often: 0 to 10");
      if (!real(q.big, 0.3, 3)) no(at, "big: 0.3 to 3");
      if (q.deep !== undefined && !whole(q.deep, 0, 999)) no(at, "deep: a step of the stair");
      if (q.turn !== undefined && !real(q.turn, 0, 360)) no(at, "turn: 0 to 360");
      if (q.model === undefined) {
        if (!shapes.includes(w) && !has(HD_MONS, pack + ":" + w)) no(at, "model: one of ours, or a shape of its own");
        if (q.pal !== undefined) no(at, "pal: goes with a model of ours. A shape of its own has its own colours");
      } else if (!has(HD_MONS, q.model)) no(at, "model: a shape that is there, such as one of our own kinds");
      else if (
        q.pal !== undefined &&
        !(
          Array.isArray(q.pal) &&
          q.pal.length === (HD_MONS[q.model].pal || []).length &&
          q.pal.every(c => /^#[0-9a-f]{6}$/i.test(c))
        )
      )
        no(at, "pal: " + (HD_MONS[q.model].pal || []).length + " colours, as #rrggbb, in the order of the model's own");
    }
    const wild = book.wild === undefined ? {} : book.wild;
    if (!obj(wild)) no("wild", "{place: [from level, to level]}");
    else
      for (const [p, r] of Object.entries(wild))
        if (!WORD.test(p) || !(Array.isArray(r) && r.length === 2 && whole(r[0], 1, TOP) && whole(r[1], r[0], TOP)))
          no("wild " + p, "[from level, to level]");
    return bad;
  };
  // in they come: all of a book or, if anything is wrong with it, none. What is wrong comes back, so an empty list is good news. S: my S.bugs, if it is read already: whoever waited for these is home again. A pack that is here already is taken out first, so this is also how a newer one takes its place
  const FIELDS = [
      "name",
      "t",
      "knack",
      "title",
      "is",
      "learns",
      "grows",
      "where",
      "hours",
      "often",
      "big",
      "say",
      "turn",
      "deep",
    ],
    places = {}, // pack: the places whose levels it brought
    some = (o, L) =>
      JSON.parse(JSON.stringify(Object.fromEntries(L.filter(k => o[k] !== undefined).map(k => [k, o[k]]))));
  const drop = pack => {
    if (typeof pack !== "string" || !PACK.test(pack)) return;
    for (const T of [KINDS, MOVES]) for (const k of Object.keys(T)) if (T[k].pack === pack) delete T[k];
    for (const p of places[pack] || []) delete BUGDATA.wild[p];
    delete places[pack];
  };
  const add = (pack, book, S) => {
    const bad = check(pack, book);
    if (bad.length) return bad;
    drop(pack);
    const moves = book.moves || {},
      kinds = book.kinds || {};
    for (const [w, q] of Object.entries(moves))
      MOVES[pack + ":" + w] = Object.assign(some(q, ["name", "t", "p", "a", "how", "n", "c", "more", "say"]), { pack });
    for (const [w, o] of Object.entries(kinds)) {
      const k = pack + ":" + w,
        q = Object.assign(some(o, FIELDS), { pack });
      q.learns = q.learns.map(([lv, v]) => [lv, full(pack, v, moves)]);
      if (q.grows) q.grows = [full(pack, q.grows[0], kinds), q.grows[1]];
      if (o.model !== undefined) {
        HD_MONS[k] = Object.assign({}, HD_MONS[o.model], o.pal ? { pal: o.pal.slice() } : null);
        MON_FACE[k] = MON_FACE[o.model];
        MON_STANCE[k] = MON_STANCE[o.model];
      }
      // (made anew when one is met, for the colours may be others now)
      delete HD_MONS[k + "_shiny"];
      KINDS[k] = q;
    }
    // (a place that has its levels keeps them)
    places[pack] = Object.keys(book.wild || {}).filter(p => !has(BUGDATA.wild, p));
    for (const p of places[pack]) BUGDATA.wild[p] = book.wild[p].slice();
    if (S) heal(S);
    return [];
  };
  // out they go, and those of them that are mine wait in S.aside. Not while a battle is on: whoever calls this asks BUGS.on first
  const remove = (pack, S) => {
    drop(pack);
    if (S) heal(S);
  };

  return {
    KINDS,
    MOVES,
    NATURES,
    TOP,
    MOVE,
    NAME,
    LINES,
    BOUTS,
    ID,
    newId,
    can,
    next,
    make,
    all,
    heal,
    sound,
    receive,
    check,
    add,
    remove,
  };
})();
