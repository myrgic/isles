// A shower now and then: it clouds over, rains for some minutes and clears, by day with a rainbow after. When it rains follows from the clock, so friends who are over get wet together and nothing is sent. Settings can keep it fair. isles.js calls start, tick, scene. Author: wingnut.
"use strict";
const WEATHER = (() => {
  const SPELL = 9 * 60e3, // how long one stretch of weather is
    OFTEN = 0.17, // how many of them are wet
    TAU = Math.PI * 2;
  let H = null,
    A = null,
    T = 0,
    wet = 0,
    bow = 0,
    force = null;
  const hash = n => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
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
    const d = due(),
      was = wet;
    wet += Math.max(-dt / 14, Math.min(dt / 14, d - wet));
    if (was >= 0.25 && wet < 0.25) bow = 100;
    if (was < 0.35 && wet >= 0.35 && H.near()) H.word();
    bow = Math.max(0, bow - dt);
  };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const scene = (s, out) => {
    const m = A.st.me,
      tod = H.g.tod;
    if (wet > 0.01) {
      const E = s.env,
        dim = tod === "night" ? 0.6 : 1,
        grey = [0.5 * dim, 0.57 * dim, 0.64 * dim].map(v => v * (tod === "day" ? 1 : tod === "eve" ? 0.86 : 0.62)),
        k = wet * 0.72;
      s.env = Object.assign({}, E, {
        sunC: E.sunC.map(v => v * (1 - 0.5 * wet)),
        sky: mix(E.sky, grey, k * 0.6),
        fogC: mix(E.fogC, grey, k),
        wat: mix(
          E.wat,
          grey.map(v => v * 0.42),
          k * 0.7,
        ),
        wat2: mix(
          E.wat2,
          grey.map(v => v * 0.78),
          k * 0.7,
        ),
        fog: [E.fog[0] * (1 - 0.45 * wet), E.fog[1] * (1 - 0.35 * wet), E.fog[2], E.fog[3]],
        wind: (E.wind === undefined ? 1 : E.wind) * (1 + 0.9 * wet),
      });
      s.flashW = [...grey, k];
      const n = Math.round((matchMedia("(pointer:coarse)").matches ? 110 : 230) * wet),
        e = s.cam.eye,
        c = [(e[0] + m.x * 2) / 3, 0, (e[2] + m.z * 2) / 3],
        R = 62;
      for (let i = 0; i < n; i++) {
        const v = 1.5 + hash(i) * 0.5,
          f = (T * v + hash(i + 900)) % 1,
          l = Math.floor(T * v + hash(i + 900)),
          x = c[0] + (hash(i * 3.1 + l * 7.7) - 0.5) * 2 * R,
          z = c[2] + (hash(i * 5.3 + l * 3.3) - 0.5) * 2 * R,
          y0 = Math.max(H.isles.h(x, z), H.isles.SEA),
          y = y0 + (1 - f) * 58;
        out.dot([x - (1 - f) * 7, y, z], 0.11, [0.78, 0.86, 0.95], 0.55, { dir: [1, -5.2, 0], s: 1 });
        // where the last one fell
        if (i % 3 === 0 && f < 0.3) {
          const g = Math.floor(T * v + hash(i + 900)) - 1,
            u = c[0] + (hash(i * 3.1 + g * 7.7) - 0.5) * 2 * R,
            w = c[2] + (hash(i * 5.3 + g * 3.3) - 0.5) * 2 * R;
          out.dot(
            [u, Math.max(H.isles.h(u, w), H.isles.SEA) + 0.25, w],
            0.25 + f * 2.2,
            [0.9, 0.96, 1],
            0.5 * (1 - f / 0.3),
            { lie: 1, s: 1 },
          );
        }
      }
    }
    // the sun comes out on the last of it
    const b = Math.min(1, bow / 25, (100 - bow) / 8) * (tod === "day" || tod === "eve" ? 1 : 0) * (1 - wet * 2);
    if (b > 0.02) {
      const d = s.env.sun,
        w = Math.atan2(-d[2], -d[0]),
        X = m.x + Math.cos(w) * 340,
        Z = m.z + Math.sin(w) * 340,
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
    get wet() {
      return wet;
    },
    // for a script: 1 to rain, 0 to be fair, null to follow the clock; and how wet it is at once
    force: (v, now) => {
      force = v;
      if (now !== undefined) wet = now;
    },
    clear: () => {
      wet = 0;
      bow = 70;
    },
  };
})();
