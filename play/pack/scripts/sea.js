// The swell: out where no island breaks it the sea goes up and down, and whatever floats goes with it. The same few waves are worked out twice, here for boats and swimmers and in the shader for the water (B3_SWELL in src/b3dgl.js): whoever changes one changes the other. What it owes to others is in docs/WATER.md. isles.js calls start, tick, scene. Author: wingnut.
"use strict";
const SWELL = (() => {
  // [which way it runs (x, z), how far from crest to crest, how high, how fast its phase goes]
  const WAVES = [
      [0.8, 0.6, 150, 2.3, 1.0],
      [-0.35, 0.937, 94, 1.25, 1.3],
      [0.98, -0.199, 58, 0.7, 1.7],
      [0.3, 0.954, 37, 0.32, 2.2],
    ],
    TAU = Math.PI * 2,
    REACH = 420,
    CELL = 10,
    // from how far off an island's middle the water is free to rise
    // (as far as its arms reach: the swell lies over whatever it isn't told of)
    CALM = i => (i.arms ? i.r * 1.5 + 60 : i.r * (i.old || i.cut ? 1.15 : 1.2) + 66),
    sm = (a, b, v) => {
      const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  let H = null,
    T = 0,
    k = 1,
    net = null,
    C = [0, 0],
    near = [],
    rings = []; // (that run out over it: [x, z, how far out, how high], as in src/b3dgl.js)
  const open = (x, z) => {
    let m = 1e3;
    for (const [a, b, r] of near) m = Math.min(m, Math.hypot(x - a, z - b) - r);
    return m;
  };
  // how far above its middle the water stands there just now
  const at = (x, z) => {
    if (!H || AWAY.on) return 0;
    const a = k * sm(0, 110, open(x, z)) * (1 - sm(0.72, 1, Math.max(Math.abs(x - C[0]), Math.abs(z - C[1])) / REACH));
    if (a <= 0) return 0;
    let y = 0;
    for (const [u, v, l, h, w] of WAVES)
      y += h * (2 * Math.pow(0.5 + 0.5 * Math.sin(((u * x + v * z) * TAU) / l - T * w), 1.6) - 0.86);
    for (const [u, v, r, h] of rings) {
      const d = (Math.hypot(x - u, z - v) - r) / (9 + r * 0.03);
      y += h * (Math.exp(-d * d) - 0.45 * Math.exp(-((d + 1.7) ** 2)));
    }
    return y * a;
  };
  // what is so long and so wide, and lies there turned so: [how high, how far its bow dips, how far it leans]
  const ride = (x, z, yaw, long, wide) => {
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      f = at(x + s * long * 0.4, z + c * long * 0.4),
      b = at(x - s * long * 0.4, z - c * long * 0.4),
      l = at(x + c * wide * 0.5, z - s * wide * 0.5),
      r = at(x - c * wide * 0.5, z + s * wide * 0.5);
    return [(f + b + l + r) / 4, Math.atan2(b - f, long * 0.8) * 0.8, Math.atan2(l - r, wide) * 0.45];
  };
  const mesh = A => {
    const M = new B3Mesh(),
      n = REACH / CELL,
      c = [1, 1, 1];
    for (let i = -n; i < n; i++)
      for (let j = -n; j < n; j++) {
        const [a, b, d, e] = [i * CELL, (i + 1) * CELL, j * CELL, (j + 1) * CELL];
        M.quad([a, 0, e], [b, 0, e], [b, 0, d], [a, 0, d], c, 3, 1000, [0, 1, 0]);
      }
    return A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
  };
  return {
    start: h => {
      H = h;
      net = null;
    },
    at,
    set rings(L) {
      rings = L;
    },
    ride,
    tick: (dt, wild) => {
      // (its height follows the weather, slowly; and the clock keeps its pace, or the sea would jump)
      k += (1 + 0.75 * (wild || 0) - k) * Math.min(1, dt * 0.2);
      T += dt;
    },
    scene: (s, out) => {
      const m = H.api.st.me,
        e = H.api.st.free ? H.api.st.free.eye : [m.x, 0, m.z];
      C = [Math.round(e[0] / CELL) * CELL, Math.round(e[2] / CELL) * CELL];
      near = H.isles.L.map(i => [i.x, i.z, CALM(i)])
        .map(q => [q, Math.hypot(q[0] - C[0], q[1] - C[1]) - q[2]])
        .sort((p, q) => p[1] - q[1])
        .slice(0, 10)
        .map(q => q[0]);
      if (!net) net = mesh(H.api);
      s.world = s.world.concat({ m: net, M: b3.trs([C[0], H.isles.SEA, C[1]]), air: 1 });
      s.heave = rings;
      s.swell = { at: [C[0], C[1], REACH, k], t: T, calm: near };
      // (foam, wakes and rings lie on the water, wherever that is)
      const p = out.p,
        sea = H.isles.SEA;
      for (let i = 1; i < out.n * 16; i += 16)
        if (p[i] > sea - 0.1 && p[i] < sea + 0.7)
          p[i] += at(p[i - 1], p[i + 1]) + (Math.abs(p[i] - sea) < 0.7 ? 0.12 : 0);
    },
  };
})();
