// What a body sees from where it stands, worked out once from the isles themselves: the ground, the houses, what is put out and who is about. A picture (gaze.js) and these words are two ways to show the same view, so the words name nothing that something stands before. It needs no picture, takes any body, and doesn't know who moves it.
//   SIGHT.view(b, {yaw, tilt, who})   what is seen: {things: [{name, what, d, off, up, hid, by, near}], water}. who: [{name, b, doing}], whoever may be about, under the names they may be called by here. off and up: degrees from where one looks, to the right and up; hid: how much of it is hidden, 0 to 1, and by what
//   SIGHT.tell(b, {yaw, tilt, who})   the same in words, sharp where one looks and vague towards the edge
//   SIGHT.aim(b, {at, turn, tilt}, from, find)   where somebody looks who is told to; SIGHT.said(b, g, who) which way that is, and what is seen
// From where, which way and how wide: the eye of the body, eye.js. How far off something is, is told from where the body stands, as look does.
// What it leaves out: leaves (one sees through a crown); and trees, stalls and lamps that belong to the land are only ever in the way, for nobody has given them a name yet. Author: Chaz's side.
"use strict";
const SIGHT = (() => {
  const RAD = Math.PI / 180,
    // (as wide and as high as the picture: one eye for both, eye.js)
    SIDE = EYE.SIDE / RAD,
    HIGH = EYE.HIGH / RAD,
    // (sharp as far as this from the middle of the eye, and from there to EDGE by name alone)
    SHARP = 9,
    EDGE = 26,
    FAR = 260,
    CLOSE = 8,
    LEAST = 0.5; // degrees: what is smaller than that isn't made out
  const st = () => ISLES.api.st,
    turned = a => Math.atan2(Math.sin(a), Math.cos(a)),
    named = id => (WORDS.things.find(t => t.id === id) || {}).name;
  // all that there is to be named within FAR, each as a post: {name, x, z, y: its foot, h, r, what}
  const about = (b, who) => {
    const A = ISLES.api,
      L = [];
    // (those who have an island for their trade, such as Skipper, are in no list of whoever asks)
    const theirs = [...LOCALS.bodies].map(([id, o]) => ({ name: JSON.stringify((WORDS.names[id] || id).replace(/^./, c => c.toUpperCase())), b: o })); // prettier-ignore
    for (const { name, b: o, doing } of [...who, ...theirs.filter(t => !who.some(w => w.b === t.b))]) {
      if (Math.hypot(o.x - b.x, o.z - b.z) > FAR) continue;
      if (o === b) continue;
      const y = o.deck ? o.deck[13] : o.y + (o.up || 0);
      L.push({ name, what: "body", doing, own: o, x: o.deck ? o.deck[12] : o.x, z: o.deck ? o.deck[14] : o.z, y, h: (o.size || 13) * 0.95, r: Math.max(o.r || 2, 2) }); // prettier-ignore
    }
    for (const p of st().props) {
      const n = named(p.name);
      if (!n || Math.hypot(p.x - b.x, p.z - b.z) > FAR) continue;
      const name = (/^[aeiou]/i.test(n) ? "an " : /s$/.test(n) ? "" : "a ") + n[0].toLowerCase() + n.slice(1),
        // (a model need not have its middle where it was put)
        [mx, mz, w, d] = A.sceneryOf(p.name).box.map(v => v * p.size),
        c = Math.cos(p.yaw),
        s = Math.sin(p.yaw);
      L.push({ name, what: "thing", own: p, x: p.x + c * mx + s * mz, z: p.z - s * mx + c * mz, y: A.high(p.x, p.z), h: Math.max(2, p.h || 4), r: Math.min(Math.max(1.5, w, d), 30) }); // prettier-ignore
    }
    for (const h of INDOORS.HOUSES(B3_ISLES)) {
      if (Math.hypot(h.cx - b.x, h.cz - b.z) > FAR + 40) continue;
      L.push({ name: h.key === "van" ? "a van" : "a house", what: "house", house: h, x: h.cx, z: h.cz, y: h.y, h: h.E * 1.35, r: Math.max(h.iw, h.id) + 2 }); // prettier-ignore
    }
    for (const o of [
      ...(TOGETHER.visiting() ? [] : [ISLES.boat, ...ISLES.fleet]),
      ...[...TOGETHER.people.values()].filter(p => p.ship && p.ship.to).map(p => p.ship),
      ...TRAFFIC.hulls(),
    ]) {
      const S = o && ISLES.ships[o.kind];
      if (!S || (b.deck && Math.hypot(o.x - b.deck[12], o.z - b.deck[14]) < S.long + 2)) continue;
      L.push({ name: o === ISLES.boat ? "the boat" : "a boat", what: "boat", own: o, x: o.x, z: o.z, y: B3_ISLES.SEA, h: S.room ? 24 : 5, r: S.long * 0.7 }); // prettier-ignore
    }
    const T = typeof PLAN !== "undefined" && PLAN.hearth.TABLE;
    if (T && Math.hypot(b.x - T[0], b.z - T[1]) < FAR)
      L.push({ name: "the card table", what: "thing", x: T[0], z: T[1], y: A.high(T[0] + 9, T[1]), h: 5, r: 6 });
    // (rocks and the like, whose height is known: large, but without a name; several in one place are one)
    const tall = [];
    for (const s of st().land.stands) {
      if (s[4] === undefined || s[4] - s[3] < 12 || s[2] < 3 || Math.hypot(b.x - s[0], b.z - s[1]) > FAR) continue;
      if (tall.some(o => Math.hypot(o.x - s[0], o.z - s[1]) < o.r + s[2])) continue;
      const foot = Math.max(s[3], B3_ISLES.SEA);
      tall.push({ name: "something tall that stands there", what: "rock", x: s[0], z: s[1], y: foot, h: s[4] - foot, r: s[2] }); // prettier-ignore
    }
    L.push(...tall);
    for (const f of EIGENFORM.all())
      if (Math.hypot(b.x - f.x, b.z - f.z) < FAR)
        L.push({ name: "the " + f.is, what: "thing", form: f, x: f.x, z: f.z, y: A.high(f.x, f.z), h: f.shape.high, r: f.shape.wide }); // prettier-ignore
    return L;
  };
  const inside = (h, x, z, by = 0) => {
    const [a, c] = h.to(x, z);
    return Math.abs(a) < h.iw + by && Math.abs(c) < h.id + by;
  };
  // from where to where up something reaches that stands in the land. Of many only the width is known: those are as high as the land's own mesh is there, and what isn't in that mesh, such as a stall, as high as things so wide mostly are
  const known = new WeakMap(),
    reach = s => {
      let k = known.get(s);
      if (k) return k;
      if (s[4] !== undefined) k = [s[3], s[4]];
      else {
        const foot = ISLES.api.high(s[0], s[1]),
          // (squares of 4.5; the lowest of five, or a parcel under a tree would be as tall as the tree)
          at = (x, z) => st().foot.top.get(Math.round((s[0] + x) / 4.5), Math.round((s[1] + z) / 4.5)),
          top = Math.min(at(0, 0), at(3, 0), at(-3, 0), at(0, 3), at(0, -3));
        k = [foot - 1, top > foot + 1.5 ? top : foot + (s[2] > 3.5 ? 24 : 10)];
      }
      known.set(s, k);
      return k;
    };
  // what comes first on the way from the eye to a place: null, or {what, name}
  const between = (e, q, L, own, from) => {
    const A = ISLES.api,
      dx = q[0] - e[0],
      dy = q[1] - e[1],
      dz = q[2] - e[2],
      d = Math.hypot(dx, dz);
    if (d < 1) return null;
    // the land, and what stands on it for good
    const n = Math.ceil(d / 3);
    for (let i = 1; i < n; i++) {
      const k = i / n,
        y = e[1] + dy * k;
      if (B3_ISLES.h(e[0] + dx * k, e[2] + dz * k) > y) return { what: "land", name: "the rise of the land" };
    }
    // (whatever is round has its nearest place to that line, and hides it if it is high enough there)
    const over = (x, z, r) => {
      const t = ((x - e[0]) * dx + (z - e[2]) * dz) / (d * d);
      if (t * d < 1.5 || t * d > d - 1.5) return null;
      return Math.hypot(e[0] + dx * t - x, e[2] + dz * t - z) < r ? e[1] + dy * t : null;
    };
    for (const s of from) {
      // (whoever stands in the reach of it, as at a wall, looks from before it)
      if (own && Math.hypot(s[0] - own.x, s[1] - own.z) < s[2] + own.r) continue;
      const y = over(s[0], s[1], s[2]);
      if (y === null) continue;
      const [foot, top] = reach(s);
      if (y > foot && y < top) return { what: "rock", name: "something that stands there" };
    }
    for (const o of L) {
      if (o === own) continue;
      if (o.house) {
        // (who is in a house sees what is in it, and nobody sees through its walls)
        if (inside(o.house, e[0], e[2])) {
          if (!own || !inside(o.house, own.x, own.z)) return o;
          continue;
        }
        const near = Math.max(0, ((o.x - e[0]) * dx + (o.z - e[2]) * dz) / d - 60),
          end = Math.min(d - 1, near + 120);
        for (let s = Math.max(1.5, near); s < end; s += 1.5) {
          const y = e[1] + (dy * s) / d;
          if (y < o.y + o.h && inside(o.house, e[0] + (dx * s) / d, e[2] + (dz * s) / d, 1.5)) return o;
        }
        continue;
      }
      // (nor does a boat hide whoever is aboard)
      if (o.what === "boat" && own && Math.hypot(o.x - own.x, o.z - own.z) < o.r) continue;
      const y = over(o.x, o.z, o.r * 0.8);
      if (y !== null && y > o.y && y < o.y + o.h) return o;
    }
    return null;
  };
  const view = (b, { yaw = b.yaw, tilt = 0, who = [] } = {}) => {
    const eye = EYE.of(b, yaw),
      [fx, , fz] = EYE.feet(b);
    // (nobody sees through a wall by leaning at it)
    if (INDOORS.HOUSES(B3_ISLES).some(h => inside(h, eye[0], eye[2]) !== inside(h, fx, fz)))
      [eye[0], eye[2]] = [fx, fz];
    const all = about(b, who),
      stands = st().land.stands.filter(s => s[2] >= 1.2 && Math.hypot(s[0] - eye[0], s[1] - eye[2]) < FAR),
      things = [];
    for (const o of all) {
      // (what is right beside one is where it is from the feet: an eye that leans would be past it)
      const e = Math.hypot(o.x - fx, o.z - fz) < CLOSE ? [fx, eye[1], fz] : eye,
        d = Math.hypot(o.x - e[0], o.z - e[2]);
      if (d < 0.5 || d > FAR || (o.house && inside(o.house, e[0], e[2]))) continue;
      // (to the right of where one looks is less yaw: 0 is south, and it grows to the east)
      const off = turned(yaw - Math.atan2(o.x - e[0], o.z - e[2])) / RAD,
        up = Math.atan2(o.y + o.h / 2 - e[1], d) / RAD - tilt / RAD,
        wide = Math.atan2(o.r, d) / RAD,
        high = Math.atan2(o.h / 2, d) / RAD;
      if (Math.abs(off) > SIDE + wide / 2 || Math.abs(up) > HIGH + high / 2 || Math.max(wide, high) < LEAST) continue;
      // (its middle, near its top and to both sides: whatever of these can be seen)
      const px = (-(o.z - e[2]) / d) * o.r * 0.7,
        pz = ((o.x - e[0]) / d) * o.r * 0.7,
        by = [
          [o.x, o.y + o.h * 0.9, o.z],
          [o.x, o.y + o.h * 0.5, o.z],
          [o.x + px, o.y + o.h * 0.6, o.z + pz],
          [o.x - px, o.y + o.h * 0.6, o.z - pz],
          // (of a house its corners as well, for it is wide)
          ...(o.house ? [-1.35, 1.35].map(k => [o.x + px * k, o.y + o.h * 0.6, o.z + pz * k]) : []),
        ].map(q => between(e, q, all, o, stands)),
        hid = by.filter(Boolean).length / by.length;
      if (hid === 1) continue;
      const before = by.find(Boolean);
      things.push({ name: o.name, what: o.what, form: o.form, doing: o.doing, d: Math.hypot(o.x - fx, o.z - fz), off, up, wide, high, hid, by: before ? before.name : "", at: Math.hypot(Math.max(0, Math.abs(off) - wide), Math.max(0, Math.abs(up) - high)) }); // prettier-ignore
    }
    // where the water begins, of what can be seen of it: over a rise one sees only what is further out than the rise hides
    let water = null;
    const deep = B3_ISLES.SEA - eye[1];
    for (let a = -36; a <= 36; a += 12) {
      const w = yaw - a * RAD;
      let most = -9;
      for (let d = 4; d <= FAR && !(water && d >= water.from); d += 4) {
        const x = eye[0] + Math.sin(w) * d,
          z = eye[2] + Math.cos(w) * d,
          y = B3_ISLES.h(x, z);
        if (y >= B3_ISLES.SEA) most = Math.max(most, (y - eye[1]) / d);
        else if (deep / d > most && Math.abs(Math.atan2(deep, d) - tilt) < HIGH * RAD) {
          if (!between(eye, [x, B3_ISLES.SEA, z], all, null, stands))
            water = { from: d, d: Math.round(Math.hypot(x - fx, z - fz)), off: a };
          break;
        }
      }
    }
    return { things: things.sort((o, p) => o.d - p.d), water };
  };
  const side = off =>
      Math.abs(off) < 5 ? "ahead" : (Math.abs(off) < EDGE ? "to the " : "far to the ") + (off < 0 ? "left" : "right"),
    away = d => (d < 3 ? "right here" : Math.round(d) + " away"),
    vague = o => (o.what === "body" ? "somebody" : "something " + (o.high > o.wide * 1.3 ? "tall" : o.wide > 8 ? "large" : "low")); // prettier-ignore
  const tell = (b, how = {}) => {
    const { things, water } = view(b, how),
      say = o => o.name + ", " + away(o.d) + (o.doing ? ", " + o.doing : "") + (o.hid ? ", partly behind " + o.by : ""),
      sharp = things.filter(o => o.at < SHARP).sort((o, p) => o.at - p.at || o.d - p.d),
      first = sharp[0],
      weight = o => (o.what === "body" ? 3 : 1) * Math.max(o.wide, o.high),
      rest = things.filter(o => o !== first).sort((o, p) => weight(p) - weight(o)),
      // (of what has no name of its own the two largest are enough)
      few = L => L.filter((o, i) => o.what !== "rock" || L.slice(0, i).filter(p => p.what === "rock").length < 2),
      mid = few(rest.filter(o => o.at < EDGE)).slice(0, 7).sort((o, p) => o.off - p.off), // prettier-ignore
      edge = rest.filter(o => o.at >= EDGE).slice(0, 4);
    EIGENFORM.looked(
      b,
      [first, ...mid].flatMap(o => (o && o.form ? [o.form] : [])),
    );
    return [
      first ? "In the middle: " + say(first) + "." : "In the middle there is nothing by itself.",
      mid.length ? "From left to right: " + mid.map(o => side(o.off) + " " + say(o)).join("; ") + "." : "",
      edge.length
        ? "At the edge of your eye: " + [...new Set(edge.map(o => vague(o) + " " + side(o.off)))].join(", ") + "."
        : "",
      water
        ? "The water in view begins " + water.d + " away, " + side(water.off) + "."
        : "No water in sight within " + FAR + " that way.",
    ]
      .filter(Boolean)
      .join(" ");
  };
  // where somebody looks who is told to: at a name, a place, ahead or a way; turn to the right and tilt up go on from there. from: {yaw, tilt} until now. find(at) -> {at()} or null. -> {yaw, tilt} or {no: why not}
  const aim = (b, { at, turn = 0, tilt = 0, who = [] }, from, find) => {
    const A = ISLES.api;
    let { yaw, tilt: up } = from;
    if (at !== undefined) {
      const w = SENSES.heading(at);
      if (w >= 0) [yaw, up] = [Math.PI - (w * Math.PI) / 4, 0];
      else if (String(at).trim().toLowerCase() === "ahead") [yaw, up] = [b.yaw, 0];
      else {
        const f = find(at);
        let p = f && !f.no && f.at();
        if (!p) return { no: "Nobody and nowhere here is called that. Use a name from look, x,z, or a way such as north-east." }; // prettier-ignore
        // (a name may only say where: then it is whoever is there, so that one looks up at them if they are high up)
        const o = p.size ? { b: p } : who.find(o => o.b !== b && Math.hypot(o.b.x - p.x, o.b.z - p.z) < 0.5);
        if (o) p = o.b;
        const eye = EYE.from(b),
          f0 = EYE.feet(b),
          high = p.size ? (p.deck ? p.deck[13] : p.y + (p.up || 0)) + p.size * 0.6 : A.high(p.x, p.z) + 5,
          d = Math.hypot(p.x - f0[0], p.z - f0[2]);
        if (d < 0.5) return { no: "You are right there. Look some way instead." };
        // (the eye goes round the neck with the way it looks, and so lies on the line from there to what it looks at)
        const [u, v] = [eye(0), eye(Math.PI)],
          neck = d < CLOSE ? [f0[0], f0[2]] : [(u[0] + v[0]) / 2, (u[2] + v[2]) / 2];
        yaw = Math.atan2(p.x - neck[0], p.z - neck[1]);
        const e = eye(yaw);
        up = Math.atan2(high - e[1], Math.max(0.5, Math.hypot(p.x - e[0], p.z - e[2])));
      }
    }
    const num = (v, most) => Math.max(-most, Math.min(most, Number(v) || 0)) * RAD;
    return { yaw: turned(yaw - num(turn, 180)), tilt: Math.max(-80 * RAD, Math.min(80 * RAD, up + num(tilt, 80))) };
  };
  const compass = yaw => SENSES.WAYS[Math.round(((Math.PI - yaw) / (Math.PI / 4) + 16) % 8) % 8],
    said = (b, g, who) => {
      const deg = Math.round(g.tilt / RAD);
      return "You look " + compass(g.yaw) + (Math.abs(deg) < 4 ? "" : ", " + Math.abs(deg) + " degrees " + (deg > 0 ? "up" : "down")) + ". " + tell(b, { ...g, who }); // prettier-ignore
    };
  return { view, tell, aim, said, compass };
})();
