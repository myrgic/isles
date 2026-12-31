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
    airT = 0;
  const start = h => {
    H = h;
    A = h.api;
    I = h.isles;
    if (!gulls.length) flock();
  };
  // Gulls live in flocks, each about one place: over an island's shore, a rock out at sea or a wreck, and there are most of them over a wreck. That is how one finds it.
  // Each flies by itself: it has a way it goes and leans into its turns, beats its wings where it climbs and where it is slow, and sails with them held out for the rest. Now and then one lets itself fall on something it has seen in the water, or sits down on the rock for a while; and whoever comes near sends them up.
  const SMALL = 0.21,
    SPOTS = []; // {x, z, r: how wide they fly, y: how high, tops: where they can sit, n: how many}
  const flock = () => {
    SPOTS.length = gulls.length = 0;
    // (none over the volcano, where the dragon lives)
    for (const i of I.L) if (i.id !== "ember") SPOTS.push({ x: i.x, z: i.z, r: i.r * 0.95, y: 30, tops: [], n: 5 });
    for (const q of MARKS.list) SPOTS.push({ x: q.x, z: q.z, r: q.r ? 170 : 46, y: q.high || 34 + (q.how === "needle" ? 30 : 0), tops: q.tops, n: q.gulls || (q.wreck ? 9 : 4) }); // prettier-ignore
    SPOTS.sig = MARKS.list;
    SPOTS.forEach((p, k) => {
      for (let n = 0; n < p.n; n++) {
        const a = n * 2.4 + k,
          d = p.r * (0.5 + 0.5 * ((n * 0.37 + k * 0.21) % 1)),
          sits = n < p.tops.length && n % 2 === 0 ? p.tops[n] : null;
        gulls.push({
          p,
          n,
          x: sits ? sits[0] : p.x + Math.cos(a) * d,
          y: sits ? sits[1] : p.y + ((n * 7) % 5) * 4,
          z: sits ? sits[2] : p.z + Math.sin(a) * d,
          yaw: a + Math.PI / 2,
          turn: 0, // how hard it is turning
          v: sits ? 0 : 15,
          up: 0,
          round: n % 4 ? 1 : -1, // which way round it mostly goes
          want: 15 + ((n * 5) % 7), // how fast it likes to go
          low: ((n * 11) % 7) * 3,
          sits,
          t: 4 + ((n * 13) % 17),
          fall: 0,
          ph: n * 1.9 + k,
          beat: n,
          amp: 0,
          tip: 0,
          size: SMALL * (0.88 + ((n * 7) % 5) * 0.06),
        });
      }
    });
  };
  const soar = (g, dt, m) => {
    const p = g.p;
    g.t -= dt;
    if (g.sits) {
      // it looks about, and shuffles; off it goes when its time is up, or somebody comes
      g.amp += (0 - g.amp) * Math.min(1, dt * 6);
      if (Math.random() < dt * 0.35) g.yaw += rnd(1.2, -1.2);
      const d = Math.hypot(m.x - g.x, m.z - g.z);
      if (g.t < 0 || d < 48) {
        g.sits = null;
        g.v = 9;
        g.up = 7;
        g.t = rnd(40, 14);
        if (d < 48)
          for (const o of gulls) if (o.p === p && o.sits && Math.random() < 0.7) o.t = Math.min(o.t, rnd(0.7));
      }
      return;
    }
    const sea = I.SEA + SWELL.at(g.x, g.z);
    let x, z, y;
    if (g.goes) {
      // down onto its perch
      [x, y, z] = g.goes;
      const d = Math.hypot(x - g.x, z - g.z);
      if (d < 2.4 && Math.abs(y - g.y) < 3) {
        (([g.x, g.y, g.z] = g.goes), (g.sits = g.goes), (g.goes = null), (g.v = g.up = g.turn = 0), (g.t = rnd(38, 9)));
        return;
      }
      y += Math.min(9, d * 0.22);
    } else if (g.fall) {
      // it folds up and drops, takes what it saw and climbs out again
      [x, z] = g.fall;
      y = sea - 1;
      if (g.y < sea + 0.9) {
        splash(g.x, g.z, 7, 6);
        RIPPLES.poke(g.x, g.z, 1.6, 0.5);
        g.fall = 0;
        g.up = 11;
        g.v = 12;
        g.t = rnd(40, 18);
      }
    } else {
      // round about, further out and nearer in, and up and down as it likes
      const a = Math.atan2(g.x - p.x, g.z - p.z) + g.round * (0.75 + 0.35 * Math.sin(T * 0.13 + g.ph)),
        r = p.r * (0.72 + 0.34 * Math.sin(T * 0.11 + g.ph * 2.3));
      x = p.x + Math.sin(a) * r;
      z = p.z + Math.cos(a) * r;
      y = p.y + g.low + 9 * Math.sin(T * 0.19 + g.ph) + 4 * Math.sin(T * 0.53 + g.ph * 3);
      if (g.t < 0) {
        g.t = rnd(26, 9);
        const o = Math.random();
        if (o < 0.3 && p.tops.length) {
          const s = p.tops[(Math.random() * p.tops.length) | 0];
          if (!gulls.some(q => q !== g && (q.sits === s || q.goes === s)) && Math.hypot(m.x - s[0], m.z - s[2]) > 70) g.goes = s; // prettier-ignore
        } else if (o < 0.62) {
          const [u, w] = [g.x + Math.sin(g.yaw) * 26, g.z + Math.cos(g.yaw) * 26];
          if (I.h(u, w) < -6 && !MARKS.hit(u, w, 3)) g.fall = [u, w];
        } else g.round *= -1;
      }
    }
    const left = A.turn(Math.atan2(x - g.x, z - g.z) - g.yaw),
      most = g.goes ? 2.4 : g.fall ? 1.6 : 0.85;
    g.turn += (Math.max(-most, Math.min(most, left * 1.5)) - g.turn) * (1 - Math.exp(-dt * 2.6));
    g.yaw += g.turn * dt;
    const climb = Math.max(g.fall ? -34 : -9, Math.min(8, (y - g.y) * (g.fall ? 3 : 0.7)));
    g.up += (climb - g.up) * (1 - Math.exp(-dt * (g.fall ? 3.4 : 1.5)));
    // (down gives speed, up takes it)
    const fast = g.goes ? 6 + Math.min(9, Math.hypot(x - g.x, z - g.z) * 0.3) : g.want - g.up * 0.7;
    g.v += (Math.max(5, fast) - g.v) * (1 - Math.exp(-dt * 1.3));
    g.x += Math.sin(g.yaw) * g.v * dt;
    g.z += Math.cos(g.yaw) * g.v * dt;
    g.y = Math.max(sea + (g.fall ? 0.5 : 5), g.y + g.up * dt);
    // wings: hard where it climbs or lands, a few beats now and then, and else held out
    const work = g.fall ? 0 : g.goes ? 0.85 : g.up > 1.6 ? 1 : Math.sin(T * 0.8 + g.ph * 2.1) > 0.62 ? 0.75 : 0.06;
    g.amp += (work - g.amp) * (1 - Math.exp(-dt * 5));
    g.beat += dt * (3 + 8.5 * g.amp + (g.goes ? 3 : 0));
    g.tip += (Math.atan2(-g.up, g.v) * 0.8 - g.tip) * (1 - Math.exp(-dt * 5));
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
  const G = 36;
  const leap = j => {
    j.wait = 0;
    j.y = I.SEA - 0.6;
    j.v = Math.max(j.v, 12);
    jumps.push(j);
    splash(j.x, j.z, 4, 4);
    RIPPLES.poke(j.x, j.z, 2, 0.4);
  };
  const tick = dt => {
    T += dt;
    const m = A.st.me,
      o = H.g.aboard ? H.ship() : null;
    if (SPOTS.sig !== MARKS.list) flock();
    // (those whom nobody can see hang in the air till somebody can)
    if (!AWAY.on) {
      const e = A.st.free ? { x: A.st.free.eye[0], z: A.st.free.eye[2] } : m;
      for (const g of gulls) if (Math.abs(g.p.x - e.x) < 1500 && Math.abs(g.p.z - e.z) < 1500) soar(g, dt, m);
    }
    if ((jump -= dt) < 0) {
      jump = rnd(9, 3.5);
      for (let k = 0; k < 12; k++) {
        const a = rnd(TAU),
          d = rnd(95, 34),
          x = m.x + Math.cos(a) * d,
          z = m.z + Math.sin(a) * d;
        if (I.h(x, z) > -5) continue;
        // (what it can throw: so fast, so steeply. The rest is falling)
        const yaw = rnd(TAU),
          fast = rnd(23, 15),
          steep = rnd(1.25, 0.85);
        // (out at sea now and then something larger, and it doesn't stop at one)
        if (Math.min(...I.L.map(i => Math.hypot(i.x - x, i.z - z) - i.r)) > 110 && Math.random() < 0.3) {
          leap({ x, y: I.SEA - 0.6, z, yaw: H.g.aboard ? H.ship().yaw + rnd(0.5, -0.5) : yaw, u: rnd(40, 33), v: rnd(31, 25), n: "f_marlin", k: rnd(1.5, 1.2), roll: 0, spin: rnd(2.4, -2.4), flap: 0, more: 2 + ((Math.random() * 5) | 0), big: 1 }); // prettier-ignore
          H.first("marlin", "A marlin went by, mostly through the air.");
          break;
        }
        leap({ x, y: I.SEA - 0.6, z, yaw, u: Math.cos(steep) * fast, v: Math.sin(steep) * fast, n: ["f_minnow", "f_tang", "f_trout", "f_sunset"][(Math.random() * 4) | 0], k: rnd(1.5, 1), roll: 0, spin: Math.random() < 0.3 ? rnd(7, -7) : rnd(1, -1), flap: rnd(TAU), more: Math.random() < 0.35 ? 1 + ((Math.random() * 2) | 0) : 0 }); // prettier-ignore
        break;
      }
    }
    for (let k = jumps.length - 1; k >= 0; k--) {
      const j = jumps[k],
        top = I.SEA + SWELL.at(j.x, j.z);
      if (j.wait > 0) {
        // (under water, on the way to the next)
        j.wait -= dt;
        j.x += Math.sin(j.yaw) * (j.big ? 38 : 13) * dt;
        j.z += Math.cos(j.yaw) * (j.big ? 38 : 13) * dt;
        if (j.wait <= 0) I.h(j.x, j.z) > -5 ? jumps.splice(k, 1) : (jumps.splice(k, 1), leap(j));
        continue;
      }
      j.v -= G * dt;
      j.x += Math.sin(j.yaw) * j.u * dt;
      j.z += Math.cos(j.yaw) * j.u * dt;
      j.y += j.v * dt;
      j.roll += j.spin * dt;
      j.flap += dt * 26;
      // (it drips)
      if (Math.random() < dt * 22 && drops.length < 160) drops.push({ x: j.x, y: j.y, z: j.z, u: rnd(1.5, -1.5), v: j.v * 0.3, w: rnd(1.5, -1.5), t: 0, s: rnd(0.4, 0.2) }); // prettier-ignore
      if (j.v < 0 && j.y < top - 0.4) {
        // (flat on its side it makes more of it than head first)
        const flat = Math.abs(Math.sin(j.roll));
        const L = j.big ? 3 : 1;
        splash(j.x, j.z, (5 + 5 * flat) * L, (4 + 3 * flat) * (j.big ? 2 : 1));
        RIPPLES.poke(j.x, j.z, (2.2 + flat) * (j.big ? 2 : 1), (0.45 + 0.5 * flat) * L);
        if (j.more > 0)
          Object.assign(j, { more: j.more - 1, wait: rnd(0.75, 0.4), roll: 0, v: j.big ? rnd(32, 24) : rnd(17, 12) });
        else jumps.splice(k, 1);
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
        if (was < 0.02 && d.t >= 0.02) (splash(d.x, d.z, 9, 7), RIPPLES.poke(d.x, d.z, 4, 0.9));
        if (was < 1.12 && d.t >= 1.12)
          (splash(d.x + Math.sin(d.yaw) * 4, d.z + Math.cos(d.yaw) * 4, 11, 7), RIPPLES.poke(d.x, d.z, 4.4, 1.3));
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
      if (Math.hypot(x - m.x, z - m.z) < 2400) {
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
    // (feet: stride.js)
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
        const e0 = s.cam.eye;
        if (!near(g.x, g.z, A.afar(1100)) || Math.hypot(g.x - e0[0], g.y - e0[1], g.z - e0[2]) < 14) return;
        s.mons.push(
          H.thing(
            "gull" + n,
            "gull",
            V.trs([g.x, g.y, g.z], g.yaw, Array(3).fill(g.size), g.tip, g.turn * -0.75),
            null,
            {},
            [g.beat % TAU, g.sits ? -1 : g.amp],
          ),
        );
      });
    jumps.forEach((j, n) => {
      if (j.wait > 0) return;
      s.mons.push(H.thing("jump" + n, j.n, V.trs([j.x, j.y, j.z], j.yaw + 0.16 * Math.sin(j.flap), [j.k, j.k, j.k], -Math.atan2(j.v, j.u), j.roll), null, null, [j.flap % TAU, 1])); // prettier-ignore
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
              // (a throw is a parabola, and its nose follows it)
              [d.x, I.SEA - 5 + 4 * q * (1 - q) * 11, d.z],
              d.yaw,
              [0.85, 0.85, 0.85],
              -Math.atan2((1 - 2 * q) * 37, 32),
              0.12 * d.side * Math.sin(q * Math.PI),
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
    // where they are just now, for a picture: [x, y, z] of each (guide.js)
    birds: () => (H.g.tod === "night" ? [] : gulls.map(g => [g.x, g.y, g.z])),
    dolphins: () =>
      pod ? pod.L.filter(d => !d.out && d.t > 0.1 && d.t < 1.1).map(d => [d.x, 2 + 6 * Math.sin((d.t / 1.15) * Math.PI), d.z]) : [], // prettier-ignore
    get pod() {
      return pod;
    },
  };
})();
