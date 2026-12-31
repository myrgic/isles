// What stands in the open sea between the islands: great rocks (an arch, a blade, slabs, a boulder on a neck, teeth), one arch far larger than the rest with a ship on it, and ships that came to grief on some of them. They are there to be steered by and to be looked at; nothing is to be had from them, and nothing is kept.
// Where they stand follows from where they are and nothing else, so everybody has the same ones. An island laid near one takes its place. Drawn by themselves, not with the land (that is full: land.js), so the land and its worker know nothing of them.
// isles.js calls start, tick, scene. MARKS.hit(x, z, r): does it stand there (boats, swimmers), MARKS.list: [{x, z, yaw, k, how: its shape, wreck, tops: where a gull can sit}]. wild.js has the gulls over them. Author: wingnut.
"use strict";
const MARKS = (() => {
  const { add, sub, mul, mix, cross, norm, dot, smooth: sm, hex: hx } = b3,
    TAU = Math.PI * 2,
    FOAM = [0.84, 0.92, 0.95],
    FLAT = { s: 0 },
    LAMP = [1, 0.78, 0.42],
    // one to a square so wide, somewhere in it
    STEP = 1080,
    FAR = HANDS.phone ? 2100 : 2900,
    FOOT = -58; // (how far down they go: past where anybody dives)
  let H = null,
    A = null,
    T = 0,
    list = [],
    by = "",
    about = [],
    askT = 0,
    drops = [],
    moan = 4;
  const wrecks = () => about.filter(q => q.wreck);
  const hash = (...n) => {
      const x = Math.sin(n.reduce((s, v, i) => s + v * [12.9898, 78.233, 37.719, 4.581][i], 1.7)) * 43758.5453;
      return x - Math.floor(x);
    },
    noise = (x, y, s) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v);
      return (
        (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) +
        (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b
      );
    };
  // ---- rock. Colours: of its beds, light and dark, and of what grows on top
  const LIME = [hx(0xd8ccb0), hx(0xa89c8c), hx(0x7da858)],
    RUST = [hx(0xd09a6c), hx(0x94604c), hx(0x9aa050)],
    SLATE = [hx(0x8c92a0), hx(0x5c6072), hx(0x6c9468)];
  // ---- blocks. A rock is blocks that lean on one another, and a block is what is left of a box when a few flat pieces have been struck off it: large plain faces, one side steep and the other a long shoulder, a peak that isn't in the middle and is broken off, worn edges that catch the light. Nothing round, and nothing the same all the way up: that is a pipe
  // L: planes [nx, ny, nz, d] in the block's own measure, what lies past them goes. put: from there into the world
  const hewn = (M, box, L, put, { hue, seed, tall, worn = 0.05 }) => {
    const [x0, y0, z0, x1, y1, z1] = box,
      V = (x, y, z) => [x, y, z];
    let F = [
      [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)],
      [V(x0, y1, z0), V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0)],
      [V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), V(x1, y0, z0)],
      [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)],
      [V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)],
      [V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x1, y0, z1)],
    ];
    for (const [a, b, c, d] of L) {
      const far = p => p[0] * a + p[1] * b + p[2] * c - d,
        cut = [],
        G = [];
      for (const f of F) {
        const o = [];
        f.forEach((p, k) => {
          const q = f[(k + 1) % f.length],
            u = far(p),
            v = far(q);
          if (u <= 0) o.push(p);
          if (u < 0 !== v < 0 && Math.abs(u - v) > 1e-9) {
            const m = mix(p, q, u / (u - v));
            o.push(m);
            cut.push(m);
          }
        });
        if (o.length > 2) G.push(o);
      }
      // (the face where it broke: all the points on it, in their order round the middle)
      if (cut.length > 2) {
        const m = mul(cut.reduce(add), 1 / cut.length),
          n = norm([a, b, c]),
          e = norm(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)),
          g = cross(n, e),
          turn = p => Math.atan2(dot(sub(p, m), g), dot(sub(p, m), e)),
          o = [];
        for (const p of cut.sort((p, q) => turn(p) - turn(q))) if (!o.length || Math.hypot(...sub(p, o[o.length - 1])) > 1e-5) o.push(p); // prettier-ignore
        if (o.length > 2) G.push(o);
      }
      F = G;
    }
    const all = F.flat().map(put),
      mid = mul(all.reduce(add), 1 / all.length);
    F.forEach((f, k) => {
      let w = f.map(put);
      const c = mul(w.reduce(add), 1 / w.length);
      let n = [0, 0, 0];
      w.forEach((p, q) => (n = add(n, cross(sub(p, c), sub(w[(q + 1) % w.length], c)))));
      if (Math.hypot(...n) < 0.05) return;
      n = norm(n);
      if (dot(n, sub(c, mid)) < 0) ((w = w.reverse()), (n = mul(n, -1)));
      const shade = 0.42 + 0.3 * hash(k, seed, 5),
        wide = Math.min(...w.map(p => Math.hypot(...sub(p, c)))),
        inner = w.map(p => mix(p, c, Math.min(0.3, (worn * tall ** 0.75 + 0.25) / Math.max(wide, 1)))),
        // light above, darker down; at the foot wet, with weed; and under water it goes over into coral
        hueAt = (p, m, green) => {
          const y = p[1];
          let v = mix(hue[1], hue[0], clamp(shade + 0.3 * sm(0, 1, y / tall) - 0.06));
          v = mul(v, (0.95 + 0.1 * n[1]) * m);
          if (green) v = mix(v, mul(hue[2], 0.9 + 0.2 * hash(k, seed, 9)), green);
          if (y < 7) v = mul(v, 1 - 0.42 * sm(7, 2, y));
          if (y < 4) v = mix(v, hx(0x35563a), 0.55 * sm(4, 0.5, y) * sm(-14, -3, y));
          if (y < -3) v = mix(v, hx(0x4c6c70), 0.6 * sm(-3, -12, y));
          return v;
        },
        grown = n[1] > 0.52 && c[1] > 13 ? 0.92 : 0;
      w.forEach((p, q) => {
        const e = (q + 1) % w.length,
          out = norm(sub(mul(add(p, w[e]), 0.5), c)),
          rim = norm(add(n, mul(out, 0.55))),
          m = rim[1] > -0.2 ? 1.1 : 0.94;
        M.quad(p, w[e], inner[e], inner[q], [hueAt(p, m, grown * 0.25), hueAt(w[e], m, grown * 0.25), hueAt(inner[e], m, grown * 0.8), hueAt(inner[q], m, grown * 0.8)], 0, 0, rim); // prettier-ignore
        M.tri(
          c,
          inner[q],
          inner[e],
          [hueAt(c, 1, grown), hueAt(inner[q], 1, grown), hueAt(inner[e], 1, grown)],
          0,
          0,
          n,
        );
      });
    });
  };
  const clamp = v => Math.max(0, Math.min(1, v));
  // One that stands: a and b half as wide at the top of the water, h high. way: where its long shoulder is; steep: how fast it narrows (1: to nothing at its full height); lean: where its head is, against its foot
  const crag = (M, x, z, a, b, h, o = {}) => {
    const { seed = 1, hue = LIME, way = hash(seed, 1) * TAU, steep = 0.8, lean = [0, 0], n = 7, flat = 0, yaw = 0 } = o,
      // (what is low and wide goes down as if it were higher, or it would be a dish)
      hs = Math.max(h, a * 1.1),
      top = h / hs,
      L = [],
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.7 * (hash(k, seed, 2) - 0.5)) / n) * TAU,
        i = flat ? 0.12 : Math.max(0.1, steep * (1 + 0.62 * Math.cos(t - way)) * (0.85 + 0.3 * hash(k, seed, 3))),
        r = 0.86 + 0.2 * hash(k, seed, 4);
      L.push([Math.cos(t), i, Math.sin(t), r]);
      // (another piece struck off, from some way up)
      if (hash(k, seed, 6) < 0.6) {
        const t2 = t + 0.5 * (hash(k, seed, 7) - 0.5),
          at = top * (0.3 + 0.45 * hash(k, seed, 8)),
          more = 0.35 + 0.5 * hash(k, seed, 9);
        L.push([Math.cos(t2), i + more, Math.sin(t2), r + more * at]);
      }
    }
    const t = way + Math.PI + (hash(seed, 11) - 0.5);
    L.push([
      0.34 * Math.cos(t + Math.PI) * (flat ? 0.1 : 1),
      1,
      0.34 * Math.sin(t + Math.PI) * (flat ? 0.1 : 1),
      top * 0.96,
    ]);
    if (!flat) L.push([0.9 * Math.cos(t + 1.9), 1, 0.9 * Math.sin(t + 1.9), top * 1.02]);
    hewn(M, [-4, FOOT / hs, -4, 4, top * 1.02, 4], L, ([X, Y, Z]) => {
      const u = X * a + (lean[0] * Y) / top,
        v = Z * b + (lean[1] * Y) / top;
      return [x + u * c + v * s, Y * hs, z - u * s + v * c];
    }, { hue, seed, tall: Math.max(14, h) }); // prettier-ignore
  };
  // one that lies, from one place to another
  const slab = (M, p, q, a, b, o = {}) => {
    const { seed = 1, hue = LIME, taper = 0.25, tall = 60, n = 6 } = o,
      l = Math.hypot(...sub(q, p)),
      d = norm(sub(q, p)),
      x = norm(cross(Math.abs(d[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1], d)),
      y = cross(d, x),
      L = [];
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.6 * (hash(k, seed, 2) - 0.5)) / n) * TAU,
        i = taper * (0.4 + 1.2 * hash(k, seed, 3));
      L.push([Math.cos(t), i, Math.sin(t), 0.9 + 0.2 * hash(k, seed, 4) + i * 0.3]);
    }
    for (const e of [1, -1])
      for (const m of [0, 1]) {
        const t = hash(e, m, seed) * TAU + m * 2.6;
        L.push([Math.cos(t) * (0.12 + 0.3 * m), e, Math.sin(t) * (0.12 + 0.3 * m), (e > 0 ? 1 : 0) + 0.02 + 0.12 * m]);
      }
    hewn(M, [-2.5, -0.3, -2.5, 2.5, 1.3, 2.5], L, ([X, Y, Z]) => add(add(p, mul(d, Y * l)), add(mul(x, X * a), mul(y, Z * b))), { hue, seed, tall }); // prettier-ignore
  };
  // (the stones on the bottom of the sea, swim.js: along a line, so thick)
  const stone = (M, L, wide, { thick = 0.8, seed = 1, hue = LIME } = {}) => slab(M, L[0], L[L.length - 1], wide(0.25), wide(0.25) * thick, { seed, hue, taper: 0.5, tall: 30 }); // prettier-ignore
  const post = (M, x, z, h, r, { seed = 1, hue = LIME, lean = [0, 0], thick = 0.8, flat = 0 } = {}) =>
    crag(M, x, z, r, r * Math.max(0.6, thick), h, { seed, hue, lean, flat, steep: flat ? 0.1 : 0.72, n: flat ? 9 : 6 });
  // each: what draws it, [x, z, how wide] of what one runs into, and where a gull sits
  const ROCKS = {
    // (two crags that fell against each other, and one can sail through under them)
    arch: {
      often: 3,
      hit: [[-60, 0, 28], [58, 2, 28], [88, 8, 13], [-84, 12, 11]], // prettier-ignore
      tops: [[-2, 88, 0], [-84, 28, 12], [88, 26, 8]], // prettier-ignore
      make: M => {
        crag(M, -60, 0, 33, 24, 70, { seed: 3, way: Math.PI, steep: 0.55, lean: [27, 0] });
        crag(M, 58, 2, 34, 25, 66, { seed: 8, way: 0, steep: 0.58, lean: [-24, 0] });
        crag(M, -44, 16, 17, 13, 40, { seed: 23, way: 2.6, steep: 0.6, lean: [9, -5] });
        slab(M, [-44, 48, 0], [-4, 74, 1], 19, 20, { seed: 26, taper: 0.35, tall: 80 });
        slab(M, [48, 44, 2], [6, 70, 0], 18, 19, { seed: 29, taper: 0.3, tall: 80 });
        slab(M, [-15, 72, 1], [14, 76, 0], 12, 15, { seed: 37, taper: 0.4, tall: 80 });
        crag(M, 88, 8, 15, 12, 28, { seed: 14, way: 0.3, lean: [-5, 0] });
        crag(M, -84, 12, 13, 11, 30, { seed: 17, way: 2.8, lean: [6, -2] });
        crag(M, 74, 24, 9, 8, 11, { seed: 19 });
      },
    },
    // (a high blade, and others that broke off it and lean against its foot)
    needle: {
      often: 3,
      hit: [[0, 0, 21], [24, 11, 14], [-20, 16, 11], [40, -4, 8]], // prettier-ignore
      tops: [[9, 90, 3], [27, 45, 13]], // prettier-ignore
      make: M => {
        crag(M, 0, 0, 25, 17, 94, { seed: 2, way: 0.35, steep: 0.74, lean: [6, 3], hue: SLATE, n: 6 });
        crag(M, 24, 11, 17, 13, 47, { seed: 21, way: 0.6, steep: 0.7, lean: [-3, 1], hue: SLATE });
        crag(M, -20, 16, 13, 11, 30, { seed: 9, way: 2.4, lean: [6, -5], hue: SLATE });
        crag(M, 40, -4, 11, 9, 17, { seed: 24, way: 0, hue: SLATE });
      },
    },
    // (a boulder on a neck it has long been about to fall from)
    stack: {
      often: 2,
      hit: [[0, 0, 22], [-24, 10, 11]], // prettier-ignore
      tops: [[-14, 70, 2], [8, 82, 0]], // prettier-ignore
      make: M => {
        crag(M, 0, 0, 25, 21, 34, { seed: 6, way: 2.7, steep: 0.6, hue: RUST });
        slab(M, [1, 24, 0], [3, 42, 0], 11, 10, { seed: 7, taper: 0.1, tall: 60, hue: RUST });
        slab(M, [-24, 53, 2], [22, 60, -3], 19, 21, { seed: 44, taper: 0.45, tall: 78, hue: RUST });
        slab(M, [-6, 66, 3], [18, 72, -2], 11, 13, { seed: 47, taper: 0.4, tall: 78, hue: RUST });
        crag(M, -24, 10, 13, 10, 16, { seed: 31, hue: RUST });
      },
    },
    // (slabs of one bed, all tipped the same way by whatever it was)
    fin: {
      often: 3,
      hit: [[-12, 0, 17], [16, 4, 16], [42, 12, 13], [-38, -8, 9]], // prettier-ignore
      tops: [[30, 66, 5], [54, 40, 15]], // prettier-ignore
      make: M => {
        crag(M, -4, 0, 31, 13, 70, { seed: 7, way: Math.PI, steep: 0.72, lean: [36, 4], hue: RUST });
        crag(M, 22, 12, 23, 10, 45, { seed: 33, way: Math.PI, steep: 0.7, lean: [26, 4], hue: RUST });
        crag(M, 46, 4, 16, 9, 26, { seed: 11, way: Math.PI, steep: 0.7, lean: [15, 2], hue: RUST });
        crag(M, -38, -8, 11, 8, 13, { seed: 13, way: Math.PI, lean: [6, 0], hue: RUST });
      },
    },
    teeth: {
      often: 2,
      hit: [[-36, 6, 11], [-13, -4, 15], [12, 3, 10], [33, -5, 12], [52, 4, 8]], // prettier-ignore
      tops: [[-10, 35, -3], [33, 25, -5]], // prettier-ignore
      make: M =>
        [
          [-36, 6, 21, 12, 2.6],
          [-13, -4, 38, 16, 3.4],
          [12, 3, 14, 12, 1],
          [33, -5, 28, 13, 0.2],
          [52, 4, 11, 9, 0],
        ].forEach(([x, z, h, r, way], k) => crag(M, x, z, r, r * 0.75, h, { seed: 41 + k * 3, way, steep: 0.72, lean: [(x > 0 ? -0.12 : 0.12) * h, 1], hue: SLATE })), // prettier-ignore
    },
  };

  // ---- ships. A hull of ribs and strakes, laid out along z (the stern at -46, the bow at 46), whole or only from `from` to `to`, where it broke; the ribs stand out past the planks there. gone: how many planks it has lost
  const OAK = [hx(0x8a6244), hx(0x6c4a36), hx(0x57402f)],
    WORN = hx(0x9a8a70),
    SAIL = [hx(0xe4dcc4), hx(0xc4b898)];
  const timber = (M, L, r, c, seg = 5) => {
    for (let k = 0; k + 1 < L.length; k++) {
      const d = norm(sub(L[k + 1], L[k])),
        x = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)),
        y = cross(d, x),
        P = (p, i, w) => add(p, add(mul(x, Math.cos((i / seg) * TAU) * w), mul(y, Math.sin((i / seg) * TAU) * w))),
        [a, b] = Array.isArray(r) ? [r[0] + ((r[1] - r[0]) * k) / (L.length - 1), r[0] + ((r[1] - r[0]) * (k + 1)) / (L.length - 1)] : [r, r]; // prettier-ignore
      for (let i = 0; i < seg; i++) M.quad(P(L[k], i, a), P(L[k], i + 1, a), P(L[k + 1], i + 1, b), P(L[k + 1], i, b), mul(c, 0.86 + 0.2 * ((i % 2) + 0))); // prettier-ignore
      if (k + 2 === L.length) for (let i = 0; i < seg; i++) M.tri(L[k + 1], P(L[k + 1], i, b), P(L[k + 1], i + 1, b), mul(c, 1.1)); // prettier-ignore
    }
  };
  const ship = (M, from, to, gone, seed) => {
    const r = b3.rnd(seed),
      N = 8,
      // half as wide there, how high its side goes, how deep its keel
      wide = z => 11.5 * Math.min(1, ((47.5 - z) / 34) ** 0.62) * (0.8 + 0.2 * sm(-46, -20, z)),
      top = z => 9 + 5 * sm(-6, -40, z) + 3.4 * sm(18, 46, z),
      keel = z => -9 + 12 * sm(24, 47, z) ** 2 + 4 * sm(-34, -46, z),
      // u: 0 the keel, 1 the rail
      at = (z, u, s) => [s * wide(z) * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) ** 0.72 * (1 - 0.08 * u), keel(z) + (top(z) - keel(z)) * u, z], // prettier-ignore
      S = 4.6;
    for (const s of [1, -1])
      for (let j = 0; j < N; j++) {
        // (each strake ends somewhere else)
        const a = from <= -46 ? from : from + r() * 13,
          b = to >= 46 ? to : to - r() * 13;
        for (let z = a; z < b - 0.4; z += S) {
          const e = Math.min(b, z + S),
            broke = (from > -46 && z < from + 20) || (to < 46 && z > to - 20);
          if (r() < gone * (broke ? 2.2 : 1)) continue;
          const c = mul(mix(OAK[(j + (seed & 1)) % 3], WORN, 0.25 * r() + (j > 5 ? 0.15 : 0)), 0.88 + 0.2 * r()),
            g = 0.012,
            P = [at(z, j / N + g, s), at(e, j / N + g, s), at(e, (j + 1) / N - g, s), at(z, (j + 1) / N - g, s)];
          if (s < 0) P.reverse();
          M.sides(P, j === N - 2 ? mix(c, hx(0xb04038), 0.55) : c, mul(c, 0.55), { gap: 0.55 });
        }
      }
    for (let z = Math.max(-44, from - 7); z <= Math.min(44, to + 7); z += 5.6)
      for (const s of [1, -1]) {
        const past = z < from || z > to,
          m = past ? 0.5 + 0.45 * r() : 1.04;
        timber(M, [0, 0.18, 0.4, 0.62, 0.82, 1].map(u => mul(at(z, u * m, s), 1)).map(p => [p[0] * 0.93, p[1] + 0.3, p[2]]), 0.62, mul(OAK[1], 0.9), 4); // prettier-ignore
      }
    // the keel, the rail, and what is left of the deck
    const zs = Array.from({ length: 12 }, (_, k) => Math.max(-46, from - 9) + (k / 11) * (Math.min(46.8, to + 9) - Math.max(-46, from - 9))); // prettier-ignore
    timber(M, zs.map(z => [0, keel(z) - 0.4, z]), 1.1, OAK[2]); // prettier-ignore
    for (const s of [1, -1]) timber(M, zs.filter(z => z >= from + 3 && z <= to - 3).map(z => at(z, 1, s)), 0.75, mul(OAK[0], 0.8)); // prettier-ignore
    for (let z = from + 5; z < to - 4; z += 2.2)
      if (r() > gone * 1.6) {
        const w = wide(z) * 0.88,
          y = top(z) - 3.4,
          c = mul(mix(WORN, OAK[0], 0.4 * r()), 0.85 + 0.25 * r()),
          a = r() < 0.2 ? w * (r() - 0.3) : -w;
        M.sides([[a, y, z + 2], [w, y, z + 2], [w, y, z], [a, y, z]], c, mul(c, 0.5), { gap: 0.4 }); // prettier-ignore
      }
    if (from <= -46) {
      // the stern: flat, with a row of windows, and one of them has a light in it
      const E = [0.12, 0.34, 0.56, 0.78, 1];
      for (let k = 0; k < 4; k++) {
        const [a, b, c, d] = [at(-46, E[k], -1), at(-46, E[k], 1), at(-46, E[k + 1], 1), at(-46, E[k + 1], -1)];
        M.sides([b, a, d, c], mul(OAK[k % 3], 1), mul(OAK[2], 0.6), { gap: 0.6 });
      }
      for (const x of [-6, -2, 2, 6]) M.box(x, top(-46) - 7.6, -46.3, 2.6, 3.6, 0.8, x === 2 ? hx(0xffd27a) : hx(0x2c3440), x === 2 ? 1.25 : 0); // prettier-ignore
      M.box(0, top(-46) - 9, -46.5, 17, 0.9, 1.2, hx(0xc89a48));
      M.box(0, top(-46) - 0.4, -46.5, 20, 1.3, 1.4, hx(0xc89a48));
    }
    if (to >= 46) timber(M, [[0, top(44) - 2, 40], [0, top(46) + 8, 66]], [1.1, 0.45], OAK[0]); // prettier-ignore
    return { at, top, r };
  };
  // a mast with a yard across it and what the wind has left of the sail
  const mast = (M, foot, head, wide, r, bare) => {
    const d = sub(head, foot),
      at = u => add(foot, mul(d, u)),
      up = norm(d),
      x = norm(cross(up, [0, 0, 1]));
    timber(M, [foot, at(0.5), head], [1.25, 0.6], mul(OAK[0], 0.95), 6);
    for (const [u, w] of [
      [0.84, wide * 0.72],
      [0.5, wide],
    ]) {
      const c = at(u),
        tip = (u < 0.6 ? 0.22 : -0.12) * w;
      timber(M, [add(add(c, mul(x, -w)), mul(up, -tip)), c, add(add(c, mul(x, w)), mul(up, tip))], 0.55, OAK[1], 4);
      if (bare) continue;
      const n = 9,
        rows = 5,
        deep = Math.hypot(...d) * 0.29,
        P = (i, j) => {
          const s = (i / n) * 2 - 1,
            v = j / rows;
          return add(add(add(c, mul(x, s * w * 0.94)), mul(up, s * tip - v * deep)), [0, 0, 0.8 + 3.4 * Math.sin(v * 2.6) * (1 - s * s * 0.6)]); // prettier-ignore
        };
      for (let i = 0; i < n; i++) {
        const l = 1 + Math.floor(r() * rows * 1.15);
        for (let j = 0; j < Math.min(rows, l); j++) {
          if (r() < 0.12) continue;
          const q = mul(mix(SAIL[0], SAIL[1], r()), 0.92 + 0.1 * r()),
            a = P(i, j),
            b = P(i + 1, j),
            e = P(i + 1, j + 1),
            f = P(i, j + 1);
          // (the lowest of each strip hangs down in a point)
          if (j === l - 1) M.sides([f, b, a], q, mul(q, 0.8), { kind: 2, num: [0.5 + j * 0.2, 0.2 + j * 0.2, 0.2 + j * 0.2] }); // prettier-ignore
          else M.sides([f, e, b, a], q, mul(q, 0.8), { kind: 2, num: [0.4 + j * 0.2, 0.4 + j * 0.2, 0.2 + j * 0.2, 0.2 + j * 0.2] }); // prettier-ignore
        }
      }
    }
    // (a few lines still hold it)
    for (const s of [1, -1]) timber(M, [at(0.93), add(foot, add(mul(x, s * 10), [0, 0, -9]))], 0.14, hx(0x4c4438), 3);
  };
  // What she ran on: a shelf that the sea washes over, low, broken at its edge and dark with weed, and the rocks on it that hold her. L: [x, z, how high, how wide]
  const shelf = (M, seed, L) =>
    L.forEach(([x, z, h, r], k) => post(M, x, z, h, r, { seed: seed + k * 2, rows: 16, seg: 15, hue: SLATE, flat: 1, thick: 0.8, turn: k * 1.3, form: q => 1.05 - 0.2 * q })); // prettier-ignore
  const reef = (M, seed, L) =>
    L.forEach(([x, z, h, r], k) => post(M, x, z, h, r, { seed: seed + k, rows: 18, seg: 10, hue: k % 2 ? LIME : SLATE, lean: [r * 0.2, r * 0.1] })); // prettier-ignore
  // tip: how she lies: [how far she is raised, how far her bow points down, how far she leans]. foot: what stays level about her
  const WRECKS = {
    stern: {
      // she went down by the head: her stern stands up out of the water, and the mast of her other half beside it
      tip: [9, 0.36, 0.24],
      hit: [[0, -30, 19], [0, -8, 25], [4, 16, 19], [27, 30, 9], [-27, 4, 9]], // prettier-ignore
      tops: [[0, 40, -34], [23, 32, 33]], // prettier-ignore
      make: M => {
        const { r } = ship(M, -46, 4, 0.07, 3);
        mast(M, [0, 2, -16], [2, 50, -20], 15, r);
      },
      foot: M => {
        const r = b3.rnd(9);
        shelf(M, 51, [
          [0, -10, 2.6, 27],
          [6, 16, 1.6, 20],
          [-14, -30, 1.9, 15],
        ]);
        reef(M, 21, [[-17, -14, 13, 9], [-27, 4, 6, 9], [16, -24, 11, 8], [14, -4, 7, 9], [-9, 12, 8, 8], [27, 30, 5, 8], [4, 27, 4, 7]]); // prettier-ignore
        mast(M, [16, -14, 26], [25, 34, 34], 11, r);
        adrift(M, r, 30);
      },
    },
    bow: {
      // her bow on the rocks, her bowsprit at the sky
      tip: [9, -0.33, -0.24],
      hit: [[0, 12, 25], [2, 34, 19], [-22, 22, 11], [20, 34, 10], [0, -10, 12]], // prettier-ignore
      tops: [[2, 43, 56], [-9, 41, -4]], // prettier-ignore
      make: M => {
        const { r } = ship(M, -6, 46, 0.1, 4);
        mast(M, [0, 0, 14], [-3, 46, 10], 14, r);
      },
      foot: M => {
        const r = b3.rnd(12);
        shelf(M, 61, [
          [0, 14, 2.4, 26],
          [4, 36, 1.7, 19],
        ]);
        reef(M, 31, [[-17, 24, 15, 10], [17, 30, 11, 9], [6, 46, 8, 9], [13, 8, 8, 8], [-14, 2, 6, 8], [-6, -14, 3, 7]]); // prettier-ignore
        adrift(M, r, 34);
      },
    },
    ribs: {
      // an old one, on her side: ribs, and little else
      tip: [6.5, 0.05, 0.5],
      hit: [[2, -24, 21], [0, 6, 25], [-2, 32, 18], [12, -42, 7]], // prettier-ignore
      tops: [[-14, 17, -6], [22, 16, 5]], // prettier-ignore
      make: M => {
        const { r } = ship(M, -40, 40, 0.5, 6);
        mast(M, [0, 2, 2], [6, 34, 0], 10, r, true);
      },
      foot: M => {
        shelf(M, 71, [
          [2, -22, 2.2, 22],
          [0, 6, 2.6, 25],
          [-2, 30, 1.8, 19],
        ]);
        reef(M, 41, [[22, 4, 14, 10], [-18, -22, 6, 8], [-8, 40, 9, 9], [12, -42, 4, 7], [15, 26, 7, 8]]); // prettier-ignore
        adrift(M, b3.rnd(15), 26);
      },
    },
  };
  // ---- and one that went all the way down, off some of the islands, where one can dive to her: in two halves, with a gap to swim through, and everything the sea lays on a ship
  const grown = M => {
    const v = M.v;
    for (let i = 0; i < v.length; i += 33) {
      const [x, y, z] = [v[i], v[i + 1], v[i + 2]],
        g = noise(x * 0.16 + 3, z * 0.16 + y * 0.1, 5),
        h = hash(Math.round(x * 2), Math.round(y * 2), Math.round(z * 2)),
        c = h > 0.93 ? [hx(0xf07a6c), hx(0xe8b04c), hx(0xb080d8), hx(0x60d0b8)][Math.floor(h * 400) & 3] : g > 0.52 ? hx(0x5c8c58) : hx(0x6c8480), // prettier-ignore
        k = h > 0.93 ? 0.85 : v[i + 4] > 0.3 ? 0.72 : 0.4;
      for (let j = 0; j < 3; j++)
        for (let q = 0; q < 3; q++) v[i + j * 11 + 6 + q] += (c[q] * 0.9 - v[i + j * 11 + 6 + q]) * k;
    }
  };
  const HULK = {
    aft: M => {
      const { r } = ship(M, -46, 2, 0.16, 11);
      mast(M, [0, 0, -18], [5, 25, -14], 9, r);
      grown(M);
    },
    fore: M => {
      ship(M, 6, 46, 0.24, 12);
      timber(M, [[0, 2, 16], [2, 17, 20]], [1.2, 0.9], OAK[0], 6); // prettier-ignore
      grown(M);
    },
  };
  let down = null; // where they lie: {x, z, y, yaw, hit: [x, z, r, how high]}
  const sunk = () => {
    if (down) return down;
    const I = H.isles;
    down = [];
    I.L.forEach((i, n) => {
      if (i.old || i.made || n % 3 !== 1) return;
      for (let k = 0; k < 40; k++) {
        const a = hash(n, k, 21) * TAU,
          d = i.r * 1.34 + 85 + 40 * hash(n, k, 22),
          x = i.x + Math.sin(a) * d,
          z = i.z + Math.cos(a) * d,
          yaw = hash(n, k, 23) * TAU,
          s = Math.sin(yaw),
          c = Math.cos(yaw),
          // (level enough for all of her, deep enough that boats go over, and not in the way in)
          L = [-44, -20, 4, 28, 52].map(u => SWIM.bed(x + s * u, z + c * u));
        if (Math.max(...L) > -30 || Math.min(...L) < -47 || Math.max(...L) - Math.min(...L) > 9) continue;
        if (Math.sin(a) * i.dx + Math.cos(a) * i.dz > 0.75 || (ABYSS.near && ABYSS.near(x, z, 90))) continue;
        const at = (u, v) => [x + s * u + c * v, z + c * u - s * v];
        down.push({ x, z, yaw, y: [L[1], L[3]], fore: at(12, 7), hit: [-34, -20, -7].map(u => [...at(u, 0), 9, 14]).concat([30, 44].map(u => [...at(u, 7), 8, 11])) }); // prettier-ignore
        break;
      }
    });
    return down;
  };
  // boards and a barrel or two that never got away from her
  const adrift = (M, r, R) => {
    for (let k = 0; k < 9; k++) {
      const a = r() * TAU,
        d = R * (0.6 + r() * 0.7),
        [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      if (k % 4 === 3) M.ball(x, 0.4, z, 1.8, 1.8, 2.4, hx(0x6c4a34), { seg: 8, rows: 5, flat: true });
      else M.box(x, 0.1, z, 7 + r() * 6, 0.5, 1.3, mul(WORN, 0.7 + 0.3 * r()), 0, 0, r() * 3);
    }
  };
  // ---- and one there is only one of, far larger than any island is high: High and Dry. An arch that broke at the top, and a ship that lies across the gap, who knows since when. Somebody keeps a lantern lit aboard her
  const GREAT = {
    // where, the first of these that no island is too near to
    at: [[-790, -1240], [2300, 1980], [-2750, 1650], [-420, 3050], [3300, -1500]], // prettier-ignore
    far: 3350,
    r: 290,
    hit: [[-178, 0, 66], [-150, 38, 38], [-232, -24, 42], [196, 4, 60], [168, -34, 36], [246, 26, 38], [-262, 34, 24], [292, -26, 22], [104, 48, 17], [-84, -52, 13]], // prettier-ignore
    tops: [[-116, 236, 2], [-262, 50, 32], [146, 222, 2], [292, 38, -26]], // prettier-ignore
    make: M => {
      const at = (x, z, a, b, h, seed, way, lean, steep = 0.6) =>
          crag(M, x, z, a, b, h, { seed, way, lean, steep, n: 8 }),
        lie = (p, q, a, b, seed, taper = 0.2) => slab(M, p, q, a, b, { seed, taper, tall: 240, n: 7 });
      // the western half: a mountain with its long side to the west, and blocks that climb out over the water
      at(-178, 0, 78, 52, 214, 3, Math.PI, [62, 0], 0.56);
      at(-150, 38, 46, 30, 128, 52, 2.2, [22, -8]);
      at(-232, -24, 50, 38, 104, 55, 3.4, [20, 6]);
      lie([-158, 128, 0], [-62, 214, 2], 48, 46, 5);
      lie([-98, 186, -4], [-8, 236, 0], 34, 40, 58, 0.3);
      lie([-124, 150, 30], [-64, 206, 26], 26, 20, 61);
      lie([-70, 214, -18], [-22, 246, -14], 18, 18, 91, 0.35);
      // the eastern one, steeper and more broken
      at(196, 4, 70, 50, 196, 63, 0, [-52, 0], 0.56);
      at(168, -34, 42, 30, 120, 66, 5.4, [-18, 8]);
      at(246, 26, 46, 34, 92, 68, 0.4, [-16, -6]);
      lie([182, 118, 4], [116, 196, -2], 46, 46, 71);
      lie([152, 168, 0], [84, 226, -2], 32, 38, 74, 0.3);
      lie([158, 132, 32], [112, 186, 28], 24, 19, 77);
      lie([136, 208, 14], [98, 238, 12], 16, 16, 94, 0.35);
      // what fell out of the middle
      at(-262, 34, 27, 20, 50, 79, 3, [8, -4]);
      at(292, -26, 25, 19, 38, 82, 0, [-6, 2]);
      at(104, 48, 19, 15, 19, 85, 1.4, [0, 0]);
      at(-84, -52, 15, 12, 12, 88, 4.4, [0, 0]);
    },
    ship: M => {
      const { r } = ship(M, -46, 46, 0.045, 5);
      mast(M, [0, 2, 8], [2, 56, 5], 17, r);
      mast(M, [0, 4, -22], [-3, 34, -25], 11, r, true);
      // (an anchor on a long line, that never found any ground)
      timber(M, [[9, 8, 30], [11, -8, 31], [11.4, -38, 31]], 0.22, hx(0x4c4438), 4); // prettier-ignore
      timber(
        M,
        [
          [0, 9, -46],
          [0, 19, -47],
          [0, 21, -49],
        ],
        0.5,
        OAK[0],
        5,
      );
      timber(M, [[11.4, -38, 31], [11.4, -45, 31]], 0.6, hx(0x4a5058), 5); // prettier-ignore
      timber(M, [[7.6, -41, 31], [11.4, -45.6, 31], [15.2, -41, 31]], 0.55, hx(0x4a5058), 5); // prettier-ignore
    },
    // she lies along the arch, down by the head, and leans
    lies: [[44, 257, 1], Math.PI / 2, 2.5, 0.13, 0.17], // prettier-ignore
  };
  let great = null;
  const made = new Map(),
    done = f => {
      const M = new B3Mesh();
      f(M);
      return A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
    },
    mesh = how => {
      const k = made.get(how);
      if (k) return k;
      const W = WRECKS[how],
        q = W ? [done(W.make), done(W.foot)] : [done(ROCKS[how].make)];
      made.set(how, q);
      return q;
    };
  // ---- where they stand
  const lots = Object.entries(ROCKS).flatMap(([k, v]) => Array(v.often).fill(k)),
    ships = Object.keys(WRECKS);
  const lay = () => {
    const I = H.isles,
      sig = I.L.map(i => [Math.round(i.x), Math.round(i.z), Math.round(i.r)].join()).join(";");
    if (sig === by) return;
    down = null;
    by = sig;
    list = [];
    const put = (q, D) =>
      list.push(
        Object.assign(q, {
          id: list.length,
          hit: D.hit.map(h => {
            const [c, s] = [Math.cos(q.yaw) * q.k, Math.sin(q.yaw) * q.k];
            return [q.x + c * h[0] + s * h[1], q.z - s * h[0] + c * h[1], h[2] * q.k];
          }),
          tops: D.tops.map(h => {
            const [c, s] = [Math.cos(q.yaw) * q.k, Math.sin(q.yaw) * q.k];
            return [q.x + c * h[0] + s * h[2], I.SEA + h[1] * q.k, q.z - s * h[0] + c * h[2]];
          }),
          wet: D.hit.map((_, i) => ({ up: 0, t: i })),
        }),
      );
    // (there is always one, and it is where there is room for it)
    const G = GREAT.at.find(([x, z]) => Math.hypot(x, z) < I.charted && !I.L.some(i => Math.hypot(i.x - x, i.z - z) < i.r * 1.3 + GREAT.r + 210) && !(ABYSS.near && ABYSS.near(x, z, 260))); // prettier-ignore
    great = null;
    if (G) {
      great = { x: G[0], z: G[1], yaw: 0.5, k: 1, how: "great", wreck: false, name: "High and Dry", r: GREAT.r, high: 210, gulls: 12 }; // prettier-ignore
      put(great, GREAT);
    }
    const n = Math.ceil(I.charted / STEP);
    let w = 0;
    for (let a = -n; a <= n; a++)
      for (let b = -n; b <= n; b++) {
        const x = (a + 0.15 + 0.7 * hash(a, b, 1)) * STEP,
          z = (b + 0.15 + 0.7 * hash(a, b, 2)) * STEP;
        if (Math.hypot(x, z) > I.charted) continue;
        // (every third is a ship, and the three kinds take turns)
        const wreck = hash(a, b, 3) < 0.34,
          how = wreck ? ships[w++ % ships.length] : lots[Math.floor(hash(a, b, 4) * lots.length)],
          k = wreck ? 1.12 : 0.85 + 0.55 * hash(a, b, 5);
        if (I.L.some(i => Math.hypot(i.x - x, i.z - z) < i.r * (i.arms ? 1.5 : 1.2) + 250)) continue;
        if (ABYSS.near && ABYSS.near(x, z, 150)) continue;
        if (great && Math.hypot(great.x - x, great.z - z) < 640) continue;
        const yaw = hash(a, b, 6) * TAU,
          D = wreck ? WRECKS[how] : ROCKS[how];
        put({ x, z, yaw, k, how, wreck }, D);
      }
    I.reefs = list.filter(q => q.wreck).map(q => [q.x, q.z]);
    about = [];
    askT = 0;
  };
  const hit = (x, z, r = 0) => {
    for (const q of about) {
      const w = 120 + (q.r || 0);
      if (Math.abs(q.x - x) > w || Math.abs(q.z - z) > w) continue;
      for (const h of q.hit) if ((h[0] - x) ** 2 + (h[1] - z) ** 2 < (h[2] + r) ** 2) return true;
    }
    return false;
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      by = "";
      lay();
    },
    get list() {
      return list;
    },
    hit,
    // (the one there is only one of, or nothing)
    get great() {
      return great;
    },
    stone,
    sunk,
    // is something of a sunken one there, at that depth?
    deep: (x, z, y) => sunk().some(q => Math.abs(q.x - x) < 80 && Math.abs(q.z - z) < 80 && q.hit.some(h => (h[0] - x) ** 2 + (h[1] - z) ** 2 < h[2] ** 2 && y < q.y[0] + h[3])), // prettier-ignore
    // (for what sails anywhere, not only near whoever plays)
    any: (x, z, r) => list.some(q => q.hit.some(h => (h[0] - x) ** 2 + (h[1] - z) ** 2 < (h[2] + r) ** 2)),
    tick: dt => {
      T += dt;
      if (AWAY.on) return;
      const m = A.st.free ? { x: A.st.free.eye[0], z: A.st.free.eye[2] } : A.st.me;
      if ((askT -= dt) < 0) {
        askT = 0.6;
        lay();
        about = list.filter(q => Math.hypot(q.x - m.x, q.z - m.z) < (q.r ? GREAT.far : FAR) + 200);
      }
      // the swell breaks on them: foam that comes and goes with it, and where it comes up fast it is thrown into the air
      const sea = H.isles.SEA;
      for (const q of about) {
        if (Math.hypot(q.x - m.x, q.z - m.z) > 420 + (q.r || 0)) continue;
        for (let i = 0; i < q.hit.length; i++) {
          const [x, z, r] = q.hit[i],
            w = q.wet[i],
            up = SWELL.at(x, z),
            v = (up - w.up) / Math.max(dt, 1e-3);
          w.up = up;
          w.t -= dt;
          for (let n = 0; n < 2; n++) {
            const a = Math.random() * TAU,
              d = r * (0.86 + 0.4 * Math.random());
            WAKE.dab(x + Math.cos(a) * d, z + Math.sin(a) * d, 2 + Math.random() * 3, 0.42 + Math.min(0.55, Math.max(0, v) * 0.13)); // prettier-ignore
          }
          if (v > 1.5 && w.t < 0 && up > 0) {
            w.t = 2.6 + Math.random() * 2;
            const a0 = Math.atan2(0.6, 0.8) + Math.PI + (Math.random() - 0.5) * 1.2,
              big = Math.min(1.5, v * 0.42);
            for (let n = 0; n < 44 && drops.length < 260; n++) {
              const a = a0 + (Math.random() - 0.5) * 1.5,
                o = Math.random();
              drops.push({
                p: [x + Math.cos(a) * r, sea + up, z + Math.sin(a) * r],
                v: [Math.cos(a) * (3 + 7 * o), (9 + 17 * Math.random()) * big, Math.sin(a) * (3 + 7 * o)],
                t: 0,
                r: 0.22 + 0.42 * Math.random(),
              });
            }
            for (let n = 0; n < 5; n++) WAKE.dab(x + Math.cos(a0 + n * 0.3 - 0.6) * (r + 3), z + Math.sin(a0 + n * 0.3 - 0.6) * (r + 3), 6, 1); // prettier-ignore
            const d = Math.hypot(x - m.x, z - m.z);
            if (d < 260) SOUND.slap((1 - d / 260) * big);
          }
        }
      }
      // (one hears a wreck before one is alongside)
      if ((moan -= dt) < 0) {
        moan = 3.5 + Math.random() * 6;
        for (const q of wrecks()) {
          const d = Math.hypot(q.x - m.x, q.z - m.z);
          if (d < 190) SOUND.groan(1 - d / 190);
        }
      }
      for (let k = drops.length - 1; k >= 0; k--) {
        const q = drops[k];
        q.t += dt;
        q.v[1] -= 24 * dt;
        for (let j = 0; j < 3; j++) q.p[j] += q.v[j] * dt;
        if (q.p[1] < sea - 1) drops.splice(k, 1);
      }
    },
    scene: (s, out) => {
      const e = s.cam ? s.cam.eye : [A.st.me.x, 0, A.st.me.z],
        sea = H.isles.SEA,
        far = SWIM.under ? 260 : FAR;
      const L = [];
      for (const q of about) {
        if (Math.hypot(q.x - e[0], q.z - e[2]) > (q.r && !SWIM.under ? GREAT.far : far)) continue;
        if (q.r) {
          if (!GREAT.m) GREAT.m = [done(GREAT.make), done(GREAT.ship)];
          const M = b3.trs([q.x, sea, q.z], q.yaw, q.k),
            [p, yaw, k, tip, roll] = GREAT.lies,
            S = b3.mm(M, b3.trs(p, yaw, k, tip, roll + 0.006 * Math.sin(T * 0.4)));
          L.push({ m: GREAT.m[0], M }, { m: GREAT.m[1], M: S });
          // (a light to steer by. It breathes, and doesn't flicker)
          if (H.dark && H.dark()) {
            const w = A.b3.at(S, [0, 21, -47]),
              d = Math.hypot(w[0] - e[0], w[2] - e[2]),
              b = 0.85 + 0.15 * Math.sin(T * 0.9);
            out.dot(w, 3 + d * 0.0035, LAMP, 1, { s: 1, add: 1 });
            out.dot(w, 16 + d * 0.022, LAMP, 0.42 * b, { s: 0, add: 1 });
          }
          continue;
        }
        const [a, b] = mesh(q.how),
          W = WRECKS[q.how],
          M = b3.trs([q.x, sea, q.z], q.yaw, q.k);
        if (!W) {
          L.push({ m: a, M });
          continue;
        }
        // (she works a little in the swell: slowly, she is heavy)
        const o = 0.012 * Math.sin(T * 0.5 + q.id);
        L.push({ m: b, M }, { m: a, M: b3.mm(M, b3.trs([0, W.tip[0] + 0.5 * Math.sin(T * 0.6 + q.id), 0], 0, 1, W.tip[1] + o * 0.6, W.tip[2] + o)) }); // prettier-ignore
      }
      if (SWIM.under)
        for (const q of sunk()) {
          if (Math.hypot(q.x - e[0], q.z - e[2]) > far) continue;
          if (!HULK.m) HULK.m = [done(HULK.aft), done(HULK.fore)];
          L.push(
            { m: HULK.m[0], M: b3.trs([q.x, q.y[0] + 6, q.z], q.yaw, 1, 0.09, 0.34) },
            { m: HULK.m[1], M: b3.trs([q.fore[0], q.y[1] + 5, q.fore[1]], q.yaw + 0.3, 1, -0.06, -0.5) },
          );
        }
      if (L.length) s.world = s.world.concat(L);
      for (const q of drops) out.dot(q.p, q.r * (1 + q.t * 0.4), FOAM, Math.min(0.72, 2.2 - q.t), FLAT);
    },
  };
})();
