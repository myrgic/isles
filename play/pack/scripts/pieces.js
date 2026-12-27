// Parts for the studio out of a pack: a face (the head itself), a fringe or horns, as numbers. forms.js builds them where it builds its own; here is what one may say (`check`), putting them beside ours (`put`), and what becomes of a character whose pack isn't on: the name of the part stays in what they chose, the first of ours stands in for it, and the studio says so (`miss`). packs.js calls check and put, made.js the rest. "A part for the studio" in packs/README.md's guide (GUIDE) says how one is written.
"use strict";
const PIECES = (() => {
  const F = typeof FORMS === "undefined" ? require("./forms.js").FORMS : FORMS,
    S = typeof SHAPES === "undefined" ? require("./shape.js").SHAPES : SHAPES,
    on = new Set(); // (the packs whose parts are here)
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    num = (v, a, b) => typeof v === "number" && v >= a && v <= b;
  // a list of rows, each with a number for every [from, to]
  const rows = (L, [lo, hi], R) =>
    Array.isArray(L) &&
    L.length >= lo &&
    L.length <= hi &&
    L.every(q => Array.isArray(q) && q.length === R.length && q.every((v, i) => num(v, ...R[i])));
  const ROW = [
      [-0.15, 1.1],
      [0.005, 0.6],
      [-0.5, 0.55],
      [-0.6, 0.5],
      [0, 0.6],
    ],
    EARS = [
      [0.3, 0.6],
      [0.2, 0.5],
      [-0.15, 0.15],
    ],
    LOCK = [
      [-100, 100],
      [-0.6, 0.9],
      [0.04, 0.3],
      [-0.2, 0.6],
      [-45, 45],
    ],
    LIKE = ["small", "tall", "curled"];
  // what a part may say, by where it goes. Each says in words what is wrong, or nothing
  const KINDS = {
    face: {
      fields: ["sections", "square", "ears", "hair"],
      wrong: q =>
        !Array.isArray(q.sections) ||
        !rows(
          q.sections.map(r => (Array.isArray(r) && r.length === 4 ? [...r, 0] : r)),
          [5, 14],
          ROW,
        )
          ? ["sections", "has to be 5 to 14 rows of [height, half its width, its front, its back, how far the front is drawn in], from the chin up"] // prettier-ignore
          : q.sections.some((r, i) => i && r[0] - q.sections[i - 1][0] < 0.015)
            ? ["sections", "each row has to be higher than the one before, by 0.015 or more"]
            : q.sections.some(r => r[2] - r[3] < 0.01)
              ? ["sections", "the front of a row has to be in front of its back"]
              : q.sections[0][0] > 0.1 || q.sections.at(-1)[0] < 0.85
                ? ["sections", "have to go from the chin, 0.1 or lower, to the crown, 0.85 or higher"]
                : has(q, "square") && !num(q.square, 1.6, 4)
                  ? ["square", "has to be a number from 1.6 to 4"]
                  : has(q, "ears") && !rows([q.ears], [1, 1], EARS)
                    ? ["ears", "has to be [out, height, forward]"]
                    : has(q, "hair") && !num(q.hair, 0.4, 0.6)
                      ? ["hair", "has to be a number from 0.4 to 0.6"]
                      : null,
    },
    fringe: {
      fields: ["locks"],
      wrong: q =>
        rows(q.locks, [1, 14], LOCK)
          ? null
          : ["locks", "has to be 1 to 14 rows of [degrees round, how far down, how broad, how far off, turn]"],
    },
    horns: {
      fields: ["like", "tips", "from"],
      wrong: q =>
        !LIKE.includes(q.like)
          ? ["like", "has to be one of " + LIKE.join(", ")]
          : typeof q.tips !== "string" || !has(F.COLOURS, q.tips)
            ? ["tips", "has to be one of " + Object.keys(F.COLOURS).join(", ")]
            : has(q, "from") && !num(q.from, 0.1, 0.9)
              ? ["from", "has to be a number from 0.1 to 0.9"]
              : null,
    },
  };
  const WHERE = Object.keys(KINDS);
  // [where, what is wrong] or null; of(q): what is kept of it
  const wrong = q => {
      if (!WHERE.includes(q.part)) return ["part", "has to be one of " + WHERE.join(", ")];
      const extra = Object.keys(q).find(k => !["id", "name", "part", ...KINDS[q.part].fields].includes(k));
      return extra ? [extra.slice(0, 30), "there is nothing called that in a " + q.part] : KINDS[q.part].wrong(q);
    },
    of = q => Object.fromEntries(KINDS[q.part].fields.filter(k => has(q, k)).map(k => [k, q[k]]));
  // can a face be made at all? (numbers that are each right may still leave no place for the mouth.) Tried on somebody plain, once for each: it is done whenever the game begins. A fringe and horns always can
  const tried = q => {
    if (q.part !== "face") return "";
    let id = "tried:x";
    while (F.here("face", id)) id += "x"; // (a pack may be called that)
    F.add("face", id, "", of(q));
    const r = S.check(F.build({ part: { face: id } }));
    F.drop("face", id);
    return r.problems ? r.problems[0] : "";
  };
  // a pack's go beside ours, under its id, a colon and their own
  const put = p => {
    if (p.parts) on.add(p.id);
    for (const { id, name, part, ...q } of p.parts || []) F.add(part, p.id + ":" + id, name, q);
  };
  // the parts of a choice that aren't here: [[where, name]]
  const missing = look =>
    WHERE.map(k => [k, F.clean(look).part[k]]).filter(([k, v]) => v.includes(":") && !F.here(k, v));
  // while such a one is in the studio, there is a tile for what isn't here, chosen, that says so. Gives back what takes it away again
  const miss = look => {
    const L = missing(look);
    for (const [k, v] of L) {
      const id = v.split(":")[0];
      F.PARTS[k][v] = (on.has(id) ? "No longer in pack " : "Missing: pack ") + id;
    }
    return () => L.forEach(([k, v]) => F.here(k, v) || delete F.PARTS[k][v]);
  };
  const GUIDE = `A PART FOR THE STUDIO  {"id", "name", "part": ${WHERE.join(", ")}, and its shape}. It stands beside ours under Create, Characters, Make somebody. Friends without the pack see whoever wears it whole. Measures are in heads from the chin up; a head is 1 high, and [out, up, forward] is how they go.
  face  "sections": 5 to 14 level slices from the chin up to the crown, [height, half its width, where its front is, where its back is, how far the front is drawn in, 0 to 0.6], and if you like "square": 2 for ovals, 3 for nearly a box, "ears": [out, height, forward] and "hair": how far out the hair lies, 0.4 to 0.6
  fringe  "locks": up to 14 rows of [degrees round, 0 in front, how far down it ends, how broad, how far off its end stands, turn]
  horns  "like": ${LIKE.join(", ")}, "tips": the name of a colour in the studio (${Object.keys(F.COLOURS).join(", ")}), "from": where the tips begin, 0.1 to 0.9`;
  return { wrong, tried, of, put, missing, miss, GUIDE, WHERE };
})();
