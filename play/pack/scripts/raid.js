// Rince City (mmo.js) for several at once: those of us who are in the city fight the same mobs. One of the pages runs them, whoever was there first, and tells the others ten times in a second and a half what stands where; the others show that, and say whom they hit. Each page looks after its own player alone: how much it hurts, what they learn and find. When whoever runs it leaves, looks away or sits down to a battle between critters, the lowest number of those who are left goes on from what they last heard.
// The messages, {t: "city", a, ...}, by way of together.js: me (how I am), mobs (what stands where), hit (I hit one of yours), hurt (one of mine hit you), floor (what a big one is about to do, where), cry, dead (and who had a hand in it). All of it is somebody else's word and is held to a range here. Author: Cog.
"use strict";
const RAID = (() => {
  const EVERY = 0.15, // how often the mobs near somebody are told of
    WHOLE = 2, // and all of them
    LOST = 4, // so long without a word, and whoever ran it doesn't
    NEAR = 190,
    TERMS = 1e6;
  let G = null, // the game: what mmo.js hands over
    lead = true, // it runs here
    chief = null, // whose page it runs on, if not here
    term = 0, // how often it has changed hands: the newest holds
    quiet = 0,
    ran = 0, // how long it has run here
    mobT = 0,
    meT = 0,
    blows = 0;
  const num = (v, a, b) => typeof v === "number" && v >= a && v <= b,
    int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
    r1 = v => Math.round(v * 10) / 10;
  // whoever of my friends is in the city as well
  const mates = () => (AWAY.id === "city" ? [...TOGETHER.people.values()].filter(p => p.b && TOGETHER.here(p)) : []),
    of = p => p.raid || (p.raid = { lv: 1, hp: 1, down: false, busy: false, blows: null, lunge: 0, whole: 0 }),
    // somebody who can be gone for
    up = p => !of(p).down && !p.sleepy,
    tell = (p, m, fast) => TOGETHER.to(p.id, Object.assign({ t: "city" }, m), fast),
    all = m => {
      if (lead) for (const p of mates()) tell(p, m);
    };
  const take = () => {
    lead = true;
    // (who has only just come in and heard nobody yet has no claim: whoever ran it all along goes on with it)
    if (chief !== null) term = Math.min(TERMS, term + 1);
    chief = null;
    ran = 0;
    G.take();
  };
  const me = (dt, busy) => {
    if ((meT -= dt) > 0) return;
    meT = 0.25;
    const q = G.me();
    for (const p of mates())
      tell(
        p,
        { a: "me", lv: q.lv, hp: Math.round(q.hp * 100) / 100, d: q.down || busy ? 1 : 0, b: busy ? 1 : 0, n: blows },
        true,
      );
  };
  const tick = dt => {
    for (const p of TOGETHER.people.values()) if (!TOGETHER.here(p)) p.raid = null;
    // (a city that has gone on for a while counts for more than one that somebody has begun just now, having heard of no other)
    if (lead && !term && (ran += dt) > LOST * 2) term = 1;
    const L = mates();
    for (const p of L) of(p).lunge = Math.max(0, of(p).lunge - dt * 3.4);
    if (!L.length) {
      if (!lead) take();
      return;
    }
    me(dt, false);
    quiet += dt;
    if (!lead) {
      const c = L.find(p => p.id === chief);
      if (chief === null ? quiet < 2 : c && !of(c).busy && quiet < LOST) return;
      const first = Math.min(TOGETHER.id, ...L.filter(p => p.id !== chief && !p.sleepy && !of(p).busy).map(p => p.id));
      if (first === TOGETHER.id || quiet > LOST * 2) take();
      return;
    }
    if ((mobT -= dt) > 0) return;
    mobT = EVERY;
    for (const p of L) {
      const q = of(p),
        whole = (q.whole -= EVERY) <= 0;
      if (whole) q.whole = WHOLE;
      tell(
        p,
        {
          a: "mobs",
          v: term,
          w: whole ? 1 : 0,
          L: G.list(whole ? null : m => Math.hypot(m.b.x - p.b.x, m.b.z - p.b.z) < NEAR, idOf),
        },
        true,
      );
    }
  };
  // whom one of them is after, as a number, and back
  const idOf = on => (!on ? -1 : typeof on === "object" && TOGETHER.people.get(on.id) === on ? on.id : TOGETHER.id),
    whoIs = i => (i === TOGETHER.id ? "me" : mates().find(p => p.id === i) || null);

  const mob = q =>
    Array.isArray(q) &&
    int(q[0], 1, 1e9) &&
    typeof q[1] === "string" &&
    int(q[2], 1, 40) &&
    [3, 4, 10, 11].every(i => num(q[i], -400, 400)) &&
    num(q[5], -1e4, 1e4) &&
    num(q[6], 0, 1e6) &&
    num(q[7], 1, 1e6) &&
    int(q[8], -1, 9) &&
    int(q[12], 0, 15);
  // what each thing on the floor is made of: the ranges of its numbers
  const FLOOR = {
    circle: [
      [-400, 400],
      [-400, 400],
      [1, 40],
      [1, 16],
      [0, 3],
    ],
    lane: [
      [-100, 100],
      [1, 20],
      [5, 120],
      [1, 20],
      [0, 3],
      [-400, 400],
      [-400, 400],
    ],
    wave: [
      [0, 16],
      [-400, 400],
      [-400, 400],
    ],
  };
  const heard = (i, m) => {
    const p = mates().find(p => p.id === i);
    if (!p || !G) return;
    const q = of(p);
    if (m.a === "me") {
      if (!int(m.lv, 1, 40) || !num(m.hp, 0, 1)) return;
      if (q.blows !== null && m.n !== q.blows) q.lunge = 1;
      Object.assign(q, { lv: m.lv, hp: m.hp, down: m.d === 1, busy: m.b === 1, blows: int(m.n, 0, 255) ? m.n : 0 });
    } else if (m.a === "mobs") {
      if (!int(m.v, 0, TERMS) || !Array.isArray(m.L)) return;
      // (two who came in at the same moment both run it: the one with the lower number goes on)
      if (
        lead
          ? m.v < term || (m.v === term && i > TOGETHER.id)
          : i !== chief && chief !== null && (m.v < term || (m.v === term && i > chief))
      )
        return;
      lead = false;
      chief = i;
      term = m.v;
      quiet = 0;
      G.mirror(m.L.slice(0, 240).filter(mob), m.w === 1, whoIs);
    } else if (m.a === "hit") {
      if (lead && int(m.k, 1, 1e9) && int(m.d, 1, 2000)) G.struck(p, m.k, m.d, m.o !== 1);
    } else if (!lead && i === chief && int(m.k, 1, 1e9)) {
      if (m.a === "hurt" && num(m.d, 0, 600)) G.hurt(m.k, m.d);
      else if (m.a === "cry" && int(m.i, 0, 2)) G.cry(m.k, m.i);
      else if (m.a === "dead" && Array.isArray(m.by)) G.dead(m.k, m.by.includes(TOGETHER.id));
      else if (m.a === "floor" && Object.hasOwn(FLOOR, m.h) && Array.isArray(m.q)) {
        const R = FLOOR[m.h];
        if (m.q.length === R.length && R.every(([a, b], j) => num(m.q[j], a, b))) G.floor(m.k, m.h, m.q);
      }
    }
  };
  return {
    // (g: me, list, mirror, take, struck, hurt, cry, dead, floor)
    begin: g => {
      G = g;
      lead = !mates().length;
      chief = null;
      term = quiet = ran = mobT = meT = 0;
    },
    end: () => {
      G = null;
      lead = true;
      for (const p of TOGETHER.people.values()) p.raid = null;
    },
    tick,
    // I sit over a battle of critters: the others are told, and one of them goes on with it
    rest: dt => me(dt, true),
    heard,
    mates,
    of,
    up,
    get lead() {
      return lead;
    },
    get chief() {
      return chief;
    },
    blow: () => (blows = (blows + 1) % 256),
    // to whoever runs it: I hit that one. own: and not one of those who go with me
    hit: (m, d, own) => {
      const p = mates().find(p => p.id === chief);
      if (p) tell(p, own ? { a: "hit", k: m.n, d } : { a: "hit", k: m.n, d, o: 1 });
    },
    hurt: (p, m, d) => tell(p, { a: "hurt", k: m.n, d: r1(d) }),
    cry: (m, i) => all({ a: "cry", k: m.n, i }),
    dead: (m, by) => all({ a: "dead", k: m.n, by }),
    floor: (m, h, q) => all({ a: "floor", k: m.n, h, q: q.map(v => Math.round(v * 1000) / 1000) }),
  };
})();
