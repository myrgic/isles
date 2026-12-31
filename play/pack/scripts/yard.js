// The palm of Handhold (builtin/handhold): where one's own hands have something to do, and where the next thing for them is tried out first. Coconuts lie on a table: a fist takes one, and an open hand throws it, as hard as it was going. A ring goes slowly round over the beach, to throw them through. Five bells hang from a rail, and ring as hard as they are struck, by a hand or a coconut.
// Without a headset the same is there by a button: throw the next one the way one looks, strike the bells.
// A new thing to try: a line in `near` if a fist takes it, or in `touch` if it is struck; HEADSET.hand says where the hands are and how fast they go. Everybody has their own: friends don't see each other's throws yet. Author: wingnut.
"use strict";
const YARD = (() => {
  const { add, sub, mul, len, norm, trs } = b3,
    TAU = Math.PI * 2,
    R = 1.25,
    FALL = 62,
    NOTES = [523.25, 587.33, 659.25, 783.99, 880];
  let H = null,
    A = null,
    T = 0,
    i = null, // the island, when it is there
    nuts = [],
    bells = [],
    hoop = null,
    M = null, // what it looks like
    row = 0, // how many in a row went through
    was = {};
  const at = (u, v, up = 0) => {
    const [x, z] = H.isles.from(i, [u, v]);
    return [x, A.high(x, z) + up, z];
  };
  // (over the ground itself: to whoever walks there the top of the table is ground as well)
  const home = k => {
    const [x, z] = H.isles.from(i, [-30 + (k % 2 ? 0.9 : -0.9), -5.2 + k * 2.1]);
    return [x, H.isles.h(x, z) + 8.3 + R * 0.8, z];
  };
  // (it may be moved, taken away or brought by a friend while one plays)
  const place = () => {
    const q = H.isles.L.find(q => q.name === "Handhold") || null,
      key = q && [q.x, q.z, q.dx].join();
    if (key === was.key) return;
    was.key = key;
    i = q;
    nuts = [];
    bells = [];
    if (!i) return;
    for (let k = 0; k < 6; k++) nuts.push({ k, p: null, v: [0, 0, 0], a: k, w: 0, by: null, rest: true, t: 0 });
    for (let k = 0; k < 5; k++) bells.push({ k, p: null, s: 0, sv: 0, t: 9 });
    hoop = { a: 0, p: [0, 0, 0], n: [0, 0, 1], lit: 0 };
  };
  const mesh = f => {
    const m = new B3Mesh();
    m.seed = b3.rnd(5);
    f(m);
    return A.R.mesh(Float32Array.from(m.v), new Float32Array((m.v.length / 11) * 3));
  };
  const make = () => {
    const hx = b3.hex;
    M = {
      nut: mesh(m => {
        m.ball(0, 0, 0, R, R * 1.12, R, hx(0x7a4c2c), { seg: 10, rows: 7 });
        for (const [x, z] of [[0.35, 0.3], [-0.38, 0.28], [0, -0.42]]) m.ball(x, R * 0.98, z, 0.2, 0.14, 0.2, hx(0x2c1a10), { seg: 6, rows: 4 }); // prettier-ignore
      }),
      bell: NOTES.map((_, k) =>
        mesh(m => {
          const s = 1.5 - k * 0.13,
            c = hx([0xe8a03c, 0xf0b44c, 0xf4c45c, 0xf8d470, 0xfce088][k]);
          m.lathe(0, 0, [[0.25, 0], [0.9, -0.5], [1.05, -1.7], [1.5, -2.5], [1.62, -2.7]].map(([r, y]) => [r * s, y * s]), 14, c, { sides: 2 }); // prettier-ignore
          m.ball(0, -2.6 * s, 0, 0.4 * s, 0.4 * s, 0.4 * s, hx(0x6c4a22), { seg: 7, rows: 5 });
        }),
      ),
      ring: mesh(m => {
        const N = 26;
        for (let k = 0; k < N; k++) {
          const a = (k / N) * TAU;
          m.ball(Math.cos(a) * 6, Math.sin(a) * 6, 0, 0.85, 0.85, 0.7, hx(k % 2 ? 0xff7a5c : 0xfff2dc), {
            seg: 7,
            rows: 5,
          });
        }
      }),
    };
  };
  const near1 = () => !!i && Math.hypot(A.st.me.x - i.x, A.st.me.z - i.z) < 420;
  const ring = (b, hard, by) => {
    if (b.t < 0.12) return;
    b.t = 0;
    b.sv += by * (4 + hard * 5);
    SOUND.tone(NOTES[b.k], "chimes", Math.min(1, 0.25 + hard * 0.35));
  };
  const through = n => {
    row++;
    hoop.lit = 1;
    n.won = true;
    SOUND.find(Math.min(6, 2 + row));
    H.toast(row > 1 ? row + " in a row!" : "Through it!", "Handhold");
  };
  const tick = dt => {
    T += dt;
    place();
    if (!near1()) return;
    // the ring goes round over the beach, up and down
    hoop.a += dt * 0.35;
    hoop.p = at(24 + 10 * Math.sin(hoop.a), 24 * Math.sin(hoop.a * 0.6), 0);
    hoop.p[1] = 21 + 5 * Math.sin(hoop.a * 1.7);
    hoop.n = norm([i.dx, 0, i.dz]);
    hoop.lit = Math.max(0, hoop.lit - dt);
    for (const b of bells) {
      b.p = at(-20, 20 + b.k * 4, 0);
      b.p[1] = at(-12, 26)[1] + 17.6;
      b.t += dt;
      b.sv += (-60 * b.s - 1.6 * b.sv) * dt;
      b.s += b.sv * dt;
    }
    // hands: what they are at rings, if they go fast enough; what they hold goes with them
    const hands = {};
    for (const s of ["left", "right"]) {
      const h = (hands[s] = HEADSET.on ? HEADSET.hand(s) : null);
      if (!h) continue;
      const v = len(h.v);
      for (const b of bells)
        if (v > 0.5 && b.t > 0.25 && len(sub(h.at, [b.p[0], b.p[1] - 2.4, b.p[2]])) < 2.9) (ring(b, Math.min(2.5, v), h.v[0] * i.dx + h.v[2] * i.dz > 0 ? 1 : -1), HEADSET.buzz(s, 0.6, 25)); // prettier-ignore
    }
    for (const n of nuts) {
      if (n.by) {
        const h = hands[n.by];
        if (h && h.grip) {
          n.p = add(h.at, mul(h.d, 0.9));
          n.v = h.v;
          continue;
        }
        // let go: as fast as the hand went, and a little for the wrist
        n.v = h ? mul(h.v, HEADSET.unit * 1.45) : [0, 0, 0];
        n.w = len(n.v) * 0.3;
        n.by = null;
        n.rest = n.won = false;
        n.t = 0;
        if (len(n.v) > 14) SOUND.whoosh();
      }
      if (n.rest) {
        n.p = home(n.k);
        continue;
      }
      n.t += dt;
      n.a += n.w * dt;
      for (let c = 0; c < 2; c++) {
        const d = dt / 2,
          o = n.p;
        n.v[1] -= FALL * d;
        n.p = add(o, mul(n.v, d));
        const a = b3.dot(sub(o, hoop.p), hoop.n),
          b = b3.dot(sub(n.p, hoop.p), hoop.n);
        if (!n.won && a * b < 0 && len(sub(n.p, hoop.p)) < 5.8) through(n);
        for (const q of bells) {
          const m = [q.p[0], q.p[1] - 2.4, q.p[2]];
          if (len(sub(n.p, m)) < 2.8) (ring(q, 1.6, b3.dot(n.v, hoop.n) > 0 ? 1 : -1), (n.v = mul(n.v, -0.35)));
        }
        const y = A.high(n.p[0], n.p[2]) + R;
        if (n.p[1] < y && y > 0) {
          n.p[1] = y;
          if (n.v[1] < -9) SOUND.tap();
          n.v = [n.v[0] * 0.72, n.v[1] < -6 ? -n.v[1] * 0.42 : 0, n.v[2] * 0.72];
          n.w *= 0.7;
        } else if (n.p[1] < 0.4 && y <= R) {
          if (n.wet === undefined || T - n.wet > 1) (SOUND.plop(n.p[0], n.p[2]), (n.wet = T));
          n.p[1] = 0.4;
          n.v = mul(n.v, 0.2);
          n.v[1] = 0;
        }
      }
      // (it is back on the table by and by)
      if (n.t > 7) {
        if (!n.won) row = 0;
        n.rest = true;
      }
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    tick,
    // a fist was made there: is something for it to take?
    takes: (side, p) => {
      if (!near1()) return false;
      const n = nuts.filter(n => n.p && !n.by).sort((a, b) => len(sub(a.p, p)) - len(sub(b.p, p)))[0];
      if (!n || len(sub(n.p, p)) > 4.2) return false;
      n.by = side;
      n.v = [0, 0, 0];
      return true;
    },
    // is a hand about something that it could take or strike? For whoever wants no menu in the way
    about: p => near1() && (nuts.some(n => n.p && !n.by && len(sub(n.p, p)) < 4.2) || bells.some(b => b.p && len(sub(b.p, p)) < 6)), // prettier-ignore
    offer: o => {
      if (!near1() || HEADSET.on) return;
      const m = A.st.me,
        by = (p, r) => p && Math.hypot(p[0] - m.x, p[2] - m.z) < r,
        n = nuts.find(n => n.rest);
      if (n && by(home(2), 17))
        o.act = Object.assign(["Throw a coconut", () => {
          const a = A.st.yaw,
            t = Math.max(0.12, 0.5 - A.st.pitch * 0.6);
          n.p = [m.x, m.y + m.size * 0.8, m.z];
          n.v = [-Math.sin(a) * Math.cos(t) * 66, Math.sin(t) * 66, -Math.cos(a) * Math.cos(t) * 66];
          n.w = 12;
          n.rest = n.won = false;
          n.t = 0;
          A.strike(m, "throw");
          SOUND.whoosh();
        }], { on: { x: home(2)[0], y: home(2)[1] - 6, z: home(2)[2], size: 12, spot: true } }); // prettier-ignore
      else if (bells[2] && by(bells[2].p, 15))
        o.act = Object.assign(["Ring the bells", () => bells.forEach((b, k) => setTimeout(() => ring(b, 1, 1), k * 190))], { on: { x: bells[2].p[0], y: bells[2].p[1] - 8, z: bells[2].p[2], size: 16, spot: true } }); // prettier-ignore
    },
    scene: s => {
      if (!near1() || !nuts.length || !nuts[0].p) return;
      if (!M) make();
      const yaw = Math.atan2(i.dx, i.dz),
        L = nuts.map(n => ({ m: M.nut, M: trs(n.p, n.a, 1, n.rest ? 0.3 * Math.sin(n.k * 9) : n.a) }));
      for (const b of bells) L.push({ m: M.bell[b.k], M: trs(b.p, yaw, 1, b.s * 0.35) });
      const k = 1 + hoop.lit * 0.25;
      L.push({ m: M.ring, M: trs(hoop.p, yaw, [k, k, k]) });
      s.world = s.world.concat(L);
    },
    get state() {
      return { i, nuts, bells, hoop, row };
    },
  };
})();
