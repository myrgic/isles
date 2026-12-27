// What a boat leaves behind it: foam, that lies on the water where it was made and comes apart there. One field of it for everybody, some 500 units wide, that goes along with whoever plays; the water's shader draws from it (S.wake, src/b3dgl.js: froth), so that it is the same foam as on the beach. Every boat, whoever's it is, calls WAKE.hull once a tick; how fast it goes is taken from how far it got.
// WAKE.hull(o, half its length, half its width, how hard it turns): o is anything with x, z and yaw, and keeps o.wk. WAKE.dab(x, z, wide, how much): a splash. Author: wingnut.
"use strict";
const WAKE = (() => {
  const SMALL = matchMedia("(pointer:coarse)").matches,
    N = SMALL ? 192 : 288,
    CELL = 1.75,
    // so often the foam ages and what runs out from the bows goes on
    STEP = 1 / 24;
  let H = null,
    // (a place in the world is always the same cell, however the field moves: what leaves it on one side comes in as open water on the other)
    f = new Uint8Array(N * N),
    i0 = 1e9,
    j0 = 1e9,
    T = 0,
    left = 0,
    n = 1,
    alive = 0,
    arms = [], // [x, z, vx, vz, t, how long, how wide, how much]
    drops = [];
  const wrap = v => ((v % N) + N) % N,
    rnd = (a, b) => a + Math.random() * (b - a);
  const follow = (x, z) => {
    const i = Math.round(x / CELL) - N / 2,
      j = Math.round(z / CELL) - N / 2,
      di = i - i0,
      dj = j - j0;
    if (!di && !dj) return;
    if (Math.abs(di) >= N || Math.abs(dj) >= N) f.fill(0);
    else {
      for (let k = 0; k < Math.abs(di); k++) {
        const c = wrap(di > 0 ? i0 + N + k : i0 - 1 - k);
        for (let r = c; r < N * N; r += N) f[r] = 0;
      }
      for (let k = 0; k < Math.abs(dj); k++) {
        const r = wrap(dj > 0 ? j0 + N + k : j0 - 1 - k) * N;
        f.fill(0, r, r + N);
      }
    }
    i0 = i;
    j0 = j;
    n++;
  };
  // foam there, thickest in the middle: never less than there was
  const dab = (x, z, r, a) => {
    const u = x / CELL - i0,
      v = z / CELL - j0,
      R = Math.max(1.15, r / CELL);
    if (u < R || v < R || u > N - 1 - R || v > N - 1 - R) return;
    alive = 1;
    for (let j = Math.ceil(v - R); j <= v + R; j++)
      for (let i = Math.ceil(u - R); i <= u + R; i++) {
        const d = ((i - u) ** 2 + (j - v) ** 2) / (R * R);
        if (d >= 1) continue;
        const k = wrap(j + j0) * N + wrap(i + i0),
          q = 255 * Math.min(1, a) * (1 - d * d);
        if (q > f[k]) f[k] = q;
      }
  };
  const hull = (o, long, wide, tr = 0) => {
    const w = o.wk || (o.wk = { x: o.x, z: o.z, t: T, d: 0, v: 0 }),
      dt = T - w.t;
    if (dt <= 0) return;
    const dx = o.x - w.x,
      dz = o.z - w.z,
      s = Math.sin(o.yaw),
      c = Math.cos(o.yaw),
      on = dx * s + dz * c;
    w.t = T;
    w.x = o.x;
    w.z = o.z;
    // (put somewhere else, or not seen for a while)
    if (dt > 0.5 || Math.hypot(dx, dz) > 30) return void (w.v = 0);
    w.v += (on / dt - w.v) * (1 - Math.exp(-dt * 8));
    const v = Math.abs(w.v);
    if (v < 3 || !H || AWAY.on) return;
    const q = Math.min(1, (v - 3) / 30),
      at = (e, u) => [o.x + s * e + c * u, o.z + c * e - s * u];
    // where the stern was the water boils
    const back = w.v > 0 ? -1 : 1;
    for (let k = 0; k < 3; k++) dab(...at(back * long * rnd(0.84, 1.0), wide * rnd(-0.5, 0.5)), wide * rnd(0.3, 0.5), (0.5 + 0.5 * q) * rnd(0.8, 1)); // prettier-ignore
    // along her sides it is drawn out thin
    for (const e of [1, -1])
      for (let k = 0; k < 3; k++) {
        const u = rnd(-0.8, 0.75);
        dab(...at(long * u, e * wide * (1.04 - Math.max(0, u) ** 2 * 0.7)), 1.6 + wide * 0.05, (0.26 + 0.24 * q) * rnd(0.5, 1)); // prettier-ignore
      }
    // the bow throws it to both sides, more to the outside of a turn, and there it runs out in two lines
    w.d += Math.hypot(dx, dz);
    const gap = 2.6;
    while (w.d > gap) {
      w.d -= gap;
      for (const e of [1, -1]) {
        const [x, z] = at(long * 0.62, e * wide * 0.72),
          out = Math.min(26, v * 0.3) * e,
          much = (0.42 + 0.5 * q) * (1 - Math.max(-0.4, Math.min(0.4, tr * e * 0.4)));
        arms.push([x, z, c * out + s * w.v * 0.05, -s * out + c * w.v * 0.05, 0, rnd(2.2, 3) + long * 0.02, 1.3 + wide * 0.05, much]); // prettier-ignore
        // (spray, where she goes fast enough for it)
        if (v > 24 && Math.random() < q * 0.9)
          drops.push({
            p: [at(long * 0.86, e * wide * 0.34)[0], H.SEA + 0.8, at(long * 0.86, e * wide * 0.34)[1]],
            v: [
              c * out * rnd(0.6, 1.5) + s * w.v * 0.55,
              rnd(5, 9) + v * 0.12,
              -s * out * rnd(0.6, 1.5) + c * w.v * 0.55,
            ],
            t: 0,
            r: rnd(0.3, 0.6) + wide * 0.018,
          });
      }
    }
    if (arms.length > 900) arms.splice(0, arms.length - 900);
    if (drops.length > 160) drops.splice(0, drops.length - 160);
  };
  const age = () => {
    let any = 0;
    // (thick foam goes faster than the lace it leaves)
    for (let k = 0; k < f.length; k++) {
      const q = f[k];
      if (q) f[k] = q > 120 ? q - 7 : q > 1 ? q - 2 : ((any = 1), 0);
      if (q > 1) any = 1;
    }
    for (const a of arms) {
      a[4] += STEP;
      const slow = Math.exp(-0.42 * STEP);
      a[0] += a[2] * STEP;
      a[1] += a[3] * STEP;
      a[2] *= slow;
      a[3] *= slow;
      const q = 1 - a[4] / a[5];
      if (q > 0) dab(a[0], a[1], a[6] * (0.8 + 0.5 * (1 - q)), a[7] * q ** 0.7);
    }
    arms = arms.filter(a => a[4] < a[5]);
    alive = any || arms.length ? 1 : 0;
    n++;
  };
  return {
    start: isles => {
      H = isles;
      f.fill(0);
      arms = [];
      drops = [];
      i0 = j0 = 1e9;
    },
    hull,
    dab,
    tick: (dt, x, z) => {
      T += dt;
      if (AWAY.on) return;
      follow(x, z);
      for (const q of drops) {
        q.t += dt;
        q.v[1] -= 46 * dt;
        for (let k = 0; k < 3; k++) q.p[k] += q.v[k] * dt;
        if (q.p[1] < H.SEA - 0.2) ((q.t = 9), dab(q.p[0], q.p[2], 1.6, 0.4));
      }
      drops = drops.filter(q => q.t < 3);
      if (!alive) return void (left = 0);
      left = Math.min(left + dt, STEP * 4);
      while (left >= STEP) {
        left -= STEP;
        age();
      }
    },
    scene: (s, out) => {
      if (AWAY.on) return;
      if (alive) s.wake = { n: N, f, v: n, x: i0 * CELL, z: j0 * CELL, size: N * CELL };
      for (const q of drops) out.dot(q.p, q.r, [0.95, 0.99, 1], 0.9, { s: 0 });
    },
    get state() {
      return { arms: arms.length, drops: drops.length, alive };
    },
  };
})();
