// What players make: characters and islands, put together in the game and there at once, with nothing to build. A made thing is data and never code: a few names out of our own lists, numbers within a range, colours and short text. So it can be kept with the rest, sent to a friend and taken from one. Author: Cog.
//   a character  {id: "c_…", name, body, head: whose they are, tall, pal: {"b3": "#rrggbb"} (b: a colour of the body's model, h: of the head's), quirk, isle: where they live, says: [lines], model: a shape of its own (shape.js), if it has one, look: what that was put together from (forms.js), if it was}
//   an island    {id: "i_…", name, n: its number on the chart (chart.js), if it has one, x, z: where it lies, which follows from the number, r, p: how its shore runs, dock, look: one of LOOKS, hill: one of HILLS, sand, land: "#rrggbb", grow: {one of GROWS: 0 to 2}, map: its ground cell by cell, if somebody has shaped it (map.js)}
// A character's model is worked out here from two of ours: the body of one, and the head of another set on its neck, unless it has a model of its own; it keeps a body and a head even so, for those whose game is older and can't make the model. land.js raises the islands.
const MADE = (() => {
  let A = null,
    H = null,
    W = null,
    I = null,
    base = 0, // (how many islands are ours)
    lent = { isles: [], folk: new Set() }; // (what has come with packs: packs.js. It is there like mine, but not mine to change, and not in the save)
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
      cabin: "A house", // (1 a cabin, 2 a cottage, to be gone into: indoors.js)
    },
    SIZES = [
      [36, "Small"],
      [46, "Middling"],
      [56, "Large"],
    ];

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
      ...(own && own.model ? { model: own.model, ...(q.look ? { look: FORMS.clean(q.look) } : null) } : null),
    };
  };
  const cleanIsle = q => {
    if (!q || typeof q !== "object" || !/^i_[a-z0-9]{4,12}$/.test(q.id) || !has(LOOKS, q.look)) return null;
    const n = CHART.good(q.n) ? q.n : 0,
      { x, z } = n ? CHART.at(n) : { x: num(q.x, -I.edge, I.edge, null), z: num(q.z, -I.edge, I.edge, null) },
      K = LOOKS[q.look],
      grow = {};
    if (x === null || z === null) return null;
    for (const k in GROWS) if (q.grow && has(q.grow, k) && [1, 2].includes(q.grow[k])) grow[k] = q.grow[k];
    const map = MAPS.clean(q.map);
    return {
      id: q.id,
      name: text(q.name, 20) || "An island",
      ...(n ? { n } : null),
      x: Math.round(x),
      z: Math.round(z),
      r: num(q.r, 30, 60, 46),
      p: num(q.p, 0, 7, 1),
      dock: num(q.dock, -7, 7, 0),
      look: q.look,
      hill: has(HILLS, q.hill) ? q.hill : K.hill,
      sand: ink(q.sand, K.sand),
      land: ink(q.land, K.land),
      grow,
      ...(map ? { map } : null),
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
  // the four tones of a colour: light, itself, and two that go toward the blue of a shade
  const tones = c => {
    const a = rgb(c),
      to = (b, k) => a.map((v, i) => v + (b[i] - v) * k),
      lit = to([255, 252, 240], 0.28),
      dim = to([44, 28, 84], 0.3).map(v => v * 0.92),
      deep = to([34, 20, 66], 0.58).map(v => v * 0.86);
    return [lit, a, dim, deep].map(hex);
  };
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
    return { G, D: Object.assign({}, G.D, { pal, mats, tall: q.tall }) };
  };
  // from now on there is somebody of that name, for the engine and for everything here
  const know = q => {
    if (Object.hasOwn(HD_MONS, q.id)) return;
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
  // a friend's character: known by its name and drawn, but nobody who lives here or whom I could be
  // (making a model takes a moment, so nobody can have me make them without end: who is known is not made again, and there is a most)
  const meet = q => {
    if (!q || typeof q !== "object") return null;
    const had = who(q.id);
    if (had) return had;
    if (strange.size >= MOST.strange) return null;
    // (their model comes in a message of its own: whoever is known is never changed, so they are waited for)
    if (q.m === 1 && !q.model) return null;
    const c = cleanFolk(q.model && ++tries > MOST.tries ? Object.assign({}, q, { model: null }) : q);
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
  const who = id => folk.get(id) || strange.get(id) || null;
  // the islands there are now: ours, and these
  const raised = q => I.raise(q, LOOKS[q.look]);
  const sea = L => {
    const was = new Map(I.L.slice(base).map(i => [i.id, i]));
    I.L.length = base;
    // (the same object for the same island: whoever lives there holds on to it)
    for (const q of L) I.L.push(Object.assign(was.get(q.id) || {}, raised(q)));
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const now = () => I.L.slice(base).map(i => i.made);
  const kept = () => H.S.made || (H.S.made = { isles: [], folk: [] }),
    mine = () => [...kept().isles, ...lent.isles, ...FLEET.out()];
  // where all of mine lie: one that is in the way of another drifts off, whoever comes last
  const lie = () => {
    const L = [];
    for (const i of mine()) {
      const others = [...I.L.slice(0, base), ...L.map(raised)];
      if (!I.room(i.x, i.z, i.r, others)) {
        const n = i.n && CHART.open(i.r, others, FLEET.taken())[0],
          at = n && CHART.at(n),
          to = at ? [at.x, at.z] : I.free(i.r, i.x, i.z, others)[0];
        if (!to) continue;
        // (what stands where a pack would have its island is on one of ours, and stays there)
        const own = kept().isles.includes(i);
        for (const p of (own && H.S.put) || [])
          if (Math.hypot(p[1] - i.x, p[2] - i.z) < i.r) {
            p[1] += to[0] - i.x;
            p[2] += to[1] - i.z;
          }
        // (and I, if that is where I was: off the landing stage, for that may lie on another side now)
        const m = own && H.S.at,
          d = m ? Math.hypot(m[0] - i.x, m[1] - i.z) : 1e9;
        if (d < i.r + 30) {
          const k = Math.min(1, (i.r * 0.7) / d);
          H.S.at = [to[0] + (m[0] - i.x) * k, to[1] + (m[1] - i.z) * k];
        }
        [i.x, i.z] = to;
        // (its number is somebody else's place: another, if it had one and there is one)
        delete i.n;
        if (n) i.n = n;
        i.dock = I.berth(i, others);
      }
      L.push(i);
    }
    return L;
  };
  // at the start: what the save has. An island that lies in the way of a new one of ours drifts to the nearest open water
  const load = h => {
    H = h;
    A = h.api;
    W = h.words;
    I = h.isles;
    base = I.L.length;
    const q = H.S.made || {};
    H.S.made = { isles: list(q.isles, cleanIsle, MOST.isles), folk: list(q.folk, cleanFolk, MOST.folk) };
    // (packs come before the save is looked through, so that who lives with one of theirs is known)
    const more = PACKS.load(h);
    [...H.S.made.folk, ...more.folk].forEach(live);
    lent.isles = more.isles;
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
  const theirs = m => {
    const away = [];
    (Array.isArray(m.folk) ? m.folk.slice(0, MOST.folk + PACKS.MOST.characters) : []).forEach(meet);
    for (const i of list(m.isles, cleanIsle, MOST.isles + PACKS.MOST.islands + FLEET.MOST.laid))
      if (I.room(i.x, i.z, i.r, [...I.L.slice(0, base), ...away.map(raised)])) away.push(i);
    if (same(now(), away)) return;
    sea(away);
    H.again();
  };
  // here: I was at home all the time. It is my own sea that lies here, and an island a friend has brought waits for its moment (fleet.js)
  const home = here => {
    strange.clear();
    tries = 0;
    if (here || same(now(), mine())) return;
    sea(lie());
    H.again();
  };
  // a friend's island came, went or changed
  const again = () => {
    sea(lie());
    H.again();
  };
  // is there room for that island where the other lies now? And the first number that would do for it, at home: also while I am over at a friend's
  const athome = q => [...I.L.slice(0, base), ...mine().map(raised)].filter(i => i.id !== q.id),
    room = (q, old) => I.room(old.x, old.z, q.r, athome(q)),
    // (best: the one it would like)
    numberFor = (q, best) => {
      const L = CHART.open(q.r, athome(q), FLEET.taken());
      return L.includes(best) ? best : L[0] || 0;
    };
  // the numbers of a fleet: mine and those of friends go where they say, with what stands on them, and whoever is in the way goes on to one that is free. The save alone: it is for a visitor, whose sea is laid out on coming home
  const renumber = want => {
    const own = kept().isles,
      all = [...own, ...FLEET.isles()],
      on = p => own.find(i => Math.hypot(p[0] - i.x, p[1] - i.z) < i.r + 24),
      used = new Set(want.values()),
      // (whose each thing is, before anything moves)
      put = H.S.put.map(p => [p, on([p[1], p[2]])]).filter(q => q[1]),
      me = H.S.at && on(H.S.at),
      was = new Map(all.map(i => [i, [i.x, i.z]])),
      to = (i, n) => {
        used.add(n);
        Object.assign(i, CHART.at(n), { n });
      },
      late = [];
    for (const i of all) {
      if (want.has(i.id)) to(i, want.get(i.id));
      else if (i.n && used.has(i.n)) late.push(i);
      else if (i.n) used.add(i.n);
    }
    for (const i of late) {
      const n = CHART.open(i.r, I.L.slice(0, base), used)[0];
      if (n) to(i, n);
    }
    const by = i => [i.x - was.get(i)[0], i.z - was.get(i)[1]];
    for (const [p, i] of put) {
      p[1] += by(i)[0];
      p[2] += by(i)[1];
    }
    if (me) H.S.at = [H.S.at[0] + by(me)[0], H.S.at[1] + by(me)[1]];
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
  // ---- a model of somebody's own comes in as text: the model by itself, or a character as it was saved, {isles: "character/1", name, tall, quirk, says, pal, model}. {q: a character} or {problems: [in words]}
  const KIND = "character/1";
  const bring = (raw, q = nobody()) => {
    let o = raw;
    if (typeof raw === "string")
      try {
        o = JSON.parse(raw);
      } catch (e) {
        return { problems: ["That is no JSON: " + e.message] };
      }
    const all = !!o && typeof o === "object" && Object.hasOwn(o, "isles");
    if (all && o.isles !== KIND) return { problems: ["That was saved by a newer version of the game."] };
    if (all && !o.model) {
      const c = cleanFolk(Object.assign({}, q, o, { id: fresh("c"), isle: q.isle }));
      return c ? { q: Object.assign({}, c, { id: q.id }) } : { problems: ["There is no character in that file."] };
    }
    const r = SHAPES.check(all ? o.model : o);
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
    const { name, tall, quirk, says, pal, body, head, model, look } = cleanFolk(
      Object.assign({}, q, { id: fresh("c") }),
    );
    return JSON.stringify({ isles: KIND, name, tall, quirk, says, pal, body, head, model, look }, null, 1);
  };
  // they move in, or are changed: whoever is changed is somebody new to the engine, so what they had goes over to the new one. Their id, or null
  const settle = (q, was) => {
    const c = cleanFolk(Object.assign({}, q, { id: fresh("c") })),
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
              H.show("folk");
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
        H.show("folk");
      },
      go = act("Build one", () => fresh1(built(FORMS.start("figure"))), "go"),
      two = act("Mix two of ours", () => fresh1());
    const load = act("Load one", () => {
      at = { kind: "load", back: null };
      H.show("folk");
    });
    go.disabled = two.disabled = load.disabled = L.length >= MOST.folk;
    p.append(el("div", "row", go, two, load));
    if (go.disabled) p.append(el("p", "dim", MOST.folk + " is as many as fit. Say goodbye to one to make another."));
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
      H.show("folk");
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
    const guide = act("Copy the guide", async () => {
      try {
        await navigator.clipboard.writeText(SHAPES.GUIDE);
        guide.textContent = "Copied";
      } catch (e) {
        t.value = SHAPES.GUIDE;
        t.select();
        guide.textContent = "It's in the box: copy it";
      }
    });
    p.append(
      el(
        "p",
        "",
        "A character can have a shape all its own: a small file that says what it is made of. Load one here.",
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
  // what was changed goes into the model. Should one ever come out that the game won't have, they stay as they were: nobody is lost to a slider
  const remake = q => {
    if (!q.look || !at.good) return;
    const n = built(q.look);
    Object.assign(q, SHAPES.check(n.model).problems ? built(at.good) : n);
    at.good = null;
  };
  // the pages of the builder: the parts and the sizes on each
  const BENCH = {
    Body: [[], ["heads", "legs", "arms", "shoulders", "chest", "waist", "hips", "limbs", "neck", "hands", "feet"]],
    Face: [
      ["face", "eyes", "mouth", "marks"],
      ["wide", "eyes", "apart", "low"],
    ],
    Hair: [["fringe", "back", "braid"], ["hair"]],
    Clothes: [["top", "jacket", "legs", "shoes"], []],
    Extras: [["ears", "horns", "tail", "extra"], []],
    Colours: [[], []],
    About: [[], []],
  };
  const slide = (label, v, a, b, step, f, hint) => {
    const { el } = H,
      i = el("input", ""),
      l = el("label", "", label);
    if (hint) l.append(el("span", "dim", hint));
    i.type = "range";
    i.min = a;
    i.max = b;
    i.step = step;
    i.value = v;
    i.id = "made-size-" + label.replace(/\W+/g, "-");
    l.htmlFor = i.id;
    i.oninput = () => f(+i.value);
    return [l, i];
  };
  // a few words to choose one from
  const words = (label, L, v, f) => {
    const { el } = H,
      g = el("div", "seg parts");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", label);
    for (const [k, t] of L) {
      const b = act(t, () => {
        for (const o of g.children) o.setAttribute("aria-pressed", o === b);
        f(k);
      });
      b.setAttribute("aria-pressed", k === v);
      g.append(b);
    }
    return g;
  };
  // the builder: on one side how they look, on the other one page of what there is to set. q: who is made, look: what goes above, about: their name and so on
  const bench = (p, q, { img, draw, about, turner }) => {
    const { el } = H,
      panel = el("div", "bench"),
      undo = act("Undo", () => {
        const was = at.before;
        remake(q);
        at.before = q.look;
        Object.assign(q, built(was));
        page();
      });
    let due = 0,
      fine = 0;
    undo.disabled = !at.before;
    const // (a small picture at a time while a slider moves, and a good one when it rests)
      change = f => {
        if (!at.good) at.good = structuredClone(q.look);
        f(q.look);
        clearTimeout(fine);
        fine = setTimeout(draw, 260);
        if (!due)
          due = setTimeout(() => {
            due = 0;
            if (!at || at.q !== q) return;
            remake(q);
            draw(true);
          }, 20);
      },
      whole = look => {
        remake(q);
        at.before = structuredClone(q.look);
        undo.disabled = false;
        Object.assign(q, built(look));
        page();
      },
      page = () => {
        const k = has(BENCH, at.tab) ? at.tab : "Body",
          [parts, sizes] = BENCH[k],
          set = el("div", "set");
        const on = document.activeElement;
        panel.replaceChildren();
        if (k === "Body") panel.append(el("p", "ask", "Begin from"), row);
        for (const n of parts)
          panel.append(
            el("p", "ask", FORMS.PARTED[n]),
            words(FORMS.PARTED[n], Object.entries(FORMS.PARTS[n]), q.look.part[n], v => change(o => (o.part[n] = v))),
          );
        for (const n of sizes) {
          const [label, a, b, , hint] = FORMS.SIZES[n];
          set.append(
            ...slide(label, q.look.size[n], a, b, n === "heads" ? 0.1 : 0.01, v => change(o => (o.size[n] = v)), hint),
          );
        }
        if (k === "Body")
          set.append(
            ...slide("How tall in the game", q.tall, 8, 26, 1, v => (q.tall = v)),
            ...pickOne("Walk", Object.entries(FORMS.WALKS), q.look.walk, v => change(o => (o.walk = v))),
          );
        if (k === "Colours")
          panel.append(
            el(
              "div",
              "swatches",
              ...Object.entries(FORMS.COLOURS).map(([n, [label]]) =>
                swatch(label, q.look.colour[n], v => change(o => (o.colour[n] = v))),
              ),
            ),
          );
        if (k === "About") panel.append(...about());
        else if (set.children.length) panel.append(set);
        // (taken out and put back: whoever goes by keys stays where they were)
        if (panel.contains(on)) on.focus();
        draw();
      };
    const row = el(
      "div",
      "row",
      ...Object.entries(FORMS.START).map(([k, s]) => act(s.name, () => whole(FORMS.start(k, q.look)))),
    );
    p.append(
      el(
        "div",
        "maker build",
        el(
          "div",
          "look",
          img,
          el(
            "div",
            "row",
            turner,
            act("Surprise me", () => whole(FORMS.chance())),
            undo,
          ),
        ),
        el(
          "div",
          "",
          words(
            "What to change",
            Object.keys(BENCH).map(k => [k, k]),
            has(BENCH, at.tab) ? at.tab : "Body",
            k => {
              at.tab = k;
              page();
            },
          ),
          panel,
        ),
      ),
    );
    page();
  };
  const folkForm = p => {
    const { el } = H,
      q = at.q,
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
        img.src = H.portrait(
          d,
          !q.look ? 192 : rough ? 160 : 320,
          turn,
          now,
          // (the head by itself, while that is what is being changed)
          q.look && ["Face", "Hair"].includes(at.tab) ? FORMS.head(q.look) : undefined,
        );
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
    const files = [
      act("Load a shape", () => {
        at = { kind: "load", back: at };
        H.show("folk");
      }),
      act("Save as a file", () => {
        remake(q);
        const a = el("a", "");
        a.href = URL.createObjectURL(new Blob([pack(q)], { type: "application/json" }));
        a.download = (q.name.replace(/[^\w]+/g, "-").toLowerCase() || "somebody") + ".json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
      }),
    ];
    const about = () => [
      el(
        "div",
        "set",
        ...field("Name", q.name, 16, v => (q.name = v), "Somebody"),
        ...(q.look ? [] : [hl, high]),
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
      ...(q.look ? [el("div", "row", ...files)] : []),
    ];
    const turner = act("Turn", () => {
      turn += Math.PI / 4;
      draw();
    });
    if (!q.look) {
      colours();
      draw();
    }
    const done = act(
      at.was ? "Keep the changes" : "Move them in",
      () => {
        const was = at.was;
        remake(q);
        at = null;
        settle(q, was);
      },
      "go",
    );
    if (q.look) bench(p, q, { img, draw, about, turner });
    else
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
    if (q.model && !q.look)
      p.append(
        el("p", "dim", "A shape of its own. Friends whose game is older see " + H.cap(titled(q.body)) + " instead."),
      );
    const row = el(
      "div",
      "row last",
      done,
      act("Never mind", () => ((at = null), H.show("folk"))),
      ...(q.look ? [] : files),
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
    FLEET.page(p);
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
  // the nearest open water to a place, for an island of that size; false: there is none
  const place = (q, to) => {
    const s = I.room(to.x, to.z, q.r, others(q))
      ? [Math.round(to.x), Math.round(to.z)]
      : I.free(q.r, to.x, to.z, others(q))[0];
    if (!s) return false;
    [q.x, q.z] = s;
    if (q.n && (q.x !== CHART.at(q.n).x || q.z !== CHART.at(q.n).z)) delete q.n;
    q.dock = I.berth(q, others(q));
    return true;
  };
  // the numbers on the chart that are free for it, and one of them: that one, or the first. False: there is none
  const numbers = q => CHART.open(q.r, others(q), FLEET.taken()),
    number = (q, n = numbers(q)[0]) => {
      if (!n) return false;
      Object.assign(q, CHART.at(n), { n });
      q.dock = I.berth(q, others(q));
      return true;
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
          if (!c || !I.room(c.x, c.z, c.r, others(c))) return;
          const was = at.was;
          at = null;
          const L = kept().isles,
            k = L.findIndex(o => o.id === was),
            old = L[k];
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
    const draw = () => {
      const c = q.x === undefined ? null : cleanIsle(q),
        ok = !!c;
      map.replaceChildren(H.chart(others(q).concat(c ? [raised(c)] : []), c && c.id, go, numbers(q)));
      note.textContent = ok
        ? q.n
          ? "Place " + q.n + " on the chart. Tap another number to move it there, or any open water."
          : "Tap a number to give it that place on the chart, or any open water."
        : "There's no room left for one that size. Try a smaller one.";
      done.disabled = !ok;
    };
    const go = to => {
      const n = CHART.near(to.x, to.z, numbers(q));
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
                s = L.length ? null : I.free(q.r, 0, 0, others(q));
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
            ...pickOne("Size", SIZES, q.r, v => {
              q.r = +v;
              if (q.x === undefined || !place(q, q)) delete q.x;
              draw();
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
            act("Shape the land", () => {
              at.map = true;
              H.show("lands");
            }),
            act("The plotting table", () => {
              at.plot = true;
              H.show("lands");
            }),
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
              ? "You have shaped this one yourself, cell by cell."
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
          kept().isles = kept().isles.filter(o => o.id !== id);
          H.move(old, null, () => sea(lie()));
        }),
      );
    }
    p.append(row);
  };

  return {
    load,
    visit,
    home,
    again,
    room,
    numberFor,
    renumber,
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
    pack,
    // an agent's: whoever of mine has that name is changed, else somebody new moves in
    settle: q => settle(q, ([...folk.values()].find(o => o.name === text(q.name, 16)) || {}).id || null),
    LOOKS,
    GROWS,
    MOST,
    guise,
    knows: id => typeof id === "string" && (folk.has(id) || strange.has(id)),
    called: id => (who(id) || {}).name,
    says: id => (who(id) || { says: [] }).says,
    // what goes to a friend: mine as they are kept
    ours: () => ({ isles: now(), folk: [...folk.values()].map(bare), home: H.homeIsle().made ? H.homeIsle().id : "" }),
    // straight to the form, for the first evening: an island, or somebody to live on one
    newIsle,
    newFolk: isle => {
      if (kept().folk.length < MOST.folk) at = { kind: "folk", q: { ...nobody(), isle }, was: null };
      H.show("folk");
    },
    of: id => bare(who(id)),
  };
})();
