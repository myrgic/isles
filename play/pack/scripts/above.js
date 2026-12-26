// The Overhead: where the column of light on Pinewood takes one. White decks round a set of wheels, in the dark, with the isles far below; it is very clean, and something is wrong with it. In the middle hangs an Eye. For whoever only visits it is half asleep; when a hymn has been begun it is awake and goes round the decks with its gaze, and one must not be seen: from pillar to pillar, seven voices, and then up to it with all of them. What stays of it is a rank among the nine choirs, and a halo. The way there and back is away.js's, the critters are bugdata.js's, the models tools/blender/above.py's. Kept in S.above: {hymns, best, heard, won, halo, word, ...}. Author: wingnut.
"use strict";
const ABOVE = (() => {
  Object.assign(HD_MONS, HD_ABOVE);
  for (const n in HD_ABOVE) {
    MON_FACE[n] = HD_ABOVE[n].face;
    MON_STANCE[n] = HD_ABOVE[n].stance;
  }
  const TAU = Math.PI * 2,
    HX = b3.hex,
    { mix, mul, add, sub, norm, len, smooth } = b3,
    NAME = "The Overhead",
    // the decks: [from, to], as far out from the middle; the way across between them; the one where people come in
    INNER = [34, 57],
    OUTER = [84, 113],
    SPOKES = 6,
    WIDE = 5.5,
    DOCK = [0, 144, 18],
    // what one can hide behind: [how many, how far out, half as wide]
    PILLARS = [
      [12, 88, 4.6, 0.13],
      [6, 40, 3.7, 0.52],
    ],
    EYE = [0, 48, 0],
    STAND = [-11, 146],
    RANKS = [
      "Passer-by",
      "Angel",
      "Archangel",
      "Principality",
      "Power",
      "Virtue",
      "Dominion",
      "Throne",
      "Cherub",
      "Seraph",
    ],
    NEED = [0, 1, 2, 4, 6, 9, 12, 16, 20, 25],
    FOLK = {
      usher: {
        name: "the Usher",
        tall: 23,
        at: [10, 146],
        to: [0, 130],
        team: [
          ["cherubug", 27],
          ["halomite", 28],
          ["cherubug", 28],
        ],
        meet: "WELCOME. BE NOT AFRAID. Please take a number. Your number is seven. Everybody's number is seven.",
        say: [
          "Be not afraid. I am obliged to say that every eleven minutes.",
          "There were complaints about the singing. There are no longer complaints. There is no longer whoever complained.",
          "Do not stand in the Gaze. It isn't that it minds. It's that it notices.",
          "This eye is shut because it is resting. This eye is open because it is not allowed to.",
          "The lost property is on deck two. It is mostly people's names.",
          "You may use the pillars. We didn't put them there. We have stopped asking.",
        ],
        play: [
          "I have four minutes. Three of them are holy.",
          "Most irregular. I shall look away once, on your behalf.",
        ],
      },
      fourofhim: {
        name: "Four of Him",
        tall: 21,
        at: [-96, 24],
        to: [-70, 18],
        team: [
          ["seraphly", 30],
          ["amantis", 31],
          ["ophanibble", 31],
        ],
        meet: "Hello, says the man. HELLO, says the lion. The ox says nothing. The eagle has already left without you.",
        say: [
          "The man says it will be fine. The eagle has seen how it will be. The eagle isn't saying anything.",
          "We go straight forward and never turn. It makes corners very long.",
          "The lion would like it known that he was against the wheels.",
          "The ox remembers when this was all void. He says the void was better kept.",
          "One of us is always lying. The other three are ALSO always lying. It's restful.",
          "Four faces, one hat. You can imagine.",
        ],
        play: [
          "Heads or tails or wings or horns? Never mind. WE'LL start.",
          "Three of us let you win. We won't say which three.",
        ],
      },
      passenger: {
        name: "the Passenger",
        tall: 16,
        at: [70, 82],
        to: [95, 115],
        team: [
          ["sputnit", 32],
          ["metatick", 33],
          ["sputnit", 34],
        ],
        meet: "…krrsh… oh. Hello. Are you real? They've done voices before. You've got mud on your shoes. That's good. They never get the mud.",
        say: [
          "I came up in a small round thing, to have a look. I'm still having it.",
          "That's my window, down there. Third island. No. It moved. They all move.",
          "I don't take the helmet off. It isn't the air. It's what I'd find.",
          "The radio still works. It's only that it's always answering something I haven't said yet.",
          "They're very kind. They bring me a dinner. It's the same dinner. It's the SAME one.",
          "If you hear me on the radio later, don't tell me what I said.",
        ],
        play: ["I taught them this. No. They taught me. Go on.", "…krrsh… good. That was a real one. Thank you."],
      },
      ophan: {
        name: "an Ophan of the second watch",
        tall: 18,
        at: [-60, -80],
        to: [0, -100],
        team: [
          ["ophanibble", 34],
          ["locustodian", 35],
          ["metatick", 35],
          ["locustodian", 36],
        ],
        meet: "BEARING ZERO FOUR ONE. RANGE: YOU. CONTACT IS SMALL. CONTACT IS WARM. CONTACT IS LOOKING BACK.",
        say: [
          "ROUND. ROUND. ROUND. REPORT: ROUND.",
          "THE SPIRIT OF THE LIVING CREATURE IS IN THE WHEELS. ALSO SOME GREASE.",
          "I HAVE SEEN YOUR ISLAND FROM BOTH SIDES. THE UNDERSIDE IS WORSE.",
          "ALL EYES NOMINAL. ONE EYE SENTIMENTAL.",
          "DO NOT LEAN ON THE FIRMAMENT.",
        ],
        play: ["GAME DETECTED. PRIORITY: ABOVE HOLY.", "LOSS LOGGED. LOSS LOGGED. LOSS ENJOYED."],
      },
    },
    // what comes out of the Passenger's radio, one more for each hymn
    RADIO = [
      "“…this is the lighthouse on Hearth Isle. There is no lighthouse on Hearth Isle. Good night.”",
      "“…day four. The islands look so small from here. I count six. Yesterday I counted six and the shadow of a seventh.”",
      "“…if anybody is receiving this: they are not wings. I thought they were wings. They are hands, a very long way off.”",
      "“…and now the weather. It is looking at you. Outlook: unblinking.”",
      "“…day nineteen. I asked how long I have been here and they were so kind about it that I didn't ask again.”",
      "“…he sleeps under the sea and it wakes over the sky, and they have never met, and THAT is what the isles are for.”",
      "“…seven voices. I gave them mine. It was only for a moment. It has such a lovely tone, they said.”",
      "“…krrsh… hello? It's me. You're listening to this on day four thousand. There is somebody standing next to you. Be nice to them.”",
      "“…found the door today. It was behind me. It has been behind me the whole time, and it is also behind YOU.”",
      "“…day one. What a view! I'll just stay for a minute.”",
      "“…they sang it back to us, all of it, the whole hymn, and do you know, right in the middle of it there was a bee.”",
      "“…end of tape. Turn over. Turn over. Turn over. Oh, you did. Then you'll be all right.”",
    ];
  let H = null,
    A = null,
    T = 0,
    show = null,
    run = null, // a hymn: {t, voices, got, caught, seen: how long one has been in the light, alarm}
    gaze = 0.4, // which way it looks
    turn = 1, // and which way round it goes
    stop = 0, // it has stopped, and listens
    red = 0, // how much of an alarm there is, 0 to 1
    flash = 0,
    psalmT = 0;
  const mine = () => H.S.above || (H.S.above = { hymns: 0, best: 0, heard: 0, won: {}, halo: 1 }),
    today = () => new Date().toDateString(),
    one = L => L[Math.floor(Math.random() * L.length)],
    rank = () => {
      const n = H && H.S.above ? H.S.above.hymns : 0;
      return NEED.findLastIndex(q => n >= q);
    },
    lives = () => 1 + Object.keys(mine().won).length,
    at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r],
    near = (x, z, r) => Math.hypot(A.st.me.x - x, A.st.me.z - z) < r,
    off = (a, b) => ((((a - b + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

  // ---- the decks
  const spoke = a => Math.abs(off(a * SPOKES, 0)) / SPOKES;
  const h = (x, z) => {
    const d = Math.hypot(x, z),
      a = Math.atan2(x, z);
    if (d > INNER[0] && d < INNER[1]) return 0;
    if (d > OUTER[0] && d < OUTER[1]) return 0;
    if (Math.hypot(x - DOCK[0], z - DOCK[1]) < DOCK[2]) return 0;
    if (d >= INNER[1] && d <= OUTER[0] && Math.sin(spoke(a)) * d < WIDE) return 0;
    if (z > OUTER[1] - 3 && z < DOCK[1] && Math.abs(x) < 6.5) return 0;
    return -30;
  };
  const POSTS = PILLARS.flatMap(([n, r, w, o]) =>
    Array.from({ length: n }, (_, i) => [...at(r, o + (i / n) * TAU), w]),
  );
  // is a place in the light of a gaze that way, and is there nothing before it?
  const HALF = 0.085,
    lit = (x, z, g) => {
      const d = Math.hypot(x, z);
      if (d > OUTER[1] + 3 || Math.abs(off(Math.atan2(x, z), g)) > HALF + 1.2 / d) return false;
      return !POSTS.some(([px, pz, w]) => {
        const l = Math.hypot(px, pz);
        if (l > d - 0.5) return false;
        // (how far the pillar stands off the line from the middle to there)
        return Math.abs((px * z - pz * x) / d) < w && px * x + pz * z > 0;
      });
    },
    // how many ways it looks at once, for whoever has come far
    ways = () => {
      const n = rank() >= 6 ? 3 : rank() >= 2 ? 2 : 1;
      return Array.from({ length: n }, (_, i) => gaze + (i / n) * TAU);
    };

  const SPACE = {
    sun: norm([0.6, 0.62, 0.45]),
    sunC: [0.74, 0.72, 0.7],
    sky: [0.34, 0.38, 0.56],
    gnd: [0.24, 0.31, 0.5],
    top: HX(0x01020a),
    mid: HX(0x03040f),
    low: HX(0x070c22),
    fogC: HX(0x060a1c),
    cloud: HX(0x20284c),
    cloud2: HX(0x0a1024),
    stars: true,
    far: true,
  };
  B3_ARENAS.TOD.above = SPACE;
  B3_ARENAS.A.above = (M, t) => {
    const r = b3.rnd(777),
      solid = [],
      WHITE = HX(0xf0eef0),
      BONE = HX(0xd4d0dc),
      DARK = HX(0x181c2c),
      GOLD = HX(0xe0ac40),
      BLUE = [0.35, 1.0, 1.4],
      box = (x, y, z, w, hi, d, c, kind = 0, yaw = 0) => M.box(x, y, z, w, hi, d, c, kind, 0, yaw),
      lathe = (x, z, R, c, o = {}) => M.lathe(x, z, R, o.seg || 8, c, Object.assign({ flat: true }, o));
    B3_ARENAS.K.sky(M, Object.assign({}, t, { sun: [0.3, -0.9, 0.3] }), { clouds: 0, stars: 420, seed: 5 });
    // (stars below as well: there is no ground to this)
    for (let i = 0; i < 260; i++) {
      const a = -0.02 - r() * 1.5,
        b = r() * TAU,
        s = 0.5 + r() * r() * 1.4,
        p = mul([Math.cos(b) * Math.cos(a), Math.sin(a), Math.sin(b) * Math.cos(a)], 400),
        u = norm(b3.cross([0, 1, 0], p)),
        v = norm(b3.cross(p, u)),
        q = (x, z) => add(p, add(mul(u, x * s), mul(v, z * s)));
      M.quad(q(-1, 0), q(0, -1), q(1, 0), q(0, 1), mix(HX(0xffffff), HX(0x8fb0ff), r()), 7);
    }
    // home, a long way down: the air round it, the sea, six islands and some weather
    {
      const Y = -250,
        disc = (x, z, R, y, c, n = 40, w = () => 1) => {
          const P = i => {
            const a = (i / n) * TAU;
            return [x + Math.cos(a) * R * w(a), y, z + Math.sin(a) * R * w(a)];
          };
          for (let i = 0; i < n; i++) M.tri([x, y, z], P(i + 1), P(i), c, 7, 0, [0, 1, 0]);
        };
      [
        [268, 0x0a1a48],
        [256, 0x16408a],
        [247, 0x3f8fd8],
        [240, 0x9fe0ff],
        [234, 0x1f78b4],
        [190, 0x2a90c4],
        [120, 0x38a4d0],
      ].forEach(([R, c], i) => disc(0, 0, R, Y + i * 1.2, HX(c)));
      for (const i of B3_ISLES.L.slice(0, 6)) {
        const k = 0.36,
          w = a => 1 + 0.12 * Math.sin(a * 3 + i.p) + 0.07 * Math.sin(a * 5 + i.p);
        disc(i.x * k, i.z * k, i.r * k * 1.35, Y + 10, HX(0x5cc4d8), 18, w);
        disc(i.x * k, i.z * k, i.r * k, Y + 11, HX(i.sand), 18, w);
        disc(i.x * k, i.z * k, i.r * k * 0.76, Y + 12, HX(i.land), 18, w);
      }
      for (let i = 0; i < 46; i++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * 215;
        for (let j = 0; j < 4; j++)
          disc(
            Math.cos(a) * d + (j - 1.5) * 9,
            Math.sin(a) * d + (r() - 0.5) * 6,
            5 + r() * 6,
            Y + 14 + j * 0.1,
            mix(HX(0xffffff), HX(0xb8d8f0), r()),
            9,
          );
      }
    }
    // a deck: plates with a seam round each, and what holds them
    const plate = (P, c, kind = 0) => M.quad(P[0], P[1], P[2], P[3], c, kind, 0, [0, 1, 0]);
    const deck = (r0, r1, n, rows) => {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < rows; j++) {
          const g = 0.16,
            a0 = (i / n) * TAU,
            a1 = ((i + 1) / n) * TAU,
            b0 = r0 + ((r1 - r0) * j) / rows,
            b1 = r0 + ((r1 - r0) * (j + 1)) / rows,
            q = (R, a, y) => {
              const [x, z] = at(R, a);
              return [x, y, z];
            },
            c = (i * 7 + j * 5) % 11 === 0 ? BONE : (i + j) % 2 ? WHITE : mul(WHITE, 0.95);
          plate(
            [
              q(b0 + g, a0 + g / b0, 0),
              q(b1 - g, a0 + g / b1, 0),
              q(b1 - g, a1 - g / b1, 0),
              q(b0 + g, a1 - g / b0, 0),
            ],
            c,
          );
          plate([q(b0, a0, -0.14), q(b1, a0, -0.14), q(b1, a1, -0.14), q(b0, a1, -0.14)], DARK);
        }
      for (let i = 0; i < n; i++)
        for (const [R, s] of [
          [r0, -1],
          [r1, 1],
        ]) {
          const [x0, z0] = at(R, (i / n) * TAU),
            [x1, z1] = at(R, ((i + 1) / n) * TAU),
            [u, w] = at(1, ((i + 0.5) / n) * TAU),
            q = [
              [x0, -0.02, z0],
              [x1, -0.02, z1],
              [x1, -2.6, z1],
              [x0, -2.6, z0],
            ];
          M.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), GOLD, 5, 0, [u * s, 0, w * s]);
          const e = q.map((p, k) => [p[0], k < 2 ? -2.6 : -5, p[2]]);
          M.quad(...(s > 0 ? e : [e[1], e[0], e[3], e[2]]), DARK, 0, 0, [u * s, 0, w * s]);
        }
      // underneath, for whoever looks up from another deck
      for (let i = 0; i < n; i++) {
        const q = (R, a) => {
          const [x, z] = at(R, a);
          return [x, -5, z];
        };
        M.quad(
          q(r0, (i / n) * TAU),
          q(r0, ((i + 1) / n) * TAU),
          q(r1, ((i + 1) / n) * TAU),
          q(r1, (i / n) * TAU),
          HX(0x2a3048),
          0,
          0,
          [0, -1, 0],
        );
      }
    };
    deck(...INNER, 36, 3);
    deck(...OUTER, 72, 4);
    const strip = (R, w, c, n = 96) => {
      for (let i = 0; i < n; i++) {
        const q = (d, a) => {
          const [x, z] = at(d, a);
          return [x, 0.05, z];
        };
        if ((i * 5) % 17 === 0) continue;
        plate(
          [
            q(R - w, (i / n) * TAU),
            q(R + w, (i / n) * TAU),
            q(R + w, ((i + 0.86) / n) * TAU),
            q(R - w, ((i + 0.86) / n) * TAU),
          ],
          c,
          1,
        );
      }
    };
    strip(INNER[1] - 1.6, 0.22, BLUE, 60);
    strip(OUTER[0] + 1.6, 0.22, BLUE);
    strip(OUTER[1] - 1.8, 0.3, [1.4, 1.05, 0.4]);
    // the ways across: their ends lie on the decks, a hair above them
    const way = (x0, z0, x1, z1, w) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        n = Math.round(l / 5),
        d = [(x1 - x0) / l, (z1 - z0) / l],
        P = (u, v, y) => [x0 + d[0] * u + d[1] * v, y, z0 + d[1] * u - d[0] * v];
      for (let i = 0; i < n; i++) {
        const u0 = (i / n) * l + 0.14,
          u1 = ((i + 1) / n) * l - 0.14;
        for (const s of [-1, 0])
          plate(
            [
              P(u0, s * w + 0.1, 0.015),
              P(u1, s * w + 0.1, 0.015),
              P(u1, (s + 1) * w - 0.1, 0.015),
              P(u0, (s + 1) * w - 0.1, 0.015),
            ].reverse(),
            (i + s) % 2 ? WHITE : BONE,
          );
      }
      plate([P(0, -w, -0.14), P(l, -w, -0.14), P(l, w, -0.14), P(0, w, -0.14)].reverse(), DARK);
      for (const s of [-1, 1]) {
        const q = [P(0, s * w, 0), P(l, s * w, 0), P(l, s * w, -2.2), P(0, s * w, -2.2)];
        M.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), GOLD, 5, 0, [d[1] * s, 0, -d[0] * s]);
        plate(
          [
            P(0, s * (w - 0.7) - 0.14, 0.06),
            P(l, s * (w - 0.7) - 0.14, 0.06),
            P(l, s * (w - 0.7) + 0.14, 0.06),
            P(0, s * (w - 0.7) + 0.14, 0.06),
          ].reverse(),
          BLUE,
          1,
        );
      }
    };
    for (let i = 0; i < SPOKES; i++)
      way(...at(INNER[1] - 0.6, (i / SPOKES) * TAU), ...at(OUTER[0] + 0.6, (i / SPOKES) * TAU), WIDE);
    way(0, OUTER[1] - 1, 0, DOCK[1] - DOCK[2] + 1.5, 6.5);
    // where one comes in
    {
      const [x, z, R] = DOCK;
      lathe(
        x,
        z,
        [
          [R * 0.7, -6],
          [R, -2.4],
          [R, 0],
        ],
        (q, i) => (q > 0.4 ? GOLD : DARK),
        { seg: 30, kind: 5 },
      );
      M.ground(
        0,
        R - 0.4,
        5,
        30,
        () => 0.03,
        (a, b) => (Math.floor(Math.hypot(a - x, b - z) / 3.4) % 2 ? WHITE : BONE),
        { kind: 0, x, z },
      );
      for (let i = 0; i < 40; i++) {
        const q = (d, a) => [x + Math.cos(a) * d, 0.09, z + Math.sin(a) * d],
          a = (i / 40) * TAU;
        plate([q(6.4, a), q(6.4, a + 0.12), q(7, a + 0.12), q(7, a)], [1.4, 1.2, 0.7], 1);
      }
      // a stand for halos
      const [u, v] = STAND;
      lathe(
        u,
        v,
        [
          [1.8, 0],
          [1.6, 0.5],
          [0.3, 0.8],
          [0.25, 8.4],
          [0.7, 8.8],
        ],
        GOLD,
        { seg: 12, kind: 5 },
      );
      for (let i = 0; i < 4; i++)
        box(u + Math.cos(i * 1.57) * 1.1, 7.6, v + Math.sin(i * 1.57) * 1.1, 1.5, 0.3, 0.3, GOLD, 5, -i * 1.57);
      solid.push([u, v, 1.6]);
      // chairs, for waiting. Nobody ever sits there. One is always turned to the wall
      for (let i = 0; i < 5; i++) {
        const a = 1.0 + i * 0.27,
          px = x + Math.sin(a) * 14.4,
          pz = z + Math.cos(a) * 14.4;
        box(px, 0, pz, 2.6, 2.4, 2.6, BONE, 0, a);
        box(
          px + Math.sin(a) * (i === 3 ? -1.2 : 1.2),
          2.4,
          pz + Math.cos(a) * (i === 3 ? -1.2 : 1.2),
          2.6,
          3.2,
          0.4,
          WHITE,
          0,
          a,
        );
        solid.push([px, pz, 1.7]);
      }
    }
    // the pillars: slabs of white with a gold foot, writing on the side that the Eye can't see
    POSTS.forEach(([x, z, w], i) => {
      const a = Math.atan2(x, z),
        hi = 21 + (i % 3) * 5,
        o = (u, y, v) => [x + Math.cos(a) * u + Math.sin(a) * v, y, z - Math.sin(a) * u + Math.cos(a) * v];
      box(x, 0, z, w * 2, hi, 2.4, i % 4 === 3 ? HX(0x20253a) : WHITE, 0, a);
      box(x, 0, z, w * 2 + 0.8, 1.4, 3.2, GOLD, 5, a);
      box(x, hi, z, w * 2 + 0.6, 0.8, 3, GOLD, 5, a);
      for (let k = 0; k < 9; k++)
        for (let j = 0; j < 4; j++) {
          if ((k * 5 + j * 3 + i) % 4 === 0) continue;
          const p = o((j - 1.5) * w * 0.42, 4 + k * 1.5, 1.24),
            b = 0.3 + 0.4 * ((k + j + i) % 3 ? 1 : 0.4);
          box(p[0], p[1], p[2], b * 1.6, 0.4, 0.12, i % 4 === 3 ? BLUE : HX(0x8890b0), i % 4 === 3 ? 1 : 0, a);
        }
      for (const u of [-0.62, 0, 0.62]) solid.push([...[0, 2].map(k => o(u * w, 0, 0)[k]), w * 0.42]);
    });
    // organ pipes, far out, as high as weather. Nobody has found the keyboard
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.35,
        [x, z] = at(205 + (i % 3) * 22, a);
      if (Math.abs(off(a, 0)) < 0.5) continue;
      for (let j = -3; j < 4; j++) {
        const px = x + Math.cos(a) * j * 8,
          pz = z - Math.sin(a) * j * 8,
          hi = 96 - Math.abs(j) * 15 + ((i * 7 + j * 5) % 4) * 5;
        lathe(
          px,
          pz,
          [
            [0.3, -70 + Math.abs(j) * 8],
            [3.5, -46],
            [3.5, hi],
            [2.2, hi + 6],
          ],
          q => (q < 0.3 ? GOLD : mix(BONE, WHITE, q)),
          { seg: 8, flat: false },
        );
        box(px - Math.sin(a) * 3.4, 6, pz - Math.cos(a) * 3.4, 2.6, 3.4, 0.6, HX(0x04060c), 0, a);
      }
      box(x, -30, z, 58, 3, 5, GOLD, 5, a);
    }
    // cables to somewhere
    for (let i = 0; i < 6; i++) {
      const [x, z] = at(OUTER[1] - 2, (i / 6) * TAU + 0.5),
        [x1, z1] = at(300, (i / 6) * TAU + 0.62);
      for (let k = 0; k < 10; k++) {
        const p = q => [x + (x1 - x) * q, -3 - 26 * Math.sin(q * 2.2), z + (z1 - z) * q],
          a = p(k / 10),
          b = p((k + 1) / 10);
        M.quad(
          [a[0], a[1] - 0.5, a[2]],
          [b[0], b[1] - 0.5, b[2]],
          [b[0], b[1] + 0.5, b[2]],
          [a[0], a[1] + 0.5, a[2]],
          HX(0x2c3450),
          0,
        );
        M.quad(
          [a[0], a[1] + 0.5, a[2]],
          [b[0], b[1] + 0.5, b[2]],
          [b[0], b[1] - 0.5, b[2]],
          [a[0], a[1] - 0.5, a[2]],
          HX(0x2c3450),
          0,
        );
      }
    }
    M.stands = solid;
    return {
      env: {
        day: 0.5,
        sun: t.sun,
        sunC: t.sunC,
        sky: t.sky,
        gnd: t.gnd,
        fogC: t.fogC,
        fog: [330, 900, 0.5, 0],
        wind: 0,
      },
      amb: "none",
    };
  };

  // ---- the loudspeakers
  const psalm = (t, secs = 2.6, bad) => {
    if (AWAY.here !== ABOVE) return;
    const e = document.getElementById("psalm");
    e.textContent = t;
    e.classList.toggle("bad", !!bad);
    e.classList.remove("on");
    void e.offsetWidth;
    e.classList.add("on");
    psalmT = secs;
  };
  const CALLS = [
    "BE NOT AFRAID",
    "BE NOT AFRAID",
    "YOU ARE EXPECTED",
    "DO NOT COUNT THE EYES",
    "HOLY, HOLY, HOLY",
    "PLEASE KEEP YOUR NAME WITH YOU AT ALL TIMES",
    "THERE ARE FOUR OF YOU ON THIS DECK",
    "BE NOT AFRAID (THIS IS A RECORDING)",
  ];
  let callT = 14;

  // ---- a hymn
  const place = b => {
    const m = A.st.me;
    [m.x, m.z] = b;
    m.y = A.high(...b, 6);
    m.act = "";
    m.actK = 0;
    m.live = {};
    A.st.vis = 0;
  };
  const start = () => {
    const V = [];
    for (let n = 0; V.length < 7 && n < 400; n++) {
      const inside = V.length > 4,
        a = Math.random() * TAU,
        R = inside ? 47 + Math.random() * 6 : 96 + Math.random() * 12,
        [x, z] = at(R, a);
      // (in the open, and not beside another)
      if (
        POSTS.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 3) ||
        V.some(q => Math.hypot(q.x - x, q.z - z) < (inside ? 26 : 46)) ||
        AWAY.folk.some(b => Math.hypot(b.x - x, b.z - z) < 12)
      )
        continue;
      V.push({ x, z, i: V.length, got: false, t: 0 });
    }
    run = { t: 0, voices: V, got: 0, left: lives(), seen: 0, all: V.length };
    red = 0;
    stop = 6;
    gaze = 0;
    show = { t: 0, how: "wakes", of: 4.6 };
    psalm("LET ALL MORTAL FLESH KEEP SILENCE", 4.2, true);
    SOUND.toll();
    H.log("Began a hymn, in the Overhead.");
  };
  const over = why => {
    run = null;
    stop = 2;
    if (why) psalm(why, 3.4);
  };
  const caught = () => {
    const back = run.voices.filter(v => v.got).pop();
    flash = 1;
    SOUND.toll();
    run.left--;
    run.seen = 0;
    psalm(run.left > 0 ? "YOU HAVE BEEN SEEN" : "YOU HAVE BEEN SEEN. THANK YOU FOR SINGING", 3, true);
    place([DOCK[0], DOCK[1] - 6]);
    A.st.yaw = 0;
    if (run.left <= 0) {
      const n = run.got;
      over();
      H.toast(
        n + " of the seven voices had been found. They have gone back to where they were.",
        "The Eye has seen you",
      );
      return;
    }
    if (back) {
      back.got = false;
      run.got--;
    }
    H.toast(
      (back ? "One of the voices slipped away again. " : "") +
        "It may see you " +
        (run.left > 1
          ? run.left - 1 + " more time" + (run.left > 2 ? "s" : "") + ", and then once more is the end."
          : "no more: the next time is the end of it."),
      "Back at the door",
    );
  };
  const sing = () => {
    const r0 = rank(),
      q = run;
    BUGS.face1(
      {
        k: "benotafraid",
        lv: Math.min(40, 27 + r0 * 2),
        tough: 1 + r0 * 0.12,
        say: "All seven voices at once. It opens, and it is very bright. BENOTAFRAID!",
      },
      r => {
        const S = mine();
        if (r !== "won" && r !== "caught") {
          H.toast("It let you go, voices and all. Go up again when yours are ready.", "Not yet");
          return;
        }
        const secs = Math.round(q.t),
          n = 25 + r0 * 15;
        S.hymns++;
        const record = secs && (!S.best || secs < S.best);
        if (record) S.best = secs;
        const r1 = rank();
        over();
        red = 0;
        H.earn(n, A.st.me);
        H.log("Sang the hymn through to the end, in " + clock(secs) + ".");
        if (r1 > r0) {
          const rises = {
            t: 0,
            how: "rises",
            of: 6.5,
            then: () =>
              H.toast(
                r1 === 1
                  ? "There is something over your head now. It goes where you go. The stand by the door takes it, if you'd rather."
                  : "What is over your head has changed again.",
                RANKS[r1],
              ),
          };
          // (a friend may have come during the battle, and then I am home already)
          if (AWAY.here === ABOVE) show = rises;
          else rises.then();
          psalm(RANKS[r1].toUpperCase(), 5.5);
          SOUND.prize();
          H.log("You are " + (/^[AEIOU]/.test(RANKS[r1]) ? "an " : "a ") + RANKS[r1] + " now, of the nine choirs.");
          H.wish(RANKS[r1]);
        } else {
          psalm("AMEN", 3);
          H.toast(
            (record ? "The quickest yet: " : "") +
              clock(secs) +
              ". " +
              (r1 < 9
                ? NEED[r1 + 1] - S.hymns + " more and you are something else."
                : "There is no higher. It says so itself."),
            "A hymn",
          );
        }
        H.keep();
      },
    );
  };
  const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

  // ---- those who are here
  const FORTUNES = [
    [
      "The LION answers. “COURAGE.” It is very loud. Your bugs feel braver: half as much again learnt, for five battles.",
      S => (BELOW.mine().tea = { day: (BELOW.mine().tea || {}).day, left: 5 }),
    ],
    [
      "The OX answers. He puts his nose in your hand, and there are shells in it. He would like the nose back.",
      (S, b) => H.earn(18, b),
    ],
    [
      "The EAGLE answers. “Something in the wrong colours is looking for you.” The next ten bugs have heard your name.",
      () => (BELOW.mine().bell = (BELOW.mine().bell || 0) + 10),
    ],
    ["The MAN answers. “I'm sure it'll be fine.” The other three look at the floor.", () => {}],
  ];
  const talk = b => {
    if (AWAY.talk(b)) AWAY.tell(b, H.fresh(FOLK[b.name].say));
  };
  const play = b =>
    AWAY.play(b, r => {
      const S = mine();
      if (r !== "won" || S.won[b.name]) return;
      S.won[b.name] = Date.now();
      H.earn(40, A.st.me);
      H.toast(
        "In a hymn the Eye may see you " + (lives() - 1) + (lives() > 2 ? " times" : " time") + " before it counts.",
        H.cap(FOLK[b.name].name) + " will look away once",
      );
      H.log("Won against " + FOLK[b.name].name + ". They will look away once.");
      H.keep();
    });
  const serve = b => {
    const S = mine();
    if (b.name === "usher")
      return run
        ? ["Stop the singing", () => over("THE SINGING HAS STOPPED. IT WAS NOT YOU")]
        : ["Begin a hymn", start];
    if (b.name === "passenger") {
      const all = Math.min(RADIO.length, 1 + S.hymns);
      return [
        "Listen to the radio",
        () => {
          const i = S.heard < all ? S.heard : Math.floor(Math.random() * all),
            fresh = S.heard < all;
          if (fresh) S.heard++;
          SOUND.static();
          AWAY.tell(b, RADIO[i]);
          if (fresh && S.heard === RADIO.length) {
            H.earn(150, b);
            H.log("Heard the Passenger's tape to the end.");
          } else if (!fresh && all < RADIO.length)
            H.toast("There'll be more when another hymn has been sung.", "Nothing new on it");
          H.keep();
        },
      ];
    }
    if (b.name === "fourofhim" && S.word !== today())
      return [
        "Ask one of him",
        () => {
          S.word = today();
          const [t, f] = one(FORTUNES);
          f(S, b);
          AWAY.tell(b, t);
          H.keep();
        },
      ];
    return null;
  };
  const offer = () => {
    if (show && show.how !== "again") return {};
    const o = {},
      b = AWAY.who(),
      S = mine();
    if (run && run.got >= run.all && Math.hypot(A.st.me.x, A.st.me.z) < 61) return { act: ["Sing it", sing] };
    if (b) {
      o.act = Object.assign(["Talk to " + FOLK[b.name].name.replace(" of the second watch", ""), () => talk(b)], {
        on: b,
      });
      if ((S.met || {})[b.name]) {
        if (!run) o.fish = [(S.won[b.name] ? "Play again" : "Play") + ", level " + AWAY.level(b.name), () => play(b)];
        const q = serve(b);
        if (q) o.deck = q;
      }
      return o;
    }
    if (!run && BUGS.offer()) o.act = BUGS.offer();
    else if (near(...STAND, 6) && rank())
      o.act = [
        S.halo === 0 ? "Put your halo on" : "Hang up your halo",
        () => {
          S.halo = S.halo === 0 ? 1 : 0;
          SOUND.clink();
          H.keep();
        },
      ];
    else if (near(DOCK[0], DOCK[1], 8)) o.act = ["Down to the isles", () => AWAY.up()];
    return o;
  };

  // ---- a moment
  const tick = (dt, moved) => {
    T += dt;
    const m = A.st.me;
    if ((psalmT -= dt) < 0) document.getElementById("psalm").classList.remove("on");
    flash = Math.max(0, flash - dt * 1.3);
    if (BUGS.on) return;
    if (show) {
      show.t += dt;
      if (show.t > show.of || (moved && show.how === "again" && show.t > 0.8)) {
        const f = show.then;
        show = null;
        if (f) f();
      }
    }
    AWAY.film(show && show.how !== "again");
    if (!run && !show && (callT -= dt) < 0) {
      callT = 26 + Math.random() * 30;
      psalm(one(CALLS));
      SOUND.chimes();
    }
    // it goes round; now and then it stops and listens, and may go back the way it came
    const speed = run ? 0.52 + 0.036 * rank() : 0.1;
    if (stop > 0) stop -= dt;
    else {
      gaze = (gaze + turn * speed * dt) % TAU;
      if (Math.random() < dt * (run ? 0.07 : 0.03)) {
        stop = 0.7 + Math.random() * 0.8;
        if (Math.random() < 0.55) turn = -turn;
      }
    }
    if (!run) {
      red = Math.max(0, red - dt);
      return;
    }
    if (show) return;
    run.t += dt;
    const seen = ways().some(g => lit(m.x, m.z, g));
    run.seen = seen ? run.seen + dt : Math.max(0, run.seen - dt * 0.9);
    red += ((run.got >= run.all ? 0.75 : 0.3 + 0.07 * run.got) - red) * (1 - Math.exp(-dt));
    if (run.seen > 0.42) return caught();
    for (const v of run.voices) {
      v.t += dt;
      if (v.got || Math.hypot(v.x - m.x, v.z - m.z) > 4.6) continue;
      v.got = true;
      run.got++;
      SOUND.voice(run.got);
      H.float(run.got + " of " + run.all, m.x, m.y + 15, m.z);
      if (run.got === run.all) {
        psalm("COME UP. COME UP. COME UP", 4, true);
        H.toast("All of the voices. Take them in to the inner deck, under the Eye.", "Seven");
      }
    }
  };
  // how near its gaze is, 0 to 1, for the sound
  const close = () => {
    if (!run) return 0;
    const m = A.st.me,
      a = Math.atan2(m.x, m.z);
    return Math.hypot(m.x, m.z) > OUTER[1] + 4
      ? 0
      : Math.max(...ways().map(g => Math.max(0, 1 - Math.abs(off(a, g)) / 0.7)));
  };

  // (the Ophan goes its rounds, on its rim, and stops for whoever stands there)
  const own = (b, dt, d) => {
    if (b.name !== "ophan") return false;
    if (d < 17) {
      b.rolls = 0;
      b.look = Math.atan2(A.st.me.x - b.x, A.st.me.z - b.z);
      b.yaw += A.turn(b.look - b.yaw) * (1 - Math.exp(-dt * 3));
      return true;
    }
    b.rolls = (b.rolls || 0) + (1 - (b.rolls || 0)) * Math.min(1, dt);
    b.way = (b.way === undefined ? Math.atan2(b.x, b.z) : b.way) + dt * 0.075 * b.rolls;
    [b.x, b.z] = at(108, b.way);
    b.y = 0;
    b.yaw += A.turn(b.way + Math.PI / 2 - b.yaw) * (1 - Math.exp(-dt * 3));
    b.amp = b.rolls;
    b.ph += dt * 7 * b.rolls;
    return true;
  };

  const eye = () => {
    if (!show) return null;
    const c = A.camera(),
      q = show.t / show.of;
    let e,
      to,
      fov = 0.8,
      k = 1 - smooth(0.8, 1, q);
    if (show.how === "first") {
      // from the sea up through the deck, past everything, to the Eye, which is looking
      const u = smooth(0, 0.82, q);
      e = mix([70, -46, 214], [16, 27, 122], u);
      to = mix([0, -30, 60], [0, 40, 0], smooth(0, 0.6, q));
      fov = 0.95 - 0.15 * u;
    } else if (show.how === "again") {
      const u = smooth(0, 1, q);
      e = mix([0, 40, 196], c.eye, u);
      to = mix([0, 10, 130], c.to, u);
    } else if (show.how === "wakes") {
      k = Math.min(k, smooth(0, 0.12, q));
      const u = smooth(0, 0.42, q);
      // (right in among the wheels, or one of them would be in the way)
      e = mix([0, 22, 92], [0, 41, 23], u);
      to = mix([0, 40, 0], EYE, u);
      fov = 0.85;
    } else {
      // (round whoever has risen)
      k = Math.min(k, smooth(0, 0.14, q));
      const m = A.st.me,
        a = 0.6 + q * 4.4;
      e = [m.x + Math.sin(a) * 30, m.y + 15 + q * 6, m.z + Math.cos(a) * 30];
      to = [m.x, m.y + 11, m.z];
      fov = 0.7;
    }
    return { eye: mix(c.eye, e, k), to: mix(c.to, to, k), fov: c.fov + (fov - c.fov) * k, focus: len(sub(to, e)) };
  };

  // ---- the column of light, up from Pinewood
  const BEAM = [-38, 34],
    beamAt = () => {
      const i = H.isles.L.find(i => i.id === "pine"),
        [x, z] = H.isles.from(i, BEAM);
      return [x, H.isles.h(x, z), z];
    };
  const column = (out, [x, y, z], hi, k) => {
    const n = [1, 0.95, 0.8];
    out.line([x, y, z], [x, y + hi, z], 9 * k, [0.5, 0.75, 1], 0.2, 1);
    out.line([x, y, z], [x, y + hi, z], 4.6 * k, n, 0.26, 1);
    out.line([x, y, z], [x, y + hi, z], 1.3 * k, [1, 1, 1], 0.5, 1);
    for (let i = 0; i < 34; i++) {
      const u = (T * (0.1 + (i % 5) * 0.03) + i * 0.618) % 1,
        a = i * 2.4 + T * 0.6,
        r = 1 + (i % 4) * 1.5;
      out.dot(
        [x + Math.cos(a) * r * k, y + u * u * hi * 0.6, z + Math.sin(a) * r * k],
        0.7,
        i % 3 ? n : [0.6, 0.85, 1],
        Math.sin(u * Math.PI),
        { s: i % 5 ? 0 : 2, add: 0.8 },
      );
    }
    for (let i = 0; i < 3; i++) {
      const u = (T * 0.4 + i / 3) % 1;
      out.solid(
        "ring",
        b3.trs([x, y + 0.3 + u * 26, z], T, [5.4 * k * (1 - u * 0.4), 0.5, 5.4 * k * (1 - u * 0.4)]),
        [1, 0.9, 0.6, 1 - u],
        [1, 1, 1, 1 - u],
        [1, 0, 1, 0.6],
      );
    }
    out.lamp([x, y + 8, z], 34, [1.1, 1.05, 0.9], k < 1 ? 0.3 : 0.9);
  };
  const door = (s, out, t) => {
    T = t;
    const p = beamAt();
    if (Math.hypot(p[0] - A.st.me.x, p[2] - A.st.me.z) < 520) column(out, p, 330, 1);
    crown(s, out);
  };
  // what is over my head, by the rank: a ring; two; eyes that go round it; wheels; and at the last, wings of light
  const crown = (s, out) => {
    const r = rank(),
      S = H.S.above;
    if (!r || S.halo === 0 || BUGS.on) return;
    const m = A.st.me,
      q = m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z],
      low = m.act === "sit" || m.act === "sleep" ? 0.72 : 1,
      y = q[1] + m.size * (1.1 * low) + Math.sin(T * 1.6) * 0.25,
      R = m.size * 0.17,
      gold = [1, 0.82, 0.35, 1],
      white = [1, 0.98, 0.85, 1],
      hoop = (k, tip, roll, w, c = gold) =>
        out.solid("ring", b3.trs([q[0], y, q[2]], T * w, [R * k, m.size * 0.045, R * k], tip, roll), c, white);
    hoop(1, 0.12, 0, 0.8);
    if (r >= 2) hoop(0.72, 0.12, 0.1, -1.1, white);
    if (r >= 3) hoop(1.3, 0.35, 0.5, 0.5);
    if (r >= 5) hoop(1.4, -0.6, -0.4, -0.7);
    if (r >= 7) hoop(1.6, 1.1, 0.3, 0.6, white);
    const n = r >= 4 ? 3 + r : 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + T * 0.9,
        p = [q[0] + Math.cos(a) * R * 1.35, y + Math.sin(a * 2 + T) * R * 0.3, q[2] + Math.sin(a) * R * 1.35];
      out.dot(p, 0.62, [1, 1, 1], 1, { s: 0 });
      out.dot([p[0], p[1], p[2]], 0.3, r >= 8 ? [1, 0.2, 0.2] : [0.1, 0.5, 0.95], 1, { s: 0 });
    }
    if (r >= 6)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + T * 0.2;
        out.line(
          [q[0] + Math.cos(a) * R * 1.1, y, q[2] + Math.sin(a) * R * 1.1],
          [q[0] + Math.cos(a) * R * (1.9 + 0.3 * (i % 2)), y + R * 0.3, q[2] + Math.sin(a) * R * (1.9 + 0.3 * (i % 2))],
          0.12,
          [1, 0.88, 0.5],
          0.8,
          0.6,
        );
      }
    if (r >= 9) {
      const c = Math.cos(m.yaw),
        d = Math.sin(m.yaw),
        b = [q[0] - d * m.size * 0.16, q[1] + m.size * 0.55 * low, q[2] - c * m.size * 0.16],
        f = Math.sin(T * 2.2) * 0.08;
      for (const e of [1, -1])
        for (const [w, l] of [
          [1.0, 1.0],
          [0.25, 1.15],
          [-0.55, 0.85],
        ])
          for (let j = 0; j < 5; j++) {
            const a = w + f - j * 0.13,
              L = m.size * l * (0.95 - j * 0.1),
              u = Math.cos(a) * L * e;
            out.line(
              b,
              [b[0] + c * u - d * L * 0.25, b[1] + Math.sin(a) * L, b[2] - d * u - c * L * 0.25],
              0.42,
              j % 2 ? [1, 0.9, 0.6] : [1, 1, 0.95],
              0.75,
              0.5,
            );
          }
    }
  };
  const scene = (s, out) => {
    const V = A.b3,
      m = A.st.me,
      G = ways(),
      // (asleep it looks at the floor)
      mood = run ? 1 : 0;
    column(out, [DOCK[0], 0, DOCK[1]], -240, 0.7);
    // the Eye, in the wheels
    const g = gaze,
      low = run ? 0.42 : 0.62,
      j = run ? 0.25 * red : 0;
    {
      const o = H.thing(
        "core",
        "core",
        V.trs([EYE[0] + Math.sin(T * 37) * j, EYE[1] + Math.sin(T * 0.7) * 1.2, EYE[2]], g, [0.98, 0.98, 0.98], low, 0),
        eyeLive,
      );
      s.mons.push(o);
      for (const [i, k, a, b, c] of [
        [0, 1.42, 0.31, 0.5, 0.4],
        [1, 1.78, -0.23, 1.2, 1.4],
        [2, 2.12, 0.17, -0.5, 2.3],
      ]) {
        const w = 1 + mood * 1.6;
        turns[i] += (T - was) * a * w;
        s.mons.push(
          H.thing(
            "rim" + i,
            "rim",
            V.mm(V.trs(EYE, turns[i], [k, k, k], b + turns[i] * 0.7, c), V.trs([0, 0, 0], 0, [1, 1, 1])),
          ),
        );
      }
      was = T;
      out.lamp([EYE[0], EYE[1], EYE[2]], 80, run ? [1.5, 0.75 - 0.3 * red, 0.5 - 0.3 * red] : [1.0, 0.95, 0.8], 0.8);
      out.dot(EYE, 26, run ? [1, 0.5, 0.25] : [1, 0.9, 0.7], 0.2 + 0.15 * red, { s: 0, add: 1 });
    }
    // its gaze: a fan of light down to the decks, and where it lies on them. Pillars cut it
    const hot = run ? mix([1, 0.62, 0.36], [1, 0.16, 0.1], red) : [0.7, 0.85, 1],
      dim = run ? 1 : 0.35;
    for (const w of G) {
      for (let i = -2; i < 3 && !(show && show.how === "wakes"); i++) {
        const [x, z] = at(OUTER[1] - 1, w + (i / 2) * HALF);
        out.line([Math.sin(w) * 7, EYE[1] - 3, Math.cos(w) * 7], [x, 0, z], 2.6, hot, 0.1 * dim, 1);
      }
      for (let R = INNER[0] + 1.5; R < OUTER[1]; R += 3.1)
        for (let i = -2; i < 3; i++) {
          const a = w + (i / 2.35) * HALF,
            [x, z] = at(R, a);
          if (h(x, z) < -1 || !lit(x, z, w)) continue;
          out.dot([x, 0.16, z], 1.5 + R * 0.021, hot, (run ? 0.9 : 0.62 - 0.12 * Math.abs(i)) * dim, {
            lie: 1,
            s: 0,
            add: 0.75,
          });
        }
    }
    if (run)
      for (const w of G)
        for (const e of [-1, 1])
          for (const [r0, r1] of [INNER, OUTER]) {
            // (its edges, and how it lies: one has to see what one is to keep out of)
            const [x0, z0] = at(r0 + 0.6, w + e * HALF),
              [x1, z1] = at(r1 - 0.6, w + e * HALF);
            out.line([x0, 0.3, z0], [x1, 0.3, z1], 0.34, [1, 0.32, 0.2], 0.95, 0.7);
          }
    const w0 = G.slice().sort(
      (a, b) => Math.abs(off(a, Math.atan2(m.x, m.z))) - Math.abs(off(b, Math.atan2(m.x, m.z))),
    )[0];
    out.lamp(
      [...at(Math.hypot(m.x, m.z) > 70 ? 98 : 46, w0), 0].reduce(
        (p, v, i) => ((p[[0, 2, 1][i]] = i === 2 ? 7 : v), p),
        [0, 0, 0],
      ),
      26,
      mul(hot, 1.5),
      0.9 * dim,
    );
    // the voices
    if (run)
      for (const v of run.voices) {
        if (v.got) continue;
        const y = 4.6 + Math.sin(T * 2 + v.i) * 0.6,
          c = [
            [1, 0.5, 0.5],
            [1, 0.75, 0.35],
            [1, 0.95, 0.4],
            [0.5, 1, 0.6],
            [0.4, 0.9, 1],
            [0.55, 0.6, 1],
            [0.95, 0.55, 1],
          ][v.i];
        out.solid("ball", V.trs([v.x, y, v.z], T, 1.0), [...c, 1], [1, 1, 1, 1]);
        out.dot([v.x, y, v.z], 4.6, c, 0.5, { s: 0, add: 1 });
        out.line([v.x, 0, v.z], [v.x, 46, v.z], 0.5, c, 0.4, 1);
        for (let i = 0; i < 3; i++) {
          const u = (T * 0.7 + i / 3 + v.i * 0.2) % 1;
          out.dot([v.x, 0.2, v.z], 1 + u * 6, c, 0.8 * (1 - u), { s: 6, lie: 1 });
        }
      }
    // those that have been found go with me
    if (run)
      run.voices
        .filter(v => v.got)
        .forEach((v, i) => {
          const a = T * 1.7 + (i / 7) * TAU;
          out.dot(
            [m.x + Math.cos(a) * 5.4, m.y + 9 + Math.sin(T * 2 + i) * 1.4, m.z + Math.sin(a) * 5.4],
            1.1,
            [1, 0.95, 0.7],
            1,
            { s: 2, add: 0.5 },
          );
        });
    // small faces, going by. They stop and look when one is near
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + T * 0.03 * (i % 2 ? 1 : -1),
        R = 70 + ((i * 29) % 56),
        [x, z] = at(R, a),
        y = 15 + (i % 4) * 6 + Math.sin(T * 0.8 + i) * 2,
        d = Math.hypot(x - m.x, z - m.z),
        to = Math.atan2(m.x - x, m.z - z);
      const o = H.thing(
        "putto" + i,
        "putto",
        V.trs([x, y, z], d < 60 || run ? to : a + Math.PI / 2, [0.62, 0.62, 0.62], d < 60 ? 0.35 : 0),
        puttoLive[i],
        undefined,
        [T * (d < 40 ? 3 : 9), 1],
      );
      s.mons.push(o);
    }
    for (let i = 0; i < 40; i++) {
      const u = (T * 0.02 + i * 0.618) % 1,
        [x, z] = at(30 + ((i * 37) % 100), i * 2.4 + T * 0.01);
      out.dot([x, -8 + u * 70, z], 0.42, [1, 1, 1], 0.7 * Math.sin(u * Math.PI), { s: 0, add: 0.6 });
    }
    crown(s, out);
    // the edges of what one sees go white
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.3 : 1, // (no white flash for whoever has asked for quiet pictures)
      k = calm * Math.max(flash, run ? Math.min(0.55, run.seen * 1.3) : 0);
    if (k > 0.01) s.post = Object.assign({}, s.post, { fade: [1, 0.96 - 0.3 * red, 0.92 - 0.4 * red, k] });
  };
  const turns = [0, 1, 2],
    eyeLive = {},
    puttoLive = Array.from({ length: 9 }, () => ({}));
  let was = 0;

  return AWAY.add({
    id: "above",
    NAME,
    FOLK,
    mine,
    spot: [DOCK[0], DOCK[1] - 2],
    face: Math.PI,
    view: [0, 0.26, 1.15],
    wide: 112,
    edge: 164,
    start: q => {
      H = q;
      A = q.api;
    },
    begin: first => {
      run = null;
      red = flash = 0;
      gaze = Math.PI;
      callT = 20;
      was = T;
      const p = AWAY.folk.find(b => b.name === "passenger");
      if (p) [p.x, p.z] = at(108, 0.7);
      show = {
        t: 0,
        how: first ? "first" : "again",
        of: first ? 9.5 : 2.8,
        then: () =>
          first &&
          H.toast(
            "The Usher by the door will tell you what's expected. While nobody sings the Eye is half asleep, and you can look about.",
            NAME,
          ),
      };
      psalm("BE NOT AFRAID", first ? 6 : 2.6);
      SOUND.toll();
      if (first) {
        H.log("Stood in the light on Pinewood, and was taken up.");
        H.wish(NAME);
      }
    },
    end: () => {
      show = run = null;
      document.getElementById("psalm").classList.remove("on");
    },
    get showing() {
      return !!show && show.how !== "again";
    },
    get close() {
      return close();
    },
    get run() {
      return run;
    },
    get red() {
      return red;
    },
    rank,
    lit,
    ways,
    begins: start,
    RANKS,
    sub: () => RANKS[rank()] + (rank() < 9 ? ", " + (NEED[rank() + 1] - mine().hymns) + " to go" : ""),
    dry: (x, z) =>
      h(x, z) > -1 &&
      h(x + 2, z) > -1 &&
      h(x - 2, z) > -1 &&
      h(x, z + 2) > -1 &&
      h(x, z - 2) > -1 &&
      !POSTS.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + 2),
    at: () => {
      const p = beamAt();
      return (
        Math.hypot(p[0] - A.st.me.x, p[2] - A.st.me.z) < 8 &&
        H.g.isle &&
        H.g.isle.id === "pine" &&
        "Step into the light"
      );
    },
    h,
    // (whoever wears one is a little more interesting to the odd ones)
    luck: () => 1 + 0.08 * rank(),
    own,
    offer,
    tick,
    scene,
    door,
    eye,
  });
})();
