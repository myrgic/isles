// A character out of parts: a head, hair, ears, clothes and so on, chosen one by one, on a body whose sizes are set by hand. `build` turns such a choice into a model as shape.js takes it, so friends, saves and agents need nothing new. Every part is written in measures of the body it goes on (h: a head, from chin to crown; b: how high the chin is; u: how broad things are), never in fixed numbers, so that any part goes with any size. A new part is a line in PARTS and its shapes in `build`. By Cog; its parts made anew by wingnut.
const FORMS = (() => {
  // ---- the sizes: what a slider sets, from where to where, and what it is to begin with
  const SIZES = {
    heads: ["Heads high", 1.8, 7, 3.5, "Fewer is a bigger head"],
    legs: ["Leg length", 0.75, 1.25, 1],
    arms: ["Arm length", 0.75, 1.25, 1],
    shoulders: ["Shoulders", 0.7, 1.45, 1],
    chest: ["Chest", 0.7, 1.45, 1],
    waist: ["Waist", 0.65, 1.6, 1],
    belly: ["Belly", 0, 1, 0],
    hips: ["Hips", 0.7, 1.45, 1],
    limbs: ["Arms and legs, how thick", 0.65, 1.6, 1],
    neck: ["Neck", 0.4, 1.7, 1],
    hands: ["Hands", 0.7, 1.7, 1],
    feet: ["Feet", 0.7, 1.7, 1],
    wide: ["Head, how wide", 0.82, 1.2, 1],
    muzzle: ["Muzzle, how long", 0.6, 1.6, 1],
    eyes: ["Eyes, how large", 0.6, 1.6, 1],
    apart: ["Eyes, how far apart", 0.75, 1.3, 1],
    low: ["Eyes, how high", -1, 1, 0],
    hair: ["Hair, how full", 0.85, 1.35, 1],
    ears: ["Ears, how large", 0.6, 1.7, 1],
    tail: ["Tail, how large", 0.6, 1.7, 1],
  };
  // ---- the parts: by kind, what each is called. (The names on the left are in saves: none may go)
  const PARTS = {
    face: { soft: "Soft", round: "Round", sharp: "Pointed chin", square: "Square jaw", long: "Long" },
    muzzle: {
      none: "A nose",
      cat: "Cat",
      dog: "Dog or wolf",
      fox: "Fox",
      bear: "Bear",
      bunny: "Rabbit",
      beak: "Beak",
      raven: "Heavy beak",
      hook: "Hooked beak",
      dagger: "Long beak",
      toucan: "Toucan",
      pelican: "Pelican",
      pig: "Pig",
      dragon: "Dragon",
      mouse: "Mouse",
      cow: "Cow",
      deer: "Deer or horse",
      koala: "Koala",
      monkey: "Monkey",
      otter: "Otter",
      frog: "Frog",
      duck: "Duck",
      owl: "Owl",
      shark: "Shark",
      trunk: "Elephant",
    },
    coat: {
      plain: "All one colour",
      pale: "Pale in front",
      mask: "Mask",
      socks: "Socks",
      stripes: "Stripes",
      patches: "Panda",
      bandit: "Bandit",
      spots: "Spots",
    },
    eyes: {
      bright: "Bright",
      anime: "Shining",
      cool: "Cool",
      narrow: "Narrow",
      sleepy: "Sleepy",
      saucer: "Huge",
      dot: "Dots",
      cat: "Slit",
      star: "Stars",
      heart: "Hearts",
      swirl: "Swirls",
      robot: "Lamps",
      happy: "Laughing",
    },
    pair: { same: "Both the same", odd: "Two colours", wink: "One shut" },
    brows: {
      none: "None",
      soft: "Soft",
      thick: "Thick",
      angry: "Cross",
      worried: "Worried",
      raised: "One raised",
    },
    mouth: {
      smile: "Smile",
      smirk: "Smirk",
      flat: "Flat",
      cat: "Cat",
      frown: "Frown",
      grin: "Grin",
      open: "Laughing",
      fang: "One fang",
      fangs: "Two fangs",
      tongue: "Tongue out",
      oh: "Oh",
      none: "None",
    },
    beard: {
      none: "None",
      moustache: "Moustache",
      goatee: "Goatee",
      full: "Full beard",
      long: "Long beard",
      tufts: "Cheek fluff",
      ruff: "Fluffy chest",
    },
    marks: {
      none: "None",
      tears: "Lines under the eyes",
      blush: "Blush",
      freckles: "Freckles",
      whiskers: "Whiskers",
      scar: "Scar",
      stripes: "War paint",
      star: "Star",
      heart: "Heart",
      bolt: "Bolt",
      plaster: "Plaster",
    },
    fringe: {
      swept: "Swept",
      parted: "Parted",
      shaggy: "Shaggy",
      straight: "Straight",
      curtain: "Curtains",
      side: "Over one eye",
      spiky: "Spikes",
      wisps: "Wisps",
      none: "Off the face",
    },
    back: {
      short: "Short",
      shaggy: "Shaggy",
      layered: "Layered",
      bob: "Bob",
      long: "Long",
      wavy: "Long and wavy",
      tail: "Ponytail",
      bunches: "Bunches",
      buns: "Two buns",
      bun: "One bun",
      spiky: "Spikes",
      curls: "Curls",
      mohawk: "Mohawk",
      mane: "Mane",
      crest: "Crest",
      comb: "Cock's comb",
      nape: "Long plumes",
      none: "None",
    },
    braid: { none: "None", left: "Over the left shoulder", right: "Over the right shoulder", both: "Both sides" },
    ears: {
      plain: "Plain",
      elf: "Long and pointed",
      cat: "Cat",
      fox: "Fox",
      bunny: "Rabbit",
      bear: "Bear",
      mouse: "Mouse",
      dog: "Hanging",
      fin: "Fins",
      leaf: "Out to the sides",
      fluff: "Fluffy",
      flap: "Elephant",
      pony: "Horse",
      none: "None",
    },
    horns: {
      none: "None",
      tall: "Tall",
      small: "Small",
      curled: "Curled",
      antlers: "Antlers",
      unicorn: "One in the middle",
      feelers: "Feelers",
    },
    top: {
      tee: "T-shirt",
      tank: "No sleeves",
      high: "High neck, no sleeves",
      long: "Long sleeves",
      hoodie: "Hoodie",
      shirt: "Shirt",
      sweater: "Sweater",
      sailor: "Sailor",
      wrap: "Wrap",
      armour: "Armour",
      none: "Nothing",
    },
    print: {
      none: "None",
      star: "Star",
      heart: "Heart",
      bolt: "Bolt",
      skull: "Skull",
      paw: "Paw",
      moon: "Moon",
      leaf: "Leaf",
      smile: "Smile",
      tri: "Triangle",
    },
    pattern: { plain: "Plain", stripes: "Stripes", half: "Two halves", hem: "Bands", dip: "Dipped" },
    jacket: {
      none: "None",
      open: "Open",
      slid: "Off the shoulders",
      coat: "Long coat",
      vest: "Waistcoat",
      puffer: "Padded",
      cape: "Cape",
    },
    legs: {
      trousers: "Trousers",
      shorts: "Shorts",
      wide: "Wide shorts",
      baggy: "Baggy",
      skirt: "Skirt",
      gown: "Long skirt",
      leggings: "Leggings",
      overalls: "Dungarees",
      none: "Nothing",
    },
    shoes: {
      trainers: "Trainers",
      chunky: "Chunky",
      boots: "Boots",
      tall: "Tall boots",
      sandals: "Sandals",
      bare: "Barefoot",
      paws: "Paws",
      hooves: "Hooves",
      webbed: "Webbed",
    },
    gloves: {
      none: "None",
      gloves: "Gloves",
      mitts: "Mittens",
      half: "Fingerless",
      paws: "Paws",
      claws: "Claws",
      hooves: "Hooves",
      wings: "Wings",
      flippers: "Flippers",
    },
    hat: {
      none: "None",
      cap: "Cap",
      beanie: "Woolly hat",
      witch: "Witch's hat",
      straw: "Straw hat",
      topper: "Top hat",
      beret: "Beret",
      crown: "Crown",
      halo: "Halo",
      bow: "Bow",
      flowers: "Flowers",
      phones: "Headphones",
      goggles: "Goggles",
      hood: "Hood",
    },
    glasses: { none: "None", square: "Glasses", round: "Round glasses", shades: "Sunglasses", patch: "Eye patch", visor: "Visor" }, // prettier-ignore
    neck: { none: "None", scarf: "Scarf", choker: "Choker", tie: "Tie", bow: "Bow tie", bell: "Bell", chain: "Chain", bandana: "Neckerchief" }, // prettier-ignore
    tail: {
      none: "None",
      cat: "Cat",
      devil: "Pointed",
      fox: "Fox",
      wolf: "Wolf",
      bunny: "Rabbit",
      lizard: "Lizard",
      dragon: "Dragon",
      squirrel: "Squirrel",
      ringed: "Ringed",
      lion: "Lion",
      horse: "Horse",
      curl: "Pig",
      deer: "Deer",
      bird: "Bird",
      beaver: "Beaver",
      shark: "Shark",
    },
    wings: { none: "None", bat: "Bat", bird: "Feathers", fairy: "Fairy" },
    back2: { none: "None", pack: "Rucksack", sword: "Sword", guitar: "Guitar", shell: "Shell" },
    glow: { none: "Nothing", trim: "The trim", eyes: "The eyes", hair: "The hair", all: "All of these" },
  };
  const PARTED = {
    face: "Face",
    muzzle: "Nose or muzzle",
    coat: "Skin or fur",
    eyes: "Eyes",
    pair: "The other eye",
    brows: "Eyebrows",
    mouth: "Mouth",
    beard: "Beard",
    marks: "On the face",
    fringe: "Hair in front",
    back: "Hair behind",
    braid: "Braid",
    ears: "Ears",
    horns: "Horns",
    top: "Top",
    print: "On the chest",
    pattern: "Pattern",
    jacket: "Over it",
    legs: "Legs",
    shoes: "Shoes",
    gloves: "Hands",
    hat: "On the head",
    glasses: "Before the eyes",
    neck: "Round the neck",
    tail: "Tail",
    wings: "Wings",
    back2: "On the back",
    glow: "What shines",
  };
  const COLOURS = {
    skin: ["Skin or fur", "#ffe0cc"],
    fur: ["Pale or marked fur", "#fff4e8"],
    hair: ["Hair", "#8f5fe0"],
    tips: ["Hair underneath", "#6b3fb8"],
    eye: ["Eyes", "#8a5fd8"],
    eye2: ["The other eye", "#4cc8d8"],
    horn: ["Horns, claws, beak", "#f4e8ec"],
    top: ["Top", "#5c6cc8"],
    trim: ["Trim", "#ffd864"],
    jacket: ["Over it", "#f0607c"],
    legs: ["Legs", "#4a4870"],
    shoes: ["Shoes", "#f4f0fa"],
    soles: ["Soles", "#e05c78"],
    hat: ["On the head", "#f0607c"],
    metal: ["Buttons and metal", "#ffd05c"],
  };
  const WALKS = { stroll: "Easy", bounce: "Springy", slouch: "Slouching", strut: "Strutting", stomp: "Stomping" };

  // parts out of packs (pieces.js): the name of one is its pack's id, a colon and its own. MORE has their shapes, and PARTS their names, beside ours
  const MORE = { face: {}, fringe: {}, horns: {} },
    theirs = v => typeof v === "string" && /^[a-z][a-z0-9-]{1,23}:[a-z0-9][a-z0-9_-]{0,15}$/.test(v),
    add = (k, id, name, shape) => ((MORE[k][id] = shape), (PARTS[k][id] = name)),
    drop = (k, id) => (delete MORE[k][id], delete PARTS[k][id]),
    here = (k, v) => (theirs(v) ? has(MORE[k], v) : has(PARTS[k], v));
  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k),
    held = (v, a, b, or) => (typeof v === "number" && v >= a && v <= b ? Math.round(v * 100) / 100 : or);
  // a choice as it is kept: what is unknown goes, what is missing is as it is to begin with. A part out of a pack that isn't here keeps its name
  const clean = q => {
    const o = q && typeof q === "object" ? q : {},
      of = k => (o[k] && typeof o[k] === "object" ? o[k] : {}),
      size = {},
      part = {},
      colour = {};
    for (const k in SIZES) size[k] = held(has(of("size"), k) ? o.size[k] : NaN, SIZES[k][1], SIZES[k][2], SIZES[k][3]);
    for (const k in PARTS)
      part[k] =
        has(of("part"), k) && (has(PARTS[k], o.part[k]) || (has(MORE, k) && theirs(o.part[k])))
          ? o.part[k]
          : Object.keys(PARTS[k])[0];
    // (from before there was so much of it: one list held what is before the eyes and what is round the neck, the trim always shone, and a top without sleeves had its triangle)
    if (has(of("part"), "extra")) {
      const e = o.part.extra;
      if (e === "glasses") part.glasses = "square";
      if (e === "scarf" || e === "choker") part.neck = e;
      if (!has(o.part, "glow")) part.glow = "trim";
      if (!has(o.part, "print") && ["high", "tank"].includes(part.top)) part.print = "tri";
    }
    for (const k in COLOURS)
      colour[k] =
        has(of("colour"), k) && typeof o.colour[k] === "string" && /^#[0-9a-f]{6}$/i.test(o.colour[k])
          ? o.colour[k].toLowerCase()
          : COLOURS[k][1];
    return { size, part, colour, walk: has(WALKS, o.walk) ? o.walk : "stroll" };
  };

  // ---- the face, in strokes: x outward, y up, 1 is half an eye
  const EYES = {
    bright: [
      ["oval", [0, 0, 0.82, 1.14], "ink"],
      ["oval", [0, -0.04, 0.68, 1.0], "white"],
      ["oval", [-0.02, -0.08, 0.58, 0.9], "eye"],
      ["oval", [-0.02, 0.04, 0.3, 0.52], "ink"],
      ["glint", [0.22, 0.46, 0.24, 0.28], "white"],
      ["glint", [-0.24, -0.5, 0.14, 0.14], "white"],
      ["line", [0.28, -0.9, 0.6, -0.42, 1.12, 0.2, 1.24, 0.8, 1.02, 1.2, 0.48], "ink"],
    ],
    anime: [
      ["oval", [0, 0, 0.86, 1.3], "ink"],
      ["oval", [0.01, -0.05, 0.72, 1.14], "eye"],
      ["oval", [0.01, -0.62, 0.5, 0.5], "white"],
      ["oval", [0.01, -0.5, 0.54, 0.5], "eye"],
      ["oval", [0.01, 0.12, 0.28, 0.48], "ink"],
      ["glint", [0.3, 0.56, 0.28, 0.34], "white"],
      ["glint", [-0.32, -0.5, 0.16, 0.18], "white"],
      ["line", [0.28, -0.98, 0.66, -0.5, 1.2, 0.14, 1.4, 0.8, 1.2, 1.26, 0.66], "ink"],
      ["line", [0.16, 1.02, 0.98, 1.5, 1.14], "ink"],
    ],
    cool: [
      ["shape", [-0.95, 0.22, -0.3, 0.5, 0.5, 0.55, 1, 0.34, 0.8, -0.35, 0.2, -0.66, -0.55, -0.5], "white"],
      ["oval", [0, -0.02, 0.46, 0.6], "eye"],
      ["oval", [0, 0.06, 0.24, 0.36], "ink"],
      ["glint", [0.18, 0.24, 0.16, 0.17], "white"],
      ["line", [0.3, -1.05, 0.2, -0.5, 0.58, 0.3, 0.7, 0.95, 0.52, 1.45, 0.78], "ink"],
      ["line", [0.14, -0.5, 1.28, 0.2, 1.42, 0.95, 1.2], "tips"],
    ],
    narrow: [
      ["shape", [-0.95, 0.02, -0.3, 0.32, 0.6, 0.36, 1.1, 0.3, 0.75, -0.25, 0.1, -0.44, -0.6, -0.32], "white"],
      ["oval", [0.04, 0, 0.36, 0.4], "eye"],
      ["oval", [0.04, 0.02, 0.17, 0.26], "ink"],
      ["glint", [0.18, 0.14, 0.12, 0.12], "white"],
      ["line", [0.26, -1.1, 0, -0.5, 0.38, 0.35, 0.5, 1, 0.42, 1.6, 0.72], "ink"],
      ["line", [0.13, -0.5, 1, 0.3, 1.16, 1.05, 1.02], "tips"],
    ],
    sleepy: [
      ["oval", [0, -0.24, 0.94, 0.66], "ink"],
      ["oval", [0, -0.3, 0.72, 0.48], "eye"],
      ["oval", [0, -0.24, 0.36, 0.4], "ink"],
      ["glint", [0.24, -0.08, 0.17, 0.15], "white"],
      ["line", [0.32, -1.1, -0.06, -0.55, 0.24, 0.05, 0.32, 0.66, 0.16, 1.22, -0.32], "ink"],
    ],
    saucer: [
      ["oval", [0, 0, 1.15, 1.3], "ink"],
      ["oval", [0, 0, 0.98, 1.12], "white"],
      ["oval", [0, 0, 0.62, 0.74], "eye"],
      ["oval", [0, 0, 0.34, 0.44], "ink"],
      ["glint", [0.22, 0.34, 0.2, 0.22], "white"],
    ],
    dot: [
      ["oval", [0, 0, 0.56, 0.74], "ink"],
      ["glint", [0.17, 0.26, 0.19, 0.22], "white"],
    ],
    cat: [
      ["oval", [0, 0, 0.98, 1.02], "ink"],
      ["oval", [0, -0.02, 0.82, 0.86], "eye"],
      ["oval", [0, 0, 0.17, 0.74], "ink"],
      ["glint", [0.32, 0.34, 0.2, 0.2], "white"],
      ["line", [0.24, -0.95, 0.42, -0.4, 0.98, 0.3, 1.04, 0.95, 0.68, 1.4, 0.98], "ink"],
    ],
    star: [
      ["oval", [0, 0, 0.98, 1.16], "ink"],
      ["oval", [0, 0, 0.84, 1.02], "eye"],
      ["shape", [0, 0.72, 0.2, 0.22, 0.68, 0.2, 0.3, -0.12, 0.44, -0.6, 0, -0.32, -0.44, -0.6, -0.3, -0.12, -0.68, 0.2, -0.2, 0.22], "white"], // prettier-ignore
      ["line", [0.24, -0.98, 0.6, -0.45, 1.12, 0.25, 1.2, 0.95, 0.78], "ink"],
    ],
    heart: [
      ["shape", [0, -1.05, -0.62, -0.42, -1.02, 0.2, -0.88, 0.74, -0.42, 0.9, 0, 0.5, 0.42, 0.9, 0.88, 0.74, 1.02, 0.2, 0.62, -0.42], "eye"], // prettier-ignore
      ["glint", [0.42, 0.42, 0.2, 0.2], "white"],
    ],
    swirl: [
      ["oval", [0, 0, 1.0, 1.06], "white"],
      ["line", [0.2, 0.05, 0, 0.26, 0.2, 0.05, 0.4, -0.32, 0.2, -0.34, -0.24, 0.02, -0.5, 0.52, -0.24, 0.62, 0.32, 0.2, 0.78, -0.42, 0.72, -0.86, 0.2, -0.84, -0.4, -0.4, -0.92, 0.3, -1.0, 0.9, -0.5], "eye"], // prettier-ignore
    ],
    robot: [
      ["shape", [-0.9, 0.7, 0.9, 0.7, 0.9, -0.7, -0.9, -0.7], "ink"],
      ["shape", [-0.64, 0.46, 0.64, 0.46, 0.64, -0.46, -0.64, -0.46], "eye"],
      ["glint", [0.3, 0.2, 0.16, 0.12], "white"],
    ],
    happy: [["line", [0.32, -0.95, -0.28, -0.55, 0.3, 0, 0.52, 0.55, 0.3, 0.95, -0.28], "ink"]],
  };
  const SHUT = [
    ["line", [0.3, -0.95, 0.12, -0.5, -0.28, 0, -0.42, 0.5, -0.28, 0.95, 0.12], "ink"],
    ["line", [0.14, 0.95, 0.12, 1.3, -0.08], "ink"],
  ];
  const BROWS = {
    soft: [0.17, -0.7, 1.72, 0, 1.98, 0.85, 1.7],
    thick: [0.36, -0.8, 1.7, 0, 1.98, 0.95, 1.7],
    angry: [0.26, -0.85, 1.28, 0.1, 1.72, 1.05, 2.0],
    worried: [0.2, -0.8, 2.02, 0, 1.86, 0.85, 1.46],
    raised: [0.24, -0.75, 1.62, 0.05, 1.84, 0.95, 1.56],
  };
  // the mouths: half as wide as w, drawn with a line as thick as d
  const MOUTHS = {
    smile: (w, d) => [
      ["line", [d, -w, w * 0.3, -w * 0.6, -w * 0.02, 0, -w * 0.14, w * 0.6, -w * 0.02, w, w * 0.3], "ink"],
    ],
    smirk: (w, d) => [["line", [d, -w * 0.8, -w * 0.05, -w * 0.1, -w * 0.12, w * 0.5, w * 0.06, w, w * 0.42], "ink"]],
    flat: (w, d) => [["line", [d, -w * 0.8, 0, w * 0.8, 0], "ink"]],
    cat: (w, d) => [
      ["line", [d, -w, w * 0.25, -w * 0.75, -w * 0.12, -w * 0.4, -w * 0.18, 0, w * 0.12], "ink"],
      ["line", [d, 0, w * 0.12, w * 0.4, -w * 0.18, w * 0.75, -w * 0.12, w, w * 0.25], "ink"],
    ],
    frown: (w, d) => [
      ["line", [d, -w * 0.85, -w * 0.25, -w * 0.4, 0, 0, w * 0.1, w * 0.4, 0, w * 0.85, -w * 0.25], "ink"],
    ],
    grin: (w, d) => [
      ["shape", [-w * 1.2, w * 0.4, 0, w * 0.18, w * 1.2, w * 0.4, w * 0.85, -w * 0.32, 0, -w * 0.52, -w * 0.85, -w * 0.32], "white"], // prettier-ignore
      ["line", [d, -w * 1.25, w * 0.42, 0, w * 0.18, w * 1.25, w * 0.42, w * 0.85, -w * 0.34, 0, -w * 0.54, -w * 0.85, -w * 0.34, -w * 1.25, w * 0.42], "ink"], // prettier-ignore
      ["line", [d * 0.6, -w, -w * 0.02, 0, -w * 0.16, w, -w * 0.02], "ink"],
    ],
    open: (w, d) => [
      ["shape", [-w * 1.05, w * 0.42, 0, w * 0.24, w * 1.05, w * 0.42, w * 0.78, -w * 0.5, 0, -w * 0.95, -w * 0.78, -w * 0.5], "ink"], // prettier-ignore
      ["oval", [0, -w * 0.5, w * 0.5, w * 0.32], "tongue"],
      ["line", [d * 0.9, -w * 0.72, w * 0.25, 0, w * 0.1, w * 0.72, w * 0.25], "white"],
    ],
    fang: (w, d) => [
      ["line", [d, -w, w * 0.3, -w * 0.6, -w * 0.02, 0, -w * 0.14, w * 0.6, -w * 0.02, w, w * 0.3], "ink"],
      ["shape", [w * 0.28, -w * 0.1, w * 0.72, 0, w * 0.52, -w * 0.52], "white"],
    ],
    fangs: (w, d) => [
      ["line", [d, -w, w * 0.12, -w * 0.5, 0, 0, w * 0.02, w * 0.5, 0, w, w * 0.12], "ink"],
      ["shape", [w * 0.36, 0, w * 0.76, w * 0.04, w * 0.58, -w * 0.5], "white"],
      ["shape", [-w * 0.36, 0, -w * 0.76, w * 0.04, -w * 0.58, -w * 0.5], "white"],
    ],
    tongue: (w, d) => [
      ["oval", [w * 0.22, -w * 0.4, w * 0.3, w * 0.44], "tongue"],
      ["line", [d, -w, w * 0.3, -w * 0.6, -w * 0.02, 0, -w * 0.14, w * 0.6, -w * 0.02, w, w * 0.3], "ink"],
    ],
    oh: (w, d) => [
      ["oval", [0, -w * 0.08, w * 0.42, w * 0.52], "ink"],
      ["oval", [0, -w * 0.26, w * 0.24, w * 0.22], "tongue"],
    ],
  };
  // ---- what is on a chest or a cheek, about its middle and 1 to every side
  const SIGNS = {
    star: c => [["shape", [0, 1, 0.26, 0.32, 0.96, 0.3, 0.42, -0.14, 0.6, -0.84, 0, -0.44, -0.6, -0.84, -0.42, -0.14, -0.96, 0.3, -0.26, 0.32], c]], // prettier-ignore
    heart: c => [["shape", [0, -0.95, -0.6, -0.36, -0.98, 0.18, -0.84, 0.68, -0.42, 0.82, 0, 0.44, 0.42, 0.82, 0.84, 0.68, 0.98, 0.18, 0.6, -0.36], c]], // prettier-ignore
    bolt: c => [["shape", [0.3, 1, -0.55, -0.08, -0.06, -0.08, -0.32, -1, 0.56, 0.18, 0.06, 0.18], c]],
    skull: (c, d) => [
      ["oval", [0, 0.2, 0.84, 0.74], c],
      ["shape", [-0.46, -0.3, 0.46, -0.3, 0.4, -0.88, -0.4, -0.88], c],
      ["oval", [0.34, 0.12, 0.22, 0.26], d],
      ["oval", [-0.34, 0.12, 0.22, 0.26], d],
      ["line", [0.12, 0, -0.5, 0, -0.9], d],
    ],
    paw: c => [
      ["oval", [0, -0.34, 0.56, 0.46], c],
      ["oval", [0.68, 0.22, 0.22, 0.3], c],
      ["oval", [-0.68, 0.22, 0.22, 0.3], c],
      ["oval", [0.26, 0.62, 0.22, 0.32], c],
      ["oval", [-0.26, 0.62, 0.22, 0.32], c],
    ],
    moon: (c, d) => [
      ["oval", [0, 0, 0.92, 0.92], c],
      ["oval", [0.4, 0.22, 0.76, 0.76], d],
    ],
    leaf: (c, d) => [
      ["shape", [0, 1, 0.52, 0.42, 0.56, -0.24, 0, -0.78, -0.56, -0.24, -0.52, 0.42], c],
      ["line", [0.13, 0, 0.6, 0, -1.05], d],
    ],
    smile: (c, d) => [
      ["oval", [0, 0, 0.94, 0.94], c],
      ["oval", [0.32, 0.26, 0.12, 0.22], d],
      ["oval", [-0.32, 0.26, 0.12, 0.22], d],
      ["line", [0.14, -0.5, -0.16, -0.25, -0.42, 0, -0.48, 0.25, -0.42, 0.5, -0.16], d],
    ],
    tri: c => [["line", [0.2, -0.8, 0.6, 0.8, 0.6, 0, -0.75, -0.8, 0.6, 0.8, 0.6], c]],
  };

  // ---- the model
  // from the ground to the crown, without hair: less for a big head, because shape.js makes what is large out of more triangles, and there is a most
  const TALL = heads => 25 * Math.min(1, Math.sqrt(heads / 4.8));
  const build = raw => {
    const { size: S, part: P, colour, walk } = clean(raw),
      X = {}, // (what is out of a pack; the first of ours stands in for what isn't here)
      T = TALL(S.heads),
      h = T / S.heads,
      b = T - h, // how high the chin is
      u = 0.5 * h + 0.17 * b, // how broad things are: with the head, and a little with the height
      r1 = v => Math.round(v * 100) / 100,
      neck = 0.045 * b * S.neck + 0.02 * h,
      yS = b - neck - 0.05 * b, // the shoulders,
      yH = Math.min(0.54 * b * S.legs, yS - 0.24 * b), // the hips,
      yW = yH + (yS - yH) * 0.46, // the waist
      yC = yH + (yS - yH) * 0.74, // and the chest
      wS = 0.335 * u * S.shoulders,
      wC = 0.315 * u * S.chest,
      wW = 0.238 * u * S.waist,
      wH = 0.298 * u * S.hips,
      L = 0.103 * u * S.limbs, // an arm
      G = 0.15 * u * S.limbs, // a thigh
      xL = Math.max(0.155 * u * S.hips, G * 1.03), // where a leg is
      animal = P.muzzle !== "none",
      socks = ["socks", "patches", "bandit"].includes(P.coat),
      sock = P.coat === "bandit" ? "mark" : "fur",
      pelt = P.coat === "patches" ? "fur" : animal || P.coat !== "plain" ? "skin" : "hair", // (what ears and a tail are of)
      inner = animal || P.coat !== "plain" ? "fur" : "skin";
    for (const k in MORE)
      if (theirs(P[k])) {
        X[k] = MORE[k][P[k]];
        P[k] = (X[k] && X[k].like) || Object.keys(PARTS[k])[0];
      }
    // ---- shapes, in few letters
    const limb = (c, path, more) => ({
        shape: "limb",
        c,
        // (two points in one place make no limb: at the ends of the sizes they can come together, and the later one goes)
        path: path
          .map(p => p.map((v, i) => (i > 2 ? Math.max(0.03, r1(v)) : r1(v))))
          .reduce((o, p) => {
            const q = o.at(-1);
            if (!q || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.06) o.push(p);
            return o;
          }, []),
        ...more,
      }),
      ball = (c, at, r, more) => ({
        shape: "ball",
        c,
        at: at.map(r1),
        r: r.map ? r.map(v => Math.max(0.05, r1(v))) : Math.max(0.05, r1(r)),
        ...more,
      }),
      ring = (c, at, r, thick, more) => ({
        shape: "ring",
        c,
        at: at.map(r1),
        r: r.map(v => Math.max(0.2, r1(v))),
        thick: thick.map(v => Math.max(0.05, r1(v))),
        ...more,
      }),
      // rings [y, half width, half depth, how far its pleats are open]
      cloth = (c, rings, more = {}) => ({
        shape: "cloth",
        c,
        rings: rings.map(q => q.map((v, i) => (i === 0 ? r1(v) : i < 3 ? Math.max(0.1, r1(v)) : v))),
        ...more,
        ...(more.mid ? { mid: more.mid.map(r1) } : null),
        thick: Math.max(0.07, r1(more.thick || 0.022 * u)),
      }),
      lock = (c, path, mid, wide, thick, more) => ({
        shape: "lock",
        c,
        path: path.map(p => p.map(r1)),
        mid: mid.map(r1),
        wide: Math.max(0.06, r1(wide)),
        thick: Math.max(0.04, r1(thick)),
        ...more,
      }),
      spike = (c, a, m, e, r) => ({
        shape: "spike",
        c,
        path: [a, m, e].map(p => p.map(r1)),
        r: Math.max(0.05, r1(r)),
      }),
      both = s => ({ ...s, both: true }),
      parts = [],
      marks = [];

    // ---- the trunk. How wide and how deep somebody is at a height, `more` further out: clothes go by the same
    const TR = [
        [yH - 0.13 * u, wH * 0.72, wH * 0.66, 0],
        [yH + 0.03 * u, wH, wH * 0.82, -0.015 * u],
        [yH + (yW - yH) * 0.55, wH * 0.42 + wW * 0.58, wW * 0.86 + 0.1 * u * S.belly, 0.05 * u * S.belly],
        [yW, wW, wW * 0.8 + 0.07 * u * S.belly, 0.045 * u * S.belly],
        [yC, wC, wC * 0.72, 0.012 * u],
        [yS - 0.02 * u, wC * 0.88 + wS * 0.1, wC * 0.6, 0],
        [yS + 0.075 * u, wC * 0.5, wC * 0.42, -0.01 * u],
      ],
      width = y => {
        let i = 0;
        while (i < TR.length - 2 && y > TR[i + 1][0]) i++;
        const [p, q] = [TR[i], TR[i + 1]],
          t = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0])));
        return [1, 2, 3].map(k => p[k] + (q[k] - p[k]) * t);
      },
      trunk = (c, from, to, out = 0, more) =>
        limb(
          c,
          TR.slice(from, to).map(([y, x, d, z]) => [0, y, z, x + out, d + out]),
          more,
        ),
      // a ring of cloth at a height, so far off the body
      hoop = (y, out, open) => {
        const [x, d] = width(y);
        return [y, x + out, d + out, ...(open === undefined ? [] : [open])];
      },
      zAt = y => width(y)[1] + width(y)[2], // how far the front is
      FURRY = P.coat === "pale" || P.coat === "mask",
      furOn = (y0, y1, w) => (FURRY || animal && !["socks", "patches", "spots"].includes(P.coat) ? [{ c: "fur", front: 0, in: r1(w), above: r1(y0), below: r1(y1) }] : []), // prettier-ignore
      bands = (c, y0, y1, n, w = 0.5) => Array.from({ length: n }, (_, i) => ({ c, above: r1(y0 + ((y1 - y0) * (i + 0.5 - w / 2)) / n), below: r1(y0 + ((y1 - y0) * (i + 0.5 + w / 2)) / n) })), // prettier-ignore
      coat = (y0, y1, w) =>
        P.coat === "stripes"
          ? [...furOn(y0, y1, w), ...bands("streak", y0, y1, 3, 0.3).map(q => ({ ...q, out: r1(w * 0.8) }))]
          : P.coat === "plain" && !animal
            ? []
            : furOn(y0, y1, w);
    const patterned = (y0, y1) =>
      P.pattern === "stripes"
        ? bands("trim", y0, y1, 4)
        : P.pattern === "half"
          ? [{ c: "trim", out: 0, above: r1(y0), below: r1(y1) }]
          : P.pattern === "dip"
            ? [{ c: "trim", below: r1(y0 + (y1 - y0) * 0.34) }]
            : P.pattern === "hem"
              ? [
                  { c: "trim", above: r1(y1 - (y1 - y0) * 0.36), below: r1(y1 - (y1 - y0) * 0.24) },
                  { c: "trim", above: r1(y1 - (y1 - y0) * 0.2), below: r1(y1 - (y1 - y0) * 0.14) },
                ]
              : [];
    const ofTop = (y0, y1) => {
      const L = patterned(y0, y1);
      // (two halves: what is on its left)
      return P.pattern === "half" ? [] : L;
    };
    const body = [],
      bare = P.top === "none",
      dress = P.legs === "gown",
      low = yH - 0.02 * u, // where a top ends
      sleeves = { tee: 0.36, sailor: 0.36, long: 0.96, hoodie: 0.96, shirt: 0.95, sweater: 0.98, wrap: 0.8, armour: 0.4 }[P.top] || 0, // prettier-ignore
      over = ["open", "coat", "puffer", "slid"].includes(P.jacket);
    body.push(
      trunk(bare ? "skin" : "top", 0, bare ? 7 : 6, bare ? 0 : 0.012 * u, {
        ...(bare ? { paint: coat(yH - 0.2 * u, yS + 0.1 * u, wW * 0.72) } : ofTop(low, yS).length ? { paint: ofTop(low, yS) } : null), // prettier-ignore
      }),
    );
    if (P.pattern === "half" && !bare)
      body.push(
        cloth("trim", [hoop(yS - 0.03 * u, 0.02 * u), hoop(yC, 0.026 * u), hoop(yW, 0.026 * u), hoop(low, 0.026 * u)], {
          arc: [0, 180],
        }),
      );
    // the shoulders, and the neck out of them
    if (!bare)
      body.push(
        limb(P.top === "tank" ? "skin" : "top", [
          [0, yS - 0.04 * u, 0, wC * 0.86 + wS * 0.1, wC * 0.58],
          [0, yS + 0.05 * u, -0.005 * u, wC * 0.6, wC * 0.46],
          [0, yS + 0.1 * u, -0.01 * u, 0.13 * u, 0.13 * u],
        ]),
      );
    const wN = 0.098 * u * (0.7 + 0.3 * S.neck) * (0.75 + 0.25 * S.limbs);
    body.push(
      limb(
        "skin",
        [
          [0, yS - 0.02 * u, -0.01 * u, wN * 1.35],
          [0, b - neck * 0.5, 0, wN],
          [0, b + 0.12 * h, 0.01 * h, wN],
        ],
        animal || FURRY ? { paint: [{ c: "fur", front: 0.02, in: r1(wN * 0.8) }] } : {},
      ),
    );
    // ---- the tops
    const neckline = (c, y, r, t, tilt = -10) =>
      ring(c, [0, y, 0.015 * u], [r, r * 0.92], [t, t], { turn: [tilt, 0, 0] });
    if (P.top === "tee" || P.top === "long") {
      body.push(neckline("trim", yS + 0.075 * u, 0.15 * u, 0.024 * u));
      if (P.legs !== "gown" && P.legs !== "overalls") body.push(cloth("top", [hoop(yW + 0.02 * u, 0.022 * u), hoop(yH + 0.1 * u, 0.055 * u), hoop(low - 0.03 * u, 0.068 * u)], P.pattern === "dip" ? { paint: [{ c: "trim", below: r1(yS) }] } : {})); // prettier-ignore
    }
    if (P.top === "tank") {
      body.push(
        both(
          limb("top", [
            [wC * 0.5, yS + 0.02 * u, -wC * 0.5, 0.045 * u, 0.03 * u],
            [wC * 0.56, yS + 0.065 * u, 0, 0.045 * u, 0.03 * u],
            [wC * 0.5, yS - 0.06 * u, wC * 0.62, 0.05 * u, 0.03 * u],
            [wC * 0.42, yS - 0.16 * u, wC * 0.72, 0.05 * u, 0.02 * u],
          ]),
        ),
      );
      body.push(cloth("top", [hoop(yW, 0.018 * u), hoop(yH + 0.06 * u, 0.04 * u)]));
    }
    if (P.top === "high") {
      body.push(
        limb(
          "top",
          [
            [0, yS + 0.04 * u, -0.005 * u, 0.165 * u],
            [0, yS + 0.1 * u, 0, wN * 1.22],
            [0, b - 0.0 * h, 0, wN * 1.16],
          ],
          { flat: true, paint: [{ c: "trim", above: r1(b - 0.04 * h), below: r1(b - 0.015 * h) }] },
        ),
      );
    }
    if (P.top === "shirt") {
      body.push(
        both(
          limb("top", [
            [0.02 * u, yS + 0.1 * u, 0.13 * u, 0.02 * u, 0.03 * u],
            [0.09 * u, yS + 0.05 * u, 0.17 * u, 0.055 * u, 0.02 * u],
            [0.13 * u, yS - 0.03 * u, 0.2 * u, 0.008 * u, 0.01 * u],
          ]),
        ),
        neckline("top", yS + 0.1 * u, 0.125 * u, 0.034 * u),
        ...[0.05, 0.3, 0.55, 0.8].map(t => {
          const y = yS - 0.05 * u - (yS - low) * t;
          return ball("metal", [0, y, zAt(y) + 0.03 * u], [0.02 * u, 0.02 * u, 0.014 * u]);
        }),
        cloth("top", [hoop(yW, 0.024 * u), hoop(yH + 0.08 * u, 0.055 * u), hoop(low - 0.05 * u, 0.068 * u)]),
      );
    }
    if (P.top === "sweater") {
      body.push(
        cloth("top", [hoop(yS - 0.08 * u, 0.03 * u), hoop(yC, 0.05 * u), hoop(yW, 0.075 * u), hoop(yH + 0.1 * u, 0.075 * u)], patterned(low, yS).length && P.pattern !== "half" ? { paint: patterned(yH + 0.1 * u, yS) } : {}), // prettier-ignore
        cloth("trim", [hoop(yH + 0.12 * u, 0.06 * u), hoop(yH + 0.02 * u, 0.045 * u)], { pleats: 26, deep: 0.05 }),
        neckline("trim", yS + 0.1 * u, 0.13 * u, 0.045 * u),
      );
    }
    if (P.top === "hoodie") {
      body.push(
        cloth("top", [hoop(yS - 0.06 * u, 0.03 * u), hoop(yC, 0.05 * u), hoop(yW, 0.075 * u), hoop(yH + 0.12 * u, 0.07 * u)], patterned(low, yS).length && P.pattern !== "half" ? { paint: patterned(yH + 0.1 * u, yS) } : {}), // prettier-ignore
        cloth("trim", [hoop(yH + 0.13 * u, 0.055 * u), hoop(yH + 0.04 * u, 0.045 * u)]),
        // its pocket, and the two strings
        limb("top", [
          [0, yH + 0.17 * u, zAt(yH + 0.17 * u) + 0.06 * u, 0.17 * u, 0.02 * u],
          [0, yW + 0.0 * u, zAt(yW) + 0.075 * u, 0.12 * u, 0.02 * u],
        ]),
        both(
          limb("trim", [
            [0.06 * u, yS + 0.04 * u, 0.16 * u, 0.014 * u],
            [0.075 * u, yS - 0.06 * u, zAt(yS - 0.06 * u) + 0.05 * u, 0.014 * u],
            [0.075 * u, yC + 0.02 * u, zAt(yC) + 0.07 * u, 0.02 * u],
          ]),
        ),
      );
      // the hood lies down behind (or is up: P.hat)
      if (P.hat !== "hood")
        body.push(
          ring("top", [0, yS + 0.1 * u, -0.03 * u], [0.19 * u, 0.17 * u], [0.06 * u, 0.055 * u], { turn: [-12, 0, 0] }),
          limb("top", [
            [0, yS + 0.13 * u, -0.17 * u, 0.2 * u, 0.06 * u],
            [0, yS + 0.02 * u, -0.27 * u, 0.2 * u, 0.09 * u],
            [0, yS - 0.13 * u, -0.27 * u, 0.09 * u, 0.05 * u],
          ]),
        );
    }
    if (P.top === "sailor") {
      const e = yS - 0.17 * u;
      body.push(
        cloth(
          "cream",
          [
            [yS + 0.1 * u, 0.14 * u, 0.13 * u],
            [yS + 0.04 * u, wC * 0.8, wC * 0.62],
            [yS - 0.06 * u, wS * 1.12, wC * 0.86],
            [e, wS * 1.22, wC * 0.94],
          ],
          { arc: [26, 334], paint: [{ c: "trim", above: r1(e + 0.03 * u), below: r1(e + 0.055 * u) }] },
        ),
        both(
          limb("cream", [
            [0.11 * u, yS + 0.07 * u, 0.13 * u, 0.05 * u, 0.02 * u],
            [0.15 * u, yS - 0.05 * u, wC * 0.76 + 0.02 * u, 0.09 * u, 0.02 * u],
            [0.1 * u, yS - 0.17 * u, wC * 0.8 + 0.03 * u, 0.06 * u, 0.02 * u],
            [0.02 * u, yC - 0.03 * u, wC * 0.76 + 0.03 * u, 0.012 * u, 0.012 * u],
          ]),
        ),
        // its bow
        both(
          limb("trim", [
            [0, yC - 0.02 * u, wC * 0.76 + 0.05 * u, 0.03 * u, 0.03 * u],
            [0.1 * u, yC + 0.02 * u, wC * 0.76 + 0.05 * u, 0.075 * u, 0.035 * u],
            [0.19 * u, yC + 0.01 * u, wC * 0.7 + 0.03 * u, 0.05 * u, 0.02 * u],
          ]),
        ),
        both(
          limb("trim", [
            [0.02 * u, yC - 0.04 * u, wC * 0.76 + 0.05 * u, 0.03 * u, 0.02 * u],
            [0.07 * u, yC - 0.17 * u, wC * 0.74 + 0.05 * u, 0.045 * u, 0.018 * u],
            [0.09 * u, yC - 0.27 * u, wC * 0.7 + 0.04 * u, 0.008 * u, 0.01 * u],
          ]),
        ),
        ball("trim", [0, yC - 0.02 * u, wC * 0.76 + 0.07 * u], [0.04 * u, 0.045 * u, 0.03 * u]),
      );
    }
    if (P.top === "wrap") {
      // two sides laid over each other, a broad sash
      for (const [q, z] of [
        [-1, 0.012],
        [1, 0.03],
      ])
        body.push(
          limb("trim", [
            [q * 0.12 * u, yS + 0.1 * u, 0.05 * u, 0.045 * u, 0.03 * u],
            [q * 0.09 * u, yS, wC * 0.6 + z * u, 0.045 * u, 0.02 * u],
            [-q * 0.05 * u, yC, wC * 0.76 + z * u, 0.045 * u, 0.02 * u],
            [-q * 0.15 * u, yW + 0.08 * u, wW * 0.84 + z * u, 0.04 * u, 0.02 * u],
          ]),
        );
      body.push(
        cloth("trim", [hoop(yW + 0.08 * u, 0.028 * u), hoop(yW - 0.07 * u, 0.034 * u)]),
        cloth("top", [hoop(yW - 0.05 * u, 0.02 * u), hoop(yH, 0.06 * u), [yH - 0.2 * u, wH + 0.1 * u, wH * 0.86 + 0.1 * u]], { arc: [14, 346] }), // prettier-ignore
        both(
          limb("trim", [
            [0.02 * u, yW, -width(yW)[1] - 0.05 * u, 0.04 * u, 0.04 * u],
            [0.12 * u, yW + 0.05 * u, -width(yW)[1] - 0.1 * u, 0.08 * u, 0.04 * u],
            [0.2 * u, yW, -width(yW)[1] - 0.06 * u, 0.02 * u, 0.02 * u],
          ]),
        ),
      );
    }
    if (P.top === "armour") {
      body.push(
        cloth("metal", [hoop(yS + 0.0 * u, 0.02 * u), hoop(yC, 0.05 * u), hoop(yW + 0.03 * u, 0.03 * u)], { thick: 0.035 * u }), // prettier-ignore
        cloth("trim", [hoop(yW + 0.05 * u, 0.045 * u), hoop(yW - 0.02 * u, 0.045 * u)]),
        cloth("metal", [hoop(yW - 0.03 * u, 0.035 * u), hoop(yH - 0.04 * u, 0.07 * u)], {
          pleats: 8,
          deep: 0.05,
          thick: 0.035 * u,
        }),
        ring("metal", [0, yS + 0.09 * u, 0], [0.15 * u, 0.14 * u], [0.035 * u, 0.03 * u]),
      );
    }
    const hangs = ["tee", "long", "shirt", "sweater", "hoodie", "sailor"].includes(P.top);
    if (P.legs === "none" && !bare) {
      const e = yH - (P.top === "tank" || P.top === "high" ? 0.14 : 0.2) * u,
        o = P.top === "sweater" || P.top === "hoodie" ? 0.075 : 0.05;
      body.push(
        cloth(
          "top",
          [
            hoop(yH + 0.16 * u, o * u),
            hoop(yH + 0.02 * u, (o + 0.03) * u),
            [e, wH + (o + 0.085) * u, wH * 0.84 + (o + 0.09) * u],
          ],
          { paint: [{ c: "trim", below: r1(e + 0.05 * u) }] },
        ),
      );
    }
    // ---- a sign on the chest
    const covered = ["open", "coat", "puffer"].includes(P.jacket);
    if (P.print !== "none" && !["wrap", "sailor"].includes(P.top)) {
      const k = Math.min(0.13 * u, covered ? 0.1 * u : 0.13 * u),
        on = P.jacket === "vest" ? "jacket" : bare ? "skin" : P.top === "armour" ? "metal" : "top";
      if (P.jacket !== "vest")
        marks.push({
          on: "body",
          at: [0, r1((yC + yS) / 2 - 0.07 * u)],
          draw: SIGNS[P.print]("trim", on).map(([s, v, c]) => [s, v.map(n => r1(n * k)), c]),
        });
    }
    // ---- what goes over it (further out over something thick)
    const thickly = ["sweater", "hoodie"].includes(P.top) ? 0.05 * u : 0;
    const JK = "jacket",
      lapel = (y0, y1, out) =>
        both(
          limb("trim", [
            [0.13 * u, y0 + 0.06 * u, 0.03 * u, 0.04 * u, 0.035 * u],
            [0.15 * u, y0 - 0.05 * u, zAt(y0 - 0.05 * u) * 0.92 + out, 0.055 * u, 0.02 * u],
            [0.14 * u, y1, zAt(y1) * 0.93 + out, 0.014 * u, 0.014 * u],
          ]),
        );
    if (P.jacket === "open")
      body.push(
        cloth(JK, [hoop(yS + 0.02 * u, 0.045 * u + thickly), hoop(yC, 0.075 * u + thickly), hoop(yW, 0.11 * u + thickly), hoop(yH + 0.1 * u, 0.1 * u + thickly)], { arc: [30, 330], thick: 0.035 * u, inside: "trim" }), // prettier-ignore
        cloth("trim", [hoop(yH + 0.13 * u, 0.1 * u + thickly), hoop(yH + 0.04 * u, 0.085 * u + thickly)], { arc: [28, 332], thick: 0.04 * u }), // prettier-ignore
        ring(JK, [0, yS + 0.1 * u, -0.01 * u], [0.165 * u, 0.15 * u], [0.05 * u, 0.05 * u], { turn: [-14, 0, 0] }),
      );
    if (P.jacket === "coat") {
      const e = yH * 0.36;
      body.push(
        cloth(JK, [hoop(yS + 0.02 * u, 0.045 * u + thickly), hoop(yC, 0.07 * u + thickly), hoop(yW, 0.07 * u + thickly), [yH, wH + 0.1 * u + thickly, wH * 0.82 + 0.1 * u + thickly], [e, wH + 0.24 * u, wH * 0.82 + 0.26 * u]], { arc: [26, 334], thick: 0.035 * u, inside: "trim" }), // prettier-ignore
        lapel(yS, yW + 0.05 * u, 0.09 * u),
        cloth(JK, [[yS + 0.18 * u, 0.17 * u, 0.15 * u], [yS + 0.08 * u, 0.17 * u, 0.15 * u], [yS + 0.02 * u, 0.24 * u, 0.2 * u]], { arc: [40, 320], thick: 0.035 * u }), // prettier-ignore
        both(ball("metal", [0.2 * u, yW - 0.04 * u, zAt(yW) * 0.86 + 0.1 * u], [0.026 * u, 0.026 * u, 0.02 * u])),
        both(
          ball("metal", [0.18 * u, yW + 0.1 * u, zAt(yW + 0.1 * u) * 0.88 + 0.1 * u], [0.026 * u, 0.026 * u, 0.02 * u]),
        ),
      );
    }
    if (P.jacket === "vest")
      body.push(
        cloth(JK, [hoop(yS + 0.03 * u, 0.034 * u + thickly), hoop(yC, 0.085 * u + thickly), hoop(yW, 0.075 * u + thickly), hoop(yH + 0.05 * u, 0.085 * u + thickly)], { arc: [16, 344], thick: 0.03 * u, inside: "trim" }), // prettier-ignore
        ...[0.1, 0.4, 0.7].map(t => {
          const y = yC - (yC - yH) * t;
          return ball("metal", [0.085 * u, y, zAt(y) + 0.045 * u], [0.022 * u, 0.022 * u, 0.018 * u]);
        }),
      );
    if (P.jacket === "puffer") {
      const n = 4,
        y0 = yH + 0.05 * u,
        d = (yS + 0.02 * u - y0) / n;
      for (let i = 0; i < n; i++) {
        const y = y0 + d * i;
        body.push(cloth(JK, [hoop(y, 0.055 * u + thickly), hoop(y + d * 0.5, 0.125 * u + thickly), hoop(y + d, 0.055 * u + thickly)], { arc: [22, 338], thick: 0.04 * u })); // prettier-ignore
      }
      body.push(ring(JK, [0, yS + 0.11 * u, 0], [0.18 * u, 0.165 * u], [0.065 * u, 0.075 * u], { turn: [-8, 0, 0] }));
    }
    if (P.jacket === "slid") {
      // (it sags behind the waist from one elbow to the other)
      const y = yW + 0.02 * u,
        z = wC * 0.9;
      body.push(
        limb(JK, [
          [-wS * 1.35, y + 0.08 * u, -0.05 * u, 0.06 * u, 0.12 * u],
          [-wC * 0.8, y - 0.02 * u, -z, 0.06 * u, 0.17 * u],
          [0, y - 0.07 * u, -z - 0.06 * u, 0.06 * u, 0.2 * u],
          [wC * 0.8, y - 0.02 * u, -z, 0.06 * u, 0.17 * u],
          [wS * 1.35, y + 0.08 * u, -0.05 * u, 0.06 * u, 0.12 * u],
        ]),
      );
    }
    // ---- what goes round the hips
    const thick2 = ["sweater", "hoodie"].includes(P.top) ? 0.06 * u : 0;
    const waist = c => cloth(c, [hoop(yH + 0.17 * u, 0.034 * u), hoop(yH + 0.1 * u, 0.034 * u)], { thick: 0.03 * u }),
      buckle = () =>
        ball("metal", [0, yH + 0.135 * u, zAt(yH + 0.135 * u) + 0.035 * u], [0.045 * u, 0.035 * u, 0.018 * u]);
    if (P.legs === "skirt")
      body.push(
        cloth(
          "legs",
          [
            [yH + 0.15 * u, width(yH + 0.15 * u)[0] + 0.03 * u, width(yH + 0.15 * u)[1] + 0.03 * u, 0],
            [yH, wH + 0.075 * u, wH * 0.84 + 0.08 * u, 0.6],
            [yH - 0.17 * u, wH + 0.17 * u, wH * 0.86 + 0.18 * u, 1],
            [yH - 0.34 * u, wH + 0.245 * u, wH * 0.88 + 0.26 * u, 1.2],
          ],
          { pleats: 16, deep: 0.1, paint: [{ c: "trim", below: r1(yH - 0.27 * u) }] },
        ),
        trunk("legs", 0, 2, 0.02 * u),
        waist("trim"),
      );
    else if (P.legs === "gown") {
      const e = yH * 0.1;
      body.push(
        cloth(
          "legs",
          [
            [yH + 0.17 * u, width(yH + 0.17 * u)[0] + 0.03 * u, width(yH + 0.17 * u)[1] + 0.03 * u, 0],
            [yH, wH + 0.07 * u, wH * 0.84 + 0.08 * u, 0.4],
            [(yH + e) / 2, wH + 0.2 * u, wH * 0.86 + 0.22 * u, 0.8],
            [e, wH + 0.34 * u, wH * 0.9 + 0.38 * u, 1.1],
          ],
          { pleats: 14, deep: 0.1, paint: [{ c: "trim", below: r1(e + 0.1 * u) }] },
        ),
        waist("trim"),
      );
    } else if (P.legs !== "none") {
      body.push(
        limb("legs", [
          [0, yH - 0.13 * u, 0, wH * 0.74 + 0.02 * u, wH * 0.66 + 0.02 * u],
          [0, yH + 0.03 * u, -0.012 * u, wH + 0.03 * u, wH * 0.82 + 0.03 * u],
          hangs && P.legs !== "overalls"
            ? [0, yH + 0.08 * u, 0, width(yH + 0.08 * u)[0] + 0.012 * u, width(yH + 0.08 * u)[1] + 0.012 * u]
            : [0, yH + 0.16 * u, 0, width(yH + 0.16 * u)[0] + 0.024 * u, width(yH + 0.16 * u)[1] + 0.024 * u],
        ]),
      );
      if (P.legs === "overalls")
        body.push(
          limb("legs", [
            [0, yH + 0.12 * u, zAt(yH + 0.12 * u) + 0.02 * u + thick2, wW * 0.8, 0.045 * u],
            [0, yW + 0.04 * u, zAt(yW + 0.04 * u) + 0.036 * u + thick2, wW * 0.78, 0.045 * u],
            [0, yC + 0.02 * u, zAt(yC + 0.02 * u) + 0.03 * u + thick2, wC * 0.56, 0.04 * u],
          ]),
          both(
            limb("legs", [
              [wC * 0.5, yC + 0.02 * u, zAt(yC) + 0.036 * u + thick2, 0.04 * u, 0.02 * u],
              [wC * 0.6, yS + 0.05 * u, 0.06 * u, 0.04 * u, 0.025 * u],
              [wC * 0.52, yS - 0.04 * u, -wC * 0.62, 0.04 * u, 0.02 * u],
              [wC * 0.2, yW, -width(yW)[1] - 0.03 * u, 0.04 * u, 0.02 * u],
            ]),
          ),
          both(
            ball("metal", [wC * 0.5, yC + 0.03 * u, zAt(yC) + 0.062 * u + thick2], [0.032 * u, 0.032 * u, 0.018 * u]),
          ),
          cloth("legs", [hoop(yH + 0.22 * u, 0.04 * u + thick2), hoop(yH + 0.02 * u, 0.06 * u + thick2)]),
        );
      else if (
        !["sweater", "hoodie"].includes(P.top) &&
        !["open", "puffer"].includes(P.jacket) &&
        P.legs !== "leggings"
      )
        body.push(waist("shoes"), buckle());
    }
    // ---- round the neck
    const yN = yS + 0.1 * u;
    if (P.neck === "scarf")
      body.push(
        ring("trim", [0, yN + 0.02 * u, 0.01 * u], [0.17 * u, 0.165 * u], [0.075 * u, 0.075 * u], { turn: [6, 0, 0] }),
        ring("trim", [0, yN + 0.09 * u, 0], [0.15 * u, 0.15 * u], [0.06 * u, 0.06 * u], { turn: [-6, 0, 4] }),
        limb(
          "trim",
          [
            [0.1 * u, yN, 0.2 * u, 0.07 * u, 0.03 * u],
            [0.13 * u, yC, zAt(yC) + (over ? 0.09 : 0.05) * u, 0.085 * u, 0.028 * u],
            [0.12 * u, yW - 0.05 * u, zAt(yW) + (over ? 0.12 : 0.06) * u, 0.09 * u, 0.026 * u],
          ],
          { flat: true, paint: bands("jacket", yW - 0.05 * u, yC, 2, 0.3) },
        ),
      );
    if (P.neck === "choker")
      body.push(
        ring("shoes", [0, b - neck * 0.35, 0], [wN * 1.02, wN * 1.02], [0.026 * u, 0.026 * u]),
        ball("trim", [0, b - neck * 0.35 - 0.035 * u, wN * 1.2], [0.036 * u, 0.045 * u, 0.026 * u]),
      );
    if (P.neck === "bell")
      body.push(
        ring("trim", [0, yN + 0.02 * u, 0], [wN * 1.2, wN * 1.2], [0.032 * u, 0.034 * u]),
        ball("metal", [0, yN - 0.045 * u, wN * 1.2 + 0.05 * u], 0.07 * u),
        ball("ink", [0, yN - 0.08 * u, wN * 1.2 + 0.11 * u], [0.012 * u, 0.03 * u, 0.012 * u]),
      );
    if (P.neck === "chain")
      body.push(
        limb("metal", [
          [-0.13 * u, yN, 0.06 * u, 0.018 * u],
          [-0.1 * u, yS - 0.08 * u, zAt(yS - 0.08 * u) + 0.03 * u, 0.018 * u],
          [0, yC + 0.02 * u, zAt(yC) + 0.04 * u, 0.018 * u],
          [0.1 * u, yS - 0.08 * u, zAt(yS - 0.08 * u) + 0.03 * u, 0.018 * u],
          [0.13 * u, yN, 0.06 * u, 0.018 * u],
        ]),
        ball("metal", [0, yC - 0.04 * u, zAt(yC) + 0.05 * u], [0.045 * u, 0.055 * u, 0.022 * u]),
      );
    if (P.neck === "tie")
      body.push(
        ball("trim", [0, yS + 0.03 * u, 0.19 * u], [0.05 * u, 0.045 * u, 0.035 * u]),
        limb("trim", [
          [0, yS + 0.02 * u, zAt(yS) + 0.05 * u, 0.03 * u, 0.02 * u],
          [0, yC, zAt(yC) + 0.045 * u, 0.06 * u, 0.02 * u],
          [0, yW + 0.05 * u, zAt(yW) + 0.05 * u, 0.075 * u, 0.02 * u],
          [0, yW - 0.07 * u, zAt(yW) + 0.05 * u, 0.006 * u, 0.01 * u],
        ]),
      );
    if (P.neck === "bow")
      body.push(
        both(
          limb("trim", [
            [0, yS + 0.05 * u, 0.2 * u, 0.025 * u, 0.03 * u],
            [0.1 * u, yS + 0.05 * u, 0.21 * u, 0.07 * u, 0.035 * u],
            [0.18 * u, yS + 0.05 * u, 0.19 * u, 0.075 * u, 0.02 * u],
          ]),
        ),
        ball("trim", [0, yS + 0.05 * u, 0.215 * u], [0.035 * u, 0.04 * u, 0.035 * u]),
      );
    if (P.neck === "bandana")
      body.push(
        ring("trim", [0, yN, 0], [0.15 * u, 0.145 * u], [0.045 * u, 0.045 * u], { turn: [10, 0, 0] }),
        limb("trim", [
          [0, yN - 0.01 * u, 0.15 * u, 0.15 * u, 0.03 * u],
          [0, yS - 0.07 * u, zAt(yS - 0.07 * u) + 0.03 * u, 0.12 * u, 0.025 * u],
          [0, yC - 0.02 * u, zAt(yC) + 0.03 * u, 0.008 * u, 0.012 * u],
        ]),
      );
    // ---- on the back
    if (P.back2 === "shell")
      body.push(
        ball("jacket", [0, (yC + yW) / 2, -wC * 0.72 - 0.05 * u], [wC * 1.12, (yS - yH) * 0.56, 0.24 * u]),
        ring("trim", [0, (yC + yW) / 2, -wC * 0.72], [wC * 1.12, (yS - yH) * 0.56], [0.045 * u, 0.045 * u], {
          turn: [90, 0, 0],
        }),
      );
    if (P.coat === "spots" && bare)
      for (const [a, t, r] of [
        [30, 0.7, 0.1],
        [-50, 0.35, 0.13],
        [150, 0.6, 0.15],
        [215, 0.25, 0.12],
      ]) {
        // prettier-ignore
        const y = yH + (yS - yH) * t,
          [wx, wz] = width(y);
        body.push(ball("fur", [Math.sin((a * Math.PI) / 180) * wx * 0.93, y, Math.cos((a * Math.PI) / 180) * wz * 0.93], [r * u, r * 1.1 * u, r * 0.9 * u])); // prettier-ignore
      }
    if (P.beard === "ruff") {
      const y = yS - 0.02 * u,
        c1 = animal || P.coat !== "plain" ? "fur" : "hair";
      for (const [a, d, w] of [
        [0, 0.34, 0.1],
        [22, 0.27, 0.09],
        [-22, 0.27, 0.09],
        [46, 0.18, 0.09],
        [-46, 0.18, 0.09],
      ]) {
        // prettier-ignore
        const q = (k, yy, o) => [Math.sin((a * Math.PI) / 180) * k * u, yy, Math.cos((a * Math.PI) / 180) * k * u + o * u];
        body.push(lock(c1, [q(0.12, y + 0.1 * u, 0), q(0.2, y, 0.03), q(0.16, y - d * u, zAt(y - d * u) / u - 0.12 + (over ? 0.06 : 0))], [0, y - 0.1 * u, -0.3 * u], w * u, 0.05 * u)); // prettier-ignore
      }
    }
    parts.push({ name: "body", at: [0, r1(yH + 0.1 * u), 0], shapes: body });

    // ---- arms: they hang a little out from the body
    const long = (yS - yH) * 1.0 * S.arms + 0.03 * b,
      yE = yS - long * 0.5,
      yR = yS - long,
      xA = wS - L * 0.42,
      xE = xA + 0.12 * u,
      xR = xA + 0.2 * u,
      H = 0.11 * u * S.hands,
      arm = [],
      slip = P.jacket === "slid",
      skinArm = sleeves < 0.9 || slip;
    if (skinArm)
      arm.push(
        limb(
          "skin",
          [
            [xA - L * 0.75, yS - L * 0.1, 0, L * 0.92, L * 0.96],
            [xA + L * 0.12, yS - L * 0.75, 0, L * 1.04],
            [(xA + xE) / 2 + 0.01 * u, (yS + yE) / 2, 0, L * 0.9],
            [xE, yE, 0, L * 0.76],
            [xE + 0.03 * u, yE - long * 0.14, 0.008 * u, L * 0.82],
            [xR, yR, 0.03 * u, L * 0.56],
          ],
          P.coat === "stripes"
            ? { paint: bands("streak", yR, yS, 5, 0.34) }
            : socks
              ? { paint: [{ c: "fur", below: r1(yR + long * 0.2) }] }
              : {},
        ),
      );
    // a hand that hangs: a palm, four fingers a little bent, a thumb
    const hand = (c, k, w = 1) => {
      const x = xR + 0.012 * u,
        z = 0.035 * u,
        y = yR + 0.02 * u;
      arm.push(
        limb(c, [
          [x, y + H * 0.35, z, H * 0.44 * w, H * 0.52 * w],
          [x + H * 0.05, y - H * 0.5, z, H * 0.5 * w, H * 0.8 * w],
          [x + H * 0.03, y - H * 1.15, z, H * 0.42 * w, H * 0.8 * w],
        ]),
      );
      if (k === "mitt")
        arm.push(
          limb(c, [
            [x + H * 0.03, y - H * 0.9, z, H * 0.5 * w, H * 0.84 * w],
            [x - H * 0.1, y - H * 1.75, z, H * 0.46 * w, H * 0.76 * w],
            [x - H * 0.22, y - H * 2.2, z, H * 0.26 * w, H * 0.44 * w],
          ]),
        );
      else
        for (let i = 0; i < 3; i++) {
          const d = (1 - i) * H * 0.52 * w,
            n = [1.1, 1.3, 1.05][i] * H;
          arm.push(
            limb(c, [
              [x + H * 0.03, y - H * 0.95, z + d, H * 0.29 * w],
              [x - H * 0.02, y - H * 0.95 - n * 0.6, z + d, H * 0.27 * w],
              [x - H * 0.2, y - H * 0.95 - n, z + d * 0.96, H * 0.18 * w],
            ]),
          );
        }
      arm.push(
        limb(c, [
          [x - H * 0.1, y - H * 0.25, z + H * 0.6 * w, H * 0.28 * w],
          [x - H * 0.25, y - H * 0.95, z + H * 1.02 * w, H * 0.26 * w],
          [x - H * 0.32, y - H * 1.45, z + H * 1.0 * w, H * 0.17 * w],
        ]),
      );
    };
    {
      const g = P.gloves,
        fur = socks ? sock : "skin";
      if (g === "hooves")
        arm.push(limb("horn", [[xR + 0.01 * u, yR + 0.05 * u, 0.03 * u, L * 0.66], [xR + 0.012 * u, yR - 0.13 * u, 0.034 * u, L * 0.9]], { flat: true }), ball("skin", [xR, yR + 0.05 * u, 0.03 * u], [L * 0.8, L * 0.5, L * 0.84])); // prettier-ignore
      else if (g === "flippers")
        arm.push(limb("skin", [[xR - 0.01 * u, yR + 0.14 * u, 0.02 * u, L * 0.62, L * 0.8], [xR + 0.015 * u, yR - 0.04 * u, 0.02 * u, L * 0.42, L * 1.25], [xR - 0.01 * u, yR - 0.22 * u, 0.0, L * 0.14, L * 0.5]])); // prettier-ignore
      else if (g === "mitts" || g === "paws")
        hand(g === "paws" ? (P.coat === "plain" ? "skin" : socks ? sock : "fur") : "trim", "mitt", 1.22); // prettier-ignore
      else hand(g === "gloves" ? "trim" : fur, "", g === "claws" ? 1.12 : 1);
      if (g === "gloves" || g === "mitts")
        arm.push(cloth("trim", [[yR + 0.1 * u, L * 0.95, L * 0.98], [yR + 0.03 * u, L * 0.82, L * 0.86], [yR - 0.02 * u, L * 0.66, L * 0.74]], { mid: [xR - 0.008 * u, 0.03 * u], thick: 0.03 * u })); // prettier-ignore
      if (g === "half")
        arm.push(
          limb("trim", [
            [xR + 0.0 * u, yR + 0.06 * u, 0.03 * u, L * 0.68, L * 0.72],
            [xR + 0.015 * u, yR - H * 0.35, 0.035 * u, H * 0.56, H * 0.88],
            [xR + 0.018 * u, yR - H * 0.95, 0.035 * u, H * 0.5, H * 0.92],
          ], { flat: true }), // prettier-ignore
        );
      if (g === "wings")
        for (const [i, c1] of ["skin", "skin", "fur", "skin"].entries())
          arm.push(lock(P.coat === "plain" ? "skin" : c1, [[xA + 0.04 * u, yS - long * (0.12 + i * 0.16), -0.02 * u - i * 0.02 * u], [xE + 0.07 * u, yS - long * (0.45 + i * 0.13), -0.05 * u - i * 0.035 * u], [xR + 0.05 * u, yR - (0.1 - i * 0.02) * u, -0.05 * u - i * 0.055 * u]], [0, yE, 0], 0.13 * u, 0.045 * u, { root: 0.7 })); // prettier-ignore
      if (g === "claws")
        for (let i = 0; i < 3; i++) {
          const d = (1 - i) * H * 0.58;
          arm.push(spike("horn", [xR - H * 0.12, yR - H * 1.75, 0.035 * u + d], [xR - H * 0.2, yR - H * 2.3, 0.04 * u + d], [xR - H * 0.6, yR - H * 2.65, 0.045 * u + d], H * 0.22)); // prettier-ignore
        }
      if (g === "paws")
        for (let i = 0; i < 3; i++)
          arm.push(
            ball("horn", [xR - H * 0.3, yR - H * 2.25, 0.035 * u + (1 - i) * H * 0.5], [H * 0.12, H * 0.2, H * 0.14]),
          );
    }
    const sleeve = (c, w, to, flare = 1, paint) => {
      const down = [
        [xA - L * 0.85, yS - L * 0.02, 0, L * 0.94 * w, L * 1.0 * w],
        [xA + L * 0.16, yS - L * 0.72, 0, L * 1.08 * w],
        [(xA + xE) / 2 + 0.01 * u, (yS + yE) / 2, 0, L * 0.97 * w],
      ];
      if (to > 0.6)
        down.push([xE, yE, 0, L * 0.88 * w], [xE + 0.03 * u, yE - long * 0.14, 0.008 * u, L * 0.92 * w], [xA + (xR - xA) * to + 0.004 * u, yS - long * to, 0.028 * u, L * 0.74 * w * flare]); // prettier-ignore
      else down.push([xA + (xE - xA) * to * 2, yS - long * to, 0, L * 0.98 * w * flare]);
      return limb(c, down, { flat: true, ...(paint && paint.length ? { paint } : null) });
    };
    const cuff = (c, w, t = 0.96, more = {}) => {
      const x = xA + (xR - xA) * t,
        y = yS - long * t;
      return cloth(c, [[y + 0.075 * u, L * 0.82 * w, L * 0.84 * w], [y, L * 0.78 * w, L * 0.8 * w]], { mid: [x, 0.028 * u * t], thick: 0.035 * u, ...more }); // prettier-ignore
    };
    const sPaint = ["stripes", "dip"].includes(P.pattern) ? (P.pattern === "dip" ? [{ c: "trim", below: r1(yS - long * Math.max(0.22, sleeves * 0.66)) }] : bands("trim", yS - long * sleeves, yS - L * 0.4, sleeves > 0.6 ? 5 : 2)) : []; // prettier-ignore
    if (P.top === "tee" || P.top === "sailor") arm.push(sleeve("top", 1.24, sleeves, 1.14, sPaint), cloth("trim", [[yS - long * (sleeves - 0.03), L * 1.36, L * 1.36], [yS - long * (sleeves + 0.025), L * 1.36, L * 1.36]], { mid: [xA + (xE - xA) * sleeves * 2, 0], thick: 0.03 * u })); // prettier-ignore
    if (P.top === "long") arm.push(sleeve("top", 1.18, 0.96, 1.05, sPaint), cuff("trim", 1.3));
    if (P.top === "shirt") arm.push(sleeve("top", 1.24, 0.94, 1.1, sPaint), cuff("top", 1.42), ball("metal", [xR + 0.0 * u, yS - long * 0.92, 0.028 * u + L * 1.12], [0.02 * u, 0.02 * u, 0.014 * u])); // prettier-ignore
    if (P.top === "hoodie") arm.push(sleeve("top", 1.42, 0.94, 1.12, sPaint), cuff("trim", 1.3));
    if (P.top === "sweater")
      arm.push(sleeve("top", 1.46, 0.96, 1.16, sPaint), cuff("trim", 1.44, 0.98, { pleats: 12, deep: 0.06 }));
    if (P.top === "wrap") {
      arm.push(sleeve("top", 1.3, 0.5, 1.2));
      arm.push(
        cloth("top", [[yE + 0.1 * u, L * 1.3, L * 1.35], [yE - 0.08 * u, L * 1.55, L * 1.8], [yE - long * 0.34, L * 1.7, L * 2.5]], { mid: [xE + 0.03 * u, -0.01 * u], thick: 0.03 * u, inside: "trim", paint: [{ c: "trim", below: r1(yE - long * 0.27) }] }), // prettier-ignore
      );
    }
    if (P.top === "armour") {
      const y = yS + 0.02 * u;
      for (const [i, w] of [1.95, 1.72, 1.5].entries())
        arm.push(cloth("metal", [[y + L * (0.75 - i * 0.72), L * 0.7 * w, L * 0.75 * w], [y + L * (0.2 - i * 0.72), L * w, L * 1.02 * w], [y - L * (0.55 + i * 0.72), L * 1.02 * w, L * 1.06 * w]], { mid: [xA + L * (0.05 + i * 0.12), 0], thick: 0.035 * u, ...(i ? {} : { paint: [{ c: "trim", below: r1(y - L * 0.36) }] }) })); // prettier-ignore
      arm.push(ball("metal", [xA - L * 0.05, y + L * 0.35, 0], [L * 1.35, L * 0.75, L * 1.4]));
      arm.push(limb("metal", [[xE + 0.025 * u, yE - long * 0.1, 0.006 * u, L * 1.12], [xR, yR + 0.05 * u, 0.028 * u, L * 0.86]], { flat: true }), cuff("trim", 1.24, 0.95)); // prettier-ignore
    }
    if (P.jacket === "open" || P.jacket === "coat") {
      const w = P.top === "hoodie" || P.top === "sweater" ? 1.66 : 1.5;
      arm.push(sleeve(JK, w, 0.92, 1.12), cuff("trim", w * 1.06, 0.93));
    }
    if (P.jacket === "puffer")
      for (let i = 0; i < 4; i++) {
        const t = i / 4,
          p = s => [xA + (xR - xA) * s, yS - 0.02 * u - long * s, 0.028 * u * s],
          [x0, y0, z0] = p(t * 0.92),
          [x1, y1] = p((t + 0.25) * 0.92);
        arm.push(cloth(JK, [[y0 + 0.01 * u, L * (i ? 1.3 : 0.85), L * (i ? 1.32 : 1.1)], [(y0 + y1) / 2, L * 1.86 - i * L * 0.08, L * 1.9 - i * L * 0.08], [y1, L * 1.26, L * 1.28]], { mid: [(x0 + x1) / 2 - (i ? 0 : L * 0.12), z0], thick: 0.04 * u })); // prettier-ignore
      }
    if (slip) {
      const w = L * 1.62,
        y0 = yS - long * 0.3;
      arm.push(
        limb(
          JK,
          [
            [xE - 0.03 * u, y0, -0.01 * u, w * 1.08, w * 1.14],
            [xE - 0.005 * u, yE + long * 0.05, 0, w * 0.96, w * 1.0],
            [xE + 0.02 * u, yE - long * 0.07, 0, w * 1.04, w * 1.08],
            [xE + 0.04 * u, yE - long * 0.22, 0.01 * u, w * 0.88, w * 0.92],
            [xR, yS - long * 0.86, 0.02 * u, w * 0.98, w * 1.02],
          ],
          { flat: true },
        ),
        cloth("trim", [[y0 + 0.02 * u, w * 1.08, w * 1.14], [y0 - 0.05 * u, w * 1.12, w * 1.18]], { mid: [xE - 0.028 * u, -0.01 * u], thick: 0.04 * u }), // prettier-ignore
        cuff("trim", 1.62, 0.87),
      );
    }
    parts.push({
      name: "arm",
      role: "arm",
      of: "body",
      at: [r1(xA), r1(yS - L * 0.45), 0],
      elbow: r1(yE),
      shapes: arm,
    });

    // ---- legs, straight down
    const yK = yH * 0.53,
      F = 0.176 * u * S.feet,
      ankle = Math.min(0.22, 0.05 + (0.62 * F) / yH),
      yA = Math.max(yH * ankle, F * 0.7),
      clothed = ["trousers", "leggings", "baggy", "overalls"].includes(P.legs),
      leg = [];
    leg.push(
      limb(
        "skin",
        [
          ...(clothed
            ? []
            : [
                [xL * 0.97, yH + 0.05 * u, 0, G * 1.02, G * 1.08],
                [xL, yH * 0.84, 0, G * 1.02, G * 1.06],
                [xL, yK, 0, G * 0.72],
              ]),
          [xL, yH * 0.4, -0.012 * u, G * 0.74, G * 0.78],
          [xL, yA, -0.008 * u, G * 0.48],
          [xL, F * 0.45, 0, G * 0.44],
        ],
        P.coat === "stripes"
          ? { paint: bands("streak", yA, yH * 0.9, 5, 0.34) }
          : socks
            ? { paint: [{ c: "fur", below: r1(yH * 0.42) }] }
            : {},
      ),
    );
    const trouser = (w0, w1, w2, to) => {
      const y = yH * (1 - to),
        path = [
          [xL * 0.95, yH + 0.06 * u, 0, G * w0 * 0.98, G * w0 * 1.04],
          [xL, yH * 0.84, 0, G * w0, G * w0 * 1.04],
        ];
      if (to > 0.55) path.push([xL, yK, 0, G * w1]);
      path.push([xL, y, 0, G * w2]);
      return limb("legs", path, { flat: true });
    };
    const hem = (w, y) => cloth("trim", [[y + 0.05 * u, G * w, G * w], [y - 0.015 * u, G * w, G * w]], { mid: [xL, 0], thick: 0.03 * u }); // prettier-ignore
    if (P.legs === "trousers") leg.push(trouser(1.14, 0.94, 0.9, 0.84), hem(0.98, yH * 0.17));
    if (P.legs === "overalls") leg.push(trouser(1.2, 1.04, 1.02, 0.8), cloth("legs", [[yH * 0.26, G * 1.12, G * 1.12], [yH * 0.19, G * 1.14, G * 1.14]], { mid: [xL, 0], thick: 0.035 * u })); // prettier-ignore
    if (P.legs === "leggings") leg.push(trouser(1.08, 0.78, 0.56, 0.84));
    if (P.legs === "shorts") leg.push(trouser(1.18, 1, 1.24, 0.34), hem(1.32, yH * 0.67));
    if (P.legs === "wide") leg.push(trouser(1.24, 1.32, 1.44, 0.56), hem(1.5, yH * 0.45));
    if (P.legs === "baggy")
      leg.push(
        limb("legs", [
          [xL * 0.97, yH + 0.06 * u, 0, G * 1.18, G * 1.24],
          [xL + 0.01 * u, yH * 0.8, 0, G * 1.34, G * 1.4],
          [xL + 0.015 * u, yK, 0, G * 1.38, G * 1.42],
          [xL + 0.01 * u, yH * 0.28, 0, G * 1.4, G * 1.44],
          [xL, yH * 0.17, 0, G * 0.9],
        ], { flat: true }), // prettier-ignore
        ball("legs", [xL + G * 1.34, yH * 0.62, 0], [G * 0.34, G * 0.62, G * 0.62]),
        ball("metal", [xL + G * 1.7, yH * 0.65, 0], [G * 0.1, G * 0.14, G * 0.14]),
        cloth("trim", [[yH * 0.21, G * 0.98, G * 0.98], [yH * 0.16, G * 0.98, G * 0.98]], { mid: [xL, 0], thick: 0.03 * u }), // prettier-ignore
      );
    // a foot: heel, instep, toes
    const toe = (c, w, y, k = 1, more) =>
        limb(
          c,
          [
            [xL, y * 1.0, -F * 0.62, F * 0.44 * w, F * 0.5 * k],
            [xL, y * 1.12, -F * 0.05, F * 0.58 * w, F * 0.64 * k],
            [xL + F * 0.05, y * 0.94, F * 0.85, F * 0.68 * w, F * 0.5 * k],
            [xL + F * 0.07, y * 0.84, F * 1.42, F * 0.56 * w, F * 0.4 * k],
          ],
          more,
        ),
      sole = (c, w, t, z = 0.42, l = 1.3) =>
        limb(
          c,
          [
            [xL + F * 0.03, 0, F * z, F * 0.7 * w, F * l],
            [xL + F * 0.03, F * t, F * z, F * 0.75 * w, F * (l + 0.05)],
          ],
          { flat: true },
        );
    if (P.shoes === "bare")
      leg.push(
        toe(socks ? sock : "skin", 0.84, F * 0.4, 0.86),
        ...[0.32, 0, -0.32].map((d, i) => ball(socks ? sock : "skin", [xL + F * (0.07 + d), F * 0.26, F * (1.62 + (i === 1 ? 0.05 : 0))], [F * 0.17, F * 0.18, F * 0.24])), // prettier-ignore
      );
    else if (P.shoes === "paws") {
      const c = P.coat === "plain" && !animal ? "skin" : socks ? sock : "fur";
      leg.push(
        toe(c, 1.24, F * 0.5, 1.05),
        ...[0.46, 0, -0.46].map(d => ball(c, [xL + F * (0.08 + d), F * 0.4, F * 1.55], [F * 0.3, F * 0.36, F * 0.42])),
        ...[0.46, 0, -0.46].map(d => spike("horn", [xL + F * (0.08 + d), F * 0.4, F * 1.86], [xL + F * (0.08 + d), F * 0.36, F * 2.05], [xL + F * (0.08 + d), F * 0.14, F * 2.2], F * 0.1)), // prettier-ignore
      );
    } else if (P.shoes === "hooves")
      leg.push(
        limb(
          "horn",
          [
            [xL, F * 0.95, F * 0.05, F * 0.5],
            [xL, 0, F * 0.22, F * 0.74, F * 0.84],
          ],
          { flat: true },
        ),
        ball("skin", [xL, F * 1.05, 0], [F * 0.62, F * 0.42, F * 0.66]),
        limb("ink", [
          [xL, F * 0.85, F * 0.66, F * 0.03],
          [xL, F * 0.03, F * 1.06, F * 0.05],
        ]),
      );
    else if (P.shoes === "webbed")
      leg.push(
        ball("horn", [xL, F * 0.62, -F * 0.05], [F * 0.42, F * 0.5, F * 0.46]),
        limb("horn", [[xL, F * 0.4, -F * 0.1, F * 0.36, F * 0.3], [xL + F * 0.04, F * 0.24, F * 0.9, F * 0.8, F * 0.2], [xL + F * 0.06, F * 0.18, F * 1.7, F * 1.02, F * 0.15]]), // prettier-ignore
        ...[-0.68, 0, 0.68].map(d =>
          ball("horn", [xL + F * (0.06 + d), F * 0.18, F * 1.95], [F * 0.3, F * 0.17, F * 0.34]),
        ),
      );
    else if (P.shoes === "sandals")
      leg.push(
        toe("skin", 0.82, F * 0.52, 0.84),
        sole("shoes", 0.98, 0.24),
        limb("trim", [[xL - F * 0.6, F * 0.3, F * 0.8, F * 0.1, F * 0.2], [xL + F * 0.04, F * 0.98, F * 0.75, F * 0.2, F * 0.1], [xL + F * 0.68, F * 0.3, F * 0.8, F * 0.1, F * 0.2]]), // prettier-ignore
        ring("trim", [xL, F * 1.1, -F * 0.06], [G * 0.52, G * 0.56], [F * 0.09, F * 0.11]),
      );
    else {
      const big = P.shoes === "chunky",
        boot = P.shoes === "boots" || P.shoes === "tall",
        t = big ? 0.44 : boot ? 0.3 : 0.26,
        w = big ? 1.22 : 1.04,
        top = P.shoes === "tall" ? yH * 0.46 : boot ? Math.max(yH * 0.27, F * 1.9) : F * (big ? 1.85 : 1.3);
      leg.push(
        toe("shoes", w, F * (0.44 + t * 0.85), 1),
        sole("soles", w, t),
        // the shaft
        limb("shoes", [
          [xL, F * (0.5 + t * 0.6), -F * 0.1, F * 0.56 * w, F * 0.66],
          [xL, Math.min(top * 0.72, F * 1.3), -F * 0.06, Math.max(F * 0.52, G * 0.62), Math.max(F * 0.58, G * 0.68)],
          [xL, top, -F * 0.04, Math.max(F * 0.52, G * (boot ? 0.92 : 0.68)), Math.max(F * 0.56, G * (boot ? 0.96 : 0.72))],
        ], { flat: true }), // prettier-ignore
      );
      if (boot)
        leg.push(
          cloth("trim", [[top + 0.03 * u, G * 1.02, G * 1.06], [top - 0.06 * u, G * 1.04, G * 1.08]], { mid: [xL, -F * 0.04], thick: 0.04 * u }), // prettier-ignore
          ring("trim", [xL, F * 1.22, -F * 0.02], [Math.max(F * 0.56, G * 0.66), Math.max(F * 0.64, G * 0.72)], [F * 0.1, F * 0.13], { turn: [8, 0, 0] }), // prettier-ignore
          ball("metal", [xL + Math.max(F * 0.6, G * 0.7), F * 1.22, 0], [F * 0.1, F * 0.17, F * 0.17]),
        );
      else {
        // its laces, a cap at the toes, a stripe
        for (const [y, z] of [[1.02, 0.62], [0.9, 0.92]])
          leg.push(limb("trim", [[xL - F * 0.42, F * (y + t * 0.6 - 0.18), F * z, F * 0.09], [xL + F * 0.04, F * (y + t * 0.6), F * (z + 0.04), F * 0.1], [xL + F * 0.5, F * (y + t * 0.6 - 0.18), F * z, F * 0.09]])); // prettier-ignore
        leg.push(ball("soles", [xL + F * 0.07, F * (0.3 + t * 0.7), F * 1.5], [F * 0.56 * w, F * 0.32, F * 0.44]));
        leg.push(cloth(big ? "trim" : "cream", [[top + F * 0.34, G * 0.62, G * 0.66], [top - F * 0.15, G * 0.62, G * 0.66]], { mid: [xL, -F * 0.04], thick: 0.03 * u })); // prettier-ignore
      }
    }
    parts.push({ name: "leg", role: "leg", of: "body", at: [r1(xL), r1(yH), 0], knee: 0.53, ankle: r1(ankle), shapes: leg }); // prettier-ignore

    // ---- the head: a skull, and a jaw that says what sort of face it is
    const W = S.wide,
      JAW = {
        soft: [0.45, 0.35, 0.2, 0.075],
        round: [0.47, 0.41, 0.28, 0.13],
        sharp: [0.43, 0.3, 0.14, 0.03],
        square: [0.44, 0.39, 0.31, 0.2],
        long: [0.41, 0.33, 0.22, 0.1],
      }[P.face],
      masked = P.coat === "mask",
      facePaint = masked
        ? [{ c: "fur", front: r1(0.1 * h), below: r1(b + 0.62 * h) }]
        : P.coat === "pale" || (animal && !["plain", "patches", "socks", "spots"].includes(P.coat))
          ? [{ c: "fur", front: r1(0.16 * h), below: r1(b + 0.25 * h) }]
          : [],
      topPaint = P.coat === "stripes" ? bands("streak", b + 0.62 * h, b + h, 2, 0.3) : masked ? [{ c: "fur", front: r1(0.22 * h), in: r1(0.07 * h) }] : []; // prettier-ignore
    const head = [
      ball("skin", [0, b + 0.54 * h, -0.01 * h], [0.475 * h * W, 0.455 * h, 0.455 * h], topPaint.length ? { paint: topPaint } : {}), // prettier-ignore
      limb(
        "skin",
        [
          [0, b + 0.62 * h, 0.0, 0.462 * h * W, 0.44 * h],
          [0, b + 0.37 * h, 0.022 * h, JAW[0] * h * W, 0.412 * h],
          [0, b + 0.18 * h, 0.06 * h, JAW[1] * h * W, 0.345 * h],
          [0, b + 0.06 * h, 0.1 * h, JAW[2] * h * W, 0.24 * h],
          [0, b + 0.008 * h, 0.12 * h, JAW[3] * h * W, 0.12 * h],
        ],
        facePaint.length ? { paint: facePaint } : {},
      ),
    ];
    // (one out of a pack takes its place: level slices from the chin to the crown)
    const A = X.face,
      row = (y, k) => {
        const L = A.sections,
          i = L.findIndex(q => y <= q[0]);
        if (i < 1) return L.at(i)[k];
        return L[i - 1][k] + ((L[i][k] - L[i - 1][k]) * (y - L[i - 1][0])) / (L[i][0] - L[i - 1][0]);
      };
    if (A) {
      [0.37, 0.18, 0.06, 0.01].forEach((y, i) => (JAW[i] = row(y, 1)));
      head.splice(0, 2, {
        shape: "stack",
        c: "skin",
        rings: A.sections.map(([y, w, f, k, p = 0]) => [
          r1(b + y * h),
          Math.max(0.03, r1(w * h * W)),
          r1(f * h),
          r1(k * h),
          p,
        ]),
        square: A.square || 2,
        ...(topPaint.length + facePaint.length ? { paint: [...topPaint, ...facePaint] } : null),
      });
    }
    // where the face is: its front at a height, in heads above the chin
    const fz = y => (A ? row(y, 2) : y > 0.37 ? 0.434 : y > 0.18 ? 0.405 + ((y - 0.18) / 0.19) * 0.029 : 0.34 + ((y - 0.06) / 0.12) * 0.065) * h; // prettier-ignore
    const snoutC =
        ["plain", "socks", "patches", "spots"].includes(P.coat) && P.muzzle !== "cat"
          ? "skin"
          : P.coat === "plain"
            ? "skin"
            : "fur",
      m = S.muzzle;
    let my = 0.15; // (the mouth)
    if (P.muzzle === "none") head.push(ball("skin", [0, b + 0.265 * h, fz(0.265) + 0.012 * h], [0.022 * h, 0.028 * h, 0.032 * h])); // prettier-ignore
    if (P.muzzle === "cat" || P.muzzle === "bunny") {
      my = 0.135;
      head.push(
        both(
          ball(snoutC, [0.066 * h, b + 0.165 * h, 0.385 * h * (0.94 + 0.06 * m)], [0.094 * h, 0.078 * h, 0.09 * h * m]),
        ),
        ball(snoutC, [0, b + 0.095 * h, 0.35 * h], [0.09 * h, 0.05 * h, 0.075 * h * m]),
        ball("nose", [0, b + 0.225 * h, 0.4 * h + 0.062 * h * m], [0.036 * h, 0.026 * h, 0.028 * h]),
      );
      if (P.muzzle === "bunny")
        head.push(limb("white", [[0, b + 0.11 * h, 0.36 * h + 0.09 * h * m, 0.036 * h, 0.014 * h], [0, b + 0.045 * h, 0.36 * h + 0.085 * h * m, 0.032 * h, 0.014 * h]], { flat: true })); // prettier-ignore
    }
    if (P.muzzle === "dog" || P.muzzle === "fox" || P.muzzle === "bear" || P.muzzle === "dragon") {
      const [l, w, d, y] = { dog: [0.26, 0.15, 0.115, 0.2], fox: [0.3, 0.125, 0.09, 0.19], bear: [0.15, 0.185, 0.135, 0.2], dragon: [0.3, 0.175, 0.125, 0.19] }[P.muzzle], // prettier-ignore
        z1 = (0.36 + l * m) * h;
      my = P.muzzle === "bear" ? 0.12 : 0.105;
      head.push(
        limb(snoutC, [
          [0, b + (y + 0.02) * h, 0.2 * h, w * 1.35 * h, d * 1.35 * h],
          [0, b + y * h, 0.34 * h, w * 1.16 * h, d * 1.12 * h],
          [0, b + (y - 0.012) * h, (0.36 + l * m * 0.55) * h, w * 0.86 * h, d * 0.82 * h],
          [0, b + (y - 0.01) * h, z1, w * (P.muzzle === "fox" ? 0.36 : 0.62) * h, d * 0.56 * h],
        ]),
        limb(P.muzzle === "dragon" ? "skin" : snoutC, [
          [0, b + (y - 0.09) * h, 0.24 * h, w * 0.95 * h, d * 0.6 * h],
          [0, b + (y - 0.105) * h, (0.34 + l * m * 0.66) * h, w * 0.6 * h, d * 0.38 * h],
        ]),
      );
      if (P.muzzle === "dragon")
        head.push(
          both(ball("skin", [w * 0.4 * h, b + (y + 0.05) * h, z1 - 0.02 * h], [0.042 * h, 0.04 * h, 0.05 * h])),
          both(ball("ink", [w * 0.46 * h, b + (y + 0.055) * h, z1 + 0.025 * h], [0.014 * h, 0.014 * h, 0.014 * h])),
          both(spike("horn", [w * 0.55 * h, b + (y - 0.07) * h, z1 - 0.03 * h], [w * 0.55 * h, b + (y - 0.1) * h, z1 - 0.026 * h], [w * 0.55 * h, b + (y - 0.15) * h, z1 - 0.03 * h], 0.022 * h)), // prettier-ignore
        );
      else head.push(ball("nose", [0, b + (y + d * 0.42) * h, z1 + 0.028 * h], [(P.muzzle === "bear" ? 0.068 : 0.05) * h, 0.04 * h, 0.036 * h])); // prettier-ignore
    }
    if (P.muzzle === "beak") {
      head.push(
        limb("horn", [
          [0, b + 0.215 * h, 0.34 * h, 0.13 * h, 0.075 * h],
          [0, b + 0.21 * h, (0.4 + 0.1 * m) * h, 0.1 * h, 0.062 * h],
          [0, b + 0.175 * h, (0.4 + 0.24 * m) * h, 0.04 * h, 0.034 * h],
          [0, b + 0.13 * h, (0.4 + 0.27 * m) * h, 0.008 * h, 0.01 * h],
        ]),
        limb("horn", [
          [0, b + 0.145 * h, 0.33 * h, 0.105 * h, 0.04 * h],
          [0, b + 0.135 * h, (0.38 + 0.13 * m) * h, 0.055 * h, 0.026 * h],
        ]),
      );
    }
    if (P.muzzle === "pig") {
      my = 0.085;
      head.push(
        limb("skin", [[0, b + 0.21 * h, 0.3 * h, 0.15 * h, 0.12 * h], [0, b + 0.21 * h, (0.4 + 0.06 * m) * h, 0.115 * h, 0.088 * h]], { flat: true }), // prettier-ignore
        both(ball("ink", [0.042 * h, b + 0.212 * h, (0.4 + 0.06 * m) * h], [0.018 * h, 0.03 * h, 0.012 * h])),
      );
    }
    if (P.muzzle === "mouse") {
      my = 0.1;
      head.push(
        limb(snoutC, [[0, b + 0.2 * h, 0.24 * h, 0.17 * h, 0.13 * h], [0, b + 0.19 * h, 0.38 * h, 0.11 * h, 0.085 * h], [0, b + 0.195 * h, (0.42 + 0.12 * m) * h, 0.045 * h, 0.04 * h]]), // prettier-ignore
        ball("blush", [0, b + 0.21 * h, (0.45 + 0.13 * m) * h], [0.042 * h, 0.038 * h, 0.04 * h]),
        limb("white", [[0, b + 0.075 * h, 0.385 * h, 0.03 * h, 0.012 * h], [0, b + 0.025 * h, 0.375 * h, 0.026 * h, 0.012 * h]], { flat: true }), // prettier-ignore
      );
    }
    if (P.muzzle === "cow" || P.muzzle === "deer") {
      const cow = P.muzzle === "cow",
        w = cow ? 0.215 : 0.145,
        d = cow ? 0.13 : 0.115,
        z1 = (0.38 + (cow ? 0.13 : 0.22) * m) * h;
      my = cow ? 0.085 : 0.09;
      head.push(
        limb(cow ? "blush" : snoutC, [[0, b + 0.21 * h, 0.2 * h, w * 1.15 * h, d * 1.25 * h], [0, b + 0.185 * h, 0.36 * h, w * h, d * h], [0, b + 0.17 * h, z1, w * (cow ? 0.86 : 0.7) * h, d * 0.86 * h]]), // prettier-ignore
        ...(cow
          ? [both(ball("ink", [0.095 * h, b + 0.215 * h, z1 + 0.055 * h], [0.026 * h, 0.034 * h, 0.02 * h]))]
          : [ball("nose", [0, b + 0.235 * h, z1 + 0.05 * h], [0.062 * h, 0.036 * h, 0.034 * h])]),
      );
    }
    if (P.muzzle === "koala") {
      my = 0.095;
      head.push(limb(snoutC, [[0, b + 0.16 * h, 0.26 * h, 0.17 * h, 0.12 * h], [0, b + 0.13 * h, 0.4 * h, 0.12 * h, 0.075 * h]]), ball("nose", [0, b + 0.265 * h, 0.44 * h], [0.082 * h, 0.125 * h, 0.07 * h * m])); // prettier-ignore
    }
    if (P.muzzle === "monkey") {
      my = 0.13;
      head.push(
        both(ball("fur", [0.17 * h * W, b + 0.42 * h, 0.27 * h], [0.2 * h * W, 0.18 * h, 0.17 * h])),
        ball("fur", [0, b + 0.17 * h, 0.27 * h], [0.27 * h * W, 0.16 * h, 0.17 * h * (0.8 + 0.2 * m)]),
        both(ball("ink", [0.03 * h, b + 0.245 * h, 0.425 * h], [0.012 * h, 0.018 * h, 0.012 * h])),
      );
    }
    if (P.muzzle === "otter") {
      my = 0.125;
      head.push(
        both(ball(snoutC, [0.085 * h, b + 0.175 * h, 0.37 * h], [0.125 * h, 0.095 * h, 0.1 * h * m])),
        ball(snoutC, [0, b + 0.09 * h, 0.33 * h], [0.12 * h, 0.06 * h, 0.09 * h]),
        ball("nose", [0, b + 0.25 * h, 0.4 * h + 0.06 * h * m], [0.062 * h, 0.042 * h, 0.036 * h]),
      );
    }
    if (P.muzzle === "frog") {
      my = 0.17;
      head.push(
        limb("skin", [[0, b + 0.24 * h, 0.1 * h, 0.44 * h * W, 0.17 * h], [0, b + 0.2 * h, 0.32 * h, 0.35 * h * W, 0.13 * h], [0, b + 0.2 * h, (0.38 + 0.06 * m) * h, 0.24 * h * W, 0.09 * h]]), // prettier-ignore
        limb("fur", [
          [0, b + 0.11 * h, 0.12 * h, 0.38 * h * W, 0.12 * h],
          [0, b + 0.1 * h, 0.35 * h, 0.27 * h * W, 0.08 * h],
        ]),
        both(ball("skin", [0.225 * h * W * S.apart, b + 0.9 * h, 0.17 * h], [0.17 * h, 0.17 * h, 0.17 * h])),
        both(ball("ink", [0.05 * h, b + 0.285 * h, (0.445 + 0.05 * m) * h], [0.012 * h, 0.014 * h, 0.012 * h])),
      );
    }
    if (P.muzzle === "duck") {
      head.push(
        limb("horn", [[0, b + 0.225 * h, 0.32 * h, 0.13 * h, 0.075 * h], [0, b + 0.185 * h, (0.4 + 0.1 * m) * h, 0.15 * h, 0.04 * h], [0, b + 0.185 * h, (0.4 + 0.24 * m) * h, 0.155 * h, 0.032 * h], [0, b + 0.195 * h, (0.4 + 0.31 * m) * h, 0.07 * h, 0.018 * h]]), // prettier-ignore
        limb("horn", [
          [0, b + 0.13 * h, 0.32 * h, 0.105 * h, 0.03 * h],
          [0, b + 0.125 * h, (0.4 + 0.2 * m) * h, 0.11 * h, 0.02 * h],
        ]),
        both(ball("ink", [0.045 * h, b + 0.245 * h, (0.4 + 0.08 * m) * h], [0.011 * h, 0.012 * h, 0.018 * h])),
      );
    }
    if (P.muzzle === "owl") {
      head.push(
        both(ball("fur", [0.185 * h * W * S.apart, b + 0.44 * h, 0.27 * h], [0.225 * h * W, 0.225 * h, 0.17 * h])),
        spike("horn", [0, b + 0.33 * h, 0.4 * h], [0, b + 0.31 * h, 0.54 * h], [0, b + 0.17 * h, 0.54 * h], 0.07 * h),
        both(lock("skin", [[0.05 * h, b + 0.58 * h, 0.4 * h], [0.24 * h, b + 0.74 * h, 0.36 * h], [0.42 * h, b + 0.98 * h, 0.2 * h]], [0, b + 0.5 * h, 0], 0.075 * h, 0.05 * h)), // prettier-ignore
      );
    }
    if (P.muzzle === "shark") {
      my = 0.1;
      head.push(
        limb("skin", [[0, b + 0.34 * h, 0.16 * h, 0.36 * h * W, 0.25 * h], [0, b + 0.31 * h, 0.38 * h, 0.24 * h * W, 0.15 * h], [0, b + 0.3 * h, (0.42 + 0.24 * m) * h, 0.05 * h, 0.05 * h]], { paint: [{ c: "fur", below: r1(b + 0.25 * h) }] }), // prettier-ignore
        both(
          limb("tongue", [
            [0.4 * h * W, b + 0.22 * h, 0.12 * h, 0.012 * h, 0.05 * h],
            [0.38 * h * W, b + 0.14 * h, 0.16 * h, 0.012 * h, 0.045 * h],
          ]),
        ),
        ...[-0.12, -0.04, 0.04, 0.12].map(q => spike("white", [q * h, b + 0.165 * h, 0.4 * h], [q * h, b + 0.13 * h, 0.405 * h], [q * h, b + 0.085 * h, 0.395 * h], 0.03 * h)), // prettier-ignore
        limb("skin", [[0, b + 0.9 * h, -0.02 * h, 0.05 * h, 0.17 * h], [0, b + 1.14 * h, -0.14 * h, 0.036 * h, 0.12 * h], [0, b + 1.32 * h, -0.3 * h, 0.012 * h, 0.02 * h]]), // prettier-ignore
      );
    }
    if (P.muzzle === "trunk")
      head.push(
        limb("skin", [[0, b + 0.3 * h, 0.32 * h, 0.13 * h, 0.13 * h], [0, b + 0.2 * h, 0.5 * h, 0.1 * h], [0, b - 0.02 * h, (0.52 + 0.05 * m) * h, 0.082 * h], [0, b - 0.24 * h * m, (0.56 + 0.06 * m) * h, 0.068 * h], [0, b - 0.3 * h * m, (0.68 + 0.08 * m) * h, 0.058 * h], [0, b - 0.2 * h * m, (0.78 + 0.08 * m) * h, 0.05 * h]]), // prettier-ignore
        both(
          spike(
            "white",
            [0.13 * h, b + 0.13 * h, 0.34 * h],
            [0.16 * h, b + 0.02 * h, 0.44 * h],
            [0.17 * h, b + 0.06 * h, 0.6 * h],
            0.036 * h,
          ),
        ),
      );
    if (P.coat === "spots")
      head.push(
        ball("fur", [-0.24 * h * W, b + 0.6 * h, 0.26 * h], [0.2 * h, 0.21 * h, 0.17 * h]),
        ball("fur", [0.3 * h * W, b + 0.8 * h, -0.05 * h], [0.19 * h, 0.16 * h, 0.2 * h]),
        ball("fur", [-0.1 * h, b + 0.62 * h, -0.32 * h], [0.24 * h, 0.2 * h, 0.15 * h]),
      );
    // the beaks of birds.py: its root as high as the eye, a bend, an edge where it shuts
    const billed = {
      raven: [[[0.29, 0.3, 0.13, 0.13], [0.3, 0.44, 0.115, 0.125], [0.26, 0.6, 0.085, 0.1], [0.16, 0.73, 0.045, 0.06], [0.06, 0.78, 0.008, 0.012]], [[0.15, 0.3, 0.11, 0.055], [0.135, 0.46, 0.09, 0.05], [0.105, 0.62, 0.05, 0.035], [0.08, 0.69, 0.01, 0.01]]], // prettier-ignore
      hook: [[[0.27, 0.32, 0.115, 0.11], [0.27, 0.42, 0.1, 0.1], [0.23, 0.52, 0.065, 0.075], [0.12, 0.57, 0.012, 0.02]], [[0.155, 0.32, 0.095, 0.045], [0.14, 0.43, 0.06, 0.035], [0.13, 0.48, 0.01, 0.01]]], // prettier-ignore
      dagger: [[[0.25, 0.32, 0.1, 0.085], [0.24, 0.5, 0.07, 0.06], [0.215, 0.78, 0.04, 0.036], [0.19, 1.05, 0.009, 0.01]], [[0.175, 0.32, 0.088, 0.05], [0.165, 0.52, 0.055, 0.035], [0.165, 0.78, 0.028, 0.02], [0.165, 0.98, 0.008, 0.008]]], // prettier-ignore
      toucan: [[[0.32, 0.28, 0.16, 0.17], [0.35, 0.42, 0.155, 0.19], [0.37, 0.66, 0.135, 0.185], [0.31, 0.92, 0.1, 0.145], [0.16, 1.12, 0.05, 0.085], [0.03, 1.2, 0.01, 0.015]], [[0.13, 0.3, 0.13, 0.055], [0.125, 0.5, 0.115, 0.06], [0.115, 0.8, 0.08, 0.05], [0.07, 1.06, 0.03, 0.03], [0.045, 1.12, 0.008, 0.01]]], // prettier-ignore
      pelican: [[[0.28, 0.26, 0.135, 0.07], [0.22, 0.48, 0.115, 0.055], [0.1, 0.8, 0.11, 0.045], [-0.02, 1.08, 0.095, 0.04], [-0.1, 1.17, 0.03, 0.045]], [[0.17, 0.26, 0.125, 0.085], [0.06, 0.44, 0.135, 0.155], [-0.03, 0.68, 0.12, 0.145], [-0.06, 0.94, 0.08, 0.065], [-0.06, 1.1, 0.03, 0.02]]], // prettier-ignore
    }[P.muzzle];
    if (billed) {
      const at = L => L.map(([y, z, w, d]) => [0, b + y * h, (0.32 + (z - 0.32) * m) * h, w * h, d * h]),
        far = r1((0.32 + 0.62 * m) * h),
        T1 = P.muzzle === "toucan";
      head.push(
        limb("horn", at(billed[0]), T1 || P.muzzle === "pelican" ? { paint: [...(T1 ? [{ c: "trim", back: r1((0.32 + 0.16 * m) * h) }] : []), { c: "tips", front: T1 ? far : r1((0.32 + 0.74 * m) * h) }] } : {}), // prettier-ignore
        limb(P.muzzle === "pelican" ? "blush" : "horn", at(billed[1])),
      );
      if (T1 || P.muzzle === "raven") head.push(both(ball(T1 ? "trim" : "fur", [0.27 * h * W, b + 0.42 * h, 0.27 * h], [0.17 * h, 0.17 * h, 0.13 * h]))); // prettier-ignore
    }
    // ears that lie on the head

    const ek = S.ears,
      hatted = ["cap", "beanie", "witch", "straw", "topper", "beret", "hood"].includes(P.hat);
    if (P.ears === "plain")
      head.push(
        both(ball("skin", A && A.ears ? [A.ears[0] * h * W, b + A.ears[1] * h, A.ears[2] * h] : [0.465 * h * W, b + 0.36 * h, 0.0], [0.045 * h * ek, 0.105 * h * ek, 0.075 * h * ek])), // prettier-ignore
      );
    const beard = c => {
      const z = fz(0.1);
      if (["moustache", "full", "long"].includes(P.beard))
        head.push(
          both(
            limb(c, [
              [0.005 * h, b + 0.205 * h, fz(0.2) + 0.02 * h, 0.026 * h, 0.03 * h],
              [0.09 * h, b + 0.19 * h, fz(0.2) + 0.012 * h, 0.034 * h, 0.028 * h],
              [0.18 * h, b + 0.165 * h, fz(0.18) - 0.035 * h, 0.014 * h, 0.014 * h],
              [0.21 * h, b + 0.2 * h, fz(0.18) - 0.06 * h, 0.006 * h, 0.006 * h],
            ]),
          ),
        );
      if (P.beard === "goatee") head.push(limb(c, [[0, b + 0.075 * h, z - 0.02 * h, 0.075 * h, 0.05 * h], [0, b + 0.0 * h, z - 0.0 * h, 0.06 * h, 0.05 * h], [0, b - 0.11 * h, z + 0.02 * h, 0.008 * h, 0.01 * h]])); // prettier-ignore
      if (P.beard === "full" || P.beard === "long") {
        const e = P.beard === "long" ? -0.62 : -0.1;
        head.push(
          cloth(c, [[b + 0.34 * h, 0.47 * h * W, 0.42 * h], [b + 0.17 * h, (JAW[1] + 0.035) * h * W, 0.385 * h], [b + 0.03 * h, (JAW[2] + 0.05) * h * W, 0.3 * h], [b - 0.06 * h, 0.12 * h, 0.17 * h]], { arc: [48, 312], mid: [0, 0.035 * h], thick: 0.05 * h }), // prettier-ignore
          limb(c, [
            [0, b + 0.085 * h, fz(0.09) - 0.06 * h, 0.2 * h * W, 0.09 * h],
            [0, b - 0.0 * h, 0.27 * h, 0.21 * h * W, 0.12 * h],
            [0, b + e * 0.55 * h, 0.3 * h, (P.beard === "long" ? 0.17 : 0.15) * h, 0.09 * h],
            [0, b + e * h, 0.28 * h, 0.012 * h, 0.012 * h],
          ]),
        );
        if (P.beard === "long") head.push(both(lock("tips", [[0.09 * h, b + 0.0 * h, 0.36 * h], [0.1 * h, b - 0.22 * h, 0.4 * h], [0.05 * h, b - 0.52 * h, 0.35 * h]], [0, b - 0.2 * h, 0], 0.045 * h, 0.03 * h))); // prettier-ignore
      }
    };
    beard(animal ? "fur" : "hair");
    if (P.beard === "tufts")
      for (const [y, l, d] of [[0.3, 0.2, 0.06], [0.2, 0.22, -0.02], [0.1, 0.18, -0.1]]) // prettier-ignore
        head.push(both(lock(snoutC === "skin" && animal ? "skin" : animal ? "fur" : "hair", [[0.3 * h * W, b + (y + 0.05) * h, 0.2 * h], [0.43 * h * W, b + (y + 0.01) * h, 0.12 * h], [(0.43 + l) * h * W, b + (y + d) * h, 0.02 * h]], [0, b + 0.3 * h, -0.2 * h], 0.085 * h, 0.05 * h, { root: 0.6 }))); // prettier-ignore
    parts.push({ name: "head", role: "head", of: "body", at: [0, r1(b - neck * 0.2), 0], shapes: head });

    // ---- hair: locks that run from the crown down over the skull and off it. a: degrees round (0 in front, 90 its left, 180 behind); to: how far down, in heads above the chin; w: how broad; out: how far its end stands off; turn: how far round it goes on its way
    const K = S.hair,
      C = [0, b + 0.57 * h, -0.045 * h],
      R = [((A && A.hair) || 0.515) * h * W * K, 0.5 * h * (0.5 + K / 2), 0.5 * h * K],
      rad = d => (d * Math.PI) / 180,
      on = (a, p, k = 1) => [
        C[0] + Math.sin(rad(a)) * Math.sin(rad(p)) * R[0] * k,
        C[1] + Math.cos(rad(p)) * R[1] * k,
        C[2] + Math.cos(rad(a)) * Math.sin(rad(p)) * R[2] * k,
      ],
      hair = [],
      fall = (a, to, { k = 1, out = 0, turn = 0, top = 12, wave = 0 } = {}) => {
        const y = b + to * h,
          Q = [on(a - turn * 0.4, top, k), on(a - turn * 0.2, 48, k * 1.01)],
          eq = on(a, 84, k * 1.02);
        if (y > eq[1] - 0.03 * h) {
          // (it ends on the skull)
          const p = Math.max(56, Math.min(88, (Math.acos(Math.max(-1, Math.min(1, (y - C[1]) / (R[1] * k)))) * 180) / Math.PI)); // prettier-ignore
          return [...Q, on(a + turn, p, k + out + 0.02)];
        }
        Q.push(eq);
        const n = eq[1] - y > 0.95 * h ? 3 : eq[1] - y > 0.42 * h ? 2 : 1;
        for (let i = 1; i <= n; i++) {
          const t = i / (n + 1),
            e = on(a + turn * t + wave * (i % 2 ? 1 : -1), 90, k * (1 + 0.03 * t - 0.05 * Math.sin(t * Math.PI)) + (wave ? (i % 2 ? 0.07 : -0.03) : 0)); // prettier-ignore
          Q.push([e[0], eq[1] + (y - eq[1]) * t, e[2]]);
        }
        const e = on(a + turn, 90, k + out);
        return [...Q, [e[0], y, e[2]]];
      },
      strand = (a, to, w, o = {}) =>
        hair.push(lock(o.c || "hair", fall(a, to, o), C, w * h, (o.thick || 0.075) * h, { root: o.root || 0.32 })),
      any = P.back !== "none" || P.fringe !== "none",
      mohawk = P.back === "mohawk";
    if (any && !mohawk && !["mane", "crest", "comb", "nape"].includes(P.back))
      hair.push(ball("tips", [0, C[1] + 0.012 * h, C[2] - 0.02 * h], [R[0] * 0.945, R[1] * 0.945, R[2] * 0.94]));
    // [round, how far down, how broad, how far off its end is, turn] over and under
    const over1 = {
      short: [[84, 0.36, 0.15, 0.04, 4], [106, 0.24, 0.17, 0.02, 5], [130, 0.14, 0.18, -0.06, 5], [156, 0.06, 0.18, -0.12, 3], [182, 0.04, 0.18, -0.14, 0], [208, 0.06, 0.18, -0.12, -3], [232, 0.14, 0.18, -0.06, -5], [256, 0.24, 0.17, 0.02, -5], [276, 0.36, 0.15, 0.04, -4]], // prettier-ignore
      shaggy: [[82, 0.2, 0.14, 0.26, 8], [102, 0.02, 0.16, 0.2, 8], [124, 0.08, 0.16, 0.1, 6], [148, -0.08, 0.17, 0.12, 5], [174, 0.02, 0.17, 0.04, 3], [198, -0.1, 0.17, 0.1, -4], [222, 0.06, 0.16, 0.12, -6], [246, -0.02, 0.16, 0.2, -8], [272, 0.18, 0.14, 0.28, -8]], // prettier-ignore
      layered: [[84, 0.0, 0.2, 0.24, 7], [106, -0.18, 0.21, 0.32, 8], [130, -0.08, 0.21, 0.16, 7], [154, -0.26, 0.22, 0.26, 6], [180, -0.14, 0.22, 0.1, 0], [206, -0.27, 0.22, 0.24, -6], [230, -0.09, 0.21, 0.18, -7], [254, -0.18, 0.21, 0.32, -8], [276, 0.0, 0.2, 0.26, -7]], // prettier-ignore
      bob: [[84, 0.03, 0.2, -0.02, 0], [106, -0.02, 0.21, -0.03, 0], [130, -0.04, 0.22, -0.05, 0], [155, -0.05, 0.22, -0.07, 0], [180, -0.05, 0.22, -0.08, 0], [205, -0.05, 0.22, -0.07, 0], [230, -0.04, 0.22, -0.05, 0], [254, -0.02, 0.21, -0.03, 0], [276, 0.03, 0.2, -0.02, 0]], // prettier-ignore
      long: [[84, -0.55, 0.19, 0.0, 2], [106, -0.95, 0.21, -0.02, 3], [130, -1.12, 0.22, -0.06, 3], [155, -1.24, 0.23, -0.1, 2], [180, -1.3, 0.23, -0.1, 0], [205, -1.24, 0.23, -0.1, -2], [230, -1.12, 0.22, -0.06, -3], [254, -0.95, 0.21, -0.02, -3], [276, -0.55, 0.19, 0.0, -2]], // prettier-ignore
      spiky: [[80, 0.38, 0.14, 0.5, 6], [104, 0.28, 0.17, 0.56, 6], [130, 0.22, 0.18, 0.5, 5], [158, 0.14, 0.19, 0.52, 3], [186, 0.16, 0.19, 0.5, -2], [214, 0.16, 0.19, 0.52, -4], [240, 0.26, 0.17, 0.54, -6], [276, 0.38, 0.14, 0.5, -6]], // prettier-ignore
    };
    over1.wavy = over1.long.map(q => [q[0], q[1] + 0.06, q[2] * 1.02, q[3] + 0.12, q[4]]);
    over1.tail = over1.bunches = over1.bun = over1.buns = [[84, 0.38, 0.17, -0.02, 6], [108, 0.32, 0.19, -0.06, 8], [134, 0.24, 0.2, -0.1, 8], [160, 0.16, 0.2, -0.14, 5], [182, 0.13, 0.2, -0.15, 0], [204, 0.16, 0.2, -0.14, -5], [228, 0.24, 0.2, -0.1, -8], [252, 0.32, 0.19, -0.06, -8], [276, 0.38, 0.17, -0.02, -6]]; // prettier-ignore
    const drop = { short: 0.02, shaggy: 0.1, layered: 0.16, bob: 0.07, long: 0.1, wavy: 0.14, spiky: -0.02 }[P.back];
    for (const [a, to, w, out, turn] of over1[P.back] || []) {
      // (what lies underneath, darker, in the gaps)
      if (drop !== undefined && P.back !== "spiky")
        strand(a + 12, to - drop, w * 0.86, { c: "tips", k: 0.95, out: out * 0.6 - 0.02, turn, top: 40, wave: P.back === "wavy" ? 5 : 0 }); // prettier-ignore
      strand(a, to, w, {
        k: 1.04,
        out,
        turn,
        wave: P.back === "wavy" ? 6 : 0,
        thick: P.back === "spiky" ? 0.1 : 0.085,
      });
    }
    if (P.back === "layered" || P.back === "shaggy")
      for (const [a, to, out, turn] of [
        [94, 0.3, 0.42, 12],
        [140, 0.24, 0.36, 10],
        [212, 0.26, 0.38, -10],
        [262, 0.31, 0.44, -12],
      ])
        // prettier-ignore
        strand(a, to, 0.12, { k: 1.09, out, turn });
    if (P.back === "spiky")
      for (const [a, p, l] of [
        [70, 34, 0.42],
        [120, 30, 0.5],
        [170, 34, 0.55],
        [220, 30, 0.5],
        [290, 34, 0.42],
        [20, 14, 0.4],
        [200, 12, 0.46],
      ]) {
        // prettier-ignore
        const q = on(a, p, 0.92),
          e = on(a, p + 14, 1 + l);
        hair.push(spike("hair", q, on(a, p + 2, 1.24), e, 0.15 * h));
      }
    if (P.back === "curls") {
      // rings of them, the lower ones smaller
      for (const [p, n, r, k] of [
        [14, 3, 0.19, 1.04],
        [46, 8, 0.2, 1.08],
        [78, 11, 0.19, 1.1],
        [106, 9, 0.17, 1.06],
      ])
        for (let i = 0; i < n; i++) {
          const a = p > 60 ? 62 + ((i + 0.5) * 236) / n : (i * 360) / n + p;
          if (p > 40 && p < 60 && (a % 360 < 32 || a % 360 > 328) && P.fringe !== "none") continue;
          const q = on(a, p, k);
          hair.push(ball(i % 3 === 1 ? "tips" : "hair", q, [r * h, r * 0.94 * h, r * h]));
        }
    }
    if (P.back === "mane")
      for (const [k, n, l, c1] of [
        [0.9, 15, 0.62, "tips"],
        [1.02, 13, 0.5, "hair"],
      ])
        // prettier-ignore
        for (let i = 0; i < n; i++) {
          const a = -128 + (256 * i) / (n - 1),
            sa = Math.sin(rad(a)),
            ca = Math.cos(rad(a)),
            rx = 0.4 * h * W * k,
            ry = 0.42 * h * k,
            z = (c1 === "hair" ? 0.06 : -0.08) * h,
            y0 = b + 0.5 * h;
          hair.push(lock(c1, [[sa * rx, y0 + ca * ry, z + 0.08 * h], [sa * (rx + l * 0.34 * h), y0 + ca * (ry + l * 0.34 * h), z], [sa * (rx + l * 0.6 * h), y0 + ca * (ry + l * 0.6 * h) - 0.04 * h, z - 0.2 * h]], [0, y0, -0.6 * h], 0.15 * h, 0.085 * h, { root: 0.6 })); // prettier-ignore
        }
    if (P.back === "comb")
      for (const [z, y, l, w] of [[0.3, 0.93, 0.2, 0.085], [0.17, 1.0, 0.3, 0.1], [0.0, 1.03, 0.37, 0.11], [-0.17, 0.99, 0.33, 0.1], [-0.31, 0.88, 0.25, 0.09]]) // prettier-ignore
        hair.push(limb("hair", [[0, b + (y - 0.09) * h, z * h, 0.055 * h, w * 1.25 * h], [0, b + (y + l * 0.45) * h, (z - 0.02 + z * 0.12) * h, 0.045 * h, w * h], [0, b + (y + l) * h, (z - 0.05 + z * 0.2) * h, 0.012 * h, 0.02 * h]])); // prettier-ignore
    if (P.back === "nape")
      for (const [a, l] of [[-0.16, 1.0], [0.16, 1.0], [-0.07, 0.72], [0.07, 0.72]]) // prettier-ignore
        hair.push(lock("tips", [[a * h, b + 0.84 * h, -0.2 * h], [a * 1.6 * h, b + 0.86 * h, (-0.36 - l * 0.35) * h], [a * 2.2 * h, b + 0.52 * h, (-0.4 - l * 0.62) * h]], [0, b, -0.6 * h], 0.06 * h, 0.04 * h, { root: 0.6 })); // prettier-ignore
    if (P.back === "crest")
      for (const [a, l, w] of [[0, 0.62, 0.09], [16, 0.5, 0.08], [-16, 0.5, 0.08], [32, 0.34, 0.07], [-32, 0.34, 0.07]]) // prettier-ignore
        hair.push(lock(a ? "tips" : "hair", [[0.02 * a * 0.1 * h, b + 0.92 * h, 0.08 * h], [Math.sin(rad(a)) * l * 0.6 * h, b + (0.98 + l * 0.6) * h, 0.0], [Math.sin(rad(a)) * l * 1.1 * h, b + (0.96 + l * 0.86) * h, -0.3 * h]], [0, b + 0.6 * h, 0.4 * h], w * h, 0.05 * h)); // prettier-ignore
    if (mohawk) {
      hair.push(ball("skin", [0, C[1], C[2] - 0.01 * h], [R[0] * 0.93, R[1] * 0.93, R[2] * 0.92]));
      for (let i = 0; i < 9; i++) {
        const t = i / 8,
          p = -42 + t * 158,
          at1 = (g, k) => [0, C[1] + Math.cos(rad(g)) * R[1] * k, C[2] - Math.sin(rad(g)) * R[2] * k];
        hair.push(spike(i % 2 ? "tips" : "hair", at1(p, 0.86), at1(p + 6, 1.3), at1(p + 16, 1.66 - 0.4 * Math.abs(t - 0.4)), 0.17 * h)); // prettier-ignore
      }
    }
    const FRINGE = {
      swept: [[62, 0.22, 0.13, 0.06, 6], [40, 0.42, 0.15, 0.05, 16], [18, 0.5, 0.16, 0.05, 20], [-6, 0.53, 0.16, 0.05, 20], [-30, 0.5, 0.16, 0.05, 14], [-54, 0.3, 0.14, 0.06, 2]], // prettier-ignore
      parted: [[68, 0.08, 0.14, 0.08, 4], [46, 0.36, 0.16, 0.06, 16], [22, 0.55, 0.17, 0.05, 26], [-8, 0.58, 0.15, 0.05, -22], [-32, 0.48, 0.16, 0.05, -20], [-54, 0.28, 0.15, 0.06, -8], [-72, 0.06, 0.13, 0.08, -4]], // prettier-ignore
      shaggy: [[70, 0.02, 0.13, 0.14, 4], [50, 0.32, 0.13, 0.08, 10], [28, 0.5, 0.14, 0.06, 10], [6, 0.38, 0.12, 0.05, -4], [-16, 0.52, 0.14, 0.05, -8], [-38, 0.4, 0.14, 0.06, -12], [-58, 0.16, 0.13, 0.1, -8], [-74, -0.06, 0.12, 0.16, -2]], // prettier-ignore
      straight: [[66, 0.12, 0.15, 0.02, 0], [46, 0.44, 0.15, 0.03, 0], [27, 0.47, 0.15, 0.03, 0], [9, 0.46, 0.15, 0.03, 0], [-9, 0.46, 0.15, 0.03, 0], [-27, 0.47, 0.15, 0.03, 0], [-46, 0.44, 0.15, 0.03, 0], [-66, 0.12, 0.15, 0.02, 0]], // prettier-ignore
      curtain: [[74, -0.12, 0.13, 0.1, 6], [56, 0.1, 0.16, 0.1, 18], [34, 0.36, 0.17, 0.08, 34], [-34, 0.36, 0.17, 0.08, -34], [-56, 0.1, 0.16, 0.1, -18], [-74, -0.12, 0.13, 0.1, -6]], // prettier-ignore
      side: [[66, 0.24, 0.14, 0.05, 6], [44, 0.5, 0.15, 0.04, 14], [18, 0.56, 0.16, 0.05, -14], [-4, 0.42, 0.18, 0.08, -18], [-24, 0.2, 0.19, 0.1, -10], [-44, 0.1, 0.18, 0.1, -4], [-66, 0.0, 0.14, 0.08, 0]], // prettier-ignore
      wisps: [[70, 0.12, 0.09, 0.1, 6], [38, 0.44, 0.08, 0.08, 22], [10, 0.52, 0.07, 0.07, 10], [-14, 0.46, 0.08, 0.08, -12], [-42, 0.42, 0.08, 0.08, -20], [-70, 0.1, 0.09, 0.1, -6]], // prettier-ignore
    };
    const front =
      (X.fringe && X.fringe.locks) ||
      FRINGE[P.fringe] ||
      (P.fringe === "none" && !["none", "curls", "mohawk", "mane", "crest", "comb", "nape"].includes(P.back)
        ? [[74, 0.5, 0.17, 0, 8], [48, 0.72, 0.17, 0, 10], [22, 0.8, 0.17, 0, 6], [-4, 0.82, 0.17, 0, 0], [-30, 0.79, 0.17, 0, -8], [-54, 0.7, 0.17, 0, -10], [-76, 0.5, 0.17, 0, -8]] // prettier-ignore
        : []);
    for (const [i, [a, to, w, out, turn]] of front.entries())
      strand(a, to, w, { k: i % 2 ? 1.075 : 1.045, out, turn, thick: 0.065, root: 0.3 });
    if (P.fringe === "wisps" && P.back !== "none" && P.back !== "curls")
      for (const [a, to] of [[58, 0.7], [28, 0.79], [0, 0.82], [-28, 0.79], [-58, 0.7]]) strand(a, to, 0.17, { k: 1.02, thick: 0.06 }); // prettier-ignore
    if (P.fringe === "spiky")
      for (const [a, p, l, w] of [
        [58, 60, 0.42, 0.12],
        [34, 48, 0.5, 0.14],
        [10, 42, 0.56, 0.15],
        [-14, 42, 0.52, 0.15],
        [-38, 48, 0.5, 0.14],
        [-60, 60, 0.42, 0.12],
      ])
        // prettier-ignore
        hair.push(spike("hair", on(a, p - 22, 0.92), on(a, p - 4, 1.22), on(a * 1.1, p + 4, 1 + l), w * h));
    // (the one that never lies down)
    if (any && ["shaggy", "layered", "bob"].includes(P.back) && !hatted)
      hair.push(spike("hair", on(20, 8, 0.96), on(30, 4, 1.3), [0.2 * h, C[1] + R[1] * 1.34, 0.12 * h], 0.045 * h));
    if (hair.length)
      parts.push({ name: "hair", role: "hair", of: "head", at: [0, r1(b + 0.85 * h), 0], swing: 0.4, shapes: hair });
    // what is tied
    const tuft = (path, w) => [
        lock("tips", path.map(p => [p[0] * 1.0, p[1] - 0.03 * h, p[2] + 0.04 * h]), C, w * 0.95 * h, w * 0.62 * h, { root: 0.4 }), // prettier-ignore
        lock("hair", path, C, w * h, w * 0.7 * h, { root: 0.4 }),
      ],
      band = at1 => ball("trim", at1, [0.075 * h, 0.075 * h, 0.075 * h]);
    if (P.back === "tail") {
      const Q = [[0, b + 0.78 * h, -0.46 * h], [0, b + 0.84 * h, -0.72 * h], [0, b + 0.46 * h, -0.92 * h], [0, b - 0.05 * h, -0.86 * h], [0, b - 0.52 * h, -0.62 * h]]; // prettier-ignore
      parts.push({
        name: "ponytail",
        role: "hang",
        of: "head",
        at: [0, r1(b + 0.78 * h), r1(-0.48 * h)],
        shapes: [
          band([0, b + 0.78 * h, -0.52 * h]),
          ...tuft(Q, 0.2),
          both(lock("hair", Q.slice(1).map((p, i) => [(0.06 + i * 0.05) * h, p[1] + 0.02 * h, p[2] + 0.02 * h]), C, 0.13 * h, 0.09 * h)), // prettier-ignore
        ],
      });
    }
    if (P.back === "bunches") {
      const Q = [[0.47 * h * W, b + 0.7 * h, -0.12 * h], [0.72 * h, b + 0.76 * h, -0.16 * h], [0.92 * h, b + 0.36 * h, -0.14 * h], [0.86 * h, b - 0.1 * h, -0.1 * h], [0.66 * h, b - 0.5 * h, -0.02 * h]]; // prettier-ignore
      parts.push({
        name: "bunch",
        role: "hang",
        of: "head",
        pair: true,
        at: [r1(0.47 * h * W), r1(b + 0.7 * h), r1(-0.12 * h)],
        shapes: [band([0.52 * h * W, b + 0.7 * h, -0.13 * h]), ...tuft(Q, 0.17)],
      });
    }
    const bun = (x, y, z, r) => [
      ball("tips", [x, y, z], [r * 0.92, r * 0.9, r * 0.92]),
      ring("hair", [x, y + r * 0.1, z], [r * 0.6, r * 0.6], [r * 0.48, r * 0.62], {
        turn: [x ? 0 : -50, 0, x ? -28 : 0],
      }),
      ball("hair", [x + (x ? r * 0.2 : 0), y + r * 0.45, z - (x ? 0 : r * 0.35)], r * 0.56),
    ];
    if (P.back === "buns" || P.back === "bun") {
      const two = P.back === "buns",
        at1 = two ? [0.33 * h * W, b + 0.98 * h, -0.08 * h] : [0, b + 0.98 * h, -0.34 * h];
      parts.push({
        name: "bun",
        of: "head",
        ...(two ? { pair: true } : null),
        at: at1.map(r1),
        shapes: [...bun(...at1, (two ? 0.17 : 0.22) * h), ring("trim", [at1[0] * 0.94, at1[1] - (two ? 0.1 : 0.12) * h, at1[2] + (two ? 0.02 : 0.08) * h], [(two ? 0.1 : 0.13) * h, (two ? 0.1 : 0.13) * h], [0.03 * h, 0.03 * h], { turn: [two ? 0 : -50, 0, two ? -28 : 0] })], // prettier-ignore
      });
    }
    // a braid, bead by bead, before the shoulder
    if (P.braid !== "none") {
      const one = (q, name, pair) => {
        const n = 7,
          w = 0.082 * h,
          y0 = b + 0.12 * h,
          y1 = Math.max(yW + 0.05 * u, b - 1.05 * h),
          beads = [];
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          beads.push(
            ball(
              i % 2 ? "tips" : "hair",
              [
                q * (0.45 * h * W + (i % 2 ? 0.022 : -0.022) * h),
                y0 + (y1 - y0) * t,
                0.12 * h + Math.max(0, wC * 0.72 + (over ? 0.1 : 0.03) * u - 0.12 * h) * Math.min(1, t * 2.4),
              ],
              [w, ((y0 - y1) / (n - 1)) * 0.72, w * 0.86],
              { turn: [0, 0, i % 2 ? 26 : -26] },
            ),
          );
        }
        const e = beads[n - 1].at;
        beads.push(ball("trim", [e[0], e[1] - 0.09 * h, e[2]], [w * 0.8, w * 0.5, w * 0.8]));
        beads.push(
          limb("hair", [
            [e[0], e[1] - 0.11 * h, e[2], w * 0.6],
            [e[0], e[1] - 0.22 * h, e[2] + 0.02 * h, w * 0.9],
            [e[0], e[1] - 0.38 * h, e[2], w * 0.08],
          ]),
        );
        parts.push({
          name,
          role: "hang",
          of: "head",
          ...(pair ? { pair: true } : null),
          swing: 0.4,
          at: [q * r1(0.45 * h * W), r1(y0), r1(0.12 * h)],
          shapes: beads,
        });
      };
      one(P.braid === "right" ? -1 : 1, "braid", P.braid === "both");
    }
    // ---- ears that move
    const ear = (at1, shapes) => parts.push({ name: "ear", role: "ear", of: "head", pair: true, at: at1.map(r1), shapes }),
      eo = (x, y, z) => [x * h, b + y * h, z * h],
      grow = (o, p) => p.map((v, i) => (i < 3 ? o[i] + (v - o[i]) * ek : v * ek)), // (larger, from where it is rooted)
      eared = (o, c, L, more) => limb(c, L.map(p => grow(o, [...eo(p[0], p[1], p[2]), ...p.slice(3).map(v => v * h)])), more); // prettier-ignore
    if (P.ears === "elf") {
      const o = eo(0.42 * W, 0.38, -0.02);
      ear(o, [
        eared(o, "skin", [[0.4 * W, 0.36, 0.0, 0.1, 0.045], [0.6, 0.41, -0.05, 0.115, 0.045], [0.84, 0.5, -0.12, 0.07, 0.03], [1.02, 0.58, -0.17, 0.01, 0.008]]), // prettier-ignore
        eared(o, "blush", [
          [0.5, 0.39, 0.02, 0.05, 0.02],
          [0.66, 0.435, -0.03, 0.06, 0.02],
          [0.84, 0.5, -0.085, 0.02, 0.012],
        ]),
      ]);
    }
    if (P.ears === "cat" || P.ears === "fox") {
      const t = P.ears === "fox" ? 1.52 : 1.38,
        o = eo(0.29 * W, 0.93, -0.03),
        tip = P.ears === "fox" ? { paint: [{ c: "ink", above: r1(b + (0.9 + (t - 0.9) * ek * 0.62) * h) }] } : {};
      ear(o, [
        eared(o, pelt, [[0.26 * W, 0.84, -0.03, 0.2, 0.09], [0.31 * W, 1.02, -0.03, 0.145, 0.065], [0.37 * W, t - 0.1, -0.03, 0.06, 0.035], [0.39 * W, t, -0.03, 0.01, 0.01]], tip), // prettier-ignore
        eared(o, inner, [[0.275 * W, 0.91, 0.04, 0.115, 0.03], [0.315 * W, 1.03, 0.028, 0.08, 0.02], [0.365 * W, t - 0.13, -0.0, 0.012, 0.01]]), // prettier-ignore
      ]);
    }
    if (P.ears === "bunny") {
      const o = eo(0.19 * W, 0.94, -0.04);
      ear(o, [
        eared(o, pelt, [[0.18 * W, 0.9, -0.04, 0.085, 0.06], [0.22 * W, 1.2, -0.06, 0.125, 0.055], [0.27 * W, 1.52, -0.09, 0.115, 0.05], [0.31 * W, 1.74, -0.1, 0.035, 0.025]]), // prettier-ignore
        eared(o, inner, [[0.19 * W, 1.0, 0.012, 0.04, 0.02], [0.222 * W, 1.22, -0.012, 0.072, 0.02], [0.268 * W, 1.5, -0.045, 0.06, 0.02], [0.3 * W, 1.64, -0.07, 0.012, 0.01]]), // prettier-ignore
      ]);
    }
    if (P.ears === "bear" || P.ears === "mouse") {
      const r = (P.ears === "mouse" ? 0.25 : 0.155) * ek,
        o = eo((P.ears === "mouse" ? 0.42 : 0.36) * W, P.ears === "mouse" ? 0.96 : 0.92, -0.04);
      ear(o, [
        ball(pelt, [o[0] + r * 0.3 * h, o[1] + r * 0.35 * h, o[2]], [r * h, r * h, 0.075 * h]),
        ball(
          P.ears === "mouse" ? "blush" : inner,
          [o[0] + r * 0.34 * h, o[1] + r * 0.33 * h, o[2] + 0.052 * h],
          [r * 0.66 * h, r * 0.66 * h, 0.04 * h],
        ),
      ]);
    }
    if (P.ears === "dog") {
      const o = eo(0.4 * W, 0.84, -0.03);
      ear(o, [
        eared(o, P.coat === "plain" ? pelt : "fur", [[0.36 * W, 0.86, -0.03, 0.09, 0.07], [0.53 * W, 0.78, 0.0, 0.115, 0.06], [0.6 * W, 0.5, 0.03, 0.135, 0.055], [0.565 * W, 0.24, 0.05, 0.05, 0.03]].map(q => [q[0], q[1], q[2], q[4], q[3]])), // prettier-ignore
      ]);
    }
    if (P.ears === "leaf") {
      const o = eo(0.42 * W, 0.74, -0.04),
        L1 = [[0.38 * W, 0.72, -0.04, 0.05, 0.06], [0.62, 0.78, -0.07, 0.05, 0.125], [0.86, 0.76, -0.1, 0.03, 0.075], [0.98, 0.72, -0.12, 0.008, 0.01]]; // prettier-ignore
      ear(o, [
        eared(
          o,
          pelt,
          L1.map(q => [q[0], q[1], q[2], q[4], q[3]]),
        ),
        eared(
          o,
          inner,
          L1.map((q, i) => [q[0] + (i ? 0 : 0.06), q[1], q[2] + 0.045, q[4] * 0.62, q[3] * 0.4]),
        ),
      ]);
    }
    if (P.ears === "fluff") {
      const o = eo(0.42 * W, 0.78, -0.04),
        r = 0.235 * ek * h,
        q = [o[0] + r * 0.62, o[1] + r * 0.35, o[2]];
      ear(o, [
        ball(pelt, q, [r, r * 0.95, 0.1 * h]),
        ...[-50, -10, 30, 70, 110].map(a => lock(pelt, [q, [q[0] + Math.cos(rad(a)) * r * 0.8, q[1] + Math.sin(rad(a)) * r * 0.8, q[2] + 0.03 * h], [q[0] + Math.cos(rad(a)) * r * 1.4, q[1] + Math.sin(rad(a)) * r * 1.35, q[2]]], [q[0], q[1], q[2] - h], 0.08 * h * ek, 0.06 * h)), // prettier-ignore
        ball(inner, [q[0], q[1] - r * 0.05, q[2] + 0.075 * h], [r * 0.62, r * 0.6, 0.06 * h]),
      ]);
    }
    if (P.ears === "flap") {
      const o = eo(0.42 * W, 0.6, -0.06);
      ear(o, [
        eared(o, pelt, [[0.38 * W, 0.6, -0.05, 0.2, 0.05], [0.66, 0.6, -0.1, 0.36, 0.04], [0.98, 0.52, -0.18, 0.33, 0.035], [1.16, 0.42, -0.24, 0.12, 0.02]].map(q => [q[0], q[1], q[2], q[4], q[3]])), // prettier-ignore
        eared(
          o,
          "blush",
          [
            [0.52, 0.59, -0.03, 0.18, 0.02],
            [0.74, 0.57, -0.07, 0.24, 0.02],
            [0.98, 0.5, -0.14, 0.18, 0.02],
          ].map(q => [q[0], q[1], q[2], q[4], q[3]]),
        ),
      ]);
    }
    if (P.ears === "pony") {
      const o = eo(0.2 * W, 0.92, -0.05);
      ear(o, [
        eared(o, pelt, [
          [0.19 * W, 0.9, -0.05, 0.085, 0.07],
          [0.22 * W, 1.1, -0.05, 0.095, 0.055],
          [0.25 * W, 1.3, -0.03, 0.01, 0.01],
        ]),
        eared(o, inner, [
          [0.195 * W, 0.98, 0.0, 0.045, 0.025],
          [0.22 * W, 1.1, -0.005, 0.05, 0.02],
          [0.24 * W, 1.21, -0.01, 0.01, 0.01],
        ]),
      ]);
    }
    if (P.ears === "fin") {
      const o = eo(0.44 * W, 0.46, -0.04);
      ear(o, [0.86, 0.5, 0.14].map((y, i) => eared(o, i === 1 ? "trim" : inner === "fur" ? "fur" : "blush", [[0.4 * W, 0.42 + (y - 0.5) * 0.3, -0.02, 0.05, 0.04], [0.66, 0.46 + (y - 0.5) * 0.8, -0.08, 0.075, 0.035], [0.94 - Math.abs(i - 1) * 0.1, 0.5 + (y - 0.5) * 1.15, -0.14, 0.01, 0.01]]))); // prettier-ignore
    }
    // ---- horns
    if (P.horns !== "none") {
      const x = 0.24 * h * W,
        y = b + 0.9 * h;
      if (P.horns === "unicorn")
        parts.push({
          name: "horn",
          of: "head",
          at: [0, r1(b + 0.88 * h), r1(0.26 * h)],
          shapes: [
            limb("horn", [[0, b + 0.84 * h, 0.27 * h, 0.075 * h], [0, b + 1.08 * h, 0.42 * h, 0.05 * h], [0, b + 1.42 * h, 0.6 * h, 0.008 * h]]), // prettier-ignore
            ...[0, 1, 2].map(i => ring("trim", [0, b + (0.95 + i * 0.12) * h, (0.335 + i * 0.075) * h], [(0.062 - i * 0.013) * h, (0.062 - i * 0.013) * h], [0.016 * h, 0.016 * h], { turn: [32, 0, 10] })), // prettier-ignore
          ],
        });
      else if (P.horns === "antlers")
        parts.push({
          name: "horn",
          of: "head",
          pair: true,
          at: [r1(x * 0.8), r1(y), 0],
          shapes: [
            limb("horn", [[x * 0.75, y - 0.04 * h, 0.0, 0.05 * h], [x * 1.3, y + 0.24 * h, -0.05 * h, 0.042 * h], [x * 2.1, y + 0.5 * h, -0.04 * h, 0.034 * h], [x * 2.0, y + 0.82 * h, 0.04 * h, 0.01 * h]]), // prettier-ignore
            limb("horn", [[x * 1.2, y + 0.2 * h, -0.04 * h, 0.034 * h], [x * 1.0, y + 0.4 * h, 0.1 * h, 0.026 * h], [x * 1.15, y + 0.56 * h, 0.18 * h, 0.008 * h]]), // prettier-ignore
            limb("horn", [[x * 2.05, y + 0.46 * h, -0.04 * h, 0.03 * h], [x * 2.7, y + 0.56 * h, 0.02 * h, 0.024 * h], [x * 3.0, y + 0.76 * h, 0.08 * h, 0.008 * h]]), // prettier-ignore
          ],
        });
      else if (P.horns === "feelers")
        parts.push({
          name: "horn",
          role: "hang",
          of: "head",
          pair: true,
          swing: 0.6,
          at: [r1(x * 0.6), r1(y), r1(0.16 * h)],
          shapes: [
            limb("horn", [[x * 0.6, y - 0.02 * h, 0.17 * h, 0.022 * h], [x * 0.9, y + 0.3 * h, 0.26 * h, 0.018 * h], [x * 1.6, y + 0.56 * h, 0.4 * h, 0.018 * h]]), // prettier-ignore
            ball("trim", [x * 1.7, y + 0.6 * h, 0.44 * h], 0.075 * h),
          ],
        });
      else {
        const path = {
            small: [[x, y - 0.03 * h, 0.2 * h, 0.075 * h], [x * 1.14, y + 0.17 * h, 0.24 * h, 0.05 * h], [x * 1.16, y + 0.32 * h, 0.2 * h, 0.006 * h]], // prettier-ignore
            tall: [[x, y - 0.05 * h, 0.18 * h, 0.1 * h], [x * 1.24, y + 0.22 * h, 0.24 * h, 0.085 * h], [x * 1.36, y + 0.5 * h, 0.2 * h, 0.05 * h], [x * 1.2, y + 0.76 * h, 0.08 * h, 0.006 * h]], // prettier-ignore
            curled: [[x * 1.25, y - 0.04 * h, 0.02 * h, 0.1 * h], [x * 2.1, y + 0.12 * h, -0.14 * h, 0.098 * h], [x * 2.65, y - 0.14 * h, -0.28 * h, 0.082 * h], [x * 2.65, y - 0.4 * h, -0.12 * h, 0.058 * h], [x * 2.85, y - 0.4 * h, 0.1 * h, 0.008 * h]], // prettier-ignore
          }[P.horns],
          rim = path.slice(0, 2).map((p, i) => ring("trim", [p[0] + (path[i + 1][0] - p[0]) * 0.45, p[1] + (path[i + 1][1] - p[1]) * 0.45, p[2] + (path[i + 1][2] - p[2]) * 0.45], [((p[3] + path[i + 1][3]) / 2) * 0.96, ((p[3] + path[i + 1][3]) / 2) * 0.96], [0.016 * h, 0.022 * h], { turn: [8, 0, -14] })); // prettier-ignore
        // (tips in a colour of their own, from so far up. A curled one is painted by height as well, so its bend is)
        const ys = path.map(p => p[1]),
          tipped = X.horns && { paint: [{ c: X.horns.tips, above: r1(Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * (X.horns.from || 0.5)) }] }; // prettier-ignore
        parts.push({
          name: "horn",
          of: "head",
          pair: true,
          at: [r1(x), r1(y), r1(0.18 * h)],
          shapes: [limb("horn", path, tipped), ...(P.horns === "tall" && !tipped ? rim : [])],
        });
      }
    }
    // ---- on the head
    const hat = [],
      hy = y =>
        b +
        (y +
          (P.muzzle === "frog" && !["phones", "halo", "goggles"].includes(P.hat) ? 0.19 : !hair.length ? -0.035 : 0)) *
          h, // (a frog's eyes are up there)
      bald = !hair.length,
      hr = (bald ? 0.505 : 0.575 * K) * h, // (over the hair)
      hd = (bald ? 0.49 : 0.565 * K) * h,
      hz = -0.04 * h,
      hats = {
        cap: () => [
          cloth("hat", [[hy(0.66), hr * W, hd], [hy(0.86), hr * W * 0.97, hd * 0.97], [hy(1.04), hr * W * 0.74, hd * 0.74], [hy(1.115), hr * 0.12, hd * 0.12]], { mid: [0, hz], thick: 0.05 * h, paint: P.pattern === "half" ? [] : [{ c: "cream", front: r1(0.2 * h), in: r1(0.24 * h), above: r1(hy(0.71)) }] }), // prettier-ignore
          limb("hat", [[0, hy(0.7), 0.34 * h, 0.36 * h, 0.03 * h], [0, hy(0.68), 0.62 * h, 0.35 * h, 0.028 * h], [0, hy(0.62), 0.84 * h, 0.23 * h, 0.024 * h]]), // prettier-ignore
          ball("trim", [0, hy(1.13), hz], [0.05 * h, 0.03 * h, 0.05 * h]),
        ],
        beanie: () => [
          cloth("hat", [[hy(0.72), hr * W * 1.0, hd], [hy(0.9), hr * W * 1.0, hd], [hy(1.1), hr * W * 0.76, hd * 0.76], [hy(1.2), hr * 0.14, hd * 0.14]], { mid: [0, hz], thick: 0.05 * h, pleats: 18, deep: 0.03 }), // prettier-ignore
          cloth("trim", [[hy(0.8), hr * W * 1.06, hd * 1.06], [hy(0.62), hr * W * 1.06, hd * 1.06]], { mid: [0, hz], thick: 0.07 * h, pleats: 26, deep: 0.045 }), // prettier-ignore
          ball("trim", [0, hy(1.27), hz], 0.115 * h),
        ],
        witch: () => [
          limb("hat", [[0, hy(0.76), hz, hr * W * 1.72, hd * 1.72], [0, hy(0.8), hz, hr * W * 1.68, hd * 1.68], [0, hy(0.845), hz, hr * W * 1.0, hd * 1.0]], { flat: true }), // prettier-ignore
          limb("hat", [[0, hy(0.8), hz, hr * W * 1.01, hd * 1.01], [0, hy(1.05), hz - 0.01 * h, hr * W * 0.72, hd * 0.72], [0.02 * h, hy(1.35), hz - 0.06 * h, 0.22 * h], [0.09 * h, hy(1.6), hz - 0.18 * h, 0.12 * h], [0.24 * h, hy(1.68), hz - 0.32 * h, 0.012 * h]]), // prettier-ignore
          cloth(
            "trim",
            [
              [hy(0.99), hr * W * 0.86, hd * 0.86],
              [hy(0.83), hr * W * 1.03, hd * 1.03],
            ],
            { mid: [0, hz], thick: 0.04 * h },
          ),
          block4("metal", [0, hy(0.91), hz + hd * 0.98], 0.09 * h),
        ],
        straw: () => [
          limb("hat", [[0, hy(0.77), hz, hr * W * 1.7, hd * 1.7], [0, hy(0.81), hz, hr * W * 1.66, hd * 1.66], [0, hy(0.86), hz, hr * W * 1.0, hd * 1.0]], { flat: true }), // prettier-ignore
          limb("hat", [[0, hy(0.8), hz, hr * W * 1.02, hd * 1.02], [0, hy(1.0), hz, hr * W * 0.94, hd * 0.94], [0, hy(1.14), hz, hr * W * 0.68, hd * 0.68]]), // prettier-ignore
          cloth(
            "trim",
            [
              [hy(0.98), hr * W * 0.98, hd * 0.98],
              [hy(0.85), hr * W * 1.05, hd * 1.05],
            ],
            { mid: [0, hz], thick: 0.04 * h },
          ),
        ],
        topper: () => [
          limb("hat", [[0, hy(0.87), hz, hr * W * 1.26, hd * 1.26], [0, hy(0.91), hz, hr * W * 1.28, hd * 1.28], [0, hy(0.94), hz, hr * W * 0.84, hd * 0.84]], { flat: true }), // prettier-ignore
          limb("hat", [[0, hy(0.88), hz, hr * W * 0.84, hd * 0.84], [0, hy(1.15), hz, hr * W * 0.8, hd * 0.8], [0, hy(1.5), hz, hr * W * 0.92, hd * 0.92]], { flat: true }), // prettier-ignore
          cloth(
            "trim",
            [
              [hy(1.09), hr * W * 0.85, hd * 0.85],
              [hy(0.93), hr * W * 0.88, hd * 0.88],
            ],
            { mid: [0, hz], thick: 0.04 * h },
          ),
        ],
        beret: () => [
          ball("hat", [0.08 * h, hy(1.0), hz - 0.02 * h], [hr * W * 1.16, 0.17 * h, hd * 1.14], { turn: [-6, 0, -12] }),
          cloth(
            "hat",
            [
              [hy(0.98), hr * W * 0.92, hd * 0.92],
              [hy(0.83), hr * W * 0.98, hd * 0.98],
            ],
            { mid: [0, hz], thick: 0.04 * h },
          ),
          limb("hat", [
            [0.1 * h, hy(1.13), hz, 0.03 * h],
            [0.12 * h, hy(1.24), hz - 0.02 * h, 0.022 * h],
          ]),
        ],
        crown: () => [
          cloth("metal", [[hy(1.09), hr * W * 0.7, hd * 0.7], [hy(0.92), hr * W * 0.68, hd * 0.68]], { mid: [0, hz], thick: 0.045 * h }), // prettier-ignore
          ...[0, 60, 120, 180, 240, 300].map(a => {
            const x = Math.sin(rad(a)) * hr * W * 0.68,
              z = hz + Math.cos(rad(a)) * hd * 0.68;
            return spike("metal", [x, hy(1.05), z], [x * 1.05, hy(1.18), hz + (z - hz) * 1.05], [x * 1.1, hy(1.34), hz + (z - hz) * 1.1], 0.09 * h); // prettier-ignore
          }),
          ...[0, 60, 300].map(a => ball("trim", [Math.sin(rad(a)) * hr * W * 0.72, hy(1.005), hz + Math.cos(rad(a)) * hd * 0.72], [0.045 * h, 0.05 * h, 0.045 * h])), // prettier-ignore
        ],
        halo: () => [ring("halo", [0, hy(1.34), hz], [0.32 * h, 0.32 * h], [0.045 * h, 0.04 * h], { turn: [8, 0, 0] })],
        bow: () => [
          both(limb("hat", [[0.02 * h, hy(1.06), 0.02 * h, 0.05 * h, 0.05 * h], [0.17 * h, hy(1.14), 0.02 * h, 0.13 * h, 0.075 * h], [0.32 * h, hy(1.15), 0.0, 0.15 * h, 0.04 * h]])), // prettier-ignore
          both(limb("hat", [[0.03 * h, hy(1.04), -0.02 * h, 0.03 * h, 0.03 * h], [0.12 * h, hy(0.96), -0.2 * h, 0.06 * h, 0.03 * h], [0.17 * h, hy(0.76), -0.44 * h, 0.012 * h, 0.012 * h]])), // prettier-ignore
          ball("trim", [0, hy(1.07), 0.04 * h], [0.07 * h, 0.08 * h, 0.07 * h]),
        ],
        flowers: () => {
          const o = [
            ring("horns0", [0, hy(0.82), hz], [hr * W * 0.98, hd * 0.98], [0.028 * h, 0.03 * h], { turn: [10, 0, 0] }),
          ];
          [-75, -45, -15, 15, 45, 75, 110, 150, 190, 230, 260].forEach((a, i) => {
            const x = Math.sin(rad(a)) * hr * W * 1.0,
              z = hz + Math.cos(rad(a)) * hd * 1.0,
              y = hy(0.83) - (z - hz) * 0.17,
              r = (i % 2 ? 0.075 : 0.1) * h;
            o.push(ball(["hat", "trim", "cream"][i % 3], [x, y, z], [r, r * 0.8, r]), ball("metal", [x * 1.1, y + r * 0.24, hz + (z - hz) * 1.1], r * 0.45)); // prettier-ignore
          });
          return o;
        },
        phones: () => [
          limb("hat", [-92, -60, -28, 0, 28, 60, 92].map(a => [Math.sin(rad(a)) * hr * W * 1.06, hy(0.55) + Math.cos(rad(a)) * 0.56 * h * K, 0.0, 0.045 * h, 0.05 * h])), // prettier-ignore
          both(
            limb("hat", [
              [hr * W * 0.92, hy(0.44), 0.0, 0.17 * h, 0.17 * h],
              [hr * W * 1.2, hy(0.44), 0.0, 0.18 * h, 0.18 * h],
            ]),
          ),
          both(
            limb("trim", [
              [hr * W * 1.12, hy(0.44), 0.0, 0.115 * h, 0.115 * h],
              [hr * W * 1.27, hy(0.44), 0.0, 0.1 * h, 0.1 * h],
            ]),
          ),
        ],
        goggles: () => [
          cloth(
            "hat",
            [
              [hy(0.86), hr * W * 1.0, hd * 1.0],
              [hy(0.76), hr * W * 1.03, hd * 1.03],
            ],
            { mid: [0, hz], thick: 0.04 * h },
          ),
          both(ring("metal", [0.17 * h, hy(0.83), hz + hd * 1.0], [0.115 * h, 0.115 * h], [0.032 * h, 0.05 * h], { turn: [78, 0, 0] })), // prettier-ignore
          both(ball("trim", [0.17 * h, hy(0.83), hz + hd * 1.0], [0.105 * h, 0.105 * h, 0.05 * h])),
        ],
        hood: () => {
          const c = P.top === "hoodie" || P.jacket === "none" ? "top" : JK;
          return [
            cloth(c, [[hy(1.16), 0.1 * h, 0.1 * h], [hy(1.08), hr * W * 0.8, hd * 0.8], [hy(0.8), hr * W * 1.14, hd * 1.14], [hy(0.45), hr * W * 1.17, hd * 1.16], [hy(0.12), hr * W * 0.98, hd * 1.0], [hy(-0.06), hr * W * 0.6, hd * 0.62]], { mid: [0, hz - 0.03 * h], arc: [44, 316], thick: 0.07 * h, inside: "trim" }), // prettier-ignore
            cloth(c, [[hy(1.16), 0.1 * h, 0.1 * h], [hy(1.08), hr * W * 0.8, hd * 0.8], [hy(0.93), hr * W * 1.05, hd * 1.04]], { mid: [0, hz - 0.03 * h], arc: [-46, 46], thick: 0.07 * h, inside: "trim" }), // prettier-ignore
          ];
        },
      },
      block4 = (c, [x, y, z], r) => ring(c, [x, y, z], [r, r], [r * 0.32, r * 0.4], { turn: [90, 0, 0] });
    if (P.hat !== "none") {
      hat.push(...hats[P.hat]().map(s => (s.c === "horns0" ? { ...s, c: "stem" } : s)));
      parts.push({ name: "hat", of: "head", at: [0, r1(hy(0.9)), 0], shapes: hat });
    }
    // ---- wings, a tail, and what is carried
    const zB = -width(yC)[1] - (over || P.jacket === "cape" ? 0.09 : 0.02) * u;
    if (P.jacket === "cape") {
      const e = yH * 0.3;
      parts.push({
        name: "cape",
        role: "hang",
        of: "body",
        swing: 0.35,
        at: [0, r1(yS + 0.04 * u), r1(-0.1 * u)],
        shapes: [
          cloth(JK, [[yS + 0.1 * u, 0.2 * u, 0.17 * u, 0], [yS - 0.02 * u, wS * 1.24, wC * 0.86, 0.2], [yW, wS * 1.62, wC * 1.4, 0.8], [e, wS * 1.95, wC * 1.9, 1.2]], { arc: [66, 294], pleats: 13, deep: 0.1, thick: 0.035 * u, inside: "trim" }), // prettier-ignore
          ring(JK, [0, yS + 0.11 * u, 0], [0.18 * u, 0.165 * u], [0.055 * u, 0.055 * u], { turn: [-8, 0, 0] }),
          both(ball("metal", [0.15 * u, yS + 0.05 * u, 0.15 * u], [0.045 * u, 0.045 * u, 0.03 * u])),
          limb("metal", [[-0.15 * u, yS + 0.03 * u, 0.17 * u, 0.016 * u], [0, yS - 0.02 * u, 0.21 * u, 0.016 * u], [0.15 * u, yS + 0.03 * u, 0.17 * u, 0.016 * u]]), // prettier-ignore
        ],
      });
    }
    if (P.wings !== "none") {
      const o = [0.07 * u, yS - 0.12 * u, zB],
        p = (x, y, z) => [o[0] + x * u, o[1] + y * u, o[2] - z * u],
        w = {
          bat: () => [
            // the arm and its fingers, and the skin between them: a sheet that hangs from it, scalloped below
            limb("horn", [[...p(0, 0.02, 0), 0.04 * u], [...p(0.34, 0.4, 0.12), 0.038 * u], [...p(0.62, 0.5, 0.18), 0.03 * u], [...p(1.24, 0.3, 0.2), 0.012 * u]]), // prettier-ignore
            ...[[0.62, 0.5, 1.02, -0.28], [0.6, 0.5, 0.7, -0.46], [0.34, 0.4, 0.34, -0.44]].map(([x0, y0, x1, y1], i) => limb("horn", [[...p(x0, y0, 0.18 - i * 0.02), 0.024 * u], [...p(x0 + (x1 - x0) * 0.62, y0 + (y1 - y0) * 0.45, 0.2 - i * 0.02), 0.02 * u], [...p(x1, y1, 0.16 - i * 0.02), 0.008 * u]])), // prettier-ignore
            ...[[0.02, 0.0, 0.34, 0.36, 0.34, -0.36, 0.02, -0.2], [0.34, 0.38, 0.62, 0.48, 0.7, -0.4, 0.34, -0.36], [0.6, 0.48, 0.92, 0.42, 1.0, -0.22, 0.69, -0.38], [0.9, 0.42, 1.24, 0.28, 1.18, 0.2, 1.0, -0.22]].map(([ax, ay, bx, by, cx, cy, dx, dy], i) => limb("trim", [0, 0.34, 0.68, 1].map(t => { // prettier-ignore
              const x0 = ax + (bx - ax) * t,
                hiY = ay + (by - ay) * t,
                x1 = dx + (cx - dx) * t,
                loY = dy + (cy - dy) * t + 0.17 * Math.sin(t * Math.PI),
                flat = (ay + by + cy + dy) / 4, // (nearly level, or it would lie the other way about)
                q1 = p((x0 + x1) / 2, flat + ((hiY + loY) / 2 - flat) * 0.25, 0.1 + 0.06 * Math.min(1, (x0 + x1) / 1.2) - i * 0.002);
              return [...q1, 0.012 * u, (Math.abs(hiY - loY) / 2) * u];
            }), { flat: true })), // prettier-ignore
          ],
          bird: () => [
            limb("fur", [
              [...p(0, 0, 0), 0.06 * u],
              [...p(0.34, 0.3, 0.12), 0.09 * u],
              [...p(0.74, 0.34, 0.2), 0.05 * u],
            ]),
            ...Array.from({ length: 7 }, (_, i) => {
              const t = i / 6;
              return lock("fur", [p(0.08 + t * 0.62, 0.06 + t * 0.3, 0.06 + t * 0.12), p(0.14 + t * 0.8, -0.16 + t * 0.24, 0.1 + t * 0.12), p(0.2 + t * 0.98, -0.44 + t * 0.34, 0.14 + t * 0.1)], p(0.3, 0, -2), 0.095 * u, 0.026 * u, { root: 0.6 }); // prettier-ignore
            }),
            ...Array.from({ length: 5 }, (_, i) => {
              const t = i / 4;
              return lock("trim", [p(0.06 + t * 0.56, 0.1 + t * 0.26, 0.02 + t * 0.12), p(0.12 + t * 0.66, -0.06 + t * 0.26, 0.04 + t * 0.12), p(0.16 + t * 0.76, -0.2 + t * 0.3, 0.07 + t * 0.1)], p(0.3, 0, -2), 0.09 * u, 0.024 * u, { root: 0.6 }); // prettier-ignore
            }),
          ],
          fairy: () => [
            ball("trim", p(0.42, 0.34, 0.14), [0.2 * u, 0.42 * u, 0.016 * u], { turn: [0, 12, -52] }),
            ball("fur", p(0.4, 0.33, 0.16), [0.12 * u, 0.32 * u, 0.018 * u], { turn: [0, 12, -52] }),
            ball("trim", p(0.3, -0.18, 0.12), [0.14 * u, 0.3 * u, 0.016 * u], { turn: [0, 12, -128] }),
            ball("fur", p(0.29, -0.17, 0.14), [0.08 * u, 0.21 * u, 0.018 * u], { turn: [0, 12, -128] }),
          ],
        }[P.wings]();
      parts.push({ name: "wing", role: "wing", of: "body", pair: true, at: o.map(r1), shapes: w });
    }
    if (P.back2 === "pack")
      parts.push({
        name: "pack",
        of: "body",
        at: [0, r1(yC), r1(zB)],
        shapes: [
          limb("jacket", [[0, yS + 0.02 * u, zB - 0.12 * u, 0.22 * u, 0.1 * u], [0, yC - 0.02 * u, zB - 0.15 * u, 0.27 * u, 0.15 * u], [0, yW - 0.04 * u, zB - 0.15 * u, 0.26 * u, 0.15 * u]]), // prettier-ignore
          limb("trim", [
            [0, yC - 0.05 * u, zB - 0.28 * u, 0.17 * u, 0.07 * u],
            [0, yW - 0.02 * u, zB - 0.28 * u, 0.17 * u, 0.07 * u],
          ]),
          limb("trim", [
            [0, yS + 0.09 * u, zB - 0.14 * u, 0.13 * u, 0.13 * u],
            [0, yS + 0.14 * u, zB - 0.14 * u, 0.1 * u, 0.1 * u],
          ]),
          both(limb("shoes", [[0.17 * u, yS - 0.02 * u, zB - 0.02 * u, 0.04 * u, 0.025 * u], [0.19 * u, yS + 0.08 * u, 0.0, 0.045 * u, 0.025 * u], [0.2 * u, yC, zAt(yC) * 0.9 + (over ? 0.1 : 0.03) * u, 0.042 * u, 0.022 * u], [0.22 * u, yW + 0.06 * u, 0.06 * u, 0.04 * u, 0.022 * u], [0.2 * u, yW, zB - 0.02 * u, 0.04 * u, 0.022 * u]])), // prettier-ignore
          ball("metal", [0, yC - 0.1 * u, zB - 0.37 * u], [0.03 * u, 0.03 * u, 0.02 * u]),
        ],
      });
    if (P.back2 === "sword" || P.back2 === "guitar") {
      const at1 = (t, x = 0) => [
          0.42 * u - t * 0.92 * u + x * 0.7 * u,
          yS + 0.36 * u - t * 0.95 * u - x * 0.7 * u,
          zB - 0.1 * u,
        ],
        L2 =
          P.back2 === "sword"
            ? [
                limb("shoes", [
                  [...at1(-0.05), 0.03 * u],
                  [...at1(0.14), 0.034 * u],
                ]),
                ball("trim", at1(-0.1), 0.05 * u),
                limb("metal", [
                  [...at1(0.16, -0.17), 0.035 * u],
                  [...at1(0.16, 0.17), 0.035 * u],
                ]),
                limb("jacket", [[...at1(0.2), 0.065 * u, 0.035 * u], [...at1(0.95), 0.06 * u, 0.034 * u], [...at1(1.16), 0.02 * u, 0.02 * u]]), // prettier-ignore
                limb("metal", [
                  [...at1(1.06), 0.06 * u, 0.042 * u],
                  [...at1(1.17), 0.028 * u, 0.028 * u],
                ]),
              ]
            : [
                ball("jacket", at1(0.98), [0.26 * u, 0.26 * u, 0.07 * u]),
                ball("jacket", at1(0.72), [0.2 * u, 0.2 * u, 0.066 * u]),
                ball("ink", [at1(0.84)[0], at1(0.84)[1], zB - 0.16 * u], [0.075 * u, 0.075 * u, 0.02 * u]),
                limb("shoes", [
                  [...at1(0.66), 0.035 * u, 0.03 * u],
                  [...at1(-0.12), 0.03 * u, 0.026 * u],
                ]),
                limb("trim", [
                  [...at1(-0.12), 0.055 * u, 0.028 * u],
                  [...at1(-0.28), 0.045 * u, 0.026 * u],
                ]),
              ];
      L2.push(limb("shoes", [[-0.3 * u, yW + 0.02 * u, 0.02 * u, 0.03 * u, 0.02 * u], [-0.02 * u, yC - 0.02 * u, zAt(yC) + (over ? 0.1 : 0.035) * u, 0.04 * u, 0.02 * u], [0.18 * u, yS + 0.06 * u, 0.06 * u, 0.04 * u, 0.022 * u], [0.2 * u, yS - 0.04 * u, zB - 0.02 * u, 0.03 * u, 0.02 * u]])); // prettier-ignore
      parts.push({ name: P.back2, of: "body", at: [0, r1(yC), r1(zB)], shapes: L2 });
    }
    if (P.tail !== "none") {
      const y0 = yH + 0.05 * u,
        z0 = -wH * 0.74,
        k = S.tail,
        q = (x, y, z, ...r) => [x * u * k, y0 + y * u * k, z0 - z * u * k, ...r.map(v => v * u * (0.4 + 0.6 * k))],
        tipped = P.coat === "plain" ? {} : above => ({ paint: [{ c: "fur", above: r1(above) }] }),
        tip = y => (typeof tipped === "function" ? tipped(y0 + y * u * k) : {}),
        t = {
          cat: () => [
            limb(pelt, [q(0, 0, 0, 0.06), q(0, -0.14, 0.34, 0.062), q(0, 0.1, 0.66, 0.062), q(0, 0.46, 0.62, 0.058), q(0, 0.7, 0.44, 0.05), q(0, 0.8, 0.5, 0.03)], P.coat === "stripes" ? { paint: bands("streak", y0 + 0.1 * u * k, y0 + 0.8 * u * k, 4, 0.4) } : tip(0.6)), // prettier-ignore
          ],
          devil: () => [
            limb("horn", [
              q(0, 0, 0, 0.04),
              q(0, -0.28, 0.38, 0.034),
              q(0, -0.08, 0.82, 0.028),
              q(0, 0.28, 0.82, 0.024),
            ]),
            limb("horn", [q(0, 0.24, 0.82, 0.14, 0.03), q(0, 0.36, 0.78, 0.09, 0.028), q(0, 0.54, 0.7, 0.006)]),
          ],
          fox: () => [
            limb(pelt, [q(0, 0, 0, 0.06), q(0, -0.08, 0.3, 0.17), q(0, 0.06, 0.66, 0.24), q(0, 0.42, 0.84, 0.19), q(0, 0.78, 0.78, 0.012)], { paint: [{ c: "fur", above: r1(y0 + 0.38 * u * k) }] }), // prettier-ignore
            ...[-0.5, 0.5].map(s => lock(pelt, [q(s * 0.24, 0.0, 0.4), q(s * 0.42, 0.16, 0.76), q(s * 0.3, 0.5, 0.96)], q(0, 0.1, 0.5), 0.1 * u * k, 0.05 * u * k)), // prettier-ignore
          ],
          wolf: () => [
            limb(pelt, [q(0, 0, 0, 0.06), q(0, -0.12, 0.24, 0.13), q(0, -0.36, 0.5, 0.17), q(0, -0.62, 0.62, 0.12), q(0, -0.84, 0.62, 0.012)], P.coat === "plain" ? {} : { paint: [{ c: "fur", below: r1(y0 - 0.5 * u * k) }] }), // prettier-ignore
            ...[-0.5, 0.5].map(s => lock(pelt, [q(s * 0.18, -0.14, 0.3), q(s * 0.34, -0.36, 0.52), q(s * 0.26, -0.7, 0.68)], q(0, -0.3, 0.4), 0.09 * u * k, 0.05 * u * k)), // prettier-ignore
          ],
          bunny: () => [ball("fur", q(0, 0.05, 0.12), 0.15 * u * k), ...[[0.1, 0.1], [-0.1, 0.1], [0, -0.06]].map(([x, y]) => ball("fur", q(x, 0.05 + y, 0.18), 0.09 * u * k))], // prettier-ignore
          lizard: () => [
            limb("skin", [q(0, 0.02, -0.06, 0.2), q(0, -0.16, 0.3, 0.17), q(0, -0.42, 0.72, 0.11), q(0, -0.46, 1.1, 0.06), q(0, -0.32, 1.36, 0.01)], P.coat === "stripes" ? {} : { paint: P.coat === "plain" ? [] : [{ c: "fur", below: r1(y0 - 0.5 * u * k) }] }), // prettier-ignore
          ],
          squirrel: () => [
            limb(pelt, [q(0, 0, 0, 0.07), q(0, 0.0, 0.34, 0.17), q(0, 0.4, 0.62, 0.27), q(0, 0.98, 0.6, 0.29), q(0, 1.36, 0.36, 0.2), q(0, 1.3, 0.12, 0.06)], P.coat === "plain" ? {} : { paint: [{ c: "fur", above: r1(y0 + 1.12 * u * k) }] }), // prettier-ignore
          ],
          ringed: () => [
            limb(pelt, [q(0, 0, 0, 0.06), q(0, -0.12, 0.28, 0.14), q(0, -0.06, 0.62, 0.17), q(0, 0.24, 0.86, 0.15), q(0, 0.5, 0.94, 0.02)], { paint: [0.05, 0.3, 0.55, 0.8, 1.0].flatMap((t, i) => (i % 2 ? [] : [{ c: P.coat === "bandit" ? "mark" : "fur", back: r1(z0 - (0.12 + t * 0.7) * u * k), front: r1(z0 - (0.28 + t * 0.7) * u * k) }])) }), // prettier-ignore
          ],
          lion: () => [
            limb(pelt, [q(0, 0, 0, 0.05), q(0, -0.2, 0.36, 0.04), q(0, -0.1, 0.72, 0.036), q(0, 0.22, 0.86, 0.034)]),
            limb("hair", [q(0, 0.14, 0.84, 0.04), q(0, 0.32, 0.9, 0.12), q(0, 0.56, 0.94, 0.012)]),
          ],
          horse: () => [
            lock(
              "tips",
              [q(0, 0.06, 0), q(0, 0.04, 0.26), q(0, -0.36, 0.42), q(0, -0.96, 0.4)],
              q(0, -0.4, -1),
              0.17 * u * k,
              0.11 * u * k,
              { root: 0.5 },
            ),
            ...[-1, 0, 1].map(s => lock("hair", [q(s * 0.03, 0.1, 0), q(s * 0.07, 0.08, 0.28), q(s * 0.1, -0.3, 0.46), q(s * 0.06, -0.86 + 0.08 * s, 0.44)], q(0, -0.4, -1), 0.1 * u * k, 0.08 * u * k, { root: 0.5 })), // prettier-ignore
          ],
          curl: () => [limb("skin", [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => q(Math.sin(i * 0.95) * 0.09, 0.04 + Math.cos(i * 0.95) * 0.09, 0.02 + i * 0.03, 0.036 - i * 0.0025)))], // prettier-ignore
          deer: () => [limb(pelt, [q(0, 0, 0, 0.07, 0.06), q(0, 0.1, 0.1, 0.11, 0.07), q(0, 0.3, 0.17, 0.012)]), limb("fur", [q(0, -0.02, 0.03, 0.05, 0.05), q(0, 0.04, 0.16, 0.08, 0.04), q(0, 0.24, 0.2, 0.01)])], // prettier-ignore
          bird: () => [-0.5, -0.25, 0, 0.25, 0.5].map((s, i) => lock(i % 2 ? "trim" : pelt, [q(s * 0.1, 0.02, -0.02), q(s * 0.36, -0.12, 0.3), q(s * 0.8, -0.24, 0.62)], q(0, 2, 0.3), 0.1 * u * k, 0.03 * u * k, { root: 0.6 })), // prettier-ignore
          beaver: () => [
            limb("ink2", [
              q(0, 0, 0, 0.09, 0.07),
              q(0, -0.16, 0.24, 0.17, 0.05),
              q(0, -0.26, 0.56, 0.24, 0.04),
              q(0, -0.28, 0.86, 0.13, 0.03),
            ]),
          ],
          shark: () => [
            limb("skin", [q(0, 0.02, -0.04, 0.17), q(0, -0.1, 0.36, 0.11), q(0, -0.12, 0.7, 0.05)]),
            limb("skin", [q(0, -0.14, 0.62, 0.03, 0.08), q(0, 0.2, 0.86, 0.026, 0.1), q(0, 0.5, 1.02, 0.008, 0.01)]),
            limb("skin", [
              q(0, -0.1, 0.64, 0.028, 0.07),
              q(0, -0.3, 0.78, 0.022, 0.07),
              q(0, -0.46, 0.86, 0.008, 0.01),
            ]),
          ],
          dragon: () => [
            limb("skin", [q(0, 0.02, -0.06, 0.21), q(0, -0.18, 0.32, 0.18), q(0, -0.42, 0.74, 0.12), q(0, -0.4, 1.12, 0.07), q(0, -0.2, 1.38, 0.03)]), // prettier-ignore
            ...[[0.16, 0.14, 0.13], [0.0, 0.42, 0.12], [-0.2, 0.72, 0.1], [-0.28, 1.0, 0.075]].map(([y, z, r]) => spike("horn", q(0, y - 0.06, z), q(0, y + 0.08, z + 0.04), q(0, y + 0.2, z + 0.13), r * u * k * 0.62)), // prettier-ignore
            limb("horn", [q(0, -0.26, 1.32, 0.13, 0.03), q(0, -0.1, 1.46, 0.08, 0.025), q(0, 0.08, 1.56, 0.006)]),
          ],
        }[P.tail]();
      parts.push({ name: "tail", role: "tail", of: "body", at: [0, r1(y0), r1(z0)], shapes: t.map(s => (s.paint && !s.paint.length ? (({ paint, ...o }) => o)(s) : s)) }); // prettier-ignore
    }

    // ---- the face
    // how far out something on the face can be, at a height given in heads above the chin
    const out = (x, y) => {
      const k = Math.max(0, Math.min(1, (y - 0.06) / 0.12)),
        half = y > 0.18 ? JAW[1] + (JAW[0] - JAW[1]) * Math.min(1, (y - 0.18) / 0.19) : JAW[2] + (JAW[1] - JAW[2]) * k;
      return r1(Math.min(x, half * 0.8 * h * W));
    };
    const wideEyes = animal && !["cat", "bunny"].includes(P.muzzle) ? 1.12 : 1,
      ex =
        (P.muzzle === "frog" ? 0.225 : 0.2) *
        h *
        W *
        S.apart *
        (P.muzzle === "frog" || P.muzzle === "owl" ? 1 : wideEyes),
      ey = b + (P.muzzle === "frog" ? 0.9 : 0.385 + (P.muzzle === "owl" ? 0.06 : animal ? 0.04 : 0) + 0.05 * S.low) * h,
      es = Math.max(0.4, Math.min(3, 0.115 * h * S.eyes)),
      scaled = (L, k) => L.map(([s, v, c]) => [s, v.map(n => r1(n * k)), c]),
      brow = q => (q ? [["line", q, "brow"]] : []),
      eyes = {
        at: [r1(ex), r1(ey)],
        size: r1(es),
        turn: 12,
        draw: [
          ...(P.coat === "patches"
            ? [["oval", [0.12, -0.12, 1.5, 1.72], "patch"]]
            : P.coat === "bandit"
              ? [["shape", [-1.7, 0.5, -0.6, 1.5, 1.2, 1.5, 2.5, 0.5, 2.1, -1.3, 0.6, -1.7, -1.3, -1.2], "patch"]]
              : []),
          ...EYES[P.eyes],
          ...brow(BROWS[P.brows === "raised" ? "soft" : P.brows]),
        ],
      };
    if (P.pair === "wink") eyes.other = [...SHUT, ...brow(BROWS[P.brows === "raised" ? "raised" : P.brows])];
    else if (P.pair === "odd") eyes.other = eyes.draw.map(([s, v, c]) => [s, v, c === "eye" ? "eye2" : c]);
    else if (P.brows === "raised") eyes.other = [...EYES[P.eyes], ["line", [0.24, -0.75, 2.12, 0.05, 2.42, 0.95, 2.1], "brow"]]; // prettier-ignore
    if (P.glasses === "patch") eyes.other = [["shape", [-1.2, 1.1, 1.3, 1.2, 1.05, -0.7, 0.1, -1.25, -0.95, -0.7], "ink"], ["line", [0.22, -1.1, 1.0, -2.4, 1.9], "ink"], ["line", [0.22, 1.1, 1.05, 2.2, 1.5], "ink"]]; // prettier-ignore
    const mw = Math.max(0.3, 0.082 * h * (animal ? 0.85 : 1));
    let mouth;
    if (P.mouth !== "none" && !["beak", "duck", "owl", "trunk", "raven", "hook", "dagger", "toucan", "pelican"].includes(P.muzzle))
      mouth = { at: [0, r1(b + my * h)], width: r1(mw), draw: MOUTHS[P.mouth](mw, Math.max(0.1, 0.024 * h)).map(([s, v, c]) => [s, v.map(r1), c]) }; // prettier-ignore
    const cheek = (x, y, draw, pair = true) => marks.push({ on: "head", at: [out(x, y), r1(b + y * h)], ...(pair ? { pair } : null), draw: scaled(draw, es) }), // prettier-ignore
      yE1 = (ey - b) / h;
    if (P.marks === "tears")
      cheek(ex, yE1 - 0.16 * S.eyes, [
        ["line", [0.2, -0.1, 0.5, -0.12, -0.7], "ink"],
        ["line", [0.17, 0.5, 0.45, 0.45, -0.15], "ink"],
        ["line", [0.15, -0.4, -0.05, 0.25, 0.02], "ink"],
      ]);
    if (P.marks === "blush") cheek(ex * 1.32, 0.225, [["oval", [0, 0, 0.72, 0.34], "blush"], ["line", [0.12, -0.3, -0.18, -0.12, 0.2], "white"]]); // prettier-ignore
    if (P.marks === "freckles")
      cheek(ex * 1.05, 0.24, [
        ["oval", [-0.45, 0, 0.14, 0.14], "blush"],
        ["oval", [0.05, 0.22, 0.14, 0.14], "blush"],
        ["oval", [0.5, -0.08, 0.14, 0.14], "blush"],
      ]);
    if (P.marks === "whiskers")
      cheek(
        ex * 1.45,
        0.2,
        [0.38, 0, -0.38].map((y, i) => ["line", [0.13, -0.55, y * 0.6, 0.75, y * 1.35], "ink"]),
      );
    if (P.marks === "scar") marks.push({ on: "head", at: [r1(-ex), r1(b + 0.24 * h)], draw: scaled([["line", [0.17, -0.2, 0.7, 0.2, -0.65], "blush"], ["line", [0.13, -0.32, 0.12, 0.3, 0.26], "blush"], ["line", [0.13, -0.26, -0.26, 0.4, -0.1], "blush"]], es) }); // prettier-ignore
    if (P.marks === "stripes")
      cheek(ex * 1.25, 0.225, [
        ["line", [0.24, -0.6, 0.26, 0.62, 0.34], "trim"],
        ["line", [0.24, -0.48, -0.2, 0.56, -0.12], "trim"],
      ]);
    for (const [k, c] of [["star", "trim"], ["heart", "blush"], ["bolt", "trim"]]) if (P.marks === k) marks.push({ on: "head", at: [out(ex * 1.3, 0.23), r1(b + 0.23 * h)], draw: scaled(SIGNS[k](c), es * 0.52) }); // prettier-ignore
    if (P.marks === "plaster") marks.push({ on: "head", at: [out(ex * 1.2, 0.235), r1(b + 0.235 * h)], draw: scaled([["line", [0.5, -0.6, -0.26, 0.6, 0.26], "horn"], ["oval", [0, 0, 0.2, 0.18], "blush"]], es) }); // prettier-ignore
    if (P.glasses !== "none" && P.glasses !== "patch") {
      // (small enough to leave room for the bridge between them)
      const lens = Math.min(0.145 * h * Math.max(1, S.eyes * 0.95), ex * 0.9),
        z = 0.475 * h,
        g = [],
        t = 0.019 * h,
        rim = "shoes";
      if (P.glasses === "visor")
        g.push(cloth("trim", [[ey + 0.1 * h, 0.5 * h * W, 0.5 * h], [ey, 0.52 * h * W, 0.525 * h], [ey - 0.1 * h, 0.49 * h * W, 0.49 * h]], { arc: [-72, 72], thick: 0.04 * h }), both(ball("metal", [0.5 * h * W, ey, 0.08 * h], [0.045 * h, 0.09 * h, 0.1 * h]))); // prettier-ignore
      else {
        const sq = P.glasses === "square";
        for (const q of [1, -1]) {
          if (P.glasses === "shades") g.push(ball("ink", [q * ex, ey, z - 0.012 * h], [lens * 1.12, lens * 0.9, 0.028 * h]), ball("white", [q * ex + lens * 0.35, ey + lens * 0.3, z + 0.01 * h], [lens * 0.2, lens * 0.12, 0.012 * h])); // prettier-ignore
          g.push(
            sq
              ? limb(rim, [[-1, 0.8], [0, 0.86], [1, 0.8], [1.06, 0], [0.9, -0.78], [0, -0.86], [-0.9, -0.78], [-1.06, 0], [-1, 0.8]].map(([x, y]) => [q * ex + x * lens, ey + y * lens, z, t, t])) // prettier-ignore
              : ring(rim, [q * ex, ey, z], [lens * 1.06, lens * 1.02], [t, t], { turn: [90, 0, 0] }),
          );
        }
        g.push(limb(rim, [[-ex + lens, ey + 0.1 * lens, z, t], [0, ey + 0.26 * lens, z + 0.012 * h, t], [ex - lens, ey + 0.1 * lens, z, t]])); // prettier-ignore
        g.push(both(limb(rim, [[ex + lens, ey + 0.1 * lens, z, t], [0.5 * h * W, ey + 0.02 * h, 0.22 * h, t], [0.5 * h * W, ey + 0.0 * h, -0.02 * h, t]]))); // prettier-ignore
      }
      parts.push({ name: "glasses", of: "head", at: [0, r1(ey), r1(z)], shapes: g });
    }
    // ---- only the colours that something has
    const text = JSON.stringify([parts, eyes, mouth || 0, marks]),
      used = n => text.includes('"' + n + '"'),
      shines = k => P.glow === k || P.glow === "all",
      colours = {};
    for (const n in COLOURS)
      if (used(n))
        colours[n] =
          (n === "trim" && shines("trim")) || ((n === "hair" || n === "tips") && shines("hair")) || ((n === "eye" || n === "eye2") && shines("eyes")) // prettier-ignore
            ? { c: colour[n], glow: true }
            : colour[n];
    const FIXED = {
      ink: "#1c1526",
      white: "#ffffff",
      tongue: "#e8607c",
      blush: "#f0888c",
      brow: dark(colour.hair, 0.55),

      nose: animal && lum(colour.skin) > 0.35 ? "#4a2c34" : "#1c1526",
    };
    for (const n in FIXED) if (used(n)) colours[n] = { c: FIXED[n], flat: true };
    if (used("ink2")) colours.ink2 = "#6c4c3c";
    if (used("cream")) colours.cream = "#fffaf2";
    if (used("mark")) colours.mark = "#3a3040";
    if (used("patch")) colours.patch = { c: "#3a3040", flat: true };
    if (used("streak")) colours.streak = dark(colour.skin, 0.4);
    if (used("stem")) colours.stem = "#5c9c48";
    if (used("halo")) colours.halo = { c: "#ffe88c", glow: true };
    return {
      stand: "two",
      walk,
      outline: dark(colour.hair, 0.22),
      colours,
      parts,
      eyes,
      ...(mouth ? { mouth } : null),
      ...(marks.length ? { marks } : null),
    };
  };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
    hex = v => "#" + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join(""), // prettier-ignore
    lum = c => (([r, g, b]) => (0.3 * r + 0.59 * g + 0.11 * b) / 255)(rgb(c)),
    dark = (c, k) => hex(rgb(c).map((v, i) => v * k + [16, 8, 26][i] * (1 - k)));

  // ---- somebody to begin from: what differs from what somebody is to begin with
  const START = {
    figure: { name: "Plain", size: {}, part: {} },
    chibi: { name: "Small", size: { heads: 2.5, limbs: 1.15, hands: 1.15, feet: 1.15, neck: 0.6 }, part: { eyes: "anime", face: "round" } }, // prettier-ignore
    lanky: { name: "Lanky", size: { heads: 5.2, legs: 1.1, limbs: 0.85, hands: 1.1, shoulders: 0.95 }, part: { eyes: "narrow", face: "long" } }, // prettier-ignore
    villager: { name: "Villager", size: { heads: 1.95, limbs: 1.12, hands: 1.05, feet: 1.05, neck: 0.4, shoulders: 0.92, hips: 1.08, eyes: 1.05 }, part: {} }, // prettier-ignore
    sturdy: { name: "Sturdy", size: { heads: 3.4, shoulders: 1.32, chest: 1.32, waist: 1.4, belly: 0.4, limbs: 1.4, hands: 1.3, feet: 1.25, legs: 0.9 }, part: { face: "square", eyes: "dot", brows: "thick" } }, // prettier-ignore
  };
  // ---- what somebody is: a kind sets the face, the ears, the tail, the coat and the paws, and leaves the clothes as they are. [name, muzzle, coat, ears, tail, skin, fur, and whatever else is other than BEAST]
  const BEAST = { fringe: "none", back: "none", braid: "none", beard: "none", horns: "none", wings: "none", gloves: "paws", shoes: "paws", eyes: "dot", brows: "none", mouth: "smile", marks: "none" }, // prettier-ignore
    HUMAN = { muzzle: "none", coat: "plain", ears: "plain", tail: "none", horns: "none", wings: "none", beard: "none" },
    k = (name, muzzle, coat, ears, tail, skin, fur, part, colour) => ({ name, part: { ...BEAST, muzzle, coat, ears, tail, ...part }, colour: { skin, fur, hair: skin, tips: fur, ...colour } }); // prettier-ignore
  const KINDS = {
    person: { name: "Person", part: { ...HUMAN }, person: 1 },
    elf: { name: "Elf", part: { ...HUMAN, ears: "elf" }, person: 1 },
    cateared: { name: "With cat ears", part: { ...HUMAN, ears: "cat", tail: "cat" }, person: 1 },
    imp: { name: "Imp", part: { ...HUMAN, ears: "elf", horns: "small", tail: "devil" }, person: 1 },
    cat: k("Cat", "cat", "pale", "cat", "cat", "#f0b468", "#fff4e4", { eyes: "cat", mouth: "cat", marks: "whiskers" }),
    tiger: k("Tiger", "cat", "stripes", "bear", "cat", "#f49440", "#fff4e4", {
      eyes: "cat",
      mouth: "cat",
      beard: "tufts",
    }),
    lion: k("Lion", "cat", "pale", "bear", "lion", "#ecb45c", "#fff0d0", { back: "mane", eyes: "cat", brows: "thick" }, { hair: "#b8602c", tips: "#84401f" }), // prettier-ignore
    dog: k("Dog", "dog", "pale", "dog", "cat", "#c8905c", "#fff0dc", { mouth: "tongue", neck: "bell" }),
    spotty: k("Spotted dog", "dog", "spots", "dog", "cat", "#fbf6f0", "#3c3440", { mouth: "tongue" }),
    wolf: k("Wolf", "dog", "pale", "fox", "wolf", "#7c88a4", "#f0f2f8", {
      eyes: "cool",
      beard: "tufts",
      brows: "angry",
    }),
    fox: k("Fox", "fox", "pale", "fox", "fox", "#f08038", "#fff0dc", { eyes: "cat", mouth: "smirk", beard: "tufts" }),
    raccoon: k("Raccoon", "fox", "bandit", "bear", "ringed", "#a4a0b0", "#f4f0f4", { eyes: "dot" }),
    redpanda: k("Red panda", "bear", "pale", "cat", "ringed", "#d8602c", "#fff0dc", { beard: "tufts" }),
    rabbit: k("Rabbit", "bunny", "pale", "bunny", "bunny", "#f4e0d0", "#ffffff", { mouth: "cat", marks: "blush" }),
    mouse: k("Mouse", "mouse", "pale", "mouse", "cat", "#b8b0c0", "#f8f0f4", {}),
    squirrel: k("Squirrel", "mouse", "pale", "cat", "squirrel", "#c8703c", "#fff0d8", { beard: "tufts" }),
    otter: k("Otter", "otter", "pale", "bear", "lizard", "#8c6448", "#f0dcc0", { marks: "whiskers", mouth: "open" }),
    beaver: k("Beaver", "otter", "plain", "bear", "beaver", "#a4683c", "#e8c8a0", { mouth: "smile" }),
    bear: k("Bear", "bear", "pale", "bear", "bunny", "#9c6844", "#e8c8a0", {}),
    polar: k("Polar bear", "bear", "plain", "bear", "bunny", "#f8f8fc", "#f8f8fc", { neck: "scarf" }),
    panda: k("Panda", "bear", "patches", "bear", "bunny", "#faf6f0", "#2c2834", {}),
    koala: k("Koala", "koala", "pale", "fluff", "none", "#a4a8b8", "#f4f4f8", {}),
    monkey: k("Monkey", "monkey", "socks", "bear", "cat", "#8c5c3c", "#f0cca4", { eyes: "bright", mouth: "grin" }),
    pig: k("Pig", "pig", "plain", "dog", "curl", "#f8b4bc", "#fcd4d4", { gloves: "hooves", shoes: "hooves", marks: "blush" }, { horn: "#8c5460" }), // prettier-ignore
    cow: k("Cow", "cow", "spots", "leaf", "lion", "#fbf8f4", "#3c3440", { gloves: "hooves", shoes: "hooves", horns: "small", neck: "bell" }, { hair: "#3c3440", horn: "#e8d8b8" }), // prettier-ignore
    sheep: k("Sheep", "deer", "socks", "leaf", "bunny", "#fff8ec", "#5c4c54", { gloves: "hooves", shoes: "hooves", horns: "curled", back: "curls", fringe: "none", eyes: "sleepy" }, { hair: "#fffaf0", tips: "#f0e4d4", horn: "#d8b888" }), // prettier-ignore
    goat: k("Goat", "deer", "pale", "leaf", "deer", "#d8c8b4", "#fff8ec", { gloves: "hooves", shoes: "hooves", horns: "tall", beard: "goatee" }, { horn: "#8c7460" }), // prettier-ignore
    deer: k("Deer", "deer", "pale", "leaf", "deer", "#c88850", "#fff0dc", { gloves: "hooves", shoes: "hooves", horns: "antlers", marks: "freckles", eyes: "bright" }, { horn: "#6c4c3c" }), // prettier-ignore
    horse: k("Horse", "deer", "socks", "pony", "horse", "#a8683c", "#f8ecd8", { gloves: "hooves", shoes: "hooves", back: "layered", fringe: "swept", eyes: "bright" }, { hair: "#4c302c", tips: "#302024", horn: "#4c4044" }), // prettier-ignore
    unicorn: k("Unicorn", "deer", "plain", "pony", "horse", "#fff8fc", "#fff8fc", { gloves: "hooves", shoes: "hooves", horns: "unicorn", back: "wavy", fringe: "curtain", eyes: "anime" }, { hair: "#ff9cd0", tips: "#8cc8ff", horn: "#ffe08c" }), // prettier-ignore
    elephant: k(
      "Elephant",
      "trunk",
      "plain",
      "flap",
      "lion",
      "#a8b4cc",
      "#e8ecf4",
      { eyes: "dot" },
      { hair: "#5c6484" },
    ),
    frog: k("Frog", "frog", "pale", "none", "none", "#6cbc50", "#f0f4c0", { gloves: "none", shoes: "webbed", eyes: "bright", mouth: "smile" }, { horn: "#58a444", eye: "#f0b03c" }), // prettier-ignore
    duck: k("Duck", "duck", "plain", "none", "bird", "#fffaf0", "#ffffff", { gloves: "wings", shoes: "webbed", back: "crest" }, { hair: "#fffaf0", tips: "#ffffff", horn: "#ffac38" }), // prettier-ignore
    parrot: k("Parrot", "beak", "pale", "none", "bird", "#e8485c", "#ffe08c", { gloves: "wings", shoes: "webbed", back: "crest", eyes: "bright" }, { hair: "#4c8cf0", tips: "#ffd05c", trim: "#4c8cf0", horn: "#4c4450" }), // prettier-ignore
    raven: k("Raven", "raven", "plain", "none", "bird", "#38426c", "#1c2038", { gloves: "wings", shoes: "webbed", eyes: "bright", beard: "ruff" }, { horn: "#ffc44c", eye: "#5ce4ff", trim: "#5c6ca8" }), // prettier-ignore
    toucan: k("Toucan", "toucan", "mask", "none", "bird", "#34304c", "#fffaf0", { gloves: "wings", shoes: "webbed", eyes: "bright" }, { horn: "#ff9c34", tips: "#241f36", trim: "#4cc4ec", eye: "#8c5a24" }), // prettier-ignore
    pelican: k("Pelican", "pelican", "plain", "none", "bird", "#fffaf0", "#ffffff", { gloves: "wings", shoes: "webbed", back: "crest", brows: "thick" }, { hair: "#fffaf0", tips: "#f0643c", horn: "#ffb83c" }), // prettier-ignore
    heron: k("Heron", "dagger", "pale", "none", "bird", "#8ca4c8", "#ffffff", { gloves: "wings", shoes: "webbed", back: "nape", eyes: "narrow" }, { hair: "#30344e", tips: "#30344e", horn: "#f0b43c", eye: "#ffd84c" }), // prettier-ignore
    cockerel: k("Cockerel", "hook", "pale", "none", "bird", "#f8a838", "#ffd050", { gloves: "wings", shoes: "webbed", back: "comb", eyes: "narrow", beard: "ruff" }, { hair: "#ec3c3c", tips: "#ec3c3c", horn: "#ffd050", trim: "#1f9478", eye: "#f47c20" }), // prettier-ignore
    vulture: k("Vulture", "hook", "plain", "none", "bird", "#e88c8c", "#fff4ec", { gloves: "wings", shoes: "webbed", eyes: "sleepy", beard: "ruff" }, { horn: "#d8c494", eye: "#d8c040" }), // prettier-ignore
    kingfisher: k("Kingfisher", "dagger", "pale", "none", "bird", "#2470c8", "#f88438", { gloves: "wings", shoes: "webbed", back: "crest", eyes: "saucer" }, { hair: "#22a8dc", tips: "#7ce8f8", horn: "#343850", eye: "#8c5428" }), // prettier-ignore
    owl: k("Owl", "owl", "pale", "none", "bird", "#a87c54", "#fff0d8", { gloves: "wings", shoes: "webbed", eyes: "saucer" }, { eye: "#ffb83c", horn: "#e8a040" }), // prettier-ignore
    penguin: k("Penguin", "beak", "mask", "none", "bird", "#34405c", "#ffffff", { gloves: "flippers", shoes: "webbed" }, { horn: "#ffb03c" }), // prettier-ignore
    shark: k("Shark", "shark", "pale", "none", "shark", "#6c94b8", "#f4fafc", {
      gloves: "flippers",
      eyes: "narrow",
      mouth: "none",
    }),
    axolotl: k("Axolotl", "frog", "plain", "fin", "lizard", "#ffb8cc", "#ff7ca4", { gloves: "none", eyes: "dot", marks: "blush" }, { trim: "#f0608c" }), // prettier-ignore
    lizard: k("Lizard", "dragon", "stripes", "none", "lizard", "#6cb87c", "#eaf0b4", { gloves: "claws", eyes: "cat", back: "crest", mouth: "flat" }, { hair: "#f0a03c", tips: "#e86c3c" }), // prettier-ignore
    dragon: k("Dragon", "dragon", "pale", "none", "dragon", "#3c9c74", "#f0e0a0", { gloves: "claws", eyes: "cat", horns: "tall", wings: "bat", mouth: "fangs" }, { trim: "#f0784c" }), // prettier-ignore
    robot: { name: "Robot", part: { ...BEAST, muzzle: "none", coat: "plain", ears: "none", tail: "none", eyes: "robot", mouth: "none", horns: "feelers", gloves: "mitts", shoes: "chunky", glow: "eyes" }, colour: { skin: "#c8d4e4", fur: "#8c9cb8", hair: "#8c9cb8", tips: "#5c6c8c", eye: "#5cf4e4" } }, // prettier-ignore
  };
  // the same person as another kind: what a kind says, over what they have on
  const become = (q, id) => {
    const o = clean(q),
      K = KINDS[id];
    if (!K) return o;
    const was = o.part.muzzle !== "none" || o.part.eyes === "robot";
    Object.assign(o.part, K.part);
    Object.assign(o.colour, K.colour);
    if (K.person && was) {
      // (from a beast to a person: hands, shoes, and a head of hair)
      Object.assign(o.part, {
        gloves: "none",
        shoes: "trainers",
        eyes: "anime",
        brows: "soft",
        fringe: "swept",
        back: "layered",
      });
      Object.assign(o.colour, { skin: "#ffe0cc", fur: "#fff4e8", hair: "#8c5434", tips: "#64362a" });
      if (o.part.glow === "eyes") o.part.glow = "none";
    }
    return clean(o);
  };
  // whole people: a line each, so that there is somebody to look at before anything is chosen
  const c = (skin, fur, hair, tips, eye, top, trim, jacket, legs, shoes, soles, hat, metal, horn, eye2) => ({ skin, fur, hair, tips, eye, top, trim, jacket, legs, shoes, soles, hat, metal: metal || "#ffd05c", horn: horn || "#f4e8ec", eye2: eye2 || "#4cc8d8" }); // prettier-ignore
  const CAST = {
    skater: { name: "Pixel", size: { heads: 3.2 }, part: { eyes: "anime", brows: "soft", mouth: "smirk", fringe: "shaggy", back: "shaggy", top: "hoodie", print: "bolt", legs: "baggy", shoes: "chunky", hat: "beanie", neck: "none", marks: "plaster" }, colour: c("#ffdcc4", "#ffffff", "#38d0c8", "#1c8c9c", "#f0a83c", "#40386c", "#ff6c94", "#ff9c4c", "#5c6c9c", "#f8f8ff", "#ff6c94", "#ff6c94") }, // prettier-ignore
    foxy: { name: "Ember", size: { heads: 2.9, tail: 1.25, ears: 1.15 }, part: { muzzle: "fox", coat: "pale", eyes: "cat", brows: "soft", mouth: "smirk", ears: "fox", tail: "fox", fringe: "swept", back: "short", top: "tee", jacket: "vest", neck: "bandana", legs: "trousers", shoes: "paws", gloves: "paws" }, colour: c("#f08038", "#fff0dc", "#c84c28", "#8c2c20", "#58c070", "#f4e4c8", "#e84c4c", "#3c7058", "#6c4838", "#5c3c34", "#3c2824", "#e84c4c") }, // prettier-ignore
    witch: { name: "Hazel", size: { heads: 3.1 }, part: { eyes: "bright", brows: "worried", mouth: "fang", fringe: "curtain", back: "wavy", ears: "elf", top: "long", legs: "gown", jacket: "cape", shoes: "tall", hat: "witch", marks: "freckles", neck: "choker" }, colour: c("#f8d8c0", "#fff0e0", "#e87838", "#a84420", "#58b868", "#6c4c9c", "#ffc84c", "#4c3478", "#54408c", "#3c2c50", "#241834", "#4c3478") }, // prettier-ignore
    knight: { name: "Rowan", size: { heads: 3.7, shoulders: 1.2, chest: 1.15 }, part: { face: "square", eyes: "cool", brows: "thick", mouth: "flat", fringe: "side", back: "layered", top: "armour", legs: "leggings", shoes: "tall", jacket: "cape", gloves: "gloves", back2: "sword", marks: "scar" }, colour: c("#c88c64", "#f0e0d0", "#e8e4f0", "#a8a0c0", "#5cb0f0", "#3c4870", "#e8b848", "#b83048", "#40486c", "#6c7490", "#3c3c58", "#b83048", "#c8d0e4") }, // prettier-ignore
    bunny: { name: "Clover", size: { heads: 2.6, limbs: 1.1 }, part: { muzzle: "bunny", coat: "pale", eyes: "dot", mouth: "cat", ears: "bunny", tail: "bunny", fringe: "none", back: "none", top: "none", legs: "overalls", shoes: "paws", gloves: "paws", marks: "blush", hat: "flowers" }, colour: c("#f4e0d0", "#ffffff", "#d8b8a0", "#b89078", "#5c4038", "#f0c0c8", "#ffd86c", "#8cc88c", "#5c8cd0", "#ffffff", "#f0a0b0", "#ff8ca4") }, // prettier-ignore
    robo: { name: "Unit Five", size: { heads: 2.8, limbs: 1.2, hands: 1.25, feet: 1.3 }, part: { face: "round", eyes: "robot", mouth: "none", fringe: "none", back: "none", ears: "none", horns: "feelers", top: "armour", legs: "shorts", shoes: "chunky", gloves: "mitts", hat: "phones", back2: "pack", glow: "all", print: "heart" }, colour: c("#c8d4e4", "#8c9cb8", "#5c6c8c", "#40486c", "#5cf4e4", "#8c9cb8", "#5cf4e4", "#f0a04c", "#5c6884", "#e8ecf4", "#f0a04c", "#f0a04c", "#a8b8d0") }, // prettier-ignore
    dragon: { name: "Scorch", size: { heads: 2.9, limbs: 1.15, belly: 0.35, tail: 1.2 }, part: { muzzle: "dragon", coat: "pale", eyes: "cat", mouth: "fangs", ears: "none", horns: "tall", tail: "dragon", wings: "bat", fringe: "none", back: "none", top: "none", legs: "wide", shoes: "paws", gloves: "claws", neck: "chain" }, colour: c("#3c9c74", "#f0e0a0", "#286c58", "#1c4c44", "#ffb83c", "#3c9c74", "#f0784c", "#8c4838", "#6c4468", "#40304c", "#2c2038", "#f0784c", "#ffd05c", "#f4e8c8") }, // prettier-ignore
    idol: { name: "Melody", size: { heads: 3.4 }, part: { eyes: "star", brows: "soft", mouth: "open", fringe: "straight", back: "bunches", ears: "cat", tail: "cat", top: "sailor", legs: "skirt", shoes: "boots", gloves: "half", neck: "bell", hat: "bow", marks: "blush" }, colour: c("#fff0e4", "#ffffff", "#ff9cd0", "#d868b0", "#5cc8ff", "#fff8ff", "#8c6cf0", "#ff9cd0", "#8c6cf0", "#ffffff", "#ff9cd0", "#8c6cf0") }, // prettier-ignore
    captain: { name: "Barnaby", size: { heads: 3.1, waist: 1.35, belly: 0.7, chest: 1.2, limbs: 1.15 }, part: { face: "round", eyes: "dot", brows: "thick", mouth: "smile", beard: "full", fringe: "none", back: "short", top: "sweater", jacket: "coat", legs: "trousers", shoes: "boots", hat: "cap", glasses: "patch" }, colour: c("#f8cca8", "#ffffff", "#f0ece4", "#c0b8b0", "#3c5c8c", "#f0e4d0", "#ffd05c", "#2c4474", "#3c3c54", "#5c4434", "#2c2024", "#2c4474") }, // prettier-ignore
    moth: { name: "Lumen", size: { heads: 3, ears: 1.3 }, part: { eyes: "saucer", mouth: "oh", fringe: "wisps", back: "curls", ears: "none", horns: "feelers", wings: "fairy", top: "sweater", pattern: "stripes", neck: "scarf", legs: "leggings", shoes: "bare", glow: "trim", marks: "star", coat: "socks" }, colour: c("#d8c8f0", "#8c78c0", "#fff4e0", "#d8c0a8", "#f0b03c", "#8c78c0", "#ffe88c", "#fff4e0", "#5c4c8c", "#5c4c8c", "#3c3060", "#ffe88c") }, // prettier-ignore
    punk: { name: "Riot", size: { heads: 3.6, shoulders: 1.05 }, part: { face: "sharp", eyes: "narrow", pair: "wink", brows: "angry", mouth: "tongue", back: "mohawk", fringe: "none", ears: "plain", top: "tank", print: "skull", jacket: "open", legs: "trousers", shoes: "boots", gloves: "half", back2: "guitar", neck: "choker" }, colour: c("#8c5c40", "#e0c0a0", "#7cf05c", "#38b84c", "#f05c8c", "#1c1828", "#f0f0ff", "#c02c50", "#2c2840", "#1c1828", "#f0f0ff", "#c02c50", "#d0d4e4") }, // prettier-ignore
    panda: { name: "Bao", size: { heads: 2.5, limbs: 1.3, belly: 0.8, waist: 1.35, hips: 1.2 }, part: { face: "round", muzzle: "bear", coat: "patches", eyes: "dot", mouth: "smile", ears: "bear", fringe: "none", back: "none", top: "wrap", legs: "wide", shoes: "sandals", hat: "straw", tail: "bunny" }, colour: c("#faf6f0", "#2c2834", "#2c2834", "#1c1824", "#3c2c28", "#d04c3c", "#f4e0b8", "#d04c3c", "#4c3c44", "#a87850", "#5c4030", "#e8c880") }, // prettier-ignore
  };
  // (villagers: a kind, small, with something on)
  const V = (name, kind, part, dress, size, colour) => {
    const o = become({ size: { ...START.villager.size, ...size }, part: { top: "tee", legs: "none", ...part }, walk: "bounce" }, kind); // prettier-ignore
    Object.assign(o.part, part);
    DRESSED.forEach((k1, i) => (o.colour[k1] = DRESS[dress][i]));
    Object.assign(o.colour, KINDS[kind].colour && KINDS[kind].colour.trim ? {} : null, colour);
    return { name, ...o };
  };
  // colours that go together: skin and what is on it are told apart, so that a skin can stay as it is
  const DRESS = [
    ["#5c6cc8", "#ffd864", "#f0607c", "#4a4870", "#f4f0fa", "#e05c78", "#f0607c"],
    ["#f4e8d4", "#e8604c", "#3c6c84", "#2c4458", "#e8604c", "#f4e8d4", "#e8604c"],
    ["#2c2c44", "#5cf0d8", "#7c5cf0", "#3c3c5c", "#f0f4ff", "#5cf0d8", "#7c5cf0"],
    ["#ffb0c8", "#fff4f8", "#8cc8f0", "#6c84c0", "#fff4f8", "#ff7ca4", "#8cc8f0"],
    ["#7cb86c", "#f4e8b0", "#8c5c3c", "#5c4838", "#6c4430", "#3c2820", "#d8a848"],
    ["#f0a040", "#fff0d0", "#b83c50", "#5c3048", "#40283c", "#f0a040", "#b83c50"],
    ["#e8ecf8", "#4c74e8", "#283868", "#384878", "#ffffff", "#4c74e8", "#f05858"],
    ["#8c4c9c", "#f8c858", "#40305c", "#5c3c74", "#30244c", "#f8c858", "#40305c"],
    ["#f8f0e0", "#48b0a0", "#f08868", "#6c5c70", "#48b0a0", "#f8f0e0", "#f08868"],
    ["#c03c44", "#f8f0e8", "#2c3044", "#383c54", "#1c1c2c", "#f8f0e8", "#c03c44"],
  ];
  const DRESSED = ["top", "trim", "jacket", "legs", "shoes", "soles", "hat"],
    SKINS = ["#fff0e4", "#ffe0cc", "#f8cca8", "#e8ac80", "#c88858", "#9c6040", "#6c4030", "#4c2c28", "#d8c4f4", "#b0dcc4", "#a8ccf0", "#f4b0b8"], // prettier-ignore
    FURS = [["#f08038", "#fff0dc"], ["#8c8c9c", "#f0f0f8"], ["#fff4e8", "#f0c8b0"], ["#6c4838", "#e8c8a0"], ["#2c2834", "#f4f0f8"], ["#f0c060", "#fff8e0"], ["#5c7ca8", "#e0f0ff"], ["#3c9c74", "#f0e0a0"], ["#e89cb8", "#fff0f4"]], // prettier-ignore
    HAIRS = ["#2c2430", "#5c3828", "#8c5434", "#d8a050", "#f8e0a0", "#c84c30", "#f0f0f8", "#8f5fe0", "#ff9cc8", "#5cb8f0", "#48d0b8", "#7cd05c", "#f05c6c", "#4c5cd0"]; // prettier-ignore
  const tipsOf = h1 => hex(rgb(h1).map((v, i) => v * [0.72, 0.64, 0.8][i]));
  Object.assign(CAST, {
    v1: V("Biscuit", "dog", { top: "sweater", pattern: "stripes" }, 1),
    v2: V("Marigold", "cow", { top: "tee", legs: "overalls", hat: "straw" }, 6),
    v3: V("Pudding", "bear", { top: "hoodie", print: "heart", legs: "shorts" }, 3, { belly: 0.6, waist: 1.2 }),
    v4: V("Nori", "otter", { top: "sailor", legs: "none", hat: "beret" }, 6),
    v5: V("Tofu", "rabbit", { top: "wrap", legs: "wide" }, 4),
    v6: V("Bramble", "raccoon", { top: "long", jacket: "vest", neck: "bandana", legs: "trousers" }, 4),
    v7: V("Puddle", "frog", { top: "sweater", hat: "beanie", legs: "shorts" }, 5),
    v8: V("Quill", "owl", { top: "shirt", jacket: "vest", neck: "bow", glasses: "round", legs: "trousers" }, 7),
    v9: V("Waddles", "penguin", { top: "none", neck: "scarf", hat: "beanie" }, 9, { belly: 0.7, waist: 1.25 }),
    v10: V("Peaches", "sheep", { top: "shirt", legs: "skirt", marks: "blush" }, 3),
    v11: V("Admiral", "duck", { top: "sailor", hat: "cap" }, 6),
    v12: V("Tangerine", "tiger", { top: "tank", print: "bolt", legs: "shorts", hat: "cap" }, 2),
    v13: V("Bluebell", "elephant", { top: "tee", legs: "gown", hat: "flowers" }, 3),
    v14: V("Sprout", "deer", { top: "sweater", neck: "scarf", legs: "leggings" }, 4),
    v15: V("Bubblegum", "axolotl", { top: "tee", print: "smile", legs: "wide" }, 2),
    v16: V("Chomp", "shark", { top: "hoodie", print: "skull", legs: "baggy", shoes: "chunky" }, 2),
  });
  // new clothes' colours, or a new head of hair, out of those
  const redress = (q, rnd = Math.random) => {
    const o = clean(q),
      D = DRESS[(rnd() * DRESS.length) | 0];
    DRESSED.forEach((k, i) => (o.colour[k] = D[i]));
    return o;
  };
  // somebody by chance. They are one of a kind first, person or beast, and what goes with that comes after; the sizes are near the middle, so that most of them can be looked at. keep: the pages of the builder that stay as they are, by name of part, size and colour
  const chance = (rnd = Math.random, was, keep = []) => {
    const one = L => L[(rnd() * L.length) | 0],
      some = (p, L, or = "none") => (rnd() < p ? one(L) : or),
      size = {},
      beast = rnd() < 0.6,
      kind = beast ? one(["cat", "dog", "fox", "bear", "bunny", "dragon", "beak", "pig"]) : "none";
    for (const k in SIZES) {
      const [, a, z, m] = SIZES[k],
        t = (rnd() + rnd() + rnd()) / 1.5 - 1;
      size[k] = m + (t > 0 ? z - m : m - a) * t * 0.5;
    }
    size.heads = 2.4 + rnd() * rnd() * 2.6;
    size.belly = rnd() < 0.25 ? rnd() : 0;
    size.wide = 0.94 + rnd() * 0.12;
    const bald = beast && rnd() < 0.55,
      cute = rnd() < 0.5,
      part = {
        face: one(["soft", "soft", "round", "sharp", "square", "long"]),
        muzzle: kind,
        coat: beast ? one(["pale", "pale", "mask", "socks", "stripes"]) : "plain",
        eyes: one(["bright", "anime", "anime", "cool", "narrow", "sleepy", "saucer", "dot", "cat", "star", "happy"]),
        pair: some(0.12, ["odd", "wink"], "same"),
        brows: some(0.65, ["soft", "soft", "thick", "angry", "worried", "raised"]),
        mouth: one(["smile", "smile", "smirk", "cat", "grin", "open", "fang", "tongue", "flat", "oh"]),
        beard: some(beast || cute ? 0 : 0.16, ["moustache", "goatee", "full", "long"]),
        marks: some(0.4, ["blush", "freckles", "whiskers", "scar", "stripes", "star", "plaster", "tears"]),
        fringe: bald ? "none" : one(["swept", "parted", "shaggy", "straight", "curtain", "side", "spiky", "wisps"]),
        back: bald ? "none" : one(["short", "shaggy", "layered", "bob", "long", "wavy", "tail", "bunches", "buns", "bun", "spiky", "curls"]), // prettier-ignore
        braid: some(bald ? 0 : 0.12, ["left", "right", "both"]),
        ears: { none: one(["plain", "plain", "elf", "cat"]), cat: "cat", dog: one(["dog", "fox"]), fox: "fox", bear: "bear", bunny: "bunny", dragon: one(["fin", "none", "elf"]), beak: "none", pig: "dog" }[kind], // prettier-ignore
        horns: kind === "dragon" ? one(["tall", "curled", "small"]) : some(0.14, ["tall", "small", "curled", "antlers", "unicorn", "feelers"]), // prettier-ignore
        top: one([
          "tee",
          "tee",
          "tank",
          "high",
          "long",
          "hoodie",
          "hoodie",
          "shirt",
          "sweater",
          "sailor",
          "wrap",
          "armour",
        ]),
        print: some(0.45, ["star", "heart", "bolt", "skull", "paw", "moon", "leaf", "smile", "tri"]),
        pattern: some(0.3, ["stripes", "half", "hem", "dip"], "plain"),
        jacket: some(0.4, ["open", "slid", "coat", "vest", "puffer", "cape"]),
        legs: one(["trousers", "trousers", "shorts", "wide", "baggy", "skirt", "gown", "leggings", "overalls"]),
        shoes: beast && rnd() < 0.6 ? "paws" : one(["trainers", "trainers", "chunky", "boots", "tall", "sandals"]),
        gloves: beast && rnd() < 0.6 ? "paws" : some(0.25, ["gloves", "mitts", "half"]),
        hat: some(0.4, [
          "cap",
          "beanie",
          "witch",
          "straw",
          "topper",
          "beret",
          "crown",
          "bow",
          "flowers",
          "phones",
          "goggles",
        ]),
        glasses: some(0.18, ["square", "round", "shades"]),
        neck: some(0.35, ["scarf", "choker", "tie", "bow", "bell", "chain", "bandana"]),
        tail: { none: some(0.12, ["cat", "devil"]), cat: "cat", dog: "wolf", fox: "fox", bear: "bunny", bunny: "bunny", dragon: "dragon", beak: "none", pig: "devil" }[kind], // prettier-ignore
        wings: kind === "dragon" ? some(0.6, ["bat"]) : kind === "beak" ? some(0.5, ["bird"]) : some(0.08, ["bat", "bird", "fairy"]), // prettier-ignore
        back2: some(0.14, ["pack", "sword", "guitar"]),
        glow: some(0.08, ["trim", "eyes"]),
      };
    if (part.ears === "cat" && kind === "none") part.tail = "cat";
    const hair = one(HAIRS),
      [f0, f1] = one(FURS),
      colour = {
        skin: beast ? f0 : one(SKINS.slice(0, rnd() < 0.85 ? 8 : 12)),
        fur: beast ? f1 : "#fff4e8",
        hair: beast && rnd() < 0.5 ? tipsOf(f0) : hair,
        eye: one(["#8a5fd8", "#4cb8f0", "#58c070", "#f0a83c", "#e8506c", "#6c4838", "#38c8b8"]),
        eye2: one(["#4cc8d8", "#f0c03c", "#e8509c"]),
        horn: kind === "beak" ? "#ffb03c" : one(["#f4e8ec", "#f4e8c8", "#4c4058"]),
        metal: one(["#ffd05c", "#ffd05c", "#c8d0e4"]),
      };
    colour.tips = tipsOf(colour.hair);
    // (a beast is one of KINDS, with what is by chance over it: their clothes, and now and then hair)
    let base = { size, part, colour, walk: one(Object.keys(WALKS)) };
    if (beast) {
      const id = one(Object.keys(KINDS).filter(n => !KINDS[n].person)),
        K = KINDS[id],
        hairy = !K.part.back || K.part.back === "none" ? !bald && rnd() < 0.7 : false;
      base = become(base, id);
      if (hairy) Object.assign(base.part, { fringe: part.fringe === "none" ? "swept" : part.fringe, back: one(["short", "none", "shaggy", "layered"]) }, null), Object.assign(base.colour, { hair, tips: tipsOf(hair) }); // prettier-ignore
      if (rnd() < 0.4) base.part.eyes = one(["bright", "anime", "sleepy", "cool", "dot"]);
      if (rnd() < 0.5) base.part.brows = part.brows;
      if (rnd() < 0.55) Object.assign(base.size, START.villager.size);
      if (rnd() < 0.3) base.part.legs = "none";
      if (rnd() < 0.25) {
        const [a, f] = one(FURS);
        Object.assign(base.colour, { skin: a, fur: f });
      }
    }
    const o = redress(base, rnd);
    if (was) {
      const w = clean(was);
      for (const k of keep) {
        const [where, n] = k.split(".");
        if (w[where] && n in w[where]) o[where][n] = w[where][n];
      }
    }
    return clean(o);
  };
  // what somebody starts as: one of START over what there is, or one of CAST, whole
  const start = (k, q) => {
    if (has(CAST, k)) return clean(CAST[k]);
    const o = clean(q),
      s = START[k];
    const size = {};
    for (const n in SIZES) size[n] = SIZES[n][3];
    return clean({ ...o, size: { ...size, ...s.size }, part: { ...o.part, ...s.part } });
  };
  // how somebody measures: their height, a head, the chin, the shoulders, the hips, how broad (what `build` works by; for whoever takes a picture of a part of them)
  const measure = q => {
    const { size: S } = clean(q),
      T = TALL(S.heads),
      h = T / S.heads,
      b = T - h,
      yS = b - 0.045 * b * S.neck - 0.02 * h - 0.05 * b;
    return { T, h, b, yS, yH: Math.min(0.54 * b * S.legs, yS - 0.24 * b), u: 0.5 * h + 0.17 * b };
  };
  // where the head is: how high its middle, and how wide a picture of it has to be
  const head = q => {
    const n = clean(q).size.heads,
      h = TALL(n) / n;
    return [TALL(n) - 0.5 * h, 1.7 * h];
  };
  // (the strokes of a face, for whoever draws a body of their own: easel.js)
  const FACES = { EYES, BROWS, MOUTHS };
  return { FACES, add, drop, here, KINDS, become, head, measure, SIZES, PARTS, PARTED, COLOURS, WALKS, START, CAST, DRESS, SKINS, HAIRS, clean, build, chance, start, redress, tipsOf, TALL }; // prettier-ignore
})();
