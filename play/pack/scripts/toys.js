// Things that do something when you come near: a beach ball on Palm Cay that everybody kicks, and the crystals and mushrooms of Lantern Reef, which each have a note. No button: walk into it. isles.js calls start, put, tick, scene; land.js says where the crystals grew (I.bells). Author: wingnut.
"use strict";
const TOYS = (() => {
  const TAU = Math.PI * 2,
    R = 2.6,
    // five notes, low to high, twice over: whatever is walked into goes with what was
    NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.26, 783.99, 880];
  let H = null,
    A = null,
    T = 0,
    ball = null,
    mesh = null,
    bells = [],
    hung = null, // (the list of land.js that they are from)
    rings = [];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const build = () => {
    const M = new B3Mesh(),
      hx = b3.hex,
      C = [0xf2483c, 0xfff8ea, 0x3f8fe0, 0xfff8ea, 0xf6c23c, 0xfff8ea].map(hx),
      n = 24,
      m = 12;
    M.seed = b3.rnd(2);
    const P = (i, j) => {
      const a = (i / n) * TAU,
        b = (j / m) * Math.PI;
      return [Math.sin(b) * Math.cos(a) * R, Math.cos(b) * R, Math.sin(b) * Math.sin(a) * R];
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
        M.quad(
          ...q,
          j === 0 || j === m - 1 ? C[1] : C[Math.floor((i / n) * 6)],
          0,
          -1,
          q.map(p => b3.norm(p)),
        );
      }
    return { m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) };
  };
  const home = () => {
    const [x, z] = H.isles.from(H.palm, PLAN.palm.BALL);
    ball = {
      x,
      y: A.high(x, z) + R,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      q: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      up: 0,
      best: 0,
      touch: 0,
      idle: 0,
      sink: 0,
    };
  };
  // rolled by so much: turned about the line across its way
  const roll = (q, x, z) => {
    const l = Math.hypot(x, z);
    if (l < 1e-5) return q;
    const a = l / R,
      ux = z / l,
      uz = -x / l,
      c = Math.cos(a),
      s = Math.sin(a),
      d = 1 - c,
      m = [c + ux * ux * d, -uz * s, ux * uz * d, uz * s, c, -ux * s, ux * uz * d, ux * s, c + uz * uz * d];
    return mm3(m, q);
  };
  const kick = (b, hard, me) => {
    const dx = ball.x - b.x,
      dz = ball.z - b.z,
      l = Math.hypot(dx, dz) || 1,
      // (a friend kicks it to somebody, and mostly to you)
      // (and yours goes to a friend, if one is about where you kick it)
      mate =
        me &&
        A.st.herd
          .filter(
            o => !o.inn && dist(o, ball) < 60 && Math.abs(A.turn(Math.atan2(o.x - ball.x, o.z - ball.z) - b.yaw)) < 0.7,
          )
          .sort((p, q) => dist(p, ball) - dist(q, ball))[0],
      to = me
        ? mate
        : Math.random() < 0.7
          ? A.st.me
          : H.pick(A.st.herd.filter(o => o !== b && dist(o, ball) < 60)) || A.st.me,
      a = to
        ? Math.atan2(to.x - ball.x, to.z - ball.z) + (Math.random() - 0.5) * 0.5
        : Math.atan2(dx / l, dz / l) * 0.6 + b.yaw * 0.4,
      ux = to ? Math.sin(a) : dx / l,
      uz = to ? Math.cos(a) : dz / l;
    // (as hard as it takes to get there)
    if (to) hard = clamp(dist(to, ball) * 0.75, 13, 27);
    ball.vx = ux * hard;
    ball.vz = uz * hard;
    ball.vy = 9 + hard * 0.42;
    ball.last = b;
    ball.idle = 0;
    ball.sink = 0;
    // how often it has been kept up: a touch in the air, or as it comes off the ground
    if (ball.y - A.high(ball.x, ball.z) > R + 1.2) {
      ball.up++;
      if (ball.up > 1 && dist(ball, A.st.me) < 90) {
        SOUND.tone(NOTES[Math.min(9, ball.up - 2)], "chimes", 0.6);
        ball.say = [ball.up + (ball.up > 9 ? "!!" : ball.up > 4 ? "!" : ""), T];
        if (ball.up > (H.S.kept || 0)) H.S.kept = ball.up;
        if (ball.up === 10) H.first("kept", "Ten without touching the sand", "Kept the beach ball up ten times");
      }
    } else ball.up = 1;
    if (dist(ball, A.st.me) < 90) SOUND.thump(0.9);
    if (me && navigator.vibrate) navigator.vibrate(12);
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      home();
    },
    get ball() {
      return ball;
    },
    tick: d => {
      T += d;
      const m = A.st.me,
        on = !m.deck;
      // ---- the ball
      if (dist(m, H.palm) < H.palm.r + 70) {
        const b = ball,
          g = A.high(b.x, b.z),
          wet = H.isles.h(b.x, b.z) < H.sea;
        b.touch -= d;
        b.idle += d;
        b.vy -= 38 * d;
        b.x += b.vx * d;
        b.y += b.vy * d;
        b.z += b.vz * d;
        const low = (wet ? H.sea - 0.4 : g) + R;
        if (b.y < low) {
          b.y = low;
          if (b.vy < -6) {
            if (dist(b, m) < 70) wet ? SOUND.plop(b.x, b.z, 0.4) : SOUND.thump(Math.min(0.7, -b.vy / 40));
            b.vy *= -0.58;
          } else b.vy = 0;
          if (b.up && b.vy < 9) b.up = 0;
          const f = Math.exp(-d * (wet ? 1.6 : 1.15));
          b.vx *= f;
          b.vz *= f;
          // downhill, and with the swell back to the sand
          if (!wet) {
            b.vx -= ((A.high(b.x + 1, b.z) - A.high(b.x - 1, b.z)) / 2) * 26 * d;
            b.vz -= ((A.high(b.x, b.z + 1) - A.high(b.x, b.z - 1)) / 2) * 26 * d;
          } else {
            const l = dist(b, H.palm) || 1;
            b.vx += ((H.palm.x - b.x) / l) * 7 * d;
            b.vz += ((H.palm.z - b.z) / l) * 7 * d;
          }
        }
        b.q = roll(b.q, b.vx * d, b.vz * d);
        // off the trees
        for (const [x, z, r] of A.st.land.stands) {
          if (r < 0.8 || b.y > g + 14) continue;
          const dx = b.x - x,
            dz = b.z - z,
            l = Math.hypot(dx, dz);
          if (l < r + R && l > 0.01) {
            const u = [dx / l, dz / l],
              v = b.vx * u[0] + b.vz * u[1];
            b.x = x + u[0] * (r + R);
            b.z = z + u[1] * (r + R);
            if (v < 0) {
              b.vx -= 1.6 * v * u[0];
              b.vz -= 1.6 * v * u[1];
            }
          }
        }
        if (dist(b, H.palm) > H.palm.r + 45) home();
        // whoever is in its way
        if (b.touch < 0) {
          for (const o of on ? [m, ...A.st.herd] : A.st.herd) {
            if (o.act === "sleep" || o.inn || o.deck || Math.abs(b.y - (o.y + o.size * 0.4)) > o.size * 0.75) continue;
            if (dist(o, b) > o.r + R + 0.7) continue;
            const me = o === m,
              v = me ? Math.max(0, o.amp) * (o.run > 0.5 ? 27 : 19) : 0;
            // (somebody standing about gives it back; somebody who walks sends it on)
            if (me && v < 4 && Math.hypot(b.vx, b.vz) < 5) continue;
            kick(o, me ? Math.max(15, v) : 17 + Math.random() * 9, me);
            b.touch = 0.28;
            break;
          }
        }
        // a friend who sees it coming goes to meet it
        if (Math.hypot(b.vx, b.vz) > 2 || b.idle < 6)
          for (const o of A.st.herd) {
            if (o.guest || o.act || o.inn || o.hold > 0.3 || o === b.last || dist(o, b) > 42 || dist(o, b) < 3)
              continue;
            if (H.free(o) && !(o.path && o.path.length) && Math.random() < d * 4)
              H.send(o, [b.x + b.vx * 0.5, b.z + b.vz * 0.5]);
          }
      }
      // ---- the crystals
      const L = H.isles.bells || [];
      if (dist(m, H.reef) < H.reef.r + 10) {
        // (a new list each time the land is made: as many as before may stand elsewhere, changes.js)
        if (hung !== L) {
          hung = L;
          bells = L.map(([x, z, s, c], i) => ({ x, z, s, c, n: NOTES[(i * 7) % 10], in: 0 }));
        }
        const who = on ? [m, ...A.st.herd] : A.st.herd;
        for (const b of bells) {
          const near = who.some(o => Math.abs(o.x - b.x) < 9 && dist(o, b) < 3.2 + b.s * 1.6 + o.r);
          if (near && !b.in) {
            SOUND.tone(b.n, "chimes", clamp(1 - dist(b, m) / 80) * 0.9);
            rings.push({ b, t: 0 });
          }
          b.in = near;
        }
      }
      for (const r of rings) r.t += d;
      rings = rings.filter(r => r.t < 1.3);
    },
    scene: (s, out) => {
      const m = A.st.me;
      if (ball && dist(m, ball) < 200) {
        if (!mesh) mesh = build();
        const q = ball.q,
          g = Math.max(A.high(ball.x, ball.z), H.sea);
        s.world = s.world.concat({
          m: mesh.m,
          M: [q[0], q[3], q[6], 0, q[1], q[4], q[7], 0, q[2], q[5], q[8], 0, ball.x, ball.y, ball.z, 1],
        });
        // (where it will come down)
        if (ball.y > g + R + 1.5)
          out.dot([ball.x, g + 0.3, ball.z], R * 0.9, [0.05, 0.08, 0.12], 0.35, { lie: 1, s: 1 });
        if (ball.say && T - ball.say[1] < 0.9 && ball.say[0]) {
          const u = (T - ball.say[1]) / 0.9;
          for (let i = 0; i < 8; i++)
            out.dot(
              [ball.x + Math.cos(i * 0.785) * (R + u * 4), ball.y + Math.sin(i * 0.785) * (R + u * 4), ball.z],
              0.7 * (1 - u),
              [1, 0.9, 0.4],
              1 - u,
              { s: 2 },
            );
        }
      }
      for (const { b, t } of rings) {
        const u = t / 1.3,
          y = A.high(b.x, b.z);
        out.dot([b.x, y + 0.5, b.z], 2 + u * 11, b.c, 0.8 * (1 - u), { s: 6, lie: 1, add: 0.4 });
        out.dot([b.x, y + 4 * b.s, b.z], 7 * b.s * (1 - u * 0.5), b.c, 0.55 * (1 - u), { s: 0, add: 1 });
        for (let i = 0; i < 7; i++)
          out.dot(
            [
              b.x + Math.cos(i * 0.9 + b.x) * (1.5 + u * 3),
              y + 3 + u * (9 + (i % 3) * 3),
              b.z + Math.sin(i * 0.9 + b.x) * (1.5 + u * 3),
            ],
            0.6 * (1 - u),
            b.c,
            1 - u,
            { s: 2, add: 0.4 },
          );
      }
    },
  };
})();
