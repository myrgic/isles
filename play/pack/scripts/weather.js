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
  const tick = dt => {
    T += dt;
    // (a shower by the clock, or the storm that one stands in: clouds.js)
    const d = force !== null ? due() : Math.max(due(), CLOUDS.near),
      was = wet;
    wet += Math.max(-dt / 38, Math.min(dt / 38, d - wet));
    at(wet);
    // (what is wet dries when the rain is over, not with it)
    puddles += Math.max(-dt / 70, Math.min(dt / 16, rain - puddles));
    if (was >= 0.52 && wet < 0.52) bow = 100;
    if (was < 0.5 && wet >= 0.5 && H.near()) H.word();
    bow = Math.max(0, bow - dt);
  };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // A drop falls where it falls, whoever walks by and wherever he looks from: its place is on the ground, and the same field of them is laid beside itself over and over, so that there is always some of it about c. (u: 0 to 1, where in the field; R: half as wide as that is.) Near the edge, where one of them changes over to the other side, there is nothing to be seen of it
  const field = (u, c, R) => {
    const w = 2 * R;
    return ((((u * w - c + R) % w) + w) % w) - R + c;
  };
  const rim = (x, z, c, R) => Math.min(1, (R - Math.max(Math.abs(x - c[0]), Math.abs(z - c[2]))) / 9);
  // in midwinter: a few flakes always, and many when it would have rained
  const flakes = (out, e) => {
    const m = A.st.me,
      n = Math.round((matchMedia("(pointer:coarse)").matches ? 90 : 190) * (0.35 + 0.65 * rain)),
      R = 56;
    for (let i = 0; i < n; i++) {
      const v = 0.085 + hash(i) * 0.06,
        q = T * v + hash(i + 900),
        f = q % 1,
        l = Math.floor(q),
        x = field(hash(i * 3.1 + l * 7.7), m.x, R) + Math.sin(T * 0.8 + i) * 2.2,
        z = field(hash(i * 5.3 + l * 3.3), m.z, R) + Math.cos(T * 0.6 + i * 1.7) * 2.2,
        y = Math.max(H.isles.h(x, z), H.isles.SEA) + (1 - f) * 50;
      if (Math.hypot(x - e[0], y - e[1], z - e[2]) < 9) continue;
      out.dot(
        [x, y, z],
        0.26 + hash(i + 40) * 0.2,
        [1, 1, 1],
        Math.min(1, f * 6) * 0.92 * Math.max(0, rim(x, z, [m.x, 0, m.z], R + 2)),
        { s: 0, add: 0 },
      );
    }
  };
  const scene = (s, out) => {
    const m = A.st.me;
    const snow = WINTER.on();
    if (snow) flakes(out, s.cam.eye);
    if (wet > 0.01) {
      const E = s.env;
      s.env = Object.assign({}, E, {
        fog: [E.fog[0] * (1 - 0.3 * cloud - 0.2 * rain), E.fog[1] * (1 - 0.2 * cloud - 0.2 * rain), E.fog[2], E.fog[3]],
        wind: (E.wind === undefined ? 1 : E.wind) * (1 + 0.9 * cloud),
      });
      const n = snow ? 0 : Math.round((matchMedia("(pointer:coarse)").matches ? 110 : 230) * rain),
        e = s.cam.eye,
        c = [(e[0] + m.x * 2) / 3, 0, (e[2] + m.z * 2) / 3],
        R = 62;
      for (let i = 0; i < n; i++) {
        const v = 1.5 + hash(i) * 0.5,
          f = (T * v + hash(i + 900)) % 1,
          l = Math.floor(T * v + hash(i + 900)),
          x = field(hash(i * 3.1 + l * 7.7), c[0], R),
          z = field(hash(i * 5.3 + l * 3.3), c[2], R),
          y0 = Math.max(H.isles.h(x, z), H.isles.SEA),
          y = y0 + (1 - f) * 58;
        // (one right before the lens would be a beam across the whole picture)
        if (Math.hypot(x - (1 - f) * 7 - e[0], z - e[2]) < 15) continue;
        out.dot([x - (1 - f) * 7, y, z], 0.11, [0.78, 0.86, 0.95], 0.55 * rim(x, z, c, R), { dir: [1, -5.2, 0], s: 1 });
        // where the last one fell
        if (i % 3 === 0 && f < 0.3) {
          const g = Math.floor(T * v + hash(i + 900)) - 1,
            u = field(hash(i * 3.1 + g * 7.7), c[0], R),
            w = field(hash(i * 5.3 + g * 3.3), c[2], R);
          out.dot(
            [u, Math.max(H.isles.h(u, w), H.isles.SEA) + 0.25, w],
            0.25 + f * 2.2,
            [0.9, 0.96, 1],
            0.5 * (1 - f / 0.3) * rim(u, w, c, R),
            { lie: 1, s: 1 },
          );
        }
      }
    }
    // the sun comes out on the last of it
    const b =
      (snow ? 0 : 1) *
      Math.min(1, bow / 25, (100 - bow) / 8) *
      HOURS.blend({ day: 1, eve: 1, dusk: 0, night: 0 }) *
      (1 - rain * 2);
    if (b <= 0.02) arch = null;
    if (b > 0.02) {
      const d = s.env.sun,
        w = arch ? arch[2] : Math.atan2(-d[2], -d[0]),
        // (it stands where it came up)
        [X, Z] = arch || (arch = [m.x + Math.cos(w) * 340, m.z + Math.sin(w) * 340, w]),
        C = [
          [1, 0.35, 0.35],
          [1, 0.66, 0.3],
          [1, 0.95, 0.4],
          [0.45, 0.95, 0.5],
          [0.4, 0.75, 1],
          [0.7, 0.5, 1],
        ];
      for (let k = 0; k < C.length; k++)
        for (let i = 0; i < 110; i++) {
          const a = (i / 109) * Math.PI,
            r = 172 - k * 4.6;
          out.dot(
            [X - Math.sin(w) * Math.cos(a) * r, -14 + Math.sin(a) * r * 0.82, Z + Math.cos(w) * Math.cos(a) * r],
            4.6,
            C[k],
            0.34 * b,
            { s: 0, add: 0 },
          );
        }
    }
  };
  return {
    start,
    tick,
    scene,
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
