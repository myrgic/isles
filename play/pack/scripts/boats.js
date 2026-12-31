// Boats: which there are to be had, what each can be dressed with (paint, cloth, what is painted on it, a figurehead, flags, lanterns, lights in the rigging, something for the deck), and the yard on the piers east of Hearth Isle where Chips builds them. One starts with a rowboat, and the rest are saved up for.
// The models are tools/blender/animals.py (the boats) and boats.py (all else). A look is {slot: id}, one for each boat, in S.yard.look; friends are told it as a line of letters (`code`). isles.js calls start, paint, gear, scene, tick, drive, eye; land.js calls pier; counter.js sells the boats. Author: wingnut
"use strict";
const BOATS = (() => {
  Object.assign(HD_MONS, HD_BOATS);
  for (const n in HD_BOATS) {
    MON_FACE[n] = HD_BOATS[n].face;
    MON_STANCE[n] = HD_BOATS[n].stance;
  }
  const TAU = Math.PI * 2,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    $ = id => document.getElementById(id);
  let H = null,
    A = null,
    T = 0,
    X = null; // while one is being dressed: {o, slot, i, try, az, el, …}

  // ---- the yard, from the middle of Hearth Isle: a walk of planks out from the shore, a wide stage with his shed on it, a finger of planks to the north, and berths about them
  const TOP = 3.4,
    WALK = [208, -25, 412, -15],
    STAGE = [410, -64, 512, 42],
    FINGER = [451, -212, 461, -62],
    SHED = [440, -38, 1.2],
    SHOP = [440, 7],
    WHO = [440, -8],
    DOCK = [474, 80, Math.PI / 2], // where a boat lies that is being dressed
    BERTH = {
      skiff: [396, 3, Math.PI / 2],
      sloop: [536, -12, 0],
      brigantine: [421, -152, 0],
      galleon: [500, -184, 0],
    },
    // what one can't walk through: [x, z, how wide]
    SOLID = [
      ...[-16, -5, 6, 17].map(x => [SHED[0] + x, SHED[1] - 10.5, 5]),
      ...[-1, 1].flatMap(q => [-1, 1].map(p => [SHED[0] + q * 20.4, SHED[1] + p * 13.2, 1.6])),
      ...[-17, 0, 17].map(z => [494, -34 + z, 8]),
      [484, 24, 4.5], [418, 26, 5], [429, 27, 3],
    ]; // prettier-ignore
  const home = () => H.isles.L[0];
  // whether there is a pier in the way of a hull there
  const pierAt = (x, z, m = 0) => {
    const i = B3_ISLES.L[0],
      u = x - i.x,
      v = z - i.z;
    return [WALK, STAGE, FINGER].some(([a, b, c, d]) => u > a - m && u < c + m && v > b - m && v < d + m);
  };
  const pier = (M, i, { f, beam, wood, r }) => {
    const { mul } = b3;
    const lay = ([x0, z0, x1, z1], side, up = () => TOP) => {
      const along = x1 - x0 > z1 - z0,
        l = along ? x1 - x0 : z1 - z0,
        w = along ? z1 - z0 : x1 - x0,
        at = (u, v) => (along ? [i.x + x0 + u, i.z + z0 + v] : [i.x + x0 + v, i.z + z0 + u]),
        lanes = Math.max(1, Math.round(w / 26));
      for (let q = 0; q < lanes; q++)
        for (let u = 1.3, k = 0; u < l; u += 2.6, k++) {
          const [x, z] = at(u, ((q + 0.5) * w) / lanes);
          M.box(x, up(u) - 0.6 + ((k + q) % 2) * 0.03, z, w / lanes - 0.12, 0.6, 2.64, mul(wood, 0.62 + r() * 0.24), 0, 0, (along ? Math.PI / 2 : 0) + (r() - 0.5) * 0.012); // prettier-ignore
        }
      // what it stands on, and a post now and then with a rope from one to the next
      for (let u = 3; u < l; u += 13)
        for (const v of w > 30 ? [2, w * 0.35, w * 0.68, w - 2] : [0.6, w - 0.6]) {
          const [x, z] = at(u, v),
            rim = v < 3 || v > w - 3,
            tall = rim && side(u, v) ? 5 + r() : -0.5;
          beam([x, Math.max(-10, f(x, z) - 1), z], [x, up(u) + tall, z], 0.75, 0.62, mul(wood, 0.66));
        }
    };
    // (it comes up off the sand)
    lay(
      WALK,
      () => true,
      u => 2.3 + (TOP - 2.3) * clamp(u / 28),
    );
    lay(STAGE, (u, v) => u < 6 || v > 90 || (u > 40 && u < 60) || u > 98);
    lay(FINGER, u => u > 8);
  };

  // ---- what there is to be had
  // the boats, in the order one works up to them
  const FLEET = {
    rowboat: { price: 0 },
    skiff: {
      price: 120,
      about:
        "One mast, one sail, one of you at the back with the stick. She's quick, and you can put her down to dry on any beach.",
    },
    sloop: {
      price: 480,
      about:
        "Room for a crew and a kettle. Turns when you tell her. Best thing I ever drew on the back of a biscuit tin.",
    },
    brigantine: {
      price: 1300,
      about: "Two masts. Slower round a corner, but she doesn't mind weather, and everybody gets a rail to lean on.",
    },
    galleon: {
      price: 3200,
      about: "Three masts and more windows than I've got. I built her to see if I could. I could. Please take her.",
    },
  };
  // paint: [W planks, H tar, D pale planks, P the band under the rail, L the line at the water, Q the pattern along her side, G what is gold]
  const SLOTS = [
    {
      id: "paint",
      name: "Paint",
      L: [
        ["", "As she was built", 0],
        ["drift", "Driftwood", 0, ["#a89480", "#6c6058", "#c4b09a", "#8c7c6c", "#e4d8c4", "", "#b09468"]],
        [
          "cherry",
          "Cherry and cream",
          60,
          ["#a83840", "#5c2430", "#d0a07c", "#f4e6cc", "#f4e6cc", "#f4e6cc", "#f0b850"],
        ],
        ["lagoon", "Lagoon", 60, ["#3c9c98", "#1f4c5c", "#d8b484", "#f8f0dc", "#f8a868", "#f8f0dc", "#f0b850"]],
        ["moss", "Moss and copper", 80, ["#5c7c44", "#30402c", "#c09868", "#b8683c", "#e8d8a8", "#e0a050", "#d88850"]],
        ["bee", "Bumblebee", 90, ["#f0b838", "#30282c", "#d8a468", "#30282c", "#fff4d8", "#30282c", "#30282c"]],
        ["candy", "Seaside rock", 110, ["#f8b4c8", "#a85c84", "#f0d0b0", "#7cd0d8", "#ffffff", "#ffffff", "#f8d878"]],
        ["navy", "The admiral's", 140, ["#30426c", "#1c2440", "#b88458", "#c83c40", "#f4ecdc", "#f4ecdc", "#f8c850"]],
        ["ghost", "Ghost", 180, ["#d8e4e8", "#8ca0ac", "#e8ecec", "#a8c0c8", "#ffffff", "#a8c0c8", "#c8d4dc"]],
        ["storm", "Weather coming", 180, ["#5c6884", "#2c3048", "#a88c84", "#f084b4", "#c8d4ec", "#f084b4", "#c8d0e0"]],
        ["night", "Black and gold", 260, ["#34303c", "#1c1a24", "#8c6448", "#f0b850", "#f0b850", "#f0b850", "#f8cc60"]],
        ["neon", "Neon", 320, ["#2c2448", "#14101f", "#4c4470", "#f03ca8", "#3cf0e0", "#3cf0e0", "#f03ca8"], "Somewhere it's always night, and the signs are on. They'd know this pink.", () => !!H.S.city], // prettier-ignore
        ["gilt", "All of it gold", 900, ["#f0b850", "#a06830", "#e8c078", "#fff0b8", "#fff8dc", "#fff8dc", "#ffe08c"], "I'd need to see gold to match it. Bring up three chests from the sea floor.", () => ((H.S.sunk || {}).got || []).length > 2], // prettier-ignore
      ],
    },
    {
      // cloth: [S the cloth, J the band at its foot, B what is painted on it, C what that is picked out in]
      id: "cloth",
      name: "Sails",
      open: k => k !== "rowboat",
      L: [
        ["", "Plain canvas", 0, ["#f6ead4", "#2f94ee", "#2f94ee", "#f0a838"]],
        ["red", "Old red", 40, ["#c8483c", "#8c2c34", "#fff0d8", "#f0b850"]],
        ["navy", "Deep blue", 40, ["#34508c", "#f4ecdc", "#f4ecdc", "#f8c850"]],
        ["sea", "Sea glass", 60, ["#8cd4c4", "#2f7c88", "#205c70", "#fff8ec"]],
        ["sun", "Marigold", 60, ["#f8c040", "#d8602c", "#b83c2c", "#fff4d8"]],
        ["rose", "Rose", 60, ["#f4a4b8", "#fff4f0", "#c03c6c", "#fff4f0"]],
        ["leaf", "Leaf", 80, ["#8cb858", "#486c38", "#30502c", "#f0ecb0"]],
        ["dusk", "Dusk", 120, ["#7c5cb0", "#f08c7c", "#ffd078", "#ffffff"]],
        ["black", "Black", 160, ["#38343e", "#c83c44", "#f4ecdc", "#c83c44"]],
        ["snow", "Snow", 160, ["#fbfcff", "#9cc4e8", "#5c94cc", "#d0e4f8"]],
        ["volt", "Neon", 300, ["#2c2050", "#3cf0e0", "#ff4cb4", "#3cf0e0"], "That's no colour I can mix by daylight. Go and see a city.", () => !!H.S.city], // prettier-ignore
      ],
    },
    {
      id: "mark",
      name: "Emblem",
      open: k => k !== "rowboat",
      L: [
        ["", "The spiral", 0, "e_spiral"],
        ["none", "Nothing", 0, null],
        ["sun", "A pleased sun", 40, "e_sun"],
        ["moon", "Moon and stars", 40, "e_moon"],
        ["anchor", "Anchor", 40, "e_anchor"],
        ["paw", "Paw", 50, "e_paw"],
        ["leaf", "Seven fingers", 50, "e_leaf"],
        ["whale", "Whale", 60, "e_whale"],
        ["bones", "What's left of a fish", 60, "e_bones"],
        ["spade", "Spade", 80, "e_spade"],
        ["cat", "One eye open", 80, "e_cat"],
        ["storm", "Cloud and bolt", 100, "e_storm"],
        ["crown", "Crown", 200, "e_crown"],
        ["first", "First over the line", 10, "e_first", "That one goes on a winner. Two tall flags, off my yard. Bring something with a sail.", () => SAILRACE.won()], // prettier-ignore
      ],
    },
    {
      id: "head",
      name: "Figurehead",
      L: [
        ["", "As she was built", 0, "f_ram"],
        ["none", "Nothing", 0, null],
        ["ram", "Ram", 60, "f_ram"],
        ["swan", "Swan", 120, "f_swan"],
        ["cat", "Ship's cat", 140, "f_cat"],
        ["narwhal", "Narwhal", 180, "f_narwhal"],
        ["horse", "Horse, mostly", 220, "f_horse"],
        ["duck", "The admiral", 160, "f_duck", "He only goes on a winner. Win a rowing race first.", () => ((H.S.rowed || {}).won || 0) > 0], // prettier-ignore
        ["dragon", "Dragon", 380, "f_dragon", "I carve what I've been told about. Fly a dragon through the rings, and tell me.", () => ((H.S.sky || {}).best || 0) > 0], // prettier-ignore
        ["angler", "Something with a lamp", 420, "f_angler", "You'd have to have been all the way down. I haven't. I won't.", () => !!H.S.below], // prettier-ignore
        ["seraph", "It looks back", 480, "f_seraph", "There's a light on Pinewood that goes up. Go up, then we'll talk.", () => !!H.S.above], // prettier-ignore
      ],
    },
    {
      id: "flag",
      name: "Flags",
      open: k => k !== "rowboat",
      L: [
        ["", "As she was built", 0],
        ["red", "Red", 15, "#dc4840"],
        ["gold", "Gold", 15, "#f8c040"],
        ["green", "Green", 15, "#58a854"],
        ["sky", "Sky", 15, "#58b0e8"],
        ["pink", "Pink", 15, "#f484b4"],
        ["white", "White", 15, "#fbf6ec"],
        ["black", "Black", 40, "#302c38"],
      ],
    },
    {
      // the light: its colour on the glass, and what it throws
      id: "lamp",
      name: "Lanterns",
      L: [
        ["", "Oil", 0, null, [1, 0.78, 0.42]],
        ["green", "Will-o'-the-wisp", 50, "#a8f07c", [0.5, 1, 0.4]],
        ["blue", "Cold blue", 50, "#8ce0ff", [0.4, 0.8, 1.2]],
        ["violet", "Violet", 60, "#d0a0ff", [0.85, 0.5, 1.2]],
        ["rose", "Rose", 60, "#ffa8c4", [1.2, 0.5, 0.7]],
        ["red", "Red", 60, "#ff8068", [1.25, 0.35, 0.25]],
      ],
    },
    {
      id: "rig",
      name: "Rigging",
      open: k => k !== "rowboat",
      L: [
        ["", "Rope", 0],
        ["warm", "Fairy lights", 120, [[1, 0.8, 0.4]]],
        ["ice", "Icicles", 140, [[0.6, 0.9, 1], [0.85, 0.95, 1]]],
        ["many", "All the colours", 180, [[1, 0.4, 0.35], [1, 0.8, 0.3], [0.45, 1, 0.5], [0.4, 0.75, 1], [0.95, 0.5, 1]]],
      ], // prettier-ignore
    },
    {
      id: "deck",
      name: "On deck",
      L: [
        ["", "Clear", 0],
        ["gnome", "A gnome", 40, "w_gnome", 1],
        ["shroom", "A very large mushroom", 60, "w_mushroom", 0.7],
        ["bees", "Bees", 90, "w_beehive", 0.8],
        ["drums", "Drums", 120, "w_drums", 0.8],
        ["fish", "A fish tank", 160, "w_aquarium", 0.8],
      ],
    },
    {
      id: "aft",
      name: "At the wheel",
      open: k => FIT[k].aft,
      L: [
        ["", "Clear", 0],
        ["glass", "A telescope", 80, "w_telescope", 0.85],
        ["lava", "A lava lamp", 80, "w_lavalamp", 0.9],
        ["tune", "A gramophone", 140, "w_gramophone", 0.85],
        ["bean", "A beanbag", 60, "w_beanbag", 0.7],
      ],
    },
  ];
  const of = (slot, id) => slot.L.find(q => q[0] === id) || slot.L[0];
  // whether it can be had yet: [what Chips says of it, the test]
  const wants = (slot, q) => (typeof q[q.length - 1] === "function" ? [q[q.length - 2], q[q.length - 1]] : null);

  // ---- each boat as it is built (tools/blender/animals.py), in her own measure: x across, y up, z ahead
  // sails: [part, its yard's height, how far ahead, how tall, half its width, how full]. foot: where a figurehead stands, and how large. rig: the line the lights hang on. deck, aft: where something can stand
  const ship = (long, sails, line, deck, size) => {
    const bow = long * 0.54,
      bz = 14.2 + 5.5 * 0.97 ** 3;
    return {
      sails,
      foot: [0, bz - 7.6, bow + 4.4, size],
      rig: [[0, bz + 7.3, bow + long * 0.235], ...line, [0, 24.5, -long * 0.46]],
      deck,
      aft: [6.2, 17.5, -(long * 0.46 - 4.2)],
    };
  };
  const FIT = {
    rowboat: { sails: [], foot: [0, 8.7, 13.0, 0.5], deck: [0, 2.6, 7.7, 0.62] },
    skiff: {
      sails: [["sail0", 37.5, 7.0, 23, 11, 4.6]],
      foot: [0, 13.0, 20.9, 0.55],
      rig: [[0, 12.8, 20.4], [0, 44, 6.2], [0, 9, -17]], // prettier-ignore
      deck: [0, 2.6, 10.6, 0.7],
    },
    sloop: ship(68, [["sail0", 61.6, 10.72, 34.6, 19.5, 7.5]], [[0, 73, 9.5]], [0, 7.5, 28.5, 1], 0.86),
    brigantine: ship(92, [["sail0", 59.6, 24.2, 30.6, 18.5, 7.5], ["sail1", 67.6, -5.24, 38.6, 20, 7.5]], [[0, 71, 23], [0, 79, -6.4]], [0, 7.5, 40, 1], 0.92), // prettier-ignore
    galleon: ship(122, [["sail0", 51.94, 37.8, 26.94, 21, 7.5], ["sail1", 58.66, 9.74, 33.66, 23.5, 7.5]], [[0, 83, 36.6], [0, 95, 8.5], [0, 77, -18.3]], [0, 7.5, 53, 1.1], 1.06), // prettier-ignore
  };

  // ---- what one has
  const mine = () => H.S.yard || (H.S.yard = { boats: ["rowboat"], own: {}, look: {} });
  const has = (k, y = mine()) => k === "rowboat" || y.boats.includes(k);
  const owns = (slot, q) => !q[2] || (mine().own[slot.id] || []).includes(q[0]);
  const lookOf = o => {
    if (X && X.o === o) return X.try;
    if (o.look !== undefined) return o.look || {};
    return (H && H.S.yard && H.S.yard.look[o.kind]) || {};
  };
  // (a line of letters, one for each slot, and back again. Whatever isn't known is as she was built)
  const code = o => SLOTS.map(s => Math.max(0, s.L.indexOf(of(s, lookOf(o)[s.id] || ""))).toString(36)).join("");
  const read = t => {
    const L = {};
    if (typeof t === "string" && /^[0-9a-z]{1,16}$/.test(t))
      SLOTS.forEach((s, i) => {
        const q = s.L[parseInt(t[i] || "0", 36)];
        if (q && q[0]) L[s.id] = q[0];
      });
    return L;
  };
  // what she is called: what one has written, or else what she is
  const plain = t =>
    typeof t === "string"
      ? t
          .replace(/[^\p{L}\p{N} '’.,!?&-]/gu, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 20)
      : "";
  const called = k => ((H && H.S.yard && H.S.yard.names) || {})[k] || "the " + k;
  // (from a save, or from a file somebody sent)
  const clean = y => {
    const o = { boats: ["rowboat"], own: {}, look: {} };
    if (!y || typeof y !== "object") return o;
    for (const k in FLEET) if (k !== "rowboat" && Array.isArray(y.boats) && y.boats.includes(k)) o.boats.push(k);
    for (const k in FLEET) {
      const t = plain(y.names && y.names[k]);
      if (t) (o.names || (o.names = {}))[k] = t;
    }
    for (const s of SLOTS) {
      const L = y.own && y.own[s.id];
      if (Array.isArray(L)) o.own[s.id] = s.L.map(q => q[0]).filter(id => id && L.includes(id));
      for (const k in FLEET) {
        const id = y.look && y.look[k] && y.look[k][s.id];
        if (typeof id === "string" && s.L.some(q => q[0] === id)) (o.look[k] || (o.look[k] = {}))[s.id] = id;
      }
    }
    return o;
  };

  // ---- painting: a model's colours go by letters, and each has four tones
  const PAINT = new Map();
  const tones = c => {
    const n = parseInt(c.slice(1), 16),
      [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255],
      h = (...v) => v.reverse().reduce((a, q) => (a << 8) | clamp(Math.round(q), 0, 255), 0); // (blue first, as the card has them)
    return [
      h(r + (255 - r) * 0.42, g + (252 - g) * 0.4, b + (235 - b) * 0.36),
      h(r, g, b),
      h(r * 0.74, g * 0.7, b * 0.78),
      h(r * 0.5, g * 0.45, b * 0.58),
    ];
  };
  const mixed = (a, b, t) => {
    const [p, q] = [a, b].map(c => parseInt(c.slice(1), 16)),
      f = s => Math.round(((p >> s) & 255) + (((q >> s) & 255) - ((p >> s) & 255)) * t);
    return "#" + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1);
  };
  const dyed = (n, key, C) => {
    const k = n + ":" + key;
    let P = PAINT.get(k);
    if (P) return P;
    const own = A.kindOf(n).pal,
      D = HD_MONS[n];
    P = own.map((r, i) => {
      const c = C[D.mk[i]];
      return c && Array.isArray(r) ? tones(c).map((v, j) => (typeof r[j] === "number" ? v : r[j])) : r;
    });
    if (PAINT.size > 160) PAINT.clear();
    PAINT.set(k, P);
    return P;
  };
  // her own colours, on what `vessel` (isles.js) has made of her
  const paint = (t, o) => {
    const L = lookOf(o);
    if (!Object.keys(L).length) return t;
    const [p, c, f, l] = ["paint", "cloth", "flag", "lamp"].map(id =>
        of(
          SLOTS.find(s => s.id === id),
          L[id] || "",
        ),
      ),
      C = {};
    if (p[3]) "WHDPLQG".split("").forEach((k, i) => (C[k] = p[3][i] || p[3][0]));
    if (c[0]) Object.assign(C, { S: c[3][0], T: mixed(c[3][0], "#201828", 0.16), U: mixed(c[3][0], "#ffffff", 0.16), J: c[3][1] }); // prettier-ignore
    if (f[3]) C.F = f[3];
    if (l[3]) C.Y = l[3];
    const key = [p, c, f, l].map(q => q[0]).join(".");
    t.pal = dyed(o.kind, key, C);
    t.palKey = o.kind + ":" + key;
    return t;
  };
  // Her sails, as she goes: taken up to their yards while she lies still, let fall as she sets off, and the yards round with the wheel. A part is made smaller toward where it hangs (its place in the rig), and turned about that
  const CLOTH = /^(sail|top|jib)/;
  const trim = (t, o) => {
    const F = FIT[o.kind];
    if (!F) return t;
    // (no sails, but a lantern that hangs)
    if (!F.sails.length) return RIG.trim(t, o, F.sails, true);
    // (on show at the yard they are down)
    const shown = (X && X.o === o) || (COUNTER.on && COUNTER.state.i >= 0 && o.look && SALE[o.kind] === o),
      v = Math.abs(o.v || 0),
      want = shown || v > (o.set > 0.5 ? 2.5 : 5) ? 1 : 0,
      dt = Math.min(0.1, Math.max(0, T - (o.setT === undefined ? T : o.setT)));
    if (o.set === undefined) o.set = want;
    o.setT = T;
    if (want && !shown && o.set < 0.05 && o === H.boat) SOUND.whoosh();
    o.set = clamp(o.set + (want ? dt * 0.75 : -dt * 0.42));
    o.way =
      (o.way || 0) +
      (clamp((o.tr || 0) * 0.42 + (shown ? 0 : RIG.brace(o)), -0.55, 0.55) * Math.min(1, v / 20) - (o.way || 0)) *
        (1 - Math.exp(-dt * 2.2));
    HD_MONS[o.kind].rig.forEach((r, i) => {
      if (!CLOTH.test(r[0])) return;
      const jib = r[0] === "jib",
        // (one after another, the foremost first, and it comes down with a little too much)
        n = +(r[0].match(/\d/) || [0])[0],
        // (and the one before the mast is out of the way while one looks at what is painted on the others)
        u =
          jib && X && X.o === o && X.S[X.slot].id === "mark"
            ? 0
            : clamp(o.set * 1.5 - n * 0.16 - (r[0][0] === "t" ? 0.12 : 0)),
        e = u * u * (3 - 2 * u),
        f = 0.11 + 0.89 * e + 0.05 * Math.sin(u * Math.PI) * (want ? 1 : 0),
        a = jib ? 0 : o.way,
        [c, s] = [Math.cos(a), Math.sin(a)],
        z = 0.45 + 0.55 * e,
        k = t.pose.L[i],
        m = k.m,
        // turned about the mast, then smaller: R * S, by rows
        Q = [c, 0, s * z, 0, f, 0, -s, 0, c * z],
        M = Array.from({ length: 9 }, (_, j) =>
          [0, 1, 2].reduce((q, h) => q + m[((j / 3) | 0) * 3 + h] * Q[h * 3 + (j % 3)], 0),
        ),
        P = [r[2], r[3], r[4]],
        at = (W, p) => [0, 1, 2].map(j => W[j * 3] * p[0] + W[j * 3 + 1] * p[1] + W[j * 3 + 2] * p[2]),
        [p0, p1] = [at(m, P), at(M, P)];
      t.pose.L[i] = Object.assign({}, k, { m: M, o: k.o.map((q, j) => q + p0[j] - p1[j]) });
    });
    return RIG.trim(t, o, F.sails, shown);
  };
  // Her guns, which are loaded with nothing but colour: one after another, all of one side, and it goes off high up over the water (the rockets are Wingnut's: wild.js). o.fired is how often she has, twice over, and one more for the right side: friends are told that, and see it
  const GUNS = {
    sloop: [68, 11.5, [0.44]],
    brigantine: [92, 13, [0.36, 0.54]],
    galleon: [122, 16, [0.33, 0.42, 0.54, 0.62]],
  };
  let shots = [],
    smoke = [];
  const fire = (o, side) => {
    const g = GUNS[o.kind];
    if (!g || T - (o.shot || -99) < 4) return false;
    o.shot = T;
    o.fired = ((((o.fired || 0) >> 1) + 1) % 5000) * 2 + (side > 0 ? 1 : 0);
    g[2].forEach((f, k) =>
      shots.push({ o, side, at: T + 0.05 + k * 0.24, x: side * (g[1] * 0.96 + 1), z: g[0] * (0.54 - f), hue: k }),
    );
    return true;
  };
  const heard = (o, n) => {
    if (!Number.isInteger(n) || n < 0 || n > 10001) return;
    const was = o.fired;
    if (was !== undefined && was !== n) ((o.shot = -99), fire(o, n & 1 ? 1 : -1));
    o.fired = n;
  };
  const shooting = dt => {
    for (const q of shots.filter(q => T >= q.at)) {
      const { o, side } = q,
        k = H.ships[o.kind].size,
        [s, c] = [Math.sin(o.yaw), Math.cos(o.yaw)],
        [u, v] = [q.x * k, q.z * k],
        x = o.x + c * u + s * v,
        z = o.z - s * u + c * v,
        y = H.isles.SEA + (10.7 - H.ships[o.kind].draught / k) * k,
        [ox, oz] = [c * side, -s * side],
        r = (a, b) => a + Math.random() * (b - a);
      WILD.rockets.push({ x, z, y0: y, y: r(64, 118), t: 0, h: (q.hue * 2 + (o.fired >> 1)) % 5, n: 52, k: r(0.5, 1), dx: ox * r(56, 76) * (1 + q.hue * 0.34) + s * v * 1.3, dz: oz * r(56, 76) * (1 + q.hue * 0.34) + c * v * 1.3, s: Math.random() * 99 }); // prettier-ignore
      SOUND.boom(x, z);
      // (she feels it)
      if (o.sea) o.sea.v[2] += side * 0.22;
      for (let n = 0; n < 16; n++)
        smoke.push({
          p: [x, y, z],
          v: [ox * r(6, 26) + r(-3, 3), r(-1, 5), oz * r(6, 26) + r(-3, 3)],
          t: 0,
          l: r(0.9, 1.9),
        });
    }
    shots = shots.filter(q => T < q.at);
    for (const q of smoke) {
      q.t += dt / q.l;
      for (let i = 0; i < 3; i++) ((q.p[i] += q.v[i] * dt), (q.v[i] *= Math.exp(-dt * 2.4)));
      q.p[1] += dt * 2.2;
    }
    smoke = smoke.filter(q => q.t < 1);
  };
  const smoking = out => {
    for (const q of smoke) {
      if (q.t < 0.08) out.dot(q.p, 3.2, [1, 0.82, 0.45], 0.7, { s: 0, add: 0.9 });
      out.dot(q.p, 1.4 + q.t * 5.4, [0.93, 0.92, 0.95], 0.5 * (1 - q.t), { s: 0 });
    }
  };
  // (toward the side one looks at)
  const guns = () => {
    const o = H.boat;
    if (!GUNS[o.kind] || H.g.riding !== null || T - (o.shot || -99) < 4) return null;
    const a = A.st.yaw + Math.PI - o.yaw;
    return ["Fire the guns", () => fire(o, Math.sin(a) >= 0 ? 1 : -1)];
  };
  // her paint: W planks, H tar, D pale planks, P the band under the rail, L the line at the water, Q the pattern, G gold
  const hues = o => {
    const p = of(SLOTS[0], lookOf(o).paint || "")[3];
    return (p || ["#8c5c40", "#40323a", "#b88458", "#5a3ea0", "#ecd8b4", "", "#f0b850"]).map((c, _, L) => c || L[0]);
  };
  const glow = o =>
    of(
      SLOTS.find(s => s.id === "lamp"),
      lookOf(o).lamp || "",
    )[4];
  // a part of her, as it is just now
  const held = (t, part) => {
    const i = HD_MONS[t.name].rig.findIndex(r => r[0] === part),
      { m, o } = t.pose.L[Math.max(0, i)];
    return A.b3.mm(t.M, [m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, o[0], o[1], o[2], 1]);
  };
  // what she carries: t is she herself, as vessel made her
  const gear = (s, out, t, o, who = t.who) => {
    const F = FIT[o.kind];
    if (!F) return;
    const V = A.b3,
      L = lookOf(o),
      q = id =>
        of(
          SLOTS.find(s => s.id === id),
          L[id] || "",
        ),
      M = t.M,
      e = s.cam.eye,
      d = Math.hypot(e[0] - M[12], e[2] - M[14]),
      add = (id, n, m, far) => {
        if (d > far) return null;
        const g = H.thing(who + id, n, m);
        g.far = Math.min(far, t.far || 1e9);
        s.mons.push(g);
        return g;
      },
      mark = q("mark")[3];
    if (mark && F.sails.length && !(o.set < 0.35)) {
      const c = q("cloth");
      F.sails.forEach(([part, top, z, tall, wide, full], i) => {
        const g = add("em" + i, mark, V.mm(held(t, part), V.trs([0, top, z - 0.08], 0, [wide / 20, tall / 20, full / 20])), A.afar(900)); // prettier-ignore
        const bend = g && RIG.cloth(o, i);
        // (the picture on it bends as the sail does)
        if (bend) g.pose = Object.assign({}, g.pose, { B: Float32Array.from(g.pose.L.flatMap(() => bend)) });
        if (g && c[3]) {
          g.pal = dyed(mark, c[0], { B: c[3][2], C: c[3][3] });
          g.palKey = mark + ":" + c[0];
        }
      });
    }
    const head = L.head ? q("head")[3] : F.aft ? "f_ram" : null;
    if (head)
      add("fh", head, V.mm(held(t, "body"), V.trs(F.foot.slice(0, 3), 0, Array(3).fill(F.foot[3]))), A.afar(600));
    const k = H.ships[o.kind].size;
    for (const id of ["deck", "aft"]) {
      const g = q(id);
      if (g[3] && F[id])
        add(id, g[3], V.mm(held(t, "body"), V.trs(F[id].slice(0, 3), id === "aft" ? 2.6 : 0.3, Array(3).fill((g[4] * (F[id][3] || 1)) / k))), A.afar(260)); // prettier-ignore
    }
    const C = q("rig")[3];
    if (C && F.rig && d < A.afar(700)) {
      const B = held(t, "body"),
        dark = H.dark();
      let n = 0;
      for (let i = 1; i < F.rig.length; i++) {
        const [a, b] = [F.rig[i - 1], F.rig[i]],
          l = Math.hypot(b[1] - a[1], b[2] - a[2]),
          N = Math.round(l / 3.4);
        for (let j = 0; j < N; j++, n++) {
          const u = j / N,
            w = V.at(B, [0, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * l * 0.07, a[2] + (b[2] - a[2]) * u]),
            c = C[n % C.length],
            v = 0.72 + 0.28 * Math.sin(T * 2.2 + n * 1.9);
          out.dot(w, 0.5 * k, c, 1, { s: 1, add: dark ? 0.6 : 0.2 });
          if (dark && d < 420) out.dot(w, 2.1 * k, c, 0.34 * v, { s: 0, add: 1 });
        }
      }
    }
  };

  // ---- the yard
  const say = t => {
    const c = LOCALS.who("chips");
    if (c) H.say(c, t);
  };
  // the boats one hasn't got, each at her berth
  const goods = () => {
    const i = home();
    // (over with a friend his berths are empty: a boat is bought where it will lie)
    if (H.visiting()) return [];
    return Object.keys(FLEET)
      .filter(k => k !== "rowboat")
      .map(k => {
        const Q = H.ships[k],
          f = FLEET[k],
          [x, z, yaw] = BERTH[k],
          [bx, bz] = [i.x + x, i.z + z];
        return {
          x: bx,
          z: bz,
          high: 20,
          id: k,
          name: "The " + k,
          price: f.price + " shells",
          about: f.about,
          own: has(k),
          can: () => H.shells() >= f.price,
          short: "She'll wait. I'll keep the rain off her till you've got " + f.price + ".",
          buy: () => {
            H.pay(f.price);
            mine().boats.push(k);
            H.launch(k, bx, bz, yaw);
            H.log("Bought a " + k + " from Chips.");
            H.wish(f.price > 3000 ? "Three masts, and all of them mine" : "A boat of my own");
            SOUND.prize();
            H.keep();
            return "She's yours. Mind her paint. Or don't, and come back: I do paint.";
          },
          // (a ship is looked at from out on the water, and from as far off as she is long)
          view: (tall, card) => {
            const r = (Q.long * Q.size * 2.3 + 22) * (tall ? 1.7 : 1) * 0.62,
              out = { skiff: 0.5, sloop: 1.05, brigantine: -0.9, galleon: 0.75 }[k],
              y = Q.long * 0.62;
            return [[bx + Math.sin(out) * r, y * 0.9 + 9, bz + Math.cos(out) * r], [bx, y * 0.9 - r * 0.3 * clamp(card, 0.1, 0.5), bz]]; // prettier-ignore
          },
        };
      });
  };
  const shop = () => {
    const i = home(),
      who = LOCALS.who("chips");
    if (!who) return null;
    return {
      who,
      name: "Chips",
      hue: "#8a4a2c",
      at: [i.x + SHOP[0], i.z + SHOP[1]],
      face: Math.PI,
      goods,
      hello: H.visiting()
        ? "I only sell to people I can shout at from here. Buy yours at your own yard. I'll be there. Don't ask."
        : Object.keys(FLEET).every(k => has(k))
          ? "You've got one of each. I'd better think of another. Sit down, this'll take me a year."
          : H.fresh([
              "Everything out there floats. I check every morning. If it's gone, it didn't.",
              "Look all you like. Wood's wood, till it's a boat. Then it's a she, and she's expensive.",
              "Rowing's good for you. I've heard that from people who own sails.",
            ]),
      asks: () => [
        ["Do up my boat", () => (COUNTER.close(), dress())],
        [
          "What are the flags for?",
          () =>
            say(
              "Racing! Once round the island, eight buoys. The penguins hold the line with a rope and a great deal of shouting. Sail up to the two tall flags, anything but the rowboat.",
            ),
        ],
      ],
      bye: () => H.fresh(["Keep the wet side down.", "Fair winds! Bring her back in one.", "Mind the third plank. It's thinking of leaving."]), // prettier-ignore
    };
  };

  // ---- dressing one: she lies alongside, and whatever one looks at is on her straight away
  const slots = k => SLOTS.filter(s => !s.open || s.open(k));
  const choose = i => {
    const s = X.S[X.slot],
      n = s.L.length;
    X.i = (i + n) % n;
    X.try = { ...X.look, [s.id]: s.L[X.i][0] };
    if (owns(s, s.L[X.i])) wear();
    SOUND.ui("over");
    show();
  };
  const wear = () => {
    const s = X.S[X.slot],
      id = s.L[X.i][0];
    if (id) X.look[s.id] = id;
    else delete X.look[s.id];
    X.try = { ...X.look };
    mine().look[X.o.kind] = { ...X.look };
    H.keep();
  };
  const slotTo = n => {
    X.slot = (n + X.S.length) % X.S.length;
    const s = X.S[X.slot];
    X.try = { ...X.look };
    X.i = Math.max(
      0,
      s.L.findIndex(q => q[0] === (X.look[s.id] || "")),
    );
    X.az = X.el = 0;
    SOUND.ui("over");
    show();
  };
  const pull = k => {
    // she comes alongside, and whichever lay there goes where she was
    const i = home(),
      [x, z, yaw] = [i.x + DOCK[0], i.z + DOCK[1], DOCK[2]],
      L = H.fleet(),
      o = L.find(q => q.kind === k);
    if (!o) return null;
    for (const q of L) if (q !== o && Math.hypot(q.x - x, q.z - z) < 150 && Math.abs(q.z - z) < 40) H.away1(q);
    Object.assign(o, { x, z, yaw, v: 0, tr: 0, sea: null, live: {} });
    return o;
  };
  const dress = (k = H.boat.kind) => {
    const L = H.fleet().map(o => o.kind);
    if (!L.includes(k)) k = L[0];
    const o = pull(k);
    if (!o) return;
    const m = A.st.me,
      i = home(),
      was = X;
    X = { o, S: slots(k), slot: 0, i: 0, look: { ...(mine().look[k] || {}) }, try: {}, az: 0, el: 0, eye: was && was.eye, to: was && was.to, t: 0 }; // prettier-ignore
    m.path = null;
    m.x = i.x + 440;
    m.z = i.z + 36;
    m.y = A.high(m.x, m.z, 20);
    m.yaw = m.want = 0;
    document.body.classList.add("counter");
    slotTo(0);
  };
  const done = () => {
    if (!X) return;
    X = null;
    $("refit").hidden = true;
    document.body.classList.remove("counter");
    say(H.fresh(["Oh, that's her. That's who she was all along.", "Suits her. Suits you, too.", "Don't lean on it till Tuesday."])); // prettier-ignore
  };
  const buy = () => {
    const s = X.S[X.slot],
      q = s.L[X.i],
      w = wants(s, q);
    if (owns(s, q) || (w && !w[1]())) return;
    if (H.shells() < q[2]) return (SOUND.ui("no"), $("refit").classList.remove("no"), void $("refit").offsetWidth, $("refit").classList.add("no")); // prettier-ignore
    H.pay(q[2]);
    const o = mine().own;
    (o[s.id] || (o[s.id] = [])).push(q[0]);
    wear();
    SOUND.prize();
    H.log(q[1] + ", for the " + X.o.kind + ".");
    show();
  };
  // her name at the head of it all: touched, it can be written
  const nameplate = () => {
    const k = X.o.kind,
      N = mine().names || {},
      e = H.el("button", "plate", N[k] || "The " + k, H.el("i", "", N[k] ? "" : "Name her"));
    e.type = "button";
    e.onclick = v => {
      v.stopPropagation();
      const f = H.el("input", "plate");
      f.maxLength = 20;
      f.value = N[k] || "";
      f.placeholder = "The " + k;
      f.setAttribute("aria-label", "What is she called?");
      let done1 = false;
      const keep = yes => {
        if (done1) return;
        done1 = true;
        const t = plain(f.value),
          M = mine();
        if (yes) {
          M.names = Object.assign({}, M.names);
          if (t) M.names[k] = t;
          else delete M.names[k];
          H.keep();
          if (t) H.log("The " + k + " is called " + t + " now.");
        }
        if (X) show();
      };
      f.onkeydown = q => {
        q.stopPropagation();
        if (q.key === "Enter") keep(true);
        else if (q.key === "Escape") keep(false);
      };
      f.onblur = () => keep(true);
      e.replaceWith(f);
      f.focus();
      f.select();
    };
    return e;
  };
  const show = () => {
    const c = $("refit"),
      s = X.S[X.slot],
      q = s.L[X.i],
      own = owns(s, q),
      w = !own && wants(s, q),
      shut = w && !w[1](),
      poor = !own && H.shells() < q[2],
      b = (t, f, cls = "", label) => {
        const e = H.el("button", cls, t);
        e.type = "button";
        if (label) e.setAttribute("aria-label", label);
        e.onclick = v => (v.stopPropagation(), f());
        return e;
      };
    const tabs = H.el("div", "tabs", ...X.S.map((t, i) => b(t.name, () => slotTo(i), i === X.slot ? "on" : ""))),
      sw = q[3] && (Array.isArray(q[3]) ? q[3] : [q[3]]).filter(v => /^#/.test(v)).slice(0, 5),
      L = H.fleet().map(o => o.kind),
      row = H.el(
        "div",
        "row",
        ...(L.length > 1 ? [b("Another boat", () => dress(L[(L.indexOf(X.o.kind) + 1) % L.length]), "dim")] : []),
        own
          ? b("Fitted", done, "is")
          : shut
            ? b("Not yet", () => 0, "no")
            : b(q[2] + " shells", buy, poor ? "no" : "go"),
        b("Done", done, own ? "go" : ""),
      );
    c.replaceChildren(
      nameplate(),
      tabs,
      b("‹", () => choose(X.i - 1), "arrow l", "The one before"),
      b("›", () => choose(X.i + 1), "arrow r", "The next one"),
      H.el("p", "", H.el("strong", "", q[1]), ...(sw && sw.length ? [H.el("span", "sw", ...sw.map(v => { const e = H.el("i"); e.style.background = v; return e; }))] : []), H.el("small", "", shut ? w[0] : X.i + 1 + " of " + s.L.length)), // prettier-ignore
      row,
    );
    c.hidden = false;
    const on = tabs.children[X.slot];
    tabs.scrollLeft = on.offsetLeft - tabs.clientWidth / 2 + on.offsetWidth / 2;
  };
  // where each is looked at from: [how far along her, how high up her mast (0..1), round (0: from ahead), up, how far off]
  const VIEW = {
    paint: [0.05, 0.14, 0.95, 0.2, 1.25],
    cloth: [0.1, 0.5, 0.62, 0.05, 1.2],
    mark: [0.12, 0.6, -0.42, 0.02, 0.95],
    head: [0.6, 0.12, 0.85, 0.04, 0.34],
    flag: [0.05, 0.92, 1.1, -0.04, 0.8],
    lamp: [-0.48, 0.3, 2.3, 0.1, 0.5],
    rig: [0.04, 0.5, 1.2, 0.05, 1.7],
    deck: [0.4, 0.16, 0.8, 0.6, 0.45],
    aft: [-0.4, 0.3, 2.2, 0.5, 0.42],
  };
  const TALLEST = { rowboat: 13, skiff: 45, sloop: 74, brigantine: 80, galleon: 96 };
  const eye = () => {
    if (!X) return null;
    const o = X.o,
      Q = H.ships[o.kind],
      v = VIEW[X.S[X.slot].id],
      tall = innerWidth < innerHeight,
      fov = tall ? 0.8 : 0.62,
      len = Q.long * 2,
      small = o.kind === "rowboat" || o.kind === "skiff",
      r = Math.max(small ? 21 : 30, v[4] * len) * (tall ? 1.55 : 1) * (small && v[4] > 0.6 ? 1.25 : 1),
      a = o.yaw - (v[2] + X.az), // (from the water's side: he works on the other)
      e = clamp(v[3] + X.el, -0.02, 1.2),
      card = $("refit").offsetHeight / innerHeight,
      y = TALLEST[o.kind] * Q.size * v[1] + 2,
      c = [o.x + Math.sin(o.yaw) * len * v[0], y, o.z + Math.cos(o.yaw) * len * v[0]],
      want = [c[0] + Math.sin(a) * Math.cos(e) * r, Math.max(4, c[1] + Math.sin(e) * r), c[2] + Math.cos(a) * Math.cos(e) * r], // prettier-ignore
      look = [c[0], c[1] - Math.tan(fov / 2) * r * clamp(card + 0.02, 0.1, 0.5), c[2]],
      dt = Math.min(0.1, Math.max(0, T - (X.ct === undefined ? T : X.ct))),
      k = 1 - Math.exp(-dt * 4.5);
    X.ct = T;
    X.eye = X.eye ? b3.mix(X.eye, want, k) : want;
    X.to = X.to ? b3.mix(X.to, look, k) : look;
    return { eye: X.eye.slice(), to: X.to.slice(), fov, focus: r };
  };
  const drive = dx => {
    if (!X) return false;
    if (Math.abs(dx) < 0.4) X.pushed = 0;
    A.st.me.v = 0;
    return true;
  };
  const tick = dt => {
    T += dt;
    shooting(dt);
    if (!X) return;
    X.t += dt;
    if (AWAY.on || INDOORS.inside || BUGS.on || H.g.aboard || SWIM.on) done();
  };
  const scene = (s, out) => {
    if (AWAY.on || SWIM.under || INDOORS.inside) return;
    smoking(out);
    const i = home(),
      e = s.cam.eye,
      d = Math.hypot(e[0] - i.x - 460, e[2] - i.z + 20),
      far = A.afar(1500);
    if (d > far) return;
    if (X) {
      // (nobody stands between her and whoever is looking, nor shows through her)
      const no = new Set([A.st.me, ...A.st.herd, ...LOCALS.bodies.values()].flatMap(b => [b.id, b.id + "r"]));
      s.mons = s.mons.filter(q => !no.has(q.who));
    }
    const V = A.b3,
      n0 = s.mons.length,
      put = (id, n, x, z, yaw, k) => s.mons.push(H.thing("yd" + id, n, V.trs([i.x + x, TOP, i.z + z], yaw, [k, k, k])));
    put("shed", "y_shed", SHED[0], SHED[1], 0, SHED[2]);
    put("keel", "y_keel", 494, -34, 0, 1.15);
    if (d < A.afar(600)) {
      put("wood", "y_wood", 418, 26, 0.12, 0.8);
      put("caps", "y_capstan", 484, 24, 0.3, 0.75);
    }
    // the boats that are still his
    if (!H.visiting())
      for (const k in FLEET)
        if (!has(k)) {
          const [x, z, yaw] = BERTH[k],
            o = SALE[k] || (SALE[k] = { kind: k, x: 0, z: 0, yaw, v: 0, tr: 0, live: {}, look: {} });
          o.x = i.x + x;
          o.z = i.z + z;
          const t = H.vessel("sale" + k, o);
          t.far = far;
          s.mons.push(t);
          gear(s, out, t, o);
        }
    for (let k = n0; k < s.mons.length; k++) if (!s.mons[k].far) s.mons[k].far = far;
    if (H.dark() && d < A.afar(500))
      for (const q of [-1, 1])
        out.lamp([i.x + SHED[0] + q * 17.5, TOP + 22, i.z + SHED[1] + 16], 44, [1.5, 1.05, 0.5], 1);
  };
  const SALE = {};
  // (a hull lies there, and one swims or sails round it)
  const inTheWay = (x, z, m) => {
    const i = B3_ISLES.L[0];
    if (!H || !A || Math.hypot(x - i.x - 460, z - i.z + 60) > 420) return false;
    if (pierAt(x, z, m)) return true;
    if (H.visiting()) return false; // (what is for sale isn't shown there, and nobody runs into it)
    return Object.keys(BERTH).some(k => {
      if (has(k)) return false;
      const Q = H.ships[k],
        [bx, bz, yaw] = BERTH[k],
        u = x - i.x - bx,
        v = z - i.z - bz,
        [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      return Math.abs(u * s + v * c) < Q.long + m && Math.abs(u * c - v * s) < Q.wide + m;
    });
  };
  const keys = e => {
    if (!X || (e.target && e.target.tagName === "INPUT")) return;
    const k = e.code;
    if (/^(ArrowLeft|KeyA)$/.test(k)) choose(X.i - 1);
    else if (/^(ArrowRight|KeyD)$/.test(k)) choose(X.i + 1);
    else if (/^(ArrowUp|KeyW)$/.test(k)) slotTo(X.slot - 1);
    else if (/^(ArrowDown|KeyS|Tab)$/.test(k)) slotTo(X.slot + 1);
    else if (e.repeat) return;
    else if (/^(KeyE|Enter|Space|NumpadEnter)$/.test(k)) owns(X.S[X.slot], X.S[X.slot].L[X.i]) ? done() : buy();
    else if (/^(KeyF|KeyQ|Escape|Backspace)$/.test(k)) done();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const start = h => {
    H = h;
    A = h.api;
    if (start.done) return;
    start.done = true;
    addEventListener("keydown", keys, true);
    let down = null;
    // a finger or the mouse on the picture goes round her
    addEventListener(
      "pointerdown",
      e => (down = X && !e.target.closest("#refit") ? [e.clientX, e.clientY] : null),
      true,
    );
    addEventListener("pointermove", e => {
      if (!X || !down) return;
      X.az += (e.clientX - down[0]) * 0.007;
      X.el = clamp(X.el + (e.clientY - down[1]) * 0.005, -0.6, 1.1);
      down = [e.clientX, e.clientY];
    }, true); // prettier-ignore
    for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => (down = null), true);
  };
  return {
    start, pier, pierAt, inTheWay, hues, called, trim, fire, guns, heard, paint, gear, glow, code, read, clean, has, shop, dress, done, eye, drive, tick, scene, goods, choose, slotTo, buy,
    FLEET, SLOTS, FIT, SOLID, WHO, STAGE, WALK, BERTH, DOCK,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
  }; // prettier-ignore
})();
