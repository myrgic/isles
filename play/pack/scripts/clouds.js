// The sky over the isles as a place: clouds that lie on a square of a few miles and drift with the wind, the same for everybody who looks (they go by the clock), and the storm, which is somewhere out there at any time, goes round the isles by itself and can be seen from afar, sailed round, or sailed into. How they are drawn: src/b3dcloud.js, docs/CLOUDS.md. Author: wingnut.
"use strict";
const CLOUDS = (() => {
  const SIDE = 4600,
    ROUND = 4100, // seconds the storm takes to go round
    WIDE = 300,
    STRIKE = 6.5,
    TAU = Math.PI * 2,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    hash = n => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    quietly = matchMedia("(prefers-reduced-motion:reduce)");
  let H = null,
    L = null,
    bolt = null,
    seen = -1,
    near = 0,
    told = 0,
    off = [0, 0],
    whole = 0, // how much of a storm there is (it goes when somebody turns the weather off)
    here = { x: 0, z: 0 };
  const now = () => Date.now() / 1000;
  // each: [where on the square, how high, how wide, how tall, turned, shape, how soon it is there when it clouds over]
  const lay = () => {
    const r = b3.rnd(77),
      N = 9;
    L = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const w = 120 + r() * r() * 190;
        L.push([((i + 0.15 + r() * 0.7) / N) * SIDE, 205 + r() * 95 + w * 0.12, ((j + 0.15 + r() * 0.7) / N) * SIDE, w, w * (0.7 + r() * 0.4), r() * TAU, (r() * 4) | 0, r()]); // prettier-ignore
      }
    L[14] = [L[14][0], 250, L[14][2], 125, 125, 0.4, 5, 0.1];
    L[58] = [L[58][0], 265, L[58][2], 165, 165, 2.1, 6, 0.1];
  };
  const wrap = (v, c) => ((((v - c) % SIDE) + SIDE * 1.5) % SIDE) - SIDE / 2 + c;
  // where the storm is. It keeps clear of Hearth, and brushes the others
  const path = t => {
    const a = (t / ROUND) * TAU,
      d = 1720 + 560 * Math.sin(a * 3 + 1.1); // (over some of the islands, and never out of sight from Hearth)
    return { x: Math.cos(a) * d, z: Math.sin(a) * d };
  };
  const tick = (dt, m) => {
    if (!L) lay();
    const t = now();
    // (the wind: a slow steady one, and the same for all)
    off = [(t * 3.1) % SIDE, (t * 1.2) % SIDE];
    here = path(t);
    whole += ((H.on() ? 1 : 0) - whole) * Math.min(1, dt * 0.4);
    near = whole * (1 - sm(WIDE * 0.75, WIDE * 1.75, Math.hypot(m.x - here.x, m.z - here.z)));
    if (near > 0.5 && !told) {
      told = 1;
      H.word();
    }
    if (near < 0.02) told = 0;
    // lightning by the clock too, so that two who look at it see the same
    const n = Math.floor(t / STRIKE);
    if (n !== seen) {
      const first = seen < 0;
      seen = n;
      if (!first && whole > 0.6 && !H.snow() && hash(n) < 0.62) {
        const a = hash(n + 0.3) * TAU,
          d = Math.sqrt(hash(n + 0.6)) * WIDE * 0.62,
          x = here.x + Math.cos(a) * d,
          z = here.z + Math.sin(a) * d,
          D = Math.hypot(x - m.x, z - m.z);
        // (never on whoever is under it)
        if (D > 45) bolt = { a: [x + (hash(n + 0.1) - 0.5) * 60, 196, z + (hash(n + 0.2) - 0.5) * 60], b: [x, H.high(x, z), z], t: 0, seed: n % 97, D }; // prettier-ignore
        if (D > 45 && D < 1300) setTimeout(() => H.thunder(clamp(1.15 - D / 1300)), Math.min(4200, D * 3.6));
      }
    }
    if (bolt && (bolt.t += dt) > 1.4) bolt = null;
  };
  const scene = (s, cloud) => {
    if (!L) return;
    const E = s.env,
      F = E.flow,
      eye = s.cam.eye,
      out = [];
    if (!F) return;
    for (const [x0, y, z0, w, h, yaw, k, soon] of L) {
      const x = wrap(x0 + off[0], eye[0]),
        z = wrap(z0 + off[1], eye[2]),
        d = Math.hypot(x - eye[0], z - eye[2]),
        q = Math.hypot(x - here.x, z - here.z),
        // round the storm the sky is swept first, and then thick with dark ones that are drawn in
        ring = whole * (1 - sm(WIDE * 1.5, WIDE * 3, q)),
        there = sm(soon - 0.12, soon + 0.12, 0.6 + 0.6 * cloud + 0.6 * ring) * (1 - sm(SIDE * 0.42, SIDE * 0.5, d));
      if (there < 0.03 || (whole > 0.3 && q < WIDE * 0.9)) continue;
      const g = Math.pow(there, 0.6) * (1 + 0.32 * cloud);
      out.push([
        x,
        y,
        z,
        w * g,
        h * g * (1 - 0.2 * cloud),
        yaw,
        k > 4 && cloud > 0.4 ? 1 : k,
        clamp(0.5 * cloud + 0.62 * ring),
      ]);
    }
    if (whole > 0.02) {
      const g = 0.4 + 0.6 * whole;
      out.push([here.x, 196, here.z, WIDE * g, 285 * g, 0.4 + 0.25 * Math.sin(now() * 0.01), 4, 0.96 * whole]);
      out.push([here.x, -2, here.z, WIDE * 1.15, 214, 0, 7, 0]);
    }
    const D = F.dome,
      still = quietly.matches,
      // up at once, and down slowly: once, no flicker
      k = bolt ? (bolt.t < 0.1 ? bolt.t / 0.1 : Math.exp(-(bolt.t - 0.1) * 3.2)) * (still ? 0.35 : 1) : 0,
      col = [0.86, 0.88, 1.25];
    s.clouds = {
      list: out,
      sun: E.sun,
      sunC: E.sunC,
      lit: F.clouds.slice(0, 3),
      shade: F.clouds.slice(3, 6),
      haze: b3.mix(D.slice(0, 3), D.slice(3, 6), 0.6),
      off,
      rain: b3.mix(F.clouds.slice(3, 6), D.slice(0, 3), 0.35).map(v => v * 0.62),
      shaft: 0.62 * whole * (H.snow() ? 0.5 : 1),
      bolt: bolt ? { a: bolt.a, b: bolt.b, age: still ? -1 : bolt.t, k, seed: bolt.seed, c: col, wide: 2.4 } : null,
    };
    // and it lights up what lies about, the more the nearer one is
    if (k > 0.02) {
      const f = k * 0.34 * (1 - sm(60, 900, bolt.D));
      s.env = Object.assign({}, E, {
        sky: E.sky.map((v, i) => v + col[i] * f),
        fogC: E.fogC.map((v, i) => v + col[i] * f * 0.35),
      });
    }
  };
  return {
    start: h => (H = h),
    tick,
    scene,
    path,
    // how far one is in the storm: 0 to 1
    get near() {
      return near;
    },
    get at() {
      return here;
    },
    // (for a script: strike now)
    strike: (x, z, y = 0, age = 0) => (bolt = { a: [x + 20, 196, z - 14], b: [x, y, z], t: age, seed: 2, D: 200 }),
  };
})();
