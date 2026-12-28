// The ten instruments of a jam (jam.js): how each is built, how it is held by whoever has hands, and how it is played. Nothing here is a loop that goes round: every hand goes by the notes that are written, is where it has to be when they sound, and is on its way to the next before that. A bow changes its way with each note and goes as far as the note is long, a mallet comes down on the bar that is heard, the bellows breathe with the bars of the tune.
// INSTR.track(part, kind, song) is a part made ready for that: its notes in groups, with which hand and where. INSTR.hold(b, kind, track, now) puts b's hands to it, and INSTR.draw(...) draws it where the hands then are. now: {pos: seconds into the song, beat, k: how far it is out, flair: 0-1 through a trick, loud}. Author: wingnut.
"use strict";
const INSTR = (() => {
  const TAU = Math.PI * 2,
    { add, sub, mul, mix, norm, cross, len, hex } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => ((t = clamp(t)), t * t * (3 - 2 * t)),
    hump = t => Math.sin(clamp(t) * Math.PI),
    // a colour for each of the twelve notes, all the way round
    HUES = [0xff5a4e, 0xff7a3c, 0xffa02e, 0xffc62e, 0xe6e03a, 0x8ee04a, 0x3fd98a, 0x35cfd0, 0x3fa6ff, 0x6a7cff, 0xa86aff, 0xf25ac0].map(hex), // prettier-ignore
    hue = p => HUES[((p % 12) + 12) % 12],
    KINDS = [
      ["lute", "Lute", "Strums, and picks out a tune"],
      ["banjo", "Banjo", "Bright and quick"],
      ["fiddle", "Fiddle", "Long notes that sing"],
      ["bass", "Upright bass", "What all the others stand on"],
      ["squeezebox", "Squeezebox", "Chords with a lot of breath"],
      ["gurdy", "Hurdy-gurdy", "A tune over a drone"],
      ["whistle", "Whistle", "High and clear"],
      ["horn", "Horn", "Loud, and proud of it"],
      ["chimes", "Chimes", "A bar for every note"],
      ["drums", "Drums", "Keeps everybody together"],
    ].map(([id, name, text]) => ({ id, name, text }));
  let A = null,
    H = null,
    kit = null;

  // ---- how they are built. Up (y) is along the neck, forward (z) is the side with the strings, and the hands are about 9 from the shoulders
  const WOOD = hex(0xc8803e),
    PALE = hex(0xedb765),
    DARK = hex(0x5a3423),
    BLACK = hex(0x2c2226),
    BRASS = hex(0xffc445),
    BONE = hex(0xfff1d0),
    RED = hex(0xc23b32),
    STEEL = hex(0xd9e2ea);
  const RAW = new Map(); // (their corners, for the little pictures on the page)
  const mesh = f => {
    const M = new B3Mesh();
    M.seed = b3.rnd(5);
    f(M);
    const m = A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
    RAW.set(m, Float32Array.from(M.v));
    return m;
  };
  // a flat thing cut to a shape: L, its edge all the way round, from z0 to z1
  const plate = (M, L, z0, z1, side, face, { back = side, kind = 0, trim } = {}) => {
    const n = L.length,
      c = L.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]),
      at = (p, k, z) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k, z];
    let area = 0;
    for (let i = 0; i < n; i++) area += L[i][0] * L[(i + 1) % n][1] - L[(i + 1) % n][0] * L[i][1];
    const P = area < 0 ? L.slice().reverse() : L;
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n];
      M.quad(at(a, 1, z0), at(b, 1, z0), at(b, 1, z1), at(a, 1, z1), side, kind, -1);
      if (trim) {
        M.quad(at(a, 1, z1), at(b, 1, z1), at(b, 0.84, z1), at(a, 0.84, z1), trim, kind, -1, [0, 0, 1]);
        M.tri(at(a, 0.84, z1), at(b, 0.84, z1), [c[0], c[1], z1], face, kind, -1, [0, 0, 1]);
      } else M.tri(at(a, 1, z1), at(b, 1, z1), [c[0], c[1], z1], face, kind, -1, [0, 0, 1]);
      M.tri(at(b, 1, z0), at(a, 1, z0), [c[0], c[1], z0], back, kind, -1, [0, 0, -1]);
    }
  };
  // half of an edge, bottom to top, and the other half as in a mirror
  const both = R => [...R, ...R.slice().reverse().filter(p => p[0] > 0.01).map(p => [-p[0], p[1]])]; // prettier-ignore
  const disc = (M, x, y, z, r, col, kind = 0, seg = 14) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU,
        b = ((i + 1) / seg) * TAU;
      M.tri([x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z], col, kind, -1, [0, 0, 1]); // prettier-ignore
    }
  };
  // a ring about y: a hoop, a rim
  const hoop = (M, y, r, h, col, { x = 0, z = 0, kind = 5, seg = 16 } = {}) => M.lathe(x, z, [[r, y], [r, y + h]], seg, col, { kind, num: -1, cap: false }); // prettier-ignore
  const FIDDLE = both([[0, -2.6], [0.9, -2.55], [1.55, -2.0], [1.65, -1.3], [1.3, -0.8], [0.95, -0.3], [1.0, 0.3], [1.35, 0.8], [1.4, 1.4], [1.0, 2.0], [0, 2.15]]); // prettier-ignore
  const things = () => {
    if (kit) return kit;
    const o = { num: -1 };
    kit = {
      // (a stick from 0 to 1: strings, sticks, bows)
      string: mesh(M => M.box(0, 0, 0, 1, 1, 1, BONE, 1, -1)),
      wire: mesh(M => M.box(0, 0, 0, 1, 1, 1, STEEL, 5, -1)),
      stick: mesh(M => M.box(0, 0, 0, 1, 1, 1, PALE, 0, -1)),
      dark: mesh(M => M.box(0, 0, 0, 1, 1, 1, DARK, 0, -1)),
      brass: mesh(M => M.box(0, 0, 0, 1, 1, 1, BRASS, 5, -1)),
      strap: mesh(M => M.box(0, 0, 0, 1, 1, 1, hex(0x7a4a34), 0, -1)),
      knob: mesh(M => M.ball(0, 0, 0, 1, 1, 1, RED, { seg: 8, rows: 6, num: -1 })),
      felt: mesh(M => M.ball(0, 0, 0, 1, 1, 1, BONE, { seg: 8, rows: 6, num: -1 })),
      lute: mesh(M => {
        const edge = both([[0, -2.5], [1.2, -2.3], [2.0, -1.5], [2.25, -0.4], [1.95, 0.8], [1.2, 2.0], [0.42, 2.9]]); // prettier-ignore
        // (a belly of staves, light and dark by turns)
        const n = 9,
          bow = (t, y, r) => [Math.cos(t) * r, y, -Math.sin(t) * r * 0.86],
          P = [[0.25, -2.45], [1.25, -2.25], [2.05, -1.4], [2.25, -0.4], [1.95, 0.8], [1.2, 2.0], [0.42, 2.9]]; // prettier-ignore
        for (let i = 0; i < n; i++)
          for (let j = 0; j + 1 < P.length; j++) {
            const a = (i / n) * Math.PI,
              b = ((i + 1) / n) * Math.PI;
            M.quad(bow(a, P[j][1], P[j][0]), bow(b, P[j][1], P[j][0]), bow(b, P[j + 1][1], P[j + 1][0]), bow(a, P[j + 1][1], P[j + 1][0]), i % 2 ? WOOD : mul(WOOD, 0.68), 5, -1); // prettier-ignore
            M.quad(bow(a, P[j + 1][1], P[j + 1][0]), bow(b, P[j + 1][1], P[j + 1][0]), bow(b, P[j][1], P[j][0]), bow(a, P[j][1], P[j][0]), DARK, 0, -1); // prettier-ignore
          }
        plate(M, edge, 0, 0.16, DARK, PALE, { trim: mul(WOOD, 0.8) });
        disc(M, 0, 0.55, 0.2, 0.82, DARK);
        for (let i = 0; i < 6; i++)
          M.box(
            Math.cos((i * TAU) / 6) * 0.42,
            0.45 + Math.sin((i * TAU) / 6) * 0.42,
            0.2,
            0.2,
            0.2,
            0.08,
            BRASS,
            5,
            -1,
          );
        M.box(0, -1.6, 0.28, 1.7, 0.3, 0.34, DARK, 0, -1);
        M.box(0, 2.3, 0.1, 0.86, 4.6, 0.34, DARK, 0, -1);
        for (let i = 0; i < 6; i++) M.box(0, 3.1 + i * 0.62, 0.3, 0.88, 0.1, 0.08, BRASS, 5, -1);
        // (its head goes back, as a lute's does)
        plate(M, [[-0.5, 6.8], [0.5, 6.8], [0.38, 8.0], [-0.38, 8.0]], -0.75, -0.2, DARK, WOOD); // prettier-ignore
        for (let i = 0; i < 3; i++)
          for (const s of [1, -1]) M.box(s * 0.72, 7.0 + i * 0.36, -0.5, 0.42, 0.18, 0.2, BONE, 0, -1);
      }),
      banjo: mesh(M => {
        const L = Array.from({ length: 18 }, (_, i) => [Math.cos((i / 18) * TAU) * 2.05, Math.sin((i / 18) * TAU) * 2.05 - 0.4]), // prettier-ignore
          big = L.map(p => [p[0] * 1.13, (p[1] + 0.4) * 1.13 - 0.4]);
        plate(M, big, -0.75, -0.3, mul(WOOD, 0.75), WOOD, { back: WOOD });
        plate(M, L, -0.3, 0.32, STEEL, BONE, { kind: 0, trim: STEEL });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          M.box(Math.cos(a) * 2.18, Math.sin(a) * 2.18 - 0.52, 0.02, 0.26, 0.26, 0.6, BRASS, 5, -1);
        }
        M.box(0, -1.15, 0.42, 1.0, 0.22, 0.3, WOOD, 0, -1);
        M.box(0, 1.5, 0.1, 0.66, 5.9, 0.36, mul(RED, 0.72), 0, -1);
        M.box(0, 1.5, 0.3, 0.5, 5.9, 0.06, BLACK, 0, -1);
        for (let i = 0; i < 8; i++) M.box(0, 2.0 + i * 0.66, 0.35, 0.5, 0.08, 0.06, STEEL, 5, -1);
        for (const y of [3.2, 4.6]) M.box(0, y, 0.37, 0.2, 0.2, 0.05, BONE, 1, -1);
        plate(M, both([[0, 7.2], [0.42, 7.2], [0.72, 7.9], [0.5, 8.7], [0, 8.95]]), -0.05, 0.3, DARK, mul(RED, 0.8)); // prettier-ignore
        for (const s of [1, -1]) for (const y of [7.6, 8.2]) M.box(s * 0.85, y, 0.1, 0.34, 0.24, 0.24, BONE, 0, -1);
        M.box(0.5, 3.9, 0.1, 0.4, 0.22, 0.22, BONE, 0, -1);
      }),
      fiddle: mesh(M => {
        plate(M, FIDDLE, -0.42, 0.3, mul(WOOD, 0.55), hex(0xc7622c), { trim: hex(0x9a4320), kind: 5, back: hex(0xa8502a) }); // prettier-ignore
        for (const s of [1, -1]) M.box(s * 0.62, -0.9, 0.33, 0.14, 1.1, 0.05, BLACK, 0, -1);
        M.box(0, -0.62, 0.5, 1.1, 0.16, 0.5, BONE, 0, -1);
        M.box(0, -2.4, 0.42, 0.5, 1.4, 0.16, BLACK, 0, -1);
        M.box(0, 0.5, 0.52, 0.48, 4.5, 0.18, BLACK, 0, -1);
        M.box(0, 1.9, 0.2, 0.44, 3.4, 0.44, mul(WOOD, 0.7), 0, -1);
        M.ball(0, 5.75, 0.05, 0.36, 0.5, 0.46, mul(WOOD, 0.8), { seg: 8, rows: 6, num: -1 });
        for (const s of [1, -1]) for (const y of [4.75, 5.15]) M.box(s * 0.48, y, 0.12, 0.5, 0.16, 0.16, BLACK, 0, -1);
        plate(M, [[0.1, -2.9], [1.2, -2.75], [1.2, -1.9], [0.2, -2.1]], 0.3, 0.5, BLACK, BLACK); // prettier-ignore
      }),
      bow: mesh(M => {
        // (from its frog, at 0, to its tip: the hair is on the side of z)
        for (let i = 0; i < 6; i++) M.box(0, i * 1.45, -0.42 + 0.2 * Math.sin((i / 5) * Math.PI), 0.17, 1.5, 0.2, i ? mul(WOOD, 0.62) : BLACK, 0, -1); // prettier-ignore
        M.box(0, 0.2, 0, 0.12, 8.2, 0.12, BONE, 1, -1);
        M.box(0, 0, -0.18, 0.22, 0.7, 0.44, BLACK, 0, -1);
        M.box(0, 8.3, -0.2, 0.2, 0.36, 0.46, BONE, 0, -1);
      }),
      bass: mesh(M => {
        const e = FIDDLE.map(([x, y]) => [x * 1.62, (y + 2.6) * 1.75 + 1.1]);
        plate(M, e, -1.0, 0.75, mul(WOOD, 0.5), hex(0xb5662e), { trim: hex(0x7c3d1c), kind: 5, back: hex(0x8a4824) });
        for (const s of [1, -1]) M.box(s * 1.0, 4.0, 0.8, 0.22, 1.9, 0.06, BLACK, 0, -1);
        M.box(0, 4.6, 1.05, 1.7, 0.26, 0.8, BONE, 0, -1);
        M.box(0, 1.5, 0.95, 0.8, 2.6, 0.24, BLACK, 0, -1);
        M.box(0, 6.4, 1.05, 0.72, 9.0, 0.26, BLACK, 0, -1);
        M.box(0, 9.2, 0.6, 0.72, 6.6, 0.7, mul(WOOD, 0.6), 0, -1);
        M.ball(0, 16.4, 0.4, 0.56, 0.8, 0.7, WOOD, { seg: 8, rows: 6, num: -1 });
        for (const s of [1, -1]) for (const y of [15.0, 15.7]) M.box(s * 0.7, y, 0.5, 0.7, 0.24, 0.3, BRASS, 5, -1);
        M.box(0, 0, 0, 0.24, 1.3, 0.24, STEEL, 5, -1);
      }),
      // (one end of the squeezebox: x looks away from the bellows. And one fold of what is between them, 1 wide)
      end: mesh(M => {
        const L = Array.from({ length: 8 }, (_, i) => [Math.cos(((i + 0.5) / 8) * TAU) * 2.05, Math.sin(((i + 0.5) / 8) * TAU) * 2.05]); // prettier-ignore
        plate(M, L, -0.1, 0.72, BLACK, RED, { trim: BRASS, kind: 5 });
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) M.box(-0.62 + i * 0.62, -0.82 + j * 0.58, 0.8, 0.34, 0.34, 0.2, BONE, 1, -1);
      }),
      fold: mesh(M => {
        const n = 8,
          P = (i, r, z) => [Math.cos(((i + 0.5) / n) * TAU) * r, Math.sin(((i + 0.5) / n) * TAU) * r, z];
        for (let i = 0; i < n; i++) {
          M.quad(P(i, 1.6, -0.5), P(i + 1, 1.6, -0.5), P(i + 1, 1.95, 0), P(i, 1.95, 0), hex(0x7d2430), 0, -1);
          M.quad(P(i, 1.95, 0), P(i + 1, 1.95, 0), P(i + 1, 1.6, 0.5), P(i, 1.6, 0.5), hex(0xe8c89a), 0, -1);
        }
      }),
      gurdy: mesh(M => {
        plate(M, both([[0, -2.9], [1.0, -2.8], [1.75, -2.0], [1.85, -1.0], [1.4, 0], [1.3, 0.8], [1.6, 1.6], [1.4, 2.5], [0.8, 3.0], [0, 3.1]]), -1.0, 0.5, mul(WOOD, 0.62), PALE, { trim: DARK }); // prettier-ignore
        // the box with the keys in it, and the lid over the wheel
        M.box(0, 0.2, 0.75, 1.3, 3.7, 0.6, DARK, 0, -1);
        for (let i = 0; i < 7; i++) M.box(0.8, 0.45 + i * 0.5, 0.75, 0.5, 0.34, 0.34, i % 2 ? BLACK : BONE, 0, -1);
        M.box(0, 3.8, 0.4, 0.9, 1.7, 0.7, DARK, 0, -1);
        for (const s of [1, -1]) for (const y of [4.2, 4.9]) M.box(s * 0.7, y, 0.4, 0.5, 0.24, 0.26, BONE, 0, -1);
        M.box(0, -3.6, -0.2, 0.26, 0.9, 0.26, STEEL, 5, -1);
      }),
      wheel: mesh(M => {
        M.lathe(0, 0, [[1.25, -0.2], [1.25, 0.2]], 14, (j, i) => (Math.floor(i * 14) % 2 ? PALE : WOOD), o); // prettier-ignore
      }),
      whistle: mesh(M => {
        M.lathe(0, 0, [[0.2, 0], [0.34, 0.25], [0.36, 1.0], [0.33, 7.2], [0.42, 7.3], [0.42, 7.6]], 8, (j, i) => (j < 0.35 ? RED : j > 0.8 ? BRASS : hex(0xf2d27c)), { kind: 5, num: -1 }); // prettier-ignore
        M.box(0, 1.1, 0.3, 0.3, 0.3, 0.14, BLACK, 0, -1);
        for (let i = 0; i < 6; i++) M.box(0, 2.5 + i * 0.62 + (i > 2 ? 0.3 : 0), 0.32, 0.22, 0.24, 0.12, BLACK, 0, -1);
      }),
      // (it goes down from his mouth, round at the bottom, and up again before him with its bell)
      horn: mesh(M => {
        const k = { kind: 5, num: -1 };
        M.lathe(0, 0, [[0.34, 0], [0.18, 0.35], [0.2, 1.2], [0.3, 5.2]], 8, BRASS, k); // prettier-ignore
        const at = a => [0, 5.2 + Math.sin(a) * 1.3, 1.3 - Math.cos(a) * 1.3],
          n = 6;
        for (let i = 0; i < n; i++) {
          const a = at((i / n) * Math.PI),
            c = at(((i + 1) / n) * Math.PI),
            w = 0.33 + 0.03 * i,
            v = 0.33 + 0.03 * (i + 1),
            R = (p, t, r) => {
              const y = norm(sub(c, a)),
                z = [0, -y[2], y[1]];
              return add(p, add([Math.cos(t) * r, 0, 0], mul(z, Math.sin(t) * r)));
            };
          for (let j = 0; j < 8; j++) {
            const t = (j / 8) * TAU,
              e = ((j + 1) / 8) * TAU;
            M.quad(R(a, e, w), R(a, t, w), R(c, t, v), R(c, e, v), i % 5 ? BRASS : mul(BRASS, 0.8), 5, -1);
          }
        }
        // (three valves between the two pipes)
        for (let i = 0; i < 3; i++) {
          M.box(0, 2.0 + i * 0.85, 1.15, 0.6, 0.56, 1.7, i % 2 ? mul(BRASS, 1.05) : STEEL, 5, -1);
          M.box(0.42, 2.12 + i * 0.85, 1.1, 0.34, 0.32, 0.36, BONE, 0, -1);
        }
      }),
      bell: mesh(M => {
        const R = [[0.5, 0], [0.62, 1.6], [0.85, 3.0], [1.35, 4.0], [2.3, 4.6]]; // prettier-ignore
        M.lathe(0, 0, R, 14, BRASS, { kind: 5, num: -1, cap: false });
        // (its inside)
        M.lathe(0, 0, [[2.26, 4.56], [1.3, 3.95], [0.8, 3.0]], 14, (j, i) => mul(RED, 0.95 - j * 0.6), { num: -1 }); // prettier-ignore
        hoop(M, 4.52, 2.36, 0.18, BRASS, { seg: 14 });
      }),
      chimes: mesh(M => {
        M.box(0, -0.7, -1.7, 9.4, 0.34, 0.4, DARK, 0, -1);
        M.box(0, -0.7, 1.5, 9.4, 0.34, 0.4, DARK, 0, -1);
        for (const s of [1, -1]) M.box(s * 4.75, -0.8, -0.1, 0.4, 0.6, 3.6, BRASS, 5, -1);
        for (let i = 0; i < BARS; i++) bar(M, i, mul(HUES[(i * 12) / BARS | 0], 0.92), 5); // prettier-ignore
      }),
      lit: Array.from({ length: BARS }, (_, i) => mesh(M => bar(M, i, mix(HUES[(i * 12) / BARS | 0], [1, 1, 1], 0.35), 1))), // prettier-ignore
      drums: mesh(M => {
        for (const [i, d] of DRUMS.entries()) {
          if (d.brass) {
            M.lathe(d.x, d.z, [[0.12, d.y - 3.2], [0.12, d.y]], 6, STEEL, { kind: 5, num: -1 }); // prettier-ignore
            continue;
          }
          const c = [RED, hex(0x2f7f8f), hex(0xe09a34)][i];
          M.lathe(d.x, d.z, [[d.r * 0.86, d.y - d.h], [d.r, d.y - d.h * 0.5], [d.r * 0.98, d.y]], 14, (j, k) => (Math.floor(k * 14) % 2 ? c : mul(c, 0.78)), o); // prettier-ignore
          hoop(M, d.y - 0.34, d.r * 1.07, 0.36, BRASS, { x: d.x, z: d.z, seg: 14 });
          hoop(M, d.y - d.h, d.r * 0.95, 0.3, BRASS, { x: d.x, z: d.z, seg: 14 });
        }
        M.box(0, -1.5, -1.7, 5.6, 0.36, 0.4, STEEL, 5, -1);
      }),
      skin: mesh(M => M.lathe(0, 0, [[1, 0], [0.96, 0.05], [0.02, 0.07]], 14, BONE, o)), // prettier-ignore
      flash: mesh(M => M.lathe(0, 0, [[1, 0], [0.96, 0.05], [0.02, 0.09]], 14, hex(0xfff6d8), { kind: 1, num: -1 })), // prettier-ignore
      cymbal: mesh(M => {
        M.lathe(0, 0, [[1.9, -0.16], [0.6, 0.12], [0.34, 0.42], [0.02, 0.46]], 16, (j, i) => mul(BRASS, j < 0.4 && Math.floor(i * 16) % 2 ? 0.9 : 1), { kind: 5, num: -1 }); // prettier-ignore
        M.lathe(0, 0, [[0.05, -0.1], [1.88, -0.19]], 16, mul(BRASS, 0.7), { num: -1, cap: false }); // prettier-ignore
      }),
    };
    return kit;
  };
  const BARS = 13,
    barX = i => 4.1 - (i * 8.2) / (BARS - 1), // (the low ones on his left)
    bar = (M, i, c, kind) => {
      const l = 3.9 - i * 0.13,
        up = kind === 1 ? 0.03 : 0;
      M.box(barX(i), -0.32 - up, 0, 0.54 + up * 2, 0.34 + up * 2, l + up * 2, c, kind, -1);
    },
    // deep, tom, bright, brass
    DRUMS = [
      { x: -2.5, y: 0, z: 0.5, r: 1.95, h: 3.4 },
      { x: 0.35, y: 0.5, z: 1.9, r: 1.25, h: 2.0 },
      { x: 2.4, y: 0.1, z: 0.1, r: 1.55, h: 1.7 },
      { x: 4.6, y: 2.5, z: 1.7, r: 1.9, brass: true },
    ],
    WHICH = { deep: 0, tom: 1, bright: 2, brass: 3, crash: 3 };

  // ---- whoever plays: where his shoulders are, how long his arms, how far his chest comes forward, and his mouth
  const WHO = new Map();
  const short = (a, belly) => (a.E ? len(sub(a.E, a.S)) + len(sub(a.H, a.E)) : len(sub(a.H, a.S))) < belly - a.S[2];
  const who = name => {
    let g = WHO.get(name);
    if (g) return g;
    const I = b3Limbs(name),
      M = monModel(name),
      R = I.R,
      a = I.arms[1] && I.arms[-1] ? I.arms : null,
      body = a ? Math.max(0, R[a[1].i][1]) : 0,
      p = M.parts[body].p,
      far = (y0, y1, w) => {
        let z = -1e9;
        for (let i = 0; i < p.length; i += 3)
          if (Math.abs(p[i]) < w && p[i + 1] > y0 && p[i + 1] < y1) z = Math.max(z, p[i + 2]);
        return z;
      };
    // (nor can he whose arms don't get as far as before his own belly)
    if (!a || short(a[1], far(-1e9, 1e9, 9))) {
      // (on four feet: it goes along before him, and he sways to it)
      let top = 0;
      for (let i = 1; i < p.length; i += 3) top = Math.max(top, p[i]);
      const u = clamp(top / 24, 0.4, 0.9);
      g = { body, none: true, L: 1e3, u, S: { 1: [2.6 * u, top + 2.4 * u, 0], [-1]: [-2.6 * u, top + 2.4 * u, 0] } };
      g.front = () => Math.max(0, far(-1e9, 1e9, 9)) * 0.55 + (g.mouth ? g.mouth[2] : 0) * 0.45;
    } else {
      const L = a[1].E ? len(sub(a[1].E, a[1].S)) + len(sub(a[1].H, a[1].E)) : len(sub(a[1].H, a[1].S));
      g = { body, L, u: clamp(L / 8.7, 0.45, 1.35), S: { 1: a[1].S, [-1]: a[-1].S } };
      g.front = (y0, y1) => {
        const z = far(y0, y1, 2.4 * g.u);
        return z > -1e8 ? z : far(-1e9, 1e9, 9);
      };
    }
    g.y = g.S[1][1];
    g.at = {};
    g.fit = {};
    // (whether that arm has an elbow: without one it hangs or goes right up, and nothing in between)
    g.bends = !!(a && a[1].E);
    if (I.head >= 0) {
      // (the front of his face, below its middle: a snout, a beak, a mouth)
      const q = M.parts[I.head].p;
      let lo = 1e9,
        hi = -1e9,
        z = -1e9,
        y = 0;
      for (let i = 1; i < q.length; i += 3) ((lo = Math.min(lo, q[i])), (hi = Math.max(hi, q[i])));
      for (let i = 0; i < q.length; i += 3)
        if (Math.abs(q[i]) < 1.3 * g.u && q[i + 1] < lo + (hi - lo) * 0.55 && q[i + 1] > lo + (hi - lo) * 0.08 && q[i + 2] > z) ((z = q[i + 2]), (y = q[i + 1])); // prettier-ignore
      // (where his mouth is painted, if it is: and then the front of him at that height)
      const st = (M.D.st || []).filter(s => !s[8] && s[0] === I.head && Math.abs(s[1]) < 0.3).sort((a, b) => a[2] - b[2])[0]; // prettier-ignore
      if (st && z < R[I.head][4] + 9) {
        y = st[2];
        z = -1e9;
        for (let i = 0; i < q.length; i += 3)
          if (Math.abs(q[i]) < 1.3 && Math.abs(q[i + 1] - y) < 1.2) z = Math.max(z, q[i + 2]);
      }
      g.head = I.head;
      g.mouth = z > -1e8 ? [0, y, z] : [0, lo + (hi - lo) * 0.3, R[I.head][4] + 3];
    } else {
      g.head = body;
      g.mouth = [0, g.y + 2, g.front(0, 1e9)];
    }
    // how large it is goes by all of him, and a little by his arms: whoever has a large head and short arms would have a toy in his hands
    if (!g.none) {
      g.u = clamp(0.36 * (g.L / 8.7) + 0.68 * (g.mouth[1] / 20), 0.55, 1.45);
      g.at = {};
    }
    WHO.set(name, g);
    return g;
  };
  // a frame: its middle, which way is along it, which way it looks, how large
  const frame = (o, Y, Z, s) => {
    const y = norm(Y),
      x = norm(cross(y, Z)),
      z = cross(x, y);
    return new Float32Array([...mul(x, s), 0, ...mul(y, s), 0, ...mul(z, s), 0, ...o, 1]);
  };
  // where the bell of the horn begins, and which way it goes: up again, and a little away from him
  const BELL = frame([0, 5.2, 2.6], [0, -1, 0.3], [0, 0.3, 1], 1);
  // turned about its own y, z or x, before anything else
  const spun = (M, y, z = 0, x = 0) => (y || z || x ? b3.mm(M, b3.trs([0, 0, 0], y, 1, x, z)) : M);
  const limb = w => new Float32Array([w.m[0], w.m[3], w.m[6], 0, w.m[1], w.m[4], w.m[7], 0, w.m[2], w.m[5], w.m[8], 0, ...w.o, 1]); // prettier-ignore
  // Does that arm get there? p: in his own measure, as he stands. An arm that is raised keeps its elbow bent (b3Fold, src/b3dbody.js), so it gets less far than one that hangs
  const gets = (g, s, p) => {
    const d = sub(p, g.S[s]),
      far = len(d),
      el = (Math.asin(clamp(d[1] / (far || 1), -1, 1)) * 360) / TAU;
    if (!g.bends) return el < -10 && far < g.L * 1.06 && far > g.L * 0.8;
    return far < g.L * 0.96 * (1 - 0.14 * ease((el + 48) / 36));
  };
  // How it fits whoever has it, worked out once: how large it is, and where on it his hands get to. Nobody's hand stops in the air beside a neck: it takes hold further down
  const REST = { beat: 0, flair: 0, k: 1, pos: 0 };
  const fitted = (kind, g) => {
    let F = g.fit[kind];
    if (F) return F;
    F = g.fit[kind] = {
      k: { lute: 1.22, banjo: 1.2, fiddle: 1.2, gurdy: 1.3, squeezebox: 1.2 }[kind] || 1,
      top: 0,
      low: 0,
      pluck: 7,
      wide: 1,
      bow: [1.4, 6.4],
    };
    // the first place of those from a on to b that a hand gets to
    const first = (s, a, b, p) => {
      const M = place(kind, g, REST);
      for (let i = 0; i <= 40; i++) if (gets(g, s, b3.at(M, p(a + ((b - a) * i) / 40)))) return a + ((b - a) * i) / 40;
      return b;
    };
    if (g.none) return F;
    if (kind === "lute" || kind === "banjo") {
      F.top = first(1, 6.2, 2.2, y => [0.45, y, 0]);
      F.low = Math.max(F.top - 2.7, 1.8);
    } else if (kind === "fiddle") {
      F.top = first(1, 4.6, 2.0, y => [-0.1, y, -0.5]);
      F.low = Math.max(F.top - 1.5, 1.6);
      const far = first(-1, 6.4, 2.6, d => [d, 0.2, 1.1]);
      F.bow = [Math.min(1.4, far - 2), far];
    } else if (kind === "bass") {
      F.pluck = first(-1, 6.6, 11.2, y => [-0.1, y, 1.6]);
      F.top = first(1, 13.8, F.pluck + 1.6, y => [0.1, y, 0.8]);
      F.low = Math.max(F.top - 3.4, F.pluck + 1.3);
    } else if (kind === "squeezebox" || kind === "gurdy") {
      const ok = () => {
        const M = place(kind, g, REST);
        return [1, -1].every(s => gets(g, s, b3.at(M, kind === "gurdy" ? (s > 0 ? [1.15, 2.2, 1.2] : [0, -4.55, 0.6]) : [-s * (2 + 1.5 * F.wide), 0, -0.85]))); // prettier-ignore
      };
      // (it is opened less far, before it is made any smaller)
      while (!ok() && F.k > 0.9) F.wide > 0.45 ? (F.wide -= 0.05) : (F.k -= 0.04);
    }
    return F;
  };
  // What is blown: from his mouth down to where both his hands get to before his chest. {p: the middle between them, k: how large it has to be for that}
  const blown = (kind, g) => {
    let F = g.fit["blown " + kind];
    if (F) return F;
    const u = g.u,
      z0 = g.front(g.y - 5 * u, g.y + u) + 0.75 * u;
    let best = null;
    for (let y = -0.06; y > -0.85; y -= 0.04)
      for (let z = z0 + (kind === "horn" ? 2.4 : 1.8) * u; z > z0 - 0.4 * u; z -= 0.2 * u) {
        const p = [0, g.y + y * g.L, z],
          // (as high as can be, and well before him)
          v = p[1] * 0.8 + z;
        if ((!best || v > best.v) && gets(g, 1, [0.5 * u, p[1], z]) && gets(g, -1, [-0.5 * u, p[1], z]))
          best = { p, v };
      }
    const p = best ? best.p : [0, g.y - 0.6 * g.L, z0],
      far = len(sub(p, g.mouth)),
      hole = kind === "horn" ? 3.1 : 3.9;
    return (g.fit["blown " + kind] = {
      p,
      far,
      k: clamp(far / hole, 0.85 * u, Math.max(1.35 * u, far / (hole * 1.5))),
    });
  };
  // where it is, in the measure of whoever has it, before he moves at all
  const place = (kind, g, now) => {
    const u = g.u * fitted(kind, g).k,
      f = now.flair,
      h = hump(f),
      // (no lower than his arms go down to it)
      low = (a, b) => g.y - Math.min(a * u, b * g.L),
      y = g.y,
      // (whoever has wide shoulders holds it further in, or the other hand would not come across)
      S = Math.min(g.S[1][0], 0.34 * g.L),
      b = now.beat || 0,
      nod = Math.sin(b * Math.PI) * 0.05;
    const front = (a, c) => {
      const k = kind + a;
      return g.at[k] === undefined ? (g.at[k] = g.front(y + a * u, y + c * u)) : g.at[k];
    };
    if (kind === "lute" || kind === "banjo") {
      const z = front(-8.5, -3) + 1.15 * u,
        up = (kind === "lute" ? 0.42 : 0.3) + nod + 0.55 * h * (kind === "lute" ? 1 : 0.3),
        o = frame([-1.55 * u, low(5.7, 0.6) + h * 0.8 * u, z + 0.4 * h * u], [1, up, 0.06 + 0.12 * h], [0, 0.16, 1], u);
      return kind === "banjo" ? spun(o, ease(f) * TAU) : o;
    }
    if (kind === "fiddle") {
      const z = front(-4, 0);
      return frame(
        [S * 0.42, y - (g.none ? 4.5 : 1.1) * u + h * 0.6 * u, Math.max(z, 0) + 1.0 * u],
        [0.7, 0.1 + nod + 0.35 * h, 0.68],
        [-0.42, 0.86, 0.42],
        u * 0.98,
      );
    }
    if (kind === "bass") {
      const z = front(-9, -3),
        // (it stands on the ground, whatever he does)
        k = clamp((y + 2.6 * u) / 15.2, 0.45, 2.2);
      return spun(frame([S * (g.bends ? 0.9 : 0.35) + 0.8 * u, 0, z + 0.7 * u + 0.9 * k], [-0.06 + nod * 0.5, 1, -0.07], [-0.72, 0, 0.7], k), ease(f) * TAU); // prettier-ignore
    }
    if (kind === "squeezebox") {
      const z = front(-9, -3) + 1.75 * u;
      return frame([Math.sin(f * TAU) * 1.2 * u, low(5.9, 0.62) + 1.9 * h * u, z], [nod * 1.6 + Math.sin(f * TAU) * 0.5, 1, 0.1], [0, 0, 1], u); // prettier-ignore
    }
    if (kind === "gurdy") {
      const z = front(-9, -4) + 1.1 * u;
      return frame([0.75 * u, low(6.3, 0.66) + 0.5 * h * u, z], [1, 0.14 + nod + 0.2 * h, 0.04], [0, 0.42, 0.9], u);
    }
    if (kind === "chimes") {
      const z = front(-10, -5) + 2.5 * u;
      return frame([0, y - 7.1 * u, z], [0, 1, -0.24], [0, 0.24, 1], Math.min(u, 1.1) * 0.94);
    }
    if (kind === "drums") {
      const z = front(-10, -5) + 2.3 * u;
      return frame([0, y - 7.0 * u, z], [0, 1, -0.16], [0, 0.16, 1], Math.min(u, 1.1) * 0.96);
    }
    return null; // (what is blown hangs from his mouth)
  };

  // ---- a part, made ready
  const track = (part, kind, song) => {
    const G = [],
      N = part.notes;
    for (const [t, d, p, v] of N) {
      const g = G.at(-1);
      if (g && t - g.t < 0.03) {
        g.ps.push(p);
        g.p = Math.max(g.p, p);
        g.v = Math.max(g.v, v);
        g.d = Math.max(g.d, d);
      } else G.push({ t, d, p, v, ps: [p] });
    }
    const lo = Math.min(...N.map(n => n[2])),
      hi = Math.max(...N.map(n => n[2])),
      up = p => (hi > lo ? (p - lo) / (hi - lo) : 0.5);
    // the bow: from where the last note left it, the other way
    let at = -0.7,
      way = 1,
      hand = 1;
    const row = [...new Set(N.map(n => n[2]))].sort((a, b) => a - b),
      slot = p => (row.length <= BARS ? Math.round(row.indexOf(p) * ((BARS - 1) / Math.max(1, row.length - 1))) : Math.round(up(p) * (BARS - 1))), // prettier-ignore
      hits = { 1: [], [-1]: [] };
    G.forEach((g, i) => {
      g.u = up(g.p);
      const gap = (i + 1 < G.length ? G[i + 1].t : song.secs) - g.t;
      const room = way > 0 ? 1 - at : 1 + at,
        want = clamp(0.3 + g.d * 1.5, 0.35, 1.9);
      if (room < want * 0.6) way = -way;
      g.a = at;
      at = clamp(at + way * want, -1, 1);
      g.b = at;
      way = -way;
      g.gap = gap;
      // which hand strikes, and what
      const S = [];
      if (kind === "drums") for (const p of g.ps) S.push([WHICH[BAND.skin(p)], p]);
      else for (const p of g.ps) S.push([slot(p), p]);
      S.sort((a, b) => (kind === "drums" ? a[0] - b[0] : b[0] - a[0]));
      g.hits = S;
      const put = (s, q) => hits[s].push({ t: g.t, q, v: g.v });
      if (S.length > 1 && S[0][0] !== S.at(-1)[0]) {
        put(-1, kind === "drums" ? S[0][0] : S[0][0]);
        put(1, S.at(-1)[0]);
        hand = 1;
      } else {
        const x = kind === "drums" ? [-1, 0, 1, 1][S[0][0]] : -(S[0][0] / (BARS - 1)) * 2 + 1;
        // (by turns, but nobody crosses his arms for a note that is right under the other one)
        const s = x > 0.62 ? 1 : x < -0.62 ? -1 : -hand;
        put(s, S[0][0]);
        hand = s;
      }
    });
    return { kind, G, lo, hi, hits, secs: song.secs, i: 0 };
  };
  // the note that sounds, and the next. i is where we were last time
  const find = (L, t, i) => {
    if (i >= L.length || (L[i] && L[i].t > t)) i = 0;
    while (i + 1 < L.length && L[i + 1].t <= t) i++;
    return i;
  };
  const SIL = { t: -9, d: 0, p: 60, v: 0.5, u: 0.5, a: 0, b: 0, hits: [], ps: [] };
  const at = (tr, pos) => {
    const G = tr.G,
      i = (tr.i = find(G, pos, tr.i)),
      g = G.length && G[i].t <= pos ? G[i] : SIL,
      n = G.length ? (g === SIL ? G[0] : G[i + 1] || null) : null;
    return { i, g, n, age: pos - g.t, gap: n ? n.t - g.t : 99, left: n ? n.t - pos : 99, on: pos - g.t < g.d };
  };
  // a stroke: 0 when a note sounds, out to one side and back in time for the next, which goes the other way
  const swing = q => {
    const { age, left, gap } = q;
    let w = gap < 0.5 ? age / gap : age < 0.22 ? (0.5 * age) / 0.22 : left < 0.24 ? 1 - (0.5 * left) / 0.24 : 0.5;
    w = clamp(w);
    return (q.i % 2 ? -1 : 1) * Math.sin(w * Math.PI) * (0.55 + 0.45 * q.g.v);
  };
  // where the left hand is along a neck, 0 to 1: on its way to the next note just before it
  const reach = q => (q.n ? q.g.u + (q.n.u - q.g.u) * ease(1 - q.left / Math.min(0.13, q.gap * 0.6)) : q.g.u);
  // a hand with a stick: [where (as numbers of `spot`), how high it is over it 0-1, how long ago it struck]
  const stick = (tr, s, pos) => {
    const L = tr.hits[s];
    if (!L.length) return null;
    const k = s > 0 ? "h" : "l",
      i = (tr[k] = find(L, pos, tr[k] || 0)),
      a = L[i].t <= pos ? L[i] : null,
      b = a ? L[i + 1] : L[0],
      age = a ? pos - a.t : 9,
      left = b ? b.t - pos : 9,
      gap = a && b ? b.t - a.t : 9,
      from = a || b,
      to = b || a,
      // (it goes over when it is needed, not before)
      move = b ? ease(1 - left / clamp(gap * 0.75, 0.08, 0.45)) : 0,
      high = clamp(gap * 1.6, 0.25, 1),
      up = Math.min(ease(age / (0.16 * high + 0.05)), left < 0.13 ? clamp(left / 0.13) ** 0.7 : 1);
    return { from: from.q, to: to.q, move, up: up * high * (0.6 + 0.4 * (b ? b.v : 0.5)), age, v: a ? a.v : 0 };
  };

  // ---- hands to it. Everything is said in the instrument's own measure, and goes with it from there
  const held = (b, s, M, p, k = 1) => GRIP.hold(b, s, { own: b3.at(M, p), bow: 0, plays: true }, 0.25, k, true);
  const matrix = (b, kind, g, now) => {
    const P = place(kind, g, now),
      w = b.pose_ && b.pose_[g.body];
    // (the bass stands by itself: only its neck leans with him)
    return P && w && kind !== "bass" ? b3.mm(limb(w), P) : P;
  };
  const mouth = (b, g) => {
    const w = b.pose_ && b.pose_[g.head];
    return w ? b3.at(limb(w), g.mouth) : g.mouth;
  };
  const hold = (b, kind, tr, now) => {
    const g = who(b.name);
    if (g.none) return;
    const q = at(tr, now.pos),
      M = matrix(b, kind, g, now),
      f = now.flair,
      h = hump(f),
      k = now.k,
      u = g.u,
      F = fitted(kind, g),
      // (the higher the note the further down the neck)
      up = F.top - (F.top - F.low) * reach(q),
      shake = q.on && q.age > 0.25 ? Math.sin(now.pos * 34) * 0.07 : 0;
    const L = p => held(b, 1, M, p, k),
      R = p => held(b, -1, M, p, k);
    if (kind === "lute" || kind === "banjo") {
      const s = swing(q),
        // (the trick: one great wheel of the arm, and all of the strings)
        a = -Math.PI / 2 + f * TAU;
      L([0.45, up + shake, -0.05 + (q.age < 0.05 ? 0 : 0.12)]);
      if (kind === "banjo" && f > 0.04 && f < 0.96) R([2.6 - 3.2 * h, 0.6, 2.6 * h + 0.8]);
      else if (h > 0) R([mix([s * 1.25], [Math.sin(a) * 3.2], Math.min(1, h * 2))[0], 0.4 - h * 1.4, 0.95 + 2.1 * h]);
      else R([s * (kind === "banjo" ? 0.75 : 1.25), kind === "banjo" ? -0.2 : 0.35, 0.95 + 0.35 * Math.abs(s)]);
    } else if (kind === "fiddle") {
      L([-0.1, up + shake, -0.55]);
      const D = bowed(q, f, F.bow);
      R(D.frog);
    } else if (kind === "bass") {
      const s = swing(q);
      if (f > 0.03 && f < 0.97) {
        // (let go of, it goes round by itself: his hands are up, and there again when it is)
        const o = place(kind, g, Object.assign({}, now, { flair: 0 }));
        held(b, 1, o, [1.6 * h, F.top - 0.8, 1.2], k);
        held(b, -1, o, [-0.8 - 0.8 * h, F.pluck + 1.6 * h, 2.2], k);
      } else {
        L([0.1, up + shake, 0.75]);
        R([0.5 * s - 0.1, F.pluck + 0.3 * s, 1.5 + 0.5 * Math.abs(s)]);
      }
    } else if (kind === "squeezebox") {
      const o = open(g, now, q);
      for (const s of [1, -1]) {
        const e = ends(o, s, now);
        held(b, s, M, add(add(e.at, mul(e.out, 0.62)), GRIPS), k);
      }
    } else if (kind === "gurdy") {
      const a = crank(now);
      L([1.15, 0.7 + 3.0 * (1 - reach(q)) + shake, 1.2 - (q.age < 0.07 ? 0.25 : 0)]);
      R([Math.cos(a) * 1.15, -4.55, -0.2 + Math.sin(a) * 1.15]);
    } else if (kind === "chimes" || kind === "drums") {
      for (const s of [1, -1]) {
        const c = club(kind, tr, s, now, q);
        held(b, s, M, c.hand, k);
      }
    } else {
      // what is blown: both hands on it, below his mouth; and the pipe then goes from the one to the other
      const m = mouth(b, g),
        horn = kind === "horn",
        B = blown(kind, g),
        w = b.pose_ && b.pose_[g.body],
        // (it goes up with a long note, sways with him, and the horn is thrown up in the trick)
        lift = (q.on ? 0.25 + 0.35 * q.g.u * q.g.v : 0) + h * (horn ? 1.3 : 0),
        P = add(w ? b3.at(limb(w), B.p) : B.p, [
          0.35 * u * Math.sin((now.beat || 0) * Math.PI),
          lift * u * 0.8,
          lift * u * 0.4,
        ]),
        d = norm(sub(P, m));
      if (!horn && f > 0.06 && f < 0.94) {
        // (thrown round the fingers of one hand)
        GRIP.hold(
          b,
          -1,
          { own: [-3.4 * u, g.y - 1.6 * u, g.front(0, 1e9) * 0.5 + 4.6 * u], bow: 0, plays: true },
          0.25,
          k,
          true,
        );
        GRIP.hold(b, 1, { own: [4.0 * u, g.y - 4.4 * u, 2.6 * u], bow: 0, plays: true }, 0.25, k, true);
        return;
      }
      const tap = q.age < 0.06 ? 0.14 : 0;
      for (const s of [1, -1]) {
        // (the left hand above the right one, a finger at a time)
        GRIP.hold(
          b,
          s,
          {
            own: add(add(P, mul(d, -s * 0.75 * B.k)), [s * (horn ? 0.62 : 0.4) * u, 0, (0.1 + tap) * u]),
            bow: 0,
            plays: true,
          },
          0.25,
          k,
          true,
        );
      }
    }
  };
  // the bow: where it touches, and where his hand is on the line it goes along
  const bowed = (q, f, far) => {
    const g = q.g,
      t = g.gap ? clamp(q.age / Math.min(g.gap, Math.max(g.d, 0.12))) : 1,
      e = g.a + (g.b - g.a) * (t < 1 ? t * 0.85 + 0.15 * ease(t) : 1),
      // (off the strings where nothing sounds, and round over his head in the trick)
      lift = q.age > g.d + 0.12 && q.left > 0.12 ? 0.8 : 0,
      h = hump(f),
      roll = (g.u - 0.5) * 0.5,
      d = far[0] + ((far[1] - far[0]) * (e + 1)) / 2;
    return { on: [0, 0.45, 0.78], frog: [d * (1 - 0.35 * h), 0.2 - 0.6 * h, 0.95 + roll * d * 0.35 + lift + 2.8 * h], lift: lift + h, twirl: ease(f) * TAU * 2 }; // prettier-ignore
  };
  // how far the bellows are open: out over a bar and in over the next, with a push on every note
  const open = (g, now, q) => {
    const b = (now.beat || 0) / 4,
      w = b - Math.floor(b),
      tri = w < 0.5 ? w * 2 : 2 - w * 2,
      push = q.age < 0.16 ? (1 - q.age / 0.16) * 0.28 * q.g.v * (w < 0.5 ? 1 : -1) : 0;
    return 1.35 + (1.75 * ease(tri) + push + hump(now.flair) * 1.2) * fitted("squeezebox", g).wide;
  };
  // (by the strap, at the back of it, which is where his arms come from)
  const GRIPS = [0, 0, -0.95];
  const ends = (o, s, now) => {
    const a = clamp((o - 1.2) * 0.17) * (1 + hump(now.flair) * 0.5);
    return { at: [-s * o * Math.cos(a * 0.6), -Math.sin(a) * 0.9 * (o - 1.3), 0.1], out: [-s * Math.cos(a), -Math.sin(a), 0.12] }; // prettier-ignore
  };
  const crank = now => {
    const b = now.beat || 0;
    return -((b + 0.1 * Math.sin(b * TAU)) * Math.PI + ease(now.flair) * TAU * 3);
  };
  const spot = (kind, i) => (kind === "drums" ? [DRUMS[i].x, DRUMS[i].y + 0.1, DRUMS[i].z] : [barX(i), 0.1, 0]);
  // a mallet or a stick: its tip, and the hand that has it
  const club = (kind, tr, s, now, q) => {
    const c = stick(tr, s, now.pos),
      f = now.flair,
      drum = kind === "drums",
      long = drum ? 3.7 : 3.3;
    let tip, up, age = 9; // prettier-ignore
    if (!c) {
      tip = drum ? [s * 2.4, 0, 0.4] : [s * 2.2, 0, 0];
      up = 0.7;
    } else {
      tip = mix(spot(kind, c.from), spot(kind, c.to), c.move);
      up = c.up;
      age = c.age;
    }
    if (f > 0 && !drum) {
      // (all the way down the bars and up again)
      const w = (f * 2 + (s > 0 ? 0.08 : 0)) % 2,
        x = w < 1 ? w : 2 - w;
      tip = mix(tip, [4.1 - 8.2 * clamp(x), 0.1, 0.5 * s], Math.min(1, hump(f) * 5));
      up *= 1 - Math.min(1, hump(f) * 5);
    }
    if (f > 0 && drum && s > 0) up = Math.max(up, hump(f) * 1.2);
    const y = up * (drum ? 2.7 : 2.0);
    tip = [tip[0], tip[1] + y, tip[2]];
    // (the wrist leads: the hand rises first, and the tip is still on its way)
    const hand = [tip[0] * 0.82 + s * 0.55 - 0, tip[1] + 0.35 + y * 0.12, tip[2] - long + y * 0.12];
    return { tip, hand, age, v: c ? c.v : 0, long };
  };

  // ---- and what is seen of it. push(mesh, matrix); hands: where they are now, in the world, left and right
  const rod = (a, c, w, d = w) => {
    const y = sub(c, a),
      n = norm(y),
      x = norm(cross(n, Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])),
      z = cross(x, n);
    return new Float32Array([...mul(x, w), 0, ...y, 0, ...mul(z, d), 0, ...a, 1]);
  };
  const blob = (p, r) => b3.trs(p, 0, r);
  const draw = (b, m, kind, tr, now, push, out, near) => {
    const K = things(),
      g = who(b.name),
      q = at(tr, now.pos),
      L = m.pose.L;
    b.pose_ = L;
    const h = [H.hands(m, 0), H.hands(m, 1)],
      k = (m.k || Math.hypot(m.M[4], m.M[5], m.M[6])) * g.u, // (how large one of the instrument's own measures is in the world)
      f = now.flair,
      hot = q.on ? 1 : clamp(1 - (q.age - q.g.d) * 5),
      flash = clamp(1 - q.age * 5) * q.g.v;
    let P = place(kind, g, now);
    if (P) {
      if (kind !== "bass") P = b3.mm(limb(L[g.body]), P);
      P = b3.mm(m.M, P);
      // (it comes out of nowhere, and grows)
      if (now.k < 1) P = b3.mm(P, b3.trs([0, 0, 0], 0, Math.max(0.05, ease(now.k) + 0.25 * hump(now.k))));
    }
    const w = p => b3.at(P, p),
      strap = (a, c) => near && !g.none && push(K.strap, rod(w(a), c, 0.5 * k, 0.18 * k)),
      shoulder = s => b3.at(m.M, b3.at(limb(L[g.body]), add(g.S[s], [-s * 0.8 * g.u, 1.0 * g.u, 0.3 * g.u])));
    // strings: each from here to there, and those that sound swing
    const strings = (n, y0, y1, z, gap, wide = 0.09) => {
      if (!near) return;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * gap,
          mine = q.g.ps.length > 2 || Math.floor(q.g.u * (n - 0.01)) === i,
          a = mine ? Math.sin(now.pos * 95 + i * 2) * 0.17 * Math.exp(-q.age * 5) * q.g.v : 0,
          mid = [x + a, (y0 + y1) / 2, z];
        const lit = mine && q.age < 0.3 ? K.string : K.wire;
        push(lit, rod(w([x, y0, z]), w(mid), wide * k));
        push(lit, rod(w(mid), w([x, y1, z]), wide * k));
      }
    };
    let tip = null; // (where its notes come from)
    if (kind === "lute") {
      push(K.lute, P);
      strings(4, -1.5, 6.9, 0.46, 0.2);
      strap([0.1, -2.3, -0.4], shoulder(-1));
      tip = w([0, 0.6, 1.2]);
    } else if (kind === "banjo") {
      push(K.banjo, P);
      strings(4, -1.05, 7.4, 0.58, 0.16);
      if (flash > 0.25) push(K.flash, b3.mm(P, b3.mm(b3.trs([0, -0.4, 0.33], 0, 1, Math.PI / 2), b3.trs([0, 0, 0], 0, [1.7, 0.4, 1.7])))); // prettier-ignore
      strap([0.1, -2.2, -0.4], shoulder(-1));
      tip = w([0, 0, 1.2]);
    } else if (kind === "fiddle") {
      push(K.fiddle, P);
      strings(3, -0.6, 4.7, 0.76, 0.2, 0.07);
      const D = bowed(q, f, fitted(kind, g).bow),
        frog = g.none ? w(D.frog) : h[1],
        on = w(D.on);
      if (f > 0.03 && f < 0.97) {
        const a = D.twirl,
          x = norm(sub(w([1, 0, 0]), w([0, 0, 0]))),
          z = norm(sub(w([0, 0, 1]), w([0, 0, 0]))),
          v = add(mul(x, -Math.cos(a)), mul(z, Math.sin(a)));
        push(K.bow, frame(sub(frog, mul(v, k * 1.2)), v, cross(v, sub(w([0, 1, 0]), w([0, 0, 0]))), k));
        for (let i = 0; i < 2; i++)
          out.dot(add(frog, mul(v, k * (5 + i * 2))), 1.2 * k, hue(q.g.p + i * 4), 0.8, { s: 2, add: 1 });
      } else {
        const v = norm(sub(add(on, mul(norm(sub(w([0, 0, 1]), w([0, 0, 0]))), D.lift * k)), frog));
        push(K.bow, frame(sub(frog, mul(v, 0.5 * k)), v, mul(sub(w([0, 0, 1]), w([0, 0, 0])), -1), k));
      }
      // (rosin)
      if (near && q.on && q.age < 0.5) out.dot(add(on, [0, 0.2 * k + q.age * k, 0]), (0.5 + q.age) * k, [1, 0.97, 0.88], 0.35 * (1 - q.age * 2), { s: 4 }); // prettier-ignore
      tip = on;
    } else if (kind === "bass") {
      push(K.bass, P);
      strings(3, 4.8, 15.2, 1.26, 0.22, 0.12);
      tip = w([0, 6.5, 1.8]);
    } else if (kind === "squeezebox") {
      const o = open(g, now, q),
        E = [1, -1].map(s => ends(o, s, now)),
        n = 9;
      for (const e of E) push(K.end, b3.mm(P, frame(e.at, [0, 1, 0], e.out, 1)));
      // the folds, along a bow from the one end to the other
      const a = E[0].at,
        c = E[1].at,
        rise = -0.9 * a[1] + 0.05;
      const pt = t => [a[0] + (c[0] - a[0]) * t, a[1] + rise * 4 * t * (1 - t) * 0.6, 0.1];
      for (let i = 0; i < n; i++) {
        const p0 = pt(i / n),
          p1 = pt((i + 1) / n),
          v = sub(p1, p0),
          l = len(v),
          F = frame(mix(p0, p1, 0.5), [0, 1, 0], v, 1);
        for (let j = 8; j < 11; j++) F[j] *= l;
        push(K.fold, b3.mm(P, F));
      }
      if (near && !g.none)
        for (const s of [1, -1])
          push(K.strap, rod(w(add(ends(o, s, now).at, [0, 1.5, 0.1])), shoulder(s), 0.45 * k, 0.16 * k));
      tip = w([0, 1.8, 0.8]);
    } else if (kind === "gurdy") {
      push(K.gurdy, P);
      const a = crank(now);
      // the wheel turns about the neck; and the crank with its knob
      push(K.wheel, b3.mm(P, b3.trs([0, -1.2, 0.05], a, 1)));
      const c = [Math.cos(a) * 1.15, -4.4, -0.2 + Math.sin(a) * 1.15];
      push(K.wire, rod(w([0, -4.25, -0.2]), w(c), 0.3 * k));
      push(K.stick, rod(w(c), w([c[0], -5.5, c[2]]), 0.42 * k));
      strings(2, -2.2, 4.9, 1.12, 0.3, 0.1);
      strap([0, 2.6, -0.6], shoulder(1));
      if (q.on || f > 0)
        for (let i = 0; i < (f > 0 ? 5 : near ? 2 : 0); i++) {
          const t = (now.pos * 2.3 + i * 0.37) % 1,
            e = now.pos * 9 + i * 2.1;
          out.dot(w([Math.cos(e) * (0.8 + t * 2), -1.2 + Math.sin(e) * t, 1.1 + t * (1.6 + 2 * f)]), 0.42 * k * (1 - t), [1, 0.85, 0.45], 0.9 * (1 - t), { s: 2, add: 1 }); // prettier-ignore
        }
      tip = w([0, -1.2, 1.4]);
    } else if (kind === "chimes") {
      push(K.chimes, P);
      for (const s of [1, -1]) strap([s * 4.7, -0.4, -1.6], shoulder(s));
      // (the bars that sound shine, and what is struck gives a little)
      const seen = new Set();
      for (let i = q.i; i >= 0 && i > q.i - 4; i--) {
        const n = tr.G[i],
          a = now.pos - n.t;
        if (a < 0 || a > 0.5) continue;
        for (const [j, p] of n.hits) {
          if (seen.has(j)) continue;
          seen.add(j);
          push(K.lit[j], b3.mm(P, b3.trs([0, 0.02 - 0.16 * Math.exp(-a * 14), 0])));
          out.dot(w([barX(j), 0.6 + a * 3.5, 0]), (1.2 + a) * k, HUES[((j * 12) / BARS) | 0], 0.8 * (1 - a * 2), { s: 0, add: 1 }); // prettier-ignore
          tip = tip || w([barX(j), 0.8, 0]);
        }
      }
      if (f > 0.02 && f < 0.98) {
        const x = f < 0.5 ? f * 2 : 2 - f * 2;
        for (let j = 0; j < 3; j++) {
          const i = clamp(Math.round((x + (f < 0.5 ? -1 : 1) * j * 0.07) * (BARS - 1)), 0, BARS - 1);
          if (!seen.has(i)) push(K.lit[i], P);
          out.dot(w([barX(i), 0.8 + j * 0.9, 0]), (1.6 - j * 0.3) * k, HUES[((i * 12) / BARS) | 0], 0.9, { s: 2, add: 1 }); // prettier-ignore
        }
      }
      for (const [n, s] of [1, -1].entries()) {
        const c = club(kind, tr, s, now, q),
          t = w(c.tip);
        push(K.stick, rod(g.none ? w(c.hand) : h[n], t, 0.2 * k));
        push(n ? K.knob : K.felt, blob(t, 0.46 * k));
      }
      tip = tip || w([0, 1, 0]);
    } else if (kind === "drums") {
      push(K.drums, P);
      for (const s of [1, -1]) strap([s * 1.6, -0.6, -1.4], shoulder(s));
      const age = [9, 9, 9, 9],
        loud = [0, 0, 0, 0];
      for (let i = q.i; i >= 0 && i > q.i - 8; i--) for (const [j] of tr.G[i].hits) if (tr.G[i].t <= now.pos && age[j] === 9) ((age[j] = now.pos - tr.G[i].t), (loud[j] = tr.G[i].v)); // prettier-ignore
      DRUMS.forEach((d, i) => {
        const a = age[i],
          z = Math.exp(-a * 9) * loud[i];
        if (d.brass) {
          const t = now.pos * 17;
          push(
            K.cymbal,
            b3.mm(P, b3.trs([d.x, d.y, d.z], 0, 1, 0.42 * z * Math.sin(t), 0.12 + 0.42 * z * Math.cos(t))),
          );
        } else {
          push(a < 0.09 ? K.flash : K.skin, b3.mm(P, b3.trs([d.x, d.y + 0.02 - 0.3 * z * Math.cos(a * 60), d.z], 0, [d.r * 0.99, 1, d.r * 0.99]))); // prettier-ignore
        }
        if (a < 0.28) {
          // (what is on the skin jumps)
          out.dot(w([d.x, d.y + 0.4, d.z]), (d.r * 0.9 + a * 6) * k, [HUES[0], HUES[7], HUES[3], HUES[4]][i], 0.75 * (1 - a / 0.28) * loud[i], { s: 6, add: 0.8 }); // prettier-ignore
          tip = tip || w([d.x, d.y + 1, d.z]);
        }
      });
      for (const [n, s] of [1, -1].entries()) {
        const c = club(kind, tr, s, now, q);
        if (s > 0 && f > 0.04 && f < 0.96) {
          // (thrown up, over and over, and caught)
          const y = 4 * f * (1 - f) * 8.5,
            a = f * TAU * 3,
            o = add(h[0], [0, (y + 0.5) * k, 0]),
            v = mul(norm(sub(w([Math.sin(a), Math.cos(a), 0]), w([0, 0, 0]))), 1.9 * k);
          push(K.stick, rod(sub(o, v), add(o, v), 0.26 * k));
          out.dot(o, 2.2 * k, [1, 0.95, 0.7], 0.8, { s: 2, add: 1, r: a });
          continue;
        }
        const t = w(c.tip),
          at = g.none ? w(c.hand) : h[n],
          v = norm(sub(t, at));
        push(K.stick, rod(sub(at, mul(v, 0.8 * k)), t, 0.24 * k));
        push(K.felt, blob(t, 0.26 * k));
      }
      tip = tip || w([0, 1, 0]);
    } else {
      // blown: out of his mouth and by way of his hands
      const horn = kind === "horn",
        m0 = b3.at(m.M, b3.at(limb(L[g.head]), g.mouth)),
        mid = mix(h[0], h[1], 0.5),
        size = (k / g.u) * (g.none ? g.u : blown(kind, g).k) * ease(now.k);
      let v = norm(sub(mid, m0));
      if (g.none) v = norm(sub(b3.at(m.M, [0, g.mouth[1] - (horn ? 2 : 7), g.mouth[2] + 9]), m0));
      const back = norm(sub(b3.at(m.M, [0, 1, 0]), b3.at(m.M, [0, 0, 0])));
      let F = frame(add(m0, mul(v, 0.1 * k)), v, back, size);
      // (its bell a little to one side: he is to be seen)
      if (horn) F = spun(F, 0.75);
      if (!horn && f > 0.06 && f < 0.94) {
        const a = ease((f - 0.06) / 0.88) * TAU * 3 + Math.PI,
          x = norm(sub(b3.at(m.M, [1, 0, 0]), b3.at(m.M, [0, 0, 0]))),
          e = add(mul(x, Math.sin(a)), mul(back, -Math.cos(a)));
        F = frame(sub(h[1], mul(e, 3.6 * k)), e, cross(x, back), size);
        out.dot(add(h[1], mul(e, 3.4 * k)), 1.6 * k, hue(q.g.p), 0.9, { s: 2, add: 1 });
        out.dot(sub(h[1], mul(e, 3.4 * k)), 1.6 * k, hue(q.g.p + 5), 0.9, { s: 2, add: 1 });
      }
      if (horn) {
        push(K.horn, F);
        // the bell: wide with every note, and it trembles as long as it sounds
        const s =
          1 + 0.26 * Math.exp(-q.age * 11) * q.g.v + (q.on ? 0.035 * Math.sin(now.pos * 60) : 0) + 0.3 * hump(f);
        const B = b3.mm(F, BELL);
        push(K.bell, b3.mm(B, b3.trs([0, 0, 0], 0, [s, 1 + (s - 1) * 0.5, s])));
        tip = b3.at(B, [0, 5.0, 0]);
        const a = q.age;
        if (a < 0.34) out.dot(b3.at(B, [0, 4.8 + a * 9, 0]), (1.4 + a * 7) * k, mix(hue(q.g.p), [1, 1, 1], 0.4), 0.7 * (1 - a / 0.34) * q.g.v, { s: 6, add: 0.7 }); // prettier-ignore
      } else {
        push(K.whistle, F);
        tip = b3.at(F, [0, 7.8, 0]);
        if (near && q.on) out.dot(b3.at(F, [0, 1.3, 0.8 + ((now.pos * 3) % 1) * 1.6]), 0.5 * k, [1, 1, 1], 0.45 * (1 - ((now.pos * 3) % 1)), { s: 4 }); // prettier-ignore
      }
    }
    return { tip, k, hot, flash, q };
  };
  // ---- small, for the page: the same models, drawn here corner by corner into a few dots
  const SMALL = new Map();
  const parts = kind => {
    const K = things(),
      I = b3.trs([0, 0, 0]),
      at = (x, y, z, ...q) => b3.trs([x, y, z], ...q);
    if (kind === "fiddle") return [[K.fiddle, I], [K.bow, frame([3.3, -3.6, 0.6], [-0.32, 1, 0], [1, 0, 0.4], 1)]]; // prettier-ignore
    if (kind === "gurdy") return [[K.gurdy, I], [K.wheel, at(0, -1.2, 0.05)], [K.wire, rod([0, -4.2, -0.2], [1.4, -4.3, 0.3], 0.34)], [K.stick, rod([1.4, -4.3, 0.3], [1.4, -5.6, 0.3], 0.5)]]; // prettier-ignore
    if (kind === "horn")
      return [
        [K.horn, I],
        [K.bell, BELL],
      ];
    if (kind === "chimes") return [[K.chimes, I], [K.stick, rod([3.4, 3.4, 2], [1.6, 0.4, 0.2], 0.3)], [K.knob, at(1.6, 0.4, 0.2, 0, 0.62)], [K.stick, rod([-1.2, 4, 2], [-2, 0.4, 0.2], 0.3)], [K.felt, at(-2, 0.4, 0.2, 0, 0.62)]]; // prettier-ignore
    if (kind === "drums") return [[K.drums, I], ...DRUMS.map(d => (d.brass ? [K.cymbal, at(d.x, d.y, d.z, 0, 1, 0.2, 0.1)] : [K.skin, at(d.x, d.y + 0.03, d.z, 0, [d.r, 1, d.r])]))]; // prettier-ignore
    if (kind === "squeezebox") {
      const F = Array.from({ length: 8 }, (_, i) => {
        const a = (i - 3.5) * 0.13;
        return [K.fold, frame([Math.sin(a) * 5.4, Math.cos(a) * 5.4 - 5.4, 0], [Math.sin(a), Math.cos(a), 0], [Math.cos(a), -Math.sin(a), 0], 1)]; // prettier-ignore
      });
      const e = s => [K.end, frame([s * 2.95, -0.75, 0], [s * 0.54, 0.84, 0], [s * 0.84, -0.54, 0], 1)];
      return [...F, e(1), e(-1)];
    }
    return [[K[kind], I]];
  };
  const icon = kind => {
    const c = document.createElement("canvas"),
      N = (c.width = c.height = 48);
    c.className = "tool";
    c.setAttribute("aria-hidden", "true");
    const g = c.getContext("2d");
    if (!SMALL.has(kind)) {
      const flat = /^(chimes|drums)$/.test(kind),
        V = flat ? b3.trs([0, 0, 0], 0.3, 1, 0.75) : b3.trs([0, 0, 0], kind === "squeezebox" ? 0.35 : -0.5, 1, 0.12, kind === "squeezebox" ? 0 : -0.7), // prettier-ignore
        P = [];
      for (const [m, M] of parts(kind)) {
        const v = RAW.get(m),
          Q = b3.mm(V, M);
        for (let i = 0; i < v.length; i += 33) {
          const L = [0, 11, 22].map(k => b3.at(Q, [v[i + k], v[i + k + 1], v[i + k + 2]])),
            n = norm(cross(sub(L[1], L[0]), sub(L[2], L[0])));
          P.push([L, [0, 1, 2].map(k => v[i + 6 + k] * (v[i + 9] === 1 ? 1 : 0.62 + 0.42 * Math.abs(n[2] * 0.7 + n[1] * 0.5 - n[0] * 0.3)))]); // prettier-ignore
        }
      }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; // prettier-ignore
      for (const [L] of P) for (const p of L) ((x0 = Math.min(x0, p[0])), (x1 = Math.max(x1, p[0])), (y0 = Math.min(y0, p[1])), (y1 = Math.max(y1, p[1]))); // prettier-ignore
      const k = (N - 6) / Math.max(x1 - x0, y1 - y0),
        im = g.createImageData(N, N),
        Z = new Float32Array(N * N).fill(-1e9),
        X = p => N / 2 + (p[0] - (x0 + x1) / 2) * k,
        Y = p => N / 2 - (p[1] - (y0 + y1) / 2) * k;
      for (const [L, col] of P) {
        const [a, b, q] = L.map(p => [X(p), Y(p), p[2]]),
          D = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
        if (Math.abs(D) < 1e-6) continue;
        for (
          let y = Math.max(0, Math.floor(Math.min(a[1], b[1], q[1])));
          y <= Math.min(N - 1, Math.max(a[1], b[1], q[1]));
          y++
        )
          // prettier-ignore
          for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], q[0]))); x <= Math.min(N - 1, Math.max(a[0], b[0], q[0])); x++) { // prettier-ignore
            const u = ((x + 0.5 - a[0]) * (q[1] - a[1]) - (y + 0.5 - a[1]) * (q[0] - a[0])) / D,
              w = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0])) / D;
            if (u < -0.02 || w < -0.02 || u + w > 1.02) continue;
            const z = a[2] + (b[2] - a[2]) * u + (q[2] - a[2]) * w,
              i = y * N + x;
            if (z <= Z[i]) continue;
            Z[i] = z;
            im.data.set([...col.map(v => clamp(v) * 255), 255], i * 4);
          }
      }
      // (a line all round it, as everything small here has)
      const on = (x, y) => x >= 0 && y >= 0 && x < N && y < N && Z[y * N + x] > -1e8;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++)
          if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) im.data.set([58, 40, 44, 255], (y * N + x) * 4); // prettier-ignore
      SMALL.set(kind, im);
    }
    g.putImageData(SMALL.get(kind), 0, 0);
    return c;
  };
  return {
    KINDS,
    NAME: Object.fromEntries(KINDS.map(k => [k.id, k.name])),
    has: k => KINDS.some(q => q.id === k),
    start: h => {
      H = h;
      A = h.api;
    },
    track,
    at,
    hold,
    draw,
    hue,
    icon,
    who,
    // (for tools/isles-instruments.js: where they are now)
    hands: (m, n) => H.hands(m, n),
  };
})();
