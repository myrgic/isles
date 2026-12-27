// A map of an island: what the ground is, how high it lies and what stands on it, cell by cell, for those a player raises (made.js, mapper.js). The ways of it are those of the map maker that Vroku, Rivet and wingnut made for the Oracles: ground laid in a grid, tablelands in levels with steps up them, rivers and lakes with bridges, woods out of noise from a seed, a walk over all of it to see that one can get there. Nothing of a game's own maps, tiles or names is in it. Author: Cog.
// It is kept and sent as squares of a map like any other island (grid.js says how): one square of N × N tiles, each C wide, a tile's middle on every whole number. How high the ground lies by itself follows from the island's outline, so there is no `height` in it. `clean` writes it so, and takes it in the letters it was kept in till 2026-12-26 as well. To work on, `cells` gives those letters, whichever it is:
//   cells  {g, u, t: strings of N × N letters, row by row; home: the cell where the house stands}   (in a file each may be a list of its N rows instead)
//     g  the ground: . the island's own, s sand, p a path, v paving, w water, b water with a bridge over it, r steps (up to whatever lies one level higher beside them)
//     u  how high: 0, 1 or 2 levels
//     t  what stands there: . nothing, or one of THINGS
// It is data: `clean` is where all of it comes in. `shape` works out the rest, and land.js, isles.js and mapper.js ask that. In here places are from the island's middle.
// all of it for a square of N tiles. There are two of them, below
const MAP_KIT = N => {
  const C = 5,
    MID = (N - 1) / 2,
    ALL = N * N,
    STEP = 6, // how high a level is: more than anybody steps up
    BED = -3.6, // how deep a river is: too deep to wade, too shallow for a boat
    SEA = -1.6,
    TOP = 2,
    { WAYS } = RELIEF,
    { cellAt, middle, beside } = RELIEF.lattice(N, C);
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
    // what they are called in the list of things of a map
    KIND = {
      T: "tree",
      A: "autumn",
      P: "pine",
      N: "snowy",
      C: "palm",
      B: "bush",
      F: "flower",
      G: "grass",
      M: "mushroom",
      K: "crystal",
      R: "rock",
      L: "lamp",
    },
    LETTERS = Object.fromEntries(Object.entries(KIND).map(([c, k]) => [k, c])),
    STORE = N > 27 ? 900 : 420; // (so that nobody's island is more than a page can draw)
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    // (from a to b, whichever is more)
    sm = (a, b, v) => {
      const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };

  // a map as letters, whatever its width, as wide as this: about the same middle, with nothing where there was none, and what lies outside left out
  const fits = new WeakMap(),
    fit = o => {
      if (!o || !o.g || o.g.length === ALL) return o;
      if (!fits.has(o)) {
        const W = Math.sqrt(o.g.length),
          by = (W - N) / 2,
          from = k => {
            const a = (k % N) + by,
              b = Math.floor(k / N) + by;
            return a < 0 || b < 0 || a >= W || b >= W ? -1 : a + b * W;
          },
          each = (s, no) => Array.from({ length: ALL }, (_, k) => s[from(k)] || no).join(""),
          m = { g: each(o.g, "."), u: each(o.u, "0"), t: each(o.t, ".") },
          a = (o.home % W) - by,
          b = Math.floor(o.home / W) - by;
        if (o.home >= 0 && a >= 0 && b >= 0 && a < N && b < N) m.home = a + b * N;
        fits.set(o, m);
      }
      return fits.get(o);
    };
  const row = (s, ok) => {
    let o = "";
    for (let k = 0; k < ALL; k++) o += ok(s[k]) ? s[k] : "";
    return o.length === ALL ? o : null;
  };
  // the letters of a map that is kept as squares, or null
  const unfold = m => {
    if (!Array.isArray(m.things) || m.things.length > ALL * 2 || GRID.check(m).length) return null;
    const [q, more] = m.squares;
    if (more || m.tile !== C || q.at + "" !== "0,0" || !m.from || m.from.some(v => v !== -N / 2)) return null;
    const at = (k, a, b) => ((q[k] || [])[b] || "")[a] || ".",
      each = f => Array.from({ length: ALL }, (_, k) => f(k % N, Math.floor(k / N))).join(""),
      // (which cell a place in tiles lies in)
      cell = (x, z) => cellAt(x * C, z * C),
      t = Array(ALL).fill(".");
    for (const [kind, x, z] of m.things) {
      const k = cell(x, z);
      if (k >= 0 && t[k] === "." && has(LETTERS, kind)) t[k] = LETTERS[kind];
    }
    const o = {
        g: each((a, b) => {
          const over = at("over", a, b);
          return over !== "." ? over : "sw".includes(at("ground", a, b)) ? "s" : ".";
        }),
        u: each((a, b) => at("level", a, b).replace(".", "0")),
        t: t.join(""),
      },
      home = Array.isArray(m.home) && m.home.length === 2 && m.home.every(Number.isFinite) ? cell(...m.home) : -1;
    if (home >= 0) o.home = home;
    return o;
  };
  const cells = m => fit(MAPS.cells(m));
  // and back. (Rows end where nothing more is in them)
  const fold = ({ g, u, t, home }) => {
    const rows = f =>
        Array.from({ length: N }, (_, b) =>
          Array.from({ length: N }, (_, a) => f(a + b * N))
            .join("")
            .replace(/\.+$/, ""),
        ),
      place = k => middle(k).map(v => v / C),
      m = {
        grid: 1,
        tile: C,
        from: [-N / 2, -N / 2],
        squares: [
          {
            at: [0, 0],
            ground: rows(k => (g[k] === "s" ? "s" : ".")),
            over: rows(k => (g[k] === "s" ? "." : g[k])),
            level: rows(k => (u[k] === "0" ? "." : u[k])),
          },
        ],
        things: [...t].flatMap((c, k) => (c === "." ? [] : [[KIND[c], ...place(k)]])),
      };
    if (home !== undefined) m.home = place(home);
    return m;
  };
  // a map as it was kept before it was squares, looked through; null if it isn't one
  const old = q => {
    if (!q || typeof q !== "object") return null;
    // (whoever writes a map by hand may give its rows one below the other, as a list)
    const m = Object.assign({}, q);
    for (const k of ["g", "u", "t"])
      if (Array.isArray(m[k]) && m[k].length === N && m[k].every(s => typeof s === "string" && s.length === N))
        m[k] = m[k].join("");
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
  const clean = m => {
    const o = m && typeof m === "object" ? old(MAPS.cells(m)) : null;
    return o && fold(o);
  };
  const spent = t => [...t].reduce((n, c) => n + (c === "." ? 0 : THINGS[c][1]), 0);

  // how large the house is that somebody has put on their island: the size of its model, and that model's width and depth
  const cabin = q => {
    const two = q.grow.cabin === 2;
    // (a hut is as small wherever it stands)
    if (q.grow.cabin === 3) return { two, size: 0.5, W: 64, D: 50, front: 6 };
    return {
      two,
      // (how far before its door the ground is kept clear)
      front: 9,
      // (on a small island a small one, or there is no room for it)
      size: Math.min(two ? 0.74 : 0.8, (two ? 0.4 : 0.47) + (q.r - 36) * 0.012),
      W: two ? 80 : 64,
      D: two ? 54 : 50,
    };
  };

  // ---- all that follows from a map. q: the island as it is kept; out: how far out a place is (land.js)
  const shape = (q, out) => {
    const m = cells(q.map),
      far = { x: 0, z: 0, r: q.r, p: q.p },
      dx = Math.sin(q.dock),
      dz = Math.cos(q.dock),
      d = new Float32Array(ALL),
      lev = new Int8Array(ALL), // (-1: water)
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
      const { size, W, D, front } = cabin(q),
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
        if (a < w + 5 && b > -h - 5 && b < h + front) {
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
    const S = RELIEF.over({
      N,
      C,
      SEA,
      BED,
      STEP,
      g,
      lev,
      firm,
      solid,
      sea: k => k < 0 || (d[k] > 0.97 && lev[k] >= 0),
      stood: k => t[k] !== "." && THINGS[t[k]][2] === 1,
      free: k => t[k] === "." && d[k] < 0.9,
      shown: k => d[k] < 1,
      base: (x, z) => {
        const e = out(far, x, z);
        if (e >= 1) return Math.max(-11, SEA - (e - 1) * 30);
        return SEA + 3 * sm(1, 0.8, e) + 0.22 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) * sm(0.8, 0.6, e);
      },
      root: cellAt(dx * q.r * 0.74, dz * q.r * 0.74),
      r: q.r,
    });
    return Object.assign(S, {
      home,
      yard,
      // for the page where one is made, and for what is done to a map below
      see: { ...S.see, yard: garden, t, d, solid, landing },
    });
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
    let map = cells(q.map);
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
      plain = shape(Object.assign({}, q, { map: { ...cells(q.map || {}), g: none, u: flat, t: none } }), out).see.yard,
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
    const { home } = cells(q.map) || {};
    if (home !== undefined) map.home = home;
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
    unfold,
    STEP,
    TOP,
    STORE,
    WAYS,
    GROUND,
    THINGS,
    LETTER,
    clean,
    cells,
    old,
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
};
const MAPS = (() => {
  // SMALL is as wide as islands were at first; LARGE holds the widest there may be (WIDEST in made.js). What is kept says how wide it is, and either can read it
  const SMALL = MAP_KIT(27),
    LARGE = MAP_KIT(59),
    // which of the two an island of that size wants
    of = q => (q.r > 60 ? LARGE : SMALL),
    // which of them a map was kept as, or null
    kept = m =>
      !m || typeof m !== "object"
        ? null
        : [SMALL, LARGE].find(K =>
            m.grid === undefined
              ? typeof m.g === "string"
                ? m.g.length === K.ALL
                : Array.isArray(m.g) && m.g.length === K.N
              : Array.isArray(m.from) && m.from[0] === -K.N / 2,
          ) || null,
    folded = new WeakMap(),
    // the letters of a map as wide as it was kept
    letters = m => {
      if (!m || m.grid === undefined) return m;
      if (!folded.has(m)) {
        const K = kept(m);
        folded.set(m, K && K.unfold(m));
      }
      return folded.get(m);
    };
  // (what needs an island goes by its size, and what needs a map by that)
  return {
    ...SMALL,
    of,
    cells: letters,
    clean: m => {
      const K = kept(m);
      return K && K.clean(m);
    },
    shape: (q, ...a) => of(q).shape(q, ...a),
    join: (q, ...a) => of(q).join(q, ...a),
    make: (q, ...a) => of(q).make(q, ...a),
  };
})();
