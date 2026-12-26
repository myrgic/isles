// A map of an island: what the ground is, how high it lies and what stands on it, cell by cell, for those a player raises (made.js, mapper.js). The ways of it are those of the map maker that Vroku, Rivet and wingnut made for the Oracles: ground laid in a grid, tablelands in levels with steps up them, rivers and lakes with bridges, woods out of noise from a seed, a walk over all of it to see that one can get there. Nothing of a game's own maps, tiles or names is in it. Author: Cog.
//   a map  {g, u, t: strings of N × N letters, row by row; home: the cell where the house stands}
//     g  the ground: . the island's own, s sand, p a path, v paving, w water, b water with a bridge over it, r steps (up to whatever lies one level higher beside them)
//     u  how high: 0, 1 or 2 levels
//     t  what stands there: . nothing, or one of THINGS
// It is data: `clean` is where all of it comes in. `shape` works out the rest, and land.js, isles.js and mapper.js ask that. In here places are from the island's middle.
const MAPS = (() => {
  const N = 27, // (wide enough for the largest there may be)
    C = 5,
    MID = (N - 1) / 2,
    ALL = N * N,
    STEP = 6, // how high a level is: more than anybody steps up
    BED = -3.6, // how deep a river is: too deep to wade, too shallow for a boat
    SEA = -1.6,
    TOP = 2,
    // which way is which: [across, down], and the way back is two further on
    WAYS = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
  const GROUND = { ".": "Ground", s: "Sand", p: "Path", v: "Paving", w: "Water", b: "Bridge", r: "Steps" },
    // [what it is in GROWS of made.js, how much of the island's store it takes, whether it stands in the way]
    THINGS = {
      T: ["trees", 6, 1],
      A: ["autumn", 6, 1],
      P: ["pines", 3, 1],
      N: ["snowy", 3, 1],
      C: ["palms", 4, 1],
      B: ["bushes", 3, 0],
      F: ["flowers", 1, 0],
      G: ["grass", 1, 0],
      M: ["mushrooms", 2, 0],
      K: ["crystals", 2, 1],
      R: ["rocks", 1, 1],
      L: ["lamps", 2, 1],
    },
    STORE = 420; // (so that nobody's island is more than a page can draw)
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    // (from a to b, whichever is more)
    sm = (a, b, v) => {
      const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return k * k * (3 - 2 * k);
    },
    cellAt = (x, z) => {
      const a = Math.round(x / C) + MID,
        b = Math.round(z / C) + MID;
      return a < 0 || b < 0 || a >= N || b >= N ? -1 : a + b * N;
    },
    middle = k => [((k % N) - MID) * C, (Math.floor(k / N) - MID) * C],
    // the cell next to one, on that side; -1: there is none
    beside = (k, w) => {
      const a = (k % N) + WAYS[w][0],
        b = Math.floor(k / N) + WAYS[w][1];
      return k < 0 || a < 0 || b < 0 || a >= N || b >= N ? -1 : a + b * N;
    };

  const row = (s, ok) => {
    let o = "";
    for (let k = 0; k < ALL; k++) o += ok(s[k]) ? s[k] : "";
    return o.length === ALL ? o : null;
  };
  const clean = m => {
    if (!m || typeof m !== "object") return null;
    for (const k of ["g", "u", "t"]) if (typeof m[k] !== "string" || m[k].length !== ALL) return null;
    const g = row(m.g, c => has(GROUND, c)),
      u = row(m.u, c => c >= "0" && c <= String(TOP)),
      t = row(m.t, c => c === "." || has(THINGS, c));
    if (!g || !u || !t) return null;
    let left = STORE,
      kept = "";
    for (const c of t) {
      const n = c === "." ? 0 : THINGS[c][1];
      kept += n <= left ? c : ".";
      if (n <= left) left -= n;
    }
    const o = { g, u, t: kept };
    if (Number.isInteger(m.home) && m.home >= 0 && m.home < ALL) o.home = m.home;
    return o;
  };
  const spent = t => [...t].reduce((n, c) => n + (c === "." ? 0 : THINGS[c][1]), 0);

  // how large the house is that somebody has put on their island: the size of its model, and that model's width and depth
  const cabin = q => {
    const two = q.grow.cabin === 2;
    return {
      two,
      // (on a small island a small one, or there is no room for it)
      size: Math.min(two ? 0.74 : 0.8, (two ? 0.4 : 0.47) + (q.r - 36) * 0.012),
      W: two ? 80 : 64,
      D: two ? 54 : 50,
    };
  };

  // ---- all that follows from a map. q: the island as it is kept; out: how far out a place is (land.js)
  const shape = (q, out) => {
    const m = q.map,
      far = { x: 0, z: 0, r: q.r, p: q.p },
      dx = Math.sin(q.dock),
      dz = Math.cos(q.dock),
      d = new Float32Array(ALL),
      lev = new Int8Array(ALL), // (-1: water)
      deck = new Int8Array(ALL).fill(-1), // the level of a bridge
      up = new Int8Array(ALL).fill(-1), // which way steps go
      firm = new Uint8Array(ALL), // (its corners are left as they are)
      g = [...m.g],
      t = [...m.t],
      solid = new Uint8Array(ALL),
      garden = new Uint8Array(ALL);
    const toDock = (x, z) => [x * dx + z * dz, x * dz - z * dx];
    const landing = k => {
      const [u, v] = toDock(...middle(k));
      return u > q.r * 0.6 && Math.abs(v) < 7;
    };
    for (let k = 0; k < ALL; k++) d[k] = out(far, ...middle(k));
    // where the house stands, as near to where it was put as it has room: off the beach, and out of the way from the water
    let home = -1,
      yard = null;
    if (q.grow.cabin) {
      const { size, W, D } = cabin(q),
        w = (W / 2) * size,
        h = (D / 2) * size,
        local = (k, x, z) => {
          const [a, b] = middle(k),
            [u, v] = toDock(a - x, b - z);
          return [v, u];
        },
        fits = k => {
          const [x, z] = middle(k);
          for (const a of [-w, 0, w])
            for (const b of [-h, 0, h + 5]) {
              const px = x + dx * b + dz * a,
                pz = z + dz * b - dx * a;
              if (out(far, px, pz) > 0.82) return false;
              const [u, v] = toDock(px, pz);
              if (u > q.r * 0.6 && Math.abs(v) < 7) return false;
            }
          return true;
        },
        want = m.home === undefined ? cellAt(-dx * q.r * 0.16, -dz * q.r * 0.16) : m.home,
        [wx, wz] = middle(want),
        near = k => {
          const [x, z] = middle(k);
          return Math.hypot(x - wx, z - wz);
        };
      let best = 1e9;
      for (let k = 0; k < ALL; k++)
        if (d[k] < 0.8 && near(k) < best && fits(k)) {
          best = near(k);
          home = k;
        }
      if (home < 0) home = cellAt(0, 0);
      const [x, z] = middle(home);
      yard = { x, z, w, h };
      const y = g[home] === "w" || g[home] === "b" ? "0" : m.u[home];
      for (let k = 0; k < ALL; k++) {
        const [a, b] = local(k, x, z).map((v, i) => (i ? v : Math.abs(v)));
        if (a < w + 5 && b > -h - 5 && b < h + 9) {
          if ("wbr".includes(g[k])) g[k] = ".";
          t[k] = ".";
          lev[k] = +y;
          garden[k] = 1;
          if (a < w + 1.5 && Math.abs(b) < h + 1.5) solid[k] = 1;
        }
      }
    }
    for (let k = 0; k < ALL; k++) {
      if (!garden[k]) lev[k] = +m.u[k];
      if (d[k] > 0.78) lev[k] = 0;
      if (d[k] > 1.12 || landing(k)) {
        if (landing(k)) lev[k] = 0;
        if ("wbr".includes(g[k])) g[k] = ".";
      }
      if (d[k] > 0.95 || landing(k)) t[k] = ".";
      if (g[k] === "w" || g[k] === "b") lev[k] = -1;
      if ("wbr".includes(g[k])) t[k] = ".";
    }
    const sea = k => k < 0 || (d[k] > 0.97 && lev[k] >= 0),
      dry = k => !sea(k) && lev[k] >= 0;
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
        y = 0;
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
        }
      }
      deck[k] = y;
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
      if (lev[A] === lev[B] && lev[A] === lev[D] && g[B] === g[D] && g[A] !== g[B])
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
    const base = (x, z) => {
        const e = out(far, x, z);
        if (e >= 1) return Math.max(-11, SEA - (e - 1) * 30);
        return SEA + 3 * sm(1, 0.8, e) + 0.22 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) * sm(0.8, 0.6, e);
      },
      lie = (l, x, z) => (l < 0 ? Math.min(BED, base(x, z)) : base(x, z) + l * STEP);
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
      deckY = k => SEA + 3.2 + deck[k] * STEP;

    // ---- to walk it
    const level = k => (g[k] === "b" ? deck[k] : lev[k]),
      stood = k => t[k] !== "." && THINGS[t[k]][2] === 1,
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
    const root = cellAt(dx * q.r * 0.74, dz * q.r * 0.74);
    const flood = from => {
      const was = new Int16Array(ALL).fill(-1),
        L = from.filter(bears);
      for (const k of L) was[k] = k;
      for (let i = 0; i < L.length; i++)
        for (let w = 0; w < 4; w++)
          if (pass(L[i], w)) {
            const b = beside(L[i], w);
            if (was[b] < 0) {
              was[b] = L[i];
              L.push(b);
            }
          }
      return was;
    };
    const got = flood([root]),
      reach = k => k >= 0 && got[k] >= 0,
      lost = [],
      open = [];
    for (let k = 0; k < ALL; k++) {
      if (!reach(k) && bears(k)) lost.push(k);
      if (reach(k) && t[k] === "." && up[k] < 0 && d[k] < 0.9) open.push(k);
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
    const draw = (M, i, { paint, cliff, wood }) => {
      const R = q.r * 1.36,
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
          const e = 0.6;
          return b3.norm([base(x - e, z) - base(x + e, z), 2 * e, base(x, z - e) - base(x, z + e)]);
        },
        ground = (k, P) => {
          const l = L(k),
            K = kind(k),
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
      M.lands.push([X, Z, 0, R, (x, z) => h(x - X, z - Z)]);
      for (let b = MID - S; b < MID + S; b++)
        for (let a = MID - S; a < MID + S; a++) {
          const x = (a - MID) * C,
            z = (b - MID) * C;
          if (Math.hypot(x + C / 2, z + C / 2) > R + 4) continue;
          at4[0] = id(a, b);
          at4[1] = id(a + 1, b);
          at4[2] = id(a + 1, b + 1);
          at4[3] = id(a, b + 1);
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
              own = [A, B, O, D][n];
            ground(own, [corner[n], s, r]);
            ground(inner[n], [s, c, r]);
            wall(own, inner[n], s, r);
            wall(inner[n], inner[(n + 1) % 4], s, c);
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
      W = Math.ceil((q.r * 1.7) / G),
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
    const squares = f => {
      let s = "";
      for (let k = 0; k < ALL; k++)
        if (d[k] < 1 && f(k)) s += "M" + middle(k).map(v => v - C / 2 - 0.2) + "h5.4v5.4h-5.4z";
      return s;
    };
    return {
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
      home,
      yard,
      open,
      lost,
      high,
      // for the page where one is made, and for what is done to a map below
      see: { yard: garden, g, t, lev, deck, up, d, solid, landing, level, bears, pass, reach, dry, sea, root, got },
    };
  };

  // ---- a map out of nothing: noise from a seed, as on the Oracles' coasts
  const dice = seed => {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const noise = (seed, x, y, size) => {
    let sum = 0,
      all = 0;
    for (let o = 0, k = 1; o < 2; o++, k /= 2, size /= 2) {
      const at = (a, b) => {
          let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(seed + o * 1013, 2246822519);
          n = Math.imul(n ^ (n >>> 13), 1274126177);
          return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
        },
        a = Math.floor(x / size),
        b = Math.floor(y / size),
        u = sm(0, 1, x / size - a),
        v = sm(0, 1, y / size - b);
      sum +=
        k * ((at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v);
      all += k;
    }
    return sum / all;
  };
  const LETTER = Object.fromEntries(Object.entries(THINGS).map(([c, [k]]) => [k, c]));
  const put = (s, k, c) => s.slice(0, k) + c + s.slice(k + 1);

  // where one can't get to, a way is made: steps up a cliff, a bridge over water, whatever is in the way moved aside; the shortest there is. Gives back a map
  const join = (q, out) => {
    let map = q.map;
    for (let turn = 0; turn < 24; turn++) {
      const S = shape(Object.assign({}, q, { map }), out),
        { see: V } = S;
      if (!V.bears(V.root) || !S.lost.length) break;
      // (specks of a cell or two are left as they are)
      const lost = new Set(),
        seen = new Set();
      for (const k of S.lost) {
        if (seen.has(k)) continue;
        const L = [k];
        seen.add(k);
        for (let i = 0; i < L.length; i++)
          for (let w = 0; w < 4; w++) {
            const b = beside(L[i], w);
            if (V.pass(L[i], w) && !seen.has(b)) {
              seen.add(b);
              L.push(b);
            }
          }
        if (L.length > 2) L.forEach(k => lost.add(k));
      }
      if (!lost.size) break;
      const cost = new Float32Array(ALL).fill(1e9),
        from = [],
        Q = [],
        walk = k => k >= 0 && !V.solid[k] && V.dry(k) && V.up[k] < 0,
        go = (k, c, a, how) => {
          if (c < cost[k]) {
            cost[k] = c;
            from[k] = [a, how];
            Q.push(k);
          }
        };
      for (let k = 0; k < ALL; k++) if (V.reach(k)) go(k, 0, -1, []);
      let end = -1;
      while (Q.length) {
        let n = 0;
        for (let i = 1; i < Q.length; i++) if (cost[Q[i]] < cost[Q[n]]) n = i;
        const [a] = Q.splice(n, 1);
        if (lost.has(a)) {
          end = a;
          break;
        }
        const c = cost[a];
        for (let w = 0; w < 4; w++) {
          const b = beside(a, w);
          if (b < 0) continue;
          if (V.pass(a, w)) go(b, c + 0.2, a, []);
          if (!walk(a)) continue;
          if (walk(b) && V.lev[a] === V.lev[b]) go(b, c + 1 + (V.t[b] !== "." ? 1 : 0), a, [[b, "t"]]);
          // steps: up, or down
          const e = beside(b, w);
          // (none before the landing stage, where they don't stay)
          if (walk(b) && walk(e) && !V.landing(b)) {
            const rise = V.lev[e] - V.lev[a];
            if (rise === 1 && V.lev[b] === V.lev[a] && V.d[b] < 0.9)
              go(e, c + 5, a, [
                [b, "r"],
                [e, "t"],
              ]);
            if (rise === -1 && V.lev[b] === V.lev[e])
              go(e, c + 5, a, [
                [b, "r"],
                [e, "t"],
              ]);
          }
          // a bridge
          if (V.lev[b] < 0) {
            const over = [];
            let e = b;
            while (e >= 0 && V.lev[e] < 0 && over.length < 7) {
              over.push([e, "b"]);
              e = beside(e, w);
            }
            if (walk(e) && V.lev[e] === V.lev[a]) go(e, c + 4 + over.length, a, [...over, [e, "t"]]);
          }
        }
      }
      if (end < 0) break;
      let { g, t } = map;
      const was = g + t;
      for (let k = end; k >= 0 && from[k]; k = from[k][0])
        for (const [b, how] of from[k][1]) {
          t = put(t, b, ".");
          if (how !== "t") g = put(g, b, how);
        }
      if (was === g + t) break;
      map = Object.assign({}, map, { g, t });
    }
    return map;
  };

  // q: the island; o: {seed, hills, water, woods: each 0 to 1}
  const make = (q, out, o) => {
    const r = dice(o.seed * 7 + 3),
      far = { x: 0, z: 0, r: q.r, p: q.p },
      d = Array.from({ length: ALL }, (_, k) => out(far, ...middle(k))),
      each = f => Array.from({ length: ALL }, (_, k) => f(k, k % N, Math.floor(k / N))),
      around = (L, k) => WAYS.map((_, w) => L[beside(k, w)] || 0);
    // a lake, and a river or two from it or from the hills down to the sea
    let g = each(() => ".");
    const wet = (a, b, w) => {
      for (let i = 0; i < w; i++)
        for (let j = 0; j < w; j++) {
          const k = a + i + (b + j) * N;
          if (a + i < N && b + j < N && k >= 0) g[k] = "w";
        }
    };
    const rivers = o.water < 0.12 ? 0 : o.water < 0.7 ? 1 : 2,
      a0 = r() * 6.28;
    if (o.water > 0.3) {
      const e = q.r * (0.1 + r() * 0.22),
        x = Math.cos(a0) * e,
        z = Math.sin(a0) * e,
        w = q.r * (0.1 + o.water * 0.16);
      g = each(k => {
        const [a, b] = middle(k);
        return Math.hypot(a - x, b - z) < w * (0.75 + 0.5 * noise(o.seed + 5, k % N, Math.floor(k / N), 4)) ? "w" : ".";
      });
      if (!g.includes("w")) g[cellAt(x, z)] = "w";
    }
    for (let n = 0; n < rivers; n++) {
      const e = o.water > 0.3 ? q.r * 0.16 : q.r * 0.35;
      let x = Math.cos(a0) * e,
        z = Math.sin(a0) * e,
        // (never out by the landing stage)
        w = Math.atan2(-Math.cos(q.dock), -Math.sin(q.dock)) + (r() - 0.5) * 2.2 + n * 1.9;
      const wide = o.water > 0.5 ? 2 : 1,
        want = w;
      for (let s = 0; s < 60 && out(far, x, z) < 1.12; s++) {
        const k = cellAt(x, z);
        if (k < 0) break;
        wet(k % N, Math.floor(k / N), wide);
        w += (r() - 0.5) * 0.9 + (want - w) * 0.25;
        x += Math.cos(w) * C * 0.6;
        z += Math.sin(w) * C * 0.6;
      }
    }
    const wetBy = (a, b) => {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (g[a + i + (b + j) * N] === "w") return true;
      return false;
    };
    // the land by the water lies low, and so does what is about the house, and the way up to it from the landing stage
    const flat = "0".repeat(ALL),
      none = ".".repeat(ALL),
      plain = shape(Object.assign({}, q, { map: { ...(q.map || {}), g: none, u: flat, t: none } }), out).see.yard,
      low1 = each((k, a, b) => {
        if (plain[k]) g[k] = ".";
        const [x, z] = middle(k),
          front = x * Math.sin(q.dock) + z * Math.cos(q.dock) > 0,
          side = Math.abs(x * Math.cos(q.dock) - z * Math.sin(q.dock));
        return (front && side < 9) || plain[k] || around(plain, k).includes(1) || wetBy(a, b) ? 1 : 0;
      });
    // tablelands: where the noise is high, and higher toward the middle; slivers taken off, so that a wall is long enough for steps
    let u = each(() => 0);
    for (let l = 1; l <= TOP; l++) {
      // (so much of the land as was wished for, the highest of it)
      const lift = each(
          (k, a, b) => noise(o.seed + 11, a + 90, b + 90, 9) * 0.75 + 0.5 * (1 - d[k]) - (u[k] < l - 1 ? 9 : 0),
        ),
        inland = each(k => k).filter(k => !low1[k] && d[k] < (l === 1 ? 0.76 : 0.6)),
        over = inland.map(k => lift[k]).sort((a, b) => b - a)[
          Math.floor(inland.length * o.hills * (l === 1 ? 0.7 : 0.4))
        ];
      let L = each(k =>
        o.hills > 0.02 && !low1[k] && d[k] < (l === 1 ? 0.76 : 0.6) && lift[k] > Math.max(-1, over) ? 1 : 0,
      );
      for (let n = 0; n < 3; n++) L = each(k => (around(L, k).reduce((s, v) => s + v, 0) >= (L[k] ? 2 : 3) ? 1 : 0));
      if (l > 1)
        L = each((k, a, b) => {
          // (and a ledge all round, two wide, to walk on)
          for (let i = -2; i <= 2; i++)
            for (let j = -2; j <= 2; j++) if (L[k] && u[a + i + (b + j) * N] !== l - 1) return 0;
          return L[k];
        });
      u = u.map((v, k) => v + L[k]);
    }
    // (what that left of a tableland may be a sliver now, or lie right at the foot of the next)
    for (let n = 0; n < 5; n++) {
      u = u.map((v, k) => (v > 0 && around(u, k).filter(w => w >= v).length < 2 ? v - 1 : v));
      u = each((k, a, b) => {
        let v = u[k];
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) v = Math.min(v, (u[a + i + (b + j) * N] || 0) + 1);
        return v;
      });
    }
    // what grows: big things in woods, small ones wherever the noise says
    const G = q.grow,
      big = ["trees", "autumn", "pines", "snowy", "palms"].filter(k => G[k]),
      low = ["bushes", "flowers", "grass", "mushrooms"].filter(k => G[k]),
      hard = ["crystals", "rocks"].filter(k => G[k]);
    let left = STORE;
    const t = each(() => "."),
      crowd = (a, b) => {
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) if ("TAPNC".includes(t[a + i + (b + j) * N] || " ")) return true;
        return false;
      },
      any = L => L[(r() * L.length) | 0],
      lots = L => L.flatMap(k => Array(G[k]).fill(k)),
      order = each(k => k).sort((a, b) => noise(o.seed + 3, a, 0, 1) - noise(o.seed + 3, b, 0, 1));
    for (const k of order) {
      if (g[k] !== "." || d[k] > 0.84) continue;
      const a = k % N,
        b = Math.floor(k / N),
        w = noise(o.seed + 29, a, b, 6),
        f = noise(o.seed + 41, a, b, 5);
      let c = "";
      // (never two close together: there is room to go between their trunks, and to be seen under their crowns)
      if (big.length && w > 0.78 - o.woods * 0.42 && r() < 0.3 + o.woods * 0.5 && !crowd(a, b)) c = any(lots(big));
      else if (hard.length && r() < 0.03) c = any(lots(hard));
      else if (low.length && f > 0.68 - o.woods * 0.34 && r() < 0.6) c = any(lots(low));
      if (!c) continue;
      const n = THINGS[LETTER[c]][1];
      if (n > left - 30) continue;
      left -= n;
      t[k] = LETTER[c];
    }
    let map = { g: g.join(""), u: u.join(""), t: t.join("") };
    if (q.map && q.map.home !== undefined) map.home = q.map.home;
    map = join(Object.assign({}, q, { map }), out);
    // a path from the landing stage to the house, or the middle of things; lamps along it if there are to be any
    const S = shape(Object.assign({}, q, { map }), out),
      V = S.see,
      yard = S.yard,
      to = yard
        ? cellAt(yard.x + Math.sin(q.dock) * (yard.h + 6), yard.z + Math.cos(q.dock) * (yard.h + 6))
        : S.open.slice().sort((a, b) => Math.hypot(...middle(a)) - Math.hypot(...middle(b)))[0];
    if (to >= 0 && V.reach(to)) {
      let { g: G1, t: T1 } = map;
      const way = [];
      for (let k = to; k !== V.root; k = V.got[k]) way.push(k);
      for (const k of way) if (V.g[k] === ".") G1 = put(G1, k, "p");
      way.forEach((k, n) => {
        if (!G.lamps || n % (G.lamps > 1 ? 2 : 4)) return;
        const s = [0, 1, 2, 3]
          .map(w => beside(k, w))
          .find(b => !way.includes(b) && !V.landing(b) && V.g[b] === "." && V.dry(b) && V.lev[b] === V.lev[k]);
        if (s !== undefined) T1 = put(T1, s, "L");
      });
      // (a lamp may stand in some other way now)
      map = join(Object.assign({}, q, { map: Object.assign({}, map, { g: G1, t: T1 }) }), out);
    }
    return clean(map);
  };
  return {
    N,
    C,
    ALL,
    STEP,
    TOP,
    STORE,
    WAYS,
    GROUND,
    THINGS,
    LETTER,
    clean,
    spent,
    cabin,
    shape,
    join,
    make,
    cellAt,
    middle,
    beside,
    put,
  };
})();
