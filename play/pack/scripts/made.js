// What players make: characters and islands, put together in the game and there at once, with nothing to build. A made thing is data and never code: a few names out of our own lists, numbers within a range, colours and short text. So it can be kept with the rest, sent to a friend and taken from one. Author: Cog.
//   a character  {id: "c_…", name, body, head: whose they are, tall, pal: {"b3": "#rrggbb"} (b: a colour of the body's model, h: of the head's), quirk, isle: where they live, says: [lines], model: a shape of its own (shape.js), if it has one, look: what that was put together from (forms.js), if it was}
//   an island    {id: "i_…", name, n: its number on the chart (chart.js), if it has one, x, z: where it lies, which follows from the number, r, p: how its shore runs, dock, look: one of LOOKS, hill: one of HILLS, sand, land: "#rrggbb", grow: {one of GROWS: 0 to 2}, map: its ground as squares of a map, if somebody has shaped it (map.js, grid.js)}
// A character's model is worked out here from two of ours: the body of one, and the head of another set on its neck, unless it has a model of its own; it keeps a body and a head even so, for those whose game is older and can't make the model. land.js raises the islands.
const MADE = (() => {
  let A = null,
    H = null,
    W = null,
    I = null,
    base = 0, // (how many islands are ours)
    lent = { isles: [], theirs: [], folk: new Set() }; // (what has come with packs: packs.js. It is there like mine, but not mine to change, and not in the save)
  const MOST = { isles: 6, folk: 8, strange: 24, says: 6, tries: 48 },
    folk = new Map(), // mine: they live here
    strange = new Map(), // a friend's, while they are over or I am
    models = new Map();
  let tries = 0; // (how many models others have had me make)

  // ---- the kinds there are. `like`: which of our islands the fish and the visitors take it for
  const LOOKS = {
    meadow: {
      name: "Meadow",
      like: "hearth",
      num: 0,
      sand: "#f0dca4",
      land: "#86cc60",
      hill: "low",
      grow: { trees: 1, bushes: 1, flowers: 2, grass: 2 },
    },
    beach: {
      name: "Beach",
      like: "palm",
      num: 1,
      sand: "#f8e6b4",
      land: "#eedc9c",
      hill: "flat",
      grow: { palms: 2, grass: 1, rocks: 1 },
    },
    forest: {
      name: "Forest",
      like: "pine",
      num: 0,
      sand: "#d8c49c",
      land: "#5c9c58",
      hill: "high",
      grow: { pines: 2, mushrooms: 1, grass: 2 },
    },
    autumn: {
      name: "Autumn",
      like: "loose",
      num: 0,
      sand: "#ecc8a0",
      land: "#c8a858",
      hill: "low",
      grow: { autumn: 2, bushes: 1, grass: 2 },
    },
    snow: {
      name: "Snow",
      like: "pine",
      num: 1,
      sand: "#b8c8dc",
      land: "#e4ecf4",
      hill: "high",
      grow: { snowy: 2, rocks: 1, crystals: 1 },
    },
    ash: {
      name: "Ash",
      like: "ember",
      num: 2,
      sand: "#6c5a58",
      land: "#4c3e42",
      hill: "peak",
      grow: { rocks: 2, crystals: 1 },
    },
    reef: {
      name: "Reef",
      like: "lantern",
      num: 0,
      sand: "#e4d8f0",
      land: "#5a9a98",
      hill: "low",
      grow: { crystals: 2, mushrooms: 2, grass: 1 },
    },
  };
  const HILLS = { flat: "Flat", low: "Rolling", high: "A hill", peak: "A mountain" },
    GROWS = {
      trees: "Leafy trees",
      autumn: "Autumn trees",
      pines: "Pines",
      snowy: "Snowy pines",
      palms: "Palms",
      bushes: "Bushes",
      flowers: "Flowers",
      grass: "Long grass",
      mushrooms: "Mushrooms",
      crystals: "Crystals",
      rocks: "Rocks",
      lamps: "Lamps",
      cabin: "A house", // (1 a cabin, 2 a cottage, 3 a hut, to be gone into: indoors.js)
    },
    SIZES = [
      [36, "Small"],
      [46, "Middling"],
      [56, "Large"],
      [84, "Very large"],
      [128, "Huge"],
      [180, "Vast"],
      [256, "Immense"],
    ],
    // the widest an island may be, from its middle to the shore. Wider than CHART.HOLDS, and the others move aside for it
    WIDEST = 256,
    // and one with a map of its own (map.js): more than that doesn't go on the map
    MAPPED = 128,
    // how far out the middle of one may lie: as far as the widest can push another, and well inside the sea (EDGE in land.js)
    FARTHEST = 7000;

  // ---- what may be in one: whatever isn't, is left out or put right. This is where a save and a friend's page both come in
  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k),
    num = (v, lo, hi, or) => (typeof v === "number" && v >= lo && v <= hi ? v : or),
    ink = (v, or) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : or),
    text = (v, n) => N().clean(v, n),
    N = () => TOGETHER,
    fresh = k => k + "_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), v => (v % 36).toString(36)).join("");
  const upright = n => {
      const D = HD_ANIMALS[n];
      return !!D && !!D.gait.acts && ["leg", "head"].every(k => D.rig.some(r => r[5] === k));
    },
    // ours alone, never one that is made already
    bodies = () => Object.keys(HD_ANIMALS).filter(upright),
    // (a trunk down to the ground, a neck as long as a tree, a frill that looks at the sky: these look wrong on two legs)
    NOT = new Set(["elephant", "brachiosaurus", "triceratops"]),
    // (Wolf has moved away, and nobody is to be the Duke: what was made of them once stays as it is)
    offered = n => n !== "furry" && !W.npc.includes(n),
    heads = () => [
      ...bodies(),
      ...[...Object.keys(W.names), ...W.guests.map(g => g.id)].filter(n => !NOT.has(n) && headed(n)),
    ],
    headed = n => {
      const D = HD_ANIMALS[n],
        i = D ? D.rig.findIndex(r => r[5] === "head") : -1;
      return i > 0 && !upright(n) && D.rig[D.rig[i][1]][5] !== "head" && (D.st || []).some(s => under(D, i).has(s[0]));
    };
  const cleanFolk = q => {
    if (!q || typeof q !== "object" || !/^c_[a-z0-9]{4,12}$/.test(q.id)) return null;
    if (!bodies().includes(q.body) || !heads().includes(q.head)) return null;
    const pal = {};
    if (q.pal && typeof q.pal === "object")
      for (const k of Object.keys(q.pal).slice(0, 48))
        if (/^[bh]\d{1,2}$/.test(k) && ink(q.pal[k])) pal[k] = ink(q.pal[k]);
    // (a model that is no good any more: they are seen as the body and head they have besides)
    const own = q.model ? SHAPES.check(q.model) : null;
    return {
      id: q.id,
      name: text(q.name, 16) || "Somebody",
      body: q.body,
      head: q.head,
      tall: num(q.tall, 8, 26, 15),
      pal,
      quirk: has(W.likes, q.quirk) ? q.quirk : "dreamy",
      isle: typeof q.isle === "string" && /^[a-z0-9_]{1,16}$/.test(q.isle) ? q.isle : "hearth",
      says: (Array.isArray(q.says) ? q.says : [])
        .slice(0, MOST.says)
        .map(t => text(t, 90))
        .filter(Boolean),
      ...(own && own.model
        ? {
            model: own.model,
            ...(q.look
              ? {
                  look: FORMS.clean(q.look),
                  ...(Array.isArray(q.stood) ? { stood: PIECES.WHERE.filter(k => q.stood.includes(k)) } : null),
                }
              : null),
          }
        : null),
    };
  };
  const cleanIsle = q => {
    if (!q || typeof q !== "object" || !/^i_[a-z0-9]{4,12}$/.test(q.id) || !has(LOOKS, q.look)) return null;
    const n = CHART.good(q.n) ? q.n : 0,
      // (with a number it is worked out where it lies (`lie`), and what is kept is where that was the last time)
      own = { x: num(q.x, -FARTHEST, FARTHEST, null), z: num(q.z, -FARTHEST, FARTHEST, null) },
      { x, z } = n && (own.x === null || own.z === null) ? CHART.at(n) : own,
      K = LOOKS[q.look],
      grow = {};
    if (x === null || z === null) return null;
    for (const k in GROWS)
      if (q.grow && has(q.grow, k) && (k === "cabin" ? [1, 2, 3] : [1, 2]).includes(q.grow[k])) grow[k] = q.grow[k];
    // (a land of its own, by its name: it brings how wide it is and which way its stage goes. A game that hasn't got it takes the rest)
    const lay = has(SHORES.LENT, q.lay) ? SHORES.LENT[q.lay] : null,
      map = lay ? null : MAPS.clean(q.map),
      room = DECOR.clean(q.room),
      r = lay ? lay.r : num(q.r, 30, WIDEST, 46);
    return {
      id: q.id,
      name: text(q.name, 20) || "An island",
      ...(n ? { n } : null),
      x: Math.round(x),
      z: Math.round(z),
      r: map ? Math.min(r, MAPPED) : r,
      p: num(q.p, 0, 7, 1),
      dock: lay ? lay.dock : num(q.dock, -7, 7, 0),
      look: q.look,
      hill: has(HILLS, q.hill) ? q.hill : K.hill,
      sand: ink(q.sand, K.sand),
      land: ink(q.land, K.land),
      grow,
      ...(lay ? { lay: q.lay } : null),
      // (a raft at its landing stage that goes to Greenhorn Isle: greenhorn.js)
      ...(q.raft === 1 ? { raft: 1 } : null),
      ...(map ? { map } : null),
      // (how its house is furnished, when it comes from a pack or from a friend. What whoever plays does to a house of theirs is in S.made.rooms)
      ...(room ? { room } : null),
    };
  };
  const list = (L, f, n) => {
    const seen = new Set();
    return (Array.isArray(L) ? L.slice(0, n) : []).map(f).filter(q => q && !seen.has(q.id) && seen.add(q.id));
  };

  // ---- a character's model
  // a part of a model and all that hangs on it
  const under = (D, i) => {
    const S = new Set([i]);
    D.rig.forEach((r, k) => {
      if (S.has(r[1])) S.add(k);
    });
    return S;
  };
  const neck = D => D.rig.findIndex(r => r[5] === "head");
  // how high a head is, ears and hats left out
  const headSize = n => {
    const M = monModel(n),
      p = M.parts[neck(M.D)].p;
    let lo = 1e9,
      hi = -1e9;
    for (let v = 1; v < p.length; v += 3) {
      lo = Math.min(lo, p[v]);
      hi = Math.max(hi, p[v]);
    }
    return hi - lo;
  };
  // the strokes a face is drawn with, made larger or smaller: [kind, numbers, letter]
  const strokes = (L, s) => L.map(([k, v, c]) => [k, v.map(q => q * s), c]);
  // one of ours as it is, or the body of one with another's head. The head's colours come first, for its face names them by letter; b, h: which colour of whose each is now
  const mix = (body, head) => {
    const key = body + "+" + head;
    let G = models.get(key);
    if (G) return G;
    const B = monModel(body);
    if (body === head) {
      G = { D: B.D, parts: B.parts, front: B.front, face: B.D.face, from: B.D.mats.map((_, i) => "b" + i) };
      models.set(key, G);
      return G;
    }
    const Q = monModel(head),
      b = B.D,
      h = Q.D,
      bi = neck(b),
      hi = neck(h),
      off = under(b, bi),
      on = under(h, hi),
      s = Math.max(0.6, Math.min(1.7, headSize(body) / headSize(head))),
      J = b.rig[bi].slice(2, 5),
      K = h.rig[hi].slice(2, 5),
      put = p => [0, 1, 2].map(a => (p[a] - K[a]) * s + J[a]),
      nm = h.mats.length,
      np = h.pal.length,
      idx = e => (Array.isArray(e) ? [e[0] + np, e[1] + np, e[2]] : e + np),
      letter = (t, n) => t.replace(/[^./]/g, c => String.fromCharCode(c.charCodeAt(0) + n)),
      toB = new Map(),
      toH = new Map(),
      rig = [],
      parts = [];
    b.rig.forEach((r, i) => {
      if (off.has(i)) return;
      toB.set(i, rig.length);
      rig.push([r[0], r[1] < 0 ? -1 : toB.get(r[1]), ...r.slice(2)]);
      const P = B.parts[i];
      parts.push(Object.assign({}, P, { c: P.c.map(c => c + nm) }));
    });
    h.rig.forEach((r, i) => {
      if (!on.has(i)) return;
      toH.set(i, rig.length);
      rig.push([r[0], i === hi ? toB.get(b.rig[bi][1]) : toH.get(r[1]), ...put(r.slice(2, 5)), ...r.slice(5)]);
      const P = Q.parts[i],
        p = new Float32Array(P.p.length);
      for (let v = 0; v < p.length; v += 3) p.set(put([P.p[v], P.p[v + 1], P.p[v + 2]]), v);
      parts.push(Object.assign({}, P, { p, q: new Float32Array(P.q.length) }));
    });
    // eyes and mouths: the head's own, then whatever is drawn on the body
    const st = [],
      face = [],
      stH = new Map(),
      stB = new Map();
    (h.st || []).forEach((q, i) => {
      if (!on.has(q[0])) return;
      stH.set(i, st.length);
      st.push([toH.get(q[0]), ...put(q.slice(1, 4)), ...q.slice(4)]);
    });
    (b.st || []).forEach((q, i) => {
      if (off.has(q[0])) return;
      stB.set(i, st.length);
      st.push([toB.get(q[0]), ...q.slice(1, 7), letter(q[7], nm), q[8] ? letter(q[8], nm) : q[8]]);
    });
    for (const [who, L, at] of h.face || []) {
      if (who === "+") {
        if (on.has(at[0])) face.push(["+", strokes(L, s), [toH.get(at[0]), ...put(at.slice(1, 4)), ...at.slice(4)]]);
        continue;
      }
      const t = [...String(who)].map(c => stH.get(+c));
      if (!t.includes(undefined))
        face.push([t.join(""), strokes(L, s), ...(at ? [[...put(at.slice(0, 3)), ...at.slice(3)]] : [])]);
    }
    for (const [who, L, at] of b.face || []) {
      if (who === "+") continue;
      const t = [...String(who)].map(c => stB.get(+c));
      if (!t.includes(undefined))
        face.push([t.join(""), L.map(([k, v, c]) => [k, v, letter(c, nm)]), ...(at ? [at] : [])]);
    }
    const looks = {};
    for (const k in h.looks || {})
      looks[k] = h.looks[k].filter(q => stH.has(q[0])).map(q => [stH.get(q[0]), q[1], strokes(q[2], s), ...q.slice(3)]);
    const D = Object.assign({}, b, {
      rig,
      st,
      face,
      looks,
      ln: [
        ...(h.ln || [])
          .filter(q => on.has(q[0]))
          .map(([k, c, p]) => {
            const o = [];
            for (let v = 0; v < p.length; v += 3) o.push(...put(p.slice(v, v + 3)));
            return [toH.get(k), c, o];
          }),
        ...(b.ln || []).filter(q => !off.has(q[0])).map(([k, c, p]) => [toB.get(k), c + nm, p]),
      ],
      mats: [...h.mats, ...b.mats.map(r => r.map(idx))],
      pal: [...h.pal, ...b.pal],
      ink: b.ink.map(idx),
      glow: [...(h.glow || []), ...(b.glow || []).map(v => v + nm)],
      lined: [...(h.lined || []), ...(b.lined || []).map(v => v + nm)],
    });
    G = {
      D,
      parts,
      front: B.front,
      face,
      from: [...h.mats.map((_, i) => "h" + i), ...b.mats.map((_, i) => "b" + i)],
    };
    models.set(key, G);
    return G;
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
  // the four tones of a colour (shape.js)
  const tones = c => SHAPES.tones(c);
  // the colours one may choose: every one that is more than a speck, the most seen first, by where it is
  const PLACE = {
    head: "Head",
    ear: "Ears",
    hair: "Hair",
    hang: "Hair",
    leg: "Legs",
    shin: "Legs",
    foot: "Feet",
    arm: "Arms",
    fin: "Arms",
    elbow: "Arms",
    fingers: "Hands",
    tail: "Tail",
    prop: "Cane",
    jaw: "Mouth",
  };
  // the shape of somebody: their own, or put together
  const shapeOf = q => (q.model && SHAPES.check(q.model).built) || mix(q.body, q.head);
  const paints = (body, head) => paintsOf(mix(body, head));
  const paintsOf = G => {
    if (G.paints) return G.paints;
    const n = G.D.mats.map(() => ({ all: 0, at: {} }));
    let all = 0;
    G.parts.forEach((P, k) => {
      const role = G.D.rig[k][5],
        at = PLACE[role] || (k ? "Trimmings" : "Body");
      // (by how much skin it covers, and not by how finely that is made)
      for (let t = 0; t < P.I.length; t += 3) {
        const [a, b, c] = [P.I[t] * 3, P.I[t + 1] * 3, P.I[t + 2] * 3],
          p = P.p,
          u = [0, 1, 2].map(i => p[b + i] - p[a + i]),
          v = [0, 1, 2].map(i => p[c + i] - p[a + i]),
          w = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]),
          q = n[P.c[P.I[t]]];
        q.all += w;
        q.at[at] = (q.at[at] || 0) + w;
        all += w;
      }
    });
    const used = {};
    G.paints = n
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => q.all > all * 0.008)
      .sort((a, b) => b.q.all - a.q.all)
      .slice(0, 12)
      .map(({ q, i }) => {
        // (in a model of somebody's own the colours have names)
        const name = G.facts ? H.cap(G.facts.names[i]) : Object.keys(q.at).sort((a, b) => q.at[b] - q.at[a])[0],
          k = (used[name] = (used[name] || 0) + 1),
          e = G.D.mats[i][1];
        return { key: G.from[i], name: name + (k > 1 ? " " + k : ""), was: G.D.pal[Array.isArray(e) ? e[0] : e] };
      });
    return G.paints;
  };
  // the model in somebody's own colours
  const dress = q => {
    const G = shapeOf(q),
      pal = G.D.pal.slice(),
      mats = G.D.mats.map((r, i) => {
        const c = q.pal[G.from[i]];
        if (!c) return r;
        pal.push(...tones(c));
        return [4, 3, 2, 1].map(v => pal.length - v);
      });
    return { G, D: Object.assign({}, G.D, { pal, mats, tall: q.tall, own: 0 }) };
  };
  // from now on there is somebody of that name, for the engine and for everything here
  const know = (q, again) => {
    if (Object.hasOwn(HD_MONS, q.id) && !again) return;
    const { G, D } = dress(q);
    HD_MONS[q.id] = D;
    MON_M[q.id] = { D, front: G.front, parts: G.parts };
    MON_FACE[q.id] = G.face;
    MON_STANCE[q.id] = D.stance;
  };
  // the same for one who isn't kept yet: {name: whose shape, pal, ink, key}
  let drafts = 0,
    owns = 0,
    sketch = "";
  const draft = q => {
    const { G, D } = dress(q),
      name = "draft_" + (q.model ? "own" + (G.no = G.no || ++owns) : q.body + "_" + q.head);
    // (while one of somebody's own is being changed each step is another shape: the one before is let go)
    if (q.model && name !== sketch) {
      if (sketch) for (const o of [HD_MONS, MON_M, MON_FACE, MON_STANCE]) delete o[sketch];
      if (sketch) A.forget(sketch);
      sketch = name;
    }
    if (!Object.hasOwn(HD_MONS, name)) {
      HD_MONS[name] = G.D;
      MON_M[name] = { D: G.D, front: G.front, parts: G.parts };
      MON_FACE[name] = G.face;
      MON_STANCE[name] = G.D.stance;
    }
    const at = e => {
      const f = i => rgb(D.pal[i]),
        c = Array.isArray(e) ? f(e[0]).map((v, i) => v + (f(e[1])[i] - v) * e[2]) : f(e);
      return Math.round(c[0]) | (Math.round(c[1]) << 8) | (Math.round(c[2]) << 16);
    };
    return { name, pal: D.mats.map(r => r.map(at)), key: "draft" + ++drafts };
  };

  // ---- who and what there is
  const live = q => {
      know(q);
      folk.set(q.id, q);
      W.names[q.id] = q.name;
      W.quirk[q.id] = q.quirk;
      W.homes[q.id] = q.isle;
    },
    unlive = id => {
      folk.delete(id);
      delete W.names[id];
      delete W.quirk[id];
      delete W.homes[id];
    };
  // a resident (residents.js), as their pack has them. They keep the id and the name they have here, so whoever is fond of them, thinks for them or comes over as them finds them as before
  const spoken = new Map(),
    reside = q => {
      W.quirk[q.id] = q.quirk;
      W.homes[q.id] = q.isle;
      spoken.set(q.id, q.says);
      know(q, true);
      // (their height is their pack's as well, and goes before the one that area.js has for them)
      HD_MONS[q.id].own = q.tall;
    };
  // a friend's character: known by its name and drawn, but nobody who lives here or whom I could be
  // (making a model takes a moment, so nobody can have me make them without end: who is known is not made again, and there is a most)
  const meet = q => {
    if (!q || typeof q !== "object") return null;
    const had = who(q.id);
    if (had) return had;
    if (strange.size >= MOST.strange) return null;
    // (their model comes in a message of its own: whoever is known is never changed, so they are waited for)
    if (q.m === 1 && !q.model) return null;
    // (a drawn one takes longer to make than any other, so fewer of them are)
    if (q.model) tries += q.model.drawn || typeof q.model === "string" ? 3 : 1;
    const c = cleanFolk(q.model && tries > MOST.tries ? Object.assign({}, q, { model: null }) : q);
    if (!c) return null;
    know(c);
    strange.set(c.id, c);
    return c;
  };
  // one of ours in other colours, or a shape of somebody's own, under another name: for what comes with a pack. colours: the one that is most seen first. False if there is no such thing
  const guise = (id, { like, colours = [], model, tall }) => {
    if (Object.hasOwn(HD_MONS, id)) return true;
    if (!model && !monModel(like)) return false;
    const q = { body: like, head: like, model, tall, pal: {} };
    paintsOf(shapeOf(q)).forEach((c, i) => {
      if (colours[i]) q.pal[c.key] = colours[i];
    });
    know(Object.assign(q, { id }));
    return true;
  };
  // somebody without their model, which goes to a friend by itself. An older game takes this as it is and shows the stand-in
  const light = c => (c && c.model ? Object.assign({}, c, { model: undefined, look: undefined, m: 1 }) : c);
  // somebody out of a pack that isn't to be handed on goes to friends as their stand-in
  const bare = c =>
    c && c.model && PACKS.shut(c.id) ? cleanFolk(Object.assign({}, c, { model: null, look: undefined, pal: {} })) : c;
  // somebody as they are in another world (engram.js): known like a friend's, so that friends who are there see them so, but nobody who lives anywhere
  let worn1 = null; // (mine, there: it stays when a friend's visit ends)
  const wear = q => {
      const c = cleanFolk(q);
      if (!c || !c.model) return false;
      know(c);
      strange.set(c.id, c);
      worn1 = c;
      return true;
    },
    shed = id => {
      worn1 = null;
      return strange.delete(id);
    };
  const who = id => folk.get(id) || strange.get(id) || null;
  // the islands there are now: ours, and these
  const raised = q => I.raise(q, LOOKS[q.look]);
  const sea = L => {
    const was = new Map(I.L.slice(base).map(i => [i.id, i]));
    I.L.length = base;
    // (the same object for the same island: whoever lives there holds on to it)
    for (const q of L) I.L.push(Object.assign(was.get(q.id) || {}, raised(q)));
    I.reach();
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const now = () => I.L.slice(base).map(i => i.made);
  const kept = () => H.S.made || (H.S.made = { isles: [], folk: [], ours: {} }),
    // (the residents' own come last, so that nobody's island drifts because one of theirs is new)
    mine = () => [...kept().isles, ...lent.isles, ...FLEET.out(), ...lent.theirs];
  // where one out of a pack belongs, {x, z, dock}: what it drifted for may be gone again, and then it is back there. The others stay where they have come to
  const own = new WeakMap(),
    berthOf = i => {
      if (!lent.isles.includes(i) && !lent.theirs.includes(i)) return null;
      if (!own.has(i)) own.set(i, { x: i.x, z: i.z, dock: i.dock });
      return own.get(i);
    };
  // where all of mine lie. Those with a number lie where the chart has them, by the numbers and sizes of all (CHART.lay): when one grows wider than its place, the others move aside. One in open water that is in the way of another drifts off, whoever comes last.
  // What stands on an island, and whoever and whatever is there, goes along with it: here in the save, and in the picture by H.carry (or H.moored)
  // (S.lay: where each lay when the save was last put right, {id: [x, z, r]}. The things in the save go by that and by nothing else: what an island says of itself may be news, of one that has never lain there)
  const lie = () => {
    const all = mine(),
      docks = new Map(all.map(i => [i.id, i.dock])),
      lay = H.S.lay && typeof H.S.lay === "object" && !Array.isArray(H.S.lay) ? H.S.lay : null,
      // (a save from before S.lay: nobody had ever moved aside)
      from = lay
        ? Object.entries(lay)
            .filter(([, q]) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite))
            .map(([id, [x, z, r]]) => ({ id, x, z, r }))
            // (mine in open water lie where they say, new or not: nobody else puts one there)
            .concat(
              kept()
                .isles.filter(i => !i.n && !Object.hasOwn(lay, i.id))
                .map(({ id, x, z, r }) => ({ id, x, z, r })),
            )
        : [...kept().isles, ...FLEET.out()].map(({ id, n, x, z, r }) => ({ id, ...(n ? CHART.at(n) : { x, z }), r })),
      lost = I.L.slice(0, base).filter(i => i.old);
    for (const { id, x, home, r } of lost) if (!from.some(i => i.id === id)) from.push({ id, x, z: home, r });
    for (const i of all) Object.assign(i, berthOf(i));
    let L = null;
    for (let k = 0; !L; k++) L = settled(all, k < 60);
    // (the lost isles go further out when the chart grows)
    const still = lost.map(({ id, x, z, r }) => ({ i: { id, r }, x, z }));
    const turned = new Set();
    for (const { i, x, z, dock } of L) {
      Object.assign(i, { x, z });
      if (dock !== docks.get(i.id)) turned.add(i.id);
      i.dock = dock;
    }
    const on = (x, z, far) =>
        from
          .map(i => [Math.hypot(x - i.x, z - i.z) - i.r, i])
          .filter(q => q[0] < far)
          .sort((a, b) => a[0] - b[0])
          .map(q => q[1])[0],
      along = (p, k, far = 30, me = false) => {
        const i = p && on(p[k], p[k + 1], far),
          to = i && [...L, ...still].find(q => q.i.id === i.id);
        if (!to || (to.x === i.x && to.z === i.z)) return;
        const dx = p[k] - i.x,
          dz = p[k + 1] - i.z,
          // (I am taken off the landing stage if that lies on another side now)
          s = me && turned.has(i.id) ? Math.min(1, (i.r * 0.7) / Math.hypot(dx, dz)) : 1;
        p[k] = to.x + dx * s;
        p[k + 1] = to.z + dz * s;
      };
    for (const p of H.S.put || []) along(p, 1);
    along(H.S.at, 0, 30, true);
    for (const b of [H.S.boat, ...(H.S.fleet || [])]) along(b, 0, 60);
    // (the edges of a room of one's own that is drawn on the ground there: rooms.js, which looks again when the list is another)
    if (Array.isArray(H.S.rooms) && H.S.rooms.some(t => t && (t.at || t.pts))) {
      const rooms = H.S.rooms.map(t => JSON.parse(JSON.stringify(t)));
      for (const t of rooms) {
        if (!t) continue;
        const L = Array.isArray(t.pts) ? t.pts : [t.at],
          p = Array.isArray(L[0]) && [...L[0]];
        if (!p) continue;
        const [x, z] = p;
        along(p, 0);
        for (const q of L) if (Array.isArray(q)) (q[0] += p[0] - x), (q[1] += p[1] - z); // prettier-ignore
      }
      H.rooms(rooms);
    }
    H.S.lay = Object.fromEntries([...L, ...still].map(({ i, x, z }) => [i.id, [x, z, i.r]]));
    // (they are laid last, and stand first: what a player raises is what comes at the end)
    const out = L.map(q => q.i),
      came = i => lent.theirs.includes(i);
    return [...out.filter(came), ...out.filter(i => !came(i))];
  };
  // where each of them comes to lie, [{i, x, z, dock}], with nothing moved yet. null: one had to take another number, and it is to be done again. more: false when that has gone on long enough, and it gets none
  const settled = (all, more) => {
    const hold = FLEET.taken(),
      laid = laidOut(all, hold),
      main = I.L.slice(0, base),
      // (as long as nothing has grown everything goes in the order it always did. After that whoever has a number goes first)
      grown = CHART.moved(laid),
      order = grown ? [...all.filter(i => i.n), ...all.filter(i => !i.n)] : all,
      L = [],
      others = () => [...main, ...L.map(q => q.here)],
      // (as much of an island as `room` asks for)
      here = (i, x = i.x, z = i.z, dock = i.dock) => ({
        x,
        z,
        r: i.r,
        dx: Math.sin(dock),
        dz: Math.cos(dock),
        made: i,
      }),
      put = (i, x, z, dock = i.dock) => L.push({ i, x, z, dock, here: here(i, x, z, dock) });
    I.reach([...main, ...all.filter(i => i.n).map(i => ({ ...laid.get(i.n), r: i.r }))]);
    for (const i of order) {
      const p = i.n ? laid.get(i.n) : i;
      if (i.n) {
        if (!L.some(q => q.i.n === i.n) && I.room(p.x, p.z, i.r, others(), Infinity)) put(i, p.x, p.z);
        else {
          // (its number is somebody else's place: another, if there is one, and open water if not)
          const n = CHART.open(i.r, [...main, ...all.filter(o => o !== i).map(o => here(o))], hold).find(
            n => n !== i.n,
          );
          delete i.n;
          if (n && more) i.n = n;
          return null;
        }
      } else if (I.room(p.x, p.z, i.r, others())) put(i, p.x, p.z);
      else {
        const to = I.free(i.r, i.x, i.z, others())[0];
        // (a land of its own lies the way it does)
        if (to) put(i, ...to, i.lay ? i.dock : I.berth({ x: to[0], z: to[1], r: i.r }, others()));
      }
    }
    return L;
  };
  // where the numbers of these lie, with those of friends' islands that are put away
  const laidOut = (L, hold) =>
    CHART.lay([...L.filter(i => i.n), ...[...hold].map(([n, r]) => ({ n, r }))].map(({ n, r }) => ({ n, r })));
  // those that would come to lie elsewhere than now, if these had these numbers (a Map from id to number), are new or have been changed: whoever is out at sea there has to be waited for (fleet.js)
  const coming = (want = new Map()) => {
    const L = mine().map(i => ({ q: i, r: i.r, n: want.get(i.id) || i.n, x: i.x, z: i.z })),
      laid = laidOut(L, FLEET.taken());
    return L.map(i => (i.n ? { ...i, ...laid.get(i.n) } : i)).filter(
      i => !I.L.some(o => o.made === i.q && o.x === i.x && o.z === i.z && o.r === i.r),
    );
  };
  // what the land follows from, as numbers and words, and the sea laid out by that: for a worker, which has nothing else of the game (stream.js)
  const state = () => ({ isles: now(), ours: over ? guests : kept().ours, lands: LANDS.all(now()) }),
    stage = (isles, q) => {
      I = isles;
      base = I.L.length;
      CHANGES.lay(q.ours);
      LANDS.take(q.lands);
      sea(q.isles);
    };
  // at the start: what the save has. An island that lies in the way of a new one of ours drifts to the nearest open water
  const load = h => {
    H = h;
    A = h.api;
    W = h.words;
    I = h.isles;
    base = I.L.length;
    const q = H.S.made || {};
    // (a map that was kept in letters is squares from now on (map.js). It is put by as it was, should anything be missed)
    const was = {};
    for (const [id, m] of [
      ...Object.entries((q.was && typeof q.was === "object" && q.was) || {}),
      ...(Array.isArray(q.isles) ? q.isles : []).map(i => [i && i.id, i && i.map]),
    ].slice(0, MOST.isles * 3)) {
      const o = /^i_[a-z0-9]{4,12}$/.test(id) && MAPS.old(m);
      if (o) was[id] = o;
    }
    H.S.made = {
      isles: list(q.isles, cleanIsle, MOST.isles),
      folk: list(q.folk, cleanFolk, MOST.folk),
      ...(Object.keys(was).length ? { was } : null),
      // (what I changed on the islands that come with the game: changes.js)
      ours: CHANGES.cleanAll(q.ours),
      // (and how I have furnished the houses: decor.js)
      rooms: DECOR.cleanAll(q.rooms),
    };
    H.S.made.hands = tidy(q.hands);
    CHANGES.lay(H.S.made.ours);
    // (packs come before the save is looked through, so that who lives with one of theirs is known)
    const more = PACKS.load(h);
    // whoever was saved with a stand-in, while the pack with a part of theirs was away, gets the part as soon as it is here. Everybody else keeps the model they have
    // (or stays marked, if they can't be made with it)
    H.S.made.folk = H.S.made.folk.map(q => {
      const model = q.stood && back(q) && shape(q);
      return model ? stand({ ...q, model }) : q;
    });
    [...H.S.made.folk, ...more.folk].forEach(live);
    lent.isles = more.isles;
    lent.theirs = more.theirs;
    FLEET.load(h);
    lent.folk = new Set(more.folk.map(q => q.id));
    sea(lie());
  };
  // the host's, while I am over; and mine again
  // (m.home: the island of theirs that is home, where whoever comes over lands)
  const visit = m => {
    theirs(m);
    H.landAt(typeof m.home === "string" && I.L.some(i => i.made && i.id === m.home) ? m.home : "");
  };
  let over = false, // (it is a host's sea that lies here)
    guests = {}, // (what they have changed on ours)
    rooms = {}; // (and their houses, as they have furnished them)
  // a house by its name (DECOR.key): as somebody has furnished it, or nothing. The same object as long as it is the same (indoors.js goes by that)
  const roomOf = k => {
    const L = over ? rooms : H && H.S && H.S.made && H.S.made.rooms;
    return (L && has(L, k) && L[k]) || null;
  };
  // and as I have furnished one of mine, wherever I am
  const myRoom = k => (H.S.made.rooms && has(H.S.made.rooms, k) && H.S.made.rooms[k]) || null;
  // may whoever plays furnish it? At home, and no house on a friend's island that is on the chart
  const mayFurnish = k =>
    !!H && !over && (!k.startsWith("i_") || [...kept().isles, ...lent.isles, ...lent.theirs].some(i => i.id === k));
  // null: as it was
  const furnish = (k, q) => {
    const L = kept().rooms || (kept().rooms = {}),
      c = q && DECOR.clean(q);
    if (!mayFurnish(k)) return false;
    if (c) L[k] = c;
    else delete L[k];
    return true;
  };
  const theirs = m => {
    const away = [],
      R = DECOR.cleanAll(m.rooms);
    // (a room that is as it was stays the same one, and isn't built again)
    for (const k in R) if (has(rooms, k) && same(rooms[k], R[k])) R[k] = rooms[k];
    rooms = R;
    (Array.isArray(m.folk) ? m.folk.slice(0, MOST.folk + PACKS.MOST.characters) : []).forEach(meet);
    for (const i of list(m.isles, cleanIsle, MOST.isles + PACKS.MOST.islands + FLEET.MOST.laid + PACKS.MOST.theirs))
      if (I.room(i.x, i.z, i.r, [...I.L.slice(0, base), ...away.map(raised)], Infinity)) away.push(i);
    // (and how ours look where they live)
    guests = m.ours;
    const land = CHANGES.lay(m.ours);
    const there = over;
    over = true;
    if (same(now(), away) && !land) return;
    // (one of theirs has grown while I am there, and I go along with the ground I stand on)
    if (there) H.carry(() => sea(away));
    else sea(away);
    H.again();
  };
  // here: I was at home all the time. It is my own sea that lies here, and an island a friend has brought waits for its moment (fleet.js)
  const home = here => {
    strange.clear();
    if (worn1) strange.set(worn1.id, worn1);
    tries = 0;
    over = false;
    rooms = {};
    if (here) return;
    const land = CHANGES.lay(kept().ours);
    if (same(now(), mine()) && !land) return;
    H.moored(() => sea(lie()));
    H.again();
  };
  // a friend's island came, went or changed, or has another number. first: what is to be done before it is settled where everything lies
  const again = first => {
    H.carry(() => {
      if (first) first();
      sea(lie());
    });
    H.again();
  };
  // is there room for that island on the number of the other, or where that lies if it has none? And the first number that would do for it, at home: also while I am over at a friend's
  const athome = q => [...I.L.slice(0, base), ...mine().map(raised)].filter(i => i.id !== q.id),
    room = (q, old) =>
      old.n ? CHART.open(q.r, athome(q), FLEET.taken(q.id)).includes(old.n) : I.room(old.x, old.z, q.r, athome(q)),
    // (best: the one it would like)
    numberFor = (q, best) => {
      const L = CHART.open(q.r, athome(q), FLEET.taken(q.id));
      return L.includes(best) ? best : L[0] || 0;
    };
  // the numbers of a fleet: mine and those of friends take them, and whoever is in the way goes on to one that is free. Then everything in the save lies where it belongs. The sea about me is laid out by whoever called (`again`), or on coming home
  const renumber = want => {
    const all = [...kept().isles, ...FLEET.isles()],
      used = new Map(all.filter(i => want.has(i.id)).map(i => [want.get(i.id), i.r])),
      late = [];
    for (const n of want.values()) if (!used.has(n)) used.set(n, 0);
    for (const i of all) {
      if (want.has(i.id)) i.n = want.get(i.id);
      else if (i.n && used.has(i.n)) late.push(i);
      else if (i.n) used.set(i.n, i.r);
    }
    for (const i of late) {
      const n = CHART.open(i.r, I.L.slice(0, base), used)[0];
      if (!n) continue;
      i.n = n;
      used.set(n, i.r);
    }
    if (N().visiting()) H.moored(lie);
    else lie();
    I.reach();
  };

  // ---- the pages
  let at = null, // what is being made: {kind, q, was}
    turn = -0.5;
  const surprise = () => {
    const one = L => L[(Math.random() * L.length) | 0],
      body = one(bodies().filter(offered)),
      head = one(heads().filter(offered)),
      pal = {},
      h0 = Math.random() * 360;
    paints(body, head).forEach((p, i) => {
      if (Math.random() < 0.25) return;
      const h = (h0 + [0, 28, 180, 205, 120][i % 5] + Math.random() * 16) % 360,
        s = 0.3 + Math.random() * 0.45,
        l = 0.32 + Math.random() * 0.5,
        f = n => {
          const k = (n + h / 30) % 12;
          return (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
        };
      pal[p.key] = hex([f(0), f(8), f(4)]);
    });
    return { body, head, pal, tall: Math.round(11 + Math.random() * 9), model: undefined, look: undefined };
  };
  const nobody = () => ({ id: "", name: "", quirk: "dreamy", isle: H.here().id, says: [], ...surprise() });
  // ---- a model of somebody's own comes in as text: the model by itself, or a character as it was saved, {isles: "character/1", name, tall, quirk, says, pal, model}; or only {look: a choice of the studio's parts}. {q: a character} or {problems: [in words]}
  const KIND = "character/1";
  // (a whole look, as the game saves it, and no choice in short)
  const plainLook = l => !!l && typeof l === "object" && !Object.hasOwn(l, "kind") && !Object.hasOwn(l, "start");
  // (or a character's link: lookcode.js)
  const bring = (raw, q = nobody()) => {
    let o = raw;
    const l = typeof raw === "string" && !/^\s*[{[]/.test(raw) && LOOKCODE.find(raw);
    if (l) {
      const r = LOOKCODE.read(l);
      if (r.problem) return { problems: [r.problem] };
      o = { isles: KIND, ...r };
    } else if (typeof raw === "string")
      try {
        o = JSON.parse(raw);
      } catch (e) {
        return { problems: ["That is no JSON: " + e.message] };
      }
    const all = !!o && typeof o === "object" && Object.hasOwn(o, "isles");
    if (all && o.isles !== KIND) return { problems: ["That was saved by a newer version of the game."] };
    // (a choice of the studio's parts, without the model: choice.js reads it, and the model comes out of it)
    if (
      o &&
      typeof o === "object" &&
      !o.model &&
      (all ? o.look : Object.hasOwn(o, "look") && !Object.hasOwn(o, "parts"))
    ) {
      const r = CHOICE.read(o.look);
      // (a saved character of another version may name a part that isn't here: the rest of them still comes)
      if (r.problems && !(all && plainLook(o.look))) return r;
      const look = r.look || FORMS.clean(o.look),
        made = bring({ ...o, isles: KIND, look, model: FORMS.build(look) }, q);
      if (made.q && !all && !o.name) made.q.name = q.name;
      return made;
    }
    if (all && !o.model) {
      const c = cleanFolk(Object.assign({}, q, o, { id: fresh("c"), isle: q.isle }));
      return c ? { q: Object.assign({}, c, { id: q.id }) } : { problems: ["There is no character in that file."] };
    }
    // (or a body as the shape modeler's page saves it)
    const r = SHAPES.check(all ? o.model : EASEL.from(o) || o);
    if (r.problems) return { problems: r.problems };
    const c = cleanFolk(
      Object.assign({}, q, { pal: {} }, all ? o : null, {
        id: fresh("c"),
        isle: q.isle,
        body: q.body,
        head: q.head,
        model: r.model,
        look: all ? o.look : undefined,
      }),
    );
    return { q: Object.assign(c, { id: q.id, name: all || q.name ? c.name : "" }), facts: r.built.facts };
  };
  const pack = q => {
    const { name, tall, quirk, says, pal, body, head, model, look, stood } = cleanFolk(
      Object.assign({}, q, { id: fresh("c") }),
    );
    return JSON.stringify({ isles: KIND, name, tall, quirk, says, pal, body, head, model, look, stood }, null, 1);
  };
  // they move in, or are changed: whoever is changed is somebody new to the engine, so what they had goes over to the new one. Their id, or null
  // stood: where one of ours stands in for a part out of a pack that was away when their model was made (pieces.js)
  const shape = q => SHAPES.check(FORMS.build(q.look)).model,
    stand = c => {
      const { stood, ...q } = c,
        L = q.look ? PIECES.missing(q.look).map(m => m[0]) : [];
      if (!L.length) return q;
      return same(shape(q), q.model) ? { ...q, stood: L } : c;
    },
    // is a part here again that wasn't, and is all that they still wear here too?
    back = q => {
      const L = q.look ? PIECES.missing(q.look).map(m => m[0]) : [];
      return L.length < q.stood.length && L.every(k => q.stood.includes(k));
    },
    // out of the studio: with a part missing and nothing else changed, they keep the model they came with, which may have it
    worn = (q, o) =>
      o.look && q.look && q.model && PIECES.missing(o.look).length && same(FORMS.clean(q.look), o.look)
        ? { ...o, model: q.model, pal: q.pal }
        : o;
  const settle = (q, was) => {
    const d = cleanFolk(Object.assign({}, q, { id: fresh("c") })),
      c = d && stand(d),
      L = kept().folk,
      k = L.findIndex(o => o.id === was);
    if (!c || (k < 0 && L.length >= MOST.folk)) return null;
    if (k >= 0) L[k] = c;
    else L.push(c);
    live(c);
    if (k >= 0) {
      H.swap(was, c.id);
      unlive(was);
    }
    H.arrive(c.id, k < 0);
    return c.id;
  };
  const pickOne = (label, L, v, f) => {
    const { el } = H,
      s = el(
        "select",
        "",
        ...L.map(([k, t]) => {
          const o = el("option", "", t);
          o.value = k;
          return o;
        }),
      ),
      l = el("label", "", label);
    s.value = v;
    s.id = "made-" + label.replace(/\W+/g, "-");
    l.htmlFor = s.id;
    s.onchange = () => f(s.value);
    return [l, s];
  };
  const field = (label, v, n, f, hint) => {
    const { el } = H,
      i = el("input", ""),
      l = el("label", "", label);
    i.id = "made-" + label.replace(/\W+/g, "-");
    l.htmlFor = i.id;
    i.maxLength = n;
    i.value = v;
    i.placeholder = hint || "";
    i.autocomplete = "off";
    i.oninput = () => f(i.value);
    return [l, i];
  };
  const swatch = (label, v, f) => {
    const { el } = H,
      i = el("input", ""),
      l = el("label", "swatch", i, el("span", "", label));
    i.type = "color";
    i.value = v;
    i.oninput = () => f(i.value);
    return l;
  };
  // a row of pictures to choose from
  const faces = (label, L, v, f) => {
    const { el } = H;
    return el(
      "fieldset",
      "who small",
      el("legend", "ask", label),
      ...L.map(n => {
        const i = el("input", "");
        i.type = "radio";
        i.name = "made-" + label.replace(/\W+/g, "-");
        i.value = n;
        i.checked = n === v;
        i.onchange = () => f(n);
        const l = el("label", "it", i, H.face(n));
        i.setAttribute("aria-label", H.cap(titled(n)));
        l.title = H.cap(titled(n));
        return l;
      }),
    );
  };
  const titled = n => W.names[n] || (W.guests.find(g => g.id === n) || { name: n }).name;
  const act = (t, f, c = "") => {
    const b = H.el("button", c, t);
    b.onclick = f;
    return b;
  };
  // asked twice before anything goes
  const sure = (t, f) => {
    const b = act(t, () => {
      if (b.dataset.sure) f();
      else {
        b.dataset.sure = 1;
        b.textContent = "Sure? It can't be undone";
      }
    });
    return b;
  };
  const off = p => {
    if (!N().visiting()) return false;
    p.append(
      H.el("p", "", "You're on " + N().who(0) + "'s isles. What you make belongs on your own, so go home first."),
    );
    return true;
  };

  const folkPage = p => {
    const { el } = H;
    if (off(p)) return;
    if (at && at.kind === "load") return loadForm(p);
    if (at && at.kind === "folk") return folkForm(p);
    const L = [...folk.values()].filter(q => !lent.folk.has(q.id));
    p.append(
      el(
        "p",
        "dim",
        L.length ? "They live here with the others." : "Make somebody new. They move in the moment you're done.",
      ),
      el(
        "div",
        "grid",
        ...L.map(q => {
          const b = act(
            "",
            () => {
              at = { kind: "folk", q: structuredClone(q), was: q.id };
              begin();
            },
            "it",
          );
          b.append(H.face(q.id), el("b", "", H.cap(q.name)), el("span", "", "Change"));
          return b;
        }),
      ),
    );
    const fresh1 = more => {
        at = { kind: "folk", q: Object.assign(nobody(), more), was: null };
        begin();
      },
      go = act(
        "Make somebody",
        () => fresh1(built(FORMS.start(Object.keys(FORMS.CAST)[(Math.random() * Object.keys(FORMS.CAST).length) | 0]))),
        "go",
      ),
      two = act("Mix two of ours", () => fresh1()),
      // (a body of their own, from in front and from the side: easel.js)
      own = act("Draw somebody", () => fresh1({ model: EASEL.start(), look: undefined, pal: {} }));
    const load = act("Load one", () => {
      at = { kind: "load", back: null };
      H.show("folk");
    });
    go.disabled = own.disabled = two.disabled = load.disabled = L.length >= MOST.folk;
    p.append(el("div", "row", go, own, two, load));
    if (go.disabled) p.append(el("p", "dim", MOST.folk + " is as many as fit. Say goodbye to one to make another."));
  };
  // a character that was shared with the game (share.js): looked at first, as one from a file is. What is in the way, in words, or null
  const take = what => {
    if (N().visiting()) return ["You're on somebody else's isles. Go home first, and open it again."];
    if ([...folk.values()].filter(q => !lent.folk.has(q.id)).length >= MOST.folk)
      return [MOST.folk + " characters are as many as fit. Say goodbye to one first."];
    const r = bring(typeof what === "string" ? what : { ...what, isles: KIND });
    if (r.problems) return r.problems;
    at = { kind: "folk", q: r.q, was: null };
    begin();
    return null;
  };
  // a model or a saved character from a file, or pasted
  const loadForm = p => {
    const { el } = H,
      t = el("textarea", ""),
      f = el("input", ""),
      l = el("label", "", "Or paste it here"),
      no = el("div", "oops"),
      back = at.back;
    no.setAttribute("role", "alert");
    const take = text => {
      const r = bring(text, back ? back.q : undefined);
      if (r.problems) {
        no.replaceChildren(
          el("p", "", "That didn't work yet:"),
          el("ul", "", ...r.problems.slice(0, 8).map(q => el("li", "", q))),
          ...(r.problems.length > 8 ? [el("p", "", "And " + (r.problems.length - 8) + " more.")] : []),
        );
        return;
      }
      at = { kind: "folk", q: r.q, was: back ? back.was : null };
      begin();
    };
    f.type = "file";
    f.accept = ".json,application/json,text/plain";
    f.hidden = true;
    f.onchange = async () => {
      const file = f.files[0];
      f.value = "";
      if (!file) return;
      if (file.size > 2e5) no.replaceChildren(el("p", "", "That file is far too large for a character."));
      else take(await file.text());
    };
    t.id = "made-model";
    t.rows = 6;
    t.spellcheck = false;
    l.htmlFor = t.id;
    const both =
      'There are two ways to make somebody. Out of parts, which is quicker: answer with {"look": a choice}, as the first guide says. Or a whole model of your own: answer with it, as the second one says.\n\n' +
      CHOICE.GUIDE +
      "\n\n" +
      SHAPES.GUIDE;
    const guide = act("Copy the guide", async () => {
      try {
        await navigator.clipboard.writeText(both);
        guide.textContent = "Copied";
      } catch (e) {
        t.value = both;
        t.select();
        guide.textContent = "It's in the box: copy it";
      }
    });
    p.append(
      el(
        "p",
        "",
        "A character can have a shape all its own: a small file that says what it is made of, or which of the studio's parts it has. Load one here, or paste a character's link.",
      ),
      el(
        "div",
        "row",
        act("Choose a file", () => f.click(), "go"),
        f,
      ),
      l,
      t,
      el(
        "div",
        "row",
        act("Use what I pasted", () => take(t.value)),
      ),
      no,
      el("p", "dim", "An agent can make one for you. Give it the guide and say who you have in mind."),
      el(
        "div",
        "row last",
        guide,
        act("Never mind", () => {
          at = back;
          H.show("folk");
        }),
      ),
    );
  };
  // ---- somebody put together out of parts (forms.js)
  const built = look => {
    const c = FORMS.clean(look);
    return { look: c, model: FORMS.build(c), pal: {} };
  };
  // ---- somebody made out of parts is made in the studio (studio.js); this hands them over, and takes them back
  const particulars = (q, was) => {
    const { el } = H,
      says = el("textarea", ""),
      sl = el("label", "", "Things they say"),
      part = (t, ...k) => el("section", "pick", el("h3", "", t), ...k);
    says.id = "made-says";
    says.rows = 4;
    says.value = q.says.join("\n");
    says.placeholder = "One line each, up to " + MOST.says;
    says.oninput = () => (q.says = says.value.split("\n"));
    sl.htmlFor = says.id;
    const gone = sure("Say goodbye", () => {
      STUDIO.shut();
      found();
      kept().folk = kept().folk.filter(o => o.id !== was);
      H.goodbye(was);
      unlive(was);
      H.keep();
      H.show("folk");
    });
    return [
      part(
        "Who they are",
        el(
          "div",
          "set",
          ...pickOne(
            "Temper",
            Object.keys(W.likes).map(k => [k, H.cap(k)]),
            q.quirk,
            v => (q.quirk = v),
          ),
          ...pickOne(
            "Lives on",
            I.L.map(i => [i.id, i.name]),
            I.L.some(i => i.id === q.isle) ? q.isle : I.L[0].id,
            v => (q.isle = v),
          ),
        ),
        sl,
        says,
      ),
      part(
        "To keep, or to give away",
        el(
          "div",
          "row",
          act("Save as a file", () => {
            if (!STUDIO.tools.firm()) return;
            const S1 = STUDIO.state;
            save(S1 ? worn(q, { ...q, ...S1.kit.seal(S1.look, S1.model) }) : q);
          }),
          act("Share", () => {
            if (!STUDIO.tools.firm()) return;
            const S1 = STUDIO.state;
            send(S1 ? worn(q, { ...q, ...S1.kit.seal(S1.look, S1.model) }) : q);
          }),
          // (the book opens over the studio, and shuts on whoever is being made as they were)
          // (a code has room for a choice of parts, and not for a drawing)
          ...(q.model && q.model.drawn
            ? []
            : [
                act("Share as a code", () => {
                  const S1 = STUDIO.state;
                  SHARE.open({
                    kind: "character",
                    name: q.name || "Somebody",
                    url: SHARE.character(S1 ? { ...q, look: S1.look } : q),
                    back: () => document.getElementById("book").close(),
                  });
                }),
              ]),
          ...(was ? [gone] : []),
        ),
      ),
    ];
  };
  const filed = q => q.name.replace(/[^\w]+/g, "-").toLowerCase() || "somebody",
    send = q => SHARE.file(filed(q), pack(q), q.name || "Somebody");
  const save = q => {
    const a = H.el("a", "");
    a.href = URL.createObjectURL(new Blob([pack(q)], { type: "application/json" }));
    a.download = filed(q) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  };
  // whoever is in `at` is worked on: in the studio if they are of parts, else on the page
  let found = () => {}; // (takes the tiles for missing parts out of the studio again)
  const begin = () => {
    const { q, was } = at,
      came = { ...q };
    const drawn = !q.look && !!(q.model && q.model.drawn);
    if (!q.look && !drawn) return H.show("folk");
    at = null;
    H.shut();
    found();
    found = drawn ? () => {} : PIECES.miss(q.look);
    const out = {
      done: (o, me) => {
        found();
        const id = settle(worn(came, o), was);
        if (id && me) H.be(id);
      },
      left: () => {
        found();
        H.show("folk");
      },
      about: o => particulars(o, was),
    };
    if (drawn ? EASEL.open(H, q, was, out) : STUDIO.open(q, was, out)) return;
    // (a pack's part that doesn't go with the rest of them: the plain page has them, so they can still be changed or go)
    found();
    at = { kind: "folk", q: { ...came, look: undefined }, was, look: came.look };
    H.show("folk");
  };
  const folkForm = p => {
    const { el } = H,
      q = at.q,
      came = q.model,
      img = H.pic(""),
      cols = el("div", "swatches");
    let due = 0;
    // (rough: while a slider moves)
    const draw = rough => {
        due = 0;
        // (the picture was on its way when they moved in, or the page went)
        if (!at || at.q !== q) return;
        const d = draft(q),
          // (a moment when they aren't blinking)
          now = [0, 40, 80, 120, 160].find(
            t => !A.monPose(d.name, { ph: 0, amp: 0, run: 0, t, id: 0, yaw: 0, fine: 1 }).shut,
          );
        img.src = H.portrait(d, 192, turn, now);
      },
      later = () => {
        if (!due) due = setTimeout(() => draw(), 40);
      },
      colours = () =>
        cols.replaceChildren(
          ...paintsOf(shapeOf(q)).map(c =>
            swatch(c.name, q.pal[c.key] || c.was, v => {
              q.pal[c.key] = v;
              later();
            }),
          ),
        );
    img.alt = "How they look";
    const shape = () => {
        colours();
        later();
      },
      high = el("input", "");
    high.type = "range";
    high.min = 8;
    high.max = 26;
    high.value = q.tall;
    high.id = "made-tall";
    high.oninput = () => (q.tall = +high.value);
    const hl = el("label", "", "How tall");
    hl.htmlFor = high.id;
    const says = el("textarea", "");
    says.id = "made-says";
    says.rows = 3;
    says.value = q.says.join("\n");
    says.placeholder = "One line each, up to " + MOST.says;
    says.oninput = () => (q.says = says.value.split("\n"));
    const sl = el("label", "", "Things they say");
    sl.htmlFor = says.id;
    // (whoever is of parts, and is here because the studio couldn't open, keeps what they chose)
    const whole = () => ({ ...q, look: same(q.model, came) ? at.look : undefined });
    const files = [
      act("Load a shape", () => {
        at = { kind: "load", back: at };
        H.show("folk");
      }),
      act("Save as a file", () => save(whole())),
      act("Share", () => send(whole())),
    ];
    const about = () => [
      el(
        "div",
        "set",
        ...field("Name", q.name, 16, v => (q.name = v), "Somebody"),
        hl,
        high,
        ...pickOne(
          "Temper",
          Object.keys(W.likes).map(k => [k, H.cap(k)]),
          q.quirk,
          v => (q.quirk = v),
        ),
        ...pickOne(
          "Lives on",
          I.L.map(i => [i.id, i.name]),
          I.L.some(i => i.id === q.isle) ? q.isle : I.L[0].id,
          v => (q.isle = v),
        ),
      ),
      sl,
      says,
    ];
    const turner = act("Turn", () => {
      turn += Math.PI / 4;
      draw();
    });
    colours();
    draw();
    const done = act(
      at.was ? "Keep the changes" : "Move them in",
      () => {
        const was = at.was;
        const c = whole();
        at = null;
        settle(c, was);
      },
      "go",
    );
    p.append(
      el(
        "div",
        "maker",
        el(
          "div",
          "look",
          img,
          el(
            "div",
            "row",
            turner,
            ...(q.model
              ? []
              : [
                  act("Surprise me", () => {
                    Object.assign(q, surprise());
                    H.show("folk");
                  }),
                ]),
          ),
        ),
        el("div", "", ...about()),
      ),
      ...(q.model
        ? []
        : [
            faces("Head", heads().filter(offered), q.head, n => {
              q.head = n;
              shape();
            }),
            faces("Body", bodies().filter(offered), q.body, n => {
              q.body = n;
              shape();
            }),
          ]),
      el("p", "ask", "Colours"),
      cols,
    );
    if (q.model)
      p.append(
        el("p", "dim", "A shape of its own. Friends whose game is older see " + H.cap(titled(q.body)) + " instead."),
      );
    const row = el(
      "div",
      "row last",
      done,
      act("Never mind", () => ((at = null), H.show("folk"))),
      ...files,
    );
    if (at.was) {
      const id = at.was;
      row.append(
        sure("Say goodbye", () => {
          at = null;
          kept().folk = kept().folk.filter(o => o.id !== id);
          H.goodbye(id);
          unlive(id);
          H.keep();
          H.show("folk");
        }),
      );
    }
    p.append(row);
  };

  const islePage = p => {
    const { el } = H;
    if (off(p)) return;
    if (H.busy()) {
      p.append(el("p", "", "Go ashore first. New land and a boat under way don't mix."));
      return;
    }
    if (at && at.kind === "isle") return isleForm(p);
    if (at && at.kind === "ours") return oursForm(p);
    const L = kept().isles,
      home = H.homeIsle();
    p.append(
      el(
        "p",
        "dim",
        L.length ? "Yours, out there with the rest." : "Raise an island of your own, wherever there's open water.",
      ),
      ...L.map(q => {
        const row = el("div", "row");
        row.append(
          act("Go there", () => H.go(q.id)),
          act("Change", () => {
            at = { kind: "isle", q: structuredClone(q), was: q.id };
            H.show("lands");
          }),
          act("Neighbours", () => H.show("neighbour", q.id)),
          ...undoing(q.id),
          ...(home.id === q.id
            ? [el("span", "dim", "Home")]
            : [act("Make it home", () => (H.settleAt(q.id), H.show("lands")))]),
        );
        return el("div", "pair", el("b", "", q.name), row);
      }),
      ...(home.made
        ? [
            el(
              "div",
              "row",
              el("p", "dim", "The game opens on " + home.name + ", and friends who come over land there."),
              act("Make " + I.L[0].name + " home again", () => (H.settleAt(null), H.show("lands"))),
            ),
          ]
        : []),
    );
    const go = act("New island", () => newIsle(), "go");
    go.disabled = L.length >= MOST.isles;
    p.append(el("div", "row", go));
    if (go.disabled) p.append(el("p", "dim", "You can have " + MOST.isles + " of your own."));
    // those that come with the game
    p.append(
      el("h3", "", "The islands that were here first"),
      el(
        "p",
        "dim",
        "Shape their hills and water, lay paths, plant something or clear it away. Friends who come over see them as you have them.",
      ),
      ...I.L.slice(0, base)
        .filter(i => I.map(i.id))
        .map(i => {
          const row = el(
            "div",
            "row",
            act("Change", () => {
              at = { kind: "ours", q: ourOwn(i) };
              H.show("lands");
            }),
          );
          row.append(...undoing(i.id));
          if (kept().ours[i.id]) row.append(sure("Put it back as it was", () => alter(i, null)));
          return el("div", "pair", el("b", "", i.name), row);
        }),
    );
    DECORATOR.list(p);
    FLEET.page(p);
    CONSTELLATION.page(p);
  };
  // one of ours, for the page that shapes land: its changes are the map there (changes.js)
  const ourOwn = i => {
    // (what is there and isn't on its map: what I have put out, and whatever belongs to a house or a game)
    const t = CHANGES.grown(i.id, kept().ours[i.id]),
      solid = [
        ...A.st.props.map(o => [o.x, o.z, o.r]),
        ...A.st.land.stands.filter(([x, z, r]) => r > 0.6 && !t(x - i.x, z - i.z)),
      ].filter(([x, z]) => Math.hypot(x - i.x, z - i.z) < i.r * 1.2);
    return {
      id: i.id,
      ours: true,
      name: i.name,
      r: i.r,
      p: i.p,
      dock: i.dock,
      sand: "#" + i.sand.toString(16).padStart(6, "0"),
      land: "#" + i.land.toString(16).padStart(6, "0"),
      grow: {},
      map: kept().ours[i.id] || {},
      kit: CHANGES.kit(i.id, (x, z, w) => !solid.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + w)),
    };
  };
  // laid down on it, and then I am there. null: as it was
  const alter = (i, map) => {
    at = null;
    H.move(i, i, () => {
      const c = CHANGES.clean(i.id, map);
      forget(i.id);
      if (c) kept().ours[i.id] = c;
      else delete kept().ours[i.id];
      CHANGES.lay(kept().ours);
    });
  };
  // ---- an agent changes the land (groundwork.js). Before the first of its changes on an island what was there is put by, in S.made.hands: {island: {by, was: its map}}, and stays until whoever plays takes it back or changes that island themselves
  const forget = id => {
      if (kept().hands) delete kept().hands[id];
    },
    tidy = q => {
      const out = {};
      if (q && typeof q === "object")
        for (const i of [...I.L.slice(0, base), ...kept().isles]) {
          const h = Object.hasOwn(q, i.id) && q[i.id];
          if (!h || typeof h !== "object") continue;
          const own = kept().isles.includes(i),
            was = own ? MAPS.clean(h.was) : CHANGES.clean(i.id, h.was);
          if (was || !own) out[i.id] = { by: text(h.by, 20) || "An agent", was: was || null };
        }
      return out;
    },
    // an island for it to draw on: {q, was: what it is like now, in letters}, or {why} it can't
    plot = i => {
      const own = kept().isles.find(o => o.id === i.id);
      if (own)
        return own.map
          ? // (its land only: an island may move aside for another meanwhile, and the plan holds)
            { q: structuredClone(own), was: JSON.stringify([own.map, own.r, own.p, own.grow]) }
          : own.r > MAPPED
            ? { why: i.name + " is too wide to be shaped tile by tile." }
            : {
                why:
                  "Nobody has shaped the land of " +
                  i.name +
                  " yet. Whoever plays does that first: Create, Islands, Change, Shape the land.",
              };
      if (I.L.indexOf(i) >= base || !I.map(i.id)) return { why: i.name + " isn't for you to change." };
      return { q: ourOwn(i), was: JSON.stringify(kept().ours[i.id] || null) };
    },
    // (may: is it still allowed to, once the curtain is down?)
    build = (i, q, was, who, may) => {
      const now = plot(i),
        own = kept().isles.findIndex(o => o.id === i.id),
        no = text => Promise.resolve({ ok: false, text });
      if (now.why) return no(now.why);
      if (now.was !== was) return no("The island has been changed since you began. Look again, and draw anew.");
      if (at && at.q && at.q.id === i.id)
        return no("Whoever plays is about to change that island. Your plan keeps: ask them.");
      if (!H.idle()) return no("Whoever plays is in the middle of something. Your plan keeps: try again in a while.");
      const c = own < 0 ? CHANGES.clean(i.id, q.map) : cleanIsle({ ...kept().isles[own], map: q.map });
      if (own >= 0 && !(c && c.map)) return no("That can't be built.");
      return new Promise(ok => {
        const late = setTimeout(() => ok({ ok: false, text: "The land wasn't made. Try again in a while." }), 4000);
        const old = own < 0 ? i : kept().isles[own];
        H.move(
          old,
          own < 0 ? i : c,
          () => {
            const L = kept().hands || (kept().hands = {});
            if (!Object.hasOwn(L, i.id)) L[i.id] = { by: who, was: own < 0 ? kept().ours[i.id] || null : old.map };
            else if (L[i.id].by !== who) L[i.id].by = "agents";
            if (own < 0) {
              if (c) kept().ours[i.id] = c;
              else delete kept().ours[i.id];
              CHANGES.lay(kept().ours);
            } else {
              kept().isles[own] = c;
              sea(lie());
            }
            clearTimeout(late);
            H.told(who + " has changed " + i.name + ". You can take it back in Create, Islands.");
            ok({ ok: true });
          },
          // (somebody may have sat down, changed it, or said no meanwhile)
          () => {
            const good = may() && H.idle() && plot(i).was === was;
            if (!good) {
              clearTimeout(late);
              ok({
                ok: false,
                text: "Something came in between, and nothing was built. Look again, and try once more.",
              });
            }
            return good;
          },
        );
      });
    },
    // and back
    undo = id => {
      const h = kept().hands[id],
        k = kept().isles.findIndex(o => o.id === id);
      if (k < 0)
        return alter(
          I.L.find(i => i.id === id),
          h.was,
        );
      const old = kept().isles[k],
        c = cleanIsle({ ...old, map: h.was });
      forget(id);
      if (!c) return;
      H.move(old, c, () => {
        kept().isles[k] = c;
        sea(lie());
      });
    },
    undoing = id => {
      const h = kept().hands && Object.hasOwn(kept().hands, id) && kept().hands[id];
      return h ? [sure("Take back what " + h.by + " did", () => undo(id))] : [];
    };
  const oursForm = p => {
    const { q } = at,
      i = I.L.find(i => i.id === q.id);
    MAPPER.page(p, {
      H,
      q,
      out: I.out,
      names: GROWS,
      raise: () => i,
      ends: [
        act("Change it", () => alter(i, q.map), "go"),
        act("Back", () => {
          at = null;
          H.show("lands");
        }),
      ],
    });
  };
  const newIsle = (name = "") => {
    const q = { id: fresh("i"), name, r: 46, p: Math.random() * 6.28, look: "meadow", ...plain("meadow") };
    // (the first number that is free, and where I am if there is none)
    if (!number(q)) place(q, H.me());
    at = { kind: "isle", q, was: null };
    H.show("lands");
  };
  const plain = k => ({
      hill: LOOKS[k].hill,
      sand: LOOKS[k].sand,
      land: LOOKS[k].land,
      grow: Object.assign({}, LOOKS[k].grow),
    }),
    others = q => I.L.filter(i => i.id !== q.id);
  // the others as they will lie when this one lies where it is to: aside, if it is wide and has a number
  const about = q => {
    let L = others(q);
    if (q.n) L = CHART.would(q.n, q.r, L, FLEET.taken()).others;
    else {
      const at = laidOut(
        L.map(i => i.made || {}),
        FLEET.taken(),
      );
      L = L.map(i => (CHART.numberOf(i) ? Object.assign({}, i, at.get(CHART.numberOf(i))) : i));
    }
    // (one in open water drifts out of the way of those with numbers, as it will: `settled`)
    const loose = mine()
        .map(o => L.find(i => i.made === o))
        .filter(i => i && !CHART.numberOf(i)),
      there = L.filter(i => !loose.includes(i));
    if (q.n) there.push(raised(q));
    for (const i of loose) {
      const { x, z } = berthOf(i.made) || i,
        to = I.room(x, z, i.r, there) ? [x, z] : I.free(i.r, x, z, there)[0];
      const o = Object.assign({}, i, to && { x: to[0], z: to[1] });
      there.push(o);
      L[L.indexOf(i)] = o;
    }
    return L;
  };
  // the nearest open water to a place, for an island of that size; false: there is none
  const place = (q, to) => {
    const L = about({ id: q.id }),
      s = I.room(to.x, to.z, q.r, L) ? [Math.round(to.x), Math.round(to.z)] : I.free(q.r, to.x, to.z, L)[0];
    if (!s) return false;
    [q.x, q.z] = s;
    delete q.n;
    q.dock = I.berth(q, L);
    return true;
  };
  // the numbers on the chart that are free for it, and one of them: that one, or the first. False: there is none
  const numbers = q => CHART.open(q.r, others(q), FLEET.taken()),
    number = (q, n = numbers(q)[0]) => {
      if (!n) return false;
      const { x, z, others: L } = CHART.would(n, q.r, others(q), FLEET.taken());
      Object.assign(q, { x, z, n });
      q.dock = I.berth(q, L);
      return true;
    },
    // it is another size: it stays on its number, or where it is in open water. Failing that it takes a number, for there the others make room, if it had one or is that wide; or the nearest open water. False: there is no place for it
    fit = q => {
      if (q.x === undefined) return number(q) || place(q, H.me());
      const L = numbers(q);
      if (q.n || (q.r > CHART.HOLDS && !I.room(q.x, q.z, q.r, about(q))))
        return number(q, L.includes(q.n) ? q.n : L[0]) || place(q, q);
      return place(q, q) || number(q, L[0]);
    };
  const isleForm = p => {
    const { el } = H,
      q = at.q,
      map = el("div", "sea"),
      note = el("p", "dim"),
      done = act(
        at.was ? "Change it" : "Raise it",
        () => {
          const c = cleanIsle(q);
          if (!c || !I.room(c.x, c.z, c.r, about(c), c.n ? Infinity : undefined)) return;
          const was = at.was;
          at = null;
          const L = kept().isles,
            k = L.findIndex(o => o.id === was),
            old = L[k];
          if (was) forget(was);
          if (k >= 0) L[k] = c;
          else L.push(c);
          H.move(old, c, () => sea(lie()));
        },
        "go",
      );
    // (another: the land out of pieces of others)
    if (at.plot) {
      PLOT.page(p, {
        H,
        q,
        out: I.out,
        others: [
          ...kept()
            .isles.filter(o => o.map && o.id !== q.id)
            .map(o => ({ name: o.name, map: o.map })),
          ...FLEET.maps(),
        ],
        use: map => {
          q.map = map;
          at.plot = false;
          H.show("lands");
        },
        back: () => {
          at.plot = false;
          H.show("lands");
        },
      });
      return;
    }
    // (a page of its own, with the same end)
    if (at.map && q.x !== undefined) {
      done.disabled = !cleanIsle(q);
      MAPPER.page(p, {
        H,
        q,
        out: I.out,
        names: GROWS,
        raise: raised,
        ends: [
          done,
          act("Back", () => {
            at.map = false;
            H.show("lands");
          }),
        ],
      });
      return;
    }
    // (where the free numbers lie on the picture as it is)
    let spot = null;
    const draw = () => {
      const c = q.x === undefined ? null : cleanIsle(q),
        ok = !!c,
        free = numbers(q);
      spot = CHART.lay([
        ...others(q)
          .map(i => ({ n: CHART.numberOf(i), r: i.r }))
          .filter(i => i.n),
        ...[...FLEET.taken()].map(([n, r]) => ({ n, r })),
        ...(c && c.n ? [{ n: c.n, r: c.r }] : []),
        ...free.map(n => ({ n, r: 0 })),
      ]);
      map.replaceChildren(
        // (the numbers have to be read: what lies past the last of them isn't on this picture, nor told of before anybody has been there)
        H.chart(
          about(c || { id: q.id })
            .filter(i => !i.old)
            .concat(c ? [raised(c)] : []),
          c && c.id,
          go,
          free,
          n => spot.get(n),
        ),
      );
      note.textContent = ok
        ? q.n
          ? "Place " +
            q.n +
            " on the chart. Tap another number to move it there, or any open water." +
            (c.r > CHART.HOLDS ? " It is so wide that the others move aside for it, each along its own way out." : "")
          : "Tap a number to give it that place on the chart, or any open water."
        : "There's no room left for one that size. Try a smaller one.";
      done.disabled = !ok;
    };
    const go = to => {
      const n = CHART.near(to.x, to.z, numbers(q), n => spot.get(n));
      if (n) number(q, n);
      else place(q, to);
      draw();
    };
    if (q.x === undefined) place(q, H.me());
    draw();
    p.append(
      el(
        "div",
        "maker",
        el(
          "div",
          "look",
          map,
          note,
          el(
            "div",
            "row",
            act("Another place", () => {
              // (the next number, round and round; and any open water when they are all gone)
              const L = numbers(q).filter(n => n !== q.n),
                s = L.length ? null : I.free(q.r, 0, 0, about({ id: q.id }));
              if (L.length) number(q, L.find(n => n > (q.n || 0)) || L[0]);
              else if (s.length) place(q, (([x, z]) => ({ x, z }))(s[(Math.random() * s.length) | 0]));
              draw();
            }),
            act("Another shape", () => {
              q.p = Math.random() * 6.28;
              draw();
            }),
          ),
        ),
        el(
          "div",
          "",
          el(
            "div",
            "set",
            ...field("Name", q.name, 20, v => ((q.name = v), draw()), "An island"),
            ...pickOne(
              "Kind",
              Object.keys(LOOKS).map(k => [k, LOOKS[k].name]),
              q.look,
              v => {
                Object.assign(q, { look: v }, plain(v));
                H.show("lands");
              },
            ),
            ...pickOne("Size", q.map ? SIZES.filter(s => s[0] <= MAPPED) : SIZES, q.r, v => {
              const wide = q.r > MAPPED;
              q.r = +v;
              if (!fit(q)) delete q.x;
              // (what is there for one with a map isn't for one that is too wide for it, below)
              if (wide !== q.r > MAPPED) H.show("lands");
              else draw();
            }),
            ...(q.map ? [] : pickOne("Ground", Object.entries(HILLS), q.hill, v => (q.hill = v))),
          ),
          el(
            "div",
            "swatches",
            swatch("Beach", q.sand, v => ((q.sand = v), draw())),
            swatch("Inland", q.land, v => ((q.land = v), draw())),
          ),
          el(
            "div",
            "row",
            ...(q.r > MAPPED
              ? []
              : [
                  act("Shape the land", () => {
                    at.map = true;
                    H.show("lands");
                  }),
                  act("The plotting table", () => {
                    at.plot = true;
                    H.show("lands");
                  }),
                ]),
            ...(q.map
              ? [
                  sure("Back to a plain one", () => {
                    delete q.map;
                    H.show("lands");
                  }),
                ]
              : []),
          ),
          el(
            "p",
            "dim",
            q.map
              ? "You have shaped this one yourself, cell by cell. That goes as far as Huge."
              : q.r > MAPPED
                ? "One as wide as this grows by itself. Up to Huge you can paint the rivers, cliffs and woods of an island yourself."
                : "Paint rivers, cliffs, steps, bridges and woods where you want them, or put the land together out of pieces of other islands on the plotting table.",
          ),
        ),
      ),
      ...(q.map ? [] : [el("p", "ask", "What grows there")]),
      el(
        "div",
        "set grows",
        ...(q.map ? ["cabin"] : Object.keys(GROWS)).map(k =>
          el(
            "div",
            "pick",
            ...pickOne(
              GROWS[k],
              k === "cabin"
                ? [
                    ["0", "None"],
                    ["1", "A cabin"],
                    ["2", "A cottage"],
                    ["3", "A hut"],
                  ]
                : [
                    ["0", "None"],
                    ["1", "Some"],
                    ["2", "Lots"],
                  ],
              String(q.grow[k] || 0),
              v => (q.grow[k] = +v),
            ),
          ),
        ),
      ),
    );
    const row = el(
      "div",
      "row last",
      done,
      act("Never mind", () => ((at = null), H.show("lands"))),
    );
    if (at.was) {
      const id = at.was;
      row.append(
        sure("Let it sink", () => {
          at = null;
          const old = kept().isles.find(o => o.id === id);
          forget(id);
          if (kept().rooms) delete kept().rooms[id];
          kept().isles = kept().isles.filter(o => o.id !== id);
          H.move(old, null, () => sea(lie()));
        }),
      );
    }
    p.append(row);
  };

  return {
    state,
    stage,
    load,
    visit,
    home,
    again,
    room,
    numberFor,
    renumber,
    coming,
    // (what is given back goes on to the others who are over)
    meet: q => bare(meet(q)),
    folkPage,
    islePage,
    cleanFolk,
    cleanIsle,
    bodies,
    heads,
    paints,
    draft,
    light,
    bring,
    take,
    // whoever or whatever is being made and isn't kept yet: `take` would put somebody else in their place
    get unfinished() {
      if (STUDIO.on) return text(STUDIO.state.q.name, 16) || "Somebody";
      const o = at && at.kind === "load" ? at.back : at;
      return o ? text(o.q.name, 16) || "Somebody" : "";
    },
    pack,
    // an agent's: whoever of mine has that name is changed, else somebody new moves in
    settle: q => settle(q, ([...folk.values()].find(o => o.name === text(q.name, 16)) || {}).id || null),
    LOOKS,
    WIDEST,
    MAPPED,
    GROWS,
    MOST,
    guise,
    wear,
    shed,
    modelOf: look => SHAPES.check(FORMS.build(look)).model,
    reside,
    knows: id => typeof id === "string" && (folk.has(id) || strange.has(id)),
    called: id => (who(id) || {}).name,
    says: id => (who(id) || { says: spoken.get(id) || [] }).says,
    // for whoever builds without the page
    plot,
    build,
    roomOf,
    myRoom,
    mayFurnish,
    furnish,
    // what goes to a friend: mine as they are kept
    ours: () => ({
      ours: kept().ours,
      rooms: kept().rooms || {},
      isles: now(),
      folk: [...folk.values()].map(bare),
      home: H.homeIsle().made ? H.homeIsle().id : "",
    }),
    // straight to the form, for the first evening: an island, or somebody to live on one
    newIsle,
    newFolk: isle => {
      if (kept().folk.length >= MOST.folk) return H.show("folk");
      at = { kind: "folk", q: { ...nobody(), isle, ...built(FORMS.start("figure")) }, was: null };
      begin();
    },
    of: id => bare(who(id)),
  };
})();
