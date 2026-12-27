// How land lies that has levels on it, with cliffs where two meet, steps up them, water dug into it and bridges over that; and how one gets about on it. For any island that is squares of a map: those that players raise (map.js) and our own (grid.js), so that both follow the same rules. Vroku, Rivet and wingnut made the rules for the Oracles' map maker; map.js says more about that. Author: Cog.
// RELIEF.lattice(N, C): N × N tiles, each C wide, about the island's middle: {cellAt, middle, beside}. In here places are from there, and a tile is a number, row by row from the north-west; -1: none.
// RELIEF.over({...}) works it out, once. It takes
//   N, C       as above; SEA: where the water stands; BED: how deep a river is; STEP: how high a level is; r: how far out the shore is; root: the tile where one comes ashore
//   g, lev     for each tile its letter (map.js says which; here w water, b a bridge, r steps count) and its level, -1 for water. What can't be, such as steps with nothing to climb, is mended in them
//   base(x, z) how high the ground is by itself
//   sea(k)     is that tile no land at all; stood(k): does something stand there that is in the way; solid: tiles that a house takes; firm: tiles whose corners are left as they are
//   free(k)    may somebody be sent there; shown(k): is it on the chart
//   rounded    are the corners of ways and of sand cut off, like those of cliffs and water are
//   over       how high a bridge is, if it isn't as high as low ground: (tile, lie, [the tile at one end, the tile at the other, which way]); wild(k): was that tile one to walk on before anything was raised or dug
"use strict";
const RELIEF = (() => {
  // which way is which: [across, down], and the way back is two further on
  const WAYS = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const lattice = (N, C) => {
    const MID = (N - 1) / 2;
    return {
      cellAt: (x, z) => {
        const a = Math.round(x / C + MID),
          b = Math.round(z / C + MID);
        return a < 0 || b < 0 || a >= N || b >= N ? -1 : a + b * N;
      },
      middle: k => [((k % N) - MID) * C, (Math.floor(k / N) - MID) * C],
      // the tile next to one, on that side; -1: there is none
      beside: (k, w) => {
        const a = (k % N) + WAYS[w][0],
          b = Math.floor(k / N) + WAYS[w][1];
        return k < 0 || a < 0 || b < 0 || a >= N || b >= N ? -1 : a + b * N;
      },
    };
  };
  const over = ({
    N,
    C,
    SEA,
    BED,
    STEP,
    r,
    root,
    g,
    lev,
    base,
    sea,
    stood,
    solid,
    firm,
    free,
    shown,
    rounded = true,
    over = null,
    wild = null,
  }) => {
    const MID = (N - 1) / 2,
      ALL = N * N,
      { cellAt, middle, beside } = lattice(N, C),
      deck = new Int8Array(ALL).fill(-1), // the level of a bridge
      span = [], // and what it joins
      up = new Int8Array(ALL).fill(-1); // which way steps go
    const dry = k => !sea(k) && lev[k] >= 0;
    // steps go up to what lies a level higher, from the side across from it
    const climb = k => {
      if (!dry(k)) return -1;
      for (let w = 0; w < 4; w++) {
        const a = beside(k, w),
          b = beside(k, (w + 2) % 4);
        if (dry(a) && dry(b) && lev[a] === lev[k] + 1 && lev[b] === lev[k]) return w;
      }
      return -1;
    };
    for (let k = 0; k < ALL; k++)
      if (g[k] === "r") {
        up[k] = climb(k);
        if (up[k] < 0) g[k] = "v";
        else {
          firm[k] = 1;
          firm[beside(k, up[k])] = 1;
        }
      }
    // a bridge lies as high as what it joins, the short way over
    for (let k = 0; k < ALL; k++) {
      if (g[k] !== "b") continue;
      let best = 1e9,
        y = 0,
        ends = null;
      for (const w of [0, 1]) {
        const end = w => {
            let a = k,
              n = 0;
            while (a >= 0 && g[a] === "b") {
              a = beside(a, w);
              n++;
            }
            return [a, n];
          },
          [a, n] = end(w),
          [b, o] = end(w + 2);
        if (dry(a) && dry(b) && lev[a] === lev[b] && n + o < best) {
          best = n + o;
          y = lev[a];
          ends = [a, b, w];
        }
      }
      deck[k] = y;
      span[k] = ends;
      for (let w = 0; w < 4; w++) if (dry(beside(k, w))) firm[beside(k, w)] = 1;
    }

    // whose a place is, where four cells meet: a corner that stands out alone is cut off, and a hollow one filled, so that nothing runs in steps like a stair
    const at4 = [0, 0, 0, 0];
    const cut = (A, B, D, O) => {
      // A's corner; B, D: its neighbours there; O: the one across
      if (A < 0 || B < 0 || D < 0 || firm[A]) return A;
      if (lev[B] === lev[D] && lev[A] !== lev[B]) {
        if (lev[O < 0 ? A : O] === lev[A] && lev[A] > lev[B]) return A;
        return B;
      }
      if (rounded && lev[A] === lev[B] && lev[A] === lev[D] && g[B] === g[D] && g[A] !== g[B])
        return O >= 0 && g[O] === g[A] && g[A] > g[B] ? A : B;
      return A;
    };
    // [the four cells about a place], and which of them has it
    const owner = (x, z) => {
      const fx = x / C + MID,
        fz = z / C + MID,
        a = Math.floor(fx),
        b = Math.floor(fz),
        u = fx - a,
        v = fz - b,
        i = u >= 0.5 ? 1 : 0,
        j = v >= 0.5 ? 1 : 0,
        id = (p, q) => (p < 0 || q < 0 || p >= N || q >= N ? -1 : p + q * N),
        A = id(a + i, b + j);
      if (Math.abs(u - i) + Math.abs(v - j) <= 0.5) return A;
      return cut(A, id(a + 1 - i, b + j), id(a + i, b + 1 - j), id(a + 1 - i, b + 1 - j));
    };
    const lie = (l, x, z) => (l < 0 ? Math.min(BED, base(x, z)) : base(x, z) + l * STEP);
    const rung = (k, x, z) => {
      const [a, b] = middle(k),
        [p, r] = WAYS[up[k]];
      return Math.max(0, Math.min(1, ((x - a) * p + (z - b) * r) / C + 0.5));
    };
    // how high the ground is, and with what is built over it
    const bed = (x, z) => {
        const k = owner(x, z);
        return lie(k < 0 ? 0 : lev[k], x, z);
      },
      h = (x, z) => {
        const k = cellAt(x, z);
        if (k >= 0 && g[k] === "b") return deckY(k);
        if (k >= 0 && up[k] >= 0) return lie(lev[k], x, z) + rung(k, x, z) * STEP;
        return bed(x, z);
      },
      deckY = over ? k => over(k, lie, span[k]) : k => SEA + 3.2 + deck[k] * STEP;

    // ---- to walk it
    const level = k => (g[k] === "b" ? deck[k] : lev[k]),
      bears = k => k >= 0 && !solid[k] && !stood(k) && (g[k] === "b" || dry(k)),
      // from one to the next on that side, without a leap
      pass = (a, w) => {
        const b = beside(a, w);
        if (!bears(a) || !bears(b)) return false;
        const back = (w + 2) % 4;
        if (up[a] >= 0 && up[a] === w) return level(b) === level(a) + 1;
        if (up[b] >= 0 && up[b] === back) return level(a) === level(b) + 1;
        if (level(a) !== level(b)) return false;
        // (onto steps from their foot, or along them where they are more than one wide)
        if (up[a] >= 0 && up[b] >= 0) return up[a] === up[b];
        if (up[a] >= 0) return up[a] === back;
        if (up[b] >= 0) return up[b] === w;
        return true;
      };
    const flood = (from, by = pass, on = bears) => {
      const was = new Int16Array(ALL).fill(-1),
        L = from.filter(on);
      for (const k of L) was[k] = k;
      for (let i = 0; i < L.length; i++)
        for (let w = 0; w < 4; w++)
          if (by(L[i], w)) {
            const b = beside(L[i], w);
            if (was[b] < 0) {
              was[b] = L[i];
              L.push(b);
            }
          }
      return was;
    };
    // (on an island with ground of its own: what one could get to before anything was raised or dug, for there are nooks between its trees that nobody minds)
    const was = wild ? flood([root], (a, w) => wild(a) && wild(beside(a, w)), wild) : null;
    const got = flood([root]),
      reach = k => k >= 0 && got[k] >= 0,
      lost = [],
      open = [];
    for (let k = 0; k < ALL; k++) {
      if (!reach(k) && bears(k) && (!was || was[k] >= 0)) lost.push(k);
      if (reach(k) && free(k) && up[k] < 0) open.push(k);
    }
    // can one go straight from a place to another?
    const straight = (a, b) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        nx = (b[1] - a[1]) / (l || 1),
        nz = (a[0] - b[0]) / (l || 1);
      for (const o of [-1.7, 0, 1.7]) {
        let was = -1;
        for (let s = 0; s <= l; s += 1) {
          const k = cellAt(
            a[0] + ((b[0] - a[0]) * s) / (l || 1) + nx * o,
            a[1] + ((b[1] - a[1]) * s) / (l || 1) + nz * o,
          );
          if (k === was) continue;
          if (!bears(k)) return false;
          if (was >= 0) {
            const w = WAYS.findIndex((_, w) => beside(was, w) === k);
            if (w >= 0 ? !pass(was, w) : level(was) !== level(k) || up[k] >= 0 || up[was] >= 0) return false;
          }
          was = k;
        }
      }
      return true;
    };
    // the places to go by from here to there; null: there is no way
    const route = (x0, z0, x1, z1) => {
      const a = cellAt(x0, z0),
        b = cellAt(x1, z1);
      if (!bears(a) || !bears(b)) return null;
      const was = flood([b]);
      if (was[a] < 0) return null;
      const L = [[x0, z0]];
      for (let k = a; k !== b;) {
        k = was[k];
        L.push(middle(k));
      }
      L.push([x1, z1]);
      const o = [];
      for (let i = 0; i < L.length - 1;) {
        let j = i + 1;
        for (let n = Math.min(L.length - 1, i + 14); n > j; n--) if (straight(L[i], L[n])) j = n;
        o.push(L[j]);
        i = j;
      }
      return o;
    };

    // ---- to draw it. i: the island (land.js); paint(kind, x, z, y): its colour and what it is drawn as
    const draw = (M, i, { paint, cliff, wood, only, split, part, lean }) => {
      const R = r * 1.36,
        S = Math.ceil(R / C) + 1,
        X = i.x,
        Z = i.z,
        id = (a, b) => (a < 0 || b < 0 || a >= N || b >= N ? -1 : a + b * N),
        L = k => (k < 0 ? 0 : lev[k]),
        kind = k => (k < 0 ? "." : g[k]),
        // (whichever way round it is given, its face is the way n looks)
        face = (a, b, c, col, kd, num, n) => {
          const f = b3.cross(b3.sub(b, a), b3.sub(c, a)),
            q = Array.isArray(n[0]) ? n[0] : n;
          if (f[0] * q[0] + f[1] * q[1] + f[2] * q[2] >= 0) M.tri(a, b, c, col, kd, num, n);
          else {
            const s = v => (Array.isArray(v) && (Array.isArray(v[0]) || v === num) ? [v[0], v[2], v[1]] : v);
            M.tri(a, c, b, s(col), kd, s(num), s(n));
          }
        },
        slope = (x, z) => {
          if (lean) return lean(x, z);
          const e = 0.6;
          return b3.norm([base(x - e, z) - base(x + e, z), 2 * e, base(x, z - e) - base(x, z + e)]);
        },
        ground = (k, P) => {
          const l = L(k),
            K = part
              ? part(k, g[k], P.reduce((s, p) => s + p[0], 0) / 3, P.reduce((s, p) => s + p[1], 0) / 3)
              : kind(k),
            V = P.map(([x, z]) => [X + x, lie(l, x, z), Z + z]),
            q = P.map(([x, z], n) => paint(K, X + x, Z + z, V[n][1]));
          face(
            ...V,
            q.map(v => v[0]),
            6,
            q.map(v => v[1]),
            P.map(([x, z]) => (l < 0 ? [0, 1, 0] : slope(x, z))),
          );
        },
        // a cliff, or the bank of a river, between two places where a and b meet
        wall = (a, b, p, q) => {
          let hi = L(a),
            lo = L(b);
          if (hi === lo) return;
          const turn = hi < lo;
          if (turn) [hi, lo] = [lo, hi];
          const y = [p, q].map(v => [lie(lo, ...v), lie(hi, ...v)]);
          if (y[0][1] - y[0][0] < 0.05 && y[1][1] - y[1][0] < 0.05) return;
          // (n: away from the higher of them)
          const c = middle(turn ? b : a),
            mx = (p[0] + q[0]) / 2,
            mz = (p[1] + q[1]) / 2;
          let n = b3.norm([q[1] - p[1], 0, p[0] - q[0]]);
          const e = 0.3,
            o = owner(mx + n[0] * e, mz + n[2] * e);
          if (L(o) === hi || (L(o) !== lo && (mx - c[0]) * n[0] + (mz - c[1]) * n[2] < 0)) n = [-n[0], 0, -n[2]];
          const at = (v, f) => [X + v[0], f, Z + v[1]],
            bands = lo < 0 ? 2 : 4;
          for (let j = 0; j < bands; j++) {
            const f = (s, k) => {
                const [u, w] = y[s],
                  lip = Math.min(w - u, 0.9);
                return k === 0 ? w : u + ((w - lip - u) * (bands - k)) / (bands - 1);
              },
              A = at(p, f(0, j)),
              B = at(q, f(1, j)),
              D = at(q, f(1, j + 1)),
              E = at(p, f(0, j + 1)),
              col = cliff(j, X + mx, Z + mz);
            face(A, B, D, col, 0, 0, n);
            face(A, D, E, col, 0, 0, n);
          }
        };
      if (!only) M.lands.push([X, Z, 0, R, (x, z) => h(x - X, z - Z)]);
      for (let b = Math.ceil(MID - S); b < MID + S; b++)
        for (let a = Math.ceil(MID - S); a < MID + S; a++) {
          const x = (a - MID) * C,
            z = (b - MID) * C;
          if (Math.hypot(x + C / 2, z + C / 2) > R + 4) continue;
          at4[0] = id(a, b);
          at4[1] = id(a + 1, b);
          at4[2] = id(a + 1, b + 1);
          at4[3] = id(a, b + 1);
          if (only && !at4.some(k => k >= 0 && only(k))) continue;
          const [A, B, O, D] = at4,
            H = C / 2,
            p = (u, v) => [x + u * H, z + v * H],
            inner = [cut(A, B, D, O), cut(B, A, O, D), cut(O, D, B, A), cut(D, O, A, B)],
            corner = [p(0, 0), p(2, 0), p(2, 2), p(0, 2)],
            side = [p(1, 0), p(2, 1), p(1, 2), p(0, 1)],
            c = p(1, 1);
          for (let n = 0; n < 4; n++) {
            const s = side[n],
              r = side[(n + 3) % 4],
              own = at4[n],
              mine = !only || (own >= 0 && only(own)),
              next = at4[(n + 1) % 4];
            // (a tile of ground that isn't level is cut the way it is where nothing is raised: grid.js)
            if (mine && only && inner[n] === own && split(own, n)) {
              ground(own, [corner[n], s, c]);
              ground(own, [corner[n], c, r]);
            } else if (mine) {
              ground(own, [corner[n], s, r]);
              ground(inner[n], [s, c, r]);
              wall(own, inner[n], s, r);
            }
            if (mine || (next >= 0 && only(next))) wall(inner[n], inner[(n + 1) % 4], s, c);
          }
        }
      const n0 = M.stands.length;
      for (let k = 0; k < ALL; k++) {
        const [x, z] = middle(k);
        if (up[k] >= 0) {
          const [a, b] = WAYS[up[k]],
            y = lie(lev[k], x, z),
            n = 5;
          for (let j = 0; j < n; j++) {
            const s = (j + 0.5) / n - 0.5,
              rise = ((j + 1) / n) * STEP;
            M.box(
              X + x + a * s * C,
              y - 0.3,
              Z + z + b * s * C,
              a ? C / n : C,
              rise + 0.3,
              a ? C : C / n,
              paint("r", X + x, Z + z, y, j)[0],
              0,
              0,
              0,
            );
          }
        }
        if (g[k] === "b") {
          const y = deckY(k),
            // (the boards lie across the way over, with no gap between them: what there is to stand on is read off them)
            along =
              [0, 2].some(w => dry(beside(k, w)) && level(beside(k, w)) === deck[k]) || g[beside(k, 0)] === "b" ? 1 : 0,
            n = 4;
          for (let j = 0; j < n; j++) {
            const s = ((j + 0.5) / n - 0.5) * C;
            M.box(
              X + x + (along ? 0 : s),
              y - 0.5,
              Z + z + (along ? s : 0),
              along ? C + 0.1 : C / n + 0.02,
              0.5,
              along ? C / n + 0.02 : C + 0.1,
              b3.mul(wood, 0.86 + ((k * 7 + j * 3) % 5) * 0.06),
              0,
              0,
              0,
            );
          }
          // a rail wherever there is water beside it
          for (let w = 0; w < 4; w++) {
            const o = beside(k, w);
            if (o < 0 || g[o] !== "w") continue;
            const [a, b] = WAYS[w],
              ex = X + x + a * (C / 2 - 0.2),
              ez = Z + z + b * (C / 2 - 0.2);
            M.box(ex, y + 2.1, ez, a ? 0.35 : C, 0.35, a ? C : 0.35, b3.mul(wood, 0.8), 0, 0, 0);
            for (const e of [-1, 1])
              M.box(
                ex + (a ? 0 : e * (C / 2 - 0.2)),
                y - 1.2,
                ez + (a ? e * (C / 2 - 0.2) : 0),
                0.45,
                3.6,
                0.45,
                b3.mul(wood, 0.7),
                0,
                0,
                0,
              );
          }
        }
      }
      M.stands.length = n0;
    };
    // how far each place on the water is from the nearest land, for the foam: over a grid of 2, once, from both ends
    let field = null;
    const G = 2,
      W = Math.ceil((r * 1.7) / G),
      F = 2 * W + 1;
    const shore = (x, z) => {
      if (!field) {
        field = new Float32Array(F * F).fill(1e3);
        for (let j = 0; j < F; j++)
          for (let a = 0; a < F; a++) if (bed((a - W) * G, (j - W) * G) > SEA) field[a + j * F] = 0;
        const near = (a, j, L) => {
          let v = field[a + j * F];
          for (const [p, q, w] of L)
            if (a + p >= 0 && a + p < F && j + q >= 0 && j + q < F) v = Math.min(v, field[a + p + (j + q) * F] + w);
          field[a + j * F] = v;
        };
        const s = G * Math.SQRT2;
        for (let j = 0; j < F; j++)
          for (let a = 0; a < F; a++)
            near(a, j, [
              [-1, 0, G],
              [0, -1, G],
              [-1, -1, s],
              [1, -1, s],
            ]);
        for (let j = F - 1; j >= 0; j--)
          for (let a = F - 1; a >= 0; a--)
            near(a, j, [
              [1, 0, G],
              [0, 1, G],
              [1, 1, s],
              [-1, 1, s],
            ]);
      }
      const a = Math.round(x / G) + W,
        j = Math.round(z / G) + W;
      if (a < 0 || j < 0 || a >= F || j >= F) return null;
      return field[a + j * F];
    };
    const high = Math.max(...lev);
    // for the chart: [a colour, where], of the water and of each level
    const wide = +(C + 0.4).toFixed(1);
    const squares = f => {
      let s = "";
      for (let k = 0; k < ALL; k++)
        if (shown(k) && f(k)) s += "M" + middle(k).map(v => v - C / 2 - 0.2) + `h${wide}v${wide}h-${wide}z`;
      return s;
    };
    return {
      N,
      cellAt,
      middle,
      get sketch() {
        return [
          ["#ffffff40", squares(k => lev[k] > 0)],
          ["#ffffff40", squares(k => lev[k] > 1)],
          ["#8fe0e4", squares(k => g[k] === "w")],
          ["#a87c50", squares(k => g[k] === "b")],
        ].filter(v => v[1]);
      },
      h,
      bed,
      shore,
      draw,
      route,
      reach: (x, z) => reach(cellAt(x, z)),
      // where a thing can stand, or with `go` somebody who wants to get about: there if it will do, or else the nearest place that does
      near: (x, z, go) => {
        const k = cellAt(x, z);
        if ((go ? reach(k) : bears(k) && up[k] < 0) && h(x, z) > SEA + 0.5) return [x, z];
        let best = null,
          far = 1e9;
        for (const o of open) {
          const p = middle(o),
            e = Math.hypot(p[0] - x, p[1] - z);
          if (e < far) [best, far] = [p, e];
        }
        return best || [x, z];
      },
      open,
      lost,
      high,
      // for the page where one is made, and for what is done to a map below
      see: { g, lev, deck, up, level, bears, pass, reach, dry, sea, root, got },
    };
  };
  return { WAYS, lattice, over };
})();
