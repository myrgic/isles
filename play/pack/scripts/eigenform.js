// Eigenform assets: things in the world that stay themselves while bodies act on them. What there is stands in a pack as data ("eigenforms", builtin/hearth/pack.json); here it is checked, put in its place, and acted on. Whoever acts, a player's hands, an agent or an islander's own ways, comes in by the same door and gets the same answer.
//   an entry: {id, is: a plain word, on: an island, at: [x, z] from its middle,
//     shape: {looks: one of LOOKS, high, wide}   how it shows itself: the picture (scene) and the words (sight.js) both go by it
//     keeps: one of KEEPS                        what in the world keeps it going. When that stops, so does the form, for everybody
//     reach                                      how far it is felt. Past it none of its acts is open to a body: for that body it ends there
//     does: [{act: its word, within, gives: one of GIVES}]   what a body can do, and what comes of it
//     alone: [one or more of ALONE]}             what it does by itself to whoever is near
//   EIGENFORM.check(list)          {forms, problems}: what the game doesn't know is left out and said, and the form stays
//   EIGENFORM.act(b, id, act)      {ok, gives, text}: the door. text says why not, too
//   EIGENFORM.sit(b)               sits down at whatever within reach one can sit at, or null if it doesn't come to that
//   EIGENFORM.open(b, gives)       {f, d}: the nearest form where that is open to this body, and which of its acts; or null
//   EIGENFORM.looked(b, L)         somebody who reads instead of seeing has looked: at these, or at those within reach
//   EIGENFORM.entries              what was done, in its order: {v, id, at, who, did, on, from, ok, said}, as tools/eigen has them. There is no word anywhere for how a form is doing: that is read out of these and out of the world. What a player's camera and an islander's eye fall on isn't written down, for there is no end to that; and none of it goes into the save
// The stones and logs of Hearth's fire are part of the land (land.js) and don't move with "at". Test: tests/isles-eigenform.js. Author: Chaz's side.
"use strict";
const EIGENFORM = (() => {
  const MOST = { forms: 64, acts: 6, entries: 400 },
    KEEPS = ["always"],
    ALONE = ["light"],
    has = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    thing = q => !!q && typeof q === "object" && !Array.isArray(q),
    num = (v, a, b) => typeof v === "number" && v >= a && v <= b,
    far = (b, f) => Math.hypot(b.x - f.x, b.z - f.z),
    entries = [];
  let H = null,
    A = null,
    n = 0,
    forms = [];

  // ---- what may come of an act: all that a pack can name
  const GIVES = {
      // (any body: it turns to the form and sits down where it is)
      sitting: (b, f) => {
        if (!b.K.acts || b.rider) return "This body can't sit down just now.";
        b.look = Math.atan2(f.x - b.x, f.z - b.z);
        H.pose(b, "sit");
      },
      // (these two are pages of the game, and there is only one who can turn them)
      music: b => page(b, "music"),
      dish: b => page(b, "kitchen"),
    },
    page = (b, p) => {
      if (b !== A.st.me) return "Only whoever plays here can do that yet.";
      H.show(p);
    },
    LOOKS = {
      // flames and their light. (T: the time, dark: is it night?)
      campfire: (f, out, T, dark) => {
        const y = A.high(f.x, f.z + 5) + 0.6,
          k = 0.8 + 0.2 * Math.sin(T * 11) * Math.sin(T * 7.3);
        if (f.alone.includes("light"))
          out.lamp([f.x, y + 4, f.z], dark ? 46 : 22, [1, 0.6, 0.25], (dark ? 1.25 : 0.35) * k);
        for (let i = 0; i < 12; i++) {
          const q = (T * 0.32 + i * 0.37) % 1,
            a = i * 2.4;
          out.dot(
            [
              f.x + Math.cos(a) * (0.4 + q * 1.6) + Math.sin(T + i) * 0.6,
              y + 1.5 + q * 9,
              f.z + Math.sin(a) * (0.4 + q * 1.6),
            ],
            0.36 * (1 - q),
            [1, 0.62 - 0.3 * q, 0.2],
            1 - q,
            { s: 0, add: 1 },
          );
        }
      },
    };

  const check = (L, isles) => {
    const P = [],
      no = (at, t) => void P.push(at + ": " + t),
      out = [];
    if (!Array.isArray(L)) return { forms: out, problems: ["eigenforms: has to be a list"] };
    if (L.length > MOST.forms) no("eigenforms", MOST.forms + " at most");
    L.slice(0, MOST.forms).forEach((q, i) => {
      const at = "eigenforms[" + i + "]",
        p = P.length;
      if (!thing(q)) return no(at, "has to be {id, is, on, at, shape, reach, does}");
      if (typeof q.id !== "string" || !/^[a-z][a-z0-9-]{1,23}$/.test(q.id) || out.some(f => f.id === q.id))
        no(at + ".id", "is wanted, one of its own: 2 to 24 small letters, digits and -");
      if (typeof q.is !== "string" || !/^[\p{L}\p{N} '’-]{2,24}$/u.test(q.is)) no(at + ".is", "has to be a plain word for it, up to 24 letters"); // prettier-ignore
      if (!isles.includes(q.on)) no(at + ".on", "has to be an island: " + isles.join(", "));
      if (!Array.isArray(q.at) || q.at.length !== 2 || !q.at.every(v => num(v, -400, 400)))
        no(at + ".at", "has to be [x, z] from the middle of the island");
      const s = q.shape;
      if (!thing(s) || !has(LOOKS, s.looks) || !num(s.high, 0.5, 60) || !num(s.wide, 0.5, 40))
        no(at + ".shape", "has to be {looks: " + Object.keys(LOOKS).join(" or ") + ", high, wide}");
      if (!num(q.reach, 1, 200)) no(at + ".reach", "has to be from 1 to 200");
      if (P.length > p) return;
      // (what is unknown from here on is only left out)
      if (!KEEPS.includes(q.keeps)) no(at + ".keeps", "is one of: " + KEEPS.join(", "));
      const acts = Array.isArray(q.does) ? q.does : [];
      if (acts.length > MOST.acts) no(at + ".does", MOST.acts + " at most");
      const does = acts.slice(0, MOST.acts).filter((d, k) => {
        const fine =
          thing(d) &&
          typeof d.act === "string" &&
          /^[\p{L}\p{N} '’-]{2,32}$/u.test(d.act) &&
          has(GIVES, d.gives) &&
          num(d.within, 1, q.reach);
        if (!fine) no(at + ".does[" + k + "]", "has to be {act, within: up to reach, gives: " + Object.keys(GIVES).join(" or ") + "}"); // prettier-ignore
        return fine;
      });
      const alone = Array.isArray(q.alone) ? q.alone : [];
      for (const a of alone) if (!ALONE.includes(a)) no(at + ".alone", "is one or more of: " + ALONE.join(", "));
      out.push({
        id: q.id,
        is: q.is,
        on: q.on,
        at: q.at.slice(),
        shape: { looks: s.looks, high: s.high, wide: s.wide },
        keeps: "always",
        reach: q.reach,
        does: does.map(({ act, within, gives }) => ({ act, within, gives })),
        alone: ALONE.filter(a => alone.includes(a)),
      });
    });
    return { forms: out, problems: P };
  };

  // ---- the record. It only grows, but for the oldest, and nothing in it is ever changed
  const note = (b, did, f, ok, said) => {
      entries.push({
        v: 2,
        id: ++n,
        at: new Date().toISOString(),
        who: b.name,
        did,
        on: f.pack + ":" + f.id,
        from: [Math.round(b.x), Math.round(b.z)],
        ok,
        ...(said && { said }),
      });
      if (entries.length > MOST.entries) entries.shift();
    },
    // (in a house, aboard and in the places away from the isles there is nothing of them)
    about = b => !H.away() && !b.deck && !(b === A.st.me ? H.inside() : b.inn),
    get = id => forms.find(f => f.id === id || f.pack + ":" + f.id === id) || null,
    // (nearer than that, as it always was: at the very edge it is over)
    open = (b, gives) => {
      if (!H || !b || !about(b)) return null;
      const L = forms
        .flatMap(f => f.does.filter(d => d.gives === gives && far(b, f) < d.within).map(d => ({ f, d })))
        .sort((p, q) => far(b, p.f) - far(b, q.f));
      return L[0] || null;
    };
  const act = (b, id, word) => {
    const f = get(id),
      no = text => {
        if (f) note(b, "do " + word, f, false, text);
        return { ok: false, gives: null, text };
      };
    if (!f) return no("There is no such thing here.");
    const d = f.does.find(d => d.act === word);
    if (!d) return no("That can't be done with a " + f.is + ".");
    if (!about(b)) return no("You aren't by the " + f.is + ".");
    if (far(b, f) >= d.within) return no("You are too far from the " + f.is + ". Go nearer.");
    const why = GIVES[d.gives](b, f);
    if (why) return no(why);
    note(b, "do " + word, f, true, d.gives);
    return { ok: true, gives: d.gives, text: d.act + ", by the " + f.is + "." };
  };

  return {
    // packs: those whose eigenforms there are; the rest as isles.js gives it
    start: (h, packs) => {
      H = h;
      A = h.api;
      forms = packs.flatMap(p =>
        check(
          p.eigenforms,
          h.isles.L.map(i => i.id),
        ).forms.map(f => {
          const i = h.isles.L.find(i => i.id === f.on);
          return { ...f, pack: p.id, x: i.x + f.at[0], z: i.z + f.at[1], isle: i };
        }),
      );
    },
    check,
    GIVES: Object.keys(GIVES),
    all: () => forms,
    get,
    open,
    act,
    sit: b => {
      const o = open(b, "sitting"),
        r = o && act(b, o.f.pack + ":" + o.f.id, o.d.act);
      return r && r.ok ? r : null;
    },
    looked: (b, L) => {
      if (H && about(b)) for (const f of L || forms.filter(f => far(b, f) < f.reach)) note(b, "look", f, true);
    },
    scene: (out, T, dark) => {
      if (H.away()) return;
      for (const f of forms) if (far(A.st.me, f) < 420) LOOKS[f.shape.looks](f, out, T, dark);
    },
    get entries() {
      return entries.slice();
    },
  };
})();
