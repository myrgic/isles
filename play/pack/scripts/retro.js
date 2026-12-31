// Retro: all of the isles as Rince City is drawn. Whoever walks about is a picture of a few dozen dots out of sprites.js, for each of eight ways and each step, and all the rest is drawn in dots as large, in few shades and with a dark line round what stands before something else (S.retro, in the last pass of src/b3dgl.js). What the light does between things is left out: it costs less than the usual picture. A switch in Settings, kept in S.retro. isles.js calls start and scene. Author: wingnut.
"use strict";
const RETRO = (() => {
  const DOTS = 216; // how many of them the picture is high
  let H = null,
    A = null;
  const on = () => !!H && H.S.retro === 1;
  // whether somebody can be a sprite just now. Not whoever rides, swims, flies or is held to the lens: for that there are no pictures, and he is drawn as he is
  const flat = b => {
    const m = b.seen && b.seen.length === 1 && b.seen[0];
    return m && m.pose && !b.rider && !b.astride && !(b.air > 0.1) && !(b.touch && b.touch.swims) ? m : null;
  };
  const scene = (s, out) => {
    if (!on() || s.sprites) return; // (Rince City is so already)
    s.retro = 1;
    s.steps = 11;
    s.look = null;
    s.lens = null;
    s.post = Object.assign({}, s.post, { dof: 0, bloom: 0.45, sat: 1.22 });
    if (PHOTO.on || STUDIO.on) return;
    const me = A.st.me,
      e = s.cam.eye,
      t = s.cam.to,
      way = Math.atan2(e[0] - t[0], e[2] - t[2]),
      gone = new Set(),
      L = [];
    SPRITES.fresh(2.5);
    const put = b => {
      const m = flat(b);
      if (!m || !s.mons.includes(m)) return;
      const M = m.M,
        x = M[12],
        y = M[13],
        z = M[14],
        dx = x - e[0],
        dz = z - e[2],
        d = Math.hypot(dx, y - e[1], dz);
      // (far off a dot of the picture is more than all of him; and from right above or right before him there is no picture)
      if (d > 260 || d < 14) return;
      const o = { turn: Math.atan2(M[8], M[10]) - b.yaw, step: now * 7 + b.id * 3, wait: 1 },
        q = SPRITES.of(b, way, o);
      if (!q) return;
      gone.add(m);
      L.push({ p: [x, y, z], img: q, k: q.k, see: b === me });
      out.dot([x, y + 0.25, z], Math.min(9, b.size * 0.26), [0.02, 0.02, 0.06], 0.42, { lie: 1, s: 0 });
    };
    put(me);
    for (const b of A.st.herd) put(b);
    if (!L.length) return;
    s.mons = s.mons.filter(m => !gone.has(m));
    s.sprites = L;
  };
  let now = 0;
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    tick: dt => (now += dt),
    scene,
    get on() {
      return on();
    },
    // on, with dots as large as there; off, with those that were there before
    set: v => {
      const S = H.S;
      if (!!v === on()) return;
      if (v) ((S.retro = 1), (S.dots0 = S.dots), (S.dots = DOTS));
      else ((S.retro = 0), (S.dots = S.dots0 || 540), delete S.dots0);
      H.dots(S.dots);
    },
  };
})();
