// An island as squares of a map, the way old online games kept their worlds: 64 × 64 tiles to a square, each with a height at its corner, a ground, what is laid over that and what holds there, and beside them a list of whatever stands on it. The layout is that of GridFrame in FieldEngine, another project of ours (named layers over one grid, placed things apart from them); nothing in it is out of a game. People walk where they like and never from tile to tile. Hearth Isle is one (hearthgrid.js); the others are to follow (docs/rfcs/island-maps.md). Author: Cog.
//   {grid: 1, tile, unit, squares, things}
//     tile    how wide a tile is; unit: what one step of height is
//     squares [{at: [a, b], height, ground, over, shape, flags}]: square a, b lies from a × 64 tiles east of the island's middle and b × 64 south of it. Each layer is 64 rows of 64, the northern first
//       height  numbers with a space between: how high the north-west corner of each tile is, in units. The other three corners are its neighbours', so that slopes meet and squares join
//       ground  . sea floor, w wet sand, s sand, g grass. Where two meet they run into one another
//       over    . nothing, p a path
//       shape   how much of the tile `over` covers: . all of it, or half: 0 the half about its north-west corner, 1 north-east, 2 south-east, 3 south-west
//       flags   a digit in hex, added up: 1 to be kept clear (ways, doorways and what somebody needs room for), 2 water
//     things  [[kind, x, z, size, way it looks, more]], x and z in tiles from the middle: tree, bush, flower, grass (more: colour), lamp, sign (more: what it says), and models by their names (w_bench)
"use strict";
const GRID = (() => {
  const N = 64,
    DEEP = -11, // (as deep as the sea is anywhere)
    KEEP = 1,
    WET = 2,
    LAYERS = { ground: ".wsg", over: ".p", shape: ".0123", flags: "0123456789abcdef" },
    // how far round it a thing takes the tiles for itself, in tiles
    ROOM = { tree: 3, bush: 1.2, flower: 0.4, grass: 0.4, lamp: 0.5, sign: 1.6 },
    MODELS = { w_flag: 0.7, w_bench: 1.6, w_beehive: 1, w_scarecrow: 1, w_well: 2.2, w_picnic: 2.4, w_swing: 3 },
    roomOf = t =>
      Object.hasOwn(ROOM, t[0]) ? ROOM[t[0]] : Object.hasOwn(MODELS, t[0]) ? MODELS[t[0]] : 2 * (t[3] || 1);

  // what is wrong with a map, in words; an empty list: nothing
  const check = m => {
    const no = [];
    if (!m || m.grid !== 1) return ["it isn't a map of this kind (grid: 1)"];
    if (!(m.tile > 0) || !(m.unit > 0)) no.push("tile and unit are numbers above nothing");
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
        if (Array.isArray(q[k]) && q[k].length === N && q[k].every(r => typeof r === "string")) return q[k];
        no.push(who + k + ": " + N + " rows");
        return [];
      };
      rows("height").forEach((r, b) => {
        const v = r.split(" ");
        if (v.length !== N || !v.every(s => /^-?\d{1,4}$/.test(s)))
          no.push(who + "height, row " + b + ": " + N + " whole numbers with a space between");
      });
      for (const k in LAYERS)
        rows(k).forEach((r, b) => {
          if (r.length !== N || [...r].some(c => !LAYERS[k].includes(c)))
            no.push(who + k + ", row " + b + ": " + N + " of " + LAYERS[k]);
        });
    });
    m.things.forEach((t, n) => {
      if (!Array.isArray(t) || typeof t[0] !== "string" || !t.slice(1, 5).every(Number.isFinite) || t.length < 5)
        return no.push("thing " + n + ": [kind, x, z, size, way it looks, more]");
      if (t[0] === "sign" && !(typeof t[5] === "string" && t[5].trim()))
        no.push("thing " + n + ", a sign: what it says");
      if ((t[0] === "tree" || t[0] === "flower") && !/^#[0-9a-f]{6}$/i.test(t[5]))
        no.push("thing " + n + ", a " + t[0] + ": its colour, #rrggbb");
    });
    return no;
  };

  const read = m => {
    const wrong = check(m);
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
        for (const k in layer) for (let a = 0; a < N; a++) layer[k][to + a] = q[k][b][a];
      }
    // a, b: a tile, counted from the north-west corner of it all
    const inside = (a, b) => a >= 0 && b >= 0 && a < W && b < H,
      up = (a, b) => (inside(a, b) ? height[a + b * W] : DEEP),
      get = (k, a, b) => (inside(a, b) ? layer[k][a + b * W] : k === "flags" ? "2" : "."),
      tileAt = (x, z) => [Math.floor(x / T) - a0, Math.floor(z / T) - b0],
      // a tile is two triangles, cut from north-east to south-west unless half of it is a path that wants it the other way
      cross = (a, b) => "13".includes(get("shape", a, b));
    // how high the ground is: just as it is drawn
    const h = (x, z) => {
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
        over: get("over", a, b),
        keep: !!(flags & KEEP),
        wet: !!(flags & WET),
        thing: mine.get([a + a0, b + b0] + "") || null,
      };
    };
    // X, Z: where the island's middle is; R: how far out it is drawn; paint(ground, x, z, y): [its colour, what the ground is drawn as]
    const draw = (M, X, Z, R, paint) => {
      M.lands.push([X, Z, 0, R, (x, z) => h(x - X, z - Z)]);
      const corner = (a, b) => {
        const x = X + (a + a0) * T,
          z = Z + (b + b0) * T,
          y = up(a, b),
          n = b3.norm([up(a - 1, b) - up(a + 1, b), 2 * T, up(a, b - 1) - up(a, b + 1)]),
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
          if (Math.hypot((a + a0 + 0.5) * T, (b + b0 + 0.5) * T) > R) continue;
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
    };
    const kind = k => m.things.filter(t => t[0] === k);
    return { map: m, T, h, look, tiles, draw, kind };
  };

  const laid = {};
  // an island of the plan (land2.js) as its map has it: what others ask the plan for is on the map
  const lay = (id, m, plan) => {
    const g = (laid[id] = read(m)),
      at = t => [t[1] * m.tile, t[2] * m.tile];
    plan.signs = g.kind("sign").map(t => [t[5], ...at(t)]);
    plan.lamps = g.kind("lamp").map(at);
    plan.props = m.things.filter(t => !Object.hasOwn(ROOM, t[0])).map(t => [t[0], ...at(t), t[3], t[4]]);
    return g;
  };
  return { N, KEEP, WET, ROOM, roomOf, check, read, lay, of: id => laid[id] || null };
})();
