// How each piece of furniture is made: a function for every kind in decor.js, under its name. indoors.js calls it with the piece's place, what there is to build with, and its colours.
//   q: said as seen from its front, u to its left, v toward whoever stands before it, `up` from the floor: q.box(u, v, up, wide, high, deep, colour, glows), q.ball(u, v, up, r, half its height, colour), q.round(u, v, [[r, up], ...], colour), q.solid(u, v, r) for what nobody walks through, q.P(u, v) for the room's own measure; q.a, q.b, q.turn: where it is; q.n: how many times as large
//   k: H (0xrrggbb to a colour), E (how high the eaves are), lamp, thing (something one can do there), and the pieces that were there before this (bed, sofa, stove and so on)
// It stays within its tiles (two units each; KINDS says how many). What hangs on a wall has v from 0, the wall, to 0.65, or it isn't cut away with the wall it hangs on.
const FURNITURE = (() => {
  const TAU = Math.PI * 2,
    { mix } = b3,
    mul = (c, v) => c.map(q => q * v),
    light = (c, v = 0.3) => mix(c, [1, 1, 1], v),
    dark = (c, v = 0.7) => mul(c, v);
  // (what a lamp of that colour throws about it: colours are kept as they are seen, and light adds up)
  const glow = (c, v = 1.3) => {
    const m = Math.max(...c, 0.05);
    return c.map(q => (0.12 + 0.88 * (q / m)) * v);
  };
  const legs = (q, w, d, high, t, col) => {
    for (const e of [-1, 1]) for (const f of [-1, 1]) q.box(e * (w / 2 - t), f * (d / 2 - t), 0, t, high, t, col);
  };
  // a place to sit on it: u, v where, out: how far before it one stands to be asked
  const seat = (q, k, u, v, out = 4.6, turn = 0, act = "bench") =>
    k.thing(...q.P(u, v + out), 4.8, "Sit down", "sit", { seat: k.at(...q.P(u, v)), turn: k.yaw + q.turn + turn, act });
  // on a wall: a frame, and in it a picture in squares
  const framed = (q, k, w, t, up, frame, rows) => {
    const R = rows[0].length,
      n = rows.length;
    q.box(0, 0.32, up, w, t, 0.36, frame);
    rows.forEach((L, j) =>
      L.forEach((c, i) =>
        q.box(
          -w / 2 + 0.4 + ((w - 0.8) * (i + 0.5)) / R,
          0.54,
          up + 0.4 + ((t - 0.8) * (n - 1 - j)) / n,
          (w - 0.8) / R,
          (t - 0.8) / n,
          0.1,
          c,
        ),
      ),
    );
  };
  // how high a thing of that height hangs: about where one looks
  const hang = (k, t) => Math.max(k.E * 0.42, Math.min(k.E * 0.5, k.E - 1.2 - t));

  const F = {
    // ---- to rest on
    bed(q, k, quilt, wood) {
      const P = k.bed(q.a, q.b, quilt, q.turn, wood);
      k.thing(...P(0, 0), 9.4, "Lie down", "bed", { seat: k.at(...P(0, 0.4)), turn: k.yaw + q.turn + Math.PI });
    },
    futon(q, k, quilt, mat) {
      q.box(0, 0, 0, 9.2, 0.5, 15.4, k.H(0x8a7a50));
      q.box(0, 0.1, 0.5, 8.6, 1.1, 14.6, mat);
      q.box(0, 2.6, 1.6, 8.9, 0.5, 9.6, quilt);
      q.box(0, -2, 1.7, 8.9, 0.6, 1.8, light(quilt, 0.5));
      q.ball(0, -5.6, 2, 2.6, 0.7, k.H(0xffffff), { seg: 10, rows: 5 });
      for (const v of [-4.6, 0, 4.6]) q.solid(0, v, 3);
      k.thing(...q.P(0, 0), 9.4, "Lie down", "bed", {
        seat: k.at(...q.P(0, 0.4)),
        turn: k.yaw + q.turn + Math.PI,
      });
    },
    sofa: (q, k, c) => k.sofa(...q.P(0, 0.3), q.turn, c, 13),
    settee: (q, k, c) => k.sofa(...q.P(0, 0.3), q.turn, c, 9),
    armchair: (q, k, c) => k.sofa(...q.P(0, 0.3), q.turn, c, 5),
    cushion: (q, k, c) => k.cushion(q.a, q.b, c),
    stool(q, k, c) {
      q.round(0, 0, [[1.4, 0], [1.1, 3.4]], k.H(0x7a5030), { seg: 6 }); // prettier-ignore
      q.round(0, 0, [[1.8, 3.4], [1.8, 4.1]], c, { seg: 12 }); // prettier-ignore
      k.thing(q.a, q.b, 4, "Sit down", "sit", { seat: k.at(q.a, q.b), turn: k.yaw + q.turn, act: "bench" });
    },

    // ---- to work at, and to put things in
    table(q, k, wood) {
      q.round(0, 0, [[1.2, 0], [0.7, 0.5], [0.7, 2]], dark(wood, 0.6), { seg: 8 }); // prettier-ignore
      q.round(0, 0, [[2.9, 2], [2.9, 2.5]], wood, { seg: 14 }); // prettier-ignore
      q.solid(0, 0, 2.3);
      // a mug, and something on a plate
      q.round(1.2, 0.6, [[0.42, 2.5], [0.46, 3.3]], k.H(0xf0e8dc), { seg: 8 }); // prettier-ignore
      q.round(-0.9, -0.6, [[1, 2.5], [1.1, 2.62]], k.H(0xe8f0f4)); // prettier-ignore
      q.ball(-0.9, -0.6, 2.85, 0.6, 0.35, k.H(0xc88a48), { seg: 7, rows: 4 });
    },
    dining: (q, k, seats, wood) => k.dining(q.a, q.b, q.turn, seats, wood),
    desk(q, k, wood, chair) {
      // (its back to the wall: whoever sits at it looks that way)
      q.box(0, -2.4, 6.4, 11.6, 0.6, 4.8, wood);
      for (const e of [-1, 1]) q.box(e * 4.6, -2.4, 0, 2, 6.4, 4.2, dark(wood, 0.8));
      for (const up of [1, 3.4]) q.box(4.6, -0.2, up, 1.7, 1.9, 0.2, light(wood, 0.15));
      // a book that lies open, more of them, and a lamp
      for (const e of [-1, 1]) q.box(e * 0.95 - 0.4, -1.6, 7, 1.8, 0.16, 2.4, k.H(0xf4efe0));
      for (let i = 0; i < 4; i++)
        q.box(-0.4 + (i % 2 ? 0.95 : -0.95), -2.2 + (i >> 1) * 0.9, 7.17, 1.2, 0.03, 0.14, k.H(0x6a6a7a));
      [0x7a4fc0, 0x3c78b4, 0xc8503c].forEach((c, i) =>
        q.box(4.2 + (i % 2) * 0.3, -3, 7 + i * 0.55, 2.8, 0.5, 2, k.H(c)),
      );
      q.round(-4.4, -3.2, [[0.8, 7], [0.7, 7.3], [0.16, 7.4], [0.14, 9.8]], k.H(0x2c2e3a), { seg: 8 }); // prettier-ignore
      q.round(-4.4, -3.2, [[1.2, 9.5], [0.5, 10.8]], k.H(0xffe2a0), { seg: 10, kind: 1 }); // prettier-ignore
      k.lamp(...q.P(-4, -1), 10, [1.2, 0.95, 0.6], 0.7, 20);
      q.box(0, 2.6, 3.2, 3.2, 0.7, 3, chair);
      q.box(0, 4, 3.6, 3.2, 4, 0.5, chair);
      legs(Object.assign({}, q, { box: (u, v, ...r) => q.box(u, v + 2.6, ...r) }), 3.2, 3, 3.2, 0.5, dark(wood, 0.7));
      for (const u of [-4.4, -1.6, 1.6, 4.4]) q.solid(u, -2.4, 2.2);
      const s = q.P(0, 2.4);
      k.thing(...q.P(0, 3.6), 5.4, "Sit down", "sit", {
        seat: k.at(...s),
        turn: k.yaw + q.turn + Math.PI,
        act: "bench",
      });
      k.thing(...q.P(4.6, 2), 3.4, "Read a book", "read");
    },
    workbench(q, k, wood) {
      const G = k.H(0x9a9aa6),
        B = k.H(0xc89038);
      q.box(0, -0.3, 5.2, 13.6, 0.8, 5, light(wood, 0.16));
      legs(Object.assign({}, q, { box: (u, v, ...r) => q.box(u, v - 0.3, ...r) }), 13, 4.8, 5.2, 0.8, wood);
      q.box(0, -0.3, 1.2, 12, 0.5, 4, dark(wood, 0.8));
      // half of something with a wheel in it, and what it takes
      q.round(-3, -0.4, [[1.6, 6], [1.6, 6.7]], B, { seg: 12 }); // prettier-ignore
      for (let i = 0; i < 8; i++)
        q.box(-3 + Math.cos((i / 8) * TAU) * 1.8, -0.4 + Math.sin((i / 8) * TAU) * 1.8, 6, 0.6, 0.6, 0.6, B);
      q.round(-3, -0.4, [[0.4, 6.7], [0.3, 8.6]], G, { seg: 6 }); // prettier-ignore
      q.ball(-3, -0.4, 9, 0.7, 0.7, k.H(0x6fe8dc), { seg: 8, rows: 6, kind: 1 });
      q.box(2.4, 0, 6, 4, 0.08, 3, k.H(0x2c5a94));
      for (let i = 0; i < 3; i++) q.box(2.4, -0.8 + i * 0.8, 6.09, 3 - i * 0.6, 0.03, 0.14, k.H(0xe8f4ff));
      q.box(5.6, -1.4, 6, 0.4, 0.4, 2.6, k.H(0x8a5a34));
      q.box(5.6, -2.4, 6, 1.3, 0.8, 0.7, G);
      for (let i = 0; i < 3; i++)
        q.round(-6 + i * 0.1, -1.6 + i * 1.3, [[0.45, 6], [0.5, 7.2]], k.H([0xe8c04a, 0x6ac0b0, 0xc86a4a][i]), { seg: 8 }); // prettier-ignore
      for (let i = 0; i < 3; i++)
        q.box(-3.6 + i * 3.4, -0.3, 1.7, 2.6, 1.6 + (i % 2) * 0.7, 2.6, dark(k.H(0xb08a5c), 0.8 + i * 0.1));
      k.lamp(...q.P(-3, 0.4), 9.4, [0.5, 1.1, 1.05], 0.5, 16);
      for (const u of [-5, -1.7, 1.7, 5]) q.solid(u, -0.3, 2.4);
    },
    shelf: (q, k, wood) => k.shelf(q.a, q.b, q.turn, 7.6, k.E < 14 ? 3 : 5, wood),
    lowshelf(q, k, wood) {
      k.shelf(q.a, q.b, q.turn, 5.7, 2, wood);
      // (something stands on it)
      q.round(-1.6, 0, [[0.5, 6.3], [0.8, 7], [0.4, 8]], k.H(0x5a9ac8), { seg: 8 }); // prettier-ignore
      q.box(1.2, 0, 6.3, 1.6, 1.6, 0.4, k.H(0x4a3020));
      q.box(1.2, 0.22, 6.5, 1.2, 1.2, 0.06, k.H(0xffe08a));
    },
    dresser(q, k, wood) {
      q.box(0, -0.2, 0, 7.4, 5, 3, wood);
      q.box(0, -0.1, 5, 7.9, 0.5, 3.4, light(wood, 0.25));
      for (const e of [-1, 1])
        for (const up of [0.6, 2.7]) {
          q.box(e * 1.8, 1.36, up, 3.2, 1.8, 0.16, light(wood, 0.12));
          q.ball(e * 1.8, 1.5, up + 0.9, 0.25, 0.25, k.H(0xe8c04a), { seg: 6, rows: 4 });
        }
      for (let i = 0; i < 4; i++)
        q.round(-2.9 + i * 1.1, -0.2, [[0.4, 5.5], [0.46, 6.3 + (i % 2) * 0.4]], k.H([0xf0e8dc, 0x5a9ac8, 0xe8b04a, 0xc8503c][i]), { seg: 8 }); // prettier-ignore
      k.lantern(...q.P(2.6, -0.2), 6.6);
      for (const u of [-2.2, 0, 2.2]) q.solid(u, -0.2, 1.8);
    },
    wardrobe(q, k, wood) {
      const high = Math.min(18.4, k.E - 2.4);
      q.box(0, 0, 0, 8.8, high, 3.4, wood);
      q.box(0, 0.05, high, 9.4, 0.8, 3.8, dark(wood, 0.8));
      for (const e of [-1, 1]) {
        q.box(e * 2.15, 1.76, 1.4, 3.9, high - 2.6, 0.26, light(wood, 0.14));
        q.box(e * 2.15, 1.92, 2.4, 2.6, high * 0.32, 0.16, wood);
        q.box(e * 2.15, 1.92, high * 0.52, 2.6, high * 0.34, 0.16, wood);
        q.ball(e * 0.5, 2.1, high / 2, 0.33, 0.33, k.H(0xe8c04a), { seg: 6, rows: 4 });
      }
      for (const u of [-2.6, 0, 2.6]) q.solid(u, 0, 1.9);
    },
    chest(q, k, wood, band) {
      q.box(0, 0, 0, 5.4, 2.4, 3.4, wood);
      q.box(0, 0, 2.4, 5.6, 0.7, 3.6, light(wood, 0.1));
      q.box(0, 0, 3.1, 5.2, 0.5, 2.8, light(wood, 0.18));
      for (const e of [-1, 1]) {
        q.box(e * 1.9, 0, 0, 0.6, 3.14, 3.7, band);
        q.box(e * 1.9, 0, 3.1, 0.6, 0.6, 2.9, band);
      }
      q.box(0, 1.8, 1.6, 0.9, 1.1, 0.3, band);
      for (const u of [-1.4, 1.4]) q.solid(u, 0, 1.8);
    },
    screen(q, k, paper, frame) {
      const high = Math.min(12.5, k.E - 2);
      for (let i = 0; i < 4; i++) {
        const u = -3.7 + i * 2.46,
          v = i % 2 ? 0.28 : -0.28;
        q.box(u, v, 0, 2.4, high, 0.3, frame);
        for (const f of [-1, 1])
          for (let j = 0; j < 4; j++)
            q.box(u, v + f * 0.17, 1 + ((high - 1.4) * j) / 4, 1.9, (high - 1.4) / 4 - 0.3, 0.1, paper);
        q.solid(u, 0, 1.3);
      }
    },

    // ---- kitchen and warmth
    stove: (q, k, iron) => k.stove(...q.P(0, -0.1), q.turn, iron),
    kitchen: (q, k, doors) => k.kitchen(...q.P(0, -0.3), q.turn, doors, 15),
    teatable(q, k, wood, pot) {
      q.box(0, 0, 1.6, 7.4, 0.5, 5, wood);
      legs(q, 6.8, 4.6, 1.6, 0.6, dark(wood, 0.8));
      q.box(0, 0, 2.1, 3.4, 0.14, 2.6, dark(wood, 0.6));
      q.ball(0, 0, 3.1, 1.1, 0.95, pot, { seg: 10, rows: 6 });
      q.ball(0, 0, 4.1, 0.3, 0.3, dark(pot), { seg: 6, rows: 4 });
      q.box(1.4, 0, 3, 0.9, 0.35, 0.35, pot);
      q.round(2.6, 1.4, [[0.42, 2.1], [0.6, 2.9]], light(pot, 0.5), { seg: 8 }); // prettier-ignore
      q.round(2.6, 1.4, [[0.44, 2.84], [0.44, 2.94]], k.H(0x9ab84a), { seg: 8 }); // prettier-ignore
      for (const u of [-1.8, 1.8]) q.solid(u, 0, 2.1);
      k.thing(...q.P(0, 3.6), 4.6, "Put the kettle on", "kettle", { spout: [...k.at(...q.P(1.8, 0)), k.y + 4] });
    },
    barrel(q, k, wood) {
      q.round(0, 0, [[1.5, 0], [1.85, 2.6], [1.5, 5.2]], wood); // prettier-ignore
      for (const up of [1, 3.7]) q.round(0, 0, [[1.8, up], [1.84, up + 0.45]], k.H(0x5a5a64), { cap: false }); // prettier-ignore
      q.solid(0, 0, 1.7);
    },

    // ---- lamps
    lamp: (q, k, shade) => k.tallLamp(q.a, q.b, shade),
    bedside(q, k, wood) {
      q.box(0, 0, 0, 1.9, 5, 1.9, wood);
      q.solid(0, 0, 1.2);
      k.lantern(q.a, q.b, 6.2);
    },
    paperlamp(q, k, c) {
      q.box(0, 0, 0, 1.9, 0.4, 1.9, k.H(0x2a1e1a));
      q.box(0, 0, 0.4, 1.5, 4.4, 1.5, light(c, 0.35), 1);
      for (const e of [-1, 1]) for (const f of [-1, 1]) q.box(e * 0.8, f * 0.8, 0.4, 0.2, 4.6, 0.2, k.H(0x2a1e1a));
      for (const up of [1.8, 3.3]) q.box(0, 0, up, 1.62, 0.14, 1.62, k.H(0x2a1e1a));
      q.box(0, 0, 4.8, 1.9, 0.3, 1.9, k.H(0x2a1e1a));
      k.lamp(q.a, q.b, 3.4, glow(c), 0.75, 22);
      q.solid(0, 0, 0.9);
    },
    tube(q, k, c) {
      const high = Math.min(13, k.E - 3);
      q.box(0, 0, 0, 1.9, 0.6, 1.9, k.H(0x1c1e26));
      q.round(0, 0, [[0.34, 0.6], [0.34, high]], light(c, 0.25), { seg: 8, kind: 1 }); // prettier-ignore
      q.round(0, 0, [[0.45, high], [0.45, high + 0.5]], k.H(0x1c1e26), { seg: 8 }); // prettier-ignore
      k.lamp(q.a, q.b, high * 0.6, glow(c, 1.2), 0.8, 28);
      q.solid(0, 0, 0.8);
    },
    shroomlamp(q, k, cap) {
      q.round(0, 0, [[0.9, 0], [0.55, 1.2], [0.5, 5]], k.H(0xf0e6d0), { seg: 10 }); // prettier-ignore
      q.round(0, 0, [[1.9, 4.7], [1.95, 5.2], [1.5, 6.5], [0.7, 7.2]], light(cap, 0.15), { seg: 14, kind: 1 }); // prettier-ignore
      for (let i = 0; i < 6; i++)
        q.ball(Math.cos(i * 1.05) * 1.45, Math.sin(i * 1.05) * 1.45, 6 + (i % 2) * 0.35, 0.28, 0.22, k.H(0xfff6e0), {
          seg: 6,
          rows: 4,
          kind: 1,
        });
      k.lamp(q.a, q.b, 5.4, glow(cap), 0.85, 28);
      q.solid(0, 0, 1);
    },

    // ---- to play and to wonder at
    decks: (q, k) => k.decks(q.a, q.b, q.turn),
    synth(q, k, body, c) {
      const wood = k.H(0x3a3a46);
      for (const e of [-1, 1]) {
        q.box(e * 3.6, 0, 0, 0.5, 5.4, 0.5, wood);
        q.box(e * 3.6, 0, 0, 0.6, 0.4, 3, wood);
      }
      q.box(0, 0, 5.4, 9.6, 1.1, 3.4, body);
      q.box(0, 0.85, 6.5, 8.8, 0.12, 1.5, k.H(0xf4f2ec));
      for (let i = 0; i < 14; i++)
        if (![2, 6, 9, 13].includes(i)) q.box(-4.1 + i * 0.63, 0.55, 6.62, 0.34, 0.12, 0.85, k.H(0x14141a));
      for (let i = 0; i < 10; i++) q.round(-3.9 + i * 0.6, -0.9, [[0.18, 6.5], [0.15, 6.85]], i % 3 ? k.H(0x9aa0b0) : c, { seg: 6, kind: i % 3 ? 0 : 1 }); // prettier-ignore
      q.box(3.4, -0.9, 6.5, 2, 0.1, 0.9, c, 1);
      for (const u of [-3, 0, 3]) q.solid(u, 0, 1.8);
      k.lamp(...q.P(2, 1), 7.4, glow(c, 0.9), 0.45, 16);
      k.thing(...q.P(0, 4), 5.2, "Play a few notes", "notes");
    },
    cabinet(q, k, body, c) {
      q.box(0, -0.2, 0, 4.6, 5.6, 3.4, body);
      q.box(0, -0.9, 5.6, 4.6, 6.6, 2, body);
      for (const e of [-1, 1]) q.box(e * 2.35, -0.5, 5.6, 0.3, 6.6, 2.8, dark(body, 0.7));
      q.box(0, 0.6, 5.6, 4.4, 0.35, 1.9, k.H(0x1c1e26));
      q.box(0, 0.16, 6.8, 3.8, 3.2, 0.14, k.H(0x14183a), 1);
      for (const [u, v, w] of [
        [-1.1, 0.5, 0.5],
        [-0.6, 1, 0.5],
        [0, 0.5, 1.1],
        [0.9, 2, 0.5],
        [-1.3, 2.4, 0.4],
        [1.2, 0.5, 0.4],
      ])
        // prettier-ignore
        q.box(u, 0.26, 6.8 + v, w, 0.4, 0.06, v > 1.5 ? k.H(0xffd050) : c, 1);
      q.box(0, 0.3, 10.8, 4.4, 1.3, 1, c, 1);
      q.round(-1.2, 0.8, [[0.14, 5.9], [0.12, 6.7]], k.H(0x9aa0b0), { seg: 6 }); // prettier-ignore
      q.ball(-1.2, 0.8, 6.9, 0.3, 0.3, k.H(0xff4a5a), { seg: 6, rows: 4 });
      for (const [u, h] of [[0.4, 0xffd050], [1.1, 0x50e0a0], [1.8, 0xff5a5a]]) q.box(u - 0.2, 0.9, 5.95, 0.45, 0.16, 0.45, k.H(h), 1); // prettier-ignore
      for (const u of [-1.2, 1.2]) q.solid(u, -0.3, 1.8);
      k.lamp(...q.P(0, 2.4), 8.4, glow(c, 1.1), 0.6, 18);
    },
    orrery(q, k, metal) {
      q.round(0, 0, [[2, 0], [1.4, 0.7], [0.4, 1], [0.32, 7.2]], metal, { seg: 12 }); // prettier-ignore
      q.ball(0, 0, 8, 0.95, 0.95, k.H(0xffd870), { seg: 12, rows: 8, kind: 1 });
      // rings of little beads, each with its planet, and how far each has got
      [[1.5, 0x5a9ac8, 0.7, 0.32], [2.1, 0xc86a4a, 2.9, 0.4], [2.7, 0x8a6ad8, 5, 0.5]].forEach(([r, c, at, s], j) => {
        for (let i = 0; i < 26; i++) {
          const w = (i / 26) * TAU;
          q.box(Math.cos(w) * r, Math.sin(w) * r, 7.9 + Math.sin(w + j) * 0.35 * j, 0.42, 0.13, 0.42, metal);
        }
        q.ball(Math.cos(at) * r, Math.sin(at) * r, 8 + Math.sin(at + j) * 0.35 * j, s, s, k.H(c), { seg: 8, rows: 6 });
      }); // prettier-ignore
      k.lamp(q.a, q.b, 9, [1.2, 0.95, 0.5], 0.5, 18);
      q.solid(0, 0, 1.7);
      k.thing(q.a, q.b, 6, "Look at the orrery", "look", {
        words: [
          "Everything goes round. Nothing hurries.",
          "One of the planets is a bead off a coat. It keeps time like the rest.",
          "Give it a push, and it comes back to where it was. It takes its time.",
        ],
      });
    },
    globe(q, k, sea) {
      q.round(0, 0, [[1.3, 0], [0.9, 0.5], [0.3, 0.8], [0.3, 3]], k.H(0x7a5030)); // prettier-ignore
      q.ball(0, 0, 4.7, 1.6, 1.6, sea, { seg: 14, rows: 9 });
      for (const [a, up, s] of [
        [0.4, 0.5, 0.6],
        [2, -0.3, 0.7],
        [3.6, 0.7, 0.5],
        [5.1, 0, 0.6],
        [1.2, 1.1, 0.4],
      ])
        // prettier-ignore
        q.ball(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 4.7 + up, s, s * 0.7, k.H(0x7cc060), { seg: 7, rows: 5, flat: true });
      q.solid(0, 0, 1.4);
    },
    telescope(q, k, metal) {
      const wood = k.H(0x6a4528);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 5; j++) {
          const w = (i / 3) * TAU + 0.5,
            r = 1.75 * (1 - j / 5);
          q.box(Math.cos(w) * r, Math.sin(w) * r, j * 1.3, 0.35, 1.34, 0.35, wood);
        }
      for (let j = 0; j < 7; j++)
        q.ball(0, 1.6 - j * 0.5, 6 + (6 - j) * 0.42, j < 2 ? 0.72 : 0.5, 0.55, j < 2 ? light(metal, 0.2) : metal, {
          seg: 8,
          rows: 6,
        });
      q.solid(0, 0, 1.3);
      k.thing(q.a, q.b, 5, "Look through it", "look", {
        words: [
          "The roof is in the way. It is a very detailed roof.",
          "Somebody has written on the lens cap: take off first.",
          "You see one star, or a gull a long way up.",
        ],
      });
    },
    crates(q, k, wood) {
      const one = (u, v, up, s) => {
        q.box(u, v, up, s, s * 0.86, s, wood);
        for (const e of [-1, 1])
          for (const f of [-1, 1]) q.box(u + (e * s) / 2.2, v + (f * s) / 2.2, up, 0.4, s * 0.88, 0.4, dark(wood));
        q.box(u, v, up + s * 0.86, s + 0.1, 0.2, s + 0.1, light(wood, 0.15));
      };
      one(-1.4, 0, 0, 2.7);
      one(1.45, 0.2, 0, 2.5);
      one(-0.4, -0.2, 2.55, 2.2);
      for (const u of [-1.4, 1.4]) q.solid(u, 0, 1.6);
    },

    // ---- what grows, and water
    plant(q, k, pot) {
      const s = q.n > 1 ? 1.6 : 1;
      q.round(0, 0, [[0.7 * s, 0], [0.95 * s, 2 * s]], pot, { seg: 8 }); // prettier-ignore
      for (let i = 0; i < 7; i++)
        q.ball(
          Math.cos(i * 2.4) * (0.4 + i * 0.12) * (s > 1 ? 1 : 0.7),
          Math.sin(i * 2.4) * (0.4 + i * 0.12) * (s > 1 ? 1 : 0.7),
          2.7 * s + (i % 3) * 0.7,
          0.8 * s,
          0.85 * s,
          mix(k.H(0x3f8a48), k.H(0x7cc060), (i % 4) / 4),
          { seg: 6, rows: 4, flat: true },
        );
      q.solid(0, 0, 1.1);
    },
    fern(q, k, pot) {
      q.round(0, 0, [[0.8, 0], [1.1, 2.2]], pot, { seg: 10 }); // prettier-ignore
      for (let i = 0; i < 9; i++) {
        const w = (i / 9) * TAU + (i % 2) * 0.2;
        for (let j = 0; j < 4; j++)
          q.ball(
            Math.cos(w) * (0.4 + j * 0.42),
            Math.sin(w) * (0.4 + j * 0.42),
            2.8 + [0.6, 1.5, 1.8, 1.4][j] + (i % 3) * 0.5,
            0.42,
            0.24,
            mix(k.H(0x2f7a4a), k.H(0x8ad070), j / 4),
            { seg: 5, rows: 3, flat: true },
          );
      }
      q.solid(0, 0, 1);
    },
    bonsai(q, k, pot) {
      q.box(0, 0, 0, 3.4, 4.4, 1.7, k.H(0x4a3428));
      q.box(0, 0, 4.4, 3.7, 0.4, 1.9, k.H(0x6a4a34));
      q.box(0, 0, 4.8, 2.2, 0.7, 1.4, pot);
      for (const [u, up, r] of [
        [0, 5.5, 0.26],
        [0.2, 6, 0.24],
        [0.1, 6.5, 0.2],
        [-0.2, 7, 0.18],
      ])
        // prettier-ignore
        q.ball(u, 0, up, r, 0.4, k.H(0x6a4528), { seg: 6, rows: 4 });
      for (const [u, v, up, r] of [
        [0.9, 0.1, 6.9, 0.65],
        [-0.9, 0, 7.5, 0.75],
        [0.1, 0, 8.2, 0.7],
      ])
        // prettier-ignore
        q.ball(u, v, up, r, 0.4, k.H(0x4a9a58), { seg: 8, rows: 5, flat: true });
      q.solid(0, 0, 1.4);
    },
    mushrooms(q, k, cap) {
      q.ball(0, 0, 0, 1.8, 0.35, k.H(0x4a6a3c), { seg: 10, rows: 4 });
      [[0, -0.2, 2.6, 1], [1, 0.6, 1.5, 0.65], [-1, 0.5, 1.8, 0.7], [0.3, 1.1, 0.9, 0.45], [-0.5, -1.1, 1.1, 0.5]].forEach(([u, v, h, r]) => {
        q.round(u, v, [[r * 0.4, 0], [r * 0.3, h]], k.H(0xf0e6d0), { seg: 7 });
        q.round(u, v, [[r, h - 0.1], [r * 0.95, h + r * 0.35], [r * 0.4, h + r * 0.8]], cap, { seg: 10 });
        for (let i = 0; i < 3; i++) q.ball(u + Math.cos(i * 2.1 + u) * r * 0.6, v + Math.sin(i * 2.1 + u) * r * 0.6, h + r * 0.55, r * 0.17, r * 0.14, k.H(0xfff6e8), { seg: 5, rows: 3 });
      }); // prettier-ignore
      q.solid(0, 0, 1);
    },
    tank(q, k, stand) {
      q.box(0, 0, 0, 7.4, 4.4, 3.2, stand);
      q.box(0, 0, 4.4, 7.7, 0.4, 3.5, dark(stand));
      q.box(0, 0, 4.8, 7.2, 0.6, 3, k.H(0xd8c088));
      q.box(0, 0, 5.4, 7.2, 3.8, 3, k.H(0x3aa8d8), 1);
      // (the water lets nothing through, so whatever swims is seen against the glass, on all four sides)
      for (const [s, f] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        // prettier-ignore
        const c = k.H(s * f > 0 ? 0xff8a3c : 0xffe070),
          u = s * 1.8,
          up = 6.4 + (s > 0 ? 1.2 : 0) + (f > 0 ? 0.3 : 0);
        q.box(u, f * 1.53, up, 1, 0.6, 0.08, c, 1);
        q.box(u - s * 0.7, f * 1.53, up + 0.05, 0.4, 0.5, 0.08, light(c, 0.3), 1);
        for (let j = 0; j < 4; j++)
          q.box(s * 3 + Math.sin(j * 1.6) * 0.16, f * 1.53, 5.4 + j * 0.6, 0.28, 0.62, 0.08, k.H(0x2f9a58), 1);
      }
      for (const e of [-1, 1]) for (const f of [-1, 1]) q.box(e * 3.6, f * 1.5, 4.8, 0.3, 4.6, 0.3, k.H(0x26262c));
      q.box(0, 0, 9.2, 7.6, 0.6, 3.4, k.H(0x26262c));
      k.lamp(...q.P(0, 2), 7, [0.4, 0.95, 1.25], 0.75, 24);
      for (const u of [-2.4, 0, 2.4]) q.solid(u, 0, 1.9);
      k.thing(...q.P(0, 3.6), 4.8, "Watch the fish", "look", {
        words: [
          "They swim to the end, and turn round. Every time it's news to them.",
          "One of them looks back.",
          "Nobody has ever caught these. Nobody has tried.",
        ],
      });
    },

    // ---- on the floor. Each lies a hair higher than the boards, so that nothing flickers
    rug(q, k, c, rim) {
      const w = 8 * q.n - 0.5,
        d = 6 * q.n - 0.5;
      q.box(0, 0, 0, w, 0.12, d, c);
      q.box(0, 0, 0.12, w - 1.2, 0.12, d - 1.2, rim);
      q.box(0, 0, 0.24, w - 2, 0.12, d - 2, c);
    },
    round(q, k, c, rim) {
      const r = 3 * q.n - 0.2;
      [[r, 0, c], [r - 0.6, 0.12, rim], [r - 1, 0.24, c]].forEach(([r, up, c]) => q.round(0, 0, [[r, up], [r, up + 0.12]], c, { seg: 28 })); // prettier-ignore
    },
    tatami(q, k, straw, edge) {
      q.box(0, 0, 0, 5.9, 0.14, 11.9, edge);
      for (let i = 0; i < 12; i++) q.box(0, -5.4 + i * 0.985, 0.14, 5, 0.12, 0.95, i % 2 ? straw : dark(straw, 0.93));
    },

    // ---- on the wall
    swirl(q, k, frame) {
      const N = k.H(0x15171c),
        B = k.H(0x4fa8e8),
        W = k.H(0xf0f4f8),
        t = Math.min(5.4, k.E * 0.36);
      framed(q, k, 6.6, t, hang(k, t), frame, [
        [N, B, B, B, N, N],
        [B, N, N, N, B, N],
        [B, N, W, N, B, N],
        [B, N, B, B, B, N],
        [N, B, N, N, N, B],
      ]);
    },
    sea(q, k, frame) {
      const S = k.H(0x8fd0f0),
        W = k.H(0x2f8ac0);
      framed(q, k, 3.7, 4.2, hang(k, 4.2), frame, [
        [S, S, k.H(0xffe08a)],
        [S, k.H(0xf0f0f0), S],
        [W, k.H(0x7a4a2a), W],
        [W, W, W],
      ]);
    },
    island(q, k, sand, land) {
      const W = k.H(0x3a9ac8),
        S = k.H(0xbfe4f4);
      framed(q, k, 5, 4.4, hang(k, 4.4), k.H(0x4a3020), [
        [S, S, S, k.H(0xffe08a), S],
        [S, S, land, S, S],
        [W, land, land, land, W],
        [W, sand, sand, sand, W],
        [W, W, W, W, W],
      ]);
    },
    poster(q, k, paper, print) {
      const t = 5.2,
        up = hang(k, t),
        d = light(print, 0.5);
      q.box(0, 0.2, up, 3.6, t, 0.12, paper);
      // a sun going down in stripes, over a grid
      [1.2, 1.9, 2.2, 2.2, 1.9].forEach((w, i) => q.box(0, 0.32, up + 4.2 - i * 0.45, w, 0.28, 0.1, print));
      for (let i = 0; i < 4; i++) q.box(0, 0.32, up + 0.4 + i * i * 0.17 + i * 0.12, 3.1, 0.09, 0.1, d);
      for (let i = -3; i <= 3; i++) q.box(i * 0.48, 0.32, up + 0.4, 0.09, 1.5, 0.1, d);
    },
    hooks(q, k, coat) {
      const up = k.E * 0.6;
      q.box(0, 0.3, up, 4.8, 0.4, 0.4, k.H(0x4a3020));
      for (const u of [-1.8, 0, 1.8]) q.box(u, 0.5, up - 0.4, 0.3, 0.5, 0.3, k.H(0xc8b060));
      q.box(-0.2, 0.34, k.E * 0.25, 2.6, k.E * 0.36, 0.6, coat);
      for (const e of [-1, 1]) q.box(-0.2 + e * 1.55, 0.34, k.E * 0.3, 0.6, k.E * 0.26, 0.5, dark(coat, 0.86));
      q.box(-0.2, 0.62, k.E * 0.25 + 1, 0.3, k.E * 0.36 - 1.6, 0.06, k.H(0x15171c));
    },
    scarf(q, k, c, hook) {
      const up = Math.min(12, k.E * 0.62);
      q.box(0, 0.3, up, 1.8, 0.4, 0.4, k.H(0x4a3020));
      q.round(0, 0.45, [[0.18, up + 0.3], [0.18, up + 0.7]], hook, { seg: 6 }); // prettier-ignore
      q.box(0, 0.4, up - 0.7, 1.5, 0.9, 0.5, c);
      q.box(-0.5, 0.34, up - 6.4, 0.8, 5.9, 0.4, c);
      q.box(0.45, 0.34, up - 4.8, 0.75, 4.3, 0.4, dark(c, 0.86));
      for (const [u, l] of [[-0.5, 6.4], [0.45, 4.8]]) for (let i = -1; i <= 1; i++) q.box(u + i * 0.26, 0.34, up - l - 0.5, 0.12, 0.5, 0.2, light(c, 0.4)); // prettier-ignore
    },
    clock(q, k, body) {
      const up = Math.min(k.E * 0.58, 12);
      const disc = (r, v, d, c, kind) => {
        // (a round thing on a wall: in rows, since a lathe only turns about what stands upright)
        const n = 9;
        for (let i = 0; i < n; i++) {
          const y = ((i + 0.5) / n) * 2 - 1;
          q.box(0, v, up + y * r - r / n, 2 * r * Math.sqrt(1 - y * y), (2 * r) / n, d, c, kind);
        }
      };
      disc(1.75, 0.22, 0.4, body);
      disc(1.4, 0.4, 0.2, k.H(0xf8f4e8));
      for (const [u, v] of [[0, 1.1], [1.1, 0], [0, -1.1], [-1.1, 0]]) q.box(u, 0.53, up + v - 0.12, 0.22, 0.24, 0.06, k.H(0x26262c)); // prettier-ignore
      q.box(0, 0.56, up, 0.18, 0.95, 0.06, k.H(0x26262c));
      q.box(-0.35, 0.56, up - 0.08, 0.7, 0.18, 0.06, k.H(0xc8402c));
    },
    board(q, k, slate, frame) {
      const t = Math.min(5.8, k.E * 0.38),
        up = hang(k, t),
        w = 7.6,
        W = k.H(0xe8f0ea);
      q.box(0, 0.26, up, w, t, 0.4, frame);
      q.box(0, 0.44, up + 0.35, w - 0.7, t - 0.7, 0.12, slate);
      const put = (u, v, x, y, c = W) => q.box(u, 0.53, up + t * v, x, y, 0.05, c);
      // a square with a line through it that keeps its direction, and three lines of working
      for (const [u, v, x, y] of [[-2.2, 0.2, 2, 0.1], [-2.2, 0.72, 2, 0.1], [-3.2, 0.2, 0.1, t * 0.52], [-1.2, 0.2, 0.1, t * 0.52]]) put(u, v, x, y); // prettier-ignore
      for (let i = 0; i < 7; i++) put(-2.95 + i * 0.25, 0.24 + i * 0.075, 0.22, 0.2, k.H(0xffe070));
      [
        [0.74, [0.5, 0.2, 0.7, 0.9]],
        [0.52, [0.9, 0.5, 0.2, 0.5]],
        [0.3, [0.4, 0.8, 0.4]],
      ].forEach(([v, L]) => {
        // prettier-ignore
        let u = -0.5;
        for (const x of L) {
          put(u + x / 2, v, x, 0.32);
          u += x + 0.35;
        }
      });
      put(0.5, 0.2, 2, 0.1, k.H(0xff9ac8));
      q.box(0, 0.5, up - 0.2, w - 1, 0.2, 0.3, frame);
      k.thing(...q.P(0, 4), 5, "Read the board", "look", {
        words: [
          "A square is pulled out of shape, and one line in it keeps its direction. That one is drawn in yellow.",
          "The last line is underlined twice. Under it, smaller: check this again.",
          'Half of it is rubbed out. What is left says "therefore".',
        ],
      });
    },
    banner(q, k, cloth, sign) {
      const up = Math.min(k.E - 1.6, 15),
        t = Math.min(9, k.E * 0.55);
      q.box(0, 0.3, up, 3.8, 0.35, 0.35, k.H(0x4a3020));
      q.box(0, 0.24, up - t, 3.2, t, 0.16, cloth);
      q.box(0, 0.26, up - t, 3.2, 0.5, 0.2, dark(cloth));
      for (let i = 0; i < 16; i++) {
        const w = (i / 16) * TAU;
        q.box(Math.cos(w) * 0.95, 0.38, up - t * 0.42 + Math.sin(w) * 0.95 - 0.2, 0.4, 0.4, 0.1, sign);
      }
      q.box(0, 0.38, up - t * 0.42 - 0.25, 0.5, 0.5, 0.1, sign);
      for (let i = 0; i < 3; i++) q.box(0, 0.38, up - t + 1.1 + i * 0.7, 1.5 - (i % 2) * 0.6, 0.25, 0.1, sign);
    },
    gears(q, k, metal) {
      const one = (u, up, r, c) => {
        for (let i = 0; i < 9; i++)
          q.box(u + Math.cos((i / 9) * TAU) * r, 0.3, up + Math.sin((i / 9) * TAU) * r - 0.25, 0.55, 0.5, 0.4, c);
        for (let i = -3; i <= 3; i++)
          q.box(u, 0.3, up + (i * r) / 3.6 - r / 7, 2 * r * Math.sqrt(1 - (i / 3.7) ** 2), r / 3.5, 0.3, light(c, 0.1));
        q.box(u, 0.5, up - 0.25, 0.5, 0.5, 0.2, dark(c, 0.55));
      };
      const up = k.E * 0.6;
      one(-1.1, up, 1.45, metal);
      one(1.45, up + 1.1, 0.95, k.H(0x9a9aa6));
      one(1.3, up - 1.6, 0.8, dark(metal, 0.8));
    },
    ring(q, k, c) {
      const up = k.E * 0.56,
        r = Math.min(2.4, k.E * 0.15);
      for (let i = 0; i < 30; i++) {
        const w = (i / 30) * TAU;
        q.box(Math.cos(w) * r, 0.4, up + Math.sin(w) * r - 0.25, 0.52, 0.5, 0.24, light(c, 0.2), 1);
      }
      for (const w of [0.8, 2.4, 4, 5.6])
        q.box(Math.cos(w) * r, 0.16, up + Math.sin(w) * r - 0.15, 0.3, 0.3, 0.3, k.H(0x26262c));
      k.lamp(...q.P(0, 3), up, glow(c, 1.25), 0.9, 30);
    },
    wave(q, k, c) {
      const up = k.E * 0.55;
      for (let i = 0; i < 40; i++) {
        const u = (i / 39 - 0.5) * 7.2;
        q.box(u, 0.4, up + Math.sin(u * 1.75) * 1.25 * Math.cos(u * 0.38) - 0.2, 0.3, 0.55, 0.22, light(c, 0.2), 1);
      }
      q.box(0, 0.16, up - 0.06, 7.4, 0.14, 0.14, k.H(0x26262c));
      k.lamp(...q.P(0, 3), up, glow(c, 1.2), 0.85, 30);
    },
    sconce(q, k, c) {
      const up = k.E * 0.6;
      q.box(0, 0.2, up - 0.6, 0.9, 1.6, 0.3, k.H(0x3a3a42));
      q.box(0, 0.42, up, 1.3, 1.7, 0.4, light(c, 0.35), 1);
      k.lamp(...q.P(0, 2), up + 1, glow(c, 1.15), 0.7, 24);
    },
  };
  return F;
})();
