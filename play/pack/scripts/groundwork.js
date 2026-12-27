// The land, for an agent that thinks for somebody on the isles (the tool `land` in seat.js): it is told what lies about it as letters on a grid, draws on a plan of its own that nobody else sees, and then has it built, all at once.
// It draws with the page that players shape land with (`apart` in mapper.js), so whatever that page won't do isn't done here either. Which islands it may do that to, and what one press of the player's takes back, is settled in made.js (`plot`, `build`, `undo`).
// GROUNDWORK.act(id, name, b, args, may) gives a promise of {ok, text, did}. id, name: who asks; b: their body, which has to be on the island; may(): are they still allowed to. Author: Cog.
"use strict";
const GROUNDWORK = (() => {
  const TOOLS = {
      path: "p",
      paving: "v",
      sand: "s",
      grass: "g",
      water: "w",
      bridge: "b",
      steps: "r",
      raise: "+",
      lower: "-",
      clear: "x",
      "as it was": ".",
      tree: "T",
      "autumn tree": "A",
      pine: "P",
      "snowy pine": "N",
      palm: "C",
      bush: "B",
      flowers: "F",
      "tall grass": "G",
      mushrooms: "M",
      crystal: "K",
      rock: "R",
      lamp: "L",
    },
    WIDE = 5, // (the widest line, in tiles)
    BOX = 40, // (and the longest side of a box or a line)
    ACROSS = 41, // what `look` shows, in tiles
    DOWN = 25,
    FEW = 12, // (steps, in tiles: each of them has the whole island worked out)
    REST = 30000, // (how long between two buildings: the land is made anew for everybody who is there)
    plans = new Map(); // id: {isle, was, map, n}, one for whoever draws
  let last = -1e9,
    busy = false;
  const no = text => ({ ok: false, text }),
    yes = (text, did) => ({ ok: true, text, did }),
    point = s => {
      const m = /^\s*(-?\d{1,5}(?:\.\d+)?)\s*,\s*(-?\d{1,5}(?:\.\d+)?)\s*$/.exec(s);
      return m && { x: +m[1], z: +m[2] };
    },
    // the plan for the island they are on, begun if there is none: {i, q, P} or {why}
    open = (id, b) => {
      const i = b.isle,
        o = MADE.plot(i);
      if (o.why) return o;
      let P = plans.get(id);
      const other = P && P.isle !== i.id ? P : null;
      if (!P || other) P = { isle: i.id, was: o.was, map: null, n: 0 };
      const stale = P.was !== o.was;
      // (a plan that has been overtaken isn't shown as if it could be built)
      if (P.map && !stale) o.q.map = P.map;
      return { i, q: o.q, P, stale, other };
    },
    // the island as letters about a place, for whoever can't see it
    chart = ({ i, q }, K, S, b, at) => {
      const V = S.see,
        spots = new Map(),
        mid = K.cellAt(at.x - i.x, at.z - i.z);
      if (mid < 0) return null;
      const set = (x, z, c) => {
        const k = K.cellAt(x, z);
        if (k >= 0) spots.set(k, c);
      };
      for (const [x, z, r] of S.marks || [])
        for (let u = -r; u <= r; u += K.C / 2)
          for (let v = -r * 0.8; v <= r * 0.8; v += K.C / 2) set(x + u, z + v, "#");
      set(b.x - i.x, b.z - i.z, "@");
      const a0 = Math.max(0, Math.min(K.N - ACROSS, (mid % K.N) - (ACROSS >> 1))),
        b0 = Math.max(0, Math.min(K.N - DOWN, Math.floor(mid / K.N) - (DOWN >> 1))),
        wide = Math.min(ACROSS, K.N),
        deep = Math.min(DOWN, K.N),
        line = f => {
          const L = [];
          for (let v = b0; v < b0 + deep; v++) {
            let s = "";
            for (let u = a0; u < a0 + wide; u++) s += f(u + v * K.N);
            L.push(String(Math.round(i.z + K.middle(v * K.N)[1])).padStart(6) + " " + s);
          }
          return L.join("\n");
        },
        letter = k => {
          // (a way that goes under a roof is still a way)
          if (spots.has(k) && !(spots.get(k) === "#" && "pv".includes(V.g[k]))) return spots.get(k);
          if (V.d[k] > 1) return "~";
          if (V.t[k] !== ".") return V.t[k];
          if (V.yard[k]) return "#";
          const c = V.g[k];
          // (on ours a dot is water, and damp sand by it; on a player's own it is the island's ground)
          return K.ours ? (".w".includes(c) ? "~" : c === "g" ? "." : c === "d" ? "s" : c) : c === "w" ? "~" : c;
        },
        high = [...V.lev].some(v => v > 0);
      const west = Math.round(i.x + K.middle(a0)[0]);
      return (
        "Each letter is " +
        K.C +
        " by " +
        K.C +
        ". The first of a line lies at x " +
        west +
        ", the next at " +
        (west + K.C) +
        " and so on; the number before a line is its z.\n" +
        line(letter) +
        "\n@ you, ~ water, . grass or the island's own ground, s sand, p path, v paving" +
        ", b bridge, r steps, # a house, a garden or a thing that stays; what grows: T tree, A autumn tree, P pine, N snowy pine, C palm, B bush, F flowers, G tall grass, M mushrooms, K crystal, R rock, L lamp." +
        (high ? "\nHow high it lies, in levels:\n" + line(k => (V.d[k] > 1 ? "~" : Math.max(0, V.lev[k]))) : "")
      );
    },
    cells = (K, i, from, to, wide, box) => {
      const L = new Set(),
        add = (x, z) => {
          const k = K.cellAt(x - i.x, z - i.z);
          if (k >= 0) L.add(k);
        };
      if (box) {
        const [x0, x1] = [from.x, to.x].sort((a, b) => a - b),
          [z0, z1] = [from.z, to.z].sort((a, b) => a - b);
        for (let x = x0; ; x = Math.min(x1, x + K.C)) {
          for (let z = z0; ; z = Math.min(z1, z + K.C)) {
            add(x, z);
            if (z >= z1) break;
          }
          if (x >= x1) break;
        }
        return [...L];
      }
      const far = Math.hypot(to.x - from.x, to.z - from.z),
        n = Math.max(1, Math.ceil((far / K.C) * 2)),
        h = (wide - 1) / 2;
      for (let s = 0; s <= n; s++)
        for (let u = -h; u <= h; u++)
          for (let v = -h; v <= h; v++)
            add(from.x + ((to.x - from.x) * s) / n + u * K.C, from.z + ((to.z - from.z) * s) / n + v * K.C);
      return [...L];
    };
  const act = async (id, name, b, { what, with: tool, from, to, wide = 1, box = false }, may) => {
    if (busy) return no("Something is being built just now. Wait a moment.");
    if (what === "drop")
      return plans.delete(id) ? yes("Your plan is gone. The land is as it was.") : no("You have no plan.");
    const o = open(id, b);
    if (o.why) return no(o.why);
    const { i, q, P } = o;
    if (o.stale && what !== "look") {
      plans.delete(id);
      return no(
        "The island has been changed since you began your plan, so the plan is gone. Look again, and draw anew.",
      );
    }
    if (what === "build") {
      if (!P.n) return no("You have drawn nothing yet for " + i.name + ".");
      const wait = Math.ceil((last + REST - performance.now()) / 1000);
      if (wait > 0) return no("Something was built only just now. Try again in " + wait + " seconds.");
      busy = true;
      const r = await MADE.build(i, q, P.was, name, may).finally(() => (busy = false));
      if (!r.ok) return no(r.text);
      last = performance.now();
      plans.delete(id);
      return yes(
        "Built. " + i.name + " is as you drew it, and whoever plays can take it back.",
        "Changes the land of " + i.name,
      );
    }
    const at = from === undefined ? null : point(from),
      end = to === undefined ? at : point(to);
    if ((from !== undefined && !at) || (to !== undefined && !end)) return no('A place is "x,z", such as "120,-45".');
    return MAPPER.apart(q, K => {
      if (what === "look") {
        const S = K.shape(q, B3_ISLES.out),
          t = chart(o, K, S, b, at || b);
        if (!t) return no("That is off the island.");
        if (o.stale) plans.delete(id);
        return yes(
          i.name +
            (o.stale
              ? ", as it is. It has been changed since you began your plan, and the plan is gone"
              : P.n
                ? ", as in your plan, which isn't built yet"
                : ", as it is") +
            ".\n" +
            t +
            "\nTo draw with: " +
            Object.keys(TOOLS).join(", ") +
            ".",
        );
      }
      if (!at) return no('Draw from where? from is a place, such as "120,-45", and to is the other end.');
      const c = Object.hasOwn(TOOLS, tool || "") ? TOOLS[tool] : "";
      if (!c) return no("Draw with what? with is one of: " + Object.keys(TOOLS).join(", ") + ".");
      if (Math.max(Math.abs(end.x - at.x), Math.abs(end.z - at.z)) > BOX * K.C)
        return no("That is too far for one go: " + BOX * K.C + " at most, from one end to the other.");
      const L = cells(K, i, at, end, Math.max(1, Math.min(WIDE, Math.round(wide))), box);
      if (!L.length) return no("That is off the island.");
      if (c === "r" && L.length > FEW) return no("That is a lot of steps. " + FEW + " tiles at most in one go.");
      // (the island's own ground is grass, on one that a player raised)
      const letters = m => {
          const { g, u, t } = K.cells(m || {});
          return [g, u, t].join();
        },
        was = letters(q.map),
        S = K.shape(q, B3_ISLES.out),
        r = MAPPER.stroke(q, B3_ISLES.out, S, L, c === "g" && !K.ours ? "." : c, new Set());
      if (letters(r.map) === was)
        return no("Nothing came of it. " + (r.why || "It is like that already, or there is no room."));
      q.map = P.map = r.map;
      P.n++;
      plans.set(id, P);
      const after = K.shape(q, B3_ISLES.out),
        lost = after.lost.length;
      return yes(
        "Drawn on your plan. " +
          (o.other ? "The one you had for another island is gone. " : "") +
          (r.why ? "Not all of it: " + r.why + " " : "") +
          (lost > S.lost.length
            ? "Nobody can get to " + lost + " tiles now: they want a bridge, or steps where a cliff is one level high. "
            : "") +
          "build has it made, look shows it, drop throws the plan away.",
      );
    });
  };
  return { act, TOOLS, WIDE, forget: id => plans.delete(id) };
})();
