// Whoever is in the machine is drawn as a picture of a few dozen dots, the way people and creatures were in the overworld of the games this kit was first made for: the same models, posed, laid down once for each of eight ways and each step, and kept, like the sheets of old. SPRITES.of(being, which way the camera stands) gives a picture for S.sprites (src/b3dgl.js); it draws a few new ones at a time and gives the nearest there is till then. Author: wingnut.
"use strict";
const SPRITES = (() => {
  const TAU = Math.PI * 2,
    PER = 2.3, // dots to a unit of the world
    PITCH = 0.55, // how far the pictures are seen from above
    // the light: from the upper left, a little before them
    LX = -0.62,
    LY = 0.62,
    LZ = 0.48,
    kept = new Map(),
    pals = new Map(),
    known = new WeakMap(); // (a model may be made anew, or be there in other colours, under the same name)
  let ready = null, // the pose's own (monPose), handed over by start
    spent = 0;
  const mix = (a, b, t) => {
    let v = 0;
    for (const s of [0, 8, 16]) v |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
    return v;
  };
  let ids = 0;
  const mark = o => (known.has(o) || known.set(o, ++ids), known.get(o));
  // the colours of a model by the number of its material: lit, middle, dark, highlight; and which of them shine
  const inks = (name, K) => {
    const key = name + mark(K.pal);
    let q = pals.get(key);
    if (q) return q;
    // (area.js has them in rows already: the highlight first, then lit, middle and dark; the line round him in parts of one)
    const T = K.pal.map(r => [r[1], r[2], r[3], r[0]]),
      dark = [0, 1, 2].reduce((v, i) => v | (Math.round(K.ink[i] * 150) << (i * 8)), 0),
      glow = HD_MONS[name].glow || [];
    pals.set(key, (q = { T, ink: dark, glow: new Set(glow) }));
    return q;
  };
  // one picture. R: a pose (monPose), k: how many dots to a unit of the model
  const draw = (name, R, K, k) => {
    const { T, ink, glow } = inks(name, K),
      cP = Math.cos(PITCH),
      sP = Math.sin(PITCH),
      ca = Math.cos(R.yaw),
      sa = Math.sin(R.yaw),
      Q = [];
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const P of R.L) {
      const M = P.M,
        n = M.c.length,
        m = P.m,
        o = P.o,
        q = new Float32Array(n * 4),
        flat = P[0].endsWith("_face");
      for (let i = 0; i < n; i++) {
        const a = M.p[i * 3],
          b = M.p[i * 3 + 1],
          c = M.p[i * 3 + 2],
          x = m[0] * a + m[1] * b + m[2] * c + o[0],
          y = m[3] * a + m[4] * b + m[5] * c + o[1],
          z = m[6] * a + m[7] * b + m[8] * c + o[2],
          wx = ca * x - sa * z,
          wz = sa * x + ca * z,
          X = wx * k,
          Y = -(y * cP - wz * sP) * k;
        q[i * 4] = X;
        q[i * 4 + 1] = Y;
        q[i * 4 + 2] = (wz * cP + y * sP) * k + (flat ? 0.3 : 0);
        if (X < x0) x0 = X;
        if (X > x1) x1 = X;
        if (Y < y0) y0 = Y;
        if (Y > y1) y1 = Y;
        const u = M.N[i * 3],
          v = M.N[i * 3 + 1],
          w = M.N[i * 3 + 2],
          nx = m[0] * u + m[1] * v + m[2] * w,
          ny = m[3] * u + m[4] * v + m[5] * w,
          nz = m[6] * u + m[7] * v + m[8] * w;
        q[i * 4 + 3] = (ca * nx - sa * nz) * LX + ny * LY + (sa * nx + ca * nz) * LZ;
      }
      Q.push(q);
    }
    // (as wide to the left of the feet as to the right, and room for the line round it)
    const half = Math.min(200, Math.ceil(Math.max(-x0, x1)) + 2),
      W = half * 2,
      top = Math.min(300, Math.ceil(-y0) + 2),
      low = Math.min(120, Math.max(0, Math.ceil(y1)) + 2),
      H = top + low,
      zb = new Float32Array(W * H).fill(-1e9),
      ci = new Uint8Array(W * H),
      lv = new Uint8Array(W * H),
      pt = new Uint8Array(W * H);
    R.L.forEach((P, pi) => {
      const q = Q[pi],
        M = P.M,
        I = M.I,
        flat = P[0].endsWith("_face");
      for (let j = 0; j < I.length; j += 3) {
        const A = I[j] * 4,
          B = I[j + 1] * 4,
          C = I[j + 2] * 4,
          ax = q[A] + half,
          ay = q[A + 1] + top,
          bx = q[B] + half,
          by = q[B + 1] + top,
          cx = q[C] + half,
          cy = q[C + 1] + top,
          ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (ar > -1e-6) continue; // (seen from behind)
        const X0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
          X1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)),
          Y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
          Y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
        for (let Y = Y0; Y <= Y1; Y++)
          for (let X = X0; X <= X1; X++) {
            const px = X + 0.5,
              py = Y + 0.5,
              b = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / ar,
              c = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / ar,
              a = 1 - b - c;
            if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
            const z = a * q[A + 2] + b * q[B + 2] + c * q[C + 2],
              o = Y * W + X;
            if (z <= zb[o]) continue;
            zb[o] = z;
            ci[o] = M.c[I[j]];
            pt[o] = pi + 1;
            const l = a * q[A + 3] + b * q[B + 3] + c * q[C + 3];
            lv[o] = flat ? 0 : l > 0.9 ? 3 : l > 0.42 ? 0 : l > -0.02 ? 1 : 2;
          }
      }
    });
    const out = new Uint32Array(W * H),
      LIT = 0xfe000000,
      ALL = 0xff000000;
    for (let o = 0; o < W * H; o++) {
      if (!pt[o]) continue;
      const g = glow.has(ci[o]);
      let c = (T[ci[o]] || T[0])[g ? 0 : lv[o]];
      // a line where one thing stands before another
      if (!g)
        for (const e of [o - 1, o + 1, o - W])
          if (pt[e] && zb[e] > zb[o] + (pt[e] === pt[o] ? 2.6 : 2.0)) {
            c = mix(c, ink, pt[e] === pt[o] ? 0.25 : 0.55);
            break;
          }
      out[o] = ((g ? LIT : ALL) | c) >>> 0;
    }
    // eyes and mouths are small drawings pinned on, dot for dot, narrower as they turn away
    for (const s of R.stamps || []) {
      const wx = ca * s[0] - sa * s[2],
        wz = sa * s[0] + ca * s[2],
        nx = ca * s[3] - sa * s[5],
        nz = sa * s[3] + ca * s[5],
        fc = nz / Math.max(1e-6, Math.hypot(nx, nz));
      if (fc < 0.22) continue;
      const rows = s[6].split("/"),
        n = rows[0].length,
        // (a face keeps its dots, however small he is; only those that are very small lose some)
        z = k > 0.62 ? 1 : 0.7,
        cols = Math.max(1, Math.round(n * z * Math.min(1, fc * 1.12))),
        high = Math.max(1, Math.round(rows.length * z)),
        X = Math.round(half + wx * k - cols / 2),
        Y = Math.round(top - (s[1] * cP - wz * sP) * k - high / 2),
        far = (wz * cP + s[1] * sP) * k;
      for (let v = 0; v < high; v++)
        for (let u = 0; u < cols; u++) {
          const ch =
              rows[Math.min(rows.length - 1, Math.floor(((v + 0.5) / high) * rows.length))][
                Math.min(n - 1, Math.floor(((u + 0.5) / cols) * n))
              ],
            o = (Y + v) * W + X + u;
          if (ch === "." || Y + v < 0 || Y + v >= H || !pt[o] || zb[o] > far + 4) continue;
          const i = ch.charCodeAt(0) - 65;
          if (T[i]) out[o] = ((glow.has(i) ? LIT : ALL) | T[i][0]) >>> 0;
        }
    }
    // and a line all round, dark, in a colour of his own
    const src = out.slice();
    for (let Y = 1; Y < H - 1; Y++)
      for (let X = 1; X < W - 1; X++) {
        const o = Y * W + X;
        if (pt[o]) continue;
        const e = pt[o - 1] ? o - 1 : pt[o + 1] ? o + 1 : pt[o + W] ? o + W : pt[o - W] ? o - W : -1;
        if (e >= 0) out[o] = (ALL | mix(src[e] & 0xffffff, ink, 0.8)) >>> 0;
      }
    return { w: W, h: H, low, rgba: new Uint8Array(out.buffer) };
  };
  const mod = (a, n) => ((a % n) + n) % n;
  return {
    PER,
    start: a => (ready = a),
    // so much time for new ones in the next picture, in milliseconds
    fresh: ms => (spent = performance.now() + ms),
    // b: a being (area.js). o: {air: its wings are open, act: something it does, step: a number that goes on by itself, wait: without a picture yet there is none till there is time for one}
    of: (b, cam, o = {}) => {
      const name = b.name,
        way = mod(Math.round((b.yaw + (o.turn || 0) - cam) / (TAU / 8)), 8),
        flier = HD_MONS[name].gait.plan === "flyer" || o.air,
        act = o.act || (b.act && b.actK > 0.4 ? b.act : ""),
        goes = !act && !flier && b.amp > 0.3,
        n = goes
          ? mod(Math.floor((b.ph / TAU) * 6), 6)
          : flier
            ? mod(Math.floor(o.step || 0), 4)
            : mod(Math.floor((o.step || 0) / 6), 2),
        run = goes && b.run > 0.5 ? 1 : 0,
        k = Math.max(2, Math.round(b.k * PER * 16)),
        id = [
          name,
          mark(HD_MONS[name]),
          mark(b.K.pal),
          k,
          way,
          act || (flier ? "fly" : goes ? "go" + run : "stand"),
          n,
        ].join();
      let q = kept.get(id);
      if (!q && (performance.now() < spent || (!b.pic && !o.wait))) {
        const R = ready.monPose(name, {
          ph: goes ? (n / 6) * TAU : 0,
          amp: goes ? 1 : 0,
          run,
          t: flier ? n * 9 : 36 + n * 60,
          id: 0,
          still: 1,
          yaw: -way * (TAU / 8),
          air: o.air ? 1 : 0,
          act: act || undefined,
          actK: act ? 1 : 0,
        });
        q = draw(name, R, b.K, k / 16);
        q.k = (b.k * 16) / k; // (how large a dot of it is in the world)
        kept.set(id, q);
        // (the oldest go when there are very many)
        if (kept.size > 1400) kept.delete(kept.keys().next().value);
      }
      if (q) b.pic = q;
      return b.pic;
    },
    get count() {
      return kept.size;
    },
  };
})();
