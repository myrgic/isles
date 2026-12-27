// What a player has changed on one of our islands (Create, Islands): kept apart from the island's own map (hearthgrid.js and so on), as a layer that lies over it. So whatever changes on the map in a later version of the game still comes through, and to have the island as it was the layer is taken off.
// It is kept and sent as {ground, grows, level}, a letter for each of the 128 × 128 tiles, row by row from the north-west, with a number before a letter that comes more than once ("340.12p"), and whatever is left out at the end is as it was:
//   ground  . as it was, g grass, s sand, p a path, v paving, w water, b water with a bridge over it, r steps up to the level beside them
//   grows   . as it was, x cleared, or one of THINGS (map.js): that, and nothing else, stands on the tile
//   level   . as it was, or how many levels it has been raised: o none, a one, b two (letters, for a number says how often)
// (`clean` drops a layer of more than LONG letters, so nobody should write one without counting runs)
// It is data: `clean` is where all of it comes in, from a save as from a friend. Houses, signs, ways and what somebody needs room for stay as they are: nothing can be laid over them or set in a way, and the ground there is neither raised nor dug. The beach isn't raised, but water may run through it.
// `kit` gives mapper.js what map.js gives it for an island that a player raised, so that one page does for both. In here places are from the island's middle.
"use strict";
const CHANGES = (() => {
  const I = B3_ISLES,
    { THINGS, GROUND } = MAPS,
    N = 2 * GRID.N, // (each of our islands is four squares, two by two about its middle)
    ALL = N * N,
    STORE = 600, // (how much may be set down on one, counted as in map.js, so that it is no more than a page can draw)
    SPAN = 240, // (and how many tiles of bridge, each of which is boards and rails)
    LOW = I.SEA + 5.2, // (higher ground isn't dug: a river lies as low as the sea)
    STEEP = 2.6, // (nor a hillside raised that rises by more than that over a tile)
    PEAK = 31, // (nor what lies higher than that by itself: isles.js looks for the ground from no higher than 44)
    TOP = MAPS.TOP,
    RAISED = "oab",
    LONG = 14000, // (the most letters of a layer that is kept)
    DRY = I.SEA + 0.5,
    has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k),
    // what grows on our maps, as the letters of map.js. What isn't in here is the island's own and stays
    LETTER = {
      tree: "T",
      willow: "T",
      pine: "P",
      palm: "C",
      bush: "B",
      flower: "F",
      grass: "G",
      mushroom: "M",
      toadstool: "M",
      crystal: "K",
      rock: "R",
      drift: "R",
      bolt: "R",
      gear: "R",
      coconut: "R",
      lamp: "L",
    },
    // and the other way round, for what a player sets down: [kind, how large at least, and at most, its colours, how many to a tile, more]
    KIND = {
      T: ["tree", 0.8, 1.2, ["#4fa348", "#66b450", "#7cc454"]],
      A: ["tree", 0.8, 1.2, ["#e08a48", "#f0b45c", "#d8603c"]],
      P: ["pine", 0.9, 1.5, ["#2f7a4c", "#3f8a53", "#4f9a5a"]],
      N: ["pine", 0.9, 1.5, ["#b4d0d8", "#d0e0e8", "#e8f0f6"]],
      C: ["palm", 0.95, 1.4],
      B: ["bush", 0.6, 1, ["", "", "#ff8aa8"]],
      F: ["flower", 1, 1, ["#fff4f8", "#ff9ab8", "#ffe070", "#b8a0ff"], 3],
      G: ["grass", 1.3, 2.7, null, 4],
      M: ["toadstool", 0.6, 1.4, ["#8af0e0", "#c8a8ff", "#ffb0e4", "#f07a6c"]],
      K: ["crystal", 0.5, 1.1, ["#7adcf0", "#b898ff", "#ff9ae0"]],
      R: ["rock", 1.4, 3, null, 1, "hard"],
      L: ["lamp", 1, 1],
    };
  const mine = id => I.L.find(i => i.id === id && !i.made && I.map(id)) || null,
    // (C: how wide a tile is there. Most are as wide as these, those of Hearth Isle half as wide again)
    wide = id => I.map(id).tile,
    middle = (k, C) => [((k % N) - N / 2 + 0.5) * C, (Math.floor(k / N) - N / 2 + 0.5) * C],
    cellAt = (x, z, C) => {
      const a = Math.floor(x / C) + N / 2,
        b = Math.floor(z / C) + N / 2;
      return a < 0 || b < 0 || a >= N || b >= N ? -1 : a + b * N;
    },
    beside = (k, w) => {
      const a = (k % N) + MAPS.WAYS[w][0],
        b = Math.floor(k / N) + MAPS.WAYS[w][1];
      return k < 0 || a < 0 || b < 0 || a >= N || b >= N ? -1 : a + b * N;
    },
    // a number for a tile, 0 to 1, the same every time
    dice = (k, n) => {
      const v = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };

  // what else wants room and isn't in the plan's `clear`: the tree of midwinter, the washing line, the compost heap. [from the island's middle, how far round]
  const ROOM = i =>
    ({
      hearth: [
        [...PLAN.hearth.TREE, 13],
        ...[0, 0.25, 0.5, 0.75, 1].map(k => [
          ...[0, 1].map(n => PLAN.hearth.LINE[n] * (1 - k) + PLAN.hearth.LINE[n + 2] * k),
          4,
        ]),
      ],
      high: [[...B3_MORE.spotOn(i, PLAN.high.HEAP).map((v, n) => v - [i.x, i.z][n]), 7]],
    })[i.id] || [];
  // where the ground is neither raised nor dug, for what lies on it runs over it: the lava of Ember Rock. The same way
  const STILL = i =>
    i.id !== "ember"
      ? []
      : [
          [0, 0, i.core * 0.3],
          ...I.LAVA.flatMap(([a0, long, , bend]) =>
            Array.from({ length: 12 }, (_, k) => {
              const u = (k + 1) / 12,
                d = i.core * (0.15 + (long - 0.15) * u),
                a = a0 + bend * Math.sin(u * 5 + a0 * 3) * u;
              return [Math.cos(a) * d, Math.sin(a) * d, 8];
            }),
          ),
        ];
  // the letters of a layer, and back
  const unroll = (s, ok) => {
    const out = new Array(ALL).fill(".");
    if (typeof s !== "string" || s.length > LONG) return out;
    let k = 0;
    for (const [, n, c] of s.matchAll(/(\d{0,5})(\D)/g))
      for (let j = n === "" ? 1 : +n; j > 0 && k < ALL; j--, k++) if (ok(c)) out[k] = c;
    return out;
  };
  const roll = L => {
    let out = "",
      end = L.length;
    while (end && L[end - 1] === ".") end--;
    for (let k = 0; k < end;) {
      let n = 1;
      while (k + n < end && L[k + n] === L[k]) n++;
      out += (n > 1 ? n : "") + L[k];
      k += n;
    }
    return out;
  };

  // an island as it is without any of this: g, t: the letters of its ground and of what grows there; keep: whether something may be set down; dry: where it is dry; paint: where the ground can be painted; u: its level; lift, dig: where it can be raised, and dug
  const bases = new Map();
  const base = id => {
    if (bases.has(id)) return bases.get(id);
    const i = mine(id),
      m = I.map(id),
      grid = GRID.read(m, i),
      C = m.tile,
      g = [],
      t = new Array(ALL).fill("."),
      d = [],
      dry = [],
      paint = [],
      keep = [],
      lift = [],
      dig = [],
      u = [],
      room = ROOM(i),
      still = STILL(i),
      houses = INDOORS.HOUSES(I).filter(h => Math.hypot(h.x - i.x, h.z - i.z) < i.r);
    for (let k = 0; k < ALL; k++) {
      const [x, z] = middle(k, C),
        q = grid.look(x, z);
      d[k] = I.out(i, i.x + x, i.z + z);
      dry[k] = !q.wet && q.h > DRY;
      // (beside the cliffs the ground is not the map's: paint there would be kept and never be seen)
      paint[k] = dry[k] && (!i.ours || i.ours(x, z));
      // (d: damp sand by the water; . the water)
      g[k] = q.over !== "." ? q.over : q.ground === "g" || q.ground === "s" ? q.ground : q.h > I.SEA ? "d" : ".";
      // (2: nothing at all; 1: nothing with a trunk, which wants more room beside a way)
      keep[k] =
        !dry[k] ||
        q.keep ||
        d[k] > 0.93 ||
        room.some(([a, b, r]) => Math.hypot(a - x, b - z) < r) ||
        houses.some(h => Math.hypot(h.x - i.x - x, h.z - i.z - z) < Math.max(h.W, h.D) * h.size * 0.6 + 6)
          ? 2
          : B3_MORE.taken(i, i.x + x, i.z + z, 1)
            ? 1
            : 0;
      u[k] = q.level === "." ? "0" : q.level;
      const h = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, b]) => grid.flat(x + (a * C) / 2, z + (b * C) / 2)),
        runs = still.some(([a, b, r]) => Math.hypot(a - x, b - z) < r),
        dug = i.spots.some(([f, a]) => Math.hypot(Math.cos(a) * f * i.r - x, Math.sin(a) * f * i.r - z) < 6);
      lift[k] = !runs && !keep[k] && d[k] < 0.8 && Math.max(...h) < PEAK && Math.max(...h) - Math.min(...h) < STEEP;
      // (out over the beach, so that a river gets to the sea)
      dig[k] =
        !runs && !dug && !q.keep && d[k] < 1.12 && Math.max(...h) < LOW && (keep[k] === 2 ? d[k] > 0.93 : !keep[k]);
    }
    for (const q of m.things) {
      const k = cellAt(q[1] * C, q[2] * C, C),
        c = has(LETTER, q[0]) && LETTER[q[0]];
      if (!c)
        for (const p of grid.tiles(q)) {
          const [a, b] = p.split(",").map(v => +v + N / 2),
            o = a + b * N;
          if (a < 0 || b < 0 || a >= N || b >= N) continue;
          keep[o] = 2;
          lift[o] = dig[o] = false;
        }
      else if (t[k] === "." || THINGS[c][2]) t[k] = c;
    }
    // (what stays, for whoever looks at it from above: from its middle, how large, and how it is turned)
    const marks = [
      ...m.things.filter(q => !has(LETTER, q[0])).map(q => [q[1] * C, q[2] * C, 2.5, q[4] || 0]),
      ...houses.map(h => [h.x - i.x, h.z - i.z, (h.W * h.size) / 2, h.yaw || 0]),
    ];
    const b = { i, m, grid, g, t, u, d, dry, paint, keep, lift, dig, marks };
    bases.set(id, b);
    return b;
  };
  // an island as it is with them: the letters of both layers
  const cells = (id, q) => {
    const b = base(id),
      over = unroll(q && q.ground, c => "gspvwbr".includes(c)),
      grows = unroll(q && q.grows, c => c === "x" || has(THINGS, c)),
      level = unroll(q && q.level, c => RAISED.includes(c));
    return {
      g: over.map((c, k) => (c === "." ? b.g[k] : c)),
      t: grows.map((c, k) => (c === "." ? b.t[k] : c === "x" ? "." : c)),
      u: level.map((c, k) => (c === "." ? b.u[k] : String(RAISED.indexOf(c)))),
    };
  };
  // and what of that is other than it was. null: nothing
  const pack = (id, { g, t, u }) => {
    const b = base(id),
      wet = g.map((c, k) => "wb".includes(c) && (b.dig[k] || c === b.g[k])),
      may = (c, k) =>
        c !== b.g[k] && ("wb".includes(c) ? wet[k] : c === "r" ? b.lift[k] : b.paint[k] && "gspv".includes(c));
    let left = STORE,
      span = SPAN;
    // (what is a bridge too many is the water under it)
    const ground = roll(g.map((c, k) => (!may(c, k) ? "." : c === "b" && --span < 0 ? "w" : c))),
      level = roll(u.map((c, k) => (c !== b.u[k] && b.lift[k] && !wet[k] ? RAISED[c] : "."))),
      grows = roll(
        t.map((c, k) => {
          if (c === b.t[k]) return ".";
          if (c === ".") return "x";
          if (
            !has(THINGS, c) ||
            wet[k] ||
            g[k] === "r" ||
            b.keep[k] > (THINGS[c][2] ? 0 : 1) ||
            (left -= THINGS[c][1]) < 0
          )
            return ".";
          return c;
        }),
      );
    // (a message to a friend holds as much as two that are full)
    if (Math.max(ground.length, grows.length, level.length) > LONG || (ground + grows + level).length > 2 * LONG)
      return undefined;
    // (a layer without levels is kept as it was before there were any)
    return ground || grows || level ? { ground, grows, ...(level ? { level } : {}) } : null;
  };
  const clean = (id, q) => (q && typeof q === "object" && mine(id) ? pack(id, cells(id, q)) || null : null);
  // all of them: {hearth: ..., palm: ...}
  const cleanAll = q => {
    const out = {};
    if (q && typeof q === "object")
      for (const i of I.L) {
        const c = has(q, i.id) && clean(i.id, q[i.id]);
        if (c) out[i.id] = c;
      }
    return out;
  };

  // the island's map with them laid over it
  const over = (id, q) => {
    const { m, t: T, u: U } = base(id),
      S = GRID.N,
      { g, t, u } = cells(id, q),
      { g: G } = base(id);
    const squares = m.squares.map(s => {
      const c = { ...s, ground: [], over: [], shape: [], level: [] };
      for (let b = 0; b < S; b++) {
        const row = {
          ground: [...s.ground[b]],
          over: [...s.over[b]],
          shape: [...s.shape[b]],
          level: [...((s.level || [])[b] || "")],
        };
        for (let a = 0; a < S; a++) {
          const k = (s.at[0] + 1) * S + a + ((s.at[1] + 1) * S + b) * N;
          if (u[k] !== U[k]) row.level[a] = u[k] === "0" ? "." : u[k];
          if (g[k] === G[k]) continue;
          const way = "pvwbr".includes(g[k]);
          row.shape[a] = ".";
          row.over[a] = way ? g[k] : ".";
          if (!way) row.ground[a] = g[k];
        }
        // (a row may have ended before that)
        if (!row.level.some(v => v && v !== ".")) row.level = [];
        for (const l in row) c[l].push(Array.from(row[l], v => v || ".").join(""));
      }
      if (!c.level.some(r => r)) delete c.level;
      return c;
    });
    const C = m.tile;
    const things = m.things.filter(q => {
      const k = cellAt(q[1] * C, q[2] * C, C);
      return !has(LETTER, q[0]) || t[k] === T[k];
    });
    t.forEach((c, k) => {
      if (c === T[k] || c === ".") return;
      const [kind, low, high, hues, many = 1, more] = KIND[c],
        [x, z] = middle(k, C);
      for (let n = 0; n < many; n++) {
        const r = j => dice(k, n * 7 + j),
          far = many > 1 ? 0.8 : 0.3,
          size = low + (high - low) * r(2),
          hue = (hues && hues[(r(3) * hues.length) | 0]) || undefined;
        // (a palm leans that much, and a rock is that high)
        const own = kind === "palm" ? r(4) * 0.6 : kind === "rock" ? size * (0.8 + r(4) * 0.6) : hue;
        things.push([kind, x / C + (r(0) - 0.5) * far, z / C + (r(1) - 0.5) * far, size, r(5) * 6.28, own, more]);
      }
    });
    return { ...m, squares, things };
  };
  // is a place one where something with a trunk grows?
  const grown = (id, q) => {
    const { t } = cells(id, q),
      C = wide(id);
    return (x, z) => {
      const c = t[cellAt(x, z, C)];
      return !!c && c !== "." && !!THINGS[c][2];
    };
  };
  // what lies there now, and all of it laid down anew. True: something is other than before, and the land has to be made again
  let laid = "{}";
  const lay = all => {
    const q = cleanAll(all),
      now = JSON.stringify(q);
    if (now === laid) return false;
    const was = JSON.parse(laid);
    laid = now;
    for (const { id } of I.L)
      if (JSON.stringify(q[id]) !== JSON.stringify(was[id])) I.relay(id, q[id] ? over(id, q[id]) : null);
    return true;
  };

  // for mapper.js. free(x, z, w): is there room there for something so wide, beside what is on the island and isn't on its map?
  const kit = (id, free = () => true) => {
    const b = base(id),
      { i } = b,
      C = wide(id),
      at = k => middle(k, C),
      no = () => false;
    // what follows from it: see map.js. Worked out once for each, for a stroke asks more than once
    const shapes = new WeakMap();
    const shape = q => {
      if (q.map && shapes.has(q.map)) return shapes.get(q.map);
      const c = cells(id, q.map),
        R = b.grid.rise(
          i,
          c.g,
          c.u.map(v => (v === "0" ? "." : v)),
          k => c.t[k] !== "." && !!THINGS[c.t[k]][2] && c.t[k] !== "K" && c.t[k] !== "L",
        ),
        S = {
          see: { ...R.see, ...c, d: b.d, yard: [], landing: no },
          lost: R.lost,
          marks: b.marks,
        };
      if (q.map) shapes.set(q.map, S);
      return S;
    };
    const stroke = (q, S, L, c, lifted = new Set()) => {
      const { g, t, u } = cells(id, q.map),
        room = (k, w) => {
          const [x, z] = at(k);
          return free(i.x + x, i.z + z, w);
        },
        V = S.see;
      let why = "",
        span = SPAN - g.filter(c => c === "b").length,
        left = STORE - t.reduce((s, c, k) => s + (c !== b.t[k] && c !== "." ? THINGS[c][1] : 0), 0);
      for (const k of L) {
        if (c === ".") {
          const [x, z] = at(k),
            o = b.t[k];
          if (o !== t[k] && o !== "." && THINGS[o][2] && !free(i.x + x, i.z + z, 1)) {
            why = "Something stands there already.";
            continue;
          }
          g[k] = b.g[k];
          t[k] = b.t[k];
          u[k] = b.u[k];
        } else if (c === "x") t[k] = ".";
        else if (c === "+" || c === "-") {
          if (lifted.has(k) || "wb".includes(g[k])) continue;
          const v = Math.max(0, Math.min(TOP, +u[k] + (c === "+" ? 1 : -1)));
          if (v === +u[k]) continue;
          if (!b.lift[k]) {
            if (b.d[k] < 1) why = "That has to stay as it is: a way, the beach, a steep hillside, or somebody's place.";
          } else if (!room(k, 2)) why = "Something stands there already.";
          else {
            lifted.add(k);
            u[k] = String(v);
          }
        } else if (c === "w") {
          if (g[k] === "w") continue;
          if (g[k] !== "b" && !b.dig[k]) {
            if (b.d[k] < 1.1)
              why = b.dry[k]
                ? "No water there: it is too high, or a way, or somebody's place."
                : "There is water there already.";
          } else if (!room(k, 2)) why = "Something stands there already.";
          else {
            if (g[k] === "b") span++;
            g[k] = "w";
            u[k] = "0";
            t[k] = ".";
          }
        } else if (c === "b") {
          if (g[k] === "b") continue;
          if (g[k] === "w" && span <= 0) {
            why = "That's as many bridges as one island holds.";
            break;
          }
          if (g[k] === "w") {
            g[k] = "b";
            span--;
          } else why = "A bridge goes over water. Paint that first.";
        } else if (c === "r") {
          if (g[k] === "r") continue;
          // (as in mapper.js: at the foot of a cliff, or cut into the edge of one)
          let ok = false;
          if (b.lift[k] && !"wb".includes(g[k]) && room(k, 2))
            for (const l of [+u[k], +u[k] - 1]) {
              if (l < 0 || ok || !MAPS.WAYS.some((_, w) => V.lev[beside(k, w)] === l + 1)) continue;
              const was = [g[k], u[k], t[k]];
              [g[k], u[k], t[k]] = ["r", String(l), "."];
              const m = pack(id, { g, t, u });
              if (m && shape({ map: m }).see.up[k] >= 0) ok = true;
              else [g[k], u[k], t[k]] = was;
            }
          if (!ok) why = "Steps want a cliff one level high in front of them, and level ground behind.";
        } else if ("gspv".includes(c)) {
          // (where there was damp sand before the water, that is what is under it)
          if (b.paint[k]) g[k] = c;
          else if ("wb".includes(g[k]) && g[k] !== b.g[k]) g[k] = b.g[k];
          else if (b.dry[k]) why = "The ground by the cliffs stays as it is.";
          else if (b.d[k] < 1.1) why = "The shore and the pools stay as they are.";
        } else if (has(THINGS, c) && t[k] !== c) {
          const [, cost, hard] = THINGS[c],
            [x, z] = at(k);
          if ("wbr".includes(g[k])) continue;
          if (b.keep[k] > (hard ? 0 : 1)) {
            if (b.d[k] < 1.1) why = "That has to stay clear: a way, a doorway, or somebody's place.";
            continue;
          }
          if (hard) {
            if (!free(i.x + x, i.z + z, "TAPNC".includes(c) ? 3 : 1.5)) {
              why = "Something stands there already.";
              continue;
            }
            // (with a wide brush what has a trunk isn't set side by side)
            let near = false;
            for (let u = -3; u <= 3 && L.length > 1; u++)
              for (let v = -3; v <= 3; v++) {
                const o = t[k + u + v * N];
                if ((u || v) && o && o !== "." && THINGS[o][2]) near = true;
              }
            if (near) continue;
          }
          const n = cost - (t[k] === "." || t[k] === b.t[k] ? 0 : THINGS[t[k]][1]);
          if (c !== b.t[k] && n > left) {
            why = "That's as much as you can set down on one island.";
            break;
          }
          if (c !== b.t[k]) left -= n;
          t[k] = c;
        }
      }
      const map = pack(id, { g, t, u });
      return map === undefined ? { map: q.map, why: "That's as much as can be changed." } : { map: map || {}, why };
    };
    return {
      N,
      C,
      ALL,
      STORE,
      ours: true,
      GROUND: { ...GROUND, ".": "As it was", g: "Grass" },
      middle: at,
      cellAt: (x, z) => cellAt(x, z, C),
      beside,
      stroke,
      cells: q => {
        const { g, t, u } = cells(id, q);
        return { g: g.join(""), u: u.join(""), t: t.join("") };
      },
      clean: q => clean(id, q) || {},
      shape,
      // is there no room for that there, whatever stands about?
      shut: (k, c) =>
        b.d[k] < 1 &&
        (has(THINGS, c)
          ? b.keep[k] > (THINGS[c][2] ? 0 : 1)
          : c === "w"
            ? !b.dig[k] && b.dry[k]
            : "+-r".includes(c) && !b.lift[k]),
      // how many tiles are other than they were
      many: q => {
        const { g, t, u } = cells(id, q);
        return g.filter((c, k) => c !== b.g[k] || t[k] !== b.t[k] || u[k] !== b.u[k]).length;
      },
    };
  };
  return {
    N,
    ALL,
    STORE,
    SPAN,
    LONG,
    KIND,
    LETTER,
    clean,
    cleanAll,
    over,
    lay,
    grown,
    kit,
    base,
    // of an island: the middle of a tile from there, and the tile a place is on
    middle: (k, id) => middle(k, wide(id)),
    cellAt: (x, z, id) => cellAt(x, z, wide(id)),
    now: () => JSON.parse(laid),
  };
})();
