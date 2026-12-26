// The two islands that came later: Cold Comfort, where it is always winter, and Soggy Bottom, a marsh with lily pads one can walk on. land.js knows where they lie and asks here how their land rises (B3_MORE.rise) and what stands on them (B3_MORE.build). Author: wingnut.
"use strict";
// Where things are. One table for all nine: how wide an island is, what stands where on it, which ways lead there and what the signs say. Everything that is built or done at a place of its own asks here, so that an island can be laid out anew in one place. [toward the water, across] on those marked uv, else plainly [x, z], always from the middle of the island.
// ways: lines to walk along (stones are laid on them, with a lamp now and then, and nothing grows there). signs: a post with a name on it. props: what stands about, a model by its name (tools/blender/wares.py), its size and which way it looks. clear: [where, how far round]: nothing grows there either.
const PLAN = {
  hearth: {
    r: 160,
    POLES: [
      [-40, -20],
      [30, -36],
      [47, 14],
      [15, 47],
      [-42, 33],
    ],
    GARDEN: [-104, -14],
    LINE: [-110, 20, -92, 32],
    HOME: [-83, -50],
    COTTAGE: [53, -65],
    VAN: [84, 34],
    TABLE: [18, -88],
    BOARD: [24, 98],
    BOARD_YAW: 0.35, // (it looks at whoever comes up from the water)
    STALL: [-58, 64],
    TREE: [-30, -58],
    ways: [
      [
        [0, 74],
        [-26, 76],
        [-46, 78],
      ],
      [
        [0, 88],
        [14, 90],
      ],
      [
        [-10, -6],
        [-34, -24],
        [-58, -40],
      ],
      [
        [-58, -40],
        [-78, -32],
        [-90, -20],
      ],
      [
        [10, -8],
        [40, -24],
        [68, -22],
      ],
      [
        [2, -14],
        [6, -42],
        [14, -72],
      ],
      [
        [12, 4],
        [36, 14],
        [58, 24],
      ],
      [
        [0, 60],
        [30, 70],
        [54, 84],
      ],
    ],
    signs: [
      ["Home", -48, -40],
      ["The cottage", 50, -34],
      ["Cards and bug battles", 0, -60],
      ["Madam Tuppence", -34, 68],
      ["Bobobson's van", 50, 10],
      ["The garden", -84, -40],
      ["The pond", 40, 66],
    ],
    props: [
      ["w_well", -22, 18, 0.95, 0.6],
      ["w_bench", -10, 52, 0.95, -1.57],
      ["w_bench", 40, -80, 0.95, 2.4],
      ["w_lilypond", 66, 92, 1.5, 0],
      ["w_bench", 54, 100, 0.95, -2.2],
      ["w_picnic", 86, 78, 1.1, 0.4],
      ["w_scarecrow", -86, -8, 0.95, 0.9],
      ["w_beehive", -24, -112, 0.95, 0.3],
      ["w_beehive", -12, -116, 0.95, -0.2],
      ["w_swing", 124, -14, 1.0, -1.2],
      ["w_flag", 9, 122, 1.0, 0],
    ],
    clear: [
      [0, 0, 26],
      [-76, -84, 40],
      [91, -57, 42],
      [84, 34, 41],
      [18, -88, 24],
      [24, 98, 14],
      [-58, 64, 30],
      [66, 92, 16],
      [86, 78, 12],
    ],
  },
  palm: {
    r: 120,
    uv: 1,
    WRECK: [-60, 40],
    SHADE: [44, -46],
    BALL: [34, 26],
    ways: [
      [
        [6, 0],
        [-18, 10],
        [-42, 26],
      ],
      [
        [24, 0],
        [32, -16],
        [38, -32],
      ],
    ],
    signs: [
      ["The wreck", -30, 26],
      ["The shade", 26, -24],
      ["The ball", 40, 14],
    ],
    props: [
      ["w_surfboard", 62, -58, 1.0, 0.4],
      ["w_deckchair", 58, -36, 1.0, 1.0],
      ["w_hammock", -26, -52, 1.0, 0.9],
      ["w_castle", 80, 44, 1.0, 0.3],
      ["w_drums", 4, 58, 0.9, 2.2],
    ],
    clear: [
      [-60, 40, 26],
      [44, -46, 18],
      [34, 26, 24],
    ],
  },
  pine: {
    r: 165,
    uv: 1,
    CAMP: [72, -60],
    ways: [
      [
        [44, 0],
        [54, -20],
        [62, -44],
      ],
      [
        [0, 6],
        [-28, 30],
        [-58, 48],
      ],
    ],
    signs: [
      ["The camp", 46, -30],
      ["The top", 22, 9],
      ["The mushroom ring", -34, 48],
    ],
    props: [
      ["w_telescope", 8, 14, 1.0, 2.0],
      ["w_bench", -4, -16, 0.95, 2.6],
      ["w_mushroom", -72, 58, 1.0, 0],
      ["w_mushroom", -84, 42, 0.8, 1],
      ["w_mushroom", -58, 72, 0.7, 2],
      ["w_mushroom", -86, 68, 0.9, 3],
      ["w_gnome", -70, 50, 0.9, 0.8],
    ],
    clear: [
      [72, -60, 24],
      [-72, 58, 22],
      [0, 0, 20],
    ],
  },
  ember: {
    r: 135,
    uv: 1,
    RING: [-92, 0],
    ways: [
      [
        [92, 0],
        [80, 42],
        [44, 78],
        [-6, 90],
        [-56, 70],
        [-88, 22],
        [-92, 10],
      ],
    ],
    signs: [
      ["A ring of stones", -78, 34],
      ["The rim", 74, -8],
    ],
    props: [],
    clear: [[-92, 0, 16]],
  },
  lantern: {
    r: 130,
    uv: 1,
    ARCH: [-12, 0],
    ways: [
      [
        [14, 0],
        [-2, 0],
      ],
      [
        [10, 4],
        [4, 40],
        [-20, 62],
      ],
      [
        [10, -4],
        [2, -44],
        [-26, -66],
      ],
    ],
    signs: [
      ["The arch", 20, 10],
      ["The bells", 14, 34],
      ["The still water", 12, -36],
    ],
    props: [
      ["w_lilypond", -40, -76, 1.4, 0],
      ["w_bench", -22, -86, 0.95, -0.6],
      ["w_snowglobe", -34, 74, 1.1, 0.4],
    ],
    clear: [
      [-12, 0, 20],
      [-40, -76, 18],
      [-34, 74, 12],
    ],
  },
  loose: {
    r: 135,
    uv: 1,
    MILL: [-34, -62],
    BENCH: [4, -42],
    NUT: [-66, 34],
    SHOP: [-10, 52],
    CRAFTS: [22, 64],
    TUB: [26, -62],
    FLARES: -96,
    ways: [
      [
        [30, 0],
        [16, 18],
        [8, 34],
      ],
      [
        [30, 0],
        [20, -18],
        [12, -34],
      ],
      [
        [12, -34],
        [-6, -46],
        [-20, -54],
      ],
      [
        [2, 0],
        [-22, 10],
        [-46, 26],
      ],
    ],
    signs: [
      ["The workshop", 24, 24],
      ["The bench", 26, -26],
      ["The mill", -12, -38],
      ["The big one", -30, 26],
    ],
    props: [
      ["w_telescope", -88, -30, 1.0, 0.4],
      ["w_clock", 44, 40, 0.9, 1.2],
      ["w_gramophone", 14, -56, 0.9, 0.9],
    ],
    clear: [
      [-34, -62, 24],
      [4, -42, 14],
      [-66, 34, 24],
      [-10, 52, 36],
      [22, 64, 10],
      [26, -62, 12],
    ],
  },
  marsh: {
    r: 140,
    HUT: [-12, -62],
    ways: [
      [
        [0, 4],
        [0, -30],
      ],
      [
        [4, 0],
        [22, -14],
        [33, -20],
      ],
      [
        [-4, 0],
        [-24, -4],
        [-37, -8],
      ],
      [
        [4, 40],
        [34, 44],
        [46, 44],
      ],
      [
        [-4, 54],
        [-34, 58],
        [-46, 58],
      ],
    ],
    signs: [
      ["The hut", 8, -30],
      ["The large pool", 26, -4],
      ["The frogs", -26, 8],
    ],
    props: [
      ["w_bench", 16, 24, 0.95, -0.6],
      ["w_drums", -20, 34, 0.9, 1.0],
      ["w_picnic", 76, 6, 1.1, 0.2],
    ],
    clear: [[76, 6, 10]],
  },
  frost: {
    r: 135,
    POND: [32, -46, 32],
    HILL: [-54, -42],
    IGLOO: [-16, 56],
    SPRING: [-78, 32],
    HOOP: [40, 72],
    ways: [
      [
        [52, 8],
        [44, -6],
        [40, -14],
      ],
      [
        [8, 2],
        [-6, 24],
        [-14, 38],
      ],
      [
        [-14, 38],
        [-40, 40],
        [-64, 34],
      ],
      [
        [2, -2],
        [-20, -16],
        [-32, -26],
      ],
    ],
    signs: [
      ["The ice", 56, -2],
      ["The igloo", 6, 36],
      ["The warm spring", -52, 48],
      ["The hill", -14, -24],
    ],
    props: [
      ["w_bench", 60, -14, 0.95, -2.6],
      ["w_bench", 4, -20, 0.95, 2.0],
      ["w_snowglobe", 64, 40, 1.2, 0.4],
    ],
    clear: [
      [32, -46, 38],
      [-16, 56, 22],
      [-78, 32, 16],
      [40, 72, 14],
      [64, 40, 10],
    ],
  },
  high: {
    r: 145,
    SHOP: [-54, -32, 0.35],
    SHED: [-6, -80, 0],
    HOUSE: [46, -34, 0],
    TOWER: [78, -58],
    LOUNGE: [-40, 74],
    HEAP: [86, 30],
    BED: [14, 24],
    LADY: [4, 46],
    ways: [
      [
        [-46, 14],
        [-46, 2],
        [-44, -2],
      ],
      [
        [-6, -2],
        [-10, -34],
        [-8, -62],
      ],
      [
        [-22, 6],
        [-30, 32],
        [-38, 58],
      ],
      [
        [4, 2],
        [18, 4],
        [36, 6],
      ],
      [
        [36, 6],
        [66, -4],
        [78, -34],
        [80, -56],
      ],
    ],
    signs: [
      ["Mossy's", -30, 0],
      ["The shed", 2, -56],
      ["The garden", 10, 12],
      ["The lounge", -22, 54],
      ["The big lamp", 72, -42],
    ],
    props: [
      ["w_hammock", -96, 60, 1.0, 0.7],
      ["w_picnic", 20, 92, 1.1, 0.3],
    ],
    clear: [
      [-54, -32, 34],
      [-6, -80, 28],
      [46, -34, 32],
      [78, -58, 24],
      [-40, 74, 26],
      [36, 40, 44],
      [20, 92, 12],
    ],
  },
};
const GREEN_AT = PLAN.high;
const B3_MORE = (() => {
  const H = b3.hex,
    { mix, mul } = b3,
    TAU = Math.PI * 2,
    sm = (a, b, v) => (a < b ? b3.smooth(a, b, v) : 1 - b3.smooth(b, a, v));
  // from the middle of its island, plainly by x and z
  const { POND, HILL, IGLOO, SPRING, HOOP } = PLAN.frost, // (POND: the ice, where, and how far across)
    // the pools of Soggy Bottom
    POOLS = [
      [-31, -4, 18],
      [27, -17, 22],
      [-10, -44, 15],
      [36, 26, 12],
      [-37, 35, 11],
    ],
    // the pads one can stand on: [x, z, how far across]
    PADS = [
      [13.5, -20, 3.6],
      [20, -25, 3.3],
      [27, -28, 3.7],
      [34, -24, 3.4],
      [40, -17, 3.8],
      [30, -12, 4.4],
      [21, -9, 3.2],
      [27, -20, 3.4],
      [-22, -8, 3.4],
      [-29, -11, 3.5],
      [-37, -9, 3.6],
      [-42, -2, 3.3],
      [-35, 2, 3.8],
      [-27, 3, 3.3],
      [-10, -36, 3.2],
      [-10, -44, 4.0],
      [-14, -51, 3.2],
      [34, 24, 3.6],
      [-36, 34, 3.4],
    ],
    HUT = PLAN.marsh.HUT;
  // (the pools were nearer each other once. Each goes out from the middle with the pads that are on it, which stay as far apart as one can leap)
  {
    const by = PADS.map(p => POOLS.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]) - q[2])).map(d =>
        d.indexOf(Math.min(...d)),
      ),
      to = POOLS.map(q => [q[0] * 0.66, q[1] * 0.66]);
    PADS.forEach((p, k) => {
      p[0] += to[by[k]][0];
      p[1] += to[by[k]][1];
    });
    POOLS.forEach((q, k) => {
      q[0] += to[k][0];
      q[1] += to[k][1];
      q[2] *= 1.25;
    });
  }
  // small ones between those that lie apart, and out to the bank: nobody can leap over what has no ground
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 0],
    [1, 7],
    [7, 5],
    [8, 9],
    [9, 10],
    [10, 11],
    [11, 12],
    [12, 13],
    [13, 8],
    [14, 15],
    [15, 16],
  ]) {
    const p = PADS[a],
      q = PADS[b],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      gap = l - p[2] - q[2];
    if (gap < -0.9) continue;
    const n = Math.ceil((gap + 1.8) / 3.6);
    for (let k = 0; k < n; k++) {
      const d = p[2] + ((k + 0.5) / n) * gap;
      PADS.push([p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l, 2.3]);
    }
  }
  for (const [a, n] of [
    [0, 1],
    [4, 1],
    [6, 1],
    [8, 0],
    [11, 0],
    [13, 0],
    [14, 2],
    [16, 2],
    [17, 3],
    [18, 4],
  ]) {
    const p = PADS[a],
      c = POOLS[n],
      l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1,
      u = [(p[0] - c[0]) / l, (p[1] - c[1]) / l];
    for (let d = l + p[2] + 1; d < c[2] * 0.93; d += 3.4) PADS.push([c[0] + u[0] * d, c[1] + u[1] * d, 2.3]);
  }
  const wet = (x, z) => {
    let k = 0;
    for (const [a, b, r] of POOLS) k = Math.max(k, sm(1, 0.7, Math.hypot(x - a, z - b) / r));
    return k;
  };
  const rise = {
    frost: (d, x, z) => {
      const q = Math.hypot(x - HILL[0], z - HILL[1]),
        y = 25 * sm(64, 6, q) + 1.6 * sm(0.75, 0.3, d) + 0.7 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.13),
        p = sm(POND[2] * 1.5, POND[2] * 0.95, Math.hypot(x - POND[0], z - POND[1]));
      return y * (1 - p) + 0.9 * p;
    },
    marsh: (d, x, z) => (0.5 + 0.55 * Math.sin(x * 0.17) * Math.cos(z * 0.15)) * sm(0.8, 0.5, d) - 7.4 * wet(x, z),
  };
  rise.high = (d, x, z) =>
    1.1 * sm(0.75, 0.35, d) +
    0.35 * Math.sin(x * 0.12 + 2) * Math.cos(z * 0.14) * sm(0.8, 0.5, d) +
    3.2 * sm(26, 9, Math.hypot(x - PLAN.high.TOWER[0], z - PLAN.high.TOWER[1]));
  const build = {
    // High Tide: what is built and grown there is green.js; here it has its trees round it, and is told where nobody can walk
    high: (M, i, { f, trunk, K }) => {
      // (dice of its own: those that all share fall otherwise by night, and the trees would stand elsewhere)
      const r = b3.rnd(42),
        strew = (n, a, b, fn) => {
          for (let k = 0; k < n; k++) {
            const w = ((k + r() * 0.8) / n) * TAU * 3.7,
              d = i.r * (a + (b - a) * Math.sqrt(r())),
              x = i.x + Math.cos(w) * d,
              z = i.z + Math.sin(w) * d,
              n0 = M.stands.length;
            fn(x, z, f(x, z));
            M.stands.length = n0;
          }
        };
      const any = L => L[(r() * L.length) | 0],
        c = (a, k, u, v) => [
          i.x + a[0] + Math.cos(k) * u + Math.sin(k) * v,
          i.z + a[1] - Math.sin(k) * u + Math.cos(k) * v,
        ],
        G = GREEN_AT;
      for (const u of [-11, -5.5, 0, 5.5, 11])
        for (const v of [-5, 1.5]) M.stands.push([...c(G.SHOP, G.SHOP[2], u, v), 4.4]);
      for (const u of [-15, -10, -5, 0, 5, 10, 15]) M.stands.push([i.x + G.SHED[0] + u, i.z + G.SHED[1] + 7, 2.6]);
      for (const u of [-16, 16])
        for (const v of [-4, 2]) M.stands.push([i.x + G.SHED[0] + u, i.z + G.SHED[1] + v, 1.8]);
      M.stands.push([i.x + G.TOWER[0], i.z + G.TOWER[1], 10.5]);
      const clear = (x, z, w) => {
        const u = x - i.x,
          v = z - i.z;
        return (
          !B3_MORE.taken(i, x, z, w) &&
          !(w > 2 && v > G.LOUNGE[1] - 10 && u > G.LOUNGE[0] - 30 && u < G.LOUNGE[0] + 60) &&
          !(Math.abs(v - u * -0.27) < 9 + w && u < 0)
        );
      };
      strew(
        58,
        0.25,
        0.8,
        (x, z, y) => {
          if (!clear(x, z, 3)) return;
          if (r() < 0.4) K.palm(M, x, z, 0.95 + r() * 0.4, { y });
          else K.leafy(M, x, z, 0.8 + r() * 0.4, mix(H(0x4c9c48), H(0x9cd05c), r()), { y, leaves: 100 });
          trunk(x, z, 1.2);
        },
        10,
      );
      strew(
        26,
        0.2,
        0.82,
        (x, z, y) => clear(x, z, 1) && K.bush(M, x, z, 0.6 + r() * 0.5, H(0x4c9450), { y, leaves: 28 }),
        7,
      );
      strew(
        150,
        0.12,
        0.82,
        (x, z, y) => clear(x, z, -5) && M.tuft(x, z, 1.4 + r() * 1.6, 5, H(0x5ca448), { y, tip: H(0xc8e878) }),
        4,
      );
      strew(
        70,
        0.15,
        0.82,
        (x, z, y) => clear(x, z, -5) && K.flower(M, x, z, any([H(0xff9cd0), H(0xc8a8ff), H(0xffe070), H(0xffffff)]), y),
        4,
      );
    },
    frost: (M, i, { f, strew, trunk, beam, r, lit, K }) => {
      const snow = [1.3, 1.38, 1.52],
        ice = [0.74, 1.12, 1.4],
        blue = H(0x5c9cd0),
        at = (x, z) => [i.x + x, i.z + z];
      // the pond: ice, with the marks of whoever skated there
      const [px, pz] = at(POND[0], POND[1]),
        y0 = f(px, pz) + 0.12;
      M.lathe(
        px,
        pz,
        [
          [POND[2], y0 - 0.5],
          [POND[2], y0],
          [0.2, y0 + 0.02],
        ],
        30,
        ice,
        { kind: 5 },
      );
      for (let k = 0; k < 9; k++) {
        const a = r() * TAU,
          d = r() * POND[2] * 0.6,
          R = 2 + r() * 5,
          n = 10,
          x0 = px + Math.cos(a) * d,
          z0 = pz + Math.sin(a) * d;
        for (let j = 0; j < n; j++) {
          const w = a + j * 0.22,
            p = (q, o) => [x0 + Math.cos(q) * (R + o), y0 + 0.05, z0 + Math.sin(q) * (R + o)];
          if (Math.hypot(p(w, 0)[0] - px, p(w, 0)[2] - pz) > POND[2] - 1) continue;
          M.quad(p(w, 0.14), p(w + 0.22, 0.14), p(w + 0.22, 0), p(w, 0), snow, 0, 0, [0, 1, 0]);
        }
      }
      for (let k = 0; k < 26; k++) {
        const a = (k / 26) * TAU,
          s = 1.1 + r() * 1.3;
        M.ball(px + Math.cos(a) * (POND[2] + 0.8), y0 - 0.1, pz + Math.sin(a) * (POND[2] + 0.8), s, s * 0.7, s, snow, {
          seg: 7,
          rows: 4,
        });
        M.stands.pop();
      }
      // an igloo, its door to the water
      {
        const [x, z] = at(...IGLOO),
          y = f(x, z) - 0.4,
          R = 8.4,
          rows = 6,
          seg = 16;
        for (let j = 0; j < rows; j++)
          for (let k = 0; k < seg; k++) {
            const a0 = ((k + (j % 2) * 0.5) / seg) * TAU,
              a1 = a0 + (TAU / seg) * 0.95,
              e0 = (j / rows) * 1.45,
              e1 = e0 + (1.45 / rows) * 0.93,
              mid = (a0 + a1) / 2;
            if (j < 3 && Math.abs(Math.atan2(Math.sin(mid - Math.PI / 2), Math.cos(mid - Math.PI / 2))) < 0.42)
              continue;
            const p = (a, e) => [
                x + Math.cos(a) * Math.cos(e) * R,
                y + Math.sin(e) * R * 0.92,
                z + Math.sin(a) * Math.cos(e) * R,
              ],
              n = b3.norm([Math.cos(mid) * Math.cos(e0), Math.sin(e0), Math.sin(mid) * Math.cos(e0)]);
            M.quad(
              p(a1, e0),
              p(a0, e0),
              p(a0, e1),
              p(a1, e1),
              mix(snow, ice, 0.12 + ((j * 7 + k * 3) % 5) * 0.06),
              0,
              0,
              n,
            );
          }
        M.ball(x, y, z, R * 0.965, R * 0.885, R * 0.965, mul(blue, 0.75), { seg: 18, rows: 7, half: true });
        M.stands.pop();
        for (let j = 0; j < 9; j++) {
          const a = Math.PI * (j / 9),
            b = Math.PI * ((j + 0.94) / 9),
            p = (q, u, o = 0) => [x + Math.cos(q) * (3.3 + o), y + Math.sin(q) * (4.6 + o), z + R * 0.78 + u];
          M.quad(p(a, 4.6), p(a, 0), p(b, 0), p(b, 4.6), mix(snow, ice, (j % 3) * 0.1), 0, 0, [
            Math.cos(a),
            Math.sin(a),
            0,
          ]);
          M.quad(p(a, 4.6), p(b, 4.6), p(b, 4.6, -0.8), p(a, 4.6, -0.8), ice, 0, 0, [0, 0, 1]);
        }
        const D = [];
        for (let j = 0; j <= 8; j++)
          D.push([x + Math.cos((Math.PI * j) / 8) * 2.6, y + Math.sin((Math.PI * j) / 8) * 3.9, z + R * 0.78 + 3.6]);
        for (let j = 0; j < 8; j++)
          M.tri(
            [x, y, z + R * 0.78 + 3.6],
            D[j],
            D[j + 1],
            lit ? [1.3, 0.8, 0.35] : H(0x2c4468),
            lit ? 1 : 0,
            0,
            [0, 0, 1],
          );
        M.stands.push([x, z, R + 0.4], [x, z + R * 0.8, 3.6]);
        // a line of flags from it, and a sledge
        beam([x + 9, y, z + 8], [x + 9, y + 9, z + 8], 0.35, 0.25, H(0x8c6040));
        for (let j = 0; j < 7; j++) {
          const q = (j + 0.5) / 7,
            a = [x + 9 - q * 7.6, y + 8.6 - Math.sin(q * Math.PI) * 1.6 + q * 0.4, z + 8 - q * 7];
          M.tri(
            [a[0] - 0.5, a[1], a[2]],
            [a[0] + 0.5, a[1], a[2]],
            [a[0], a[1] - 1.3, a[2]],
            [H(0xe8584c), H(0xf8d050), H(0x58b0e0)][j % 3],
            0,
            0,
            [0, 0, 1],
          );
          M.tri(
            [a[0] + 0.5, a[1], a[2]],
            [a[0] - 0.5, a[1], a[2]],
            [a[0], a[1] - 1.3, a[2]],
            [H(0xe8584c), H(0xf8d050), H(0x58b0e0)][j % 3],
            0,
            0,
            [0, 0, -1],
          );
        }
        const [sx, sz] = [x - 12, z + 6],
          sy = f(sx, sz);
        for (const q of [-1.4, 1.4])
          beam([sx - 4, sy + 0.3, sz + q], [sx + 4.4, sy + 0.4, sz + q], 0.22, 0.2, H(0xc84c44));
        for (let j = 0; j < 4; j++) M.box(sx, sy + 1.1, sz - 1.35 + j * 0.9, 7.4, 0.3, 0.7, H(0xc08a54));
      }
      // three of snow, who all look at the pond
      for (const [u, v, s, c] of [
        [POND[0] + 40, POND[1] + 20, 1, 0xe8584c],
        [POND[0] + 42, POND[1] + 4, 0.8, 0x4c9c60],
        [POND[0] - 30, POND[1] - 26, 1.15, 0x4c78c8],
      ]) {
        const [x, z] = at(u, v),
          y = f(x, z),
          w = Math.atan2(px - x, pz - z),
          F = (a, b, h) => [x + Math.sin(w + a) * b, y + h, z + Math.cos(w + a) * b];
        M.ball(x, y + 2.2 * s, z, 2.9 * s, 2.7 * s, 2.9 * s, snow, { seg: 14, rows: 8 });
        M.ball(x, y + 5.9 * s, z, 2.1 * s, 2.0 * s, 2.1 * s, snow, { seg: 13, rows: 7 });
        M.ball(x, y + 8.8 * s, z, 1.6 * s, 1.55 * s, 1.6 * s, snow, { seg: 12, rows: 7 });
        for (const a of [-0.36, 0.36])
          M.ball(...F(a, 1.45 * s, 9.2 * s), 0.26 * s, 0.26 * s, 0.26 * s, H(0x1c1c28), { seg: 6, rows: 4 });
        for (const h of [5.2, 6.4])
          M.ball(...F(0, 2.0 * s, h * s), 0.26 * s, 0.26 * s, 0.26 * s, H(0x1c1c28), { seg: 6, rows: 4 });
        beam(F(0, 1.4 * s, 8.8 * s), F(0, 3.4 * s, 8.6 * s), 0.34 * s, 0.05, H(0xff8c34));
        for (const a of [-1.5, 1.5]) beam(F(a, 1.8 * s, 6.2 * s), F(a, 4.4 * s, 7.4 * s), 0.17 * s, 0.09, H(0x6c4a34));
        M.lathe(
          x,
          z,
          [
            [1.75 * s, y + 7.4 * s],
            [2.05 * s, y + 7.75 * s],
            [1.75 * s, y + 8.1 * s],
          ],
          12,
          H(c),
        );
        M.lathe(
          x,
          z,
          [
            [1.5 * s, y + 10 * s],
            [1.3 * s, y + 10.4 * s],
            [1.1 * s, y + 11.6 * s],
            [0.2, y + 11.9 * s],
          ],
          10,
          H(c),
        );
        trunk(x, z, 2.6 * s);
      }
      // the warm spring, in stones, with steam over it (isles more.js)
      {
        const [x, z] = at(...SPRING),
          y = f(x, z);
        M.lathe(
          x,
          z,
          [
            [7, y - 0.4],
            [7, y + 0.25],
            [0.2, y + 0.25],
          ],
          22,
          H(0x58c8d8),
          { kind: 5 },
        );
        for (let k = 0; k < 15; k++) {
          const a = (k / 15) * TAU;
          M.rock(x + Math.cos(a) * 7.6, z + Math.sin(a) * 7.6, 1.6 + r() * 0.9, 1.2 + r(), H(0x8c92a4), {
            y,
            kit: false,
          });
        }
        M.stands.length -= 15;
      }
      // needles of ice on the hill, and a hoop of it one can walk through
      for (let k = 0; k < 13; k++) {
        const a = k * 2.4,
          d = 6 + (k % 5) * 8,
          [x, z] = at(HILL[0] + Math.cos(a) * d, HILL[1] + Math.sin(a) * d);
        K.crystal(M, x, z, 0.8 + r() * 0.9, mix(ice, H(0xd8f4ff), r()), { y: f(x, z), kind: lit ? 1 : 5 });
        trunk(x, z, 1.4);
      }
      {
        const [x, z] = at(...HOOP),
          y = f(x, z) - 0.5,
          q = k => [x + Math.cos(Math.PI * k) * 7.4, y + Math.sin(Math.PI * k) * 12, z];
        for (let k = 0; k < 16; k++)
          beam(
            q(k / 16),
            q((k + 1.1) / 16),
            1.5 - 0.5 * Math.sin((Math.PI * k) / 16),
            1.5 - 0.5 * Math.sin((Math.PI * (k + 1)) / 16),
            mix(ice, snow, (k % 3) * 0.2),
            5,
            7,
            k,
          );
        trunk(x + 7.4, z, 1.6);
        trunk(x - 7.4, z, 1.6);
      }
      const clear = (x, z, w) =>
        Math.hypot(x - px, z - pz) < POND[2] + w ||
        [IGLOO, SPRING, HOOP, [IGLOO[0] - 12, IGLOO[1] + 6]].some(
          q => Math.hypot(x - i.x - q[0], z - i.z - q[1]) < 11 + w,
        );
      strew(
        20,
        0.28,
        0.79,
        (x, z, y) => {
          if (clear(x, z, 3)) return;
          K.pine(M, x, z, 0.8 + r() * 0.8, mix(H(0x9cc4cc), snow, 0.35 + r() * 0.65), { y, leaves: 15 });
          trunk(x, z, 1);
        },
        9,
      );
      strew(30, 0.2, 0.84, (x, z, y) => {
        if (clear(x, z, 1)) return;
        const s = 1 + r() * 2.2;
        M.ball(x, y - 0.2, z, s * 1.3, s * 0.6, s, snow, { seg: 9, rows: 4 });
      });
      strew(
        10,
        0.4,
        0.8,
        (x, z, y) =>
          !clear(x, z, 1) && K.bush(M, x, z, 0.6 + r() * 0.3, H(0x5c9c78), { y, leaves: 20, dots: H(0xe84850) }),
      );
    },
    marsh: (M, i, { f, strew, trunk, beam, r, lit, K, SEA }) => {
      const at = (x, z) => [i.x + x, i.z + z],
        wood = H(0x9c7450),
        reed = H(0x7c9c48),
        any = L => L[(r() * L.length) | 0];
      // the pads: a leaf with a nick in it, its edge turned up. They bear whoever stands on them
      const pad = (x, z, R, y, c, turn) => {
        const n = 22,
          a = k => turn + 0.2 + (TAU - 0.4) * (k / n),
          p = (k, d, u) => [x + Math.cos(a(k)) * d, y + u, z + Math.sin(a(k)) * d];
        for (let k = 0; k < n; k++) {
          const q = mul(c, k % 4 === 0 ? 0.82 : 1);
          M.tri([x, y, z], p(k + 1, R * 0.86, 0), p(k, R * 0.86, 0), q, 0, 0, [0, 1, 0]);
          M.quad(
            p(k + 1, R * 0.86, 0),
            p(k + 1, R, 0.5),
            p(k, R, 0.5),
            p(k, R * 0.86, 0),
            mul(c, 1.16),
            0,
            0,
            [0, 1, 0],
          );
          M.quad(p(k, R, 0.5), p(k + 1, R, 0.5), p(k + 1, R * 0.8, -1.4), p(k, R * 0.8, -1.4), mul(c, 0.6), 0, 0, [
            Math.cos(a(k)),
            0,
            Math.sin(a(k)),
          ]);
        }
      };
      const bloom = (x, z, y, s, c) => {
        for (const [n, l, t, o] of [
          [9, 2.4, 0.5, 0],
          [7, 2.0, 0.95, 0.35],
          [5, 1.5, 1.25, 0.7],
        ])
          for (let k = 0; k < n; k++) {
            const a = (k / n) * TAU + o,
              q = (d, w, u) => [x + Math.cos(a + w) * d * s, y + u * s, z + Math.sin(a + w) * d * s],
              tip = q(l * Math.cos(t), 0, l * Math.sin(t) + 0.3),
              m = q(l * 0.55 * Math.cos(t * 0.7), 0.3, l * 0.5 * Math.sin(t * 0.8)),
              w = q(l * 0.55 * Math.cos(t * 0.7), -0.3, l * 0.5 * Math.sin(t * 0.8)),
              e = [Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4];
            M.quad([x, y, z], w, tip, m, mul(c, o ? 1.05 : 0.92), 0, 0, e);
            M.quad([x, y, z], m, tip, w, mul(c, 0.86), 0, 0, e);
          }
        M.ball(x, y + 0.7 * s, z, 0.6 * s, 0.6 * s, 0.6 * s, lit ? [1.4, 1.1, 0.4] : H(0xffd850), {
          seg: 7,
          rows: 4,
          kind: lit ? 1 : 0,
        });
      };
      PADS.forEach(([u, v, R], k) => {
        const [x, z] = at(u, v);
        pad(x, z, R, SEA + 1.1, mix(H(0x4c9c48), H(0x7cc054), (k % 4) / 3), k * 1.3);
        if (k % 3 === 1)
          bloom(
            x + Math.cos(k * 1.3 + 3) * R * 0.75,
            z + Math.sin(k * 1.3 + 3) * R * 0.75,
            SEA + 1.3,
            0.8,
            [H(0xff9cc4), H(0xfff0f4), H(0xc8a8ff)][k % 3 ? (k >> 1) % 3 : 0],
          );
      });
      // small ones that don't, and what grows out of the water
      for (const [u, v, R] of POOLS) {
        for (let k = 0; k < R * 1.3; k++) {
          const a = r() * TAU,
            d = R * (0.2 + 0.62 * Math.sqrt(r())),
            [x, z] = at(u + Math.cos(a) * d, v + Math.sin(a) * d);
          if (PADS.some(p => Math.hypot(i.x + p[0] - x, i.z + p[1] - z) < p[2] + 1.8)) continue;
          const s = 0.7 + r() * 0.9;
          M.lathe(
            x,
            z,
            [
              [s, SEA + 0.12],
              [0.1, SEA + 0.18],
            ],
            9,
            mix(H(0x5ca850), H(0x8cc860), r()),
            { kind: 2 },
          );
          if (r() < 0.18) bloom(x, z, SEA + 0.2, 0.45, any([H(0xffc0d8), H(0xfff4e8)]));
        }
        for (let k = 0; k < R * 1.5; k++) {
          const a = r() * TAU,
            d = R * (0.84 + r() * 0.2),
            [x, z] = at(u + Math.cos(a) * d, v + Math.sin(a) * d),
            y = Math.max(SEA - 0.4, f(x, z) - 0.2),
            h = 4 + r() * 4,
            l = (r() - 0.5) * 1.4;
          if (Math.abs(x - i.x) < 5 && z > i.z) continue;
          for (let j = 0; j < 4; j++) {
            const w = r() * TAU,
              o = 0.5 + r() * 1.8;
            M.tri(
              [x - 0.16, y, z],
              [x + 0.16, y, z],
              [x + Math.cos(w) * o, y + h * (0.6 + r() * 0.4), z + Math.sin(w) * o],
              mix(reed, H(0xc0c868), r()),
              2,
              [0, 0, 1],
              [0, 0.6, 0.8],
            );
          }
          if (k % 2) {
            beam([x, y, z], [x + l, y + h, z], 0.1, 0.09, reed, 0, 5);
            beam([x + l, y + h, z], [x + l * 1.2, y + h + 1.7, z], 0.32, 0.3, H(0x7c4c30), 0, 6);
          }
        }
      }
      // a hut on legs over the edge of the middle pool, and a way of boards to it
      {
        const [x, z] = at(...HUT),
          y = Math.max(f(x, z), 1) + 3.2,
          w = H(0xb48858),
          // (all of it said in its first measure, and made half as large again about the middle of its floor: one stands up in it)
          K = 1.5,
          X = v => x + (v - x) * K,
          Y = v => y + (v - y) * K,
          Z = v => z + (v - z) * K,
          N = {
            box: (a, b, c, u, v, d, ...o) => M.box(X(a), Y(b), Z(c), u * K, v * K, d * K, ...o),
            ball: (a, b, c, u, v, d, ...o) => M.ball(X(a), Y(b), Z(c), u * K, v * K, d * K, ...o),
            lathe: (a, c, L, ...o) =>
              M.lathe(
                X(a),
                Z(c),
                L.map(([q, h]) => [q * K, Y(h)]),
                ...o,
              ),
            beam: (p, q, u, v, ...o) =>
              beam([X(p[0]), Y(p[1]), Z(p[2])], [X(q[0]), Y(q[1]), Z(q[2])], u * K, v * K, ...o),
          };
        for (const [a, b] of [
          [-6, -5],
          [6, -5],
          [-6, 5],
          [6, 5],
        ])
          N.beam([x + a, y - 9, z + b], [x + a, y + 10.4, z + b], 0.5, 0.42, wood, 0, 8);
        N.box(x, y - 0.6, z, 15, 0.6, 13, mul(w, 0.9));
        for (const [a, b, ww, d, h] of [
          [0, -4.8, 12, 0.6, 8],
          [-5.8, 0, 0.6, 10, 8],
          [5.8, 0, 0.6, 10, 8],
          [-4, 4.8, 4, 0.6, 8],
          [4, 4.8, 4, 0.6, 8],
        ])
          N.box(x + a, y, z + b, ww, h, d, w);
        N.box(x, y + 0.1, z + 4.6, 4, 7, 0.3, lit ? [1.2, 0.8, 0.4] : H(0x4c3428), lit ? 1 : 0);
        // thatch
        for (let j = 0; j < 5; j++)
          N.lathe(
            x,
            z,
            [
              [11.4 - j * 2.1, y + 7.2 + j * 1.9],
              [9.4 - j * 2.0, y + 9.8 + j * 1.9],
            ],
            9,
            mix(H(0xd8b864), H(0xa88844), j % 2 ? 0.5 : 0),
            { flat: true, turn: j * 0.3 },
          );
        N.ball(x, y + 18, z, 1, 1.2, 1, H(0xe8584c), { seg: 8, rows: 5 });
        for (let k = 0; k < 7; k++) {
          const q = (k + 0.5) / 7,
            zz = z + 7 + q * 11;
          N.box(
            x,
            y - 0.7 - (q * Math.max(0, y - 0.9 - f(x, z + 18 * K))) / K,
            zz,
            5,
            0.5,
            1.7,
            mul(wood, 0.9 + (k % 2) * 0.16),
          );
        }
        N.ball(x + 4.4, y + 6.2, z + 6, 0.8, 0.95, 0.8, lit ? [1.5, 1.1, 0.5] : H(0xffe0a0), {
          kind: 1,
          seg: 8,
          rows: 5,
        });
        M.stands.push([x - 4 * K, z, 4.4 * K], [x + 4 * K, z, 4.4 * K], [x, z - 3 * K, 4.4 * K]);
      }
      // boards over the wet, from the way up to the pools
      const planks = (a, b) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.round(l / 1.7),
          yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        for (let k = 0; k <= n; k++) {
          const [x, z] = at(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n);
          M.box(x, Math.max(f(x, z), SEA + 1.4) + 0.05, z, 5.2, 0.4, 1.5, mul(wood, 0.86 + r() * 0.26), 0, 0, yaw);
        }
      };
      for (const w of PLAN.marsh.ways) for (let k = 1; k < w.length; k++) planks(w[k - 1], w[k]);
      planks([33, -20], [35, -24]);
      planks([-15, -62], [-16, -63]);
      const dry = (x, z, w) => wet(x - i.x, z - i.z) < 0.02 && Math.hypot(x - i.x - HUT[0], z - i.z - HUT[1]) > 19 + w;
      // willows: a crown, and what hangs from it
      strew(
        11,
        0.3,
        0.78,
        (x, z, y) => {
          if (!dry(x, z, 3)) return;
          const s = 0.9 + r() * 0.35,
            c = mix(H(0x7cac4c), H(0xa8c860), r());
          K.leafy(M, x, z, s, c, { y, leaves: 80 });
          for (let k = 0; k < 26; k++) {
            const a = (k / 26) * TAU + r() * 0.2,
              d = (4.4 + r() * 3.4) * s,
              h0 = y + (11 + r() * 2) * s,
              h1 = y + (2.6 + r() * 3) * s,
              X = x + Math.cos(a) * d,
              Z = z + Math.sin(a) * d,
              t = [-Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32],
              e = [Math.cos(a), 0.2, Math.sin(a)];
            M.quad(
              [X + t[0], h1, Z + t[2]],
              [X - t[0], h1, Z - t[2]],
              [X - t[0] * 2, h0, Z - t[2] * 2],
              [X + t[0] * 2, h0, Z + t[2] * 2],
              mix(c, H(0xd0e088), r() * 0.5),
              2,
              [1, 1, 0.2, 0.2],
              e,
            );
            M.quad(
              [X - t[0], h1, Z - t[2]],
              [X + t[0], h1, Z + t[2]],
              [X + t[0] * 2, h0, Z + t[2] * 2],
              [X - t[0] * 2, h0, Z - t[2] * 2],
              mul(c, 0.8),
              2,
              [1, 1, 0.2, 0.2],
              e,
            );
          }
          trunk(x, z, 1.2);
        },
        11,
      );
      strew(
        24,
        0.2,
        0.82,
        (x, z, y) => {
          if (!dry(x, z, 1)) return;
          const s = 0.6 + r() * 1.3,
            c = any([H(0xe07858), H(0xf0c868), H(0xa888d8)]);
          M.lathe(
            x,
            z,
            [
              [0.4 * s, y],
              [0.3 * s, y + 2.4 * s],
            ],
            7,
            H(0xf0e8d8),
          );
          M.ball(x, y + 2.3 * s, z, 1.8 * s, 1.1 * s, 1.8 * s, k => mul(c, 0.85 + k * 0.4), {
            seg: 10,
            rows: 4,
            half: true,
          });
        },
        6,
      );
      strew(
        120,
        0.15,
        0.82,
        (x, z, y) => dry(x, z, 0) && M.tuft(x, z, 1.6 + r() * 1.8, 6, H(0x6c9440), { y, tip: H(0xc8d878) }),
        4,
      );
      strew(
        40,
        0.2,
        0.8,
        (x, z, y) => dry(x, z, 0) && K.flower(M, x, z, any([H(0xffb0d0), H(0xfff4c0), H(0xb8a0ff)]), y),
        4,
      );
      strew(
        12,
        0.3,
        0.8,
        (x, z, y) => dry(x, z, 1) && K.bush(M, x, z, 0.6 + r() * 0.4, H(0x5c8c40), { y, leaves: 30 }),
        7,
      );
    },
  };
  // is there something at a place, or a way to it? (w: how much room whoever asks wants)
  const TAKEN = new Map();
  const taken = (i, x, z, w = 0) => {
    const P = PLAN[i.id];
    if (!P) return false;
    let Q = TAKEN.get(i.id);
    if (!Q) TAKEN.set(i.id, (Q = { W: lines(i), C: P.clear.map(c => [...spotOn(i, c), c[2]]) }));
    for (const [a, b, r] of Q.C) if (Math.hypot(x - a, z - b) < r + w * 0.4) return true;
    for (const L of Q.W) if (on(x, z, L, 3.4 + w * 0.5)) return true;
    return false;
  };
  const spotOn = (i, [u, v]) =>
      PLAN[i.id] && PLAN[i.id].uv ? [i.x + i.dx * u + i.dz * v, i.z + i.dz * u - i.dx * v] : [i.x + u, i.z + v],
    lines = i => (PLAN[i.id] ? PLAN[i.id].ways.map(L => L.map(p => spotOn(i, p))) : []),
    // how far a place is from a line
    off = (x, z, [a, b], [c, d]) => {
      const l = (c - a) ** 2 + (d - b) ** 2,
        t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l));
      return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t);
    };
  // is it within r of a way? (each has a box round it: most of an island is nowhere near)
  const BOX = new WeakMap();
  const on = (x, z, L, r) => {
    let b = BOX.get(L);
    if (!b) BOX.set(L, (b = [0, 1].flatMap(k => [Math.min(...L.map(p => p[k])), Math.max(...L.map(p => p[k]))])));
    if (x < b[0] - r || x > b[1] + r || z < b[2] - r || z > b[3] + r) return false;
    for (let k = 1; k < L.length; k++) if (off(x, z, L[k - 1], L[k]) < r) return true;
    return false;
  };
  // stones along the ways, a lamp every so often, and the posts with the names on
  const STONES = {
    hearth: [0xd8ccb4, 0xc8b89c],
    palm: [0xc89c68, 0xb8885c],
    pine: [0x9c7450, 0x86623f],
    ember: [0x6c5c64, 0x5a4a52],
    lantern: [0xb8b0e0, 0x8cc8d8],
    loose: [0xc8a060, 0x98a4b4],
    frost: [0xc4dcf0, 0xa8c8e4],
    high: [0xe0d0a8, 0xc8b080],
  };
  const POSTS = []; // (where the lamps are, for a camera to keep them out of faces: moments.js)
  const lay = (M, i, { f, beam, lit }) => {
    const P = PLAN[i.id],
      r = b3.rnd(7 + i.id.length * 31);
    if (!P) return;
    const post = H(0x7a5638),
      glow = lit ? [1.5, 1.15, 0.55] : [1.1, 0.98, 0.76];
    // (a stone is stepped on, and a post brushed past: nothing here stops anybody, however high the ground it is on)
    const kept = M.stands.length;
    let n = 0;
    for (const L of lines(i)) {
      let left = 0,
        lamp = 16;
      for (let k = 1; k < L.length; k++) {
        const [a, b] = L[k - 1],
          [c, d] = L[k],
          l = Math.hypot(c - a, d - b),
          u = [(c - a) / l, (d - b) / l];
        let t = left;
        for (; t < l; t += 4.1) {
          const o = (n++ % 2 ? 1 : -1) * 0.7 + (r() - 0.5) * 0.7,
            x = a + u[0] * t - u[1] * o,
            z = b + u[1] * t + u[0] * o,
            y = f(x, z);
          if (y < 0.2) continue;
          if (STONES[i.id]) {
            const s = 1.55 + r() * 0.5,
              q = H(STONES[i.id][n % 2]);
            M.lathe(
              x,
              z,
              [
                [s, y - 0.5],
                [s, y + 0.17],
                [s * 0.86, y + 0.26],
                [0.1, y + 0.27],
              ],
              7,
              mul(q, 0.9 + r() * 0.16),
              { flat: true, turn: r() * 6 },
            );
          }
          if ((lamp -= 4.1) < 0) {
            lamp = 30;
            const v = n % 4 < 2 ? 4.6 : -4.6,
              X = a + u[0] * t - u[1] * v,
              Z = b + u[1] * t + u[0] * v,
              Y = f(X, Z);
            if (Y < 0.3) continue;
            if (!POSTS.some(p => p[0] === X && p[1] === Z)) POSTS.push([X, Z]);
            beam([X, Y - 0.5, Z], [X, Y + 7.4, Z], 0.4, 0.3, post, 0, 6);
            M.ball(X, Y + 8.1, Z, 0.95, 1.1, 0.95, glow, { kind: 1, seg: 8, rows: 5 });
          }
        }
        left = t - l;
      }
    }
    for (const [name, ...p] of P.signs) {
      const [x, z] = spotOn(i, p),
        y = f(x, z),
        w = 2.6 + name.length * 0.09;
      beam([x, y - 0.6, z], [x, y + 6.6, z], 0.4, 0.34, post, 0, 7);
      M.box(x, y + 4.4, z + 0.45, w * 2, 2.1, 0.4, H(0xb8885c), 0, 0, 0);
      M.box(x, y + 4.7, z + 0.7, w * 2 - 0.7, 1.5, 0.12, H(0xf4e4c0), 0, 0, 0);
    }
    M.stands.length = kept;
  };
  return { rise, build, lay, POSTS, taken, spotOn, lines, on, wet, POND, SPRING, POOLS, PADS, IGLOO, HILL, HUT };
})();
