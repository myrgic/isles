// High Tide, the island where Mossy grows weed, and so can you. By hand, and all of it to be seen: a bed is dug, something is put in it, it wants water, topping and now and then somebody shooed off it, it is snipped when the ring closes, carried to the shed in armfuls, hung on the lines, and put in jars. A jar is sold over Mossy's counter or sat down with, with whichever piece you like best, and whoever is near. A strain is a palette and a few numbers: to add one, add it to STRAINS. Kept in S.green: {know, beds, hung, arms, jars, own, use, sow, xp, met, best}. The models are tools/blender/green.py. Author: wingnut.
"use strict";
const GREEN = (() => {
  for (const L of [HD_GREEN]) {
    Object.assign(HD_MONS, L);
    for (const n in L) {
      MON_FACE[n] = L[n].face;
      MON_STANCE[n] = L[n].stance;
    }
  }
  HD_MONS.d_brownie = HD_GREEN.s_brownie;
  const TAU = Math.PI * 2,
    // from the middle of High Tide, plainly by x and z
    { SHOP, SHED, HOUSE, TOWER, LOUNGE, HEAP } = GREEN_AT,
    // twelve in the garden, and four more under glass
    BEDS = [
      ...Array.from({ length: 12 }, (_, i) => [
        GREEN_AT.BED[0] + (i % 4) * 14.6,
        GREEN_AT.BED[1] + Math.floor(i / 4) * 15,
      ]),
      ...Array.from({ length: 4 }, (_, i) => [HOUSE[0] - 13.8 + i * 9.2, HOUSE[1] - 1]),
    ],
    DIG = [0, 0, 0, 0, 15, 20, 30, 40, 55, 70, 85, 100],
    RACK = 9, // so many bunches on the lines
    ARMS = 4, // so many in one's arms
    DRY = 75, // seconds on the line
    WET = 0.36, // how much of its life one watering lasts
    // [name, shape, minutes, what a jar fetches, what it does (more.js, BUFFS), what one sees, [bud, hairs, leaf, dark leaf, frost], how one comes by it (own: from the start; a number: shells, once one has been on `isle`, or grown so many (lv); [a, b]: only by growing those side by side), what is said of it]
    STRAINS = {
      haze: [
        "Hearth Haze",
        "tall",
        3,
        3,
        "heart",
        "warm",
        [0xa8d468, 0xf09040, 0x5cac44, 0x35803c, 0xf4fce8],
        { own: 1 },
        "Smells of the fire on Hearth Isle, about an hour after everybody's gone quiet.",
      ],
      punch: [
        "Palm Cay Punch",
        "round",
        4,
        4,
        "feet",
        "warm",
        [0xf8c04c, 0xf0584c, 0x74bc4c, 0x3c8c48, 0xfff8e0],
        { buy: 12, isle: "palm" },
        "Tropical. Comes with its own little umbrella, if you imagine one, and you will.",
      ],
      pine: [
        "Pinewood Kush",
        "round",
        5,
        5,
        "line",
        "slow",
        [0x5c9c64, 0xd88c48, 0x3c8450, 0x245c40, 0xe0f4e8],
        { buy: 16, isle: "pine" },
        "Like being hugged by a forest that has nowhere else to be.",
      ],
      ember: [
        "Ember OG",
        "tall",
        5,
        5,
        "feet",
        "sparks",
        [0xe86038, 0xffd048, 0x6c9444, 0x4c5c34, 0xffe8c0],
        { buy: 18, isle: "ember" },
        "Warm going in. Warm being in. Warm, generally.",
      ],
      lantern: [
        "Lantern Dream",
        "tall",
        6,
        6,
        "bugs",
        "stars",
        [0x64d4e8, 0xc898ff, 0x4c9c98, 0x2c6c78, 0xe8ffff],
        { buy: 22, isle: "lantern" },
        "Glows a bit. So do you, says everybody, but they would.",
      ],
      soggy: [
        "Soggy Bottom Diesel",
        "round",
        6,
        6,
        "line",
        "float",
        [0xa0a84c, 0xc88cd8, 0x6c8c40, 0x48602c, 0xf0f0c8],
        { buy: 22, isle: "marsh" },
        "Smells of a pond that has read a lot. You get lighter. Everything does.",
      ],
      loose: [
        "Loose Screw",
        "tall",
        6,
        6,
        "heart",
        "giggle",
        [0xe0a848, 0x50c8b8, 0x7ca850, 0x4c7c44, 0xfff0c8],
        { buy: 24, isle: "loose" },
        "Something comes undone, very gently, and it was funny all along.",
      ],
      cold: [
        "Cold Comfort Cookies",
        "round",
        7,
        7,
        "bugs",
        "cold",
        [0xcce8f8, 0x88b8f0, 0x74b0a0, 0x487c84, 0xffffff],
        { buy: 28, isle: "frost" },
        "Cools you down to the exact temperature of the other side of the pillow.",
      ],
      duke: [
        "Granddaddy Duke",
        "round",
        8,
        8,
        "heart",
        "slow",
        [0x8c54c0, 0xf0c050, 0x5c6c84, 0x3c3c64, 0xe8d8ff],
        { buy: 45, lv: 3 },
        "Violet, titled, and older than your furniture. One does not smoke it. One receives it.",
      ],
      lock: [
        "Slow Couchlock",
        "round",
        9,
        9,
        "heart",
        "couch",
        [0x58449c, 0x9cd860, 0x4c7c54, 0x2c4c44, 0xd8d0f8],
        { buy: 60, lv: 4 },
        "You were going to get up. There's a plan for getting up. It's a really good plan.",
      ],
      van: [
        "Ninety-Nine Point Nine Six",
        "tall",
        8,
        9,
        "line",
        "sparks",
        [0xf0f4f8, 0x4c98f0, 0x7cb488, 0x44746c, 0xffffff],
        { buy: 75, lv: 5 },
        "Bobobson's own. Per cent of what, he won't say.",
      ],
      wolf: [
        "Wolf in Socks",
        "tall",
        9,
        10,
        "bugs",
        "giggle",
        [0xdcd8cc, 0xe85c5c, 0x84ac6c, 0x506c50, 0xffffff],
        { buy: 90, lv: 6 },
        "Comes at you very fast and turns out to want to be friends.",
      ],
      neon: [
        "Rince City Neon",
        "tall",
        8,
        12,
        "feet",
        "hue",
        [0xff4cc8, 0x4cf0f0, 0x6c58c8, 0x3c3488, 0xc8ffff],
        { cross: ["lantern", "ember"] },
        "Banned on four servers. Tastes of rain on a sign.",
      ],
      thread: [
        "Wingnut's Cross-Thread",
        "round",
        8,
        12,
        "heart",
        "giggle",
        [0x58d0b8, 0xe8a040, 0x5c9484, 0x3c6060, 0xf0fff8],
        { cross: ["loose", "van"] },
        "Goes in at a slight angle and then you have to live with it.",
      ],
      clock: [
        "Cog's Clockwork",
        "round",
        8,
        12,
        "bugs",
        "slow",
        [0xd8a860, 0x70b0e0, 0x8c9c58, 0x5c6440, 0xfff0d0],
        { cross: ["loose", "pine"] },
        "Every bud the same size. It says so on a chart. He made a chart.",
      ],
      cheese: [
        "Old One's Cheese",
        "odd",
        10,
        15,
        "line",
        "deep",
        [0x58b88c, 0xd868b0, 0x3c6c74, 0x28444c, 0xd8ff98],
        { cross: ["soggy", "duke"] },
        "From below. It has been watching you grow, and thinks you're coming along nicely.",
      ],
      halo: [
        "Biblically Accurate Haze",
        "odd",
        10,
        15,
        "heart",
        "eyes",
        [0xffe48c, 0xffffff, 0xe8d8b0, 0xb89868, 0xffffff],
        { cross: ["haze", "cold"] },
        "BE NOT AFRAID, it says on the jar. BE A BIT HUNGRY.",
      ],
      diamond: [
        "Vroku's Diamond",
        "tall",
        10,
        16,
        "bugs",
        "stars",
        [0x3c9cf8, 0xf4f8ff, 0x4c5868, 0x282c3c, 0xffffff],
        { cross: ["cold", "lock"] },
        "Frosted so thick that it winks. One eye only.",
      ],
      golden: [
        "Golden Hour",
        "tall",
        12,
        20,
        "heart",
        "gold",
        [0xffc83c, 0xff8c5c, 0xb8b048, 0x887838, 0xfff8d0],
        { cross: ["neon", "halo"] },
        "It's always half past seven, in the summer, and somebody has just thought of you.",
      ],
      tide: [
        "High Tide",
        "odd",
        14,
        28,
        "bugs",
        "tide",
        [0x50e0d0, 0xff80c8, 0x8c68d8, 0x4c3c98, 0xffffe0],
        { cross: ["cheese", "diamond"] },
        "The one the island is named for. Nobody remembers who by. Everybody was there.",
      ],
    },
    // what one can sit down with. How it is held (hand, or stood before one), how large, how it breathes out
    PIECES = {
      s_joint: ["A rolled one", "hand", 0.55, { n: 9, r: 1 }, "The old way. Goes round."],
      s_pipe: ["Pipe", "hand", 0.62, { n: 8, r: 0.9 }, "Makes you want to say 'aye' to things.", 20],
      s_brownie: ["Brownies", "stand", 0.8, null, "You have one. Nothing happens. You have another. Oh no.", 25],
      s_wrench: [
        "The Wingnut",
        "hand",
        0.62,
        { n: 10, r: 1 },
        "Half inch on one side. On the other side, also half inch.",
        45,
      ],
      s_bong: [
        "Big Minty",
        "stand",
        1.0,
        { n: 22, r: 1.7, bubble: 1 },
        "Two litres. Bubbles like a fish tank with good news.",
        50,
      ],
      s_teapot: [
        "The Duke's teapot",
        "stand",
        0.95,
        { n: 14, r: 1.2, bubble: 1 },
        "One pours. One waits. One has forgotten one's own name.",
        70,
      ],
      s_vape: ["Rince's vape", "hand", 0.55, { n: 26, r: 2.1, neon: 1 }, "Blueberry static. It's had an update.", 80],
      s_hookah: [
        "Hookah",
        "stand",
        1.05,
        { n: 12, r: 1.4, rings: 1, bubble: 1 },
        "Two hoses, no hurry. Blows rings by itself, nearly.",
        110,
      ],
      s_wyrm: [
        "The Wyrm",
        "stand",
        1.0,
        { n: 24, r: 1.8, bubble: 1, fire: 1 },
        "The dragon does the lighting. Don't lean in.",
        150,
      ],
      s_kraken: [
        "Old Suction",
        "stand",
        0.95,
        { n: 28, r: 2.2, bubble: 1, rings: 1 },
        "You hold it, and then it holds you.",
        190,
      ],
    },
    // what helps in the garden: it stands there, once one has it
    GEAR = {
      g_compost: ["Compost heap", 30, "Everything grows a fifth faster. It's warm. Don't ask why it's warm."],
      g_ladybirds: [
        "Ladybird house",
        45,
        "Nothing sits on your plants any more. The rent is nothing sitting on your plants.",
      ],
      g_sprinkler: ["Sprinkler", 80, "Waters all of the garden by itself. Sometimes you."],
      i_snips: ["Golden snips", 95, "One more jar of every plant."],
      g_house: ["Glasshouse", 140, "Four more beds, and summer in all of them."],
      g_lamp: [
        "Noon lamps",
        180,
        "Everything in the glasshouse grows half as fast again. The neighbours can see it from Pinewood.",
      ],
    },
    // what a plant is, by how far along it is
    SHAPES = {
      tall: ["p_tall", "p_tallbud", 0.86],
      round: ["p_round", "p_roundbud", 1.0],
      odd: ["p_oddbud", "p_oddbud", 1.05],
    };
  let H = null,
    A = null,
    T = 0,
    isle = null,
    moss = null,
    X = null, // while I sit: {k, piece, t, puffs, in, who}
    mood = null, // what I have had: {k, until, up}
    cut = null, // a ring closing round a plant: {i, t, n, hits}
    puffs = [],
    drops = [],
    goods = [],
    plates = [],
    face = null,
    fast = 1,
    tint = "",
    lines = 0,
    hop = 0,
    work = null; // what my hands are at: {act, t}
  const K = Object.keys(STRAINS),
    rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    rgb = c => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255],
    nm = k => STRAINS[k][0];

  // ---- what is kept. Whatever isn't what it should be goes
  let seen = null,
    sum = null,
    told = "";
  const mine = () => {
    const old = H.S.green;
    if (old && old === seen) return old;
    const G = old && typeof old === "object" ? old : {},
      num = (v, a, b, d = a) => (Number.isFinite(v) ? clamp(v, a, b) : d),
      obj = v => (v && typeof v === "object" && !Array.isArray(v) ? v : {}),
      now = Date.now();
    const know = obj(G.know);
    G.know = { haze: 1 };
    for (const k of K) if (know[k]) G.know[k] = 1;
    const beds = Array.isArray(G.beds) ? G.beds : [];
    // (null: grass; 0: dug, and nothing in it)
    G.beds = BEDS.map((_, i) => {
      const q = beds[i];
      if (!q) return i < 4 ? 0 : q === 0 ? 0 : null;
      if (typeof q !== "object" || !STRAINS[q.k]) return 0;
      return {
        k: q.k,
        g: num(q.g, 0, 1),
        w: num(q.w, 0, 1),
        at: num(q.at, 0, now, now),
        top: q.top ? 1 : 0,
        bug: typeof q.bug === "string" && BUGDATA.bugs[q.bug] ? q.bug : 0,
        shy: q.shy ? 1 : 0,
        dry: num(q.dry, 0, 9),
      };
    });
    const some = (L, n) =>
      (Array.isArray(L) ? L : [])
        .filter(q => q && STRAINS[q.k])
        .slice(0, n)
        .map(q => ({ k: q.k, q: Math.round(num(q.q, 1, 5)), t: num(q.t, 0, now, now) }));
    G.hung = some(G.hung, RACK);
    G.arms = some(G.arms, ARMS);
    const jars = obj(G.jars);
    G.jars = {};
    for (const k of K) {
      const j = obj(jars[k]),
        n = Math.round(num(j.n, 0, 999));
      if (n) G.jars[k] = { n, q: num(j.q, 1, 5) };
    }
    const own = obj(G.own);
    G.own = { s_joint: 1 };
    for (const k of [...Object.keys(PIECES), ...Object.keys(GEAR)]) if (own[k]) G.own[k] = 1;
    if (!G.own[G.use] || !PIECES[G.use]) G.use = "s_joint";
    if (!G.know[G.sow]) G.sow = "haze";
    const best = obj(G.best);
    G.best = {};
    for (const k of K) if (best[k]) G.best[k] = Math.round(num(best[k], 1, 5));
    G.xp = Math.round(num(G.xp, 0, 1e6));
    H.S.green = seen = G;
    return G;
  };
  const level = () => 1 + Math.floor(Math.sqrt(mine().xp / 12)),
    place = i => [isle.x + BEDS[i][0], isle.z + BEDS[i][1]],
    glass = i => i > 11,
    here = () => !!isle && H.g.isle === isle && !AWAY.on && !INDOORS.inside && !SWIM.on && !H.g.aboard && !WYRM.up,
    // whose garden it is: mine, or that of whoever I visit, as they last said it was
    plot = () =>
      H.visiting() ? sum || (sum = { beds: BEDS.map(() => null), own: {}, sow: "haze", hung: [] }) : mine(),
    near = (x, z, r) => Math.hypot(A.st.me.x - x, A.st.me.z - z) < r,
    at = p => [isle.x + p[0], isle.z + p[1]],
    ground = (x, z) => H.isles.h(x, z);
  // (what the garden is paid for is worth more on some days)
  const today = () => {
    const L = K.filter(k => mine().know[k]);
    return L.length > 2 ? L[Math.floor(MORE.dice(MORE.today() % 9973, 611) * L.length)] : "";
  };
  const price = k => {
    const j = mine().jars[k];
    return j ? Math.max(1, Math.round(STRAINS[k][3] * (0.25 + j.q * 0.15) * (k === today() ? 2 : 1))) : 0;
  };

  // ---- how it grows: only while its earth is wet, whether anybody is looking or not
  const speed = i => {
    const G = mine();
    return (G.own.g_compost ? 1.2 : 1) * (glass(i) ? 1.25 * (G.own.g_lamp ? 1.5 : 1) : 1) * fast;
  };
  const grow = () => {
    const G = mine(),
      now = Date.now();
    G.beds.forEach((b, i) => {
      if (!b) return;
      const secs = Math.max(0, (now - b.at) / 1000);
      b.at = now;
      if (b.g >= 1) return;
      let d = (secs / (STRAINS[b.k][2] * 60)) * speed(i);
      if (G.own.g_sprinkler && !glass(i)) b.w = WET;
      else {
        if (b.w <= 0) b.dry = Math.min(9, b.dry + secs / 60);
        d = Math.min(d, b.w);
        b.w = Math.max(0, b.w - d);
      }
      const was = b.g;
      b.g = Math.min(1, b.g + d);
      // somebody sits down on it, about half way
      if (was < 0.55 && b.g >= 0.55 && !b.shy) {
        b.shy = 1;
        if (!G.own.g_ladybirds && Math.random() < 0.45) {
          const L = Object.keys(BUGDATA.bugs).filter(k => BUGDATA.bugs[k].where.includes("high"));
          b.bug = Math.random() < 0.4 && L.length ? L[Math.floor(Math.random() * L.length)] : "nibbet";
        }
      }
    });
  };
  const wants = b =>
    b.g >= 1 ? "" : b.bug ? "bug" : b.w <= 0 ? "dry" : b.g > 0.3 && b.g < 0.75 && !b.top ? "top" : "";

  // ---- the paint: every plant has the same materials in the same order, after the black and the white
  const PAINT = new Map();
  const paint = (n, k) => {
    const key = n + ":" + k;
    let P = PAINT.get(key);
    if (P) return P;
    const own = A.kindOf(n).pal,
      tones = c => {
        const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255],
          // (blue first, as the card has them)
          h = (r1, g1, b1, v = [b1, g1, r1]) => v.reduce((a, q) => (a << 8) | clamp(Math.round(q), 0, 255), 0);
        return [
          h(r + (255 - r) * 0.5, g + (252 - g) * 0.48, b + (235 - b) * 0.42),
          h(r, g, b),
          h(r * 0.74, g * 0.7, b * 0.78),
          h(r * 0.5, g * 0.45, b * 0.58),
        ];
      },
      [B, R, L, D, F] = STRAINS[k][6];
    // (G leaf, D dark leaf, B bud, H hairs, T frost)
    const by = { 2: L, 3: D, 4: B, 5: R, 6: F };
    P = own.map((r, i) =>
      by[i] === undefined ? r : tones(by[i]).map((c, j) => (typeof r[j] === "number" ? c : r[j])),
    );
    PAINT.set(key, P);
    return P;
  };
  // (what stands still is worked out once)
  const STILL = new Map();
  const put = (s, who, n, p, yaw = 0, k = 1, strain) => {
    const sc = Array.isArray(k) ? k : [k, k, k],
      key = [n, strain || "", ...p, yaw, ...sc].map(v => (typeof v === "number" ? v.toFixed(2) : v)).join();
    let q = STILL.get(who);
    if (!q || q.key !== key) {
      const t = H.thing("hi" + who, n, A.b3.trs(p, yaw, sc));
      if (strain) {
        t.pal = paint(n, strain);
        t.palKey = n + ":" + strain;
      }
      STILL.set(who, (q = { key, t }));
    }
    s.mons.push(q.t);
    return q.t;
  };

  // ---- the work
  const say = t => {
      H.say(moss, t);
      A.strike(moss, "wave");
    },
    pour = (x, z, y = 6) => {
      for (let i = 0; i < 26; i++)
        drops.push({
          x: x + rnd(-1.6, 1.6),
          z: z + rnd(-1.6, 1.6),
          y: y + rnd(0, 3),
          v: rnd(-4, 2),
          t: 0,
          c: [0.55, 0.85, 1],
          s: 0.4,
        });
    },
    bits = (x, y, z, c, n = 18, s = 5) => {
      for (let i = 0; i < n; i++)
        drops.push({
          x: x + rnd(-2, 2),
          z: z + rnd(-2, 2),
          y: y + rnd(-2, 3),
          v: rnd(4, 15),
          vx: rnd(-9, 9),
          vz: rnd(-9, 9),
          t: 0,
          c,
          s: 0.75,
          k: s,
        });
    },
    turnTo = (x, z) => {
      const m = A.st.me;
      m.want = Math.atan2(x - m.x, z - m.z);
    },
    xp = n => {
      const G = mine(),
        was = level();
      G.xp += n;
      if (level() > was) {
        const L = K.filter(k => STRAINS[k][7].lv === level());
        H.toast(
          L.length
            ? "Mossy has something new for you: " + L.map(nm).join(", ") + "."
            : "Mossy nodded at you. That's a lot, from Mossy.",
          "Green fingers, " + level(),
        );
        SOUND.prize();
        restock();
      }
    };
  // (somebody at work does it for as long as it takes, or until he walks off)
  const labour = (act, t) => {
    A.strike(A.st.me, act);
    work = { act, t };
  };
  const sow = i => {
    const G = mine(),
      [x, z] = place(i);
    G.beds[i] = { k: G.sow, g: 0, w: 0, at: Date.now(), top: 0, bug: 0, shy: 0, dry: 0 };
    turnTo(x, z);
    labour("sow", 1.1);
    bits(x, ground(x, z) + 1, z, [0.45, 0.32, 0.22], 10, 0);
    SOUND.thud();
    H.keep();
    if (!H.S.firsts.weed) {
      H.S.firsts.weed = 1;
      H.toast("It only grows while its earth is wet. It'll tell you when it's thirsty.", nm(G.sow) + ", planted");
      H.log("Planted something on High Tide.");
    }
  };
  let can = 0;
  const water = i => {
    const G = mine(),
      [x, z] = place(i);
    // (what stands next to it and is thirsty gets some too)
    G.beds.forEach((b, j) => {
      const [u, v] = place(j);
      if (b && b.g < 1 && Math.hypot(u - x, v - z) < (j === i ? 1 : 12.5) && (j === i || b.w < WET * 0.4)) {
        b.w = WET;
        pour(u, v, ground(u, v) + 5);
      }
    });
    turnTo(x, z);
    can = 1.4;
    labour("pour", 1.3);
    SOUND.plop(x, z, 1);
    H.keep();
  };
  const top = i => {
    const b = mine().beds[i],
      [x, z] = place(i);
    b.top = 1;
    turnTo(x, z);
    A.strike(A.st.me, "cheer");
    bits(x, ground(x, z) + 10, z, rgb(STRAINS[b.k][6][2]), 22);
    SOUND.clink();
    H.float("Topped: it'll bush out", x, ground(x, z) + 14, z);
    H.keep();
  };
  const shoo = i => {
    const b = mine().beds[i],
      [x, z] = place(i),
      k = b.bug;
    b.bug = 0;
    turnTo(x, z);
    A.strike(A.st.me, "wave");
    bits(x, ground(x, z) + 8, z, [0.6, 0.9, 0.4], 14);
    SOUND.whoosh();
    H.keep();
    // (some take it badly)
    if (k !== "nibbet" && H.S.bugs && H.S.bugs.team && H.S.bugs.team.length)
      setTimeout(() => {
        if (here() && !BUGS.on)
          BUGS.face1(
            {
              k,
              lv: Math.round(rnd(...BUGDATA.wild.high)),
              say: BUGDATA.bugs[k].name + " was having that. " + BUGDATA.bugs[k].name + " would like a word",
            },
            () => {},
          );
      }, 700);
    else
      H.toast(
        H.fresh([
          "It went. It took a leaf with it, for the road.",
          "Off it goes, chewing.",
          "It looks at you. You look at it. It goes.",
        ]),
      );
  };
  // three snips, each as the ring meets the stalk
  const start = i => {
    cut = { i, t: 0, n: 0, hits: 0 };
    turnTo(...place(i));
    labour("sow", 9);
    if (!H.S.firsts.snip) {
      H.S.firsts.snip = 1;
      H.toast("Snip as the ring closes on the stalk. Three times.");
    }
  };
  const PACE = 1.15;
  const snip = () => {
    const [x, z] = place(cut.i),
      off = Math.abs(cut.t - 1);
    const hit = off < 0.1 ? 2 : off < 0.24 ? 1 : 0;
    cut.hits += hit;
    cut.n++;
    cut.t = 0;
    H.float(["Snip…", "Snip.", "Snip!"][hit], x, ground(x, z) + 13, z);
    bits(x, ground(x, z) + 6, z, rgb(STRAINS[mine().beds[cut.i].k][6][2]), 6 + hit * 8);
    SOUND.card();
    if (hit === 2) SOUND.tone(660 + cut.n * 110, "chimes", 0.7);
    if (cut.n > 2) reap();
  };
  const reap = () => {
    const G = mine(),
      { i, hits } = cut,
      b = G.beds[i],
      [x, z] = place(i);
    cut = work = null;
    const q = clamp(1 + b.top + (hits >= 5 ? 2 : hits >= 3 ? 1 : 0) + (b.dry < 4 ? 1 : 0), 1, 5);
    G.arms.push({ k: b.k, q, t: 0 });
    G.beds[i] = 0;
    G.best[b.k] = Math.max(G.best[b.k] || 0, q);
    A.strike(A.st.me, "cheer");
    H.g.waved = 1.2;
    SOUND.chimes();
    bits(x, ground(x, z) + 8, z, rgb(STRAINS[b.k][6][0]), 30);
    H.float("★".repeat(q), x, ground(x, z) + 16, z);
    // two that flower side by side, and a wind
    for (let j = 0; j < BEDS.length; j++) {
      const o = G.beds[j];
      if (!o || o.g < 0.75 || Math.hypot(BEDS[j][0] - BEDS[i][0], BEDS[j][1] - BEDS[i][1]) > 12.6) continue;
      const c = K.find(
        k =>
          !G.know[k] &&
          STRAINS[k][7].cross &&
          STRAINS[k][7].cross.includes(b.k) &&
          STRAINS[k][7].cross.includes(o.k) &&
          b.k !== o.k,
      );
      if (c && Math.random() < 0.65) {
        G.know[c] = 1;
        G.sow = c;
        setTimeout(() => {
          SOUND.prize();
          H.toast(STRAINS[c][8], "A new strain: " + nm(c));
        }, 900);
        H.log("Crossed " + nm(b.k) + " with " + nm(o.k) + " and got " + nm(c) + ".");
        if (K.every(k => G.know[k])) H.wish("Every strain there is");
        break;
      }
    }
    xp(1 + q);
    H.keep();
    if (!H.S.firsts.reap) {
      H.S.firsts.reap = 1;
      H.toast("Take it to the shed and hang it up. You can carry " + ARMS + ".", nm(b.k));
    }
  };
  const hang = () => {
    const G = mine();
    let n = 0;
    while (G.arms.length && G.hung.length < RACK) {
      G.hung.push(Object.assign(G.arms.pop(), { t: Date.now() }));
      n++;
    }
    labour("hang", 1.5);
    SOUND.door();
    H.toast(n ? "A minute or so on the line, and it can go in jars." : "The lines are full.");
    H.keep();
  };
  const dried = () => mine().hung.filter(q => (Date.now() - q.t) * fast > DRY * 1000);
  const jar = () => {
    const G = mine(),
      L = dried(),
      each = 3 + (G.own.i_snips ? 1 : 0),
      sum = {};
    G.hung = G.hung.filter(q => !L.includes(q));
    for (const q of L) {
      const j = G.jars[q.k] || (G.jars[q.k] = { n: 0, q: q.q });
      j.q = (j.q * j.n + q.q * each) / (j.n + each);
      j.n += each;
      sum[q.k] = (sum[q.k] || 0) + each;
      MORE.add("i_trim", 1);
    }
    SOUND.clink();
    SOUND.prize();
    H.toast(
      Object.keys(sum)
        .map(k => sum[k] + " jars of " + nm(k))
        .join(", ") + ". And some trim, for the kitchen.",
      "In the jar",
    );
    if (!H.S.firsts.jar) {
      H.S.firsts.jar = 1;
      H.log("Put up the first jar of something grown by hand.");
    }
    xp(L.length);
    H.keep();
  };

  // ---- Mossy's counter. What is out is always what one hasn't got next, on crates, with its price on it
  const spot = (u, v) => {
    const [x, z, a] = SHOP;
    return [isle.x + x + Math.cos(a) * u + Math.sin(a) * v, isle.z + z - Math.sin(a) * u + Math.cos(a) * v];
  };
  const wares = () => {
    const G = mine(),
      been = MORE.mine().been,
      S = H.S,
      lv = level(),
      L = [];
    const seeds = K.filter(k => {
      const w = STRAINS[k][7];
      return !G.know[k] && w.buy && (!w.isle || been[w.isle]) && (!w.lv || lv >= w.lv);
    });
    for (const k of seeds.slice(0, 2))
      L.push({
        id: "i_jar",
        strain: k,
        name: nm(k) + " seeds",
        buy: STRAINS[k][7].buy,
        about: STRAINS[k][8],
        got: () => ((G.know[k] = 1), (G.sow = k), H.toast(STRAINS[k][8], nm(k))),
      });
    const p = Object.keys(PIECES).filter(k => !G.own[k] && PIECES[k][5])[0];
    if (p)
      L.push({
        id: p,
        name: PIECES[p][0],
        buy: PIECES[p][5],
        about: PIECES[p][4],
        got: () => ((G.own[p] = 1), (G.use = p), H.toast(PIECES[p][4], PIECES[p][0])),
      });
    const g = Object.keys(GEAR).filter(k => !G.own[k])[0];
    if (g)
      L.push({
        id: g,
        name: GEAR[g][0],
        buy: GEAR[g][1],
        about: GEAR[g][2],
        got: () => (
          (G.own[g] = 1),
          g === "g_house" && BEDS.forEach((_, i) => glass(i) && (G.beds[i] = 0)),
          H.toast(GEAR[g][2], GEAR[g][0])
        ),
      });
    const w = H.words.things.find(t => t.green && !S.have[t.id]);
    if (w)
      L.push({
        id: w.id,
        name: w.name,
        buy: w.green,
        got: () => ((S.have[w.id] = 1), H.toast("It's under Create, to put out where you like.", w.name)),
      });
    const h = H.words.hats.find(t => t.green && !MORE.mine().hats.includes(t.id));
    if (h)
      L.push({
        id: h.id,
        name: h.name,
        buy: h.green,
        got: () => (
          MORE.mine().hats.push(h.id),
          MORE.wear(S.me, h.id),
          H.toast("On it goes. You'll find it in your bag, under Hats.", h.name)
        ),
      });
    return L;
  };
  const restock = () => {
    const L = wares();
    goods = L.map((w, i) =>
      Object.assign(w, COUNTER.lay(L.length, spot(0, 46), SHOP[2] + Math.PI, { gap: 0.5, r: 32 })[i]),
    );
    for (const p of plates) p.el.remove();
    plates = [];
  };
  const size = q => {
    const big = A.kindOf(q.id);
    return Math.min(q.id === "i_jar" ? 1 : 0.95, 7.4 / Math.max(1, big.hi, big.wd * 1.6));
  };
  // (counter.js: how it is shown to somebody, and what is said about it)
  const shop = () => ({
    who: moss,
    name: "Mossy",
    hue: "#4c7a3c",
    at: spot(0, 46),
    face: SHOP[2] + Math.PI,
    hello: H.fresh([
      "Heyyy. Go along and have a look. Nothing here's in a hurry.",
      "It's all good. Some of it's very good. I'll tell you which when we get there.",
      "Oh, hey. I was just thinking about you. Or somebody. Have a look round.",
    ]),
    bye: () => H.fresh(["Go easy.", "See you when I see you.", "Mind the grass. It's having a nice day."]),
    asks: () => {
      const v = jars().reduce((a, k) => a + mine().jars[k].n * price(k), 0);
      return [...(v ? [["Sell the jars, " + v, sell]] : []), ["How's it growing?", () => say(H.fresh(SAYS))]];
    },
    goods: () =>
      goods.map(q => ({
        x: q.x,
        z: q.z,
        high: A.kindOf(q.id).hi * size(q),
        id: q.id,
        name: q.name,
        price: q.buy + " shells",
        about: q.about,
        short: "That's " + q.buy + ", friend. You've got " + H.shells() + ". It'll still be here. I'll still be here.",
        can: () => H.shells() >= q.buy,
        buy: () => (buy(q), "Nice. Good choice. You've got the eye. Anything else?"),
      })),
  });
  const buy = q => {
    if (H.shells() < q.buy)
      return say(
        "That's " + q.buy + ", friend. You've got " + H.shells() + ". It'll still be here. I'll still be here.",
      );
    H.pay(q.buy);
    SOUND.prize();
    A.strike(A.st.me, "cheer");
    H.log("Got " + q.name + " from Mossy.");
    q.got();
    restock();
    H.keep();
    if (Object.keys(PIECES).every(k => mine().own[k])) H.wish("A piece for every occasion");
  };
  const sell = () => {
    const G = mine();
    let n = 0,
      v = 0;
    for (const k of Object.keys(G.jars)) {
      n += G.jars[k].n;
      v += G.jars[k].n * price(k);
    }
    G.jars = {};
    H.earn(v, moss);
    SOUND.clink();
    say(
      H.fresh([
        v + " shells. Beautiful. No notes.",
        "Oh that's lovely, that is. " + n + " jars. I'll find room. I am the room.",
        "*smells it for eleven seconds* …Yeah.",
      ]),
    );
    H.keep();
  };
  const SAYS = [
    "No rush. There's never been a rush. Somebody made that up.",
    "I planted that one in spring. I think it was spring. It had a spring feeling.",
    "Water it, talk to it, leave it alone. That's plants. That's also me.",
    "Put two different ones next to each other and don't look. That's how you get a third.",
    "I had a watch once. We wanted different things.",
    "This moss? It's not a coat. It moved in.",
    "Snip when the ring closes. Not before. Not after. It's the most stressful thing I do.",
    "The tower? That's so I can find the island.",
    "I'm four hundred. Or it's four o'clock. One of those.",
    "Drink some water. That's not about plants, that's just for you.",
  ];

  // ---- sitting down with it
  const GIGGLES = {
    say: [
      "What if the sea is just the sky, but tired?",
      "I can hear the grass. It says hi.",
      "My hands have hands. Fingers. I mean fingers.",
      "Shh. …No, it's all right, it was me.",
      "Have we always had an island?",
      "I love every single one of you, and also that rock.",
      "Is anybody else's face very comfortable?",
      "I was going to say something and it was going to be so good.",
      "If you think about it, a boat is a shoe for a lot of people.",
      "I'm not hungry. I'm just thinking about pie. In my mouth.",
      "Do fish know?",
      "*laughs for a while* …What?",
      "We should tell the moon. It'd want to know.",
      "I've been blinking on purpose for ten minutes.",
    ],
    pass: [
      "Ooh. Ta.",
      "*holds it in, going slightly crosseyed*",
      "Don't mind if I do. I don't mind. I do.",
      "That's smooth. That's so smooth. I'm smooth.",
      "*cough* I'm fine. *cough* I'm a fine person.",
      "Round we go.",
    ],
  };
  const jars = () => Object.keys(mine().jars);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.15 : 1;
  const light = k => {
    const G = mine(),
      m = A.st.me,
      j = G.jars[k];
    if (!j || AWAY.on || H.g.aboard || H.g.line || SWIM.on || WYRM.up || BUGS.on) return;
    if (!--j.n) delete G.jars[k];
    H.keep();
    if (byFire()) return circle(k, j.q);
    A.strike(m, "sit");
    X = { k, q: j.q, piece: G.use, t: 0, n: 0, in: 0, x: m.x, z: m.z, who: [], turn: 0 };
    // whoever is near sits down as well
    const L = A.st.herd
      .filter(
        b =>
          !b.guest &&
          Object.hasOwn(H.words.names, b.name) &&
          b.act !== "sleep" &&
          !b.fishing &&
          !b.rider &&
          Math.hypot(b.x - m.x, b.z - m.z) < 34,
      )
      .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))
      .slice(0, 4);
    if (moss && here() && Math.hypot(moss.x - m.x, moss.z - m.z) < 40) L.push(moss);
    X.who = L;
    SOUND.fire();
    H.toast(PIECES[G.use][4], nm(k));
  };
  const breathe = (b, k, W, n) => {
    const y = b.y + b.size * 0.72,
      f = [Math.sin(b.yaw), Math.cos(b.yaw)],
      c = W.neon ? [0.6, 0.9, 1] : A.b3.mix([0.94, 0.95, 0.96], rgb(STRAINS[k][6][0]), 0.22);
    if (W.rings)
      for (let i = 0; i < 3; i++)
        puffs.push({
          x: b.x + f[0] * 2,
          y,
          z: b.z + f[1] * 2,
          vx: f[0] * 7,
          vy: 2.4 + i * 0.7,
          vz: f[1] * 7,
          r: 0.8,
          t: -i * 0.55,
          l: 3.4,
          c,
          ring: 1,
        });
    for (let i = 0; i < n; i++)
      puffs.push({
        x: b.x + f[0] * 1.8,
        y: y + rnd(-0.3, 0.3),
        z: b.z + f[1] * 1.8,
        vx: f[0] * rnd(4, 11) + rnd(-2, 2),
        vy: rnd(0.6, 2.6),
        vz: f[1] * rnd(4, 11) + rnd(-2, 2),
        r: W.r * rnd(0.9, 1.7),
        t: -i * 0.035,
        l: rnd(2.6, 4.6),
        c,
      });
  };
  const puff = () => {
    if (X.in) return;
    const W = PIECES[X.piece][3];
    X.in = 0.001;
    if (W && W.bubble) for (let i = 0; i < 7; i++) setTimeout(() => SOUND.plop(A.st.me.x, A.st.me.z, 0.4), i * 120);
    else if (W) SOUND.whoosh();
    if (W && W.fire) SOUND.fire();
  };
  const taken = () => {
    const m = A.st.me,
      W = PIECES[X.piece][3];
    X.in = 0;
    X.n++;
    if (W) breathe(m, X.k, W, W.n);
    else SOUND.find(3);
    if (X.n === 1) {
      mood = { k: X.k, until: 0, up: 0, to: 0.4 };
    } else if (X.n === 2) mood.to = 0.7;
    else if (X.n === 3) {
      const mins = Math.round(3 + X.q * 1.6);
      mood = Object.assign(mood || { k: X.k, up: 0 }, { to: 1, until: Date.now() + mins * 6e4 });
      MORE.eat(STRAINS[X.k][4], mins, nm(X.k));
      if (X.k === "tide") H.wish("High Tide, at high tide");
      const G = mine();
      G.tried = G.tried && typeof G.tried === "object" ? G.tried : {};
      G.tried[X.k] = 1;
      if (Object.keys(G.tried).length >= K.length) H.wish("One of everything");
    }
    H.keep();
  };
  // (a brownie: which strain was in it nobody wrote down)
  const trip = mins => {
    const L = K.filter(k => mine().know[k]);
    mood = { k: L[Math.floor(Math.random() * L.length)], up: 0, to: 1, until: Date.now() + mins * 6e4 };
  };
  const pass = () => {
    const b = X.who[X.turn++ % X.who.length],
      W = PIECES[X.piece][3] || { r: 0.7, n: 3 };
    breathe(b, X.k, W, Math.round(W.n * 0.7));
    b.giggly = T + 90;
    if (b !== moss) H.bond(A.st.me, b, 2);
    H.say(
      b,
      b === moss
        ? H.fresh(["*breathes out for a very long time*", "That's one of mine. You can tell. It's in no hurry."])
        : H.fresh(GIGGLES.pass),
    );
  };
  // ---- round the fire on Hearth Isle: it goes from hand to hand, and who has it is who one looks at
  const RING = 10.8,
    LAST = 3, // so many times round, and it is finished
    HAVE = { take: 0.75, wait: 1e9, lift: 0.55, draw: 1.15, low: 0.6, blow: 1.1, give: 0.5 },
    NEXT = { take: "wait", wait: "lift", lift: "draw", draw: "low", low: "blow", blow: "give" },
    byFire = () => !!H.g.isle && H.g.isle.id === "hearth" && Math.hypot(A.st.me.x, A.st.me.z) < 17;
  const circle = (k, q) => {
    const m = A.st.me,
      a = Math.atan2(m.x, m.z),
      L = A.st.herd
        .filter(
          b =>
            // (on somebody else's isles those who live there go where the host's page says)
            !H.visiting() &&
            !b.guest &&
            Object.hasOwn(H.words.names, b.name) &&
            b.name !== "duke" && // (he has his tables, and a crest nobody can see past)
            b.act !== "sleep" &&
            !b.fishing &&
            !b.rider &&
            !b.inn &&
            Math.hypot(b.x, b.z) < 130,
        )
        .sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))
        .slice(0, TOGETHER.on() ? Math.max(1, 4 - TOGETHER.people.size) : 5) // (there is to be room for whoever is over)
        // (each to the place that is nearest to where they come from)
        .sort((p, q) => ((Math.atan2(p.x, p.z) - a + 2 * TAU) % TAU) - ((Math.atan2(q.x, q.z) - a + 2 * TAU) % TAU)),
      piece = PIECES[mine().use][1] === "stand" || mine().use === "s_brownie" ? "s_joint" : mine().use;
    X = { k, q, piece, t: 0, n: 0, in: 0, x: m.x, z: m.z, who: L, turn: 0, fire: 1, at: 0, ph: "take", pt: 0, left: 1 };
    X.ring = [m, ...L].map((b, i, R) => ({ b, a: a + (i * TAU) / R.length, puffs: 0, arms: null }));
    // (which of them I am; whoever lit it says how it goes round, on every page: `net`)
    X.me = 0;
    X.lead = TOGETHER.id;
    X.cam = { a: a + 0.5, h: 16, r: 34, to: [0, m.y + 5, 0] };
    for (const b of L) b.path = b.then = null;
    SOUND.fire();
    H.toast(
      L.length
        ? "It goes round to the right. Three times, or until somebody forgets who has it."
        : "Nobody about yet. More for you.",
      nm(k),
    );
    if (!H.S.firsts.circle) {
      H.S.firsts.circle = 1;
      H.log("Sat round the fire, and passed " + nm(k) + " about.");
    }
  };
  // how arms are held: right, its elbow, left, its elbow, outwards (hd2dmon.js, ways.arms)
  const ARMED = (b, how) => {
    const w = reachOf(b.name),
      left = [
        [0.72, 0, 0.3],
        [-0.12, 0, -0.05],
      ];
    if (how === "mouth") return [[w[0], 0, -w[1]], [w[2], 0, -w[3]], ...left]; // prettier-ignore
    if (how === "give") return [[-1.02, 0, 0.95], [-0.25, 0, 0.1], ...left]; // prettier-ignore
    if (how === "reach") return [[-0.7, 0, 0.1], [-0.8, 0, -0.2], [-1.02, 0, 0.95], [-0.25, 0, 0.1]]; // prettier-ignore
    if (how === "have") return [[-0.72, 0, 0.02], [-1.0, 0, -0.28], ...left]; // prettier-ignore
    return [[0.72, 0, 0.3], [-0.12, 0, -0.05], ...left]; // prettier-ignore
  };
  const sits = s => s.b.act === "sit" && s.b.actK > 0.7;
  const after = i => {
    // (whoever has not sat down yet is passed over)
    for (let n = 1; n <= X.ring.length; n++) {
      const j = (i + n) % X.ring.length;
      if (!j || sits(X.ring[j])) return j;
    }
    return 0;
  };
  const go = ph => {
    X.ph = ph;
    X.pt = 0;
    if (X.lead === TOGETHER.id) net();
  };
  // ---- the same circle on several pages. Whoever lit it tells the others who sits where, who has it and what they are at; whoever sits down asks for a place, and says on their turn whether they have some or pass it on
  const seatOf = s => {
      if (s.b === A.st.me) return [0, TOGETHER.id];
      for (const p of TOGETHER.people.values()) if (p.b === s.b) return [0, p.id];
      return [1, s.b.id];
    },
    bodyAt = ([k, id]) => (k ? TOGETHER.living(id) : id === TOGETHER.id ? A.st.me : (TOGETHER.people.get(id) || {}).b),
    net = () => {
      if (!TOGETHER.on() || !X || !X.ring) return;
      X.told = 0;
      TOGETHER.send({ t: "smoke", a: "on", k: X.k, p: X.piece, r: X.ring.map(s => [...seatOf(s), +s.a.toFixed(2)]), at: X.at, ph: X.ph, l: +X.left.toFixed(2) }); // prettier-ignore
    };
  let theirs = null; // (a circle somebody else has lit: {from, t, m})
  const smoked = (from, m) => {
    if (!m || typeof m !== "object") return;
    if (m.a === "on") {
      if (X && X.fire && X.lead === TOGETHER.id) return; // (mine was first)
      if (
        !Object.hasOwn(STRAINS, m.k) ||
        !Object.hasOwn(PIECES, m.p) ||
        !Array.isArray(m.r) ||
        !Object.hasOwn(HAVE, m.ph)
      )
        return;
      const ring = m.r
        .slice(0, 9)
        .filter(q => Array.isArray(q) && (q[0] === 0 || q[0] === 1) && Number.isFinite(q[1]) && Number.isFinite(q[2]))
        .map(q => ({ b: bodyAt(q), a: q[2], puffs: 0, arms: null }))
        .filter(q => q.b);
      const at = Math.max(0, Math.min(ring.length - 1, m.at | 0)),
        me = ring.findIndex(q => q.b === A.st.me);
      const fresh = !theirs;
      theirs = { from, t: 0, ring };
      if (fresh && me < 0 && Math.hypot(A.st.me.x, A.st.me.z) < 130)
        H.toast("There's room by the fire.", TOGETHER.who(from) + " has lit one");
      if (me < 0) {
        if (X && X.fire) rise(true);
        theirs.show = { k: m.k, piece: m.p, ring, at, ph: m.ph, pt: 0, left: 1 };
        return;
      }
      if (!X || !X.fire) begun(m.k, 3, m.p, ring, from);
      for (const q of ring) {
        const o = X.ring.find(o => o.b === q.b);
        if (o) q.arms = o.arms;
      }
      if (X.at !== at) X.from = X.at;
      const was = X.ph + X.at;
      Object.assign(X, { ring, me, at, ph: m.ph, left: Math.max(0.2, Math.min(1, +m.l || 1)) });
      if (was !== X.ph + X.at) {
        X.pt = 0;
        if (X.ph === "blow") blown(X.ring[X.at]);
      }
      return;
    }
    if (m.a === "end" && theirs && theirs.from === from) {
      theirs = null;
      if (X && X.lead === from) rise(true);
      return;
    }
    // (from here on what is asked of whoever lit it)
    if (!X || !X.fire || X.lead !== TOGETHER.id) return;
    const b = bodyAt([0, from]),
      i = X.ring.findIndex(s => s.b === b);
    if (m.a === "join" && b && i < 0 && X.ring.length < 9) {
      // (into the widest gap there is)
      const R = X.ring.map(s => ((s.a % TAU) + TAU) % TAU).sort((p, q) => p - q),
        g = R.map((p, k) => [(R[(k + 1) % R.length] - p + TAU) % TAU || TAU, p]).sort((p, q) => q[0] - p[0])[0],
        a = g[1] + g[0] / 2,
        s = { b, a, puffs: 0, arms: null },
        now = X.ring[X.at];
      X.ring.push(s);
      const from0 = X.ring[0].a;
      X.ring = [
        X.ring[0],
        ...X.ring.slice(1).sort((p, q) => ((p.a - from0 + 4 * TAU) % TAU) - ((q.a - from0 + 4 * TAU) % TAU)),
      ];
      X.at = X.ring.indexOf(now);
      X.from = undefined;
      H.toast("They found a place.", TOGETHER.who(from) + " sat down");
      net();
    } else if (m.a === "out" && i > 0) {
      const now = X.ring[X.at];
      s0(X.ring[i]);
      X.ring.splice(i, 1);
      X.at = Math.max(0, X.ring.indexOf(now));
      X.from = undefined;
      if (now.b === b) go("take");
      else net();
    } else if (i === X.at && X.ph === "wait") {
      if (m.a === "puff") go("lift");
      else if (m.a === "pass") go("give");
    }
  };
  const s0 = s => (s.b.ways = undefined);
  const player = s => s.b === A.st.me || [...TOGETHER.people.values()].some(p => p.b === s.b);
  const ask = a => (X.lead === TOGETHER.id ? go(a === "puff" ? "lift" : "give") : TOGETHER.send({ t: "smoke", a }));
  const begun = (k, q, piece, ring, lead) => {
    const m = A.st.me;
    X = {
      k,
      q,
      piece,
      t: 0,
      n: 0,
      in: 0,
      x: m.x,
      z: m.z,
      who: [],
      turn: 0,
      fire: 1,
      at: 0,
      ph: "take",
      pt: 0,
      left: 1,
      ring,
      me: 0,
      lead,
    };
    X.cam = { a: Math.atan2(m.x, m.z) + 0.5, h: 16, r: 34, to: [0, m.y + 5, 0] };
  };
  // somebody breathes out
  const blown = s => {
    const W = PIECES[X.piece][3] || { r: 0.7, n: 6 };
    if (s.b === A.st.me) taken();
    else breathe(s.b, X.k, W, Math.round(W.n * 0.8));
    for (let i = 0; i < 12; i++) drops.push({ x: rnd(-2, 2), y: ground(0, 0) + 3, z: rnd(-2, 2), v: rnd(14, 26), t: 0, c: rgb(STRAINS[X.k][6][i % 2]), s: 0.5, k: 2 }); // prettier-ignore
  };
  const round = (dt, moved) => {
    const m = A.st.me,
      W = PIECES[X.piece][3] || { r: 0.7, n: 6 };
    X.t += dt;
    if ((moved && X.t > 1.2) || AWAY.on || H.g.aboard || BUGS.on) return rise();
    const lead = X.lead === TOGETHER.id;
    // (nothing heard for a while: whoever lit it is gone)
    if (!lead && (!theirs || theirs.t > 9)) return rise(true);
    if (lead && (X.told = (X.told || 0) + dt) > 1.5) net();
    for (const [i, s] of X.ring.entries()) {
      const b = s.b,
        x = Math.sin(s.a) * RING,
        z = Math.cos(s.a) * RING,
        l = Math.hypot(x - b.x, z - b.z),
        // (who plays sits down by themselves, and whoever lives here goes where the host's page has them go)
        own = b === m || (lead && !player(s));
      if (i !== X.me && own) {
        b.path = b.then = null;
        b.hold = 4;
      }
      if (!own) {
      } else if (l > 1.4 && b.act !== "sit" && X.t < 11) A.go(b, x - b.x, z - b.z, l > 40, dt);
      else {
        const w = Math.atan2(-b.x, -b.z);
        b.want = w;
        b.yaw += A.turn(w - b.yaw) * (1 - Math.exp(-dt * 7));
        if (b.act !== "sit" && Math.abs(A.turn(b.yaw - w)) < 0.5) A.strike(b, "sit");
      }
      // the hands go from one hold to the next, softly
      const now = X.ring[X.at] === s,
        next = X.ph === "give" && X.ring[after(X.at)] === s,
        how = !sits(s)
          ? ""
          : next
            ? "reach"
            : !now
              ? ""
              : X.ph === "draw" || (X.ph === "lift" && X.pt > 0.05)
                ? "mouth"
                : X.ph === "give"
                  ? "give"
                  : "have",
        to = ARMED(b, how),
        e = 1 - Math.exp(-dt * 7);
      s.arms = s.arms ? s.arms.map((v, j) => v.map((q, c) => q + (to[j][c] - q) * e)) : to;
      b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, arms: s.arms };
    }
    // (whoever something keeps from getting here is not waited for)
    if (lead && X.t > 11)
      X.ring = X.ring.filter((s, i) => !i || i === X.at || player(s) || Math.hypot(s.b.x, s.b.z) < RING + 4);
    X.at = Math.min(X.at, X.ring.length - 1);
    const s = X.ring[X.at];
    if (lead && !sits(X.ring[0])) return;
    X.pt += dt;
    if (!lead) {
      // (what comes next is said by whoever lit it)
    } else if (X.ph === "wait") {
      // (I take my time; the others know what to do. Whoever dreams passes it on)
      if (!player(s) || X.pt > 14) go(player(s) ? "give" : "lift");
    } else if (X.pt > HAVE[X.ph]) {
      if (X.ph === "draw") {
        s.puffs++;
        X.left = Math.max(0.3, X.left - 0.7 / (X.ring.length * LAST));
      }
      if (X.ph === "low") {
        blown(s);
        if (!player(s)) {
          s.b.giggly = T + 90;
          H.bond(m, s.b, 1);
          if (Math.random() < 0.45) H.say(s.b, H.fresh(Math.random() < 0.5 ? GIGGLES.pass : GIGGLES.say));
        }
      }
      if (X.ph === "give") {
        const j = after(X.at);
        X.from = X.at;
        if (!j && X.ring.every(q => q.puffs >= LAST || !sits(q) || player(q)) && X.ring[0].puffs) {
          H.toast(
            H.fresh([
              "That was that one.",
              "It's gone. Everybody looks at the fire for a bit.",
              "Nobody remembers who had it last.",
            ]),
            nm(X.k),
          );
          return rise();
        }
        X.at = j;
        go("take");
        SOUND.card();
      } else go(NEXT[X.ph]);
    }
    // the camera stands across the fire from whoever has it, where it sees between two of the others
    const c = X.cam,
      k = X.ring[X.ph === "give" ? after(X.at) : X.at],
      tall = innerWidth < innerHeight,
      e = 1 - Math.exp(-dt * 1.25),
      R = X.ring.map(q => Math.atan2(q.b.x, q.b.z)).sort((p, q) => p - q),
      far = k.a + Math.PI,
      gap = R.map((p, i) => p + ((R[(i + 1) % R.length] - p + 2 * TAU) % TAU || TAU) / 2) // prettier-ignore
        .sort((p, q) => Math.abs(A.turn(p - far)) - Math.abs(A.turn(q - far)))[0];
    // (on its way round it goes over their heads)
    const swing = Math.min(1, Math.abs(A.turn(gap - c.a)) * 1.4);
    c.a += A.turn(gap + 0.05 * Math.sin(T * 0.3) - c.a) * e;
    c.r += ((tall ? 31 : 29) + (X.ring.length > 4 ? 7 : 0) - c.r) * e;
    c.h += ((tall ? 17 : 15) + (X.ring.length > 4 ? 6 : 0) + swing * 12 - c.h) * (1 - Math.exp(-dt * 3));
    const to = [Math.sin(k.a) * 5, ground(0, 0) + 5.2, Math.cos(k.a) * 5];
    c.to = c.to.map((v, i) => v + (to[i] - v) * e);
  };
  const eye = () =>
    X && X.fire && !MOMENTS.with(A.st.me) && X.t > 0
      ? {
          eye: [Math.sin(X.cam.a) * X.cam.r, ground(0, 0) + X.cam.h, Math.cos(X.cam.a) * X.cam.r],
          to: X.cam.to,
          fov: innerWidth < innerHeight ? 0.78 : 0.62,
          see: 1,
          focus: X.cam.r + 5,
        }
      : null;
  // what goes round, in the hand that has it
  const passed = (s, out) => {
    const V = A.b3,
      hand = i => {
        const q = X.ring[i],
          w = q && s.mons.find(w => w.who === q.b.id);
        return w ? H.hands(w, 1) : null;
      },
      S0 = X.ring[X.at],
      b = S0.b,
      p = hand(X.at);
    if (!p || !sits(S0)) return;
    let q = p;
    if (X.ph === "take" && X.ring[X.from] && X.from !== X.at) {
      const o = hand(X.from),
        k = b3.smooth(0, 1, X.pt / HAVE.take);
      if (o) q = [0, 1, 2].map(a => o[a] + (p[a] - o[a]) * k + (a === 1 ? Math.sin(k * Math.PI) * 1.4 : 0));
    }
    const z = PIECES[X.piece][2] * 0.8,
      f = [Math.sin(b.yaw), Math.cos(b.yaw)],
      near1 = X.ph === "draw" || X.ph === "lift",
      tip = [q[0] + f[0] * 2.2 * z, q[1] + 0.5, q[2] + f[1] * 2.2 * z];
    s.mons.push(
      H.thing("round", X.piece, V.trs(q, b.yaw, [z, z, z * (X.piece === "s_joint" ? 0.45 + 0.55 * X.left : 1)])),
    );
    const glow = X.ph === "draw" ? Math.sin((X.pt / HAVE.draw) * Math.PI) : 0.12;
    out.dot(tip, 0.45 + glow * 0.9, [1, 0.5, 0.18], 0.9, { s: 0, add: 1 });
    if (glow > 0.2) out.lamp(tip, 13, [1.5, 0.75, 0.3], glow);
    if (Math.random() < 0.3 && !near1)
      puffs.push({
        x: tip[0],
        y: tip[1],
        z: tip[2],
        vx: 0,
        vy: 3,
        vz: 0,
        r: 0.25,
        t: 0,
        l: 1.8,
        c: [0.92, 0.94, 0.95],
      });
  };
  const rise = quiet => {
    if (X && X.fire && quiet !== true && TOGETHER.on())
      TOGETHER.send({ t: "smoke", a: X.lead === TOGETHER.id ? "end" : "out" });
    if (X && X.ring)
      for (const s of X.ring) {
        s.b.ways = undefined;
        if (s.b !== A.st.me && !player(s) && !H.visiting() && s.b.act === "sit" && Math.random() < 0.6) s.b.stop = true;
      }
    X = null;
    const m = A.st.me;
    if (m.act === "sit") m.stop = true;
  };

  // ---- with friends over: the garden goes out to them, and whoever is trusted works in it (guests.js)
  const said = () => {
    const G = mine();
    return {
      b: G.beds.map(b => (b ? [b.k, +b.g.toFixed(2), +b.w.toFixed(2), b.top, b.bug || 0] : b)),
      o: Object.keys(GEAR).filter(k => G.own[k]),
      s: G.sow,
      h: G.hung.map(q => q.k),
    };
  };
  const heard = q => {
    if (!q || !Array.isArray(q.b)) return;
    const n = v => (Number.isFinite(v) ? clamp(v) : 0),
      know = k => typeof k === "string" && Object.hasOwn(STRAINS, k);
    sum = {
      beds: BEDS.map((_, i) => {
        const b = q.b[i];
        if (!Array.isArray(b) || !know(b[0])) return b === 0 ? 0 : null;
        return { k: b[0], g: n(b[1]), w: n(b[2]), at: Date.now(), top: b[3] ? 1 : 0, bug: typeof b[4] === "string" && Object.hasOwn(BUGDATA.bugs, b[4]) ? b[4] : 0, shy: 1, dry: 0 }; // prettier-ignore
      }),
      own: Object.fromEntries((Array.isArray(q.o) ? q.o : []).filter(k => typeof k === "string" && Object.hasOwn(GEAR, k)).map(k => [k, 1])), // prettier-ignore
      sow: know(q.s) ? q.s : "haze",
      hung: (Array.isArray(q.h) ? q.h : []).filter(know).slice(0, RACK).map(k => ({ k, q: 3, t: 0 })), // prettier-ignore
    };
  };
  const asked = q => {
    const G = mine();
    if (!q || !Number.isInteger(q.i) || q.i < 0 || q.i >= BEDS.length || (glass(q.i) && !G.own.g_house)) return;
    const b = G.beds[q.i],
      [x, z] = place(q.i);
    if (q.do === "sow" && b === 0)
      G.beds[q.i] = { k: G.sow, g: 0, w: 0, at: Date.now(), top: 0, bug: 0, shy: 0, dry: 0 };
    else if (!b) return;
    else if (q.do === "water" && b.g < 1) {
      b.w = WET;
      pour(x, z, ground(x, z) + 5);
    } else if (q.do === "top" && wants(b) === "top") b.top = 1;
    else if (q.do === "shoo" && b.bug) b.bug = 0;
    else if (q.do === "reap" && b.g >= 1 && G.hung.length < RACK) {
      // (cut by somebody else: good, and never the best there is)
      G.hung.push({ k: b.k, q: clamp(2 + b.top + (b.dry < 4 ? 1 : 0), 1, 4), t: Date.now() });
      G.beds[q.i] = 0;
      bits(x, ground(x, z) + 8, z, rgb(STRAINS[b.k][6][0]), 24);
    } else return;
    H.keep();
    GUESTS.cropped();
  };
  // what somebody trusted can do for a bed. True: they stand at one
  const helps = o => {
    if (!GUESTS.trusted) return false;
    const G = plot(),
      m = A.st.me;
    let i = -1,
      d = 7.4;
    BEDS.forEach((_, j) => {
      const [x, z] = place(j),
        l = Math.hypot(m.x + Math.sin(m.yaw) * 1.5 - x, m.z + Math.cos(m.yaw) * 1.5 - z);
      if (l < d && G.beds[j] !== null && (!glass(j) || G.own.g_house)) ((d = l), (i = j));
    });
    if (i < 0) return false;
    const b = G.beds[i],
      w = b && wants(b),
      go = (t, what, act, secs) => {
        o.act = [t, () => {
          turnTo(...place(i));
          labour(act, secs);
          if (what === "water") ((can = 1.4), SOUND.plop(...place(i), 1));
          else SOUND.card();
          GUESTS.ask("beds", { q: { do: what, i } });
        }]; // prettier-ignore
      };
    if (!b) go("Plant " + nm(G.sow), "sow", "sow", 1.1);
    else if (b.g >= 1)
      G.hung.length < RACK ? go("Harvest " + nm(b.k), "reap", "sow", 1.2) : (o.act = ["The lines are full", () => {}]);
    else if (w === "bug") go("Shoo it off", "shoo", "wave", 0.9);
    else if (w === "top") go("Top it", "top", "hang", 0.9);
    else if (b.w < WET * 0.7) go("Water it", "water", "pour", 1.3);
    else o.act = ["Say something nice to it", () => A.strike(m, "wave")];
    return true;
  };
  // ---- what one can do here: [act, fish, deck]
  const offer = o => {
    if (AWAY.on) return;
    const m = A.st.me;
    if (X && X.fire) {
      const s = X.ring[X.at];
      const mineNow = X.at === X.me,
        him = [...TOGETHER.people.values()].find(p => p.b === s.b);
      if (mineNow && X.ph === "wait") {
        o.act = ["Take a puff", () => X && X.ph === "wait" && (ask("puff"), SOUND.whoosh())];
        o.fish = ["Pass it on", () => X && X.ph === "wait" && ask("pass")];
      } else o.act = [mineNow ? "…" : (him ? him.who : H.name(s.b.name)) + " has it", () => {}];
      o.deck = ["Get up", rise];
      return;
    }
    if (X) {
      o.act = X.in ? ["…", () => {}] : [X.piece === "s_brownie" ? "Have one" : X.n ? "Another" : "Take a puff", puff];
      o.fish = X.who.length
        ? [
            "Pass it to " +
              (X.who[X.turn % X.who.length] === moss ? "Mossy" : H.name(X.who[X.turn % X.who.length].name)),
            pass,
          ]
        : null;
      o.deck = ["That'll do", rise];
      return;
    }
    if (byFire() && !H.g.line && !H.g.aboard && !INDOORS.inside) {
      const L = jars();
      // (somebody has lit one already)
      if (theirs && theirs.t < 9) o.deck = ["Join the circle", () => TOGETHER.send({ t: "smoke", a: "join" })];
      else
        o.deck = [
          "Smoke circle",
          // (whoever has nothing with them is asked to sit down all the same)
          () => (L.length > 1 ? H.show("garden") : L.length ? light(L[0]) : circle("haze", 2)),
        ];
    }
    if (!here() || H.g.line) return;
    const G = mine();
    if (cut) {
      o.act = ["Snip!", snip];
      o.fish = o.deck = null;
      return;
    }
    if (H.visiting()) {
      if (helps(o)) return;
    }
    let i = -1,
      d = 7.4;
    BEDS.forEach((_, j) => {
      if (H.visiting() || (glass(j) && !G.own.g_house)) return;
      const [x, z] = place(j),
        l = Math.hypot(m.x + Math.sin(m.yaw) * 1.5 - x, m.z + Math.cos(m.yaw) * 1.5 - z);
      if (l < d) {
        d = l;
        i = j;
      }
    });
    if (i >= 0) {
      const b = G.beds[i];
      if (b === null) {
        const first = G.beds.findIndex(q => q === null);
        if (first === i || first < 12) {
          const n = DIG[Math.min(11, first)];
          o.act = [
            "Dig a bed, " + n + (innerWidth < 700 ? "" : " shells"),
            () => {
              if (H.shells() < n) return say("Digging's " + n + ". The ground's not going anywhere.");
              H.pay(n);
              G.beds[i] = 0;
              const [x, z] = place(i);
              bits(x, ground(x, z) + 1, z, [0.45, 0.32, 0.22], 26, 0);
              SOUND.thump(1);
              H.keep();
            },
          ];
        }
      } else if (b === 0) {
        o.act = ["Plant " + nm(G.sow), () => sow(i)];
        const L = K.filter(k => G.know[k]);
        if (L.length > 1)
          o.fish = [
            "Other seeds",
            () => {
              G.sow = L[(L.indexOf(G.sow) + 1) % L.length];
              SOUND.ui("on");
              H.keep();
            },
          ];
      } else {
        const w = wants(b);
        if (b.g >= 1)
          o.act =
            G.arms.length >= ARMS
              ? [
                  "Your arms are full: to the shed",
                  () => H.toast("Hang up what you've got first. It's the long roof at the back."),
                ]
              : ["Harvest " + nm(b.k), () => start(i)];
        else if (w === "bug") o.act = ["Shoo it off", () => shoo(i)];
        else if (w === "top") o.act = ["Top it", () => top(i)];
        else if (b.w < WET * 0.7) o.act = ["Water it", () => water(i)];
        else
          o.act = [
            "Say something nice to it",
            () => (
              A.strike(m, "wave"),
              H.toast(
                H.fresh([
                  "It heard you. It's pretending it didn't.",
                  "It grew. You both saw it.",
                  "“You're doing so well.” It is, though.",
                  "It leans in a bit.",
                ]),
              )
            ),
          ];
      }
      return;
    }
    if (!H.visiting() && near(...at(SHED), 21)) {
      const n = dried().length;
      if (G.arms.length && G.hung.length < RACK) o.act = ["Hang it up", hang];
      else if (n) o.act = ["Jar it up", jar];
      if (n && G.arms.length) o.fish = ["Jar what's dry", jar];
      if (o.act) return;
    }
    if (moss && (near(moss.x, moss.z, 26) || goods.some(q => near(q.x, q.z, 7))))
      o.act = Object.assign(["Shop at Mossy's", () => COUNTER.open(shop())], { on: moss });
    if (near(...at(SHOP), 30) && jars().length) {
      const v = jars().reduce((a, k) => a + G.jars[k].n * price(k), 0);
      o.fish = [innerWidth < 700 ? "Sell jars, " + v : "Sell the jars, " + v + " shells", sell];
    }
    if (near(...at(LOUNGE), 17)) {
      if (jars().length) o.act = ["Sit down with something", () => H.show("garden")];
      else if (!o.act) o.act = ["Sit down", () => A.strike(m, "sit")];
    }
  };

  // ---- the page in the bag: what is in jars, what to have it with, every strain there is
  const page = p => {
    const G = mine(),
      el = H.el,
      stars = q => "★".repeat(Math.round(q)),
      ok = !X && !AWAY.on && !H.g.aboard && !INDOORS.inside && !SWIM.on && !WYRM.up;
    if (!G.met)
      return p.append(
        el(
          "p",
          "dim",
          "Nothing here yet. There's an island out to the east with a lava lamp on it as high as a lighthouse. Ask for Mossy.",
        ),
      );
    p.append(
      el(
        "p",
        "dim",
        "Green fingers, level " + level() + "." + (today() ? " Mossy pays double for " + nm(today()) + " today." : ""),
      ),
      el("h3", "", "In jars"),
    );
    if (!jars().length) p.append(el("p", "dim", "None. Plant it, water it, snip it, hang it, and then there will be."));
    const grid = (...L) => el("div", "grid", ...L);
    p.append(
      grid(
        ...jars().map(k => {
          const q = el(
              "div",
              "it",
              pic("i_jar", k),
              el("b", "", nm(k)),
              el("span", "", G.jars[k].n + (G.jars[k].n > 1 ? " jars, " : " jar, ") + stars(G.jars[k].q)),
              el("span", "", MORE.BUFFS[STRAINS[k][4]][0] + ". " + price(k) + " shells each"),
            ),
            b = el("button", "", "Sit down");
          b.disabled = !ok;
          b.onclick = () => {
            H.shut();
            light(k);
          };
          q.append(el("div", "acts", b));
          return q;
        }),
      ),
      el("h3", "", "What to have it with"),
      grid(
        ...Object.keys(PIECES).map(k => {
          if (!G.own[k])
            return el(
              "div",
              "it no",
              H.face(k),
              el("b", "", "Not yet"),
              el("span", "", PIECES[k][5] + " shells, at Mossy's"),
            );
          const b = el(
            "button",
            "it" + (G.use === k ? " on" : ""),
            H.face(k),
            el("b", "", PIECES[k][0]),
            PIECES[k][4],
            el("span", "", G.use === k ? "This one" : ""),
          );
          b.onclick = () => {
            G.use = k;
            SOUND.ui("on");
            H.keep();
            H.show("garden");
          };
          return b;
        }),
      ),
      el("h3", "", "Strains"),
      H.found(K.filter(k => G.know[k]).length, K.length, "yours"),
      grid(
        ...K.map(k => {
          const w = STRAINS[k][7];
          if (G.know[k])
            return el(
              "div",
              "it",
              pic(SHAPES[STRAINS[k][1]][1], k),
              el("b", "", nm(k)),
              STRAINS[k][8],
              el(
                "span",
                "",
                STRAINS[k][2] + " min. " + (G.best[k] ? "Your best: " + stars(G.best[k]) : "Not grown yet"),
              ),
            );
          const known = w.cross && w.cross.map(c => (G.know[c] ? nm(c) : "something"));
          return el(
            "div",
            "it no",
            pic(SHAPES[STRAINS[k][1]][1], k, true),
            el("b", "", "Not yet"),
            el(
              "span",
              "",
              w.cross
                ? H.cap(known[0]) + " beside " + known[1]
                : w.isle && !MORE.mine().been[w.isle]
                  ? "Mossy wants to hear about " + H.isleNames([w.isle]) + " first"
                  : w.lv && level() < w.lv
                    ? "Green fingers, level " + w.lv
                    : w.buy + " shells, at Mossy's",
            ),
          );
        }),
      ),
    );
  };
  const PICS = new Map();
  const pic = (n, k, dark) => {
    const key = n + k,
      im = H.el("img", dark ? "dark" : "");
    im.alt = "";
    if (dark) im.style.filter = "brightness(0) opacity(.25)";
    let u = PICS.get(key);
    if (!u) PICS.set(key, (u = H.portrait({ name: n, pal: paint(n, k), key: n + ":" + k }, 110)));
    im.src = u;
    return im;
  };

  // ---- a moment
  let slow = 0;
  const tick = (dt, moved) => {
    T += dt;
    isle = H.isles.L.find(i => i.id === "high");
    if (!isle) return;
    const m = A.st.me,
      G = mine();
    if ((slow -= dt) < 0) {
      slow = 0.5;
      if (!H.visiting()) {
        grow();
        if (TOGETHER.role === "host") {
          const t = JSON.stringify(said());
          if (t !== told) ((told = t), GUESTS.cropped());
        }
      }
    }
    can = Math.max(0, can - dt);
    // (what falls, and what drifts)
    for (const d of drops) {
      d.t += dt;
      d.v -= 40 * dt;
      d.y += d.v * dt;
      d.x += (d.vx || 0) * dt;
      d.z += (d.vz || 0) * dt;
    }
    drops = drops.filter(d => d.t < 1);
    for (const q of puffs) {
      q.t += dt;
      if (q.t < 0) continue;
      const e = Math.exp(-dt * (q.ring ? 0.5 : 1.4));
      q.vx *= e;
      q.vz *= e;
      q.x += q.vx * dt + Math.sin(T * 0.9 + q.y) * dt * 0.8;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.r += dt * (q.ring ? 0.8 : 1.3);
    }
    puffs = puffs.filter(q => q.t < q.l);
    if (puffs.length > 260) puffs.splice(0, puffs.length - 260);
    if (work && ((work.t -= dt) < 0 || moved)) {
      if (m.act === work.act) m.stop = true;
      work = null;
    }
    // sitting there
    if (theirs && (theirs.t += dt) > 9) {
      for (const s of theirs.ring) s0(s);
      theirs = null;
    }
    if (X && X.fire) round(dt, moved);
    else if (X) {
      X.t += dt;
      if (moved && X.t > 0.6) rise();
      else if (AWAY.on || H.g.aboard || BUGS.on) X = null;
      else {
        if (X.in && (X.in += dt) > 1) taken();
        // the camera comes round to where faces are, and then it is one's own again
        if (X.t < 2.6) {
          const e = Math.min(1, dt * 2.4);
          A.st.yaw += A.turn(m.yaw + 0.3 - A.st.yaw) * e;
          A.st.pitch += (0.2 - A.st.pitch) * e;
          A.st.zoom += ((innerWidth < innerHeight ? 1.35 : 1.1) - A.st.zoom) * e;
        }
        for (const b of X.who) {
          if (b === moss) continue;
          // (on either side of me, so that the front is open for whoever looks)
          const n = X.who.indexOf(b),
            a = m.yaw + (n % 2 ? -1 : 1) * (1.05 + Math.floor(n / 2) * 0.8),
            x = X.x + Math.sin(a) * 9.5,
            z = X.z + Math.cos(a) * 9.5,
            l = Math.hypot(x - b.x, z - b.z);
          b.path = b.then = null;
          b.hold = 4;
          if (l > 2 && X.t < 7 && b.act !== "sit") A.go(b, x - b.x, z - b.z, false, dt);
          else {
            b.want = Math.atan2(X.x - b.x, X.z - b.z);
            if (b.act !== "sit" && !b.act) A.strike(b, "sit");
          }
        }
        if (m.act !== "sit" && X.t > 1.5) A.strike(m, "sit");
      }
    }
    // what it does to one
    if (mood) {
      if (mood.to === 1 && Date.now() > mood.until) mood.to = 0;
      if (!X && mood.to < 1 && mood.to > 0 && !mood.until) mood.to = 0;
      mood.up += clamp(mood.to - mood.up, -dt * 0.12, dt * 0.25);
      if (mood.to === 0 && mood.up <= 0.001) mood = null;
    }
    const see = mood && STRAINS[mood.k][5];
    if (mood && (see === "float" || see === "tide") && !AWAY.on) {
      if (m.up > 0) {
        if (!hop) m.uv *= 1 + 0.45 * mood.up;
        m.uv += 42 * dt * mood.up;
      }
      hop = m.up > 0;
    }
    if (mood && see === "couch" && A.st.haste === 1) A.st.haste = 1 - 0.25 * mood.up;
    // (those who had some as well think aloud)
    if ((lines -= dt) < 0) {
      lines = rnd(5, 11);
      const L = A.st.herd.filter(b => b.giggly > T && b.act !== "sleep" && Math.hypot(b.x - m.x, b.z - m.z) < 40);
      if (L.length && !BUGS.on && !AWAY.on) H.say(L[Math.floor(Math.random() * L.length)], H.fresh(GIGGLES.say));
    }
    // a ring that closes
    if (cut) {
      cut.t += dt * PACE;
      const [x, z] = place(cut.i);
      if (!here() || !near(x, z, 12)) cut = null;
      else if (cut.t > 1.45) {
        cut.t = 0;
        cut.n++;
        if (cut.n > 2) reap();
      }
    }
    // Mossy
    if (!moss) {
      const [x, z] = spot(7, 13);
      moss = A.being("mossy", x, z, 15.5);
      moss.y = A.high(x, z);
      moss.yaw = moss.want = SHOP[2];
      moss.live = {};
    }
    if (H.g.isle !== isle || AWAY.on) return;
    A.settle(moss, dt);
    A.go(moss, 0, 0, false, dt);
    const l = Math.hypot(m.x - moss.x, m.z - moss.z);
    moss.want = l < 44 ? Math.atan2(m.x - moss.x, m.z - moss.z) : SHOP[2] + Math.sin(T * 0.13) * 0.6;
    moss.yaw += A.turn(moss.want - moss.yaw) * Math.min(1, dt * 1.4);
    if (moss.act && moss.actK >= 1 && Math.random() < dt * 0.5) moss.stop = true;
    if (!goods.length && here()) restock();
    if (l < 30 && here() && !moss.hi) {
      moss.hi = 1;
      restock();
      if (!G.met) {
        G.met = 1;
        say(
          "Heyyy. Mossy. You found it! Four beds are yours, there's seeds in them pockets. Grown-ups' garden, this. Take your time. Take some of mine.",
        );
        H.log("Met Mossy, on High Tide, who gave you four beds and no hurry at all.");
        H.keep();
      } else say(dried().length ? "Yours are dry. Heard them rustle." : H.fresh(SAYS));
    } else if (l > 90) moss.hi = 0;
  };

  // the can, in his right hand, its spout down
  const canOf = (m, s) => {
    const V = A.b3,
      w = s.mons.find(q => q.who === m.id),
      f = [Math.sin(m.yaw), Math.cos(m.yaw)],
      h = w ? H.hands(w, 1) : [m.x + f[0] * 4, m.y + 7, m.z + f[1] * 4],
      a = 0.55 + 0.12 * Math.sin(T * 4.4),
      c = Math.cos(a),
      q = Math.sin(a);
    return H.thing("can", "i_can", V.mm(V.trs([h[0] + f[0] * 1.6, h[1] - 3.2, h[2] + f[1] * 1.6], m.yaw, 0.72), [1, 0, 0, 0, 0, c, q, 0, 0, -q, c, 0, 0, 0, 0, 1])); // prettier-ignore
  };
  // ---- all of it into the picture
  const scene = (s, out) => {
    if (!isle) return;
    const m = A.st.me,
      V = A.b3,
      eye = s.cam.eye,
      d = Math.hypot(eye[0] - isle.x, eye[2] - isle.z),
      night = H.dark(),
      G = plot();
    for (const q of drops)
      out.dot([q.x, Math.max(q.y, H.isles.SEA), q.z], q.s, q.c, 1 - q.t, { s: q.k || 0, r: q.t * 6 + q.x });
    for (const q of puffs) {
      if (q.t < 0) continue;
      const k = q.t / q.l;
      if (q.ring) out.dot([q.x, q.y, q.z], q.r * 1.5, q.c, 0.55 * (1 - k), { s: 6 });
      else out.dot([q.x, q.y, q.z], q.r, q.c, 0.9 * Math.min(1, k * 8) * (1 - k), { s: 0 });
    }
    if (X && X.fire) passed(s, out);
    else if (X) {
      const P = PIECES[X.piece],
        f = [Math.sin(m.yaw), Math.cos(m.yaw)],
        y = m.y;
      if (P[1] === "stand")
        s.mons.push(
          H.thing(
            "piece",
            X.piece,
            V.trs([m.x + f[0] * 5.4, A.high(m.x, m.z), m.z + f[1] * 5.4], m.yaw + Math.PI, [P[2], P[2], P[2]]),
          ),
        );
      else {
        const up = X.in ? Math.min(1, X.in * 4) : 0;
        s.mons.push(
          H.thing(
            "piece",
            X.piece,
            V.trs(
              [
                m.x + f[0] * (3.6 - up * 0.5) + f[1] * 0.9 * (1 - up),
                y + m.size * (0.42 + 0.2 * up),
                m.z + f[1] * (3.6 - up * 0.5) - f[0] * 0.9 * (1 - up),
              ],
              m.yaw,
              [P[2], P[2], P[2]],
            ),
          ),
        );
      }
      if (X.in && P[3]) {
        const p = [m.x + f[0] * 5.2, y + m.size * (P[1] === "stand" ? 0.3 : 0.6), m.z + f[1] * 5.2];
        out.dot(p, 0.8 + X.in, [1, 0.55, 0.2], 0.8, { s: 0, add: 1 });
        out.lamp(p, 14 + X.in * 8, [1.5, 0.75, 0.3], X.in);
      }
    }
    sight(s, out);
    if (AWAY.on || SWIM.under || INDOORS.inside || d > A.afar(1500)) return;
    // the tower, which is seen from anywhere
    {
      const [x, z] = at(TOWER),
        y = ground(x, z) - 0.4;
      put(s, "tower", "g_tower", [x, y, z], 0, 1.25);
      const hue = [
        [1, 0.45, 0.35],
        [0.9, 0.4, 0.85],
      ];
      for (let i = 0; i < 6; i++) {
        const u = 0.5 + 0.5 * Math.sin(T * (0.14 + i * 0.021) + i * 1.9),
          r = (3.4 - Math.abs(u - 0.5) * 1.6) * (0.75 + (i % 3) * 0.22),
          k = 1 + 0.35 * Math.cos(T * (0.14 + i * 0.021) + i * 1.9),
          p = [x + Math.sin(i * 2.4 + T * 0.1) * 2.4, y + 19 + u * 21, z + Math.cos(i * 2.4 + T * 0.1) * 2.4];
        s.mons.push(H.thing("blob" + i, "g_blob", V.trs([p[0], p[1], p[2]], 0, [r, r * k, r])));
        if (night) out.dot([p[0], p[1] + r, p[2]], r * 2.6, hue[i % 2], 0.4, { s: 0, add: 1 });
      }
      if (night) out.lamp([x, y + 20, z], 70, [1.6, 0.7, 0.6], 1.1);
    }
    if (d > A.afar(800)) return;
    const g = p => ground(...at(p));
    put(s, "shop", "g_shop", [...at(SHOP).slice(0, 1), g(SHOP) - 0.2, at(SHOP)[1]], SHOP[2], 1.3);
    put(s, "shed", "g_shed", [at(SHED)[0], g(SHED) - 0.2, at(SHED)[1]], 0, 1.35);
    const [lx, lz] = at(LOUNGE),
      ly = g(LOUNGE);
    put(s, "rug", "w_leafrug", [lx, ly + 0.1, lz], 0.4, 1.5);
    put(s, "neon", "w_neonleaf", [lx - 10, ground(lx - 10, lz - 8), lz - 9], 0.6, 1.05);
    put(s, "lava", "w_lavalamp", [lx + 11, ground(lx + 11, lz - 7), lz - 7], 0, 0.95);
    for (const [i, a] of [-2.3, -0.4, 1.3].entries())
      put(
        s,
        "bean" + i,
        "w_beanleaf",
        [lx + Math.sin(a) * 12.5, ground(lx + Math.sin(a) * 12.5, lz + Math.cos(a) * 12.5), lz + Math.cos(a) * 12.5],
        a + Math.PI,
        0.95,
      );
    if (moss) s.mons.push(A.bodyOf(moss));
    if (night) {
      out.lamp([lx - 8, ly + 10, lz - 6], 34, [0.7, 1.5, 0.8], 1.0);
      const [a, b] = spot(0, 14);
      out.lamp([a, g(SHOP) + 14, b], 34, [1.5, 1.05, 0.5], 1.1);
    }
    // the garden's own
    if (G.own.g_compost) {
      put(s, "heap", "g_compost", [at(HEAP)[0], g(HEAP) - 0.1, at(HEAP)[1]], 0.3, 1.1);
      const k = (T * 0.2) % 1;
      out.dot([at(HEAP)[0], g(HEAP) + 8 + k * 6, at(HEAP)[1]], 1.4 + k * 2, [1, 1, 1], 0.2 * (1 - k), { s: 0 });
    }
    if (G.own.g_ladybirds)
      put(
        s,
        "lady",
        "g_ladybirds",
        [...at(GREEN_AT.LADY).slice(0, 1), ground(...at(GREEN_AT.LADY)), at(GREEN_AT.LADY)[1]],
        -0.3,
        1.0,
      );
    if (G.own.g_sprinkler) {
      const [x, z] = at([GREEN_AT.BED[0] + 21.9, GREEN_AT.BED[1] + 15]),
        y = ground(x, z);
      put(s, "sprink", "g_sprinkler", [x, y, z], 0, 0.8);
      for (let i = 0; i < 34; i++) {
        const u = (T * 0.9 + i / 34) % 1,
          a = T * 2.2 + (i % 2) * Math.PI - u * 0.9,
          l = u * 27;
        out.dot(
          [x + Math.cos(a) * l, y + 4 + Math.sin(u * Math.PI) * 6 - u * 3, z + Math.sin(a) * l],
          0.32,
          [0.7, 0.9, 1],
          0.8 * (1 - u * 0.5),
          { s: 0 },
        );
      }
    }
    if (G.own.g_house) {
      put(s, "house", "g_house", [at(HOUSE)[0], g(HOUSE) - 0.2, at(HOUSE)[1]], 0, [1.5, 1.4, 1.5]);
      if (G.own.g_lamp)
        for (const u of [-9.2, 9.2]) {
          const [x, z] = at([HOUSE[0] + u, HOUSE[1] - 1]);
          put(s, "lamp" + u, "g_lamp", [x, ground(x, z), z], 0, [1.5, 1, 1]);
          out.lamp([x, ground(x, z) + 15, z], 26, [1.4, 0.9, 1.3], night ? 1.2 : 0.35);
        }
    }
    // the beds, and what is in them
    const nx = G.beds.findIndex(q => q === null);
    G.beds.forEach((b, i) => {
      if (glass(i) && !G.own.g_house) return;
      const [x, z] = place(i),
        y = ground(x, z);
      if (b === null) {
        if (i === nx) put(s, "sign", "g_sign", [x, y, z], 0, 0.95);
        return;
      }
      put(s, "bed" + i, "g_bed", [x, y - 0.1, z], i * 1.7, glass(i) ? 0.92 : 1.05);
      if (!b) return;
      const S = STRAINS[b.k],
        P = SHAPES[S[1]],
        dry = b.w <= 0 && b.g < 1,
        g = b.g,
        n = g < 0.14 ? "p_sprout" : g < 0.36 ? "p_young" : g < 0.7 ? P[0] : P[1],
        k =
          P[2] *
          (g < 0.14
            ? 0.9 + g * 6
            : g < 0.36
              ? 0.75 + (g - 0.14) * 3
              : g < 0.7
                ? 0.5 + (g - 0.36) * 1.3
                : 0.86 + (g - 0.7) * 0.5) *
          (g < 0.14 && P[0] === "p_oddbud" ? 1 : 1),
        wide = b.top && g > 0.36 ? 1.16 : 1,
        // it leans from whoever walks by, and hangs its head when it is thirsty
        near1 = Math.hypot(m.x - x, m.z - z),
        push = near1 < 6 ? (6 - near1) * 0.06 : 0,
        a = Math.atan2(x - m.x, z - m.z),
        sway = 0.035 * Math.sin(T * 1.3 + i * 1.7) + (dry ? 0.16 : 0);
      const t = put(s, "plant" + i, n, [x, y + 1.3, z], i * 2.1, [k * wide, k * (dry ? 0.88 : 1), k * wide], b.k),
        M = V.trs([x, y + 1.3, z], i * 2.1, [k * wide, k * (dry ? 0.88 : 1), k * wide]);
      // (sheared: the higher, the further)
      M[4] += (sway + Math.sin(a) * push) * k;
      M[6] += (sway * 0.6 + Math.cos(a) * push) * k;
      t.M = M;
      if (d < 200) {
        const hi = y + 1.3 + A.kindOf(n).hi * k;
        if (g >= 1)
          for (let j = 0; j < 3; j++) {
            const u = (T * 0.5 + j / 3 + i * 0.37) % 1;
            out.dot(
              [x + Math.sin(j * 2.4 + i) * 3, y + 4 + ((j * 3.7 + i) % 9), z + Math.cos(j * 2.4 + i) * 3],
              0.95 * Math.sin(u * Math.PI),
              rgb(S[6][4]),
              0.95,
              { s: 2, add: 0.7 },
            );
          }
        else if (dry)
          out.dot([x, hi + 2.4 + Math.abs(Math.sin(T * 3 + i)) * 0.9, z], 1.0, [0.35, 0.72, 1], 1, { s: 0 });
        if (b.bug) {
          const q = T * 0.7 + i;
          s.mons.push(
            H.thing(
              "pest" + i,
              b.bug,
              V.trs(
                [x + Math.sin(q * 0.3) * 1.6, hi - 1.5, z + Math.cos(q * 0.3) * 1.6],
                q * 0.3 + 1.57,
                [0.34, 0.34, 0.34],
              ),
              null,
              null,
              [T * 3, 0.5],
            ),
          );
        }
      }
      if (night && (S[5] === "stars" || S[5] === "hue" || S[5] === "tide" || S[5] === "eyes") && g > 0.7)
        out.dot([x, y + 9, z], 7, rgb(S[6][0]), 0.22, { s: 0, add: 1 });
    });
    if (cut) {
      const [x, z] = place(cut.i),
        y = ground(x, z) + 1.9,
        r = Math.max(0.4, 9 - cut.t * 7),
        ok = Math.abs(cut.t - 1) < 0.24;
      out.dot([x, y, z], r * 1.1, ok ? [0.5, 1, 0.5] : [1, 1, 1], 0.95, { s: 6, lie: 1 });
      out.dot([x, y, z], 2.4, [1, 0.9, 0.4], 0.8, { s: 6, lie: 1 });
      s.mons.push(
        H.thing(
          "snips",
          "i_snips",
          V.trs([x + Math.sin(m.yaw + 2.6) * 3, y + 3, z + Math.cos(m.yaw + 2.6) * 3], m.yaw, [0.8, 0.8, 0.8]),
        ),
      );
    }
    if (can) s.mons.push(canOf(m, s));
    // on the lines, and in one's arms
    const hangs = (who, k, p, yaw, z) => put(s, who, "i_bunch", p, yaw, z, k);
    const [sx, sz] = at(SHED),
      sy = g(SHED) - 0.2;
    G.hung.forEach((q, i) => {
      const x = sx - 11 + (i % 3) * 11,
        z = sz + (Math.floor(i / 3) - 1) * 4.86,
        done = (Date.now() - q.t) * fast > DRY * 1000;
      hangs("hung" + i, q.k, [x, sy + 16.0, z], i * 1.3, 1.02);
      if (done && Math.sin(T * 2 + i) > 0.7) out.dot([x, sy + 9, z + 1.4], 1.1, [1, 1, 0.8], 0.9, { s: 2, add: 0.6 });
    });
    (G.arms || []).forEach((q, i) => {
      const f = [Math.sin(m.yaw), Math.cos(m.yaw)],
        o = (i - (G.arms.length - 1) / 2) * 1.7;
      s.mons.push(
        Object.assign(
          H.thing(
            "arms" + i,
            "i_bunch",
            V.trs(
              [m.x + f[0] * 3 + f[1] * o, m.y + m.size * 0.62, m.z + f[1] * 3 - f[0] * o],
              m.yaw + i,
              [0.8, 0.8, 0.8],
            ),
          ),
          { pal: paint("i_bunch", q.k), palKey: "i_bunch:" + q.k },
        ),
      );
    });
    // what is out on the crates
    if (here())
      goods.forEach((q, i) => {
        const y = ground(q.x, q.z),
          k = size(q),
          up = q.id[0] === "h" ? 1.2 : q.id === "h_shades" ? 3 : 0,
          [high, turn, more] = COUNTER.lift(q);
        put(s, "crate" + i, "i_crate", [q.x, y - 0.1, q.z], q.yaw, 0.9);
        const t = H.thing(
          "ware" + i,
          q.id,
          V.trs([q.x, y + 3.1 + up + high, q.z], q.yaw + turn, [k * more, k * more, k * more]),
        );
        if (q.strain) ((t.pal = paint(q.id, q.strain)), (t.palKey = q.id + ":" + q.strain));
        s.mons.push(t);
      });
  };
  // what one sees, having had some. A whole picture is only ever turned in its colours (a filter), widened a little and strewn with lights: no more than that, and hardly at all for whoever has asked for less moving about
  const sight = (s, out) => {
    const k = mood && !BUGS.on && !CARDTABLE.on ? mood.up : 0,
      see = k ? STRAINS[mood.k][5] : "",
      m = A.st.me;
    let f = "";
    if (k > 0.02) {
      s.cam.fov *= 1 + (0.05 * Math.sin(T * 0.7) + 0.05) * k * calm;
      const wave = Math.sin(T * 0.5);
      if (see === "hue" || see === "tide")
        f =
          "hue-rotate(" +
          Math.round((see === "tide" ? (calm < 1 ? 20 : (T * 14) % 360) : 45 * wave * calm) * k) +
          "deg) saturate(" +
          (1 + 0.4 * k).toFixed(2) +
          ")";
      else if (see === "gold" || see === "warm")
        f = "sepia(" + (0.22 * k).toFixed(2) + ") saturate(" + (1 + 0.35 * k).toFixed(2) + ")";
      else if (see === "deep")
        f =
          "hue-rotate(" + Math.round((28 + 10 * wave * calm) * k) + "deg) contrast(" + (1 + 0.08 * k).toFixed(2) + ")";
      else if (see === "cold")
        f = "saturate(" + (1 - 0.25 * k).toFixed(2) + ") brightness(" + (1 + 0.06 * k).toFixed(2) + ")";
      else f = "saturate(" + (1 + 0.28 * k).toFixed(2) + ")";
      const c = STRAINS[mood.k][6],
        n = Math.round(k * (see === "tide" ? 40 : 26));
      for (let i = 0; i < n; i++) {
        const u = (T * (0.05 + (i % 5) * 0.013) + i * 0.618) % 1,
          a = i * 2.39996 + T * 0.05 * ((i % 3) - 1),
          l = 7 + ((i * 37) % 38),
          p = [m.x + Math.cos(a) * l, m.y + (see === "cold" ? 26 * (1 - u) : 1 + u * 22), m.z + Math.sin(a) * l],
          v = Math.sin(u * Math.PI);
        if (see === "eyes" && i % 4 === 0) {
          out.dot(p, 1.5 * v, [1, 1, 1], 0.95 * v, { s: 0 });
          out.dot([p[0], p[1], p[2] + 0.1], 0.6 * v, [0.9, 0.7, 0.2], v, { s: 0 });
        } else
          out.dot(p, (see === "cold" ? 0.5 : 0.75) * v, rgb(c[i % 2 ? 0 : 1]), 0.8 * v * k, {
            s: see === "sparks" ? 0 : see === "giggle" ? 5 : 2,
            r: T + i,
            add: see === "cold" ? 0 : 0.7,
          });
      }
    }
    if (f !== tint) {
      tint = f;
      A.cv.style.filter = f;
    }
  };
  // names over what is by one, and prices
  const tags = () => {
    if (!isle || !here() || BUGS.on) {
      for (const p of plates) p.el.remove();
      if (face) (face.el.remove(), (face = null));
      return (plates = []);
    }
    const G = plot(),
      m = A.st.me,
      out = [];
    if (goods.length && plates.length !== goods.length && near(...at(SHOP), 60)) {
      for (const p of plates) p.el.remove();
      plates = goods.map(q => {
        const el = H.el("div", "tag price");
        document.getElementById("says").append(el);
        return { q, el, b: { x: q.x, y: ground(q.x, q.z) + 10.5, z: q.z, up: 0 }, far: 60, i: 1 };
      });
    }
    for (const p of plates) {
      const t = String(p.q.buy);
      if (p.t !== t) p.el.textContent = p.t = t;
      out.push(p);
    }
    // the plant one stands by says how it is
    let i = -1,
      d = 9;
    G.beds.forEach((b, j) => {
      if (!b || (glass(j) && !G.own.g_house)) return;
      const [x, z] = place(j),
        l = Math.hypot(m.x - x, m.z - z);
      if (l < d) ((d = l), (i = j));
    });
    if (i < 0 || cut || X) {
      if (face) (face.el.remove(), (face = null));
    } else {
      const b = G.beds[i],
        [x, z] = place(i),
        w = wants(b);
      if (!face) {
        const el = H.el("div", "tag grows");
        document.getElementById("says").append(el);
        face = { el, b: { x, y: 0, z, up: 0 }, far: 60, i: 1 };
      }
      Object.assign(face.b, { x, z, y: ground(x, z) + 5 + 13 * Math.min(1, b.g + 0.25) });
      const left = Math.max(1, Math.ceil(((1 - b.g) * STRAINS[b.k][2]) / speed(i))),
        t =
          nm(b.k) +
          (b.g >= 1 ? ", ready" : w === "bug" ? ", being eaten" : w === "dry" ? ", thirsty" : ", " + left + " min");
      if (face.t !== t) face.el.textContent = face.t = t;
      out.push(face);
    }
    return out;
  };
  return {
    STRAINS,
    PIECES,
    GEAR,
    BEDS,
    SHOP,
    SHED,
    HOUSE,
    TOWER,
    LOUNGE,
    HEAP,
    start: h => {
      H = h;
      A = h.api;
      seen = null;
      moss = null;
      goods = [];
    },
    tick,
    scene,
    offer,
    tags,
    page,
    light,
    mine,
    rise,
    trip,
    // (for looking at it, and for the brisk)
    set fast(v) {
      fast = v;
    },
    get on() {
      return !!X;
    },
    get state() {
      return { X, mood, cut, goods, moss, puffs: puffs.length };
    },
    level,
    price,
    today,
    buy,
    eye,
    canOf,
    circle,
    smoked,
    learn: xp,
    said,
    heard,
    asked,
    left: () => (sum = null),
    painted: (n, k) => ({ pal: paint(n, k), palKey: n + ":" + k }),
  };
})();
