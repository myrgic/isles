// The Underneath: where the stone ring on Ember Rock leads. Black rock over a sea of fire, a sky with an eye in it, a town of seven, and what it was built round, asleep. It is a land of its own (the arena `below`), and while somebody is there the isles stand still: isles.js asks BELOW.on and leaves its own things out. In here are the land, the people, what they say and want, the Long Stair, the tower, the seven seals and the dream; the bugs are bugdata.js's, the battles bugs.js's, the models tools/blender/below.py's. isles.js calls start, tick, scene, offer, eye. Kept in S.below: {seals, deep, tower, bell, tea, wish, dream, ...}. Author: wingnut.
"use strict";
const BELOW = (() => {
  Object.assign(HD_MONS, HD_BELOW);
  for (const n in HD_BELOW) {
    MON_FACE[n] = HD_BELOW[n].face;
    MON_STANCE[n] = HD_BELOW[n].stance;
  }
  const TAU = Math.PI * 2,
    HX = b3.hex,
    { mix, mul, add, sub, norm, len, smooth } = b3,
    NAME = "The Underneath",
    FIRE = -17,
    // the rocks one can stand on: [x, z, how wide, how high]
    ROCKS = [
      [0, 0, 68, 0],
      [-116, -10, 38, 4],
      [116, -10, 38, 4],
      [0, 102, 27, 2],
    ],
    // and the bridges between them: [from, to, half as wide]
    BRIDGES = [
      [0, 1, 5.5],
      [0, 2, 5.5],
      [0, 3, 7],
    ],
    GATE = [0, 110],
    STAIR = [0, -26],
    BRINK = [0, -60],
    TOWER = [44, -24],
    HIM = [0, -170, 3.6], // where he lies, and how much larger than his model
    // who lives here: how tall, where, which way they look when nobody is by, what they bring to the table, what is said
    FOLK = {
      gill: {
        name: "Mr. Gill",
        tall: 14,
        at: [11, 98],
        to: [0, 112],
        team: [
          ["anglerva", 16],
          ["eyesopod", 17],
        ],
        meet: "Ah. One from upstairs. Mind the edge, mind the fire, and don't wake him.",
        say: [
          "I mind the door. In four hundred years nobody has stolen it.",
          "If you hear your name, it's only the Pssts. If they spell it, run.",
          "He turned over once. That was Tuesday the fourteenth. Terrible Tuesday.",
          "Lovely weather. It's always this weather.",
          "The seven of us have a seal each. We don't give them away. We might lose them, though, to a decent team.",
          "I used to live in the sea. Too damp.",
        ],
        play: ["I keep two in my hat. Shall we?", "Well, well. That's my seal gone, and good riddance: it itches."],
      },
      thulie: {
        name: "Thulie",
        tall: 11,
        at: [-36, 27],
        to: [-41, 34],
        team: [
          ["psst", 18],
          ["cthulady", 19],
          ["psst", 19],
        ],
        meet: "You're so LITTLE. Are you new? I'm four thousand and a half. Do you want to see my hole?",
        say: [
          "Uncle is asleep. He's always asleep. When I'm big I'll be always asleep as well.",
          "I made a castle. It's got a dungeon. It's ALL dungeon.",
          "My wings don't work yet. Nan says they come in at nine thousand.",
          "Is it true that up there the sky is just… blue? And it doesn't look BACK?",
          "I'm not scary yet. I'm practising. Boo. Was that good?",
        ],
        play: ["Mine are the BEST ones. Ready? I'm ready.", "Again! No, wait, you get a thing. Here. Then AGAIN!"],
      },
      umber: {
        name: "Doctor Umber",
        tall: 17,
        at: [-112, 4],
        to: [-112, 20],
        team: [
          ["necronomite", 21],
          ["eyesopod", 22],
          ["necronomite", 23],
        ],
        meet: "Shh! No, not the readers. The books. They've only just gone off.",
        say: [
          "Eleven thousand volumes, and one of them has legs. Two of them. Several.",
          "I hold my place with this arm. I have been on page nine since the flood.",
          "There is a bug for every page of the great book. Bring me word of them, and I'll tell you how you stand.",
          "You may borrow anything that doesn't borrow you.",
          "Some of them change their colours. One in two hundred and fifty-six. I counted, in the war.",
        ],
        play: [
          "A practical examination, then. Quietly.",
          "Top marks. The seal is yours. Do initial here, here, and in the dream.",
        ],
      },
      nan: {
        name: "Nan of a Thousand",
        tall: 17,
        at: [21, 32],
        to: [26, 42],
        team: [
          ["baahl", 24],
          ["sporeggoth", 25],
          ["baahl", 26],
        ],
        meet: "Look at you, thin as a prayer. Sit down. I've a thousand of my own, I'll not notice one more.",
        say: [
          "A thousand young, and does one of them write? One does. He's a beetle.",
          "That's a nice scarf Gaunt has. Took me ninety years. He's a difficult neck.",
          "Six eyes, love. I saw what you did on the stairs.",
          "He snores, you know. That's what earthquakes are.",
          "There's always tea. I don't say what's in it. It's good for the bugs.",
        ],
        play: ["Go on, then. But it's straight to bed after.", "Well, I never. Take the seal, dear, and a biscuit."],
      },
      tekeli: {
        name: "Tekeli",
        tall: 16,
        at: [33, -13],
        to: [44, -24],
        team: [
          ["shoggnat", 27],
          ["tentapede", 28],
          ["dunweevil", 28],
          ["shoggnat", 29],
        ],
        meet: "Mind your head. Mind all your heads. How many have you got? One? And you walk about like that?",
        say: [
          "Built all this. No right angles in it. Do you know how hard that is? You reach for the square and it's sorry it came.",
          "The tower goes up when there's shells for it, and stops when there's none. Same as any tower.",
          "I had a plan of it. I ate the plan. I AM the plan.",
          "Higher it gets, the odder the light it lets in. Good for colours, that. Ask any bug.",
          "Pencil's behind the ear. Made the ear for it special.",
        ],
        play: [
          "Tools down, lads! That's all of me. Come on.",
          "Sound work, that. Here's the seal. Load-bearing, mind.",
        ],
      },
      gaunt: {
        name: "Gaunt",
        tall: 19,
        at: [13, -19],
        to: [0, -26],
        team: [
          ["dagonfly", 30],
          ["tentapede", 31],
          ["nyarlathomoth", 32],
        ],
        meet: "…",
        say: [
          "…",
          "… …",
          "…?",
          "(He points at the stair. Then at you. Then he shrugs.)",
          "(He holds up his scarf, for you to feel. It is very soft.)",
          "(He has drawn a face on a bit of paper, and holds it where one would be. It smiles.)",
        ],
        play: [
          "(He cracks his knuckles. All of them.)",
          "(He bows, very low, and puts the seal in your hand. He may be laughing. It's hard to say.)",
        ],
      },
      lodger: {
        name: "the Yellow Lodger",
        tall: 21,
        at: [112, 4],
        to: [112, 20],
        team: [
          ["hasturnet", 34],
          ["azathrip", 35],
          ["nyarlathomoth", 36],
          ["hasturnet", 37],
        ],
        meet: "You have come about the room. No? They all come about the room, in the end.",
        say: [
          "I took it for one night. The night has been most accommodating.",
          "Have you seen the play? Do not. The second act is about you.",
          "I collect what has the wrong colours. One feels a certain kinship.",
          "It is not a mask. But it is kind of you to ask.",
          "A bell, perhaps? They hear it, the odd ones. They cannot help but come and look.",
        ],
        play: [
          "Unmask? No, no. But we might play.",
          "The seal. How light one feels. Do call again. You will call again.",
        ],
      },
    },
    // what a floor of the tower costs
    FLOORS = [15, 30, 60, 120, 200, 350, 600],
    BELL = 30;
  let H = null,
    A = null,
    T = 0,
    show = null, // what the camera shows: {t, of, how}
    awake = 0, // how long his eyes stay open
    live = {},
    lives = [];
  const mine = () => H.S.below || (H.S.below = { seals: {}, deep: 0, tower: 0, given: 0, bell: 0 }),
    today = () => new Date().toDateString(),
    seven = () => Object.keys(FOLK).every(n => mine().seals[n]),
    one = L => L[Math.floor(Math.random() * L.length)],
    KINDS = () =>
      Object.keys(BUGDATA.bugs).filter(
        k => /^(below|stair|dream)$/.test(BUGDATA.bugs[k].where[0]) || /^(mumblepupa|nyarlathomoth)$/.test(k),
      );

  // ---- the land
  const wob = (i, a) =>
    1 + 0.07 * Math.sin(a * 3 + i * 2.1) + 0.05 * Math.sin(a * 5 + i) + 0.03 * Math.sin(a * 11 + i * 3);
  const h = (x, z) => {
    let y = -30;
    ROCKS.forEach(([cx, cz, r, up], i) => {
      const d = Math.hypot(x - cx, z - cz) / (r * wob(i, Math.atan2(z - cz, x - cx)));
      y = Math.max(y, up + 0.25 * Math.sin(x * 0.17) * Math.cos(z * 0.15) - 30 * smooth(0.93, 1.09, d));
    });
    for (const [a, b, w] of BRIDGES) {
      const [ax, az, , ay] = ROCKS[a],
        [bx, bz, , by] = ROCKS[b],
        l = Math.hypot(bx - ax, bz - az),
        u = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / l,
        v = Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l;
      if (u > 0 && u < 1 && v < w + 3)
        y = Math.max(y, ay + (by - ay) * smooth(0.45, 0.8, u) + 0.2 - 30 * smooth(w, w + 2.4, v));
    }
    // (the well of the Long Stair)
    const s = Math.hypot(x - STAIR[0], z - STAIR[1]);
    return s < 9 ? Math.min(y, -26 * (1 - smooth(6.5, 9, s))) : y;
  };
  const LIGHT = {
    sun: [0.35, 0.62, 0.5],
    sunC: [0.66, 0.4, 0.44],
    sky: [0.42, 0.3, 0.56],
    gnd: [0.62, 0.24, 0.16],
    top: HX(0x0c0418),
    mid: HX(0x3c1046),
    low: HX(0xc8402c),
    fogC: HX(0x4a1530),
    cloud: HX(0x8a2c4a),
    cloud2: HX(0x32103c),
    stars: true,
    under: true,
  };
  B3_ARENAS.TOD.below = LIGHT;
  B3_ARENAS.A.below = (M, t) => {
    const r = b3.rnd(666),
      { sky, crystal } = B3_ARENAS.K,
      solid = [],
      BLACK = HX(0x2c2638),
      ROCK = HX(0x453a52),
      TEAL = [0.25, 1.35, 1.05],
      HOT = [1.5, 0.55, 0.2],
      VIOLET = [0.9, 0.45, 1.5],
      box = (x, y, z, w, hi, d, c, kind = 0, yaw = 0) => M.box(x, y, z, w, hi, d, c, kind, 0, yaw),
      lathe = (x, z, R, c, o = {}) => M.lathe(x, z, R, o.seg || 7, c, Object.assign({ flat: true }, o));
    // (the sun of it is drawn as an eye, so the usual one goes below the ground)
    sky(M, Object.assign({}, t, { sun: [0.3, -0.9, 0.3] }), { clouds: 13, seed: 13, y: -20, stars: 190 });
    {
      const at = [150, 200, -330],
        n = norm(mul(at, -1)),
        u = norm(b3.cross([0, 1, 0], n)),
        v = b3.cross(n, u),
        disc = (R, c, near, sq = 1) => {
          const o = add(at, mul(n, near)),
            P = a => add(o, add(mul(u, Math.cos(a) * R * sq), mul(v, Math.sin(a) * R)));
          for (let i = 0; i < 36; i++) M.tri(o, P((i / 36) * TAU), P(((i + 1) / 36) * TAU), c, 7);
        };
      disc(66, HX(0x8a2c50), 0);
      disc(58, HX(0xffe4b8), 3);
      disc(33, HX(0xe8502c), 6);
      disc(24, HX(0xffb040), 9);
      disc(20, HX(0x120410), 12, 0.32);
      // veins
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * TAU + r() * 0.2,
          o = add(at, mul(n, 5)),
          P = (q, w) => add(o, add(mul(u, Math.cos(a + w) * q), mul(v, Math.sin(a + w) * q)));
        M.tri(P(57, -0.05), P(57, 0.05), P(36 + r() * 9, 0.09 * (r() - 0.5)), HX(0xd84a4a), 7);
      }
    }
    M.ground(0, 430, 16, 48, () => FIRE, HX(0xff5a20), { kind: 4 });
    // the rock itself, cell by cell, where there is any
    const C = 3,
      cell = (x, z) => {
        const d = Math.hypot(x, z),
          y = h(x, z),
          c = mix(ROCK, BLACK, 0.5 + 0.5 * Math.sin(x * 0.13 + 2 * Math.sin(z * 0.07)) * Math.cos(z * 0.11));
        // (its sides are red where the fire lights them)
        return y < -1 ? mix(HX(0x3a2030), HX(0xb0381c), 1 - smooth(FIRE, -3, y)) : d > 40 && d < 43 ? mul(c, 0.8) : c;
      };
    for (let x = -165; x < 165; x += C)
      for (let z = -78; z < 138; z += C) {
        const P = [
            [x, z],
            [x, z + C],
            [x + C, z + C],
            [x + C, z],
          ],
          Y = P.map(p => h(...p));
        if (Y.every(y => y < FIRE - 2)) continue;
        const Q = P.map((p, i) => [p[0], Math.max(FIRE - 4, Y[i]), p[1]]),
          N = P.map(([a, b]) => norm([h(a - 1, b) - h(a + 1, b), 2, h(a, b - 1) - h(a, b + 1)]));
        M.quad(
          Q[0],
          Q[1],
          Q[2],
          Q[3],
          P.map(p => cell(...p)),
          6,
          2,
          N,
        );
      }
    // lines cut into the ground, with light in them: rings that don't quite close, and a star that has one point too many
    const line = (a, b, w, c, up = 0.13) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)),
        d = norm([b[0] - a[0], 0, b[1] - a[1]]),
        s = [-d[2] * w, d[0] * w];
      for (let i = 0; i < n; i++) {
        const p = q => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q],
          e = p(i / n),
          f = p((i + 1) / n),
          y = (x, z) => h(x, z) + up;
        if (h(...e) < -2 || h(...f) < -2) continue;
        M.quad(
          [e[0] - s[0], y(...e), e[1] - s[1]],
          [e[0] + s[0], y(...e), e[1] + s[1]],
          [f[0] + s[0], y(...f), f[1] + s[1]],
          [f[0] - s[0], y(...f), f[1] - s[1]],
          c,
          1,
          0,
          [0, 1, 0],
        );
      }
    };
    const round = (x, z, R, w, c, a0 = 0, a1 = TAU) => {
      const n = Math.ceil((R * (a1 - a0)) / 3);
      for (let i = 0; i < n; i++) {
        const p = q => [x + Math.cos(a0 + ((a1 - a0) * q) / n) * R, z + Math.sin(a0 + ((a1 - a0) * q) / n) * R];
        line(p(i), p(i + 1), w, c);
      }
    };
    round(0, 8, 22, 0.35, TEAL, 0.3, TAU - 0.2);
    round(0, 8, 19.5, 0.2, TEAL, 0.6, TAU + 0.3);
    for (let i = 0; i < 7; i++) {
      const p = k => [Math.cos((k / 7) * TAU - 1.57) * 19.5, 8 + Math.sin((k / 7) * TAU - 1.57) * 19.5];
      line(p(i), p(i + 3), 0.2, TEAL);
    }
    round(GATE[0], GATE[1], 13, 0.3, VIOLET, 0.2, TAU);
    for (const q of [1, 2])
      round(ROCKS[q][0], ROCKS[q][1] + 8, 17, 0.25, q === 1 ? HOT : [1.4, 1.1, 0.3], 0.5, TAU + 0.1);
    // the well: a kerb, and steps that go round and down to where it glows
    lathe(
      STAIR[0],
      STAIR[1],
      [
        [10.6, -0.6],
        [10.8, 1.3],
        [8.8, 1.7],
        [8.6, -1],
      ],
      ROCK,
      { seg: 16, cap: false },
    );
    for (let i = 0; i < 34; i++) {
      const a = i * 0.36 + 1.2;
      box(
        STAIR[0] + Math.cos(a) * 6,
        -0.8 - i * 0.62,
        STAIR[1] + Math.sin(a) * 6,
        4.6,
        0.6,
        2.7,
        mix(HX(0x6a5a7c), HX(0x2a8a78), i / 34),
        0,
        -a,
      );
    }
    M.ground(0, 8.6, 3, 18, () => -15, TEAL, { kind: 1, x: STAIR[0], z: STAIR[1] });
    // (nobody walks into it by mistake)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 1.57;
      if (i) solid.push([STAIR[0] + Math.cos(a) * 8.6, STAIR[1] + Math.sin(a) * 8.6, 2.4]);
    }
    solid.push([STAIR[0], STAIR[1], 7]);
    // needles of black glass that lean in over the edge, with something written on them
    const needle = (x, z, hi, lean, c = BLACK) => {
      const y = Math.max(-12, h(x, z) - 1.5),
        w = 1.4 + hi * 0.07;
      lathe(
        x,
        z,
        [
          [w * 1.3, y],
          [w, y + hi * 0.5],
          [w * 0.7, y + hi * 0.86],
          [0.1, y + hi],
        ],
        c,
        { seg: 5, lean, kind: 5, cap: false, turn: r() * 6 },
      );
      if (h(x, z) > -2) {
        solid.push([x, z, w * 1.2]);
        const a = Math.atan2(-x, 8 - z);
        for (let i = 0; i < 4; i++)
          box(
            x + lean[0] * (3 + i * 2) + Math.sin(a) * w * 1.02,
            y + 4 + i * 2.1,
            z + lean[1] * (3 + i * 2) + Math.cos(a) * w * 1.02,
            0.4 + 0.9 * ((i * 7 + (x | 0)) & 1),
            0.4,
            0.3,
            i % 2 ? TEAL : VIOLET,
            1,
            a,
          );
      }
    };
    ROCKS.forEach(([cx, cz, R], i) => {
      const n = [22, 13, 13, 9][i];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + r() * 0.2,
          d = R * wob(i, a) * (0.9 + r() * 0.12),
          x = cx + Math.cos(a) * d,
          z = cz + Math.sin(a) * d;
        // (the way to him, and the bridges, are open)
        if (!i && z < -40 && Math.abs(x) < 42) continue;
        if (i === 3 && z > cz - 4) continue;
        if (
          BRIDGES.some(([p, q]) => {
            const [ax, az] = ROCKS[p],
              [bx, bz] = ROCKS[q],
              l = Math.hypot(bx - ax, bz - az),
              u = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / l;
            return u > 0 && u < 1 && Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l < 11;
          })
        )
          continue;
        needle(x, z, 9 + r() * r() * 26, [((cx - x) / R) * 0.22, ((cz - z) / R) * 0.22], mix(BLACK, HX(0x3a2050), r()));
      }
    });
    // rocks that have come loose, and hang there
    for (let i = 0; i < 17; i++) {
      const a = r() * TAU,
        d = 175 + r() * 130,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        w = 7 + r() * 15,
        y = -2 + r() * 62;
      if (Math.abs(x) < 95 && z < -90) continue;
      lathe(
        x,
        z,
        [
          [0.4, y - w * 1.7],
          [w * 0.6, y - w * 0.7],
          [w, y],
          [w * 0.8, y + 1.4],
        ],
        (q, k) => mix(HX(0x5a2434), ROCK, q),
        { seg: 8, jag: 0.16 },
      );
      if (i % 3 === 0) crystal(M, x, z, 1.6 + r(), HX(0x9a5aff), { y: y + 1.2, kind: 1 });
      if (i % 4 === 1)
        lathe(
          x,
          z,
          [
            [2.4, y + 1],
            [1.6, y + 14],
            [0.1, y + 22],
          ],
          BLACK,
          { seg: 5, kind: 5 },
        );
    }
    // a flight of stairs in the sky that comes back to where it began, lower down
    for (let i = 0; i < 62; i++) {
      const a = (i / 62) * TAU * 1.0,
        R = 46 + 12 * Math.sin(a * 2);
      box(
        -150 + Math.cos(a) * R,
        70 + 22 * Math.sin(a * 1.0 + 0.6) + (i % 31) * 0.5,
        -190 + Math.sin(a) * R * 0.7,
        11,
        1.6,
        5.4,
        mul(HX(0x6a5a86), 0.8 + (0.3 * ((i * 5) % 3)) / 2),
        0,
        -a,
      );
    }
    // lamps: an eye on a post each. They follow nobody. Probably
    const LAMPS = [
      [-14, 30],
      [14, 30],
      [-30, -14],
      [28, 14],
      [-9, 62],
      [9, 62],
      [-60, -8],
      [60, -8],
      [-98, 12],
      [98, 12],
      [-14, 104],
      [-22, -46],
      [22, -46],
    ];
    for (const [x, z] of LAMPS) {
      const y = h(x, z);
      lathe(
        x,
        z,
        [
          [1.1, y - 0.4],
          [0.5, y + 1],
          [0.36, y + 8],
          [0.9, y + 9],
        ],
        HX(0x1c1626),
        { seg: 6, kind: 5 },
      );
      M.ball(x, y + 10.4, z, 1.7, 1.7, 1.7, [1.25, 1.12, 0.82], { seg: 12, rows: 8, kind: 1 });
      const a = Math.atan2(-x, 8 - z),
        d = [Math.sin(a), 0, Math.cos(a)],
        e = [d[2], 0, -d[0]];
      for (const [q, c, o] of [
        [0.95, [1.3, 0.45, 0.15], 1.62],
        [0.45, [0.05, 0, 0.05], 1.72],
      ])
        for (let i = 0; i < 12; i++) {
          const p = w =>
            add([x + d[0] * o, y + 10.4, z + d[2] * o], add(mul(e, Math.cos(w) * q), [0, Math.sin(w) * q, 0]));
          M.tri([x + d[0] * o, y + 10.4, z + d[2] * o], p((i / 12) * TAU), p(((i + 1) / 12) * TAU), c, 1, 0, d);
        }
      solid.push([x, z, 0.9]);
    }
    // the Library: the books were there first, and somebody put a door in them
    {
      const [x, , z] = [-116, 0, -20],
        y = 3.6;
      const B = [0x7a2c3c, 0x2c4a6a, 0x5a7a4a, 0xb0803a, 0x4a2c6a, 0x2a6a68, 0x8a4a2c, 0x3a3a5a];
      let at = y;
      for (let i = 0; i < 9; i++) {
        const w = 25 - i * 1.9 + (i % 3) * 2.4,
          d = 17 - i * 1.0 + (i % 2) * 2,
          e = 3.4 + (i % 3) * 0.9,
          a = 0.06 + Math.sin(i * 2.3) * 0.16,
          c = HX(B[i % 8]);
        box(x, at, z, w, 0.6, d, c, 0, a);
        box(x, at + 0.6, z, w - 1.6, e - 1.2, d - 1.2, HX(0xe8d8b4), 0, a);
        box(x, at + e - 0.6, z, w, 0.6, d, c, 0, a);
        box(
          x - Math.sin(a) * -0 + Math.sin(a) * (-d / 2 + 0.3),
          at + 0.04,
          z + Math.cos(a) * (-d / 2 + 0.3),
          w - 0.08,
          e - 0.08,
          0.7,
          mul(c, 0.8),
          0,
          a,
        );
        at += e;
      }
      lathe(
        x,
        z,
        [
          [9, at],
          [0.2, at + 9],
        ],
        HX(0x5a2c4a),
        { seg: 6 },
      );
      box(x + 1, y, z + 9.2, 6, 9, 2.4, HX(0x241a30));
      box(x + 1, y + 0.4, z + 10.5, 4.2, 7.8, 0.3, [1.3, 0.72, 0.3], 1);
      for (const [u, v, s] of [
        [-7, 12.5, 2],
        [6.5, 17, 1.7],
        [-4, 22.5, 1.5],
      ])
        box(x + u, y + v - 4, z + 9.6 - v * 0.1, s * 1.4, s * 1.7, 0.6, [1.35, 0.8, 0.35], 1);
      for (let k = -2; k < 3; k++) solid.push([x + k * 5, z, 8.5]);
      // and those that wouldn't fit
      for (let i = 0; i < 15; i++) {
        const a = r() * TAU,
          d = 22 + r() * 9,
          px = x + Math.cos(a) * d,
          pz = -10 + Math.sin(a) * d;
        if (h(px, pz) < 2 || (px > -100 && Math.abs(pz + 10) < 9)) continue;
        for (let j = 0, n = (1 + r() * 4) | 0; j < n; j++)
          box(px + r(), h(px, pz) - 0.2 + j * 0.9, pz + r(), 3.2, 0.85, 2.4, HX(B[(i + j) % 8]), 0, r() * 3);
      }
    }
    // the Lodging House: tall, thin, yellow, and leaning in to hear
    {
      const x = 116,
        z = -22,
        y = 3.6;
      for (let i = 0; i < 5; i++) {
        const w = 15 - i * 0.6 + (i % 2) * 2.6,
          o = Math.sin(i * 1.7) * 1.7;
        box(
          x + o,
          y + i * 8,
          z,
          w,
          8.1,
          13 + (i % 2) * 2,
          mix(HX(0xc89a34), HX(0x8a5a24), i % 2 ? 0.6 : 0.1),
          0,
          0.05 * Math.sin(i * 3),
        );
        box(x + o, y + i * 8 + 7.5, z, w + 1.4, 0.8, 15.6, HX(0x4a2c22), 0, 0.05 * Math.sin(i * 3));
        for (const u of i ? [-4, 0, 4] : [-4.6, 4.6]) {
          const lit = (i * 5 + u) % 3 !== 0;
          box(
            x + o + u,
            y + i * 8 + 2.2,
            z + 7.0 + (i % 2),
            2.5,
            4,
            0.5,
            lit ? [1.4, 1.1, 0.4] : HX(0x241a28),
            lit ? 1 : 5,
          );
        }
      }
      box(x, y, z + 6.8, 4, 6.8, 0.8, HX(0x2a1626));
      lathe(
        x + 1,
        z,
        [
          [11.5, y + 40],
          [6, y + 47],
          [4.6, y + 52],
          [0.1, y + 66],
        ],
        HX(0x3a2030),
        { seg: 4, turn: 0.78, lean: [0.12, 0.1] },
      );
      box(x + 9.5, y + 8, z + 9, 5, 3.4, 0.5, HX(0xe8c860));
      box(x + 9.5, y + 11.4, z + 9, 0.4, 2, 0.4, HX(0x2a1a22));
      for (const u of [-4, 4]) solid.push([x + u, z, 9.5]);
    }
    // Nan's: a teapot. She says that it was a cave once, and that one makes do
    {
      const [x, z] = [47, 38],
        y = h(x, z) - 0.4,
        c = HX(0x7a4a8c),
        d = HX(0xe8c0d8);
      lathe(
        x,
        z,
        [
          [6, y],
          [9.6, y + 2],
          [11.4, y + 6.5],
          [9.8, y + 11],
          [6.2, y + 13.4],
        ],
        (q, k) => (Math.floor(q * 8) % 3 === 1 ? d : c),
        { seg: 18, flat: false },
      );
      lathe(
        x,
        z,
        [
          [6.6, y + 13.2],
          [5.6, y + 14.6],
          [2, y + 16],
          [0.8, y + 16.4],
          [1.7, y + 17.6],
          [0.2, y + 18.8],
        ],
        d,
        { seg: 14, flat: false },
      );
      for (let i = 0; i < 9; i++) {
        const q = i / 8;
        M.ball(x + 10.5 + q * 7.5, y + 5 + q * q * 8.4, z - 3 - q * 2, 2 - q * 0.9, 1.7, 2 - q * 0.9, c, {
          seg: 9,
          rows: 6,
        });
        const a = -1.4 + q * 2.9;
        M.ball(x - 10 - Math.cos(a) * 5, y + 7 + Math.sin(a) * 4.4, z + 2, 1, 1, 1, c, { seg: 8, rows: 6 });
      }
      box(x - 6.4, y, z - 8.4, 5, 7, 2, HX(0x3a2242), 0, 0.65);
      box(x - 7.0, y + 0.3, z - 9.2, 3.4, 6, 0.5, [1.4, 0.8, 0.45], 1, 0.65);
      solid.push([x, z, 11.5]);
      // the table before it
      lathe(
        26,
        42,
        [
          [0.7, h(26, 42)],
          [0.5, h(26, 42) + 3.4],
          [3.8, h(26, 42) + 3.5],
          [3.8, h(26, 42) + 4],
        ],
        HX(0x5a3448),
        { seg: 12 },
      );
      M.ball(26, h(26, 42) + 4.9, 42, 1.1, 0.9, 1.1, d, { seg: 10, rows: 6 });
      solid.push([26, 42, 3.6]);
    }
    // Thulie's sand, a castle that is all dungeon, a bucket
    {
      const [x, z] = [-42, 35],
        y = h(x, z);
      lathe(
        x,
        z,
        [
          [8.4, y - 0.5],
          [8.6, y + 0.8],
          [7.6, y + 0.9],
          [7.4, y + 0.5],
        ],
        HX(0x6a4a7a),
        { seg: 12 },
      );
      for (const [u, v, s] of [
        [0, 0, 1.5],
        [-2.6, 1, 1],
        [2.2, 1.6, 1.1],
        [0.6, -2.6, 0.9],
      ])
        lathe(
          x + u,
          z + v,
          [
            [s * 1.2, y + 0.4],
            [s, y + s * 2.6],
            [s * 1.25, y + s * 2.6],
            [s * 1.2, y + s * 3.2],
          ],
          HX(0xb88aa0),
          { seg: 8 },
        );
      lathe(
        x + 5,
        z - 3,
        [
          [1, y + 0.5],
          [1.5, y + 2.6],
        ],
        HX(0xd84a4a),
        { seg: 9, cap: false },
      );
      solid.push([x, z, 5.5]);
    }
    // seven stones on the brink, for seven seals
    STONES.forEach(([x, z], i) => {
      const y = h(x, z);
      lathe(
        x,
        z,
        [
          [1.9, y - 0.5],
          [1.5, y + 4.6],
          [1.9, y + 5],
          [1.7, y + 5.6],
        ],
        BLACK,
        { seg: 7, kind: 5, turn: i },
      );
      solid.push([x, z, 1.7]);
    });
    lathe(
      TOWER[0],
      TOWER[1],
      [
        [9.4, h(...TOWER) - 0.6],
        [9, h(...TOWER) + 1.2],
      ],
      ROCK,
      { seg: 9 },
    );
    solid.push([TOWER[0], TOWER[1], 9]);
    for (const q of [1, -1]) solid.push([GATE[0] + q * 9, GATE[1], 3]);
    for (let i = 0; i < 44; i++) {
      const a = r() * TAU,
        d = 26 + r() * 36,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (h(x, z) < -0.6 || solid.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 2.5)) continue;
      if (i % 4 === 0)
        crystal(M, x, z, 0.35 + r() * 0.5, one3(r, [HX(0x5affd0), HX(0xb070ff), HX(0xff5a7a)]), {
          y: h(x, z) - 0.2,
          kind: 1,
          n: 3,
        });
      else M.tuft(x, z, 1.4 + r() * 2.2, 5, HX(0x6a2c78), { y: h(x, z), tip: HX(0xff5a90) });
    }
    M.stands = solid;
    return {
      env: {
        day: 0.45,
        sun: norm(t.sun),
        sunC: t.sunC,
        sky: t.sky,
        gnd: t.gnd,
        fogC: t.fogC,
        fog: [150, 560, 0.88, 0],
        wind: 0.7,
        wat: HX(0x40101c),
        wat2: HX(0xb03020),
      },
      amb: "none",
    };
  };
  const one3 = (r, L) => L[Math.floor(r() * L.length)],
    STONES = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const a = -1.5708 + (i - 3) * 0.2;
      return [Math.cos(a) * 57, 1 + Math.sin(a) * 57];
    });

  // ---- there and back (away.js)
  const begin = first => {
    live = {};
    lives = FEELERS.map(() => ({}));
    show = {
      t: 0,
      how: first ? "first" : "again",
      of: first ? 8.5 : 3.2,
      then: () =>
        first &&
        H.toast(
          "Seven live here, and each of them has a seal. Win it from them with your bugs. And don't wake him.",
          NAME,
        ),
    };
    if (first) {
      H.log("Went through the ring on Ember Rock. There is a town down there.");
      H.wish("The Underneath");
    }
  };

  // ---- what is done here
  const teamed = () => H.S.bugs && H.S.bugs.team.length,
    near = (x, z, r) => Math.hypot(A.st.me.x - x, A.st.me.z - z) < r,
    tell = AWAY.tell;
  const talk = b => {
    const f = FOLK[b.name];
    if (!AWAY.talk(b)) return;
    if (b.name === "thulie" && Math.random() < 0.6) return tell(b, wishes());
    if (b.name === "gill" && seven() && Math.random() < 0.6)
      return tell(
        b,
        "All seven, is it? Then you'll have seen him stir. Go to the brink. He dreams once a day, and leaves the door on the latch.",
      );
    tell(b, H.fresh(f.say));
  };
  // what is shown down here is only shown to whoever is still here: a friend may have come during the battle, and one is up again
  const shown1 = q => {
    if (AWAY.here === BELOW) show = q;
    else if (q.then) q.then();
  };
  const play = b => {
    const f = FOLK[b.name],
      S = mine();
    AWAY.play(b, r => {
      if (r !== "won" || S.seals[b.name]) return;
      S.seals[b.name] = Date.now();
      const n = Object.keys(S.seals).length;
      SOUND.prize();
      H.log("Won the seal of " + f.name + ".");
      H.wish("The seal of " + f.name);
      const then = () =>
        H.toast(
          n < 7
            ? n + " of seven. It lies on its stone, at the brink."
            : "All seven. Something has changed about the snoring.",
          "A seal",
        );
      H.keep();
      if (n === 7) {
        shown1({ t: 0, how: "wakes", of: 11, then });
        awake = 8;
        H.log("One of his eyes opened. It looked about, and shut again. He is dreaming now, and one can hear it.");
      } else shown1({ t: 0, how: "seal", of: 3.4, n: Object.keys(FOLK).indexOf(b.name), then });
    });
  };
  // what Thulie would like to see today: one of those from down here, or from up there
  const wish = () => {
      const S = mine();
      if (!S.wish || S.wish.day !== today() || !BUGDATA.bugs[S.wish.k]) {
        const D = BUGDATA.bugs,
          L = Object.keys(D).filter(k => D[k].often > 0.9 && !/^(stair|dream)$/.test(D[k].where[0]));
        S.wish = { day: today(), k: one(L), done: 0 };
      }
      return S.wish;
    },
    has = () => teamed() && [...H.S.bugs.team, ...H.S.bugs.box].some(m => m.k === wish().k),
    wishes = () => {
      const w = wish(),
        n = BUGDATA.bugs[w.k].name;
      return w.done
        ? "I'm still thinking about your " + n + ". Come tomorrow! I'll want to see a different one!"
        : "Do you know what I want to see today? A " +
            n +
            ". A REAL one. " +
            (has() ? "You've GOT one!! Show me!" : "Can you bring me one? Just to look!");
    },
    shown = b => {
      const w = wish(),
        S = mine(),
        k = w.k;
      w.done = 1;
      S.shows = (S.shows || 0) + 1;
      const n = 12 + Math.min(18, S.shows * 2);
      A.strike(b, "cheer");
      H.earn(n, b);
      tell(
        b,
        "A " +
          BUGDATA.bugs[k].name +
          "!!! It's got a FACE! Here, these are from my hole. " +
          n +
          " shells. Come back tomorrow!",
      );
      H.keep();
    };
  const serve = b => {
    const S = mine();
    switch (b.name) {
      case "gill":
        return ["Back to the isles", () => AWAY.up()];
      case "thulie":
        return !wish().done && has() ? ["Show the " + BUGDATA.bugs[wish().k].name, () => shown(b)] : null;
      case "umber":
        return [
          "Ask about the book",
          () => {
            const K = KINDS(),
              g = H.S.bugs || { got: {}, gold: {} },
              n = K.filter(k => g.got[k]).length,
              s = Object.keys(g.gold || {}).length,
              miss = K.find(k => !g.got[k]);
            if (n === K.length && !S.book) {
              S.book = Date.now();
              H.log("Every page of Doctor Umber's book has its bug.");
              H.wish("The book is full");
              H.earn(250, b);
              return tell(
                b,
                "All " +
                  n +
                  "? Every page? Forgive me, I have something in all of my eyes. Two hundred and fifty shells, from the acquisitions fund.",
              );
            }
            tell(
              b,
              n +
                " of " +
                K.length +
                " pages" +
                (s ? ", and " + s + " in colours the printer never had" : "") +
                ". " +
                (miss
                  ? "The next one that is empty says: “" + BUGDATA.bugs[miss].title + "”."
                  : "There is nothing left to teach you. In print."),
            );
          },
        ];
      case "nan":
        return S.tea && S.tea.day === today()
          ? S.tea.left > 0
            ? null
            : null
          : [
              "Have some tea",
              () => {
                S.tea = { day: today(), left: 8 };
                A.strike(A.st.me, "cheer");
                H.waved();
                SOUND.clink();
                tell(
                  b,
                  "There. Drink it while it's looking the other way. Your bugs will learn half as much again, for eight of their battles. Tomorrow there's more.",
                );
                H.keep();
              },
            ];
      case "tekeli": {
        const c = FLOORS[S.tower];
        return c
          ? [
              "A floor for the tower, " + c + " shells",
              () => {
                if (H.shells() < c)
                  return tell(
                    b,
                    "That's " +
                      c +
                      " shells, a floor. You've " +
                      H.shells() +
                      ". I'll hold the ladder till you're back.",
                  );
                H.pay(c);
                S.tower++;
                S.given += c;
                SOUND.prize();
                A.strike(b, "cheer");
                show = { t: 0, how: "tower", of: 4.6 };
                tell(
                  b,
                  S.tower < FLOORS.length
                    ? "UP she goes! Floor " +
                        S.tower +
                        ". Let's in a bit more of the wrong light. You'll see it on the bugs."
                    : "That's the LAST of it. That's the TOP. I may cry. Where do I keep that?",
                );
                H.log("Floor " + S.tower + " of the tower in the Underneath is up.");
                H.wish("The tower, floor " + S.tower);
                H.keep();
              },
            ]
          : null;
      }
      case "gaunt":
        return ["Down the Long Stair", stair];
      case "lodger":
        return [
          "Ring the bell, " + BELL + " shells",
          () => {
            if (S.bell > 0)
              return tell(
                b,
                "It is still ringing. You do not hear it? They do. " + S.bell + " more will come to look.",
              );
            if (H.shells() < BELL) return tell(b, "Thirty shells. One must live. In a manner of speaking.");
            H.pay(BELL);
            S.bell = 25;
            SOUND.chime();
            tell(
              b,
              "There. The next twenty-five bugs will have heard it, here or upstairs. The odd ones are four times as curious.",
            );
            H.keep();
          },
        ];
    }
    return null;
  };
  // ---- the Long Stair. What lies on some of its steps, the first time
  const MARKS = { 5: 20, 10: 40, 15: 60, 20: 90, 25: 120, 30: 160, 40: 250, 50: 400, 75: 800, 100: 1500 };
  const stair = () => {
    if (!near(...STAIR, 60)) return;
    BUGS.descend((n, purse) => {
      const S = mine(),
        was = S.deep;
      let more = 0;
      for (const k in MARKS) if (+k <= n && +k > was) more += MARKS[k];
      if (n > was) S.deep = n;
      if (purse + more > 0) H.earn(purse + more, A.st.me);
      if (n > was && n) {
        H.log("Went down the Long Stair as far as step " + n + ".");
        if (n >= 5) H.wish("Step " + n + " of the Long Stair");
        H.toast(
          "Nobody has seen you this far down before." + (more ? " " + more + " shells lay there." : ""),
          "Step " + n,
        );
      } else if (n) H.toast("Your best is " + S.deep + ".", "Step " + n);
      H.keep();
    });
  };
  // ---- the dream: once a day, for whoever has the seven
  const dream = () => {
    const S = mine();
    S.dream = today();
    S.dreams = (S.dreams || 0) + 1;
    awake = 3;
    H.keep();
    BUGS.face1(
      { k: "yawnogoth", lv: 40, tough: 1.35, say: "You are standing in what he dreams. It turns round. Yawnogoth!" },
      r => {
        if (r === "caught") {
          S.woke = (S.woke || 0) + 1;
          awake = 6;
          shown1({ t: 0, how: "wakes", of: 8 });
          H.log("Came back from his dream with Yawnogoth.");
          H.earn(100, A.st.me);
          H.toast("He'll dream up another one. He has the time.", "Out of a dream");
        } else
          H.toast(
            r === "won"
              ? "It went out like a light. He'll dream it again tomorrow."
              : "The dream let go of you. Tomorrow he'll have another.",
            "Awake",
          );
        H.keep();
      },
    );
  };
  const offer = () => {
    if (show && show.how !== "again") return {};
    const o = {},
      b = AWAY.who(),
      S = mine();
    if (b) {
      const f = FOLK[b.name];
      o.act = Object.assign(["Talk to " + f.name, () => talk(b)], { on: b });
      if ((S.met || {})[b.name]) {
        o.fish = [
          (S.seals[b.name] ? "Play again" : "Play for the seal") + ", level " + AWAY.level(b.name),
          () => play(b),
        ];
        const q = serve(b);
        if (q) o.deck = q;
      }
      return o;
    }
    if (BUGS.offer()) o.act = BUGS.offer();
    else if (near(...GATE, 9)) o.act = ["Back to the isles", () => AWAY.up()];
    else if (near(...STAIR, 14)) o.act = ["Down the Long Stair", stair];
    else if (near(...BRINK, 19)) {
      if (!seven())
        o.act = [
          "Look at him",
          () => H.toast(Object.keys(S.seals).length + " of the seven stones have their seal.", "He is asleep"),
        ];
      else if (S.dream !== today()) o.act = ["Step into his dream", dream];
      else
        o.act = [
          "Look at him",
          () => H.toast("He's dreaming of something else now. Come again tomorrow.", "Fast asleep"),
        ];
    }
    return o;
  };

  // his arms, about the edges: [x, z, how large, which way]
  const FEELERS = [
    [-78, -78, 1.5, 0.7],
    [80, -74, 1.35, -0.8],
    [-62, 78, 1.0, 2.4],
    [66, 74, 1.1, -2.2],
    [-168, 30, 1.2, 1.7],
    [170, 26, 1.3, -1.6],
    [-44, -98, 0.9, 0.3],
    [48, -100, 1.0, -0.4],
  ];
  const tick = (dt, moved) => {
    T += dt;
    awake = Math.max(0, awake - dt);
    if (show && !BUGS.on) {
      show.t += dt;
      if (show.t > show.of || (moved && show.how !== "wakes" && show.t > 0.8)) {
        if (show.how === "first" && show.t < show.of && show.t < show.of - 1) show.t = Math.max(show.t, show.of - 1);
        else if (show.t > show.of || show.how !== "first") {
          const f = show.then;
          show = null;
          if (f) f();
        }
      }
    }
    AWAY.film(show && show.how !== "again");
  };
  const HEAD = () => [HIM[0], 22 + Math.sin(T * 0.5) * 1.5, HIM[1] + 26];
  const eye = () => {
    if (!show) return null;
    const c = A.camera(),
      q = show.t / show.of,
      end = 1 - smooth(0.78, 1, q),
      start = show.how === "first" || show.how === "again" ? 1 : smooth(0, 0.16, q),
      k = Math.min(end, start);
    let e, to, fov;
    if (show.how === "first") {
      // over the ring, over the town, and then one sees what that hill is
      const u = smooth(0, 0.72, q);
      e = mix([34, 74, 176], [-16, 25, 26], u);
      to = mix([0, 0, 60], [0, 20, -140], smooth(0.05, 0.6, q));
      fov = 0.86;
    } else if (show.how === "again") {
      e = mix([16, 22, 140], c.eye, smooth(0, 1, q));
      to = mix([0, 8, 100], c.to, smooth(0, 1, q));
      fov = 0.8;
    } else if (show.how === "wakes") {
      const u = smooth(0, 0.8, q);
      e = mix([26, 12, -34], [-9, 17, -62], u);
      to = mix([0, 16, -120], HEAD(), u);
      fov = 0.8 - 0.16 * u;
      if (awake > 0.5) {
        const j = 0.35 * Math.min(1, awake * 0.4);
        e = add(e, [Math.sin(T * 43) * j, Math.sin(T * 51) * j, 0]);
      }
    } else if (show.how === "seal") {
      const [x, z] = STONES[show.n];
      e = [x * 0.6 + 7, 11, z + 21];
      to = [x, 6, z];
      fov = 0.6;
    } else {
      e = [TOWER[0] - 34, 14 + mine().tower * 4, TOWER[1] + 44];
      to = [TOWER[0], 4 + mine().tower * 6.5, TOWER[1]];
      fov = 0.75;
    }
    return { eye: mix(c.eye, e, k), to: mix(c.to, to, k), fov: c.fov + (fov - c.fov) * k, focus: len(sub(to, e)) };
  };

  // ---- the ring, as it stands on Ember Rock and down there, and what is in it
  const ring = (s, out, [x, y, z], yaw, k) => {
    s.mons.push(H.thing("gate" + k, "gate", A.b3.trs([x, y, z], yaw, [0.62, 0.62, 0.62])));
    const c = Math.cos(yaw),
      n = Math.sin(yaw),
      at = (u, v, w = 0) => [x + c * u + n * w, y + 7.75 + v, z - n * u + c * w];
    for (let i = 0; i < 84; i++) {
      // drawn in, round and round
      const q = (T * 0.16 + i * 0.6180339) % 1,
        r = 5.9 * (1 - q) ** 0.8,
        a = i * 2.39996 + q * 7 + T * 0.4;
      out.dot(
        at(Math.cos(a) * r, Math.sin(a) * r, -q * 1.6),
        0.5 + 1.5 * q,
        i % 3 ? [0.2, 0.95, 0.72] : [0.62, 0.3, 1],
        Math.min(1, q * 5) * 0.85,
        { s: 0, add: 0.9 },
      );
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU - T * 0.7;
      out.dot(at(Math.cos(a) * 3.2, Math.sin(a) * 3.2, -0.8), 3.3, [0.1, 0.42, 0.36], 0.55, { s: 0 });
    }
    out.dot(at(0, 0, -1.4), 4.4, [0.02, 0.01, 0.05], 0.95, { s: 0 });
    // (now and then somebody looks out)
    if ((T * 0.21) % 1 > 0.78) {
      out.dot(at(0, 0, 0.2), 1.9, [1, 0.86, 0.5], 1, { s: 0 });
      out.dot(at(Math.sin(T) * 0.5, 0, 0.5), 0.8, [0.05, 0, 0.05], 1, { s: 0 });
    }
    out.lamp(at(0, 0, 4), 30, [0.3, 1.1, 0.85], 0.85 + 0.15 * Math.sin(T * 3));
  };
  // what isles.js draws of it on the island
  const door = (s, out, t) => {
    T = t;
    const p = H.ring();
    if (!p || Math.hypot(p.x - A.st.me.x, p.z - A.st.me.z) > 260) return;
    ring(s, out, [p.x, p.y, p.z], p.yaw, "up");
  };
  const scene = (s, out) => {
    const V = A.b3,
      S = mine(),
      m = A.st.me;
    ring(s, out, [GATE[0], h(...GATE) - 0.2, GATE[1]], Math.PI, "down");
    {
      // he breathes
      const q = Math.sin(T * 0.5),
        o = H.thing(
          "sleeper",
          "sleeper",
          V.trs([HIM[0], FIRE + 3 + q * 0.9, HIM[1]], 0, [HIM[2] * (1 + 0.006 * q), HIM[2] * (1 + 0.02 * q), HIM[2]]),
          live,
        );
      if (awake <= 0) o.pose.look = "sleep";
      s.mons.push(o);
      for (let i = 0; i < 5; i++) {
        const u = (T * 0.13 + i / 5) % 1;
        out.dot(
          [HIM[0] + 14 + u * 26, 58 + u * 40, HIM[1] + 40 + Math.sin(u * 9 + i) * 4],
          3 + u * 7,
          [0.75, 0.6, 0.85],
          0.35 * Math.sin(u * Math.PI),
          { s: 0 },
        );
      }
      if (awake > 0) out.lamp([0, 40, HIM[1] + 60], 110, [1.4, 1.0, 0.3], Math.min(1, awake));
    }
    FEELERS.forEach(([x, z, k, yaw], i) => {
      if (Math.hypot(x - m.x, z - m.z) > 260) return;
      s.mons.push(
        H.thing(
          "feeler" + i,
          "feeler",
          V.trs(
            [x, FIRE + 1 + Math.sin(T * 0.4 + i) * 2.4, z],
            yaw + Math.sin(T * 0.23 + i * 2) * 0.5,
            [k, k, k],
            Math.sin(T * 0.5 + i) * 0.08,
            Math.sin(T * 0.37 + i * 3) * 0.1,
          ),
          lives[i],
        ),
      );
    });
    // the seals, on their stones
    Object.keys(FOLK).forEach((n, i) => {
      if (!S.seals[n]) return;
      const [x, z] = STONES[i],
        y = h(x, z) + 7.6 + Math.sin(T * 1.3 + i) * 0.35,
        c = [
          [0.3, 1.2, 0.9],
          [1.2, 0.5, 0.8],
          [1.3, 0.8, 0.3],
          [0.8, 0.5, 1.4],
          [0.5, 1.3, 0.4],
          [0.5, 0.7, 1.4],
          [1.4, 1.1, 0.3],
        ][i];
      out.solid("ball", V.trs([x, y, z], T, 0.75), [...c, 1], [1, 1, 1, 1]);
      out.solid("ring", V.trs([x, y - 0.4, z], T * 0.8 + i, [1.7, 0.7, 1.7]), [...c, 1], [1, 1, 1, 1]);
      out.dot([x, y, z], 2.8, c, 0.4, { s: 0, add: 1 });
    });
    // the tower, as far as it has got
    {
      const [x, z] = TOWER,
        y0 = h(x, z) + 1.2;
      for (let i = 0; i < S.tower; i++) {
        const r = 7.6 - i * 0.72,
          y = y0 + i * 9,
          o = [Math.sin(i * 1.9) * 0.9, Math.cos(i * 1.4) * 0.9],
          c = i % 2 ? [0.3, 0.24, 0.4, 1] : [0.24, 0.3, 0.38, 1];
        out.solid("tube", V.trs([x + o[0], y, z + o[1]], i * 0.5, [r, 8.2, r]), c, [0.12, 0.09, 0.18, 1]);
        out.solid(
          "tube",
          V.trs([x + o[0], y + 8, z + o[1]], i * 0.5, [r + 0.8, 1, r + 0.8]),
          [0.52, 0.44, 0.62, 1],
          [0.3, 0.25, 0.4, 1],
        );
        for (let k = 0; k < 5; k++) {
          const a = i * 0.9 + (k / 5) * TAU;
          out.dot(
            [x + o[0] + Math.cos(a) * (r + 0.1), y + 4.4, z + o[1] + Math.sin(a) * (r + 0.1)],
            1.15,
            [1.0, 0.75, 0.3],
            1,
            { s: 0, add: 0.3 },
          );
        }
      }
      const y = y0 + S.tower * 9;
      if (S.tower >= FLOORS.length) {
        out.solid("ball", V.trs([x, y + 5, z], T * 0.2, 4), [1, 0.92, 0.7, 1], [1, 1, 1, 1]);
        out.dot([x, y + 5, z], 13, [0.9, 0.6, 1], 0.4, { s: 0, add: 1 });
        out.lamp([x, y, z], 90, [1.1, 0.8, 1.3], 0.8);
      }
    }
    // sparks up out of the fire, all about
    for (let i = 0; i < 70; i++) {
      const u = (T * (0.05 + (i % 7) * 0.008) + i * 0.618) % 1,
        a = i * 2.4,
        R = 70 + ((i * 37) % 60);
      out.dot(
        [Math.cos(a) * R + Math.sin(T * 0.6 + i) * 5, FIRE + 2 + u * 62, Math.sin(a) * R + 10],
        0.75 * (1 - u * 0.5),
        [1, 0.55 - 0.25 * u, 0.2],
        Math.sin(u * Math.PI),
        { s: 0, add: 1 },
      );
    }
    out.lamp([STAIR[0], 1, STAIR[1]], 24, [0.25, 1.1, 0.85], 0.9 + 0.1 * Math.sin(T * 2));
    // (the lamps that are nearest)
    for (const [x, z] of [
      [-14, 30],
      [14, 30],
      [-30, -14],
      [28, 14],
      [-9, 62],
      [9, 62],
      [-60, -8],
      [60, -8],
      [-98, 12],
      [98, 12],
      [-22, -46],
      [22, -46],
    ]
      .sort((a, b) => Math.hypot(a[0] - m.x, a[1] - m.z) - Math.hypot(b[0] - m.x, b[1] - m.z))
      .slice(0, 3))
      out.lamp([x, h(x, z) + 9, z], 22, [1.1, 0.8, 0.45], 0.45);
  };

  return AWAY.add({
    id: "below",
    NAME,
    FOLK,
    mine,
    spot: [GATE[0], GATE[1] - 7],
    face: Math.PI,
    view: [0, 0.3, 1.1],
    wide: 116,
    edge: 172,
    start: q => {
      H = q;
      A = q.api;
    },
    begin,
    end: () => (show = null),
    get showing() {
      return !!show;
    },
    sub: () => (mine().deep ? "Deepest: step " + mine().deep : "No hour in particular"),
    down: () => AWAY.go(BELOW),
    // (what away.js has of it, for whoever asks here)
    get on() {
      return AWAY.here === BELOW;
    },
    get shows() {
      return AWAY.here === BELOW && AWAY.shows;
    },
    up: AWAY.up,
    out: AWAY.out,
    names: () => Object.keys(FOLK),
    at: () => H.atRing() && "Step through the ring",
    h,
    dry: (x, z) => h(x, z) > -0.7 && Math.hypot(x - STAIR[0], z - STAIR[1]) > 13,
    // how much likelier the odd colours are: the Lodger's bell, and each floor of the tower
    luck: () => {
      const S = H && H.S.below;
      return S ? (S.bell > 0 ? 4 : 1) * (1 + 0.12 * (S.tower || 0)) : 1;
    },
    // a bug has come: it has heard the bell, if there is one
    rang: () => {
      const S = H && H.S.below;
      if (S && S.bell > 0) S.bell--;
    },
    tea: () => {
      const S = H && H.S.below;
      return S && S.tea && S.tea.left > 0 ? 1.5 : 1;
    },
    sipped: () => {
      const S = H && H.S.below;
      if (S && S.tea && S.tea.left > 0) S.tea.left--;
    },
    offer,
    tick,
    scene,
    door,
    eye,
  });
})();
