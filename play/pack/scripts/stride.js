// Feet, and what they leave: each time a foot comes down (src/b3dbody.js says when, and where) it is heard for what it stands on, kicks something up, and leaves its print: paws, claws, a bird's toes or a sole. Sand keeps one for a while, snow for longer, and the surf takes it. Whoever has been in the water leaves wet ones on boards and stone.
// Before this a sound came by the clock of the walk, and only for the player. For a script: STRIDE.prints, STRIDE.count. Author: wingnut.
"use strict";
const STRIDE = (() => {
  // whose foot is what (a made character: by what it wears). None: a sole. Cog floats
  const FEET = { vroku: "paw", rince: "claw", duke: "bird" },
    SHAPE = { sole: 26, paw: 27, claw: 28, bird: 29 },
    // how long a print stays, how dark it is and of what colour
    KEEP = { sand: [46, 0.62, [0.42, 0.29, 0.15]], shore: [26, 0.68, [0.27, 0.21, 0.14]], snow: [110, 0.78, [0.36, 0.52, 0.8]], grass: [6, 0.3, [0.08, 0.2, 0.06]], wet: [11, 0.45, [0.08, 0.1, 0.15]] }, // prettier-ignore
    MOST = 240,
    REACH = 95;
  let H = null,
    A = null,
    T = 0,
    count = 0,
    soon = 0,
    side = new WeakMap(),
    prints = [],
    bits = [];
  const rnd = (a, b) => a + Math.random() * (b - a),
    footOf = b => {
      if (FEET[b.name]) return FEET[b.name];
      const q = MADE.of(b.name),
        L = q && q.look && q.look.part;
      return L && L.shoes === "paws" ? "paw" : "sole";
    };
  // what there is under a foot
  const under = (b, x, z) => {
    const I = H.isles;
    if (AWAY.on) return "stone";
    if (INDOORS.inside) return "wood";
    if (SWIM.on && b === A.st.me) return null;
    if (b.y < I.SEA - 0.1) return "water";
    const g = I.h(x, z);
    if (b.deck || (b.y > 0.5 && g < 0.2) || b.y > g + 1.6) return "wood";
    if (WINTER.on() && g > 0.3 && Math.hypot(x - H.ember.x, z - H.ember.z) > H.ember.r + 6) return "snow";
    const i = I.at(x, z, 1.8),
      e = i ? I.out(i, x, z) : 1;
    if (g < I.SEA + 1.7) return "shore";
    if (i && i.id === "frost") return "snow";
    if (i && i.id === "ember") return "rock";
    return i && e < 0.76 && i.id !== "palm" ? "grass" : "sand";
  };
  const bit = q => bits.length < 260 && bits.push(Object.assign({ t: 0, l: 0.6, g: 14, k: 1, a: 1 }, q));
  // a foot comes down at x, z, turned to yaw. f: how hard (a stroll .5, a run 1.3, a jump 2)
  const land = (b, x, z, yaw, f, n) => {
    const on = under(b, x, z),
      I = H.isles,
      me = b === A.st.me,
      k = Math.min(1.7, (b.size || 15) / 16),
      y = on === "wood" || on === "stone" ? b.y : on === "water" ? I.SEA : Math.abs(I.h(x, z) - b.y) < 2 ? I.h(x, z) : b.y; // prettier-ignore
    if (!on) return;
    count++;
    const v = me ? 1 : 0.55 * Math.max(0, 1 - Math.hypot(x - A.st.me.x, z - A.st.me.z) / 80) ** 1.6;
    // (with a crowd about not every foot is heard)
    if (me || (soon <= 0 && v > 0.03)) {
      SOUND.step(on, f, v, k);
      if (!me) soon = 0.07;
    }
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      run = f > 0.95;
    // ---- what flies up
    if (on === "water") {
      b.wet = 1;
      H.ring(x, z);
      for (let i = 0; i < (run ? 16 : 8); i++) bit({ s: 7, p: [x, I.SEA + 0.2, z], v: [s * rnd(0, 5) * f + rnd(-4, 4) * f, rnd(5, 11) * (0.5 + 0.5 * f), c * rnd(0, 5) * f + rnd(-4, 4) * f], r: rnd(0.4, 0.95) * k, c: [0.86, 0.97, 1], g: 26 }); // prettier-ignore
      return;
    }
    const DUST = {
      sand: [0.96, 0.88, 0.68],
      rock: [0.44, 0.38, 0.38],
      snow: [0.95, 0.97, 1],
      stone: [0.7, 0.68, 0.66],
    }[on];
    if (DUST && (run || on === "snow"))
      for (let i = 0; i < (run ? 4 : 2); i++) bit({ s: 4, p: [x + rnd(-0.5, 0.5), y + 0.35, z + rnd(-0.5, 0.5)], v: [-s * rnd(1, 5) * f + rnd(-1.2, 1.2), rnd(0.8, 2.4), -c * rnd(1, 5) * f + rnd(-1.2, 1.2)], r: rnd(0.45, 0.85) * k, c: DUST, g: -1, l: rnd(0.4, 0.7), a: 0.75, grow: 1.6 }); // prettier-ignore
    if (run && (on === "sand" || on === "shore" || on === "snow"))
      for (let i = 0; i < 5; i++) bit({ s: 15, p: [x, y + 0.2, z], v: [-s * rnd(2, 8) + rnd(-2, 2), rnd(3, 8), -c * rnd(2, 8) + rnd(-2, 2)], r: rnd(0.1, 0.2) * k, c: on === "snow" ? [1, 1, 1] : on === "shore" ? [0.62, 0.52, 0.36] : [0.92, 0.82, 0.58], g: 30 }); // prettier-ignore
    if (on === "grass" && f > 0.75)
      for (let i = 0; i < (run ? 4 : 1); i++) bit({ s: 5, p: [x, y + 0.3, z], v: [-s * rnd(1, 6) + rnd(-2, 2), rnd(4, 8), -c * rnd(1, 6) + rnd(-2, 2)], r: rnd(0.18, 0.32) * k, c: [0.42, 0.72, 0.24], g: 15, l: 0.8, turn: rnd(-9, 9) }); // prettier-ignore
    // ---- and what is left
    const wet = (b.wet || 0) > 0.05 && (on === "wood" || on === "rock" || on === "stone"),
      K = KEEP[wet ? "wet" : on];
    if (!K || AWAY.on || (b.deck && !wet) || H.g.aboard) return;
    prints.push({ x, z, y: y + 0.14, w: yaw, s: SHAPE[footOf(b)], k, n, t: 0, l: K[0], a: K[1] * (wet ? b.wet : 1), c: K[2], in: INDOORS.inside, tide: on === "shore" }); // prettier-ignore
    if (prints.length > MOST) prints.shift();
  };
  const tick = dt => {
    T += dt;
    soon -= dt;
    const m = A.st.me,
      gone = WYRM.up || (H.g.riding !== null && !DECK.at) || (SWIM.on && !SWIM.on.top);
    for (const b of [
      m,
      ...A.st.herd,
      ...[...TOGETHER.people.values()].map(p => p.b && !p.place && p.b).filter(Boolean),
    ]) {
      if (b.wet) b.wet = Math.max(0, b.wet - dt * 0.13);
      if (b.fly || b.rider || RESIDENTS.floats(b.name) || (b === m && gone)) continue;
      if (b !== m && Math.hypot(b.x - m.x, b.z - m.z) > REACH) continue;
      let q = side.get(b);
      if (!q) side.set(b, (q = { up: [false, false], air: 0 }));
      // off the ground, and down again on both
      const air = b.air > 0.1 ? b.air : 0;
      if (q.air && !air && q.high > 1.2) {
        const c = Math.cos(b.yaw),
          s = Math.sin(b.yaw);
        for (const e of [-1, 1]) land(b, b.x + c * e * 1.1, b.z - s * e * 1.1, b.yaw, 2, e > 0 ? 1 : 0);
        q.high = 0;
      }
      q.high = air ? Math.max(q.high || 0, air) : 0;
      q.air = air;
      const ft = b.body && b.body.ft;
      if (!ft || air) continue;
      for (let i = 0; i < 2; i++) {
        const g = ft[i] && ft[i].g;
        if (!g) q.up[i] = false;
        else {
          if (q.up[i] && !g.up) land(b, g.P[0], g.P[2], g.yaw, 0.45 + Math.min(0.95, (b.pace || 0) * 0.026), i);
          q.up[i] = g.up;
        }
      }
    }
    for (let i = prints.length - 1; i >= 0; i--) {
      const p = prints[i];
      // (the surf takes what lies in its way)
      p.t += dt * (WEATHER.puddles > 0.4 && p.s !== 0 ? 1.8 : 1);
      if (p.t > p.l) prints.splice(i, 1);
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      if ((p.t += dt) > p.l) bits.splice(i, 1);
      else {
        p.v[1] -= p.g * dt;
        for (let j = 0; j < 3; j++) p.p[j] += p.v[j] * dt;
        if (p.g < 0) for (const j of [0, 2]) p.v[j] *= 1 - 3 * dt;
      }
    }
  };
  const scene = (s, o) => {
    if (AWAY.on || SWIM.under) return;
    const e = s.cam ? s.cam.eye : [A.st.me.x, 0, A.st.me.z];
    for (const p of prints) {
      if (p.in !== INDOORS.inside) continue;
      const d = Math.hypot(p.x - e[0], p.z - e[2]);
      if (d > 170) continue;
      const u = p.t / p.l,
        a = p.a * Math.min(1, p.t * 12) * (1 - u * u) * (1 - Math.max(0, (d - 110) / 60));
      // (u of the picture runs across the foot, the inner side of a left one to its right)
      o.dot([p.x, p.y, p.z], 1.12 * p.k, p.c, a, { s: p.s, lie: 1, r: -p.w, k: 1.45, add: -1 });
    }
    for (const p of bits) {
      const u = p.t / p.l;
      o.dot(p.p, p.r * (1 + (p.grow || 0) * u), p.c, p.a * (1 - u * u), { s: p.s, r: (p.turn || 0) * p.t, add: -1 });
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      prints = [];
      bits = [];
      side = new WeakMap();
    },
    tick,
    scene,
    get prints() {
      return prints;
    },
    get count() {
      return count;
    },
  };
})();
