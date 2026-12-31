// A character's model as anybody can write it down, a person or an agent: a short list of rounded shapes on joints, with colours and a face, and no Blender. It is data and never code. Whoever takes one in, from a file, a save or a friend's page, gets it through `check`, which keeps what it knows, holds every number to a range, says in words what is wrong, and makes the model the engine draws. GUIDE tells how one is written.
// The shapes are those of the Blender kit (loft, ball, spike in tools/blender/), worked out here. Axes are the engine's: x to its left, y up, z the way it faces. Nothing here knows the page: node can use it too (tools/isles-model.js). Author: Cog.
const SHAPES = (() => {
  const S0 = typeof SCULPT === "undefined" ? require("./sculpt.js").SCULPT : SCULPT;
  // ---- how much there may be. A friend's page draws what I bring, so this is what it can cost them
  const MOST = {
      bytes: 24000,
      colours: 24,
      parts: 32,
      rig: 40,
      shapes: 360,
      points: 16,
      paint: 14,
      marks: 8,
      tris: 64000,
    },
    HIGH = [10, 60],
    WIDE = 45;
  const ROLES = ["", "head", "arm", "leg", "ear", "tail", "hair", "hang", "fin", "wing"],
    PAIRS = ["arm", "leg", "wing"], // (these come in twos)
    STANDS = { two: "biped", four: "quad", floats: "flyer" };

  // how they walk and run: the numbers of WALKS and RUNS in tools/blender/animals.py
  const FOUR = { legbl: 0, legfl: 0.75, legbr: 0.5, legfr: 0.25 };
  const WALKS = {
    stroll: {
      duty: 0.62,
      stride: 0.42,
      lift: 0.7,
      knee: 0.9,
      droop: 0.5,
      sway: 0.25,
      roll: 0.03,
      twist: 0.06,
      bounce: 0.35,
      arm: 0.45,
      tail: 0.2,
    },
    bounce: {
      duty: 0.52,
      stride: 0.52,
      lift: 1,
      knee: 1.2,
      droop: 0.7,
      sway: 0.3,
      roll: 0.05,
      twist: 0.1,
      bounce: 0.55,
      arm: 0.8,
      tail: 0.32,
      lean: 0.05,
    },
    slouch: {
      duty: 0.64,
      stride: 0.4,
      lift: 0.45,
      knee: 0.7,
      droop: 0.35,
      sway: 0.8,
      roll: 0.1,
      twist: 0.12,
      bounce: 0.25,
      thud: 0.25,
      nod: 0.05,
      arm: 0.15,
    },
    strut: {
      duty: 0.62,
      stride: 0.5,
      lift: 1.3,
      knee: 0.8,
      droop: 0.75,
      sway: 0.9,
      roll: 0.05,
      twist: 0.22,
      bounce: 0.4,
      arm: 0.22,
      tail: 0.28,
      lag: 0.9,
      lean: -0.05,
    },
    stomp: {
      duty: 0.64,
      stride: 0.44,
      lift: 1.6,
      knee: 0.95,
      droop: 0.6,
      sway: 1.1,
      roll: 0.06,
      twist: 0.07,
      bounce: 0.4,
      thud: 0.9,
      nod: 0.1,
      arm: 0.12,
      tail: 0.2,
      lag: 0.8,
    },
    waddle: {
      duty: 0.58,
      stride: 0.42,
      lift: 0.7,
      knee: 0,
      droop: 0.4,
      sway: 0.9,
      roll: 0.16,
      twist: 0.18,
      bounce: 0.2,
      thrust: 0.5,
      arm: 0.06,
      tail: 0.3,
      lag: 0.2,
    },
    trot: { duty: 0.5, stride: 0.5, lift: 0.9, knee: 1.1, droop: 0.7, bounce: 0.5, nod: 0.04, tail: 0.14 },
    pace: {
      at: FOUR,
      duty: 0.64,
      stride: 0.4,
      lift: 0.8,
      knee: 1,
      droop: 0.7,
      bounce: 0.2,
      beats: 2,
      nod: 0.06,
      tail: 0.18,
      sway: 0.2,
      roll: 0.02,
    },
    lumber: {
      at: FOUR,
      duty: 0.72,
      stride: 0.34,
      lift: 0.7,
      knee: 0.8,
      droop: 0.3,
      sway: 0.8,
      roll: 0.07,
      thud: 0.35,
      beats: 4,
      nod: 0.03,
      tail: 0.22,
    },
  };
  const RUNS = {
    sprint: {
      duty: 0.36,
      stride: 0.66,
      lift: 2.4,
      knee: 1.75,
      droop: 0.6,
      bounce: 1,
      sway: 0.15,
      roll: 0.03,
      twist: 0.14,
      lean: 0.24,
      arm: 0.72,
      elbow: 1.25,
      bend: 0.15,
      tail: 0.3,
      lag: 0.9,
    },
    jog: {
      duty: 0.42,
      stride: 0.56,
      lift: 0.9,
      knee: 1.3,
      droop: 0.7,
      bounce: 0.7,
      sway: 0.4,
      roll: 0.08,
      twist: 0.12,
      thud: 0.3,
      lean: 0.1,
      arm: 0.3,
      elbow: 0.9,
      tail: 0.25,
    },
    pound: {
      duty: 0.44,
      stride: 0.58,
      lift: 1.9,
      knee: 1.35,
      droop: 0.8,
      sway: 0.8,
      roll: 0.05,
      twist: 0.08,
      bounce: 0.8,
      thud: 0.9,
      nod: 0.08,
      lean: 0.07,
      arm: 0.15,
      tail: 0.22,
      lag: 0.8,
    },
    scurry: {
      duty: 0.46,
      stride: 0.55,
      lift: 0.8,
      knee: 0,
      droop: 0.6,
      sway: 0.8,
      roll: 0.2,
      twist: 0.22,
      bounce: 0.6,
      thrust: 0.3,
      lean: 0.12,
      arm: 0.25,
      tail: 0.35,
      lag: 0.2,
    },
    gallop: {
      at: { legbl: 0, legbr: 0.88, legfl: 0.5, legfr: 0.38 },
      duty: 0.3,
      stride: 0.66,
      lift: 1.2,
      knee: 1.6,
      droop: 1,
      bounce: 1.2,
      hops: 1,
      rock: 0.13,
      tail: 0.12,
      lag: 0.8,
    },
    charge: {
      at: { legbl: 0, legbr: 0.8, legfl: 0.52, legfr: 0.32 },
      duty: 0.4,
      stride: 0.54,
      lift: 1,
      knee: 1.2,
      droop: 0.6,
      bounce: 0.8,
      hops: 1,
      rock: 0.09,
      thud: 0.4,
      beats: 2,
      nod: 0.06,
      tail: 0.2,
    },
  };
  const RUN_OF = {
      stroll: "sprint",
      bounce: "sprint",
      strut: "sprint",
      slouch: "jog",
      stomp: "pound",
      waddle: "scurry",
      trot: "gallop",
      pace: "gallop",
      lumber: "charge",
    },
    GAITS = {
      two: ["stroll", "bounce", "slouch", "strut", "stomp", "waddle"],
      four: ["trot", "pace", "lumber"],
      floats: [],
    };

  // ---- faces, in strokes, x outward. K dark, L light, E the colour of the eye, R the red of a mouth
  const EYES = {
    round: [
      ["e", [0, 0, 1, 1.05], "K"],
      ["e", [0, -0.12, 0.76, 0.76], "E"],
      ["e", [0, 0, 0.44, 0.52], "K"],
      ["h", [0.26, 0.36, 0.24, 0.24], "L"],
    ],
    oval: [
      ["e", [0, 0, 0.72, 1.12], "K"],
      ["e", [0, -0.5, 0.48, 0.42], "E"],
      ["h", [0.14, 0.46, 0.26, 0.3], "L"],
    ],
    almond: [
      ["p", [-1.05, -0.1, 0.05, 0.62, 1.1, 0.34, 0.88, -0.38, 0, -0.6], "E"],
      ["e", [0.12, 0.05, 0.27, 0.52], "K"],
      ["h", [0.28, 0.28, 0.17, 0.17], "L"],
      ["l", [0.26, -1.4, -0.48, -0.96, 0, 0.05, 0.66, 1.24, 0.34], "K"],
    ],
    saucer: [
      ["e", [0, 0, 1.15, 1.3], "K"],
      ["e", [0, 0, 0.98, 1.12], "L"],
      ["e", [0, 0, 0.62, 0.74], "E"],
      ["e", [0, 0, 0.34, 0.44], "K"],
      ["h", [0.22, 0.34, 0.2, 0.22], "L"],
    ],
    sleepy: [
      ["e", [0, -0.28, 0.98, 0.6], "K"],
      ["e", [0, -0.34, 0.74, 0.42], "E"],
      ["e", [0, -0.3, 0.4, 0.4], "K"],
      ["h", [0.22, -0.12, 0.16, 0.14], "L"],
      ["l", [0.3, -1.1, -0.12, -0.6, 0.2, 0, 0.3, 0.62, 0.12, 1.2, -0.36], "K"],
    ],
    dot: [
      ["e", [0, 0, 0.55, 0.7], "K"],
      ["h", [0.16, 0.24, 0.17, 0.2], "L"],
    ],
  };
  const open = (w, h) => [
    ["p", [-w, h * 0.45, 0, h * 0.3, w, h * 0.45, w * 0.8, -h * 0.35, 0, -h * 0.7, -w * 0.8, -h * 0.35], "R"],
    [
      "l",
      [0.2, -w, h * 0.45, 0, h * 0.3, w, h * 0.45, w * 0.8, -h * 0.35, 0, -h * 0.7, -w * 0.8, -h * 0.35, -w, h * 0.45],
      "K",
    ],
  ];
  const MOUTHS = {
    smile: w => [["l", [0.24, -w, w * 0.32, -w * 0.62, w * 0.04, 0, -w * 0.08, w * 0.62, w * 0.04, w, w * 0.32], "K"]],
    flat: w => [["l", [0.24, -w, 0, w, 0], "K"]],
    frown: w => [["l", [0.24, -w, -w * 0.25, -w * 0.5, w * 0.02, 0, w * 0.1, w * 0.5, w * 0.02, w, -w * 0.25], "K"]],
    cat: w => [
      [
        "l",
        [
          0.24,
          -w,
          w * 0.25,
          -w * 0.72,
          -w * 0.12,
          -w * 0.32,
          -w * 0.18,
          0,
          w * 0.1,
          w * 0.32,
          -w * 0.18,
          w * 0.72,
          -w * 0.12,
          w,
          w * 0.25,
        ],
        "K",
      ],
    ],
    open: w => open(w, w * 0.9),
  };
  const STROKES = { oval: "e", glint: "h", shape: "p", line: "l" };

  // ---- taking one in. Each reader gives back what is good, and writes down in P what isn't
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    plain = o => !!o && typeof o === "object" && !Array.isArray(o),
    NAME = /^[a-z][a-z0-9 _-]{0,19}$/i,
    round = v => Math.round(v * 100) / 100 || 0,
    show = v => {
      const t = JSON.stringify(v);
      return t === undefined ? "nothing" : t.length > 40 ? t.slice(0, 40) + "..." : t;
    };
  const reader = P => {
    const bad = (at, t) => {
      if (P.length < 30) P.push(at + ": " + t);
      return undefined;
    };
    const R = {
      bad,
      num: (v, at, lo, hi, or) => {
        if (v === undefined && or !== undefined) return or;
        if (typeof v !== "number" || !(v >= lo && v <= hi))
          return bad(at, "has to be a number from " + lo + " to " + hi + ", and is " + show(v)) || lo;
        return round(v);
      },
      nums: (v, at, n, lo, hi) => {
        if (!Array.isArray(v) || v.length !== n)
          return bad(at, "has to be " + n + " numbers, and is " + show(v)) || Array(n).fill(Math.max(lo, 0));
        return v.map((q, i) => R.num(q, at + "[" + i + "]", lo, hi));
      },
      one: (v, at, L, or) => {
        if (v === undefined && or !== undefined) return or;
        if (typeof v !== "string" || !L.includes(v))
          return (
            bad(at, "has to be one of " + L.map(q => JSON.stringify(q)).join(", ") + ", and is " + show(v)) || L[0]
          );
        return v;
      },
      yes: (v, at) => {
        if (v !== undefined && typeof v !== "boolean") bad(at, "has to be true or false, and is " + show(v));
        return v === true;
      },
      list: (v, at, lo, hi) => {
        if (v === undefined && !lo) return [];
        if (!Array.isArray(v)) return bad(at, "has to be a list, and is " + show(v)) || [];
        if (v.length < lo || v.length > hi) bad(at, "has " + v.length + " in it, and may have " + lo + " to " + hi);
        return v.slice(0, hi);
      },
      // (a word that is misspelt would do nothing and nobody would know why)
      only: (o, at, L) => {
        if (!plain(o)) return bad(at, "has to be an object, and is " + show(o)) || {};
        for (const k of Object.keys(o).slice(0, 40))
          if (!L.includes(k)) bad(at, "knows nothing called " + show(k) + ". There are: " + L.join(", "));
        return o;
      },
      ink: (v, at) =>
        typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)
          ? v.toLowerCase()
          : bad(at, 'has to be a colour as "#rrggbb", and is ' + show(v)) || "#888888",
    };
    return R;
  };
  const tidy = (o, q) => {
    for (const k in q) if (q[k] !== undefined && q[k] !== false) o[k] = q[k];
    return o;
  };
  const read = (raw, P) => {
    const R = reader(P),
      q = R.only(raw, "the model", ["stand", "walk", "outline", "colours", "parts", "eyes", "mouth", "marks", "drawn"]);
    const stand = R.one(q.stand, "stand", Object.keys(STANDS), "two"),
      walk = stand === "floats" ? undefined : R.one(q.walk, "walk", GAITS[stand], GAITS[stand][0]);
    const inks = [];
    if (!plain(q.colours)) R.bad("colours", 'has to be an object of names and colours, such as {"fur": "#c86a3c"}');
    else {
      const K = Object.keys(q.colours);
      if (!K.length || K.length > MOST.colours)
        R.bad("colours", "there have to be 1 to " + MOST.colours + ", and there are " + K.length);
      for (const k of K.slice(0, MOST.colours)) {
        const at = "colours." + String(k).slice(0, 20),
          v = q.colours[k];
        if (!NAME.test(k)) R.bad(at, "a name is a letter, and up to 19 more letters, digits, spaces, _ and -");
        else if (plain(v)) {
          R.only(v, at, ["c", "glow", "flat", "lined"]);
          inks.push([
            k,
            tidy(
              { c: R.ink(v.c, at + ".c") },
              {
                glow: R.yes(v.glow, at + ".glow"),
                flat: R.yes(v.flat, at + ".flat"),
                lined: R.yes(v.lined, at + ".lined"),
              },
            ),
          ]);
        } else inks.push([k, R.ink(v, at)]);
      }
    }
    const hues = new Set(inks.map(i => i[0])),
      hue = (v, at) =>
        typeof v === "string" && hues.has(v)
          ? v
          : R.bad(at, "has to be the name of one of the colours, and is " + show(v)) || "";
    const near = (v, at) => R.nums(v, at, 3, -60, 80);
    const paint = (L, at) =>
      R.list(L, at, 0, MOST.paint).map((r, i) => {
        const w = at + "[" + i + "]",
          o = R.only(r, w, ["c", "above", "below", "front", "back", "in", "out"]),
          n = { c: hue(o.c, w + ".c") };
        for (const k of ["above", "below", "front", "back", "in", "out"])
          if (o[k] !== undefined) n[k] = R.num(o[k], w + "." + k, -60, 80);
        if (Object.keys(n).length < 2)
          R.bad(w, "says no place. Give one or more of above, below, front, back, in, out");
        return n;
      });
    const body = q.drawn === undefined ? null : S0.read(q.drawn, "drawn", R, hue);
    if (body && stand !== "two") R.bad("stand", 'a body that is drawn stands on two legs: "two"');
    if (body && q.parts !== undefined)
      R.bad("parts", "a body that is drawn has its own: what else there is goes in drawn.more");
    let shapes = 0;
    const shape = (s, at) => {
      const kind = R.one(plain(s) ? s.shape : undefined, at + ".shape", [
          "ball",
          "limb",
          "spike",
          "ring",
          "cloth",
          "lock",
          "stack",
        ]),
        both = ["shape", "c", "paint", "both"],
        o = R.only(s, at, [
          ...both,
          ...{
            ball: ["at", "r", "turn"],
            limb: ["path", "flat"],
            spike: ["path", "r"],
            ring: ["at", "r", "thick", "turn"],
            cloth: ["rings", "mid", "arc", "pleats", "deep", "thick", "inside", "turn", "about"],
            lock: ["path", "mid", "wide", "thick", "root"],
            stack: ["rings", "square"],
          }[kind],
        ]),
        n = { shape: kind, c: hue(o.c, at + ".c") },
        turn = o.turn === undefined ? undefined : R.nums(o.turn, at + ".turn", 3, -360, 360);
      shapes += o.both === true ? 2 : 1;
      if (kind === "ball") {
        n.at = near(o.at, at + ".at");
        n.r = typeof o.r === "number" ? R.num(o.r, at + ".r", 0.05, 30) : R.nums(o.r, at + ".r", 3, 0.05, 30);
        tidy(n, { turn });
      } else if (kind === "ring") {
        n.at = near(o.at, at + ".at");
        n.r = typeof o.r === "number" ? R.num(o.r, at + ".r", 0.2, 30) : R.nums(o.r, at + ".r", 2, 0.2, 30);
        n.thick =
          typeof o.thick === "number"
            ? R.num(o.thick, at + ".thick", 0.05, 10)
            : R.nums(o.thick, at + ".thick", 2, 0.05, 10);
        tidy(n, { turn });
      } else if (kind === "limb") {
        n.path = R.list(o.path, at + ".path", 2, MOST.points).map((p, i) => {
          const w = at + ".path[" + i + "]";
          if (!Array.isArray(p) || (p.length !== 4 && p.length !== 5))
            return (
              R.bad(w, "has to be [x, y, z, radius] or [x, y, z, half width, half depth], and is " + show(p)) || [
                0,
                i,
                0,
                1,
              ]
            );
          return [...near(p.slice(0, 3), w), ...p.slice(3).map(v => R.num(v, w, 0.03, 30))];
        });
        tidy(n, { flat: R.yes(o.flat, at + ".flat") });
        for (let i = 1; i < n.path.length; i++)
          if (Math.hypot(...[0, 1, 2].map(a => n.path[i][a] - n.path[i - 1][a])) < 0.05)
            R.bad(at + ".path[" + i + "]", "is in the same place as the one before it");
      } else if (kind === "cloth") {
        n.rings = R.list(o.rings, at + ".rings", 2, 9).map((p, i) => {
          const w = at + ".rings[" + i + "]";
          if (!Array.isArray(p) || p.length < 3 || p.length > 4)
            return (
              R.bad(w, "has to be [y, half width, half depth] or, with pleats, one more: how far they are open, 0 to 2, and is " + show(p)) || [i, 1, 1] // prettier-ignore
            );
          return [R.num(p[0], w, -60, 80), ...p.slice(1, 3).map(v => R.num(v, w, 0.1, 30)), ...p.slice(3).map(v => R.num(v, w, 0, 2))]; // prettier-ignore
        });
        for (let i = 1; i < n.rings.length; i++)
          if (Math.hypot(...[0, 1, 2].map(a => n.rings[i][a] - n.rings[i - 1][a])) < 0.03)
            R.bad(at + ".rings[" + i + "]", "is the same as the one before it");
        tidy(n, {
          mid: o.mid === undefined ? undefined : R.nums(o.mid, at + ".mid", 2, -60, 60),
          arc: o.arc === undefined ? undefined : R.nums(o.arc, at + ".arc", 2, -360, 720),
          pleats: o.pleats === undefined ? undefined : Math.round(R.num(o.pleats, at + ".pleats", 0, 40)),
          deep: o.deep === undefined ? undefined : R.num(o.deep, at + ".deep", 0, 0.5),
          thick: o.thick === undefined ? undefined : R.num(o.thick, at + ".thick", 0.06, 3),
          inside: o.inside === undefined ? undefined : hue(o.inside, at + ".inside"),
          about: o.about === undefined ? undefined : near(o.about, at + ".about"),
          turn,
        });
        if (n.arc && (n.arc[1] - n.arc[0] < 5 || n.arc[1] - n.arc[0] > 360))
          R.bad(at + ".arc", "goes from the smaller to the larger, by 5 to 360 degrees");
      } else if (kind === "stack") {
        n.rings = R.list(o.rings, at + ".rings", 3, MOST.points).map((p, i) => {
          const w = at + ".rings[" + i + "]";
          if (!Array.isArray(p) || p.length < 4 || p.length > 5)
            return R.bad(w, "has to be [y, half width, front z, back z] or, for a front that is pinched, one more from 0 to 0.6, and is " + show(p)) || [i, 1, 1, -1]; // prettier-ignore
          return [R.num(p[0], w, -60, 80), R.num(p[1], w, 0.03, 30), ...p.slice(2, 4).map(v => R.num(v, w, -60, 60)), ...p.slice(4).map(v => R.num(v, w, 0, 0.6))]; // prettier-ignore
        });
        for (const [i, r] of n.rings.entries()) {
          if (r[2] - r[3] < 0.03) R.bad(at + ".rings[" + i + "]", "its front has to be in front of its back");
          if (i && r[0] - n.rings[i - 1][0] < 0.03)
            R.bad(at + ".rings[" + i + "]", "has to be higher than the one before it");
        }
        tidy(n, { square: o.square === undefined ? undefined : R.num(o.square, at + ".square", 1.6, 5) });
      } else if (kind === "lock") {
        n.path = R.list(o.path, at + ".path", 2, MOST.points).map((p, i) => near(p, at + ".path[" + i + "]"));
        n.mid = near(o.mid, at + ".mid");
        n.wide = R.num(o.wide, at + ".wide", 0.05, 15);
        n.thick = R.num(o.thick, at + ".thick", 0.03, 10);
        tidy(n, { root: o.root === undefined ? undefined : R.num(o.root, at + ".root", 0.02, 1) });
        for (let i = 1; i < n.path.length; i++)
          if (Math.hypot(...[0, 1, 2].map(a => n.path[i][a] - n.path[i - 1][a])) < 0.03)
            R.bad(at + ".path[" + i + "]", "is in the same place as the one before it");
      } else {
        n.path = R.list(o.path, at + ".path", 3, 3).map((p, i) => near(p, at + ".path[" + i + "]"));
        n.r = R.num(o.r, at + ".r", 0.05, 15);
        if (n.path.length === 3 && Math.hypot(...[0, 1, 2].map(a => n.path[2][a] - n.path[0][a])) < 0.05)
          R.bad(at + ".path", "ends where it begins");
      }
      const L = paint(o.paint, at + ".paint");
      return tidy(n, { both: R.yes(o.both, at + ".both"), paint: L.length ? L : undefined });
    };
    const names = new Map();
    const parts = R.list(q.parts, "parts", body ? 0 : 1, MOST.parts).map((p, i) => {
      const at0 = "parts[" + i + "]",
        o = R.only(p, at0, ["name", "role", "of", "pair", "at", "shapes", "swing", "knee", "ankle", "elbow"]),
        name =
          typeof o.name === "string" && NAME.test(o.name)
            ? o.name
            : R.bad(at0 + ".name", "every part needs a name, and this is " + show(o.name)) || "part" + i,
        at = "parts." + name;
      if (names.has(name)) R.bad(at, "there are two of that name");
      const role = R.one(o.role, at + ".role", ROLES, ""),
        pair = PAIRS.includes(role) || R.yes(o.pair, at + ".pair"),
        n = tidy({ name }, { role: role || undefined });
      if (i) {
        const up = names.get(o.of);
        if (!up) R.bad(at + ".of", "has to be the name of a part that comes before it, and is " + show(o.of));
        else if (up.pair && !pair) R.bad(at + ".of", "hangs from a pair, so it has to be a pair as well");
        n.of = String(o.of).slice(0, 20);
      } else if (o.of !== undefined || role || pair)
        R.bad(at, "the first part is the body: it has no role, is no pair and hangs from nothing");
      if (pair) n.pair = true;
      n.at = near(o.at, at + ".at");
      if (pair && n.at[0] <= 0) R.bad(at + ".at", "a pair is given for its left side, so x has to be more than 0");
      if (o.swing !== undefined) n.swing = R.num(o.swing, at + ".swing", 0, 2);
      if (role === "leg") {
        n.knee = R.num(o.knee, at + ".knee", 0, 0.9, walk === "waddle" ? 0 : 0.55);
        n.ankle = R.num(o.ankle, at + ".ankle", 0, 0.6, 0.18);
        if (n.knee && n.ankle && n.ankle > n.knee - 0.12) R.bad(at + ".ankle", "has to be well below the knee");
      } else if (o.knee !== undefined || o.ankle !== undefined) R.bad(at, "only a leg has a knee and an ankle");
      if (o.elbow !== undefined) {
        if (role !== "arm") R.bad(at, "only an arm has an elbow");
        else n.elbow = R.num(o.elbow, at + ".elbow", -60, 80);
      }
      n.shapes = R.list(o.shapes, at + ".shapes", 1, 80).map((s, k) => shape(s, at + ".shapes[" + k + "]"));
      names.set(name, n);
      return n;
    });
    if (shapes > MOST.shapes)
      R.bad("parts", "there are " + shapes + " shapes in all, counting both of a pair, and " + MOST.shapes + " fit");
    const of = r => parts.filter(p => p.role === r);
    // (one that is drawn has a body and a head, for marks to be on)
    if (body) for (const k of ["body", "head"]) names.set(k, { name: k });
    if (!body && of("head").length !== 1)
      R.bad("parts", 'there has to be one part with the role "head", and there are ' + of("head").length);
    const legs = { two: 1, four: 2, floats: 0 }[stand];
    if (!body && of("leg").length !== legs)
      R.bad(
        "parts",
        'who stands "' +
          stand +
          '" has ' +
          legs +
          ' part(s) with the role "leg" (each is a pair), and there are ' +
          of("leg").length,
      );
    if (of("arm").length > 1)
      R.bad("parts", 'there may be one part with the role "arm" (it is a pair), and there are ' + of("arm").length);
    for (const p of [...of("leg"), ...of("arm")])
      if (parts[0] && p.of !== parts[0].name)
        R.bad("parts." + p.name + ".of", "arms and legs hang from the body, " + show(parts[0].name));
    if (stand === "four" && of("leg").length === 2 && of("leg")[0].at[2] === of("leg")[1].at[2])
      R.bad("parts", "of the two pairs of legs one has to stand further forward (z) than the other");
    // ---- the face
    const draw = (L, at) =>
      R.list(L, at, 1, 14).map((s, i) => {
        const w = at + "[" + i + "]";
        if (!Array.isArray(s) || s.length !== 3 || !own(STROKES, String(s[0])))
          return (
            R.bad(w, "has to be [" + Object.keys(STROKES).join(" or ") + ", numbers, colour], and is " + show(s)) || [
              "oval",
              [0, 0, 1, 1],
              "",
            ]
          );
        const [k, v] = s,
          N = R.list(v, w + "[1]", 4, 40).map((q, j) => R.num(q, w + "[1][" + j + "]", -7, 7));
        if (
          k === "oval" || k === "glint"
            ? N.length !== 4 || !(N[2] > 0 && N[3] > 0)
            : k === "line"
              ? N.length < 5 || N.length % 2 !== 1 || !(N[0] >= 0.05 && N[0] <= 3)
              : N.length < 6 || N.length % 2
        )
          R.bad(
            w,
            {
              oval: "an oval is [x, y, half width, half height]",
              glint: "a glint is [x, y, half width, half height]",
              line: "a line is [thickness, x, y, x, y, ...]",
              shape: "a shape is [x, y, x, y, x, y, ...]",
            }[k],
          );
        return [k, N, hue(s[2], w + "[2]")];
      });
    const spot = (v, at) => R.nums(v, at, 2, -60, 80);
    let eyes, mouth;
    if (q.eyes !== undefined) {
      const o = R.only(q.eyes, "eyes", ["at", "size", "kind", "colour", "turn", "draw", "other"]);
      eyes = { at: spot(o.at, "eyes.at"), size: body ? R.num(o.size, "eyes.size", 0.05, 1.5, 0.3) : R.num(o.size, "eyes.size", 0.4, 3, 1) }; // prettier-ignore
      if (eyes.at[0] < 0) R.bad("eyes.at", "is the left eye, so x has to be 0 (one eye in the middle) or more");
      if (o.draw !== undefined) eyes.draw = draw(o.draw, "eyes.draw");
      else {
        eyes.kind = R.one(o.kind, "eyes.kind", Object.keys(EYES), "round");
        if (o.colour !== undefined) eyes.colour = hue(o.colour, "eyes.colour");
      }
      if (o.turn !== undefined) eyes.turn = R.num(o.turn, "eyes.turn", 0, 85);
      // (the right one, when it isn't as the left)
      if (o.other !== undefined) {
        if (!eyes.draw) R.bad("eyes.other", "goes with eyes that are drawn (draw)");
        eyes.other = draw(o.other, "eyes.other");
      }
    }
    if (q.mouth !== undefined) {
      const o = R.only(q.mouth, "mouth", ["at", "width", "kind", "draw"]);
      mouth = { at: spot(o.at, "mouth.at"), width: body ? R.num(o.width, "mouth.width", 0.05, 2, 0.3) : R.num(o.width, "mouth.width", 0.3, 5, 1.4) }; // prettier-ignore
      if (o.draw !== undefined) mouth.draw = draw(o.draw, "mouth.draw");
      else mouth.kind = R.one(o.kind, "mouth.kind", Object.keys(MOUTHS), "smile");
    }
    const marks = R.list(q.marks, "marks", 0, MOST.marks).map((m, i) => {
      const at = "marks[" + i + "]",
        o = R.only(m, at, ["on", "at", "draw", "pair"]),
        up = names.get(o.on);
      if (!up || up.pair) R.bad(at + ".on", "has to be the name of a part that is no pair, and is " + show(o.on));
      return tidy(
        { on: String(o.on).slice(0, 20), at: spot(o.at, at + ".at"), draw: draw(o.draw, at + ".draw") },
        { pair: R.yes(o.pair, at + ".pair") },
      );
    });
    if ((eyes ? 2 : 0) + (mouth ? 1 : 0) + marks.reduce((n, m) => n + (m.pair ? 2 : 1), 0) > 10)
      R.bad("marks", "eyes, mouth and marks are 10 at most, counting both of a pair");
    return tidy(
      { stand },
      {
        walk,
        outline: q.outline === undefined ? undefined : R.ink(q.outline, "outline"),
        colours: Object.fromEntries(inks),
        parts: body ? undefined : parts,
        drawn: body || undefined,
        eyes,
        mouth,
        marks: marks.length ? marks : undefined,
      },
    );
  };

  // ---- numbers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    size = a => Math.hypot(a[0], a[1], a[2]),
    unit = a => {
      const l = size(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    curve = (p, q, r, s, t) =>
      0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3);
  // degrees about x, then y, then z
  const turned = (v, T) => {
    if (!T) return v;
    const [a, b, c] = T.map(d => (d * Math.PI) / 180);
    let [x, y, z] = v;
    [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
    return [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c), z];
  };
  // a ball of triangles, by how fine
  const ICO = [];
  const ico = n => {
    if (ICO[n]) return ICO[n];
    if (n) {
      const { V, F } = ico(n - 1),
        W = V.slice(),
        G = [],
        at = new Map(),
        half = (a, b) => {
          const k = a < b ? a + "," + b : b + "," + a;
          if (!at.has(k)) at.set(k, W.push(unit(mid(V[a], V[b], 0.5))) - 1);
          return at.get(k);
        };
      for (const [a, b, c] of F) {
        const d = half(a, b),
          e = half(b, c),
          f = half(c, a);
        G.push([a, d, f], [d, b, e], [f, e, c], [d, e, f]);
      }
      return (ICO[n] = { V: W, F: G });
    }
    const g = (1 + Math.sqrt(5)) / 2,
      V = [
        [-1, g, 0],
        [1, g, 0],
        [-1, -g, 0],
        [1, -g, 0],
        [0, -1, g],
        [0, 1, g],
        [0, -1, -g],
        [0, 1, -g],
        [g, 0, -1],
        [g, 0, 1],
        [-g, 0, -1],
        [-g, 0, 1],
      ].map(unit),
      F = [
        [0, 11, 5],
        [0, 5, 1],
        [0, 1, 7],
        [0, 7, 10],
        [0, 10, 11],
        [1, 5, 9],
        [5, 11, 4],
        [11, 10, 2],
        [10, 7, 6],
        [7, 1, 8],
        [3, 9, 4],
        [3, 4, 2],
        [3, 2, 6],
        [3, 6, 8],
        [3, 8, 9],
        [4, 9, 5],
        [2, 4, 11],
        [6, 2, 10],
        [8, 6, 7],
        [9, 8, 1],
      ];
    return (ICO[0] = { V, F });
  };

  // ---- the shapes, as faces: {p: corners, c: colour}. All face outward
  const ball = (o, r, c, T) => {
    const { V, F } = ico(Math.max(...r) < 0.55 ? 1 : Math.max(...r) < 2.6 ? 2 : 3),
      W = V.map(v => add(o, turned([v[0] * r[0], v[1] * r[1], v[2] * r[2]], T)));
    return F.map(f => ({ p: f.map(i => W[i]), c }));
  };
  // rings one after another, sewn together. shut: their ends closed; round: the last joins the first
  const sew = (R, c, joined) => {
    const out = [],
      n = R[0].length;
    for (let i = 0; i + (joined ? 0 : 1) < R.length; i++) {
      const a = R[i],
        b = R[(i + 1) % R.length];
      for (let k = 0; k < n; k++) {
        const l = (k + 1) % n;
        out.push({ p: [a[k], a[l], b[l], b[k]], c });
      }
    }
    if (!joined) out.push({ p: R[0].slice().reverse(), c }, { p: R.at(-1).slice(), c });
    // (which way is out: by how much room there is inside)
    let v = 0;
    for (const { p } of out) for (let i = 1; i + 1 < p.length; i++) v += dot(p[0], cross(p[i], p[i + 1]));
    if (v < 0) for (const f of out) f.p.reverse();
    return out;
  };
  // rings of an oval cross-section along a line: Q [[place, half width, half depth]]. The width lies sideways (along z where the line itself runs sideways), as in `loft` of tools/blender/mons.py
  const along = (Q, c, seg) => {
    const T = Q.map((_, i) => unit(sub(Q[Math.min(i + 1, Q.length - 1)][0], Q[Math.max(i - 1, 0)][0]))),
      flat = T.map(t => Math.abs(t[0]) >= 0.9),
      S = T.map((t, i) => unit(flat[i] ? add([0, 0, 1], t, -t[2]) : add([1, 0, 0], t, -t[0])));
    if (flat.includes(true) && flat.includes(false)) {
      const most = flat.filter(Boolean).length * 2 > flat.length;
      let k = -1;
      flat.forEach((f, i) => {
        if (f === most && (k < 0 || Math.abs(i - Q.length / 2) < Math.abs(k - Q.length / 2))) k = i;
      });
      const carry = (i, from) => {
        const s = add(S[from], T[i], -dot(S[from], T[i]));
        if (size(s) > 0.05) S[i] = unit(s);
      };
      for (let i = k + 1; i < Q.length; i++) carry(i, i - 1);
      for (let i = k - 1; i >= 0; i--) carry(i, i + 1);
    }
    return sew(
      Q.map(([o, a, b], i) => {
        const u = cross(S[i], T[i]);
        return Array.from({ length: seg }, (_, k) => {
          const t = (2 * Math.PI * k) / seg;
          return add(add(o, S[i], Math.cos(t) * a), u, Math.sin(t) * b);
        });
      }),
      c,
    );
  };
  const limb = (path, c, flat) => {
    const P = path.map(p => [...p.slice(0, 4), p.length > 4 ? p[4] : p[3]]),
      wide = Math.max(...P.map(p => Math.max(p[3], p[4]))),
      n = path.length > 8 ? 3 : 4,
      Q = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b, d, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
      for (let j = 0; j < n + (i === P.length - 2 ? 1 : 0); j++) {
        const h = k => curve(a[k], b[k], d[k], e[k], j / n);
        Q.push([[h(0), h(1), h(2)], Math.max(0.03, h(3)), Math.max(0.03, h(4))]);
      }
    }
    // (an end that is cut off is rounded over)
    const cap = (q, o) => {
      const d = unit(sub(q[0], o[0])),
        r = Math.min(q[1], q[2]) * 0.7;
      return r < 0.12
        ? []
        : [35, 62, 84].map(g => [
            add(q[0], d, r * Math.sin((g * Math.PI) / 180)),
            q[1] * Math.cos((g * Math.PI) / 180),
            q[2] * Math.cos((g * Math.PI) / 180),
          ]);
    };
    const L = flat ? Q : [...cap(Q[0], Q[1]).reverse(), ...Q, ...cap(Q.at(-1), Q.at(-2))];
    return along(L, c, wide < 0.5 ? 8 : wide < 1.2 ? 12 : wide < 3 ? 18 : 26);
  };
  // level rings one over the other, each with a front and a back of its own: a head, which goes in at the back below while its front stays. square: 2 is an oval, more goes towards a box; a ring's fifth number draws its front in
  const stack = (rings, c, square = 2) => {
    const R = rings.map(r => [...r.slice(0, 4), r[4] || 0]),
      seg = 32,
      Q = [];
    for (let i = 0; i + 1 < R.length; i++) {
      const [p, q, r, t] = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]];
      // (up in a curve like the rest, but evenly where rings lie so unevenly that the curve would go down again, and the skin fold)
      const up = [0, 1, 2, 3].map(j => curve(p[0], q[0], r[0], t[0], j / 3)),
        even = up.some((y, j) => j && y <= up[j - 1]);
      for (let j = 0; j < 3 + (i === R.length - 2 ? 1 : 0); j++)
        Q.push([
          even ? q[0] + ((r[0] - q[0]) * j) / 3 : up[j],
          ...[1, 2, 3, 4].map(k => curve(p[k], q[k], r[k], t[k], j / 3)),
        ]);
    }
    const bow = v => Math.sign(v) * Math.abs(v) ** (2 / square);
    return sew(
      Q.map(([y, w, f, b, pinch]) =>
        Array.from({ length: seg }, (_, k) => {
          const a = (2 * Math.PI * k) / seg,
            s = bow(Math.sin(a));
          return [Math.max(0.02, w) * bow(Math.cos(a)) * (1 - pinch * Math.max(0, s)), y, (f + b) / 2 + (Math.max(0.03, f - b) / 2) * s]; // prettier-ignore
        }),
      ),
      c,
    );
  };
  const spike = ([a, b, d], r, c) =>
    along(
      Array.from({ length: 8 }, (_, i) => {
        const t = i / 7,
          w = Math.max(0.03, r * (1 - t) ** 0.8);
        return [[0, 1, 2].map(k => a[k] * (1 - t) ** 2 + 2 * b[k] * t * (1 - t) + d[k] * t * t), w, w];
      }),
      c,
      r < 0.8 ? 7 : 10,
    );
  const ring = (o, [a, b], [w, h], c, T) => {
    const n = Math.max(a, b) < 3 ? 20 : 32,
      seg = Math.max(w, h) < 0.8 ? 8 : 12;
    return sew(
      Array.from({ length: n }, (_, i) => {
        const t = (2 * Math.PI * i) / n;
        return Array.from({ length: seg }, (_, k) => {
          const u = (2 * Math.PI * k) / seg;
          return add(
            o,
            turned([(a + Math.cos(u) * w) * Math.cos(t), Math.sin(u) * h, (b + Math.cos(u) * w) * Math.sin(t)], T),
          );
        });
      }),
      c,
      true,
    );
  };
  // a piece of cloth about something: from one angle round to another (0 in front, 90 its left, 180 behind), through rings one under the other, with two sides and an edge, so that it may stand open. Pleats go out slowly and back at once, as one lies over the next
  const cloth = (s, c, inn) => {
    const R = s.rings.map(r => [...r.slice(0, 3), r[3] === undefined ? 1 : r[3]]),
      [a0, a1] = s.arc || [0, 360],
      shut = a1 - a0 > 359.9,
      [mx, mz] = s.mid || [0, 0],
      wide = Math.max(...R.map(r => Math.max(r[1], r[2]))),
      seg = Math.max(
        3,
        Math.round(((a1 - a0) / 360) * (s.pleats ? Math.max(24, s.pleats * 5) : wide < 1.2 ? 14 : wide < 3 ? 22 : 30)),
      ),
      m = shut ? seg : seg + 1,
      thick = s.thick || 0.16,
      deep = s.pleats ? (s.deep === undefined ? 0.1 : s.deep) : 0,
      n = R.length > 5 ? 2 : 3,
      Q = [];
    for (let i = 0; i + 1 < R.length; i++) {
      const [p, q, r, t] = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]];
      for (let j = 0; j < n + (i === R.length - 2 ? 1 : 0); j++)
        Q.push([0, 1, 2, 3].map(k => curve(p[k], q[k], r[k], t[k], j / n)));
    }
    const about = s.about || [0, 0, 0],
      at = (q, k, less) => {
        const a = ((a0 + ((a1 - a0) * k) / seg) * Math.PI) / 180,
          f = s.pleats ? (((((a * s.pleats) / (2 * Math.PI)) % 1) + 1) % 1) : 0,
          w = 1 + deep * q[3] * (s.pleats ? (f < 0.72 ? f / 0.72 : (1 - f) / 0.28) - 0.5 : 0),
          v = [mx + Math.sin(a) * Math.max(0.03, q[1] * w - less), q[0], mz + Math.cos(a) * Math.max(0.03, q[2] * w - less)]; // prettier-ignore
        return s.turn ? add(about, turned(sub(v, about), s.turn)) : v;
      },
      A = Q.map(q => Array.from({ length: m }, (_, k) => at(q, k, 0))),
      B = Q.map(q => Array.from({ length: m }, (_, k) => at(q, k, thick))),
      down = Q[0][0] > Q.at(-1)[0],
      out = [],
      face = (p, c) => out.push({ p: down ? p : p.reverse(), c });
    for (let i = 0; i + 1 < Q.length; i++) {
      for (let k = 0; k < seg; k++) {
        const l = (k + 1) % m;
        face([A[i][k], A[i + 1][k], A[i + 1][l], A[i][l]], c);
        face([B[i][l], B[i + 1][l], B[i + 1][k], B[i][k]], inn);
      }
      if (!shut) {
        face([A[i + 1][0], A[i][0], B[i][0], B[i + 1][0]], c);
        face([A[i][seg], A[i + 1][seg], B[i + 1][seg], B[i][seg]], c);
      }
    }
    const z = Q.length - 1;
    for (let k = 0; k < seg; k++) {
      const l = (k + 1) % m;
      face([A[0][k], A[0][l], B[0][l], B[0][k]], c);
      face([A[z][l], A[z][k], B[z][k], B[z][l]], c);
    }
    return out;
  };
  // a lock of hair that lies on a head: a flat strand, its broad side turned away from the point \`mid\`. It begins at \`root\` of its width, is widest a third of the way down and ends in a point (\`tress\` in tools/blender/animals.py)
  const lock = (s, c) => {
    const P = s.path,
      n = P.length > 4 ? 3 : 4,
      seg = s.wide < 0.7 ? 6 : 8,
      root = s.root === undefined ? 0.45 : s.root,
      Q = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const [p, q, r, t] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
      for (let j = 0; j < n + (i === P.length - 2 ? 1 : 0); j++)
        Q.push([0, 1, 2].map(k => curve(p[k], q[k], r[k], t[k], j / n)));
    }
    return sew(
      Q.map((q, i) => {
        const t = unit(sub(Q[Math.min(i + 1, Q.length - 1)], Q[Math.max(i - 1, 0)])),
          k = i / (Q.length - 1);
        let o = sub(q, s.mid);
        o = unit(add(o, t, -dot(o, t)));
        const e = cross(t, o),
          w =
            k < 0.35
              ? root + (1 - root) * Math.sin((k / 0.35) * (Math.PI / 2))
              : Math.max(0.02, Math.cos(((k - 0.35) / 0.65) * (Math.PI / 2)) ** 0.85);
        return Array.from({ length: seg }, (_, j) => {
          const a = (2 * Math.PI * j) / seg;
          return add(add(q, e, Math.cos(a) * s.wide * w), o, Math.sin(a) * s.thick * Math.max(0.05, w));
        });
      }),
      c,
    );
  };
  // faces cut along a level: where the coordinate a is d. [those under it, those over it]
  const split = (L, a, d) => {
    const under = [],
      over = [];
    for (const f of L) {
      const s = f.p.map(v => v[a] - d);
      if (s.every(v => v <= 1e-6)) under.push(f);
      else if (s.every(v => v >= -1e-6)) over.push(f);
      else {
        const lo = [],
          hi = [];
        f.p.forEach((v, i) => {
          const j = (i + 1) % f.p.length;
          if (s[i] <= 0) lo.push(v);
          if (s[i] >= 0) hi.push(v);
          if ((s[i] < 0 && s[j] > 0) || (s[i] > 0 && s[j] < 0)) {
            const q = mid(v, f.p[j], s[i] / (s[i] - s[j]));
            q[a] = d;
            lo.push(q);
            hi.push(q);
          }
        });
        if (lo.length > 2) under.push({ p: lo, c: f.c });
        if (hi.length > 2) over.push({ p: hi, c: f.c });
      }
    }
    return [under, over];
  };
  // another colour for what lies in a place, with a clean edge
  const LIMITS = {
    above: [[1, 1]],
    below: [[1, 1]],
    front: [[2, 1]],
    back: [[2, 1]],
    in: [
      [0, 1],
      [0, -1],
    ],
    out: [
      [0, 1],
      [0, -1],
    ],
  };
  const painted = (L, rules, inks) => {
    for (const r of rules || []) {
      for (const k in LIMITS) if (r[k] !== undefined) for (const [a, s] of LIMITS[k]) L = split(L, a, r[k] * s).flat();
      const c = inks.get(r.c);
      L = L.map(f => {
        const [x, y, z] = [0, 1, 2].map(a => f.p.reduce((s, v) => s + v[a], 0) / f.p.length),
          inside =
            (r.above === undefined || y > r.above) &&
            (r.below === undefined || y < r.below) &&
            (r.front === undefined || z > r.front) &&
            (r.back === undefined || z < r.back) &&
            (r.in === undefined || Math.abs(x) < r.in) &&
            (r.out === undefined || Math.abs(x) > r.out);
        return inside ? { p: f.p, c } : f;
      });
    }
    return L;
  };
  const other = L => L.map(f => ({ p: f.p.map(v => [-v[0], v[1], v[2]]).reverse(), c: f.c }));
  const made = (s, inks) => {
    const c = inks.get(s.c),
      three = v => (typeof v === "number" ? [v, v, v] : v),
      L =
        s.shape === "ball"
          ? ball(s.at, three(s.r), c, s.turn)
          : s.shape === "limb"
            ? limb(s.path, c, s.flat)
            : s.shape === "spike"
              ? spike(s.path, s.r, c)
              : s.shape === "cloth"
                ? cloth(s, c, s.inside ? inks.get(s.inside) : c)
                : s.shape === "lock"
                  ? lock(s, c)
                  : s.shape === "stack"
                    ? stack(s.rings, c, s.square)
                    : ring(s.at, three(s.r), three(s.thick), c, s.turn),
      P = painted(L, s.paint, inks);
    return s.both ? [...P, ...other(P)] : P;
  };
  const tris = L => L.reduce((n, f) => n + f.p.length - 2, 0);
  // how far the skin comes forward at a place seen from in front, and which way it looks there. null: there is none
  const front = (L, x, y) => {
    let best = null;
    for (const { p } of L)
      for (let i = 1; i + 1 < p.length; i++) {
        const [a, b, c] = [p[0], p[i], p[i + 1]],
          d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(d) < 1e-9) continue;
        const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d,
          v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        if (!best || z > best.z) best = { z, n: unit(cross(sub(b, a), sub(c, a))) };
      }
    return best;
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
    hex = c =>
      "#" +
      c
        .map(v =>
          Math.max(0, Math.min(255, Math.round(v)))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
  // the four tones of a colour: light, itself, and two shades. A shade is the same colour deeper, turned a little toward violet (toward rose, in what is warm and pale as skin is); mixed with one grey violet for all, whatever was light went the colour of dust
  const tones = c => {
    const a = rgb(c),
      most = Math.max(...a) / 255,
      least = Math.min(...a) / 255,
      pale = most > 0 ? 1 - (most - least) / most : 1, // (1: a white, a grey or a black)
      warm = Math.max(0, Math.min(1, (a[0] - a[2]) / 60)) * Math.max(0, Math.min(1, (most - 0.35) * 3)),
      by = (cool, rose) => a.map((v, i) => v * (cool[i] + (rose[i] - cool[i]) * warm));
    return [
      a.map((v, i) => v + ([255, 253, 244][i] - v) * (0.3 + 0.12 * pale)),
      a,
      by([0.76, 0.73, 0.86], [0.98, 0.88, 0.84]),
      by([0.54, 0.48, 0.68], [0.88, 0.7, 0.68]),
    ].map(hex);
  };

  // ---- the model as the engine has it: {D, parts, front, face}, as monModel gives them (src/hd2dmon.js)
  // fine: how finely a drawn body is made (sculpt.js), for whoever is at work on one
  const build = (q, P, fine) => {
    const bad = t => {
      P.push(t);
      return null;
    };
    const pal = [],
      mats = [],
      glow = [],
      lined = [], // (the game draws a line round these: B3_FS_SET, src/b3dgl.js)
      inks = new Map(),
      hue = (name, L) => {
        inks.set(name, mats.length);
        mats.push(L.map(c => pal.push(c) - 1));
      };
    for (const k of Object.keys(q.colours)) {
      const v = q.colours[k],
        c = typeof v === "string" ? v : v.c;
      if (v.glow) glow.push(mats.length);
      else if (v.lined) lined.push(mats.length);
      hue(k, v.flat || v.glow ? [c, c, c, c] : tones(c));
    }
    // (these can't be the names of anybody's colours)
    for (const [k, c] of [
      ["*K", "#1a1420"],
      ["*L", "#ffffff"],
      ["*R", "#d85a68"],
      ["*E", "#7a4a2c"],
    ])
      hue(k, [c, c, c, c]);
    const letter = k => String.fromCharCode(65 + inks.get(k));

    // the parts, each of a pair by itself: {name, of, role, arg, at, L, by}
    const M = [];
    let count = 0;
    // (a drawn one comes in parts already, cut at its joints and with its skin sewn over them)
    let body = null;
    if (q.drawn)
      try {
        const many = b => b.parts.reduce((n, o) => n + o.I.length / 3, 0);
        body = S0.make(q.drawn, fine);
        // (more than fits: coarser, and all there. Everybody's device comes to the same)
        const n = many(body);
        if (!fine && n > MOST.tris * 0.9) body = S0.make(q.drawn, undefined, Math.sqrt(n / (MOST.tris * 0.75)));
      } catch (e) {
        return bad("no body can be made of what is in drawn: an outline is too thin, or what it belongs to lies too far away"); // prettier-ignore
      }
    if (body)
      for (const o of body.parts) {
        const F = [];
        for (let i = 0; i < o.I.length; i += 3) F.push({ p: [o.V[o.I[i]], o.V[o.I[i + 1]], o.V[o.I[i + 2]]], c: 0 });
        count += F.length;
        M.push({ by: o.name, s: o.arg, p: {}, role: o.role, name: o.name, of: M[o.of] || null, arg: o.arg, at: [...o.at], L: F, own: o }); // prettier-ignore
      }
    if (count > MOST.tris) return bad("the body has more than " + MOST.tris + " triangles. Fewer or smaller things in drawn.more"); // prettier-ignore
    const legs = (q.parts || []).filter(p => p.role === "leg").sort((a, b) => b.at[2] - a.at[2]);
    for (const p of q.parts || []) {
      let L = [];
      for (const s of p.shapes) {
        const F = made(s, inks);
        count += tris(F) * (p.pair ? 2 : 1);
        if (count > MOST.tris)
          return bad(
            "the model is too fine: it has more than " +
              MOST.tris +
              " triangles. Use fewer or smaller shapes, and fewer paint rules",
          );
        L = L.concat(F);
      }
      const role = p.role || "",
        base =
          role === "leg"
            ? "leg" + (q.stand === "four" ? (p === legs[0] ? "f" : "b") : "")
            : role === "arm"
              ? "arm"
              : "p" + q.parts.indexOf(p) + role;
      for (const s of p.pair ? [1, -1] : [0]) {
        const up = M.find(m => m.by === p.of && (m.s === s || !m.s));
        M.push({
          by: p.name,
          s,
          p,
          role,
          name: base + (s ? (s > 0 ? "l" : "r") : ""),
          of: up || null,
          // (four legs step on the diagonal)
          arg: role === "leg" && q.stand === "four" && p !== legs[0] ? -s : s,
          at: [p.at[0] * (s < 0 ? -1 : 1), p.at[1], p.at[2]],
          L: s < 0 ? other(L) : L,
        });
      }
    }
    // down onto the ground, by the feet
    const low = L => L.reduce((m, f) => f.p.reduce((n, v) => Math.min(n, v[1]), m), 1e9),
      feet = M.filter(m => m.role === "leg" && !body),
      down = Math.min(...(feet.length ? feet : M).map(m => low(m.L)));
    let hi = -1e9,
      wide = 0;
    for (const m of M) {
      m.at[1] -= down;
      // (a corner may belong to several faces)
      m.L = m.L.map(f => ({ p: f.p.map(v => [v[0], v[1] - down, v[2]]), c: f.c }));
      for (const f of m.L)
        for (const v of f.p) {
          hi = Math.max(hi, v[1]);
          wide = Math.max(wide, Math.abs(v[0]), Math.abs(v[2]));
        }
    }
    if (hi < HIGH[0] || hi > HIGH[1])
      return bad(
        "the model is " +
          round(hi) +
          " high from its feet to its top, and has to be " +
          HIGH.join(" to ") +
          ". About 30 is right for a person",
      );
    if (wide > WIDE) return bad("the model reaches " + round(wide) + " out from its middle, and may reach " + WIDE);

    // ---- the face, thrown on from in front
    // (on a drawn body places and sizes go by its own measure, so that a face stays on its head whatever becomes of the legs: on the head from its middle, on the body from its waist, y up)
    const unit1 = body ? (body.scale * (body.hs[0] + body.hs[1] + body.hs[2])) / 3 : 1,
      spotOn = ([x, y], on) => {
        if (!body) return [x, y];
        const h = on === "head",
          o = body.put(h ? body.hc : q.drawn.J.waist);
        return [x * body.scale * (h ? body.hs[0] : 1), o[1] + y * body.scale * (h ? body.hs[1] : 1)];
      };
    const st = [],
      face = [],
      looks = { shut: [], sleep: [], happy: [], talk: [] },
      strokes = (L, k, E) =>
        L.map(([a, v, c]) => [
          STROKES[a] || a,
          v.map(n => n * k),
          letter(own(STROKES, a) ? c : c === "E" ? E : "*" + c),
        ]),
      stamp = (m, x, y, what, turn) => {
        const h = front(m.L, x, y - down);
        if (!h) {
          let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
          for (const f of m.L)
            for (const v of f.p) {
              x0 = Math.min(x0, v[0]);
              x1 = Math.max(x1, v[0]);
              y0 = Math.min(y0, v[1] + down);
              y1 = Math.max(y1, v[1] + down);
            }
          bad(
            what +
              " miss " +
              JSON.stringify(m.by) +
              ": nothing of it is at x " +
              round(x) +
              ", y " +
              round(y) +
              ". It goes from x " +
              round(x0) +
              " to " +
              round(x1) +
              " and from y " +
              round(y0) +
              " to " +
              round(y1),
          );
          return false;
        }
        const yaw =
          turn !== undefined
            ? ((turn * Math.PI) / 180) * Math.sign(x)
            : Math.max(-0.7, Math.min(0.7, Math.atan2(h.n[0], Math.max(0.05, h.n[2])) * 0.75));
        st.push([
          M.indexOf(m),
          round(x),
          round(y - down),
          round(h.z),
          round(Math.sin(yaw)),
          0,
          round(Math.cos(yaw)),
          "",
          0,
        ]);
        return true;
      },
      head = M.find(m => m.role === "head");
    // (the small face, for a picture of a few dots: src/hd2dcast.js)
    const dots = (L, i) => (typeof faceDots === "function" ? faceDots(L, i) : "" + letter("*K"));
    if (q.eyes) {
      const e = body ? { ...q.eyes, at: spotOn(q.eyes.at, "head"), size: q.eyes.size * unit1 } : q.eyes,
        big = e.draw ? strokes(e.draw, e.size) : strokes(EYES[e.kind], e.size, e.colour || "*E"),
        L = e.at[0] < 0.3 * unit1 ? [0] : [e.at[0], -e.at[0]],
        first = st.length;
      for (const x of L) if (!stamp(head, x, e.at[1], "the eyes", e.turn)) return null;
      let w = 0,
        h = 0;
      // (what is far larger than an eye is a patch about it: it stays when the eye is shut, and says nothing of how wide it is)
      const far1 = ([k, v]) => k !== "l" && Math.max(...(k === "p" ? v.map(Math.abs) : [Math.abs(v[0]) + v[2], Math.abs(v[1]) + v[3]])) > 1.45 * e.size, // prettier-ignore
        under = big.filter(far1);
      for (const [k, v] of big.filter(q => !far1(q)))
        if (k === "e" || k === "h") {
          w = Math.max(w, Math.abs(v[0]) + v[2]);
          h = Math.max(h, Math.abs(v[1]) + v[3]);
        } else
          for (let i = k === "l" ? 1 : 0; i < v.length; i += 2) {
            w = Math.max(w, Math.abs(v[i]));
            h = Math.max(h, Math.abs(v[i + 1]));
          }
      w = Math.min(w, 1.4 * e.size) * 0.86;
      h = Math.min(h, 1.5 * e.size);
      const t = Math.max(0.2, w * 0.19),
        K = letter("*K"),
        shut = [
          ...under,
          ["l", [t, -w, h * 0.12, -w * 0.55, -h * 0.2, 0, -h * 0.3, w * 0.55, -h * 0.2, w, h * 0.12], K],
        ],
        glad = [
          ...under,
          ["l", [t, -w, -h * 0.25, -w * 0.55, h * 0.2, 0, h * 0.36, w * 0.55, h * 0.2, w, -h * 0.25], K],
        ];
      L.forEach((_, i) => {
        const s = st[first + i];
        s[7] = dots(big, i === 1);
        s[8] = s[7]
          .split("/")
          .map((r, j, a) => (j === a.length >> 1 ? K : ".").repeat(r.length))
          .join("/");
        for (const [k, a] of [
          ["shut", shut],
          ["sleep", shut],
          ["happy", glad],
        ])
          looks[k].push([first + i, i, a, s[8]]);
      });
      if (e.other && L.length > 1) {
        // (the right one by itself: its strokes turned over here, as those of a pair are by whoever draws them)
        const two = strokes(e.other, e.size).map(([k, v, c]) => [
          k,
          k === "p"
            ? v.map((n, i) => (i % 2 ? n : -n))
            : k === "l"
              ? v.map((n, i) => (i % 2 ? -n : n))
              : [-v[0], ...v.slice(1)],
          c,
        ]);
        st[first + 1][7] = dots(two, false);
        face.push(["" + first, big], ["" + (first + 1), two]);
      } else face.push([L.length > 1 ? "" + first + (first + 1) : "" + first, big]);
    }
    if (q.mouth) {
      const m = q.mouth,
        w = m.width * unit1,
        big = m.draw ? strokes(m.draw, unit1) : strokes(MOUTHS[m.kind](w), 1);
      if (!stamp(head, ...spotOn(m.at, "head"), "the mouth's middle", undefined)) return null;
      const i = st.length - 1,
        wide = strokes(open(Math.max(0.6, w * 0.85), Math.max(0.8, w * 0.9)), 1);
      st[i][7] = dots(big, false);
      face.push(["" + i, big]);
      for (const k of ["happy", "talk"]) looks[k].push([i, 0, wide, st[i][7]]);
    }
    for (const m of q.marks || []) {
      const on = M.find(o => o.by === m.on),
        big = strokes(m.draw, unit1),
        to = spotOn(m.at, m.on),
        L = m.pair ? [to[0], -to[0]] : [to[0]],
        first = st.length;
      for (const x of L) if (!stamp(on, x, to[1], "the marks", undefined)) return null;
      L.forEach((_, i) => (st[first + i][7] = dots(big, i === 1)));
      face.push([L.length > 1 ? "" + first + (first + 1) : "" + first, big]);
    }

    // ---- knees, ankles and elbows: a limb is cut level there, and a ball of its own colour put in the gap. The skin runs on over it (b3Skin in src/b3dgl.js)
    const cut = (m, y, role) => {
      const [under, over] = split(m.L, 1, y),
        rim = [],
        hues = new Map();
      for (const f of under) {
        const E = f.p.filter(v => Math.abs(v[1] - y) < 1e-4);
        rim.push(...E);
        // (the colour there is most of round the cut, and not that of whatever is made the finest)
        if (E.length > 1) hues.set(f.c, (hues.get(f.c) || 0) + Math.hypot(E[0][0] - E[1][0], E[0][2] - E[1][2]));
      }
      if (rim.length < 6 || !hues.size || !over.length) return m;
      const [x0, x1] = [Math.min(...rim.map(v => v[0])), Math.max(...rim.map(v => v[0]))],
        [z0, z1] = [Math.min(...rim.map(v => v[2])), Math.max(...rim.map(v => v[2]))],
        at = [(x0 + x1) / 2, y, (z0 + z1) / 2],
        r = [
          ((x1 - x0) / 2) * 0.96, // (in a stump it stays out of the sole)
          Math.min((Math.min(x1 - x0, z1 - z0) / 2) * 0.9, role === "elbow" ? 1e9 : y * 0.8),
          ((z1 - z0) / 2) * 0.96,
        ].map(v => Math.max(0.05, v)),
        c = [...hues].sort((a, b) => b[1] - a[1])[0][0],
        j = {
          by: "",
          s: m.s,
          p: m.p,
          role,
          name: m.name + role,
          of: m,
          arg: m.s,
          at,
          L: [...ball(at, r, c), ...under],
        };
      m.L = over;
      M.push(j);
      // (what hung from the part that is lower now goes with it)
      for (const o of M) if (o !== j && o.of === m && o.at[1] < y) o.of = j;
      return j;
    };
    for (const m of body ? [] : M.slice()) {
      if (m.role === "leg") {
        const y = m.at[1],
          k = m.p.knee ? cut(m, y * m.p.knee, "shin") : m;
        if (m.p.ankle) cut(k, y * m.p.ankle, "foot");
      } else if (m.role === "arm") {
        const lo = low(m.L),
          y = m.p.elbow !== undefined ? m.p.elbow - down : m.at[1] - (m.at[1] - lo) * 0.52;
        // (an arm that is held out has nothing to be cut level)
        const out = Math.max(...m.L.map(f => Math.max(...f.p.map(v => Math.abs(v[0] - m.at[0])))));
        if (m.p.elbow !== undefined || m.at[1] - lo > out * 1.1) cut(m, y, "elbow");
      }
    }
    if (M.length > MOST.rig)
      return bad(
        "there are " +
          M.length +
          " joints in all, counting both of a pair and the knees, ankles and elbows, and " +
          MOST.rig +
          " fit",
      );
    // (each after what it hangs from)
    const order = [],
      put = m => {
        if (order.includes(m)) return;
        if (m.of) put(m.of);
        order.push(m);
      };
    M.forEach(put);
    for (const s of st) s[0] = order.indexOf(M[s[0]]);

    // ---- corners that are in one place and of one colour are one
    const parts = order.map(m => {
      if (m.own) {
        const o = m.own,
          n = o.C.length;
        return {
          p: Float32Array.from(o.V.flatMap(v => [v[0], v[1] - down, v[2]])),
          N: Float32Array.from(o.N),
          c: Uint8Array.from(o.C, c => inks.get(body.hues[c])),
          I: Uint16Array.from(o.I),
          q: new Float32Array(n * 4),
          // (its normals are right as they are, and S says what each corner goes with as well: b3MonMesh)
          own: true,
          S: Float32Array.from(o.S, (v, i) => (i % 2 ? v : order.indexOf(M[v]))),
        };
      }
      const at = new Map(),
        V = [],
        N = [],
        C = [],
        I = [],
        snap = v => Math.round(v * 32) / 32;
      for (const f of m.L) {
        const ids = f.p.map(v => {
          const w = v.map(snap),
            k = w.join() + "," + f.c;
          let i = at.get(k);
          if (i === undefined) {
            at.set(k, (i = C.length));
            V.push(...w);
            N.push(0, 0, 0);
            C.push(f.c);
          }
          return i;
        });
        for (let i = 1; i + 1 < ids.length; i++) {
          const T = [ids[0], ids[i], ids[i + 1]];
          if (new Set(T).size < 3) continue;
          const [a, b, c] = T.map(k => V.slice(k * 3, k * 3 + 3)),
            n = cross(sub(b, a), sub(c, a));
          if (size(n) < 1e-6) continue;
          I.push(...T);
          for (const k of T) for (let x = 0; x < 3; x++) N[k * 3 + x] += n[x];
        }
      }
      for (let k = 0; k < N.length; k += 3) {
        const n = N[k] || N[k + 1] || N[k + 2] ? unit(N.slice(k, k + 3)) : [0, 1, 0];
        [N[k], N[k + 1], N[k + 2]] = n;
      }
      return {
        p: Float32Array.from(V),
        N: Float32Array.from(N),
        c: Uint8Array.from(C),
        I: Uint16Array.from(I),
        q: new Float32Array(C.length * 4),
      };
    });
    if (parts.some(p => p.c.length > 65000)) return bad("one part has too many corners. Use fewer shapes in it");
    const reach = Math.max(
        ...parts.map(p =>
          p.p.reduce(
            (m, v, i) => (i % 3 === 0 ? Math.max(m, (Math.hypot(v, p.p[i + 2]) * 1.12) / 21, p.p[i + 1] / 40) : m),
            0,
          ),
        ),
      ),
      w = q.walk,
      floats = q.stand === "floats",
      ink = pal.push(q.outline || "#1c1424") - 1,
      D = {
        n: parts.reduce((n, p) => n + p.c.length, 0),
        t: parts.reduce((n, p) => n + p.I.length / 3, 0),
        rig: order.map(m => [
          m.name,
          m.of ? order.indexOf(m.of) : -1,
          ...m.at.map(round),
          m.role,
          m.arg,
          m.p.swing !== undefined && !/^(shin|foot|elbow)$/.test(m.role) ? m.p.swing : 1,
          0,
        ]),
        st,
        ln: [],
        mats,
        ink: [ink, ink],
        gait: Object.assign(
          { plan: STANDS[q.stand], bob: 0.7, roll: floats ? 0 : 0.05, lean: floats ? 0.12 : 0.04, quick: 1.1 },
          q.stand === "four" ? null : { acts: 1 },
          floats ? { up: 2.6 } : { walk: WALKS[w], run: RUNS[RUN_OF[w]] },
        ),
        pal,
        stance: { head: 1, tail: -0.25, arm: 0.1, swing: floats ? 0.05 : 0.12 },
        looks: Object.fromEntries(Object.entries(looks).filter(([, L]) => L.length)),
        face,
        glow,
        lined,
      };
    if (D.t > MOST.tris)
      return bad(
        "the model is too fine: it has " +
          D.t +
          " triangles, and " +
          MOST.tris +
          " fit. Use fewer or smaller shapes, and fewer paint rules",
      );
    if (reach > 1) D.room = round(reach);
    let far = 0;
    for (const p of parts) for (let i = 2; i < p.p.length; i += 3) far = Math.max(far, p.p[i]);
    return {
      D,
      parts,
      front: far,
      face,
      from: mats.map((_, i) => "b" + i),
      facts: { high: round(hi), triangles: D.t, joints: D.rig.length, names: [...inks.keys()] },
    };
  };

  // ---- both at once. {model: as it is kept, built} or {problems: [in words]}. The same model is worked out once
  // fine: how finely a drawn body is made (sculpt.js), for a quick look while somebody is at it. Such a one isn't kept
  const KNOWN = new Map(),
    LARGE = 8; // (so many of the drawn ones are kept: they are the large ones)
  const check = (raw, fine) => {
    let text;
    try {
      text = typeof raw === "string" ? raw : JSON.stringify(raw);
    } catch (e) {}
    if (typeof text !== "string") return { problems: ["That is no model."] };
    if (text.length > MOST.bytes * 2)
      return { problems: ["That is too long for a model: " + text.length + " letters, and " + MOST.bytes + " fit."] };
    if (!fine && KNOWN.has(text)) return KNOWN.get(text);
    let r;
    try {
      const P = [],
        model = read(JSON.parse(text), P),
        built = P.length ? null : build(model, P, fine),
        long = JSON.stringify(model).length;
      if (!P.length && long > MOST.bytes) P.push("The model is " + long + " letters long, and " + MOST.bytes + " fit.");
      r = P.length ? { problems: P } : { model, built };
    } catch (e) {
      r = {
        problems: [
          e instanceof SyntaxError ? "That is no JSON: " + e.message : "That model can't be made: " + e.message,
        ],
      };
    }
    if (fine) return r;
    const drawn = r.model && r.model.drawn ? [...KNOWN].filter(([, q]) => q.model && q.model.drawn) : [];
    if (drawn.length >= LARGE) KNOWN.delete(drawn[0][0]);
    if (KNOWN.size > 40) KNOWN.delete(KNOWN.keys().next().value);
    KNOWN.set(text, r);
    return r;
  };

  // ---- one to begin with, and how it is done
  const EXAMPLE = {
    stand: "two",
    walk: "bounce",
    colours: { fur: "#c8743c", cream: "#f6e6cc", coat: "#2f6f74", dark: "#3a2c34", iris: "#e0a030" },
    parts: [
      {
        name: "body",
        at: [0, 10, 0],
        shapes: [
          {
            shape: "limb",
            c: "coat",
            path: [
              [0, 8.5, 0, 2.6, 2.2],
              [0, 11, 0, 3.3, 2.8],
              [0, 15, 0, 2.8, 2.3],
              [0, 18, 0, 1.6, 1.5],
            ],
            paint: [{ c: "cream", in: 0.9, front: 0.5, above: 10 }],
          },
        ],
      },
      {
        name: "leg",
        role: "leg",
        of: "body",
        at: [1.6, 9, 0],
        shapes: [
          {
            shape: "limb",
            c: "dark",
            path: [
              [1.5, 9, 0, 1.6],
              [1.8, 5, 0.3, 1.2],
              [1.9, 1.4, -0.2, 0.95],
            ],
          },
          { shape: "ball", c: "fur", at: [1.9, 0.9, 1], r: [1.4, 0.9, 2.2] },
        ],
      },
      {
        name: "arm",
        role: "arm",
        of: "body",
        at: [2.8, 16.4, 0],
        shapes: [
          {
            shape: "limb",
            c: "coat",
            path: [
              [2.4, 16.6, 0, 1.1],
              [4, 13.6, 0, 1.15],
              [4.7, 10.8, 0.3, 1.1],
            ],
          },
          { shape: "ball", c: "fur", at: [4.8, 9.6, 0.5], r: 1.25 },
        ],
      },
      {
        name: "head",
        role: "head",
        of: "body",
        at: [0, 18, 0],
        shapes: [
          {
            shape: "ball",
            c: "fur",
            at: [0, 22.6, 0.2],
            r: [4.4, 4, 4],
            paint: [{ c: "cream", below: 21, front: 0.5 }],
          },
          {
            shape: "limb",
            c: "cream",
            path: [
              [0, 21, 2.8, 1.9, 1.5],
              [0, 20.8, 5, 1.3, 1.1],
              [0, 20.9, 6.2, 0.6, 0.5],
            ],
          },
          { shape: "ball", c: "dark", at: [0, 21.6, 6.3], r: [0.8, 0.6, 0.6] },
        ],
      },
      {
        name: "ear",
        role: "ear",
        of: "head",
        pair: true,
        at: [2.4, 25.4, 0],
        shapes: [
          {
            shape: "limb",
            c: "fur",
            path: [
              [2.3, 25, 0, 1.6, 0.9],
              [3.1, 28, -0.2, 1.1, 0.7],
              [3.6, 30.4, -0.4, 0.1, 0.1],
            ],
            paint: [{ c: "dark", above: 28.8 }],
          },
        ],
      },
      {
        name: "tail",
        role: "tail",
        of: "body",
        at: [0, 10, -2],
        shapes: [
          {
            shape: "limb",
            c: "fur",
            path: [
              [0, 10, -2, 0.8],
              [0, 9.6, -5, 1.8],
              [0, 12, -8, 2.3],
              [0, 16, -8.6, 1.4],
              [0, 18.4, -7.8, 0.1],
            ],
            paint: [{ c: "cream", above: 14.4 }],
          },
        ],
      },
    ],
    eyes: { at: [1.7, 23.4], size: 1, kind: "round", colour: "iris" },
    mouth: { at: [0, 20.2], width: 0.9, kind: "smile" },
  };
  const GUIDE = `A character's model for Myrgic Isles is one JSON object: a list of rounded shapes on joints, with colours and a face.

AXES: x is its own left, y is up, z is the way it faces. The ground is y 0. A person is about 30 high (${HIGH.join(" to ")} may be); how tall it stands in the game is said apart. Draw the soles at y 0: whatever is lowest on the legs is set down on the ground. All places are in these axes, also in paint and in parts that hang from others.

THE MODEL
  stand    "two" (legs), "four", or "floats" (no legs)
  (on four legs it walks, runs and swims, but has no poses: it can't sit, wave or lie down)
  walk     two: ${GAITS.two.join(", ")}; four: ${GAITS.four.join(", ")}
  colours  up to ${MOST.colours} by name: {"fur": "#c8743c"}. Light and shade are made from it, and it looks duller in the game than it is written, so choose it brighter. {"c": "#ffe08a", "glow": true} shines, {"c": "#1a1420", "flat": true} has no shade
           {"c": "#ffa98c", "lined": true}: the game draws a dark line where it ends on another colour of the character, for a beak on a pale face, or a mouth where two colours meet. Line one of the two: between two lined colours there is no line, and what glows has none. Don't model outlines out of thin black shapes
           (white and black go beige and brown in the shade: use flat for ink, eyes and teeth)
  outline  "#rrggbb", may be left out
  parts    the first is the body; 1 to ${MOST.parts}
  eyes, mouth, marks   may be left out

A PART {name, role, of, at, shapes}
  of       the name of the part it hangs from, which comes before it
  at       [x, y, z] of its joint: the point it turns about
  role     head (exactly one), arm, leg, ear, tail, hair, hang (what dangles), fin, wing; left out, it just comes along
  pair     true: it is given for the left side, x above 0, and the right is its mirror. Arms, legs and wings always are pairs, said or not. What hangs from a pair is a pair too, so to put something in one hand is not possible: hang it from the body, the head or a mouth
  swing    0 to 2, how much it moves (1)
  knee, ankle   of a leg: how high they are, as parts of the joint's own height above the ground (0.55 and 0.18). 0: none. The leg is cut level there and a ball of its colour fills the bend, so draw legs straight down, with nothing small at that height. The knee always bends forward. For a stumpy foot say "ankle": 0
  elbow    of an arm that hangs down, its height y (half way if it isn't said)
  Two legs: one part "leg". Four: two, one further forward. Arms and legs hang from the body.

A SHAPE, all with c (a colour's name); both: true adds its mirror image in the same part
  {"shape": "ball", "at": [x,y,z], "r": 2 or [x,y,z], "turn": [degrees about x, y, z]}   done in that order: x above 0 tips its front down, y turns it to its left, z lifts its left side
  {"shape": "limb", "path": [[x,y,z, half width, half depth], ...]}   2 to ${MOST.points} points, smooth between them; one number for a round one. On a line that runs forward, like a snout or a beak, the second is half its height. The ends are rounded and bulge past the last point, the wider the further: for hems, cuffs, hats and mushrooms say flat: true, which cuts them off. Bodies, limbs, snouts, tails, hats, locks of hair: nearly everything
  {"shape": "cloth", "rings": [[y, half width, half depth], ...]}   a piece of clothing round the body, thin and with an inside: skirts, coats, capes, collars. "arc": [from, to] in degrees leaves the rest open (0 is the front, 180 the back), "pleats": how many, "deep": how deep, "inside": a colour's name, "mid": [x, z]
  {"shape": "lock", "path": [[x,y,z], ...], "mid": [x,y,z], "wide": 1.2, "thick": 0.6}   a lock of hair, a feather, a leaf: flat, to a point, its flat side turned away from mid. "root": how wide it begins, as a part of wide
  {"shape": "stack", "rings": [[y, half width, front z, back z], ...]}   level slices one over the other, from below up, smooth between them, each with its own front and back: a head with a chin and a jaw. "square": 2 is an oval, 3 nearly a box. A fifth number in a ring, 0 to 0.6, draws its front in
  {"shape": "spike", "path": [from, by way of, to], "r": thickness at its root}   horns, tufts, claws
  {"shape": "ring", "at": [x,y,z], "r": 3 or [x,z], "thick": 0.5 or [out, up], "turn": [...]}   lies flat unless turned: brims, collars, haloes
  paint: up to ${MOST.paint} rules, later ones over earlier: {"c": colour, and where: above y, below y, front z, back z, in x (nearer the middle than that), out x (further)}. Where a rule says several, all must be so

THE FACE is thrown onto the head from in front
  eyes   {"at": [x, y] of the left one (x 0: a single eye), "size": 1, "kind": ${Object.keys(EYES).join(", ")}, "colour": a colour's name}. They blink, laugh and sleep by themselves. Size 1 is about 2 across. saucer: large and white; almond: a cat's; dot: small and black; sleepy: half shut. Keep them clear of a snout or a brim
         "other": a kind for the right eye alone, for a wink or a patch
  mouth  {"at": [x, y], "width": 1.4 (half of it; a beak needs none), "kind": ${Object.keys(MOUTHS).join(", ")}}
  marks  up to ${MOST.marks}: {"on": a part, "at": [x, y], "pair": true, "draw": [...]}
  draw   (for marks, or for eyes and mouth in place of kind) strokes from the middle, in the same units (times size for eyes), x outward and y up, the other side mirrored: ["oval" or "glint", [x, y, half width, half height], colour], ["line", [thickness, x, y, x, y, ...], colour], ["shape", [x, y, x, y, ...], colour]. On a round head what is further out seems to rise: draw it lower for a kind look

OR A BODY THAT IS DRAWN, in place of parts: "drawn": {"J": the joints, "parts": {...}, "more": [...]}, with "stand": "two". Every part has an outline from in front (f) and from the side (s); what lies inside both is solid, and all of it melts into one skin. In the game one is drawn under Create, Characters, Draw somebody
  Its measure is its own: a head is about 2.3 high, y goes DOWN, x is its left, z the way it faces, the hips lie near 0. How large it comes out is worked out
  J      [x, y, z] of each: ${S0.JOINTS.join(", ")}. Those with two sides are its left ones; crown to hips have x 0
  parts  all of ${Object.keys(S0.PARTS).join(", ")}: {"c": colour, "f": [[along the bone 0 to 1, across], ...], "s": the same, "n": 2 round to 6 a box, "k": how far it melts, 0.01 to 1, "bands": [[from, to, colour]]}. 3 to ${S0.TOP.points} points, going round. Of head, neck, chest and hips f is only the left half. A shoulder has only f, a foot only s
  more   up to ${S0.TOP.more}: hair, horns, clothes: {"name", "bone": one of the parts, "at": [x, y, z] from where that bone begins, "c", "f", "s": [[down, across], ...] from at, "n", "k", "both": true for one on each side, "cut": true to take away instead, "joint": ${S0.SWINGS.join(", ")} if it swings, "bands"}
  hair, ears: a colour, for simple ones. paws: true for no fingers
  Its eyes, mouth and marks go by the head: "at" is [x, y] from the middle of the head, 1 is as far as its edge; eyes.size about 0.24, mouth.width about 0.2, and strokes for a mouth are in the same measure. On "body" they go from the waist

WHAT MAKES A GOOD ONE
  Decide first what makes it itself: a silhouette, three or four colours, one odd detail. A big head reads best: a third of the height; or a small one on a long neck, if that is what makes it itself. The neck goes with the body.
  Let parts run into each other: a leg begins inside the body, a neck inside the head.
  End limbs on a small radius for a point. Lay a second, slightly larger shape over the first for clothes.
  Look at it from in front, from the side and from behind before you call it done.
  At most ${MOST.shapes} shapes (80 in one part), ${MOST.tris} triangles, ${MOST.rig} joints and ${MOST.bytes} letters. A ball costs 80 triangles if it is small, 320 to 2.5 across the middle, 1280 above that; a limb 250 to 1000; a ring 300 to 800; both and pair cost double.

FOUR LEGS, just the legs, for a body that lies along z at y 13
  {"name": "front", "role": "leg", "of": "body", "at": [3,11,5], "shapes": [{"shape": "limb", "c": "fur", "path": [[3,11,5,1.9], [3,5,5,1.2], [3,1,5.2,1.3]]}]}
  {"name": "hind", "role": "leg", "of": "body", "at": [3,11,-6], "shapes": [{"shape": "limb", "c": "fur", "path": [[3,11,-6,2.2], [3,5,-6,1.2], [3,1,-5.8,1.3]]}]}

AN EXAMPLE
${JSON.stringify(EXAMPLE)}`;
  return { check, GUIDE, EXAMPLE, MOST, tones };
})();
