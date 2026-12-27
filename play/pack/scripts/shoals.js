// Fish, each with a head of its own. Every one of them sees those about it and no further: it keeps off them, goes the way they go, and doesn't want to be alone. Out of that come shoals; nobody leads them. They swim as fish do, a few strokes and a glide, and lean into a turn. What frightens one frightens the next a moment later; whoever keeps still for a while is looked at.
// Vroku wrote the first of these, long ago and for other islands. For a script: SHOALS.list. Author: wingnut.
"use strict";
const SHOALS = (() => {
  const TAU = Math.PI * 2,
    TOUCH = matchMedia("(pointer:coarse)").matches,
    ALL = TOUCH ? 26 : 52,
    REACH = 140;
  let H = null,
    A = null,
    I = null,
    T = 0,
    still = 0,
    L = [], // {n, S: its kind of life, F: [fish], to: where they would like to go}
    ids = 0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = (dt, k) => 1 - Math.exp(-dt * k),
    rnd = (a, b) => a + Math.random() * (b - a);
  // three ways to live. In a shoal: many, small, close together, soon frightened. In a band: a few, not so near. Alone: large, slow, not easily put out. And a hunter is alone as well, but wants something
  const WAYS = {
      shoal: { many: [13, 20], near: 5, see: 16, go: 7.5, dash: 31, bold: 1.15, turn: 3.8, beat: 1.35 },
      band: { many: [4, 8], near: 7.5, see: 26, go: 6.5, dash: 27, bold: 0.8, turn: 2.5, beat: 1 },
      lone: { many: [1, 2], near: 12, see: 40, go: 5, dash: 22, bold: 0.45, turn: 1.4, beat: 0.7 },
      hunt: { many: [1, 1], near: 14, see: 60, go: 9, dash: 40, bold: 0.3, turn: 1.7, beat: 0.8 },
    },
    // who lives how, and how large he is drawn. Those who walk, stand or are thrown away don't swim about
    KINDS = {
      f_minnow: ["shoal", 0.42], f_clown: ["shoal", 0.5], f_tang: ["shoal", 0.62], f_ember: ["shoal", 0.55], f_frost: ["shoal", 0.55], f_sunset: ["shoal", 0.6],
      f_puffer: ["band", 0.6], f_trout: ["band", 0.75], f_koi: ["band", 0.75], f_cog: ["band", 0.6], f_rain: ["band", 0.65], f_horse: ["band", 0.4], f_squid: ["band", 0.75],
      f_moon: ["lone", 0.85], f_golden: ["lone", 0.95], f_ray: ["lone", 1.25], f_sun: ["lone", 1.5], f_ghost: ["lone", 0.9], f_cat: ["lone", 0.85], f_eel: ["lone", 0.8],
      f_pike: ["hunt", 0.95], f_sword: ["hunt", 1.25], f_hammer: ["hunt", 1.3], f_marlin: ["hunt", 1.3],
    }, // prettier-ignore
    // (nothing in the sea is as fast)
    MARLIN = { go: 12, dash: 56, turn: 1.9 };
  // (the ground is asked for very often: by squares of three units, and kept)
  const beds = new Map(),
    bed = (i, j) => {
      const k = i * 8192 + j;
      let y = beds.get(k);
      if (y === undefined) {
        if (beds.size > 9000) beds.clear();
        beds.set(k, (y = SWIM.bed(i * 3, j * 3)));
      }
      return y;
    },
    deep = (x, z) => {
      const i = Math.floor(x / 3),
        j = Math.floor(z / 3),
        u = x / 3 - i,
        v = z / 3 - j;
      return (
        (bed(i, j) * (1 - u) + bed(i + 1, j) * u) * (1 - v) + (bed(i, j + 1) * (1 - u) + bed(i + 1, j + 1) * u) * v
      );
    },
    count = () => L.reduce((n, s) => n + s.F.length, 0);
  // (hungry: somebody who hunts, whether there is room or not)
  const come = (on, hungry) => {
    const a = Math.random() * TAU,
      d = rnd(70, 105),
      x = on.x + Math.sin(a) * d,
      z = on.z + Math.cos(a) * d,
      b = deep(x, z);
    if (b > I.SEA - 8) return;
    const i = I.at(x, z, 1.9),
      K = H.words.fish.filter(f => KINDS[f.id] && (!f.at || f.at.includes(i ? i.like || i.id : "sea")) && !L.some(s => s.n === f.id)); // prettier-ignore
    if (!K.length) return;
    // (the common ones more often; and a hunter only where there is something to hunt, and one at a time)
    const prey = L.some(s => s.S.name === "shoal"),
      busy = L.some(s => s.S.name === "hunt"),
      Q = K.filter(f => (hungry ? KINDS[f.id][0] === "hunt" : KINDS[f.id][0] !== "hunt") && !(hungry && (!prey || busy))).map(f => [f, Math.random() ** (1 / (KINDS[f.id][0] === "hunt" ? f.w * 2.2 : KINDS[f.id][0] === "shoal" ? f.w * 1.6 : f.w))]); // prettier-ignore
    if (!Q.length) return;
    const f = Q.sort((p, q) => q[1] - p[1])[0][0],
      [way, large] = KINDS[f.id],
      S = Object.assign({ name: way, size: large }, WAYS[way], f.id === "f_marlin" ? MARLIN : null),
      n = Math.min(hungry ? 1 : ALL - count(), Math.round(rnd(...S.many) * (TOUCH && S.many[1] > 8 ? 0.6 : 1)));
    if (n < 1) return;
    const y = clamp(rnd(b + 4, I.SEA - 5), Math.max(b + 3, on.y - 26), I.SEA - 4),
      w = a + Math.PI + rnd(-0.7, 0.7);
    L.push({
      n: f.id,
      S,
      to: [on.x, y, on.z],
      t: rnd(6, 14),
      F: Array.from({ length: n }, () => ({
        id: ids++,
        p: [x + rnd(-6, 6), y + rnd(-2, 2), z + rnd(-6, 6)],
        v: [Math.sin(w) * S.go, 0, Math.cos(w) * S.go],
        yaw: w,
        tip: 0,
        roll: 0,
        ph: Math.random() * TAU,
        amp: 0.5,
        // (no two alike: how large, how quick, how nervous)
        k: S.size * rnd(0.84, 1.16),
        own: rnd(0.88, 1.14),
        beat: rnd(0, 1),
        push: 1,
        fear: 0,
        was: 0,
      })),
    });
  };
  // whoever they had better not be near: [x, y, z, how far off they mind, how much]
  const foes = on => {
    const E = [[on.x, on.y, on.z, 13 + on.v * 0.55, 1]],
      w = ABYSS.whale;
    if (w) E.push([w.x, w.y, w.z, 34, 0.8]);
    if (LURK.now === "deep") E.push([on.x, on.y, on.z, 200, 1.6]);
    // (whoever hunts: while he only goes about they keep an eye on him, when he comes they are gone)
    for (const s of L)
      if (s.S.name === "hunt")
        for (const f of s.F) E.push([...f.p, s.mood === "strike" ? 27 : 13, s.mood === "strike" ? 1.3 : 0.45, f]);
    return E;
  };
  const swim = (s, f, dt, on, E) => {
    const S = s.S,
      p = f.p,
      w = [0, 0, 0],
      add = (x, y, z, k) => ((w[0] += x * k), (w[1] += y * k), (w[2] += z * k));
    // ---- the others: those it can see, and it can't see behind it
    let n = 0,
      cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0, scare = 0; // prettier-ignore
    const v = Math.hypot(...f.v) || 1,
      hx = f.v[0] / v,
      hy = f.v[1] / v,
      hz = f.v[2] / v;
    for (const o of s.F) {
      if (o === f) continue;
      const x = o.p[0] - p[0],
        y = o.p[1] - p[1],
        z = o.p[2] - p[2],
        d = Math.hypot(x, y, z) || 0.01;
      if (d > S.see) continue;
      if (d < S.near) add(-x / d, -y / d, -z / d, (1 - d / S.near) * 2.6);
      if ((x * hx + y * hy + z * hz) / d < -0.55) continue;
      n++;
      cx += x;
      cy += y;
      cz += z;
      ax += o.v[0];
      ay += o.v[1];
      az += o.v[2]; // prettier-ignore
      // (a fright goes from one to the next, a little less each time)
      if (o.was > scare) scare = o.was;
    }
    if (n) {
      const c = Math.hypot(cx, cy, cz) || 1,
        a = Math.hypot(ax, ay, az) || 1;
      add(cx / c, cy / c, cz / c, 0.62 * clamp(c / n / S.see + 0.25));
      add(ax / a, ay / a, az / a, 1.05);
    }
    if (scare > 0.35) f.fear = Math.max(f.fear, scare * 0.9 - 0.06);
    // ---- what it is afraid of, and what it wonders about
    for (const [x, y, z, r, much, who] of E) {
      if (who && (who === f || S.name === "hunt" || S.name === "lone")) continue;
      const dx = p[0] - x,
        dy = p[1] - y,
        dz = p[2] - z,
        d = Math.hypot(dx, dy, dz) || 0.01,
        far = r * S.bold;
      if (d > far) continue;
      const k = 1 - d / far;
      f.fear = Math.min(1, Math.max(f.fear, k * 1.6 * much));
      // (not straight away but past, to the side it is on already: so a shoal opens round whoever comes, and closes behind)
      const side = Math.sign(dx * hz - dz * hx) || 1;
      add(dx / d, (dy / d) * 0.5, dz / d, 3.4 * k * much);
      add((dz / d) * -side, 0, (dx / d) * side, 1.3 * k * much);
    }
    if (still > 3.5 && f.fear < 0.1 && S.name !== "hunt") {
      const dx = on.x - p[0],
        dy = on.y - p[1],
        dz = on.z - p[2],
        d = Math.hypot(dx, dy, dz) || 1;
      if (d < 60) {
        // (round whoever hangs there, at a distance, and nearer the longer nothing happens)
        const R = Math.max(9, 20 - still * 0.9) / S.bold,
          k = clamp((d - R) / 12, -1, 1) * 0.9;
        add(dx / d, (dy / d) * 0.8, dz / d, k);
        add(-dz / d, 0, dx / d, 0.5);
      }
    }
    // ---- where they were going anyway
    const tx = s.to[0] - p[0],
      ty = s.to[1] - p[1],
      tz = s.to[2] - p[2],
      td = Math.hypot(tx, ty, tz) || 1;
    add(tx / td, ty / td, tz / td, S.name === "hunt" ? (s.mood === "strike" ? 4 : 1.4) : 0.42);
    if (s.mood === "strike") f.fear = Math.max(f.fear, 0.9);
    f.beat += dt * rnd(0.6, 1.4);
    add(Math.sin(f.beat * 0.9 + f.id), 0.25 * Math.sin(f.beat * 0.6 + f.id * 2), Math.cos(f.beat * 0.7 + f.id), 0.16);
    // ---- the ground, what rises before it, and the top
    const look = 5 + v * 0.75,
      g = deep(p[0], p[2]),
      a1 = deep(p[0] + hx * look, p[2] + hz * look),
      up = Math.max(g, a1) + 3 - p[1];
    if (up > -4) add(0, 1, 0, clamp((up + 4) / 5, 0, 3));
    if (a1 > I.SEA - 7) {
      // (too shallow there: to whichever side it is deeper)
      const l = deep(p[0] + hz * look, p[2] - hx * look),
        r = deep(p[0] - hz * look, p[2] + hx * look),
        q = l < r ? 1 : -1;
      add(hz * q, 0, -hx * q, 4);
      add(-hx, 0, -hz, 1.6);
    }
    if (s.leap && p[1] > I.SEA - 4 && f.s > 24) {
      const v0 = Math.min(44, f.s);
      f.out = rnd(1.5, 4) * (Math.random() < 0.5 ? -1 : 1);
      f.v = [hx * v0 * 0.72, rnd(22, 28), hz * v0 * 0.72];
      s.leap = 0;
      return void SWIM.burst(p[0], p[2], 2);
    }
    if (p[1] > I.SEA - 5 && !s.leap) add(0, -1, 0, clamp((p[1] - I.SEA + 5) / 2.5, 0, 3));
    // ---- a few strokes, and a glide; in a fright nothing but strokes
    f.fear = Math.max(0, f.fear - dt * 0.42);
    f.was += (f.fear - f.was) * ease(dt, 9);
    f.cycle = (f.cycle || Math.random() * 3) + dt * S.beat * (0.8 + f.fear * 2);
    // (what it wants is weighed over a moment: many small wishes would have it tremble between them. Quicker when it is frightened)
    f.wish = f.wish || w.slice();
    for (let i = 0; i < 3; i++) w[i] = f.wish[i] += (w[i] - f.wish[i]) * ease(dt, 4.5 + 9 * f.fear);
    const c = f.cycle % 3,
      turn = Math.hypot(w[0], w[2]) > 0.1 ? A.turn(Math.atan2(w[0], w[2]) - f.yaw) : 0,
      push = f.fear > 0.25 ? 1 : c < 1.5 || Math.abs(turn) > 0.7 ? 1 : 0.12;
    f.push += (push - f.push) * ease(dt, 6);
    // ---- it can only go where its nose points, and turn so fast; slower it turns tighter
    const quick = S.turn * f.own * (1 + 1.7 * f.fear),
      by = clamp(turn * 2.6, -quick, quick);
    f.w = (f.w || 0) + (by - (f.w || 0)) * ease(dt, 7);
    f.yaw += f.w * dt;
    const wl = Math.hypot(w[0], w[1], w[2]) || 1,
      rise = s.leap ? 0.95 : clamp((w[1] / wl) * 1.1, -0.75, 0.75);
    f.tip += (rise - f.tip) * ease(dt, 2.4 + 3 * f.fear);
    f.roll += (clamp(-f.w * 0.2, -0.65, 0.65) - f.roll) * ease(dt, 5);
    // (pushed by the tail, held by the water, which holds the harder the faster one goes)
    const top = (S.go + (S.dash - S.go) * f.fear) * f.own,
      drag = 1.5 / top;
    f.s = f.s === undefined ? v : f.s;
    f.s = Math.max(0.6, f.s + (f.push * 1.5 * top - drag * f.s * f.s - 0.12 * f.s) * dt * (1 + f.fear * 1.5));
    const u = Math.cos(f.tip) * f.s,
      to = [Math.sin(f.yaw) * u, Math.sin(f.tip) * f.s, Math.cos(f.yaw) * u];
    // (it slides a little to the outside of a turn before the water has it again)
    for (let i = 0; i < 3; i++) f.v[i] += (to[i] - f.v[i]) * ease(dt, 6.5);
    for (let i = 0; i < 3; i++) p[i] += f.v[i] * dt;
    {
      // (held off the ground and the top softly)
      const y = clamp(p[1], g + 1.1, I.SEA - 2.2);
      p[1] += (y - p[1]) * ease(dt, 12);
    }
    // (the tail beats as fast as it has to, but no faster than one can see it beat)
    const beat = (2.2 + f.s * 0.62) * (0.35 + 0.65 * f.push) * (0.75 / Math.max(0.55, f.k));
    f.ph += dt * (beat < 14 ? beat : 14 + 8 * (1 - Math.exp((14 - beat) / 8)));
    f.amp += (0.22 + 0.62 * f.push + 0.35 * f.fear + 0.18 * Math.min(1, Math.abs(f.w)) - f.amp) * ease(dt, 7);
  };
  // ---- a hunter. He goes round a shoal at a distance, picks the one that is furthest from the rest, comes through at full speed, overshoots, and has to come about. He never gets one: they are quicker to turn than he is
  const middle = s => [0, 1, 2].map(j => s.F.reduce((q, f) => q + f.p[j], 0) / s.F.length);
  const hunt = (s, dt, on) => {
    const f = s.F[0];
    s.t -= dt;
    let P = L.find(q => q === s.prey);
    if (!P || !P.F.length) {
      P = s.prey = L.filter(q => q.S.name === "shoal").sort((a, b) => Math.hypot(a.F[0].p[0] - f.p[0], a.F[0].p[2] - f.p[2]) - Math.hypot(b.F[0].p[0] - f.p[0], b.F[0].p[2] - f.p[2]))[0]; // prettier-ignore
      s.mood = "stalk";
    }
    if (!P) {
      if (s.t < 0) ((s.t = 9), (s.to = [f.p[0] + rnd(-70, 70), clamp(f.p[1] + rnd(-10, 10), deep(f.p[0], f.p[2]) + 6, I.SEA - 6), f.p[2] + rnd(-70, 70)])); // prettier-ignore
      return;
    }
    const c = middle(P),
      d = Math.hypot(c[0] - f.p[0], c[1] - f.p[1], c[2] - f.p[2]);
    if (s.mood === "strike") {
      const m = s.mark,
        e = m ? Math.hypot(m.p[0] - f.p[0], m.p[1] - f.p[1], m.p[2] - f.p[2]) : 0;
      if (m && e > 9 && s.t > 0) s.to = [0, 1, 2].map(j => m.p[j] + m.v[j] * Math.min(0.6, e / 60));
      else {
        // (past, and straight on for as long as his way carries him. A marlin near the top goes through it)
        s.to = [0, 1, 2].map(j => f.p[j] + f.v[j] * 1.6);
        s.mood = "past";
        s.t = rnd(1.1, 1.8);
        if (s.n === "f_marlin" && f.p[1] > I.SEA - 24) s.leap = 1;
      }
    } else if (s.mood === "past") {
      if (s.leap) s.to = [f.p[0] + f.v[0], I.SEA + 14, f.p[2] + f.v[2]];
      if (s.t < 0 && !f.out) ((s.mood = "stalk"), (s.t = rnd(6, 13)), (s.leap = 0));
    } else {
      // round them, a little below or above, and slowly nearer
      const a = Math.atan2(f.p[0] - c[0], f.p[2] - c[2]) + 0.75,
        R = 24 + Math.max(0, s.t) * 1.6;
      s.to = [c[0] + Math.sin(a) * R, clamp(c[1] - 3, deep(f.p[0], f.p[2]) + 4, I.SEA - 5), c[2] + Math.cos(a) * R];
      if (s.t < 0 && d < 48) {
        s.mood = "strike";
        s.t = 2.6;
        s.mark = P.F.slice().sort((p, q) => Math.hypot(q.p[0] - c[0], q.p[2] - c[2]) - Math.hypot(p.p[0] - c[0], p.p[2] - c[2]))[0]; // prettier-ignore
      }
    }
  };
  // out of the water: from here it falls like anything else
  const fly = (s, f, dt) => {
    f.v[1] -= 34 * dt;
    for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt;
    f.tip = Math.atan2(f.v[1], Math.hypot(f.v[0], f.v[2]));
    f.roll += f.out * dt;
    f.ph += dt * 20;
    f.amp = 1.2;
    if (f.v[1] < 0 && f.p[1] < I.SEA - 1.5) {
      SWIM.burst(f.p[0], f.p[2], 2.4);
      f.out = 0;
      f.roll = 0;
      f.s = Math.hypot(...f.v) * 0.5;
      f.yaw = Math.atan2(f.v[0], f.v[2]);
      f.v = f.v.map(v => v * 0.5);
      s.leap = Math.random() < 0.45 ? 1 : 0;
    }
  };
  const tick = (dt, on, under) => {
    if (!on) return;
    T += dt;
    still = on.v < 2.5 && under ? still + dt : 0;
    for (let k = L.length - 1; k >= 0; k--) {
      const s = L[k];
      s.F = s.F.filter(f => Math.hypot(f.p[0] - on.x, f.p[2] - on.z) < REACH);
      if (!s.F.length) L.splice(k, 1);
    }
    const calm = LURK.now !== "deep";
    if (calm && L.length < (TOUCH ? 3 : 5) && count() < ALL - 4 && Math.random() < dt * (L.length ? 0.6 : 4)) come(on);
    if (calm && L.some(s => s.S.name === "shoal") && !L.some(s => s.S.name === "hunt") && Math.random() < dt / 16)
      come(on, true);
    const E = foes(on),
      // (a slow picture is made up for in two steps, or they would shoot past each other)
      n = dt > 0.034 ? 2 : 1;
    for (const s of L) {
      if (s.S.name !== "hunt" && (s.t -= dt) < 0) {
        s.t = rnd(7, 16);
        for (let k = 0; k < 8; k++) {
          const a = Math.random() * TAU,
            d = rnd(15, 75),
            x = on.x + Math.sin(a) * d,
            z = on.z + Math.cos(a) * d,
            b = deep(x, z);
          if (b > I.SEA - 9) continue;
          s.to = [x, clamp(b + rnd(4, 22), b + 3, I.SEA - 5), z];
          break;
        }
      }
      if (s.S.name === "hunt") hunt(s, dt, on);
      for (let k = 0; k < n; k++) for (const f of s.F) f.out ? fly(s, f, dt / n) : swim(s, f, dt / n, on, E);
    }
  };
  const scene = (s, at) => {
    const V = A.b3;
    for (const q of L) {
      const K = A.kindOf(q.n);
      for (const f of q.F) {
        if (Math.hypot(f.p[0] - at.x, f.p[2] - at.z) > 125) continue;
        const z = f.k,
          // (their nods along with the tail)
          yaw = f.yaw + 0.09 * f.amp * Math.sin(f.ph + 2.4);
        // (each in its own point of its own stroke, every picture: worked out in steps they stood still and jerked)
        const pose = A.monPose(q.n, {
          ph: f.ph % TAU,
          amp: clamp(f.amp, 0, 1.3),
          run: 0,
          t: 0,
          id: 0,
          yaw: 0,
          fine: 1,
        });
        s.mons.push({ who: "shoal" + f.id, name: q.n, pose, M: V.trs(f.p, yaw, [z, z, z], -f.tip, f.roll), pal: K.pal, palKey: q.n, flash: q.n === "f_marlin" ? [0.35, 0.75, 1, 0.34 * clamp(f.fear * 1.2 - 0.2)] : [1, 1, 1, 0], ink: K.ink, tint: null, shut: false }); // prettier-ignore
      }
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      I = h.isles;
      L = [];
      beds.clear();
    },
    tick,
    scene,
    clear: () => (L = []),
    get list() {
      return L;
    },
  };
})();
