// What the bugs of bugs.js stand on, and what stands about them: the round table on Hearth Isle, and a patch of ground on any island, both as large as they are to a bug (sixteen times life). Nothing here moves by itself. TABLETOP.set gives all the engine wants of a place; whoever leans over it, the lens and the bugs are bugs.js's. Author: wingnut.
"use strict";
const TABLETOP = (() => {
  const TAU = Math.PI * 2,
    H = b3.hex,
    { mix, mul, add, sub, norm, cross } = b3,
    lathe = (M, x, z, R, col, o = {}) => M.lathe(x, z, R, o.seg || 28, col, o);
  // a round bar through some places
  const bar = (M, P, r, col, { seg = 8, kind = 0 } = {}) => {
    const R = typeof r === "function" ? r : () => r,
      rings = P.map((p, i) => {
        const d = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])),
          s = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)),
          u = cross(d, s);
        return Array.from({ length: seg }, (_, k) => {
          const a = (k / seg) * TAU,
            n = [0, 1, 2].map(j => Math.cos(a) * s[j] + Math.sin(a) * u[j]);
          return { p: add(p, mul(n, R(i / (P.length - 1)))), n };
        });
      });
    for (let i = 0; i + 1 < rings.length; i++)
      for (let k = 0; k < seg; k++) {
        const [a, b, c, d] = [rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]];
        M.quad(a.p, b.p, c.p, d.p, col, kind, 0, [a.n, b.n, c.n, d.n]);
      }
  };
  const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  // a cap off a bottle, teeth down: where each of the two stands
  const cap = (M, x, z, r, c, y = 0) => {
    const n = 21;
    for (let i = 0; i < n * 2; i++) {
      const P = (k, h) => {
        const a = (k / (n * 2)) * TAU,
          q = h ? r * 0.93 : r * (k % 2 ? 1.0 : 1.06);
        return [x + Math.cos(a) * q, y + (h ? 1.05 : 0), z + Math.sin(a) * q];
      };
      M.quad(P(i + 1, 0), P(i, 0), P(i, 1), P(i + 1, 1), i % 2 ? c : mul(c, 0.78), 5);
    }
    lathe(
      M,
      x,
      z,
      [
        [r * 0.93, y + 1.05],
        [r * 0.86, y + 1.3],
        [r * 0.8, y + 1.3],
        [r * 0.78, y + 1.15],
      ],
      c,
      { seg: 32, kind: 5, cap: false },
    );
    lathe(
      M,
      x,
      z,
      [
        [r * 0.79, y + 1.1],
        [r * 0.79, y + 1.16],
      ],
      mix(c, [1, 1, 1], 0.72),
      { seg: 32 },
    );
    lathe(
      M,
      x,
      z,
      [
        [r * 0.4, y + 1.12],
        [r * 0.4, y + 1.2],
      ],
      c,
      { seg: 5 },
    );
  };
  const env = (t, o) =>
    Object.assign(
      {
        day: t.day,
        sun: t.sun,
        sunC: t.sunC,
        sky: t.sky,
        gnd: t.gnd,
        fogC: t.fogC,
        fog: [420, 900, 0.55, 0],
        wind: 0.5,
      },
      t.stars && { night: 1 },
      o,
    );
  // the world beyond: a sky, the ground far down, trees and lights that will only ever be soft rounds
  const beyond = (M, t, { y, green, snow, seed = 5, lights = true, trees = true }) => {
    const r = b3.rnd(seed);
    B3_ARENAS.K.sky(M, t, { clouds: 7, y: -30, seed });
    M.ground(
      0,
      860,
      12,
      40,
      () => y,
      (x, z) =>
        mix(
          snow ? H(0xeaf0fa) : green,
          mul(green, 0.8),
          snow ? 0.06 : 0.5 + 0.5 * Math.sin(x * 0.03) * Math.cos(z * 0.027),
        ),
      { kind: 0 },
    );
    if (trees)
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU + r() * 0.2,
          d = 470 + r() * 240,
          s = 60 + r() * 50,
          c = snow ? H(0xdfe8f4) : mix(H(0x3f8a42), H(0x8cc858), r());
        if (i % 6 === 2) continue;
        M.ball(Math.cos(a) * d, y + s * 1.5, Math.sin(a) * d, s, s * 0.9, s, k => mul(c, 0.7 + k * 0.45), {
          seg: 9,
          rows: 6,
          flat: true,
        });
        M.box(Math.cos(a) * d, y, Math.sin(a) * d, 16, s * 0.9, 16, H(0x6a4830));
      }
    // the string of lamps on Hearth Isle, and the windows
    if (lights)
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * TAU,
          d = 330 + 60 * Math.sin(a * 3),
          h = 88 + 26 * Math.cos(a * 9) + 14 * Math.sin(a * 2),
          c = [0xff6a5a, 0xffd050, 0x5ac8ff, 0x88f090, 0xff8ad8, 0xffa04a][i % 6];
        M.ball(Math.cos(a) * d, h, Math.sin(a) * d, 5.2, 5.6, 5.2, mul(H(c), t.stars ? 1.9 : 1.15), {
          seg: 7,
          rows: 5,
          kind: 1,
        });
      }
  };

  // ---- the table, laid
  const table = (M, t, { snow, night }) => {
    beyond(M, t, {
      y: -190,
      green: H(t.under ? 0x2a1c34 : t.far ? 0x141a34 : 0x86cc60),
      snow,
      trees: !t.under && !t.far,
    });
    const R = 150,
      r = b3.rnd(11),
      W = [0xc08a54, 0xb57e4a, 0xc99561, 0xaa7442, 0xbd8650].map(H),
      row = 15;
    // boards, each a little its own, with a dark line between
    for (let b = -10; b <= 10; b++) {
      const x0 = b * row,
        x1 = x0 + row - 0.5,
        c = W[(b + 20) % 5];
      let z = -R;
      while (z < R) {
        const l = 9 + r() * 14,
          e = q => Math.sqrt(Math.max(0, R * R - q * q)),
          m = Math.max(Math.abs(x0), Math.abs(x1)),
          a = Math.max(z, -e(m)),
          d = Math.min(z + l, e(m));
        if (d > a) M.quad([x0, 0, d], [x1, 0, d], [x1, 0, a], [x0, 0, a], mul(c, 0.93 + r() * 0.13), 0);
        z += l;
      }
      for (let k = 0; k < 9; k++) {
        const x = x0 + 1 + r() * (row - 3),
          q = (r() - 0.5) * 220,
          l = 18 + r() * 50;
        if (Math.hypot(x, Math.abs(q) + l) < R - 4)
          M.quad([x, 0.03, q + l], [x + 0.35, 0.03, q + l], [x + 0.35, 0.03, q - l], [x, 0.03, q - l], mul(c, 0.8), 0);
      }
    }
    lathe(
      M,
      0,
      0,
      [
        [R + 1, -10],
        [R + 4, -7],
        [R + 4, -2],
        [R + 1, 0.2],
        [R - 3, 0.2],
        [R - 4, -0.1],
      ],
      H(0x8e5f36),
      { seg: 64, cap: false },
    );
    lathe(
      M,
      0,
      0,
      [
        [R - 1, -0.6],
        [R - 1, -0.5],
      ],
      H(0x5e3c22),
      { seg: 48 },
    );
    // the cloth, a little askew, its edge turned up here and there
    {
      const n = 14,
        s = 6.4,
        yaw = 0.42,
        C = Math.cos(yaw),
        S = Math.sin(yaw),
        h = (u, v) =>
          0.12 +
          Math.max(0, (Math.max(Math.abs(u), Math.abs(v)) - n * s * 0.44) * 0.09) * (1 + Math.sin(u * 0.3 + v * 0.23)),
        P = (i, j) => {
          const u = (i - n / 2) * s,
            v = (j - n / 2) * s;
          return [C * u + S * v, h(u, v), -S * u + C * v];
        },
        w = H(0xfaf4ea),
        q = H(0xd8483c),
        k = mix(w, q, 0.5);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          M.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), i % 2 && j % 2 ? q : i % 2 || j % 2 ? k : w, 0);
    }
    // a mug of tea
    const mug = (x, z, c, turn) => {
      lathe(
        M,
        x,
        z,
        [
          [13, 0],
          [14.6, 1.2],
          [15, 4],
          [15, 27],
          [15.6, 28.4],
          [14.8, 29],
          [13.8, 28.2],
          [13.6, 23],
        ],
        (j, k) => (j > 0.22 && j < 0.4 ? H(0xfff6e6) : c),
        { seg: 36, cap: false, kind: 5 },
      );
      lathe(
        M,
        x,
        z,
        [
          [13.7, 22.8],
          [13.7, 23.2],
        ],
        H(0x9a5428),
        { seg: 30, kind: 5 },
      );
      bar(
        M,
        arc(14, q => [
          x + Math.cos(turn) * (14.4 + Math.sin(q * Math.PI) * 11),
          7 + q * 16,
          z + Math.sin(turn) * (14.4 + Math.sin(q * Math.PI) * 11),
        ]),
        2.3,
        c,
        { kind: 5, seg: 10 },
      );
    };
    mug(-66, -52, H(0x3f7fc4), 2.4);
    mug(96, 22, H(0xe8b03c), -0.4);
    // a plate of biscuits, one of them bitten
    lathe(
      M,
      62,
      -66,
      [
        [22, 0],
        [25, 0.8],
        [35, 3.6],
        [36, 4.4],
        [34, 4.5],
        [24, 1.9],
        [0.1, 1.7],
      ],
      H(0xeef4f8),
      { seg: 44, cap: false, kind: 5 },
    );
    const biscuit = (x, z, y, s, turn) => {
      M.lathe(
        x,
        z,
        [
          [10 * s, y],
          [11 * s, y + 1.2],
          [10.6 * s, y + 3],
          [8 * s, y + 3.7],
          [0.1, y + 4],
        ],
        22,
        H(0xd89c54),
        { jag: 0.05 },
      );
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + turn,
          d = (2 + ((i * 3.7) % 7)) * s;
        M.ball(x + Math.cos(a) * d, y + 3.7, z + Math.sin(a) * d, 1.5, 1.1, 1.4, H(0x4a2a1c), { seg: 7, rows: 5 });
      }
    };
    biscuit(56, -70, 1.8, 1, 0);
    biscuit(70, -58, 1.8, 1, 1);
    biscuit(62, -64, 5.4, 0.98, 2);
    biscuit(-44, 58, 0.1, 0.95, 0.6);
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        d = 12 + r() * 22;
      M.rock(-44 + Math.cos(a) * d, 58 + Math.sin(a) * d, 0.5 + r() * 0.9, 0.6 + r() * 0.8, H(0xd8a05c), {
        y: 0.1,
        kit: false,
      });
    }
    // salt and pepper
    for (const [x, z, c, top] of [
      [-24, -78, H(0xeef2f6), 1],
      [-2, -88, H(0x4a4450), 3],
    ]) {
      lathe(
        M,
        x,
        z,
        [
          [8, 0],
          [9, 1],
          [8.4, 5],
          [6.6, 16],
          [6.8, 22],
        ],
        c,
        { seg: 26, kind: 5 },
      );
      lathe(
        M,
        x,
        z,
        [
          [7.6, 22],
          [7.8, 26],
          [6.6, 30],
          [3.4, 32],
          [0.1, 32.4],
        ],
        H(0xc2c8d2),
        { seg: 26, kind: 5, cap: false },
      );
      for (let k = 0; k < top; k++)
        M.ball(x + (k - (top - 1) / 2) * 2.6, 32, z + 1.6, 0.6, 0.4, 0.6, H(0x20222a), { seg: 6, rows: 4 });
    }
    // a pot of jam under a cloth
    lathe(
      M,
      24,
      -92,
      [
        [13, 0],
        [15, 1.6],
        [15.4, 18],
        [13.4, 22],
        [12.4, 24],
      ],
      (j, k) => (k > 0.12 && k < 0.42 && j > 0.25 && j < 0.75 ? H(0xfff4dc) : H(0xb82a44)),
      { seg: 30, kind: 5 },
    );
    lathe(
      M,
      24,
      -92,
      [
        [15.6, 21],
        [14.6, 24],
        [14.4, 27],
        [13, 28.4],
        [0.1, 28.8],
      ],
      (j, k) => (Math.floor(k * 22) % 2 ? H(0x5aa86a) : H(0xf6f2e4)),
      { seg: 44, cap: false },
    );
    bar(
      M,
      arc(26, q => [24 + Math.cos(q * TAU) * 14.6, 23.4, -92 + Math.sin(q * TAU) * 14.6]),
      0.55,
      H(0xe8d8a0),
      { seg: 6 },
    );
    // a spoon, a pencil, playing cards, a die, lumps of sugar, a leaf that blew in
    bar(
      M,
      arc(10, q => [44 + q * 52, 1 + Math.sin(q * 3) * 1.4, 66 - q * 26]),
      q => 1.7 + q * 0.7,
      H(0xc6ccd6),
      { kind: 5 },
    );
    M.ball(39, 2, 68.6, 8.6, 1.9, 6, H(0xd2d8e0), { seg: 16, rows: 8, kind: 5 });
    bar(
      M,
      [
        [-112, 2.3, -14],
        [-84, 2.3, 24],
      ],
      2.3,
      H(0xf2b530),
      { seg: 6 },
    );
    bar(
      M,
      [
        [-84, 2.3, 24],
        [-81, 2.3, 28.2],
      ],
      q => 2.3 * (1 - q * 0.92),
      H(0xf0d4a8),
      { seg: 6 },
    );
    bar(
      M,
      [
        [-115, 2.3, -18],
        [-112, 2.3, -14],
      ],
      2.35,
      H(0xe87a8a),
      { seg: 6 },
    );
    const card = (x, z, w, y, red, up) => {
      const C = Math.cos(w),
        S = Math.sin(w),
        P = (u, v, h = 0) => [x + C * u + S * v, y + h + 0.02 * u, z - S * u + C * v];
      M.quad(P(-13, 19), P(13, 19), P(13, -19), P(-13, -19), H(0xfcfaf4), 0);
      if (up)
        for (const [u, v] of [
          [-6, 9],
          [6, 9],
          [0, 0],
          [-6, -9],
          [6, -9],
        ]) {
          const c = H(red ? 0xd03a3a : 0x2a2c38);
          M.quad(P(u, v + 3, 0.05), P(u + 2.6, v, 0.05), P(u, v - 3, 0.05), P(u - 2.6, v, 0.05), c, 0);
        }
      else M.quad(P(-11, 17, 0.05), P(11, 17, 0.05), P(11, -17, 0.05), P(-11, -17, 0.05), H(0x3f8a78), 0);
    };
    card(88, 74, 0.5, 0.15, true, true);
    card(74, 88, -0.2, 0.35, false, true);
    card(-96, 62, 1.1, 0.15, false, false);
    M.box(-72, 0, 86, 11, 11, 11, H(0xfaf6ee), 5, 0, 0.6);
    for (const [u, v] of [
      [0, 0],
      [2.8, 2.8],
      [-2.8, -2.8],
    ])
      M.ball(-72 + u, 11, 86 + v, 1.1, 0.25, 1.1, H(0x24242c), { seg: 8, rows: 4 });
    for (const [x, z, w, y] of [
      [34, 26, 0.3, 0],
      [44, 34, 1.0, 0],
      [39, 29, 0.7, 7.4],
    ])
      M.box(x + 26, y + 0.1, z + 18, 7.4, 7.2, 7.4, H(0xffffff), 0, 0, w);
    for (let k = 0; k < 2; k++) {
      const c = k ? H(0xd8843a) : H(0xc65a34),
        x = k ? -120 : 20,
        z = k ? -58 : 104;
      for (let i = 0; i < 9; i++) {
        const q = i / 9,
          w = Math.sin((q + 0.06) * Math.PI) * 8.5,
          e = Math.sin((q + 0.17) * Math.PI) * 8.5;
        for (const s of [1, -1])
          M.quad(
            [x + i * 3, 0.9 + s * 0, z],
            [x + i * 3 + 3, 0.9, z],
            [x + i * 3 + 3.6, 2.2 + Math.abs(e) * 0.14, z + s * Math.max(0, e)],
            [x + i * 3 + 0.6, 2.2 + Math.abs(w) * 0.14, z + s * Math.max(0, w)],
            i % 2 ? c : mul(c, 0.92),
            0,
          );
      }
    }
    // a candle, lit after dark
    lathe(
      M,
      -98,
      -26,
      [
        [14, 0],
        [16, 1],
        [16.6, 3],
        [15, 3.6],
        [7, 3.2],
      ],
      H(0xc89a48),
      { seg: 30, kind: 5 },
    );
    lathe(
      M,
      -98,
      -26,
      [
        [6, 3],
        [6, 21],
        [5, 22.4],
        [2, 21.6],
      ],
      H(0xf6ecd4),
      { seg: 20 },
    );
    bar(
      M,
      [
        [-98, 21, -26],
        [-98, 24, -26],
      ],
      0.4,
      H(0x2a2422),
      { seg: 5 },
    );
    if (night) M.ball(-98, 27.4, -26, 1.7, 4, 1.7, [2.4, 1.6, 0.6], { seg: 8, rows: 7, kind: 1 });
    cap(M, -11, 15, 11.5, H(0x3f86d0), 0.2);
    cap(M, 12, -16, 11.5, H(0xe05a48), 0.2);
    return {
      env: env(t, { fog: [520, 900, 0.5, 0] }),
      lamps: night
        ? [
            { p: [-98, 30, -26], r: 150, c: [1.5, 0.85, 0.36] },
            { p: [40, 60, 60], r: 190, c: [0.7, 0.55, 0.4] },
          ]
        : [],
      floor: 1.4,
    };
  };

  // ---- the ground, from down there
  const GROUND = {
    hearth: { soil: 0x8a6a42, top: 0x74b84a, blade: 0x5aa63e, tip: 0xb8e070, stone: 0xa8a090 },
    palm: { soil: 0xf0dca4, top: 0xe8cc8c, blade: 0x9ab850, tip: 0xe0e090, stone: 0xf4e4d0, sand: 1 },
    pine: { soil: 0x6a4c34, top: 0x5e7a40, blade: 0x4a8a44, tip: 0x9ac868, stone: 0x8a8c94, shade: 1 },
    ember: { soil: 0x4a3a3a, top: 0x5c4640, blade: 0xb0703a, tip: 0xf0a050, stone: 0x3c343c, hot: 1 },
    lantern: { soil: 0x5a6a7a, top: 0x4c8c90, blade: 0x46a09c, tip: 0xa0f0e0, stone: 0xa89ac8, lit: 1 },
    below: { soil: 0x2c2238, top: 0x40304e, blade: 0x5c2a70, tip: 0xff6a98, stone: 0x1e1a2a, hot: 1 },
    above: { soil: 0xb8b4c8, top: 0xeceaf0, blade: 0xe8b84c, tip: 0xffffff, stone: 0xc4c8dc, lit: 1 },
    marsh: { soil: 0x5c4c34, top: 0x7ca054, blade: 0x6c9440, tip: 0xc8d878, stone: 0x8c8c74 },
    high: { soil: 0x6c4c34, top: 0x6cb454, blade: 0x4c9c48, tip: 0xd0f088, stone: 0xb0a890 },
    gold: { soil: 0x6c5474, top: 0x8c94e0, blade: 0x6c78d0, tip: 0xffe07c, stone: 0xd8b8e8, lit: 1 },
    frost: { soil: 0x9cb0cc, top: 0xf0f6ff, blade: 0x9cc4d8, tip: 0xffffff, stone: 0xa8c0dc },
    city: { soil: 0x241e38, top: 0x342c50, blade: 0xb02a80, tip: 0x3ae0ff, stone: 0x2a2442, hot: 1 },
    loose: { soil: 0x7a5c40, top: 0x6eae58, blade: 0x58a468, tip: 0xc0e890, stone: 0xb08a5c, brass: 1 },
  };
  const patch = (M, t, { like, snow, night }) => {
    const G = GROUND[like] || GROUND.hearth,
      r = b3.rnd(like.length * 7 + 3),
      white = H(0xeef4fc),
      top = snow && !G.hot ? white : H(G.top),
      soil = snow && !G.hot ? H(0xdfe8f6) : H(G.soil);
    beyond(M, t, {
      y: -3,
      green: H(G.top),
      snow: snow && !G.hot,
      lights: like === "hearth",
      trees: !G.sand && !G.hot && !t.far,
    });
    const h = (x, z) => {
      const d = Math.hypot(x, z);
      return (
        Math.max(0, (d - 34) * 0.05) * (1 + Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06)) +
        (d > 26 ? 0.7 * Math.sin(x * 0.21) * Math.cos(z * 0.17) : 0)
      );
    };
    M.ground(
      0,
      200,
      30,
      60,
      h,
      (x, z) => mix(soil, top, b3.smooth(20, 46, Math.hypot(x * 0.8, z) + 7 * Math.sin(x * 0.2) * Math.cos(z * 0.16))),
      { kind: 6, num: snow ? 5 : G.sand ? 1 : 0 },
    );
    // blades, each taller than a bug could think of climbing, bent over by their own weight
    const blade = (x, z, l, w, a, c, e) => {
      const y = h(x, z) - 0.5,
        d = [Math.cos(a), Math.sin(a)],
        s = [-d[1], d[0]],
        n = 6,
        lean = l * (0.25 + r() * 0.35),
        P = (q, k) => {
          const f = w * (1 - q) ** 0.7,
            o = lean * q * q;
          return [x + d[0] * o + s[0] * f * k, y + l * (q - 0.28 * q * q * q), z + d[1] * o + s[1] * f * k];
        };
      for (let i = 0; i < n; i++) {
        const q = i / n,
          u = (i + 1) / n,
          A = mix(c, e, q * q),
          B = mix(c, e, u * u);
        M.quad(
          P(q, -1),
          P(q, 0),
          P(u, 0),
          P(u, -1),
          [A, mul(A, 0.86), mul(B, 0.86), B],
          2,
          [q * 0.6 + 0.4, q * 0.6 + 0.4, u * 0.6 + 0.4, u * 0.6 + 0.4],
          [0.2, 0.95, 0.2],
        );
        M.quad(
          P(q, 0),
          P(q, 1),
          P(u, 1),
          P(u, 0),
          [mul(A, 0.86), A, B, mul(B, 0.86)],
          2,
          [q * 0.6 + 0.4, q * 0.6 + 0.4, u * 0.6 + 0.4, u * 0.6 + 0.4],
          [-0.2, 0.95, -0.2],
        );
      }
    };
    const n = G.sand || G.hot ? 70 : 250;
    for (let i = 0; i < n; i++) {
      const a = r() * TAU,
        d = 40 + r() ** 0.7 * 120,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      // (the lane the camera looks down stays open, and a little of what is behind)
      if ((Math.abs(x + z * 0.35) < 24 || (z > 0 && Math.abs(x) < 40)) && d < 105) continue;
      blade(
        x,
        z,
        30 + r() * 50,
        1.7 + r() * 1.7,
        r() * TAU,
        mul(H(G.blade), 0.72 + r() * 0.36),
        snow && !G.hot ? mix(H(G.tip), white, 0.6) : H(G.tip),
      );
    }
    // pebbles like hills
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        d = 27 + r() * 100,
        s = 2.5 + r() ** 2 * 13,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      // (nor where the camera goes)
      if (d < 30 + s * 1.6 || (Math.abs(x) < 34 + s && z > 0) || (Math.abs(x + z * 0.6) < 16 + s && z < 0 && d < 80))
        continue;
      M.rock(x, z, s, s * 1.1, mix(H(G.stone), H(G.soil), r() * 0.4), { y: h(x, z) - 0.6, kit: false });
      if (snow && !G.hot) M.ball(x, h(x, z) + s * 0.62, z, s * 0.75, s * 0.32, s * 0.75, white, { seg: 9, rows: 5 });
    }
    // flowers with faces as large as umbrellas
    const flower = (x, z, l, c, e, n, s) => {
      const y = h(x, z),
        k = [x + (r() - 0.5) * 12, y + l, z + (r() - 0.5) * 12];
      bar(
        M,
        arc(7, q => [x + (k[0] - x) * q * q, y + l * q, z + (k[2] - z) * q * q]),
        1.0,
        mul(H(G.blade), 0.9),
        { seg: 7 },
      );
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          d = [Math.cos(a), Math.sin(a)],
          p = (q, w, up) => [k[0] + d[0] * q - d[1] * w, k[1] + up, k[2] + d[1] * q + d[0] * w];
        M.quad(
          p(s * 0.25, -s * 0.12, 0.4),
          p(s * 0.25, s * 0.12, 0.4),
          p(s * 0.8, s * 0.24, 1.8),
          p(s * 0.8, -s * 0.24, 1.8),
          c,
          0,
          0,
          [0, 1, 0],
        );
        M.quad(
          p(s * 0.8, -s * 0.24, 1.8),
          p(s * 0.8, s * 0.24, 1.8),
          p(s * 1.05, s * 0.08, 1.2),
          p(s * 1.05, -s * 0.08, 1.2),
          mix(c, [1, 1, 1], 0.3),
          0,
          0,
          [0, 1, 0],
        );
      }
      M.ball(k[0], k[1] + 1, k[2], s * 0.3, s * 0.2, s * 0.3, e, { seg: 12, rows: 7 });
    };
    if (!G.hot)
      for (const [x, z, l, c, e] of G.sand
        ? [[-52, -40, 40, 0xff8ab0, 0xffe070]]
        : [
            [-46, -34, 44, 0xffffff, 0xffc832],
            [58, -30, 52, 0xffffff, 0xffc832],
            [-64, 20, 38, 0xb89aff, 0xffe07a],
            [38, -66, 60, 0xff8aac, 0xffe07a],
            [70, 40, 46, 0xffd84a, 0xd88a30],
            [-24, -84, 56, 0xffffff, 0xffc832],
          ])
        flower(x, z, l, H(c), H(e), 13, 15);
    // and what else lies about, by the island
    const toad = (x, z, s, c, lit) => {
      const y = h(x, z);
      lathe(
        M,
        x,
        z,
        [
          [2.6 * s, y - 1],
          [2.0 * s, y + 8 * s],
          [1.8 * s, y + 14 * s],
        ],
        H(0xf4ece0),
        { seg: 14 },
      );
      M.ball(x, y + 13 * s, z, 10 * s, 7.5 * s, 10 * s, k => mul(c, 0.8 + k * 0.4), {
        seg: 20,
        rows: 8,
        half: true,
        kind: lit ? 1 : 0,
      });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          d = (2.5 + (i % 4) * 2) * s;
        M.ball(
          x + Math.cos(a) * d,
          y + (13 + 7.3 * Math.sqrt(Math.max(0, 1 - (d / (10 * s)) ** 2))) * 1 + (s - 1) * 0,
          z + Math.sin(a) * d,
          1.3 * s,
          0.7 * s,
          1.3 * s,
          H(0xfff8ee),
          { seg: 7, rows: 4, kind: lit ? 1 : 0 },
        );
      }
    };
    if (G.shade || like === "hearth")
      (toad(-38, -58, 1.5, H(0xd8402e)), toad(-50, -64, 0.9, H(0xd8402e)), toad(52, -52, 1.1, H(0xc87a3a)));
    if (G.lit)
      for (const [x, z, s, c] of [
        [-40, -46, 1.6, 0x7af0e0],
        [44, -54, 1.3, 0xd0a0ff],
        [60, 6, 1.0, 0xff9ae0],
        [-62, 10, 1.1, 0x9ab4ff],
      ])
        toad(x, z, s, mul(H(c), night ? 1.5 : 1.05), true);
    if (G.shade)
      for (let i = 0; i < 60; i++) {
        const a = r() * TAU,
          d = 24 + r() * 80,
          w = r() * TAU,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        bar(
          M,
          [
            [x, h(x, z) + 0.6, z],
            [x + Math.cos(w) * 14, h(x, z) + 1, z + Math.sin(w) * 14],
          ],
          0.42,
          mix(H(0x8a5a34), H(0x5a7a3a), r()),
          { seg: 4 },
        );
      }
    if (G.sand)
      for (const [x, z, s, w] of [
        [46, -40, 13, 0.4],
        [-42, 34, 9, 2],
      ]) {
        for (let i = 0; i < 12; i++) {
          const a = -1.2 + (i / 12) * 2.4 + w,
            b = a + 0.2,
            p = (q, a, up) => [x + Math.cos(a) * q * s, h(x, z) + up, z + Math.sin(a) * q * s];
          M.quad(p(0.1, a, 1), p(1.3, a, 0.4), p(1.3, b, 0.4), p(0.1, b, 1), i % 2 ? H(0xffb8a8) : H(0xffe8dc), 0);
          M.quad(
            p(0.5, a, 3 + (i % 2)),
            p(1.25, a, 0.6),
            p(1.25, b, 0.6),
            p(0.5, b, 3 + (i % 2)),
            i % 2 ? H(0xf08a88) : H(0xffd8c8),
            0,
          );
        }
      }
    if (G.hot)
      for (let i = 0; i < 16; i++) {
        const a = r() * TAU,
          d = 34 + r() * 70,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          l = 8 + r() * 26;
        bar(
          M,
          [
            [x, h(x, z) - 2, z],
            [x + (r() - 0.5) * 8, h(x, z) + l, z + (r() - 0.5) * 8],
          ],
          q => 3.4 * (1 - q * 0.9),
          [1.6, 0.6, 0.2],
          { seg: 5, kind: 1 },
        );
      }
    if (G.brass)
      for (const [x, z, s, y] of [
        [-46, -30, 15, 0.5],
        [40, 44, 11, 0.5],
        [56, -46, 18, 0.5],
      ]) {
        lathe(
          M,
          x,
          z,
          [
            [s * 0.8, h(x, z)],
            [s * 0.8, h(x, z) + 3],
            [s * 0.3, h(x, z) + 3],
            [s * 0.3, h(x, z) + 1],
          ],
          H(0xc89038),
          { seg: 24, kind: 5, cap: false },
        );
        for (let i = 0; i < 12; i++)
          M.box(
            x + Math.cos((i / 12) * TAU) * s * 0.9,
            h(x, z),
            z + Math.sin((i / 12) * TAU) * s * 0.9,
            s * 0.24,
            3,
            s * 0.2,
            H(0xc89038),
            5,
            0,
            (-i / 12) * TAU,
          );
      }
    if (EXTRA[like]) EXTRA[like](M, h, { night });
    // dew, by the morning and after dark
    if (!G.hot)
      for (let i = 0; i < 18; i++) {
        const a = r() * TAU,
          d = 22 + r() * 40;
        M.ball(
          Math.cos(a) * d,
          h(Math.cos(a) * d, Math.sin(a) * d) + 0.8,
          Math.sin(a) * d,
          1.2,
          1.1,
          1.2,
          H(0xd8f0ff),
          { seg: 8, rows: 6, kind: 5 },
        );
      }
    return {
      env: env(t, { fog: [240, 700, 0.6, 0], ...(G.lit && night && { sky: [0.34, 0.42, 0.6] }) }),
      lamps: G.lit
        ? [
            { p: [-30, 22, -30], r: 90, c: [0.4, 0.9, 0.9] },
            { p: [40, 20, -40], r: 90, c: [0.8, 0.5, 1] },
          ]
        : G.hot
          ? [{ p: [0, 10, -50], r: 100, c: [1.4, 0.5, 0.2] }]
          : [],
      floor: 0.1,
    };
  };

  // what arenas.js has besides: whole places by the name in BUGDATA.grounds, and things to set about on a patch
  const MORE = {},
    EXTRA = {};
  // one is kept at a time. R: the renderer. o: {like: the island, on: what it is held on, if that is neither the table nor the ground, tod, snow}
  let kept = null;
  const set = (R, kind, o) => {
    const key = [kind, o.on, o.like, o.tod, o.snow].join();
    if (kept && kept.key === key) return kept;
    if (kept) R.drop(kept.m);
    const M = new B3Mesh(),
      t = B3_ARENAS.TOD[o.tod] || B3_ARENAS.TOD.day;
    M.seed = b3.rnd(42);
    M.props = [];
    const q = (MORE[o.on] || (kind === "table" ? table : patch))(
        M,
        t,
        Object.assign({ night: !!t.stars || o.tod === "dusk" }, o),
      ),
      a = [],
      b = [];
    for (let i = 0; i < M.v.length; i += 33) {
      const to = M.v[i + 9] === 7 ? a : b;
      for (let j = 0; j < 33; j++) to.push(M.v[i + j]);
    }
    return (kept = {
      key,
      kind,
      m: R.mesh(Float32Array.from(a.concat(b)), new Float32Array(((a.length + b.length) / 11) * 3)),
      sky: a.length / 11,
      env: q.env,
      lamps: q.lamps,
      floor: q.floor,
    });
  };
  return {
    kit: { bar, arc, lathe, beyond, env, cap },
    add: (a, b) => (Object.assign(MORE, a), Object.assign(EXTRA, b)),
    has: n => Object.hasOwn(MORE, n),
    set,
    drop: R => kept && (R.drop(kept.m), (kept = null)),
  };
})();
