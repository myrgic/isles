// A land out of a pack: how an island lies and what is built on it, written as data. A loaded pack goes from friend to friend by itself, so there is no code in it, and here is what it says instead: `"ground"` of an island (packs.js). It becomes a table like those in shores.js (LENT, "lands that aren't the nine's"), and from there on nothing asks where it came from.
//   shore    how far inside the shore a place is, in units, below 0 out in the water. It knows u (from the middle of the island toward the water before its stage) and v (across that)
//   height   how high it is there; it knows u, v and s, what shore came to
//   grass    0 to 1, how green it is; it knows s, y (how high), u and v
// Each of the three is a number, the name of something known, or a list: a word (WORDS, below) and what it is of. Or {"let": {"name": one of these, ...}, "be": one of these}: what is wanted more than once gets a name first, and each may use those before it. There are no loops and nothing calls itself, so whatever is written ends, and MOST says how long it may take
//   ways, planks, spans, falls, wet, still, level, house, clear, built, streets, climb, lamps, lamp, great, spots, look, grow, rock, green, blocks, lush, r, top, dock, berth    as shores.js has them, colours as "#rrggbb"
//   paint    [[red, green, blue], ...]: the colours of what is built, 0 to 1 and a little over. Shapes call them by their number in this list
//   shapes   what is built, from the middle of the island as [x, height, z] (SHAPES, below). A tool writes them down: tools/isles-ground.js
//   stands, trunks   what is in the way: [x, z, how far round], and from which height to which
// It is made anew from what is written here, and never drawn or measured by what it says of itself. A word that isn't here is a new line in WORDS or SHAPES: a game that hasn't got it says so, and leaves the pack out. Test: tests/isles-lands.js.
"use strict";
const LANDS = (() => {
  // (reach: how far from its middle anything of it may be, by its r, or it would lie over its neighbours. water: how long its brooks and pools are together, for each place in the sea near them is measured against all of them)
  const MOST = { r: 256, cost: 2400, names: 40, shapes: 6000, triangles: 60000, paint: 1500, stands: 1500, list: 60, reach: 1.3, water: 1200 }, // prettier-ignore
    { sm, noise, beach, sheer, line } = SHORES,
    has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k),
    finite = v => typeof v === "number" && Number.isFinite(v),
    thing = q => !!q && typeof q === "object" && !Array.isArray(q);

  // ---- the words of a formula. n: of how many it is, from and to; cost: what one costs; of: what it comes to
  const { sin, cos, atan2, hypot, sqrt, exp, abs, min, max } = Math,
    WORDS = {
      // (of as many as one likes, from the left)
      "+": { n: [2, 24], fold: (a, b) => a + b },
      "-": { n: [1, 24], fold: (a, b) => a - b, of: a => -a },
      "*": { n: [2, 24], fold: (a, b) => a * b },
      "/": { n: [2, 24], fold: (a, b) => a / b },
      min: { n: [2, 24], fold: (a, b) => min(a, b) },
      max: { n: [2, 24], fold: (a, b) => max(a, b) },
      // (what is left of a when b has gone into it as often as it goes)
      rest: { n: [2, 2], of: (a, b) => a % b },
      power: { n: [2, 2], cost: 2, of: (a, b) => a ** b },
      abs: { n: [1, 1], of: abs },
      root: { n: [1, 1], of: v => sqrt(v) },
      exp: { n: [1, 1], cost: 2, of: exp },
      sin: { n: [1, 1], cost: 2, of: sin },
      cos: { n: [1, 1], cost: 2, of: cos },
      // how far it is from the middle to [a, b], and which way
      far: { n: [2, 2], cost: 2, of: (a, b) => hypot(a, b) },
      way: { n: [2, 2], cost: 2, of: (a, b) => atan2(a, b) },
      // from 0 at a to 1 at b, gently
      slope: { n: [3, 3], cost: 2, of: sm },
      // ground is never quite even: -1 to 1, and another for every place
      noise: { n: [2, 2], cost: 6, of: noise },
      // what comes down to the water, by how far inside the shore it is: over sand, or as a rock out of the sea
      beach: { n: [1, 1], cost: 4, of: beach },
      sheer: { n: [1, 1], of: sheer },
      // 1 if it is so, and else 0
      "<": { n: [2, 2], of: (a, b) => (a < b ? 1 : 0) },
      ">": { n: [2, 2], of: (a, b) => (a > b ? 1 : 0) },
      "<=": { n: [2, 2], of: (a, b) => (a <= b ? 1 : 0) },
      ">=": { n: [2, 2], of: (a, b) => (a >= b ? 1 : 0) },
      and: { n: [2, 24], fold: (a, b) => (a && b ? 1 : 0) },
      or: { n: [2, 24], fold: (a, b) => (a || b ? 1 : 0) },
    };
  // (two that aren't like the others: ["if", what, then, else], and ["line", u, v, [[u, v], ...]], how far a place is from a line. A third number of a point is how wide the line is there)

  // one formula as a function of a row of numbers. know: the names, by their place in that row; t: {no(where, text), cost}
  const compile = (q, know, at, t, deep = 0) => {
    const zero = () => 0,
      no = text => (t.no(at, text), zero);
    if (finite(q)) return () => q;
    if (typeof q === "string")
      return know.has(q)
        ? (
            k => F =>
              F[k]
          )(know.get(q))
        : no('there is nothing called "' + q.slice(0, 20) + '" here');
    if (!Array.isArray(q)) return no("has to be a number, a name or a list");
    if (deep > 40) return no("goes too deep");
    const [w, ...L] = q,
      sub = (p, k) => compile(p, know, at + "[" + (k + 1) + "]", t, deep + 1);
    if (w === "if") {
      t.cost++;
      if (L.length !== 3) return no('"if" wants three: what, then, else');
      const [a, b, c] = L.map(sub);
      return F => (a(F) ? b(F) : c(F));
    }
    if (w === "line") {
      const P = L[2];
      if (L.length !== 3 || !Array.isArray(P) || P.length < 2 || P.length > MOST.list || !P.every(p => Array.isArray(p) && (p.length === 2 || p.length === 3) && p.every(finite))) return no('"line" wants u, v and a list of 2 to ' + MOST.list + " points"); // prettier-ignore
      if (P.some((p, k) => k && p[0] === P[k - 1][0] && p[1] === P[k - 1][1]))
        return no("two points of a line are one");
      t.cost += P.length * 4;
      const [a, b] = [sub(L[0], 0), sub(L[1], 1)];
      return F => line(a(F), b(F), P);
    }
    if (!has(WORDS, w)) return no("begins with no word there is: " + ["if", "line", ...Object.keys(WORDS)].join(" "));
    const { n, fold, of, cost = 1 } = WORDS[w];
    if (L.length < n[0] || L.length > n[1])
      return no('"' + w + '" is of ' + (n[0] === n[1] ? n[0] : n[0] + " to " + n[1]));
    t.cost += cost * L.length;
    const [a, b, c] = L.slice(0, 3).map(sub);
    if (L.length === 1) return F => of(a(F));
    if (L.length === 2) {
      const f = fold || of;
      return F => f(a(F), b(F));
    }
    if (!fold) return F => of(a(F), b(F), c(F));
    const more = L.slice(3).map((p, k) => sub(p, k + 3));
    return F => {
      let v = fold(fold(a(F), b(F)), c(F));
      for (const m of more) v = fold(v, m(F));
      return v;
    };
  };
  // one of the three. known: what it is told, in order; lo, hi: between these it stays, whatever is written
  const formula = (q, known, at, t, lo, hi) => {
    const know = new Map(known.map((k, i) => [k, i])),
      steps = [];
    let be = q;
    if (thing(q)) {
      for (const k of Object.keys(q)) if (k !== "let" && k !== "be") t.no(at, 'there is nothing called "' + k.slice(0, 30) + '"'); // prettier-ignore
      const L = q.let === undefined ? {} : q.let;
      be = q.be;
      if (!thing(L) || Object.keys(L).length > MOST.names)
        t.no(at + ".let", "has to be {name: formula}, " + MOST.names + " at most");
      else
        for (const k of Object.keys(L)) {
          if (!/^[a-zA-Z][a-zA-Z0-9]{0,15}$/.test(k) || know.has(k)) {
            t.no(at + ".let", '"' + k.slice(0, 20) + '" is no name, or is one that is taken');
            continue;
          }
          const f = compile(L[k], know, at + ".let." + k, t);
          know.set(k, known.length + steps.length);
          steps.push(f);
        }
    }
    const f = compile(be, know, thing(q) ? at + ".be" : at, t),
      F = new Float64Array(known.length + steps.length),
      from = known.length;
    return (a, b, c = 0, d = 0) => {
      F[0] = a;
      F[1] = b;
      if (from > 2) F[2] = c;
      if (from > 3) F[3] = d;
      for (let k = 0; k < steps.length; k++) F[from + k] = steps[k](F);
      const v = f(F);
      // (a root of less than nothing, or something by 0)
      return v >= lo && v <= hi ? v : v > hi ? hi : lo;
    };
  };

  // ---- what is built. Each is a list: a word, and what it wants; the last may be {more}, or left out. tri: how many triangles it comes to; put: how it is built, P moves a place to where the island is and C gives a colour
  // is: what it is made of. Without it, it is matt
  const IS = { light: 1, lamp: 1.5, window: 1.25, leaf: 2, glossy: 5, flag: 8, wall: 11 },
    kindOf = o => (o.is ? IS[o.is] : 0),
    // (colours from the bottom to the top: one for each ring)
    rings = (c, C, n) => {
      if (!Array.isArray(c)) return C(c);
      const L = c.map(C);
      return t => L[min(L.length - 1, Math.floor(t * n + 1e-6))];
    },
    round = { seg: [3, 48], rows: [2, 24] },
    SHAPES = {
      // ["box", [x, y, z] the middle of its foot, [wide, high, deep], colour, {turn, top: the colour on top}]
      box: {
        of: ["place", "size", "colour"],
        more: { turn: "number", top: "colour" },
        tri: () => 10,
        put: ({ M, P, C }, a, [w, h, d], c, o) => M.box(...P(a), w, h, d, C(c), kindOf(o), o.num || 0, o.turn || 0, o.top === undefined ? undefined : C(o.top)), // prettier-ignore
      },
      // ["beam", from, to, [how thick there, and here], colour, {seg, turn}]
      beam: {
        of: ["place", "place", "pair", "colour"],
        more: { seg: round.seg, turn: "number" },
        tri: q => ((q[5] && q[5].seg) || 7) * 4,
        put: ({ beam, P, C }, a, b, [r0, r1], c, o) => beam(P(a), P(b), r0, r1, C(c), kindOf(o), o.seg, o.turn),
      },
      // ["ball", its middle, [half as wide, as high, as deep], colour or colours from below, {seg, rows, rough, flat, half}]
      ball: {
        of: ["place", "size", "colours"],
        more: { seg: round.seg, rows: round.rows, rough: "rough", flat: "yes", half: "yes" },
        tri: q => ((q[4] && q[4].seg) || 10) * ((q[4] && q[4].rows) || 6) * 2,
        put: ({ M, P, C }, a, [x, y, z], c, { seg, rows = 6, rough, flat, half, ...o }) => M.ball(...P(a), x, y, z, rings(c, C, rows), { seg, rows, jag: rough, flat: !!flat, half: !!half, kind: kindOf(o), num: o.num }), // prettier-ignore
      },
      // ["turned", [x, z], [[how far round, how high], ...] from below, how many sides, colour or colours from below, {turn, rough, flat, squash, lean, open: 1 if nothing closes its top}]
      turned: {
        of: ["spot", "rings", "sides", "colours"],
        more: { turn: "number", rough: "rough", flat: "yes", squash: "small", lean: "lean", open: "yes" },
        tri: q => q[2].length * q[3] * 2,
        put: ({ M, P, C }, [x, z], R, seg, c, { turn, rough, flat, squash, lean, open, ...o }) => {
          const [X, , Z] = P([x, 0, z]);
          M.lathe(X, Z, R, seg, rings(c, C, R.length - 1), { turn, jag: rough, flat: !!flat, squash, lean, cap: !open, kind: kindOf(o), num: o.num }); // prettier-ignore
        },
      },
      // ["face", [three or four corners], colour or one for each corner, {way: the way it looks, or one for each corner}]: seen from one side
      face: {
        of: ["corners", "colours"],
        more: { way: "ways" },
        tri: q => q[1].length - 2,
        put: ({ M, P, C }, L, c, o) => M[L.length === 3 ? "tri" : "quad"](...L.map(P), Array.isArray(c) ? c.map(C) : C(c), kindOf(o), o.num || 0, o.way), // prettier-ignore
      },
      // ["sheet", [three or four corners], colour, colour behind, {gap}]: seen from both
      sheet: {
        of: ["corners", "colour", "colour"],
        more: { gap: "small" },
        tri: q => (q[1].length - 2) * 2,
        put: ({ M, P, C }, L, c, d, { gap, ...o }) => M.sides(L.map(P), C(c), C(d), { gap, kind: kindOf(o), num: o.num }), // prettier-ignore
      },
      // ["stone", the middle of its foot, [half as wide, half as deep, how high], colour, {turn, lean, grain: two numbers from 0 to 1}]: worn, and with moss on it
      stone: {
        of: ["place", "size", "colour"],
        more: { turn: "number", back: "tilt", grain: "pair" },
        tri: () => 128,
        put: ({ M, P, C, block, moss }, a, [w, d, h], c, { turn = 0, back = 0, grain = [0.5, 0.5] }) => {
          let k = 0;
          block(M, ...P(a), w, d, h, turn, back, C(c), moss, () => grain[k++ % 2]);
        },
      },
      // ["dice", how often]: nothing that is seen. What is rough goes by chance, and so does what grows afterwards: whoever builds with dice of their own says here how many they threw before what comes next, and all of it comes out as it did there
      dice: {
        of: ["count"],
        more: {},
        tri: q => Math.ceil(q[1] / 10),
        put: ({ r }, n) => {
          for (let k = 0; k < n; k++) r();
        },
      },
    };
  // is this what is wanted? n: how many colours there are; far: how far from the middle anything may be
  const FIT = {
    number: v => finite(v) && abs(v) <= 1000,
    small: v => finite(v) && v >= 0 && v <= 4,
    yes: v => v === 1 || v === true,
    pair: v => Array.isArray(v) && v.length === 2 && v.every(q => finite(q) && q >= 0 && q <= 60),
    lean: v => Array.isArray(v) && v.length === 2 && v.every(q => FIT.tilt(q)),
    // (so far sideways for each unit up)
    tilt: v => finite(v) && abs(v) <= 1,
    rough: v => finite(v) && v >= 0 && v <= 1,
    count: v => Number.isInteger(v) && v >= 1 && v <= 20000,
    sides: v => Number.isInteger(v) && v >= 3 && v <= 48,
    place: (v, t) => Array.isArray(v) && v.length === 3 && v.every(finite) && max(abs(v[0]), abs(v[2])) <= t.far && v[1] >= -60 && v[1] <= 420, // prettier-ignore
    spot: (v, t) => Array.isArray(v) && v.length === 2 && v.every(q => finite(q) && abs(q) <= t.far),
    size: (v, t) => Array.isArray(v) && v.length === 3 && v.every(q => finite(q) && q >= 0 && q <= t.far),
    rings: (v, t) => Array.isArray(v) && v.length >= 2 && v.length <= 40 && v.every(q => Array.isArray(q) && q.length === 2 && finite(q[0]) && q[0] >= 0 && q[0] <= t.far && finite(q[1]) && q[1] >= -60 && q[1] <= 420), // prettier-ignore
    corners: (v, t) => Array.isArray(v) && (v.length === 3 || v.length === 4) && v.every(q => FIT.place(q, t)),
    colour: (v, t) => Number.isInteger(v) && v >= 0 && v < t.n,
    colours: (v, t) => FIT.colour(v, t) || (Array.isArray(v) && v.length > 0 && v.length <= 40 && v.every(q => FIT.colour(q, t))), // prettier-ignore
    way: v => Array.isArray(v) && v.length === 3 && v.every(q => finite(q) && abs(q) <= 2),
    ways: v => FIT.way(v) || (Array.isArray(v) && (v.length === 3 || v.length === 4) && v.every(FIT.way)),
  };
  const wrong = (q, t) => {
    if (!Array.isArray(q) || !has(SHAPES, q[0])) return "begins with one of " + Object.keys(SHAPES).join(", ");
    const { of, more } = SHAPES[q[0]],
      o = q[of.length + 1];
    if (q.length > of.length + 2) return "is too long";
    for (let k = 0; k < of.length; k++) if (!FIT[of[k]](q[k + 1], t)) return "[" + (k + 1) + '] is no good as "' + of[k] + '"'; // prettier-ignore
    if (o !== undefined) {
      if (!thing(o)) return "ends with { }, or with nothing";
      for (const k of Object.keys(o)) {
        if (k === "is" ? !has(IS, o.is) : k === "num" ? !(finite(o.num) && o.num >= 0 && o.num <= 8) : !has(more, k)) return '"' + k.slice(0, 20) + '" is nothing it can have'; // prettier-ignore
        const f = more[k];
        if (f && !(Array.isArray(f) ? Number.isInteger(o[k]) && o[k] >= f[0] && o[k] <= f[1] : FIT[f](o[k], t)))
          return '"' + k + '" is no good';
      }
    }
    // (a colour for each corner, or one for all)
    if (q[0] === "face" && [q[2], o && o.way].some((L, k) => Array.isArray(L) && (k === 0 || Array.isArray(L[0])) && L.length !== q[1].length)) return "has to have as many as it has corners"; // prettier-ignore
    return "";
  };

  // how far from the middle of the island a shape gets, with how it leans and how rough it is
  const reach = q => {
    const [w, a, b, c] = q,
      { rough = 0, lean = [0, 0], back = 0 } = q[SHAPES[w].of.length + 1] || {},
      from = ([x, , z]) => hypot(x, z);
    if (w === "box") return from(a) + hypot(b[0], b[2]) / 2;
    if (w === "beam") return max(from(a) + c[0], from(b) + c[1]);
    if (w === "ball") return from(a) + max(b[0], b[2]) * (1 + rough);
    if (w === "stone") return from(a) + max(b[0], b[1]) + abs(back) * b[2];
    if (w === "turned")
      return hypot(...a) + max(...b.map(r => r[0] * (1 + rough) + hypot(...lean) * abs(r[1] - b[0][1])));
    return Array.isArray(a) ? max(...a.map(from)) : 0;
  };

  // ---- the check: {ground: as it is kept, S: the table that follows from it} or {problems}
  const check = q => {
    const P = [],
      no = (at, text) => void (P.length < 12 && P.push((at ? at + ": " : "") + text)),
      g = {},
      LIST = {
        // (what each list is of: how many numbers a point of it has, and how many points there may be)
        level: [3, 3, 12],
        clear: [3, 3, 40],
        built: [3, 3, 60],
        lamps: [2, 2, 40],
        climb: [2, 2, 40, 3],
        great: [7, 7, 40],
      },
      LINES = { streets: 30, wet: 12 },
      KNOWN = "r top dock berth rock green blocks lush look grow spots shore height grass ways planks spans falls wet still level house clear built streets climb lamps lamp great paint shapes stands trunks".split(" "); // prettier-ignore
    if (!thing(q)) return { problems: ["has to be in { }"] };
    for (const k of Object.keys(q)) if (!KNOWN.includes(k)) no("", 'there is nothing called "' + k.slice(0, 30) + '"');
    const INSIDE = ", none of it further from the middle than " + MOST.reach + ' times "r"';
    const number = (o, k, lo, hi, or, at = "") => {
        if (o[k] === undefined && or !== undefined) return or;
        if (finite(o[k]) && o[k] >= lo && o[k] <= hi) return o[k];
        no(at + k, "has to be a number from " + lo + " to " + hi);
        return lo;
      },
      ink = (v, at, or) => {
        if (v === undefined && or) return or;
        if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
        no(at, 'has to be a colour like "#2f6f74"');
        return "#000000";
      },
      inks = (v, at, lo, hi, or) => {
        if (v === undefined) return or;
        if (Array.isArray(v) && v.length >= lo && v.length <= hi) return v.map((c, k) => ink(c, at + "[" + k + "]"));
        no(at, "has to be a list of " + (lo === hi ? lo : lo + " to " + hi) + " colours");
        return or;
      },
      // so many numbers, none of them out of the world
      point = (v, lo, hi = lo) => Array.isArray(v) && v.length >= lo && v.length <= hi && v.every(n => finite(n) && abs(n) <= 500) && (v.length < 2 || hypot(v[0], v[1]) <= g.r * MOST.reach); // prettier-ignore
    g.r = number(q, "r", 30, MOST.r);
    g.top = number(q, "top", 10, 300, 60);
    g.dock = number(q, "dock", -7, 7, 0);
    g.berth = number(q, "berth", -MOST.r, MOST.r, 0);
    g.rock = ink(q.rock, "rock", "#7a7268");
    if (q.green !== undefined) g.green = ink(q.green, "green");
    g.blocks = number(q, "blocks", 0, 120, 0);
    if (q.lush) g.lush = true;
    const look = thing(q.look) ? q.look : {};
    g.look = {
      leaf: inks(look.leaf, "look.leaf", 2, 2, ["#3a8c5c", "#6cb060"]),
      tip: ink(look.tip, "look.tip", "#b0d88c"),
      dots: inks(look.dots, "look.dots", 2, 2, ["#ffffff", "#ffd070"]),
    };
    g.grow = {};
    if (q.grow !== undefined) {
      if (!thing(q.grow)) no("grow", "has to be in { }");
      else
        for (const k of Object.keys(q.grow)) {
          const m = { palm: 90, leafy: 90, pine: 170, bush: 90, tuft: 500, flower: 200 };
          if (!has(m, k)) no("grow", "is of " + Object.keys(m).join(", "));
          else g.grow[k] = Math.round(number(q.grow, k, 0, m[k], undefined, "grow."));
        }
    }
    // (where something is hidden: how far out, which way, and what is said of it)
    g.spots = (Array.isArray(q.spots) ? q.spots : []).slice(0, 4).map((p, k) => {
      const say = Array.isArray(p) && typeof p[2] === "string" ? p[2].replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim() : ""; // prettier-ignore
      if (!Array.isArray(p) || p.length !== 3 || !(p[0] >= 0 && p[0] <= 1) || !finite(p[1]) || !say || say.length > 120)
        no("spots[" + k + "]", "has to be [how far out, 0 to 1, which way, a line on it]");
      return Array.isArray(p) ? [p[0], p[1], say] : [];
    });
    const t = { no, cost: 0 };
    let s, y, grass;
    for (const k of ["shore", "height"]) if (q[k] === undefined) no(k, "is missing");
    if (!P.length) {
      s = formula((g.shore = q.shore), ["u", "v"], "shore", t, -600, 600);
      y = formula((g.height = q.height), ["u", "v", "s"], "height", t, -11, g.top);
      grass = formula((g.grass = q.grass === undefined ? 1 : q.grass), ["s", "y", "u", "v"], "grass", t, 0, 1);
      if (t.cost > MOST.cost) no("", "its formulas take too long: " + t.cost + ", and " + MOST.cost + " are the most");
    }
    // the lists
    const many = (k, n, f) => {
      if (q[k] === undefined) return [];
      if (!Array.isArray(q[k]) || q[k].length > n) return (no(k, "has to be a list of " + n + " at most"), []);
      return q[k].map((v, i) => f(v, k + "[" + i + "]")).filter(v => v !== undefined);
    };
    for (const [k, [lo, hi, n, least = 0]] of Object.entries(LIST)) {
      const L = many(k, n, (v, at) => (point(v, lo, hi) ? v : no(at, "has to be " + lo + " numbers" + INSIDE)));
      if (L.length && L.length < least) no(k, "has to have " + least + " points at least");
      if (L.length || ["level", "clear", "lamps"].includes(k)) g[k] = L;
    }
    const lineOf = (v, lo, hi = lo) => Array.isArray(v) && v.length >= 2 && v.length <= MOST.list && v.every(p => point(p, lo, hi)); // prettier-ignore
    for (const [k, n] of Object.entries(LINES))
      g[k] = many(k, n, (v, at) => (lineOf(v, 2) ? v : no(at, "has to be a line: [[u, v], [u, v], ...]" + INSIDE)));
    if (!g.wet.length) delete g.wet;
    else if (g.wet.reduce((n, L) => n + L.reduce((n, p, k) => n + (k ? hypot(p[0] - L[k - 1][0], p[1] - L[k - 1][1]) : 0), 0), 0) > MOST.water) no("wet", "is too long: " + MOST.water + " is the most, all of it together"); // prettier-ignore
    for (const [k, [u, v, a, b, h, , lean]] of (g.great || []).entries()) if (!(min(a, b, h) > 0 && abs(lean) <= 1 && hypot(u, v) + max(a, b) + abs(lean) * h <= g.r * MOST.reach)) no("great[" + k + "]", "reaches too far out, leans by more than 1, or has no size"); // prettier-ignore
    if (q.still) g.still = 1;
    g.ways = many("ways", 24, (v, at) => {
      if (!thing(v) || !lineOf(v.p, 3))
        return no(at, 'has to be {"p": [[u, v, height], ...], "w": half as wide}' + INSIDE);
      const w = { p: v.p, w: number(v, "w", 3, 30, 7, at + ".") };
      if (v.under !== undefined) {
        if (!point(v.under, 2)) return no(at + ".under", "has to be [from, to], by the corners of the way");
        w.under = v.under;
        w.high = number(v, "high", 12, 60, 20, at + ".");
      }
      return w;
    });
    g.planks = many("planks", 30, (v, at) => (Array.isArray(v) && v.length === 3 && point(v[0], 2) && point(v[1], 2) && v[2] >= 3 && v[2] <= 12 ? v : no(at, "has to be [[u, v], [u, v], half as wide]"))); // prettier-ignore
    g.spans = many("spans", 12, (v, at) => {
      if (!thing(v) || !point(v.from, 3) || !point(v.to, 3))
        return no(at, 'has to be {"from": [u, v, height], "to", "w", "thick", "bow"}');
      if (hypot(v.to[0] - v.from[0], v.to[1] - v.from[1]) < 8) return no(at, "ends where it begins");
      return { from: v.from, to: v.to, w: number(v, "w", 4, 30, 8, at + "."), thick: number(v, "thick", 2, 30, 8, at + "."), bow: number(v, "bow", 0, 20, 2, at + ".") }; // prettier-ignore
    });
    g.falls = many("falls", 8, (v, at) => {
      if (!thing(v) || !point(v.at, 3) || !point(v.to, 3)) return no(at, 'has to be {"at": [u, v, height], "to", "w"}');
      return { at: v.at, to: v.to, w: number(v, "w", 2, 30, 8, at + ".") };
    });
    g.house = q.house === undefined ? [0, 0] : q.house;
    if (!point(g.house, 2)) no("house", "has to be [u, v]");
    if (q.lamp !== undefined) {
      const L = thing(q.lamp) ? q.lamp : {};
      g.lamp = {
        post: ink(L.post, "lamp.post", "#6a4a38"),
        light: inks(L.light, "lamp.light", 1, 8, ["#ffd890"]),
        tall: number(L, "tall", 4, 40, 15, "lamp."),
      };
    }
    // what is built
    g.paint = many("paint", MOST.paint, (v, at) => (Array.isArray(v) && v.length === 3 && v.every(n => finite(n) && n >= 0 && n <= 4) ? v : no(at, "has to be [red, green, blue]"))); // prettier-ignore
    const to = { n: g.paint.length, far: g.r * MOST.reach };
    let tri = 0;
    g.shapes = many("shapes", MOST.shapes, (v, at) => {
      const w = wrong(v, to);
      if (w) return no(at, w);
      if (reach(v) > to.far) return no(at, "reaches too far out from the middle of the island");
      tri += SHAPES[v[0]].tri(v);
      return v;
    });
    if (tri > MOST.triangles) no("shapes", "come to " + tri + " triangles, and " + MOST.triangles + " are the most");
    for (const k of ["stands", "trunks"])
      g[k] = many(k, MOST.stands, (v, at) => (Array.isArray(v) && (v.length === 3 || (k === "stands" && v.length === 5)) && FIT.spot(v.slice(0, 2), to) && v.slice(2).every(n => finite(n) && abs(n) <= 420) && v[2] > 0 && v[2] <= 40 ? v : no(at, "has to be [x, z, how far round], and from which height to which"))); // prettier-ignore
    if (!P.length) {
      // (somewhere before the stage there has to be ground to step on to, and none so far out that boats and other islands would meet it)
      let dry = 0;
      for (let u = -g.r; u <= g.r; u += 4) if (s(u, 0) > 6 && y(u, 0, s(u, 0)) > 1) dry++;
      if (dry < 4) no("shore", "there is no land on the way from the stage to the middle of it");
      for (let k = 0; k < 48; k++) {
        const a = (k / 24) * Math.PI,
          d = g.r * 1.12;
        if (s(cos(a) * d, sin(a) * d) > 0) {
          no("shore", 'reaches further out than "r" says');
          break;
        }
      }
    }
    if (P.length) return { problems: P };
    const ground = JSON.parse(JSON.stringify(g));
    return { ground, S: table(ground, s, y, grass) };
  };

  // ---- the table that shores.js, land.js and oldland.js go by
  const num = c => parseInt(c.slice(1), 16),
    table = (g, s, y, grass) => ({
      ...g,
      rock: num(g.rock),
      green: g.green && num(g.green),
      look: { leaf: g.look.leaf.map(num), tip: num(g.look.tip), dots: g.look.dots.map(num) },
      ...(g.lamp ? { lamp: { ...g.lamp, post: num(g.lamp.post), light: g.lamp.light.map(num) } } : null),
      s,
      y: (u, v, d) => y(u, v, d),
      grass,
      brought: g, // (it came as data: this)
      dress: (M, i, { beam, trunk, block, moss, r }) => {
        const P = a => [i.x + a[0], a[1], i.z + a[2]],
          C = k => g.paint[k],
          n = M.stands.length,
          T = { M, P, C, beam, block, moss, r };
        for (const [w, ...a] of g.shapes) {
          const m = SHAPES[w].of.length;
          SHAPES[w].put(T, ...a.slice(0, m), a[m] || {});
        }
        // (a shape doesn't say what is in the way: the list does)
        M.stands.length = n;
        for (const [x, z, ...q] of g.stands) M.stands.push([i.x + x, i.z + z, ...q]);
        for (const [x, z, w] of g.trunks) trunk(i.x + x, i.z + z, w);
      },
    });

  // ---- those that are here, in SHORES.LENT beside the residents': by "=" and a sum over what is written, so that the same land is the same one everywhere
  const sumOf = text => {
    let a = 0xdeadbeef,
      b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return "=" + [a, b].map(v => (v >>> 0).toString(36).padStart(7, "0")).join("");
  };
  const nameOf = ground => sumOf(JSON.stringify(ground)),
    isName = k => typeof k === "string" && /^=[0-9a-z]{14}$/.test(k),
    here = k => isName(k) && has(SHORES.LENT, k),
    // what check gave: its name from now on
    put = ({ ground, S }) => {
      const k = nameOf(ground);
      // (never made twice: whoever has an island that lies like it goes by its being the same one)
      if (!here(k)) SHORES.lend(k, S);
      return k;
    },
    of = k => (here(k) ? SHORES.LENT[k].brought : null),
    // the lands of these islands, by name: for whoever hasn't got them (stream.js)
    all = L => Object.fromEntries(L.filter(i => i && here(i.lay)).map(i => [i.lay, of(i.lay)])),
    take = o => {
      for (const k of Object.keys(o || {})) if (!here(k)) put(check(o[k]));
    };

  // Slack Water and Fruiting Ground were code once, and had names: "slack", "fern". They keep them, as `lay` beside `ground` in their residents' packs: a copy of such a pack from then, an island in a save and a friend's game from before say so still. (looked through when somebody asks for it)
  for (const { islands } of RESIDENTS.packs())
    for (const { lay, ground } of islands || [])
      if (lay && ground)
        Object.defineProperty(SHORES.LENT, lay, {
          enumerable: true,
          configurable: true,
          get() {
            const S = SHORES.LENT[put(check(ground))];
            Object.defineProperty(SHORES.LENT, lay, { value: S });
            return S;
          },
        });

  // ---- on a visit (together.js): an island of the host's says by name how it lies, and whoever hasn't got that land asks for it, a piece at a time. {t: "land", k, n} there, {t: "ground", k, n, of, x} back
  const PIECE = 16000, // (letters; twice as many bytes at most, for no more than a line or two of it is words)
    AHEAD = 4,
    PATIENCE = 12, // seconds without a piece, and the island is a round one for this visit
    LARGEST = 400000;
  let want = null; // {k, L: the pieces, of, next, t}
  const asked = (l, m, isles) => {
    if (m.t !== "land") return false;
    const g = isName(m.k) && isles.some(i => i.lay === m.k) && of(m.k);
    if (!g || !Number.isInteger(m.n) || m.n < 0) return true;
    const x = JSON.stringify(g),
      N = Math.ceil(x.length / PIECE),
      gave = (l.ground = l.ground || new Map());
    // (each a few times over: they may leave and come back)
    if (m.n < N && gave.set(m.k, (gave.get(m.k) || 0) + 1).get(m.k) <= N * 12)
      l.send({ t: "ground", k: m.k, n: m.n, of: N, x: x.slice(m.n * PIECE, (m.n + 1) * PIECE) });
    return true;
  };
  const failed = new Set();
  // is all there that these islands lie like? Till it is, they wait. send(m): to the host; dt: seconds since the last time
  const ready = (isles, send, dt) => {
    const L = (Array.isArray(isles) ? isles : []).map(i => i && i.lay),
      k = L.find(k => isName(k) && !here(k) && !failed.has(k));
    if (!k) return ((want = null), true);
    if (!want || want.k !== k) {
      want = { k, L: [], of: 1, next: 0, t: 0 };
      send({ t: "land", k, n: want.next++ });
    }
    if ((want.t += dt) > PATIENCE) {
      failed.add(k);
      want = null;
    }
    return false;
  };
  const heard = (m, send) => {
    if (m.t !== "ground") return false;
    const w = want;
    if (!w || m.k !== w.k || !Number.isInteger(m.n) || m.n < 0 || m.n >= w.next || w.L[m.n] !== undefined || typeof m.x !== "string" || !m.x || m.x.length > PIECE) return true; // prettier-ignore
    if (m.n === 0) w.of = Number.isInteger(m.of) && m.of > 0 && m.of <= Math.ceil(LARGEST / PIECE) ? m.of : 0;
    w.L[m.n] = m.x;
    w.t = 0;
    const n = w.L.filter(v => v !== undefined).length;
    while (w.next < w.of && w.next < n + AHEAD) send({ t: "land", k: w.k, n: w.next++ });
    if (n < w.of) return true;
    // (it is looked through like one out of a file, and it has to be the one that was asked for)
    want = null;
    let c = null;
    try {
      c = check(JSON.parse(w.L.join("")));
    } catch (e) {} // (no JSON)
    if (!c || c.problems || nameOf(c.ground) !== w.k) failed.add(w.k);
    else put(c);
    return true;
  };
  const over = () => {
    want = null;
    failed.clear();
  };

  // ---- how one is written: a part of the guide in packs.js, out of the lists above
  const words = Object.entries(WORDS).map(([w, { n }]) => w + " (" + (n[0] === n[1] ? n[0] : n[0] + " to " + n[1]) + ")"),
    shapes = Object.entries(SHAPES).map(([w, { of, more }]) => JSON.stringify([w, ...of]).slice(0, -1) + (Object.keys(more).length ? ", {" + Object.keys(more).join(", ") + "}" : "") + "]"); // prettier-ignore
  const guide =
    () => `  "ground": {...} is a land of the pack's own, in the place of "r", "hill" and "map". Whalebone is one to copy (Settings, Packs, Save as a file), and tools/isles-ground.js in the game's repository makes the list of shapes out of a script of yours.
  Everything in it lies from the middle of the island: u toward the water before the landing stage, v across that.
  "shore" (how far inside the shore a place is, below 0 in the water; knows u, v), "height" (from -11 to "top"; knows u, v, s: what shore came to), "grass" (0 to 1; knows s, y: how high, u, v). Each is a number, a name, or a list: a word and what it is of, as in ["+", 5, ["noise", ["/", "u", 22], ["/", "v", 22]]]. {"let": {"name": formula, ...}, "be": formula} gives names to what is wanted more than once.
  Words, and of how many they are: ${words.join(", ")}, ["if", what, then, else], ["line", u, v, [[u, v, half as wide], ...]] (how far a place is from a line).
  "ways": [{"p": [[u, v, height], ...], "w": half as wide}] paths cut into the land, "streets": [[[u, v], ...]] paths people walk, "planks", "spans": bridges, "falls", "wet", "still": water, "level": [[u, v, how far round]], "house": [u, v], "clear", "built": where nothing grows, "lamps": [[u, v]], "spots": [[how far out, which way, a line on it]] where something is hidden, "r", "top", "berth", "rock", "green", "blocks", "look", "grow".
  "paint": [[red, green, blue], ...], and "shapes", what is built, ${MOST.shapes} and ${MOST.triangles} triangles at most: a place is [x, height, z] from the middle of the island, a colour the number of one in "paint". ${shapes.join(", ")}. "is" in the last says what it is made of: ${Object.keys(IS).join(", ")}. "stands": [[x, z, how far round, from, to]] is what one can't walk through.`;

  return { MOST, WORDS, SHAPES, IS, check, guide, put, nameOf, of, here, all, take, isName, asked, ready, heard, over };
})();
