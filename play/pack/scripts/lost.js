// The lost isles: what stands on them, and what it wants. On each, five stones that sing (C D E G A) and four carvings at four heights, each with a sign and as many dots as its place in the song. Sung right, a round door rolls away somewhere in the rock, and behind it lies a thing that belongs in the middle of the Hollow Crown. Nobody explains any of it. How the land lies: oldland.js; how the stones were cut: tools/blender/ancients.py; why it is like this: docs/ISLAND_STUDY.md. land.js calls build, isles.js the rest. In the save: S.lost {seen, open, got, set, done}. Author: wingnut.
"use strict";
const LOST = (() => {
  if (typeof HD_ANCIENTS !== "undefined") {
    Object.assign(HD_MONS, HD_ANCIENTS);
    for (const n in HD_ANCIENTS) {
      MON_FACE[n] = HD_ANCIENTS[n].face;
      MON_STANCE[n] = HD_ANCIENTS[n].stance;
    }
  }
  const { add, mix, mul } = b3,
    TAU = Math.PI * 2,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => t * t * (3 - 2 * t),
    $ = id => document.getElementById(id),
    P = (a, r) => [Math.sin(a) * r, Math.cos(a) * r],
    // the empty water that all of them look at
    // (it goes with them when the chart grows: `north` in land.js)
    VOID = {
      0: 150,
      get 1() {
        return -6400 - B3_ISLES.north;
      },
    },
    // (all of it is written down as the islands were first drawn, and grows with them: below)
    { k: GROW, thing: LARGE } = OLDLAND.BIG,
    NOTES = [261.6, 293.7, 329.6, 392, 440],
    SIGNS = ["a ring", "a wave", "a peak", "an eye", "a coil"],
    HUE = [[0.45, 1.5, 1.4], [0.5, 1.1, 1.7], [1.3, 1.5, 0.6], [1.6, 1.0, 0.5], [1.3, 0.7, 1.6]]; // prettier-ignore

  // ---- where things are, from the middle of each island: [model, x, z, which way (a number, or "void"), size, how high (if there is more than one floor)]
  const V = "void";
  const row = (n, f) => Array.from({ length: n }, (_, k) => f(k));
  const ISLES_OLD = {
    crown: {
      song: [2, 0, 3, 4],
      relic: "x_bell",
      door: [...P(1.3, 107), 1.3 + Math.PI, 1],
      keep: [...P(1.3, 136), 1.3 + Math.PI],
      stones: row(5, k => [...P(1.3 + (k - 2) * 0.2, 86 - Math.abs(k - 2) * 1.5), 1.3 + (k - 2) * 0.2 + Math.PI]),
      slabs: [
        [...P(2.62, 220), 2.62],
        [...P(1.62, 203.5), 1.62 + Math.PI / 2 + 0.4],
        [...P(4.18, 97.5), 4.18 + Math.PI / 2],
        [...P(4.0, 158), 4.0 + Math.PI],
      ],
      things: [
        ["x_head", ...P(4.62, 168), V, 1],
        ["x_gate", ...P(3.5, 84), 3.5 + Math.PI, 0.9],
        ["x_gate", ...P(1.0, 207), 1.0 + Math.PI / 2, 0.8],
        ...row(9, k => ["x_listener", ...P(2.5 + k * 0.17, 160 + (k % 2) * 5), V, 1]),
        ...row(3, k => ["x_col", ...P(0.75 + k * 0.17, 172), 0, 0.85]),
        ["x_colb", ...P(1.28, 170), 1, 0.85],
        ["x_colb", ...P(5.7, 172), 2, 0.9],
        ["x_col", ...P(5.86, 168), 0, 0.9],
        ["x_bowl", ...P(0.56, 158), 0, 1],
        ["x_bowl", ...P(5.9, 158), 0, 1],
        ["x_bowl", ...P(1.1, 82), 0, 0.9],
        ["x_bowl", ...P(1.5, 82), 0, 0.9],
        ["x_colb", ...P(2.9, 214), 0.5, 1],
        ["x_listener", ...P(0.25, 82), V, 1],
        ["x_listener", ...P(5.95, 83), V, 1],
        ["x_dais", 0, 0, 0, 1, 0],
      ],
      say: [
        [
          ...P(4.62, 150),
          16,
          "The head",
          "It has been put up very carefully to look at nothing. There's a warm draught from the ear.",
        ],
        [
          ...P(3.1, 158),
          12,
          "The company",
          "Nine of them, and every one a hand to the ear. The ground in front of each is worn, as if somebody used to stand there too.",
        ],
      ],
    },
    ears: {
      song: [0, 4, 1, 2],
      relic: "x_shell",
      door: [-79, -62, 0.24, 1],
      keep: [-83.5, -80, 0.24],
      stones: row(5, k => [-56 + Math.sin(-1.2 + k * 0.6) * 21, 12 + Math.cos(-1.2 + k * 0.6) * 21, -1.2 + k * 0.6 + Math.PI]), // prettier-ignore
      slabs: [
        [-52, 122, 0.9],
        [-61, -39, 3.48],
        [104, 78, 0.6],
        [84, -30, 0.4],
      ],
      things: [
        ["x_gate", -36, 100, 0.12, 0.85],
        ["x_gate", 60, 74, -0.9, 0.8],
        ...row(7, k => ["x_listener", 104 + Math.sin(-0.4 + k * 0.62) * 27, 74 + Math.cos(-0.4 + k * 0.62) * 27, V, 1]),
        ["x_col", -58, -78, 0, 0.8],
        ["x_colb", -88, -62, 0, 0.8],
        ["x_listener", -86, -38, V, 1.5],
        ["x_listener", 66, -34, V, 1.5],
        ["x_bowl", 96, -4, 0, 1.2],
        ["x_bowl", -98, -34, 0, 1.2],
        ["x_colb", -14, 52, 1.2, 1],
        ["x_colb", 40, 74, 0.2, 1],
        ["x_col", -70, 60, 0, 1],
        ["x_col", -86, 30, 0, 1],
        ["x_bowl", -56, 12, 0, 1.1],
        ["x_colb", 138, 40, 2.2, 1],
      ],
      say: [
        [
          104,
          74,
          14,
          "The ear",
          "Stand in the middle and you can hear the sea breathe on the other side of the island. Then you notice it isn't in time with the waves.",
        ],
        [
          -72,
          -44,
          18,
          "The high one",
          "From up here you can see that the stones, the bowls and the bridge make a shape. You can't see what of.",
          70,
        ],
      ],
    },
    stair: {
      song: [3, 1, 4, 0],
      relic: "x_fork",
      door: [-86, -116.7, 0.95, 1],
      keep: [-105, -103, 0.95 + 0],
      stones: row(5, k => [(k - 2) * 15 + (k === 2 ? 0.01 : 0), 116 - Math.abs(k - 2) * 5, 0]),
      slabs: [
        [150, 122, -0.7],
        [-110, -14, 1.9],
        [-88, -147, 3.3],
        [30, -132, -0.5],
      ],
      things: [
        ["x_giant", 0, -138, V, 1],
        ...row(4, k => ["x_listener", 17, 92 - k * 50 + (k > 2 ? -34 : 0), V, 1.15]),
        ...row(4, k => ["x_listener", -17, 92 - k * 50 + (k > 2 ? -34 : 0), V, 1.15]),
        ["x_gate", 0, 168, 0, 1.1],
        ...row(4, k => ["x_col", 140 + k * 14, 100 - k * 9, 0.4, 0.95]),
        ...row(3, k => ["x_colb", 146 + k * 15, 84 - k * 10, k, 0.95]),
        ["x_gate", 176, 112, -0.9, 0.85],
        ["x_col", 96, 58, 0, 0.9],
        ["x_colb", 84, 50, 2, 0.9],
        ["x_col", 60, 50, 0, 0.9],
        ["x_col", 40, 50, 0, 0.9],
        ["x_bowl", 22, 44, 0, 1],
        ["x_bowl", -22, 44, 0, 1],
        ["x_bowl", 24, -108, 0, 1.2],
        ["x_bowl", -24, -108, 0, 1.2],
        ["x_colb", -40, 60, 0.6, 1],
        ["x_colb", 50, -40, 3, 1],
        ["x_col", 70, -36, 0, 1],
        ["x_listener", -70, -150, V, 1.2],
      ],
      say: [
        [
          0,
          -152,
          18,
          "The one who sits",
          "You've come up behind them all this way. From the front, they look like somebody who has been asked to wait a moment.",
        ],
        [
          168,
          100,
          16,
          "The street",
          "There are doorsteps down there. The water has been let in, not broken in: somebody opened a gate.",
        ],
      ],
    },
  };
  for (const I of Object.values(ISLES_OLD)) {
    const g = q => ((q[0] *= GROW), (q[1] *= GROW));
    for (const q of [I.door, I.keep, ...I.stones, ...I.slabs, ...I.say]) g(q);
    for (const q of I.things) ((q[1] *= GROW), (q[2] *= GROW), (q[4] *= LARGE));
    for (const q of I.say) ((q[2] *= 1.9), q[5] !== undefined && (q[5] *= OLDLAND.BIG.v));
  }
  // what there is to hear in the same places when it has answered (lurk.js says what; nothing here does)
  const LATER = {
    "The head": "The draught from the ear has stopped. It isn't gone. It is being held.",
    "The company":
      "Nine of them. You look at the hands again, and at how the fingers go, long, with something carved between them. Nobody's hand looks like that.",
    "The ear": "The breathing on the other side has moved. It used to come from the north.",
    "The high one": "You see it now, what the stones and the bowls and the bridge are. It is only the front end of it.",
    "The one who sits":
      "They look like somebody who has been asked to wait a moment. The moment is nearly over, and they don't seem to mind.",
    "The street": "The gate was opened from this side. They had it all ready. They had even swept.",
  };
  const IDS = Object.keys(ISLES_OLD),
    NAMES = { x_bell: "The bell without a tongue", x_shell: "The horn", x_fork: "The fork" },
    FOUND = {
      x_bell: "It makes no sound when you swing it. Everything else in the room gets a little quieter.",
      x_shell: "You don't have to put it to your ear. It has already started.",
      x_fork: "Somebody struck it. It hasn't stopped yet.",
    };

  // and three who stand on islands that are on the chart, and look the same way: two of them are enough to find it by
  const OUTLOOK = [
    ["marsh", 0.86],
    ["pine", 0.86],
    ["high", 0.8],
  ].map(([id, d]) => ({ id, d }));
  const outlook = () =>
    OUTLOOK.flatMap(({ id, d }) => {
      const i = isleOf(id);
      if (!i) return [];
      const a = Math.atan2(VOID[0] - i.x, VOID[1] - i.z);
      // (as far out that way as there is land to stand on)
      let u = i.r * d;
      const at = () => [i.x + Math.sin(a) * u, i.z + Math.cos(a) * u];
      while (u > 30 && !(B3_ISLES.h(...at()) > 1.6)) u -= 4;
      const [x, z] = at();
      return [{ id, a, x, z, y: B3_ISLES.h(x, z) }];
    });

  // and one in a cave on each of four islands we thought we knew: [island, x, z, what one hears there]
  const NOOKS = [
    ["palm", -101.5,  77.5, "Sand comes in at one end and goes out at the other. The figure has stood in the draught so long that one side of its face is gone. The ear is still perfect."],
    ["pine", 82, 107, "It's dry in here, and somebody kept it swept once. There's a hollow in the floor before the figure, the shape of two knees."],
    ["ember", 107, -101, "The rock is warm on one side and cold on the other. The figure's hand is on the warm side. It is listening down."],
    ["frost", -86, -116, "All of it is ice but this. Nothing has ever settled on it, not one flake. There's a note in it, very low, that you had taken for your own blood."],
    ["marsh", 16, -128, "Water drips from its elbow, once for every breath you take. You hold your breath to be sure. So does the drip."],
    ["high", 92, 104, "Somebody has hung a wreath on it, dry now, and somebody else a paper lantern. It has been visited. It has been waiting to be."],
    ["gold", -98, -106, "Every hair you have stands up. The figure's fingertips are black. It didn't let go."],
    ["loose", 68, 96, "It stands in the crack, and the crack goes round it. Whatever split this hill was careful of one thing."],
    ["lantern", 116, 22, "The crystals grow toward it, all of them, like plants to a window. It has its eyes shut against the light."],
  ].map(([id, , , say]) => ({ id, x: SHORES.ALL[id].at(SHORES.ALL[id].nook)[0], z: SHORES.ALL[id].at(SHORES.ALL[id].nook)[1], say })); // prettier-ignore
  const nooks = () =>
    NOOKS.flatMap(q => {
      const i = isleOf(q.id);
      return i && i.cut ? [Object.assign({ at: [i.x + q.x, floor(q.id, q.x, q.z), i.z + q.z] }, q)] : [];
    });

  // ---- the land's own part: steps, what lies in the water, and where nobody can walk (land.js)
  const isleOf = id => B3_ISLES.L.find(i => i.id === id),
    floor = (id, x, z) => OLDLAND.h(id, x, z);
  const SOLID = { x_giant: 15, x_head: 13.5, x_listener: 2.6, x_sing: 2.4, x_slab: 4, x_col: 2.8, x_colb: 2.8, x_bowl: 2.6, x_frame: 0, x_gate: 0, x_dais: 0 }; // prettier-ignore
  const height = (id, q) => (q[5] !== undefined && q[0] === "x_dais" ? q[5] : floor(id, q[1], q[2]));
  const yawOf = (i, q) => (q[3] === V ? Math.atan2(VOID[0] - i.x - q[1], VOID[1] - i.z - q[2]) : q[3]);
  const clear = (id, x, z, w) => {
    if (!ISLES_OLD[id]) return true;
    // (nor in front of the camera, when it looks out from the crown)
    if (id === "crown" && w >= 3 && z < -86 * GROW && x > -34 * GROW && x < 96 * GROW) return false;
    const I = ISLES_OLD[id],
      off = w >= 3 ? 7 : w > 1 ? 2.5 : 0.5;
    if (I.things.some(q => Math.hypot(q[1] - x, q[2] - z) < (q[0] === "x_giant" ? 24 : q[0] === "x_head" ? 20 : q[0] === "x_dais" ? 26 : 5) * q[4] + off)) return false; // prettier-ignore
    if ([...I.stones, ...I.slabs, I.door].some(q => Math.hypot(q[0] - x, q[1] - z) < 8 * LARGE + off)) return false;
    return !I.say.some(q => w >= 3 && Math.hypot(q[0] - x, q[1] - z) < 14);
  };
  const lookouts = M => {
    for (const q of outlook()) M.stands.push([q.x, q.z, 3, q.y - 5, q.y + 20]);
    for (const q of nooks()) M.stands.push([q.at[0], q.at[2], 2, q.at[1] - 5, q.at[1] + 18]);
  };
  const build = (M, i) => {
    const I = ISLES_OLD[i.id],
      r = b3.rnd(i.id.length * 41),
      stone = b3.hex(0xd2c2a2),
      dark = b3.hex(0xa08f74),
      moss = b3.hex(0x86a85c),
      solid = (x, z, w, y, up = 40) => M.stands.push([i.x + x, i.z + z, w, y - 5, y + up]);
    for (const q of I.things) {
      const w = SOLID[q[0]] * q[4],
        y = height(i.id, q);
      if (w) solid(q[1], q[2], w, y);
      if (q[0] === "x_gate")
        for (const s of [1, -1]) {
          const a = yawOf(i, q);
          solid(q[1] + Math.cos(a) * 11 * s * q[4], q[2] - Math.sin(a) * 11 * s * q[4], 3.4 * q[4], y);
        }
    }
    for (const q of I.stones) solid(q[0], q[1], SOLID.x_sing * LARGE, floor(i.id, q[0], q[1]));
    for (const q of I.slabs) solid(q[0], q[1], 3.2 * LARGE, floor(i.id, q[0], q[1]));
    {
      const [x, z, a] = I.door,
        y = floor(i.id, x, z);
      for (const s of [1, -1])
        solid(x + Math.cos(a) * 14 * LARGE * s, z - Math.sin(a) * 14 * LARGE * s, 4.2 * LARGE, y);
    }
    // (a stone one walks on is in nobody's way: a box stands in it unless it is told not to)
    const flat = (...a) => {
      const n = M.stands.length;
      M.box(...a);
      M.stands.length = n;
    };
    // the stair itself: slabs across the way, some of them gone
    if (i.id === "stair") {
      const g = GROW,
        deep = 5.4,
        step = (z0, z1, w) => {
          for (let z = z0; z > z1; z -= deep) {
            const y = floor("stair", 0, z - deep / 2),
              n = 5;
            for (let k = -2; k < 3; k++) {
              if (r() < 0.12) continue;
              const x = (k + 0.2 * (Math.round(z / deep) % 2 ? 1 : -1)) * ((w * 2) / n);
              flat(i.x + x, y - 2.1 + r() * 0.2, i.z + z, (w * 2) / n - 0.35, 2.6, deep + 0.2, mul(r() < 0.22 ? mix(stone, moss, 0.55) : r() < 0.3 ? dark : stone, 0.92 + r() * 0.14), 0, 0, (r() - 0.5) * 0.03); // prettier-ignore
            }
          }
        };
      step(196 * g, -12 * g, 21);
      step(-76 * g, -126 * g, 21);
      // a low wall on either side
      for (const s of [1, -1])
        for (let z = 150 * g; z > -124 * g; z -= 11) {
          if ((z < -10 * g && z > -76 * g) || (z > 128 * g && z < 152 * g) || (z > 30 * g && z < 56 * g) || r() < 0.25)
            continue;
          const y = floor("stair", s * 23.4, z);
          M.box(i.x + s * 24.5, y - 3, i.z + z, 3.6, 7 + r() * 1.3, 10.4, mul(r() < 0.3 ? mix(stone, moss, 0.5) : stone, 0.86 + r() * 0.16), 0, 0, (r() - 0.5) * 0.05); // prettier-ignore
        }
      // what is left of the channel: arches that carried it, and a trough
      for (let k = 0; k < 5; k++) {
        const x = (-44 - k * 16) * g,
          z = (9 + k * 1.5) * g,
          y = floor("stair", x, z);
        for (const s of [-1, 1]) M.box(i.x + x + s * 12, y - 1, i.z + z, 6, 30, 6.4, mul(k % 2 ? stone : dark, 0.95), 0, 0, 0.05 * s); // prettier-ignore
        if (k !== 2) M.box(i.x + x, y + 27, i.z + z, 34, 5, 8, stone, 0, 0, 0.02);
        solid(x - 12, z, 4.4, y);
        solid(x + 12, z, 4.4, y);
      }
    }
    // (the three steps in the middle, just under the stones one sees: for the feet)
    if (i.id === "crown")
      for (const [r0, y] of [
        [21.6 * LARGE, 0.8 * LARGE],
        [17.6 * LARGE, 2 * LARGE],
        [13.6 * LARGE, 3.2 * LARGE],
      ])
        // prettier-ignore
        for (let k = 0; k < 20; k++) {
          const p = [k, k + 1].map(q => [i.x + Math.cos((q * TAU) / 20) * r0, y, i.z + Math.sin((q * TAU) / 20) * r0]);
          M.tri([i.x, y, i.z], p[1], p[0], stone, 0, 0, [0, 1, 0]);
        }
    // a causeway to the middle of the ring: slabs just out of the water, from the inner beach by the room
    if (i.id === "crown") {
      for (let u = 80 * GROW; u > 20 * LARGE; u -= 8) {
        const [x, z] = P(1.3, u),
          w = 12 + r() * 2.4;
        flat(i.x + x, -4.6, i.z + z, w, 5.35 + r() * 0.3, 7.2, mul(r() < 0.35 ? mix(stone, moss, 0.5) : stone, 0.9 + r() * 0.14), 0, 0, 1.3 + (r() - 0.5) * 0.12); // prettier-ignore
      }
    }
    // paving about the places that count: a few broad stones, sunk to one side
    for (const [x, z, n] of [
      ...I.stones.slice(2, 3).map(q => [q[0], q[1], 16]),
      [I.door[0] + Math.sin(I.door[2]) * 9 * LARGE, I.door[1] + Math.cos(I.door[2]) * 9 * LARGE, 9],
      ...I.slabs.map(q => [q[0], q[1], 6]),
    ])
      // prettier-ignore
      for (let k = 0; k < n; k++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * (n > 10 ? 36 : 14),
          u = x + Math.cos(a) * d,
          w = z + Math.sin(a) * d,
          y = floor(i.id, u, w);
        if (y < 1 || OLDLAND.steep(i.id, u, w) > 0.35) continue;
        flat(i.x + u, y - 1.1, i.z + w, 4.4 + r() * 4, 1.32 + r() * 0.16, 4 + r() * 3.4, mul(r() < 0.35 ? mix(stone, moss, 0.6) : stone, 0.9 + r() * 0.15), 0, 0, r() * 0.6); // prettier-ignore
      }
  };

  // ---- the game's part
  let H = null,
    A = null,
    T = 0,
    parts = null,
    signs = null,
    sung = [], // the last few stones that were touched: {isle, n, t}
    ring = new Map(), // which stones sound just now: "isle:k" -> since when
    show = null, // a picture taken out of the player's hands for a moment: {kind, isle, t, for}
    rolls = {}, // how far each door has rolled, 0 to 1
    hum = 0,
    wide = false,
    bits = [];
  const mine = () => {
    const S = H.S,
      ok = o => o && typeof o === "object" && !Array.isArray(o);
    if (!ok(S.lost)) S.lost = {};
    const L = S.lost;
    for (const k of ["seen", "open", "got", "set"]) if (!ok(L[k])) L[k] = {};
    return L;
  };
  const world = (id, x, z) => {
    const i = isleOf(id);
    return [i.x + x, floor(id, x, z), i.z + z];
  };
  const here = () => {
    const i = H.g.isle;
    return i && i.old && !AWAY.on && !SWIM.on && !H.g.aboard && !WYRM.up ? i : null;
  };
  const by = (id, q, r) => {
    const i = isleOf(id),
      m = A.st.me;
    return Math.hypot(m.x - i.x - q[0], m.z - i.z - q[1]) < r;
  };
  // a sign: strokes of light, about 1.8 across from the middle
  const STROKES = [
    [row(19, k => [Math.cos((k / 18) * TAU) * 1.5, Math.sin((k / 18) * TAU) * 1.5])],
    [-0.8, 0, 0.8].map(y => row(13, k => [-1.7 + (k / 12) * 3.4, y + 0.42 * Math.sin((k / 12) * TAU * 1.5)])),
    [[[-1.7, -1.2], [0, 1.5], [1.7, -1.2]], [[-0.8, -1.2], [0, 0.1], [0.8, -1.2]]], // prettier-ignore
    [row(13, k => [-1.8 + k * 0.3, 1.1 * Math.sin((k / 12) * Math.PI)]), row(13, k => [-1.8 + k * 0.3, -1.1 * Math.sin((k / 12) * Math.PI)]), row(9, k => [Math.cos((k / 8) * TAU) * 0.42, Math.sin((k / 8) * TAU) * 0.42])], // prettier-ignore
    [row(30, k => [Math.cos(k * 0.5) * (0.12 + k * 0.053), Math.sin(k * 0.5) * (0.12 + k * 0.053)])],
  ];
  const signMesh = (n, light, dots = 0) => {
    const M = new B3Mesh(),
      c = mul(HUE[n], light);
    for (const L of STROKES[n])
      for (let k = 1; k < L.length; k++) {
        const [a, b] = [L[k - 1], L[k]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          s = [(-(b[1] - a[1]) / l) * 0.19, ((b[0] - a[0]) / l) * 0.19],
          e = [((b[0] - a[0]) / l) * 0.1, ((b[1] - a[1]) / l) * 0.1];
        M.quad([a[0] - s[0] - e[0], a[1] - s[1] - e[1], 0], [b[0] - s[0] + e[0], b[1] - s[1] + e[1], 0], [b[0] + s[0] + e[0], b[1] + s[1] + e[1], 0], [a[0] + s[0] - e[0], a[1] + s[1] - e[1], 0], c, 1, 0, [0, 0, 1]); // prettier-ignore
      }
    for (let d = 0; d < dots; d++) {
      const x = (d - (dots - 1) / 2) * 1.25;
      M.quad([x - 0.34, -4.3, 0], [x + 0.34, -4.3, 0], [x + 0.34, -3.62, 0], [x - 0.34, -3.62, 0], c, 1, 0, [0, 0, 1]);
    }
    return { m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) };
  };
  const sign = (n, light, dots = 0) => {
    signs = signs || new Map();
    const k = [n, light, dots].join();
    if (!signs.has(k)) signs.set(k, signMesh(n, light, dots));
    return signs.get(k).m;
  };
  const sound = (n, low = 1, v = 1) => {
    SOUND.tone(NOTES[n] * low, "chimes", v);
    SOUND.tone(NOTES[n] * low * 0.5, "flute", v * 0.5);
  };
  const sparkle = (p, c, n = 14, v = 7) => {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU;
      bits.push({ p: p.slice(), v: [Math.cos(a) * v * Math.random(), 3 + Math.random() * v, Math.sin(a) * v * Math.random()], c, t: 0, l: 0.8 + Math.random() * 0.8 }); // prettier-ignore
    }
  };
  const touch = (id, k) => {
    const I = ISLES_OLD[id],
      L = mine();
    sound(k);
    ring.set(id + ":" + k, T);
    const q = I.stones[k],
      p = world(id, q[0], q[1]);
    sparkle(add(p, [0, 11 * LARGE, 0]), HUE[k]);
    GRIP.hold(A.st.me, 0, add(p, [Math.sin(q[2]) * 3.2, 9.5, Math.cos(q[2]) * 3.2]), 0.7);
    A.st.me.look = Math.atan2(p[0] - A.st.me.x, p[2] - A.st.me.z);
    if (L.open[id]) return;
    sung = sung.filter(s => s.isle === id && T - s.t < 9);
    sung.push({ isle: id, n: k, t: T });
    if (sung.length < 4) return;
    const last = sung.slice(-4).map(s => s.n);
    if (last.every((n, i) => n === I.song[i])) {
      sung = [];
      setTimeout(() => {
        last.forEach((n, i) => setTimeout(() => (sound(n, 0.5), ring.set(id + ":" + n, T)), i * 260));
      }, 700);
      setTimeout(() => {
        L.open[id] = 1;
        rolls[id] = 0;
        show = { kind: "door", isle: id, t: 0, for: 5.2 };
        SOUND.thud(1.4);
        H.log("Sang four notes to some stones on " + isleOf(id).name + ", and something rolled away.");
        H.keep();
      }, 2100);
    } else if (sung.length >= 4 && last[0] !== I.song[0]) sung = sung.slice(-3);
  };
  const look = (id, k) => {
    const I = ISLES_OLD[id],
      L = mine(),
      n = I.song[k],
      seen = L.seen[id] || 0;
    sound(n, 1, 0.7);
    show = { kind: "slab", isle: id, k, t: 0, for: 3 };
    if (!(seen & (1 << k))) {
      L.seen[id] = seen | (1 << k);
      H.toast(["One dot", "Two dots", "Three dots", "Four dots"][k] + ", and " + SIGNS[n] + ".", "A carving");
      H.keep();
    }
  };
  // (somebody who has stood beside one of the three on the chart can ask the captain to go where it looks)
  const heed = q => {
    const L = mine(),
      n = OUTLOOK.findIndex(o => o.id === q.id),
      was = L.heard || 0;
    L.heard = was | (1 << n);
    A.strike(A.st.me, "think");
    show = { kind: "out", q, t: 0, for: 4.5 };
    sound([2, 0, 3][n], 0.5, 0.6);
    H.toast(was && L.heard !== was ? "Another one. Lay the two lines on the chart and they cross in the same empty place, far to the north." : "Out over the water, north, past the edge of the chart. One hand behind the ear. Captain Bill might know what's out there.", "Somebody listening"); // prettier-ignore
    if (!was) H.log("Found a stone figure that looks out to sea. There's nothing there on the chart.");
    H.keep();
  };
  const told = id => {
      const L = mine();
      return !!MORE.mine().been[id] || (id === "crown" && !!L.heard);
    },
    called = i => (MORE.mine().been[i.id] ? i.name : "Where the statue looks");
  const take = id => {
    const L = mine(),
      r = ISLES_OLD[id].relic;
    L.got[id] = 1;
    A.strike(A.st.me, "cheer");
    H.g.waved = 1.4;
    SOUND.prize();
    H.log("Found " + NAMES[r].toLowerCase() + " under " + isleOf(id).name + ".");
    H.toast(FOUND[r], NAMES[r]);
    H.keep();
  };
  const place = () => {
    const L = mine(),
      id = IDS.find(k => L.got[k] && !L.set[k]);
    if (!id) return;
    L.set[id] = 1;
    A.strike(A.st.me, "give");
    ISLES_OLD[id].song.forEach((n, i) => setTimeout(() => sound(n, 1), 200 + i * 300));
    SOUND.thump(1);
    const [x, z] = socket(IDS.indexOf(id));
    sparkle(
      world("crown", x, z).map((v, i) => (i === 1 ? 8 : v)),
      HUE[0],
      30,
      12,
    );
    H.keep();
    if (IDS.every(k => L.set[k])) setTimeout(answer, 2600);
  };
  const socket = k => {
    const a = (k * TAU) / 3 - Math.PI / 2;
    return [Math.cos(a) * 9.4 * LARGE, -Math.sin(a) * 9.4 * LARGE];
  };
  // all three are home: every stone there is sounds, the sea in that empty place lights up, and something answers
  const answer = () => {
    const L = mine();
    show = { kind: "void", isle: "crown", t: 0, for: 17 };
    [2, 0, 3, 4, 0, 4, 1, 2, 3, 1, 4, 0].forEach((n, i) => setTimeout(() => sound(n, 1, 0.9), 400 + i * 330));
    [0, 0, 0, 0].forEach((_, i) => setTimeout(() => (SOUND.tone(NOTES[[2, 1, 0, 0][i]] * 0.125, "drum", 1.6), SOUND.tone(NOTES[[2, 1, 0, 0][i]] * 0.25, "flute", 1.4)), 7200 + i * 1500)); // prettier-ignore
    setTimeout(() => {
      const first = !L.done;
      L.done = 1;
      if (first) {
        SAVE.give("x_listener");
        SAVE.give("x_sing");
        H.log("Something answered.");
        H.wish("They were listening to this");
        H.toast("Then it is quiet again. All of them still have their hands to their ears. You find you have, too.", "It answered"); // prettier-ignore
      }
      H.keep();
    }, 15500);
  };

  // a door that is shut stands in the way, until it has rolled far enough
  const bolts = new Map();
  const bolt = () => {
    const G = A.st.land,
      L = mine();
    if (AWAY.on || !G || !G.stands) return;
    for (const id of IDS) {
      const at = G.stands.indexOf(bolts.get(id)),
        shut = !L.open[id] || (rolls[id] !== undefined && rolls[id] < 0.8);
      if (shut && at < 0) {
        const [x, z] = ISLES_OLD[id].door,
          p = world(id, x, z);
        bolts.set(id, [p[0], p[2], 9.5 * LARGE, p[1] - 5, p[1] + 42]);
        G.stands.push(bolts.get(id));
      } else if (!shut && at >= 0) G.stands.splice(at, 1);
    }
  };
  const tick = dt => {
    T += dt;
    bolt();
    const i = here(),
      L = mine();
    if (show && (show.t += dt) > show.for) show = null;
    // (for the long look out over the water there is nothing else on the screen)
    const far = !!show && show.kind === "void";
    if (far !== wide) document.body.classList.toggle("vast", (wide = far));
    for (const id of IDS) if (L.open[id]) rolls[id] = Math.min(1, (rolls[id] === undefined ? 1 : rolls[id]) + (show && show.kind === "door" && show.t < 1.2 ? 0 : dt * 0.36)); // prettier-ignore
    for (const [k, t] of ring) if (T - t > 1.6) ring.delete(k);
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= 6 * dt;
      q.p = add(q.p, mul(q.v, dt));
    }
    bits = bits.filter(q => q.t < q.l);
    // (they hum to themselves, one at a time, when somebody is about)
    if (i && (hum -= dt) < 0) {
      hum = 7 + Math.random() * 9;
      const k = (Math.random() * 5) | 0,
        q = ISLES_OLD[i.id].stones[k];
      if (by(i.id, q, 90) && !show) (sound(k, 0.5, 0.25), ring.set(i.id + ":" + k, T - 0.6));
    }
    if (i && !L.been) {
      L.been = 1;
      H.log("Went past the edge of the chart, and there was something there.");
    }
    // what has been read so far of the song of this island, at the top of the picture
    const el = $("song");
    if (el) {
      const n = i && !BUGS.on && !show && !L.open[i.id] ? L.seen[i.id] || 0 : 0,
        t = n ? i.id + n : "";
      if (el.dataset.t !== t) {
        el.dataset.t = t;
        el.hidden = !n;
        if (n) el.replaceChildren(...ISLES_OLD[i.id].song.map((s, k) => (n & (1 << k) ? glyph(s) : H.el("i", "", "·".repeat(k + 1))))); // prettier-ignore
      }
    }
  };
  // (the same signs, drawn small for the page)
  const glyph = n => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "-2.2 -2.2 4.4 4.4");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", SIGNS[n]);
    for (const L of STROKES[n]) {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      p.setAttribute("points", L.map(q => q[0].toFixed(2) + "," + (-q[1]).toFixed(2)).join(" "));
      s.append(p);
    }
    return s;
  };
  // ---- the picture, when it is not the player's: the door as it rolls, a carving close to, the empty water
  // under rock: from behind and a little above whoever walks there, as far back as the walls let one see. It turns with the player's own camera
  let back = 0;
  const under = () => {
    const m = A.st.me,
      i =
        m && H.g.isle && H.g.isle.cut && !AWAY.on && !SWIM.on && !H.g.aboard && !WYRM.up && !BUGS.on ? H.g.isle : null;
    if (!i || INDOORS.inside || H.g.line) return ((back = 0), null);
    const x = m.x - i.x,
      z = m.z - i.z;
    if (OLDLAND.over(i.id, x, z) - m.y < 15 || floor(i.id, x, z) - m.y > 4) return ((back = 0), null);
    const a = A.st.yaw,
      d = [Math.sin(a), Math.cos(a)],
      tall = innerWidth < innerHeight,
      want = (tall ? 42 : 36) * clamp(A.st.zoom || 1, 0.6, 1.2);
    // (a door that is shut is a wall)
    const D = ISLES_OLD[i.id] && !mine().open[i.id] ? ISLES_OLD[i.id].door : null,
      side = (u, w) => (u - D[0]) * Math.sin(D[2]) + (w - D[1]) * Math.cos(D[2]),
      free = (u, w) => floor(i.id, u, w) < m.y + 2 && !(D && Math.hypot(u - D[0], w - D[1]) < 22 && side(u, w) * side(x, z) < 4); // prettier-ignore
    const room = a => {
      let r = 6;
      while (r < want && free(x + Math.sin(a) * (r + 2), z + Math.cos(a) * (r + 2))) r += 1;
      return r;
    };
    const r = room(a);
    // (a wall right behind him: it swings round of itself, by the shorter way, until it looks along the passage)
    if (r < 13)
      for (const q of [0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.6, -1.6])
        if (room(a + q) > 15) {
          A.st.yaw += Math.sign(q) * Math.min(0.045, Math.abs(q));
          break;
        }
    back = back ? back + (r - back) * 0.12 : r;
    // (with a wall at one's back: from close under the roof, and down)
    const tight = clamp((15 - back) / 7);
    return { eye: [m.x + d[0] * back, m.y + 13 + back * 0.1 + tight * 5.5, m.z + d[1] * back], to: [m.x - d[0] * 8, m.y + 10 - tight * 5, m.z - d[1] * 8], fov: (tall ? 0.95 : 0.85) + tight * 0.3, focus: back }; // prettier-ignore
  };
  const eye = () => {
    if (!show) return under();
    if (show.kind === "out") {
      const { q, t } = show,
        f = [Math.sin(q.a), Math.cos(q.a)],
        r = (innerWidth < innerHeight ? 58 : 42) - t * 2;
      return { eye: [q.x - f[0] * r + f[1] * 16, q.y + 15 + t, q.z - f[1] * r - f[0] * 16], to: [q.x + f[0] * 40, q.y + 13, q.z + f[1] * 40], fov: 0.7, focus: 30 }; // prettier-ignore
    }
    const { kind, isle, t } = show,
      I = ISLES_OLD[isle],
      tall = innerWidth < innerHeight;
    if (kind === "slab") {
      const [x, z, a] = I.slabs[show.k],
        p = world(isle, x, z),
        i = isleOf(isle),
        want = (tall ? 33 : 20) * LARGE,
        b = a + 0.22;
      // (as far off as the rock leaves room)
      let r = 9;
      while (r < want && floor(isle, x + Math.sin(b) * (r + 3), z + Math.cos(b) * (r + 3)) < p[1] + 9) r += 1;
      return { eye: [i.x + x + Math.sin(b) * r, p[1] + 15, i.z + z + Math.cos(b) * r], to: add(p, [0, 11.8, 0]), fov: 0.62 * Math.min(1.7, want / r), focus: r }; // prettier-ignore
    }
    if (kind === "door") {
      const [x, z, a] = I.door,
        p = world(isle, x, z),
        r = ((tall ? 38 : 29) - t * 1.2) * LARGE;
      return {
        eye: add(p, [Math.sin(a - 0.3) * r, 20, Math.cos(a - 0.3) * r]),
        to: add(p, [0, 16, 0]),
        fov: 0.72,
        focus: r,
      };
    }
    // from behind the head on the crown, over its shoulder and out
    const i = isleOf("crown"),
      e = ease(clamp(t / 16));
    return {
      eye: [i.x - 22 + e * 66, 172 - e * 26, i.z - 132 - e * 154],
      to: [VOID[0], 8, VOID[1]],
      fov: 0.8,
      focus: 200,
    };
  };
  const scene = (s, out) => {
    if (AWAY.on || SWIM.under) return;
    const E = s.cam.eye,
      L = mine();
    // the mist where the falls come down: it goes up, out and away, and there is no end to it
    for (const F of OLDLAND.FOOT) {
      const far = Math.hypot(E[0] - F.p[0], E[2] - F.p[2]);
      if (far > 760) continue;
      const k0 = Math.min(1, (760 - far) / 160);
      for (let n = 0; n < 22; n++) {
        const v = 0.16 + (n % 5) * 0.03,
          c = T * v + n * 0.618,
          u = c % 1,
          h = q => (((Math.sin((n + 1) * 91.7 + Math.floor(c) * 37.3 + q * 13.1) * 43758.5) % 1) + 1) % 1,
          side = (h(1) - 0.5) * 2.2 * F.w,
          on = 1 + u * 9 * (0.5 + h(2));
        out.dot(
          [
            F.p[0] - F.d[1] * side + F.d[0] * on,
            F.p[1] + 0.5 + u * (5 + 9 * h(3)),
            F.p[2] + F.d[0] * side + F.d[1] * on,
          ],
          2.2 + u * 6.5,
          [0.94, 0.98, 1],
          0.27 * k0 * Math.min(1, u * 6) * (1 - u),
          { s: 0, add: 0 },
        );
        // (and drops that jump)
        const w = (T * 1.5 + n * 0.37) % 1,
          a = n * 2.4;
        if (n < 12 && far < 200)
          out.dot(
            [
              F.p[0] + Math.cos(a) * F.w * (0.5 + w * 0.6),
              F.p[1] + 9 * w * (1 - w) * (0.6 + h(4)),
              F.p[2] + Math.sin(a) * F.w * (0.5 + w * 0.6),
            ],
            0.28,
            [1, 1, 1],
            0.8 * (1 - w),
            { s: 1, add: 0 },
          );
      }
    }
    for (const q of nooks())
      if (Math.hypot(E[0] - q.at[0], E[2] - q.at[2]) < 200) {
        out.lamp([q.at[0], q.at[1] + 11, q.at[2]], 30, HUE[0], 0.8 + 0.15 * Math.sin(T * 1.6));
        for (let k = 0; k < 4; k++) {
          const u = (T * 0.2 + k / 4) % 1;
          out.dot([q.at[0] + Math.sin(k * 2.4 + T) * 2.6, q.at[1] + 2 + u * 13, q.at[2] + Math.cos(k * 2.4 + T) * 2.6], 0.3, HUE[0], Math.sin(u * Math.PI), { s: 2, add: 0.7 }); // prettier-ignore
        }
      }
    // (whoever looks at a carving isn't in the picture of it)
    if (show && show.kind === "slab") s.mons = s.mons.filter(q => q.who !== A.st.me && q.who !== A.st.me.id);
    // what stands there and never moves: put up once, all of it together
    if (!parts) {
      const list = [];
      for (const k of IDS) {
        const o = isleOf(k),
          J = ISLES_OLD[k];
        for (const q of J.things) list.push(["area", o.x + q[1], height(k, q) - 0.3, o.z + q[2], q[4], yawOf(o, q), A.sceneryOf(q[0])]); // prettier-ignore
        for (const q of J.stones) list.push(["area", ...world(k, q[0], q[1]).map((v, a) => v - (a === 1 ? 0.3 : 0)), LARGE, q[2], A.sceneryOf("x_sing")]); // prettier-ignore
        for (const q of J.slabs) list.push(["area", ...world(k, q[0], q[1]).map((v, a) => v - (a === 1 ? 0.3 : 0)), LARGE, q[2], A.sceneryOf("x_slab")]); // prettier-ignore
        list.push(["area", ...world(k, J.door[0], J.door[1]).map((v, a) => v - (a === 1 ? 0.4 : 0)), LARGE, J.door[2], A.sceneryOf("x_frame")]); // prettier-ignore
      }
      for (const q of outlook()) list.push(["area", q.x, q.y - 0.3, q.z, 1.25, q.a, A.sceneryOf("x_listener")]);
      for (const q of nooks())
        list.push(["area", q.at[0], q.at[1] - 0.3, q.at[2], 1, Math.atan2(VOID[0] - q.at[0], VOID[1] - q.at[2]), A.sceneryOf("x_listener")]); // prettier-ignore
      parts = A.R.parts(list);
    }
    for (const id of IDS) {
      const i = isleOf(id),
        I = ISLES_OLD[id],
        far = Math.hypot(E[0] - i.x, E[2] - i.z);
      if (far > A.afar(1300)) continue;
      s.world = s.world.slice();
      I.stones.forEach((q, k) => {
        const p = world(id, q[0], q[1]),
          t = ring.has(id + ":" + k) ? 1 - clamp((T - ring.get(id + ":" + k)) / 1.6) : 0;
        s.world.push({ m: sign(k, t > 0.02 ? 1.7 : 0.62), M: b3.trs(add(p, [Math.sin(q[2]) * 1.72 * LARGE, 10.1 * LARGE, Math.cos(q[2]) * 1.72 * LARGE]), q[2], [LARGE, LARGE, LARGE]) }); // prettier-ignore
        if (t > 0.02) out.lamp(add(p, [Math.sin(q[2]) * 5, 10, Math.cos(q[2]) * 5]), 26, HUE[k], t * 1.3);
      });
      I.slabs.forEach((q, k) => {
        const p = world(id, q[0], q[1]),
          on = show && show.kind === "slab" && show.isle === id && show.k === k;
        s.world.push({ m: sign(I.song[k], on ? 1.6 : 0.75, k + 1), M: b3.trs(add(p, [Math.sin(q[2]) * 0.36 * LARGE, 9 * LARGE, Math.cos(q[2]) * 0.36 * LARGE]), q[2], [LARGE, LARGE, LARGE]) }); // prettier-ignore
      });
      // the door: down in its frame, or rolled off to one side
      {
        const [x, z, a] = I.door,
          p = world(id, x, z),
          u = ease(rolls[id] === undefined ? (L.open[id] ? 1 : 0) : rolls[id]),
          d = 21.6 * LARGE * u;
        s.mons.push(H.thing("olddoor" + id, "x_door", b3.mm(b3.trs([p[0] + Math.cos(a) * d, p[1] + 10.2 * LARGE + (u > 0 && u < 1 ? Math.random() * 0.12 : 0), p[2] - Math.sin(a) * d], a), b3.trs([0, 0, 0], 0, LARGE, 0, -d / (10.6 * LARGE))))); // prettier-ignore
        if (u > 0 && u < 1 && Math.random() < 0.6) out.dot([p[0] + Math.cos(a) * d + Math.random() * 4 - 2, p[1] + 0.8, p[2] - Math.sin(a) * d + Math.random() * 4 - 2], 1.6, H.dust ? H.dust(0, 0) : [0.8, 0.72, 0.56], 0.5, { s: 4 }); // prettier-ignore
        // (a little light of its own, or nobody would find it down there; and some along the way in)
        out.lamp(
          [p[0] + Math.sin(a) * 9, p[1] + 9, p[2] + Math.cos(a) * 9],
          36,
          HUE[0],
          0.7 + 0.15 * Math.sin(T * 1.7),
        );
        if (L.open[id] && !L.got[id]) {
          const k = world(id, I.keep[0], I.keep[1]);
          s.mons.push(H.thing("oldrelic" + id, I.relic, b3.trs([k[0], k[1] + 7 + Math.sin(T * 1.4) * 0.5, k[2]], T * 0.5, [1.7, 1.7, 1.7]))); // prettier-ignore
          out.lamp([k[0], k[1] + 9, k[2]], 34, HUE[0], 1.2 + 0.25 * Math.sin(T * 2.1));
          for (let q = 0; q < 6; q++) {
            const w = (T * 0.25 + q / 6) % 1;
            out.dot([k[0] + Math.sin(q * 2.4 + T) * 3, k[1] + 2 + w * 11, k[2] + Math.cos(q * 2.4 + T) * 3], 0.35, HUE[0], Math.sin(w * Math.PI), { s: 2, add: 0.7 }); // prettier-ignore
          }
        }
      }
      if (id === "crown")
        IDS.forEach((k, n) => {
          if (!L.set[k]) return;
          const [x, z] = socket(n);
          s.mons.push(H.thing("oldset" + k, ISLES_OLD[k].relic, b3.trs([i.x + x, 3.4 * LARGE + Math.sin(T + n) * 0.2, i.z + z], T * 0.3 + n, [1.5, 1.5, 1.5]))); // prettier-ignore
          out.lamp([i.x + x, 7, i.z + z], 20, HUE[0], 0.8);
        });
      // fire in the bowls, of the wrong colour, by night
      if (H.dark())
        I.things.filter(q => q[0] === "x_bowl").slice(0, 4).forEach((q, k) => {
          const p = world(id, q[1], q[2]);
          out.lamp(add(p, [0, 9 * q[4], 0]), 30, HUE[0], 0.9 + 0.2 * Math.sin(T * 7 + k));
          for (let n = 0; n < 5; n++) {
            const u = (T * 0.9 + n / 5 + k * 0.3) % 1;
            out.dot(add(p, [Math.sin(n * 2.4 + T * 2) * (1 - u) * 1.4 * q[4], (7 + u * 5) * q[4], Math.cos(n * 2.4 + T * 2) * (1 - u) * 1.4 * q[4]]), 1.3 * (1 - u), [0.5, 1.4, 1.3], 0.8 * (1 - u), { add: 0.7 }); // prettier-ignore
          }
        }); // prettier-ignore
    }
    s.props = (s.props || []).concat(parts);
    for (const q of bits) out.dot(q.p, 0.5 * (1 - q.t / q.l), q.c, 1, { s: 2, add: 0.7 });
    if (show && show.kind === "void") {
      const t = show.t,
        up = clamp((t - 2) / 4) * (1 - clamp((t - 14.5) / 2.5));
      // rings of light that come in to the empty place, and then go out from it
      for (let r = 0; r < 6; r++) {
        const u = (t * 0.16 + r / 6) % 1,
          R = 8 + (t < 7 ? 1 - u : u) * 120,
          n = Math.round(26 + R * 0.7);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU + r;
          out.dot([VOID[0] + Math.sin(a) * R, 0.6, VOID[1] + Math.cos(a) * R], 1.7, HUE[(r + 1) % 5], up * 0.75 * Math.sin(u * Math.PI), { lie: 1, s: 1, add: 0.6 }); // prettier-ignore
        }
      }
      // and something under it, as long as an island, that turns over once
      const b = clamp((t - 7) / 6);
      if (b > 0 && b < 1)
        for (let k = 0; k < 40; k++) {
          const w = k / 39,
            a = 2.2 + b * 1.6,
            l = (w - 0.5) * 210,
            f = Math.sin(w * Math.PI) ** 0.7 * 30;
          out.dot([VOID[0] + Math.sin(a) * l + Math.cos(a) * 14 * Math.sin(w * 5 + t), 0.35 - k * 0.002, VOID[1] + Math.cos(a) * l - Math.sin(a) * 14 * Math.sin(w * 5 + t)], f, [0.01, 0.05, 0.12], 0.5 * Math.sin(b * Math.PI), { lie: 1, s: 0 }); // prettier-ignore
        }
      out.lamp([VOID[0], 16, VOID[1]], 160, HUE[0], up * 1.2);
    }
  };
  const offer = o => {
    if (!show && !H.g.aboard && H.g.isle && !H.g.isle.old) {
      const q = outlook().find(q => q.id === H.g.isle.id && Math.hypot(A.st.me.x - q.x, A.st.me.z - q.z) < 11);
      if (q) o.act = ["Look where it looks", () => heed(q)];
      const c = nooks().find(
        q =>
          q.id === H.g.isle.id &&
          Math.hypot(A.st.me.x - q.at[0], A.st.me.z - q.at[2]) < 11 &&
          Math.abs(A.st.me.y - q.at[1]) < 8,
      );
      if (c)
        o.act = [
          "Listen",
          () => {
            const L = mine();
            A.strike(A.st.me, "think");
            sound((NOOKS.findIndex(n => n.id === c.id) * 2) % 5, 0.5, 0.6);
            H.toast(c.say, "One of them, here");
            // (it is enough to ask the captain by)
            if (!L.heard) L.heard = 8;
            H.keep();
          },
        ];
      return;
    }
    const i = here();
    if (!i || show) return;
    const I = ISLES_OLD[i.id],
      L = mine(),
      m = A.st.me,
      k = I.stones.findIndex(q => by(i.id, q, 10)),
      s = I.slabs.findIndex(q => by(i.id, q, 14));
    if (k >= 0) o.act = ["Touch the stone", () => touch(i.id, k)];
    else if (s >= 0) o.act = ["Look at the carving", () => look(i.id, s)];
    else if (L.open[i.id] && !L.got[i.id] && by(i.id, I.keep, 11)) o.act = ["Take it", () => take(i.id)];
    else if (!L.open[i.id] && by(i.id, I.door, 26))
      o.act = [
        "Listen at the door",
        () =>
          H.toast(
            H.fresh([
              "Nothing. But it's the kind of nothing that has stopped because you came.",
              "No handle, no hinge. A wave, wound up small. It was never meant to be pushed.",
              "Four breaths, very slow, each on another note. Then it starts again.",
            ]),
            "The door",
          ),
      ];
    else if (i.id === "crown" && Math.hypot(m.x - i.x, m.z - i.z) < 21 * LARGE) {
      const n = IDS.filter(q => L.got[q] && !L.set[q]).length,
        done = IDS.filter(q => L.set[q]).length;
      if (n) o.act = ["Put it in its place", place];
      else if (done === 3) o.act = ["Listen again", answer];
      else o.act = ["Look at the three places", () => H.toast(done ? done + " of three. The light goes from it to the middle, and stops there, like somebody at a kerb." : "Three hollows, worn smooth. Whatever sat in them was taken out with care, and not all by the same hand.", "The middle")]; // prettier-ignore
    } else {
      const q = I.say.find(q => by(i.id, q, q[2]) && (q[5] === undefined || Math.abs(m.y - q[5]) < 16));
      if (q) o.act = ["Listen", () => (A.strike(m, "think"), H.toast((mine().done && LATER[q[3]]) || q[4], q[3]))];
    }
  };
  return {
    sign,
    // the four that came back, as numbers of signs
    theirs: [2, 1, 0, 0],
    get done() {
      return !!mine().done;
    },
    ISLES: ISLES_OLD,
    VOID,
    build,
    lookouts,
    told,
    called,
    clear,
    start: h => {
      H = h;
      A = h.api;
      parts = null;
      signs = null;
      rolls = {};
      show = null;
      sung = [];
    },
    tick,
    scene,
    offer,
    eye,
    touch,
    answer,
    get showing() {
      return !!show;
    },
    get state() {
      return { show, rolls, sung };
    },
  };
})();
