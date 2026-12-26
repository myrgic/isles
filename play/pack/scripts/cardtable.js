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
    ROUND = [0, -1.12, 1.12, 2.1],
    DEAL = Math.PI;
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
      "K♣": "cog",
      "Q♠": "slowbrow",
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
    TINT = ["#ffb8a4", "#ffe2b8", "#f2a0b4", "#c8d8f4", "#fff4e6"];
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
    const felt = HX(0x2f7a58),
      ring = HX(0xe8cf8a);
    for (let j = 0; j < 14; j++)
      for (let i = 0; i < 64; i++) {
        const P = (a, b) => [
            x + (Math.cos((a / 64) * TAU) * (R - 0.35) * b) / 14,
            y,
            z - (Math.sin((a / 64) * TAU) * (R - 0.35) * b) / 14,
          ],
          c = mul(felt, 0.94 + 0.09 * (((i * 7 + j * 13) % 5) / 4));
        M.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), c, 0, -1, [0, 1, 0]);
      }
    for (let i = 0; i < 96; i++) {
      const P = (a, r) => [x + Math.cos((a / 96) * TAU) * r, y + 0.012, z - Math.sin((a / 96) * TAU) * r];
      for (const [r, w] of [
        [2.55, 0.09],
        [2.3, 0.04],
      ])
        M.quad(P(i, r), P(i, r + w), P(i + 1, r + w), P(i + 1, r), ring, 0, -1, [0, 1, 0]);
    }
    // where the pack stands, and the turned ones go
    const box = (a, r, w, h, d, c) => M.box(x + Math.sin(a) * r, y, z + Math.cos(a) * r, w, h, d, c, 0, -1, 0);
    box(DEAL + 0.62, 5.6, 2.1, 0.12, 2.8, dark);
    box(DEAL - 0.62, 5.6, 2.1, 0.12, 2.8, dark);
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
    DECK = () => at(DEAL + 0.62, 5.6, 0.12),
    GONE = () => at(DEAL - 0.62, 5.6, 0.12);
  // the i-th of n cards in front of somebody
  const spot = (s, i, n) => {
    const step = s.deals ? 1.85 : Math.min(1.12, 4.4 / Math.max(1, n - 1)),
      o = (i - (n - 1) / 2) * step,
      p = at(s.a, s.deals ? 3.9 : 4.6, 0.05 + i * 0.035, o * (s.deals ? -1 : 1));
    return { p, yaw: s.deals ? 0 : s.a - o * 0.05, face: 0 };
  };
  // shells in a heap: four, three behind them, three on top, and the next ten on those
  const heap = (s, n, r) =>
    Array.from({ length: n }, (_, i) => {
      const k = i % 10,
        up = Math.floor(i / 10) * 0.36;
      return k < 4
        ? at(s.a, r, 0.02 + up, (k - 1.5) * 0.6)
        : k < 7
          ? at(s.a, r + 0.5, 0.02 + up, (k - 5) * 0.6)
          : at(s.a, r + 0.25, 0.2 + up, (k - 8) * 0.58);
    });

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
  const seatOf = id => X.seats.find(s => s.id === id);

  // ---- the camera. Every shot is where from, where to, how wide. It is one person's look at a table: always from over my own chair, above everybody's heads, turning to whoever is at it. (It used to go round behind people and back for each card, in straight lines, and so through their heads.) Only for what I win does it cut to the other side, to my own face, and it cuts back
  const shot = (eye, to, o = {}) => {
    const cut = o.cut || !X.cam || !!(X.want && X.want.me) !== !!o.me;
    X.want = { eye, to, fov: o.fov || 0.62, pace: o.pace || 2.6, at: o.at || len(sub(to, eye)), me: !!o.me };
    if (cut) {
      X.cam = { eye: eye.slice(), to: to.slice(), fov: X.want.fov, at: X.want.at };
      X.go = null;
    }
  };
  const SHOTS = {
    wide: o => shot(at(0.16, 13.6, 11.6), at(DEAL, 1.2, 1.6), Object.assign({ fov: 0.86, pace: 2 }, o)),
    mine: o => shot(at(0, 11.8, 9.4), at(0, 0, 2.6), Object.assign({ fov: 1.04, pace: 2.6 }, o)),
    low: o => shot(at(-0.14, 10.4, 7.4), at(DEAL, 1.2, 0.9), Object.assign({ fov: 0.92, pace: 2.4 }, o)),
    // somebody whose turn it is, with their cards in front of them
    turn: (s, o) =>
      shot(
        at(-s.a * 0.26, 10.8, 8.4),
        mix(add(s.b.home, [0, s.b.size * 0.5, 0]), at(s.a, 4.6), 0.3),
        Object.assign({ fov: 1.02, pace: 2.4 }, o),
      ),
    card: o => shot(at(0.1, 10.2, 7), at(0, 4, 0.2), Object.assign({ fov: 0.74, pace: 2.6 }, o)),
    hole: o => shot(at(-0.12, 7.4, 6.6), at(DEAL, 5.4, 2.4), Object.assign({ fov: 0.94, pace: 2.4 }, o)),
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
      c.over = f + (to.face - f) * ease(clamp(t * 1.25 - turn));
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
      card = { c, p: add(DECK(), [0, 0.5, 0]), yaw: 0, over: Math.PI, tip: 0 };
    mood(X.dealer, "reach", 1, 0.22);
    if (X.dealer.b) X.dealer.b.ways.look = clamp(-Math.sin(s.a) * 0.4, -0.4, 0.4);
    s.cards.push(card);
    if (n > 2)
      yield* all([
        tidy({ ...s, cards: s.cards.slice(0, -1) }, n),
        fly(card, { ...spot(s, n - 1, n), face: c === "?" ? Math.PI : 0 }, o),
      ]);
    else yield* fly(card, { ...spot(s, n - 1, Math.max(2, n)), face: c === "?" ? Math.PI : 0 }, o);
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
    const q = CARDS.count(s.cards.filter(c => c.c !== "?").map(c => c.c));
    return s.cards.length ? (q.soft && q.n < 21 ? "soft " : "") + q.n : "";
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
    const had = D.dealer.cards.length || D.seats.some(s => s.cards.length);
    if (had && (V.round !== D.round || V.phase === "bets" || (D.paid && V.phase === "done"))) return clears(V);
    if (D.swept === V.round && V.phase === "done") return null;
    for (const q of V.seats) if (q.bet > seatOf(q.id).bet) return bets(seatOf(q.id), q);
    if (V.phase !== "bets" && V.round !== D.round) return opens(V);
    for (const q of V.seats) {
      const s = seatOf(q.id);
      if (q.hand.length > s.cards.length) return draws(s, q);
    }
    if (D.dealer.cards[1] && D.dealer.cards[1].c === "?" && V.dealer[1] && V.dealer[1] !== "?") return turns(V);
    if (V.dealer.length > D.dealer.cards.length) return more(V);
    if (V.phase === "done" && !D.paid) return pays(V);
    for (const q of V.seats) seatOf(q.id).state = q.state;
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
    const L = s.cards;
    X.gone += L.length;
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
    const L = [...X.seats, X.dealer].flatMap(s => s.cards),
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
    const S = X.seats.flatMap(s => s.shells);
    if (S.length) yield* slide(S, [at(DEAL, 6)], 0.3);
    for (const s of [...X.seats, X.dealer]) Object.assign(s, { cards: [], shells: [], bet: 0, state: "", net: null });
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
    yield* slide(L, heap(s, from + n, 2.75).slice(from), mine ? 0.45 : 0.4);
    if (!mine) yield* wait(0.25);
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
      for (const q of L) yield* dealt(seatOf(q.id), q.hand[k], { secs: 0.27, spin: 1 });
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
        yield* wait(1.3);
      }
    for (const q of V.seats) seatOf(q.id).state = q.hand.length > 2 ? "" : q.state;
  }
  function* draws(s, q) {
    const c = q.hand[s.cards.length],
      mine = s.a === 0;
    if (mine) {
      mood(s, "reach", 1, 0.3);
      SOUND.tap();
      yield* wait(0.18);
      SHOTS.card();
    } else {
      SHOTS.turn(s);
      talk(s, "hit", 0.6);
    }
    yield* dealt(s, c, { secs: mine ? 0.6 : 0.42, spin: 1, high: mine ? 2.4 : 1.7, turn: mine ? 0.25 : 0 });
    const n = CARDS.count(s.cards.map(c => c.c)).n;
    if (n > 21) {
      s.state = "bust";
      talk(s, "bust");
      mood(s, "low", 1, 2.2);
      SOUND.sad();
      yield* wait(0.5);
      yield* wait(mine ? 0.7 : 0.9);
    } else yield* wait(mine ? 0.45 : 0.3);
    if (n === 21) {
      mood(s, "glad", 1, 1.4);
      SOUND.find(3);
      yield* wait(0.5);
    }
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
    SHOTS.hole();
    yield* wait(0.3);
    yield* dealt(X.dealer, V.dealer[X.dealer.cards.length], { secs: 0.45, spin: 1 });
    yield* wait(0.5);
  }
  // shells come, or go; and everybody has a face about it
  function* pays(V) {
    X.paid = true;
    const me = V.seats.find(q => q.id === CARDS.me()),
      n = CARDS.count(X.dealer.cards.map(c => c.c)).n;
    if (n > 21) mood(X.dealer, "low", 1, 2.5);
    say(X.dealer, CARDS.line);
    const lost = V.seats.filter(q => q.bet && q.net < 0),
      won = V.seats.filter(q => q.bet && q.net > 0);
    for (const q of V.seats) {
      const s = seatOf(q.id);
      s.state = q.state;
      s.net = q.bet ? q.net : null;
      if (q.net > 0) (mood(s, "glad", 1, 3.2), talk(s, "win", 0.5));
      else if (q.net < 0) (mood(s, "low", 1, 2.4), q.state !== "bust" && talk(s, "lose", 0.4));
    }
    if (me && me.net > 0) {
      const s = seatOf(me.id);
      SHOTS.wide();
      const L = shells(Math.min(12, Math.ceil(me.net)), () => at(DEAL, 6.2, 0.2, rnd(-1, 1)));
      s.shells.push(...L);
      mood(X.dealer, "reach", 1, 0.6);
      yield* slide(L, heap(s, L.length, 3.7), 0.6);
      SOUND.prize();
      // round to one's own face, over what has been won
      SHOTS.won(s);
      X.want.eye = add(X.want.eye, [-3, 0.6, 0]);
      yield* wait(1.9);
    } else {
      SHOTS.wide();
      yield* wait(0.4);
    }
    const L = lost.flatMap(q => seatOf(q.id).shells);
    if (L.length) {
      mood(X.dealer, "reach", 1, 0.7);
      yield* slide(
        L,
        Array.from({ length: 6 }, (_, i) => at(DEAL, 6.3, 0.05, (i - 2.5) * 0.6)),
        0.55,
      );
      for (const q of lost) seatOf(q.id).shells = [];
    }
    for (const q of won)
      if (q !== me) {
        const s = seatOf(q.id),
          L = shells(Math.min(10, Math.ceil(q.net)), () => at(DEAL, 6.2, 0.2, rnd(-1, 1)));
        s.shells.push(...L);
        yield* slide(L, heap(s, L.length, 3.7), 0.45);
      }
    yield* all(X.seats.filter(s => s.shells.length).map(s => slide(s.shells, heap(s, s.shells.length, 7.0), 0.45)));
    for (const s of X.seats) s.shells = [];
    yield* wait(0.5);
  }

  // ---- what can be touched: a word on each thing, that is a button
  let W3 = null; // (TOUCH's layer of them)
  const tag = (...a) => W3.tag(...a);
  const tags = V => {
    const busy = !!X.co,
      s = V && V.seats.find(q => q.id === CARDS.me()),
      my = s && seatOf(s.id),
      n = CARDS.purse();
    if (my && !busy) {
      const spread = [-2.7, 0, 2.7];
      if (V.phase === "play" && V.turn === s.id) {
        tag("hit", "Hit", add(DECK(), [0, 1.5, 0]), () => CARDS.act("hit"));
        tag("stand", "Stand", at(0, 4.9, 0.1, 3.1), () => (mood(my, "reach", 1, 0.3), CARDS.act("stand")));
        if (s.hand.length === 2)
          tag("double", "Double", at(0, 2.6, 0.3, 2.1), () => CARDS.act("double"), { off: s.bet * 2 > n });
      } else if ((V.phase === "done" && X.swept === V.round) || (V.phase === "bets" && !s.bet))
        CARDS.STAKES.forEach((k, i) =>
          tag("bet" + k, "" + k, at(0, 4.5, 0.3, spread[i]), () => CARDS.act("bet", k), { off: k > n, cls: "stake" }),
        );
      if ((V.phase === "done" && X.swept === V.round) || V.phase === "bets") {
        const w = CARDS.swaps();
        if (w && !s.bet) tag("swap", "Swap " + w + " for a present", at(0.75, 5.6, 1.9), CARDS.swap);
      }
    }
    // how each stands
    for (const q of [...X.seats, X.dealer]) {
      if (!q.cards.length || !q.b) continue;
      const t = total(q),
        end =
          q.net !== null && q.net !== undefined
            ? q.net > 0
              ? "+" + q.net
              : q.net < 0
                ? "−" + -q.net
                : "Evens"
            : q.state === "bust"
              ? "Bust"
              : q.state === "blackjack"
                ? "Twenty-one!"
                : "";
      tag(
        "n" + (q.deals ? "d" : q.id),
        t + (end ? " · " + end : ""),
        q.deals ? at(DEAL, 2.35, 0.15) : q.a ? at(q.a, 6.2, 0.2) : at(0, 3.55, 0.15, -1.9),
        null,
        { lit: V && V.turn === q.id && !busy },
      );
    }
    if (my && !busy) tag("purse", n - (X.held || 0) + " shells", at(0, 6.6, 0.2, 5.4), null);
    W3.sweep(A.cv);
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
    document.body.classList.remove("attable");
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
      o.lamp([C[0], C[1] + 7, C[2] + 1], 30, [1.3, 0.98, 0.66], X ? (s.snow ? 0.7 : 1.35) : 0.7);
      if (X) o.lamps.unshift(o.lamps.pop());
      o.dot([l[0] + 3.4, l[1] + 0.9, l[2] + 0.4], 1.1, [1, 0.75, 0.35], 1, { s: 3, add: 1 });
    }
    if (!X) return;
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
      for (const c of q.cards) s.world.push({ m: face(c.c).m, M: place(c) });
      for (const c of q.shells) s.world.push({ m: shellOf(c.k).m, M: b3.trs(c.p, c.yaw) });
    }
    // what is to be staked lies ready
    if (W3.has("bet2")) {
      const n = CARDS.purse();
      CARDS.STAKES.forEach((k, i) => {
        if (k > n) return;
        heap({ a: 0 }, k, 5.3).forEach((p, j) =>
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
