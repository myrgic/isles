// Critters of those who live here and are played by an agent: each has a team and a jar of its own, catches what is about near it, and plays at the round table, all in words (duel.js has the rules). What it catches is its own, never the player's. The seat (seat.js) hands on what its agent asks for; nothing here says whether that agent may. Kept in S.keepers: {who: {team, box, seen, got, won}}, each like S.bugs. Author: Cog.
//
//   KEEPERS.look(who, b)        how it stands and what can be done, in words. b: its body
//   KEEPERS.does(who, b, what)  one of those. {ok, text}
"use strict";
const KEEPERS = (() => {
  // how near one has to be to a critter, and to the round table
  const NEAR = 26,
    TABLE = 40,
    // (a battle that nobody goes on with is over after so long)
    IDLE = 10 * 6e4,
    // how many wait at home
    MOST = 60,
    ID = { test: v => typeof v === "string" && /^[\w-]{1,24}$/.test(v) && !(v in {}) };
  let H = null,
    n = 0;
  const lately = new Map(), // the record of the last battle of each, until the page is closed
    on = new Map(), // who is in the middle of what: {bout, wild, foe, t}
    ids = new WeakMap(),
    nm = m => DUEL.nm(m),
    kind = m => BUGDATA.bugs[m.k];
  const book = who => {
    const obj = v => !!v && typeof v === "object" && !Array.isArray(v),
      all = obj(H.S.keepers) ? H.S.keepers : (H.S.keepers = {});
    // (a save may hold anything, and a pack may have come or gone since)
    const S = (all[who] = CRITTERS.heal(Object.hasOwn(all, who) ? all[who] : null));
    // everybody has one to begin with
    if (!S.team.length) {
      const L = BUGDATA.first,
        m = CRITTERS.make(L[[...who].reduce((a, c) => a + c.charCodeAt(0), 0) % L.length], 5);
      m.from = { on: CLOCK.now(), at: "hearth", how: "first" };
      S.team.push(m);
      S.seen[m.k] = S.got[m.k] = 1;
    }
    return S;
  };
  const about = b =>
      BUGS.wild
        .filter(w => !w.met && kind(w))
        .map(w => ({ w, d: Math.hypot(w.b.x - b.x, w.b.z - b.z) }))
        .filter(q => q.d < NEAR)
        .sort((p, q) => p.d - q.d)
        .map(q => {
          if (!ids.has(q.w)) ids.set(q.w, ++n);
          return { n: ids.get(q.w), w: q.w };
        }),
    atTable = b => Math.hypot(b.x - H.table.x, b.z - H.table.z) < TABLE,
    // who can be played: those who bring some to the table, and other keepers
    rivals = who => [
      ...BUGDATA.table.map(f => f.who).filter(f => f !== who && !Object.hasOwn(H.S.keepers || {}, f)),
      ...Object.keys(H.S.keepers || {}).filter(f => f !== who && ID.test(f)),
    ],
    called = m => (m.s ? "a shiny " + kind(m).name : DUEL.a1(kind(m).name)) + ", level " + m.lv;
  const now = who => {
    const q = on.get(who);
    if (q && (CLOCK.now() - q.t > IDLE || !q.bout.sound())) on.delete(who);
    return on.get(who) || null;
  };
  // (names come out of packs and saves: a line is a line, and none of them can look like something on offer)
  const plain = t => String(t).replace(/\s+/g, " ").slice(0, 240),
    list = q => ["You can:", ...q.map(c => "- " + plain(c.do + " (" + c.say + ")"))];
  const options = (who, b) => {
    const q = now(who);
    if (q) return q.bout.can();
    const S = book(who);
    return [
      ...(S.box.length < MOST ? about(b) : [])
        .filter(q => !q.w.s)
        .map(({ n, w }) => ({
          do: "catch " + n,
          say: called(w) + ", " + kind(w).t,
        })),
      ...(atTable(b)
        ? rivals(who).map(f => ({
            do: "play " + f,
            say: "practice against a copied team at the round table, not a live challenge",
          }))
        : []),
      ...S.team.slice(1).map(m => ({ do: "front " + m.id, say: "put " + nm(m) + " in front" })),
      ...S.box.slice(-12).map(m => ({ do: "take " + m.id, say: "take " + nm(m) + ", level " + m.lv + ", along" })),
      ...S.box.slice(-12).map(m => ({ do: "free " + m.id, say: "let " + nm(m) + ", level " + m.lv + ", go" })),
    ];
  };
  const look = (who, b) => {
    if (!ID.test(who)) return "Nobody is called that.";
    const q = now(who),
      S = book(who),
      can = options(who, b);
    // (one in odd colours is seldom, and came for whoever plays: it is pointed out, and left to them)
    const rare = q ? [] : about(b).filter(q => q.w.s);
    return (
      q
        ? [
            ...(q.foe ? ["Practice bout against a copied team; nobody else is taking turns."] : []),
            plain(q.bout.view()),
            ...list(can),
          ]
        : [
            plain("With you: " + S.team.map(m => nm(m) + ", level " + m.lv + ", " + kind(m).t).join("; ") + "."),
            S.box.length
              ? "At home: " + S.box.length + (S.box.length < MOST ? "." : ". No more fit: let some go first.")
              : "",
            ...rare.map(q => plain("Near you is " + called(q.w) + ". That one is for the player: tell them!")),
            ...(can.length ? list(can) : ["No critters near you, and the round table is on Hearth Isle."]),
          ]
    )
      .filter(Boolean)
      .join("\n");
  };
  const ended = (who, q) => {
    on.delete(who);
    lately.set(who, q.bout.record());
    const S = book(who),
      m = q.wild,
      r = q.bout.over,
      name = H.name(who);
    if (r === "caught") {
      m.from = { on: CLOCK.now(), at: q.at, how: "caught" };
      (S.team.length < DUEL.TEAM ? S.team : S.box).push(m);
      S.got[m.k] = 1;
      LOG.write("critter", name + " caught " + called(m) + ".", { who, kind: m.k, level: m.lv });
    } else if (q.foe && (r === "won" || r === "lost")) {
      if (r === "won") S.won[q.foe] = (S.won[q.foe] || 0) + 1;
      LOG.write(
        "battle",
        name + " " + r + " a practice bout against a copy of " + H.name(q.foe) + "'s team at the round table.",
        {
          who,
          won: r === "won",
        },
      );
    }
    H.keep();
  };
  const does = (who, b, what) => {
    if (!ID.test(who)) return { ok: false, text: "Nobody is called that." };
    const todo = String(what).trim().replace(/\s+/g, " "),
      [a, w] = todo.split(" ");
    if (!options(who, b).some(q => q.do === todo))
      return { ok: false, text: "That can't be done now.\n" + look(who, b) };
    const S = book(who),
      begin = (o, more) => on.set(who, Object.assign({ bout: RECORD.begin(o), t: CLOCK.now(), at: H.at(b) }, more));
    let out = [];
    if (a === "catch") {
      const { w: q } = about(b).find(q => q.n === +w),
        m = CRITTERS.make(q.k, q.lv, q.s);
      // (from now on it is this one's: nobody else meets it as well)
      BUGS.taken(q);
      S.seen[m.k] = 1;
      begin({ team: S.team, wild: m, on: q.like || "" }, { wild: m });
      out = ["You meet " + called(m) + "."];
    } else if (a === "play") {
      const f = BUGDATA.table.find(f => f.who === w),
        foes = Object.hasOwn(H.S.keepers, w)
          ? // (copies: nobody learns, eats or grows from a battle they aren't played in)
            book(w).team.map(m => ({ ...m, m: m.m.slice(), holds: undefined }))
          : f.team.map(([k, lv]) => CRITTERS.make(k, lv));
      for (const m of foes) S.seen[m.k] = 1;
      begin({ team: S.team, foes, who: H.name(w) }, { foe: w });
      out = [
        "Practice bout against a copied team, not a live challenge. " +
          H.name(w) +
          "'s copy tips out " +
          nm(foes[0]) +
          ".",
      ];
    } else if (a === "front") {
      S.team.unshift(
        ...S.team.splice(
          S.team.findIndex(m => m.id === w),
          1,
        ),
      );
      out = [nm(S.team[0]) + " goes in front."];
    } else if (a === "take") {
      const [m] = S.box.splice(
        S.box.findIndex(m => m.id === w),
        1,
      );
      if (S.team.length >= DUEL.TEAM) S.box.push(S.team.pop());
      S.team.push(m);
      out = [nm(m) + " comes along."];
    } else if (a === "free") {
      const [m] = S.box.splice(
        S.box.findIndex(m => m.id === w),
        1,
      );
      out = [nm(m) + " is off into the grass, and doesn't look back."];
    } else {
      const q = now(who);
      out = q.bout.act(todo);
      q.t = CLOCK.now();
      if (q.bout.over) ended(who, q);
    }
    H.keep();
    return { ok: true, text: out.map(plain).join("\n") + "\n\n" + look(who, b) };
  };
  return {
    // h: {S, keep, name: what somebody is called, table: {x, z}, at: which island a body is on}
    start: h => (H = h),
    look,
    does,
    book,
    atTable,
    // in the middle of a battle: its body should stay where it is
    busy: who => !!now(who),
    // the record of the last battle it saw to the end (record.js), or null
    last: who => lately.get(who) || null,
  };
})();
