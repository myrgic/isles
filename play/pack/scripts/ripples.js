// The water round whoever plays, as water: a square of it, some 160 units wide, that goes along with them. Whatever moves in it presses it down or throws it up; from there waves run out by themselves, through one another, and come back from the shore. The picture has them from S.rip (src/b3dgl.js), whatever floats from RIPPLES.at. The swell of the open sea is sea.js.
// RIPPLES.poke(x, z, wide, how much): once, a stone, a splash. RIPPLES.press(x, z, wide, how much, dt): for as long as something pushes, a hull, a swimmer. Author: wingnut.
"use strict";
const RIPPLES = (() => {
  const N = matchMedia("(pointer:coarse)").matches ? 76 : 100,
    CELL = 1.7,
    HALF = (N * CELL) / 2,
    // how fast a wave goes, and how soon it is lost
    C = 21,
    LOSS = 0.48,
    STEP = 1 / 60,
    MOST = 2.6;
  let H = null,
    h = new Float32Array(N * N),
    v = new Float32Array(N * N),
    // 1: water, 0: land, which throws it back
    wet = new Uint8Array(N * N),
    x0 = 1e9,
    z0 = 1e9,
    left = 0,
    loud = 0, // (how much goes on. At rest nothing is worked out)
    n = 0;
  const open = (i, j) => (H.isles.h(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL) < H.isles.SEA - 0.15 ? 1 : 0);
  // the square goes along by whole cells, and what is in it stays where it was in the world
  const follow = (x, z) => {
    const u = Math.round((x - HALF) / CELL) * CELL,
      w = Math.round((z - HALF) / CELL) * CELL,
      di = Math.round((u - x0) / CELL),
      dj = Math.round((w - z0) / CELL);
    if (Math.abs(di) < 6 && Math.abs(dj) < 6) return;
    x0 = u;
    z0 = w;
    const a = new Float32Array(N * N),
      b = new Float32Array(N * N),
      c = new Uint8Array(N * N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const p = i + di,
          q = j + dj,
          k = j * N + i;
        if (p >= 0 && q >= 0 && p < N && q < N) ((a[k] = h[q * N + p]), (b[k] = v[q * N + p]), (c[k] = wet[q * N + p]));
        else c[k] = open(i, j);
      }
    h = a;
    v = b;
    wet = c;
  };
  const each = (x, z, r, f) => {
    const i0 = (x - x0) / CELL - 0.5,
      j0 = (z - z0) / CELL - 0.5,
      R = (r * 2) / CELL;
    if (i0 < -R || j0 < -R || i0 > N + R || j0 > N + R) return;
    for (let j = Math.max(1, Math.ceil(j0 - R)); j <= Math.min(N - 2, j0 + R); j++)
      for (let i = Math.max(1, Math.ceil(i0 - R)); i <= Math.min(N - 2, i0 + R); i++) {
        const k = j * N + i;
        if (!wet[k]) continue;
        const d = (((i - i0) ** 2 + (j - j0) ** 2) * CELL * CELL) / (r * r);
        // (what goes down in the middle comes up round it: there is no more water than before)
        f(k, (1 - d) * Math.exp(-d));
      }
  };
  const poke = (x, z, r = 2, a = 1) => {
    if (!H || AWAY.on) return;
    loud = 1;
    each(x, z, Math.max(CELL * 1.05, r), (k, w) => (v[k] -= a * 9 * w));
  };
  const press = (x, z, r, a, dt) => {
    if (!H || AWAY.on || a <= 0) return;
    loud = 1;
    each(x, z, Math.max(CELL * 1.05, r), (k, w) => (v[k] -= a * 60 * w * dt));
  };
  const step = () => {
    const c = ((C * STEP) / CELL) ** 2 / STEP,
      keep = Math.exp(-LOSS * STEP);
    let most = 0;
    for (let j = 1; j < N - 1; j++)
      for (let i = 1, k = j * N + 1; i < N - 1; i++, k++) {
        if (!wet[k]) continue;
        const y = h[k],
          a = wet[k - 1] ? h[k - 1] : y,
          b = wet[k + 1] ? h[k + 1] : y,
          d = wet[k - N] ? h[k - N] : y,
          e = wet[k + N] ? h[k + N] : y;
        v[k] = (v[k] + (a + b + d + e - 4 * y) * c) * keep;
      }
    for (let j = 1; j < N - 1; j++) {
      // (at the edge of the square it is let out, or it would come back from nowhere)
      const ej = Math.min(j, N - 1 - j);
      for (let i = 1, k = j * N + 1; i < N - 1; i++, k++) {
        if (!wet[k]) continue;
        const e = Math.min(ej, i, N - 1 - i),
          y = Math.max(-MOST, Math.min(MOST, h[k] + v[k] * STEP)) * (e < 9 ? 0.86 + e * 0.0155 : 1);
        h[k] = y;
        const q = y < 0 ? -y : y;
        if (q > most) most = q;
      }
    }
    if (most < 0.004) {
      loud = 0;
      h.fill(0);
      v.fill(0);
    }
  };
  // how high the water stands there, over the swell
  const at = (x, z) => {
    if (!loud || AWAY.on) return 0;
    const i = (x - x0) / CELL - 0.5,
      j = (z - z0) / CELL - 0.5;
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0;
    const p = i | 0,
      q = j | 0,
      f = i - p,
      g = j - q,
      k = q * N + p;
    return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + N] * (1 - f) + h[k + N + 1] * f) * g;
  };
  return {
    start: q => {
      H = q;
      x0 = z0 = 1e9;
      loud = 0;
      h.fill(0);
      v.fill(0);
    },
    poke,
    press,
    at,
    has: (x, z) => x > x0 + 6 && z > z0 + 6 && x < x0 + N * CELL - 6 && z < z0 + N * CELL - 6,
    tick: (dt, x, z) => {
      if (AWAY.on) return;
      follow(x, z);
      // rain: a drop here and there
      const w = WEATHER.wet || 0;
      if (w > 0.15) for (let k = 0; k < 3; k++) if (Math.random() < w * dt * 14) poke(x0 + Math.random() * N * CELL, z0 + Math.random() * N * CELL, 1.8, 0.1 + 0.1 * Math.random()); // prettier-ignore
      if (!loud) return void (left = 0);
      left = Math.min(left + dt, STEP * 3);
      while (left >= STEP) {
        step();
        left -= STEP;
      }
      n++;
    },
    scene: s => {
      if (loud && !AWAY.on) s.rip = { n: N, x: x0, z: z0, size: N * CELL, h, v: n };
    },
    get loud() {
      return !!loud;
    },
  };
})();
