// The card table on Hearth Isle, as a thing: felt, stools, cards that are dealt and turned, shells that are pushed across, whoever plays sitting round it, and a camera that goes where something happens. The rules and the purse are cards.js; it says how things stand (CARDS.view), and this plays out, one thing after another, how they came to stand that way. There is no page: what can be done is done by touching the thing itself, and each has a word on it. Author: wingnut.
"use strict";
const CARDTABLE = (() => {
  const TAU = Math.PI * 2,
    { add, sub, mul, mix, len, norm } = b3,
    HX = b3.hex,
    R = 7.6, // the table's, and how far out the stools are, how high the felt is
    OUT = 10.9,
    TOP = 5.2,
    CW = 1.62,
    CH = 2.3,
    // where they sit, from my own seat round; whoever deals is opposite
    ROUND = [0, -1.3, 1.3, 2.25],
    BET = 2.75, // (the circle for what is staked, how far out the cards lie, and the Duke's bowl)
    HAND = 5.2,
    BOWL = 6.3,
    DEAL = Math.PI,
    // where the pack stands, beside his cards, and beyond it the turned ones: on the side where nobody sits next to him
    PACK = [DEAL + 0.62, 5.6],
    SPENT = [DEAL + 1.12, 5.975],
    WIDTH = 1.3; // (how far the first of his cards may lie from the middle of them, or they would run into the pack)
  let H = null,
    A = null,
    C = null, // the middle of the felt
    T = 0,
    dt = 0,
    X = null, // what there is while I sit here
    base = null;
  const rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => t * t * (3 - 2 * t),
    out = t => 1 - (1 - t) ** 3;

  // ---- what a card looks like: dots, 52 across and 74 down
  const PIP = {
      "♥": ".##...##.|####.####|#########|#########|#########|.#######.|..#####..|...###...|....#....",
      "♦": "....#....|...###...|..#####..|.#######.|#########|.#######.|..#####..|...###...|....#....",
      "♠": "....#....|...###...|..#####..|.#######.|#########|#########|###.#.###|....#....|..#####..",
      "♣": "...###...|..#####..|..#####..|.#.###.#.|#########|#########|.#..#..#.|....#....|..#####..",
    },
    FONT = {
      A: ".###.|#...#|#...#|#####|#...#|#...#|#...#",
      2: ".###.|#...#|....#|...#.|..#..|.#...|#####",
      3: "####.|....#|....#|.###.|....#|....#|####.",
      4: "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.",
      5: "#####|#....|####.|....#|....#|#...#|.###.",
      6: ".###.|#....|#....|####.|#...#|#...#|.###.",
      7: "#####|....#|...#.|..#..|..#..|..#..|..#..",
      8: ".###.|#...#|#...#|.###.|#...#|#...#|.###.",
      9: ".###.|#...#|#...#|.####|....#|....#|.###.",
      10: "#..###.|#.#...#|#.#...#|#.#...#|#.#...#|#.#...#|#..###.",
      J: "..###|...#.|...#.|...#.|...#.|#..#.|.##..",
      Q: ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#",
      K: "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#",
    },
    // who is on the court cards
    COURT = {
      "K♠": "duke",
      "K♥": "vroku",
      "K♦": "rince",
      ...Object.fromEntries(Object.entries(RESIDENTS.each("court")).map(([id, c]) => [c, id])),
      "Q♥": "fox",
      "Q♦": "owl",
      "Q♣": "stag",
      "J♠": "bobobson",
      "J♥": "raccoon",
      "J♦": "wingnut",
      "J♣": "bear",
    },
    W = 52,
    HT = 74,
    PAPER = "#fbf6ea",
    RED = "#c8322e",
    BLACK = "#2a2632",
    FACE = new Map(),
    PIC = new Map();
  const dots = c => {
    const G = Array.from({ length: HT }, () => Array(W).fill(PAPER)),
      put = (art, x, y, k, col, turn) =>
        art.split("|").forEach((r, j) =>
          [...r].forEach((q, i) => {
            if (q !== "#") return;
            for (let b = 0; b < k; b++)
              for (let a = 0; a < k; a++) {
                const u = x + i * k + a,
                  v = y + j * k + b;
                if (turn) G[HT - 1 - v][W - 1 - u] = col;
                else if (G[v]) G[v][u] = col;
              }
          }),
        );
    if (c === "?") {
      for (let y = 0; y < HT; y++)
        for (let x = 0; x < W; x++) {
          const e = Math.min(x, y, W - 1 - x, HT - 1 - y),
            d = (Math.abs(((x + y) % 12) - 6) < 1.2 || Math.abs(((x - y + 144) % 12) - 6) < 1.2) && e > 5;
          G[y][x] = e < 3 ? PAPER : e < 5 ? "#1f5f58" : d ? "#e8c068" : "#2f8276";
        }
      // (a shell in the middle of it)
      const s =
        "....###....|..#######..|.##.#.#.##.|##.#.#.#.##|#..#.#.#..#|##.#.#.#.##|.#.#.#.#.#.|..#######..|...#####...";
      for (let y = 26; y < 48; y++)
        for (let x = 13; x < 39; x++) if (((x - 25.5) / 13) ** 2 + ((y - 36.5) / 11) ** 2 < 1) G[y][x] = "#1f5f58";
      put(s, 15, 28, 2, "#fbeccb");
      return G;
    }
    const r = c.slice(0, -1),
      s = c.slice(-1),
      col = /[♥♦]/.test(s) ? RED : BLACK;
    for (const t of [0, 1]) {
      put(FONT[r], r === "10" ? 3 : 4, 4, 2, col, t);
      put(PIP[s], 5, 21, 1, col, t);
    }
    const who = COURT[r + s],
      P = who && PIC.get(who);
    if (who) {
      for (let y = 12; y < 62; y++) for (let x = 16; x < 36 + 0; x++) if (x < 0) G[y][x] = PAPER;
      for (let y = 14; y < 60; y++)
        for (let x = 15; x < 38; x++) {
          const e = Math.min(x - 15, 37 - x, y - 14, 59 - y);
          G[y][x] = e < 1 ? "#c89838" : r === "K" ? "#f6dfa0" : r === "Q" ? "#f0cfd2" : "#cfe4ea";
        }
      if (P) {
        for (let y = 0; y < 44; y++) for (let x = 0; x < 21; x++) if (P[y][x]) G[15 + y][16 + x] = P[y][x];
      } else put(FONT[r], 19, 26, 3, col);
    } else if (r === "A") put(PIP[s], 13, 24, 3, col);
    else {
      // as many as it says
      const n = +r,
        X3 = [17, 22, 27],
        L = {
          2: [
            [1, 0],
            [1, 6],
          ],
          3: [
            [1, 0],
            [1, 3],
            [1, 6],
          ],
          4: [
            [0, 0],
            [2, 0],
            [0, 6],
            [2, 6],
          ],
          5: [
            [0, 0],
            [2, 0],
            [1, 3],
            [0, 6],
            [2, 6],
          ],
          6: [
            [0, 0],
            [2, 0],
            [0, 3],
            [2, 3],
            [0, 6],
            [2, 6],
          ],
          7: [
            [0, 0],
            [2, 0],
            [1, 1.5],
            [0, 3],
            [2, 3],
            [0, 6],
            [2, 6],
          ],
          8: [
            [0, 0],
            [2, 0],
            [1, 1.5],
            [0, 3],
            [2, 3],
            [1, 4.5],
            [0, 6],
            [2, 6],
          ],
          9: [
            [0, 0],
            [2, 0],
            [0, 2],
            [2, 2],
            [1, 3],
            [0, 4],
            [2, 4],
            [0, 6],
            [2, 6],
          ],
          10: [
            [0, 0],
            [2, 0],
            [1, 1],
            [0, 2],
            [2, 2],
            [0, 4],
            [2, 4],
            [1, 5],
            [0, 6],
            [2, 6],
          ],
        }[n];
      for (const [i, j] of L) put(PIP[s], Math.round(X3[i] + (i - 1) * 3.4), Math.round(8 + j * 8.2), 1, col, 0);
    }
    return G;
  };
  // the look of somebody for a court card: their icon, 21 dots by 44 from the middle of it
  const sitter = who => {
    if (PIC.has(who)) return;
    PIC.set(who, null);
    const i = new Image();
    i.onload = () => {
      const c = document.createElement("canvas"),
        x = c.getContext("2d", { willReadFrequently: true });
      c.width = 21;
      c.height = 44;
      const k = i.width;
      // (tall and narrow: what is there, from its head down, as large as fits)
      x.imageSmoothingEnabled = false;
      const t = document.createElement("canvas"),
        y = t.getContext("2d", { willReadFrequently: true });
      t.width = t.height = k;
      y.drawImage(i, 0, 0);
      const d = y.getImageData(0, 0, k, k).data;
      let lo = k,
        hi = 0,
        a = k,
        b = 0;
      for (let v = 0; v < k; v++)
        for (let u = 0; u < k; u++)
          if (d[(v * k + u) * 4 + 3] > 99)
            ((lo = Math.min(lo, v)), (hi = Math.max(hi, v)), (a = Math.min(a, u)), (b = Math.max(b, u)));
      const h = hi - lo + 1,
        w = Math.min(b - a + 1, (h * 21) / 44),
        z = w / (21 / 44);
      x.drawImage(t, (a + b + 1 - w) / 2, lo, w, z, 0, Math.round(44 - (44 * h) / z), 21, 44);
      const e = x.getImageData(0, 0, 21, 44).data;
      PIC.set(
        who,
        Array.from({ length: 44 }, (_, v) =>
          Array.from({ length: 21 }, (_, u) => {
            const q = (v * 21 + u) * 4;
            return e[q + 3] > 99 ? "#" + [0, 1, 2].map(n => e[q + n].toString(16).padStart(2, "0")).join("") : 0;
          }),
        ),
      );
      for (const [c, n] of Object.entries(COURT))
        if (n === who && FACE.has(c)) (A.R.drop(FACE.get(c).m), FACE.delete(c));
    };
    i.src = H.icon(who, 88);
  };
  const COL = new Map(),
    col = h => {
      let c = COL.get(h);
      if (!c) COL.set(h, (c = HX(parseInt(h.slice(1), 16))));
      return c;
    };
  const mesh = (M, sky) => ({
    m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)),
    sky: sky || 0,
  });
  // a card lies on its back with its face up, a little bent. Its top is away from whoever reads it (-z)
  const face = c => {
    let f = FACE.get(c);
    if (f) return f;
    if (COURT[c]) sitter(COURT[c]);
    const M = new B3Mesh(),
      bow = z => 0.05 * (1 - (z / (CH / 2)) ** 2),
      lay = (G, up) => {
        for (let y = 0; y < HT; y++)
          for (let x = 0; x < W;) {
            let e = x + 1;
            while (e < W && G[y][e] === G[y][x]) e++;
            // (round corners)
            const cut = [5, 3, 2, 1, 1][Math.min(y, HT - 1 - y)] || 0,
              a = Math.max(x, cut),
              b = Math.min(e, W - cut);
            if (b > a) {
              const u = v => (v / W - 0.5) * CW * (up ? 1 : -1),
                z0 = (y / HT - 0.5) * CH,
                z1 = ((y + 1) / HT - 0.5) * CH,
                h = up ? 0.016 : -0.016,
                P = [
                  [u(a), bow(z1) + h, z1],
                  [u(b), bow(z1) + h, z1],
                  [u(b), bow(z0) + h, z0],
                  [u(a), bow(z0) + h, z0],
                ];
              M.quad(...P, col(G[y][x]), 0, -1, [0, up ? 1 : -1, 0]);
            }
            x = e;
          }
      };
    lay(dots(c), true);
    lay(dots("?"), false);
    f = mesh(M);
    FACE.set(c, f);
    return f;
  };

  // ---- shells, of a few colours
  const SHELL = [],
    TINT = ["#ff8f6c", "#ffc84c", "#ff7ea6", "#6fb8f0", "#fff0d8"];
  const shellOf = i => {
    i %= TINT.length;
    if (SHELL[i]) return SHELL[i];
    const M = new B3Mesh(),
      c = col(TINT[i]),
      n = 14,
      m = 4,
      P = (a, b) => {
        const t = -1.3 + (2.6 * a) / n,
          r = 0.05 + (0.46 * b) / m;
        return [
          Math.sin(t) * r,
          0.03 + 0.2 * Math.sin(Math.PI * (0.12 + (0.84 * b) / m)) * (a % 2 ? 1.12 : 0.92),
          -Math.cos(t) * r + 0.22,
        ];
      };
    for (let a = 0; a < n; a++)
      for (let b = 0; b < m; b++)
        M.quad(
          P(a, b),
          P(a + 1, b),
          P(a + 1, b + 1),
          P(a, b + 1),
          mul(c, (a % 2 ? 1 : 0.84) * (b > 2 ? 0.93 : 1)),
          0,
          -1,
          [Math.sin(-1.3 + (2.6 * a) / n) * 0.35, 0.9, 0.1],
        );
    return (SHELL[i] = mesh(M));
  };

  // what is printed on the felt: letters three dots by five, a number for each row, along an arc round (cx, cz) from the middle
  const LETTER = Object.fromEntries(
    "A25755 B65656 C34443 D65556 E74647 J11152 K55655 L44447 N65555 O25552 P65644 R65655 S34216 T72222 Y55222"
      .split(" ")
      .map(q => [q[0], [...q.slice(1)].map(Number)]),
  );
  LETTER[1] = [2, 6, 2, 2, 7];
  LETTER[2] = [7, 1, 7, 4, 7];
  LETTER[3] = [7, 1, 7, 1, 7];
  LETTER[7] = [7, 1, 2, 2, 2];
  const print = (M, text, cx, cz, r, d, c) => {
    const w = text.length * 4 - 1;
    [...text].forEach((q, i) =>
      (LETTER[q] || []).forEach((row, y) => {
        for (let b = 0; b < 3; b++) {
          if (!((row >> (2 - b)) & 1)) continue;
          const u = ((i * 4 + b - w / 2) * d) / r,
            v = r + (4 - y) * d,
            P = (a, e) => [C[0] + cx + Math.sin(a) * e, C[1] + 0.012, C[2] + cz - Math.cos(a) * e],
            k = d / r;
          M.quad(P(u, v), P(u + k, v), P(u + k, v + d), P(u, v + d), c, 0, -1, [0, 1, 0]);
        }
      }),
    );
  };

  // ---- the table and its stools, that stand there whoever plays
  const build = () => {
    const M = new B3Mesh(),
      wood = HX(0x9a6436),
      dark = HX(0x74462a),
      [x, y, z] = C,
      g = y - TOP;
    M.seed = b3.rnd(3);
    const L = (R0, c, o) =>
      M.lathe(
        x,
        z,
        R0.map(([r, h]) => [r, g + h]),
        48,
        c,
        Object.assign({ num: -1 }, o),
      );
    L(
      [
        [3.6, 0],
        [3.8, 0.3],
        [2.6, 0.8],
        [1.3, 1.5],
        [1.1, 3.4],
        [2.4, 4.4],
      ],
      dark,
    );
    L(
      [
        [2.4, 4.3],
        [R - 0.2, 4.55],
        [R + 0.35, 4.75],
        [R + 0.45, 5.15],
        [R + 0.25, 5.42],
        [R - 0.25, 5.42],
        [R - 0.4, 5.18],
      ],
      (j, k) => mul(wood, 0.94 + 0.1 * (Math.floor(k * 16) % 2)),
      { cap: false },
    );
    // felt, with a ring sewn in it and a place for each
    const felt = HX(0x2a7c5c),
      edge = HX(0x1f6450),
      ring = HX(0xe8cf8a);
    for (let j = 0; j < 14; j++)
      for (let i = 0; i < 64; i++) {
        const P = (a, b) => [
            x + (Math.cos((a / 64) * TAU) * (R - 0.35) * b) / 14,
            y,
            z - (Math.sin((a / 64) * TAU) * (R - 0.35) * b) / 14,
          ],
          c = mul(j > 11 ? edge : felt, 0.95 + 0.07 * (((i * 7 + j * 13) % 5) / 4));
        M.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), c, 0, -1, [0, 1, 0]);
      }
    const round = (cx, cz, r, w, c, n = 72) => {
      const P = (a, r) => [x + cx + Math.cos((a / n) * TAU) * r, y + 0.012, z + cz - Math.sin((a / n) * TAU) * r];
      for (let i = 0; i < n; i++) M.quad(P(i, r), P(i, r + w), P(i + 1, r + w), P(i + 1, r), c, 0, -1, [0, 1, 0]);
    };
    round(0, 0, R - 1.05, 0.07, ring, 96);
    print(M, "BLACKJACK PAYS 3 TO 2", 0, 7.4, 9.0, 0.098, ring);
    print(M, "DEALER STANDS ON 17", 0, 7.4, 8.35, 0.062, mul(ring, 0.86));
    for (const a of ROUND.slice(0, 3)) {
      const u = Math.sin(a) * BET,
        v = Math.cos(a) * BET;
      round(u, v, 1.22, 0.1, ring, 48);
      round(u, v, 1.06, 0.04, ring, 48);
    }
    // studs in the rail
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) / 24) * TAU;
      M.box(
        x + Math.sin(a) * (R + 0.08),
        g + 5.42,
        z + Math.cos(a) * (R + 0.08),
        0.24,
        0.1,
        0.24,
        HX(0xf0c860),
        0,
        -1,
        0,
      );
    }
    // where the pack stands, and the turned ones go
    const box = (a, r, w, h, d, c) => M.box(x + Math.sin(a) * r, y, z + Math.cos(a) * r, w, h, d, c, 0, -1, 0);
    box(...PACK, 2.1, 0.12, 2.8, dark);
    box(...SPENT, 2.1, 0.12, 2.8, dark);
    // the bowl of what he has to lose
    M.lathe(
      x + Math.sin(DEAL) * BOWL,
      z + Math.cos(DEAL) * BOWL,
      [
        [0.7, y + 0.02],
        [0.75, y + 0.12],
        [0.62, y + 0.2],
        [1.15, y + 0.5],
        [1.36, y + 0.86],
        [1.26, y + 0.9],
        [1.0, y + 0.52],
        [0.1, y + 0.34],
      ],
      28,
      (j, k) => (j > 0.55 && j < 0.75 ? HX(0xf0c860) : HX(0x3c5c9c)),
      { num: -1, cap: false },
    );
    return mesh(M);
  };
  const stool = (() => {
    let m = null;
    return () => {
      if (m) return m;
      const M = new B3Mesh();
      M.seed = b3.rnd(4);
      M.lathe(
        0,
        0,
        [
          [1.7, 0],
          [1.5, 0.3],
          [0.8, 0.5],
          [0.7, 0.82],
          [1.5, 0.9],
          [2.0, 0.95],
          [2.05, 1.0],
          [0.1, 1.02],
        ],
        22,
        (j, k) => (j > 0.8 ? HX(0xb04a3c) : HX(0x9a6436)),
        { num: -1 },
      );
      return (m = mesh(M));
    };
  })();

  // ---- places
  const dir = a => [Math.sin(a), 0, Math.cos(a)],
    at = (a, r, y = 0, side = 0) => [
      C[0] + Math.sin(a) * r + Math.cos(a) * side,
      C[1] + y,
      C[2] + Math.cos(a) * r - Math.sin(a) * side,
    ],
    DECK = () => at(...PACK, 0.12),
    GONE = () => at(...SPENT, 0.12);
  // the i-th of n cards in front of somebody
  const spot = (s, i, n) => {
    const step = s.deals
        ? Math.min(1.85, (2 * WIDTH) / Math.max(1, n - 1))
        : s.off
          ? Math.min(0.85, 2.1 / Math.max(1, n - 1))
          : Math.min(1.12, 3 / Math.max(1, n - 1)),
      o = (i - (n - 1) / 2) * step,
      p = at(s.a, s.deals ? 3.9 : HAND, 0.05 + i * 0.035, o * (s.deals ? -1 : 1) + (s.off || 0));
    return { p, yaw: s.deals ? 0 : s.a - o * 0.05, face: 0 };
  };
  // shells in a heap: four, three behind them, three on top, and the next ten on those
  const heap = (s, n, r) =>
    Array.from({ length: n }, (_, i) => {
      const k = i % 10,
        up = Math.floor(i / 10) * 0.36,
        o = (s.off || 0) * 0.62;
      return k < 4
        ? at(s.a, r, 0.02 + up, (k - 1.5) * 0.6 + o)
        : k < 7
          ? at(s.a, r + 0.5, 0.02 + up, (k - 5) * 0.6 + o)
          : at(s.a, r + 0.25, 0.2 + up, (k - 8) * 0.58 + o);
    });
  // the i-th shell in the bowl: rings of them, each smaller and higher than the last
  const inBowl = i => {
    let r = 0,
      n = i;
    const S = [9, 6, 3, 1, 8, 5, 2];
    while (r < S.length - 1 && n >= S[r]) n -= S[r++];
    const a = (n / S[r]) * TAU + r,
      d = [0.95, 0.6, 0.32, 0, 0.85, 0.5, 0.2][r];
    return at(DEAL, BOWL + Math.cos(a) * d, 0.5 + r * 0.17, Math.sin(a) * d);
  };
  const FULL = 26;

  // ---- who sits there: a body of its own for as long as the table is seen, so that it is all one whose body it is besides
  const body = (name, a) => {
    const b = A.being(A.kindOf(name) ? name : "bear", 0, 0),
      p = at(a, OUT, -TOP);
    b.name = b.K === A.kindOf(name) ? name : "bear";
    b.live = {};
    b.act = b.K.legs === false ? "" : "table";
    b.actK = 1;
    b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, bare: 1 };
    b.want2 = {};
    b.home = p;
    b.a = a;
    b.hop = 1;
    [b.x, b.y, b.z] = p;
    b.yaw = b.want = a + Math.PI;
    return b;
  };
  const mood = (s, k, v, secs = 1) => {
    if (s && s.b) s.b.want2[k] = [v, T + secs];
  };
  const seatOf = id => X.seats.find(s => s.id === id),
    // what somebody has before them: one hand, or two of them side by side (the second is s.twin); and each beside what CARDS says of it
    both = s => (s.twin ? [s, s.twin] : [s]),
    pairs = V =>
      V.seats.flatMap(q => {
        const s = seatOf(q.id);
        return s.twin && q.two
          ? [
              [s, q],
              [s.twin, q.two],
            ]
          : [[s, q]];
      });
  // shells thrown up, that come down again
  const burst = (p, n, v = 7, wide = 3) => {
    for (let i = 0; i < n; i++)
      X.fx.push({ p: p.slice(), v: [rnd(-wide, wide), rnd(v * 0.6, v * 1.3), rnd(-wide, wide)], t: 0, l: rnd(0.9, 1.6), k: i, w: rnd(3, 9) }); // prettier-ignore
  };

  // ---- the camera. Every shot is where from, where to, how wide. It is one person's look at a table: always from over my own chair, above everybody's heads, and it doesn't turn away from my own cards. (It used to go round behind people and back for each card, in straight lines, and so through their heads.) Only for what I win does it cut to the other side, to my own face, and it cuts back
  const shot = (eye, to, o = {}) => {
    const cut = o.cut || !X.cam || !!(X.want && X.want.me) !== !!o.me;
    X.want = { eye, to, fov: o.fov || 0.62, pace: o.pace || 2.6, at: o.at || len(sub(to, eye)), me: !!o.me };
    if (cut) {
      X.cam = { eye: eye.slice(), to: to.slice(), fov: X.want.fov, at: X.want.at };
      X.go = null;
    }
  };
  // The table from my chair, all of it: my cards, everybody's, the dealer. Whatever happens it only leans that way, so that my own hand never leaves the picture. Held upright it looks from higher up, and the table fills the width
  const seen = () =>
      A.cv.width < A.cv.height
        ? { eye: at(0, 13.6, 16.8), to: at(DEAL, 1.6, 0.6), fov: 0.75 }
        : { eye: at(0, 14.8, 12.2), to: at(DEAL, 1.9, 2.0), fov: 0.95 },
    lean = (p, k, near, o) => {
      const b = seen(),
        d = mul(sub(p, b.to), k);
      shot(
        add(b.eye, mul(d, 0.6)),
        add(b.to, d),
        Object.assign({ fov: b.fov * (A.cv.width < A.cv.height ? near : 0.45 + 0.55 * near) }, o),
      );
    };
  const SHOTS = {
    wide: o => lean(at(0, 0), 0, 1, Object.assign({ pace: 2.2 }, o)),
    mine: o => lean(at(0, 4), 0.2, 0.95, Object.assign({ pace: 2.4 }, o)),
    low: o => lean(at(DEAL, 2), 0.2, 0.96, Object.assign({ pace: 2 }, o)),
    turn: (s, o) => lean(at(s.a, 6), 0.16, 0.97, Object.assign({ pace: 1.8 }, o)),
    card: o => lean(at(0, 5), 0.36, 0.86, Object.assign({ pace: 2.6 }, o)),
    // (it is close, and one holds one's breath)
    close: o => lean(at(0, 5), 0.55, 0.7, Object.assign({ pace: 1.5 }, o)),
    hole: o => lean(at(DEAL, 4), 0.34, 0.86, Object.assign({ pace: 2 }, o)),
    tight: o => lean(at(DEAL, 4), 0.5, 0.74, Object.assign({ pace: 1.4 }, o)),
    // my own face, over what I have won
    won: s => shot(at(s.a + 2.75, 3.4, 4.4), add(s.b.home, [0, s.b.size * 0.52, 0]), { me: true, pace: 0.9, fov: 0.7 }),
  };
  // Towards the shot that is wanted, round the table and not across it, without a jolt: how fast it goes is carried from one shot to the next
  const glide = d => {
    const c = X.cam,
      w = X.want,
      pol = p => [Math.atan2(p[0] - C[0], p[2] - C[2]), Math.hypot(p[0] - C[0], p[2] - C[2]), p[1] - C[1]],
      a = pol(c.eye),
      b = pol(w.eye),
      now = [...a, ...c.to, c.fov, c.at],
      end = [a[0] + A.turn(b[0] - a[0]), b[1], b[2], ...w.to, w.fov, w.at],
      v = X.go || (X.go = now.map(() => 0)),
      k = w.pace * 1.25,
      q = Math.exp(-k * d);
    for (let i = 0; i < now.length; i++) {
      const x = now[i] - end[i],
        g = (v[i] + k * x) * d;
      v[i] = (v[i] - k * g) * q;
      now[i] = end[i] + (x + g) * q;
    }
    c.eye = at(now[0], now[1], now[2]);
    c.to = now.slice(3, 6);
    c.fov = now[6];
    c.at = now[7];
  };

  // ---- one thing after another
  function* wait(s) {
    while (s > 0) {
      s -= dt;
      yield;
    }
  }
  function* over(s, f) {
    for (let t = 0; t < s; t += dt) {
      f(t / s);
      yield;
    }
    f(1);
  }
  // several at once
  function* all(L) {
    let G = L.slice();
    while (G.length) {
      G = G.filter(g => !g.next().done);
      if (G.length) yield;
    }
  }
  function* after(s, g) {
    yield* wait(s);
    yield* g;
  }
  const say = (s, t) => t && s && s.b && H.speak(s.b, t),
    // (one of the friends who live here has something to say about it, now and then)
    talk = (s, k, p = 0.7) => s.npc && Math.random() < p && say(s, H.pick(H.words.cards.table[k]));
  // a card from where it is to where it should be: up, over, turning, and down with a slap
  function* fly(c, to, { secs = 0.34, high = 1.6, spin = 0, turn = 0 } = {}) {
    const p = c.p.slice(),
      yaw = c.yaw,
      f = c.over;
    yield* over(secs, t => {
      const e = out(t);
      c.p = add(mix(p, to.p, e), [0, Math.sin(Math.PI * Math.min(1, t * 1.05)) * high * (1 - t * 0.35), 0]);
      c.yaw = yaw + (to.yaw + spin * TAU - yaw) * e;
      c.over = f + (to.face - f) * ease(clamp((t - turn) / (1 - turn)));
      c.tip = -0.35 * Math.sin(t * Math.PI);
    });
    c.p = to.p;
    c.yaw = to.yaw;
    c.over = to.face;
    c.tip = 0;
    SOUND.card();
  }
  function* tidy(s, n = s.cards.length) {
    yield* all(
      s.cards.map((c, i) => {
        const to = spot(s, i, n),
          p = c.p,
          y = c.yaw;
        return over(0.18, t => {
          c.p = mix(p, to.p, ease(t));
          c.yaw = y + (to.yaw - y) * ease(t);
        });
      }),
    );
  }
  function* dealt(s, c, o = {}) {
    const n = s.cards.length + 1,
      card = { c, p: add(DECK(), [0, 0.5, 0]), yaw: 0, over: Math.PI, tip: 0, air: true }; // (air: nobody counts it before it lies there)
    mood(X.dealer, "reach", 1, 0.22);
    if (X.dealer.b) X.dealer.b.ways.look = clamp(-Math.sin(s.a) * 0.4, -0.4, 0.4);
    s.cards.push(card);
    if (n > 2)
      yield* all([
        tidy({ ...s, cards: s.cards.slice(0, -1) }, n),
        fly(card, { ...spot(s, n - 1, n), face: c === "?" ? Math.PI : 0 }, o),
      ]);
    else yield* fly(card, { ...spot(s, n - 1, Math.max(2, n)), face: c === "?" ? Math.PI : 0 }, o);
    card.air = false;
  }
  // shells across the felt
  function* slide(L, to, secs = 0.5) {
    yield* all(
      L.map((q, i) =>
        after(
          i * 0.03,
          (function* () {
            const p = q.p;
            yield* over(secs, t => {
              q.p = add(mix(p, to[i % to.length], ease(t)), [0, Math.sin(t * Math.PI) * 0.5, 0]);
              q.yaw += dt * 6 * (1 - t);
            });
          })(),
        ),
      ),
    );
    SOUND.rattle(L.length);
  }
  const shells = (n, p) =>
    Array.from({ length: n }, (_, i) => ({ p: p(i), yaw: rnd(0, TAU), k: Math.floor(rnd(0, 5)) }));
  const total = s => {
    const q = CARDS.count(s.cards.filter(c => c.c !== "?" && !c.air).map(c => c.c));
    return q.n ? (q.soft && q.n < 21 ? "soft " : "") + q.n : "";
  };

  // what comes next, for it to look as V says. Null: it does
  const step = V => {
    const D = X;
    // who is here
    for (const s of D.seats.slice()) if (!V.seats.some(q => q.id === s.id && q.as === s.as)) return leaves(s);
    for (const q of V.seats) if (!seatOf(q.id)) return joins(q);
    const who = H.has(V.by) ? V.by : "duke";
    if (!D.dealer.b || D.dealer.b.name !== who) return deals(who);
    // a new round: last one's cards away
    const had = D.dealer.cards.length || D.seats.some(s => s.cards.length || s.twin);
    if (had && (V.round !== D.round || V.phase === "bets" || (D.paid && V.phase === "done"))) return clears(V);
    if (D.swept === V.round && V.phase === "done") return null;
    if (V.round === D.round) for (const q of V.seats) if (q.two && !seatOf(q.id).twin) return splits(seatOf(q.id), q);
    for (const [s, q] of pairs(V)) if (q.bet > s.bet) return bets(s, q);
    if (V.phase !== "bets" && V.round !== D.round) return opens(V);
    for (const [s, q] of pairs(V)) if (q.hand.length > s.cards.length) return draws(s, q);
    if (D.dealer.cards[1] && D.dealer.cards[1].c === "?" && V.dealer[1] && V.dealer[1] !== "?") return turns(V);
    if (V.dealer.length > D.dealer.cards.length) return more(V);
    if (V.phase === "done" && !D.paid) return pays(V);
    for (const [s, q] of pairs(V)) s.state = q.state;
    return null;
  };
  function* joins(q) {
    const a = q.id === CARDS.me() ? 0 : ROUND.slice(1).find(a => !X.seats.some(s => s.a === a)),
      s = {
        id: q.id,
        name: q.name,
        as: q.as,
        npc: q.npc,
        a: a === undefined ? 2.8 : a,
        cards: [],
        bet: 0,
        shells: [],
        state: q.state,
        b: null,
      };
    s.b = body(q.as, s.a);
    X.seats.push(s);
    s.b.hop = 0;
    SOUND.plop(C[0], C[2], 0.3);
    X.bg.push(over(0.5, t => (s.b.hop = t)));
    yield* wait(0.22);
  }
  function* leaves(s) {
    X.seats.splice(X.seats.indexOf(s), 1);
    X.gone += both(s).flatMap(h => h.cards).length;
    yield* wait(0.1);
  }
  function* deals(who) {
    X.dealer.b = body(who, DEAL);
    X.dealer.b.hop = 0;
    X.bg.push(over(0.5, t => (X.dealer.b.hop = t)));
    yield* wait(0.25);
    say(X.dealer, CARDS.line);
  }
  function* clears(V) {
    if (V.phase === "done" && V.round === X.round) {
      yield* wait(1);
      X.swept = V.round;
    }
    SHOTS.wide();
    mood(X.dealer, "reach", 1, 0.5);
    const L = [...X.seats.flatMap(both), X.dealer].flatMap(s => s.cards),
      g = GONE();
    yield* all(
      L.map((c, i) =>
        after(
          i * 0.03,
          fly(
            c,
            { p: add(g, [0, 0.03 * (X.gone + i), 0]), yaw: rnd(-0.1, 0.1), face: Math.PI },
            { secs: 0.3, high: 0.8 },
          ),
        ),
      ),
    );
    X.gone = Math.min(40, X.gone + L.length);
    const S = X.seats.flatMap(both).flatMap(s => s.shells);
    if (S.length) yield* slide(S, [at(DEAL, BOWL, 0.6)], 0.3);
    for (const s of [...X.seats, X.dealer])
      Object.assign(s, { cards: [], shells: [], bet: 0, state: "", net: null, twin: null, off: 0 });
    X.gain = null;
    X.paid = false;
    X.round = -1;
  }
  function* bets(s, q) {
    const n = Math.min(q.bet - s.bet, 12),
      mine = s.a === 0,
      from = s.shells.length;
    mood(s, "reach", 1, 0.45);
    const L = shells(n, i => at(s.a, 7.0, 0.1, ((i % 4) - 1.5) * 0.7));
    s.shells.push(...L);
    s.bet = q.bet;
    yield* slide(L, heap(s, from + n, BET - 0.2).slice(from), mine ? 0.45 : 0.32);
    if (!mine) yield* wait(0.1);
  }
  // a pair goes apart, and as much again is staked on the other
  function* splits(s, q) {
    const mine = s.a === 0,
      o = mine ? 2.15 : 1.45;
    if (mine) SHOTS.card();
    else (SHOTS.turn(s), talk(s, "split", 0.8));
    s.twin = {
      a: s.a,
      b: s.b,
      npc: s.npc,
      off: o,
      cards: s.cards.length > 1 ? [s.cards.pop()] : [],
      bet: 0,
      shells: [],
      state: "",
      net: null,
    };
    s.off = -o;
    mood(s, "reach", 1, 0.5);
    SOUND.whoosh();
    const L = heap(s, s.shells.length, BET - 0.2);
    yield* all([tidy(s), tidy(s.twin), ...(s.shells.length ? [slide(s.shells, L, 0.3)] : [])]);
    yield* bets(s.twin, q.two);
  }
  // the round is dealt: low over the felt, card by card
  function* opens(V) {
    X.round = V.round;
    X.paid = false;
    if (X.gone > 25) X.gone = 0;
    SHOTS.low();
    say(X.dealer, CARDS.line);
    SOUND.shuffle();
    // the pack springs up and settles
    yield* over(0.55, t => (X.riffle = Math.sin(t * Math.PI)));
    X.riffle = 0;
    const L = V.seats.filter(q => q.hand.length);
    for (let k = 0; k < 2; k++) {
      for (const q of L) yield* dealt(seatOf(q.id), q.hand[k], { secs: 0.24, spin: 1 });
      yield* dealt(X.dealer, k ? "?" : V.dealer[0], { secs: 0.27, spin: 1 });
    }
    // (somebody with twenty-one at once is looked at)
    for (const q of L)
      if (q.state === "blackjack") {
        const s = seatOf(q.id);
        s.state = q.state;
        s.a ? SHOTS.turn(s) : SHOTS.card();
        mood(s, "glad", 1, 2.4);
        SOUND.chime();
        burst(at(s.a, HAND, 0.4), s.a ? 8 : 22, s.a ? 5 : 8);
        yield* wait(s.a ? 0.9 : 1.4);
      }
    for (const q of V.seats) seatOf(q.id).state = q.hand.length > 2 ? "" : q.state;
  }
  function* draws(s, q) {
    const c = q.hand[s.cards.length],
      mine = s.a === 0,
      was = s.cards.length ? CARDS.count(s.cards.map(c => c.c)) : { n: 0 },
      // (it may be one too many)
      risk = mine && !was.soft && was.n > 11;
    if (mine) {
      mood(s, "reach", 1, 0.3);
      SOUND.tap();
      if (risk) SHOTS.close();
      else SHOTS.card();
      yield* wait(0.14);
    } else {
      SHOTS.turn(s);
      talk(s, "hit", 0.45);
    }
    yield* dealt(s, c, mine ? (risk ? { secs: 1.05, spin: 1, high: 2.7, turn: 0.55 } : { secs: 0.55, spin: 1, high: 2.2, turn: 0.2 }) : { secs: 0.34, spin: 1, high: 1.5 }); // prettier-ignore
    const n = CARDS.count(s.cards.map(c => c.c)).n;
    if (n > 21) {
      s.state = "bust";
      talk(s, "bust");
      mood(s, "low", 1, 2.2);
      SOUND.sad();
      yield* wait(mine ? 1 : 0.7);
    } else if (n === 21) {
      mood(s, "glad", 1, 1.4);
      SOUND.find(3);
      if (mine) burst(at(s.a, HAND, 0.4, s.off || 0), 8, 5, 2);
      yield* wait(mine ? 0.8 : 0.4);
    } else yield* wait(mine ? 0.35 : 0.15);
  }
  // the covered card
  function* turns(V) {
    const c = X.dealer.cards[1];
    SHOTS.hole();
    mood(X.dealer, "lean", 1, 1.6);
    yield* wait(0.85);
    c.c = V.dealer[1];
    const p = c.p;
    SOUND.card();
    yield* over(0.55, t => {
      c.over = Math.PI * (1 - ease(t));
      c.p = add(p, [0, Math.sin(t * Math.PI) * 1.05, 0]);
    });
    c.over = 0;
    c.p = p;
    SOUND.tap();
    yield* wait(0.7);
  }
  function* more(V) {
    const was = CARDS.count(X.dealer.cards.map(c => c.c)).n,
      // (whoever still has a hand is waiting for this one)
      risk = was > 11 && V.seats.some(q => q.id === CARDS.me() && CARDS.hands(q).some(h => h.state === "stand"));
    if (risk) SHOTS.tight();
    else SHOTS.hole();
    yield* wait(risk ? 0.45 : 0.2);
    if (risk) for (let i = 0; i < 3; i++) X.bg.push(after(i * 0.16, (function* () { SOUND.tone(150 + i * 20, "drum", 0.35); yield; })())); // prettier-ignore
    yield* dealt(X.dealer, V.dealer[X.dealer.cards.length], risk ? { secs: 0.95, spin: 1, turn: 0.55, high: 2 } : { secs: 0.42, spin: 1 }); // prettier-ignore
    yield* wait(risk ? 0.6 : 0.35);
  }
  // shells come, or go; and everybody has a face about it
  function* pays(V) {
    X.paid = true;
    const n = CARDS.count(X.dealer.cards.map(c => c.c)).n,
      L = pairs(V).filter(([, q]) => q.bet),
      me = V.seats.find(q => q.id === CARDS.me()),
      net = me && me.bet ? CARDS.came(me) : 0,
      mine = me && seatOf(me.id),
      broke = me && me.bet ? CARDS.broke : 0;
    if (n > 21) (mood(X.dealer, "low", 1, 2.5), burst(at(DEAL, 3.9, 0.3), 6, 4, 2));
    say(X.dealer, CARDS.line);
    for (const q of V.seats) {
      const s = seatOf(q.id),
        w = q.bet ? CARDS.came(q) : 0;
      if (w > 0) (mood(s, "glad", 1, 3.2), talk(s, "win", 0.4));
      else if (w < 0) (mood(s, "low", 1, 2.4), q.state !== "bust" && talk(s, "lose", 0.35));
      // (they are glad for you as well)
      else if (net > 9 && s !== mine) (mood(s, "glad", 1, 2.4), talk(s, "cheer", 0.6));
    }
    for (const [s, q] of L) ((s.state = q.state), (s.net = q.net));
    SHOTS.wide();
    if (me && me.bet && net) {
      X.gain = net;
      (net > 0 ? SOUND.find : SOUND.tap)(3);
    }
    mood(X.dealer, "reach", 1, 0.8);
    // all of it at once: what is lost into the bowl, what is won out of it
    const to = CARDS.bank.n,
      from = X.bowl;
    X.bg.push(over(0.8, t => (X.bowl = broke ? from * (1 - t) : from + (to - from) * t)));
    yield* all(
      L.filter(([, q]) => q.net).map(([s, q]) => {
        if (q.net < 0)
          return (function* () {
            yield* slide(s.shells, Array.from({ length: 6 }, (_, i) => inBowl(i * 3)), 0.55); // prettier-ignore
            s.shells = [];
          })();
        const W = shells(Math.min(12, Math.ceil(q.net)), i => inBowl(i));
        s.shells.push(...W);
        return slide(W, heap(s, W.length, BET + 0.75), 0.6);
      }),
    );
    if (broke) {
      // the bowl is empty: all there was, and what he adds to it
      SHOTS.tight();
      mood(X.dealer, "low", 1, 4);
      yield* wait(0.7);
      SOUND.prize();
      for (let i = 0; i < 4; i++) {
        burst(at(DEAL, BOWL, 0.8), 14, 11, 4);
        SOUND.rattle(8);
        yield* wait(0.28);
      }
      X.gain = net + broke;
      for (const s of X.seats) mood(s, "glad", 1, 3);
    }
    if (net > 0 && (broke || net > 9 || me.state === "blackjack" || CARDS.run > 2)) {
      SOUND.prize();
      // round to one's own face, over what has been won
      SHOTS.won(mine);
      X.want.eye = add(X.want.eye, [-3, 0.6, 0]);
      burst(at(0, BET, 0.4), 10, 6);
      yield* wait(1.8);
      SHOTS.wide({ cut: true });
    } else yield* wait(0.55);
    yield* all(
      X.seats
        .flatMap(both)
        .filter(s => s.shells.length)
        .map(s => slide(s.shells, heap(s, s.shells.length, 7.0), 0.45)),
    );
    for (const s of X.seats.flatMap(both)) s.shells = [];
    if (broke) {
      // and he fetches another
      const n = CARDS.bank.n;
      SOUND.rattle(12);
      yield* over(0.7, t => (X.bowl = n * t));
    }
    if (broke) CARDS.boast();
    yield* wait(0.3);
  }

  // ---- what can be touched: a word on each thing, that is a button
  let W3 = null; // (TOUCH's layer of them)
  const tag = (...a) => W3.tag(...a);
  const tags = V => {
    const busy = !!X.co,
      s = V && V.seats.find(q => q.id === CARDS.me()),
      my = s && seatOf(s.id),
      n = CARDS.purse(),
      tall = A.cv.width < A.cv.height,
      rail = tall ? 9.0 : 9.3,
      again = V && ((V.phase === "done" && X.swept === V.round) || (V.phase === "bets" && s && !s.bet));
    if (my && !busy) {
      // what can be done lies in a row on the rail before me, under the thumbs
      if (V.phase === "play" && V.turn === s.id) {
        const L = [
            ["stand", "Stand", () => (mood(my, "reach", 1, 0.3), CARDS.act("stand"))],
            ["hit", "Hit", () => CARDS.act("hit"), "hit"],
            ...(CARDS.more("double") ? [["double", "Double", () => CARDS.act("double")]] : []),
            ...(CARDS.more("split") ? [["split", "Split", () => CARDS.act("split")]] : []),
          ],
          w = tall ? (L.length > 3 ? 2.62 : 3) : 2.9;
        L.forEach(([k, t, f, cls], i) =>
          tag(k, t, at(0, rail, 0.1, (i - (L.length - 1) / 2) * w), f, {
            cls: [cls, L.length > 3 && "slim"].filter(Boolean).join(" "),
          }),
        );
      } else if (again)
        CARDS.STAKES.forEach((k, i) =>
          tag(
            "bet" + k,
            "" + k,
            at(0, tall ? 7.9 : 8.7, 0.2, (i - 1) * 2.7),
            () => ((X.last = k), CARDS.act("bet", k)),
            {
              off: k > n,
              cls: "stake",
              lit: X.last === k,
              label: "Bet " + k + " shells",
            },
          ),
        );
      if (again) {
        const w = CARDS.swaps();
        if (w && !s.bet) tag("swap", "Swap " + w + " for a present", at(0, tall ? 10.6 : 9.2, 0.1), CARDS.swap);
      }
    }
    // how each stands, a word for every hand
    for (const q of [...X.seats.flatMap(both), X.dealer]) {
      if (!q.cards.length || !q.b) continue;
      const t = total(q);
      if (!t) continue;
      const won = q.net !== null && q.net !== undefined,
        end = won
          ? q.net > 0
            ? "+" + q.net
            : q.net < 0
              ? "−" + -q.net
              : "Evens"
          : q.state === "bust"
            ? "Bust"
            : q.state === "blackjack"
              ? "Blackjack!"
              : "",
        o = X.seats.find(s => s === q || s.twin === q),
        v = o && V && V.seats.find(s => s.id === o.id),
        now = v && V.turn === o.id && !busy && !(q === o ? v : v.two || v).state && (q === o || v.state);
      tag(
        "n" + (q.deals ? "d" : o.id + (q === o ? "" : "b")),
        t + (end ? " · " + end : ""),
        q.deals
          ? at(DEAL, 2.95, 0.15)
          : q.a
            ? at(q.a, q.off ? HAND + (q === o ? 0.9 : -0.9) : HAND, 0.15, Math.sign(q.a) * 2)
            : at(0, HAND - (q.off ? 1.5 : 1.35), 0.15, q.off ? q.off : -1.7),
        null,
        { lit: now, cls: won && q.net > 0 ? "up" : won && q.net < 0 ? "down" : "" },
      );
    }
    if (X.gain) tag("gain", (X.gain > 0 ? "+" : "−") + Math.abs(X.gain), at(DEAL, 0.5, 0.6), null, { cls: X.gain > 0 ? "gain" : "gain down" }); // prettier-ignore
    if (my && !busy && again) {
      tag("purse", n + " shells", at(0, tall ? 6.1 : 5.6, 0.2, tall ? -4.4 : -6.2), null);
      tag("bank", "Bank " + Math.round(X.bowl), at(DEAL, BOWL + 0.6, 1.6), null);
      if (CARDS.run > 1)
        tag("run", CARDS.run + " in a row", at(0, tall ? 6.1 : 5.6, 0.2, tall ? 4.4 : 6.2), null, { cls: "up" });
    }
    W3.sweep(A.cv);
    // (with a controller one of the stakes is always lit, for its button to take)
    const c = document.body.classList;
    c.toggle("playing", !!(V && V.phase !== "bets" && V.phase !== "done"));
    if (c.contains("padded") && !document.querySelector("dialog[open]")) {
      const L = [...document.querySelectorAll("#cardtags button.stake:not(:disabled)")];
      if (L.length && !(document.activeElement && document.activeElement.matches("#cardtags button")))
        (L.find(b => b.classList.contains("on")) || L[0]).focus();
    }
  };

  // ---- sitting down, and getting up
  const sit = cam => {
    if (X) return;
    X = {
      seats: [],
      dealer: { deals: true, a: DEAL, cards: [], b: null, shells: [], net: null },
      round: -1,
      paid: false,
      gone: 8,
      co: null,
      bg: [],
      cam: cam && { eye: cam.eye.slice(), to: cam.to.slice(), fov: cam.fov, at: len(sub(cam.to, cam.eye)) },
      want: null,
      fov: 0.62,
      riffle: 0,
      still: 0,
      fx: [],
      bowl: CARDS.bank.n,
      gain: null, // (what the round brought me, while it is shown)
      last: 0,
    };
    SHOTS.wide(cam ? {} : { cut: true });
    H.done("Get up");
    document.body.classList.add("attable");
    W3.show(true);
    for (const w of Object.values(COURT)) sitter(w);
  };
  // a touch on the picture, or E while there is nothing to choose: get on with it
  const hurry = () => X && X.co && (X.fast = true);
  const up = () => {
    if (!X) return;
    X = null;
    W3.show(false);
    document.body.classList.remove("attable", "playing");
    A.cv.focus();
  };
  const tick = d => {
    const real = d;
    if (X && X.fast) {
      // (somebody can't wait)
      if (X.co) d *= 2.6;
      else X.fast = false;
    } else if (
      X &&
      CARDS.view &&
      CARDS.view.phase !== "bets" &&
      CARDS.view.turn !== CARDS.me() &&
      X.round === CARDS.view.round
    )
      d *= 1.35; // (the others are quicker about it than you need to be)
    T += d;
    dt = d;
    if (!X) return;
    const V = CARDS.view;
    X.bg = X.bg.filter(g => !g.next().done);
    X.fx = X.fx.filter(q => {
      q.t += d;
      q.v[1] -= 19 * d;
      q.p = add(q.p, mul(q.v, d));
      return q.t < q.l && q.p[1] > C[1] - 4;
    });
    if (V) {
      if (!X.co) X.co = step(V);
      for (let k = 0; X.co && k < 3; k++) {
        if (!X.co.next().done) break;
        X.co = step(V);
      }
      // where to look while nothing moves
      if (!X.co) {
        const s = V.seats.find(q => q.id === CARDS.me());
        if (V.phase === "play" && V.turn >= 0 && V.turn !== CARDS.me()) {
          const q = seatOf(V.turn);
          if (X.look !== "p" + V.turn + V.round) ((X.look = "p" + V.turn + V.round), SHOTS.turn(q));
        } else if (V.phase !== "dealer") {
          if (X.look !== "mine") ((X.look = "mine"), SHOTS.mine());
        }
      } else X.look = "";
    }
    // (by the clock on the wall, however much of a hurry the cards are in)
    glide(real);
    for (const s of [...X.seats, X.dealer]) {
      const b = s.b;
      if (!b) continue;
      for (const q of ["reach", "glad", "low", "lean"]) {
        const [v, till] = b.want2[q] || [0, 0];
        b.ways[q] += ((T < till ? v : 0) - b.ways[q]) * (1 - Math.exp(-d * (q === "reach" ? 16 : 7)));
      }
      // (they look at whoever's turn it is, and at each other)
      const on = V && V.turn >= 0 && V.turn !== s.id && seatOf(V.turn),
        g = on
          ? clamp(A.turn(Math.atan2(on.b.home[0] - b.home[0], on.b.home[2] - b.home[2]) - b.yaw) * 0.7, -0.8, 0.8)
          : Math.sin(T * 0.31 + s.a * 3) * 0.2;
      b.ways.look += (g - b.ways.look) * (1 - Math.exp(-d * 3));
      const h = b.hop;
      b.x = b.home[0] + Math.sin(s.a) * (1 - h) * 9;
      b.z = b.home[2] + Math.cos(s.a) * (1 - h) * 9;
      b.y = b.home[1] + Math.sin(h * Math.PI) * 4;
      b.actK = clamp(h * 1.6 - 0.5);
    }
    tags(V);
  };

  // ---- all of it into the picture
  const eye = () => {
    if (!X) return null;
    const c = X.cam,
      a = A.cv.width / A.cv.height || 1;
    X.fov = a < 1.3 ? 2 * Math.atan(Math.tan(c.fov / 2) * Math.min(1.9, 1.3 / a) ** 0.8) : c.fov;
    return {
      eye: [c.eye[0] + Math.sin(T * 0.4) * 0.12, c.eye[1] + Math.sin(T * 0.31) * 0.08, c.eye[2]],
      to: c.to,
      fov: X.fov,
      focus: c.at,
    };
  };
  const place = (c, y = 0) => b3.mm(b3.trs(c.p, c.yaw, 1, c.tip || 0), b3.trs([0, 0, 0], 0, 1, 0, c.over));
  const scene = (s, o) => {
    if (!C) return;
    const m = A.st.me;
    if (Math.hypot(m.x - C[0], m.z - C[2]) > 230 && !X) return;
    if (!base) base = build();
    s.world = s.world.concat({ m: base.m });
    const at2 = X ? [...X.seats.map(q => q.a), DEAL] : [0, ROUND[1], ROUND[2], DEAL];
    for (const a of at2) {
      const q = X && [...X.seats, X.dealer].find(q => q.a === a),
        k = q && q.b ? q.b.size * 0.25 : 3.9;
      if (X && a === 0 && !X.want.me) continue; // (nor is my own stool)
      s.world.push({ m: stool().m, M: b3.trs(at(a, OUT + (X ? 0.4 : -0.6), -TOP), a, [1, k, 1]) });
    }
    // the pack, and those that have been
    const d = DECK(),
      r = X ? X.riffle : 0,
      back = face("?").m;
    for (let i = 0; i < 9; i++)
      s.world.push({
        m: back,
        M: place({
          p: add(d, [r * Math.sin(i * 1.7) * 0.5, 0.05 + i * 0.075 * (1 + r * 2.6), 0]),
          yaw: r * Math.sin(i * 2.3) * 0.5,
          over: Math.PI,
        }),
      });
    if (H.dark()) {
      const l = at(DEAL, R - 0.9, 0);
      // (there is room for four lamps in a picture, and at the table this is the one that matters)
      if (X) o.lamps.length = Math.min(o.lamps.length, 3);
      o.lamp([C[0], C[1] + 7, C[2] + 1], 30, [1.3, 0.98, 0.66], X ? (s.snow ? 0.5 : 0.62) : 0.7);
      if (X) o.lamps.unshift(o.lamps.pop());
      o.dot([l[0] + 3.4, l[1] + 0.9, l[2] + 0.4], 1.1, [1, 0.75, 0.35], 1, { s: 3, add: 1 });
    }
    // what is in the bowl
    const kept = CARDS.bank,
      many = Math.min(34, Math.ceil(((X ? X.bowl : kept.n) / kept.top) * FULL));
    for (let i = 0; i < many; i++) s.world.push({ m: shellOf(i * 3).m, M: b3.trs(inBowl(i), i * 2.1) });
    if (!X) return;
    for (const q of X.fx) s.world.push({ m: shellOf(q.k).m, M: b3.trs(q.p, q.t * q.w, 1, Math.sin(q.t * q.w) * 0.5) });
    for (let i = 0; i < Math.min(10, X.gone); i++)
      s.world.push({
        m: back,
        M: place({
          p: add(GONE(), [Math.sin(i * 5) * 0.08, 0.05 + i * 0.05, Math.cos(i * 3) * 0.08]),
          yaw: Math.sin(i * 4) * 0.12,
          over: Math.PI,
        }),
      });
    const all = [...X.seats, X.dealer];
    for (const q of all) {
      for (const h of both(q)) {
        for (const c of h.cards) s.world.push({ m: face(c.c).m, M: place(c) });
        for (const c of h.shells) s.world.push({ m: shellOf(c.k).m, M: b3.trs(c.p, c.yaw) });
      }
    }
    // what is to be staked lies ready
    if (W3.has("bet2")) {
      const n = CARDS.purse();
      CARDS.STAKES.forEach((k, i) => {
        if (k > n) return;
        heap({ a: 0 }, k, 5.4).forEach((p, j) =>
          s.world.push({ m: shellOf(i + j).m, M: b3.trs([p[0] + (i - 1) * 2.7, p[1], p[2]], j * 2.4 + i) }),
        );
      });
    }
    // everybody else who is one of these is not standing about as well
    const names = new Set([m.name, ...all.map(q => q.b && q.b.name)]);
    s.mons = s.mons.filter(
      q =>
        !(names.has(q.name) && Math.hypot(q.M[12] - C[0], q.M[14] - C[2]) < 60) &&
        Math.hypot(q.M[12] - C[0], q.M[14] - C[2]) > OUT + 1 &&
        // (nor does anybody stand behind my chair, in front of the lens)
        !(X && Math.abs(q.M[12] - C[0]) < 9 && q.M[14] > C[2] + 6 && q.M[14] < C[2] + 24),
    );
    for (const q of all) {
      // (my own head is not in the way when it is I who look)
      if (!q.b || (q.a === 0 && !X.want.me)) continue;
      const w = A.bodyOf(q.b);
      w.soul = 0;
      w.whole = 1;
      s.mons.push(w);
    }
    s.lens = { at: X.cam.at, wide: 0.02, most: 0.016, deep: X.cam.at * 0.45 };
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      W3 = TOUCH("cardtags");
      A.cv.addEventListener("pointerdown", hurry);
    },
    hurry,
    put: (api, x, z) => {
      A = api;
      C = [x, A.high(x, z) + TOP, z];
      if (base) (A.R.drop(base.m), (base = null));
    },
    R,
    sit,
    up,
    tick,
    eye,
    lay: () => X && W3.lay(X.cam, X.fov),
    scene,
    get on() {
      return !!X;
    },
    get busy() {
      return !!X && (!!X.co || !!(CARDS.view && step(CARDS.view)));
    },
    get state() {
      return X;
    },
  };
})();
