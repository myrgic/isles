// What drifts about on the open sea, between one island and the next: barrels, crates, boards, now and then what is left of a ship with a chest beside it. Gulls go round over it, and those are seen from far off. Whoever comes alongside has it aboard: shells mostly, and now and then something for the boat (boats.js), paint or something carved, that Chips would have wanted money for.
// It lies somewhere else with every tide (three hours). Nobody is told where: S.drift is only {tide, got}. For a script: DRIFT.list. Author: wingnut
"use strict";
const DRIFT = (() => {
  const TAU = Math.PI * 2,
    TIDE = 3 * 3600e3,
    MANY = 16,
    // what a place is made of: [the model, how large, how many shells, how far from the middle]
    BARREL = ["d_barrel", 0.95, 6],
    BOARD = ["d_plank", 1.0, 0],
    CRATE = ["i_crate", 1.0, 9],
    TIN = ["d_tin", 1.05, 0],
    CHEST = ["d_chest", 1.15, 45],
    KINDS = [
      { of: [BARREL, BARREL, BOARD, BARREL], often: 5 },
      { of: [CRATE, BARREL, BOARD, CRATE], often: 4 },
      { of: [TIN, BOARD, BARREL], often: 3 },
      { of: [CHEST, BOARD, CRATE, BOARD, BARREL, TIN], often: 2, mast: 1 },
    ];
  let H = null,
    A = null,
    T = 0,
    tide = -1,
    list = [],
    bits = []; // what is on its way aboard: {n, k, p, from, t, f}
  const mine = () => H.S.drift || (H.S.drift = { tide: 0, got: [] });
  const dice = seed => () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5) | 0;
    return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
  };
  const lay = now => {
    tide = now;
    const I = H.isles,
      r = dice(now * 7919 + 13),
      S = mine();
    if (S.tide !== now || !Array.isArray(S.got)) Object.assign(S, { tide: now, got: [] });
    list = [];
    const all = KINDS.reduce((a, q) => a + q.often, 0);
    for (let n = 0; n < 400 && list.length < MANY; n++) {
      const a = r() * TAU,
        d = 560 + (I.charted * 0.58 - 560) * r(),
        x = Math.sin(a) * d,
        z = Math.cos(a) * d;
      let w = r() * all;
      const kind = KINDS.find(q => (w -= q.often) < 0) || KINDS[0],
        turn = r() * TAU,
        way = r();
      if (I.h(x, z) > -10.5 || I.L.some(i => Math.hypot(i.x - x, i.z - z) < i.r + 230)) continue;
      if (list.some(q => Math.hypot(q.x - x, q.z - z) < 460)) continue;
      const id = list.length;
      list.push({
        id,
        x,
        z,
        mast: kind.mast ? { yaw: turn } : null,
        L: kind.of.map(([n1, k, worth], j) => {
          const b = turn + j * 2.4,
            e = kind.mast ? 15 + j * 3.4 : 4 + j * 4.2;
          return { n: n1, k, worth, id: id * 8 + j, x: x + Math.sin(b) * e, z: z + Math.cos(b) * e, yaw: b * 3 + way, ph: b * 5 };
        }),
      }); // prettier-ignore
    }
  };
  const left = q => q.L.filter(o => !mine().got.includes(o.id));
  // something for the boat that one hasn't got: a tin is paint or cloth or a flag, a chest may be something carved
  const find = chest => {
    const y = H.S.yard,
      L = BOATS.SLOTS.flatMap(s =>
        s.L.filter(q => q[2] > 0 && q[2] <= (chest ? 220 : 140) && typeof q[q.length - 1] !== "function")
          .filter(() => (chest ? /head|mark|rig|deck|aft/ : /paint|cloth|flag|lamp/).test(s.id))
          .filter(q => !(y.own[s.id] || []).includes(q[0]))
          .map(q => [s, q]),
      );
    return L.length ? L[Math.floor(Math.random() * L.length)] : null;
  };
  const take = o => {
    mine().got.push(o.id);
    const m = A.st.me,
      say = (t, x) => H.float(t, m.x, (m.y || 0) + m.size + 5, m.z, x);
    let n = o.worth ? Math.round(o.worth * (0.8 + Math.random() * 0.5)) : 0;
    const f = o.n === "d_tin" || (o.n === "d_chest" && Math.random() < 0.6) ? find(o.n === "d_chest") : null;
    if (f) {
      const [s, q] = f,
        own = H.S.yard.own;
      (own[s.id] || (own[s.id] = [])).push(q[0]);
      H.toast(q[1] + ". Chips can fit it, for nothing.", { paint: "Paint for the boat", cloth: "Sails for the boat", mark: "An emblem for the sails", head: "Something carved for the bow" }[s.id] || "Something for the boat"); // prettier-ignore
      H.log("Fished " + q[1].toLowerCase() + " out of the sea, for the boat.");
      SOUND.prize();
    } else if (o.n === "d_tin") n = 20;
    if (n) {
      H.pay(-n);
      say("+" + n);
    }
    if (!n && !f) say("Boards");
    SOUND.splash ? SOUND.splash(0.5) : SOUND.pop();
    H.keep();
  };
  const tick = dt => {
    T += dt;
    for (const b of bits) {
      b.t += dt / 0.7;
      if (b.t >= 1 && !b.done) {
        b.done = true;
        take(b.o);
      }
    }
    bits = bits.filter(b => b.t < 1);
    if (AWAY.on || H.visiting()) return;
    const now = Math.floor(Date.now() / TIDE);
    if (now !== tide) lay(now);
    const m = A.st.me,
      g = H.g,
      sail = g.aboard && g.riding === null;
    if ((!sail && !SWIM.on) || SAILRACE.on) return;
    for (const q of list) {
      const d = Math.hypot(q.x - m.x, q.z - m.z);
      if (d > 260) continue;
      if (!q.seen && left(q).length) {
        q.seen = true;
        if (!H.S.firsts.drift) {
          H.S.firsts.drift = 1;
          H.toast("Gulls don't go round over nothing. Come alongside and it's yours.", "Something in the water");
        }
      }
      if (d > 130) continue;
      for (const o of left(q)) {
        if (bits.some(b => b.o === o)) continue;
        const l = sail ? H.toHull(H.boat, o) : Math.hypot(o.x - m.x, o.z - m.z) - 5;
        if (l < (sail ? 9 : 3)) bits.push({ o, t: 0, from: where(o) });
      }
    }
  };
  const where = o => {
    const y = H.isles.SEA + SWELL.at(o.x, o.z);
    return [
      o.x + Math.sin(T * 0.3 + o.ph) * 1.2,
      y + Math.sin(T * 1.4 + o.ph) * 0.25,
      o.z + Math.cos(T * 0.26 + o.ph) * 1.2,
    ];
  };
  const scene = (s, out) => {
    if (AWAY.on || H.visiting() || SWIM.under || INDOORS.inside) return;
    const V = A.b3,
      e = s.cam.eye,
      night = H.g.tod === "night",
      far = A.afar(700),
      high = A.afar(1700);
    for (const q of list) {
      const d = Math.hypot(e[0] - q.x, e[2] - q.z);
      if (d > high) continue;
      const L = left(q);
      if (L.length && !night)
        for (let k = 0; k < (q.mast ? 5 : 3); k++) {
          const w = (k % 2 ? -1 : 1) * (0.42 + k * 0.05),
            r = 20 + k * 9,
            a = T * w + k * 2.1 + q.id,
            g = H.thing(
              "dg" + q.id + "_" + k,
              "gull",
              V.trs([q.x + Math.cos(a) * r, 34 + k * 9 + Math.sin(T * 0.5 + k) * 4, q.z + Math.sin(a) * r], Math.atan2(-Math.sin(a) * w, Math.cos(a) * w), [0.95, 0.95, 0.95], 0, -0.34 * Math.sign(w)),
              null,
              {},
              [(T * (5 + k)) % TAU, 0.35 + 0.65 * Math.max(0, Math.sin(T * 0.7 + k * 1.7))],
            ); // prettier-ignore
          g.far = high;
          s.mons.push(g);
        }
      if (d > far) continue;
      const n0 = s.mons.length;
      if (q.mast) s.mons.push(H.thing("dm" + q.id, "d_mast", V.trs([q.x, H.isles.SEA + SWELL.at(q.x, q.z) * 0.4 - 1, q.z], q.mast.yaw + Math.sin(T * 0.21) * 0.05, [1.5, 1.5, 1.5], Math.sin(T * 0.6) * 0.03, 0.1 + Math.sin(T * 0.47) * 0.03))); // prettier-ignore
      for (const o of L) {
        if (bits.some(b => b.o === o)) continue;
        const p = where(o),
          t = [Math.sin(T * 1.1 + o.ph) * 0.13, Math.cos(T * 0.9 + o.ph) * 0.12];
        s.mons.push(
          H.thing("dr" + o.id, o.n, V.trs(p, o.yaw + Math.sin(T * 0.17 + o.ph) * 0.4, [o.k, o.k, o.k], t[0], t[1])),
        );
        // (a ring of small foam about each: it lies in the water, not on it)
        for (let k = 0; k < 5; k++) {
          const a = k * 1.26 + T * 0.2,
            r = 4.4 + Math.sin(T * 1.6 + k * 2 + o.ph) * 0.5;
          out.dot([p[0] + Math.cos(a) * r, p[1] + 0.12, p[2] + Math.sin(a) * r], 0.34, [0.92, 0.98, 1], 0.55, { s: 0 });
        }
      }
      for (let k = n0; k < s.mons.length; k++) s.mons[k].far = far;
    }
    const m = A.st.me;
    for (const b of bits) {
      const u = Math.min(1, b.t),
        to = m.deck ? [m.deck[12], m.deck[13] + 6, m.deck[14]] : [m.x, m.y + 6, m.z],
        p = [0, 1, 2].map(i => b.from[i] + (to[i] - b.from[i]) * u + (i === 1 ? Math.sin(u * Math.PI) * 14 : 0)),
        k = b.o.k * (1 - u * 0.55);
      s.mons.push(H.thing("dt" + b.o.id, b.o.n, V.trs(p, b.o.yaw + u * 5, [k, k, k], u * 4)));
      if (Math.random() < 0.6) out.dot(p, 0.4, [0.8, 0.95, 1], 0.8, { s: 0 });
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      tide = -1;
    },
    tick,
    scene,
    get list() {
      return list;
    },
    left,
  };
})();
