// What the things of Greenhorn Isle look like: build sets into the land what never moves (greenhorntext.js, FIXED), models are those that lessons.js draws anew in every picture, because they are carried, felled or struck. Author: Cog.
"use strict";
const GREENHORN_THINGS = (() => {
  const HX = b3.hex,
    IRON = HX(0x4a4e58),
    WOOD = HX(0x8a5a38),
    DARK = HX(0x6b4a34),
    GOLD = HX(0xf2c14a),
    EMBER = HX(0xff8226),
    BOOKS = [0xb8503c, 0x4a7fa8, 0xd09a3c, 0x4f8f6a].map(c => HX(c));
  // each at [x, z], its foot at y. box: from the middle of the thing
  const BUILD = {
    stove: (M, x, z, y, box) => {
      box(0, 0.1, 0, 6.4, 6, 6, IRON);
      box(0, 6.1, 0, 7, 0.7, 6.6, HX(0x2e3138));
      box(0, 1.6, 3.1, 3.4, 2.4, 0.3, EMBER, 1);
      box(-1.8, 6.8, -1.6, 1.6, 13, 1.6, IRON);
    },
    shelf: (M, x, z, y, box) => {
      box(0, 0.1, 0, 7, 13, 2.6, WOOD);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 6; i++)
          box(-2.6 + i * 1.04, 1.2 + j * 3, 1.3, 0.9, 2.1 + ((i * 7 + j) % 3) * 0.2, 0.7, BOOKS[(i + j * 2) % 4]);
    },
    copper: (M, x, z, y) => ore(M, x, z, y, HX(0x8a7468), HX(0xf08a44)),
    tin: (M, x, z, y) => ore(M, x, z, y, HX(0x7e858e), HX(0xe8f0f8)),
    furnace: (M, x, z, y, box) => {
      // prettier-ignore
      M.lathe(x, z, [[4, y - 1], [4, y + 5], [2.4, y + 9], [1.7, y + 13], [1.2, y + 13]], 10, HX(0x9a8478), { flat: true });
      box(0, 0.8, 3.7, 3.4, 3.4, 1.2, EMBER, 1);
      box(0, 4.3, 3.8, 4.6, 0.9, 1.4, HX(0x6a5a54));
    },
    anvil: (M, x, z, y, box) => {
      box(0, -0.5, 0, 3.6, 2.4, 3, WOOD);
      box(0, 1.9, 0, 2.2, 1.5, 1.8, IRON, 5);
      box(0, 3.4, 0, 6, 1.5, 2.6, IRON, 5);
      box(3.6, 3.7, 0, 1.6, 0.9, 1.4, IRON, 5);
    },
    table: (M, x, z, y, box) => {
      box(0, 4.2, 0, 19, 0.9, 5.4, HX(0xa8703e));
      box(0, 5.1, 0, 17.6, 0.25, 4.2, HX(0x4a7fa8));
      for (const u of [-8.4, 8.4]) for (const v of [-1.9, 1.9]) box(u, 0.1, v, 1, 4.1, 1, WOOD);
    },
    chest: (M, x, z, y, box) => {
      box(0, 0.1, 0, 5.4, 3.6, 7, WOOD);
      box(0, 3.7, 0, 5.8, 1.6, 7.4, HX(0xa8703e));
      for (const q of [-2.4, 2.4]) box(0, 0.05, q, 6.1, 5.5, 0.7, HX(0xd8a848), 5);
      box(-2.9, 2.8, 0, 0.6, 1.6, 1.4, GOLD, 5);
    },
    bell: (M, x, z, y, box) => {
      for (const q of [-3, 3]) box(q, 0.1, 0, 0.9, 11, 0.9, WOOD);
      box(0, 11.1, 0, 8, 0.9, 1.2, WOOD);
      // prettier-ignore
      M.lathe(x, z, [[2.3, y + 5], [1.8, y + 6.2], [1.5, y + 9], [0.6, y + 10.4], [0.05, y + 11]], 12, HX(0xe8b84a), { kind: 5 });
    },
  };
  const ore = (M, x, z, y, rock, freckle) => {
    M.rock(x, z, 4.2, 6.4, rock, { y });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        u = 1.4 + ((i * 37) % 10) * 0.24;
      M.ball(x + Math.cos(a) * u, y + 6 - u * 1.05, z + Math.sin(a) * u, 0.75, 0.7, 0.75, freckle, { seg: 6, rows: 4, kind: 5 }); // prettier-ignore
    }
  };
  const build = (M, solid, L, ground) => {
    for (const { kind, x, z } of L) {
      for (const u of kind === "table" ? [-6, 0, 6] : [0]) solid.push([x + u, z, 2.6]);
      const y = ground(x, z);
      if (BUILD[kind])
        BUILD[kind](M, x, z, y, (dx, dy, dz, w, hi, d, c, k = 0) => M.box(x + dx, y + dy, z + dz, w, hi, d, c, k));
    }
  };
  // up(f): what f puts into a mesh, made ready to be drawn
  const models = up => {
    // (what is in somebody's hand: as solid as he is, and not thinned out for standing before him. Kind 6, 6: ground without a pattern, see thin in b3dgl.js)
    const held = f =>
        up(M => {
          f(M);
          for (let i = 9; i < M.v.length; i += 11) M.v[i] = M.v[i + 1] = 6;
        }),
      stick = (M, hi) => M.box(0, 0, 0, 0.7, hi, 0.7, HX(0x9a6a40)),
      S = HX(0xe0bc60);
    return {
      tree: [0x4fa348, 0x6cb84e].map(c => up(M => B3_ARENAS.K.leafy(M, 0, 0, 1.5, HX(c), { y: 0, leaves: 90 }))),
      stump: up(M => {
        M.lathe(0, 0, [[2.3, -1], [1.7, 0.4], [1.5, 2.2]], 9, DARK, { flat: true }); // prettier-ignore
        M.lathe(0, 0, [[1.5, 2.2], [0.01, 2.3]], 9, HX(0xe0b880)); // prettier-ignore
      }),
      logs: up(M => {
        for (const a of [0.3, 1.35, 2.4]) M.box(0, 0.1, 0, 6, 1.1, 1.1, HX(0x7a5030), 0, 0, a);
      }),
      axe: held(M => {
        stick(M, 9);
        M.box(1.5, 6.4, 0, 3, 2.6, 0.5, HX(0xb8c4d0), 5);
      }),
      net: held(M => {
        stick(M, 9);
        M.lathe(0, 0, [[2.6, 9], [2.2, 10], [1, 12.4], [0.1, 13]], 10, HX(0xe8dcc0), { flat: true }); // prettier-ignore
      }),
      pick: held(M => {
        stick(M, 9);
        M.box(0, 8, 0, 7, 1, 0.8, HX(0xa8b0bc), 5);
      }),
      hammer: held(M => {
        stick(M, 7);
        M.box(0, 6.4, 0, 3.4, 2.2, 2.2, HX(0x8890a0), 5);
      }),
      blade: held(M => {
        M.box(0, -1, 0, 0.7, 2.4, 0.7, DARK);
        M.box(0, 1.2, 0, 2.8, 0.6, 0.8, WOOD);
        M.box(0, 1.8, 0, 1, 7, 0.4, HX(0xe8b060), 5);
      }),
      bow: held(M => {
        for (let i = -4; i < 4; i++)
          M.box(0, 3 + i * 1.5, 1.6 - (i + 0.5) * (i + 0.5) * 0.13, 0.6, 1.6, 0.7, HX(0xa86a3a));
        M.box(0, -3, -0.9, 0.15, 12, 0.15, HX(0xf0e8d8));
      }),
      shield: held(M => {
        M.box(0, -1.5, 0.4, 5, 6.5, 0.7, HX(0xb88850));
        M.box(0, 0.4, 0.8, 2, 2.4, 0.6, HX(0xe8c060), 5);
      }),
      // (what a figure stands on)
      base: up(M => {
        M.lathe(0, 0, [[1.5, 0], [1.5, 0.4], [1.3, 0.55], [0.01, 0.55]], 14, HX(0x2e3138)); // prettier-ignore
      }),
      straw: up(M => {
        M.box(0, -1, 0, 0.9, 13, 0.9, DARK);
        M.box(0, 8.6, 0, 10, 0.8, 0.8, DARK);
        M.lathe(0, 0, [[1.6, 3.4], [2.5, 5], [2.3, 8], [1.7, 10]], 9, S, { flat: true }); // prettier-ignore
        M.ball(0, 12, 0, 1.9, 2.1, 1.9, HX(0xe8cc88), { seg: 9, rows: 6 });
        M.lathe(0, 0, [[3.1, 13], [1.7, 13.4], [1.4, 15.4], [0.01, 15.6]], 9, WOOD, { flat: true }); // prettier-ignore
        for (const x of [-4.6, 4.6]) M.lathe(x, 0, [[0.9, 7.6], [0.8, 9.8], [0.3, 10]], 6, S, { flat: true }); // prettier-ignore
        for (const x of [-0.7, 0.7]) M.box(x, 12.1, 1.8, 0.5, 0.6, 0.3, HX(0x3a2c24));
        M.box(0, 4.7, 0, 4.9, 0.9, 4.9, BOOKS[0]);
      }),
      duck: up(M => {
        M.box(0, -1, 0, 0.8, 3, 0.8, DARK);
        M.ball(0, 3.4, 0, 2.6, 2, 3.4, HX(0xe8c864), { seg: 10, rows: 6 });
        M.ball(0, 6.2, 2.2, 1.6, 1.6, 1.6, HX(0xe8c864), { seg: 9, rows: 6 });
        M.box(0, 5.7, 4.1, 1.5, 0.6, 1.8, HX(0xe88a3c));
        for (const x of [-0.8, 0.8]) M.box(x, 6.4, 3.55, 0.45, 0.6, 0.3, HX(0x3a2c24));
      }),
    };
  };
  return { build, models };
})();
