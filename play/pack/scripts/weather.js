// A shower now and then: it clouds over, rains for some minutes and clears, by day with a rainbow after. When it rains follows from the clock, so friends who are over get wet together and nothing is sent. Settings can keep it fair. isles.js calls start, tick, scene. Author: wingnut.
"use strict";
const WEATHER = (() => {
  const SPELL = 9 * 60e3, // how long one stretch of weather is
    OFTEN = 0.17, // how many of them are wet
    TAU = Math.PI * 2;
  let H = null,
    A = null,
    T = 0,
    wet = 0, // how far on it is with all of it: first it clouds over, then a drop here and there, then rain; and back the same way
    cloud = 0,
    rain = 0,
    puddles = 0,
    arch = null, // where the rainbow stands: [x, z, which way]
    bow = 0,
    airy = 0, // how many leaves the wind has up
    force = null;
  const hash = n => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const sm = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // so far on, and what follows from it
  const at = v => {
    wet = v;
    cloud = sm(0.02, 0.62, v);
    rain = sm(0.4, 1, v);
  };
  const start = h => {
    H = h;
    A = h.api;
  };
  const due = () => {
    if (force !== null) return force;
    if (H.S.weather === 0) return 0;
    const t = Date.now() / SPELL,
      n = Math.floor(t),
      q = t - n;
    // (never two wet ones together, and dry at either end of one)
    return hash(n) < OFTEN && hash(n - 1) >= OFTEN && q > 0.08 && q < 0.86 ? 1 : 0;
  };
  // The sky knows before anybody gets wet: [how near the next shower is, how lately one has gone], 0 to 1 each. By the clock as well, so it is the same for all
  const omen = () => {
    if (force !== null) return [force, 0];
    if (H.S.weather === 0) return [0, 0];
    const t = Date.now() / SPELL,
      n = Math.floor(t),
      q = t - n,
      wets = k => hash(k) < OFTEN && hash(k - 1) >= OFTEN;
    return wets(n) ? [1 - sm(0.8, 0.98, q), sm(0.8, 0.98, q)] : [wets(n + 1) ? sm(0.35, 1, q) : 0, wets(n - 1) ? 1 - sm(0.1, 0.7, q) : 0]; // prettier-ignore
  };
  const tick = dt => {
    T += dt;
    // (a shower by the clock, or the storm that one stands in: clouds.js)
    const d = force !== null ? due() : Math.max(due(), CLOUDS.near, LURK.dread * 0.8),
      was = wet;
    wet += Math.max(-dt / 38, Math.min(dt / (LURK.dread > 0.3 ? 14 : 38), d - wet));
    at(wet);
    // (what is wet dries when the rain is over, not with it)
    puddles += Math.max(-dt / 70, Math.min(dt / 16, rain - puddles));
    if (was >= 0.52 && wet < 0.52 && LURK.dread < 0.05) bow = 100;
    if (was < 0.5 && wet >= 0.5 && H.near()) H.word();
    bow = Math.max(0, bow - dt);
    const g = CLOUDS.gloom * Math.min(1, gust());
    airy += (g - airy) * Math.min(1, dt * (g > airy ? 1.2 : 0.25));
  };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // A drop falls where it falls, whoever walks by and wherever he looks from: its place is on the ground, and the same field of them is laid beside itself over and over, so that there is always some of it about c. (u: 0 to 1, where in the field; R: half as wide as that is.) Near the edge, where one of them changes over to the other side, there is nothing to be seen of it
  const field = (u, c, R) => (u + Math.floor((c + R) / (2 * R) - u)) * 2 * R;
  const rim = (x, z, cx, cz, R) => Math.max(0, Math.min(1, (R - Math.max(Math.abs(x - cx), Math.abs(z - cz))) / 9));
  // What falls or flies keeps its place from one picture to the next, and is given another only when it begins anew or changes over to the other side: so little is worked out, and nothing is made anew for each picture (that would be a hitch every few seconds). P, O, WAY are filled again and again: out.dot takes from them what it needs
  const P = [0, 0, 0],
    WAY = [0, 0, 0],
    FLAT = { s: 0, add: 0 },
    FALLS = { dir: WAY, s: 1 },
    RINGS = { lie: 1, s: 1 },
    SHINES = { s: 0, add: 0.6, r: 0 };
  // n of them: how fast each is, and what is drawn by lot once and for all
  const lot = n => Array.from({ length: n }, (_, i) => ({ i, a: hash(i), b: hash(i + 900), c: hash(i + 40), l: NaN, u: 0, w: 0, x: NaN, z: NaN, y: 0, lean: 1, px: NaN, pz: 0, py: 0 })); // prettier-ignore
  const DROPS = lot(400),
    FLAKES = lot(190),
    LEAVES = lot(70),
    FLIES = lot(26);
  const bed = (x, z) => Math.max(H.isles.h(x, z), H.isles.SEA);
  // where q lies now, in a field of half the width R about cx, cz: [q.x, q.y, q.z]
  const lie = (q, cx, cz, R) => {
    const x = field(q.u, cx, R),
      z = field(q.w, cz, R);
    if (x !== q.x || z !== q.z) ((q.x = x), (q.z = z), (q.y = bed(x, z)));
  };
  // What the storm makes of everything under it and round it (CLOUDS.gloom, 0 to 1), on top of what a shower does: the sun goes out, all turns slate, the wind comes in gusts, leaves go by
  const gust = () =>
    Math.max(0, Math.sin(T * 0.9) * 0.5 + Math.sin(T * 2.3 + 1.7) * 0.3 + Math.sin(T * 0.23) * 0.4 + 0.35);
  const blow = [0.92, 0.39]; // (the way the wind goes: as the clouds drift)
  const darken = (E, g) => {
    const slate = (v, k, t) => {
      const y = (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) * k;
      return v.map((c, i) => c + (y * t[i % 3] - c) * g);
    };
    // (of the sky each height by itself: right over the water there is a gap, pale, and what comes stands dark before it)
    const dome = v =>
      [0.42, 0.8, 0.58, 0.4, 0.3].flatMap((k, i) => slate(v.slice(i * 3, i * 3 + 3), k, [0.86, 1.02, 1.06]));
    const F = E.flow;
    return Object.assign({}, E, {
      sunC: slate(E.sunC, 0.3, [0.88, 1, 1.08]),
      sky: slate(E.sky, 0.78, [0.84, 1, 1.1]),
      gnd: slate(E.gnd, 0.6, [0.85, 1, 1.15]),
      fogC: slate(E.fogC, 0.6, [0.86, 1.02, 1.05]),
      fog: [E.fog[0] * (1 - 0.6 * g), E.fog[1] * (1 - 0.38 * g), E.fog[2] + (1 - E.fog[2]) * g, E.fog[3] + 0.2 * g],
      wat: E.wat && slate(E.wat, 0.85, [0.62, 1.05, 1.02]),
      wat2: E.wat2 && slate(E.wat2, 0.72, [0.7, 1.06, 0.98]),
      day: (E.day === undefined ? 1 : E.day) * (1 - 0.45 * g),
      flow:
        F &&
        Object.assign({}, F, {
          dome: dome(Array.from(F.dome)),
          clouds: slate(Array.from(F.clouds), 0.46, [0.88, 1, 1.08]),
          lit: Math.max(F.lit, g * 0.85), // (lamps and windows come on in the dark of it)
          stars: F.stars * (1 - g),
          shine: Array.from(F.shine).map(v => v * (1 - g)),
        }),
    });
  };
  const GREENS = [
    [0.36, 0.55, 0.18],
    [0.62, 0.5, 0.16],
    [0.48, 0.3, 0.12],
  ];
  // (they come with a gust and are a while in settling, each fading by itself: none is gone in the middle of its way. Where there is no land near there are none)
  const leaves = (out, m) => {
    const R = 46;
    let shore = 1e9;
    for (const i of H.isles.L) shore = Math.min(shore, (H.isles.out(i, m.x, m.z) - 1) * i.r);
    const some = airy * (1 - sm(20, 110, shore)) * (HANDS.phone ? 30 : 70);
    for (let i = 0; i < some && i < LEAVES.length; i++) {
      const q = LEAVES[i],
        v = (30 + q.a * 26) / (2 * R),
        x = field((q.b + T * v * blow[0]) % 1, m.x, R),
        z = field((q.c + T * v * blow[1]) % 1, m.z, R);
      P[0] = x;
      P[1] = bed(x, z) + 2 + hash(i + 70) * 16 + Math.sin(T * (3 + q.a * 4) + i) * 2.4;
      P[2] = z;
      out.dot(P, 0.3 + q.c * 0.25, GREENS[i % 3], 0.95 * Math.min(1, (some - i) / 12) * rim(x, z, m.x, m.z, R), FLAT);
    }
  };
  // Fireflies, and on Lantern Reef its lights: each has its patch of ground and stays about it, and whoever walks on leaves them behind and comes to others
  const GOLDS = [
      [0.91, 1, 0.604],
      [1, 0.94, 0.627],
    ],
    BLUES = [
      [0.541, 0.541, 1],
      [0.753, 0.627, 1],
    ];
  const flies = (out, wisps) => {
    const m = A.st.me,
      R = 58;
    SHINES.s = wisps ? 3 : 0;
    for (let i = 0, n = wisps ? 14 : 26; i < n; i++) {
      const q = FLIES[i],
        // (it goes up slowly, and is out when it begins again: only then does it take another place)
        t = T * (wisps ? 0.0205 : 0.0118) * (0.7 + 0.6 * q.a) + q.b,
        l = Math.floor(t),
        f = t - l;
      if (q.l !== l) ((q.l = l), (q.u = hash(i * 3.1 + l * 7.7)), (q.w = hash(i * 5.3 + l * 3.3)));
      lie(q, m.x, m.z, R);
      if (!wisps && q.y <= H.isles.SEA) continue;
      P[0] = q.x + Math.sin(T * 0.8 + i) * 1.6 + Math.sin(T * 0.23 + i * 2.1) * 3;
      P[1] = q.y + 0.6 + f * 13;
      P[2] = q.z + Math.cos(T * 0.6 + i * 2) * 1.4 + Math.cos(T * 0.19 + i * 1.3) * 3;
      const k = Math.min(1, f * 8, (1 - f) * 6) * rim(q.x, q.z, m.x, m.z, R);
      SHINES.r = i + T * 0.4;
      out.dot(P, (wisps ? 2.1 : 1.1) * (0.7 + q.c * 0.6), (wisps ? BLUES : GOLDS)[i % 2], k * (wisps ? 0.85 : 0.42 * (0.4 + 0.6 * Math.sin(T * 3 + i * 5))), SHINES); // prettier-ignore
    }
  };

  // in midwinter: a few flakes always, and many when it would have rained
  const WHITE = [1, 1, 1];
  const flakes = (out, e) => {
    const m = A.st.me,
      n = Math.round((HANDS.phone ? 90 : 190) * (0.35 + 0.65 * rain)),
      R = 56;
    for (let i = 0; i < n; i++) {
      const d = FLAKES[i],
        q = T * (0.085 + d.a * 0.06) + d.b,
        l = Math.floor(q),
        f = q - l;
      if (d.l !== l) ((d.l = l), (d.u = hash(i * 3.1 + l * 7.7)), (d.w = hash(i * 5.3 + l * 3.3)));
      lie(d, m.x, m.z, R);
      P[0] = d.x + Math.sin(T * 0.8 + i) * 2.2;
      P[1] = d.y + (1 - f) * 50;
      P[2] = d.z + Math.cos(T * 0.6 + i * 1.7) * 2.2;
      if (Math.hypot(P[0] - e[0], P[1] - e[1], P[2] - e[2]) < 9) continue;
      out.dot(P, 0.26 + d.c * 0.2, WHITE, Math.min(1, f * 6) * 0.92 * rim(P[0], P[2], m.x, m.z, R + 2), FLAT);
    }
  };
  const BLUE = [0.78, 0.86, 0.95],
    PALE = [0.9, 0.96, 1];
  // how far the storm throws the rain aside. A drop keeps to the way it began: were it to follow each gust, all of it would sway in the air
  // (what is drawn of a drop lies along the way it falls: over a height of 58 it goes as far aside as the wind says, and no less)
  const FALL = 5.2;
  const pour = (out, n, g, e, cx, cz) => {
    const R = 62,
      slant = 1 + g * (3 + 2 * gust());
    WAY[1] = -FALL;
    for (let i = 0; i < n && i < DROPS.length; i++) {
      const d = DROPS[i],
        t = T * (1.5 + d.a * 0.5) + d.b,
        l = Math.floor(t),
        f = t - l;
      if (d.l !== l) {
        // (where the last one fell)
        d.px = d.l === l - 1 ? d.x : NaN;
        d.pz = d.z;
        d.py = d.y;
        d.l = l;
        d.u = hash(i * 3.1 + l * 7.7);
        d.w = hash(i * 5.3 + l * 3.3);
        d.lean = slant;
      }
      lie(d, cx, cz, R);
      const back = ((1 - f) * 58 * d.lean) / FALL,
        x = d.x - back * blow[0],
        z = d.z - back * blow[1];
      // (one right before the lens would be a beam across the whole picture)
      if (Math.hypot(x - e[0], z - e[2]) >= 15) {
        P[0] = x;
        P[1] = d.y + (1 - f) * 58;
        P[2] = z;
        WAY[0] = d.lean * blow[0];
        WAY[2] = d.lean * blow[1];
        out.dot(P, 0.11 * (1 + 0.35 * g), BLUE, (0.55 - 0.05 * g) * rim(d.x, d.z, cx, cz, R), FALLS);
      }
      if (i % 3 === 0 && f < 0.3 && d.px === d.px) {
        P[0] = d.px;
        P[1] = d.py + 0.25;
        P[2] = d.pz;
        out.dot(P, 0.25 + f * 2.2, PALE, 0.5 * (1 - f / 0.3) * rim(d.px, d.pz, cx, cz, R), RINGS);
      }
    }
  };
  const ARC = [
      [1, 0.35, 0.35],
      [1, 0.66, 0.3],
      [1, 0.95, 0.4],
      [0.45, 0.95, 0.5],
      [0.4, 0.75, 1],
      [0.7, 0.5, 1],
    ],
    FAIR = { day: 1, eve: 1, dusk: 0, night: 0 };
  const scene = (s, out) => {
    const m = A.st.me;
    const snow = WINTER.on(),
      g = CLOUDS.gloom,
      // (under a cloud that looks like somebody it is grey as well, looms.js, but there it stays dry and nearly still)
      grey = Math.max(g, LOOMS.gloom * 0.8, LURK.dread * 0.92);
    if (grey > 0.01) s.env = darken(s.env, grey);
    if (LOOMS.gloom > 0.01) s.env.wind = (s.env.wind === undefined ? 1 : s.env.wind) * (1 + 0.3 * LOOMS.gloom);
    if (LURK.dread > 0.01)
      s.env.wind = (s.env.wind === undefined ? 1 : s.env.wind) * (1 + LURK.dread * (0.4 + 0.6 * gust()));
    if (g > 0.01) {
      s.env.wind = (s.env.wind === undefined ? 1 : s.env.wind) * (1 + g * (0.4 + 0.8 * gust()));
      if (!snow && !INDOORS.inside) leaves(out, m);
    }
    if (snow) flakes(out, s.cam.eye);
    if (wet > 0.01) {
      const E = s.env;
      s.env = Object.assign({}, E, {
        fog: [E.fog[0] * (1 - 0.3 * cloud - 0.2 * rain), E.fog[1] * (1 - 0.2 * cloud - 0.2 * rain), E.fog[2], E.fog[3]],
        wind: (E.wind === undefined ? 1 : E.wind) * (1 + 0.9 * cloud),
      });
      const e = s.cam.eye;
      if (!snow) pour(out, Math.round((HANDS.phone ? 110 : 230) * rain * (1 + 0.7 * g)), g, e, (e[0] + m.x * 2) / 3, (e[2] + m.z * 2) / 3); // prettier-ignore
    }
    // the sun comes out on the last of it
    const b = (snow ? 0 : 1) * Math.min(1, bow / 25, (100 - bow) / 8) * HOURS.blend(FAIR) * (1 - rain * 2);
    if (b <= 0.02) arch = null;
    if (b > 0.02) {
      const d = s.env.sun,
        w = arch ? arch[2] : Math.atan2(-d[2], -d[0]),
        // (it stands where it came up)
        [X, Z] = arch || (arch = [m.x + Math.cos(w) * 340, m.z + Math.sin(w) * 340, w]);
      for (let k = 0; k < ARC.length; k++)
        for (let i = 0; i < 110; i++) {
          const a = (i / 109) * Math.PI,
            r = 172 - k * 4.6;
          out.dot(
            [X - Math.sin(w) * Math.cos(a) * r, -14 + Math.sin(a) * r * 0.82, Z + Math.cos(w) * Math.cos(a) * r],
            4.6,
            ARC[k],
            0.34 * b,
            FLAT,
          );
        }
    }
  };
  return {
    start,
    tick,
    scene,
    flies,
    // for whatever else falls about whoever plays and is to stay where it is: its place in a field, and how much there is of it toward the edge
    hash,
    field,
    rim,
    omen,
    // how hard it rains
    get wet() {
      return rain;
    },
    // how far it has clouded over, and how wet what lies open is
    get cloud() {
      return cloud;
    },
    get puddles() {
      return puddles;
    },
    // for a script: 1 to rain, 0 to be fair, null to follow the clock; and how wet it is at once
    force: (v, now) => {
      force = v;
      if (now !== undefined) at(now);
    },
    clear: () => {
      at(0);
      bow = 70;
    },
  };
})();
