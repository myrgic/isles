// The rules of chess, and somebody to play against. Nothing in here knows of a picture: a position goes in, moves come out.
//   CHESSRULES.start()          a position: {b: 64 squares ("" or "wP", "bK" ...; 0 is a8, 63 is h1), turn: "w" | "b", can: which castling is still allowed ("KQkq"), ep: the square a pawn has just jumped over or -1, half: moves since a capture or a pawn's, seen: {a position: how often}}
//   moves(p)                    all that are allowed: [{from, to, piece, takes, on (where what is taken stands), castle, ep, turns (a pawn becomes a queen)}]
//   play(p, m)                  the position after it, a new one
//   state(p)                    "" | "check" | "mate" | "stale" | "draw"
//   think(p, level, rnd)        a generator: it yields as it goes, so that it can be spread over many pictures, and returns a move. level: 0 (gentle) to 3
// Author: wingnut.
"use strict";
const CHESSRULES = (() => {
  const N = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ],
    X = [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ],
    L = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ],
    ALL = [...X, ...L],
    other = c => (c === "w" ? "b" : "w");
  const key = p => p.b.map(q => q || ".").join("") + p.turn + p.can + p.ep;
  const start = () => {
    const back = "RNBQKBNR",
      b = Array(64).fill("");
    for (let i = 0; i < 8; i++) {
      b[i] = "b" + back[i];
      b[8 + i] = "bP";
      b[48 + i] = "wP";
      b[56 + i] = "w" + back[i];
    }
    const p = { b, turn: "w", can: "KQkq", ep: -1, half: 0, seen: {} };
    p.seen[key(p)] = 1;
    return p;
  };
  // is that square under fire from that side?
  const hit = (b, at, by) => {
    const r = at >> 3,
      f = at & 7,
      on = (y, x) => (y >= 0 && y < 8 && x >= 0 && x < 8 ? b[y * 8 + x] : null);
    const d = by === "w" ? 1 : -1;
    if (on(r + d, f - 1) === by + "P" || on(r + d, f + 1) === by + "P") return true;
    for (const [y, x] of N) if (on(r + y, f + x) === by + "N") return true;
    for (const [y, x] of ALL) if (on(r + y, f + x) === by + "K") return true;
    for (const [D, a] of [
      [X, "B"],
      [L, "R"],
    ])
      for (const [y, x] of D)
        for (let k = 1; k < 8; k++) {
          const q = on(r + y * k, f + x * k);
          if (q === null) break;
          if (q) {
            if (q === by + a || q === by + "Q") return true;
            break;
          }
        }
    return false;
  };
  const king = (b, c) => b.indexOf(c + "K");
  // what every piece could do, if its king didn't mind
  const loose = p => {
    const { b, turn: c } = p,
      M = [],
      add = (from, to, more) =>
        M.push(Object.assign({ from, to, piece: b[from][1], takes: b[to] ? b[to][1] : "", on: to }, more));
    for (let i = 0; i < 64; i++) {
      const q = b[i];
      if (!q || q[0] !== c) continue;
      const r = i >> 3,
        f = i & 7;
      if (q[1] === "P") {
        const d = c === "w" ? -1 : 1,
          last = c === "w" ? 0 : 7,
          one = i + d * 8,
          go = (to, more) => add(i, to, Object.assign(to >> 3 === last ? { turns: "Q" } : {}, more));
        if (one >= 0 && one < 64 && !b[one]) {
          go(one);
          if (r === (c === "w" ? 6 : 1) && !b[one + d * 8]) add(i, one + d * 8, { two: true });
        }
        for (const x of [-1, 1]) {
          if (f + x < 0 || f + x > 7) continue;
          const to = one + x;
          if (b[to] && b[to][0] !== c) go(to);
          else if (to === p.ep && !b[to]) add(i, to, { ep: true, takes: "P", on: to - d * 8 });
        }
        continue;
      }
      const D = q[1] === "N" ? N : q[1] === "B" ? X : q[1] === "R" ? L : ALL,
        far = q[1] === "N" || q[1] === "K" ? 1 : 7;
      for (const [y, x] of D)
        for (let k = 1; k <= far; k++) {
          const u = r + y * k,
            v = f + x * k;
          if (u < 0 || u > 7 || v < 0 || v > 7) break;
          const to = u * 8 + v;
          if (b[to] && b[to][0] === c) break;
          add(i, to);
          if (b[to]) break;
        }
      if (q[1] === "K") {
        const home = c === "w" ? 60 : 4,
          [k, l] = c === "w" ? "KQ" : "kq",
          foe = other(c);
        if (i === home && !hit(b, home, foe)) {
          if (p.can.includes(k) && !b[home + 1] && !b[home + 2] && !hit(b, home + 1, foe))
            add(i, home + 2, { castle: [home + 3, home + 1] });
          if (p.can.includes(l) && !b[home - 1] && !b[home - 2] && !b[home - 3] && !hit(b, home - 1, foe)) add(i, home - 2, { castle: [home - 4, home - 1] }); // prettier-ignore
        }
      }
    }
    return M;
  };
  const moved = (b0, m) => {
    const b = b0.slice(),
      q = b[m.from];
    if (m.takes) b[m.on] = "";
    b[m.from] = "";
    b[m.to] = m.turns ? q[0] + m.turns : q;
    if (m.castle) {
      b[m.castle[1]] = b[m.castle[0]];
      b[m.castle[0]] = "";
    }
    return b;
  };
  const moves = p => loose(p).filter(m => {
    const b = moved(p.b, m);
    return !hit(b, king(b, p.turn), other(p.turn));
  }); // prettier-ignore
  const CAN = { 60: "KQ", 4: "kq", 63: "K", 56: "Q", 7: "k", 0: "q" };
  const step = (p, m) => {
    let can = p.can;
    for (const at of [m.from, m.to]) if (CAN[at]) for (const c of CAN[at]) can = can.replace(c, "");
    return {
      b: moved(p.b, m),
      turn: other(p.turn),
      can,
      ep: m.two ? (m.from + m.to) / 2 : -1,
      half: m.takes || m.piece === "P" ? 0 : p.half + 1,
    };
  };
  const play = (p, m) => {
    const q = step(p, m);
    // (what has been before can't come again after a capture or a pawn's move)
    q.seen = q.half ? Object.assign({}, p.seen) : {};
    const k = key(q);
    q.seen[k] = (q.seen[k] || 0) + 1;
    return q;
  };
  const checked = p => hit(p.b, king(p.b, p.turn), other(p.turn));
  const state = p => {
    if (!moves(p).length) return checked(p) ? "mate" : "stale";
    const left = p.b.filter(q => q && q[1] !== "K").map(q => q[1]);
    if (p.half >= 100 || (p.seen && Object.values(p.seen).some(n => n >= 3)) || !left.length || (left.length === 1 && "BN".includes(left[0]))) return "draw"; // prettier-ignore
    return checked(p) ? "check" : "";
  };

  // ---- somebody to play against
  const WORTH = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  // where a piece stands well: toward the middle, pawns forward, the king at home as long as there are queens
  const value = b => {
    let v = 0,
      heavy = 0;
    for (const q of b) if (q && "QR".includes(q[1])) heavy += q[1] === "Q" ? 2 : 1;
    for (let i = 0; i < 64; i++) {
      const q = b[i];
      if (!q) continue;
      const w = q[0] === "w",
        r = w ? 7 - (i >> 3) : i >> 3,
        f = i & 7,
        mid = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs((i >> 3) - 3.5));
      let s = WORTH[q[1]];
      if (q[1] === "P") s += r * r * 1.6 + (f > 1 && f < 6 && r > 2 ? 14 : 0);
      else if (q[1] === "N") s += mid * 14 - (r === 0 ? 14 : 0);
      else if (q[1] === "B") s += mid * 8 - (r === 0 ? 12 : 0);
      else if (q[1] === "R") s += r === 6 ? 22 : 0;
      else if (q[1] === "Q") s += mid * 3;
      else s += heavy > 3 ? (r === 0 ? 24 + (f > 5 || f < 3 ? 22 : 0) : -r * 26) : mid * 16;
      v += w ? s : -s;
    }
    return v;
  };
  const order = M => M.sort((a, c) => (c.takes ? WORTH[c.takes] * 10 - WORTH[c.piece] : c.turns ? 800 : 0) - (a.takes ? WORTH[a.takes] * 10 - WORTH[a.piece] : a.turns ? 800 : 0)); // prettier-ignore
  // (at the end of what it looks at it still looks at what can be taken, or it would think a piece safe that isn't)
  const calm = (p, lo, hi, d) => {
    const v = value(p.b) * (p.turn === "w" ? 1 : -1);
    if (v >= hi || d <= 0) return v;
    lo = Math.max(lo, v);
    for (const m of order(loose(p).filter(m => m.takes || m.turns))) {
      if (m.takes === "K") return 1e5;
      const w = -calm(step(p, m), -hi, -lo, d - 1);
      if (w >= hi) return w;
      if (w > lo) lo = w;
    }
    return lo;
  };
  const deep = (p, d, lo, hi, q) => {
    if (d <= 0) return calm(p, lo, hi, q);
    let any = false;
    for (const m of order(loose(p))) {
      if (m.takes === "K") return 1e5 + d;
      const n = step(p, m);
      if (hit(n.b, king(n.b, p.turn), n.turn)) continue;
      any = true;
      const v = -deep(n, d - 1, -hi, -lo, q);
      if (v >= hi) return v;
      if (v > lo) lo = v;
    }
    return any ? lo : checked(p) ? -9e4 - d : 0;
  };
  const LEVELS = [
    { d: 0, q: 0, slip: 170 },
    { d: 1, q: 1, slip: 60 },
    { d: 1, q: 4, slip: 14 },
    { d: 2, q: 4, slip: 4 },
  ];
  function* think(p, level = 1, rnd = Math.random) {
    const { d, q, slip } = LEVELS[Math.max(0, Math.min(3, level | 0))],
      M = order(moves(p));
    let best = null,
      top = -1e9;
    for (const m of M) {
      const n = play(p, m);
      // (the same position for the third time is a draw: as good as nothing, whoever is ahead)
      const v = (n.seen[key(n)] >= 3 ? 0 : -deep(n, d, -1e9, -(top - slip), q)) + rnd() * slip;
      if (v > top || !best) {
        top = v;
        best = m;
      }
      yield;
    }
    return best;
  }
  const name = i => "abcdefgh"[i & 7] + (8 - (i >> 3));
  return { start, moves, play, state, think, checked, name, other, value };
})();
