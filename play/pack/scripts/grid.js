// An island as squares of a map, the way old online games kept their worlds: 64 × 64 tiles to a square, each with a height at its corner, a ground, what is laid over that and what holds there, and beside them a list of whatever stands on it. The layout is that of GridFrame in FieldEngine, another project of ours (named layers over one grid, placed things apart from them); nothing in it is out of a game. People walk where they like and never from tile to tile. All of our islands are such maps, each in a file of its own (hearthgrid.js, palmgrid.js and so on; LAID in land.js names them) (docs/rfcs/island-maps.md). Author: Cog.
//   {grid: 1, tile, unit, from, squares, things}
//     tile    how wide a tile is; unit: what one step of height is
//     from    [x, z] in tiles from the island's middle: where the north-west corner of square 0, 0 lies. Left out: in the middle itself
//     squares [{at: [a, b], height, ground, over, shape, flags}]: square a, b lies from a × 64 tiles east of the island's middle and b × 64 south of it. Each layer is 64 rows of 64, the northern first. A row may end early, and rows and whole layers be left out: what isn't there is `.`, but for the height
//       height  numbers with a space between: how high the north-west corner of each tile is, in units. The other three corners are its neighbours', so that slopes meet and squares join. It is all there or not at all: without it the ground lies as the island's outline has it (the islands players make, map.js)
//       level   . or 1, 2: whole levels on top of that, with a cliff where two meet
//       ground  . whatever is there by itself (the sea floor; on an island with an outline its own grass and beach), w wet sand, s sand, g grass. Where two meet they run into one another
//       over    . nothing, p a path, v paving, w water, b water with a bridge over it, r steps up to the level beside them
//       shape   how much of the tile `over` covers: . all of it, or half: 0 the half about its north-west corner, 1 north-east, 2 south-east, 3 south-west
//       flags   a digit in hex, added up: 1 to be kept clear (ways, doorways and what somebody needs room for), 2 water
//     things  [[kind, x, z, size, way it looks, more]], x and z in tiles from the middle, and what comes after them only if it is needed: tree, willow, flower, grass (more: colour), bush (more: the colour of its berries, and after that the colour of its leaves), autumn, pine, snowy, palm (the way it leans; more: how far, 0 to 0.35), coconut, mushroom, toadstool, crystal (more: colour), rock (more: how high), drift (of snow), gear and bolt (Loose End; more: colour, and for a bolt how deep it sits), lamp, sign (more: what it says), and models by their names (w_bench)
"use strict";
const GRID = (() => {
  const N = 64,
    DEEP = -11, // (as deep as the sea is anywhere)
    SEA = -1.6,
    WORKS = "wbr", // (what is dug or built, of `over`)
    KEEP = 1,
    WET = 2,
    LAYERS = { ground: ".wsg", level: ".12", over: ".pvwbr", shape: ".0123", flags: "0123456789abcdef" },
    // how far round it a thing takes the tiles for itself, in tiles
    ROOM = {
      tree: 3,
      palm: 2,
      pine: 2.5,
      willow: 3,
      coconut: 0.4,
      mushroom: 0.4,
      toadstool: 0.6,
      drift: 1,
      gear: 0.6,
      bolt: 0.4,
      crystal: 1.2,
      rock: 1,
      bush: 1.2,
      flower: 0.4,
      grass: 0.4,
      lamp: 0.5,
      sign: 1.6,
    },
    MODELS = { w_flag: 0.7, w_bench: 1.6, w_beehive: 1, w_scarecrow: 1, w_well: 2.2, w_picnic: 2.4, w_swing: 3 },
    roomOf = t =>
      Object.hasOwn(ROOM, t[0]) ? ROOM[t[0]] : Object.hasOwn(MODELS, t[0]) ? MODELS[t[0]] : 2 * (t[3] || 1);

  // what is wrong with a map, in words; an empty list: nothing
  const check = m => {
    const no = [];
    if (!m || m.grid !== 1) return ["it isn't a map of this kind (grid: 1)"];
    if (!(m.tile > 0) || (m.unit !== undefined && !(m.unit > 0))) no.push("tile and unit are numbers above nothing");
    if (m.from !== undefined && !(Array.isArray(m.from) && m.from.length === 2 && m.from.every(Number.isFinite)))
      no.push("from: two numbers");
    if (!Array.isArray(m.squares) || !m.squares.length) return [...no, "it has no squares"];
    if (!Array.isArray(m.things)) return [...no, "things is a list"];
    const seen = new Set();
    m.squares.forEach((q, n) => {
      const who = "square " + n + ", ";
      if (!q || !Array.isArray(q.at) || q.at.length !== 2 || !q.at.every(Number.isInteger))
        return no.push(who + "at: two whole numbers");
      if (seen.has(q.at + "")) no.push(who + "there is one at " + q.at + " already");
      seen.add(q.at + "");
      const rows = k => {
        if (q[k] === undefined) return [];
        if (Array.isArray(q[k]) && q[k].length <= N && q[k].every(r => typeof r === "string")) return q[k];
        no.push(who + k + ": " + N + " rows");
        return [];
      };
      if (q.height && q.height.length !== N) no.push(who + "height: " + N + " rows");
      if (q.height && !(m.unit > 0)) no.push(who + "height: the map has no unit");
      rows("height").forEach((r, b) => {
        const v = r.split(" ");
        if (v.length !== N || !v.every(s => /^-?\d{1,4}$/.test(s)))
          no.push(who + "height, row " + b + ": " + N + " whole numbers with a space between");
      });
      for (const k in LAYERS)
        rows(k).forEach((r, b) => {
          if (r.length > N || [...r].some(c => !LAYERS[k].includes(c)))
            no.push(who + k + ", row " + b + ": " + N + " of " + LAYERS[k]);
        });
    });
    m.things.forEach((t, n) => {
      if (!Array.isArray(t) || typeof t[0] !== "string" || t.length < 3 || !t.slice(1, 5).every(Number.isFinite))
        return no.push("thing " + n + ": [kind, x, z, size, way it looks, more]");
      if (t[0] === "sign" && !(typeof t[5] === "string" && t[5].trim()))
        no.push("thing " + n + ", a sign: what it says");
      if (
        /^(tree|willow|flower|pine|grass|bush|toadstool|crystal|gear|bolt)$/.test(t[0]) &&
        t[5] &&
        !/^#[0-9a-f]{6}$/i.test(t[5])
      )
        no.push("thing " + n + ", a " + t[0] + ": its colour, #rrggbb");
      if (t[0] === "bush" && t[6] && !/^#[0-9a-f]{6}$/i.test(t[6]))
        no.push("thing " + n + ", a bush: the colour of its leaves, #rrggbb");
    });
    return no;
  };

  // what has a trunk, that nobody walks through
  const TRUNK = new Set(["tree", "willow", "pine", "palm"]);
  // i: the island it is (land.js), for a map with levels, water or steps on it: from where one comes ashore follows what can be got to
  const read = (m, i = null) => {
    const wrong = check(m);
    if (!wrong.length && m.squares.some(q => !q.height)) wrong.push("it has no heights");
    // (the ground with levels on it, water in it and steps: relief.js)
    const built = !wrong.length && m.squares.some(q => q.level || (q.over || []).some(r => /[wbr]/.test(r)));
    if (built && !i) wrong.push("levels, water and steps want to know which island it is");
    if (!wrong.length && m.from) wrong.push("from isn't read here yet");
    if (wrong.length) throw new Error("a map that can't be read: " + wrong.slice(0, 5).join("; "));
    const T = m.tile,
      at = m.squares.map(q => q.at),
      [a0, b0, a1, b1] = [0, 1]
        .map(k => Math.min(...at.map(p => p[k])) * N)
        .concat([0, 1].map(k => (Math.max(...at.map(p => p[k])) + 1) * N)),
      W = a1 - a0,
      H = b1 - b0,
      height = new Float32Array(W * H).fill(DEEP),
      layer = Object.fromEntries(Object.keys(LAYERS).map(k => [k, new Array(W * H).fill(k === "flags" ? "2" : ".")]));
    for (const q of m.squares)
      for (let b = 0; b < N; b++) {
        const to = q.at[0] * N - a0 + (q.at[1] * N - b0 + b) * W;
        q.height[b].split(" ").forEach((v, a) => (height[to + a] = v * m.unit));
        for (const k in layer) {
          const row = (q[k] && q[k][b]) || "";
          for (let a = 0; a < N; a++) layer[k][to + a] = row[a] || (k === "flags" ? "0" : ".");
        }
      }
    // a, b: a tile, counted from the north-west corner of it all
    const inside = (a, b) => a >= 0 && b >= 0 && a < W && b < H,
      up = (a, b) => (inside(a, b) ? height[a + b * W] : DEEP),
      get = (k, a, b) => (inside(a, b) ? layer[k][a + b * W] : k === "flags" ? "2" : "."),
      tileAt = (x, z) => [Math.floor(x / T) - a0, Math.floor(z / T) - b0],
      // a tile is two triangles, cut from north-east to south-west unless half of it is a path that wants it the other way
      cross = (a, b) => "13".includes(get("shape", a, b));
    if (built && (a0 !== -W / 2 || b0 !== a0 || W !== H))
      throw new Error("a map that can't be read: levels, water and steps want a square map about the island's middle");
    // how high the ground is by itself: just as it is drawn
    const flat = (x, z) => {
      const [a, b] = tileAt(x, z),
        u = x / T - a0 - a,
        v = z / T - b0 - b,
        nw = up(a, b),
        ne = up(a + 1, b),
        se = up(a + 1, b + 1),
        sw = up(a, b + 1);
      if (cross(a, b)) return u > v ? nw + (ne - nw) * u + (se - ne) * v : nw + (se - sw) * u + (sw - nw) * v;
      return u + v < 1 ? nw + (ne - nw) * u + (sw - nw) * v : se + (sw - se) * (1 - u) + (ne - se) * (1 - v);
    };
    // whether a tile is water by itself
    const wetAt = k => {
      const a = k % W,
        b = Math.floor(k / W);
      return !!(parseInt(get("flags", a, b), 16) & WET) || flat((a + a0 + 0.5) * T, (b + b0 + 0.5) * T) <= SEA + 0.5;
    };
    // what is to be kept as it is: as its map says, and where an island has cliffs of its own beside it (land.js, `firm`)
    const kept = (a, b) => !!(parseInt(get("flags", a, b), 16) & KEEP) || !!(i && i.firm && i.firm(a + a0, b + b0));
    // what follows from levels, water, bridges and steps on this ground (relief.js). q: the island; over, level: a letter for each tile; stood(k): does something with a trunk stand there
    const rise = (q, over, level, stood) => {
      const n = W * W,
        lev = new Int8Array(n),
        g = over.map(c => (WORKS.includes(c) ? c : ".")),
        wet = Uint8Array.from({ length: n }, (_, k) => wetAt(k)),
        firm = Uint8Array.from(layer.flags, (f, k) => (kept(k % W, Math.floor(k / W)) ? 1 : 0));
      for (let k = 0; k < n; k++) lev[k] = "wb".includes(g[k]) ? -1 : +level[k] || 0;
      const sea = k => k < 0 || (!!wet[k] && lev[k] >= 0),
        S = RELIEF.over({
          N: W,
          C: T,
          SEA,
          BED: -3.6,
          STEP: 6,
          r: q.core || q.r,
          root: RELIEF.lattice(W, T).cellAt(q.dx * (q.core || q.r) * 0.74, q.dz * (q.core || q.r) * 0.74),
          g,
          lev,
          firm,
          solid: new Uint8Array(n),
          base: flat,
          sea,
          stood,
          free: k => !stood(k),
          shown: k => !sea(k),
          rounded: false,
          // (as high as the higher bank, and never in the water)
          over: (k, lie, to) => {
            const at = k => {
              const [x, z] = S.middle(k);
              return lie(S.see.lev[k], x, z);
            };
            return Math.max(SEA + 2.4, 0.15 + (to ? Math.max(at(to[0]), at(to[1])) : flat(...S.middle(k))));
          },
          wild: k => k >= 0 && !wet[k] && !stood(k),
        }),
        touch = new Uint8Array(n);
      for (let k = 0; k < n; k++)
        if (lev[k] || g[k] !== ".")
          for (let b = -1; b <= 1; b++)
            for (let a = -1; a <= 1; a++) if (inside((k % W) + a, Math.floor(k / W) + b)) touch[k + a + b * W] = 1;
      // wet: is there water; touch: the tiles that lie otherwise than the ground does by itself, and those beside them
      return Object.assign(S, { wet: lev.includes(-1), touch });
    };
    let S = null;
    if (built) {
      const trunks = new Set();
      for (const t of m.things)
        if (TRUNK.has(t[0]) || t[6] === "hard") trunks.add(Math.floor(t[1]) - a0 + (Math.floor(t[2]) - b0) * W);
      S = rise(i, layer.over, layer.level, k => trunks.has(k));
    }
    const h = S ? S.h : flat;
    // whose a tile is: the first thing whose room it lies in
    const mine = new Map();
    const tiles = t => {
      const r = roomOf(t),
        out = [];
      for (let b = Math.floor(t[2] - r); b <= t[2] + r; b++)
        for (let a = Math.floor(t[1] - r); a <= t[1] + r; a++)
          if ((a === Math.floor(t[1]) && b === Math.floor(t[2])) || Math.hypot(a + 0.5 - t[1], b + 0.5 - t[2]) <= r)
            out.push(a + "," + b);
      return out;
    };
    for (const t of m.things) for (const k of tiles(t)) if (!mine.has(k)) mine.set(k, t);
    const look = (x, z) => {
      const [a, b] = tileAt(x, z),
        flags = parseInt(get("flags", a, b), 16);
      return {
        tile: [a + a0, b + b0],
        h: h(x, z),
        ground: get("ground", a, b),
        level: get("level", a, b),
        over: get("over", a, b),
        keep: kept(a, b),
        wet: !!(flags & WET),
        thing: mine.get([a + a0, b + b0] + "") || null,
      };
    };
    // X, Z: where the island's middle is; R: how far out it is drawn; paint(ground, x, z, y): [its colour, what the ground is drawn as]
    // cliff, wood: the colours of a cliff, from its edge down, and of bridges
    // mine(a, b): whether a tile is drawn here at all, lean(x, z): which way the ground leans at a corner, from the island's middle; both only where something else is drawn beside it (oldland.js)
    const draw = (M, X, Z, R, paint, { cliff, wood, mine = null, lean = null } = {}) => {
      if (!mine) M.lands.push([X, Z, 0, R, (x, z) => h(x - X, z - Z)]);
      const corner = (a, b) => {
        const x = X + (a + a0) * T,
          z = Z + (b + b0) * T,
          y = up(a, b),
          n = lean ? lean(x - X, z - Z) : b3.norm([up(a - 1, b) - up(a + 1, b), 2 * T, up(a, b - 1) - up(a, b + 1)]),
          // the ground of the four tiles that meet here, run together
          all = [
            [a - 1, b - 1],
            [a, b - 1],
            [a - 1, b],
            [a, b],
          ].map(([p, q]) => paint(get("ground", p, q), x, z, y));
        return {
          p: [x, y, z],
          n,
          c: [0, 1, 2].map(k => all.reduce((s, v) => s + v[0][k], 0) / 4),
          num: all.reduce((s, v) => s + v[1], 0) / 4,
        };
      };
      const row = b => Array.from({ length: W + 1 }, (_, a) => corner(a, b));
      const face = (q, over) => {
        const v = over ? q.map(o => paint(over, o.p[0], o.p[2], o.p[1])) : q.map(o => [o.c, o.num]);
        M.tri(
          ...q.map(o => o.p),
          v.map(o => o[0]),
          6,
          v.map(o => o[1]),
          q.map(o => o.n),
        );
      };
      let A = row(0);
      for (let b = 0; b < H; b++) {
        const B = row(b + 1);
        for (let a = 0; a < W; a++) {
          if (
            Math.hypot((a + a0 + 0.5) * T, (b + b0 + 0.5) * T) > R ||
            (S && S.touch[a + b * W]) ||
            (mine && !mine(a + a0, b + b0))
          )
            continue;
          const [nw, ne, se, sw] = [A[a], A[a + 1], B[a + 1], B[a]],
            over = get("over", a, b) === "." ? null : get("over", a, b),
            s = get("shape", a, b),
            on = k => (s === "." || s === k ? over : null);
          if (cross(a, b)) {
            face([nw, se, ne], on("1"));
            face([nw, sw, se], on("3"));
          } else {
            face([nw, sw, ne], on("0"));
            face([ne, sw, se], on("2"));
          }
        }
        A = B;
      }
      if (!S) return;
      // where it has levels, water or steps, and beside that
      const memo = new Map(),
        at = (a, b) => {
          const k = a + b * (W + 1);
          if (!memo.has(k)) memo.set(k, corner(a, b));
          return memo.get(k);
        },
        // something of the four corners about a place, run together
        blend = (x, z, f) => {
          const u = x / T - a0,
            v = z / T - b0,
            a = Math.min(W - 1, Math.max(0, Math.floor(u))),
            b = Math.min(H - 1, Math.max(0, Math.floor(v))),
            L = [at(a, b), at(a + 1, b), at(a, b + 1), at(a + 1, b + 1)].map(f),
            w = [(1 - u + a) * (1 - v + b), (u - a) * (1 - v + b), (1 - u + a) * (v - b), (u - a) * (v - b)];
          return Array.isArray(L[0])
            ? [0, 1, 2].map(n => L.reduce((s, c, i) => s + c[n] * w[i], 0))
            : L.reduce((s, c, i) => s + c * w[i], 0);
        };
      S.draw(
        M,
        { x: X, z: Z },
        {
          cliff,
          wood,
          only: k => S.touch[k] && (!mine || mine((k % W) + a0, Math.floor(k / W) + b0)),
          // (n: which corner of the tile, from the south-east round by the south-west)
          split: (k, n) => cross(k % W, Math.floor(k / W)) === (n % 2 === 0),
          part: (k, c, x, z) => {
            if (c !== ".") return c;
            const a = k % W,
              b = Math.floor(k / W),
              o = get("over", a, b),
              s = get("shape", a, b),
              u = x / T - a0 - a,
              v = z / T - b0 - b;
            if (o === "." || WORKS.includes(o)) return ".";
            if (s === ".") return o;
            if (u < 0 || v < 0 || u > 1 || v > 1) return ".";
            return s === (cross(a, b) ? (u > v ? "1" : "3") : u + v < 1 ? "0" : "2") ? o : ".";
          },
          lean: (x, z) => b3.norm(blend(x, z, c => c.n)),
          paint: (k, x, z, y, j) =>
            k === "."
              ? [blend(x - X, z - Z, c => c.c), blend(x - X, z - Z, c => c.num)]
              : paint(k === "b" ? "w" : k, x, z, y, j),
        },
      );
    };
    // the colour the ground is drawn in at a place, for what is drawn beside it: the four tiles at the corner that is nearest, run together
    const tint = (x, z, X, Z, paint) => {
      const a = Math.round(x / T) - a0,
        b = Math.round(z / T) - b0,
        q = [
          [a - 1, b - 1],
          [a, b - 1],
          [a - 1, b],
          [a, b],
        ].map(([u, v]) => paint(get("ground", u, v), X + x, Z + z, up(a, b))[0]);
      return [0, 1, 2].map(k => q.reduce((s, c) => s + c[k], 0) / 4);
    };
    const kind = k => m.things.filter(t => t[0] === k);
    // relief: what follows from its levels and its water, if it has any; rise: the same for others on this ground; flat: how high it is without them
    return { map: m, T, h, flat, look, tiles, draw, tint, kind, rise, relief: S, cross };
  };

  const laid = {};
  // an island of ours (i: as land.js has it) and its plan (land2.js), as the map has it: what others ask the plan for is on the map
  const lay = (i, m, plan) => {
    const g = (laid[i.id] = read(m, i)),
      // (most plans count toward the water and across, and lamps are where they are in the sea)
      at = t => {
        const x = t[1] * m.tile,
          z = t[2] * m.tile;
        return plan.uv ? [x * i.dx + z * i.dz, x * i.dz - z * i.dx] : [x, z];
      };
    // (with this it is asked the same as an island that a player raised)
    i.map = g.relief;
    plan.signs = g.kind("sign").map(t => [t[5], ...at(t)]);
    plan.lamps = g.kind("lamp").map(t => [i.x + t[1] * m.tile, i.z + t[2] * m.tile]);
    plan.props = m.things.filter(t => /^w_/.test(t[0])).map(t => [t[0], ...at(t), t[3], t[4]]);
    return g;
  };
  return { N, KEEP, WET, ROOM, roomOf, check, read, lay, of: id => laid[id] || null };
})();
