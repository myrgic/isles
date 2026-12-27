// A character chosen out of the studio's parts (forms.js) by somebody who writes instead of pressing: an agent, or a file. `read` takes such a choice, says in words what in it can't be, and gives it back whole; `GUIDE` lists all there is, out of forms.js itself, so that a new part there is here as well. What nothing is said about stays as whoever they begin from has it.
"use strict";
const CHOICE = (() => {
  const F = typeof FORMS === "undefined" ? require("./forms.js").FORMS : FORMS,
    own = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    plain = o => !!o && typeof o === "object" && !Array.isArray(o),
    ids = o => Object.keys(o).join(", "),
    show = v => (JSON.stringify(v) || String(v)).slice(0, 40);
  const GROUPS = { size: F.SIZES, part: F.PARTS, colour: F.COLOURS };

  // {look: a whole one, as the studio has it} or {problems: [in words, with where]}
  const read = o => {
    if (!plain(o)) return { problems: ['look: has to be an object like {"kind": "fox", "part": {"hat": "witch"}}'] };
    const bad = [],
      no = (at, t) => void bad.push("look." + at.slice(0, 60) + ": " + t),
      one = (k, L) => {
        if (o[k] === undefined) return null;
        if (typeof o[k] === "string" && own(L, o[k])) return o[k];
        return no(k, "has to be one of " + ids(L) + ", not " + show(o[k]));
      };
    for (const k in o)
      if (!["start", "kind", "size", "part", "colour", "walk"].includes(k))
        no(k, "there is nothing called that; there are start, kind, size, part, colour and walk");
    const start = one("start", { ...F.START, ...F.CAST }),
      kind = one("kind", F.KINDS),
      walk = one("walk", F.WALKS),
      said = {};
    for (const [g, L] of Object.entries(GROUPS)) {
      said[g] = {};
      if (o[g] === undefined) continue;
      if (!plain(o[g])) {
        no(g, "has to be an object with some of " + ids(L));
        continue;
      }
      for (const [k, v] of Object.entries(o[g])) {
        const at = g + "." + k;
        if (!own(L, k)) no(at, "there is nothing called that; there are " + ids(L));
        else if (g === "size" && !(typeof v === "number" && v >= L[k][1] && v <= L[k][2]))
          no(at, "has to be a number from " + L[k][1] + " to " + L[k][2] + ", not " + show(v));
        else if (g === "part" && !(typeof v === "string" && own(L[k], v)))
          no(at, "has to be one of " + ids(L[k]) + ", not " + show(v));
        else if (g === "colour" && !(typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)))
          no(at, 'has to be a colour like "#8f5fe0", not ' + show(v));
        else said[g][k] = v;
      }
    }
    if (bad.length)
      return { problems: bad.length > 12 ? [...bad.slice(0, 12), "and " + (bad.length - 12) + " more"] : bad };
    let q = start ? F.start(start) : F.clean({});
    if (kind) q = F.become(q, kind);
    // (the hair underneath goes with the hair, as it does in the studio)
    if (said.colour.hair && !said.colour.tips) said.colour.tips = F.tipsOf(said.colour.hair);
    for (const g in GROUPS) Object.assign(q[g], said[g]);
    if (walk) q.walk = walk;
    return { look: F.clean(q) };
  };
  // whoever it is in a line: only what is other than somebody plain
  const brief = look => {
    const q = F.clean(look),
      was = F.clean({}),
      o = {};
    for (const g in GROUPS) {
      const L = Object.entries(q[g]).filter(([k, v]) => v !== was[g][k]);
      if (L.length) o[g] = Object.fromEntries(L);
    }
    // (`read` works the hair underneath out from the hair, unless it is named)
    if (o.colour && o.colour.hair) o.colour.tips = q.colour.tips;
    if (q.walk !== was.walk) o.walk = q.walk;
    return JSON.stringify(o);
  };

  const named = L => Object.entries(L).map(([k, v]) => k + " (" + (v.name || v) + ")"),
    // (written when it is asked for: packs bring parts too, pieces.js)
    guide =
      () => `A CHARACTER OUT OF PARTS for the Isles: say who they are, and the game makes the model. A person can open them in the studio afterwards and go on from there.

A choice is one JSON object. All of it may be left out; what you leave out stays as whoever you begin from has it, or plain.
{"start": "witch", "kind": "fox", "size": {"heads": 3.2, "tail": 1.4}, "part": {"glasses": "round", "neck": "scarf"}, "colour": {"top": "#2f6f74"}, "walk": "bounce"}

It is read in this order: start, then kind, then size, part, colour and walk over them.

"start", somebody to begin from. Builds, with only their sizes and a face: ${named(F.START).join(", ")}. Whole people, dressed: ${named(F.CAST).join(", ")}.

"kind", what they are. It sets the face, the hair, ears, tail, horns, wings, coat, hands and feet and their colours, for some also the neck, and leaves the other clothes. So name the hair again under "part" if a start with hair is to keep it: ${named(F.KINDS).join(", ")}.

"size", numbers [from, to, what is usual]:
${Object.entries(F.SIZES)
  .map(([k, [t, a, b, c, hint]]) => `  ${k} [${a}, ${b}, ${c}] ${t}${hint ? ". " + hint : ""}`)
  .join("\n")}

"part", a word for each:
${Object.entries(F.PARTS)
  .map(([k, L]) => `  ${k} (${F.PARTED[k]}): ${ids(L)}`)
  .join("\n")}

"colour", each "#rrggbb":
${Object.entries(F.COLOURS)
  .map(([k, [t]]) => `  ${k}: ${t}`)
  .join("\n")}

"walk": ${named(F.WALKS).join(", ")}.

Look at the pictures and change what isn't right yet. A hat sits over tall ears and horns, which come through it. For a shape that no part gives (a lamp, a tortoise), write a whole model instead.
`;
  return {
    read,
    brief,
    get GUIDE() {
      return guide();
    },
  };
})();
