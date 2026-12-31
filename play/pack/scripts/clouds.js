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
    gloom = 0, // how far its weather reaches: the sky goes dark and the wind gets up well before the first drop
    pinned = null,
    told = 0,
    off = [0, 0],
    whole = 0, // how much of a storm there is (it goes when somebody turns the weather off)
    here = { x: 0, z: 0 };
  const now = () => Date.now() / 1000;
  const A0 = a => a - TAU * Math.round(a / TAU);
  // Places on the square where clouds come and go: [x, z, how large they get there, how soon there is one when it clouds over, how long one lives in seconds, when its time began, what it always looks like (or nothing)]
  const lay = () => {
    const r = b3.rnd(77),
      N = 9;
    L = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const w = 120 + r() * r() * 190;
        L.push([
          ((i + 0.15 + r() * 0.7) / N) * SIDE,
          ((j + 0.15 + r() * 0.7) / N) * SIDE,
          w,
          r(),
          330 + 420 * r(),
          r(),
          -1,
        ]);
      }
    // (a cat and a whale: they stay longer, and are never quite gone)
    L[14] = [L[14][0], L[14][1], 125, 0.1, 1500, 0.4, 5];
    L[58] = [L[58][0], L[58][1], 165, 0.1, 1700, 0.7, 6];
  };
  // A cloud's life, u from 0 to 1: shreds that find one another; it swells, and climbs highest at two fifths of it; then it sinks into itself and spreads, and the wind pulls it apart. [how much of it there is, how wide, how tall, how torn]
  const life = u => {
    const up = sm(0, 0.34, u),
      old = sm(0.6, 1, u);
    return [
      Math.min(sm(0, 0.12, u), 1 - sm(0.93, 1, u)),
      (0.42 + 0.58 * up) * (1 + 0.32 * old),
      (0.3 + 0.7 * up) * (0.8 + 0.42 * Math.sin(Math.min(1, u / 0.8) * Math.PI)) * (1 - 0.46 * old),
      Math.max(0.85 * (1 - sm(0, 0.26, u)), 0.92 * sm(0.66, 1, u)),
    ];
  };
  // How damp it is up there, 0 to 1: slow swells of it that pass over, and the sun, that has most of it in the air in the afternoon
  const HEAT = { day: 0.22, eve: 0.12, dusk: -0.02, night: -0.14 };
  const damp = t => clamp(0.42 + 0.26 * Math.sin(t * 0.0021) + 0.16 * Math.sin(t * 0.0053 + 2) + HOURS.blend(HEAT));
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
    here = pinned || path(t);
    whole += ((H.on() ? 1 : 0) - whole) * Math.min(1, dt * 0.4);
    near = whole * (1 - sm(WIDE * 0.75, WIDE * 1.75, Math.hypot(m.x - here.x, m.z - here.z)));
    gloom = whole * (1 - sm(WIDE * 0.9, WIDE * 3.2, Math.hypot(m.x - here.x, m.z - here.z)));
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
  // What kind each is, and how it is built: [shape in src/b3dcloud.js, how wide, how tall, how high up]. Small ones and flat ones for a fine day; when it is damp more of them climb
  const FINE = [[10, 0.5, 0.8, 0], [11, 1.05, 0.9, 20], [9, 1.25, 0.95, 40], [13, 0.9, 0.9, 0], [14, 0.95, 0.75, 120], [0, 1, 0.8, 0], [10, 0.32, 0.55, 30], [2, 0.9, 0.8, 10]], // prettier-ignore
    DAMP = [[8, 1, 1.25, 0], [12, 1.1, 1.05, 0], [13, 1.15, 1.1, 0], [1, 1.1, 1, 0], [9, 1.5, 1.1, 10], [8, 0.8, 1.6, -10], [3, 1.1, 1, 0], [11, 1.2, 1, 30]]; // prettier-ignore
  const broad = (x, z, e) => Math.atan2(e[0] - x, e[2] - z);
  const scene = (s, cloud) => {
    if (!L) return;
    const E = s.env,
      F = E.flow,
      eye = s.cam.eye,
      out = [];
    if (!F) return;
    const t = now(),
      [brew, gone] = WEATHER.omen(),
      wet = damp(t),
      // (what there is of everything: before a shower it gathers and climbs, after one it is torn up and there is blue between)
      much = 0.16 + 0.62 * wet + 0.34 * brew + 0.35 * cloud - 0.16 * gone + WATERS.now.clouds,
      lean = 0.12 + 0.35 * brew + 0.5 * cloud;
    for (let n = 0; n < L.length; n++) {
      const [x0, z0, w0, soon, long, from, always] = L[n],
        // which one it is that lives there now, and how far on it is
        a = t / long + from,
        g0 = Math.floor(a),
        [here0, wide, tall, torn] = life(a - g0),
        d1 = always < 0 ? hash(n * 7.3 + (g0 % 997) * 3.1) : 0.5,
        d2 = always < 0 ? hash(n * 3.7 + (g0 % 997) * 5.9) : 0.5,
        w = w0 * (0.75 + 0.5 * d1);
      let x = wrap(x0 + (d1 - 0.5) * 380 + off[0], eye[0]),
        z = wrap(z0 + (d2 - 0.5) * 380 + off[1], eye[2]);
      const d = Math.hypot(x - eye[0], z - eye[2]),
        q = Math.hypot(x - here.x, z - here.z),
        ring = whole * (1 - sm(WIDE * 1.5, WIDE * 3.4, q));
      // (the storm draws in what is near: toward it and round it, and the nearer the longer it is pulled)
      // (its broad side is toward whoever looks, one way round or the other, and never quite)
      let yaw = broad(x, z, eye) + (d2 - 0.5) * 0.9 + (d1 < 0.5 ? Math.PI : 0),
        pull = 1;
      if (ring > 0.01) {
        const b = Math.atan2(z - here.z, x - here.x) + ring * (0.7 + 0.12 * Math.sin(t * 0.03 + n)),
          e = q * (1 - 0.2 * ring);
        x = here.x + Math.cos(b) * e;
        z = here.z + Math.sin(b) * e;
        yaw += A0(-(b + Math.PI / 2) - yaw) * ring;
        pull = 1 + 0.45 * ring;
      }
      // (and so does one that looks like somebody, more gently: they come and stand about it, larger and darker, and do not turn)
      const to = LOOMS.pull(x, z),
        close = to ? to[3] * (1 - ring) : 0;
      if (close > 0.02) {
        const b = Math.atan2(z - to[1], x - to[0]),
          e = to[2] + (Math.max(540, to[2] * 0.62) - to[2]) * close;
        x = to[0] + Math.cos(b) * e;
        z = to[1] + Math.sin(b) * e;
        pull += 0.45 * close;
      }
      const there =
        Math.min(here0, sm(soon - 0.14, soon + 0.14, much + 0.5 * ring + 0.75 * close)) *
        (1 - sm(SIDE * 0.42, SIDE * 0.5, d)) *
        // (the ship on the great arch lies as high as they do, and is to be seen)
        (MARKS.great ? sm(260, 480, Math.hypot(x - MARKS.great.x, z - MARKS.great.z)) : 1);
      if (there < 0.03 || (whole > 0.3 && q < WIDE * 0.9) || LOOMS.room(x, z)) continue;
      const g = Math.pow(there, 0.6),
        // (which it is to be is settled with its life, and no cloud turns into another before one's eyes)
        kind = (hash(n * 5.1 + (g0 % 997) * 2.3) < 0.3 + 0.3 * hash(Math.floor(t / 5200)) ? DAMP : FINE)[
          (hash(n * 9.7 + (g0 % 997) * 4.7) * 8) | 0
        ],
        [form, broader, taller, higher] = always >= 0 ? [cloud < 0.4 ? always : 12, 1, 1, 0] : kind,
        climb = 1 + 0.75 * brew * (always < 0 ? 1 : 0) * sm(0.3, 0.9, d1) + 0.25 * wet - 0.3 * gone;
      out.push([
        x,
        205 + 95 * d2 + w * 0.12 + higher - 26 * brew,
        z,
        w * g * wide * pull * broader,
        w * (0.7 + 0.4 * d1) * g * tall * climb * taller,
        yaw,
        form,
        clamp(0.42 * brew + 0.45 * cloud + 0.62 * ring + 0.7 * close + WATERS.now.dirty),
        clamp(torn + 0.4 * gone + (1 - there) * 0.5),
        lean + 0.6 * ring,
      ]);
    }
    // One stands over every island while the sun warms the land, a little down the wind: that is how sailors have found islands for as long as there were any
    const warm = HOURS.blend({ day: 1, eve: 0.75, dusk: 0.3, night: 0 }) * (1 - gone * 0.6);
    if (warm > 0.05)
      for (const i of H.isles()) {
        const d = Math.hypot(i.x - eye[0], i.z - eye[2]),
          q = Math.hypot(i.x - here.x, i.z - here.z);
        if (d > SIDE * 0.62 || d < i.r + 120 || i.r < 60 || q < WIDE * 1.6 || LOOMS.room(i.x, i.z)) continue;
        const k = hash(i.x * 0.13 + i.z * 0.07),
          u = 0.5 + 0.5 * Math.sin(t * 0.008 + k * 40),
          w = (80 + i.r * 0.42) * (0.75 + 0.3 * u) * Math.sqrt(warm);
        out.push([i.x + 60, 212 + 40 * k, i.z + 26, w, w * (0.62 + 0.5 * u + 0.4 * brew), broad(i.x + 60, i.z + 26, eye) + (k - 0.5) * 0.8, [8, 12, 13, 1, 10][(k * 5) | 0], clamp(0.3 * brew + 0.3 * cloud), clamp(0.12 + 0.4 * (1 - warm) + 0.18 * (1 - u)) * sm(0, 260, d - i.r), lean]); // prettier-ignore
      }
    // (torn dark rags, low under the rest and three times as fast)
    if (gloom > 0.1)
      for (let i = 0; i < (HANDS.phone ? 3 : 6); i++) {
        const R = 620,
          t = now() * (19 + 7 * hash(i + 3)),
          u = (((hash(i + 11) * 2 * R + t * 0.92 - eye[0]) % (2 * R)) + 2 * R) % (2 * R),
          v = (((hash(i + 23) * 2 * R + t * 0.39 - eye[2]) % (2 * R)) + 2 * R) % (2 * R),
          e = Math.min(1, (R - Math.max(Math.abs(u - R), Math.abs(v - R))) / 170),
          w = (90 + 70 * hash(i + 31)) * (0.3 + 0.7 * e) * gloom;
        if (e > 0.05 && Math.hypot(u - R, v - R) > 130)
          out.push([
            eye[0] + u - R,
            128 + 34 * hash(i + 41),
            eye[2] + v - R,
            w,
            w * 0.34,
            0.4 + hash(i) * 0.5,
            i & 3,
            0.8,
          ]);
      }
    if (whole > 0.02) {
      const g = 0.4 + 0.6 * whole;
      // (it turns, slowly, and breathes)
      out.push([
        here.x,
        196,
        here.z,
        WIDE * g,
        (285 + 26 * Math.sin(t * 0.021)) * g,
        0.4 - ((t * 0.017) % TAU),
        4,
        0.96 * whole,
        1 - whole,
        0.2,
      ]);
      out.push([here.x, -2, here.z, WIDE * 1.15, 214, 0, 7, 0]);
    }
    const D = s.env.flow.dome,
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
      // (the darker it is, the more a flash shows. Still once up and slowly down: nothing flickers)
      const G = s.env, // (what the weather has made of the light: not E, from before)
        f = k * (0.34 + 0.55 * gloom) * (1 - sm(60, 900, bolt.D));
      s.env = Object.assign({}, G, {
        gnd: G.gnd.map((v, i) => v + col[i] * f * 0.4),
        sky: G.sky.map((v, i) => v + col[i] * f),
        fogC: G.fogC.map((v, i) => v + col[i] * f * 0.35),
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
    get gloom() {
      return gloom;
    },
    // (for a script and the console: hold the storm at [x, z]; nothing lets it go on its way)
    park: p => (pinned = p ? { x: p[0], z: p[1] } : null),
    get at() {
      return here;
    },
    // (for a script: strike now)
    strike: (x, z, y = 0, age = 0) => (bolt = { a: [x + 20, 196, z - 14], b: [x, y, z], t: age, seed: 2, D: 200 }),
  };
})();
