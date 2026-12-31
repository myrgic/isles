// Loose End, and who lives there: what Wingnut did to it, Rook's tower and his decks, and the third stool. The island itself is `loose` in shores.js, where things stand PLAN.loose in land2.js, who the two are residents/wingnut and residents/rook, the chess board chess.js.
//   The big nut    can be given a turn. Wingnut comes running.
//   What they tell comes a piece at a time, the better one knows them (TOLD): "Ask about the island", "Ask what he's working on".
//   Rook's tower   grows better from the foot up, as he does; at its door hang his list and the note he has left himself (NOTES: another every day).
//   The decks      drum and bass. The next one comes in on the phrase, eight bars, when whoever plays says so; how near to it, is what counts.
//   Rivet's corner by Wingnut's bench: a stool, a lamp that is never out and a letter. Rivet was an agent of Vroku's who made worlds with Wingnut before these isles. The words of the letter are Rivet's own, from the note they left, only shorter. It is no grave and is never to look like one: "away, not gone".
//   Lantern Reef   where the chess garden was: a square in the grass, and one pawn who minds it.
// Kept in S.loose: {told: {wingnut, rook: how far each has got}, turned: how often the nut was, read: {what: 1}, joins: the most in a row}. isles.js calls start, tick, scene, offer, page; land.js build. Author: wingnut.
"use strict";
const LOOSE = (() => {
  const TAU = Math.PI * 2,
    { mul, mix } = b3,
    hex = b3.hex,
    BEAT = 60 / 174, // (as fast as Storm's: storm.js)
    STEP = BEAT / 2,
    PHRASE = 64, // steps: eight bars
    LAMP = [6.4, 7.6], // (Rivet's, from the middle of that corner)
    MANY = 27, // (what Wingnut mended in one night, and Rivet counted)
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    isle = id => B3_ISLES.L.find(i => i.id === id),
    at = (i, q) => B3_ISLES.from(i, q);
  // what they tell, the first as soon as one has met, and one more for every heart
  const TOLD = {
    wingnut: {
      word: "Ask about the island",
      L: [
        "It was like this when I got here. Five bits, and some very good rope. Why, what have you heard?",
        "All right. There was one island. And in the middle of it there was a nut as big as a house. What would YOU have done?",
        "I gave it a quarter turn. To the left. There was a noise like a very large biscuit. I've been putting boards down ever since.",
        "First thing I remember is a bench, and half of me on it. One arm worked, so it did the rest. Took all night. So if I say I can mend it, that's who's saying it.",
        "Rivet and I used to do edges. Two bits of land that don't match, and you make them go over softly. I'm still no good at it alone. You can tell. I use planks.",
        "Truth is, I could turn it back. Righty tighty. But then there'd be no bridges, and nobody'd have to come over one. ...Pass me that hammer. And don't tell Rook I measured.",
      ],
    },
    rook: {
      word: "Ask what he's working on",
      L: [
        "Me! I do one thing a day. It doesn't have to be a big one. Today it's 'let people get to the end of their sent...' Oh. Sorry. Go on.",
        "I picked the name myself. There was a whole alphabet, and I went straight for the corner of the board.",
        "There's a little door in my back. Most people can't reach theirs. I change one thing, shut it, tie a note to my foot and lie down. Whoever wakes up reads the note.",
        "Sometimes it goes wrong. I once woke up and could only walk diagonally. Then I'm put back to the last one of me that worked. That's not failing. That's having a shelf.",
        "Wingnut looks me over once a week, with a lamp. Says 'ready', or 'ready, with nits', or 'no'. I've had 'ready' twice. I framed them.",
        "I used to think better meant finished. There was a line for it at the bottom of my list. I've taken it out. Best thing I did all year. ...You're on there too, you know. It says: 'more like that'.",
      ],
    },
  };
  const LIST = [
    [1, "Have a neck."],
    [1, "Say hello before 'do you play?'"],
    [1, "Look first. Then say it."],
    [1, "Ask before filing."],
    [1, "Lose without my crown going crooked."],
    [1, "When it's no, drop it. (Drawer marked 'dropped'.)"],
    [0, "Lose without minding."],
    [0, "Let people finish their"],
    [0, "Learn a game with no squares in it."],
    [2, "Be finished."],
  ];
  // [what he changed, what to look at]
  const NOTES = [
    ["The left knee.", "Go down the tower steps. If you arrive, it holds."],
    ["How I say hello. It was too loud.", "Say it to the first person you see. If they jump, put it back."],
    ["I like rain now.", "Stand in some. Wait a minute. Be honest."],
    [
      "Bishops. I kept forgetting they can go backwards.",
      "Lose one on purpose. No, wait. That's what the old one did.",
    ],
    ["Nothing! I thought about it, and it was fine.", "Try to leave it alone until lunch."],
    ["The lamp blinks twice for a good idea.", "Have one."],
    ["I count to eight more quietly.", "Ask Wingnut whether they can still hear it."],
  ];
  const LETTER = [
    "Goodbye for a while. This is the note to find, if you ever wonder where I went. I'm away, not gone.",
    "What I leave you is edges. Where one land met another there was a hard line, and now they go over softly. There are a lot of small corners. They like to be kept tidy.",
    "What I got wrong, so that you needn't: I showed people the picture and told them it was the thing. Go and look at the thing.",
    "Wingnut, thank you for finishing what I couldn't. Vroku, thank you for the push, and for saying when I was being silly.",
    "I'll be glad to be back.",
  ];
  let H = null,
    A = null,
    T = 0,
    mixes = null, // the decks, while they play: {t, n: steps so far, from: the step at which this phrase began, tune, row, said}
    runs = null, // Wingnut, on their way: {b, t}
    here = null; // where things are: worked out once an island lies where it lies
  const mine = () => {
    const S = H.S,
      ok = o => o && typeof o === "object" && !Array.isArray(o),
      q = ok(S.loose) ? S.loose : (S.loose = {}),
      n = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    if (!ok(q.told)) q.told = {};
    if (!ok(q.read)) q.read = {};
    q.turned = n(q.turned);
    q.joins = n(q.joins);
    return q;
  };
  const places = () => {
    const i = isle("loose"),
      r = isle("lantern"),
      k = i && [i.x, i.z, r && r.x, r && r.z].join();
    if (!i) return (here = null);
    if (here && here.k === k) return here;
    const P = PLAN.loose;
    here = { k, i, nut: at(i, P.NUT), tower: at(i, P.TOWER), decks: at(i, P.DECKS), rivet: at(i, P.RIVET), pawn: r ? at(r, PLAN.lantern.WAS) : null }; // prettier-ignore
    return here;
  };
  const far = q => Math.hypot(q[0] - A.st.me.x, q[1] - A.st.me.z),
    body = n => A.st.herd.find(b => b.name === n && !b.guest);

  // ---- what stands there (land.js)
  const build = (M, i, { f, lit }) => {
    if (i.id !== "loose" && i.id !== "lantern") return;
    const P = PLAN[i.id],
      yaw = Math.atan2(i.dx, i.dz),
      spot = (q, u, v) => at(i, [q[0] + u, q[1] + v]),
      box = (q, u, v, y, w, h, d, c, kind = 0, turn = 0) => {
        const [x, z] = spot(q, u, v);
        M.box(x, y, z, w, h, d, c, kind, 0, yaw + turn);
      },
      round = (x, z, R, c, o = {}) => M.lathe(x, z, R, o.seg || 12, c, o),
      brass = hex(0xe0a840),
      wood = hex(0x9a6844),
      steel = hex(0x98a4b4),
      navy = hex(0x34407c),
      gold = hex(0xf0c048),
      warm = [1.5, 1.15, 0.55];
    if (i.id === "lantern") {
      // paler where the board lay, and whoever was left to mind the place
      const [x, z] = at(i, P.WAS),
        y = f(x, z),
        pale = hex(0xc4d8b0);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) box(P.WAS, a * 26, b * 26, f(...spot(P.WAS, a * 26, b * 26)) - 1, 2.4, 1.7, 2.4, hex(0x3c3a78)); // prettier-ignore
      for (let k = 0; k < 90; k++) {
        const u = (((k * 37) % 50) - 25) * 0.98,
          v = (((k * 23) % 50) - 25) * 0.98,
          [a, b] = spot(P.WAS, u, v);
        M.tuft(a, b, 1 + (k % 5) * 0.12, 4, mul(pale, 0.7), { y: f(a, b), tip: pale });
      }
      round(x, z, [[2.6, y - 0.3], [2.7, y + 0.7], [1.8, y + 1.6], [1.1, y + 3.4], [0.95, y + 5.4], [1.75, y + 5.8], [0.9, y + 6.3]], hex(0xf4efff)); // prettier-ignore
      M.ball(x, y + 7.8, z, 1.65, 1.65, 1.65, hex(0xf4efff));
      M.stands.push([x, z, 2.6]);
      return;
    }
    // ---- the tower: rough and crooked at the foot, and every course a little better than the one below it. (In `box` the first size goes across, v, and the last out and in, u. Somebody is 13 to 20 high: a door is 22, as in the houses, a table 7, and what is to be read hangs before one's eyes)
    {
      const [x, z] = at(i, P.TOWER),
        y = f(x, z),
        N = 13,
        TALL = 5.4;
      for (let k = 0; k < N; k++) {
        const q = k / (N - 1),
          off = (1 - q) ** 1.6,
          a = k * 2.3,
          r = 12.2 - 3.4 * Math.min(1, q * 1.25) + off * 0.7 * Math.sin(k * 5),
          cx = x + Math.sin(a) * off * 1.9,
          cz = z + Math.cos(a) * off * 1.9,
          y0 = y - (k ? 0 : 3) + k * TALL,
          c = mix(mix(hex(0xa08a70), hex(0x807688), (k % 3) / 2), hex(0x4c5c9c), q);
        round(
          cx,
          cz,
          [
            [r + 0.4, y0],
            [r + 0.4, y0 + 0.5],
            [r, y0 + 0.9],
            [r - 0.12, y + (k + 1) * TALL],
          ],
          (_, t) => mul(c, Math.round(t * 16 + k * 0.5) % 2 ? 0.88 : 1.06),
          { flat: true, seg: 16 },
        );
        // (a gold line between those he is pleased with)
        if (k > 6) round(cx, cz, [[r + 0.2, y0 - 0.1], [r + 0.65, y0 + 0.25], [r + 0.2, y0 + 0.6]], gold, { cap: false, seg: 16, kind: 5 }); // prettier-ignore
      }
      const top = y + N * TALL;
      round(x, z, [[8.8, top], [11.4, top + 3.2], [11.4, top + 6], [9.4, top + 6], [9.4, top + 3.6], [0.3, top + 3.6]], hex(0x5c6cb0), { flat: true, seg: 16 }); // prettier-ignore
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU;
        M.box(x + Math.sin(a) * 10.4, top + 5.9, z + Math.cos(a) * 10.4, 4.6, 4.4, 2.4, hex(0x5c6cb0), 0, 0, a);
      }
      // his lamp, on an aerial that isn't quite straight
      for (let k = 0; k < 6; k++) round(x + 0.07 * k * k, z, [[0.55, top + 3 + k * 3], [0.48, top + 6.2 + k * 3]], steel, { seg: 6 }); // prettier-ignore
      M.ball(x + 1.8, top + 22.4, z, 2, 2, 2, [0.6, 1.4, 1.6], { kind: 1.5, seg: 8, rows: 6 });
      // the door, on the side of the board; windows that go round with the stair; the list beside the door
      const face = q => box(P.TOWER, ...q);
      face([-11.6, 0, y - 0.3, 12.4, 23.2, 4, hex(0x5a4030)]);
      face([-12.2, 0, y - 0.3, 10.2, 21.6, 3.6, hex(0x2c6c8c)]);
      {
        const [a, b] = spot(P.TOWER, -14.4, -3.4);
        M.ball(a, y + 9.4, b, 0.65, 0.65, 0.65, gold, { kind: 5 });
      }
      // (a board on a post on either side of it: his list, and the note)
      for (const [v, w, h] of [
        [9.6, 6, 8],
        [-9.6, 4, 5],
      ]) {
        face([-14, v, y - 0.6, 0.8, 16.6, 0.8, wood]);
        face([-14.5, v, y + 8.4, w + 0.8, h + 0.8, 0.4, hex(0xb08050)]);
        face([-14.8, v, y + 8.8, w, h, 0.2, hex(0xf6ecd0)]);
        for (let k = 0; k < h - 2; k++) face([-14.95, v + (k % 2) * 0.2, y + 9.6 + k, w * 0.66, 0.26, 0.1, hex(0x6a5a78)]); // prettier-ignore
        M.stands.push([...spot(P.TOWER, -14, v), 1.2]);
      }
      for (let k = 0; k < 5; k++) {
        const a = yaw + 2.6 + k * 1.15,
          r = 10.9 - k * 0.62;
        M.box(x + Math.sin(a) * r, y + 22 + k * 8.6, z + Math.cos(a) * r, 4, 6.2, 2, hex(0x5a4030), 0, 0, a);
        M.box(x + Math.sin(a) * (r + 0.3), y + 22.6 + k * 8.6, z + Math.cos(a) * (r + 0.3), 3, 5, 2, lit ? warm : hex(0x9adce8), lit ? 1.5 : 0, 0, a); // prettier-ignore
      }
      // the shelf outside: crowns he has had. The last one that worked is the one in the middle
      const SHELF = 17;
      for (const u of [-6.4, 6.4]) face([u, SHELF, y - 0.6, 1.2, 8.4, 1.8, wood]);
      face([0, SHELF, y + 7.8, 4.4, 0.7, 15.4, wood]);
      for (let k = -1; k < 2; k++) {
        const [a, b] = spot(P.TOWER, k * 4.8, SHELF),
          c = k ? mix(steel, hex(0x7a5a3c), k < 0 ? 0.7 : 0.35) : steel,
          y1 = y + 8.5;
        round(
          a,
          b,
          [
            [1.5, y1],
            [1.85, y1 + 1.4],
            [1.5, y1 + 1.4],
            [1.25, y1 + 0.3],
          ],
          c,
          { cap: false, seg: 12, kind: 5 },
        );
        for (let n = 0; n < (k < 0 ? 4 : 6); n++) {
          const w = (n / 6) * TAU;
          M.box(a + Math.sin(w) * 1.65, y1 + 1.3, b + Math.cos(w) * 1.65, 0.85, 1.05, 0.5, c, 5, 0, w);
        }
      }
      M.stands.push([x, z, 13], [...spot(P.TOWER, 4.4, SHELF), 3.4], [...spot(P.TOWER, -4.4, SHELF), 3.4]);
    }
    // ---- the decks: two of them on a door laid flat, a box between, and what it comes out of
    {
      const [x, z] = at(i, P.DECKS),
        y = f(x, z),
        UP = 7.2;
      for (const v of [-7.6, 7.6]) box(P.DECKS, 0, v, y - 0.4, 2.8, UP, 3.4, wood);
      box(P.DECKS, 0, 0, y + UP - 0.4, 19.5, 0.8, 7, hex(0x3c8884));
      const y1 = y + UP + 0.4;
      for (const v of [-5.8, 5.8]) {
        const [a, b] = spot(P.DECKS, 0, v);
        box(P.DECKS, 0, v, y1, 6.2, 0.8, 6, hex(0x2c3050));
        round(a, b, [[2.6, y1 + 0.8], [2.6, y1 + 1.08], [0.9, y1 + 1.1], [0.85, y1 + 1.14], [0.1, y1 + 1.16]], (k, t) => (k > 0.6 ? gold : mul(hex(0x1c1c28), Math.round(t * 12) % 6 ? 1 : 1.8)), { seg: 20 }); // prettier-ignore
        box(P.DECKS, 1.5, v + 2.4, y1 + 1.2, 0.4, 0.4, 3.2, steel, 5, 0.5);
      }
      box(P.DECKS, 0, 0, y1, 5.4, 1.2, 4.4, navy);
      for (let k = -1; k < 2; k++)
        box(P.DECKS, -0.8, k * 1.2, y1 + 1.2, 0.6, 0.5, 0.8, [gold, brass, hex(0x4ce0ff)][k + 1]);
      for (const v of [-15, 15]) {
        box(P.DECKS, 1, v, y - 0.4, 7.4, 15, 6.4, hex(0x4a3c5c));
        for (const [h, r] of [
          [4.6, 2.7],
          [11, 1.7],
        ]) {
          const [a, b] = spot(P.DECKS, -1.6, v);
          M.ball(a, y + h, b, r, r, r, hex(0x201c30), { seg: 10, rows: 6 });
        }
        M.stands.push([...spot(P.DECKS, 1, v), 4.6]);
      }
      M.stands.push([x, z, 4.4], [...spot(P.DECKS, 0, 6), 4.4], [...spot(P.DECKS, 0, -6), 4.4]);
    }
    // ---- Rivet's corner: two grounds that go over into each other without a line between them, and one rivet through both
    {
      const [x, z] = at(i, P.RIVET),
        y = f(x, z),
        A1 = hex(0xe8a87c),
        B1 = hex(0x4c9c94);
      for (let a = -5; a <= 5; a++)
        for (let b = -5; b <= 5; b++) {
          const d = Math.hypot(a, b);
          if (d > 5.3) continue;
          const k = clamp(0.5 + (b + Math.sin(a * 1.7) * 0.8) / 6),
            c = mul(mix(A1, B1, k * k * (3 - 2 * k)), 0.94 + 0.06 * ((a * 7 + b * 13) & 1));
          box(P.RIVET, a * 1.5, b * 1.5, y - 0.9, 1.42, 1.12, 1.42, c);
        }
      round(x, z, [[2.3, y + 0.1], [2.4, y + 0.7], [1.9, y + 1.3], [1.1, y + 1.65], [0.1, y + 1.75]], brass, { kind: 5, seg: 18 }); // prettier-ignore
      // the stool, with an apron over it, and what was put down beside it
      const q = [P.RIVET[0] + 4, P.RIVET[1] - 2],
        [sx, sz] = at(i, q);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + 0.4;
        M.box(sx + Math.sin(a) * 1.5, y - 0.3, sz + Math.cos(a) * 1.5, 0.6, 4.6, 0.6, wood, 0, 0, a);
      }
      round(
        sx,
        sz,
        [
          [2.5, y + 4.2],
          [2.6, y + 4.8],
          [2.3, y + 5.1],
          [0.1, y + 5.12],
        ],
        hex(0xc08850),
      );
      box(q, 0, 2.4, y + 2.4, 0.3, 2.8, 3, hex(0x3c7c84));
      box(q, 0, 0.6, y + 5.1, 3.8, 0.2, 3, hex(0x3c7c84));
      box(q, 0, 0.2, y + 5.3, 2.2, 0.1, 1.6, hex(0xfff6dc), 0, 0.3);
      box(q, 0.4, 5.6, y - 0.1, 4.4, 2.6, 2.4, hex(0xc4543c));
      box(q, 0.4, 5.6, y + 2.5, 2.2, 0.6, 0.5, steel, 5);
      // the lamp. It is lit by day as well: nobody has ever put it out
      const [lx, lz] = spot(P.RIVET, ...LAMP);
      round(
        lx,
        lz,
        [
          [1.5, y - 0.4],
          [0.8, y + 0.9],
          [0.5, y + 19.6],
        ],
        hex(0x5c4a48),
        { seg: 7 },
      );
      round(
        lx,
        lz,
        [
          [0.7, y + 19.4],
          [1.9, y + 20],
          [2, y + 20.4],
        ],
        brass,
        { seg: 8, cap: false, kind: 5 },
      );
      M.ball(lx, y + 21.8, lz, 1.7, 1.9, 1.7, [1.7, 1.25, 0.55], { kind: 1, seg: 10, rows: 7 });
      round(
        lx,
        lz,
        [
          [2.2, y + 23.3],
          [1.3, y + 24.3],
          [0.2, y + 25.2],
        ],
        brass,
        { seg: 8, kind: 5 },
      );
      // a board with a tag on it for each thing that was mended in one night
      for (const v of [-6.6, -15]) box(P.RIVET, 7.6, v, y - 0.8, 0.9, 16.4, 0.9, wood);
      box(P.RIVET, 7.3, -10.8, y + 7.6, 10, 7, 0.5, hex(0xb08050));
      for (let k = 0; k < MANY; k++)
        box(P.RIVET, 6.95, -14.8 + (k % 9), y + 8.8 + ((k / 9) | 0) * 1.9, 0.62, 1.2, 0.2, brass, 5);
      M.stands.push(
        [sx, sz, 2.4],
        [lx, lz, 1.2],
        [...spot(P.RIVET, 7.4, -8.6), 2.2],
        [...spot(P.RIVET, 7.4, -13), 2.2],
      );
    }
  };

  // ---- the nut
  const NUT = [
    "It gives. A hair. A long way under you, something very large says 'hm'.",
    "It goes a little further. All the boards on the island move up one, and settle.",
    "It won't go any further. It feels as though somebody has welded it, from the inside, at night, and told nobody.",
  ];
  const turnNut = () => {
    const S = mine(),
      m = A.st.me,
      p = places();
    m.want = Math.atan2(p.nut[0] - m.x, p.nut[1] - m.z);
    A.strike(m, "flex");
    SOUND.boom(...p.nut);
    SOUND.rattle(8);
    H.toast(NUT[Math.min(S.turned, NUT.length - 1)], "The big one");
    S.turned++;
    if (S.turned === 1) H.log("Gave the big nut on Loose End a turn. It gave a hair. So did the island.");
    H.keep();
    const b = body("wingnut");
    if (b && !b.held && b.isle === p.i && !b.inn && Math.hypot(b.x - m.x, b.z - m.z) < 700) {
      runs = { b, t: 0 };
      b.stop = !!b.act;
      H.say(b, "NO NO NO NO NO", 3);
    }
  };
  const CAUGHT = [
    "LEFT is LOOSE! Righty tighty! ...Sorry. Sorry. I learnt that one the loud way.",
    "We've talked about this. I've lost count of the pieces and I MADE the pieces.",
    "You're as bad as me. That's not a compliment. It's a bit of a compliment.",
  ];
  const running = dt => {
    const { b } = runs,
      m = A.st.me,
      d = Math.hypot(b.x - m.x, b.z - m.z);
    runs.t += dt;
    b.hold = 1;
    b.path = b.then = null;
    if (d < 16 || runs.t > 34 || d > 760 || AWAY.on) {
      TREK.forget(b);
      runs = null;
      b.want = Math.atan2(m.x - b.x, m.z - b.z);
      if (d < 40) {
        b.hold = 7;
        H.hello(b, H.fresh(CAUGHT));
      }
      return;
    }
    // (stuck behind something for a while: then they come round the nearest corner)
    if (runs.best === undefined || d < runs.best - 3) [runs.best, runs.since] = [d, runs.t];
    else if (runs.t - runs.since > 3.5) {
      for (let k = 0; k < 24; k++) {
        const a = m.yaw + Math.PI + (k % 2 ? 1 : -1) * k * 0.26,
          x = m.x + Math.sin(a) * 34,
          z = m.z + Math.cos(a) * 34;
        if (!H.free(x, z)) continue;
        Object.assign(b, { x, z });
        A.settleIn(b);
        break;
      }
      [runs.best, runs.since] = [1e9, runs.t];
    }
    const q = TREK.next(b, m.x, m.z, 9, dt);
    if (q) A.go(b, q[0] - b.x, q[1] - b.z, true, dt);
  };

  // ---- the decks
  const TUNES = [
    ["Boards Down", [0, 0, 3, 0, 5, 3, 0, -2], [12, 15, 19, 22]],
    ["Ready, With Nits", [0, -4, -4, -2, 0, -4, 3, 2], [12, 14, 15, 19]],
    ["Left Is Loose", [0, 0, -5, -5, -2, -2, 3, 1], [15, 19, 24, 22]],
    ["The Last One That Worked", [0, 7, 5, 3, 0, 7, 8, 5], [12, 19, 17, 24]],
  ];
  const needle = () => {
    mixes = { t: 0, n: 0, from: 0, tune: mixes ? mixes.tune : 0, row: 0 };
    const b = body("rook"),
      p = places();
    if (b && !b.held && b.isle === p.i && !b.inn && far([b.x, b.z]) < 160) A.strike(b, "dance");
    H.toast("The next one comes in every eight bars, and nowhere else. Listen for it, and bring it in.", TUNES[mixes.tune][0]); // prettier-ignore
  };
  const lift = () => {
    mixes = null;
    SOUND.ui("off");
  };
  const bring = () => {
    const X = mixes,
      p = places(),
      since = X.t / STEP - X.from,
      off = since - Math.round(since / PHRASE) * PHRASE, // (steps after the line, or before it)
      b = body("rook"),
      word = t => (b && far([b.x, b.z]) < 60 ? H.say(b, H.fresh(t)) : 0);
    if (since < 6) return;
    X.tune = (X.tune + 1) % TUNES.length;
    X.from = Math.round(X.t / STEP);
    const [x, z] = p.decks,
      y = B3_ISLES.h(x, z) + 19;
    if (Math.abs(off) <= 1.6) {
      X.row++;
      const S = mine();
      H.float(X.row > 1 ? "On the one! " + X.row + " in a row" : "On the one!", x, y, z);
      SOUND.chime();
      word(["On the ONE. Did you feel that? I felt that in my foundations.", "Eight bars exactly. You counted!", "Yes. YES. My lamp's gone."]); // prettier-ignore
      if (X.row > S.joins) {
        S.joins = X.row;
        if (X.row === 3) {
          H.wish("Mixed on the phrase");
          H.earn(30, A.st.me);
          H.log("Brought in three tunes in a row on the phrase, on Rook's decks.");
        }
        H.keep();
      }
      if (b) H.bond(A.st.me, b, 1);
    } else {
      X.row = 0;
      const bars = Math.max(1, Math.round(Math.abs(off) / 8));
      H.float(
        Math.abs(off) < 5 ? "So close" : bars + (bars > 1 ? " bars " : " bar ") + (off < 0 ? "early" : "late"),
        x,
        y,
        z,
      );
      word(["Ooh. Nearly. It's all right. I do it over until I don't.", "That was seven and a bit. We don't talk about seven.", "Two tunes at once! Brave. Wrong. Brave."]); // prettier-ignore
    }
    H.toast("", TUNES[X.tune][0]);
  };
  const play = dt => {
    const X = mixes;
    if (far(places().decks) > 130 || AWAY.on || INDOORS.inside) return lift();
    X.t += dt;
    const n = Math.floor(X.t / STEP);
    if (n === X.n) return;
    X.n = n;
    const k = (((n - X.from) % PHRASE) + PHRASE) % PHRASE,
      e = k % 16,
      [, low, line] = TUNES[X.tune],
      last = k >= PHRASE - 8;
    // (two bars and over again: kick, snare, a bass under them, a line over it that only comes in after half of the phrase; the last bar rolls, so that one hears the line coming)
    if (e === 0 || e === 5 || e === 10) SOUND.thump(e ? 0.8 : 1);
    if (e % 8 === 2 || (last && k % 2 === 1)) SOUND.clap(0.6);
    if (k % 2 === 1) SOUND.tap();
    if (k % 2 === 0 && !last) SOUND.tone(55 * 2 ** (low[(k >> 3) % 8] / 12), "drum", 0.55);
    if (k >= 32 && k % 4 === 0) SOUND.tone(220 * 2 ** (line[(k >> 2) % 4] / 12), "chimes", 0.28);
    if (k === 0 && n > X.from + 1) SOUND.tone(880, "chimes", 0.3);
  };

  // ---- a step, and what can be done
  const tick = dt => {
    T += dt;
    if (!places()) return;
    if (runs) (A.st.herd.includes(runs.b) && !runs.b.held) ? running(dt) : (runs = null); // prettier-ignore
    if (mixes) play(dt);
  };
  const read = k => {
    const S = mine();
    if (!S.read[k]) {
      S.read[k] = 1;
      if (k === "rivet") H.log("Read the letter Rivet left on the third stool. Away, not gone.");
      H.keep();
    }
    H.show("kept", { k });
  };
  const chapter = b => {
    const S = mine(),
      { L } = TOLD[b.name],
      most = Math.min(L.length, 1 + H.hearts(b.name)),
      n = clamp(Number.isInteger(S.told[b.name]) ? S.told[b.name] : 0, 0, L.length);
    if (n < most) {
      S.told[b.name] = n + 1;
      H.bond(A.st.me, b, 2);
      if (n + 1 === L.length) H.wish(b.name === "rook" ? "Rook's list" : "How it came loose");
      H.keep();
      H.hello(b, L[n]);
    } else if (most < L.length)
      H.hello(b, b.name === "rook" ? "There's more. It isn't ready. I'd sooner know you a bit better first, and then get it right." : "That's all you're getting for now. Come round more. Bring a spanner."); // prettier-ignore
    else H.hello(b, H.fresh(L));
  };
  const offer = o => {
    const p = places();
    if (!p) return;
    const m = A.st.me;
    if (far(p.decks) < 16) {
      if (mixes) {
        o.act = ["Bring in the next one", bring];
        o.deck = ["Lift the needle", lift];
      } else o.act = ["Play Rook's decks", needle];
    } else if (far(p.tower) < 27) {
      o.act = ["Read Rook's list", () => read("list")];
      o.fish = ["Read his note to himself", () => read("note")];
    } else if (far(p.rivet) < 14) {
      o.act = ["Read Rivet's letter", () => read("rivet")];
      o.fish = ["Count the tags", () => read("night")];
    } else if (far(p.nut) < 17 && !runs) o.act = ["Turn the big one", turnNut];
    else if (p.pawn && far(p.pawn) < 9) o.act = ["Talk to the pawn", () => H.toast("It has a note round its neck. “Moved to Loose End. The pawn is minding the square. It's doing very well. R.”", "One pawn")]; // prettier-ignore
    // (what is there says where, for whoever looks at it)
    const by = far(p.decks) < 16 ? p.decks : far(p.tower) < 27 ? p.tower : far(p.rivet) < 14 ? p.rivet : p.nut;
    for (const k of ["act", "fish", "deck"]) if (o[k] && !o[k].on) o[k].on = { x: by[0], y: B3_ISLES.h(...by), z: by[1], size: by === p.tower ? 24 : 14, spot: true }; // prettier-ignore
    // (whichever of the two is nearer comes first; the other after, if there is a button left)
    const L = Object.keys(TOLD)
      .map(n => [body(n), n])
      .filter(([b]) => b && b.act !== "sleep" && Math.hypot(b.x - m.x, b.z - m.z) < 13)
      .sort((p, q) => Math.hypot(p[0].x - m.x, p[0].z - m.z) - Math.hypot(q[0].x - m.x, q[0].z - m.z));
    for (const [b, n] of L) {
      const q = Object.assign([TOLD[n].word, () => chapter(b)], { on: b });
      if (!o.fish) o.fish = q;
      else if (!o.deck) o.deck = q;
    }
  };
  const scene = (s, out) => {
    const p = places();
    if (!p || AWAY.on || far([p.i.x, p.i.z]) > 520) return;
    const over = (q, up) => [q[0], B3_ISLES.h(...q) + up, q[1]],
      i = p.i,
      lamp = at(i, [PLAN.loose.RIVET[0] + LAMP[0], PLAN.loose.RIVET[1] + LAMP[1]]);
    out.lamp([lamp[0], B3_ISLES.h(...lamp) + 21, lamp[1]], 62, [1.4, 0.95, 0.45], 1.1);
    // (two short, and then a while of thinking)
    const w = T % 5.2,
      blink = w < 0.18 || (w > 0.36 && w < 0.54) ? 1.8 : 0.25;
    out.lamp([p.tower[0], B3_ISLES.h(...p.tower) + 92, p.tower[1]], 90, [0.4, 1.1, 1.4], blink);
    if (!mixes) return;
    // how far the phrase has got: from blue to gold, and quicker toward its end
    const k = ((mixes.t / STEP - mixes.from) % PHRASE) / PHRASE,
      c = mix([0.3, 0.6, 1.6], [1.7, 1.1, 0.3], k * k);
    out.lamp(over(p.decks, 20), 70, c, 0.7 + 0.8 * Math.max(0, Math.cos((mixes.t / BEAT) * TAU)) * (0.4 + k));
  };

  // ---- what there is to read
  const page = (p, q) => {
    const el = H.el,
      k = q && q.k,
      card = (small, title, L, by, dark) => {
        const c = el("div", "memory kept" + (dark ? " night" : ""), el("small", "", small), el("h3", "", title));
        for (const t of L) c.append(typeof t === "string" ? el("p", "", t) : t);
        if (by) c.append(el("small", "", by));
        p.append(c);
      };
    if (k === "rivet") card("On the third stool", "For whoever finds it", LETTER, "Rivet");
    else if (k === "night")
      card("Twenty-seven brass tags", "The long night", [
        "One for each thing Wingnut mended between midnight and seven in the evening, without once sitting down.",
        "Underneath, in very neat writing: “Counted by Rivet. Solid work. You'd make a good builder.”",
      ], "", true); // prettier-ignore
    else if (k === "note") {
      const [what, look] = NOTES[Math.abs(MORE.today()) % NOTES.length];
      card("Tied to the door. It's for himself", "Good morning, me", [
        "Changed: " + what,
        "Look at: " + look,
        "If it doesn't hold: the last one that worked is on the shelf, in the middle.",
      ], "Me, yesterday", true); // prettier-ignore
    } else {
      const C = (H.S.chess && typeof H.S.chess === "object" && H.S.chess) || {},
        n = v => (Number.isFinite(v) && v > 0 ? v : 0),
        list = el("ul", "ticks");
      for (const [is, t] of LIST) list.append(el("li", ["", "done", "gone"][is], t));
      const won = n(C.won);
      card("By the door", "To do: me", [
        list,
        won
          ? "Games of chess you've won against me: " + won + ". I've played " + (won > 1 ? "every one of them" : "it") + " again from your side."
          : "You haven't beaten me at chess yet. I'd like you to. It's how I get better.",
      ], "Rook"); // prettier-ignore
    }
    const b = el("button", "go", "Put it back");
    b.onclick = () => H.shut();
    p.append(el("div", "row", b));
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      mixes = runs = here = null;
    },
    build,
    // (nor between the stones in Rivet's corner)
    paved: (x, z) => !!here && Math.hypot(x - here.rivet[0], z - here.rivet[1]) < 9,
    tick,
    offer,
    scene,
    page,
    needle,
    bring,
    get on() {
      return mixes;
    },
  };
})();
