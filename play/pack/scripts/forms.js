// A character out of parts: a head, hair, ears, clothes and so on, chosen one by one, on a body whose sizes are set by hand. `build` turns such a choice into a model as shape.js takes it, so friends, saves and agents need nothing new. Every part is written in measures of the body it goes on and not in fixed numbers: that is what lets any of them go with any other, from a chibi to somebody seven heads high. Data in, data out: nothing here knows the page, and node can use it. Author: Cog.
const FORMS = (() => {
  // ---- the sizes: what a slider sets, from where to where, and what it is to begin with
  const SIZES = {
    heads: ["Heads high", 2.2, 7, 4.5, "Fewer is a bigger head"],
    legs: ["Leg length", 0.75, 1.25, 1],
    arms: ["Arm length", 0.75, 1.25, 1],
    shoulders: ["Shoulders", 0.7, 1.45, 1],
    chest: ["Chest", 0.7, 1.45, 1],
    waist: ["Waist", 0.65, 1.6, 1],
    hips: ["Hips", 0.7, 1.45, 1],
    limbs: ["Arms and legs, how thick", 0.65, 1.6, 1],
    neck: ["Neck", 0.4, 1.7, 1],
    hands: ["Hands", 0.7, 1.7, 1],
    feet: ["Feet", 0.7, 1.7, 1],
    wide: ["Head, how wide", 0.82, 1.2, 1],
    eyes: ["Eyes, how large", 0.6, 1.6, 1],
    apart: ["Eyes, how far apart", 0.75, 1.3, 1],
    low: ["Eyes, how high", -1, 1, 0],
    hair: ["Hair, how full", 0.85, 1.35, 1],
  };
  // ---- the parts: by kind, what each is called
  const PARTS = {
    face: { soft: "Soft", round: "Round", sharp: "Pointed chin", square: "Square jaw" },
    eyes: {
      bright: "Bright",
      cool: "Cool",
      narrow: "Narrow",
      sleepy: "Sleepy",
      saucer: "Huge",
      dot: "Dots",
    },
    mouth: { smile: "Smile", smirk: "Smirk", flat: "Flat", cat: "Cat", frown: "Frown" },
    marks: { none: "None", tears: "Lines under the eyes", blush: "Blush", freckles: "Freckles" },
    fringe: { swept: "Swept", parted: "Parted", shaggy: "Shaggy", straight: "Straight", none: "Off the face" },
    back: {
      short: "Short",
      shaggy: "Shaggy",
      bob: "Bob",
      long: "Long",
      tail: "Ponytail",
      bunches: "Bunches",
      none: "None",
    },
    braid: { none: "None", left: "Over the left shoulder", right: "Over the right shoulder", both: "Both sides" },
    ears: { plain: "Plain", elf: "Long and pointed", cat: "Cat", none: "None" },
    horns: { none: "None", tall: "Tall", small: "Small", curled: "Curled" },
    top: { tee: "T-shirt", tank: "No sleeves", high: "High neck, no sleeves", long: "Long sleeves", hoodie: "Hoodie" },
    jacket: { none: "None", open: "Open", slid: "Off the shoulders" },
    legs: { trousers: "Trousers", shorts: "Shorts", wide: "Wide shorts", skirt: "Skirt", leggings: "Leggings" },
    shoes: { trainers: "Trainers", chunky: "Chunky", boots: "Boots", bare: "Barefoot" },
    tail: { none: "None", cat: "Cat", devil: "Pointed", fox: "Fox" },
    extra: { none: "None", glasses: "Glasses", scarf: "Scarf", choker: "Choker" },
  };
  const PARTED = {
    face: "Face",
    eyes: "Eyes",
    mouth: "Mouth",
    marks: "On the face",
    fringe: "Hair in front",
    back: "Hair behind",
    braid: "Braid",
    ears: "Ears",
    horns: "Horns",
    top: "Top",
    jacket: "Jacket",
    legs: "Legs",
    shoes: "Shoes",
    tail: "Tail",
    extra: "And also",
  };
  const COLOURS = {
    skin: ["Skin", "#ffd9c4"],
    hair: ["Hair", "#8f5fe0"],
    tips: ["Hair underneath", "#6b3fb8"],
    eye: ["Eyes", "#8a5fd8"],
    horn: ["Horns", "#f4e8ec"],
    top: ["Top", "#4a4460"],
    trim: ["Trim", "#6fe8dc"],
    jacket: ["Jacket", "#8a58d8"],
    legs: ["Legs", "#463f58"],
    shoes: ["Shoes", "#3e3850"],
    soles: ["Soles", "#f2eef6"],
  };
  const WALKS = { stroll: "Easy", bounce: "Springy", slouch: "Slouching", strut: "Strutting", stomp: "Stomping" };
  // ---- somebody to begin from
  const START = {
    chibi: {
      name: "Chibi",
      size: { heads: 2.5, limbs: 1.15, hands: 1.2, feet: 1.2, neck: 0.6, eyes: 1.15 },
      part: { eyes: "saucer", face: "round" },
    },
    figure: { name: "Figure", size: { heads: 4.5, hands: 1.15, feet: 1.15 }, part: {} },
    lanky: {
      name: "Lanky",
      size: { heads: 5.5, legs: 1.1, limbs: 0.85, shoulders: 0.95, hips: 0.88, hands: 1.1 },
      part: { eyes: "narrow", face: "sharp" },
    },
    sturdy: {
      name: "Sturdy",
      size: { heads: 3.8, shoulders: 1.3, chest: 1.3, waist: 1.35, limbs: 1.4, hands: 1.35, feet: 1.25, legs: 0.9 },
      part: { face: "square", back: "short", fringe: "none", eyes: "dot" },
    },
  };

  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k),
    held = (v, a, b, or) => (typeof v === "number" && v >= a && v <= b ? Math.round(v * 100) / 100 : or);
  // a choice as it is kept: what is unknown goes, what is missing is as it is to begin with
  const clean = q => {
    const o = q && typeof q === "object" ? q : {},
      of = k => (o[k] && typeof o[k] === "object" ? o[k] : {}),
      size = {},
      part = {},
      colour = {};
    for (const k in SIZES) size[k] = held(has(of("size"), k) ? o.size[k] : NaN, SIZES[k][1], SIZES[k][2], SIZES[k][3]);
    for (const k in PARTS)
      part[k] = has(of("part"), k) && has(PARTS[k], o.part[k]) ? o.part[k] : Object.keys(PARTS[k])[0];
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
      ["oval", [0, 0, 0.78, 1.12], "white"],
      ["oval", [-0.04, -0.06, 0.62, 0.98], "eye"],
      ["oval", [-0.04, 0.05, 0.34, 0.6], "ink"],
      ["glint", [0.2, 0.46, 0.24, 0.28], "white"],
      ["glint", [-0.24, -0.52, 0.13, 0.13], "white"],
      ["line", [0.32, -0.84, 0.62, -0.4, 1.1, 0.2, 1.2, 0.76, 0.86, 1.14, 0.42], "ink"],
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
  };

  // ---- the model
  // from the ground to the crown, without hair: less for a big head, because shape.js makes what is large out of more triangles, and there is a most
  const TALL = heads => 25 * Math.min(1, Math.sqrt(heads / 4.8));
  const build = raw => {
    const { size: S, part: P, colour, walk } = clean(raw),
      T = TALL(S.heads),
      h = T / S.heads,
      b = T - h, // how high the chin is
      u = 0.5 * h + 0.16 * b, // how broad things are: with the head, and a little with the height
      r1 = v => Math.round(v * 100) / 100,
      neck = 0.055 * b * S.neck + 0.03 * h,
      yS = b - neck - 0.045 * b, // the shoulders,
      yH = Math.min(0.53 * b * S.legs, yS - 0.24 * b), // the hips,
      yW = yH + (yS - yH) * 0.42, // the waist
      wS = 0.44 * u * S.shoulders,
      wC = 0.38 * u * S.chest,
      wW = 0.285 * u * S.waist,
      wH = 0.37 * u * S.hips,
      deep = 0.66,
      L = 0.118 * u * S.limbs, // an arm
      G = 0.18 * u * S.limbs, // a thigh
      xL = Math.max(0.2 * u * S.hips, G * 1.02), // where a leg is
      ankle = Math.min(0.2, 0.06 + (0.1 * u * S.feet) / yH);
    const limb = (c, path, more) => ({
        shape: "limb",
        c,
        // (two points in one place make no limb: at the ends of the sizes they can come together, and the later one goes)
        path: path
          .map(p => p.map((v, i) => (i > 2 ? Math.max(0.03, r1(v)) : r1(v))))
          .reduce((L, p) => {
            const q = L.at(-1);
            if (!q || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.06) L.push(p);
            return L;
          }, []),
        ...more,
      }),
      ball = (c, at, r, more) => ({ shape: "ball", c, at: at.map(r1), r: r.map ? r.map(r1) : r1(r), ...more }),
      ring = (c, at, r, thick, more) => ({
        shape: "ring",
        c,
        at: at.map(r1),
        r: r.map(r1),
        thick: thick.map(r1),
        ...more,
      }),
      parts = [];

    // ---- trunk
    const trunk = (c, from, to, w = 1) => {
        const all = [
          [yH - 0.1 * u, wH * 0.8, wH * 0.8 * deep, 0],
          [yH + 0.04 * u, wH, wH * 0.74, -0.02 * u],
          [yW, wW, wW * 0.76, 0],
          [(yW + yS) / 2 + 0.03 * u, wC, wC * 0.7, 0.02 * u],
          [yS, wC * 0.9, wC * 0.56, 0],
          [yS + 0.09 * u, wC * 0.5, wC * 0.42, -0.01 * u],
        ];
        return limb(
          c,
          all.slice(from, to).map(([y, x, d, z]) => [0, y, z, x * w, d * w]),
        );
      },
      body = [trunk("top", 0, 6)];
    body.push(
      limb("skin", [
        [0, yS, -0.01 * u, 0.13 * u],
        [0, b - neck * 0.3, 0, 0.115 * u],
        [0, b + 0.12 * h, 0.01 * h, 0.115 * u],
      ]),
    );
    if (P.top === "high")
      body.push(
        limb(
          "top",
          [
            [0, yS + 0.02 * u, -0.01 * u, 0.17 * u],
            [0, yS + 0.09 * u, 0, 0.145 * u],
            [0, b - 0.01 * h, 0, 0.14 * u],
          ],
          {
            flat: true,
            paint: [{ c: "trim", above: r1(b - 0.05 * h), below: r1(b - 0.025 * h) }],
          },
        ),
      );
    if (P.top === "high" || P.top === "tank") {
      // a sign on the chest: a triangle that shines
      const y = (yW + yS) / 2 + 0.16 * u,
        z = wC * 0.7 + 0.035 * u,
        t = 0.018 * u;
      for (const [p, q] of [
        [
          [-0.09, 0.05],
          [0.09, 0.05],
        ],
        [
          [0.09, 0.05],
          [0, -0.09],
        ],
        [
          [0, -0.09],
          [-0.09, 0.05],
        ],
      ])
        body.push(
          limb("trim", [
            [p[0] * u, y + p[1] * u, z, t],
            [q[0] * u, y + q[1] * u, z, t],
          ]),
        );
    }
    if (P.top === "hoodie") {
      body.push(trunk("top", 1, 5, 1.12));
      body.push(
        ring("top", [0, yS + 0.09 * u, -0.06 * u], [0.24 * u, 0.22 * u], [0.09 * u, 0.09 * u], { turn: [-16, 0, 0] }),
      );
      body.push({
        ...limb("trim", [
          [0.08 * u, yS + 0.02 * u, wC * 0.62 + 0.015 * u, 0.016 * u],
          [0.09 * u, yS - 0.2 * u, wC * 0.78 + 0.015 * u, 0.016 * u],
        ]),
        both: true,
      });
    }
    if (P.jacket === "open") {
      const e = 1.14;
      body.push({
        ...limb(
          "jacket",
          [
            [wC * 0.62, yS + 0.05 * u, 0.02 * u, wC * 0.36, wC * 0.62],
            [wC * 0.66, (yW + yS) / 2, 0.02 * u, wC * 0.44, wC * 0.8],
            [wW * 0.8, yW, 0, wW * 0.44, wW * 0.92],
            [wH * 0.7, yH + 0.08 * u, -0.01 * u, wH * 0.42, wH * 0.84],
          ],
          { flat: true },
        ),
        both: true,
      });
      body.push(
        limb(
          "jacket",
          [
            [0, yS + 0.05 * u, -wC * 0.3, wC * 0.8, wC * 0.34],
            [0, yW, -wW * 0.42, wW * e, wW * 0.44],
            [0, yH + 0.08 * u, -wH * 0.42, wH * e, wH * 0.44],
          ],
          { flat: true },
        ),
      );
      body.push(
        ring("trim", [0, yS + 0.1 * u, -0.02 * u], [0.24 * u, 0.2 * u], [0.05 * u, 0.045 * u], { turn: [14, 0, 0] }),
      );
    }
    if (P.jacket === "slid") {
      // (it sags behind the waist from one elbow to the other)
      const y = yW + 0.02 * u,
        z = Math.max(wC * 0.72, wH * 0.8);
      body.push(
        limb("jacket", [
          [-wS * 1.02, y + 0.06 * u, -wC * 0.42, 0.07 * u, 0.13 * u],
          [-wC * 0.7, y - 0.02 * u, -z, 0.075 * u, 0.2 * u],
          [0, y - 0.07 * u, -z - 0.05 * u, 0.08 * u, 0.24 * u],
          [wC * 0.7, y - 0.02 * u, -z, 0.075 * u, 0.2 * u],
          [wS * 1.02, y + 0.06 * u, -wC * 0.42, 0.07 * u, 0.13 * u],
        ]),
      );
    }
    // ---- what goes round the hips
    if (P.legs === "skirt") {
      const y0 = yH + 0.14 * u,
        y1 = yH - 0.34 * u;
      body.push(
        limb(
          "legs",
          [
            [0, y0, 0, wW * 1.08 + 0.02 * u, wW * 0.86],
            [0, yH - 0.04 * u, 0, wH * 1.18, wH * 1.0],
            [0, y1, 0, wH * 1.55, wH * 1.35],
          ],
          { flat: true, paint: [{ c: "trim", below: r1(y1 + 0.05 * u) }] },
        ),
      );
    } else {
      body.push(
        limb("legs", [
          [0, yH - 0.13 * u, 0, wH * 0.78, wH * 0.62],
          [0, yH + 0.02 * u, -0.01 * u, wH * 1.05, wH * 0.8],
          [0, yH + 0.17 * u, 0, wW * 1.0 + 0.02 * u + (wH - wW) * 0.35, wW * 0.8 + 0.02 * u],
        ]),
      );
      body.push(
        limb(
          "shoes",
          [
            [0, yH + 0.13 * u, 0, wW + (wH - wW) * 0.5 + 0.03 * u, wW * 0.86 + 0.02 * u],
            [0, yH + 0.2 * u, 0, wW + (wH - wW) * 0.4 + 0.03 * u, wW * 0.84 + 0.02 * u],
          ],
          { flat: true, paint: [{ c: "soles", in: r1(0.04 * u), front: 0 }] },
        ),
      );
    }
    if (P.extra === "scarf") {
      body.push(ring("trim", [0, b - neck * 0.75, 0], [0.19 * u, 0.19 * u], [0.085 * u, 0.085 * u]));
      body.push(
        limb(
          "trim",
          [
            [0.1 * u, yS + 0.04 * u, 0.2 * u, 0.06 * u, 0.03 * u],
            [0.13 * u, yS - 0.14 * u, wC * 0.76 + 0.03 * u, 0.075 * u, 0.03 * u],
            [0.13 * u, yS - 0.36 * u, wC * 0.74 + 0.03 * u, 0.08 * u, 0.025 * u],
          ],
          { flat: true },
        ),
      );
    }
    if (P.extra === "choker")
      body.push(
        ring("shoes", [0, b - neck * 0.55, 0], [0.125 * u, 0.125 * u], [0.03 * u, 0.028 * u]),
        ball("trim", [0, b - neck * 0.75, 0.15 * u], 0.03 * u),
      );
    parts.push({ name: "body", at: [0, r1(yH + 0.1 * u), 0], shapes: body });

    // ---- arms: they hang a little out from the body
    const long = (yS - yH) * 1.02 * S.arms + 0.02 * b,
      yE = yS - long * 0.5,
      yR = yS - long,
      xA = wS - L * 0.4,
      xE = xA + 0.09 * u,
      xR = xA + 0.15 * u,
      H = 0.125 * u * S.hands,
      arm = [
        limb("skin", [
          ...(P.top === "tee" || P.top === "long" || P.top === "hoodie" || P.jacket === "open"
            ? []
            : [
                [xA - L * 0.6, yS + L * 0.05, 0, L * 1.05],
                [xA + L * 0.25, yS - L * 0.9, 0, L * 1.05],
              ]),
          [xE, yE, 0, L * 0.84],
          [xE + 0.03 * u, yE - long * 0.16, 0.01 * u, L * 0.86],
          [xR, yR, 0.03 * u, L * 0.62],
        ]),
        limb("skin", [
          [xR, yR + H * 0.2, 0.03 * u, H * 0.5, H * 0.6],
          [xR + H * 0.1, yR - H * 0.7, 0.035 * u, H * 0.62, H * 0.95],
          [xR, yR - H * 1.6, 0.045 * u, H * 0.52, H * 0.85],
          [xR - H * 0.2, yR - H * 2.15, 0.05 * u, H * 0.3, H * 0.5],
        ]),
        limb("skin", [
          [xR - H * 0.05, yR - H * 0.4, 0.03 * u + H * 0.6, H * 0.32],
          [xR - H * 0.2, yR - H * 1.05, 0.03 * u + H * 1.15, H * 0.3],
          [xR - H * 0.3, yR - H * 1.5, 0.03 * u + H * 1.2, H * 0.2],
        ]),
      ],
      sleeve = (c, w, to, flare = 1) => {
        const down = [
          [xA - L * 0.7, yS + L * 0.1, 0, L * 1.05 * w],
          [xA + L * 0.3, yS - L * 0.95, 0, L * 1.1 * w],
        ];
        if (to > 0.6) down.push([xE, yE, 0, L * 1.0 * w], [xE + 0.02 * u, yE - long * 0.14, 0.005 * u, L * 1.02 * w]);
        const t = to > 0.6 ? to : Math.max(to, 0.3);
        down.push([xA + (xR - xA) * t, yS - long * t, 0.03 * u * t * t, L * 0.95 * w * flare]);
        arm.push(ball(c, [xA - L * 0.25, yS - L * 0.35, 0], [L * 1.2 * w, L * 1.12 * w, L * 1.12 * w]));
        return limb(c, down, { flat: true });
      };
    if (P.top === "tee") arm.push(sleeve("top", 1.22, 0.36, 1.15));
    if (P.top === "long") arm.push(sleeve("top", 1.16, 0.93, 0.95));
    if (P.top === "hoodie") arm.push(sleeve("top", 1.42, 0.93, 0.85));
    if (P.jacket === "open") arm.push(sleeve("jacket", 1.5, 0.92, 1));
    if (P.jacket === "slid") {
      const w = L * 1.75,
        y0 = yS - long * 0.34;
      arm.push(
        limb(
          "jacket",
          [
            [xE - 0.02 * u, y0, -0.01 * u, w * 1.18, w * 1.3],
            [xE, yE + long * 0.06, 0, w * 0.98, w * 1.05],
            [xE + 0.02 * u, yE - long * 0.06, 0, w * 1.06, w * 1.12],
            [xE + 0.03 * u, yE - long * 0.2, 0.01 * u, w * 0.9, w * 0.98],
            [xR, yS - long * 0.86, 0.02 * u, w * 0.98, w * 1.02],
          ],
          { flat: true },
        ),
      );
      arm.push(
        limb("trim", [
          [xE + w * 1.1, y0 - 0.07 * u, 0, 0.02 * u, 0.05 * u],
          [xE + 0.02 * u + w * 1.0, yE - long * 0.03, 0, 0.02 * u, 0.05 * u],
          [xE + 0.03 * u + w * 0.86, yE - long * 0.2, 0.01 * u, 0.02 * u, 0.05 * u],
        ]),
      );
      arm.push(
        ring("jacket", [xE - 0.02 * u, y0, -0.01 * u], [w * 1.12, w * 1.24], [0.045 * u, 0.06 * u], {
          turn: [0, 0, -14],
        }),
      );
    }
    parts.push({ name: "arm", role: "arm", of: "body", at: [r1(xA), r1(yS - L * 0.3), 0], elbow: r1(yE), shapes: arm });

    // ---- legs, straight down
    const yK = yH * 0.52,
      yA = yH * ankle,
      F = 0.18 * u * S.feet,
      bare = P.shoes === "bare",
      covered = P.legs === "trousers" || P.legs === "leggings",
      leg = [
        limb("skin", [
          ...(covered
            ? []
            : [
                [xL, yH * 0.82, 0, G],
                [xL, yK, 0, G * 0.68],
              ]),
          [xL, yH * 0.36, -0.01 * u, G * 0.7],
          [xL, Math.max(yA, F * 0.6), -0.01 * u, G * 0.44],
        ]),
      ],
      cloth = (w0, w1, w2, to) => {
        const y = yH * (1 - to),
          path = [
            [xL * 0.96, yH + 0.03 * u, 0, G * w0],
            [xL, yH * 0.82, 0, G * w0 * 1.02],
          ];
        if (to > 0.55) path.push([xL, yK, 0, G * w1]);
        path.push([xL, y, 0, G * w2]);
        leg.push(ball("legs", [xL * 0.96, yH - 0.01 * u, 0], [G * w0 * 1.02, G * w0, G * w0 * 1.02]));
        return limb("legs", path, { flat: true });
      };
    if (P.legs === "trousers") leg.push(cloth(1.1, 0.96, 0.86, 0.86));
    if (P.legs === "leggings") leg.push(cloth(1.04, 0.74, 0.52, 0.86));
    if (P.legs === "shorts") leg.push(cloth(1.12, 1, 1.12, 0.3));
    if (P.legs === "wide") leg.push(cloth(1.16, 1.3, 1.36, 0.57));
    const toe = (c, w, y) =>
      limb(c, [
        [xL, y, -F * 0.62, F * 0.42 * w, F * 0.5],
        [xL, y * 1.06, 0, F * 0.6 * w, F * 0.62],
        [xL + F * 0.06, y * 0.9, F * 0.95, F * 0.68 * w, F * 0.5],
        [xL + F * 0.08, y * 0.74, F * 1.6, F * 0.42 * w, F * 0.32],
      ]);
    if (bare) leg.push(toe("skin", 0.86, F * 0.42));
    else {
      const thick = P.shoes === "chunky" ? 0.42 : 0.2,
        w = P.shoes === "chunky" ? 1.2 : 1.04;
      leg.push(toe("shoes", w, F * (0.52 + thick * 0.8)));
      leg.push(
        limb(
          "soles",
          [
            [xL + F * 0.04, 0, F * 0.42, F * 0.68 * w, F * 1.32],
            [xL + F * 0.04, F * thick, F * 0.42, F * 0.72 * w, F * 1.36],
          ],
          { flat: true },
        ),
      );
      const top = P.shoes === "boots" ? Math.min(yH * 0.4, F * 3) : F * (P.shoes === "chunky" ? 1.75 : 1.3);
      leg.push(
        limb(
          "shoes",
          [
            [xL, F * 0.6, -F * 0.05, F * 0.6 * w, F * 0.72],
            [xL, F * 1.05, -F * 0.04, Math.max(F * 0.52, G * 0.56), Math.max(F * 0.6, G * 0.6)],
            [
              xL,
              top,
              -F * 0.02,
              Math.max(F * 0.5, G * (P.shoes === "boots" ? 0.86 : 0.6)),
              Math.max(F * 0.56, G * (P.shoes === "boots" ? 0.9 : 0.64)),
            ],
          ],
          { flat: true },
        ),
      );
      if (P.shoes === "chunky")
        leg.push(
          limb("jacket", [
            [xL - F * 0.74, F * 0.85, F * 0.45, F * 0.3, F * 0.14],
            [xL - F * 0.42, F * 1.4, F * 0.55, F * 0.3, F * 0.14],
            [xL + F * 0.46, F * 1.4, F * 0.55, F * 0.3, F * 0.14],
            [xL + F * 0.8, F * 0.85, F * 0.45, F * 0.3, F * 0.14],
          ]),
        );
      if (P.shoes === "boots")
        leg.push(
          limb(
            "trim",
            [
              [xL, top - F * 0.3, 0, G * 0.92 + 0.01 * u],
              [xL, top - F * 0.05, 0, G * 0.92 + 0.01 * u],
            ],
            { flat: true },
          ),
        );
    }
    parts.push({
      name: "leg",
      role: "leg",
      of: "body",
      at: [r1(xL), r1(yH), 0],
      knee: 0.52,
      ankle: r1(ankle),
      shapes: leg,
    });

    // ---- the head: a skull, and a jaw that says what sort of face it is
    const W = S.wide,
      JAW = {
        soft: [0.44, 0.36, 0.23, 0.1],
        round: [0.46, 0.41, 0.3, 0.16],
        sharp: [0.43, 0.33, 0.18, 0.05],
        square: [0.44, 0.4, 0.31, 0.2],
      }[P.face],
      head = [
        ball("skin", [0, b + 0.56 * h, -0.02 * h], [0.46 * h * W, 0.44 * h, 0.46 * h]),
        limb("skin", [
          // (its middle leans forward in a straight line, so the front of it stays upright down to the chin: rounder, and the sun leaves the lower half of a face in the shade)
          [0, b + 0.6 * h, 0.0, 0.45 * h * W, 0.44 * h],
          [0, b + 0.38 * h, 0.06 * h, JAW[0] * h * W, 0.39 * h],
          [0, b + 0.21 * h, 0.107 * h, JAW[1] * h * W, 0.33 * h],
          [0, b + 0.08 * h, 0.142 * h, JAW[2] * h * W, 0.26 * h],
          [0, b + 0.015 * h, 0.16 * h, JAW[3] * h * W, 0.17 * h],
        ]),
        ball("skin", [0, b + 0.27 * h, 0.425 * h], [0.022 * h, 0.028 * h, 0.03 * h]),
      ];
    if (P.ears === "plain")
      head.push({
        ...ball("skin", [0.46 * h * W, b + 0.38 * h, -0.02 * h], [0.05 * h, 0.1 * h, 0.075 * h]),
        both: true,
      });
    parts.push({ name: "head", role: "head", of: "body", at: [0, r1(b - neck * 0.2), 0], shapes: head });

    // ---- hair: locks that run over the skull from the crown. a: degrees round (0 in front, 90 its left, 180 behind); to: how far down, in heads above the chin; out: how far its end stands off
    const K = S.hair,
      C = [0, b + 0.58 * h, -0.03 * h],
      R = [0.5 * h * W * K, 0.47 * h * (0.5 + K / 2), 0.5 * h * K],
      on = (a, p, m = 1) => [
        C[0] + Math.sin((a * Math.PI) / 180) * Math.sin(p) * R[0] * m,
        C[1] + Math.cos(p) * R[1] * m,
        C[2] + Math.cos((a * Math.PI) / 180) * Math.sin(p) * R[2] * m,
      ],
      hair = [],
      lock = (a, to, w, { c = "hair", out = 0, drift = 0, m = 1, thick = 0.05, root = 0.12 } = {}) => {
        const y = b + to * h,
          e = on(a + drift, Math.PI / 2, m + out),
          s = on(a + drift * 0.6, Math.PI / 2, m + out * 0.15),
          // (a lock lies flat on the skull: broad across it in front and behind, broad from front to back at the side)
          sn = Math.sin((a * Math.PI) / 180),
          cs = Math.cos((a * Math.PI) / 180),
          flat = (q, d) => [Math.hypot(q * cs, d * sn), Math.hypot(d * cs, q * sn)],
          path = [
            [...on(a * 0.7, root, m), ...flat(w * h * 0.5, thick * h)],
            [...on(a, 0.85, m), ...flat(w * h, thick * h * 1.1)],
          ],
          low = y < C[1] - 0.04 * h;
        if (low)
          path.push(
            [...on(a + drift * 0.3, 1.45, m), ...flat(w * h, thick * h)],
            [s[0], (C[1] + y) / 2 - 0.02 * h, s[2], ...flat(w * h * 0.85, thick * h * 0.9)],
          );
        else path.push([...on(a + drift * 0.6, 1.3, m), ...flat(w * h * 0.75, thick * h * 0.8)]);
        path.push([
          low ? e[0] : on(a + drift, 1.5, m)[0],
          y,
          low ? e[2] : on(a + drift, 1.5, m + 0.03)[2],
          w * h * 0.08,
          thick * h * 0.4,
        ]);
        hair.push(limb(c, path));
      };
    if (P.back !== "none" || P.fringe !== "none")
      hair.push(
        ball(
          P.fringe === "none" ? "hair" : "tips",
          [0, C[1] + 0.03 * h, C[2] - 0.045 * h],
          [R[0] * 0.95, R[1] * 0.96, R[2] * 0.92],
        ),
      );
    // (down to where the locks of the back go, by how they are cut)
    const BACK = {
      short: [
        [100, 0.34, 0.11, 0],
        [130, 0.2, 0.14, -0.08],
        [160, 0.12, 0.15, -0.16],
        [190, 0.12, 0.15, -0.16],
        [220, 0.16, 0.15, -0.1],
        [255, 0.32, 0.12, 0],
      ],
      shaggy: [
        [92, 0.16, 0.12, 0.3],
        [112, -0.06, 0.13, 0.12],
        [134, 0.02, 0.13, 0.2],
        [156, -0.16, 0.14, 0],
        [180, -0.06, 0.14, 0.1],
        [204, -0.17, 0.14, 0],
        [226, 0.02, 0.13, 0.2],
        [248, -0.05, 0.13, 0.12],
        [268, 0.18, 0.12, 0.32],
      ],
      bob: [
        [90, 0.02, 0.14, 0.06],
        [115, -0.03, 0.16, 0.05],
        [142, -0.05, 0.17, 0.02],
        [170, -0.06, 0.17, 0],
        [198, -0.06, 0.17, 0],
        [225, -0.04, 0.17, 0.03],
        [250, -0.02, 0.16, 0.05],
        [270, 0.02, 0.14, 0.06],
      ],
      long: [
        [95, -0.5, 0.13, 0.05],
        [118, -0.85, 0.15, 0],
        [142, -1.0, 0.16, -0.08],
        [168, -1.1, 0.17, -0.1],
        [194, -1.1, 0.17, -0.1],
        [220, -0.98, 0.16, -0.08],
        [243, -0.85, 0.15, 0],
        [265, -0.5, 0.13, 0.05],
      ],
    };
    BACK.tail = BACK.bunches = [
      [95, 0.42, 0.12, 0],
      [125, 0.32, 0.14, -0.06],
      [155, 0.26, 0.15, -0.1],
      [185, 0.26, 0.15, -0.1],
      [215, 0.28, 0.15, -0.08],
      [245, 0.36, 0.14, -0.02],
      [268, 0.42, 0.12, 0],
    ];
    for (const [i, [a, to, w, out]] of (BACK[P.back] || []).entries())
      lock(a, to, w, { out, m: i % 2 ? 1.02 : 0.98, drift: i % 2 ? 6 : -5 });
    if (P.back === "shaggy")
      for (const [a, to] of [
        [72, 0.42],
        [288, 0.45],
        [125, 0.42],
        [240, 0.44],
      ])
        lock(a, to, 0.1, { out: 0.34, m: 1.04, drift: a < 180 ? 12 : -12 });
    const FRINGE = {
      swept: [
        [60, 0.2, 0.09, 8],
        [36, 0.5, 0.11, 16],
        [12, 0.55, 0.12, 18],
        [-12, 0.56, 0.12, 18],
        [-36, 0.52, 0.11, 10],
        [-60, 0.22, 0.09, -6],
      ],
      parted: [
        [70, 0.08, 0.09, 4],
        [48, 0.36, 0.11, 14],
        [24, 0.6, 0.12, 24],
        [-10, 0.64, 0.1, -22],
        [-34, 0.52, 0.12, -20],
        [-54, 0.32, 0.1, -10],
        [-72, 0.06, 0.09, -4],
      ],
      shaggy: [
        [74, 0.02, 0.09, 4],
        [54, 0.3, 0.09, 12],
        [30, 0.56, 0.1, 12],
        [4, 0.34, 0.075, -4],
        [-18, 0.58, 0.1, -8],
        [-40, 0.46, 0.1, -14],
        [-60, 0.14, 0.09, -8],
        [-76, -0.08, 0.09, -2],
      ],
      straight: [
        [62, 0.26, 0.1, 0],
        [40, 0.51, 0.11, 0],
        [18, 0.5, 0.12, 0],
        [-4, 0.5, 0.12, 0],
        [-26, 0.5, 0.12, 0],
        [-46, 0.51, 0.11, 0],
        [-64, 0.26, 0.1, 0],
      ],
    };
    if (P.back !== "none")
      FRINGE.none = [
        [66, 0.6, 0.12, 4],
        [42, 0.76, 0.12, 4],
        [20, 0.82, 0.12, 2],
        [-3, 0.83, 0.12, 0],
        [-26, 0.81, 0.12, -2],
        [-47, 0.75, 0.12, -4],
        [-68, 0.6, 0.12, -4],
      ];
    for (const [i, [a, to, w, drift]] of (FRINGE[P.fringe] || []).entries())
      lock(a, to, w, { m: i % 2 ? 1.06 : 1.03, drift, thick: 0.045, out: 0.03 });
    if (hair.length)
      parts.push({ name: "hair", role: "hair", of: "head", at: [0, r1(b + 0.85 * h), 0], swing: 0.5, shapes: hair });
    if (P.back === "tail")
      parts.push({
        name: "ponytail",
        role: "hang",
        of: "head",
        at: [0, r1(b + 0.78 * h), r1(-0.48 * h)],
        shapes: [
          ball("trim", [0, b + 0.76 * h, -0.5 * h], 0.075 * h),
          limb("hair", [
            [0, b + 0.77 * h, -0.5 * h, 0.07 * h],
            [0, b + 0.72 * h, -0.72 * h, 0.15 * h],
            [0, b + 0.3 * h, -0.82 * h, 0.16 * h],
            [0, b - 0.25 * h, -0.72 * h, 0.1 * h],
            [0, b - 0.6 * h, -0.6 * h, 0.01 * h],
          ]),
        ],
      });
    if (P.back === "bunches")
      parts.push({
        name: "bunch",
        role: "hang",
        of: "head",
        pair: true,
        at: [r1(0.46 * h * W), r1(b + 0.62 * h), r1(-0.12 * h)],
        shapes: [
          ball("trim", [0.49 * h * W, b + 0.62 * h, -0.12 * h], 0.07 * h),
          limb("hair", [
            [0.5 * h * W, b + 0.62 * h, -0.12 * h, 0.06 * h],
            [0.68 * h, b + 0.52 * h, -0.14 * h, 0.13 * h],
            [0.76 * h, b + 0.16 * h, -0.14 * h, 0.13 * h],
            [0.7 * h, b - 0.3 * h, -0.1 * h, 0.01 * h],
          ]),
        ],
      });
    // a braid, bead by bead, before the shoulder
    if (P.braid !== "none") {
      const one = (q, name, pair) => {
        const n = 7,
          w = 0.085 * h,
          y0 = b + 0.12 * h,
          y1 = Math.max(yW + 0.05 * u, b - 1.25 * h),
          beads = [];
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          beads.push(
            ball(
              "hair",
              [
                q * (0.43 * h * W + (i % 2 ? 0.02 : -0.02) * h),
                y0 + (y1 - y0) * t,
                0.12 * h + Math.max(0, wC * 0.62 + 0.02 * u - 0.12 * h) * Math.min(1, t * 2.4),
              ],
              [w, ((y0 - y1) / (n - 1)) * 0.66, w * 0.86],
              { turn: [0, 0, i % 2 ? 24 : -24] },
            ),
          );
        }
        const e = beads[n - 1].at;
        beads.push(ball("trim", [e[0], e[1] - 0.08 * h, e[2]], [w * 0.8, w * 0.5, w * 0.8]));
        beads.push(
          limb("hair", [
            [e[0], e[1] - 0.1 * h, e[2], w * 0.6],
            [e[0], e[1] - 0.24 * h, e[2] + 0.02 * h, w * 0.85],
            [e[0], e[1] - 0.42 * h, e[2], w * 0.08],
          ]),
        );
        parts.push({
          name,
          role: "hang",
          of: "head",
          ...(pair ? { pair: true } : null),
          swing: 0.4,
          at: [q * r1(0.43 * h * W), r1(y0), r1(0.12 * h)],
          shapes: beads,
        });
      };
      one(P.braid === "right" ? -1 : 1, "braid", P.braid === "both");
    }
    if (P.ears === "elf")
      parts.push({
        name: "ear",
        role: "ear",
        of: "head",
        pair: true,
        at: [r1(0.42 * h * W), r1(b + 0.4 * h), r1(-0.02 * h)],
        shapes: [
          limb(
            "skin",
            [
              [0.4 * h * W, b + 0.36 * h, 0, 0.05 * h, 0.1 * h],
              [0.62 * h, b + 0.41 * h, -0.04 * h, 0.045 * h, 0.115 * h],
              [0.86 * h, b + 0.5 * h, -0.1 * h, 0.03 * h, 0.07 * h],
              [1.04 * h, b + 0.57 * h, -0.14 * h, 0.008 * h, 0.01 * h],
            ].map(p => [p[0], p[1], p[2], p[4], p[3]]),
          ),
        ],
      });
    if (P.ears === "cat")
      parts.push({
        name: "ear",
        role: "ear",
        of: "head",
        pair: true,
        at: [r1(0.28 * h * W), r1(b + 0.95 * h), 0],
        shapes: [
          limb("hair", [
            [0.27 * h * W, b + 0.86 * h, -0.02 * h, 0.17 * h, 0.08 * h],
            [0.32 * h * W, b + 1.08 * h, -0.02 * h, 0.115 * h, 0.055 * h],
            [0.37 * h * W, b + 1.28 * h, -0.02 * h, 0.012 * h, 0.012 * h],
          ]),
          limb("skin", [
            [0.28 * h * W, b + 0.95 * h, 0.045 * h, 0.1 * h, 0.03 * h],
            [0.32 * h * W, b + 1.08 * h, 0.03 * h, 0.065 * h, 0.02 * h],
            [0.355 * h * W, b + 1.19 * h, 0.01 * h, 0.01 * h, 0.01 * h],
          ]),
        ],
      });
    if (P.horns !== "none") {
      const x = 0.24 * h * W,
        y = b + 0.88 * h,
        path = {
          small: [
            [x, y, 0.2 * h, 0.075 * h],
            [x * 1.12, y + 0.2 * h, 0.24 * h, 0.05 * h],
            [x * 1.16, y + 0.36 * h, 0.2 * h, 0.006 * h],
          ],
          tall: [
            [x, y - 0.03 * h, 0.2 * h, 0.095 * h],
            [x * 1.2, y + 0.24 * h, 0.27 * h, 0.08 * h],
            [x * 1.32, y + 0.5 * h, 0.23 * h, 0.05 * h],
            [x * 1.2, y + 0.76 * h, 0.12 * h, 0.006 * h],
          ],
          curled: [
            [x * 1.35, y - 0.02 * h, 0.02 * h, 0.1 * h],
            [x * 2.1, y + 0.14 * h, -0.14 * h, 0.095 * h],
            [x * 2.6, y - 0.1 * h, -0.3 * h, 0.08 * h],
            [x * 2.6, y - 0.34 * h, -0.16 * h, 0.055 * h],
            [x * 2.8, y - 0.36 * h, 0.06 * h, 0.008 * h],
          ],
        }[P.horns],
        tip = path[path.length - 1][1];
      parts.push({
        name: "horn",
        of: "head",
        pair: true,
        at: [r1(x), r1(y), r1(0.18 * h)],
        shapes: [
          limb("horn", path, P.horns === "curled" ? {} : { paint: [{ c: "hair", above: r1(tip - (tip - y) * 0.42) }] }),
        ],
      });
    }
    if (P.tail !== "none") {
      const y = yH + 0.04 * u,
        z = -wH * 0.7,
        t = {
          cat: [
            limb("hair", [
              [0, y, z, 0.05 * u],
              [0, y - 0.16 * u, z - 0.36 * u, 0.055 * u],
              [0, y + 0.1 * u, z - 0.72 * u, 0.055 * u],
              [0, y + 0.5 * u, z - 0.7 * u, 0.05 * u],
              [0, y + 0.72 * u, z - 0.54 * u, 0.03 * u],
            ]),
          ],
          devil: [
            limb("horn", [
              [0, y, z, 0.035 * u],
              [0, y - 0.3 * u, z - 0.4 * u, 0.03 * u],
              [0, y - 0.1 * u, z - 0.86 * u, 0.026 * u],
              [0, y + 0.26 * u, z - 0.86 * u, 0.022 * u],
            ]),
            limb("hair", [
              [0, y + 0.22 * u, z - 0.86 * u, 0.12 * u, 0.03 * u],
              [0, y + 0.34 * u, z - 0.82 * u, 0.08 * u, 0.025 * u],
              [0, y + 0.5 * u, z - 0.74 * u, 0.006 * u],
            ]),
          ],
          fox: [
            limb(
              "hair",
              [
                [0, y, z, 0.06 * u],
                [0, y - 0.08 * u, z - 0.36 * u, 0.17 * u],
                [0, y + 0.1 * u, z - 0.78 * u, 0.22 * u],
                [0, y + 0.5 * u, z - 0.92 * u, 0.15 * u],
                [0, y + 0.8 * u, z - 0.8 * u, 0.01 * u],
              ],
              { paint: [{ c: "soles", above: r1(y + 0.42 * u) }] },
            ),
          ],
        }[P.tail];
      parts.push({ name: "tail", role: "tail", of: "body", at: [0, r1(y), r1(z)], shapes: t });
    }

    // ---- the face
    // how far out something on the face can be, at a height given in heads above the chin
    const out = (x, y) => {
      const k = Math.max(0, Math.min(1, (y - 0.08) / 0.13)),
        half = y > 0.21 ? JAW[1] + (JAW[0] - JAW[1]) * Math.min(1, (y - 0.21) / 0.17) : JAW[2] + (JAW[1] - JAW[2]) * k;
      return r1(Math.min(x, half * 0.8 * h * W));
    };
    const ex = 0.215 * h * W * S.apart,
      ey = b + (0.36 + 0.05 * S.low) * h,
      es = Math.max(0.4, Math.min(3, 0.118 * h * S.eyes)),
      eyes = { at: [r1(ex), r1(ey)], size: r1(es), turn: 12 };
    if (EYES[P.eyes]) eyes.draw = EYES[P.eyes];
    else Object.assign(eyes, { kind: P.eyes, colour: "eye" });
    const mw = Math.max(0.3, 0.075 * h),
      my = b + 0.155 * h,
      mouth = { at: [0, r1(my)], width: r1(mw) };
    mouth.draw = MOUTHS[P.mouth](mw, 0.024 * h).map(([s, v, c]) => [s, v.map(r1), c]);
    const draw = L => L.map(([s, v, c]) => [s, v.map(n => r1(n * es)), c]),
      marks = [];
    if (P.marks === "tears")
      marks.push({
        on: "head",
        at: [out(ex, (ey - b) / h - 0.13 * S.eyes), r1(ey - 0.13 * h * S.eyes)],
        pair: true,
        draw: draw([
          ["line", [0.2, -0.1, 0.5, -0.12, -0.7], "ink"],
          ["line", [0.17, 0.5, 0.45, 0.45, -0.15], "ink"],
          ["line", [0.15, -0.4, -0.05, 0.25, 0.02], "ink"],
        ]),
      });
    if (P.marks === "blush")
      marks.push({
        on: "head",
        at: [out(ex * 1.25, 0.225), r1(b + 0.225 * h)],
        pair: true,
        draw: draw([["oval", [0, 0, 0.62, 0.3], "blush"]]),
      });
    if (P.marks === "freckles")
      marks.push({
        on: "head",
        at: [out(ex * 0.95, 0.24), r1(b + 0.24 * h)],
        pair: true,
        draw: draw([
          ["oval", [-0.4, 0, 0.13, 0.13], "blush"],
          ["oval", [0.1, 0.2, 0.13, 0.13], "blush"],
          ["oval", [0.5, -0.1, 0.13, 0.13], "blush"],
        ]),
      });
    if (P.extra === "glasses") {
      // (small enough to leave room for the bridge between them)
      const lens = Math.min(0.15 * h, ex * 0.82),
        z = 0.49 * h,
        g = [];
      for (const q of [1, -1])
        g.push(ring("shoes", [q * ex, ey, z], [lens, lens * 0.94], [0.018 * h, 0.018 * h], { turn: [90, 0, 0] }));
      g.push(
        limb("shoes", [
          [-ex + lens, ey, z, 0.018 * h],
          [ex - lens, ey, z, 0.018 * h],
        ]),
      );
      g.push({
        ...limb("shoes", [
          [ex + lens, ey, z, 0.018 * h],
          [0.5 * h * W, ey + 0.01 * h, 0.0, 0.018 * h],
        ]),
        both: true,
      });
      parts.push({ name: "glasses", of: "head", at: [0, r1(ey), r1(z)], shapes: g });
    }
    // only the colours that something has
    const used = new Set(
        JSON.stringify([parts, eyes, mouth, marks]).match(
          /"(?:skin|hair|tips|eye|horn|top|trim|jacket|legs|shoes|soles|ink|white|blush)"/g,
        ),
      ),
      colours = {};
    for (const n in COLOURS)
      if (used.has('"' + n + '"')) colours[n] = n === "trim" ? { c: colour[n], glow: true } : colour[n];
    colours.ink = { c: "#1c1526", flat: true };
    colours.white = { c: "#ffffff", flat: true };
    if (marks.length && P.marks !== "tears") colours.blush = { c: "#f0908c", flat: true };
    return {
      stand: "two",
      walk,
      outline: "#241a30",
      colours,
      parts,
      eyes,
      mouth,
      ...(marks.length ? { marks } : null),
    };
  };
  // somebody by chance: the sizes near the middle, so that most of them can be looked at
  const chance = (rnd = Math.random) => {
    const one = L => L[(rnd() * L.length) | 0],
      size = {},
      part = {},
      colour = {};
    for (const k in SIZES) {
      const [, a, z, m] = SIZES[k],
        t = (rnd() + rnd() + rnd()) / 1.5 - 1;
      size[k] = m + (t > 0 ? z - m : m - a) * t * 0.75;
    }
    for (const k in PARTS) {
      const L = Object.keys(PARTS[k]);
      part[k] = L.includes("none") && rnd() < 0.45 && !["fringe", "back"].includes(k) ? "none" : one(L);
    }
    const H0 = rnd() * 360,
      hue = (d, s, l) => {
        const f = n => {
          const k = (n + (((H0 + d) % 360) + 360) / 30) % 12;
          return Math.round((l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255)
            .toString(16)
            .padStart(2, "0");
        };
        return "#" + f(0) + f(8) + f(4);
      };
    Object.assign(colour, {
      skin: one(["#ffe4d4", "#ffd9c4", "#eab892", "#c98a5e", "#8f5a3c", "#c8b8f0", "#a8d8c0"]),
      hair: hue(0, 0.55, 0.3 + rnd() * 0.45),
      eye: hue(one([0, 180, 120]), 0.65, 0.55),
      horn: "#f4e8ec",
      top: hue(one([0, 30, 180]), 0.35, 0.3 + rnd() * 0.5),
      trim: hue(180, 0.7, 0.65),
      jacket: hue(one([20, 200]), 0.45, 0.35 + rnd() * 0.35),
      legs: hue(one([0, 200]), 0.25, 0.25 + rnd() * 0.3),
      shoes: hue(200, 0.25, 0.3),
      soles: "#f2eef6",
    });
    colour.tips =
      "#" +
      [1, 3, 5]
        .map(i =>
          Math.round(parseInt(colour.hair.slice(i, i + 2), 16) * 0.74)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
    return clean({ size, part, colour, walk: one(Object.keys(WALKS)) });
  };
  // what somebody starts as: one of START over what there is
  const start = (k, q) => {
    const c = clean(q),
      s = START[k];
    const size = {};
    for (const n in SIZES) size[n] = SIZES[n][3];
    return clean({ ...c, size: { ...size, ...s.size }, part: { ...c.part, ...s.part } });
  };
  // where the head is: how high its middle, and how wide a picture of it has to be
  const head = q => {
    const n = clean(q).size.heads,
      h = TALL(n) / n;
    return [TALL(n) - 0.5 * h, 1.7 * h];
  };
  return { head, SIZES, PARTS, PARTED, COLOURS, WALKS, START, clean, build, chance, start };
})();
