// The isles: one sea with our islands in it and those a player raises (made.js), for isles.js. An arena like those of src/b3darena.js, only wide: B3_ISLES.L says where each island lies, B3_ISLES.h(x, z) how high the ground is anywhere (the sea floor too), B3_ISLES.SEA where the water stands. Author: wingnut.
// (in node only, and in one line, for area/pack.js leaves it out of the page)
// prettier-ignore
const B3_ISLES = (() => {
  const H = b3.hex,
    mix = b3.mix,
    mul = b3.mul,
    sm = (a, b, v) => (a < b ? b3.smooth(a, b, v) : 1 - b3.smooth(b, a, v)),
    TAU = Math.PI * 2,
    SEA = -1.6;
  // dock: which way the landing stage runs out from the middle; spots: where something may lie buried [how far out of its radius, which way], and what a letter says of it
  // how the lava of Ember Rock runs: [which way, how far out of its radius, half its width, how much it wanders]
  const LAVA = [
    [0.5, 0.62, 1.5, 0.35],
    [1.75, 0.5, 1.1, -0.4],
    [2.9, 0.66, 1.7, 0.3],
    [4.2, 0.46, 1.0, 0.5],
    [5.45, 0.6, 1.4, -0.35],
  ];
  // a place on an island, from its middle: [toward the water, across]
  const placeOn = (i, [u, v]) => [i.x + i.dx * u + i.dz * v, i.z + i.dz * u - i.dx * v];
  // (they have been made wider twice, and lie farther apart since. How they lay before, for what somebody had put out on them: isles.js, widen. [x, z, how wide], and what stood there: [then], [now])
  const APART2 = 1.5,
    OUT = 1.35,
    APART = 1.7,
    BEFORE = {
      hearth: [
        0,
        0,
        93,
        [
          [0, 0],
          [0, 0],
        ],
        [
          [-36, -36],
          [-72, -54],
        ],
        [
          [35, -31],
          [72, -58],
        ],
        [
          [50, 21],
          [84, 34],
        ],
        [
          [1, -27],
          [18, -88],
        ],
        [
          [19, 57],
          [24, 98],
        ],
        [
          [-32, 30],
          [-58, 64],
        ],
        [
          [-51, -3],
          [-104, -14],
        ],
        [
          [0, 80],
          [0, 146],
        ],
      ],
      palm: [-280, -124, 72],
      pine: [221, -292, 102],
      ember: [344, 110, 81],
      lantern: [-208, 280, 78],
      loose: [146, 348, 84],
      marsh: [-60, -345, 86],
      frost: [-432, 88, 82],
      high: [442, -112, 90],
    };
  // the islands that are squares of a map (grid.js)
  const LAID = { hearth: HEARTH_GRID, palm: PALM_GRID, pine: PINE_GRID, ember: EMBER_GRID, lantern: LANTERN_GRID, loose: LOOSE_GRID, marsh: MARSH_GRID, frost: FROST_GRID, high: HIGH_GRID, gold: GOLD_GRID }; // prettier-ignore
  // the dice that all share, for each of our islands: where they stand when the building of it begins, and once what grows there is up. So whatever changes on one, nothing moves on another, by night no more than by day. AFTER: where they stand when all of ours are built
  const AFTER = 1048221172,
    DICE = {
      hearth: [2795007264, 270640955],
      palm: [196008697, 2357357281],
      pine: [2028621961, 3319309916],
      ember: [2248088911, 1705511510],
      lantern: [3888310114, 1856479842],
      loose: [1311471943, 1037428255],
      marsh: [4251541914, 1178291791],
      frost: [1240271378, 1933179485],
      high: [3969780158, 738200163],
      gold: [2069395614, 4260393554],
    };
  // how far out an island with cliffs is as its map has it, by how large it was: from there on it goes on level (oldland.js)
  const OWN = 0.7;
  // what stands on them (land2.js, PLAN)
  const { WRECK, SHADE } = PLAN.palm,
    { CAMP } = PLAN.pine,
    { ARCH } = PLAN.lantern,
    { POLES, GARDEN, LINE } = PLAN.hearth;
  const L = [
    {
      id: "hearth",
      name: "Hearth Isle",
      x: 0,
      z: 0,
      r: PLAN.hearth.r,
      p: 0.4,
      dock: 0,
      sand: 0xf0dca4,
      land: 0x86cc60,
      num: 0,
      spots: [
        [0.62, 2.5, "Home is where the fire is. Behind the house, where nobody sweeps."],
        [0.7, 4.1, "Turn your back on the boat and walk till your feet get sandy."],
      ],
    },
    {
      id: "palm",
      name: "Palm Cay",
      x: -476,
      z: -211,
      r: PLAN.palm.r,
      p: 2.1,
      dock: 1.2,
      sand: 0xf8e6b4,
      land: 0xeedc9c,
      num: 1,
      spots: [
        [0.5, 3.6, "Where the coconuts fall and nobody minds."],
        [0.62, 5.4, "Ask the tallest palm. It won't answer, but dig anyway."],
      ],
    },
    {
      id: "pine",
      name: "Pinewood",
      x: 376,
      z: -496,
      r: PLAN.pine.r,
      p: 3.7,
      dock: 5.6,
      sand: 0xd8c49c,
      land: 0x5c9c58,
      num: 0,
      spots: [
        [0.12, 0, "As high as the pines go, and then look down."],
        [0.58, 2.2, "In among the pines, where it is always a bit Sunday."],
      ],
    },
    {
      id: "ember",
      name: "Ember Rock",
      x: 585,
      z: 187,
      r: PLAN.ember.r,
      p: 5.2,
      dock: 4.4,
      sand: 0x6c5a58,
      land: 0x4c3e42,
      num: 2,
      spots: [
        [0.66, 1.0, "Warm underfoot, and warmer the wrong way."],
        [0.7, 2.9, "In the lee of the smoking hill."],
      ],
    },
    {
      id: "lantern",
      name: "Lantern Reef",
      x: -354,
      z: 476,
      r: PLAN.lantern.r,
      p: 1.3,
      dock: 2.6,
      sand: 0xe4d8f0,
      land: 0x5a9a98,
      num: 0,
      spots: [
        [0.3, 4.6, "Where the lamps grew by themselves."],
        [0.6, 0.6, "Follow the glow until your shoes light up."],
      ],
    },
    {
      id: "loose",
      name: "Loose End",
      x: 248,
      z: 592,
      r: PLAN.loose.r,
      p: 0.9,
      dock: 3.53,
      sand: 0xecc8a0,
      land: 0x74b888,
      num: 0,
      spots: [
        [0.6, 0.9, "Under the big one. No, the REALLY big one."],
        [0.66, 4.0, "Righty tighty, lefty loosey, three steps and dig."],
      ],
    },
    {
      id: "marsh",
      name: "Soggy Bottom",
      x: -102,
      z: -587,
      r: PLAN.marsh.r,
      p: 2.8,
      dock: 0,
      sand: 0xc8b890,
      land: 0x7ca054,
      num: 0,
      spots: [
        [0.55, 5.5, "Behind the reeds, where the frogs keep their voices down."],
        [0.6, 0.35, "Dig where it squelches least. That's here. Just."],
      ],
    },
    {
      id: "frost",
      name: "Cold Comfort",
      x: -734,
      z: 150,
      r: PLAN.frost.r,
      p: 4.4,
      dock: 1.45,
      sand: 0xdce4f0,
      land: 0xf2f6ff,
      num: 0,
      spots: [
        [0.55, 5.0, "Under the snow. Yes, all of it is under the snow. This bit."],
        [0.6, 2.4, "Behind the hill, where the wind can't find you either."],
      ],
    },
    {
      id: "high",
      name: "High Tide",
      x: 751,
      z: -190,
      r: PLAN.high.r,
      p: 0.4,
      dock: 4.97,
      sand: 0xf0dcb4,
      land: 0x6cb454,
      num: 0,
      spots: [
        [0.78, 5.3, "By the big lamp. The other side of the big lamp."],
        [0.72, 1.9, "Where Mossy lay down once, for a year."],
      ],
    },
    {
      id: "gold",
      name: "Thunderhead",
      x: -540,
      z: -770,
      r: PLAN.gold.r,
      p: 1.3,
      dock: 0.62,
      sand: 0xf8d880,
      land: 0x8a86f4,
      num: 0,
      spots: [
        [0.72, 3.4, "Behind the stage, where the cables go. Mind the cables."],
        [0.7, 5.0, "Where the lightning likes it best. She says it's safe."],
      ],
    },
    // ---- beyond the chart: what the old ones left (oldland.js, lost.js). old: nobody lives there, nobody goes there by himself, and nothing is asked for from there; like: whose fish and whose fruit they have
    ...(typeof OLDLAND === "undefined"
      ? []
      : [
          ["crown", "The Hollow Crown", 60, -2330, 0.8, "palm", 0xf0dcb0, 0x7cb45c],
          ["ears", "The Two Listeners", -640, -2130, -0.27, "pine", 0xd8d4cc, 0x5ca86c],
          ["stair", "The Long Stair", 700, -2060, -0.5, "palm", 0xf0d8a4, 0x94b458],
        ].map(([id, name, x, z, dock, like, sand, land], k) => ({ id, name, x, z, r: OLDLAND.LAND[id].r, p: 0.4 + k * 1.9, dock, like, sand, land, num: 0, old: true, top: 96, spots: [] }))), // prettier-ignore
  ];
  // on Loose End, from its middle: [toward the water, across]
  const { MILL, BENCH, NUT } = PLAN.loose,
    HUB = 25;
  // They lay close together once, with hardly any water between them, and are written down as they lay then: APART2 is how much farther it is now from each to Hearth, and OUT for those beyond the chart
  for (const i of L) {
    const k = i.old ? OUT : APART2;
    i.was = [i.x, i.z];
    i.x = Math.round(i.x * k);
    i.z = Math.round(i.z * k);
    if (i.old) i.home = i.z;
  }
  for (const i of L) {
    i.dx = Math.sin(i.dock);
    i.dz = Math.cos(i.dock);
    i.end = i.r + 19;
    // (before anybody asks the plan for what is on the map)
    if (LAID[i.id]) i.grid = GRID.lay(i, LAID[i.id], PLAN[i.id]);
  }
  // how far out of an island a place is: 0 its middle, 1 the water's edge
  const out = (i, x, z) => {
    const dx = x - i.x,
      dz = z - i.z,
      a = Math.atan2(dz, dx),
      k = 1 + 0.09 * Math.sin(a * 2 + i.p) + 0.06 * Math.sin(a * 3 + i.p * 2.3) + 0.035 * Math.sin(a * 5 + i.p * 4);
    return Math.hypot(dx, dz) / (i.r * k);
  };
  // a landing stage goes out to where a boat floats, on either side of it: the shore of one island runs further out than another's (those somebody has made keep theirs: what lies around them was laid out by it)
  for (const i of L)
    for (const v of i.old ? [] : [15.5, -15.5]) {
      let u = i.r * 0.9;
      while (u < i.r * 1.6 && out(i, i.x + i.dx * u + i.dz * v, i.z + i.dz * u - i.dx * v) < 1.13) u++;
      i.end = Math.max(i.end, u + 30);
    }
  // an island that is made in the game (made.js): how its land rises, for one of any size
  // (none is higher than on a huge one: past that it would be a wall, and higher than anybody looks for the ground, `tall` in isles.js)
  const HIGH = r => Math.min(r, 128);
  const HILL = {
    flat: () => (d, x, z) => 0.5 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) * sm(0.8, 0.5, d),
    low: () => (d, x, z) => 2.2 * sm(0.78, 0.35, d) + 0.5 * Math.sin(x * 0.12) * Math.cos(z * 0.11) * sm(0.8, 0.5, d),
    high: r => (d, x, z) =>
      HIGH(r) * 0.176 * sm(0.72, 0.05, d) + 0.9 * Math.sin(x * 0.09) * Math.cos(z * 0.1) * sm(0.8, 0.5, d),
    peak: r => d => HIGH(r) * 0.33 * sm(0.66, 0.08, d),
  };
  // where a house stands the ground is level, and slopes to meet the rest round about. A little way back from the middle, its door to the landing stage
  const plot = q => {
    if (!q.map) return [-Math.sin(q.dock) * q.r * 0.16, -Math.cos(q.dock) * q.r * 0.16];
    const { yard } = mapped(q);
    return [yard.x, yard.z];
  };
  // what follows from an island's map (map.js), if it has one. Worked out once for each island as it is kept
  const maps = new WeakMap();
  const mapped = q => {
    if (!q.map) return null;
    let m = maps.get(q);
    if (!m) maps.set(q, (m = MAPS.shape(q, out)));
    return m;
  };
  const level = (q, up) => {
    if (!q.grow.cabin) return up;
    const [a, b] = plot(q),
      // (nobody builds on a mountain top: that one is a tableland then)
      y0 = Math.min(6.5, up(Math.hypot(a, b) / q.r, a, b));
    return (d, x, z) => {
      const k = sm(q.r * 0.68, q.r * 0.46, Math.hypot(x - a, z - b)),
        y = Math.min(up(d, x, z), 9);
      return y + (y0 - y) * k;
    };
  };
  // q: the island as it is kept; K: its kind, one of LOOKS in made.js
  const raise = (q, K) => {
    const dx = Math.sin(q.dock),
      dz = Math.cos(q.dock),
      map = mapped(q),
      // (with a map a letter names a place that one can get to)
      dig = (n, a, b) => {
        if (!map || !map.open.length) return [a, b];
        const [x, z] = map.middle(map.open[Math.floor(((q.p * 7.31 + n * 0.47) % 1) * map.open.length)]);
        return [Math.hypot(x, z) / q.r, Math.atan2(z, x)];
      };
    return {
      id: q.id,
      name: q.name,
      x: q.x,
      z: q.z,
      r: q.r,
      p: q.p,
      dock: q.dock,
      sand: parseInt(q.sand.slice(1), 16),
      land: parseInt(q.land.slice(1), 16),
      num: K.num,
      like: K.like,
      top: map
        ? 27 + map.high * MAPS.STEP
        : { flat: 27, low: 29, high: 30 + HIGH(q.r) * 0.2, peak: 30 + HIGH(q.r) * 0.3 }[q.hill],
      rise: map ? null : level(q, HILL[q.hill](q.r)),
      map,
      dx,
      dz,
      end: q.r + 19,
      made: q,
      spots: [
        [...dig(0, 0.55, (q.p * 3) % TAU), "You raised it yourself. Did you ever look under it?"],
        [...dig(1, 0.66, (q.p * 3 + 2.4) % TAU), "Where nobody has stood yet, not even you."],
      ],
    };
  };
  // where there is open water enough for one more: room for a boat between any two, and before every landing stage
  // EDGE: as far as one can sail; CHARTED: as far out as islands are made, as wide as the chart (chart.js). Both grow with the islands there are: `reach`
  const EDGE = 3560,
    CHARTED = 2700;
  let edge = EDGE,
    charted = CHARTED,
    north = 0;
  const room = (x, z, r, L, far = charted) =>
      Math.hypot(x, z) + r * 1.4 <= far &&
      L.every(
        i =>
          Math.hypot(x - i.x, z - i.z) >= r + i.r + 60 &&
          Math.hypot(x - i.x - i.dx * (i.r + 39), z - i.z - i.dz * (i.r + 39)) >= r * 1.1 + 36,
      ),
    // every such place on a grid, the nearest to x, z first
    free = (r, x, z, L) => {
      const out = [],
        // (the same points however far the sea goes)
        from = Math.ceil(-charted / 10) * 10;
      for (let u = from; u <= charted; u += 10)
        for (let v = from; v <= charted; v += 10) if (room(u, v, r, L)) out.push([u, v]);
      return out.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z));
    },
    // which way its landing stage had best run: to open water, and rather toward the others
    berth = (q, L) => {
      let best = -1e9,
        way = 0;
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * TAU,
          x = q.x + Math.sin(a) * (q.r + 44),
          z = q.z + Math.cos(a) * (q.r + 44),
          w =
            Math.min(60, charted - Math.hypot(x, z), ...L.map(i => Math.hypot(x - i.x, z - i.z) - i.r * 1.2)) -
            Math.hypot(x, z) * 0.05;
        if (w > best) {
          best = w;
          way = a;
        }
      }
      return +way.toFixed(3);
    };
  // (cut: its land is a net with ways and caves cut into it, oldland.js. Nine of those that were here before have been given one; core: how large they were, and are on their maps. What the net leaves alone is still as the map has it, and is drawn from there)
  if (typeof OLDLAND !== "undefined")
    for (const i of L) {
      const q = OLDLAND.LAND[i.id];
      if (!q) continue;
      i.cut = true;
      i.r = q.r;
      if (!q.core) continue;
      i.core = q.core;
      i.top = { palm: 60, pine: 96, ember: 76, frost: 96, marsh: 58, high: 88, gold: 110, loose: 78, lantern: 74 }[
        i.id
      ];
      // (from where its beach was, the land goes on level: there is more of it now)
      const { flat } = i.grid,
        far = (x, z) => (out(i, i.x + x, i.z + z) * i.r) / i.core;
      OLDLAND.before(i.id, {
        flat: (x, z) => {
          const k = sm(0.7, 0.8, far(x, z));
          if (!k) return flat(x, z);
          const y = lies(i, i.x + x, i.z + z);
          return k < 1 ? flat(x, z) * (1 - k) + y * k : y;
        },
        out: (x, z) => out(i, i.x + x, i.z + z),
        own: (x, z) => far(x, z) < OWN,
        map: (x, z) => i.grid.h(x, z),
      });
      // (does the map draw the ground there, or the net with the cliffs?)
      i.ours = (x, z) => OLDLAND.mine(i.id, x, z);
      // (whether a player may shape a tile of its map: changes.js)
      i.firm = (a, b) => {
        const T = OLDLAND.CELL;
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) if (!OLDLAND.mine(i.id, (a + u + 0.5) * T, (b + v + 0.5) * T)) return true;
        return false;
      };
    }
  const on = (i, x, z) => {
    if (i.cut) return OLDLAND.h(i.id, x - i.x, z - i.z);
    if (i.grid) return i.grid.h(x - i.x, z - i.z);
    if (i.map) return i.map.h(x - i.x, z - i.z);
    return lies(i, x, z);
  };
  const lies = (i, x, z) => {
    const d = out(i, x, z);
    if (d >= 1) return Math.max(-11, SEA - (d - 1) * 30);
    const y = SEA + 3 * sm(1, 0.8, d);
    return d < 0.84 && i.rise ? y + i.rise(d, x - i.x, z - i.z) * sm(0.84, 0.7, d) : y;
  };
  const h = (x, z) => {
    let y = -11;
    for (const i of L) if (Math.abs(x - i.x) < i.r * 1.7 && Math.abs(z - i.z) < i.r * 1.7) y = Math.max(y, on(i, x, z));
    return y;
  };
  // the island that is there, or whose shore is the nearest: a big one reaches past the landing stage of a small one beside it
  const at = (x, z, k = 1.35) => {
    let best = null,
      far = 1e9;
    for (const i of L) {
      const o = out(i, x, z),
        d = (o - 1) * i.r;
      if (o < k && d < far) {
        far = d;
        best = i;
      }
    }
    return best;
  };
  let byHand = false,
    left = null; // where a tree has just been left out: then it needs no trunk either
  // what grows on an island with a map, where it has a look of its own there. The grass: its blades, their tips, how many to a tuft. leaves: how many a tree has. bush: its colour, and its leaves. toadstool: its stalk, how wide that is below and above, its hat, and whether it glows by night. bright: how much brighter its pines are than their colour says, for the snow on them
  const LOOK = {
    hearth: { grass: [0x62ad48, 0xaee06a, 5] },
    palm: { grass: [0x8fae5a, 0xd9dc8a, 5] },
    pine: { grass: [0x4f8f4c, 0x8cc070, 5] },
    ember: { grass: [0x7a6a50, 0xd89050, 4], rock: 0x54464a, crystal: { hue: [1.3, 0.62, 0.25], kind: 1, n: 3 } },
    lantern: {
      grass: [0x4c8c90, 0x9ae8d8, 5],
      crystal: { glows: true, rings: true },
      toadstool: [0xe8e0f4, 0.35, 0.28, 1.7, 0.9, true],
    },
    loose: { grass: [0x4c9c78, 0xa8e4a4, 5] },
    marsh: { grass: [0x6c9440, 0xc8d878, 6], bush: [0x5c8c40, 30], toadstool: [0xf0e8d8, 0.4, 0.3, 1.8, 0.85, false] },
    frost: { grass: [0xb8d0d8, 0xffffff, 5], bush: [0x5c9c78, 20], bright: 1.6 },
    high: { grass: [0x5ca448, 0xc8e878, 5], leaves: 100, bush: [0x4c9450, 28] },
    gold: { grass: [0x6c78d0, 0xc0c8ff, 5], leaves: 110, bush: [0x7c88e0, 28] },
  };
  const O = typeof B3_ARENAS !== "undefined" ? B3_ARENAS : null,
    // (what fruit may come down of: every tree is written down as it is put up. more.js)
    trees = [],
    kinds = { leafy: "leafy", palm: "palm", pine: "pine" },
    // how much larger than in the arenas, where nobody walks beside them, and how far apart: a tree is twice as high as a person, a pine three times
    TREE = { leafy: [1.65, 17], palm: [1.6, 15], pine: [1.6, 18] },
    K =
      O &&
      Object.assign(
        {},
        O.K,
        ...Object.keys(kinds).map(k => ({
          // (false: it would stand in another's crown, and is left out. Not where somebody has planted them by hand)
          [k]: (M, x, z, s, ...a) => {
            const w = TREE[k][1];
            if (!byHand && trees.some(t => Math.hypot(t[0] - x, t[1] - z) < (w + TREE[t[2]][1]) / 2))
              return (left = [x, z]) && false;
            trees.push([x, z, k]);
            return O.K[k](M, x, z, s * TREE[k][0], ...a);
          },
        })),
      );
  // (what of the things on a map has grown there, or washed up)
  const NATURE = new Set(
    "tree willow palm pine rock drift crystal mushroom toadstool bush grass flower coconut bolt".split(" "),
  );
  // what grows on an island that is made in the game: `grow` in it says how much of each, 1 some, 2 lots
  const grow = (M, i, { f, strew, trunk, beam, r, lit }) => {
    const G = i.made.grow,
      any = L => L[(r() * L.length) | 0],
      grass = mul(H(i.land), 0.72),
      snow = H(0xeef4fa);
    // one of each
    const one = {
      trees: (x, z, y) => {
        K.leafy(M, x, z, 0.8 + r() * 0.4, mix(H(0x4fa348), H(0x7cc454), r()), { y, leaves: 120 });
        trunk(x, z, 1.2);
      },
      autumn: (x, z, y) => {
        K.leafy(M, x, z, 0.8 + r() * 0.4, any([H(0xe08a48), H(0xf0b45c), H(0xd8603c)]), { y, leaves: 120 });
        trunk(x, z, 1.2);
      },
      pines: (x, z, y) => {
        K.pine(M, x, z, 0.9 + r() * 0.7, mix(H(0x2f7a4c), H(0x4f9a5a), r()), { y, leaves: 15 });
        trunk(x, z, 1);
      },
      snowy: (x, z, y) => {
        K.pine(M, x, z, 0.9 + r() * 0.7, mix(H(0x9cc0c4), snow, 0.4 + r() * 0.6), { y, leaves: 15 });
        trunk(x, z, 1);
      },
      palms: (x, z, y) => {
        K.palm(M, x, z, 0.95 + r() * 0.5, { y });
        trunk(x, z, 0.95);
      },
      bushes: (x, z, y) =>
        K.bush(M, x, z, 0.6 + r() * 0.4, H(0x5aad4c), { y, leaves: 34, dots: r() < 0.5 ? H(0xff8aa8) : null }),
      flowers: (x, z, y) => K.flower(M, x, z, any([H(0xfff4f8), H(0xff9ab8), H(0xffe070), H(0xb8a0ff)]), y),
      grass: (x, z, y) => M.tuft(x, z, 1.3 + r() * 1.4, 5, grass, { y, tip: mix(H(i.land), H(0xf4f0a0), 0.4) }),
      mushrooms: (x, z, y) => {
        const s = 0.7 + r() * 1.1,
          c = any([H(0x8af0e0), H(0xc8a8ff), H(0xffb0e4), H(0xf07a6c)]);
        M.lathe(
          x,
          z,
          [
            [0.35 * s, y],
            [0.28 * s, y + 2.4 * s],
          ],
          7,
          H(0xf0e8e0),
        );
        M.ball(x, y + 2.3 * s, z, 1.7 * s, 1.1 * s, 1.7 * s, k => mul(c, 0.9 + k * 0.4), {
          seg: 10,
          rows: 4,
          half: true,
          kind: lit ? 1.5 : 0,
        });
      },
      crystals: (x, z, y) => {
        K.crystal(M, x, z, 0.5 + r() * 0.7, any([H(0x7adcf0), H(0xb898ff), H(0xff9ae0)]), { y, kind: lit ? 1.5 : 5 });
        trunk(x, z, 1.1);
      },
      rocks: (x, z, y) => {
        const s = 1.5 + r() * 2.6;
        M.rock(x, z, s, s * (0.8 + r() * 0.6), mix(H(0xa8a49c), H(i.sand), 0.3), { y });
        if (s > 2) trunk(x, z, s * 0.8);
      },
      lamps: (x, z, y) => {
        beam([x, y - 0.5, z], [x, y + 14, z], 0.5, 0.36, H(0x5c4a48), 0, 6);
        M.ball(x, y + 15, z, 1.35, 1.5, 1.35, lit ? [1.5, 1.1, 0.55] : [1.05, 0.95, 0.75], {
          kind: 1.5,
          seg: 8,
          rows: 5,
        });
      },
    };
    // on an island with a map, what stands in each cell of it, a little out of line; of small things a few
    if (i.map) {
      const n0 = M.stands.length,
        { t } = i.map.see;
      t.forEach((c, k) => {
        if (c === ".") return;
        const [x, z] = i.map.middle(k),
          [name] = MAPS.THINGS[c],
          n = { flowers: 4, grass: 5, mushrooms: 2 }[name] || 1,
          far = name === "lamps" ? 0 : n > 1 ? 4.4 : 1.6;
        for (let j = 0; j < n; j++) {
          const a = i.x + x + (r() - 0.5) * far,
            b = i.z + z + (r() - 0.5) * far;
          one[name](a, b, f(a, b));
        }
      });
      M.stands.length = n0;
      return;
    }
    // so many on a middling island, twice that for lots, and as thick on any up to a radius of 60. On a wider one there is more room between, or six of them would be more than a phone can hold
    const wide = (Math.min(i.r, 60) / 50) ** 2 * Math.max(1, i.r / 60),
      put = (k, n, a, b, q = 9) => G[k] && strew(Math.round(n * G[k] * wide), a, b, one[k], q);
    put("trees", 6, 0.3, 0.76, 12);
    put("autumn", 6, 0.3, 0.76, 12);
    put("pines", 11, 0.2, 0.78);
    put("snowy", 11, 0.2, 0.78);
    put("palms", 7, 0.35, 0.8);
    put("bushes", 8, 0.3, 0.78);
    put("flowers", 34, 0.15, 0.78, 4);
    put("grass", 55, 0.12, 0.8, 4);
    put("mushrooms", 11, 0.2, 0.8, 8);
    put("crystals", 9, 0.2, 0.8);
    put("rocks", 9, 0.25, 0.84);
    // lamps on posts, either side of the way up from the water, and about the middle if there are lots
    if (G.lamps) {
      const at = [];
      for (let u = i.r * 0.72; u > 6; u -= 10) for (const v of [-5.6, 5.6]) at.push([u, v]);
      if (G.lamps > 1)
        for (let k = 0; k < 7; k++)
          at.push([Math.cos(k * 0.9 + 0.45) * i.r * 0.42, Math.sin(k * 0.9 + 0.45) * i.r * 0.42]);
      for (const q of at) {
        const [x, z] = placeOn(i, q);
        one.lamps(x, z, f(x, z));
      }
    }
  };
  // the ground of an island with a map: as the others have it, and what its maker laid over that
  const mapGround = (M, i, { sand, land, path, inland, way }) => {
    const pave = mix(H(0xb4aca4), sand, 0.25),
      earth = mix(mul(land, 0.62), H(i.like === "ember" ? 0x3a2c30 : 0x9a7450), 0.62),
      soil = [mix(land, H(0xffffff), 0.06), earth, mul(earth, 0.86), mul(earth, 0.74)];
    i.map.draw(M, i, {
      wood: H(0xb8885c),
      cliff: (j, x, z) => mul(soil[j], 0.95 + 0.1 * Math.abs(Math.sin(x * 1.7 + z * 2.3))),
      paint: (k, x, z, y, j = 0) => {
        if (k === "w" || k === "b") return [mul(sand, 0.62), 1];
        if (k === "s") return [sand, 1];
        if (k === "p") return [path, 1];
        if (k === "v") return [pave, 3];
        if (k === "r") return [mul(pave, 0.84 + (j % 2) * 0.1), 0];
        const v = inland(x, z),
          w = way(x, z) && i.map.cellAt(x - i.x, z - i.z) >= 0 && (x - i.x) * i.dx + (z - i.z) * i.dz > i.r * 0.6;
        let c = mix(y < SEA + 0.5 ? mul(sand, 0.78) : sand, land, v);
        if (w) c = mix(c, path, 0.75 * v);
        return [y < -3 ? mul(c, 0.7) : c, v > 0.5 && !w ? i.num : 1];
      },
    });
  };
  if (O)
    O.A.isles = (M, t) => {
      // (the hour is said for each picture: lamps are built lit, as what gets light when it is dark, kinds 1.5 and 1.25)
      const LIT = t.flow || t.stars || t.day === 0.35,
        shining = [];
      K.sky(M, t, { clouds: 12, seed: 21, stars: 720 });
      trees.length = 0;
      const r = () => M.seed();
      // the sea, in squares, and none under dry land: a sheet that size laid close beneath the ground shows through it
      const sq = 32,
        // (as far out as there are main islands; beyond, where it is mostly water, in larger pieces as far as there are any, and at last in four, to where nobody can see its end)
        far = 1536,
        wide = far + 256 * Math.ceil((edge + 400 - far) / 256),
        wat = H(0x3f9fc8),
        quad = (x0, z0, x1, z1) =>
          M.quad(
            [x0, SEA, z1],
            [x1, SEA, z1],
            [x1, SEA, z0],
            [x0, SEA, z0],
            wat,
            3,
            pool((x0 + x1) / 2, (z0 + z1) / 2),
            [0, 1, 0],
          ),
        // (the pools of Soggy Bottom are still)
        bog = L.find(i => i.id === "marsh"),
        pool = (x, z) => (bog && out(bog, x, z) < 0.8 ? 16 : 1),
        // (about an island with a map the shore isn't where the shader looks for it, so it is told: 2 and how far off the land is. A river is narrow, and has less foam for that)
        near = L.filter(i => !i.cut && i.map && (i.made || i.map.wet)),
        // (those with cliffs and caves have the sea in them: told in the same way, in larger squares, and only near their shores)
        old = L.filter(i => i.cut),
        tell = (i, x, z) => {
          const d = i.map.shore(x - i.x, z - i.z);
          return d === null ? null : 2 + d * (1 + 1.6 * sm(1.02, 0.86, out(i, x, z)));
        },
        low = (x, z) => {
          for (const i of near) if (Math.hypot(x - i.x, z - i.z) < i.r * 1.5) return i.map.bed(x - i.x, z - i.z);
          return h(x, z);
        },
        cut = (x, z, w) => {
          let n = 0;
          for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) if (low(x + u * w, z + v * w) > SEA + 0.8) n++;
          if (n === 9) return;
          const o = old.filter(i => Math.hypot(x + w / 2 - i.x, z + w / 2 - i.z) < i.r * 1.2 + 96 + w * 0.71);
          if (o.length) {
            // (and an island without cliffs that lies this near has its shallows as well, or they would end along a square)
            const by = L.filter(
                i => !i.cut && Math.hypot(x + w / 2 - i.x, z + w / 2 - i.z) < i.r * 1.2 + 96 + w * 0.71,
              ),
              beach = (i, a, b) => (near.includes(i) && tell(i, a, b)) || 2 + (out(i, a, b) - 1) * i.r;
            const d = (a, b) =>
              Math.min(...o.map(o => OLDLAND.shore(o.id, a - o.x, b - o.z)), ...by.map(i => beach(i, a, b) - 2));
            const e = d(x + w / 2, z + w / 2),
              close = near.some(i => Math.hypot(x + w / 2 - i.x, z + w / 2 - i.z) < i.r * 1.5 + w * 0.7);
            if ((w > 8 && (n || e < 26 + w * 0.75)) || (w > 16 && e < 82 + w * 0.75) || (w > 5 && close)) {
              const q = w / 2;
              for (const [a, b] of [[x, z], [x + q, z], [x, z + q], [x + q, z + q]]) cut(a, b, q); // prettier-ignore
              return;
            }
            M.quad([x, SEA, z + w], [x + w, SEA, z + w], [x + w, SEA, z], [x, SEA, z], wat, 3, [2 + d(x, z + w), 2 + d(x + w, z + w), 2 + d(x + w, z), 2 + d(x, z)], [0, 1, 0]); // prettier-ignore
            return;
          }
          const i = near.find(i => Math.hypot(x + w / 2 - i.x, z + w / 2 - i.z) < i.r * 1.5 + w * 0.7);
          if (i && w < 5 && pool(x + w / 2, z + w / 2) === 1) {
            const T = [tell(i, x, z + w), tell(i, x + w, z + w), tell(i, x + w, z), tell(i, x, z)];
            if (!T.includes(null)) {
              M.quad([x, SEA, z + w], [x + w, SEA, z + w], [x + w, SEA, z], [x, SEA, z], wat, 3, T, [0, 1, 0]);
              return;
            }
          }
          if (((n || i) && w > 5) || (w > sq && L.some(i => Math.hypot(x + w / 2 - i.x, z + w / 2 - i.z) < i.r + w))) {
            const q = w / 2;
            cut(x, z, q);
            cut(x + q, z, q);
            cut(x, z + q, q);
            cut(x + q, z + q, q);
            return;
          }
          quad(x, z, x + w, z + w);
        };
      for (let x = -far; x < far; x += sq) for (let z = -far; z < far; z += sq) cut(x, z, sq);
      for (let x = -wide; x < wide; x += 256)
        for (let z = -wide; z < wide; z += 256) if (x < -far || x >= far || z < -far || z >= far) cut(x, z, 256);
      for (let k = 0; k < 4; k++)
        for (let j = -3; j < 3; j++) {
          const E = Math.max(9000, wide + 1344),
            c = [
              [-E, -E, E, -wide],
              [-E, wide, E, E],
              [-E, -wide, -wide, wide],
              [wide, -wide, E, wide],
            ][k];
          if (j === -3) quad(...c);
        }
      for (const i of L) {
        if (DICE[i.id]) M.seed = b3.rnd(DICE[i.id][0]);
        const sand = mul(H(i.sand), i.id === "ember" ? 1.05 : t.stars ? 1.1 : 1.42),
          land = H(i.land),
          path = mix(sand, H(0xc9a870), 0.5),
          f = (x, z) => on(i, x, z),
          wide = i.r * 1.36,
          rings = Math.round(i.r * 0.34),
          sectors = Math.round(i.r * 0.82),
          lead = typeof B3_MORE !== "undefined" ? B3_MORE.lines(i) : [],
          // (by night, what the lamps along the ways shine on. There are far more of them than lights that can be worked out)
          shone = typeof B3_MORE !== "undefined" && LIT && !t.flow ? B3_MORE.lampsOf(i, f) : [],
          inland = (x, z) => sm(0.8, 0.72, out(i, x, z) + 0.03 * Math.sin(x * 0.5) * Math.cos(z * 0.6)),
          way = (x, z) => {
            const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
              v = (x - i.x) * i.dz - (z - i.z) * i.dx;
            if (u > 4 && Math.abs(v + Math.sin(u * 0.2) * 1.2) < 3.4) return 1;
            for (const w of lead) if (B3_MORE.on(x, z, w, 3.2)) return 1;
            return 0;
          };
        if (t.flow && typeof B3_MORE !== "undefined") shining.push([i, B3_MORE.lampsOf(i, f)]);
        // (where a map says nothing of the ground)
        const plain = (x, z) => {
            const y = f(x, z),
              k = inland(x, z);
            let c = mix(y < SEA + 0.5 ? mul(sand, 0.78) : sand, land, k);
            if (i.id === "pine") c = mix(c, H(0x4a8450), sm(5, 11, y) * 0.6);
            if (i.id === "ember") c = mix(c, H(0x2c2428), sm(5, 15, y));
            if (way(x, z) && i.id !== "ember") c = mix(c, path, (i.id === "frost" ? 0.2 : 0.75) * k);
            if (i.id === "frost") c = [c[0] * 1.42, c[1] * 1.5, c[2] * 1.66];
            const p = shone.length ? B3_MORE.pool(shone, x, z) : 0;
            if (p) c = [c[0] * (1 + 2.5 * p), c[1] * (1 + 1.55 * p), c[2] * (1 + 0.35 * p)];
            return y < -3 ? mul(c, 0.7) : c;
          },
          num = (x, z) => (inland(x, z) > 0.5 && !(way(x, z) && i.id !== "ember") ? i.num : i.id === "ember" ? 2 : 1);
        if (i.old) OLDLAND.draw(M, i, { sand });
        else if (i.map && !i.grid) mapGround(M, i, { sand, land, path, inland, way });
        else if (i.grid) {
          const earth = mix(mul(land, 0.62), H(i.id === "ember" ? 0x3a2c30 : 0x9a7450), 0.62),
            soil = [mix(land, H(0xffffff), 0.06), earth, mul(earth, 0.86), mul(earth, 0.74)];
          const paint = (k, x, z, y, j = 0) => {
            const p = shone.length ? B3_MORE.pool(shone, x, z) : 0;
            let c =
              k === "g"
                ? land
                : k === "p"
                  ? mix(land, path, i.id === "frost" ? 0.2 : 0.75)
                  : k === "s"
                    ? sand
                    : k === "v"
                      ? mix(H(0xb4aca4), sand, 0.25)
                      : k === "r"
                        ? mul(mix(H(0xb4aca4), sand, 0.25), 0.84 + (j % 2) * 0.1)
                        : k === "w"
                          ? mul(sand, 0.62)
                          : mul(sand, 0.78);
            if (i.id === "pine") c = mix(c, H(0x4a8450), sm(5, 11, y) * 0.6);
            if (i.id === "ember") c = mix(c, H(0x2c2428), sm(5, 15, y));
            if (i.id === "frost") c = [c[0] * 1.42, c[1] * 1.5, c[2] * 1.66];
            if (p) c = [c[0] * (1 + 2.5 * p), c[1] * (1 + 1.55 * p), c[2] * (1 + 0.35 * p)];
            return [y < -3 ? mul(c, 0.7) : c, k === "v" ? 3 : i.id === "ember" ? 2 : k === "g" ? i.num : 1];
          };
          // (the net of an island with cliffs is drawn beside its map, in the same colours where the map has any)
          const mine = i.cut ? (a, b) => OLDLAND.mine(i.id, (a + 0.5) * i.grid.T, (b + 0.5) * i.grid.T) : null,
            ours = (x, z) => (out(i, x, z) * i.r) / i.core < OWN;
          if (i.cut)
            OLDLAND.draw(M, i, {
              sand,
              paint: (x, z) => (ours(x, z) ? i.grid.tint(x - i.x, z - i.z, i.x, i.z, paint) : plain(x, z)),
              num: (x, z) => (ours(x, z) ? paint(i.grid.look(x - i.x, z - i.z).ground, x, z, 0)[1] : num(x, z)),
            });
          i.grid.draw(M, i.x, i.z, wide, paint, {
            wood: H(0xb8885c),
            cliff: (j, x, z) => mul(soil[j], 0.95 + 0.1 * Math.abs(Math.sin(x * 1.7 + z * 2.3))),
            mine,
            lean: i.cut ? (x, z) => OLDLAND.lean(i.id, x, z) : null,
          });
        } else M.ground(0, wide, rings, sectors, f, plain, { num, x: i.x, z: i.z });
        // the landing stage: boards on posts, a lamp at its end
        const wood = H(0xb8885c),
          y0 = 0.9,
          from = i.r * 0.84,
          yaw = Math.atan2(i.dx, i.dz);
        // (board against board: a crack between two of them that falls on a step is a hole nobody gets past)
        for (let u = from; u < i.end; u += 2.6)
          M.box(i.x + i.dx * u, y0 - 0.6, i.z + i.dz * u, 8, 0.6, 2.6, mul(wood, 0.84 + r() * 0.26), 0, 0, yaw);
        for (let u = from + 6; u < i.end + 1; u += 9)
          for (const q of [-1, 1]) {
            const x = i.x + i.dx * u + i.dz * q * 4.2,
              z = i.z + i.dz * u - i.dx * q * 4.2;
            M.lathe(
              x,
              z,
              [
                [0.5, -9],
                [0.5, y0 + 1.5],
                [0.3, y0 + 1.9],
              ],
              7,
              H(0x7a5638),
            );
          }
        {
          const x = i.x + i.dx * (i.end - 1) + i.dz * 4.2,
            z = i.z + i.dz * (i.end - 1) - i.dx * 4.2;
          M.lathe(
            x,
            z,
            [
              [0.4, y0],
              [0.3, y0 + 8],
            ],
            6,
            H(0x4a3a34),
          );
          M.ball(x, y0 + 8.8, z, 1, 1.2, 1, LIT ? [1.5, 1.2, 0.6] : [1.1, 1, 0.8], {
            seg: 8,
            rows: 5,
            kind: 1.5,
          });
        }
        // a pole, a log, a splinter: from a to b, so thick at each end
        const beam = (a, b, r0, r1, col, kind = 0, seg = 7, turn = 0) => {
          const d = b3.norm(b3.sub(b, a)),
            u = b3.norm(b3.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
            v = b3.cross(u, d),
            p = (c, r, k) => {
              const w = turn + (k / seg) * TAU;
              return [0, 1, 2].map(j => c[j] + (u[j] * Math.cos(w) + v[j] * Math.sin(w)) * r);
            };
          for (let k = 0; k < seg; k++) {
            const w = turn + ((k + 0.5) / seg) * TAU,
              n = [0, 1, 2].map(j => u[j] * Math.cos(w) + v[j] * Math.sin(w));
            M.quad(p(a, r0, k), p(a, r0, k + 1), p(b, r1, k + 1), p(b, r1, k), col, kind, 0, n);
            M.tri(b, p(b, r1, k), p(b, r1, k + 1), mul(col, 1.08), kind, 0, d);
            M.tri(a, p(a, r0, k + 1), p(a, r0, k), mul(col, 1.08), kind, 0, b3.mul(d, -1));
          }
        };
        const free = (x, z, q) => {
            const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
              v = Math.abs((x - i.x) * i.dz - (z - i.z) * i.dx);
            return !(u > 0 && v < q) && !(typeof B3_MORE !== "undefined" && B3_MORE.taken(i, x, z, q < 6 ? 0 : 4));
          },
          strew = (n, a, b, fn, q = 7, hard = false) => {
            // (grass and flowers for the room there is; trees no more than there were)
            if (!i.made) n = Math.round(n * (n >= 40 && q < 8 ? 3.4 : b > 0.86 ? 1.6 : 2.1));
            for (let k = 0; k < n; k++) {
              const w = ((k + r() * 0.8) / n) * TAU * 3.7,
                d = i.r * (a + (b - a) * Math.sqrt(r())),
                x = i.x + Math.cos(w) * d,
                z = i.z + Math.sin(w) * d;
              // (and nothing on a cliff, or in the way up one)
              if (i.cut && (OLDLAND.steep(i.id, x - i.x, z - i.z) > 0.8 || OLDLAND.trod(i.id, x - i.x, z - i.z) > 0.05 || (n < 40 && q > 6 && OLDLAND.off(i.id, x - i.x, z - i.z) < 9))) continue; // prettier-ignore
              if (free(x, z, q)) {
                const n0 = M.stands.length;
                fn(x, z, f(x, z));
                if (!hard) M.stands.length = n0;
              }
            }
          }, // (only what is said to stand in the way does (trunk): leaves, bushes, mushrooms and pebbles are walked through)
          big = [],
          trunk = (x, z, w) => (left && left[0] === x && left[1] === z ? (left = null) : big.push([x, z, w]));
        // what hangs from a willow
        const hang = (x, y, z, s, c) => {
          const r = M.seed;
          for (let k = 0; k < 40; k++) {
            const a = (k / 40) * TAU + r() * 0.2,
              d = (4.4 + r() * 3.4) * s * 1.65,
              h0 = y + (11 + r() * 2) * s * 1.65,
              h1 = y + (2.6 + r() * 3) * s * 1.65,
              X = x + Math.cos(a) * d,
              Z = z + Math.sin(a) * d,
              t = [-Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32],
              e = [Math.cos(a), 0.2, Math.sin(a)];
            M.sides(
              [
                [X + t[0], h1, Z + t[2]],
                [X - t[0], h1, Z - t[2]],
                [X - t[0] * 2, h0, Z - t[2] * 2],
                [X + t[0] * 2, h0, Z + t[2] * 2],
              ],
              mix(c, H(0xd0e088), r() * 0.5),
              mul(c, 0.8),
              { kind: 2, num: [1, 1, 0.2, 0.2], n: e },
            );
          }
        };
        // what grows on an island with a map, as that has it. make: what only this island has
        const planted = make => {
          const seed = M.seed,
            n0 = M.stands.length,
            own = LOOK[i.id],
            [blade, tip, blades] = own.grass;
          M.seed = b3.rnd(5);
          byHand = true;
          const lit = LIT,
            hue = (c, other) => (c ? H(parseInt(c.slice(1), 16)) : H(other));
          const put = (k, x, z, s, w, c, d) => {
            const y = f(x, z);
            if (k === "tree") {
              K.leafy(M, x, z, s, hue(c, 0x5bac4b), { y, leaves: own.leaves || 120 });
              trunk(x, z, 1.2);
            }
            if (k === "willow") {
              const col = hue(c, 0x90b856);
              K.leafy(M, x, z, s, col, { y, leaves: 80 });
              hang(x, y, z, s, col);
              trunk(x, z, 1.2);
            }
            if (k === "palm") {
              K.palm(M, x, z, s, { y, lean: [Math.sin(w) * (c || 0), Math.cos(w) * (c || 0)] });
              trunk(x, z, 0.95);
            }
            if (k === "pine") {
              K.pine(M, x, z, s, mul(hue(c, 0x3f8a53), own.bright || 1), { y, leaves: 15 });
              trunk(x, z, 1);
            }
            if (k === "rock") {
              M.rock(x, z, s, c || s, H(own.rock || 0xb0a08c), { y });
              // (one that a player has set down stands in the way: changes.js)
              if (d === "hard" && s > 2) trunk(x, z, s * 0.8);
            }
            if (k === "drift") M.ball(x, y - 0.2, z, s * 1.3, s * 0.6, s, [1.3, 1.38, 1.52], { seg: 9, rows: 4 });
            if (k === "crystal") {
              const o = own.crystal || {},
                col = c || !o.hue ? hue(c, 0x9ab4ff) : o.hue;
              K.crystal(M, x, z, s, col, { y, kind: o.kind || (o.glows && lit ? 1.5 : 5), n: o.n });
              if (o.rings) {
                B3_ISLES.bells.push([x, z, s, col]); // (each of them rings: toys.js)
                trunk(x, z, 1.1);
              }
            }
            if (k === "mushroom") {
              const stalk = [
                [0.28, y],
                [0.22, y + 1.1],
              ];
              M.lathe(x, z, stalk, 6, H(0xf4e8d0));
              M.ball(x, y + 1.1, z, 0.9, 0.6, 0.9, H(0xd85a44), { seg: 8, rows: 4, half: true });
            }
            if (k === "toadstool") {
              const [stalk, low, high, hat, dark, glows] = own.toadstool || LOOK.marsh.toadstool,
                col = hue(c, 0xe07858),
                stem = [
                  [low * s, y],
                  [high * s, y + 2.4 * s],
                ];
              M.lathe(x, z, stem, 7, H(stalk));
              M.ball(x, y + 2.3 * s, z, hat * s, 1.1 * s, hat * s, q => mul(col, dark + q * 0.4), {
                seg: 10,
                rows: 4,
                half: true,
                kind: glows && lit ? 1.5 : 0,
              });
            }
            if (k === "bush") {
              const [leaf, leaves] = own.bush || [0x5aad4c, 34];
              K.bush(M, x, z, s, hue(d, leaf), { y, leaves, dots: c ? hue(c) : null });
            }
            if (k === "grass") M.tuft(x, z, s, blades, H(blade), { y, tip: hue(c, tip) });
            if (k === "flower") K.flower(M, x, z, hue(c, 0xfff4f8), y);
            if (k === "coconut") M.ball(x, y + 0.6, z, 0.75, 0.75, 0.8, H(0x8a6440), { seg: 7, rows: 5 });
            if (Object.hasOwn(make, k)) make[k](x, y, z, s, c && hue(c), d);
          };
          // (a cliff, a way up one, or water that has come since the map was drawn: nothing grows there)
          const bad = (u, v) =>
              OLDLAND.steep(i.id, u, v) > 0.8 ||
              OLDLAND.trod(i.id, u, v) > 0.05 ||
              Math.min(...[[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].map(q => OLDLAND.h(i.id, u + q[0], v + q[1]))) < 0, // prettier-ignore
            { T } = i.grid;
          for (const [k, a, b, s = 1, w = 0, c, d] of i.grid.map.things)
            if (!(i.cut && NATURE.has(k) && !OLDLAND.mine(i.id, a * T, b * T) && bad(a * T, b * T)))
              put(k, i.x + a * T, i.z + b * T, s, w, c, d);
          byHand = false;
          // an island that has grown since is larger than its map: what grows on that grows round about it as well
          if (i.core) {
            const all = LAID[i.id].things.filter(t => NATURE.has(t[0]));
            M.seed = b3.rnd(11);
            for (let n = all.length, tries = n * 12; n > 0 && tries > 0; tries--) {
              const [k, , , s = 1, , c, d] = all[(M.seed() * all.length) | 0],
                a = M.seed() * TAU,
                w = M.seed() * TAU,
                far = i.r * Math.sqrt(0.25 + 0.4 * M.seed()),
                u = Math.cos(a) * far,
                v = Math.sin(a) * far,
                small = /^(grass|flower|toadstool|mushroom|coconut|bolt)$/.test(k);
              if (out(i, i.x + u, i.z + v) * i.r < i.core * 0.78) continue;
              if (!free(i.x + u, i.z + v, small ? 4 : 9) || bad(u, v) || f(i.x + u, i.z + v) < 0.5) continue;
              if (!small && OLDLAND.off(i.id, u, v) < 9) continue;
              n--;
              put(k, i.x + u, i.z + v, s, w, c, d);
            }
          }
          M.seed = seed;
          M.stands.length = n0;
        };
        strew(16, 0.86, 0.98, (x, z, y) =>
          M.lathe(
            x,
            z,
            [
              [0.8, y],
              [0.5, y + 0.35],
              [0.05, y + 0.6],
            ],
            6,
            [H(0xffb7a0), H(0xfff0dc), H(0xe9a3c4)][(r() * 3) | 0],
            { flat: true },
          ),
        );
        strew(
          9,
          0.93,
          1.12,
          (x, z, y) =>
            M.rock(
              x,
              z,
              1.6 + r() * 2.4,
              1.6 + r() * 2,
              i.id === "ember"
                ? H(0x4c4046)
                : i.id === "frost"
                  ? H(0xb8c8dc)
                  : i.id === "lantern"
                    ? H(0x9088b0)
                    : H(0xb0a08c),
              { y },
            ),
          9,
        );
        const make = {};
        // (Hearth and Pinewood have more to build after what grows there)
        let fell = false;
        const fallen = () => {
          if (!fell && DICE[i.id]) M.seed = b3.rnd(DICE[i.id][1]);
          fell = true;
        };
        if (i.id === "hearth") {
          for (const [x, z] of POLES) trunk(x, z, 0.7);
          trunk(...PLAN.hearth.CART, 4.4);
          for (const u of [-15, 0, 15]) trunk(PLAN.hearth.PATCH[0] + u, PLAN.hearth.PATCH[1] - 35.8, 0.9);
          fallen();
          // a string of lamps from pole to pole about the green
          {
            const lit = LIT,
              hues = [
                [1.5, 1.1, 0.5],
                [1.5, 0.6, 0.45],
                [0.6, 1.3, 1.2],
                [1.4, 0.75, 1.15],
              ].map(c => (lit ? c : c.map(v => v * 0.72))),
              N = POLES.map(([x, z]) => [x, f(x, z), z]);
            N.forEach(([x, y, z], n) => {
              M.lathe(
                x,
                z,
                [
                  [0.6, y - 0.5],
                  [0.42, y + 11],
                  [0.34, y + 23],
                ],
                7,
                H(0x7a5638),
              );
              M.ball(x, y + 23.2, z, 0.5, 0.5, 0.5, H(0xd8a23c), { seg: 6, rows: 4, kind: 5 });
              const [u, v, w] = N[(n + 1) % N.length],
                at = q => [x + (u - x) * q, y + 22.6 + (v - y) * q - Math.sin(q * Math.PI) * 3.4, z + (w - z) * q],
                L = Math.round(Math.hypot(u - x, w - z) / 3.1);
              for (let k = 0; k < L; k++) {
                beam(at(k / L), at((k + 1) / L), 0.09, 0.09, H(0x3a3230), 0, 3);
                const p = at((k + 0.5) / L);
                M.ball(p[0], p[1] - 0.75, p[2], 0.52, 0.66, 0.52, hues[(n + k) % 4], { seg: 6, rows: 4, kind: 1.5 });
              }
            });
          }
          // a bed of vegetables behind a low fence
          {
            const [gx, gz] = GARDEN,
              at = (a, b) => [gx + a, gz + b];
            for (let k = 0; k < 3; k++) {
              const [x, z] = at(-5 + k * 5, 0),
                y = f(x, z);
              M.box(x, y - 0.5, z, 3.2, 1.1, 13, H(0x6e4a34));
              for (let j = 0; j < 5; j++) {
                const v = z - 5.2 + j * 2.6;
                if (k === 0) {
                  for (let q = 0; q < 6; q++)
                    M.ball(
                      x + Math.cos(q * 1.05) * 0.6,
                      y + 1.0,
                      v + Math.sin(q * 1.05) * 0.6,
                      0.62,
                      0.55,
                      0.62,
                      mul(H(0x8ad05a), 0.8 + (q % 3) * 0.14),
                      { seg: 6, rows: 4, flat: true },
                    );
                } else if (k === 1) {
                  M.ball(
                    x,
                    y + 0.95,
                    v,
                    0.95,
                    0.72,
                    0.95,
                    (h, a) => mul(H(0xf08a34), 0.78 + 0.3 * Math.abs(Math.sin(a * 18.8))),
                    { seg: 12, rows: 5 },
                  );
                  beam([x, y + 1.5, v], [x + 0.2, y + 2.1, v], 0.16, 0.1, H(0x5a8a3c), 0, 5);
                } else {
                  M.tuft(x, v, 2.3, 7, H(0x4fa040), { y: y + 0.5, tip: H(0xa8dc60), spread: 0.5 });
                  M.ball(x, y + 0.72, v, 0.4, 0.4, 0.4, H(0xf0703c), { seg: 6, rows: 4 });
                }
              }
            }
            for (const q of [-1, 1])
              for (let k = 0; k <= 5; k++) {
                const [x, z] = at(-9.5 + k * 3.8, q * 9),
                  y = f(x, z);
                beam([x, y - 0.4, z], [x, y + 2.7, z], 0.3, 0.26, H(0xd8c0a0), 0, 5);
                if (k < 5)
                  for (const h of [1.1, 2.1])
                    beam([x, y + h, z], [x + 3.8, f(x + 3.8, z) + h, z], 0.17, 0.17, H(0xe8d4b4), 0, 5);
              }
          }
          // washing on a line
          {
            const [ax, az, bx, bz] = LINE,
              ya = f(ax, az),
              yb = f(bx, bz),
              d = Math.hypot(bx - ax, bz - az),
              n = [(bz - az) / d, 0, -(bx - ax) / d];
            for (const [x, y, z] of [
              [ax, ya, az],
              [bx, yb, bz],
            ])
              beam([x, y - 0.5, z], [x, y + 10.5, z], 0.42, 0.36, H(0x8a6242), 0, 6);
            const at = q => [
              ax + (bx - ax) * q,
              ya + (yb - ya) * q + 10 - Math.sin(q * Math.PI) * 1.1,
              az + (bz - az) * q,
            ];
            for (let k = 0; k < 8; k++) beam(at(k / 8), at((k + 1) / 8), 0.08, 0.08, H(0xf0e8d8), 0, 3);
            [
              [0.1, 0.27, 5.2, H(0x5a3ea0), H(0x7c5ccc)],
              [0.33, 0.45, 3.4, H(0xf4a04c), H(0xffd08a)],
              [0.51, 0.6, 2.6, H(0xf6f0e4), H(0xf07a8c)],
              [0.66, 0.9, 5.8, H(0x3c9c98), H(0xf6f0e4)],
            ].forEach(([q0, q1, h, c, e], j) => {
              for (let k = 0; k < 5; k++) {
                const A = at(q0),
                  B = at(q1),
                  y0 = 0.05 + (h * k) / 5,
                  y1 = 0.05 + (h * (k + 1)) / 5,
                  P = (p, y) => [p[0], p[1] - y, p[2]],
                  w = [(k / 5) * 1.5, (k / 5) * 1.5, ((k + 1) / 5) * 1.5, ((k + 1) / 5) * 1.5],
                  col = k === 3 || (j === 3 && k % 2) ? e : c;
                M.sides([P(A, y0), P(B, y0), P(B, y1), P(A, y1)], col, mul(col, 0.8), {
                  kind: 8,
                  num: w,
                  n,
                  m: b3.mul(n, -1),
                });
              }
            });
          }
          // the fire, and a ring of stones and logs about it
          const y = f(0, 0);
          for (let k = 0; k < 11; k++) {
            const a = (k / 11) * TAU;
            M.rock(Math.cos(a) * 3, Math.sin(a) * 3, 0.8, 0.9, H(0x9a948c), { y, kit: false });
          }
          for (let k = 0; k < 3; k++) {
            const a = k * 2.1 + 0.4,
              p = q => [Math.cos(a) * q * 2, y + 0.4 + (q > 0 ? 1.2 : 0), Math.sin(a) * q * 2];
            const A = p(-1),
              B = p(1),
              n = [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4];
            for (const s of [1, -1])
              M.quad(
                [A[0] - n[0], A[1], A[2] - n[2]],
                [A[0] + n[0], A[1] + 0.4 * s, A[2] + n[2]],
                [B[0] + n[0], B[1] + 0.4 * s, B[2] + n[2]],
                [B[0] - n[0], B[1], B[2] - n[2]],
                H(0x6b4a32),
                0,
                0,
                [0, 1, 0],
              );
          }
          K.flame(M, 0, y + 0.7, 0, 1.9);
          K.flame(M, 0.7, y + 0.5, 0.5, 1.2);
          K.flame(M, -0.6, y + 0.5, -0.5, 1.3);
          M.stands.push([0, 0, 3.4]);
        } else if (i.old) {
          const lit = LIT;
          if (typeof LOST !== "undefined") LOST.build(M, i, { f, trunk, beam, lit });
          OLDLAND.dress(M, i, {
            K,
            trunk,
            clear: (x, z, w) => typeof LOST === "undefined" || LOST.clear(i.id, x, z, w),
          });
        } else if (i.id === "palm") {
          // a ship that came too close, long ago: ribs in the sand, some of her planking, a mast that fell, and what she carried
          const [wx, wz] = placeOn(i, WRECK),
            [sx, sz] = placeOn(i, SHADE),
            old = H(0xa08468),
            yaw = Math.atan2(i.dx, i.dz) + 0.9,
            ca = Math.cos(yaw),
            sa = Math.sin(yaw),
            // along her keel, up, to a side; she leans
            W = (a, h, b) => {
              const lean = 0.34,
                u = b * Math.cos(lean) - h * Math.sin(lean),
                v = h * Math.cos(lean) + b * Math.sin(lean),
                x = wx + sa * a + ca * u,
                z = wz + ca * a - sa * u;
              return [x, f(wx, wz) - 0.9 + v - a * 0.04, z];
            },
            rib = (a, q, top) => {
              const w = 6.4 * Math.sin(Math.PI * Math.min(1, 0.12 + (a + 14) / 30)) ** 0.7,
                L = [];
              for (let k = 0; k <= top; k++) {
                const t = (k / 6) * 1.5;
                L.push(W(a, 9.5 * (1 - Math.cos(t)) * 0.92, q * w * Math.sin(t)));
              }
              return L;
            };
          beam(W(-15, 0, 0), W(14, 0, 0), 0.75, 0.6, mul(old, 0.7));
          beam(W(14, 0, 0), W(18.5, 9, 0), 0.7, 0.45, mul(old, 0.75));
          for (let k = 0; k < 9; k++) {
            const a = -13 + k * 3.1;
            for (const q of [1, -1]) {
              const L = rib(a, q, q > 0 ? 6 - ((k * 5) % 3) : 5 - ((k * 7) % 3));
              for (let j = 0; j + 1 < L.length; j++)
                beam(L[j], L[j + 1], 0.5 - j * 0.03, 0.47 - j * 0.03, mul(old, 0.72 + ((k * 3 + j) % 4) * 0.07));
            }
          }
          // (what is left of her skin, plank by plank)
          for (let k = 0; k < 8; k++)
            for (const q of [1, -1])
              for (let j = 0; j < 4; j++) {
                if ((k * 7 + j * 5 + (q > 0 ? 3 : 0)) % 5 < 2) continue;
                const A = rib(-13 + k * 3.1, q, 6),
                  B = rib(-13 + (k + 1) * 3.1, q, 6),
                  c = mul(old, 0.86 + ((k * 3 + j * 5) % 5) * 0.07);
                const P = [A[j], B[j], B[j + 1], A[j + 1]];
                M.sides(q > 0 ? P.reverse() : P, c, mul(c, 0.7));
              }
          beam(W(-4, 2, 3), W(-9, 5, 25), 0.8, 0.5, mul(old, 0.8));
          {
            const a = W(-7, 4.6, 13),
              b = W(-8.4, 5, 22);
            for (const [k, c] of [
              [0, H(0xe8dcc4)],
              [1, H(0xd8c8ac)],
            ])
              M.quad(
                [a[0], a[1] + 0.3, a[2]],
                [b[0], b[1] + 0.3, b[2]],
                [b[0] + 3, f(b[0] + 3, b[2]) + 0.2, b[2] + 4],
                [a[0] + 4, f(a[0] + 4, a[2]) + 0.2, a[2] + 4.5],
                c,
                8,
                k ? 0 : 0.3,
                [0, k ? -1 : 1, 0],
              );
          }
          big.push([wx, wz, 5.5], [wx + sa * 8, wz + ca * 8, 4], [wx - sa * 8, wz - ca * 8, 4]);
          // the chest
          {
            const x = wx - ca * 11.5 + sa * 5, // (CHEST, below, says the same)
              z = wz + sa * 11.5 + ca * 5,
              y = f(x, z),
              t1 = yaw + 1.2,
              n = [Math.sin(t1), Math.cos(t1)],
              gold = [1.25, 0.95, 0.35];
            M.box(x, y - 0.4, z, 4.4, 2.7, 2.9, H(0x8a5434), 0, 0, t1);
            for (const q of [-1.5, 1.5])
              M.box(x + n[1] * q, y - 0.38, z - n[0] * q, 0.5, 2.75, 3.05, H(0xd8a23c), 5, 0, t1);
            beam(
              [x - n[1] * 2.2 - n[0] * 1.5, y + 3.7, z + n[0] * 2.2 - n[1] * 1.5],
              [x + n[1] * 2.2 - n[0] * 1.5, y + 3.7, z - n[0] * 2.2 - n[1] * 1.5],
              1.3,
              1.3,
              H(0x9a6040),
              0,
              10,
            );
            for (let k = 0; k < 20; k++) {
              const a = k * 2.4,
                d = k < 12 ? 0.3 + (k % 4) * 0.4 : 3 + (k % 5) * 0.55;
              M.ball(
                x + Math.cos(a) * d * 1.2,
                k < 12 ? y + 2.3 + (k % 3) * 0.2 : y + 0.1,
                z + Math.sin(a) * d * 0.8,
                0.42,
                k < 12 ? 0.34 : 0.14,
                0.42,
                gold,
                { seg: 7, rows: 4, kind: 5 },
              );
            }
            M.ball(x + n[0] * 0.3, y + 2.75, z + n[1] * 0.3, 0.5, 0.5, 0.5, [0.9, 0.25, 0.4], {
              seg: 6,
              rows: 4,
              kind: 5,
              flat: true,
            });
          }
          // somewhere to lie about: a parasol, two towels, a ball
          {
            const y = f(sx, sz);
            M.lathe(
              sx,
              sz,
              [
                [0.22, y - 0.5],
                [0.18, y + 10.4],
              ],
              7,
              H(0xf4ead8),
              { lean: [0.06, 0.03] },
            );
            const X = sx + 0.6,
              Z = sz + 0.3,
              red = H(0xf0705c),
              cream = H(0xfff4e0);
            M.lathe(
              X,
              Z,
              [
                [6.2, y + 7.6],
                [4.4, y + 9.0],
                [2.2, y + 10.1],
                [0.1, y + 10.6],
              ],
              16,
              (k, a) => (Math.floor(a * 8) % 2 ? red : cream),
              { lean: [0.06, 0.03], cap: false, kind: 0 },
            );
            M.lathe(
              X,
              Z,
              [
                [0.1, y + 10.3],
                [2.2, y + 9.8],
                [4.4, y + 8.7],
                [6.15, y + 7.55],
              ],
              16,
              (k, a) => mul(Math.floor(a * 8) % 2 ? red : cream, 0.62),
              { cap: false },
            );
            for (const [u, v, w, c1, c2] of [
              [2.4, 2.6, 0.5, H(0x5cc8d8), cream],
              [-3.4, 1.4, 0.75, H(0xffc85c), H(0xf08a5c)],
            ])
              for (let k = 0; k < 6; k++) {
                const q = [Math.sin(w), Math.cos(w)],
                  at = (a, b) => {
                    const x = sx + u + q[0] * a + q[1] * b,
                      z = sz + v + q[1] * a - q[0] * b;
                    return [x, f(x, z) + 0.14, z];
                  };
                M.quad(
                  at(k * 1.25 - 3.7, 1.7),
                  at(k * 1.25 - 2.45, 1.7),
                  at(k * 1.25 - 2.45, -1.7),
                  at(k * 1.25 - 3.7, -1.7),
                  k % 2 ? c1 : c2,
                  0,
                  0,
                  [0, 1, 0],
                );
              }
          }
        } else if (i.id === "pine") {
          // a camp among the pines: a tent, a small fire, something to sit on, wood for the night
          const [cx, cz] = placeOn(i, CAMP),
            face = Math.atan2(cx - i.x, cz - i.z) + 2.4,
            C = (a, b) => [cx + Math.sin(face) * a + Math.cos(face) * b, cz + Math.cos(face) * a - Math.sin(face) * b],
            on2 = (a, b, h) => {
              const [x, z] = C(a, b);
              return [x, f(x, z) + h, z];
            };
          {
            const cloth = H(0xf0a04c),
              dark = H(0xc8743c),
              g = (a, b, h) => on2(a - 11, b, h),
              L = 9,
              w = 5.2,
              h = 8.2;
            for (const q of [1, -1])
              for (let k = 0; k < 6; k++) {
                const a0 = -L / 2 + (L * k) / 6,
                  a1 = -L / 2 + (L * (k + 1)) / 6,
                  sag = a => h - 0.5 * Math.sin(((a + L / 2) / L) * Math.PI),
                  c = k === 2 || k === 3 ? H(0xfff0d8) : cloth;
                const P = [g(a0, q * w, 0.1), g(a1, q * w, 0.1), g(a1, 0, sag(a1)), g(a0, 0, sag(a0))];
                M.sides(q > 0 ? P.reverse() : P, c, mul(c, 0.55));
              }
            M.sides([g(-L / 2, w, 0.1), g(-L / 2, -w, 0.1), g(-L / 2, 0, h)], dark, mul(dark, 0.5));
            // (the front: two flaps tied back, a lamp left on inside)
            for (const q of [1, -1]) {
              const P = [g(L / 2, q * w, 0.1), g(L / 2 + 0.6, q * 2.6, 0.1), g(L / 2, 0, h)];
              M.sides(q > 0 ? P.reverse() : P, dark, mul(dark, 0.7));
            }
            beam(g(-L / 2 - 0.8, 0, h + 0.1), g(L / 2 + 1.4, 0, h + 0.1), 0.22, 0.22, H(0x7a5638));
            const l = g(0.5, 0, 0);
            M.ball(l[0], l[1] + 2.2, l[2], 0.9, 1.1, 0.9, LIT ? [1.5, 1.1, 0.5] : [1.1, 0.9, 0.6], {
              seg: 8,
              rows: 5,
              kind: 1.5,
            });
            const m1 = C(-11, 0);
            big.push([m1[0], m1[1], 5.6]);
          }
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * TAU;
            M.rock(cx + Math.cos(a) * 1.9, cz + Math.sin(a) * 1.9, 0.6, 0.7, H(0x9a948c), { y: f(cx, cz), kit: false });
          }
          K.flame(M, cx, f(cx, cz) + 0.3, cz, 1.35);
          K.flame(M, cx + 0.5, f(cx, cz) + 0.2, cz + 0.4, 0.8);
          for (const [a, b, a1, b1] of [
            [2.5, 6.4, -3.2, 5.6],
            [3.4, -5.4, -2, -6.6],
          ])
            beam(on2(a, b, 0.9), on2(a1, b1, 0.9), 0.95, 0.9, H(0x8a6242), 0, 9);
          for (let k = 0; k < 6; k++) {
            const b = 8.6 + (k % 3) * 1.25 + (k > 2 ? 0.6 : 0);
            if (k < 5)
              beam(
                on2(-13, b, 0.6 + (k > 2 ? 1.1 : 0)),
                on2(-8, b, 0.6 + (k > 2 ? 1.1 : 0)),
                0.6,
                0.6,
                mul(H(0xa87850), 0.85 + (k % 3) * 0.1),
                0,
                7,
              );
          }
          fallen();
          const x = i.x,
            z = i.z;
          for (const [u, v, s] of [
            [4, 1, 2.6],
            [-3.4, 3, 2],
            [-1, -4, 2.3],
          ])
            M.rock(x + u, z + v, s, s * 1.6, H(0xa8a49c), { y: f(x + u, z + v) });
        } else if (i.id === "ember") {
          // (the floor of the crater is level at 31.4, and what lies at just that height shows through in rays. No more than 0.4 above it, or nobody could walk there: at1 in area/area.js)
          M.ground(0, i.core * 0.145, 5, 26, () => 31.75, H(0xff7a22), { kind: 4, x: i.x, z: i.z });
          // it runs over the rim and down to the stones, and lies there in pools
          for (const [a0, long, half, bend] of LAVA) {
            const at = (u, v) => {
              const d = i.core * (0.15 + (long - 0.15) * u),
                a = a0 + bend * Math.sin(u * 5 + a0 * 3) * u,
                w = (half * (1.15 - u * 0.45) + 0.35 * Math.sin(u * 19 + a0)) * v,
                x = i.x + Math.cos(a) * d - Math.sin(a) * w,
                z = i.z + Math.sin(a) * d + Math.cos(a) * w;
              return [x, f(x, z) + 0.19 + 0.19 * (1 - v * v), z];
            };
            const n = 78;
            for (let k = 0; k < n; k++)
              for (const [v0, v1] of [
                [1, 0.5],
                [0.5, 0],
                [0, -0.5],
                [-0.5, -1],
              ])
                M.quad(
                  at(k / n, v0),
                  at((k + 1) / n, v0),
                  at((k + 1) / n, v1),
                  at(k / n, v1),
                  H(0xff7a22),
                  4,
                  0,
                  [0, 1, 0],
                );
            const [x, , z] = at(1, 0);
            M.ground(0, half * 1.7, 4, 18, (x, z) => f(x, z) + 0.3, H(0xff7a22), { kind: 4, x, z });
          }
        } else if (i.id === "loose") {
          // Loose End, where Wingnut lives: a mill, a workshop, a wing nut far too big for anything, and what is left over from building the rest
          const P = (u, v) => [i.x + i.dx * u + i.dz * v, i.z + i.dz * u - i.dx * v],
            brass = H(0xe0a840),
            cop = H(0xc8704c),
            steel = H(0x98a4b4),
            face = Math.atan2(i.dx, i.dz),
            glowy = LIT,
            lampC = glowy ? [1.5, 1.15, 0.55] : [1.15, 1, 0.75];
          const cog = (x, y, z, s, c, n = 10) => {
            M.lathe(
              x,
              z,
              [
                [s * 0.34, y],
                [s * 0.34, y + 0.55],
                [s * 0.8, y + 0.55],
                [s * 0.8, y],
              ],
              18,
              c,
              { cap: false },
            );
            M.lathe(
              x,
              z,
              [
                [s * 0.8, y - 0.2],
                [s * 0.8, y + 0.6],
                [s * 0.34, y + 0.6],
              ],
              18,
              c,
              { cap: false },
            );
            for (let k = 0; k < n; k++) {
              const a = (k / n) * TAU;
              M.box(
                x + Math.sin(a) * s * 0.88,
                y - 0.1,
                z + Math.cos(a) * s * 0.88,
                s * 0.24,
                0.7,
                s * 0.3,
                c,
                0,
                0,
                a,
              );
            }
          };
          const bolt = (x, y, z, s, c) => {
            M.lathe(
              x,
              z,
              [
                [0.55 * s, y - 0.5],
                [0.55 * s, y + 2.2 * s],
                [1.15 * s, y + 2.2 * s],
                [1.15 * s, y + 3 * s],
                [0.8 * s, y + 3.2 * s],
              ],
              6,
              c,
              { flat: true, kind: 5 },
            );
          };
          {
            const [x, z] = P(...NUT),
              y = f(x, z),
              q = [Math.cos(face), -Math.sin(face)];
            M.lathe(
              x,
              z,
              [
                [8.6, y - 3],
                [8.2, y + 3],
                [6.6, y + 7],
                [5.4, y + 8.4],
                [3.4, y + 8.8],
              ],
              14,
              k => mul(brass, 0.72 + k * 0.4),
              { kind: 5 },
            );
            M.lathe(
              x,
              z,
              [
                [3.2, y + 8],
                [3.2, y + 15],
                [2.7, y + 15.6],
              ],
              12,
              steel,
              { kind: 5 },
            );
            for (let k = 0; k < 6; k++)
              M.lathe(
                x,
                z,
                [
                  [3.2, y + 9 + k],
                  [3.75, y + 9.35 + k],
                  [3.2, y + 9.7 + k],
                ],
                12,
                mul(steel, 0.8),
                { cap: false, kind: 5 },
              );
            // (each wing one flat, rounded lobe, narrow at its root)
            for (const s of [1, -1]) {
              const R = 26,
                G = 14,
                at = (a, b) => {
                  const l = -Math.cos((a / R) * Math.PI),
                    r0 = Math.sin((a / R) * Math.PI),
                    r = Math.pow(r0, 0.8) * (0.66 + 0.34 * b3.smooth(-1, 0.35, l)),
                    w = (b / G) * TAU,
                    p = l * 12.2,
                    q1 = Math.cos(w) * r * 6.4,
                    d = Math.sin(w) * r * 2.5,
                    o = 11.6 + p * 0.58 + q1 * 0.81,
                    up = 11.8 + p * 0.81 - q1 * 0.58;
                  return [x + q[0] * s * o + i.dx * d, y + up, z + q[1] * s * o + i.dz * d];
                };
              for (let a = 0; a < R; a++)
                for (let b = 0; b < G; b++) {
                  const A = at(a, b),
                    B = at(a, b + 1),
                    C = at(a + 1, b + 1),
                    D = at(a + 1, b);
                  let n = b3.cross(b3.sub(C, A), b3.sub(D, B));
                  const m = at(R / 2, G / 4),
                    c0 = at(R / 2, (G * 3) / 4),
                    mid = [0, 1, 2].map(k => (m[k] + c0[k]) / 2);
                  if (b3.dot(n, b3.sub(A, mid)) < 0) n = b3.mul(n, -1);
                  if (b3.len(n) < 1e-6) continue;
                  M.quad(A, B, C, D, mul(brass, 0.8 + (0.28 * a) / R), 5, 0, b3.norm(n));
                }
            }
            M.stands.push([x, z, 9]);
            for (let k = 0; k < 7; k++) {
              const a = k * 1.3;
              M.tuft(x + Math.cos(a) * 9.6, z + Math.sin(a) * 9.6, 2.4, 6, H(0x5aa878), {
                y: f(x + Math.cos(a) * 9.6, z + Math.sin(a) * 9.6),
                tip: H(0xb4e4a0),
              });
            }
          }
          {
            const [x, z] = P(MILL[0], MILL[1]),
              y = f(x, z);
            M.lathe(
              x,
              z,
              [
                [8.4, y - 2],
                [8.0, y + 2],
                [6.6, y + 13],
                [5.6, y + 23],
                [5.4, y + 24],
              ],
              12,
              (k, a) => mul(H(0xf0e2c8), (Math.round(a * 12) % 2 ? 0.94 : 1.03) * (0.84 + k * 0.16)),
              { flat: true },
            );
            for (const [h1, r1] of [
              [2, 8.3],
              [12.4, 6.95],
              [23.4, 5.9],
            ])
              M.lathe(
                x,
                z,
                [
                  [r1, y + h1],
                  [r1 + 0.25, y + h1 + 0.5],
                  [r1, y + h1 + 1],
                ],
                12,
                cop,
                { flat: true, cap: false },
              );
            M.lathe(
              x,
              z,
              [
                [7.0, y + 24],
                [6.2, y + 27],
                [4.4, y + 30],
                [1.8, y + 31.8],
                [0.5, y + 32.4],
                [0.35, y + 36],
              ],
              12,
              k => mix(H(0x2c7c80), H(0x54b8a8), k),
              { flat: true },
            );
            M.ball(x, y + 36, z, 0.8, 0.8, 0.8, brass, { kind: 5 });
            const e = (h1, w, g, k, out = 0) => {
              const r1 = 8 - (h1 / 24) * 2.4 + out;
              M.box(x + i.dx * r1, y + h1 - g / 2, z + i.dz * r1, w, g, 0.8, k, k === lampC ? 1 : 0, 0, face);
            };
            e(4, 4.6, 8, H(0x7a4a34));
            e(4, 3.8, 7.2, H(0x3c8884), 0.1);
            e(15, 3.4, 3.8, H(0x7a4a34));
            e(15.1, 2.5, 3, lampC, 0.1);
            const [px, pz] = [x - i.dz * 7.4, z + i.dx * 7.4];
            M.lathe(
              px,
              pz,
              [
                [1.0, y - 1],
                [1.0, y + 17],
                [1.5, y + 17],
                [1.5, y + 18],
                [1.1, y + 18],
              ],
              9,
              cop,
              { kind: 5 },
            );
            cog(
              ...P(MILL[0] + 11, MILL[1] + 6).reduce((o, v, k) => (k ? [o[0], f(o[0], v) + 0.15, v] : [v]), []),
              3.4,
              brass,
            );
          }
          // the bench he is always at: a slab on two barrels, a vice, a lamp, something half finished
          {
            const [x, z] = P(...BENCH),
              y = f(x, z),
              B = (u, v) => [x + i.dx * u + i.dz * v, z + i.dz * u - i.dx * v];
            for (const v of [-4, 4]) {
              const [a, b] = B(0, v);
              M.lathe(
                a,
                b,
                [
                  [1.5, y - 0.5],
                  [1.8, y + 1.8],
                  [1.5, y + 4],
                ],
                9,
                H(0x9a6844),
              );
            }
            M.box(x, y + 4, z, 4.4, 0.7, 12, H(0xc08850), 0, 0, face);
            {
              const [a, b] = B(-0.3, -4);
              M.box(a, y + 4.7, b, 1.6, 1.6, 1.4, steel, 5, 0, face);
              M.box(a, y + 6.3, b, 2.6, 0.5, 1.0, mul(steel, 0.8), 5, 0, face);
            }
            {
              const [a, b] = B(0, 0.8);
              cog(a, y + 4.8, b, 1.5, brass, 8);
            }
            {
              const [a, b] = B(-1, 4.6);
              M.lathe(
                a,
                b,
                [
                  [0.8, y + 4.7],
                  [0.25, y + 5],
                  [0.2, y + 8],
                ],
                7,
                cop,
              );
              M.ball(a, y + 8.6, b, 0.95, 0.95, 0.95, lampC, { kind: 1.5, seg: 8, rows: 5 });
            }
            {
              const [a, b] = B(0.8, -1.8);
              bolt(a, y + 4.9, b, 0.34, steel);
            }
            M.stands.push([x, z, 3.6]);
          }
          // lamps on poles along the way up from the water
          for (let u = 12; u < 100; u += 16)
            for (const q of [-1, 1]) {
              const [x, z] = P(u, q * 7.4),
                y = f(x, z);
              M.lathe(
                x,
                z,
                [
                  [0.42, y - 0.5],
                  [0.3, y + 7],
                ],
                6,
                H(0x5c4a48),
              );
              M.ball(
                x,
                y + 7.7,
                z,
                0.95,
                1.05,
                0.95,
                (q * u) % 20 > 0 ? [lampC[0], lampC[1] * 0.8, lampC[2] * 0.8] : lampC,
                { kind: 1.5, seg: 8, rows: 5 },
              );
              M.stands.pop();
              M.stands.pop();
            }
          make.bolt = (x, y, z, s, c, deep) => bolt(x, y - deep, z, s, c);
          make.gear = (x, y, z, s, c) => cog(x, y + 0.1, z, s, c, 8);
        } else if (typeof B3_MORE !== "undefined" && B3_MORE.build[i.id]) {
          B3_MORE.build[i.id](M, i, { f, strew, trunk, beam, r, lit: LIT, K, SEA });
        } else if (i.made) {
          byHand = !!i.map;
          grow(M, i, { f, strew, trunk, beam, r, lit: LIT });
          byHand = false;
        } else {
          B3_ISLES.bells = [];
          // the arch: it was here before the lamps were
          const lit = LIT,
            [ax, az] = placeOn(i, ARCH),
            side = [i.dz, -i.dx],
            hues = [H(0x6ae4f4), H(0x9ab4ff), H(0xc898ff), H(0xff9ae0)],
            hue = k => {
              const q = Math.min(2.999, k * 3),
                n = q | 0;
              return mul(mix(hues[n], hues[n + 1], q - n), lit ? 1.15 : 0.95);
            },
            bow = q => {
              const a = Math.PI * q,
                w = 11.5 - 1.2 * Math.sin(a);
              return [
                ax + side[0] * Math.cos(a) * w,
                f(ax, az) - 1.5 + Math.sin(a) ** 0.8 * 23,
                az + side[1] * Math.cos(a) * w,
              ];
            };
          for (let k = 0; k < 22; k++) {
            const w = q => 2.7 - 1.35 * Math.sin(Math.PI * q) + 0.28 * Math.sin(q * 40);
            beam(
              bow(k / 22),
              bow((k + 1.12) / 22),
              w(k / 22),
              w((k + 1) / 22) * 0.93,
              hue(k / 21),
              lit ? 1.5 : 5,
              6,
              k * 0.35,
            );
          }
          // splinters that grow out of it, and about its feet
          for (let k = 0; k < 17; k++) {
            const q = 0.04 + (k / 16) * 0.92,
              c = bow(q),
              o = [
                side[0] * Math.cos(Math.PI * q),
                Math.sin(Math.PI * q) * 0.9 + 0.35,
                side[1] * Math.cos(Math.PI * q),
              ],
              e = ((k * 7) % 5) / 5 - 0.4,
              l = 3.2 + ((k * 5) % 4) * 1.1;
            beam(
              c,
              [c[0] + (o[0] + i.dx * e) * l, c[1] + o[1] * l, c[2] + (o[2] + i.dz * e) * l],
              0.85,
              0.06,
              hue(q),
              lit ? 1.5 : 5,
              6,
            );
          }
          for (const q of [1, -1]) {
            const x = ax + side[0] * 11.5 * q,
              z = az + side[1] * 11.5 * q;
            for (let k = 0; k < 4; k++)
              K.crystal(
                M,
                x + Math.cos(k * 1.7) * 3.4,
                z + Math.sin(k * 1.7) * 3.4,
                0.5 + (k % 3) * 0.16,
                hue(q > 0 ? 0.1 : 0.95),
                { y: f(x, z), kind: lit ? 1.5 : 5, n: 3 },
              );
            big.push([x, z, 3]);
          }
        }
        fallen();
        if (i.grid) planted(make);
        M.stands.push(...big);
        if (i === L[0] && typeof LOST !== "undefined") LOST.lookouts(M);
        if (i.core)
          OLDLAND.dress(M, i, {
            K,
            trunk,
            clear: (x, z, w) =>
              !(typeof B3_MORE !== "undefined" && B3_MORE.taken(i, i.x + x, i.z + z, w)) &&
              (typeof LOST === "undefined" || LOST.clear(i.id, x, z, w)),
          });
        if (typeof B3_MORE !== "undefined") B3_MORE.lay(M, i, { f, beam, lit: LIT });
        if (DICE[i.id]) M.seed = b3.rnd(AFTER);
      }
      if (typeof INDOORS !== "undefined") INDOORS.build(M, B3_ISLES);
      if (typeof WINTER !== "undefined") WINTER.build(M, B3_ISLES);
      return {
        env: Object.assign(
          K.env(t, {
            isles: L.filter(i => !i.cut).map(i => [i.x, i.z, i.r, i.p]),
            wat: t.stars ? H(0x0f3466) : t.day === 0.35 ? H(0x2a5a94) : H(0x1f7fb0),
            wat2: t.stars ? H(0x245a92) : t.day === 0.35 ? H(0x5a86b8) : H(0x4cbccc),
            // (as far as one can see: b3dgl.js draws no further than `far`)
            fog: [320, 2560, 0.96, 0],
            far: 2600,
          }),
        ),
        amb: "none",
        // how much of a lamp's light falls on a place
        pool: (x, z) => {
          for (const [i, L] of shining)
            if (Math.abs(x - i.x) < i.r && Math.abs(z - i.z) < i.r) return B3_MORE.pool(L, x, z);
          return 0;
        },
      };
    };
  return {
    L,
    trees,
    LAVA,
    h,
    at,
    out,
    SEA,
    get edge() {
      return edge;
    },
    get charted() {
      return charted;
    },
    // farther out than anybody or anything can be: what friends say of places is held to it
    FAR: 5200,
    // how much further north the lost isles lie than they did: they stay beyond the chart, however far it goes
    get north() {
      return north;
    },
    // how far the sea and the chart go: to where they always did, and as far as the outermost island wants
    reach: (L = B3_ISLES.L) => {
      charted = Math.ceil(Math.max(CHARTED, ...L.map(i => (i.old ? 0 : Math.hypot(i.x, i.z) + i.r * 1.4))));
      north = charted - CHARTED;
      for (const i of B3_ISLES.L) if (i.old) i.z = i.home - north;
      return (edge = EDGE + north);
    },
    APART,
    APART2,
    BEFORE,
    raise,
    room,
    free,
    berth,
    MILL,
    BENCH,
    HUB,
    from: placeOn,
    plot,
    // (a map wants to know where the shore is: made.js, mapper.js)
    mapped,
    // the map of one of ours, as it comes with the game; and that island laid out by another one, or by its own again (changes.js)
    map: id => (Object.hasOwn(LAID, id) ? LAID[id] : null),
    relay: (id, m) => {
      const i = L.find(i => i.id === id);
      i.grid = GRID.lay(i, m || LAID[id], PLAN[id]);
    },
    // where to sit down or lie down on the other islands: [x, z, what to look at, how]
    SPOTS: i => {
      if (i.id === "pine") {
        const [x, z] = placeOn(i, CAMP),
          w = Math.atan2(x - i.x, z - i.z) + 2.4;
        return [
          [0.2, 5],
          [0.8, -5],
          [5.6, 1.4],
        ].map(([a, b]) => [
          x + Math.sin(w) * a + Math.cos(w) * b,
          z + Math.cos(w) * a - Math.sin(w) * b,
          [x, z],
          "sit",
        ]);
      }
      if (i.id === "palm") {
        const [x, z] = placeOn(i, SHADE);
        return [
          [2.4, 2.6, 0.5],
          [-3.4, 1.4, 0.75],
        ].map(([u, v, w]) => [x + u, z + v, [x + u + Math.sin(w) * 9, z + v + Math.cos(w) * 9], "sleep"]);
      }
      if (i.id === "lantern") {
        const [x, z] = placeOn(i, ARCH);
        return [
          [7, -5],
          [7, 5],
          [9, 0],
        ].map(q => [...placeOn(i, [ARCH[0] + q[0] + 6, q[1]]), [x, z], "sit"]);
      }
      return [];
    },
    // the chest by the wreck: beside her, as she lies
    CHEST: i => {
      const [x, z] = placeOn(i, WRECK),
        w = Math.atan2(i.dx, i.dz) + 0.9;
      return [x - Math.cos(w) * 11.5 + Math.sin(w) * 5, z + Math.sin(w) * 11.5 + Math.cos(w) * 5];
    },
    WRECK,
    SHADE,
    CAMP,
    ARCH,
  };
})();
