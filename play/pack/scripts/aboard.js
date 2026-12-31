// Life on the deck of a ship: her bow throws up the sea when she goes into a wave, the planks get wet and dry again, one sooner than the next, and a barrel and a crate that nobody lashed down go their own way when she leans.
// Nobody is hurt or held up by any of it, and it is not sent to friends: each sees their own. isles.js calls start, tick (hulls: whoever is under way) and scene; wet(o) is what the drawing of her planks needs (uWet in B3_FS_MON, src/b3dgl.js). Author: wingnut.
"use strict";
const ABOARD = (() => {
  const { hex: hx } = b3,
    TAU = Math.PI * 2,
    FOAM = [0.86, 0.94, 0.97],
    FLAT = { s: 0 },
    MANY = HANDS.phone ? 140 : 280,
    LOW = 7.5, // (the main deck, as in deck.js)
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    rnd = (a, b = 0) => b + Math.random() * (a - b);
  let H = null,
    A = null,
    T = 0,
    kit = null;
  const drops = [];
  const start = h => {
    H = h;
    A = h.api;
  };
  // what is loose: [what it is, across, along (the share of her length ahead of the middle), how large]. It lies where deck.js lets one walk
  const LOOSE = { sloop: [["barrel", -3, 0.2], ["crate", 4.2, 0.02]], brigantine: [["barrel", 3, 0.3], ["crate", -5, -0.02], ["barrel", 5, 0.06]], galleon: [["barrel", -5, 0.3], ["crate", 6, 0.05], ["barrel", 4, 0.16], ["crate", -7, 0.2]] }; // prettier-ignore
  const R = { barrel: 1.35, crate: 1.5 };
  const state = o => o.ab || (o.ab = { up: null, t: 0, wet: 0, rain: 0, bow: 0, L: null });
  // her planks: [how wet by spray, how wet by rain, half her length in her own measure]
  const wet = o => (o.ab ? [clamp(o.ab.wet), clamp(o.ab.rain), H.ships[o.kind].long / H.ships[o.kind].size] : null);
  const burst = (o, M, big) => {
    const Q = H.ships[o.kind],
      l = (Q.long / Q.size) * 0.94,
      s = Math.sin(o.yaw),
      c = Math.cos(o.yaw),
      v = o.v || 0,
      n = Math.round((Q.room ? 34 : 12) * big);
    for (let i = 0; i < n && drops.length < MANY; i++) {
      const e = i % 2 ? 1 : -1,
        p = A.b3.at(M, [e * rnd(4, 0.5) * (Q.room ? 1 : 0.6), Q.room ? rnd(9, 5) : 3, l * rnd(1, 0.72)]),
        out = rnd(15, 4) * (0.6 + 0.5 * big),
        on = v * rnd(0.75, 0.35);
      drops.push({
        p,
        v: [s * on + c * e * out, rnd(24, 8) * big * (Q.room ? 1 : 0.6), c * on - s * e * out],
        t: 0,
        r: rnd(0.75, 0.25) * (Q.room ? 1 : 0.6),
      });
    }
  };
  // what isn't lashed: down the slope of the deck, held back by its own weight until she leans enough. A barrel lies along her and rolls
  const slide = (o, S, M, dt, mine) => {
    const D = DECK.PLAN[o.kind];
    if (!D) return;
    const Q = H.ships[o.kind],
      l = Q.long / Q.size;
    if (!S.L) S.L = LOOSE[o.kind].map(([what, x, u]) => ({ what, x, z: u * l, vx: 0, vz: 0, a: 0, yaw: rnd(0.5, -0.5) })).filter(q => D.free(q.x, q.z, LOW) !== null); // prettier-ignore
    const g = [-M[1] / Q.size, -M[9] / Q.size],
      me = mine && DECK.at;
    for (const q of S.L) {
      const rolls = q.what === "barrel",
        hold = rolls ? [0.025, 0.2] : [0.05, 0.05],
        moving = Math.hypot(q.vx, q.vz) > 0.25;
      for (const [k, v, i] of [
        ["x", "vx", 0],
        ["z", "vz", 1],
      ]) {
        // prettier-ignore
        const pull = g[i],
          drag = hold[i] * (moving ? 0.7 : 1);
        if (Math.abs(pull) > drag || Math.abs(q[v]) > 0.02) {
          const a =
              (Math.abs(pull) > drag || q[v] ? pull : 0) - (q[v] ? Math.sign(q[v]) * drag : Math.sign(pull) * drag),
            w = q[v] + a * 46 * dt;
          q[v] = q[v] && Math.sign(w) !== Math.sign(q[v]) && Math.abs(pull) < drag ? 0 : clamp(w, -11, 11);
        }
        const to = q[k] + q[v] * dt,
          r = R[q.what],
          [X, Z] = k === "x" ? [to, q.z] : [q.x, to],
          edge = Math.sign(q[v]) * r;
        // (the rail, the masts, the steps, and one another)
        if (
          !q[v] ||
          (D.free(X, Z, LOW) !== null &&
            D.free(k === "x" ? X + edge : X, k === "z" ? Z + edge : Z, LOW) !== null &&
            !S.L.some(p => p !== q && Math.hypot(p.x - X, p.z - Z) < r + R[p.what] && Math.hypot(p.x - X, p.z - Z) < Math.hypot(p.x - q.x, p.z - q.z))) // prettier-ignore
        ) {
          if (k === "x" && rolls) q.a += (to - q.x) / r;
          q[k] = to;
        } else {
          if (mine && Math.abs(q[v]) > 2.2) SOUND.knock(Math.min(1, Math.abs(q[v]) / 9));
          q[v] *= -0.24;
          if (Math.abs(q[v]) < 0.4) q[v] = 0;
        }
      }
      // whoever walks into it pushes it along
      if (me && me.y < LOW + 3) {
        const x = q.x - me.x,
          z = q.z - me.z,
          d = Math.hypot(x, z) || 1,
          by = R[q.what] + 1.5 - d;
        if (by > 0 && D.free(q.x + (x / d) * by, q.z + (z / d) * by, LOW) !== null) {
          q.x += (x / d) * by;
          q.z += (z / d) * by;
          if (rolls) q.a += ((x / d) * by) / R.barrel;
        }
      }
    }
  };
  const tick = (dt, hulls) => {
    T += dt;
    const m = A.st.me,
      sea = H.isles.SEA;
    for (const o of hulls) {
      const d = Math.hypot(o.x - m.x, o.z - m.z);
      if (d > 420) continue;
      const Q = H.ships[o.kind],
        S = state(o),
        M = H.hull(o),
        v = o.v || 0,
        l = Q.long * 0.86,
        x = o.x + Math.sin(o.yaw) * l,
        z = o.z + Math.cos(o.yaw) * l,
        // how far the water stands over where her bow lies in it, and how fast that comes
        up = SWELL.at(x, z) - (A.b3.at(M, [0, Q.draught / Q.size, l / Q.size])[1] - sea),
        by = S.up === null || dt <= 0 ? 0 : (up - S.up) / dt;
      S.up = up;
      S.t -= dt;
      S.bow += (by - S.bow) * Math.min(1, dt * 7);
      if (S.t < 0 && v > 13 && S.bow > 2 && up > -0.6) {
        const big = clamp(S.bow * 0.16 + v * 0.006 + Math.max(0, up) * 0.09, 0.3, 1.35);
        S.t = rnd(1.9, 0.9);
        burst(o, M, big);
        S.wet = Math.min(1.15, S.wet + big * big * 0.55);
        for (let i = 0; i < 4; i++) WAKE.dab(x + rnd(5, -5), z + rnd(5, -5), Q.wide * 0.4, big);
        if (d < 200) SOUND.slap((1 - d / 200) * big * 0.7);
      }
      S.wet = Math.max(0, S.wet - dt / 34);
      const pour = WINTER.on() ? 0 : WEATHER.wet;
      S.rain += clamp(pour - S.rain, -dt / 60, dt / 14);
      if (Q.room && d < 260) slide(o, S, M, Math.min(dt, 0.05), o === H.ship() && H.g.aboard);
    }
    for (let k = drops.length - 1; k >= 0; k--) {
      const q = drops[k];
      q.t += dt;
      q.v[1] -= 27 * dt;
      // (the wind has it as soon as it is up)
      q.v[0] += RIG.WAY[0] * 9 * dt;
      q.v[2] += RIG.WAY[1] * 9 * dt;
      for (let j = 0; j < 3; j++) q.p[j] += q.v[j] * dt;
      if (q.t > 2.6 || q.p[1] < sea - 2) {
        drops[k] = drops[drops.length - 1];
        drops.pop();
      }
    }
  };
  // ---- what the things look like
  const build = () => {
    const done = M => A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)),
      WOOD = hx(0xa87648),
      DARK = hx(0x7c5334),
      IRON = hx(0x5c6470),
      M = new B3Mesh(),
      N = 12,
      at = (i, z, r) => [Math.cos((i / N) * TAU) * r, Math.sin((i / N) * TAU) * r, z];
    // (lying, along z: staves with two hoops)
    const rows = [[-1.7, 1], [-1.1, 1.22], [-0.86, 1.28], [0, 1.35], [0.86, 1.28], [1.1, 1.22], [1.7, 1]]; // prettier-ignore
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i < N; i++) {
        const [z0, r0] = rows[j],
          [z1, r1] = rows[j + 1],
          hoop = j === 1 || j === 4;
        M.quad(at(i, z0, r0), at(i + 1, z0, r0), at(i + 1, z1, r1), at(i, z1, r1), hoop ? IRON : i % 3 ? WOOD : DARK, hoop ? 5 : 0, 0); // prettier-ignore
      }
    for (const e of [1, -1])
      for (let i = 0; i < N; i++) {
        const q = [[0, 0, 1.55 * e], at(i, 1.55 * e, 1), at(i + 1, 1.55 * e, 1)];
        if (e < 0) q.reverse();
        M.tri(...q, i % 4 ? DARK : WOOD);
      }
    const C = new B3Mesh();
    C.box(0, 0, 0, 2.7, 2.6, 2.7, WOOD);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) C.box(x * 1.25, -0.05, z * 1.25, 0.5, 2.75, 0.5, DARK); // prettier-ignore
    for (const y of [0, 2.25]) for (const e of [1, -1]) (C.box(0, y, e * 1.36, 2.6, 0.45, 0.14, DARK), C.box(e * 1.36, y, 0, 0.14, 0.45, 2.6, DARK)); // prettier-ignore
    return { barrel: done(M), crate: done(C) };
  };
  const scene = (s, out, hulls) => {
    if (AWAY.on || INDOORS.inside) return;
    const e = s.cam.eye;
    const L = [];
    for (const o of hulls) {
      if (!o.ab || !o.ab.L || Math.hypot(o.x - e[0], o.z - e[2]) > 260) continue;
      if (!kit) kit = build();
      const M = H.hull(o);
      for (const q of o.ab.L)
        L.push({ m: kit[q.what], M: A.b3.mm(M, q.what === "barrel" ? A.b3.trs([q.x, LOW + 1.4, q.z], 0, 1, 0, -q.a) : A.b3.trs([q.x, LOW + 0.05, q.z], q.yaw, 1)) }); // prettier-ignore
    }
    if (L.length) s.world = s.world.concat(L);
    for (const q of drops) out.dot(q.p, q.r * (1 + q.t * 0.5), FOAM, Math.min(0.78, (2.6 - q.t) * 0.6), FLAT);
  };
  return {
    start,
    tick,
    scene,
    wet,
    // (for a script)
    soak: (o, w, r) => Object.assign(state(o), { wet: w, rain: r }),
    get drops() {
      return drops.length;
    },
  };
})();
