// The insides of the houses. The furniture is always there; whoever walks in at a door has the roof taken off for them and the walls on the near side cut down to the knee (S.cut, src/b3dgl.js), so nothing is swapped and nothing loads. To the friends who live here a house is one solid thing, but for whoever has seen that somebody is in and comes to sit with them (inn).
// HOUSES is the one table of where they stand: land.js builds from it, isles.js puts the houses there. What stands in a house that may be furnished is a map (decor.js), and each piece is made in furniture.js; Wingnut's workshop and Bobobson's van are as they are. In a room everything is said in its own measure: a across, b toward the door, from the middle. isles.js calls start, tick, scene, offer; area.js asks hollow. Author: wingnut.
"use strict";
const INDOORS = (() => {
  const TAU = Math.PI * 2;
  // [name of the model, which island, x, z, size, yaw; of its drawing: width, depth, the door's middle and half its width, how high the eaves are]
  let LIST = null,
    now = "";
  // (islands that players raise may have one as well, and come and go)
  const HOUSES = I => {
    const own = I.L.filter(i => i.made && i.made.grow.cabin),
      k = own
        .map(i =>
          [
            i.id,
            i.x,
            i.z,
            i.r,
            i.dock,
            i.made.hill,
            i.made.grow.cabin,
            ...I.plot(i.made).map(Math.round),
            i.map ? i.map.see.lev[i.map.home] : 0,
          ].join(),
        )
        .join(";");
    if (LIST && k === now) return LIST;
    now = k;
    const loose = I.L.find(i => i.id === "loose"),
      [lx, lz] = I.from(loose, PLAN.loose.SHOP);
    LIST = [
      {
        key: "home",
        name: "timber4",
        x: PLAN.hearth.HOME[0],
        z: PLAN.hearth.HOME[1],
        size: 0.86, // (a door that the tallest of them walks through: walls 25 of its measure high)
        yaw: 0.7,
        W: 64,
        D: 50,
        door: 24,
        half: 7,
      },
      {
        key: "cottage",
        name: "little5",
        x: PLAN.hearth.COTTAGE[0],
        z: PLAN.hearth.COTTAGE[1],
        size: 0.8,
        yaw: -0.8,
        W: 80,
        D: 54,
        door: 56,
        half: 7,
      },
      {
        key: "shop",
        name: "little5",
        // (SHOP says where its corner was when it was 0.42 large: its middle has stayed)
        x: lx - Math.cos(loose.dock - 0.7) * 12 + Math.sin(loose.dock - 0.7) * 8.1,
        z: lz + Math.sin(loose.dock - 0.7) * 12 + Math.cos(loose.dock - 0.7) * 8.1,
        size: 0.72,
        yaw: loose.dock - 0.7,
        W: 80,
        D: 54,
        door: 56,
        half: 7,
      },
      (({ cx, cz, yaw, size, W, D }) => {
        const c = Math.cos(yaw),
          s = Math.sin(yaw),
          u = (W / 2) * size,
          v = (-D / 2) * size;
        return {
          key: "van",
          name: "van",
          x: cx - c * u - s * v,
          z: cz + s * u - c * v,
          size,
          yaw,
          W,
          D,
          door: 24,
          half: 5.6,
        };
      })(VAN),
      ...own.map(i => {
        const { two, size, W, D } = MAPS.cabin(i.made),
          [a, b] = I.plot(i.made),
          c = Math.cos(i.dock),
          s = Math.sin(i.dock),
          u = (W / 2) * size,
          v = (-D / 2) * size;
        return {
          key: "own",
          of: i,
          name: two ? "little5" : "timber4",
          x: i.x + a - c * u - s * v,
          z: i.z + b + s * u - c * v,
          size,
          yaw: i.dock,
          W,
          D,
          door: two ? 56 : 24,
          half: 7,
        };
      }),
    ].map(h => {
      const c = Math.cos(h.yaw),
        s = Math.sin(h.yaw),
        u = (h.W / 2) * h.size,
        v = (-h.D / 2) * h.size;
      h.cx = h.x + c * u + s * v;
      h.cz = h.z - s * u + c * v;
      h.at = (a, b) => [h.cx + c * a + s * b, h.cz - s * a + c * b];
      h.to = (x, z) => [c * (x - h.cx) - s * (z - h.cz), s * (x - h.cx) + c * (z - h.cz)];
      // the inner face of the walls, and the outer edge of the eaves
      h.iw = (h.W / 2 - 2) * h.size - 1.1;
      h.id = (h.D / 2) * h.size - 1.1;
      h.ow = (h.W / 2 + 7) * h.size;
      h.od = (h.D / 2 + 9) * h.size;
      h.da = (h.door - h.W / 2) * h.size;
      h.dw = h.half * h.size;
      h.E = 25 * h.size;
      if (h.key === "van") {
        h.ow = (h.W / 2 + 2.2) * h.size;
        h.od = (h.D / 2 + 3.2) * h.size;
      }
      let top = I.h(h.x, h.z) + 0.55;
      for (let a = -1; a <= 1; a += 0.25)
        for (let b = -1; b <= 1; b += 0.25) top = Math.max(top, I.h(...h.at(a * h.iw, b * h.id)) + 0.12);
      h.y = top;
      h.do = [];
      h.lamps = [];
      return h;
    });
    return LIST;
  };
  // Bobobson's van (tools/blender/wares.py): a house as well, with a cab before it and a post behind, and nobody walks through those
  const VAN = { cx: PLAN.hearth.VAN[0], cz: PLAN.hearth.VAN[1], yaw: (10 * Math.PI) / 6, size: 0.9, W: 46, D: 24 };
  const parked = (h, x, z, by = 0) => {
    if (h.key !== "van") return false;
    const [a, b] = h.to(x, z),
      e = (h.W / 2) * h.size;
    return (a < -e + 1 && a > -e - 21.6 - by && Math.abs(b) < 9.2 + by) || Math.hypot(a - e - 12, b - 2.4) < 1.9 + by;
  };
  const within = (h, x, z, by = 0) => {
    const [a, b] = h.to(x, z);
    return Math.abs(a) < h.iw + by && Math.abs(b) < h.id + by;
  };

  // ---- what stands in them, a mesh for each house
  const LOOK = {
    van: {
      wall: 0xf4efe6,
      low: 0xcfa878,
      floor: 0x9c8468,
      rug: 0x3a3f4a,
      rug2: 0xb8c0cc,
      bed: 0xb08a5c,
      quilt: 0x5a626e,
    },
    shop: {
      wall: 0xd8cdb4,
      low: 0x3e7a78,
      floor: 0x8e7452,
      rug: 0x3e7a78,
      rug2: 0xe8c86a,
      bed: 0x7a5a34,
      quilt: 0x4aa89a,
    },
  };
  const HUNG = 0.7;
  // with the land: the ground is cleared, and what stands in the houses is said (furnish)
  const build = (M, I) => {
    for (const h of HOUSES(I)) {
      // whatever had grown where the house stands goes. (`clear` leaves the sky over it alone: that is of the same mesh, and had holes right above every house)
      M.clear(h.cx, h.cz, h.ow + h.od + 40, (x, z) => within(h, x, z, 1) || parked(h, x, z, 1.4));
      M.stands = M.stands.filter(q => !within(h, q[0], q[1], 1) && !parked(h, q[0], q[1], 1.4));
      furnish(h);
      M.stands.push(...h.solids);
      if (h.key === "van") {
        const e = (h.W / 2) * h.size;
        M.stands.push([...h.at(e + 12, 2.4), 1.6]);
      }
    }
  };
  // what stands about, with the houses furnished as they are here: for land that was made where nobody knew how (stream.js)
  const standing = (I, stands) => {
    const M = { clear() {}, stands };
    build(M, I);
    return M.stands;
  };
  // how a house is furnished: as whoever plays has it, or the island it came with, or as it was built. null: nobody furnishes it (decor.js)
  const wanted = h => {
    const k = DECOR.key(h);
    if (!k) return null;
    return (
      (typeof MADE !== "undefined" && MADE.roomOf(k)) ||
      (h.of && h.of.made.room) ||
      h.first ||
      (h.first = DECOR.start(h))
    );
  };
  // a house from within: floor, walls and furniture in a mesh of its own (h.M), what stands in the way (h.solids), what one can do there (h.do) and its lamps
  const furnish = h => {
    const H = b3.hex,
      mix = b3.mix,
      M = new B3Mesh(),
      { iw, id, y, E, da, dw } = h,
      room = (h.src = wanted(h)),
      L =
        LOOK[h.key] ||
        Object.fromEntries(
          Object.entries({ ...DECOR.start(h).look, ...room.look }).map(([k, v]) => [k, parseInt(v.slice(1), 16)]),
        );
    h.do.length = h.lamps.length = 0;
    h.M = M;
    {
      const box = (a, b, up, w, t, d, col, kind = 0, num = 0, turn = 0, cap) => {
          const [x, z] = h.at(a, b);
          M.box(x, y + up, z, w, t, d, col, kind, num, h.yaw + turn, cap);
        },
        lathe = (x, z, R, col, o) => M.lathe(x, z, R, o.seg || 8, col, o),
        ball = (a, b, up, rx, ry, col, o) => {
          const [x, z] = h.at(a, b);
          M.ball(x, y + up, z, rx, ry, rx, col, o);
        },
        solid = (a, b, r) => solids.push([...h.at(a, b), r]),
        lamp = (a, b, up, c, k, far = 34) => {
          const [x, z] = h.at(a, b);
          h.lamps.push([[x, y + up, z], far, c, k]);
        },
        thing = (a, b, r, say, fn, o = {}) => {
          const [x, z] = h.at(a, b);
          h.do.push(Object.assign({ x, z, r, say, fn, y }, o));
        },
        solids = [];
      // the floor in boards, and the four walls: planks below, plaster over them, a rail between
      const n = 9;
      for (let k = 0; k < n; k++) {
        const w = (id * 2) / n;
        box(
          0,
          -id + w * (k + 0.5),
          -0.5,
          iw * 2 + 0.6,
          0.5,
          w - 0.12,
          mix(H(L.floor), k % 2 ? H(0x5a3a22) : H(0xf0d0a0), 0.08 + (k % 3) * 0.05),
        );
      }
      box(0, 0, -0.7, iw * 2 + 0.8, 0.55, id * 2 + 0.8, mix(H(L.floor), [0, 0, 0], 0.55));
      const wall = (a0, b0, a1, b1) => {
        const l = Math.hypot(a1 - a0, b1 - b0),
          a = (a0 + a1) / 2,
          b = (b0 + b1) / 2,
          side = Math.abs(a1 - a0) < 0.01,
          // (the house has windows of its own, and their glass comes through a wall that is level with it: so ours reach a little further in)
          put = (from, thick, up, high, col, o = from - 0.175, t = thick + 0.35) =>
            side
              ? box(a + Math.sign(a) * o, b, up, t, high, l, col)
              : box(a, b + Math.sign(b) * o, up, l, high, t, col);
        put(0.5, 0.9, -0.6, 2.5, mix(H(L.low), [0, 0, 0], 0.35));
        put(0.45, 0.7, 1.9, E * 0.34 - 1.9, H(L.low));
        put(0.4, 0.9, E * 0.34, 0.5, mix(H(L.low), [1, 1, 1], 0.35));
        put(0.5, 0.6, E * 0.34 + 0.5, E * 0.66 - 1.1, H(L.wall));
        put(0.4, 0.9, E - 0.6, 0.6, H(0x6a4528));
      };
      wall(-iw, -id, iw, -id);
      wall(-iw, -id, -iw, id);
      wall(iw, -id, iw, id);
      wall(-iw, id, da - dw, id);
      wall(da + dw, id, iw, id);
      // a mat at the door, a rug, windows with the light in them
      box(da, id - 2.1, 0, dw * 1.5, 0.16, 2.6, H(0x8a6a3c));
      if (!room) {
        box(0, 0.6, 0, iw * 0.95, 0.12, id * 0.85, H(L.rug));
        box(0, 0.6, 0.12, iw * 0.95 - 1.2, 0.12, id * 0.85 - 1.2, H(L.rug2));
        box(0, 0.6, 0.24, iw * 0.95 - 2, 0.12, id * 0.85 - 2, H(L.rug));
      }
      // what hangs on a wall (-1 the left, 1 the right, 0 the back, 2 the front) stays within HUNG of it, and what stands before it stays out of that: so all of it goes where the wall is cut down, and nothing else is cut
      const on = (s, q, deep, up, t, high, wide, col) =>
          s === 1 || s === -1
            ? box(s * (iw - deep), q, up, t, high, wide, col)
            : box(q, s ? id - deep : deep - id, up, wide, high, t, col),
        pane = (s, q, up, high, wide) => {
          on(s, q, 0.17, up, 0.3, high, wide, H(0x6a4528));
          for (const k of [-1, 1])
            on(s, q + (k * (wide - 0.6)) / 4, 0.27, up + 0.5, 0.3, high - 1, (wide - 1.4) / 2, H(0x58b4ff));
        };
      for (const s of h.key === "van" ? [] : [-1, 1]) {
        const wd = h.size * 11;
        pane(s, 0, E * 0.42, E * 0.36, wd);
        // (curtains, drawn back)
        for (const q of [-1, 1])
          on(s, (q * wd) / 1.8, 0.35, E * 0.36, 0.5, E * 0.46, wd / 4.9, H(room ? L.cloth : L.quilt));
        // (at the back, where the house has them outside; in the shop a board for the tools hangs before one)
        const q = s * h.size * (h.W > 70 ? 16.7 : 13.9),
          wide = h.size * (h.W > 70 ? 15.8 : 14.8);
        if (s > 0 && h.key === "shop") on(0, q, 0.17, E * 0.42, 0.3, E * 0.4, wide, H(0x9a7448));
        else pane(0, q, E * 0.42, E * 0.36, wide);
      }
      // (and the one beside the door)
      if (h.key !== "van") pane(2, h.size * (h.W > 70 ? -16 : 8), E * 0.42, E * 0.36, h.size * 14);
      // (a bed that the tallest of them fits in; the one in the van is as long as the van is wide)
      const LONG = h.key === "van" ? 1 : 1.4;
      const bed = (a, b, col, turn = 0, wood = H(L.bed)) => {
        const d = 11.5 * LONG,
          w = 6.4 * LONG,
          c = Math.cos(turn),
          s = Math.sin(turn),
          P = (u, v) => [a + c * u + s * v, b - s * u + c * v],
          put = (u, v, up, x, t, z, k) => box(...P(u, v), up, x, t, z, k, 0, 0, turn);
        put(0, 0, 0, w, 1.5, d, wood);
        put(0, 0, 1.5, w - 0.5, 0.75, d - 0.5, H(0xf4efe4));
        put(0, 2 * LONG, 2.2, w - 0.1, 0.35, d * 0.62, col);
        put(0, -1.4 * LONG, 2.3, w, 0.4, 1.5, mix(col, [1, 1, 1], 0.55));
        put(0, -d / 2 + 1.6, 2.2, w - 1.8, 0.8, 2.3, H(0xffffff));
        put(0, -d / 2 - 0.2, 0, w + 0.5, 4.8, 0.7, mix(wood, [0, 0, 0], 0.15));
        for (const v of [-3.6, 0, 3.6]) solid(...P(0, v * LONG), 2.5 * LONG);
        return P;
      };
      const cushion = (a, b, col) => {
        ball(a, b, 0.45, 1.9, 0.6, col, { seg: 10, rows: 5 });
        thing(a, b, 4.6, "Sit down", "sit", { seat: h.at(a, b) });
      };
      const shelf = (a, b, turn, w = 7, rows = h.key === "van" || E < 14 ? 3 : 5, wood = H(0x7a5030)) => {
        const c = Math.cos(turn),
          s = Math.sin(turn);
        // (as high as somebody can reach)
        box(a, b, 0, w, rows * 2.7 + 0.9, 1.8, wood, 0, 0, turn);
        const COL = [0xc8503c, 0x3c78b4, 0xe8c04a, 0x5a9a5a, 0x8a5aa8, 0xe8e0d0];
        for (let r = 0; r < rows; r++) {
          const up = 1 + r * 2.7;
          box(a + s * 0.75, b + c * 0.75, up, w - 0.8, 2.2, 0.7, H(0x3a2416), 0, 0, turn);
          for (let k = 0; k < 9; k++) {
            const u = -w / 2 + 0.9 + (k * (w - 1.8)) / 8,
              t = 1.3 + ((k * 7 + r * 5) % 4) * 0.2;
            if ((k + r * 3) % 7 === 5) continue;
            box(a + c * u + s * 1.0, b - s * u + c * 1.0, up, 0.55, t, 0.6, H(COL[(k * 5 + r * 2) % 6]), 0, 0, turn);
          }
        }
        solid(a - c * w * 0.28, b + s * w * 0.28, 1.6);
        solid(a + c * w * 0.28, b - s * w * 0.28, 1.6);
        thing(a + s * 2.5, b + c * 2.5, 5, "Read a book", "read");
      };
      // what follows is said as seen from its front: `turn` is where that looks, u to its left, v toward whoever stands before it
      const mul = (c, k) => c.map(v => v * k);
      const piece = (a, b, turn) => {
        const c = Math.cos(turn),
          s = Math.sin(turn),
          P = (u, v) => [a + c * u + s * v, b - s * u + c * v];
        return {
          P,
          box: (u, v, up, w, t, d, col, kind = 0) => box(...P(u, v), up, w, t, d, col, kind, 0, turn),
          ball: (u, v, up, r, t, col, o) => ball(...P(u, v), up, r, t, col, o),
          round: (u, v, L, col, o = {}) =>
            lathe(
              ...h.at(...P(u, v)),
              L.map(([q, up]) => [q, y + up]),
              col,
              Object.assign({ seg: 10, cap: true }, o),
            ),
          solid: (u, v, r) => solid(...P(u, v), r),
        };
      };
      const sofa = (a, b, turn, col, w = 13) => {
        const q = piece(a, b, turn),
          lo = mul(col, 0.78),
          n = Math.round(w / 6);
        q.box(0, 0, 0.6, w, 2.4, 6, lo);
        q.box(0, -2.6, 0.6, w, 8.2, 1.8, col);
        for (const e of [-1, 1]) q.box(e * (w / 2 + 0.6), 0.1, 0.6, 1.7, 5.4, 6.2, col);
        for (let k = 0; k < n; k++) {
          const u = ((k + 0.5) / n - 0.5) * (w - 0.4);
          q.box(u, 0.6, 3, (w - 0.4) / n - 0.25, 1.4, 4.8, mix(col, [1, 1, 1], 0.12));
          q.box(u, -1.5, 4.4, (w - 0.4) / n - 0.4, 3.8, 1.1, mix(col, [1, 1, 1], 0.06));
          thing(...q.P(u, 5.4), 4.6, "Sit down", "sit", {
            seat: h.at(...q.P(u, 1.5)),
            turn: h.yaw + turn,
            act: "bench",
          });
        }
        q.ball(w / 2 - 1.6, 0.2, 5.6, 1.5, 1.4, H(0xf0c04a), { seg: 7, rows: 5, flat: true });
        for (let u = -w / 2 + 1.5; u <= w / 2 - 1.4; u += 3.2) q.solid(u, -0.4, 2.6);
      };
      const wardrobe = (a, b, turn, col = H(0x8a5a34)) => {
        const q = piece(a, b, turn);
        q.box(0, 0, 0, 8.4, 18.4, 4.2, col);
        q.box(0, 0.1, 18.4, 9.2, 0.8, 4.9, mul(col, 0.8));
        for (const e of [-1, 1]) {
          q.box(e * 2.05, 2.15, 1.4, 3.7, 15.8, 0.3, mix(col, [1, 1, 1], 0.14));
          q.box(e * 2.05, 2.32, 2.4, 2.5, 6, 0.2, col);
          q.box(e * 2.05, 2.32, 9.8, 2.5, 6.2, 0.2, col);
          q.ball(e * 0.5, 2.6, 9, 0.35, 0.35, H(0xe8c04a), { seg: 6, rows: 4 });
          q.solid(e * 2.2, 0, 2.3);
        }
      };
      const tallLamp = (a, b, col = H(0xf4e0b0)) => {
        const q = piece(a, b, 0);
        q.round(
          0,
          0,
          [
            [1.7, 0],
            [1.5, 0.5],
            [0.24, 0.7],
            [0.2, 13.4],
          ],
          H(0x3a3a42),
        );
        q.round(
          0,
          0,
          [
            [2.5, 13],
            [1.5, 16.2],
          ],
          mix(col, [1, 1, 1], 0.2),
          { kind: 1, seg: 12 },
        );
        lamp(a, b, 13, [1.25, 0.9, 0.55], 0.8, 30);
        solid(a, b, 1);
      };
      // a table to sit up at, and stools round it
      const dining = (a, b, turn, seat, wood, w = 13, d = 7.5) => {
        const q = piece(a, b, turn);
        q.box(0, 0, 6.6, w, 0.7, d, wood);
        for (const e of [-1, 1])
          for (const f of [-1, 1]) q.box(e * (w / 2 - 0.8), f * (d / 2 - 0.8), 0, 0.8, 6.6, 0.8, mul(wood, 0.72));
        for (const [u, v, k] of [
          [-w / 4, d / 2 + 2.4, Math.PI],
          [w / 4, d / 2 + 2.4, Math.PI],
          [-w / 4, -d / 2 - 2.4, 0],
          [w / 4, -d / 2 - 2.4, 0],
        ]) {
          q.round(
            u,
            v,
            [
              [1.5, 0],
              [1.2, 3.6],
            ],
            mul(wood, 0.8),
            { seg: 6 },
          );
          q.round(
            u,
            v,
            [
              [1.9, 3.6],
              [1.9, 4.2],
            ],
            seat,
            { seg: 12 },
          );
          thing(...q.P(u, v), 3.6, "Sit down", "sit", {
            seat: h.at(...q.P(u, v)),
            turn: h.yaw + turn + k,
            act: "bench",
          });
        }
        // laid for whoever comes
        for (const [u, v] of [
          [-w / 4, d / 4],
          [w / 4, d / 4],
          [-w / 4, -d / 4],
          [w / 4, -d / 4],
        ])
          q.round(
            u,
            v,
            [
              [1.2, 7.3],
              [1.3, 7.45],
            ],
            H(0xf0f4f4),
          );
        q.round(
          0,
          0,
          [
            [0.7, 7.3],
            [1, 8.4],
            [0.6, 9.4],
          ],
          H(0x4a8ac0),
        );
        for (let k = 0; k < 5; k++)
          q.ball(
            Math.cos(k * 1.26) * 0.8,
            Math.sin(k * 1.26) * 0.8,
            10.4 + (k % 2) * 0.7,
            0.6,
            0.6,
            H([0xff8aa8, 0xffe070, 0xf4f4ff, 0xff9a5a, 0xc8a0ff][k]),
            { seg: 6, rows: 4 },
          );
        for (let u = -w / 2 + 2; u <= w / 2 - 1.8; u += 3) q.solid(u, 0, d / 2 - 1.2);
      };
      const kitchen = (a, b, turn, doors, w = 15) => {
        const q = piece(a, b, turn);
        q.box(0, 0, 0, w, 8, 4.4, H(0xe8dcc4));
        q.box(0, 0.15, 8, w + 0.5, 0.7, 5, H(0x8a5a38));
        const n = Math.round(w / 3.8);
        for (let k = 0; k < n; k++) {
          const u = ((k + 0.5) / n - 0.5) * w;
          q.box(u, 2.25, 0.9, w / n - 0.5, 6.4, 0.3, doors);
          q.box(u, 2.5, 6.1, 1.3, 0.35, 0.3, H(0xe8c04a));
          q.solid(u, 0, 2.5);
        }
        q.box(-w / 4, 0.2, 8.72, 4, 0.1, 2.8, H(0x9ab0bc));
        q.round(
          -w / 4,
          -1.6,
          [
            [0.3, 8.7],
            [0.25, 11],
          ],
          H(0xc0ccd4),
          { seg: 6 },
        );
        q.box(-w / 4, -0.8, 10.8, 0.45, 0.4, 1.9, H(0xc0ccd4));
        q.box(w / 4, 0, 8.72, 5, 0.25, 3.2, H(0xc89a60));
        q.ball(w / 4 - 1, 0.2, 9.5, 0.8, 0.7, H(0xe0483c), { seg: 8, rows: 5 });
        q.ball(w / 4 + 0.8, -0.3, 9.4, 0.6, 0.9, H(0x7ab84a), { seg: 8, rows: 5 });
        q.round(
          w / 2 - 1.4,
          -1,
          [
            [0.9, 8.7],
            [1, 11],
            [0.8, 11.3],
          ],
          H(0xd8b070),
        );
      };
      // two turntables, a mixer between them and a box at either end
      const decks = (a, b, turn) => {
        const q = piece(a, b, turn),
          dk = H(0x1c1e26);
        q.box(0, 0, 0, 12.6, 8.4, 4.6, H(0x2c2e3a));
        q.box(0, 2.4, 1, 11.4, 6.4, 0.2, H(0x3a3e50));
        for (let k = 0; k < 9; k++)
          q.box(
            -4.6 + k * 1.15,
            2.56,
            2 + ((k * 5) % 4) * 0.4,
            0.6,
            1.4 + ((k * 7) % 5) * 0.7,
            0.15,
            H([0x2ab4ff, 0x38e0d0, 0xa060ff][k % 3]),
            1,
          );
        q.box(0, 0, 8.4, 13, 0.5, 5, dk);
        for (const e of [-1, 1]) {
          q.box(e * 3.9, 0, 8.9, 4.4, 0.5, 4.2, H(0xb8bcc8));
          q.round(
            e * 3.9,
            0,
            [
              [1.8, 9.4],
              [1.8, 9.6],
            ],
            H(0x14141a),
            { seg: 16 },
          );
          q.round(
            e * 3.9,
            0,
            [
              [0.6, 9.6],
              [0.6, 9.66],
            ],
            H(e < 0 ? 0x2ab4ff : 0xff5aa0),
            { seg: 10 },
          );
          q.box(e * 3.9 + 1.7, 0.6, 9.7, 0.25, 0.25, 2.6, H(0xf0f0f4));
          // the boxes
          q.box(e * 9, -0.2, 0, 4.4, 13, 4, dk);
          for (const [up, r] of [
            [3.6, 1.6],
            [8.6, 1.25],
          ]) {
            q.box(e * 9, 1.85, up - r, r * 2.1, r * 2.1, 0.15, H(0x2c2e3a));
            q.ball(e * 9, 1.8, up, r * 0.85, r * 0.85, H(0x50586c), { seg: 10, rows: 6 });
          }
          q.solid(e * 9, 0, 2.6);
          q.solid(e * 4, 0, 2.8);
        }
        q.box(0, 0, 8.9, 2.8, 0.6, 4, H(0x2a2c36));
        for (let k = 0; k < 6; k++)
          q.box(
            -0.8 + (k % 3) * 0.8,
            -1 + (k >> 1) * 0.9,
            9.5,
            0.35,
            0.35,
            0.35,
            H([0xffd050, 0x50e0a0, 0xff5a5a][k % 3]),
            1,
          );
        q.solid(0, 0, 2.6);
        lamp(...q.P(0, 3), 9, [0.35, 0.8, 1.4], 0.6, 20);
        thing(...q.P(0, -4.6), 6.5, "Put a record on", "record");
        thing(...q.P(0, 5), 5.5, "Put a record on", "record");
      };
      const stove = (a, b, turn = 0, iron = H(0x34343c)) => {
        const q = piece(a, b, turn);
        q.box(0, 0, 0, 4.6, 4.6, 3.6, iron);
        q.box(0, 0, 4.6, 5, 0.4, 4, mix(iron, [1, 1, 1], 0.14));
        q.box(0, 1.75, 1.0, 2.9, 2.1, 0.3, H(0xffa040), 1);
        for (const u of [-0.8, 0, 0.8]) q.box(u, 1.95, 0.9, 0.25, 2.3, 0.25, H(0x26262c));
        q.round(
          0,
          -0.9,
          [
            [0.75, 5],
            [0.75, E + 1],
          ],
          mix(iron, [1, 1, 1], 0.05),
          { seg: 8 },
        );
        q.ball(1, 0.6, 5.7, 1, 0.8, H(0xc84a3a));
        q.box(1, 0.6, 6.4, 0.4, 0.4, 0.4, H(0x26262c));
        q.solid(0, 0, 2.5);
        lamp(...q.P(0, 4), 3.4, [1.35, 0.62, 0.22], 1.0, 26);
        thing(...q.P(0, 3), 5.4, "Put the kettle on", "kettle", { spout: [...h.at(...q.P(1, 0.6)), y + 7] });
      };
      const lantern = (a, b, up, c = [1.3, 0.92, 0.55], k = 1) => {
        ball(a, b, up, 0.8, 0.9, H(0xffe0a0), { seg: 8, rows: 6, kind: 1 });
        box(a, b, up + 0.8, 0.9, 0.35, 0.9, H(0x4a3020));
        lamp(a, b, up, c, k);
      };
      // in midwinter: little lights along the back, sagging from nail to nail, and a wreath by the window
      if (typeof WINTER !== "undefined" && WINTER.on()) {
        const n = 25;
        for (let k = 0; k < n; k++) {
          const u = k / (n - 1),
            sag = Math.abs(Math.sin(u * Math.PI * 4)) * 1.1;
          ball(
            (u * 2 - 1) * (iw - 0.6),
            -id + 0.35,
            E * 0.93 - sag,
            0.34,
            0.4,
            H([0xff5a4a, 0xffd050, 0x5ac8ff, 0x80f080, 0xff80d0][k % 5]),
            { seg: 6, rows: 4, kind: 1 },
          );
        }
        // (the wreath, unless something else hangs there)
        const taken =
          room &&
          DECOR.fit(DECOR.room(h), room.things).some(t => {
            const f = DECOR.foot(t);
            return (
              DECOR.KINDS[t[0]].on === "wall" && DECOR.way(t) === 1 && f[1] < id * 0.62 + 2.3 && f[3] > id * 0.62 - 2.3
            );
          });
        for (let k = 0; k < (taken ? 0 : 14); k++) {
          const a = (k / 14) * TAU;
          ball(
            -iw + 0.05,
            id * 0.62 + Math.cos(a) * 1.7,
            E * 0.66 + Math.sin(a) * 1.7,
            0.62,
            0.62,
            k % 4 ? mix(H(0x2f7a48), H(0x4fa85c), (k % 3) / 3) : H(0xd84038),
            { seg: 6, rows: 4, flat: true },
          );
        }
      }
      const N = 0x15171c,
        B = 0x4fa8e8,
        W = 0xf0f4f8;
      if (h.key === "van") {
        // the windows, from inside: the large one forward, the small one aft
        for (const [a, w] of [
          [-10.6, 9],
          [13.3, 4.2],
        ]) {
          box(a, -id + 0.02, E * 0.44, w + 0.8, E * 0.38, 0.3, H(0x26262c));
          box(a, -id + 0.14, E * 0.44 + 0.4, w, E * 0.38 - 0.8, 0.3, H(0x8fc4dc));
          for (const q of [-1, 1]) box(a + q * (w / 2 + 0.2), -id + 0.4, E * 0.4, 0.9, E * 0.46, 0.5, H(0x5a626e));
        }
        // across the back a bed, on drawers
        bed(iw - 4.6, -1.6, H(0x5a626e));
        for (const v of [-4, 0]) box(iw - 7.9, v, 0.3, 0.2, 1.0, 3.2, H(0x8a6a44));
        thing(iw - 9, 0.4, 5.6, "Lie down", "bed", { seat: h.at(iw - 4.6, -1.3), turn: h.yaw + Math.PI });
        // the kitchen along the far side: a worktop, a sink, two rings and a pan, cupboards over it, a fridge
        box(1.2, -id + 1.7, 0, 9.4, 4.6, 3.2, H(0xe8e2d6));
        box(1.2, -id + 1.7, 4.6, 9.8, 0.45, 3.6, H(0xc08a54));
        for (const a of [-2, 1.2, 4.4]) {
          box(a, -id + 3.36, 0.6, 2.8, 3.5, 0.16, H(0xf6f2ea));
          box(a + 0.9, -id + 3.5, 3.2, 0.7, 0.2, 0.16, H(0x26262c));
        }
        box(3.6, -id + 1.8, 5.0, 2.6, 0.12, 2, H(0x9aa4b0));
        box(3.6, -id + 0.7, 5.05, 0.3, 1.8, 0.3, H(0xc0c8d0));
        box(3.6, -id + 1.2, 6.7, 0.3, 0.3, 1.2, H(0xc0c8d0));
        box(-1.0, -id + 1.8, 5.05, 3.4, 0.14, 2.2, H(0x1c1c22));
        for (const a of [-1.8, -0.2]) box(a, -id + 1.8, 5.2, 1.1, 0.06, 1.1, H(0xff7a3a), 1);
        {
          const [x, z] = h.at(-1.8, -id + 1.8);
          lathe(
            x,
            z,
            [
              [0.7, y + 5.26],
              [0.85, y + 6.2],
            ],
            H(0xc84a3a),
            { seg: 10, cap: true },
          );
        }
        box(1.2, -id + 1, E * 0.7, 9.4, 3.4, 1.9, H(0xf6f2ea));
        for (const a of [-1.9, 1.2, 4.3]) box(a, -id + 2.02, E * 0.7 + 0.3, 2.8, 2.8, 0.14, H(0xe8e0d0));
        thing(-0.6, -id + 5.2, 5, "Put the kettle on", "kettle", { spout: [...h.at(-1.8, -id + 1.8), y + 7] });
        for (const a of [-2.4, 1.2, 4.8]) solid(a, -id + 1.6, 2.1);
        // up front: a bench, a table that folds, the backs of the two seats of the cab
        box(-iw + 7.2, -id + 1.5, 0, 9, 2.6, 3, H(0xb08a5c));
        box(-iw + 7.2, -id + 1.5, 2.6, 9, 0.9, 3, H(0x5a626e));
        box(-iw + 7.2, -id + 0.4, 3.4, 9, 2.6, 0.7, H(0x4a525e));
        thing(-iw + 7, -id + 3.8, 5.6, "Sit down", "sit", { seat: h.at(-iw + 7, -id + 3.2) });
        for (const a of [-iw + 4.6, -iw + 9.6]) solid(a, -id + 0.9, 1.2);
        box(-iw + 7, 0.6, 3.2, 5.2, 0.35, 3.8, H(0xc08a54));
        box(-iw + 7, 0.6, 0, 0.5, 3.2, 0.5, H(0x8c929c));
        solid(-iw + 7, 0.6, 1.9);
        lathe(
          ...h.at(-iw + 8.4, 1.0),
          [
            [0.42, y + 3.55],
            [0.46, y + 4.4],
          ],
          H(0x26262c),
          { seg: 8, cap: true },
        );
        for (const b of [-3.6, 4.2]) {
          box(-iw + 1.2, b, 0, 1.2, 6.4, 4.2, H(0x3a3f4a));
          box(-iw + 1.2, b, 6.4, 1.0, 1.8, 2.4, H(0x3a3f4a));
          solid(-iw + 1.2, b, 1.7);
        }
        cushion(-iw + 7, 4.6, H(0x26262c));
        // how the van is: hours, watts and volts on a screen by the door
        box(da + dw + 3.4, id - 0.4, E * 0.4, 5.6, 3.8, 0.4, H(0x1c1c22));
        box(da + dw + 3.4, id - 0.64, E * 0.4 + 0.3, 5.0, 3.2, 0.16, H(0x2c4468), 1);
        for (const [u, v, w, c] of [
          [-1.2, 2.3, 2.2, 0xffffff],
          [-1.7, 1.3, 1.0, 0x8ad0ff],
          [0.2, 1.3, 1.0, 0x8ad0ff],
          [-1.7, 0.7, 1.0, 0xffe08a],
          [0.2, 0.7, 1.0, 0x8af0a0],
        ])
          box(da + dw + 3.4 - u, id - 0.76, E * 0.4 + 0.3 + v, w, v > 2 ? 0.6 : 0.3, 0.08, H(c), 1);
        thing(da + dw + 3, id - 3.4, 4.6, "How's the battery?", "power");
        // a hat on a hook. There are several hats on the hook
        box(-iw + 13, id - 0.4, E * 0.62, 3, 0.4, 0.4, H(0x8a6a44));
        for (const [q, c] of [
          [-0.9, 0x26262c],
          [0.3, 0x3a3a44],
          [1.3, 0x1c1c22],
        ])
          ball(-iw + 13 + q, id - 1.0, E * 0.62 - 0.4 - q * 0.2, 0.95, 0.5, H(c), { seg: 9, rows: 5 });
        lantern(1.2, -id + 2.2, E * 0.62, [1.25, 1.05, 0.8], 1.1);
        lantern(iw - 1.6, id - 2, 6.4, [1.3, 0.92, 0.55], 0.8);
        box(iw - 1.6, id - 2, 0, 2.4, 5.4, 2.4, H(0xb08a5c));
        solid(iw - 1.6, id - 2, 1.3);
      } else if (room) {
        const R = DECOR.room(h),
          // what stands in the last row of tiles is moved up to the wall there; what hangs is on it
          up = (v, r, most, gap) => (v + r > most - 0.1 ? v + gap - HUNG : v - r < 0.1 - most ? v - gap + HUNG : v),
          kit = {
            H,
            E,
            L,
            lamp,
            thing,
            piece,
            bed,
            cushion,
            shelf,
            sofa,
            wardrobe,
            tallLamp,
            dining,
            kitchen,
            decks,
            stove,
            lantern,
            yaw: h.yaw,
            at: h.at,
            y,
          };
        for (const t of DECOR.fit(R, room.things)) {
          const K = DECOR.KINDS[t[0]],
            w = DECOR.way(t),
            [ha, hb] = DECOR.half(t),
            hung = K.on === "wall",
            a = hung ? (w === 1 ? -iw : w === 3 ? iw : t[1]) : K.on ? t[1] : up(t[1], ha, R.x, R.gx),
            b = hung ? (w === 0 ? -id : w === 2 ? id : t[2]) : K.on ? t[2] : up(t[2], hb, R.z, R.gz),
            n = solids.length,
            m = h.do.length;
          FURNITURE[t[0]](
            Object.assign(piece(a, b, w * DECOR.Q), { a, b, turn: w * DECOR.Q, n: t[3] }),
            kit,
            ...K.ink.map(([, c], i) => H(parseInt((t[5 + i] || c).slice(1), 16))),
          );
          // (whoever writes a piece needn't think of it: nothing that hangs or lies is in the way)
          if (K.on) solids.length = n;
          for (const q of h.do.slice(m)) q.of = t[0];
        }
      } else {
        // the bench along the back, and what is on it
        box(2.5, -id + 2.7, 0, 14, 4.6, 3.8, H(0x7a5a34), 0, 0, 0, H(0xb88a54));
        for (const a of [-3, 0.5, 4, 7.5]) solid(a, -id + 2.2, 2.4);
        const GEAR = (a, b, up, r, col) => {
          for (let q = 0; q < 8; q++)
            box(a + Math.cos((q / 8) * TAU) * r, b, up + Math.sin((q / 8) * TAU) * r - 0.3, 0.7, 0.7, 0.5, col);
          for (let q = 0; q < 10; q++)
            box(
              a + Math.cos((q / 10) * TAU) * r * 0.7,
              b,
              up + Math.sin((q / 10) * TAU) * r * 0.7 - 0.35,
              r * 0.55,
              0.75,
              0.4,
              mix(col, [1, 1, 1], 0.12),
            );
        };
        GEAR(-3.4, -id + 0.3, E * 0.7, 1.7, H(0xc89038));
        GEAR(-0.2, -id + 0.3, E * 0.62, 1.1, H(0x9a9aa6));
        GEAR(2.6, -id + 0.3, E * 0.74, 1.4, H(0xb86a3a));
        // tools, each on its nail
        for (let k = 0; k < 5; k++) {
          box(5 + k * 1.5, -id + 0.5, E * 0.56, 0.4, 2.4 + (k % 2) * 0.6, 0.3, H(0x8a5a34));
          box(5 + k * 1.5, -id + 0.5, E * 0.56 + 2.2, 1, 0.8, 0.35, H(k % 2 ? 0x9a9aa6 : 0xc8503c));
        }
        // jars of what may still come in useful
        for (let k = 0; k < 4; k++)
          lathe(
            ...h.at(5.4 + k * 1.3, -id + 1.6),
            [
              [0.45, y + 4.6],
              [0.5, y + 5.8],
            ],
            H([0xe8c04a, 0x6ac0b0, 0xc86a4a, 0x9aa0c8][k]),
            { seg: 8, cap: true },
          );
        thing(-0.4, -id + 5, 5.6, "Wind up the cod", "wind", { cod: [...h.at(-0.4, -id + 2.4), y + 6] });
        lantern(-iw + 2.6, -id + 2, 6.4, [1.3, 0.95, 0.5], 1);
        box(-iw + 2.6, -id + 2, 0, 2.2, 5.2, 2.2, H(0x5a5a64));
        solid(-iw + 2.6, -id + 2, 1.3);
        bed(-iw + 7 * LONG, 3.6, H(L.quilt), Math.PI / 2);
        thing(-iw + 7 * LONG, -1.4, 5.4, "Lie down", "bed", {
          seat: h.at(-iw + 7.3 * LONG, 3.6),
          turn: h.yaw - Math.PI / 2,
        });
        stove(iw - 3.3, -1.8);
        cushion(2.4, 0.6, H(0xe8a83a));
        shelf(-iw + 1.7, -id + 9, Math.PI / 2, 6);
        // Rook's side: drawers, every one with a label on it
        {
          const a0 = 16,
            b0 = -id + 1.9;
          box(a0, b0, 0, 11, 15, 3.4, H(0x34407c), 0, 0, 0, H(0x4a5aa4));
          for (let k = 0; k < 20; k++) {
            const a = a0 - 3.9 + (k % 4) * 2.6,
              up = 0.8 + ((k / 4) | 0) * 2.8;
            box(a, b0 + 1.75, up, 2.3, 2.4, 0.3, H(k === 13 ? 0xc8503c : 0x5a6cb4));
            box(a, b0 + 1.95, up + 1.3, 1.5, 0.7, 0.1, H(0xf6ecd0));
            box(a, b0 + 2, up + 0.5, 0.5, 0.35, 0.35, H(0xe8bc5c));
          }
          for (const a of [-3.4, 0, 3.4]) solid(a0 + a, b0, 2.2);
          thing(a0, b0 + 4.6, 5, "Open a drawer", "look", {
            words: [
              "“Ten.” Ten of them. You aren't told what of.",
              "“Lost.” It's full. All of it is Wingnut's.",
              "“Dropped.” Things he was told no about. Every one is folded.",
              "“Shiny.” You close it again, or you'd be here all day.",
              "“Shiny (borrowed).” There's a list in it of who, and when he means to give it back.",
              "“Seven.” It's empty. We don't talk about seven.",
              "“Spare feathers, left.” The next one says “Spare feathers, also left.”",
              "“Good days.” Slips of paper. The one on top has today on it.",
            ],
          });
        }
        // what Cog left behind when they moved out: it is still up
        {
          const a = -iw + 6.6,
            b = -id + 0.5;
          for (const [r, up, c] of [
            [1.5, 12, 0xf4efe4],
            [0.7, 12.8, 0xd8d0c0],
          ])
            box(a, b + (r < 1 ? 0.3 : 0), up, r * 2, r * 2, 0.5, H(c));
          box(a, b + 0.7, 13.3, 0.4, 0.4, 0.2, H(0xe04838), 1);
          box(a, b, 8.6, 2.6, 2.6, 0.12, H(0xfff0b0));
          thing(a, b + 4.4, 4.2, "Look at the smoke alarm", "look", {
            words: [
              "It was Cog's. There's a note under it: “I know you took it out. I put it back.” Wingnut has never moved the note.",
              "BEEP. It works. Wingnut presses it every morning, and would rather you didn't tell Cog.",
            ],
          });
        }
        // a table to draw at, and on it something with wings that isn't finished
        {
          const q = piece(iw - 8, id - 4.4, Math.PI),
            blue = H(0x2c5a94);
          q.box(0, 0, 6.8, 12, 0.6, 6, H(0xb88a54));
          for (const e of [-1, 1]) for (const f of [-1, 1]) q.box(e * 5.2, f * 2.4, 0, 0.7, 6.8, 0.7, H(0x7a5a34));
          q.box(-2.4, 0.2, 7.4, 5.4, 0.08, 4.2, blue);
          for (let k = 0; k < 4; k++) q.box(-2.4, -1.2 + k * 0.85, 7.49, 4.2 - k * 0.7, 0.03, 0.16, H(0xe8f4ff));
          q.round(
            3.2,
            0,
            [
              [0.5, 7.4],
              [1.2, 8.2],
              [1.2, 9.8],
              [0.4, 10.6],
            ],
            H(0xd8a040),
            { seg: 8, flat: true },
          );
          for (const e of [-1, 1]) q.box(3.2 + e * 2, 0, 9.4, 2.8, 0.2, 1.5, H(0xb8dcec));
          q.ball(3.2, 1.1, 9.4, 0.5, 0.5, H(0x9af0e0), { seg: 6, rows: 4, kind: 1 });
          for (const u of [-4, -1, 2, 4.6]) q.solid(u, 0, 2.4);
        }
        // barrels and a crate, with what is left over
        for (const [a, b, k] of [
          [-iw + 3, id - 3, 1],
          [-iw + 7.4, id - 2.8, 0.85],
        ]) {
          lathe(
            ...h.at(a, b),
            [
              [1.9 * k, y],
              [2.3 * k, y + 3 * k],
              [1.9 * k, y + 6 * k],
            ],
            H(0x9a6a40),
            { seg: 10, cap: true },
          );
          for (const up of [1.2, 4.4])
            lathe(
              ...h.at(a, b),
              [
                [2.2 * k, y + up * k],
                [2.25 * k, y + (up + 0.5) * k],
              ],
              H(0x5a5a64),
              { seg: 10 },
            );
          solid(a, b, 2 * k);
        }
        tallLamp(iw - 2.6, 1.4);
        // a coil that hums
        const [cx, cz] = h.at(iw - 2.6, 5.6);
        lathe(
          cx,
          cz,
          [
            [1.6, y],
            [1.6, y + 1],
            [0.8, y + 1.2],
            [0.8, y + 5],
          ],
          H(0xb86a3a),
          { seg: 10, cap: true },
        );
        ball(iw - 2.6, 5.6, 5.8, 1.2, 1.1, H(0xb8c0cc), { seg: 10, rows: 6 });
        solid(iw - 2.6, 5.6, 1.6);
        h.coil = [cx, y + 5.8, cz];
      }
      h.solids = solids;
    }
  };

  // ---- being in one
  let H = null,
    A = null,
    at = null, // the house I am in, or at the door of
    k = 0, // how far its roof is off
    inside = false,
    was = false,
    T = 0,
    kettle = 0,
    spout = null,
    wound = 0,
    cod = null,
    rest = null;
  const start = h => {
    H = h;
    A = h.api;
    HOUSES(H.isles);
  };
  // may somebody go from b to (x, z), as far as this house has a say in it? undefined: it isn't one of ours
  const hollow = (p, b, x, z) => {
    const h = LIST && LIST.find(h => h.x === p.x && h.z === p.z && h.name === p.name);
    if (!h) return undefined;
    if (parked(h, x, z, b.r * 0.8)) return !parked(h, b.x, b.z, b.r * 0.8);
    const r = b.r * 0.8,
      stop = (x, z) => {
        const [a, c] = h.to(x, z);
        if (Math.abs(a) > h.iw + 1.6 + r || Math.abs(c) > h.id + 1.6 + r) return 0;
        if (Math.abs(a) < h.iw - r && Math.abs(c) < h.id - r) return 0;
        if (c > 0 && Math.abs(a - h.da) < h.dw - 0.5) return 0;
        // (how deep in the wall)
        return Math.min(h.iw + 1.6 + r - Math.abs(a), h.id + 1.6 + r - Math.abs(c)) + 0.01;
      },
      n = stop(x, z);
    return n > 0 && n >= stop(b.x, b.z);
  };
  // is (x, z) in this house, or in a wall of it?
  const housed = (p, x, z) => {
    const h = LIST && LIST.find(h => h.x === p.x && h.z === p.z && h.name === p.name),
      [a, c] = h ? h.to(x, z) : [];
    return !!h && Math.abs(a) < h.iw + 1 && Math.abs(c) < h.id + 1;
  };
  // ---- company. A friend from the same island sees that I am in, comes round to the door, finds a cushion and stays a while
  const inn = () => A.st.herd.filter(b => b.inn);
  const seats = () =>
    at.do.filter(
      q =>
        q.fn === "sit" &&
        ![A.st.me, ...inn()].some(b => Math.hypot(b.x - q.x, b.z - q.z) < 4 || (b.cushion && b.cushion === q)),
    );
  const ask = () => {
    const m = A.st.me,
      L = A.st.herd.filter(
        b =>
          !b.guest && !b.inn && !b.fishing && b.act !== "sleep" && H.free(b) && Math.hypot(b.x - m.x, b.z - m.z) < 95,
      ),
      Q = seats();
    if (!L.length || !Q.length) return false;
    const h = at,
      // (it is his van)
      b = (h.key === "van" && L.find(b => b.name === "bobobson")) || H.pick(L),
      q = H.pick(Q);
    b.inn = h;
    b.cushion = q;
    b.job = "in";
    b.t = 50;
    b.seat = undefined;
    H.send(b, h.at(h.da, h.id + 6), () =>
      H.send(b, h.at(h.da, h.id - 3.4), () => {
        if (inside && at === h) H.say(b, H.pick(H.words.lines.knock));
        H.send(b, q.seat, () => {
          b.look = Math.atan2(h.cx - b.x, h.cz - b.z);
          H.pose(b, "sit");
          b.t = 45 + Math.random() * 60;
        });
      }),
    );
    return true;
  };
  // his time is up, or he has lost his way: out by the door. False: he is out
  const out = b => {
    const h = b.inn;
    if (!h) return false;
    b.cushion = null;
    if (!within(h, b.x, b.z, 2.2)) {
      b.inn = null;
      return false;
    }
    b.job = "in";
    b.t = 0;
    H.send(b, h.at(h.da, h.id - 3.4), () => H.send(b, h.at(h.da, h.id + 6.5), () => (b.inn = b.job = null)));
    return true;
  };
  let bell = 7;
  // the pictures of the rooms: made when somebody comes near, and thrown away with the house, or when it is furnished anew
  const drawn = new Map(); // house -> [its mesh as numbers, as a picture]
  const shown = h => {
    let q = drawn.get(h);
    if (!q || q[0] !== h.M) {
      if (q) A.R.drop(q[1]);
      const v = h.M.v;
      drawn.set(h, (q = [h.M, A.R.mesh(Float32Array.from(v), new Float32Array((v.length / 11) * 3))]));
    }
    return q[1];
  };
  // a house that is to be furnished otherwise than it is, is: a page was open on it, a friend is host now, a save was read
  const again = () => {
    let news = false;
    for (const h of LIST) {
      if (h.src === wanted(h)) continue;
      news = true;
      furnish(h);
    }
    for (const [h, q] of drawn)
      if (!LIST.includes(h)) {
        A.R.drop(q[1]);
        drawn.delete(h);
      }
    if (!news) return;
    const S = A.st.land;
    // (another list, or the engine goes on by the old one)
    S.stands = [...S.stands.filter(q => !LIST.some(h => within(h, q[0], q[1], 1))), ...LIST.flatMap(h => h.solids)];
    rest = null;
    for (const b of [A.st.me, ...inn()]) clear(b);
  };
  // whoever has furniture set down on them, or round them so that there's no way to the door any more, goes to the nearest tile from which there is one. The way in is always clear
  const clear = b => {
    const h = LIST.find(h => within(h, b.x, b.z));
    if (!h) return;
    // (they sat on something that may be gone)
    if (b.act === "sit" || b.act === "bench" || b.act === "sleep") b.act = "";
    // (as blocked in area.js and hollow have it, or they'd be left behind a gap that is too narrow, between two things or along a wall)
    const hit = (x, z) => {
      const [u, v] = h.to(x, z),
        r = b.r * 0.8;
      if ((Math.abs(u) > h.iw - r || Math.abs(v) > h.id - r) && !(v > 0 && Math.abs(u - h.da) < h.dw - 0.5))
        return true;
      return h.solids.some(q => q[2] >= 0.9 && Math.hypot(q[0] - x, q[1] - z) < q[2] + b.r);
    };
    const R = DECOR.room(h),
      seen = new Set(),
      free = [],
      next = [];
    for (let u = Math.ceil(R.door[0]); u <= R.door[1]; u++) next.push([u, R.z - 1]);
    while (next.length) {
      const [u, v] = next.pop(),
        id = u + "," + v,
        [x, z] = h.at(u, v);
      if (Math.abs(u) > R.x || Math.abs(v) > R.z || seen.has(id) || hit(x, z)) continue;
      seen.add(id);
      free.push([x, z]);
      next.push([u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]);
    }
    let best = 1e9,
      to = null;
    for (const [x, z] of free) {
      const d = Math.hypot(x - b.x, z - b.z);
      if (d < best) [best, to] = [d, [x, z]];
    }
    if (!hit(b.x, b.z) && best < 1.5) return;
    if (to) [b.x, b.z] = to;
  };
  const tick = dt => {
    T += dt;
    again();
    // (nobody comes to see somebody who sleeps, nor while others are over: there a guest may be sitting)
    if (!inside || rest) bell = Math.max(bell, 5);
    else if ((bell -= dt) < 0) bell = !H.alone() || inn().length > 1 || !ask() ? 9 : 16 + Math.random() * 20;
    const m = A.st.me,
      off = H.g.aboard || WYRM.up || SWIM.on || m.up > (was ? 15 : 6); // (a jump indoors is no leaving)
    let near = null;
    inside = false;
    if (!off)
      for (const h of LIST) {
        const [a, b] = h.to(m.x, m.z);
        if (Math.abs(a) < h.iw + 0.8 && Math.abs(b) < h.id + 0.8) {
          near = h;
          inside = true;
        } else if (Math.abs(a - h.da) < h.dw + 1 && b > 0 && b < h.id + 7) near = h;
      }
    if (near && near !== at) {
      at = near;
      k = 0;
    }
    if (inside !== was) SOUND.door();
    was = inside;
    k += ((near ? 1 : 0) - k) * (1 - Math.exp(-dt * 7));
    if (!near && k < 0.02) at = null;
    A.st.indoor = (A.st.indoor || 0) + ((inside ? 1 : 0) - (A.st.indoor || 0)) * (1 - Math.exp(-dt * 4));
    for (const p of A.st.props)
      if (p.fixed && LIST.some(h => h.x === p.x && h.z === p.z)) p.open = !!at && at.x === p.x && at.z === p.z;
    if (inside && SAVE.first("in_" + at.key)) {
      H.log(
        {
          home: "Went in and shut the door. It was still open.",
          cottage: "Had a look round the cottage.",
          van: "Went into Bobobson's van. Wiped both feet. He watched.",
          shop: "Saw Wingnut's workshop. Touched nothing. Touched one thing.",
          own: "Went into a house on an island of our own.",
        }[at.key],
      );
      H.wish("In out of the wind");
    }
    if (kettle > 0 && (kettle -= dt) <= 0) {
      SOUND.whistle(m.x, m.z);
      if (inside)
        H.say(
          m,
          H.pick([
            "Tea!",
            "*pours, blows, sips*",
            "Two sugars. Three. Don't look at me.",
            "It's a cup of warm. That's all it is, and it's plenty.",
          ]),
        );
    }
    if (wound > 0) wound -= dt;
    // whoever lay down and has got up again
    if (rest && (m.act !== "sleep" || Math.hypot(m.x - rest.seat[0], m.z - rest.seat[1]) > 1)) rest = null;
  };
  const settle = (q, act) => {
    const m = A.st.me;
    m.x = q.seat[0];
    m.z = q.seat[1];
    // (on a sofa or a stool the feet are on the floor)
    m.y = act === "bench" ? q.y : A.high(m.x, m.z, q.y + 4);
    if (q.turn !== undefined) m.yaw = m.want = q.turn;
    else m.yaw = m.want = Math.atan2(at.cx - m.x, at.cz - m.z);
    // (who sleeps lies across, his head to his right: on a bed it goes to the pillow)
    if (act === "sleep" && m.K.legs !== false) m.yaw = m.want = m.yaw + Math.PI / 2;
    m.act = "";
    m.actK = 0;
    A.strike(m, act);
  };
  const DO = {
    sit: q => settle(q, q.act || "sit"),
    // whoever is about dances to it, the one who put it on first of all
    record: () => {
      SOUND.chimes();
      A.strike(A.st.me, "dance");
      for (const b of A.st.herd) if (b.inn && b.act !== "sleep" && !b.talk) A.strike(b, "dance");
      H.toast(
        H.pick([
          "Side B. The good side.",
          "It crackles. It is meant to.",
          'Somebody has written "loud" on the sleeve.',
        ]),
      );
    },
    bed: q => {
      settle(q, "sleep");
      rest = q;
    },
    // as the screen by his door has it: what the sun gives, what comes along the lead, and how full it is
    power: () => {
      const t = A.st.tod,
        w = WEATHER.wet > 0.3,
        sun = { day: w ? 38 : 212, eve: w ? 12 : 74, dusk: 5.4, night: 0 }[t] || 0,
        v = (n, d = 1) => n.toFixed(d),
        c = new Date();
      SOUND.ui("on");
      A.strike(A.st.me, "think");
      H.toast(
        "Solar " +
          v(sun) +
          " W · Hookup 120.02 W · Alternator 0.0 W · Battery 99.96%. Outside " +
          (w ? "rain" : t === "night" ? "stars" : "partly cloudy") +
          ", 8°. Inside 24.47°.",
        null,
        String(c.getHours()).padStart(2, "0") +
          ":" +
          String(c.getMinutes()).padStart(2, "0") +
          ", " +
          c.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }),
      );
      const b = A.st.herd.find(b => b.name === "bobobson" && Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < 40);
      if (b)
        H.say(
          b,
          H.pick([
            "NINETY NINE POINT NINE SIX. GOOD NUMBER.",
            "BOBOBSON WATCH NUMBER. NUMBER GO UP. GOOD EVENING.",
            "NO TOUCH. LOOK WITH EYES.",
          ]),
        );
    },
    read: () => {
      A.strike(A.st.me, "think");
      H.toast(H.pick(H.words.books), null, "You read a page");
    },
    kettle: q => {
      kettle = 6;
      spout = q.spout;
      SOUND.plop(q.x, q.z, 0.6);
    },
    notes: () => {
      SOUND.chimes();
      A.strike(A.st.me, "wave");
    },
    look: q => H.toast(H.pick(q.words)),
    wind: q => {
      wound = 5;
      cod = q.cod;
      SOUND.plop(q.x, q.z, 0.8);
      H.say(A.st.me, H.pick(["*click click click click*", "Go on, little fish.", "It's off!"]));
    },
  };
  const offer = () => {
    const m = A.st.me;
    if (!inside || !at) return null;
    if (rest) {
      const t = H.later();
      return t ? ["Sleep till " + t[1], () => H.sleep(t[0])] : null;
    }
    if (m.act) return null;
    const d = q => Math.hypot(q.x - m.x, q.z - m.z) / q.r,
      q = at.do
        .filter(q => d(q) < 1 && !(q.fn === "kettle" && kettle > 0) && !(q.fn === "wind" && wound > 0))
        .sort((a, b) => d(a) - d(b))[0];
    return q ? [q.say, () => DO[q.fn](q)] : null;
  };
  // the cut, the lamps, the steam. The rest of what flies about (rain, fireflies) stays outside
  const scene = (s, out) => {
    // (the door stands open: the room is there for whoever looks in)
    const m = A.st.me;
    for (const h of LIST) if (Math.hypot(h.cx - m.x, h.cz - m.z) < 260) s.world.push({ m: shown(h) });
    if (!at || k < 0.01) return;
    const h = at,
      p = out.p;
    let n = 0;
    for (let i = 0; i < out.n; i++) {
      const o = i * 16;
      if (within(h, p[o], p[o + 2], 1.5) && p[o + 1] < h.y + 40) continue;
      if (n < i) p.copyWithin(n * 16, o, o + 16);
      n++;
    }
    out.n = n;
    s.cut = {
      c: [h.cx, h.cz, Math.cos(h.yaw), Math.sin(h.yaw)],
      a: [h.iw - HUNG, h.id - HUNG, h.ow, h.od],
      b: [h.y, h.E, k, h.da],
      d: h.dw,
    };
    if (k > 0.3) {
      // (there is light for eight at once: in a room with more, for those nearest to whoever is in it)
      const mine = h.lamps
        .map(([c, r, col, f]) => ({ c, r, col, f }))
        .sort((a, b) => Math.hypot(a.c[0] - m.x, a.c[2] - m.z) - Math.hypot(b.c[0] - m.x, b.c[2] - m.z))
        .slice(0, 8);
      const had = out.lamps.splice(0);
      for (const q of mine) out.lamp(q.c, q.r, q.col, q.f * k * (0.94 + 0.06 * Math.sin(T * 7 + q.c[0])));
      out.lamps.push(...had);
    }
    if (kettle > 0 && kettle < 5)
      for (let i = 0; i < 9; i++) {
        const u = (T * 0.7 + i / 9) % 1;
        out.dot(
          [spout[0] + Math.sin(i * 2 + T) * u, spout[2] + u * 6, spout[1] + Math.cos(i * 3 + T) * u],
          0.5 + u * 1.6,
          [1, 1, 1],
          0.5 * (1 - u),
          { s: 0, add: 0 },
        );
      }
    if (h.coil && Math.sin(T * 1.7) > 0.2)
      for (let i = 0; i < 5; i++) {
        const a = Math.floor(T * 14) * 2.4 + i;
        out.dot(
          [
            h.coil[0] + Math.cos(a) * (1 + i * 0.35),
            h.coil[1] + Math.sin(a * 1.7) * 1.2,
            h.coil[2] + Math.sin(a) * (1 + i * 0.35),
          ],
          0.35,
          [0.6, 0.9, 1],
          0.9,
          { s: 0, add: 1 },
        );
      }
    if (h.key === "shop") {
      const q = h.do.find(q => q.cod).cod,
        go = Math.max(0, wound);
      s.mons.push(
        H.fish(
          "f_cog",
          [
            q[0] + Math.sin(T * 5) * go * 0.25,
            q[2] + Math.abs(Math.sin(T * 11)) * Math.min(1, go) * 1.2,
            q[1] + Math.cos(T * 5) * go * 0.25,
          ],
          h.yaw + (go ? T * 4 : 1.2),
          4.4,
        ),
      );
    }
  };
  return {
    out,
    HOUSES,
    build,
    about: standing,
    furnish,
    start,
    hollow,
    within: housed,
    tick,
    scene,
    offer,
    // the house by the name it has in the save (decor.js)
    called: k => LIST && LIST.find(h => DECOR.key(h) === k),
    // is somebody in the house I am in?
    holds: b => {
      if (!at) return false;
      const [x, z] = at.to(b.x, b.z);
      return Math.abs(x) < at.iw + 0.8 && Math.abs(z) < at.id + 0.8;
    },
    get inside() {
      return inside;
    },
    get at() {
      return at;
    },
  };
})();
