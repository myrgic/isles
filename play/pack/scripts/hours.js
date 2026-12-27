// The hours: the light of the isles as it is at any moment, and not one of four. The land is made once; the sky, the sun, the moon, the stars, the colour of the sea and how far the lamps are up are said anew for each picture, from the hour. isles.js says what hour it ought to be (aim), and it goes there: by itself as the day does, or, when somebody has slept or a friend has another hour, in a few seconds, as if one watched it pass. `g.tod` is still one of four, for whoever only wants to know what to say. Author: wingnut.
"use strict";
const HOURS = (() => {
  const T4 = B3_ARENAS.TOD,
    H = b3.hex,
    { mix } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    WEEK = ["day", "eve", "dusk", "night"],
    // what each of the four looks like. day: how much of a day it is (the shader's uDay), lit: how far lamps and windows are up
    FOUR = {
      day: Object.assign({}, T4.day, { wat: H(0x1f7fb0), wat2: H(0x4cbccc), day: 1, lit: 0, stars: 0 }),
      eve: Object.assign({}, T4.eve, { wat: H(0x1f6f9c), wat2: H(0x58a8b4), day: 0.85, lit: 0.3, stars: 0 }),
      dusk: Object.assign({}, T4.dusk, { wat: H(0x2a5a94), wat2: H(0x5a86b8), day: 0.35, lit: 1, stars: 0.18 }),
      night: Object.assign({}, T4.night, { wat: H(0x0f3466), wat2: H(0x245a92), day: 0, lit: 1, stars: 1 }),
    },
    // the first light is colder than the last, and the morning rosier than the evening
    FIRST = Object.assign({}, FOUR.dusk, { sunC: [0.5, 0.46, 0.6], sky: [0.38, 0.42, 0.62], top: H(0x1c2c66), mid: H(0x5a6ca8), low: H(0xe0a8a4), fogC: H(0x8890bc), cloud: H(0xd8b0c4), cloud2: H(0x5c6498), stars: 0.3 }), // prettier-ignore
    DAWN = Object.assign({}, FOUR.eve, { sunC: [0.95, 0.68, 0.5], sky: [0.5, 0.47, 0.54], top: H(0x4470b8), mid: H(0xc8a0b4), low: H(0xffd4a4), fogC: H(0xf0c4b4), cloud: H(0xffdcc8), cloud2: H(0xc890a4), wat: H(0x2478a4), wat2: H(0x64acbc), lit: 0.25, day: 0.8 }), // prettier-ignore
    // [the hour, what it looks like then, and how much of each of the four it is, for whoever keeps a table of four]
    DAY = [
      [0, FOUR.night, [0, 0, 0, 1]],
      [4.7, FOUR.night, [0, 0, 0, 1]],
      [5.8, FIRST, [0, 0, 1, 0]],
      [6.8, DAWN, [0.3, 0.7, 0, 0]],
      [8.6, FOUR.day, [1, 0, 0, 0]],
      [16.2, FOUR.day, [1, 0, 0, 0]],
      [18.4, FOUR.eve, [0, 1, 0, 0]],
      [20.3, FOUR.dusk, [0, 0, 1, 0]],
      [21.8, FOUR.night, [0, 0, 0, 1]],
      [24, FOUR.night, [0, 0, 0, 1]],
    ],
    COLOURS = ["sunC", "sky", "gnd", "top", "mid", "low", "fogC", "cloud", "cloud2", "wat", "wat2"];
  let now = null,
    pace = 0, // how many hours go by in a second, while it catches up
    P = null,
    W = [1, 0, 0, 0];
  // where the sun stands, and the moon: up in the east, over the south, down in the west
  const arc = (p, high, z) => {
    const a = Math.PI * p;
    return b3.norm([Math.cos(a) * 0.9, Math.sin(a) * high - 0.06, z]);
  };
  const at = h => {
    let k = 1;
    while (k < DAY.length - 1 && DAY[k][0] <= h) k++;
    const [h0, a, w0] = DAY[k - 1],
      [h1, b, w1] = DAY[k],
      t = sm(h0, h1, h),
      q = {};
    for (const c of COLOURS) q[c] = mix(a[c], b[c], t);
    for (const c of ["day", "lit", "stars"]) q[c] = a[c] + (b[c] - a[c]) * t;
    q.w = w0.map((v, i) => v + (w1[i] - v) * t);
    q.sunAt = arc((h - 5.7) / 15.2, 0.92, 0.46);
    q.moonAt = arc((((h - 20.4 + 24) % 24) + 0.6) / 10.6, 0.8, 0.5);
    // (one of them lights the land. Between the two there is a moment with hardly any light but the sky's, and in it the shadows change over)
    const sun = h > 5.35 && h < 21.15,
      up = sun ? sm(5.35, 6.5, h) * (1 - sm(20.1, 21.15, h)) : h >= 21.15 ? sm(21.15, 22.3, h) : 1 - sm(4.4, 5.35, h);
    q.dir = sun ? q.sunAt : q.moonAt;
    q.sun = b3.norm([q.dir[0], Math.max(q.dir[1], 0.3), q.dir[2]]);
    q.sunC = q.sunC.map(v => v * (0.06 + 0.94 * up));
    return q;
  };
  return {
    // (an hour for each of the four words, where only the word is known)
    WORD: { day: 13, eve: 18.3, dusk: 20.4, night: 23.4 },
    // aim: the hour it ought to be. It only ever goes on, never back
    tick: (dt, aim) => {
      if (now === null || !Number.isFinite(now)) now = aim;
      const d = (((aim - now) % 24) + 24) % 24;
      if (d < 0.03 || d > 23.8) ((now = aim), (pace = 0));
      else {
        // (it gets going, and it comes to rest)
        pace += (clamp(d * 0.6, 0.3, 3) - pace) * Math.min(1, dt * 1.6);
        now = (now + Math.min(d, dt * pace)) % 24;
      }
      P = at(now);
      W = P.w;
    },
    // at once, with nobody watching
    set: h => {
      now = h;
      P = at(now);
      W = P.w;
    },
    get now() {
      return now;
    },
    get lit() {
      return P ? P.lit : 0;
    },
    get stars() {
      return P ? P.stars : 0;
    },
    // is it on its way to another hour?
    runs: aim => now !== null && Math.abs(((aim - now + 36) % 24) - 12) > 0.3,
    // a table of four, {day, eve, dusk, night}, as it is just now: numbers, or lists of them
    blend: t => {
      const one = k => WEEK.reduce((s, n, i) => s + W[i] * k(t[n]), 0),
        deep = k => {
          const v = k(t.day);
          return Array.isArray(v) ? v.map((_, i) => deep(q => k(q)[i])) : one(k);
        };
      return deep(q => q);
    },
    // cloud: how far it has clouded over, wet: how wet the ground is
    env: (E, cloud = 0, wet = 0) => {
      if (!P) return E;
      const l = 0.32 + 0.68 * Math.max(P.day, 0.1),
        grey = [0.52 * l, 0.58 * l, 0.66 * l],
        k = cloud * 0.8,
        g = (c, f = 1, q = k) => mix(c, grey.map(v => v * f), q); // prettier-ignore
      return Object.assign({}, E, {
        sun: P.sun,
        sunC: P.sunC.map(v => v * (1 - 0.62 * cloud)),
        sky: g(P.sky, 0.95, k * 0.5),
        gnd: P.gnd,
        fogC: g(P.fogC),
        wat: g(P.wat, 0.42, k * 0.6),
        wat2: g(P.wat2, 0.8, k * 0.6),
        day: P.day,
        flow: {
          lit: Math.max(P.lit, cloud * 0.35),
          wet,
          cloud,
          stars: P.stars * (1 - cloud),
          dome: [g(P.fogC), g(P.low), g(mix(P.low, P.mid, 0.65), 0.92), g(P.mid, 0.84), g(P.top, 0.66)].flat(),
          clouds: [g(P.cloud, 1.02, k * 0.7), g(P.cloud2, 0.62, k * 0.8)].flat(),
          // (where they are, how large, and how bright)
          orbs: [...P.sunAt, 0.9987, ...P.moonAt, 0.9993],
          shine: [1 - cloud * 0.96, clamp(P.stars * 1.6 + (1 - P.day) * 0.5) * (1 - cloud * 0.96)],
        },
      });
    },
  };
})();
