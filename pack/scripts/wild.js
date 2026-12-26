// What lives round the isles and wants nothing from anybody: gulls over the shores, fish that jump, dolphins beside a ship with way on her, and the water a bow throws up. All of it is for the eye; nothing is kept and nothing is sent to friends. isles.js calls start, tick, scene. Author: wingnut.
"use strict";
const WILD = (() => {
  const TAU = Math.PI * 2,
    rnd = (a, b = 0) => b + Math.random() * (a - b);
  let H = null,
    A = null,
    T = 0,
    I = null,
    jump = 4,
    pod = null,
    podIn = 14;
  const jumps = [],
    drops = [],
    gulls = [],
    air = [],
    dust = [],
    rockets = [],
    UP = 1.5,
    HUES = [
      [1, 0.45, 0.4],
      [1, 0.8, 0.35],
      [0.45, 1, 0.75],
      [0.5, 0.75, 1],
      [0.9, 0.5, 1],
      [1, 0.95, 0.85],
    ];
  let stroke = 0,
    next = 8,
    volley = 4,
    airT = 0,
    foot = 0;
  const start = h => {
    H = h;
    A = h.api;
    I = h.isles;
    if (!gulls.length) flock();
  };
  const flock = () => {
    gulls.length = 0;
    // two to an island, but none over the volcano, where the dragon lives
    I.L.forEach((i, n) => {
      if (i.id !== "ember")
        for (let k = 0; k < 2; k++)
          gulls.push({
            i,
            r: i.r * (0.62 + k * 0.42),
            y: 31 + ((n * 7 + k * 5) % 13),
            w: (k ? -1 : 1) * (0.16 + ((n * 3 + k) % 4) * 0.02),
            a: n * 1.7 + k * 2.6,
            ph: n + k,
            amp: 0,
            live: {},
          });
    });
  };
  const splash = (x, z, n, up) => {
    for (let k = 0; k < n && drops.length < 160; k++) {
      const a = rnd(TAU),
        s = rnd(up * 0.5, 1);
      drops.push({
        x,
        y: I.SEA + 0.2,
        z,
        u: Math.cos(a) * s,
        v: rnd(up, up * 0.4),
        w: Math.sin(a) * s,
        t: 0,
        s: rnd(0.95, 0.4),
      });
    }
    H.ripple([x, 0, z]);
  };
  const tick = dt => {
    T += dt;
    const m = A.st.me,
      o = H.g.aboard ? H.ship() : null;
    for (const g of gulls) {
      g.a += g.w * dt;
      const flap = Math.sin(T * 0.5 + g.ph * 2.1) > 0.25;
      g.amp += ((flap ? 1 : 0.08) - g.amp) * (1 - Math.exp(-dt * 3));
      g.beat = (g.beat || 0) + dt * (flap ? 9 : 2);
    }
    if ((jump -= dt) < 0) {
      jump = rnd(9, 3.5);
      for (let k = 0; k < 12; k++) {
        const a = rnd(TAU),
          d = rnd(95, 34),
          x = m.x + Math.cos(a) * d,
          z = m.z + Math.sin(a) * d;
        if (I.h(x, z) > -5) continue;
        jumps.push({
          x,
          z,
          yaw: rnd(TAU),
          t: 0,
          n: ["f_minnow", "f_tang", "f_trout", "f_sunset"][(Math.random() * 4) | 0],
          k: rnd(1.5, 1),
        });
        splash(x, z, 5, 5);
        break;
      }
    }
    for (let k = jumps.length - 1; k >= 0; k--) {
      const j = jumps[k];
      if ((j.t += dt) > 0.9) {
        splash(j.x + Math.sin(j.yaw) * 7, j.z + Math.cos(j.yaw) * 7, 6, 5);
        jumps.splice(k, 1);
      }
    }
    // dolphins like company that hurries
    if (!pod) {
      if (o && o.v > 24 && H.ships[o.kind].room) podIn -= dt;
      if (podIn < 0) {
        podIn = rnd(80, 40);
        pod = {
          t: 0,
          L: [0, 1, 2].map(k => ({
            side: k === 1 ? -1 : 1,
            along: 4 + k * 9,
            t: -k * 0.55,
            up: 0,
            x: 0,
            z: 0,
            live: {},
          })),
        };
        H.first("dolphins", "Dolphins came along for a while.");
      }
    } else {
      pod.t += dt;
      const gone = !o || o.v < 12 || pod.t > 26;
      for (const d of pod.L) {
        if (o) {
          const q = H.ships[o.kind],
            c = Math.cos(o.yaw),
            s = Math.sin(o.yaw),
            u = d.side * (q.wide + 7),
            x = o.x + c * u + s * d.along,
            z = o.z - s * u + c * d.along;
          const k = pod.t < 0.1 ? 1 : 1 - Math.exp(-dt * 5);
          d.x += (x - d.x) * k;
          d.z += (z - d.z) * k;
          d.yaw = o.yaw;
        }
        const was = d.t;
        d.t += dt;
        const P = 2.1;
        if (d.t > P) {
          d.t -= P;
          if (gone || I.h(d.x, d.z) > -6) d.out = true;
        }
        if (d.out) continue;
        if (was < 0.02 && d.t >= 0.02) splash(d.x, d.z, 9, 7);
        if (was < 1.12 && d.t >= 1.12) splash(d.x + Math.sin(d.yaw) * 4, d.z + Math.cos(d.yaw) * 4, 11, 7);
      }
      if (pod.L.every(d => d.out)) pod = null;
    }
    // the oars go in, once a stroke
    if (o && o.kind === "rowboat" && Math.abs(o.v) > 4) {
      const k = Math.floor((H.time() * 2.6) / TAU + 0.25);
      if (k !== stroke) {
        stroke = k;
        const c = Math.cos(o.yaw),
          s = Math.sin(o.yaw);
        for (const e of [-1, 1]) {
          const x = o.x + c * e * 14.5 - s * 1,
            z = o.z - s * e * 14.5 - c * 1;
          H.ring(x, z);
          for (let n = 0; n < 3; n++)
            drops.push({ x, y: I.SEA + 0.3, z, u: rnd(4, -4), v: rnd(7, 3), w: rnd(4, -4), t: 0, s: rnd(0.55, 0.3) });
        }
        SOUND.plop(o.x, o.z, 0.45);
      }
    }
    // after dark Wingnut lets off what is left over. From Loose End, but it is seen from everywhere
    if (H.g.tod === "night" && (next -= dt) < 0) {
      next = rockets.length ? rnd(1.6, 0.5) : rnd(1, 0.3);
      if (--volley <= 0) {
        volley = 3 + ((Math.random() * 5) | 0);
        next = rnd(75, 30);
      }
      const i = I.L.find(i => i.id === "loose"),
        [x, z] = I.from(i, [PLAN.loose.FLARES, rnd(16, -16)]);
      if (Math.hypot(x - m.x, z - m.z) < 860) {
        rockets.push({
          x,
          z,
          y0: I.h(x, z) + 2,
          y: 62 + rnd(26),
          t: 0,
          h: (Math.random() * HUES.length) | 0,
          n: 34 + ((Math.random() * 26) | 0),
          k: rnd(0.8, 0.3),
          dx: rnd(14, -14),
          dz: rnd(14, -14),
          s: Math.random() * 99,
        });
        SOUND.whistle(x, z);
      }
    }
    for (let k = rockets.length - 1; k >= 0; k--) {
      const r = rockets[k],
        was = r.t;
      r.t += dt;
      if (was < UP && r.t >= UP) SOUND.boom(r.x + r.dx, r.z + r.dz);
      if (r.t > UP + 2.3) rockets.splice(k, 1);
    }
    // feet: what they stand on is heard, and flies up behind whoever runs
    if (
      (H.g.riding === null || DECK.at) &&
      !WYRM.up &&
      m.amp > 0.3 &&
      !m.up &&
      m.act !== "climb" &&
      (!o || (DECK.at && !DECK.at.nest))
    ) {
      const k = Math.floor((m.ph / Math.PI) % 2);
      if (k !== foot) {
        foot = k;
        const i = I.at(m.x, m.z, 1.8),
          e = i ? I.out(i, m.x, m.z) : 1,
          wet = !o && m.y < I.SEA - 0.1,
          kind = wet
            ? "water"
            : o || (i && m.y > 0.5 && I.h(m.x, m.z) < 0.2)
              ? "wood"
              : i && i.id === "ember"
                ? "rock"
                : e < 0.76 && i.id !== "palm"
                  ? "grass"
                  : "sand";
        WINTER.foot(m);
        SOUND.step(kind, m.run > 0.5);
        if (wet) {
          H.ring(m.x, m.z);
          for (let n = 0; n < 4; n++)
            drops.push({
              x: m.x,
              y: I.SEA + 0.3,
              z: m.z,
              u: rnd(5, -5),
              v: rnd(8, 4),
              w: rnd(5, -5),
              t: 0,
              s: rnd(0.6, 0.3),
            });
        } else if (m.run > 0.6 && (WINTER.on() || kind === "sand" || kind === "rock"))
          for (let n = 0; n < 3; n++)
            dust.push({
              x: m.x - Math.sin(m.yaw) * 1.6 + rnd(0.8, -0.8),
              y: m.y + 0.4,
              z: m.z - Math.cos(m.yaw) * 1.6 + rnd(0.8, -0.8),
              u: -Math.sin(m.yaw) * rnd(5, 1) + rnd(1.5, -1.5),
              w: -Math.cos(m.yaw) * rnd(5, 1) + rnd(1.5, -1.5),
              t: 0,
              c: WINTER.on() ? [0.95, 0.97, 1] : kind === "rock" ? [0.42, 0.36, 0.36] : [0.96, 0.88, 0.68],
            });
      }
    }
    for (let k = dust.length - 1; k >= 0; k--) {
      const p = dust[k];
      if ((p.t += dt) > 0.55) dust.splice(k, 1);
      else {
        p.x += p.u * dt;
        p.z += p.w * dt;
        p.y += 2.2 * dt;
      }
    }
    // under the wings: two threads of air when she hurries, and spray when she skims the sea
    const w = WYRM.up ? WYRM.b : null;
    if (w && w.fly) {
      const c = Math.cos(w.yaw),
        s = Math.sin(w.yaw);
      if (w.v > 38 && (airT -= dt) < 0) {
        airT = 0.04;
        for (const e of [-1, 1])
          air.push({
            x: w.x + c * e * 17 - s * 6,
            y: w.y + 13 - e * Math.sin(w.roll) * 15,
            z: w.z - s * e * 17 - c * 6,
            t: 0,
          });
      }
      if (w.y < 7 && w.v > 20 && I.h(w.x, w.z) < -4) {
        w.spray = (w.spray || 0) + dt * w.v * 0.8;
        while (w.spray > 1) {
          w.spray--;
          const e = Math.random() < 0.5 ? 1 : -1;
          if (drops.length < 160)
            drops.push({
              x: w.x + c * e * rnd(9, 2) - s * 8,
              y: I.SEA + 0.3,
              z: w.z - s * e * rnd(9, 2) - c * 8,
              u: c * e * rnd(10, 4) - s * 6,
              v: rnd(11, 5),
              w: -s * e * rnd(10, 4) - c * 6,
              t: 0,
              s: rnd(1.4, 0.6),
            });
        }
      }
    }
    for (let k = air.length - 1; k >= 0; k--) if ((air[k].t += dt) > 0.75) air.splice(k, 1);
    // what the bow throws up
    if (o && o.v > 15) {
      const q = H.ships[o.kind],
        c = Math.cos(o.yaw),
        s = Math.sin(o.yaw);
      o.spray = (o.spray || 0) + dt * o.v * 0.55;
      while (o.spray > 1) {
        o.spray--;
        const e = Math.random() < 0.5 ? 1 : -1,
          u = e * q.wide * rnd(0.62, 0.25),
          l = q.long * rnd(0.86, 0.6);
        if (drops.length < 160)
          drops.push({
            x: o.x + c * u + s * l,
            y: I.SEA + 0.3,
            z: o.z - s * u + c * l,
            u: c * e * rnd(9, 4) + s * o.v * 0.45,
            v: rnd(8, 3.5) * (0.5 + o.v / 60),
            w: -s * e * rnd(9, 4) + c * o.v * 0.45,
            t: 0,
            s: rnd(1.3, 0.5),
          });
      }
    }
    for (let k = drops.length - 1; k >= 0; k--) {
      const p = drops[k];
      p.t += dt;
      p.v -= 26 * dt;
      p.x += p.u * dt;
      p.y += p.v * dt;
      p.z += p.w * dt;
      if (p.y < I.SEA) drops.splice(k, 1);
    }
  };
  const scene = (s, out) => {
    const V = A.b3,
      m = A.st.me,
      near = (x, z, d) => Math.hypot(x - m.x, z - m.z) < d;
    if (H.g.tod !== "night")
      gulls.forEach((g, n) => {
        const x = g.i.x + Math.cos(g.a) * g.r,
          z = g.i.z + Math.sin(g.a) * g.r * 0.8,
          e = Math.sign(g.w);
        const e0 = s.cam.eye;
        if (!near(x, z, 230) || Math.hypot(x - e0[0], g.y - e0[1], z - e0[2]) < 48) return;
        const y = g.y + Math.sin(T * 0.4 + g.ph) * 3;
        s.mons.push(
          H.thing(
            "gull" + n,
            "gull",
            V.trs([x, y, z], Math.atan2(-Math.sin(g.a) * e, Math.cos(g.a) * 0.8 * e), [0.42, 0.42, 0.42], 0, -0.3 * e),
            null,
            {},
            [g.beat % TAU, g.amp],
          ),
        );
      });
    jumps.forEach((j, n) => {
      const q = j.t / 0.9,
        y = I.SEA - 1.5 + Math.sin(q * Math.PI) * 6;
      s.mons.push(
        H.thing(
          "jump" + n,
          j.n,
          V.trs(
            [j.x + Math.sin(j.yaw) * 7 * q, y, j.z + Math.cos(j.yaw) * 7 * q],
            j.yaw,
            [j.k, j.k, j.k],
            -Math.cos(q * Math.PI) * 1.0,
          ),
        ),
      );
    });
    if (pod)
      pod.L.forEach((d, n) => {
        if (d.out || d.t < 0 || d.t > 1.2) return;
        const q = d.t / 1.2;
        s.mons.push(
          H.thing(
            "dolphin" + n,
            "dolphin",
            V.trs(
              [d.x, I.SEA - 5 + Math.sin(q * Math.PI) * 10.5, d.z],
              d.yaw,
              [0.85, 0.85, 0.85],
              -Math.cos(q * Math.PI) * 0.85,
            ),
          ),
        );
      });
    for (const r of rockets) {
      if (r.t < UP) {
        const q = r.t / UP,
          e = 1 - (1 - q) ** 2;
        for (let k = 0; k < 7; k++) {
          const w = Math.max(0, e - k * 0.028);
          out.dot(
            [r.x + r.dx * w, r.y0 + (r.y - r.y0) * w, r.z + r.dz * w],
            1.3 - k * 0.13,
            [1, 0.85, 0.5],
            0.95 - k * 0.12,
            { s: 0, add: 0.8 },
          );
        }
        continue;
      }
      const q = (r.t - UP) / 2.3,
        e = 1 - Math.exp(-q * 4.2),
        c = HUES[r.h],
        c2 = HUES[(r.h + 2) % HUES.length],
        X = r.x + r.dx,
        Z = r.z + r.dz;
      if (q < 0.07) out.dot([X, r.y, Z], 17, [1, 0.97, 0.88], 0.65 * (1 - q / 0.07), { s: 0, add: 0.9 });
      for (let k = 0; k < r.n; k++) {
        // evenly over a ball, each with a tail behind it
        const h = 1 - (2 * (k + 0.5)) / r.n,
          a = k * 2.39996 + r.s,
          w = Math.sqrt(1 - h * h),
          R = (33 + 12 * r.k) * (k % 3 ? 1 : 0.62),
          col = k % 3 ? c : c2,
          f = (1 - q) * (q > 0.55 ? 0.55 + 0.45 * Math.sin(r.t * 40 + k * 2.4) : 1);
        for (let n = 0; n < 3; n++) {
          const g = e - n * 0.045 * (1 - q);
          out.dot(
            [X + Math.cos(a) * w * R * g, r.y + h * R * g - q * q * 17, Z + Math.sin(a) * w * R * g],
            (2.7 - n * 0.55) * (1 - q * 0.45),
            col,
            f * (0.95 - n * 0.28),
            { s: 0, add: 0.85 },
          );
        }
      }
      if (q < 0.5) out.lamp([X, r.y * 0.45, Z], 90, c, 1.3 * (1 - q * 2));
    }
    for (const p of dust) out.dot([p.x, p.y, p.z], 0.7 + p.t * 2.6, p.c, 0.62 * (1 - p.t / 0.55), { s: 1 });
    for (const p of air) out.dot([p.x, p.y, p.z], 0.75 * (1 - p.t), [1, 1, 1], 0.5 * (1 - p.t / 0.75), { s: 0 });
    for (const p of drops) out.dot([p.x, p.y, p.z], p.s, [0.93, 0.98, 1], 0.85 * Math.min(1, 1.6 - p.t), { s: 0 });
  };
  return {
    flock,
    start,
    tick,
    scene,
    call: () => (podIn = -1),
    rockets,
    get pod() {
      return pod;
    },
  };
})();
