// The insides of houses as maps, and what there is to furnish them with. A room is a square of a map like any island's (grid.js): tiles, two units wide (three of them to a tile of Hearth's), counted from the middle of the room, with `walls`, `floor` and `flags` as Greenhorn Isle has them, and the furniture is its `things`. No picture is made here, only what there is, where it fits and what is wrong with it: indoors.js draws it, decorator.js is the page where a player moves it about.
//   a room as it is kept:  {look: {wall, low, floor, cloth}, things: [[kind, x, z, size, way it looks, colour, second colour]]}
//   x and z in units from the middle, x across and z toward the door; the way it looks as in a map, by quarters: 0 toward the door, π/2 to the right of whoever comes from the back; colours #rrggbb, "" for what the thing has by itself
// Three layers lie over one another: rugs, what stands, and what hangs on a wall. In each of them a tile holds one thing. The tiles inside the door stay clear, so nobody can wall themselves in or out.
// To add a piece: a line in KINDS here, and how it is made under the same name in furniture.js (or in indoors.js, for those that were there first).
const DECOR = (() => {
  const T = 2,
    Q = Math.PI / 2,
    // how many things a room holds: a friend who comes over has to be sent all of them
    MOST = 70,
    HEX = /^#[0-9a-f]{6}$/i,
    KEYS = /^(home|cottage|i_[a-z0-9]{4,12})$/;
  // name, wide, deep (in tiles, as seen from its front), and: on "rug" or "wall" (else it stands); sizes: how many times as large it can be; ink: what its colours are for, and what they are if nobody says
  const k = (name, w, d, ink = {}, more) =>
    Object.assign({ name, w, d, ink: Object.entries(ink), on: "", sizes: 1 }, more);
  const RUG = { on: "rug" },
    WALL = { on: "wall" };
  const GROUPS = {
    rest: {
      name: "Beds and seats",
      has: {
        bed: k("Bed", 5, 8, { Quilt: "#4fa8e8", Frame: "#6a4a30" }),
        futon: k("Futon", 5, 8, { Quilt: "#7a4fc0", Mattress: "#e8e4f0" }),
        sofa: k("Sofa", 8, 3, { Cover: "#3a5a8c" }),
        settee: k("Small sofa", 6, 3, { Cover: "#a85a48" }),
        armchair: k("Armchair", 4, 3, { Cover: "#5a8a6a" }),
        cushion: k("Cushion", 2, 2, { Cover: "#2f6fb4" }),
        stool: k("Stool", 2, 2, { Seat: "#c8503c" }),
      },
    },
    work: {
      name: "Tables and shelves",
      has: {
        table: k("Low table", 3, 3, { Wood: "#b07a48" }),
        dining: k("Dining table", 7, 8, { Stools: "#c8503c", Wood: "#a8703c" }),
        desk: k("Desk and chair", 6, 5, { Wood: "#9a6a40", Chair: "#3a5a8c" }),
        workbench: k("Workbench", 7, 3, { Wood: "#7a5a34" }),
        shelf: k("Bookcase", 4, 1, { Wood: "#7a5030" }),
        lowshelf: k("Low bookcase", 3, 1, { Wood: "#7a5030" }),
        dresser: k("Dresser", 4, 2, { Wood: "#9a6a40" }),
        wardrobe: k("Wardrobe", 5, 2, { Wood: "#b8885c" }),
        chest: k("Chest", 3, 2, { Wood: "#8a5a34", Bands: "#c8a040" }),
        screen: k("Folding screen", 5, 1, { Paper: "#f0e8d8", Frame: "#3a2a24" }),
      },
    },
    warm: {
      name: "Kitchen and warmth",
      has: {
        stove: k("Stove", 3, 2, { Iron: "#34343c" }),
        kitchen: k("Kitchen", 8, 3, { Doors: "#5a9a8a" }),
        teatable: k("Tea table", 4, 3, { Wood: "#5a3a2a", Pot: "#2f6b5c" }),
        barrel: k("Barrel", 2, 2, { Wood: "#9a6a40" }),
      },
    },
    light: {
      name: "Lamps",
      has: {
        lamp: k("Tall lamp", 2, 2, { Shade: "#f4e0b0" }),
        bedside: k("Lantern on a stand", 1, 1, { Wood: "#7a5030" }),
        paperlamp: k("Paper lamp", 1, 1, { Light: "#ffd9a0" }),
        tube: k("Light tube", 1, 1, { Light: "#6fe8dc" }),
        shroomlamp: k("Mushroom lamp", 2, 2, { Cap: "#f0a83c" }),
      },
    },
    play: {
      name: "To play and wonder at",
      has: {
        decks: k("Turntables", 11, 3),
        synth: k("Keyboard", 5, 2, { Case: "#2c2e3a", Light: "#ff7ac8" }),
        cabinet: k("Arcade cabinet", 3, 2, { Case: "#5a3fa8", Light: "#6fe8dc" }),
        orrery: k("Orrery", 3, 3, { Metal: "#d8a040" }),
        globe: k("Globe", 2, 2, { Sea: "#3a8ac0" }),
        telescope: k("Telescope", 2, 2, { Metal: "#c89038" }),
        crates: k("Crates", 3, 2, { Wood: "#b08a5c" }),
      },
    },
    green: {
      name: "Plants and water",
      has: {
        plant: k("Plant", 1, 1, { Pot: "#b8603c" }, { sizes: 2 }),
        fern: k("Fern", 2, 2, { Pot: "#4a5a78" }),
        bonsai: k("Little tree", 2, 1, { Pot: "#3a5a8c" }),
        mushrooms: k("Mushrooms", 2, 2, { Caps: "#c84a3a" }),
        tank: k("Fish tank", 4, 2, { Stand: "#3a3a42" }),
      },
    },
    rugs: {
      name: "Rugs",
      has: {
        rug: k("Rug", 4, 3, { Rug: "#2f6fb4", Stripe: "#cfe8ff" }, { ...RUG, sizes: 4 }),
        round: k("Round rug", 3, 3, { Rug: "#c8503c", Stripe: "#f6d9a0" }, { ...RUG, sizes: 4 }),
        tatami: k("Straw mat", 3, 6, { Straw: "#c8bc84", Edge: "#3a4a3a" }, RUG),
      },
    },
    wall: {
      name: "On the wall",
      has: {
        swirl: k("The swirl", 4, 1, { Frame: "#4a3020" }, WALL),
        sea: k("A boat", 2, 1, { Frame: "#4a3020" }, WALL),
        island: k("An island", 3, 1, { Sand: "#f2deaa", Land: "#58a84c" }, WALL),
        poster: k("Poster", 2, 1, { Paper: "#7a4fc0", Print: "#ffd070" }, WALL),
        hooks: k("Coat hooks", 3, 1, { Coat: "#e8e8ee" }, WALL),
        scarf: k("A long scarf", 2, 1, { Scarf: "#7a5ab0", Hook: "#c89038" }, WALL),
        clock: k("Clock", 2, 1, { Case: "#8a5a34" }, WALL),
        board: k("Chalkboard", 4, 1, { Board: "#24423a", Frame: "#8a6a44" }, WALL),
        banner: k("Banner", 2, 1, { Cloth: "#7a4fc0", Sign: "#6fe8dc" }, WALL),
        gears: k("Gears", 3, 1, { Metal: "#c89038" }, WALL),
        ring: k("Neon ring", 3, 1, { Light: "#ff7ac8" }, WALL),
        wave: k("Neon wave", 4, 1, { Light: "#6fe8dc" }, WALL),
        sconce: k("Wall lamp", 1, 1, { Light: "#ffd9a0" }, WALL),
      },
    },
  };
  const KINDS = Object.assign(Object.create(null), ...Object.values(GROUPS).map(g => g.has));
  const PARTS = { wall: "Walls", low: "Wainscot", floor: "Floor", cloth: "Curtains" };

  // ---- the room of a house, in tiles. h: the house (HOUSES in indoors.js): its inner half in both measures, its size, and where its door is
  const rooms = new WeakMap();
  const room = h => {
    let R = rooms.get(h);
    if (R) return R;
    const half = v => Math.max(2, Math.floor((v - 0.35) / T)) * T,
      // (as many tiles to either side, so that the middle of the room lies where four of them meet. x, z: from there to the last tile's edge)
      x = half(h.iw),
      z = half(h.id),
      large = h.W > 70,
      s = h.size,
      side = 11 * s * 0.66,
      back = s * (large ? 16.7 : 13.9),
      wide = s * (large ? 7.9 : 7.4),
      front = s * (large ? -16 : 8),
      span = (m, r) => [m - r, m + r];
    R = {
      x,
      z,
      // (what is left between the last tile and the wall)
      gx: h.iw - x,
      gz: h.id - z,
      door: [Math.floor((h.da - h.dw) / T) * T, Math.ceil((h.da + h.dw) / T) * T],
      clear: z < 14 ? 2 * T : 3 * T,
      // what nothing hangs before, by the way that wall looks: windows with their curtains, and the door
      shut: [
        [span(-back, wide), span(back, wide)],
        [span(0, side)],
        [span(front, 7.3 * s), span(h.da, h.dw + 0.6)],
        [span(0, side)],
      ],
    };
    rooms.set(h, R);
    return R;
  };
  const way = t => (((Math.round((t[4] || 0) / Q) % 4) + 4) % 4) | 0;
  // half as wide and half as deep as the tiles it takes, across the room and toward the door
  const half = t => {
    const K = KINDS[t[0]],
      n = t[3] || 1,
      w = (K.w * n * T) / 2,
      d = (K.d * n * T) / 2;
    return way(t) % 2 ? [d, w] : [w, d];
  };
  const foot = t => {
    const [a, b] = half(t);
    return [t[1] - a, t[2] - b, t[1] + a, t[2] + b];
  };
  // the nearest place on the tiles, inside the room. What hangs goes to the nearest wall and looks into the room (keep: it stays on the wall it is on)
  const snap = (R, t, keep) => {
    let [kind, x, z, n, turn, ...ink] = t;
    const K = KINDS[kind];
    n = Math.max(1, Math.min(K.sizes, Math.round(n || 1)));
    if (K.on === "wall" && !keep) {
      const far = [z + R.z, x + R.x, R.z - z, R.x - x];
      turn = far.indexOf(Math.min(...far)) * Q;
    }
    const w = way([kind, 0, 0, 1, turn]),
      [a, b] = half([kind, 0, 0, n, w * Q]);
    if (K.on === "wall") {
      if (w === 0) z = -R.z;
      if (w === 1) x = -R.x;
      if (w === 2) z = R.z;
      if (w === 3) x = R.x;
    }
    const on = (v, r, most) => {
      // (as far as there is room for it; -0 is 0)
      const q = Math.round((v - r) / T) * T + r;
      return Math.max(-most + r, Math.min(most - r, q)) + 0;
    };
    return [kind, on(x, a, R.x), on(z, b, R.z), n, Math.round(w * Q * 1e4) / 1e4, ...ink];
  };
  const over = (a, b, by = 0.01) => a[0] < b[2] - by && b[0] < a[2] - by && a[1] < b[3] - by && b[1] < a[3] - by;
  // why it can't be there, among these: "" if it can
  const why = (R, L, t) => {
    const K = KINDS[t[0]],
      f = foot(t);
    if (f[0] < -R.x - 0.01 || f[2] > R.x + 0.01 || f[1] < -R.z - 0.01 || f[3] > R.z + 0.01)
      return "It's too large for this room.";
    if (K.on === "wall") {
      const w = way(t),
        [a, b] = w % 2 ? [f[1], f[3]] : [f[0], f[2]],
        at = [f[1] <= -R.z + 0.01, f[0] <= -R.x + 0.01, f[3] >= R.z - 0.01, f[2] >= R.x - 0.01][w];
      if (!at) return "It hangs on a wall.";
      // (a frame may come up to a window's, so a little is let pass)
      if (R.shut[w].some(q => a < q[1] - 0.8 && b > q[0] + 0.8))
        return w === 2 ? "The door or a window is there." : "There's a window there.";
    } else if (K.on === "" && over(f, [R.door[0], R.z - R.clear, R.door[1], R.z])) return "The way in stays clear.";
    for (const o of L)
      if (o !== t && KINDS[o[0]].on === K.on && (K.on !== "wall" || way(o) === way(t)) && over(f, foot(o)))
        return KINDS[o[0]].name + " is in the way.";
    return "";
  };
  // what of it finds room here, each on its tiles, and what doesn't. A room may have become smaller, or be another than it was made for
  const split = (R, L) => {
    const out = [],
      rest = [];
    for (const t of L) {
      const q = snap(R, t, true);
      if (why(R, out, q)) rest.push(t);
      else out.push(q);
    }
    return [out, rest];
  };
  const fit = (R, L) => split(R, L)[0];
  // the nearest place where it finds room among the others, no further off than `far`: the thing there, or null
  const near = (R, L, t, far = 1e9) => {
    if (!why(R, L, t)) return t;
    let best = far,
      to = null;
    for (let z = -R.z; z <= R.z; z += T)
      for (let x = -R.x; x <= R.x; x += T) {
        const d = Math.hypot(x - t[1], z - t[2]);
        if (d >= best) continue;
        const q = snap(R, [t[0], x, z, ...t.slice(3)], true);
        if (!why(R, L, q)) [best, to] = [d, q];
      }
    return to;
  };

  // ---- as data, that may come from anywhere: a save, a friend, a pack
  const ink = v => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : "");
  const thing = t => {
    if (!Array.isArray(t) || typeof t[0] !== "string" || !KINDS[t[0]]) return null;
    if (![t[1], t[2]].every(v => Number.isFinite(v) && Math.abs(v) <= 64)) return null;
    const K = KINDS[t[0]],
      n = Math.max(1, Math.min(K.sizes, Math.round(+t[3]) || 1)),
      w = way([0, 0, 0, 0, Number.isFinite(t[4]) && Math.abs(t[4]) < 100 ? t[4] : 0]),
      L = K.ink.map((_, i) => ink(t[5 + i]));
    while (L.length && !L[L.length - 1]) L.pop();
    return [t[0], Math.round(t[1]), Math.round(t[2]), n, Math.round(w * Q * 1e4) / 1e4, ...L];
  };
  const clean = q => {
    if (!q || typeof q !== "object" || !Array.isArray(q.things)) return null;
    const look = {};
    for (const p in PARTS) if (q.look && ink(q.look[p])) look[p] = ink(q.look[p]);
    return { look, things: q.things.slice(0, MOST).map(thing).filter(Boolean) };
  };
  const cleanAll = q => {
    const out = {};
    if (q && typeof q === "object" && !Array.isArray(q))
      for (const id of Object.keys(q).slice(0, 40)) {
        const r = KEYS.test(id) && clean(q[id]);
        if (r) out[id] = r;
      }
    return out;
  };

  // ---- how the houses are to begin with
  const LOOK = {
      home: { wall: "#e9dcc0", low: "#4a5a78", floor: "#a8774a", cloth: "#4fa8e8" },
      cottage: { wall: "#f0dfb8", low: "#7a9a6a", floor: "#b98a58", cloth: "#e08a3a" },
    },
    // and one on an island that somebody raised is one of these: walls, wainscot, floor, rug and its stripe, bed and its quilt
    OWN = [
      ["#efe4cc", "#9a5a48", "#b08454", "#b84a40", "#f4e0b8", "#6a4028", "#d86a4a"],
      ["#e2e6da", "#5a7a6a", "#9c7a50", "#4a8a6a", "#e8f0d0", "#5a4a38", "#6ab088"],
      ["#e8dfee", "#6a5a8a", "#a07a5a", "#7a5ab0", "#f0e0ff", "#4a3a50", "#a080d8"],
      ["#f4ecd4", "#3e7a98", "#b89060", "#e0a83a", "#fff4d0", "#7a5a34", "#4a98c0"],
    ];
  const START = {
    home: [
      ["rug", 0, 1, 3, 0],
      ["bed", -19, -12, 1, 0, "#4fa8e8", "#2b2f3a"],
      ["bedside", -13, -19, 1, 0],
      ["swirl", -2, -19, 1, 0],
      ["stove", 7, -18, 1, 0],
      ["shelf", 23, -16, 1, 3],
      ["table", 1, 1, 1, 0],
      ["cushion", -4, 2, 1, 0],
      ["cushion", 6, 2, 1, 0, "#e8e8f0"],
      ["sofa", 21, 6, 1, 3],
      ["lamp", 22, -4, 1, 0],
      ["decks", -21, 7, 1, 1],
      ["plant", 22, 18, 2, 0],
      ["plant", -3, -19, 1, 0],
      ["hooks", -23, 17, 1, 1],
    ],
    cottage: [
      ["rug", 4, 1, 3, 0, "#c8503c", "#f6d9a0"],
      ["rug", -16, 8, 2, 0, "#5a8a5a", "#e8f0d0"],
      ["bed", -23, -12, 1, 0, "#e08a3a", "#8a5a36"],
      ["bed", -13, -12, 1, 0, "#7a4ac0", "#8a5a36"],
      ["stove", 25, -18, 1, 0],
      ["dresser", 18, -18, 1, 0],
      ["kitchen", 2, -17, 1, 0],
      ["dining", 19, 4, 1, 0],
      ["sofa", -16, 17, 1, 2, "#a85a48"],
      ["table", -15, 7, 1, 0],
      ["lamp", -26, 18, 1, 0],
      ["wardrobe", -26, 3, 1, 1],
      ["plant", 26, 18, 2, 0],
      ["shelf", 27, -4, 1, 3],
      ["sea", -4, -19, 1, 0],
    ],
  };
  const turned = L => L.map(t => [...t.slice(0, 4), t[4] * Q, ...t.slice(5)]);
  const hex = v => "#" + (v & 0xffffff).toString(16).padStart(6, "0");
  const begun = new WeakMap();
  const start = h => {
    if (!begun.has(h)) begun.set(h, first(h));
    return begun.get(h);
  };
  const first = h => {
    if (START[h.key]) return { look: LOOK[h.key], things: turned(START[h.key]) };
    const R = room(h),
      { x, z } = R,
      out = [],
      [wall, low, floor, rug, rim, bed, quilt] = OWN[Math.floor(h.of.p * 1.7) % OWN.length];
    const L = turned([
      ["bed", -x + 5, -z + 8, 1, 0, quilt, bed],
      ["bedside", -x + 11, -z + 1, 1, 0],
      ["rug", x > 14 ? 4 : 3, 2, x > 14 ? 2 : 1, 0, rug, rim],
      ["stove", x - 3, -z + 2, 1, 0],
      ["shelf", x - 1, 0, 1, 3],
      ["table", 1, 3, 1, 0],
      ["cushion", 6, 5, 1, 0, rim],
      ["cushion", -4, 2, 1, 0, rug],
      ["plant", -x + 1, z - 1, 1, 0],
      ...(x > 15
        ? [
            ["settee", -x + 3, z - 6, 1, 1, quilt],
            ["lamp", x - 2, -z + 8, 1, 0],
          ]
        : []),
      // (the island itself, as somebody painted it)
      ["island", 1, -z, 1, 0, hex(h.of.sand), hex(h.of.land)],
    ]);
    // (these rooms are of many sizes: whatever would be in the way of something else moves aside, or hangs on another wall)
    for (const t of L) {
      let q = null;
      for (let w = 0; w < 4 && !q; w++)
        q = near(R, out, snap(R, [...t.slice(0, 4), t[4] + w * Q, ...t.slice(5)], true));
      if (q) out.push(q);
    }
    return { look: { wall, low, floor, cloth: quilt }, things: out };
  };
  // the name a house goes by in the save, or "" for one that nobody furnishes (Wingnut's workshop, Bobobson's van)
  const key = h => (h.of ? h.of.id : KEYS.test(h.key) ? h.key : "");

  // ---- a room as the map that it is, whole: what GRID.check and anybody else who reads maps can take
  const map = (h, q) => {
    const R = room(h),
      W = (R.x * 2) / T,
      D = (R.z * 2) / T,
      tile = (f, from = 0) =>
        Array.from({ length: D }, (_, b) => Array.from({ length: W }, (_, a) => f(a, b)).join("")),
      at = a => -R.x + (a + 0.5) * T,
      door = a => at(a) > R.door[0] && at(a) < R.door[1];
    return {
      grid: 1,
      tile: T,
      unit: 1,
      from: [-W / 2, -D / 2],
      squares: [
        {
          at: [0, 0],
          floor: tile(() => "w"),
          walls: tile((a, b) =>
            ((b ? 0 : 1) | (a < W - 1 ? 0 : 2) | (b < D - 1 || door(a) ? 0 : 4) | (a ? 0 : 8)).toString(16),
          ),
          flags: tile((a, b) => (door(a) && (D - b) * T <= R.clear ? "1" : "0")),
        },
      ],
      // (a map's things lie by tiles from the middle)
      things: fit(R, q.things).map(t => [t[0], t[1] / T, t[2] / T, ...t.slice(3)]),
    };
  };
  return {
    T,
    Q,
    MOST,
    KINDS,
    GROUPS,
    PARTS,
    room,
    way,
    half,
    foot,
    snap,
    why,
    fit,
    split,
    near,
    thing,
    clean,
    cleanAll,
    start,
    key,
    map,
  };
})();
