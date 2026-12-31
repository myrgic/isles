// The lost isles: the three beyond the chart that the old ones called up. How their land lies (docs/ISLAND_STUDY.md says why it lies so): cliffs, ledges cut into them, tunnels with rock over them, natural bridges, falls. What stands on them and what it wants is lost.js. land.js asks for the height of a place and has this draw it. Author: wingnut.
// An island here is a table: base(x, z) the lie of the land before anybody walked on it; ways: {p: [[x, z, height], ...], w: half as wide as it is, under: [from, to] where along it (by its corners) there is rock overhead, high: how high the roof is}. A way cuts into a cliff or fills a hollow, so one can always walk along it. All places are from the middle of the island, z toward Hearth Isle.
"use strict";
const OLDLAND = (() => {
  const TAU = Math.PI * 2,
    CELL = 4,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    { mix, mul } = b3,
    hash = (x, z) => {
      const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    // soft hills and hollows, -1 to 1
    noise = (x, z) => {
      const i = Math.floor(x),
        j = Math.floor(z),
        u = x - i,
        v = z - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v);
      return ((hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b) * 2 - 1; // prettier-ignore
    },
    // a table of rock: its foot, how far out its lower step reaches and how high that is, and the same for the upper
    hump = (q, foot, r1, h1, r2, h2) =>
      Math.max(
        foot + (h1 - foot) * sm(r1 + 6, r1 - 6, q) - 60 * sm(r1 + 8, r1 + 26, q),
        q < r1 - 8 ? h1 + (h2 - h1) * sm(r2 + 6, r2 - 7, q) : -99,
      ),
    rough = (x, z) => noise(x / 34, z / 34) * 0.65 + noise(x / 13 + 7, z / 13) * 0.35,
    // round about a middle: so far out, at such an angle (0: toward Hearth Isle, a quarter turn: toward +x)
    P = (a, r, y) => [Math.sin(a) * r, Math.cos(a) * r, y],
    // along a ledge from one angle to another, rising evenly
    winding = (a0, a1, r0, r1, y0, y1, n = Math.ceil(Math.abs(a1 - a0) * 6)) =>
      Array.from({ length: n + 1 }, (_, k) => P(a0 + ((a1 - a0) * k) / n, r0 + ((r1 - r0) * k) / n, y0 + ((y1 - y0) * k) / n)); // prettier-ignore

  const GROWS_MORE = {};
  const LAND = {
    // ---- a ring of cliffs with the sea inside it. The breach is toward Hearth Isle, and a boat goes in
    crown: {
      r: 238,
      rock: 0xb9a68c,
      green: 0x7cb45c,
      base: (x, z) => {
        const r = Math.hypot(x, z),
          a = Math.atan2(x, z),
          k = 1 + 0.05 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 9),
          n = rough(x, z),
          shore = 236 * k,
          apron = 5 + 3.5 * n + 5 * sm(shore - 6, shore - 42, r),
          rim = 60 + 12 * Math.sin(a * 2 + 2.4) + 7 * Math.sin(a * 3 + 0.5) + 5 * n,
          ring = sm(97 + 5 * n, 109 + 5 * n, r) * sm(199 + 7 * n, 183 + 7 * n, r),
          floor = r < 97 ? -10 + 13.5 * sm(62 + 7 * n, 82 + 6 * n, r) + 1.5 * n * sm(74, 90, r) : apron;
        let y = r > shore - 14 ? -11 + (apron + 11) * sm(shore + 34, shore - 14, r) : floor + (rim - floor) * ring;
        // (what the three steps in the middle stand on: no boat goes over it)
        y = Math.max(y, -11 + 7.6 * sm(30, 25, r));
        // (the breach, and the crack at the back)
        const b = z > 40 ? sm(38 + 5 * n, 25 + 4 * n, Math.abs(x + 6 * Math.sin(z / 30))) : 0;
        y += (-10 - y) * b;
        const [u, v] = [x * Math.cos(2.75) - z * Math.sin(2.75), x * Math.sin(2.75) + z * Math.cos(2.75)],
          c = v > 90 && v < 214 ? sm(13, 8, Math.abs(u + 7 * Math.sin(v / 17))) : 0;
        return y + (3.4 - y) * c;
      },
      ways: [
        // from the stage round the outside, up a ledge, and in through the rock
        { p: [P(0.8, 214, 4.5), P(0.95, 206, 6), ...winding(1.08, 2.12, 199, 192, 8, 31)], w: 7 },
        { p: [P(2.12, 192, 31), P(2.2, 168, 31.5), P(2.16, 140, 32), P(2.2, 106, 32)], w: 8, under: [0.35, 2.75], high: 21 }, // prettier-ignore
        // round the inside, from the inner beach by the crack to where the tunnel comes out, and on to the crown
        { p: [P(3.5, 90, 4), ...winding(3.72, 5.0, 101, 103, 7, 32)], w: 7 },
        { p: winding(5.0, 5.5, 103, 106, 32, 42), w: 7 },
        { p: [P(5.5, 106, 42), P(5.62, 124, 48), P(5.62, 146, 55)], w: 8 },
        // along the crown
        { p: winding(5.62, 6.0, 146, 148, 55, 61), w: 9 },
        { p: winding(5.62, 3.1, 146, 146, 55, 63), w: 8 },
        { p: winding(3.1, 0.42, 146, 148, 63, 60), w: 8 },
        // from the tunnel's mouth round to the other ledge, over the fall
        { p: winding(2.2, 3.05, 105, 104, 32, 26), w: 7 },
        { p: winding(3.05, 3.72, 104, 100, 26, 7), w: 7 },
        // a room in the rock, off the inner beach
        { p: [P(1.3, 84, 3.4), P(1.3, 98, 3.8), P(1.3, 112, 4), P(1.3, 152, 4.2)], w: 11, under: [1.1, 3], high: 26 },
      ],
      // rock from crown to crown, over the breach
      spans: [{ from: [...P(0.42, 148, 60)], to: [...P(-0.283, 148, 61)], w: 11, thick: 13, bow: 6 }],
      falls: [{ at: P(4.35, 107, 52), to: P(4.35, 82, 0), w: 9 }],
    },
    // ---- two peaks, a bridge of rock from the one to the other, a river between them, and an ear
    ears: {
      r: 205,
      rock: 0x9c9aa4,
      green: 0x5ca86c,
      base: (x, z) => {
        const r = Math.hypot(x, z),
          a = Math.atan2(x, z),
          k = 1 + 0.09 * Math.sin(a * 2 + 2) + 0.05 * Math.sin(a * 3) + 0.025 * Math.sin(a * 7),
          n = rough(x, z),
          shore = 196 * k,
          p = Math.hypot(x + 72, z + 44) + 9 * n,
          q = Math.hypot(x - 78, z + 18) + 8 * n;
        let y =
          5 +
          4.5 * n +
          6 * sm(shore, shore - 60, r) +
          9 * sm(0.15, 0.5, noise(x / 62 + 3, z / 62)) * sm(shore, shore - 40, r);
        // the high one in two steps, the low one in one
        y = Math.max(y, 11 + 23 * sm(78, 66, p) + 40 * sm(49, 36, p));
        y = Math.max(y, 9 + 49 * sm(58, 44, q));
        // the river, from under the fall to the sea in the west... and out between them to the south
        const m = 4 + 12 * Math.sin(z / 38) + (z > 60 ? (z - 60) * 0.1 : 0),
          w = z > -40 ? sm(17 + 3 * n, 9, Math.abs(x - m)) : sm(24, 13, Math.hypot(x - 4 - 12 * Math.sin(-40 / 38), z + 40)); // prettier-ignore
        y += (-3.2 - 7 * sm(110, 190, z) - y) * w;
        // the ear: a bowl in the foot of the low one, open to the empty sea
        const e = Math.hypot(x - 104, z - 74);
        if (e < 52) y += (4 + 17 * (e / 40) ** 2 - y) * sm(48, 40, e);
        return y + (-11 - y) * sm(shore - 12, shore + 30, r);
      },
      ways: [
        // from the stage along the river, and a ford
        { p: [[-46, 166, 5], [-40, 120, 6.5], [-30, 72, 9], [-34, 34, 11]], w: 7 }, // prettier-ignore
        { p: [[-30, 72, 7], [-8, 66, 2.6], [14, 62, 1.4], [32, 60, 3.4], [58, 66, 8]], w: 6 }, // prettier-ignore
        // once and a half round the high one
        { p: spiral([-72, -44], 0.75, -4.4, 76, 58, 11, 34), w: 7 },
        { p: [...spiral([-72, -44], -4.4, -4.9, 58, 45, 34, 37), ...spiral([-72, -44], -4.9, -8.4, 44, 41, 38, 66), at([-72, -44], -8.6, 24, 73)], w: 6.5 }, // prettier-ignore
        // up the low one, by the ear
        { p: [[58, 66, 8], [66, 52, 11], ...spiral([78, -18], -0.2, 2.6, 57, 53, 14, 47), at([78, -18], 2.8, 30, 57)], w: 7 }, // prettier-ignore
        // in behind the fall, and out on the ledge
        { p: [[-6, -46, 2], [-26, -52, 4], [-52, -48, 8], [-74, -40, 10], [-96, -34, 13], [-122, -36, 18], [-146, -52, 21.8]], w: 9, under: [0.4, 5.1], high: 22 }, // prettier-ignore
        // and the room off it
        {
          p: [
            [-74, -40, 10],
            [-78, -58, 10],
            [-84, -84, 10],
          ],
          w: 11,
          under: [0, 2],
          high: 25,
        },
        // to the cove under the ear, and up into it
        {
          p: [
            [58, 66, 8],
            [82, 84, 6],
            [104, 74, 4],
            [128, 96, 5],
            [150, 112, 3],
          ],
          w: 7,
        },
      ],
      spans: [{ from: [-40, -50, 66], to: [46, -30, 57], w: 9, thick: 12, bow: 5 }],
      falls: [{ at: [-23, -47, 62], to: [2, -42, -2], w: 12 }],
    },
    // ---- a stair out of the sea to whoever sits at the top; behind it the cliff, and a cove nobody sees from the front
    stair: {
      r: 215,
      rock: 0xc2a27c,
      green: 0x94b458,
      base: (x, z) => {
        const r = Math.hypot(x * 1.08, z),
          a = Math.atan2(x, z),
          k = 1 + 0.06 * Math.sin(a * 2 + 1.2) + 0.05 * Math.sin(a * 3 + 2) + 0.025 * Math.sin(a * 8),
          n = rough(x, z),
          shore = 206 * k,
          // (four broad steps, each with its edge)
          s = z + 16 * n + 0.0011 * x * x,
          t = 5 + 9 * sm(98, 88, s) + 13 * sm(38, 26, s) + 15 * sm(-26, -40, s) + 18 * sm(-88, -103, s),
          // (at the back it all falls into the sea at once)
          back = -168 + 9 * n;
        let y = t + 2.2 * n;
        y += (-11 - y) * sm(shore - (z > 40 ? 34 : 14), shore + (z > 40 ? 34 : 10), r);
        if (z < -100) y += (-11 - y) * sm(back + 6, back - 6, z);
        // the bay on the one side, where the street went under
        const b = Math.hypot(x - 168, z - 96);
        y += (-2.5 - y) * sm(66, 46, b); // (one can wade there)
        // the cove in the cliff
        const c = Math.hypot(x + 74, z + 170);
        if (c < 52) y += (-1 + 5 * sm(-176, -152, z) - y) * sm(44, 34, c);
        return y;
      },
      ways: [
        // the stair: out of the water, and up. It is broken between the third step and the fourth
        { p: [[0, 206, -5], [0, 176, 3], [0, 104, 7], [0, 84, 16], [0, 44, 17], [0, 20, 29], [0, -14, 30]], w: 13 }, // prettier-ignore
        {
          p: [
            [0, -74, 47],
            [0, -96, 57],
            [0, -140, 64],
          ],
          w: 13,
        },
        // what is left of the way round: along the channel that brought the water
        { p: [[0, -6, 30], [-44, -2, 30], [-88, -10, 31], [-112, -36, 37], [-104, -66, 46], [-60, -74, 47], [0, -74, 47]], w: 7 }, // prettier-ignore
        // from the stage to the stair, and to the bay
        {
          p: [
            [-96, 176, 4],
            [-60, 150, 5],
            [0, 140, 5.4],
            [70, 132, 5],
            [118, 112, 4],
          ],
          w: 7,
        },
        // up from the bay by the back streets
        {
          p: [
            [118, 112, 4],
            [128, 70, 9],
            [112, 40, 17],
            [70, 34, 18],
            [0, 44, 17],
          ],
          w: 7,
        },
        // the cove: down from the side, round under the cliff, and up through the rock
        { p: [[-112, -36, 37], [-150, -52, 33], [-164, -92, 20], [-146, -128, 8], [-112, -148, 3], [-74, -156, 2.6]], w: 6.5 }, // prettier-ignore
        { p: [[-74, -152, 3], [-66, -132, 8], [-42, -120, 17], [-12, -119, 26], [16, -113, 34], [32, -94, 41], [30, -76, 47], [0, -74, 47]], w: 8.5, under: [0.3, 4.75], high: 20 }, // prettier-ignore
        // and the room off it
        {
          p: [
            [-66, -132, 8],
            [-80, -121, 8.4],
            [-112, -98, 9],
          ],
          w: 11,
          under: [0, 2],
          high: 25,
        },
      ],
      spans: [],
      falls: [{ at: [-86, -8, 31], to: [-92, 26, 15], w: 5 }],
    },
    // ---- and four that were flat and are not any more. What stood on them stands where it stood (core: as large as they were): the new land is outside of that. flat: how it lay before (land.js)
    // a reef that was once a mountain: half a ring of rock with a gate in it, and a pool behind the gate
    palm: {
      r: 165,
      core: 120,
      rock: 0xd8b88c,
      base: (x, z, flat) => {
        const r = Math.hypot(x, z),
          a = Math.atan2(x, z),
          n = rough(x, z),
          ends = sm(-2.95, -2.6, a) * sm(-0.34, -0.72, a),
          wall = sm(94 + 5 * n, 104 + 5 * n, r) * sm(150 + 7 * n, 137 + 7 * n, r) * ends;
        let y = flat(x, z);
        y += (33 + 8 * Math.sin(a * 3 + 1) + 4 * n - y) * wall;
        const u = z - 15 - 5 * Math.sin(x / 26),
          gate = x < -78 ? sm(17, 10, Math.abs(u)) : 0,
          pool = sm(27 + 4 * n, 17, Math.hypot(x + 80, z - 17));
        return y + (-9 - y) * Math.max(gate, pool * 0.72);
      },
      ways: [
        { p: [P(-2.95, 88, 3), ...winding(-2.78, -1.98, 98, 101, 4, 24), P(-1.88, 112, 30), P(-1.83, 122, 35)], w: 6 },
        { p: winding(-1.83, -1.7, 122, 122, 35, 36), w: 7 },
        { p: [...winding(-1.2, -0.72, 122, 121, 36, 30), P(-0.56, 116, 21), P(-0.42, 108, 11), P(-0.28, 100, 3.5)], w: 6 }, // prettier-ignore
        { p: [P(-0.95, 84, 3), P(-0.96, 100, 3.4), P(-0.96, 128, 3.6), P(-0.95, 152, 2.6)], w: 8, under: [0.7, 2.6], high: 20 }, // prettier-ignore
      ],
      spans: [{ from: [...P(-1.72, 122, 36)], to: [...P(-1.18, 122, 36)], w: 7, thick: 10, bow: 6 }],
      falls: [],
    },
    // The hill behind the village: two steps, great stones at its back that are seen from any other island, a way up to where one can look at all of it, a way through to a beach nobody sees from the bay. South of `edge` the ground is squares of a map (hearthgrid.js), and this leaves it alone
    hearth: {
      r: 372,
      core: 240,
      cell: 6,
      edge: -150,
      blocks: 60,
      lush: true,
      worn: true,
      rock: 0xc4ac8c,
      base: (x, z, flat) => {
        const y = flat(x, z);
        if (z > -146) return y;
        const n = rough(x, z),
          q = Math.hypot((x + 20) / 1.8, z + 228) + 5 * n,
          p = Math.hypot(x + 62, z + 236) + 3 * n;
        let t = Math.max(y, y + (28 + 2.5 * n - y) * sm(63, 53, q), q < 56 ? 28 + 30 * sm(27, 19, p) : -99);
        // (the fall's pool, and how it gets to the sea)
        t += (-2.6 - t) * Math.max(sm(17, 10, Math.hypot(x + 156, z + 206)), z < -200 && x < -150 ? sm(9, 5, Math.abs(z + 206 - (x + 156) * 0.42)) : 0); // prettier-ignore
        return y + (t - y) * sm(-147, -156, z);
      },
      ways: [
        { p: [[32, -152, 3.4], [40, -170, 6], [60, -184, 10], [79, -200, 15], [91, -228, 21], [79, -256, 26], [56, -262, 28.3]], w: 7.5 }, // prettier-ignore
        { p: [[56, -262, 28.3], [26, -248, 28.6], [-6, -238, 29], [-24, -238, 30], ...spiral([-62, -236], 1.7, -2.6, 36, 31, 31, 54), at([-62, -236], -2.9, 14, 57)], w: 6.5 }, // prettier-ignore
        { p: [[-20, -156, 3.4], [-15, -190, 4], [-8, -228, 4.6], [-6, -262, 4.4], [-4, -300, 3.4], [-4, -318, 2.6]], w: 9, under: [0.45, 3.55], high: 19 }, // prettier-ignore
      ],
      spans: [],
      falls: [{ at: [-121, -212, 27.5], to: [-148, -206, -1], w: 8 }],
      // [x, z, half as wide, half as deep, how high, which way, how far back it leans, how far down its foot is]
      stones: [
        [-78, -296, 31, 23, 106, 0.2, 0.1, -3], [-124, -266, 24, 18, 80, 0.9, 0.12, -2], [-34, -300, 21, 17, 72, -0.2, 0.08, -2], [18, -290, 18, 14, 44, -0.5, 0.1, 0],
        [-48, -170, 15, 11, 32, 3.3, 0.1, -1], [12, -174, 15, 11, 27, 3, 0.1, -1], [-92, -178, 19, 14, 38, 3.5, 0.12, -2], [176, -160, 15, 12, 24, 0.6, 0, -2], [192, -146, 8, 6, 10, 1.6, 0, -1],
        [-362, 60, 14, 11, 27, 0.4, 0.05, -2], [-346, 46, 9, 7, 12, 1.2, 0, -1], [-334, 98, 7, 6, 8, 2.2, 0, -1],
        [-168, 236, 13, 10, 15, 0.7, 0, -3], [-150, 222, 6, 5, 6, 1.7, 0, -1], [-206, 206, 8, 7, 9, 2.3, 0, -1], [202, 268, 12, 10, 14, 0.3, 0, -4], [222, 262, 6, 5, 7, 1, 0, -2],
        [286, 96, 13, 10, 17, 1.5, 0, -2], [300, 82, 7, 5, 8, 0.6, 0, -2], [-244, -96, 12, 9, 13, 1.2, 0, -3], [96, 98, 7, 6, 8, 0.4, 0, -2], [84, 106, 4, 3, 4, 2, 0, -2],
      ], // prettier-ignore
    },
    // a mountain behind the wood, its back to the sea
    pine: {
      r: 205,
      core: 165,
      rock: 0x948c88,
      base: (x, z, flat, d) => {
        const n = rough(x, z),
          q = Math.hypot(x - 92, z - 92) + 9 * n;
        let y = flat(x, z);
        y = Math.max(y, y * sm(100, 70, q) + 0, y + (13 - y) * sm(98, 76, q) * (y < 13 ? 1 : 0), 12 + 27 * sm(75, 63, q) - 60 * sm(76, 96, q)); // prettier-ignore
        y = Math.max(y, q < 60 ? 39 + 36 * sm(47, 34, q) : -99);
        return y + (-11 - y) * sm(0.93, 1.03, d);
      },
      ways: [
        { p: [[22, 16, 24], [36, 36, 20], [34, 62, 16.5], ...spiral([92, 92], -2.0, 1.8, 67, 66, 16, 39)], w: 6.5 }, // prettier-ignore
        { p: [...spiral([92, 92], 1.8, 2.3, 66, 45, 39, 43), ...spiral([92, 92], 2.3, 5.9, 43, 41, 43.5, 68), at([92, 92], 6.15, 22, 75)], w: 6 }, // prettier-ignore
        { p: [[4, 112, 9], [24, 110, 12.5], [48, 105, 14], [82, 100, 15], [114, 84, 14], [142, 62, 11], [160, 36, 7]], w: 8.5, under: [1.0, 5.45], high: 21 }, // prettier-ignore
        {
          p: [
            [74, -15, 9],
            [118, 4, 7],
            [160, 36, 7],
          ],
          w: 6,
        },
      ],
      spans: [],
      falls: [{ at: [110, 150, 37], to: [119, 178, -2], w: 9 }],
    },
    // what is left of a much larger crater, round the back of the one that is still at it
    ember: {
      r: 178,
      core: 135,
      rock: 0x6a5860,
      base: (x, z, flat, d) => {
        const r = Math.hypot(x, z),
          a = (Math.atan2(x, z) + TAU) % TAU,
          n = rough(x, z),
          wall =
            sm(117 + 5 * n, 128 + 5 * n, r) * sm(170 + 5 * n, 157 + 5 * n, r) * sm(1.72, 2.05, a) * sm(4.2, 3.92, a);
        const y = flat(x, z);
        return y + (50 + 11 * Math.sin(a * 4) + 6 * n - y) * wall;
      },
      ways: [
        { p: [P(4.3, 112, 4.5), ...winding(4.15, 2.95, 119, 121, 6, 34), P(2.82, 132, 42), P(2.74, 143, 49)], w: 6.5 },
        { p: winding(2.74, 2.12, 143, 143, 49, 52), w: 8 },
        { p: winding(2.74, 3.85, 143, 143, 49, 54), w: 8 },
        { p: [P(2.3, 104, 5), P(2.3, 122, 5), P(2.28, 150, 5), P(2.26, 170, 3)], w: 9, under: [0.75, 2.6], high: 22 }, // prettier-ignore
      ],
      spans: [],
      falls: [],
    },
    // a mountain of ice, and the way through it that the melt has made
    frost: {
      r: 170,
      core: 135,
      rock: 0xa8d0f0,
      ice: 1.55, // (how much brighter than stone)
      base: (x, z, flat, d) => {
        const n = rough(x, z),
          q = Math.hypot(x + 100, z + 118) + 8 * n;
        let y = flat(x, z);
        y = Math.max(y, q < 100 ? 6 + 34 * sm(70, 58, q) - 60 * sm(72, 92, q) : -99);
        y = Math.max(y, q < 60 ? 40 + 38 * sm(45, 32, q) : -99);
        return y + (-11 - y) * sm(0.99, 1.12, d) * (q < 72 ? 0 : 1);
      },
      ways: [
        { p: [[-35, -45, 5], [-46, -80, 6], [-38, -112, 9], ...spiral([-100, -118], 1.6, 5.1, 62, 61, 10, 40)], w: 6.5 }, // prettier-ignore
        { p: [...spiral([-100, -118], 5.1, 5.55, 61, 43, 40, 44), ...spiral([-100, -118], 5.55, 9.1, 41, 39, 44.5, 71), at([-100, -118], 9.35, 20, 78)], w: 6 }, // prettier-ignore
        { p: [[-66, -58, 4], [-76, -82, 4.6], [-92, -112, 5], [-106, -144, 4], [-116, -172, 2]], w: 8.5, under: [0.9, 3.6], high: 22 }, // prettier-ignore
      ],
      spans: [],
      falls: [],
    },
    // ---- and the other five
    // a wet hollow with a mossy bank round the back of it, and a creek one can row up
    marsh: {
      r: 178,
      core: 140,
      rock: 0x76805c,
      base: (x, z, flat) => {
        const r = Math.hypot(x, z),
          a = (Math.atan2(x, z) + TAU) % TAU,
          n = rough(x, z),
          bank =
            sm(104 + 6 * n, 128 + 6 * n, r) * sm(170 + 6 * n, 150 + 6 * n, r) * sm(1.75, 2.2, a) * sm(4.75, 4.3, a);
        let y = flat(x, z);
        y += (30 + 6 * Math.sin(a * 5) + 4 * n - y) * bank;
        const creek = x > 58 ? sm(15, 8, Math.abs(z - 46 - 7 * Math.sin(x / 22))) * sm(56, 70, x) : 0;
        return y + (-7 - y) * creek;
      },
      ways: [
        { p: [P(4.62, 116, 4.5), P(4.5, 128, 9), ...winding(4.4, 3.6, 138, 138, 14, 32), ...winding(3.5, 2.5, 138, 138, 33, 34), ...winding(2.4, 1.9, 138, 132, 30, 7)], w: 7 }, // prettier-ignore
        { p: [P(3.05, 96, 4), P(3.05, 116, 4), P(3.0, 142, 4), P(2.96, 170, 2.5)], w: 9, under: [0.6, 2.5], high: 19 }, // prettier-ignore
      ],
      spans: [],
      falls: [],
    },
    // two tables of rock, and the bridge that is left of what was between them
    high: {
      r: 178,
      core: 145,
      rock: 0xc8b08c,
      base: (x, z, flat, d) => {
        const n = rough(x, z),
          y = Math.max(flat(x, z), hump(Math.hypot(x - 88, z - 116) + 8 * n, 6, 58, 36, 36, 64), hump(Math.hypot(x + 6, z - 146) + 6 * n, 6, 24, 46, 8, 46)); // prettier-ignore
        return y + (-11 - y) * sm(1.0, 1.12, d);
      },
      ways: [
        { p: [[26, 70, 4], [36, 92, 8], ...spiral([88, 116], -1.75, 1.9, 56, 55, 11, 36)], w: 6.5 },
        { p: [...spiral([88, 116], 1.9, 2.3, 55, 38, 36, 39), ...spiral([88, 116], 2.3, 5.4, 36, 34, 40, 60), at([88, 116], 5.7, 16, 64)], w: 6 }, // prettier-ignore
        { p: [at([88, 116], 5.05, 37, 57), at([88, 116], 4.98, 48, 52)], w: 7 },
        { p: [[24, 104, 8], [50, 108, 9], [84, 112, 9], [118, 104, 8], [150, 90, 4]], w: 8.5, under: [0.6, 3.6], high: 20 }, // prettier-ignore
      ],
      spans: [{ from: [42, 128, 50.5], to: [2, 143, 46], w: 7.5, thick: 11, bow: 3 }],
      falls: [{ at: [112, 166, 34], to: [118, 190, -2], w: 8 }],
    },
    // a peak that the lightning split, and it has been back since
    gold: {
      r: 184,
      core: 140,
      rock: 0x5e5474,
      base: (x, z, flat, d) => {
        const n = rough(x, z),
          y = Math.max(flat(x, z), hump(Math.hypot(x + 104, z + 104) + 9 * n, 6, 58, 42, 34, 86), hump(Math.hypot(x + 14, z + 142) + 7 * n, 6, 36, 40, 20, 70)); // prettier-ignore
        return y + (-11 - y) * sm(1.0, 1.12, d);
      },
      ways: [
        { p: [[-86, -20, 5], [-108, -42, 9], ...spiral([-104, -104], 0.05, -3.5, 58, 56, 11, 42)], w: 6.5 },
        { p: [...spiral([-104, -104], -3.5, -3.95, 56, 38, 42, 45), ...spiral([-104, -104], -3.95, -8.3, 36, 32, 46, 79), at([-104, -104], -8.6, 14, 85)], w: 6 }, // prettier-ignore
        { p: [at([-104, -104], -4.65, 33, 53), at([-104, -104], -4.75, 46, 56)], w: 7 },
        {
          p: [
            [-34, -136, 61],
            [-14, -142, 69],
          ],
          w: 8,
        },
        { p: [[-70, -66, 5], [-84, -78, 7], [-104, -100, 9], [-124, -126, 7], [-138, -144, 4], [-154, -160, 1.5]], w: 8.5, under: [0.35, 4.45], high: 22 }, // prettier-ignore
      ],
      spans: [{ from: [-62, -112, 56], to: [-30, -135, 61], w: 7, thick: 11, bow: 3 }],
      falls: [],
    },
    // a hill that has come loose from itself: a crack goes right through it
    loose: {
      r: 172,
      core: 135,
      rock: 0xb98a5c,
      base: (x, z, flat, d) => {
        const n = rough(x, z);
        let y = Math.max(flat(x, z), hump(Math.hypot((x - 66) * 0.86, z - 112) + 8 * n, 5, 52, 34, 34, 56));
        const c = (x - 62) * 0.94 + (z - 112) * 0.34 + 4 * Math.sin(z / 9);
        y += (3 - y) * sm(12, 7.5, Math.abs(c)) * (z > 48 ? 1 : 0);
        return y + (-11 - y) * sm(1.0, 1.12, d);
      },
      ways: [
        { p: [[12, 66, 4], [10, 84, 7], ...spiral([62, 112], -2.05, -0.62, 56, 52, 9, 27), at([62, 112], -0.72, 34, 38), at([62, 112], -1.3, 24, 52), [44, 112, 55]], w: 6.5 }, // prettier-ignore
        {
          p: [
            [44, 112, 55],
            [48, 108, 55],
          ],
          w: 7,
        },
        {
          p: [
            [76, 120, 55],
            [92, 122, 54],
            [104, 108, 44],
            [112, 90, 34],
            [118, 70, 20],
            [112, 50, 6],
          ],
          w: 6.5,
        },
      ],
      spans: [{ from: [47, 109, 55], to: [77, 119, 55], w: 6.5, thick: 8, bow: 3 }],
      falls: [],
    },
    // a hill with nothing in it but light
    lantern: {
      r: 174,
      core: 130,
      rock: 0x7a74a0,
      base: (x, z, flat, d) => {
        const n = rough(x, z),
          y = Math.max(flat(x, z), hump(Math.hypot(x - 118, (z - 14) * 0.9) + 7 * n, 5, 46, 34, 28, 54), hump(Math.hypot(x - 92, z - 112) + 5 * n, 4, 18, 36, 7, 36)); // prettier-ignore
        return y + (-11 - y) * sm(1.0, 1.12, d);
      },
      ways: [
        {
          p: [
            [94, -66, 4],
            [104, -52, 5.5],
            ...spiral([118, 14], 3.35, 4.18, 52, 50, 7, 30),
            ...spiral([118, 14], 4.3, 5.9, 50, 48, 30.5, 33),
          ],
          w: 6.5,
        },
        { p: [...spiral([118, 14], 5.9, 6.5, 48, 33, 33, 37), ...spiral([118, 14], 6.5, 9.2, 29, 26, 38, 51), at([118, 14], 9.5, 12, 54)], w: 6 }, // prettier-ignore
        { p: [at([118, 14], 5.9, 47, 33), [98, 66, 34.5]], w: 7 },
        { p: [[60, 14, 4], [76, 12, 4.4], [104, 12, 5], [128, 16, 5], [152, 28, 3.6], [168, 36, 2]], w: 11, under: [0.3, 4.1], high: 21 }, // prettier-ignore
      ],
      spans: [{ from: [97, 64, 34.5], to: [93, 106, 36], w: 6.5, thick: 9, bow: 3 }],
      falls: [],
      glow: [[0.6, 1.5, 1.4], [1.3, 0.7, 1.6], [0.5, 0.9, 1.7]], // prettier-ignore
    },
  };
  // (round a middle of its own)
  function at([x, z], a, r, y) {
    return [x + Math.sin(a) * r, z + Math.cos(a) * r, y];
  }
  function spiral(c, a0, a1, r0, r1, y0, y1) {
    const n = Math.ceil(Math.abs(a1 - a0) * 5);
    return Array.from({ length: n + 1 }, (_, k) => at(c, a0 + ((a1 - a0) * k) / n, r0 + ((r1 - r0) * k) / n, y0 + ((y1 - y0) * k) / n)); // prettier-ignore
  }

  // ---- the lie of the land, worked out once for every corner of a net and read from it: what one stands on is what is drawn
  const box = W => {
    const a = W.p.map(p => p[0]),
      b = W.p.map(p => p[1]),
      m = W.w + 16;
    return [Math.min(...a) - m, Math.min(...b) - m, Math.max(...a) + m, Math.max(...b) + m];
  };
  const near = (x, z, L) => {
    // the nearest place on a line: [how far off, how far along it (by its corners), how high it is there]
    let far = 1e18,
      at = 0,
      y = 0;
    for (let k = 1; k < L.length; k++) {
      const p = L[k - 1],
        q = L[k],
        u = q[0] - p[0],
        v = q[1] - p[1],
        t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1)),
        e = x - p[0] - u * t,
        f = z - p[1] - v * t,
        d = e * e + f * f;
      if (d < far) ((far = d), (at = k - 1 + t), (y = p[2] + (q[2] - p[2]) * t));
    }
    return [Math.sqrt(far), at, y];
  };
  // The three lost ones were drawn at a size one crosses in ten seconds, and stood like models of islands. They are as large now as what they are taken from: k times as wide, v times as high, and what one walks on wider by more than that. Low land is let out flat, for that is a beach (docs/ISLAND_STUDY.md, "How large")
  const BIG = { k: 2.2, v: 1.6, cell: 8, way: 1.8, high: 1.5, thing: 1.6 },
    lift = y => (y <= 0 ? y * 1.25 : y * (0.8 + (BIG.v - 0.8) * sm(3, 14, y)));
  for (const id of ["crown", "ears", "stair"]) {
    const I = LAND[id],
      { k, way, high } = BIG,
      base = I.base,
      to = ([x, z, y]) => [x * k, z * k, lift(y)];
    I.big = BIG;
    I.cell = BIG.cell;
    I.r = Math.round(I.r * k);
    I.base = (x, z) => {
      const y = lift(base(x / k, z / k));
      return y + 1.7 * noise(x / 23, z / 23) * sm(5, 12, y);
    };
    for (const W of I.ways) {
      W.p = W.p.map(to);
      W.w *= way;
      if (W.high) W.high *= high;
    }
    I.spans = I.spans.map(q => Object.assign({}, q, { from: to(q.from), to: to(q.to), w: q.w * way, thick: q.thick * 2.1, bow: q.bow * 1.6 })); // prettier-ignore
    I.falls = I.falls.map(q => Object.assign({}, q, { at: to(q.at), to: to(q.to), w: q.w * 2 }));
  }
  // The nine others lie as shores.js says, each in its own way
  // (I: what is known of it besides, k: how much larger it is than it was)
  const shaped = (id, I, N, k) => {
    const line = L => L.map(N.at),
      raw = (u, v, flat, s = N.s(u, v)) => N.y(u, v, s, { flat });
    I.core0 = I.core;
    I.core *= k;
    I.r = Math.round(I.r * k);
    I.reach = I.r * 1.62;
    I.cell = 5;
    I.shape = N;
    I.worn = id === "pine" || id === "ember" || id === "palm";
    I.blocks = { pine: 90, gold: 46, ember: 26 }[id] || 0;
    I.lush = ["palm", "pine", "high", "marsh"].includes(id);
    // (what has to be level is as high as its middle is)
    const even = ["marsh", "frost"].includes(id) ? [] : N.level.map(q => [...q, null]);
    I.base = (x, z, flat) => {
      const [u, v] = N.uv(x, z);
      let y = raw(u, v, flat(x, z), (I.deep = N.s(u, v)));
      for (const q of even) {
        const d = Math.hypot(u - q[0], v - q[1]);
        if (d > q[2] + 7) continue;
        if (q[3] === null) q[3] = Math.max(2.4, raw(q[0], q[1], 3));
        if (y > -6 || d < q[2] * 0.7) y += (q[3] - y) * sm(q[2] + 7, q[2] - 2, d);
      }
      return y;
    };
    I.ways = N.ways.map(W => Object.assign({}, W, { p: line(W.p) }));
    I.spans = (N.spans || []).map(q => Object.assign({}, q, { from: N.at(q.from), to: N.at(q.to) }));
    I.falls = (N.falls || []).map(q => Object.assign({}, q, { at: N.at(q.at), to: N.at(q.to) }));
    Object.assign(GROWS_MORE, { [id]: N.grow });
    return (LAND[id] = I);
  };
  for (const [id, N] of Object.entries(SHORES.ALL)) shaped(id, LAND[id], N, PLAN.K);
  // An island out of a pack that lies like one of SHORES.LENT. id: the island's; the land is made once, and again only if it is to lie like another one
  const lay = (id, N) => {
    if (LAND[id] && LAND[id].shape === N) return LAND[id];
    for (const m of [nets, shores]) m.delete(id);
    flat.set(id, () => 0);
    const I = shaped(id, { r: N.r, core: N.r, rock: N.rock, green: N.green }, N, 1);
    GROWS[id] = N.look;
    I.blocks = N.blocks || 0;
    I.lush = !!N.lush;
    return I;
  };
  // (what land.js tells of those that were there before: how they lay, and how far out a place is)
  const flat = new Map(),
    out = new Map();
  const askew = (i, j, c = 4) => [(hash(i + 0.3, j) - 0.5) * 0.675 * c, (hash(i, j + 0.7) - 0.5) * 0.675 * c],
    nets = new Map();
  const net = id => {
    let N = nets.get(id);
    if (N) return N;
    const I = LAND[id],
      CELL = I.cell || 4,
      fat = CELL / 4,
      far = Math.ceil((I.reach || I.r * 1.3) / CELL),
      n = far * 2 + 1,
      raw = new Float32Array(n * n),
      y = new Float32Array(n * n),
      trod = new Float32Array(n * n),
      deep = I.shape ? new Float32Array(n * n) : null,
      bend = (i, j) => (I.edge !== undefined && (j - far) * CELL >= I.edge - CELL ? [0, 0] : askew(i, j, CELL));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        // (its corners not quite in rows, or every cliff would be a saw. Beside a map they are where its corners are)
        const [ox, oz] = bend(i, j),
          x = (i - far) * CELL + ox,
          z = (j - far) * CELL + oz,
          k = j * n + i;
        if (I.edge !== undefined && z >= I.edge) {
          raw[k] = y[k] = Math.max(-11, flat.get(id)(x, z));
          continue;
        }
        const h = (raw[k] = Math.max(-11, I.base(x, z, flat.get(id), out.get(id) ? out.get(id)(x, z) : 0)));
        if (I.shape) deep[k] = I.deep;
        // (the nearest way has the most to say; where two meet they agree. Where one goes over the rock another goes under, it shapes the top of that rock and not the floor below)
        const Q = [];
        for (const W of I.ways) {
          // (most of an island is nowhere near most of its ways)
          const B = W.box || (W.box = box(W));
          if (x < B[0] || z < B[1] || x > B[2] || z > B[3]) continue;
          const q = near(x, z, W.p),
            e = sm(W.w + 7 * fat, W.w - 0.5, q[0]);
          if (e) Q.push({ y: q[2], e, v: e * e * (1 + 3 * sm(W.w, 0, q[0])), roof: W.under && q[1] >= W.under[0] - 0.15 && q[1] <= W.under[1] + 0.15 ? q[2] + W.high * 0.6 : 0 }); // prettier-ignore
        }
        const lid = Math.max(0, ...Q.map(q => q.roof)),
          lay = (from, L) => {
            let s = 0,
              w = 0,
              on = 0;
            for (const q of L) {
              s += q.v * q.y;
              w += q.v;
              on = Math.max(on, q.e);
            }
            return w ? [from + (s / w - from) * on, on] : [from, 0];
          };
        [y[k], trod[k]] = lay(h, lid ? Q.filter(q => q.y < lid) : Q);
        // (what the roofs are made of: the hill with every way on it but the ones below, or there would be a step where a roof begins)
        raw[k] = lay(
          h,
          Q.filter(q => !q.roof && q.y >= lid),
        )[0];
      }
    // Where a corner stands: a little off its row, and then, at the top and the foot of a cliff, drawn into line with its neighbours on the same edge. Cut along the squares alone every edge would be a saw
    const off = new Float32Array(n * n * 2);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) off.set(bend(i, j), (j * n + i) * 2);
    {
      const E = [],
        around = [1, n + 1, n, n - 1, -1, -n - 1, -n, -n + 1];
      for (let j = 1; j < n - 1; j++)
        for (let i = 1; i < n - 1; i++) {
          const k = j * n + i;
          if (y[k] > -9 && around.some(d => Math.abs(y[k + d] - y[k]) > 5.5 * fat)) E.push(k);
        }
      const is = new Set(E),
        X = k => (k % n) * CELL + off[k * 2],
        Z = k => Math.floor(k / n) * CELL + off[k * 2 + 1];
      const L = E.map(k => [
        k,
        around.map(d => k + d).filter(q => is.has(q) && Math.abs(y[q] - y[k]) < 2.6 * fat),
      ]).filter(q => q[1].length > 1);
      for (let t = 0; t < 5; t++) {
        const to = L.map(([k, Q]) => [
          Q.reduce((s, q) => s + X(q), 0) / Q.length - X(k),
          Q.reduce((s, q) => s + Z(q), 0) / Q.length - Z(k),
        ]);
        L.forEach(([k], m) => {
          // (but not on a way: that is to stay as wide as it is)
          if (trod[k] > 0.35 || (I.edge !== undefined && Z(k) >= I.edge - CELL)) return;
          const most = 1.75 * fat;
          off[k * 2] = Math.max(-most, Math.min(most, off[k * 2] + to[m][0] * 0.55));
          off[k * 2 + 1] = Math.max(-most, Math.min(most, off[k * 2 + 1] + to[m][1] * 0.55));
        });
      }
    }
    N = { I, CELL, deep, far, n, raw, y, trod, off };
    nets.set(id, N);
    return N;
  };
  const read = (N, A, x, z) => {
    const u = x / N.CELL + N.far,
      v = z / N.CELL + N.far,
      i = Math.floor(u),
      j = Math.floor(v);
    if (i < 0 || j < 0 || i >= N.n - 1 || j >= N.n - 1) return -11;
    const a = u - i,
      b = v - j,
      k = j * N.n + i;
    // (as the two triangles of a square lie: cut from the near left to the far right)
    return a > b
      ? A[k] + (A[k + 1] - A[k]) * a + (A[k + N.n + 1] - A[k + 1]) * b
      : A[k] + (A[k + N.n] - A[k]) * b + (A[k + N.n + 1] - A[k + N.n]) * a;
  };
  const h = (id, x, z) => read(net(id), net(id).y, x, z),
    // as it was before anybody cut a way through it: how high the rock is over a tunnel
    over = (id, x, z) => read(net(id), net(id).raw, x, z);

  // the two triangles that a square of the net is drawn as. It is cut between the two corners that are nearer to one height: along the cliff, not across it. On gentle ground always the same way, as `read` has it
  const halves = ({ n, y, CELL }, a, b) => {
    const k = b * n + a,
      Y = [y[k], y[k + 1], y[k + n + 1], y[k + n]],
      tall = Math.max(...Y) - Math.min(...Y) > (3 * CELL) / 4,
      [A, B, C, D] = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]]; // prettier-ignore
    return tall && Math.abs(Y[1] - Y[3]) < Math.abs(Y[0] - Y[2]) ? [[A, D, B], [B, D, C]] : [[A, C, B], [A, D, C]]; // prettier-ignore
  };
  // how high the ground is as it is drawn, for what lies close on it (lava): `h` is as much as a step off, for the corners of the net don't stand in rows
  const drawn = (id, x, z) => {
    const N = net(id),
      { n, y, off, far, CELL } = N,
      a0 = Math.floor(x / CELL) + far,
      b0 = Math.floor(z / CELL) + far;
    let top = -99;
    for (let b = Math.max(0, b0 - 1); b < Math.min(n - 1, b0 + 2); b++)
      for (let a = Math.max(0, a0 - 1); a < Math.min(n - 1, a0 + 2); a++)
        for (const t of halves(N, a, b)) {
          const [P, Q, R] = t.map(([i, j]) => {
              const k = j * n + i;
              return [(i - far) * CELL + off[k * 2], y[k], (j - far) * CELL + off[k * 2 + 1]];
            }),
            d = (Q[2] - R[2]) * (P[0] - R[0]) + (R[0] - Q[0]) * (P[2] - R[2]);
          if (!d) continue;
          const u = ((Q[2] - R[2]) * (x - R[0]) + (R[0] - Q[0]) * (z - R[2])) / d,
            v = ((R[2] - P[2]) * (x - R[0]) + (P[0] - R[0]) * (z - R[2])) / d;
          if (Math.min(u, v, 1 - u - v) >= -1e-6) top = Math.max(top, u * P[1] + v * Q[1] + (1 - u - v) * R[1]);
        }
    return top > -99 ? top : h(id, x, z);
  };

  // how far off the land is over the water, up to 90: for the foam, and for how blue it is
  const shores = new Map();
  const shore = (id, x, z) => {
    const N = net(id),
      { n, y, CELL } = N;
    let D = shores.get(id);
    if (!D) {
      D = new Float32Array(n * n).fill(90);
      for (let k = 0; k < n * n; k++) if (y[k] > -1.6) D[k] = 0;
      const go = (k, q, w) => (D[k] = Math.min(D[k], D[q] + w * CELL));
      for (let b = 1; b < n; b++) for (let a = 1; a < n - 1; a++) { const k = b * n + a; go(k, k - 1, 1); go(k, k - n, 1); go(k, k - n - 1, 1.41); go(k, k - n + 1, 1.41); } // prettier-ignore
      for (let b = n - 2; b >= 0; b--) for (let a = n - 2; a > 0; a--) { const k = b * n + a; go(k, k + 1, 1); go(k, k + n, 1); go(k, k + n + 1, 1.41); go(k, k + n - 1, 1.41); } // prettier-ignore
      shores.set(id, D);
    }
    const f = Math.ceil((N.I.reach || N.I.r * 1.3) / CELL) * CELL - 1,
      u = clamp(x, -f, f),
      v = clamp(z, -f, f);
    return Math.min(90, read(N, D, u, v) + Math.hypot(x - u, z - v));
  };

  // ---- what grows there. K: the kinds of land.js, one: (x, z) of the world -> whether something may stand there
  const GROWS = {
    hearth: { palm: 34, leafy: 16, pine: 0, bush: 26, tuft: 160, flower: 60, leaf: [0x4fa348, 0x7cc454], tip: 0xc8e88c, dots: [0xff8aa8, 0xffe070] }, // prettier-ignore
    marsh: { palm: 0, leafy: 16, pine: 0, bush: 30, tuft: 150, flower: 24, leaf: [0x6c8c3c, 0x98ac4c], tip: 0xd0d878, dots: [0xffffff, 0xf4d860] }, // prettier-ignore
    high: { palm: 14, leafy: 6, pine: 0, bush: 26, tuft: 130, flower: 40, leaf: [0x4ca84c, 0x84d058], tip: 0xd8f090, dots: [0xb088f0, 0xffd860] }, // prettier-ignore
    gold: { palm: 0, leafy: 12, pine: 0, bush: 20, tuft: 110, flower: 30, leaf: [0xd088b0, 0xe8a8c4], tip: 0xc8a8f0, dots: [0xffe070, 0xffffff] }, // prettier-ignore
    loose: { palm: 0, leafy: 14, pine: 0, bush: 26, tuft: 130, flower: 26, leaf: [0xd8902c, 0xf0b840], tip: 0xf0d878, dots: [0xff7a4c, 0xffffff] }, // prettier-ignore
    lantern: { palm: 0, leafy: 0, pine: 0, bush: 0, tuft: 130, flower: 40, leaf: [0x4c8c94, 0x74a8c0], tip: 0xb8a8f0, dots: [0x8cf0e0, 0xd8a0ff], bare: true }, // prettier-ignore
    palm: { palm: 14, leafy: 0, pine: 0, bush: 14, tuft: 90, flower: 26, leaf: [0x4c9c4c, 0x84c454], tip: 0xe0e890, dots: [0xff8a6c, 0xffd860] }, // prettier-ignore
    pine: { palm: 0, leafy: 10, pine: 34, bush: 34, tuft: 130, flower: 30, leaf: [0x2c7450, 0x5ca464], tip: 0xa8d890, dots: [0xffffff, 0xf0c0ff] }, // prettier-ignore
    ember: { palm: 0, leafy: 0, pine: 0, bush: 0, tuft: 70, flower: 0, leaf: [0x7a6a50, 0x9a7a50], tip: 0xd89050, dots: [0xffb060, 0xffb060], bare: true }, // prettier-ignore
    frost: { palm: 0, leafy: 0, pine: 16, bush: 0, tuft: 40, flower: 0, leaf: [0xc8dcec, 0xe8f4fc], tip: 0xffffff, dots: [0xffffff, 0xffffff], bare: true }, // prettier-ignore
    crown: { palm: 42, leafy: 30, pine: 0, bush: 60, tuft: 300, flower: 120, leaf: [0x3f9a4c, 0x74c04c], tip: 0xd8e880, dots: [0xff8a6c, 0xffd860] }, // prettier-ignore
    ears: { palm: 0, leafy: 24, pine: 54, bush: 50, tuft: 300, flower: 90, leaf: [0x3a8c5c, 0x5cb47c], tip: 0xa8e0a0, dots: [0xb8a0ff, 0xffffff] }, // prettier-ignore
    stair: { palm: 32, leafy: 22, pine: 14, bush: 55, tuft: 320, flower: 120, leaf: [0x8aa83c, 0xb8c850], tip: 0xf0e08c, dots: [0xff9c5c, 0xfff0a0] }, // prettier-ignore
  };
  // One worn block of stone: nearly a box, with every edge gone round. (x, y, z): the middle of its foot; a, b: half as wide and as deep as it is; h: how high; yaw, and how far it leans back
  const block = (M, x, y, z, a, b, h, yaw, lean, tone, moss, r) => {
    const U = 10,
      V = 6,
      s0 = r() * 99,
      cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      // (cut down from a square: a power of a ball. The higher, the sharper its edges)
      pw = 3.2 + r() * 1.8,
      Q = [];
    for (let j = 0; j <= V; j++)
      for (let i = 0; i < U; i++) {
        const t = -0.42 * Math.PI + (j / V) * 0.92 * Math.PI,
          p = ((i + (j % 2) * 0.25) / U) * TAU,
          d = [Math.cos(t) * Math.cos(p), Math.sin(t), Math.cos(t) * Math.sin(p)],
          l = (Math.abs(d[0]) ** pw + Math.abs(d[1]) ** pw + Math.abs(d[2]) ** pw) ** (-1 / pw),
          n = 1 + 0.13 * noise(d[0] * 1.7 + s0, d[2] * 1.7 + d[1] * 1.3),
          q = d.map(v => v * l * n),
          up = (q[1] * 0.5 + 0.5) * h,
          // (its top falls off to one side, and it is narrower there)
          thin = 1 - 0.16 * (up / h),
          u = q[0] * a * thin,
          v = q[2] * b * thin - lean * up;
        Q.push([x + cy * u + sy * v, y + up + q[0] * h * 0.07 * Math.sin(s0), z - sy * u + cy * v]);
      }
    const F = [],
      N = Q.map(() => [0, 0, 0]),
      add = (i, j, k) => {
        const n = b3.cross(b3.sub(Q[j], Q[i]), b3.sub(Q[k], Q[i]));
        for (const q of [i, j, k]) for (let m = 0; m < 3; m++) N[q][m] += n[m];
        F.push([i, j, k]);
      };
    for (let j = 0; j < V; j++)
      for (let i = 0; i < U; i++) {
        const o = j * U + i,
          e = j * U + ((i + 1) % U);
        add(o, o + U, e);
        add(e, o + U, e + U);
      }
    for (let i = 1; i + 1 < U; i++) add(V * U, V * U + i + 1, V * U + i);
    const mid = [x, y + h * 0.5, z],
      n = N.map((q, k) => {
        const m = b3.norm(q);
        return b3.dot(m, b3.sub(Q[k], mid)) < 0 ? mul(m, -1) : m;
      }),
      // (light where it is worn: along the edges, and on top)
      col = Q.map((q, k) => {
        const up = (q[1] - y) / h,
          e = Math.max(...n[k].map(Math.abs)),
          c = mul(tone, 0.72 + 0.26 * up + 0.3 * sm(0.93, 0.68, e) + 0.1 * noise(q[0] / 9, q[2] / 9 + q[1] / 9));
        return mix(c, moss, 0.62 * sm(0.72, 0.95, n[k][1]) * sm(0.55, 0.9, up) * sm(3, 9, q[1]));
      });
    M.thing(x, z, Math.min(29, Math.max(a, b)));
    for (const f of F) M.tri(...f.map(q => Q[q]), f.map(q => col[q]), 0, 0, f.map(q => n[q])); // prettier-ignore
    // (round it one goes along it, on top one stands on it)
    const reach = Math.min(a, b) * 0.86,
      long = Math.max(a, b) - Math.min(a, b);
    for (const e of long > 3 ? [-1, 0, 1] : [0]) {
      const u = a > b ? long * 0.85 * e : 0,
        v = a > b ? 0 : long * 0.85 * e;
      M.stands.push([x + cy * u + sy * v, z - sy * u + cy * v, reach, y - 4, y + h * 0.93]);
    }
  };
  // The large ones are made of such blocks: they stand against every cliff, some over its edge, and lie where they came to rest on the beach and in the shallows
  const crags = (M, i, clear) => {
    const I = LAND[i.id],
      N = net(i.id),
      r = b3.rnd(i.id.length * 131 + 9),
      rock = b3.hex(I.rock),
      moss = mul(b3.hex(I.green || i.land), 0.92),
      H0 = (x, z) => read(N, N.y, x, z),
      way = (x, z, w) => I.ways.some(W => near(x, z, W.p)[0] < W.w + w),
      dock = (x, z) => {
        const u = x * i.dx + z * i.dz,
          v = x * i.dz - z * i.dx;
        return u > I.r * 0.5 && Math.abs(v) < 34;
      },
      falls = (x, z, w) => I.falls.some(q => near(x, z, [q.at, q.to])[0] < q.w * 1.5 + w),
      L = [],
      put = (x, z, a, b, h, yaw, lean, y, dark = 1) => {
        L.push([x, z, Math.max(a, b), y]);
        block(M, i.x + x, y, i.z + z, a, b, h, yaw, lean, mul(rock, (0.9 + r() * 0.3) * dark), moss, r);
      };
    for (const [x, z, a, b, h, yaw, lean, y] of I.stones || [])
      put(x, z, a, b, h, yaw, lean, Math.min(H0(x, z), 6) + y);
    for (let tries = 0, n = 0; tries < 26000 && n < (I.blocks || 400); tries++) {
      const g = r() * TAU,
        d = Math.sqrt(r()) * I.r,
        x = Math.sin(g) * d,
        z = Math.cos(g) * d,
        gx = H0(x + 11, z) - H0(x - 11, z),
        gz = H0(x, z + 11) - H0(x, z - 11),
        l = Math.hypot(gx, gz);
      if (l < 16) continue;
      const ux = gx / l,
        uz = gz / l,
        top = H0(x + ux * 17, z + uz * 17),
        foot = H0(x - ux * 13, z - uz * 13),
        tall = top - foot;
      if (tall < 16 || foot < -9) continue;
      // (one upon another where it is high: some begin half way up)
      const here = H0(x, z),
        upper = tall > 34 && here > foot + 12 && here < top - 12 && r() < 0.6,
        low = upper ? here - 6 : foot - 5,
        left = top - low,
        a = Math.min(30, 8 + left * (0.13 + r() * 0.24)),
        b = a * (0.5 + r() * 0.3),
        h = left * (r() < 0.3 ? 1.02 + r() * 0.12 : 0.45 + r() * 0.5);
      // (it leans on the rock with its back: so far out that no way under it is any narrower)
      const k = upper ? 3 : -1.5,
        cx = x + ux * k,
        cz = z + uz * k;
      if (way(cx, cz, a * 0.8 + 2) || falls(cx, cz, a) || dock(cx, cz)) continue;
      if (
        L.some(q => Math.hypot(q[0] - cx, q[1] - cz) < (q[2] + a) * (Math.abs(q[3] - low) > 14 ? 0.3 : 0.6)) ||
        !clear(cx, cz, 3)
      )
        continue;
      put(cx, cz, a, b, h, Math.atan2(-ux, -uz) + (r() - 0.5) * 0.5, 0.1 + r() * 0.12, low);
      n++;
    }
    if (!I.big) return;
    // where they fell: some large, and small ones round them
    for (let tries = 0, n = 0; tries < 900 && n < 17; tries++) {
      const g = r() * TAU;
      let d = I.r * 1.15;
      while (d > 40 && H0(Math.sin(g) * d, Math.cos(g) * d) < 0.5) d -= 5;
      d += (r() - 0.45) * 60;
      const x = Math.sin(g) * d,
        z = Math.cos(g) * d;
      if (way(x, z, 30) || dock(x, z) || L.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 46) || !clear(x, z, 3))
        continue;
      const y = H0(x, z);
      if (y < -8 || y > 9) continue;
      const a = 9 + r() * 11;
      put(x, z, a, a * (0.6 + r() * 0.3), a * (0.9 + r() * 0.8), r() * TAU, (r() - 0.5) * 0.3, y - 3);
      for (let k = 0; k < 5; k++) {
        const w = r() * TAU,
          q = a * (1.1 + r() * 1.3),
          b = 2 + r() * 5,
          u = x + Math.sin(w) * q,
          v = z + Math.cos(w) * q;
        if (way(u, v, 8) || dock(u, v)) continue;
        put(u, v, b, b * (0.6 + r() * 0.4), b * (0.8 + r() * 0.5), r() * TAU, 0, H0(u, v) - 1.4);
      }
      n++;
    }
  };
  // where the falls come down, for the mist over them: {p, how wide, which way, how tall}
  const FOOT = [];
  const dress = (M, i, { K, trunk, clear }) => {
    if (LAND[i.id].big || LAND[i.id].blocks) crags(M, i, clear);
    const I0 = LAND[i.id],
      big = I0.big ? 1.3 : 1,
      G = I0.shape
        ? Object.assign({ palm: 0, leafy: 0, pine: 0, bush: 0, tuft: 0, flower: 0 }, ...["leaf", "tip", "dots", "bare"].map(q => ({ [q]: GROWS[i.id][q] })), GROWS_MORE[i.id]) // prettier-ignore
        : I0.big
          ? Object.assign({}, GROWS[i.id], ...[["palm", 1.9], ["leafy", 1.7], ["pine", 1.9], ["bush", 1.6], ["tuft", 2.4], ["flower", 2.4]].map(([q, n]) => ({ [q]: Math.round(GROWS[i.id][q] * n) }))) // prettier-ignore
          : GROWS[i.id],
      r = b3.rnd(i.id.length * 97 + 5),
      hex = b3.hex,
      hue = () => mix(hex(G.leaf[0]), hex(G.leaf[1]), r()),
      // so many of a kind, wherever the ground is level enough, no way goes and nothing else is in the way
      put = (n, w, level, low, fn) => {
        for (let k = 0, tries = 0; k < n && tries < n * 14; tries++) {
          const a = r() * TAU,
            d = Math.sqrt(r()) * i.r * (I0.shape ? 1.42 : 1.02),
            x = Math.sin(a) * d,
            z = Math.cos(a) * d,
            y = h(i.id, x, z);
          // (on an island that was there before, only on what is new of it)
          if (I0.core && I0.edge === undefined && !I0.shape && d < I0.core * 0.9 && y < 24) continue;
          // (an arm lies low, and has its trees all the same)
          if (
            y < (I0.shape ? Math.min(low, 2.55) : low) ||
            read(net(i.id), net(i.id).trod, x, z) > (w > 2 ? 0.02 : 0.4)
          )
            continue;
          // (in the large ones together, with open ground between: a wood, a clearing, a wood)
          if (
            (I0.big || I0.lush) &&
            w > 1.5 &&
            noise(x / 74 + 9, z / 74 + 4) < (i.id === "palm" ? -0.42 : w > 4 ? 0.12 : -0.05)
          )
            continue;
          const e = Math.max(3, w);
          if (Math.hypot(h(i.id, x + e, z) - h(i.id, x - e, z), h(i.id, x, z + e) - h(i.id, x, z - e)) / (2 * e) > level || !clear(x, z, w)) continue; // prettier-ignore
          const n0 = M.stands.length;
          const ok = fn(i.x + x, i.z + z, y, x, z);
          M.stands.length = n0;
          if (ok !== false) k++;
        }
      };
    put(G.palm, 5, 0.55, 2.6, (x, z, y) => (y > 9 && r() < 0.7 ? false : K.palm(M, x, z, (0.95 + r() * 0.55) * big, { y }) === false ? false : trunk(x, z, 0.95))); // prettier-ignore
    put(G.pine, I0.core ? 4 : 6, I0.core ? 0.75 : 0.5, I0.core ? 3.4 : 6, (x, z, y) => (K.pine(M, x, z, (0.85 + r() * 0.6) * big, G.bare ? hex(0xe0ecf6) : mix(hex(0x2c7450), hex(0x4c9a60), r()), { y, leaves: 9 }) === false ? false : trunk(x, z, 1))); // prettier-ignore
    put(G.leafy, 6, 0.5, 6, (x, z, y) => (K.leafy(M, x, z, (0.75 + r() * 0.5) * big, hue(), { y, leaves: 48 }) === false ? false : trunk(x, z, 1.2))); // prettier-ignore
    put(G.bush, 2.4, 0.9, 4.4, (x, z, y) => K.bush(M, x, z, 0.55 + r() * 0.55, hue(), { y, leaves: 16, dots: r() < 0.35 ? hex(G.dots[(r() * 2) | 0]) : null })); // prettier-ignore
    // (leaves as high as whoever walks among them, some of them red)
    if (I0.big || I0.lush)
      put(I0.big ? 150 : 46, 2, 0.8, 5, (x, z, y) => {
        const red = r() < 0.22,
          n = 7 + ((r() * 4) | 0),
          l = 7 + r() * 8,
          c0 = red ? mix(hex(0xa8283c), hex(0xd8503c), r()) : mul(hue(), 0.85),
          turn = r() * TAU;
        M.thing(x, z, l * 0.7);
        for (let k = 0; k < n; k++) {
          const a = turn + (k / n) * TAU + r() * 0.3,
            [s, c] = [Math.sin(a), Math.cos(a)],
            up = 0.75 + r() * 0.5,
            at = (t, w) => [
              x + s * l * 0.85 * t + c * w,
              y - 0.3 + l * up * (1.5 * t - 1.05 * t * t),
              z + c * l * 0.85 * t - s * w,
            ];
          const W = [0.12, 0.95, 1.15, 0.05].map(v => v * l * 0.13);
          for (let q = 0; q < 3; q++) {
            const [t0, t1] = [q / 3, (q + 1) / 3],
              shade = 0.8 + 0.13 * q + 0.08 * (k % 2);
            M.sides(
              [at(t0, -W[q]), at(t0, W[q]), at(t1, W[q + 1]), at(t1, -W[q + 1])],
              mul(c0, shade),
              mul(c0, shade * 0.72),
              { kind: 0 },
            );
          }
        }
      });
    put(G.flower, 1, 0.8, 5, (x, z, y) => K.flower(M, x, z, hex(G.dots[(r() * 2) | 0]), y));
    put(G.tuft, 1, 1, 4.6, (x, z, y) =>
      M.tuft(x, z, 1.5 + r() * 2.2, 4, mul(hex(G.leaf[0]), 0.9), { y, tip: hex(G.tip) }),
    );
    // creepers down the cliffs, from the edge as far as they have got
    const N = net(i.id);
    let hung = 0;
    for (let tries = 0; tries < 5200 && hung < (G.bare ? 0 : I0.core ? 46 : 130); tries++) {
      const x = (r() * 2 - 1) * i.r,
        z = (r() * 2 - 1) * i.r,
        y = h(i.id, x, z);
      if (y < 16) continue;
      const a = r() * TAU,
        d = [Math.sin(a), Math.cos(a)],
        low = h(i.id, x + d[0] * 5, z + d[1] * 5);
      // (not down into a tunnel, through its roof)
      if (LAND[i.id].ways.some(W => W.under && near(x, z, W.p)[0] < W.w + 14)) continue;
      if (y - low < 12 || y - h(i.id, x - d[0] * 4, z - d[1] * 4) > 3) continue;
      hung++;
      const len = 5 + r() * Math.min(18, y - low - 3),
        c = mul(hue(), 0.8);
      for (let q = 0; q < 3; q++) {
        const s = (q - 1) * (1 + r()),
          px = i.x + x + d[0] * 1.2 + d[1] * s,
          pz = i.z + z + d[1] * 1.2 - d[0] * s,
          l = len * (0.6 + r() * 0.5);
        for (let m = 0; m < 4; m++) {
          const y0 = y + 0.4 - (l * m) / 4,
            y1 = y + 0.4 - (l * (m + 1)) / 4,
            // (it lies on the rock: out as far as that comes)
            o = v => { let t = 0; while (t < 5 && h(i.id, x + d[0] * (1.2 + t), z + d[1] * (1.2 + t)) > v) t += 0.5; return t + 0.5; }, // prettier-ignore
            a0 = o(y0),
            a1 = o(y1),
            w = 0.8 * (1 - m * 0.16);
          M.quad([px + d[0] * a0 - d[1] * w, y0, pz + d[1] * a0 + d[0] * w], [px + d[0] * a0 + d[1] * w, y0, pz + d[1] * a0 - d[0] * w], [px + d[0] * a1 + d[1] * w * 0.8, y1, pz + d[1] * a1 - d[0] * w * 0.8], [px + d[0] * a1 - d[1] * w * 0.8, y1, pz + d[1] * a1 + d[0] * w * 0.8], mul(c, 1 - m * 0.08), 2, 0.1, [d[0], 0.3, d[1]]); // prettier-ignore
        }
      }
    }
    // (light that has grown along a passage)
    if (I0.glow)
      for (const W of I0.ways)
        if (W.under)
          for (const [x, z, y, way, k] of walk(W.p, 7))
            for (const e of [1, -1]) {
              if (r() < 0.25 || k < W.under[0] || k > W.under[1]) continue;
              const o = W.w * (0.8 + r() * 0.3) * e;
              K.crystal(M, i.x + x - way[1] * o, i.z + z + way[0] * o, 0.5 + r() * 0.8, I0.glow[(r() * I0.glow.length) | 0], { y: y - 0.3, kind: 1, n: 3 }); // prettier-ignore
            }
    // The falls. How the water looks and moves is the shader's (src/b3dgl.js, kind 9), which is told what each corner is: how far across, how far it has fallen, and which part of it: 1 the sheet, 2 loose strands before it, 3 the pool it churns up, 4 the brook that feeds it. The part and a hundredth of the width are one number
    FOOT.splice(0, FOOT.length, ...FOOT.filter(q => q.id !== i.id));
    for (const F of LAND[i.id].falls) {
      const f = (x, z) => h(i.id, x - i.x, z - i.z);
      const [a, b] = [F.at, F.to],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        s = [-d[1], d[0]],
        tall = a[2] - b[2],
        DOWN = 24,
        ACROSS = 8,
        // (over the lip in a curve, as whatever is thrown falls: out evenly, down faster and faster)
        p = (t, u, out = 0) => {
          const along = l * 0.94 * t + out + (1 - u * u) * 1.1 * t,
            w = F.w * (1 - 0.1 * t + 0.16 * t * t);
          const X = i.x + a[0] + d[0] * along + s[0] * u * w,
            Z = i.z + a[1] + d[1] * along + s[1] * u * w;
          // (where the rock stands out it runs down over that)
          return [X, Math.max(a[2] + 0.3 - tall * t * t, Math.min(f(X, Z), a[2]) + 0.7), Z];
        },
        sheet = (part, u0, u1, n, out) => {
          for (let k = 0; k < DOWN; k++)
            for (let m = 0; m < n; m++) {
              const T = [(k + 1) / DOWN, (k + 1) / DOWN, k / DOWN, k / DOWN],
                U = [m, m + 1, m + 1, m].map(q => u0 + ((u1 - u0) * q) / n),
                up = 0.9 * (1 - T[0]) ** 3;
              M.quad(...T.map((t, q) => p(t, U[q], out * Math.min(1, t * 3))), T.map((t, q) => [U[q], tall * t * t, t]), 9, part + F.w / 100, b3.norm([d[0], 0.15 + up, d[1]])); // prettier-ignore
            }
        };
      sheet(1, -1, 1, ACROSS, 0);
      sheet(2, -0.92, 0.92, ACROSS, 1.7);
      // (the brook lies on the rock behind the lip, and comes from under it)
      for (let k = 0; k < 6; k++) {
        const at = (q, u) => {
            const x = a[0] - d[0] * q * 2.6 + s[0] * u * F.w * (1 - q * 0.075),
              z = a[1] - d[1] * q * 2.6 + s[1] * u * F.w * (1 - q * 0.075);
            return [i.x + x, Math.max(a[2] + 0.3, q ? Math.min(f(i.x + x, i.z + z), a[2] + 2.4) + 0.35 : 0), i.z + z];
          },
          c = (q, u) => [u, -q * 2.6, 0];
        for (const [u, v] of [[-1, 0], [0, 1]]) M.quad(at(k, u), at(k, v), at(k + 1, v), at(k + 1, u), [c(k, u), c(k, v), c(k + 1, v), c(k + 1, u)], 9, 4 + F.w / 100, [0, 1, 0]); // prettier-ignore
      }
      // where it comes down
      const foot = p(1, 0),
        R = F.w * 2.5,
        y = Math.max(b[2], -0.2) + 0.55;
      for (let k = 0; k < 24; k++) {
        const c = q => [Math.cos((q / 24) * TAU) * R, Math.sin((q / 24) * TAU) * R],
          [A, B] = [c(k), c(k + 1)],
          at = ([u, v]) => [
            foot[0] + u,
            Math.max(y, Math.min(f(foot[0] + u, foot[2] + v) + 0.35, y + 1.6)),
            foot[2] + v,
          ];
        // (in rings: it may come down on a beach, and lies on that then)
        for (let e = 0; e < 5; e++) {
          const on = (q, t) => [q[0] * t, q[1] * t],
            [a0, b0, a1, b1] = [on(A, e / 5), on(B, e / 5), on(A, (e + 1) / 5), on(B, (e + 1) / 5)];
          M.quad(
            at(a0),
            at(b0),
            at(b1),
            at(a1),
            [a0, b0, b1, a1].map(q => [...q, 0]),
            9,
            3 + F.w / 100,
            [0, 1, 0],
          );
        }
      }
      for (let k = 0; k < 5; k++) {
        const u = (k / 4) * 2 - 1,
          x = foot[0] + s[0] * u * F.w * 1.15 + (r() - 0.7) * 5 * d[0],
          z = foot[2] + s[1] * u * F.w * 1.15 + (r() - 0.7) * 5 * d[1];
        M.rock(x, z, 1.6 + r() * 1.5, 2.2 + r() * 1.6, mul(hex(I0.rock), 0.62), { y: y - 1.2, kit: false });
      }
      FOOT.push({ id: i.id, p: [foot[0], y, foot[2]], w: F.w, d, tall });
    }
  };

  // ---- drawing it. K: colours of the hour, M: the mesh, i: the island as land.js has it
  const draw = (M, i, { sand, paint, num }) => {
    const N = net(i.id),
      { I, far, n, y, trod, CELL } = N,
      hex = b3.hex,
      rock = hex(I.rock),
      green = hex(I.green || 0x7cb45c),
      path = mix(sand, hex(0xb09468), 0.6),
      X = k => i.x + (k - far) * CELL,
      Z = k => i.z + (k - far) * CELL,
      at = (a, b) => [X(a) + N.off[(b * n + a) * 2], y[b * n + a], Z(b) + N.off[(b * n + a) * 2 + 1]],
      slope = (a, b) => {
        const g = (p, q) => y[clamp(q, 0, n - 1) * n + clamp(p, 0, n - 1)];
        return b3.norm([g(a - 1, b) - g(a + 1, b), 2 * CELL, g(a, b - 1) - g(a, b + 1)]);
      },
      // layers in the rock, each its own shade, a little crooked
      layer = (x, h, z) => {
        if (I.big || I.worn) {
          // (one stone, worn: lighter toward its top, streaked from above, with moss where it is damp)
          const q =
            0.8 + 0.16 * noise(x / 46, z / 46 + h / 60) + 0.1 * noise((x + z) / 9, h / 40) + 0.16 * sm(10, 90, h);
          return mix(mul(rock, q), green, 0.3 * sm(0.25, 0.8, noise(x / 31 + 5, z / 31 + h / 25)) * sm(70, 20, h));
        }
        const s = h + 2.2 * noise(x / 19, z / 19),
          t = Math.floor(s / 5.2);
        return mul(rock, (I.ice || 1) * (0.72 + 0.34 * hash(t, 3) + 0.05 * noise(x / 5, z / 5 + h / 5)));
      },
      soft = (a, b) => {
        const h = y[b * n + a],
          x = (a - far) * CELL,
          z = (b - far) * CELL,
          v = trod[b * n + a],
          wet = h < 0.6;
        if (paint) {
          const q = paint(i.x + x, i.z + z, h);
          return mix(q, mul(mix(path, q, 0.45), Math.max(1, q[2] / 0.75)), I.ice ? 0 : v * 0.6);
        }
        let c = mix(wet ? mul(sand, 0.76) : sand, green, sm(3.4, 6.4, h + 1.6 * noise(x / 17, z / 17)));
        if (h > 6) c = mul(c, 0.94 + 0.12 * noise(x / 23 + 3, z / 23));
        c = mix(c, path, v * 0.72 * sm(3, 5, h));
        return h < -3 ? mul(c, 0.68) : c;
      };
    // One face of rock. A tall one is laid in courses, each a little in or out of the one below, or it would be one long splinter. Where an edge is cut follows from its two ends alone, so that the face beside it is cut in the same places
    const cuts = (p, q) => {
        const n = Math.floor(Math.abs(p[1] - q[1]) / (I.big ? 19 : I.worn ? 13 : 5.4));
        if (n < 1) return [p, q];
        const [a, b] = p[1] < q[1] ? [p, q] : [q, p],
          L = [a];
        for (let k = 1; k <= n; k++) {
          const t = (k + 0.34 * (hash(a[0] * 3.1 + k, b[2] * 2.3) - 0.5)) / (n + 1),
            c = [0, 1, 2].map(m => a[m] + (b[m] - a[m]) * t),
            // (all that lie at about the same height and near one another go the same way: courses, not crumbs)
            s = Math.floor((c[1] + 2.2 * noise(c[0] / 19, c[2] / 19)) / 5.4),
            w = I.big
              ? 5 * noise(c[0] / 27, c[2] / 27 + k * 3)
              : 1.5 * (hash(s, 7) - 0.5) + 1.5 * noise(c[0] / 7, c[2] / 7 + s * 3),
            g = Math.hypot(c[0] - i.x, c[2] - i.z) || 1;
          L.push([c[0] + ((c[0] - i.x) / g) * w, c[1], c[2] + ((c[2] - i.z) / g) * w]);
        }
        L.push(b);
        return p[1] < q[1] ? L : L.reverse();
      },
      stone = (a, b, c, toward) => {
        let m = b3.cross(b3.sub(b, a), b3.sub(c, a));
        if (Math.hypot(...m) < 1e-4) return;
        m = b3.norm(m);
        const v = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3);
        M.tri(
          a,
          b,
          c,
          mul(layer(...v), Math.min(a[1], b[1], c[1]) < 0 ? 0.7 : 1),
          0,
          0,
          b3.dot(m, toward) < 0 ? mul(m, -1) : m,
        );
      },
      wall = p => {
        let m = b3.norm(b3.cross(b3.sub(p[1], p[0]), b3.sub(p[2], p[0])));
        if (m[1] < 0) m = mul(m, -1);
        // (from the corner between its two longest sides down to the third)
        const l = k => Math.abs(p[(k + 1) % 3][1] - p[(k + 2) % 3][1]),
          k = l(0) <= l(1) && l(0) <= l(2) ? 0 : l(1) <= l(2) ? 1 : 2,
          P = cuts(p[k], p[(k + 1) % 3]),
          Q = cuts(p[k], p[(k + 2) % 3]),
          F = cuts(p[(k + 1) % 3], p[(k + 2) % 3]);
        let a = 1,
          b = 1;
        stone(P[0], P[1], Q[1], m);
        while (a < P.length - 1 || b < Q.length - 1) {
          // (the side that hangs back goes on; the very last strip is cut toward the third side)
          const first = b >= Q.length - 1 || (a < P.length - 1 && (a + 1) / P.length <= (b + 1) / Q.length);
          if (first) (stone(P[a], P[a + 1], Q[b], m), a++);
          else (stone(P[a], Q[b + 1], Q[b], m), b++);
        }
        for (let f = 1; f + 1 < F.length; f++) stone(F[0], F[f], F[f + 1], m);
      };
    const steep = p => Math.abs(b3.norm(b3.cross(b3.sub(p[1], p[0]), b3.sub(p[2], p[0])))[1]);
    const tri = (T, rocky) => {
      const p = T.map(q => at(...q));
      if (Math.max(...p.map(q => q[1])) < -10.6) return;
      // (what is too steep to walk is bare rock, each face by itself; the rest is ground, and round)
      if (rocky) return wall(p);
      const g = T.map(q =>
        num ? num(X(q[0]), Z(q[1])) : y[q[1] * n + q[0]] > 5.2 && trod[q[1] * n + q[0]] < 0.5 ? 0 : 1,
      );
      M.tri(
        ...p,
        T.map(q => soft(...q)),
        6,
        num ? g[0] : Math.round((g[0] + g[1] + g[2]) / 3),
        T.map(q => slope(...q)),
      );
    };
    for (let b = 0; b < n - 1; b++)
      for (let a = 0; a < n - 1; a++) {
        if (I.edge !== undefined && (b + 0.5 - far) * CELL > I.edge) continue;
        const two = halves(N, a, b),
          S = two.map(t => steep(t.map(q => at(...q)))),
          // (both halves are the same, rock or ground, unless one lies level and the other stands)
          both = (S[0] + S[1]) / 2 < 0.7,
          apart = Math.abs(S[0] - S[1]) > 0.42;
        two.forEach((t, k) => {
          // (and no tongue of grass hangs down a wall)
          const L = t.map(([u, v]) => y[v * n + u]);
          tri(t, (apart ? S[k] < 0.7 : both) || (S[k] < 0.87 && Math.max(...L) - Math.min(...L) > (3.4 * CELL) / 4));
        });
      }
    for (const W of I.ways) if (W.under) roof(M, i, N, W, layer);
    for (const S of I.spans) span(M, i, S, layer, green);
  };
  // so many places along a line, evenly: [x, z, height, the way it goes, how far along by its corners]
  const walk = (L, step) => {
    const out = [];
    for (let k = 1; k < L.length; k++) {
      const [a, b, y0] = L[k - 1],
        [c, d, y1] = L[k],
        l = Math.hypot(c - a, d - b),
        m = Math.max(1, Math.round(l / step));
      for (let j = k === 1 ? 0 : 1; j <= m; j++) {
        const t = j / m;
        out.push([a + (c - a) * t, b + (d - b) * t, y0 + (y1 - y0) * t, [(c - a) / l, (d - b) / l], k - 1 + t]);
      }
    }
    return out;
  };
  // the rock over a tunnel: outside as the hill was, inside a vault from wall to wall
  const roof = (M, i, N, W, layer) => {
    // (and only where the hill is higher than the vault)
    const S = walk(W.p, 4).filter(q => q[4] >= W.under[0] && q[4] <= W.under[1] && read(N, N.raw, q[0], q[1]) > q[2] + W.high * 0.72), // prettier-ignore
      ACROSS = 10,
      half = W.w + (9 * N.CELL) / 4;
    // (a vault higher than the hill all the way: the way lies open, and there is nothing to put over it)
    if (S.length < 2) return;
    const R = S.map((q, k) => {
      const p = S[Math.max(0, k - 1)],
        r = S[Math.min(S.length - 1, k + 1)],
        d = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1,
        s = [-(r[1] - p[1]) / d, (r[0] - p[0]) / d]; // (to its left)
      return Array.from({ length: ACROSS + 1 }, (_, m) => {
        const u = (m / ACROSS) * 2 - 1,
          x = q[0] + s[0] * u * half,
          z = q[1] + s[1] * u * half,
          // (where another passage opens into this one, or a room, the higher of the two vaults: or this one's side would hang before it like a curtain)
          up = Math.max(...N.I.ways.map(O => {
              if (!O.under) return -99;
              const [far, at, y] = near(x, z, O.p),
                wall = far / (O.w + N.CELL);
              if (wall >= 1 || at < O.under[0] - 0.02 || at > O.under[1] + 0.02) return O === W ? q[2] - 2 : -99;
              return y - 2 + (O.high + 2) * Math.sqrt(1 - wall ** 3);
            })) + 1.3 * noise(x / 6, z / 6), // prettier-ignore
          top = Math.max(read(N, N.raw, x, z), q[2] + W.high + 3.5);
        return { x: i.x + x, z: i.z + z, up: Math.min(up, top - 3), top };
      });
    });
    const face = (a, b, c, d, shade, out) => {
      const m = b3.norm(b3.cross(b3.sub(b, a), b3.sub(d, a))),
        v = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4);
      M.quad(a, b, c, d, mul(layer(...v), shade), 0, 0, b3.dot(m, out) < 0 ? mul(m, -1) : m);
    };
    const T = q => [q.x, q.top, q.z],
      U = q => [q.x, q.up, q.z];
    for (let k = 0; k + 1 < R.length; k++)
      for (let m = 0; m < ACROSS; m++) {
        const [a, b, c, d] = [R[k][m], R[k][m + 1], R[k + 1][m + 1], R[k + 1][m]];
        // (over the walls the hill itself is there already)
        if (m > 0 && m < ACROSS - 1) face(T(a), T(b), T(c), T(d), 1, [0, 1, 0]);
        else face(T(a), T(b), T(c), T(d), 1, [0, 1, 0]);
        face(U(a), U(d), U(c), U(b), 0.5, [0, -1, 0]);
      }
    // its two mouths: from the vault up to the top of the rock
    for (const k of [0, R.length - 1]) {
      const w = S[k][3],
        o = k ? [w[0], 0, w[1]] : [-w[0], 0, -w[1]];
      for (let m = 0; m < ACROSS; m++) face(U(R[k][m]), U(R[k][m + 1]), T(R[k][m + 1]), T(R[k][m]), 0.95, o);
    }
  };
  // a bridge that nobody built: from one place to another, thick in the middle, thicker at its ends, level enough on top to walk
  const span = (M, i, { from, to, w, thick, bow }, layer, green) => {
    const n = Math.max(6, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 5)),
      l = Math.hypot(to[0] - from[0], to[1] - from[1]),
      d = [(to[0] - from[0]) / l, (to[1] - from[1]) / l],
      s = [-d[1], d[0]],
      R = Array.from({ length: n + 1 }, (_, k) => {
        // (it reaches a little into the rock at either end)
        const t = -0.09 + (k / n) * 1.18,
          e = Math.abs(t * 2 - 1),
          y = from[2] + (to[2] - from[2]) * clamp(t) + bow * Math.sin(clamp(t) * Math.PI) - 0.15,
          x = from[0] + (to[0] - from[0]) * t,
          z = from[1] + (to[1] - from[1]) * t,
          hw = w * (0.82 + 0.4 * e * e) + 1.2 * noise(x / 9, z / 9),
          deep = thick * (0.55 + 1.3 * e ** 3);
        return [
          [-1, 0],
          [-0.55, 0.5],
          [0, 0.7],
          [0.55, 0.4],
          [1, 0],
          [0.8, -0.55],
          [0, -1],
          [-0.8, -0.6],
        ].map(([u, v], m) => [
          // prettier-ignore
          i.x + x + s[0] * u * hw + 0.6 * noise(k * 1.7, m),
          y + (v >= 0 ? v - 0.6 : v * deep),
          i.z + z + s[1] * u * hw,
        ]);
      });
    for (let k = 0; k < n; k++)
      for (let m = 0; m < 8; m++) {
        const e = (m + 1) % 8,
          q = [R[k][m], R[k][e], R[k + 1][e], R[k + 1][m]],
          c = [0, 1, 2].map(a => (q[0][a] + q[1][a] + q[2][a] + q[3][a]) / 4),
          mid = [0, 1, 2].map(a => (R[k][0][a] + R[k][4][a] + R[k + 1][6][a]) / 3);
        let o = b3.norm(b3.cross(b3.sub(q[1], q[0]), b3.sub(q[3], q[0])));
        if (b3.dot(o, b3.sub(c, mid)) < 0) o = mul(o, -1);
        const top = m < 4;
        M.quad(...q, top ? mix(green, layer(...c), 0.35) : mul(layer(...c), 0.86), top ? 6 : 0, 0, o);
      }
  };
  return {
    LAND,
    FOOT,
    // an island that was there before: its ground as it was, and how far out a place is
    lay,
    before: (id, f, o) => (flat.set(id, f), out.set(id, o)),
    h,
    drawn,
    over,
    shore,
    dress,
    draw,
    block,
    walk,
    near,
    BIG,
    // how far inside the shore a place is, on those of shores.js
    inside: (id, x, z) => read(net(id), net(id).deep, x, z),
    noise,
    // how far from the nearest way
    off: (id, x, z) => Math.min(1e9, ...LAND[id].ways.map(W => near(x, z, W.p)[0] - W.w)),
    // whether a place is on a way, and how steep the land is there (for what grows)
    trod: (id, x, z) => read(net(id), net(id).trod, x, z),
    steep: (id, x, z) => {
      const e = 3;
      return Math.hypot(h(id, x + e, z) - h(id, x - e, z), h(id, x, z + e) - h(id, x, z - e)) / (2 * e);
    },
  };
})();
