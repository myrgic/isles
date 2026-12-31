// The swell: out where no island breaks it the sea goes up and down, and whatever floats goes with it. The same few waves are worked out twice, here for boats and swimmers and in the shader for the water (B3_SWELL in src/b3dgl.js): whoever changes one changes the other. What it owes to others is in docs/WATER.md. isles.js calls start, tick, scene. Author: wingnut.
"use strict";
const SWELL = (() => {
  // [which way it runs (x, z), how far from crest to crest, how high, how fast its phase goes]. The longer the faster, as in deep water: the speed is the root of 23.9 times a turn over its length
  const WAVES = [
      [0.8, 0.6, 320, 2.5, 0.685],
      [0.55, 0.835, 190, 2.9, 0.889],
      [-0.35, 0.937, 118, 1.6, 1.128],
      [0.98, -0.199, 71, 0.85, 1.454],
      [0.3, 0.954, 43, 0.4, 1.869],
    ],
    // (crests are narrow and troughs wide: the power, and what is taken off so that its middle stays where it is)
    PEAK = 2.2,
    MEAN = 0.719,
    TAU = Math.PI * 2,
    // the net of water: squares of 8 about whoever looks, and twice as large with each step out, to where the haze takes them
    CELL = 8,
    INNER = 192,
    STEPS = 5,
    REACH = INNER * 2 ** (STEPS - 1),
    SNAP = CELL * 2 ** (STEPS - 1),
    // from how far off an island's middle the water is free to rise
    // (as far as its arms reach: the swell lies over whatever it isn't told of)
    CALM = i => (i.arms ? i.r * 1.5 + 60 : i.r * (i.old || i.cut ? 1.15 : 1.2) + 66),
    // how far it is from still water, for every place: N by N numbers over all of the sea, the same ones for the picture and for the boats
    N = 256,
    sm = (a, b, v) => {
      const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  let H = null,
    T = 0,
    k = 1,
    net = null,
    C = [0, 0],
    calm = null, // {n, f: the numbers, e: how far they go each way, by: what they were made of}
    rings = []; // (that run out over it: [x, z, how far out, how high], as in src/b3dgl.js)
  // reefs: [x, z] of what the sea breaks on out there. About those it goes down, smoothly, from a good way off to next to nothing right beside them: so what lies there is not under every crest, and one can come alongside
  const chart = (L, reefs) => {
    const by = L.map(i => [i.x, i.z, CALM(i)].join()).join(";") + reefs.length;
    if (calm && calm.by === by) return;
    const e = Math.max(1600, ...L.map(i => Math.max(Math.abs(i.x), Math.abs(i.z)) + CALM(i) + 260)),
      f = new Uint8Array(N * N).fill(255),
      w = (2 * e) / N;
    for (const i of L) {
      const c = CALM(i),
        [a, b, u, v] = [i.x - c - 180, i.x + c + 180, i.z - c - 180, i.z + c + 180].map(q => Math.max(0, Math.min(N - 1, Math.floor((q + e) / w)))); // prettier-ignore
      for (let k = u; k <= v; k++)
        for (let j = a; j <= b; j++) {
          const d = Math.hypot((j + 0.5) * w - e - i.x, (k + 0.5) * w - e - i.z) - c,
            q = Math.max(0, Math.min(255, Math.round(((d + 20) / 180) * 255)));
          if (q < f[k * N + j]) f[k * N + j] = q;
        }
    }
    for (const [x, z] of reefs) {
      const [i, j] = [(x + e) / w - 0.5, (z + e) / w - 0.5],
        r = Math.ceil(400 / w);
      for (let k = Math.max(0, Math.round(j) - r); k <= Math.min(N - 1, Math.round(j) + r); k++)
        for (let h = Math.max(0, Math.round(i) - r); h <= Math.min(N - 1, Math.round(i) + r); h++) {
          const d = 28 + 132 * sm(50, 390, Math.hypot(h - i, k - j) * w),
            q = Math.min(255, Math.round(((d + 20) / 180) * 255));
          if (q < f[k * N + h]) f[k * N + h] = q;
        }
    }
    calm = { n: N, f, e, by };
  };
  // (as the card reads it: between four of them)
  const open = (x, z) => {
    if (!calm) return 160;
    const { f, e } = calm,
      u = ((x + e) / (2 * e)) * N - 0.5,
      v = ((z + e) / (2 * e)) * N - 0.5,
      i = Math.floor(u),
      j = Math.floor(v);
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 160;
    const a = u - i,
      b = v - j,
      k = j * N + i;
    return (((f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + N] * (1 - a) + f[k + N + 1] * a) * b) / 255) * 180 - 20;
  };
  // how far above its middle the water stands there just now
  const at = (x, z) => {
    if (!H || AWAY.on) return 0;
    const far = Math.max(Math.abs(x - C[0]), Math.abs(z - C[1])),
      a = k * sm(0, 110, open(x, z)) * (1 - sm(0.8, 1, far / REACH));
    if (a <= 0) return 0;
    // (no wave has a straight crest, and none is as high everywhere: all of it is pushed about, a little and in wide slow bends, and each wave has places where it stands high and others where there is next to nothing of it. They wander. So the few there are never make the same sea twice)
    const X = x + 16 * Math.sin(z * 0.0131 + T * 0.07) + 58 * Math.sin(z * 0.0037 - x * 0.0011 + T * 0.021),
      Z = z + 16 * Math.sin(x * 0.0117 - T * 0.06) + 58 * Math.sin(x * 0.0041 + z * 0.0013 - T * 0.017);
    let y = 0;
    for (let i = 0; i < WAVES.length; i++) {
      const q = WAVES[i];
      if (far > q[2] * 5) continue;
      y +=
        q[3] *
        (1 +
          0.85 *
            Math.sin(x * 0.0061 + z * 0.0043 + i * 1.9 + T * 0.05) *
            Math.sin(z * 0.0071 - x * 0.0038 + i * 2.7 - T * 0.04)) *
        (2 * Math.pow(0.5 + 0.5 * Math.sin(((q[0] * X + q[1] * Z) * TAU) / q[2] - T * q[4]), PEAK) - MEAN) *
        (1 - sm(q[2] * 3, q[2] * 5, far));
    }
    for (let i = 0; i < rings.length; i++) {
      const q = rings[i],
        u = x - q[0],
        v = z - q[1],
        d = (Math.sqrt(u * u + v * v) - q[2]) / (9 + q[2] * 0.03);
      y += q[3] * (Math.exp(-d * d) - 0.45 * Math.exp(-((d + 1.7) ** 2)));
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
  // What the wind takes off the tops: a wisp from a crest now and then, and in a storm from all of them. [x, y, z, its way (three), how old, how old it gets, how large]
  const spray = [],
    P = [0, 0, 0],
    WHITE = [0.94, 0.98, 1],
    FLAT = { s: 0 };
  const spindrift = dt => {
    if (!H || AWAY.on) return;
    const e = H.api.st.free ? { x: H.api.st.free.eye[0], z: H.api.st.free.eye[2] } : H.api.st.me,
      gale = sm(1.35, 2.2, k),
      most = HANDS.phone ? 70 : 220;
    for (let n = 0; n < 10 + 14 * gale && spray.length < most; n++) {
      const a = Math.random() * TAU,
        d = 24 + 190 * Math.sqrt(Math.random()),
        x = e.x + Math.cos(a) * d,
        z = e.z + Math.sin(a) * d,
        y = at(x, z);
      if (y < (6.2 - 0.9 * gale) * k || at(x + 5, z + 4) > y) continue;
      for (let j = 0; j < 5; j++) {
        const r = Math.random();
        spray.push([x + (Math.random() - 0.5) * 6, H.isles.SEA + y + r, z + (Math.random() - 0.5) * 6, (9 + 13 * r) * (1 + gale), 2 + 6 * Math.random(), (7 + 9 * r) * (1 + gale), 0, 0.7 + 0.7 * Math.random(), 0.28 + 0.5 * r]); // prettier-ignore
      }
    }
    for (let i = spray.length - 1; i >= 0; i--) {
      const q = spray[i];
      if ((q[6] += dt) > q[7]) {
        spray[i] = spray[spray.length - 1];
        spray.pop();
        continue;
      }
      q[4] -= 11 * dt;
      q[0] += q[3] * dt;
      q[1] += q[4] * dt;
      q[2] += q[5] * dt;
    }
  };
  // a step of the net: squares of c, from `from` out to `to`. Along its outer edge every other corner lies on the one beside it, where the next step has none: so there is no gap between two of them
  const mesh = (A, c, from, to) => {
    const M = new B3Mesh(),
      n = to / c,
      m = from / c,
      col = [1, 1, 1],
      p = (i, j) => {
        if (to < REACH) {
          if (Math.abs(i) === n && j & 1) j--;
          if (Math.abs(j) === n && i & 1) i--;
        }
        return [i * c, 0, j * c];
      };
    for (let i = -n; i < n; i++)
      for (let j = -n; j < n; j++) {
        if (i >= -m && i < m && j >= -m && j < m) continue;
        M.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), col, 3, 1000, [0, 1, 0]);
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
      k += (Math.min(2.35, 1 + 0.75 * (wild || 0)) - k) * Math.min(1, dt * 0.2);
      spindrift(dt);
      T += dt;
    },
    scene: (s, out) => {
      for (const q of spray) {
        const u = q[6] / q[7];
        P[0] = q[0];
        P[1] = q[1];
        P[2] = q[2];
        out.dot(P, q[8] * (0.6 + u), WHITE, 0.8 * Math.min(1, u * 9) * (1 - u), FLAT);
      }
      const m = H.api.st.me,
        e = H.api.st.free ? H.api.st.free.eye : [m.x, 0, m.z];
      C = [Math.round(e[0] / SNAP) * SNAP, Math.round(e[2] / SNAP) * SNAP];
      chart(H.isles.L, H.isles.reefs || []);
      if (!net)
        net = Array.from({ length: STEPS }, (_, k) => mesh(H.api, CELL * 2 ** k, k ? INNER * 2 ** (k - 1) : 0, INNER * 2 ** k)); // prettier-ignore
      const M = b3.trs([C[0], H.isles.SEA, C[1]]);
      s.world = s.world.concat(net.map(m => ({ m, M, air: 1 })));
      s.heave = rings;
      s.swell = { at: [C[0], C[1], REACH, k], t: T, calm };
      // (foam, wakes and rings lie on the water, wherever that is)
      const p = out.p,
        sea = H.isles.SEA;
      for (let i = 1; i < out.n * 16; i += 16)
        if (p[i] > sea - 0.1 && p[i] < sea + 0.7)
          p[i] += at(p[i - 1], p[i + 1]) + (Math.abs(p[i] - sea) < 0.7 ? 0.12 : 0);
    },
  };
})();
