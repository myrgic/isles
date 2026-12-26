// Your critters as pets: how one is, how close you are, and what it brings from a trip it went on while nobody played. Only the working out: no page, no save, no dice and no clock of its own, so that a phone or a watch can do the very same (docs/rfcs/pets.md). bag.js shows it, isles.js keeps it in S.pets and pays out what is brought. Author: Cog.
//
// What is kept is what somebody did, and when: a list of acts. How a pet is follows from them, the same wherever it is worked out, and two lists from two devices are laid together and are one (join). Whole numbers only, for the same reason.
//   an act {t: minutes since 1970, d: which device, n: its how manieth, id: which pet, a: pat | feed | play | send | call, w: where to}
//   {base: what older acts came to, upto: until when, acts}. In the base, count: {device: its next n}, so that no n is ever used twice: d and n together are an act's name, and that of the trip it began
"use strict";
const PET = (() => {
  const FULL = 100,
    // so many minutes to lose one of a hundred, and what is never gone below: nobody goes hungry here for being left alone
    SLOW = { food: 9, joy: 12 },
    LOW = 25,
    // how much an act does, and for how long the same one does no more for how close you are
    DOES = {
      pat: { joy: 12, close: 1, wait: 20 },
      feed: { food: 60, joy: 4, close: 2, wait: 180 },
      play: { joy: 45, food: -8, close: 3, wait: 120 },
    },
    // how close it takes for each heart
    HEARTS = [6, 20, 45, 80, 130],
    // a trip: one find in so many minutes, and no more than so many: a night, and not a week
    EACH = 20,
    MOST = 36,
    // where to, and what there is of what: out of a hundred. The rest is a nice walk
    PLACES = {
      hearth: { shells: 35, learn: 15, gift: 1 },
      palm: { shells: 60, learn: 10, gift: 1 },
      pine: { shells: 20, learn: 50, gift: 1 },
      ember: { shells: 15, learn: 60, gift: 1 },
      lantern: { shells: 35, learn: 25, gift: 3 },
      loose: { shells: 30, learn: 30, gift: 2 },
    },
    KEEP = 14 * 1440,
    // no more acts than so many are kept, but for those of the last day
    MANY = 400,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    whole = v => Math.floor(v);

  // thirty-two bits out of some words and numbers, the same everywhere
  const hash = (...a) => {
    let h = 0x811c9dc5;
    for (const c of a.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
    return (h ^ (h >>> 15)) >>> 0;
  };

  const none = () => ({ base: { pets: {}, trip: null, done: [], count: {} }, upto: 0, acts: [] }),
    fresh = t => ({ food: 70, joy: 60, at: t, close: 0, last: {} }),
    // how it is at t, if nothing was done since
    since = (p, t) => {
      const m = Math.max(0, t - p.at),
        q = Object.assign({}, p, { last: Object.assign({}, p.last), at: Math.max(p.at, t) });
      for (const k in SLOW) q[k] = Math.max(Math.min(p[k], LOW), p[k] - whole(m / SLOW[k]));
      return q;
    },
    hearts = p => HEARTS.filter(n => p.close >= n).length,
    // which comes first: by the time, and in one minute by the device and its count
    order = (a, b) => a.t - b.t || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) || a.n - b.n;

  // what a trip has brought until t
  const finds = (trip, t) => {
    const n = clamp(whole((t - trip.t) / EACH), 0, MOST),
      P = PLACES[trip.w],
      out = { n, full: n >= MOST, shells: 0, learn: 0, gift: 0 };
    for (let i = 0; i < n; i++) {
      const h = hash(trip.id, trip.t, trip.w, i),
        r = h % 100;
      if (r < P.gift)
        out.gift = 1; // (one at most, however long it was out)
      else if (r < P.gift + P.shells) out.shells += 1 + ((h >>> 8) % 3 === 0 ? 1 : 0);
      else if (r < P.gift + P.shells + P.learn) out.learn += 4 + ((h >>> 8) % 5);
    }
    // whoever knows you well looks a little longer
    out.shells += whole((out.shells * trip.hearts) / 10);
    return out;
  };

  // one act on what there was. What makes no sense any more, because of what another device did meanwhile, does nothing
  const step = (s, a) => {
    const p = since(s.pets[a.id] || fresh(a.t), a.t);
    s.pets[a.id] = p;
    const away = s.trip && s.trip.id === a.id;
    if (DOES[a.a]) {
      if (away) return s;
      const q = DOES[a.a],
        l = p.last[a.a];
      for (const k of ["food", "joy"]) if (q[k]) p[k] = clamp(p[k] + q[k], LOW, FULL);
      if (l === undefined || a.t - l >= q.wait) {
        p.close += q.close;
        p.last[a.a] = a.t;
      }
    } else if (a.a === "send") {
      if (!s.trip && Object.hasOwn(PLACES, a.w))
        s.trip = { key: a.d + "/" + a.n, id: a.id, w: a.w, t: a.t, hearts: hearts(p) };
    } else if (a.a === "call" && away) {
      const f = finds(s.trip, a.t);
      s.done.push({ key: s.trip.key, id: a.id, w: s.trip.w, t: s.trip.t, to: a.t, ...f });
      p.close += Math.min(4, whole(f.n / 9));
      s.trip = null;
    }
    return s;
  };
  const copy = v => JSON.parse(JSON.stringify(v));
  // how things are at t: {pets: {id: {food, joy, close, hearts}}, trip: null or {..., finds}, done: what came home}
  const now = (J, t) => {
    const s = J.acts
      .filter(a => a.t <= t)
      .sort(order)
      .reduce(step, copy(J.base));
    for (const id in s.pets) {
      s.pets[id] = since(s.pets[id], t);
      s.pets[id].hearts = hearts(s.pets[id]);
    }
    if (s.trip) s.trip.finds = finds(s.trip, t);
    return s;
  };
  const one = (J, id, t) => {
    const p = now(J, t).pets[id] || fresh(t);
    p.hearts = hearts(p);
    return p;
  };

  // is it an act at all? It may come from a file or from another device
  const sound = a =>
    !!a &&
    Number.isInteger(a.t) &&
    a.t > 0 &&
    a.t < 1e8 &&
    Number.isInteger(a.n) &&
    a.n >= 0 &&
    [a.d, a.id].every(v => typeof v === "string" && /^[\w-]{1,24}$/.test(v)) &&
    (Object.hasOwn(DOES, a.a) || a.a === "call" || (a.a === "send" && Object.hasOwn(PLACES, a.w)));
  // two lists are one: everything that is in either, once. What is older than what the further one has settled is settled
  // (till: nothing later than this, for a clock that runs years ahead would hold everybody else's up)
  const join = (a, b, till = 1e8) => {
    // (which goes first must not depend on who asks: the further one, and of two that are as far, whichever is written so)
    const further = a.upto - b.upto || (JSON.stringify(a.base) > JSON.stringify(b.base) ? 1 : -1),
      [f, o] = further > 0 ? [a, b] : [b, a],
      by = new Map();
    for (const q of [...f.acts, ...o.acts]) {
      if (!sound(q) || q.t <= f.upto || q.t > till) continue;
      const k = q.d + "/" + q.n,
        p = by.get(k);
      // (the same act at two times: one of the clocks was put right since, and that is the earlier)
      if (!p || q.t < p.t) by.set(k, q);
    }
    const base = copy(f.base);
    for (const d in o.base.count) base.count[d] = Math.max(base.count[d] || 0, o.base.count[d]);
    return { base, upto: f.upto, acts: [...by.values()].sort(order) };
  };
  const next = (J, d) => J.acts.reduce((m, q) => (q.d === d ? Math.max(m, q.n + 1) : m), J.base.count[d] || 0);
  // what is long past becomes what it came to, and trips that came home then are forgotten. Only whoever pays out does this, and only after paying: the rest take it over with join
  const settle = (J, t) => {
    const all = J.acts.slice().sort(order),
      upto = Math.max(t - KEEP, all.length > MANY ? Math.min(t - 1440, all[all.length - MANY - 1].t) : 0);
    if (!all.some(a => a.t <= upto)) return J;
    const old = all.filter(a => a.t <= upto),
      base = old.reduce(step, copy(J.base));
    for (const a of old) base.count[a.d] = Math.max(base.count[a.d] || 0, a.n + 1);
    base.done = base.done.filter(q => q.to > upto);
    return { base, upto, acts: all.filter(a => a.t > upto) };
  };
  // the clock was ahead and has been put right: whatever is still to come was done now. Otherwise nothing anybody does would count until then
  const right = (J, t) => {
    for (const a of J.acts) a.t = Math.min(a.t, t);
    if (J.upto < t) return J;
    J.upto = t - 1;
    const B = J.base;
    for (const p of Object.values(B.pets)) {
      p.at = Math.min(p.at, t);
      for (const k in p.last) p.last[k] = Math.min(p.last[k], t);
    }
    if (B.trip) B.trip.t = Math.min(B.trip.t, t);
    for (const q of B.done) q.to = Math.min(q.to, t);
    return J;
  };
  // whatever a save holds, as something the rest can work with: what isn't as it should be is left out
  const heal = x => {
    const J = none(),
      num = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
      time = v => num(v, 0, 1e8),
      name = v => typeof v === "string" && /^[\w-]{1,24}$/.test(v),
      key = v => typeof v === "string" && /^[\w-]{1,24}\/\d+$/.test(v),
      obj = v => (v && typeof v === "object" ? v : {}),
      list = v => (Array.isArray(v) ? v : []);
    x = obj(x);
    J.acts = list(x.acts).filter(sound);
    const B = obj(x.base);
    if (!time(x.upto)) return J;
    J.upto = x.upto;
    for (const [id, p] of Object.entries(obj(B.pets)))
      if (name(id) && p && num(p.food, 0, FULL) && num(p.joy, 0, FULL) && num(p.close, 0, 1e6) && time(p.at)) {
        const last = Object.entries(obj(p.last)).filter(([k, v]) => Object.hasOwn(DOES, k) && time(v));
        J.base.pets[id] = { food: p.food, joy: p.joy, at: p.at, close: p.close, last: Object.fromEntries(last) };
      }
    const trip = q => q && key(q.key) && name(q.id) && Object.hasOwn(PLACES, q.w) && time(q.t);
    if (trip(B.trip) && num(B.trip.hearts, 0, HEARTS.length)) J.base.trip = B.trip;
    J.base.done = list(B.done).filter(
      q => trip(q) && time(q.to) && [q.shells, q.learn, q.gift].every(v => num(v, 0, 1000)),
    );
    for (const [d, n] of Object.entries(obj(B.count))) if (name(d) && num(n, 0, 1e9)) J.base.count[d] = n;
    return J;
  };
  // one more. t never goes back, whatever the clock says, or what was done later would come first (a clock that was ahead is right's business)
  const act = (J, d, t, id, a, w) => {
    const q = { t: J.acts.reduce((m, q) => Math.max(m, q.t), Math.max(t, J.upto + 1)), d, n: next(J, d), id, a };
    if (w) q.w = w;
    if (!sound(q)) return null;
    J.acts.push(q);
    return q;
  };
  return { PLACES, DOES, HEARTS, EACH, MOST, FULL, LOW, none, now, one, act, join, settle, right, heal, sound, hash };
})();
