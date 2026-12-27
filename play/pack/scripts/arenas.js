// More to stand on for the bugs of bugs.js, sixteen times life like all of tabletop.js: the Duke's card table, a workbench, a keyboard, an open book, a tree stump and a lily pad. Each is told to TABLETOP by the name it has in BUGDATA.grounds, and there the lane between the two and the way the camera comes stay free: 40 round the middle, and all that is nearer than that to the camera. To add one: a function here, and a line in `grounds`. Author: wingnut.
"use strict";
const ARENAS = (() => {
  const TAU = Math.PI * 2,
    H = b3.hex,
    { mix, mul } = b3,
    { bar, arc, lathe, beyond, env, cap } = TABLETOP.kit,
    white = [1, 1, 1],
    spin = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  // something flat that lies there: its corners from its middle, turned
  const flat = (M, x, y, z, w, d, a, c, kind = 0) => {
    const P = [
      [-w, d],
      [w, d],
      [w, -d],
      [-w, -d],
    ].map(q => {
      const [u, v] = spin(q[0] / 2, q[1] / 2, a);
      return [x + u, y, z + v];
    });
    M.quad(...P, c, kind, 0, [0, 1, 0]);
  };
  // a round floor in rings: f(r, a) says its colour
  const disc = (M, R, y, f, { rings = 30, seg = 72, kind = 0, num = 0 } = {}) => M.ground(0, R, rings, seg, () => y, f, { kind, num }); // prettier-ignore
  const outside = (M, t, y = -190, trees = true) => beyond(M, t, { y, green: H(t.under ? 0x2a1c34 : t.far ? 0x141a34 : 0x86cc60), snow: false, trees: trees && !t.under && !t.far }); // prettier-ignore
  // two caps off bottles, where the two stand
  const caps = (M, a, b, y = 0) => (cap(M, -13, 17, 13, H(a), y), cap(M, 13, -18, 13, H(b), y));
  const lamp = (night, c = [1.5, 1.1, 0.7]) => (night ? [{ p: [-60, 70, -40], r: 190, c }] : []);

  // ---- the Duke's table: felt, cards as long as a bus, dice, and what there is to win
  const felt = (M, t, { night }) => {
    outside(M, t);
    const green = H(0x2a7c5c),
      gold = H(0xe8cf8a),
      R = 172;
    disc(M, R, 0, (x, z) => {
      const d = Math.hypot(x, z);
      return d > 118 && d < 121 ? gold : mul(d > 134 ? H(0x1f6450) : green, 0.95 + 0.07 * ((Math.floor(x / 5) * 7 + Math.floor(z / 5) * 13) & 3) / 3);
    }, { rings: 58, seg: 96 }); // prettier-ignore
    lathe(M, 0, 0, [[R, -4], [R + 3, 7], [R + 14, 10], [R + 22, 4], [R + 20, -14], [R - 10, -20]], (j, k) => mul(H(0x9a6436), 0.94 + 0.1 * (Math.floor(k * 24) % 2)), { seg: 72, kind: 5, cap: false }); // prettier-ignore
    for (const [x, z, r] of [
      [-13, 17, 14],
      [13, -18, 14],
    ])
      // (a circle for a stake, and one stands in each)
      for (const [a, b] of [
        [r, r + 1],
        [r - 2.6, r - 2.2],
      ])
        for (let i = 0; i < 48; i++) {
          const p = (q, u) => [x + Math.cos((q / 48) * TAU) * u, 0.12, z - Math.sin((q / 48) * TAU) * u];
          M.quad(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a), gold, 0, 0, [0, 1, 0]);
        }
    const PIP = {
      h: [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."],
      s: ["...#...", "..###..", ".#####.", "#######", "##.#.##", "..###.."],
      d: ["...#...", "..###..", ".#####.", ".#####.", "..###..", "...#..."],
    };
    const card = (x, z, a, y, art, c, n) => {
      const [w, d] = [44, 62];
      M.box(x, y, z, w, 0.7, d, H(0xfbf6ea), 0, 0, a);
      const pip = (u, v, k) =>
        PIP[art].forEach((row, j) =>
          [...row].forEach((q, i) => {
            if (q !== "#") return;
            const [p, o] = spin(u + (i - 3) * k, v + (j - 2.5) * k, a);
            flat(M, x + p, y + 0.78, z + o, k, k, a, c);
          }),
        );
      pip(-16, -24, 0.9);
      pip(16, 24, 0.9);
      if (n === 1) pip(0, 0, 3);
      else for (let i = 0; i < n; i++) pip(i % 2 ? 8 : -8, (Math.floor(i / 2) - (n / 2 - 1) / 2) * 13, 1.5);
      return [x, y, z];
    };
    const red = H(0xc8322e),
      black = H(0x2a2632);
    card(-70, -46, 0.35, 0, "s", black, 1);
    card(-52, -62, 0.05, 0.8, "h", red, 6);
    card(74, 12, -0.5, 0, "d", red, 4);
    card(66, 66, 0.4, 0, "h", red, 1);
    card(-84, 34, 1.2, 0, "s", black, 8);
    // the pack
    for (let i = 0; i < 9; i++) M.box(66 + Math.sin(i * 2) * 0.8, i * 2.6, -66, 44, 2.3, 62, i % 2 ? H(0xf4ecdc) : H(0xe4d8c4), 0, 0, 0.25 + Math.sin(i) * 0.02); // prettier-ignore
    M.box(66, 23.4, -66, 44, 0.8, 62, H(0xfbf6ea), 0, 0, 0.25);
    for (let i = -3; i <= 3; i++)
      for (let j = -4; j <= 4; j++) {
        const [u, v] = spin(i * 5.6, j * 6.2, 0.25);
        flat(M, 66 + u, 24.4, -66 + v, 4, 4.6, 0.25 + 0.785, (i + j) & 1 ? H(0x2f8276) : H(0xe8c068));
      }
    // two dice
    for (const [x, z, s, a] of [
      [-14, -74, 17, 0.5],
      [8, -92, 17, 1.15],
    ]) {
      M.box(x, 0, z, s, s, s, H(0xf4f0e8), 5, 0, a);
      const dot = (u, y, v, up) => M.ball(x + u, y, z + v, up ? 1.7 : 1.7, up ? 0.5 : 1.7, 1.7, black, { seg: 8, rows: 5 }); // prettier-ignore
      for (const [u, v] of [
        [-4.5, -4.5],
        [4.5, 4.5],
        [0, 0],
        [4.5, -4.5],
        [-4.5, 4.5],
      ]) {
        const [p, q] = spin(u, v, a);
        dot(p, s, q, 1);
      }
      for (const [side, n] of [
        [0, 3],
        [Math.PI / 2, 2],
      ])
        for (let i = 0; i < n; i++) {
          const o = (i - (n - 1) / 2) * 5,
            [p, q] = spin(o, s / 2, a + side);
          dot(p, s / 2 + o, q);
        }
    }
    // shells in heaps
    const tint = [0xff8f6c, 0xffc84c, 0xff7ea6, 0x6fb8f0, 0xfff0d8].map(H);
    const shell = (x, y, z, s, a, c) => {
      for (let i = 0; i < 9; i++) {
        const b = -1.2 + (i / 9) * 2.4 + a,
          e = b + 0.27,
          p = (q, w, up) => [x + Math.cos(w) * q * s, y + up * s, z + Math.sin(w) * q * s];
        M.quad(p(0.08, b, 0.1), p(0.6, b, 0.34), p(0.6, e, 0.34), p(0.08, e, 0.1), mul(c, i % 2 ? 1 : 0.86), 0);
        M.quad(p(0.6, b, 0.34), p(1.05, b, 0.06), p(1.05, e, 0.06), p(0.6, e, 0.34), mul(c, i % 2 ? 0.96 : 0.8), 0);
      }
    };
    for (let i = 0; i < 16; i++) shell(-34 - ((i * 7) % 26), (i > 9 ? 3.4 : 0) + 0.1, -86 - ((i * 11) % 18), 9, i * 2.1, tint[i % 5]); // prettier-ignore
    for (let i = 0; i < 6; i++)
      shell(100 + (i % 3) * 13, 0.1, -20 + Math.floor(i / 3) * 14, 9, i * 1.7, tint[(i + 2) % 5]);
    return { env: env(t, night && { sky: [0.4, 0.36, 0.5] }), lamps: lamp(night), floor: 0.12 };
  };

  // ---- Wingnut's bench: a cutting mat, and what has been put down for a moment
  const bench = (M, t, { night }) => {
    outside(M, t);
    const W = [0x9a6c42, 0x8c5f38, 0xa5774c, 0x855a36].map(H),
      steel = H(0xa8b4c4),
      dark = H(0x5a6474),
      brass = H(0xd8a040);
    for (let b = -9; b <= 9; b++) M.box(b * 22, -8, 0, 21.4, 8, 330, W[(b + 12) % 4], 0);
    // the mat, with its squares
    M.box(0, 0, -4, 128, 0.9, 118, H(0x2c6e74), 0);
    for (let i = -6; i <= 6; i++) (flat(M, i * 10, 1, -4, i ? 0.35 : 0.9, 114, 0, H(0x6fb8b4)), i > -6 && i < 6 && flat(M, 0, 1.02, i * 10 - 4, 124, i ? 0.35 : 0.9, 0, H(0x6fb8b4))); // prettier-ignore
    for (const [x, z] of [
      [-13, 17],
      [13, -18],
    ])
      // (each in a washer)
      lathe(
        M,
        x,
        z,
        [
          [7, 1],
          [7, 2],
          [13.5, 2.4],
          [14, 1.6],
          [14, 0.9],
        ],
        steel,
        { seg: 36, kind: 5, cap: false },
      );
    // a nut: six sides and a hole; a screw on its head; a cog
    const nut = (x, z, r, h, c, a = 0) => {
      for (let i = 0; i < 6; i++) {
        const p = (k, q, y) => [x + Math.cos((k / 6) * TAU + a) * q, y, z + Math.sin((k / 6) * TAU + a) * q];
        M.quad(p(i + 1, r, 0), p(i, r, 0), p(i, r, h), p(i + 1, r, h), mul(c, 0.8 + (i % 3) * 0.12), 5);
        M.quad(p(i, r, h), p(i, r * 0.55, h), p(i + 1, r * 0.55, h), p(i + 1, r, h), mul(c, 1.08), 5, 0, [0, 1, 0]);
        M.quad(p(i, r * 0.55, 0), p(i + 1, r * 0.55, 0), p(i + 1, r * 0.55, h), p(i, r * 0.55, h), mul(c, 0.5), 0);
      }
    };
    const screw = (x, z, s, a) => {
      lathe(
        M,
        x,
        z,
        [
          [9 * s, 0],
          [9.4 * s, 2 * s],
          [7 * s, 4.4 * s],
          [3 * s, 5.4 * s],
        ],
        steel,
        { seg: 26, kind: 5 },
      );
      const R0 = [];
      for (let i = 0; i <= 26; i++)
        R0.push([(i % 2 ? 2.9 : 3.9) * s * (i > 22 ? (27 - i) / 5 : 1), (5 + i * 1.15) * s]);
      lathe(M, x, z, R0, (j, k) => mul(steel, 0.8 + 0.25 * ((j * 26) % 2)), { seg: 14, kind: 5 });
    };
    const cog = (x, z, r, h, n, c, y = 0) => {
      lathe(
        M,
        x,
        z,
        [
          [r * 0.2, y],
          [r * 0.2, y + h],
          [r * 0.9, y + h],
          [r * 0.9, y],
        ],
        c,
        { seg: 32, kind: 5, cap: false },
      );
      for (let i = 0; i < n; i++) M.box(x + Math.cos((i / n) * TAU) * r, y, z + Math.sin((i / n) * TAU) * r, r * 0.26, h, r * 0.2, mul(c, 0.95), 5, 0, (-i / n) * TAU); // prettier-ignore
    };
    nut(-46, -34, 15, 11, steel, 0.3);
    nut(-62, 2, 11, 8, brass, 0.1);
    nut(50, -58, 13, 10, brass, 0.5);
    nut(-40, -56, 9, 7, H(0xc87850), 0.2);
    screw(34, -78, 1.5, 0);
    screw(62, -26, 1.15, 0);
    screw(-76, -46, 1.7, 0);
    cog(-26, -92, 26, 7, 16, brass);
    cog(-30, -88, 14, 7, 11, steel, 7);
    cog(86, 26, 22, 6, 14, H(0xc87850));
    // a spanner, a pencil, a tin of oil, a spool of wire
    bar(
      M,
      [
        [70, 5, -110],
        [130, 5, -56],
      ],
      5.2,
      steel,
      { seg: 6, kind: 5 },
    );
    for (const a of [-0.9, 0.9]) bar(M, [[66, 5, -114], [66 - 14 * Math.cos(a + 0.7), 5, -114 - 14 * Math.sin(a + 0.7)]], 5.4, dark, { seg: 6, kind: 5 }); // prettier-ignore
    bar(
      M,
      [
        [-104, 6, 44],
        [-66, 6, 66],
      ],
      5.6,
      H(0xf0b830),
      { seg: 6 },
    );
    bar(
      M,
      [
        [-66, 6, 66],
        [-54, 6, 73],
      ],
      q => 5.6 * (1 - q * 0.86),
      H(0xe8c898),
      { seg: 6 },
    );
    lathe(M, 6, -124, [[24, 0], [24, 46], [20, 50], [5, 60], [4, 70], [2, 88]], (j, k) => (j > 0.28 && j < 0.5 ? H(0xf0e0b0) : H(0xc83c34)), { seg: 30, kind: 5 }); // prettier-ignore
    for (let i = 0; i < 9; i++) lathe(M, -104, -84, [[19, 6 + i * 3.4], [21, 7.7 + i * 3.4], [19, 9.4 + i * 3.4]], mul(H(0xe08040), 0.86 + (i % 2) * 0.2), { seg: 26, kind: 5, cap: false }); // prettier-ignore
    for (const y of [0, 37])
      lathe(
        M,
        -104,
        -84,
        [
          [27, y],
          [27, y + 5],
          [3, y + 5],
        ],
        H(0xd8b078),
        { seg: 28 },
      );
    return { env: env(t, night && { sky: [0.42, 0.38, 0.48] }), lamps: lamp(night), floor: 1.7 };
  };

  // ---- somebody's desk, late: a mat, the keys, a can, and the light of a screen
  const desk = (M, t, { night }) => {
    B3_ARENAS.K.sky(M, t, { clouds: 5, y: -30, seed: 4 });
    const pink = [1.5, 0.35, 1.0],
      cyan = [0.25, 1.2, 1.5],
      k = night ? 1.25 : 0.95;
    for (let b = -6; b <= 6; b++)
      M.box(b * 34, -10, 0, 33.4, 10, 380, mul(H(0x3a3448), 0.92 + ((b * 5) & 3) * 0.05), 0);
    // the mat: hexagons, with a line of light along its edge
    M.box(0, 0, 6, 150, 1, 120, H(0x1e2236), 0);
    for (let i = -7; i <= 7; i++)
      for (let j = -5; j <= 5; j++) {
        const x = i * 10 + (j & 1) * 5,
          z = j * 9 + 6,
          c = (i * 3 + j * 5) & 7;
        if (Math.abs(x) > 70 || Math.abs(z - 6) > 54) continue;
        const col = c === 1 ? mul(H(0x2a5c84), 1.1) : c === 4 ? H(0x5a2a68) : H(0x262b44);
        for (let q = 0; q < 6; q++) {
          const p = a => [x + Math.sin((a / 6) * TAU) * 5.2, 1.06, z + Math.cos((a / 6) * TAU) * 5.2];
          M.quad([x, 1.06, z], p(q), p(q + 1), [x, 1.06, z], col, 0, 0, [0, 1, 0]);
        }
      }
    for (const [x, z, w, d, c] of [[0, 66.5, 152, 1.6, pink], [0, -54.5, 152, 1.6, cyan], [-75.5, 6, 1.6, 122, pink], [75.5, 6, 1.6, 122, cyan]]) M.box(x, 0, z, w, 1.8, d, mul(c, k), 1); // prettier-ignore
    for (const [x, z, c] of [
      [-13, 17, cyan],
      [13, -18, pink],
    ])
      // (a ring of light about each)
      for (let i = 0; i < 40; i++) {
        const p = (q, u) => [x + Math.cos((q / 40) * TAU) * u, 1.16, z - Math.sin((q / 40) * TAU) * u];
        M.quad(p(i, 13), p(i, 14), p(i + 1, 14), p(i + 1, 13), mul(c, k * 0.9), 1, 0, [0, 1, 0]);
      }
    // the keys: four rows, higher from one to the next, light between them
    const L = ["1234567", "QWERTYU", "ASDFGHJ", "ZXCVBNM"];
    M.box(4, -1, -108, 236, 5, 104, H(0x14162a), 0);
    for (let r = 0; r < 4; r++)
      for (let i = -4; i <= 4; i++) {
        const x = i * 24.5 + (3 - r) * 5 - 4,
          z = -146 + r * 24.5,
          y = 4 + (3 - r) * 3,
          down = (r === 2 && i === -2) || (r === 1 && i === 1);
        M.box(x, y - 1.5, z, 23.6, 1.2, 23.6, mul(mix(pink, cyan, (i + 4) / 8), k * 0.85), 1);
        M.box(x, y - (down ? 3 : 0), z, 21, 9, 21, H(0x2c3048), 0);
        M.box(
          x,
          y + 9 - (down ? 3 : 0),
          z - 0.6,
          17.4,
          0.9,
          16.6,
          (r * 7 + i * 3) % 11 === 0 ? H(0xf05a9c) : H(0x3c425e),
          0,
        );
        for (let q = 0; q < 3; q++) flat(M, x - 3 + q * 2.6, y + 10.05 - (down ? 3 : 0), z - 2 + ((r + i + q) & 1) * 2.4, 2, 2, 0, mul(cyan, 0.8), 1); // prettier-ignore
      }
    // the screen: rows of light that nobody can read from here
    M.box(0, 24, -196, 300, 172, 8, H(0x14141e), 0);
    M.box(0, 32, -191.4, 286, 156, 0.6, mul([0.1, 0.12, 0.3], k), 1);
    const r = b3.rnd(5);
    for (let j = 0; j < 15; j++) {
      let x = -132 + (r() * 3 | 0) * 14; // prettier-ignore
      for (let n = 0; n < 5 && x < 110; n++) {
        const w = 12 + r() * 40;
        M.box(
          x + w / 2,
          42 + j * 9.6,
          -190.8,
          w,
          4,
          0.5,
          mul([cyan, pink, [1.3, 1.1, 0.5], [0.6, 1.3, 0.7]][(r() * 4) | 0], k * 0.8),
          1,
        );
        x += w + 6;
      }
    }
    // a can, a mouse, and the cup that has been there since yesterday
    lathe(M, -96, -56, [[14, 0], [17, 4], [17, 58], [13, 64], [13, 66], [2, 65]], (j, q) => (Math.abs(((q * 3) % 1) - 0.5) < 0.16 + 0.1 * Math.sin(j * 20) ? mul(H(0x8cf050), 1.1) : j > 0.9 || j < 0.08 ? H(0xc8d0dc) : H(0x1c1e2c)), { seg: 36, kind: 5 }); // prettier-ignore
    M.ball(104, 0, 4, 19, 15, 29, q => mul(H(0x2c3048), 0.8 + q * 0.5), { seg: 22, rows: 9, half: true, kind: 5 });
    M.box(104, 14.4, -10, 2.4, 1.6, 9, mul(pink, k), 1);
    lathe(
      M,
      94,
      -62,
      [
        [16, 0],
        [18, 3],
        [20, 34],
        [18.4, 34],
        [17, 6],
      ],
      H(0xf0e8dc),
      { seg: 30, kind: 5, cap: false },
    );
    lathe(
      M,
      94,
      -62,
      [
        [18, 27],
        [0.1, 27],
      ],
      H(0x5a3424),
      { seg: 24 },
    );
    bar(
      M,
      arc(9, q => [113 + Math.sin(q * Math.PI) * 11, 28 - q * 20, -62]),
      2.4,
      H(0xf0e8dc),
      { seg: 8, kind: 5 },
    );
    return {
      env: env(t, { fog: [500, 1000, 0.4, 0], sky: night ? [0.36, 0.32, 0.62] : t.sky }),
      lamps: [
        { p: [0, 80, -120], r: 230, c: night ? [0.7, 0.8, 1.9] : [0.3, 0.35, 0.7] },
        { p: [-60, 14, 60], r: 80, c: night ? [1.2, 0.3, 0.9] : [0.4, 0.1, 0.3] },
      ],
      floor: 1.1,
    };
  };

  // ---- a book somebody left open, with a candle to read it by
  const book = (M, t, { night }) => {
    outside(M, t);
    for (let b = -9; b <= 9; b++) M.box(b * 24, -16, 0, 23.4, 8, 360, mul(H(0x6c4630), 0.92 + ((b * 7) & 3) * 0.06), 0);
    const paper = H(0xf6ecd4),
      ink = H(0x5a4a44),
      up = x => 2.6 * Math.sin(Math.min(1, Math.abs(x) / 30) * 1.45) - 0.0085 * Math.max(0, Math.abs(x) - 34) ** 1.35;
    M.box(0, -8, 0, 226, 3, 172, H(0x8c3038), 0);
    for (let i = 0; i < 5; i++)
      M.box(0, -5.2 + i * 1.05, 0, 218 - i, 0.7, 164 - i * 0.6, mul(paper, i % 2 ? 0.86 : 0.95), 0);
    const N = 44;
    for (let i = 0; i < N; i++) {
      const a = -108 + (216 * i) / N,
        b = a + 216 / N,
        c = mul(paper, 1 - 0.3 * Math.exp(-Math.abs((a + b) / 2) / 6));
      for (let j = 0; j < 6; j++) M.quad([a, up(a), -81 + (j + 1) * 27], [b, up(b), -81 + (j + 1) * 27], [b, up(b), -81 + j * 27], [a, up(a), -81 + j * 27], c, 0); // prettier-ignore
    }
    // lines of print, and a picture on the right-hand page
    const r = b3.rnd(8),
      line = (x0, x1, z) => {
        for (let x = x0; x < x1 - 3;) {
          const w = Math.min(x1 - x, 4 + r() * 11);
          for (let q = 0; q < w; q += 3) {
            const e = Math.min(w, q + 3);
            M.quad([x + q, up(x + q) + 0.08, z + 0.95], [x + e, up(x + e) + 0.08, z + 0.95], [x + e, up(x + e) + 0.08, z - 0.95], [x + q, up(x + q) + 0.08, z - 0.95], ink, 0, 0, [0, 1, 0]); // prettier-ignore
          }
          x += w + 2.4;
        }
      };
    for (let j = 0; j < 22; j++) j !== 8 && line(-98, j % 7 === 6 ? -44 : -10, -72 + j * 6.8);
    for (let j = 0; j < 8; j++) line(12, j === 7 ? 58 : 98, 28 + j * 6.8);
    for (let i = 0; i < 26; i++)
      for (let j = 0; j < 24; j++) {
        // (a moon over the sea, in dots)
        const x = 14 + i * 3.2,
          z = -72 + j * 3.6,
          m = Math.hypot(i - 17, j - 7),
          c = m < 4.4 ? H(0xf8d870) : j > 15 ? mul(H(0x3c6ca0), 0.85 + ((i * 3 + j * 5) % 7) * 0.05 + (Math.abs(i - 17) < 3 ? 0.35 : 0)) : (i * 7 + j * 11) % 29 === 0 ? H(0xf0f0ff) : H(0x34406c); // prettier-ignore
        M.quad([x, up(x) + 0.08, z + 3.6], [x + 3.2, up(x + 3.2) + 0.08, z + 3.6], [x + 3.2, up(x + 3.2) + 0.08, z], [x, up(x) + 0.08, z], c, 0, 0, [0, 1, 0]); // prettier-ignore
      }
    bar(
      M,
      arc(12, q => [0.6 + Math.sin(q * 5) * 0.8, 1.4 - q * 0.6, -84 + q * 176]),
      0.9,
      H(0xd84848),
      { seg: 5 },
    );
    // more to read, in a heap; a candle; a pair of spectacles; an inkwell
    let y = -8;
    for (const [w, h, d, c, a] of [
      [96, 17, 66, 0x3c6c8c, 0.12],
      [86, 13, 60, 0xc89038, -0.1],
      [90, 19, 62, 0x5c8c50, 0.2],
      [74, 12, 54, 0x8c4a7c, -0.05],
    ]) {
      // prettier-ignore
      M.box(-88, y, -122, w, h, d, H(c), 0, 0, a);
      M.box(-88 + 2, y + 2, -121, w - 2, h - 4, d + 1.4, mul(paper, 0.94), 0, 0, a);
      for (const q of [0.28, 0.72]) M.box(-88 - w * (q - 0.5) * Math.cos(a), y - 0.1, -122 + w * (q - 0.5) * Math.sin(a), 3, h + 0.2, d + 0.4, H(0xf0c860), 0, 0, a); // prettier-ignore
      y += h;
    }
    lathe(
      M,
      76,
      -112,
      [
        [30, -8],
        [32, -5],
        [20, -3],
        [12, 2],
      ],
      H(0xd8a040),
      { seg: 30, kind: 5, cap: false },
    );
    lathe(
      M,
      76,
      -112,
      [
        [11, 0],
        [11.4, 40],
        [9, 47],
        [10.6, 52],
        [7, 50],
        [1, 49],
      ],
      H(0xfaf0dc),
      { seg: 22 },
    );
    M.ball(76, 60, -112, 3.4, 9, 3.4, [2.4, 1.5, 0.5], { seg: 12, rows: 9, kind: 1 });
    M.ball(76, 57, -112, 1.8, 4.6, 1.8, [2.6, 2.4, 1.8], { seg: 9, rows: 7, kind: 1 });
    lathe(M, 14, -112, [[15, -8], [18, -4], [17, 12], [9, 17], [9, 23], [11, 24], [8, 23], [8, 14]], H(0x384878), { seg: 28, kind: 5, cap: false }); // prettier-ignore
    bar(
      M,
      arc(10, q => [16 + q * 26, 14 + q * 70, -112 - q * q * 16]),
      q => 1.6 - q,
      H(0xf4f0e8),
      { seg: 6 },
    );
    for (let i = 0; i < 22; i++) {
      // (the feather of it)
      const q = 0.36 + (i / 22) * 0.62,
        p = [16 + q * 26, 14 + q * 70, -112 - q * q * 16],
        w = 10 * Math.sin(((q - 0.36) / 0.64) * Math.PI) ** 0.7;
      for (const s of [-1, 1]) M.quad(p, [p[0] + s * w, p[1] + 5, p[2]], [p[0] + s * w, p[1] + 8.4, p[2]], [p[0], p[1] + 3.4, p[2]], mul(H(0xe8f0f8), 0.9 + (i % 2) * 0.1), 0); // prettier-ignore
    }
    for (const x of [96, 132]) bar(M, arc(24, q => [x + Math.cos(q * TAU) * 16, -5, 6 + Math.sin(q * TAU) * 14]), 1.5, H(0xd8a040), { seg: 6, kind: 5 }); // prettier-ignore
    bar(
      M,
      arc(6, q => [110 + q * 8, -5 + Math.sin(q * Math.PI) * 3, 6]),
      1.4,
      H(0xd8a040),
      { seg: 6, kind: 5 },
    );
    return {
      env: env(t, night && { sky: [0.4, 0.34, 0.46] }),
      lamps: [{ p: [76, 62, -106], r: 210, c: night ? [2.2, 1.35, 0.6] : [0.9, 0.55, 0.25] }],
      floor: 2.5,
    };
  };

  // ---- an old stump in the wood: rings to stand on, moss, and those who live on it
  const stump = (M, t, { night, snow }) => {
    outside(M, t, -70);
    const R = 92,
      rim = a => R * (1 + 0.06 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11)),
      pale = H(0xe0b880),
      deep = H(0xa87444),
      moss = H(0x7cb048),
      S = 84;
    for (let i = 0; i < S; i++)
      for (let j = 0; j < 40; j++) {
        const p = (k, q) => {
            const a = (k / S) * TAU,
              d = (rim(a) * q) / 40;
            return [Math.cos(a) * d - 4, 0.25 * Math.sin(d * 0.3 + a * 2), Math.sin(a) * d];
          },
          a = ((i + 0.5) / S) * TAU,
          d = (rim(a) * (j + 0.5)) / 40 + 2.4 * Math.sin(a * 3 + 0.5),
          ring = 0.5 + 0.5 * Math.sin(d * 1.15 + Math.sin(a * 4) * 0.5),
          crack = Math.abs(A1(a - 2.2)) < 0.02 * (j / 8) || Math.abs(A1(a - 5.1)) < 0.016 * (j / 8),
          far = Math.sin(a * 7 + j * 0.3) + Math.sin(a * 3 + 2) > 0.7 && j > 27;
        M.quad(p(i, j + 1), p(i, j), p(i + 1, j), p(i + 1, j + 1), snow && j > 22 ? H(0xeef4fc) : far ? mul(moss, 0.85 + ring * 0.25) : crack && j > 6 ? mul(deep, 0.55) : mix(deep, pale, 0.25 + ring * 0.75), 0, 0, [0, 1, 0]); // prettier-ignore
      }
    for (let i = 0; i < 60; i++) {
      // the bark, in ridges
      const e = (k, y, o) => {
          const a = (k / 60) * TAU,
            d = rim(a) + o + (y < -20 ? (-20 - y) * 0.35 : 0);
          return [Math.cos(a) * d - 4, y, Math.sin(a) * d];
        },
        c = mul(H(0x6c4a34), 0.75 + ((i * 7) % 5) * 0.11),
        o = i % 2 ? 7 : 3.5;
      for (const [y0, y1] of [[-26, 2.6], [-72, -26]]) M.quad(e(i + 1, y0, o), e(i, y0, o), e(i, y1, o), e(i + 1, y1, o), c, 0); // prettier-ignore
      M.quad(e(i, 2.6, -1), e(i + 1, 2.6, -1), e(i + 1, 2.6, o), e(i, 2.6, o), mul(c, 1.25), 0, 0, [0, 1, 0]);
    }
    const toad = (x, z, s, c, l = 1) => {
      lathe(
        M,
        x,
        z,
        [
          [2.4 * s, -1],
          [1.8 * s, 8 * s * l],
          [1.7 * s, 15 * s * l],
        ],
        H(0xf4ead8),
        { seg: 14 },
      );
      M.ball(x, 14 * s * l, z, 9 * s, 7 * s, 9 * s, q => mul(c, 0.8 + q * 0.4), { seg: 20, rows: 8, half: true });
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4,
          d = (2 + (i % 4) * 1.9) * s;
        M.ball(x + Math.cos(a) * d, 14 * s * l + 6.8 * s * Math.sqrt(Math.max(0, 1 - (d / (9 * s)) ** 2)), z + Math.sin(a) * d, 1.2 * s, 0.7 * s, 1.2 * s, H(0xfff8ee), { seg: 7, rows: 4 }); // prettier-ignore
      }
    };
    toad(-52, -40, 1.6, H(0xd8402e), 1.5);
    toad(-66, -28, 1.0, H(0xe05a34));
    toad(-42, -58, 0.8, H(0xd8402e));
    toad(54, -50, 1.2, H(0xe8a03c), 1.7);
    toad(66, -36, 0.8, H(0xe8b04c));
    // acorns
    const acorn = (x, z, s, a) => {
      lathe(M, x, z, [[1, 0], [8 * s, 5 * s], [9 * s, 12 * s], [8.6 * s, 17 * s]], q => mul(H(0xb8783c), 0.86 + q * 0.3), { seg: 20, kind: 5, cap: false }); // prettier-ignore
      M.ball(x, 16 * s, z, 10 * s, 7 * s, 10 * s, q => mul(H(0x7c5434), 0.8 + (Math.floor(q * 9) % 2) * 0.24), { seg: 18, rows: 8, half: true }); // prettier-ignore
      bar(
        M,
        [
          [x, 22 * s, z],
          [x + 2, 28 * s, z + 1],
        ],
        1.2 * s,
        H(0x6c4a30),
        { seg: 6 },
      );
    };
    acorn(20, -72, 1.25);
    acorn(38, -66, 0.9);
    acorn(68, 22, 1.1);
    // leaves come down in autumn, each a sail
    const r = b3.rnd(3);
    for (const [x, z, s, a, c] of [
      [-68, 20, 30, 0.4, 0xe07a30],
      [44, 52, 26, 2.1, 0xd8a030],
      [6, -58, 24, 1.1, 0xc84c30],
      [-26, -76, 28, 2.8, 0xe8b040],
    ])
      // prettier-ignore
      for (let i = 0; i < 8; i++) {
        const w = q => s * 0.36 * Math.sin(Math.min(1, q * 1.05) * Math.PI) ** 0.8 * (1 + 0.14 * Math.sin(q * 30)),
          p = (q, k) => {
            const [u, v] = spin(w(q) * k, (q - 0.5) * s * 1.3, a);
            return [x + u, 1.1 + 3.6 * Math.abs(k) * Math.sin(q * 3) + q * q * 3, z + v];
          },
          e = mul(H(c), 0.9 + (i % 2) * 0.12);
        for (const k of [-1, 1]) M.quad(p(i / 8, 0), p(i / 8, k), p((i + 1) / 8, k), p((i + 1) / 8, 0), e, 0, 0, [0, 1, 0]);
      }
    // and the ferns that lean in over it
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + r() * 0.15;
      if (Math.sin(a) > 0.1) continue;
      const x = Math.cos(a) * 122,
        z = Math.sin(a) * 122,
        l = 70 + r() * 60,
        g = mul(night ? H(0x4c8c50) : H(0x5ca040), 0.8 + r() * 0.35),
        at = q => [
          x - Math.cos(a) * l * 0.42 * q * q,
          -50 + l * 1.15 * (q - 0.25 * q * q),
          z - Math.sin(a) * l * 0.42 * q * q,
        ];
      bar(M, arc(7, at), q => 1.5 * (1 - q * 0.7), g, { seg: 5 });
      for (let k = 2; k < 15; k++) {
        const q = k / 15,
          p = at(q),
          w = 19 * Math.sin(q * 2.7) ** 0.8;
        for (const s of [-1, 1]) {
          const u = [-Math.sin(a) * s * w, -w * 0.25, Math.cos(a) * s * w];
          M.quad(p, [p[0] + u[0] * 0.5, p[1] + 2.6, p[2] + u[2] * 0.5], [p[0] + u[0], p[1] + u[1], p[2] + u[2]], [p[0] + u[0] * 0.5, p[1] - 2.2, p[2] + u[2] * 0.5], mul(g, 1 + q * 0.25), 2); // prettier-ignore
        }
      }
    }
    return { env: env(t, { fog: [300, 760, 0.6, 0] }), lamps: lamp(night, [1.2, 1.0, 0.6]), floor: 0.3 };
  };
  const A1 = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---- a lily pad on the still water of Soggy Bottom
  const lily = (M, t, { night }) => {
    beyond(M, t, { y: -5, green: night ? H(0x24507c) : H(0x4c9cb4), snow: false, trees: true, lights: false });
    const r = b3.rnd(6),
      water = night ? H(0x2c5c88) : H(0x58acc0);
    disc(M, 420, -3.6, (x, z) => mix(water, white, 0.1 + 0.1 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.sin(z * 0.13)), { rings: 44, seg: 70, kind: 5 }); // prettier-ignore
    const pad = (x, z, R, a0, c, y) => {
      const n = 60,
        up = q => (q > 0.9 ? (q - 0.9) * R * 0.55 : 0);
      for (let i = 1; i < n - 1; i++)
        for (let j = 0; j < 12; j++) {
          const p = (k, q) => {
              const a = a0 + (k / n) * TAU,
                d = (R * q) / 12;
              return [x + Math.cos(a) * d, y + up(q / 12), z + Math.sin(a) * d];
            },
            v = Math.floor(i) % 5 === 0;
          M.quad(p(i, j + 1), p(i, j), p(i + 1, j), p(i + 1, j + 1), mul(c, (v ? 1.2 : 0.94 + ((i * 3 + j) % 4) * 0.035) * (j > 10 ? 1.12 : 1)), 0, 0, [0, 1, 0]); // prettier-ignore
        }
    };
    const G = night ? 0.8 : 1;
    pad(0, -2, 62, 1.9, mul(H(0x5cac4c), G), 0);
    pad(-92, -58, 40, 0.4, mul(H(0x4c9c50), G), -2.6);
    pad(88, -74, 46, 2.6, mul(H(0x68b450), G), -2.4);
    pad(96, 24, 32, 4.0, mul(H(0x54a44c), G), -2.6);
    pad(-86, 48, 34, 5.2, mul(H(0x60ac4c), G), -2.6);
    pad(4, -124, 38, 3.4, mul(H(0x4c9c50), G), -2.8);
    // flowers, open
    const lotus = (x, z, s, c, y) => {
      for (const [n, l, h, o] of [
        [9, 1, 0.45, 0],
        [8, 0.8, 0.8, 0.3],
        [6, 0.5, 0.95, 0.1],
      ])
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + o,
            p = (q, k) => {
              const w = 0.3 * l * Math.sin(Math.min(1, q + 0.12) * Math.PI) ** 0.7 * k,
                d = l * q * (1 - 0.25 * q);
              return [x + (Math.cos(a) * d - Math.sin(a) * w) * s, y + (h * q * q + 0.12 * Math.abs(k) * q) * s, z + (Math.sin(a) * d + Math.cos(a) * w) * s]; // prettier-ignore
            };
          for (let j = 0; j < 5; j++)
            for (const k of [-1, 1]) M.quad(p(j / 5, 0), p(j / 5, k), p((j + 1) / 5, k), p((j + 1) / 5, 0), mix(mix(H(0xfff4e8), c, 0.25), c, j / 5), 0, 0, [Math.cos(a) * 0.2, 0.95, 0.2]); // prettier-ignore
        }
      M.ball(x, y + s * 0.18, z, s * 0.2, s * 0.2, s * 0.2, night ? [1.8, 1.4, 0.5] : H(0xffd040), { seg: 12, rows: 7, kind: night ? 1 : 0 }); // prettier-ignore
    };
    lotus(-66, -72, 34, H(0xf078a8), -2);
    lotus(74, -96, 40, H(0xf8a0c8), -2);
    lotus(116, 0, 24, H(0xf078a8), -2);
    lotus(-104, 12, 26, H(0xd890f0), -2);
    // reeds, bulrushes, and drops that rest on the leaf
    for (let i = 0; i < 74; i++) {
      const a = Math.PI + 0.05 + r() * (Math.PI - 0.1),
        d = 116 + r() * 90,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        l = 60 + r() * 90,
        w = (r() - 0.5) * 30;
      bar(M, arc(5, q => [x + w * q * q, -4 + l * q, z]), q => 2.2 * (1 - q * 0.75), mul(H(0x5c9c40), (0.7 + r() * 0.4) * G), { seg: 5 }); // prettier-ignore
      if (i % 6 === 0) bar(M, [[x + w * 0.62, -4 + l * 0.8, z], [x + w * 0.95, -4 + l * 1.02, z]], 5, mul(H(0x7c4c2c), G), { seg: 10 }); // prettier-ignore
    }
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        d = 24 + ((i * 17) % 30),
        s = 1 + (i % 4) * 0.8;
      if (Math.abs(d - 22) < 6 || Math.sin(a) > 0.1) continue; // (none right before the camera)
      M.ball(Math.cos(a) * d, s * 0.5, -2 + Math.sin(a) * d, s, s * 0.8, s, H(0xd8f4ff), { seg: 10, rows: 7, kind: 5 });
    }
    return { env: env(t, { fog: [240, 640, 0.6, 0] }), lamps: night ? [{ p: [-60, 20, -60], r: 120, c: [1.0, 0.8, 0.4] }] : [], floor: 0.2 }; // prettier-ignore
  };

  // ---- what a patch of ground has besides, by the island (tabletop.js, patch): h is how high the ground is
  const EXTRA = {
    palm: (M, h, { night }) => {
      // a castle, a bucket and a spade
      const sand = H(0xe8c888),
        tower = (x, z, r0, l, top) => {
          lathe(M, x, z, [[r0 * 1.12, h(x, z) - 1], [r0, l], [r0 * 1.14, l], [r0 * 1.14, l + 4]], (j, k) => mul(sand, 0.92 + 0.1 * (Math.floor(k * 14) % 2)), { seg: 26, cap: false }); // prettier-ignore
          lathe(
            M,
            x,
            z,
            [
              [r0 * 1.1, l + 0.5],
              [0.1, l + 0.6],
            ],
            sand,
            { seg: 22 },
          );
          for (let i = 0; i < 8; i++) M.box(x + Math.cos((i / 8) * TAU) * r0, l + 4, z + Math.sin((i / 8) * TAU) * r0, r0 * 0.4, 5, r0 * 0.36, mul(sand, 1.05), 0, 0, (-i / 8) * TAU); // prettier-ignore
          if (top) {
            bar(
              M,
              [
                [x, l, z],
                [x, l + 34, z],
              ],
              0.8,
              H(0xf4e8d8),
              { seg: 6 },
            );
            for (const s of [1, -1]) M.quad([x, l + 33, z], [x, l + 21, z], [x + 17, l + 27, z + 2], [x + 17, l + 27, z + 2], H(top), 0, 0, [0, 0, s]); // prettier-ignore
          }
        };
      tower(-62, -84, 15, 44, 0xe84c5c);
      tower(-28, -92, 12, 30);
      tower(-84, -60, 12, 28);
      M.box(-46, h(-46, -88) - 1, -88, 34, 24, 8, mul(sand, 0.96), 0, 0, 0.24);
      M.box(-73, h(-73, -72) - 1, -72, 30, 22, 8, mul(sand, 0.96), 0, 0, 0.83);
      M.box(-46, 0, -83.4, 9, 14, 1, H(0x8c6a40), 0, 0, 0.24);
      lathe(M, 62, -76, [[15, 0], [20, 36], [22, 36], [22, 40], [19, 40], [14, 4]], (j, k) => (j > 0.36 && j < 0.5 ? white : H(0x3c9ce0)), { seg: 30, kind: 5, cap: false }); // prettier-ignore
      bar(M, arc(12, q => [62 - Math.cos(q * Math.PI) * 21, 38 + Math.sin(q * Math.PI) * 20, -76]), 1.3, H(0xfff0e0), { seg: 6 }); // prettier-ignore
      bar(
        M,
        [
          [88, 0, -54],
          [94, 52, -60],
        ],
        2.2,
        H(0xf0c040),
        { seg: 8, kind: 5 },
      );
      bar(
        M,
        [
          [86, 52, -60],
          [102, 52, -60],
        ],
        2.4,
        H(0xf0c040),
        { seg: 8, kind: 5 },
      );
      // a star that came out to look
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.3;
        bar(M, [[44, h(44, 34) + 2, 34], [44 + Math.cos(a) * 15, h(44, 34) + 1, 34 + Math.sin(a) * 15]], q => 4.6 * (1 - q * 0.75), H(0xf08050), { seg: 8 }); // prettier-ignore
      }
    },
    frost: (M, h, { night }) => {
      // a puddle that has frozen over, icicles that stand about it, and a globe of glass with a winter of its own
      const ice = night ? H(0x5c8cd0) : H(0x84ccf4);
      for (let i = 0; i < 64; i++)
        for (let j = 0; j < 8; j++) {
          const p = (k, q) => {
              const a = (k / 64) * TAU,
                d = ((42 + 5 * Math.sin(a * 3) + 2 * Math.sin(a * 7)) * q) / 8;
              return [Math.cos(a) * d, 0.35, Math.sin(a) * d];
            },
            c = (i * 5 + j * 11) % 23 === 0 ? white : mul(ice, 0.92 + ((i * 3 + j * 7) % 5) * 0.04);
          M.quad(p(i, j + 1), p(i, j), p(i + 1, j), p(i + 1, j + 1), j > 6 ? mix(c, white, 0.6) : c, 5, 0, [0, 1, 0]);
        }
      const r = b3.rnd(9);
      for (let i = 0; i < 30; i++) {
        const a = Math.PI * (1 + r()),
          d = 62 + r() * 60,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          l = 14 + r() * 46;
        bar(M, [[x, h(x, z) - 2, z], [x + (r() - 0.5) * 9, h(x, z) + l, z + (r() - 0.5) * 6]], q => (3 + l * 0.08) * (1 - q * 0.94), mix(ice, white, 0.25 + r() * 0.4), { seg: 5, kind: 5 }); // prettier-ignore
      }
      lathe(
        M,
        66,
        -86,
        [
          [30, h(66, -86) - 2],
          [28, 12],
          [23, 16],
        ],
        H(0x9a4038),
        { seg: 30, kind: 5, cap: false },
      );
      lathe(
        M,
        66,
        -86,
        [
          [23.4, 15.8],
          [0.1, 18],
        ],
        white,
        { seg: 26 },
      );
      for (const [y, w] of [[18, 11], [26, 8.4], [33, 5.6]]) lathe(M, 66, -86, [[w, y], [0.3, y + 13]], H(0x3c8c54), { seg: 12 }); // prettier-ignore
      M.ball(66, 47, -86, 2, 2, 2, [1.8, 1.4, 0.5], { seg: 8, rows: 5, kind: 1 });
      for (let i = 0; i < 26; i++) M.ball(66 + Math.cos(i * 2.4) * (4 + (i % 5) * 4), 22 + ((i * 13) % 36), -86 + Math.sin(i * 2.4) * (4 + (i % 5) * 3.4), 0.9, 0.9, 0.9, white, { seg: 6, rows: 4 }); // prettier-ignore
      for (let i = 0; i < 9; i++) bar(M, arc(14, q => [66 + Math.cos(i * 0.349) * 27 * Math.sin(q * Math.PI), 16 + 27 - Math.cos(q * Math.PI) * 27, -86 + Math.sin(i * 0.349) * 27 * Math.sin(q * Math.PI)]), 0.22, mix(ice, white, 0.6), { seg: 4 }); // prettier-ignore
    },
  };
  TABLETOP.add({ felt, bench, desk, book, stump, marsh: lily }, EXTRA);
  return {};
})();
