// The waters: every part of the sea has an air and a colour of its own, and one sails out of one into the next without a line between them. Clear turquoise about the palms, ash and coal round Ember Rock, green murk before Soggy Bottom, milk and ice at Cold Comfort. What an hour looks like is said in hours.js; this bends it, so it works at any hour. (Looked at for this: how Sea of Thieves tells its regions apart. The colours and the code are ours.)
// WATERS.of says what each is like, by the island in the middle of it. A new one is a line there; an island without one leaves the sea as the hour has it. Somebody's own island has the water of the one it is like.
//   air: which way the sky and the haze go (red, green, blue, about 1), airy: how far, light: how bright
//   deep, high: the sea's two colours at noon, wet: how far it takes them on, crest: what the light through a wave is multiplied by
//   sea: what the deep of it really looks like at noon, as the shader has it (deep and high are for the light in it and on it)
//   far: how far one sees (1: as ever), clouds: more of them or fewer, dirty: how dark those are, rough: how the sea goes (below 0: calmer), ash: what drifts in the air
// Morning mist lies on the water on every other day, and goes as the sun gets up. By the clock, so the same for all.
// isles.js calls start, tick, scene; hours.js asks dress. WATERS.now for clouds, swell and under water. Author: wingnut.
"use strict";
const WATERS = (() => {
  const H = b3.hex,
    { mix } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    hash = n => {
      const s = Math.sin(n * 127.1 + 74.7) * 43758.5453;
      return s - Math.floor(s);
    },
    lum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11,
    PLAIN = { sea: [0.037, 0.3, 0.5], air: [1, 1, 1], airy: 0, light: 1, deep: H(0x1f7fb0), high: H(0x4cbccc), wet: 0, crest: [1, 1, 1], far: 1, clouds: 0, dirty: 0, rough: 0, ash: 0 }, // prettier-ignore
    is = o => Object.assign({}, PLAIN, o),
    // clear and warm: one sees far, and the light goes right through a wave
    TRADE = is({ sea: [0.008, 0.38, 0.52], air: [0.84, 1.02, 1.1], airy: 0.3, light: 1.04, deep: H(0x0a86ac), high: H(0x3adccc), wet: 0.8, crest: [0.9, 1.18, 1.04], far: 1.2, clouds: -0.08, rough: -0.12 }), // prettier-ignore
    // where nobody has been for a long time
    OLD = is({ sea: [0.02, 0.15, 0.18], air: [0.82, 1.05, 0.98], airy: 0.6, light: 0.88, deep: H(0x0c3e46), high: H(0x3a8a80), wet: 0.85, crest: [0.6, 0.95, 0.85], far: 0.72, clouds: 0.08, dirty: 0.2, rough: 0.15 }), // prettier-ignore
    of = {
      hearth: is(Object.assign({}, TRADE, { airy: 0.15, wet: 0.4, far: 1.08 })),
      palm: TRADE,
      high: TRADE,
      // the north: cold, clean and green
      pine: is({ sea: [0.02, 0.21, 0.25], air: [0.88, 1.03, 1.06], airy: 0.4, light: 0.97, deep: H(0x10505e), high: H(0x3c9a86), wet: 0.8, crest: [0.7, 1, 0.8], clouds: 0.07, rough: 0.12 }), // prettier-ignore
      // ash in the air, coal in the sea
      ember: is({ sea: [0.105, 0.088, 0.088], air: [1.13, 0.99, 0.84], airy: 0.85, light: 0.84, deep: H(0x20272c), high: H(0x6a6a64), wet: 0.94, crest: [8.5, 0.42, 0.29], far: 0.6, clouds: 0.24, dirty: 0.62, rough: 0.22, ash: 1 }), // prettier-ignore
      // milk and ice
      frost: is({ sea: [0.17, 0.4, 0.52], air: [0.92, 1, 1.09], airy: 0.7, light: 1.05, deep: H(0x2a6288), high: H(0xb0d4e0), wet: 0.85, crest: [5, 1.18, 1.12], far: 0.8, clouds: 0.04 }), // prettier-ignore
      // murk: still, green, and one doesn't see the next island
      marsh: is({ sea: [0.088, 0.11, 0.05], air: [0.99, 1.05, 0.78], airy: 0.88, light: 0.76, deep: H(0x1c2a20), high: H(0x5a684c), wet: 0.95, crest: [6.5, 0.58, 0.22], far: 0.48, clouds: 0.2, dirty: 0.4, rough: -0.5 }), // prettier-ignore
      // under Storm's cloud
      gold: is({ sea: [0.11, 0.085, 0.23], air: [1.05, 0.9, 1.17], airy: 0.7, light: 0.86, deep: H(0x24245a), high: H(0x7468a8), wet: 0.92, crest: [9.5, 0.45, 0.78], far: 0.8, clouds: 0.1, dirty: 0.3, rough: 0.2 }), // prettier-ignore
      // blue, and bluer at night
      lantern: is({ sea: [0.015, 0.15, 0.48], air: [0.84, 0.95, 1.15], airy: 0.55, light: 0.94, deep: H(0x10357a), high: H(0x3c8ad0), wet: 0.85, crest: [0.8, 0.9, 1.35], far: 0.95 }), // prettier-ignore
      // late summer
      loose: is({ sea: [0.07, 0.27, 0.27], air: [1.08, 1.01, 0.84], airy: 0.55, light: 1, deep: H(0x1a646a), high: H(0x78b094), wet: 0.75, crest: [2.2, 1.08, 0.72], far: 0.92, rough: -0.08 }), // prettier-ignore
      crown: OLD,
      ears: OLD,
      stair: OLD,
    },
    NUMBERS = ["airy", "light", "wet", "far", "clouds", "dirty", "rough", "ash"],
    LISTS = ["sea", "air", "deep", "high", "crest"],
    now = is({}),
    P = [0, 0, 0],
    DOT = { s: 0, add: 0 },
    SPARK = { s: 0, add: 0.8 };
  let h = null,
    T = 0,
    mist = 0,
    fixed = null, // (for a script: the waters of that island, wherever one is)
    first = true;
  const fade = d => {
    const t = clamp(1 - (d - 120) / 2300);
    return t * t * t * (t * (6 * t - 15) + 10);
  };
  const look = i => of[i.id] || of[i.like] || null;
  // how misty it is of a morning, and of an evening before the marsh
  const misty = () => {
    const t = HOURS.now === null ? 12 : HOURS.now,
      lies = hash(Math.floor((Date.now() - 3 * 36e5) / 864e5)) < 0.5 ? 1 : 0.12;
    return clamp(lies * sm(4.6, 6.1, t) * (1 - sm(7.6, 9.6, t)));
  };
  const at = (x, z) => {
    const W = [];
    let all = 0;
    if (fixed) {
      W.push([of[fixed] || PLAIN, 1]);
      all = 1;
    } else
      for (const i of h.isles.L) {
        const q = look(i),
          // (whole about the island, and then less and less for more than a mile: one never sees where it begins)
          w = q ? fade(Math.hypot(i.x - x, i.z - z) - i.r) : 0;
        if (w > 0.004) W.push([q, w]);
      }
    // (whose water one is in says most: the others come into it only toward the middle between two, and there they weigh the same. Smooth everywhere)
    if (!fixed) {
      let sum = 0,
        none = 1;
      for (const q of W) ((none *= 1 - q[1]), (q[1] = q[1] ** 4), (sum += q[1]));
      all = 1 - none;
      for (const q of W) q[1] *= all / (sum || 1);
    }
    const k = 1,
      rest = 1 - all,
      out = {};
    for (const n of NUMBERS) out[n] = W.reduce((s, [q, w]) => s + q[n] * w * k, PLAIN[n] * rest);
    for (const n of LISTS) out[n] = [0, 1, 2].map(j => W.reduce((s, [q, w]) => s + q[n][j] * w * k, PLAIN[n][j] * rest)); // prettier-ignore
    return out;
  };
  // a colour, gone that way, as light as it was (times light)
  const bend = (c, k = 1) => {
    const y = lum(c) * now.light;
    return c.map((v, j) => v + (y * now.air[j] - v) * now.airy * k);
  };
  return {
    of,
    now,
    start: q => {
      h = q;
      first = true;
    },
    tick: dt => {
      T += dt;
      const st = h.api.st,
        m = st.free ? { x: st.free.eye[0], z: st.free.eye[2] } : st.me,
        q = at(m.x, m.z),
        // (a boat is slow enough; whoever is set down somewhere else sees it change, and not jump)
        k = first ? 1 : 1 - Math.exp(-dt * 0.22);
      first = false;
      for (const n of NUMBERS) now[n] += (q[n] - now[n]) * k;
      for (const n of LISTS) now[n] = mix(now[n], q[n], k);
      mist += (misty() - mist) * k;
    },
    get mist() {
      return mist;
    },
    // what an hour looks like here. q: as hours.js has it; the same with these waters in it
    dress: q => {
      const o = Object.assign({}, q),
        // (how much of its noon light the sea has at this hour)
        day = lum(q.wat) / lum(PLAIN.deep),
        day2 = lum(q.wat2) / lum(PLAIN.high),
        warm = c => mix(c, q.wat2, 0.25);
      for (const n of ["low", "mid", "top", "fogC", "cloud2"]) o[n] = bend(q[n]);
      o.cloud = bend(q.cloud, 0.55);
      o.sky = bend(q.sky, 0.5);
      o.sunC = bend(q.sunC, 0.3);
      o.wat = mix(q.wat, now.deep.map(v => v * day), now.wet); // prettier-ignore
      o.wat2 = mix(q.wat2, warm(now.high.map(v => v * day2)), now.wet); // prettier-ignore
      o.own = [...now.sea.map((v, j) => v * day * (0.45 + 0.55 * (q.wat[j] / (PLAIN.deep[j] * day)))), Math.min(1, now.wet * 1.05)]; // prettier-ignore
      // near land: the same water with light in it, the paler the clearer it is. The last: how murky
      const most = Math.max(...now.sea),
        clear = clamp(Math.sqrt(most / 0.48)),
        murk = (1 - clear) * now.wet;
      o.shoal = [...mix([0.06, 0.58, 0.8], now.sea.map(v => (v / most) * 0.8 * clear * (0.62 + 0.38 * clear)), now.wet), clamp(murk * 1.9)]; // prettier-ignore
      o.crest = q.crest.map((v, j) => v * now.crest[j]);
      // (a warm hour over warm water: warm, and not blood)
      o.crest[0] = Math.min(o.crest[0], 5.2 * o.crest[1]);
      if (mist > 0.01) {
        const pale = mix(o.fogC, o.low, 0.5).map(v => v * 1.03);
        for (const [n, k] of [["fogC", 0.8], ["low", 0.75], ["mid", 0.42], ["top", 0.12]]) o[n] = mix(o[n], pale, k * mist); // prettier-ignore
      }
      return o;
    },
    // the haze: [where it begins, where it ends, how thick, how much lies low on the water]
    haze: F => {
      const f = now.far;
      return [F[0] * f * (1 - 0.86 * mist), F[1] * f + (640 - F[1] * f) * mist * 0.9, F[2] + (1 - F[2]) * mist, F[3] + 0.22 * mist]; // prettier-ignore
    },
    scene: (s, out) => {
      if (now.ash < 0.05 || SWIM.under || INDOORS.inside) return;
      // ash that comes down slowly, and a spark in it here and there
      const e = s.cam.eye,
        R = 70,
        n = Math.round((HANDS.phone ? 40 : 90) * now.ash);
      for (let i = 0; i < n; i++) {
        const a = hash(i + 0.3),
          b = hash(i + 40.7),
          t = T * (0.03 + 0.03 * a) + b,
          f = t - Math.floor(t);
        P[0] = WEATHER.field((hash(i + 9.1) + T * 0.02) % 1, e[0], R) + Math.sin(T * 0.7 + i) * 2;
        P[2] = WEATHER.field((hash(i + 77.7) + T * 0.009) % 1, e[2], R) + Math.cos(T * 0.6 + i * 2) * 2;
        P[1] = Math.max(h.isles.SEA + 0.4, e[1] + 34 - f * 62);
        const hot = i % 9 === 0,
          k = Math.min(1, f * 7, (1 - f) * 7) * WEATHER.rim(P[0], P[2], e[0], e[2], R) * now.ash;
        if (Math.hypot(P[0] - e[0], P[1] - e[1], P[2] - e[2]) < 7) continue;
        if (hot) out.dot(P, 0.2 + 0.15 * a, [1.5, 0.62, 0.2], k * (0.5 + 0.5 * Math.sin(T * 5 + i)), SPARK);
        else out.dot(P, 0.13 + 0.14 * a, [0.42, 0.39, 0.37], k * 0.75, DOT);
      }
    },
    // for a script
    be: id => ((fixed = id || null), (first = true)),
  };
})();
