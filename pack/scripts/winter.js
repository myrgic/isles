// Midwinter on the isles, from the 18th of December to the 6th of January: snow on whatever faces up (S.snow, src/b3dgl.js) but on Ember Rock, flakes in place of rain (weather.js), feet that leave prints, and on Hearth Isle a tree with lights and a present a day under it. Settings can keep it winter, or keep it away. land.js calls build, isles.js calls start, tick, scene, offer. Author: wingnut.
"use strict";
const WINTER = (() => {
  const TREE = PLAN.hearth.TREE,
    TIERS = [
      [4, 11.5, 11],
      [11, 9.2, 10],
      [18, 6.8, 9.5],
      [24.5, 4.6, 9],
    ],
    HUES = [
      [1, 0.35, 0.3],
      [1, 0.8, 0.35],
      [0.4, 0.8, 1],
      [0.55, 1, 0.5],
      [1, 0.5, 0.85],
    ],
    prints = [];
  let H = null,
    A = null,
    T = 0,
    open = 0;
  // (asked before there is anything else on the page: what was chosen in Settings is read where it is kept)
  let chosen;
  const on = () => {
    if (chosen === undefined) {
      chosen = 0;
      try {
        chosen = JSON.parse(localStorage.getItem(SLOTS.at(SLOTS.KEY)) || "{}").winter || 0;
      } catch (e) {}
    }
    if (chosen) return chosen > 0;
    const d = new Date(),
      n = (d.getMonth() + 1) * 100 + d.getDate();
    return n >= 1218 || n <= 106;
  };
  const day = () => {
    const d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  };
  // where a light hangs: round and down the edge of each tier
  const LIGHTS = [];
  TIERS.forEach(([y, r, h], j) => {
    const n = 13 - j * 2;
    for (let k = 0; k < n; k++)
      LIGHTS.push([
        (k / n) * Math.PI * 2 + j * 0.4,
        r * 0.93,
        y + 0.7 + Math.sin((k / n) * Math.PI * 6) * 0.5,
        (k + j) % HUES.length,
      ]);
  });
  const build = (M, I) => {
    if (!on()) return;
    const C = b3.hex,
      [x, z] = TREE;
    // (what had grown there makes room)
    for (let k = 0; k < M.v.length; k += 33) {
      const kind = M.v[k + 9];
      if ((kind > 2.5 && kind < 4.5) || (kind > 5.5 && kind < 6.5)) continue;
      if (Math.hypot(M.v[k] - x, M.v[k + 2] - z) < 13)
        for (let j = 0; j < 3; j++) for (let a = 0; a < 3; a++) M.v[k + j * 11 + a] = a === 1 ? -40 : 0;
    }
    M.stands = M.stands.filter(q => Math.hypot(q[0] - x, q[1] - z) > 13);
    const y = I.h(x, z),
      kept = M.stands.length;
    M.lathe(
      x,
      z,
      [
        [1.5, y - 1],
        [1.2, y + 5],
      ],
      9,
      C(0x5a3a26),
    );
    TIERS.forEach(([u, r, h], j) => {
      const n = 11 - j,
        P = (k, d, up) => {
          const a = (k / (n * 2)) * Math.PI * 2 + j * 0.5,
            q = k % 2 ? d * 0.8 : d;
          return [x + Math.cos(a) * q, y + up + (k % 2 ? 0.9 : 0), z - Math.sin(a) * q];
        };
      for (let k = 0; k < n * 2; k++) {
        const c = b3.mix(C(0x1f5a3c), C(0x3f8a52), ((k * 7 + j * 3) % 5) / 5);
        // (each tier in two steps, so that the snow lies on it in shelves)
        M.quad(P(k, r, u), P(k + 1, r, u), P(k + 1, r * 0.52, u + h * 0.42), P(k, r * 0.52, u + h * 0.42), c);
        M.tri(P(k, r * 0.52, u + h * 0.42), P(k + 1, r * 0.52, u + h * 0.42), [x, y + u + h, z], b3.mul(c, 1.08));
        M.tri(P(k + 1, r, u), P(k, r, u), [x, y + u + 1.2, z], b3.mul(c, 0.55));
      }
    });
    // baubles, and a star with five points
    TIERS.forEach(([u, r, h], j) => {
      const n = 8 - j;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + 0.9 + j,
          q = r * 0.74;
        M.ball(
          x + Math.cos(a) * q,
          y + u + h * 0.17,
          z + Math.sin(a) * q,
          0.85,
          0.85,
          0.85,
          C([0xd84038, 0xe8b43a, 0x3a78c8, 0xf0f0f4][(k + j) % 4]),
          { seg: 8, rows: 6, kind: 5 },
        );
      }
    });
    const s = [x, y + 35.4, z];
    for (let k = 0; k < 10; k++) {
      const P = q => {
        const a = (q / 10) * Math.PI * 2,
          r = q % 2 ? 0.95 : 2.4;
        return [s[0] + Math.sin(a) * r, s[1] + Math.cos(a) * r, s[2]];
      };
      for (const e of [-0.6, 0.6]) M.tri(P(k), P(k + 1), [s[0], s[1], s[2] + e], C(k % 2 ? 0xffd860 : 0xffeea0), 1);
    }
    // presents, more or less stacked
    const G = [
      [-6, 7.6, 3, 2.4, 0xd84038, 0xf4e8d0],
      [-2.2, 9.4, 2.2, 1.8, 0x3a78c8, 0xf0f0f4],
      [2.4, 9.0, 3.2, 2.8, 0x3e9a5a, 0xe8b43a],
      [6.6, 6.8, 2.4, 3.4, 0x8a4ac0, 0xf4e8d0],
      [8.8, 2.4, 2.8, 2.2, 0xe8b43a, 0xd84038],
      [-8.8, 2.8, 2.4, 2.6, 0xf0f0f4, 0x3a78c8],
      [2.6, 9.0, 2, 1.5, 0xe87aa0, 0xffffff, 2.8],
    ];
    G.forEach(([a, b, w, h, c, r, up = 0], k) => {
      const X = x + a,
        Z = z + b,
        Y = I.h(X, Z) - 0.15 + up,
        turn = k * 0.8;
      M.box(X, Y, Z, w, h, w, C(c), 8, 0, turn);
      M.box(X, Y, Z, w + 0.12, h + 0.12, w * 0.2, C(r), 0, 0, turn);
      M.box(X, Y, Z, w * 0.2, h + 0.12, w + 0.12, C(r), 0, 0, turn);
      for (const e of [-1, 1])
        M.box(
          X + Math.cos(turn) * e * 0.4,
          Y + h + 0.05,
          Z - Math.sin(turn) * e * 0.4,
          0.7,
          0.55,
          0.3,
          C(r),
          0,
          0,
          turn + e * 0.4,
        );
    });
    M.stands.length = kept;
    M.stands.push([x, z, 5.5], ...G.slice(0, 6).map(([a, b, w]) => [x + a, z + b, w * 0.55]));
  };
  const start = h => {
    H = h;
    A = h.api;
  };
  const near = () => Math.hypot(A.st.me.x - TREE[0], A.st.me.z - TREE[1]);
  const tick = dt => {
    T += dt;
    open = Math.max(0, open - dt);
    fly(dt);
    if (on()) {
      quarrel(dt);
      // whoever walks about near by leaves prints as well
      for (const b of A.st.herd) {
        if (b.amp < 0.5 || b.inn || b.deck || Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) > 80) continue;
        const [x, z] = b.trod || (b.trod = [b.x, b.z]);
        if (Math.hypot(b.x - x, b.z - z) < b.size * 0.26 + 0.6) continue;
        b.trod = [b.x, b.z];
        foot(b);
      }
    }
    for (let k = prints.length - 1; k >= 0; k--) if ((prints[k].t += dt) > 50) prints.splice(k, 1);
  };
  // a foot came down here, facing there
  const foot = m => {
    if (
      !on() ||
      H.isles.h(m.x, m.z) < 0.3 ||
      m.y > H.isles.h(m.x, m.z) + 1 ||
      Math.hypot(m.x - H.ember.x, m.z - H.ember.z) < H.ember.r + 6
    )
      return;
    const left = (m.left = m.left === 1 ? -1 : 1),
      w = m === A.st.me ? 1 : Math.min(1.5, m.size / 15);
    prints.push({
      x: m.x + Math.cos(m.yaw) * left * 0.9 * w,
      z: m.z - Math.sin(m.yaw) * left * 0.9 * w,
      y: m.y,
      w: m.yaw,
      k: w,
      t: 0,
    });
    if (prints.length > 170) prints.shift();
  };
  // ---- snowballs. One goes where whoever throws it looks, and a little toward the nearest one there; whoever is hit throws back
  const balls = [],
    bits = [],
    owed = [];
  const toss = (b, at) => {
    const s = b.size,
      p = [b.x + Math.sin(b.yaw) * 2.5, b.y + b.up + s * 0.72, b.z + Math.cos(b.yaw) * 2.5],
      q = at
        ? [at.x, at.y + at.up + at.size * 0.6, at.z]
        : [b.x + Math.sin(b.yaw) * 42, b.y + 3, b.z + Math.cos(b.yaw) * 42],
      d = Math.hypot(q[0] - p[0], q[2] - p[2]),
      t = Math.max(0.28, d / 62);
    balls.push({ p, v: [(q[0] - p[0]) / t, (q[1] - p[1]) / t + 26 * t, (q[2] - p[2]) / t], by: b, t: 0 });
    SOUND.pop();
  };
  const mark = b =>
    [A.st.me, ...A.st.herd]
      .filter(
        o =>
          o !== b &&
          Math.hypot(o.x - b.x, o.z - b.z) < 66 &&
          Math.abs(A.turn(Math.atan2(o.x - b.x, o.z - b.z) - b.yaw)) < 0.65,
      )
      .sort((o, q) => Math.hypot(o.x - b.x, o.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
  // the arm goes back, and a moment later the ball goes off
  const wound = [];
  const wind = (b, at) => {
    b.act = "throw";
    b.actK = 0.01;
    b.stop = false;
    wound.push({ b, at, t: 0.3 });
  };
  let arm = 0,
    spat = 20;
  // now and then two of them fall out, for no reason
  const quarrel = dt => {
    if ((spat -= dt) > 0) return;
    spat = 25 + Math.random() * 45;
    const m = A.st.me,
      L = A.st.herd.filter(
        b =>
          !b.guest &&
          !b.inn &&
          !b.fishing &&
          !b.act &&
          !b.path &&
          !b.talk &&
          !b.held &&
          !b.hold &&
          Math.hypot(b.x - m.x, b.z - m.z) < 110 &&
          Math.hypot(b.x - H.ember.x, b.z - H.ember.z) > 70,
      );
    if (!L.length || H.away()) return;
    const b = H.pick(L),
      o = A.st.herd.filter(
        o =>
          o !== b &&
          !o.guest &&
          !o.inn &&
          Math.hypot(o.x - b.x, o.z - b.z) < 50 &&
          Math.hypot(o.x - b.x, o.z - b.z) > 7,
      )[0];
    if (!o) return;
    b.yaw = b.want = Math.atan2(o.x - b.x, o.z - b.z);
    b.hold = 2;
    wind(b, o);
  };
  const cast = () => {
    if (arm > 0) return;
    arm = 0.6;
    wind(A.st.me, mark(A.st.me));
    if (!H.S.firsts.snowball) {
      H.S.firsts.snowball = 1;
      H.log("Threw the first snowball.");
    }
  };
  const splat = (p, n = 14) => {
    for (let k = 0; k < n; k++)
      bits.push({
        p: p.slice(),
        v: [(Math.random() - 0.5) * 16, Math.random() * 11, (Math.random() - 0.5) * 16],
        t: 0,
      });
    SOUND.plop(p[0], p[2], 0.35);
  };
  const fly = dt => {
    arm = Math.max(0, arm - dt);
    for (let k = wound.length - 1; k >= 0; k--)
      if ((wound[k].t -= dt) < 0) {
        const { b, at } = wound.splice(k, 1)[0];
        if (b.act !== "throw") continue;
        b.stop = true;
        toss(b, at);
      }
    for (let k = balls.length - 1; k >= 0; k--) {
      const b = balls[k];
      b.t += dt;
      b.v[1] -= 52 * dt;
      for (let a = 0; a < 3; a++) b.p[a] += b.v[a] * dt;
      const o = [A.st.me, ...A.st.herd].find(
        o =>
          o !== b.by &&
          Math.hypot(o.x - b.p[0], o.z - b.p[2]) < Math.max(2.4, o.r) + 0.6 &&
          b.p[1] > o.y + o.up - 0.5 &&
          b.p[1] < o.y + o.up + o.size + 1,
      );
      if (o) {
        splat(b.p);
        if (o === A.st.me) {
          if (Math.random() < 0.5) H.say(o, H.fresh(H.words.lines.snowhit));
        } else {
          H.say(o, o.guest ? H.pick(o.guest.say) : H.fresh(H.words.lines.snowhit));
          H.face(o, b.by);
          if (o.act === "sleep") o.stop = true;
          // (nobody who fishes puts the rod down for it, nor does the owl)
          if (!o.guest && !o.fishing && owed.length < 3 && (b.by === A.st.me || Math.random() < 0.6)) {
            o.hold = 2.6;
            owed.push({ o, at: b.by, t: 1.1 + Math.random() * 0.8 });
          }
        }
      }
      const g = Math.max(H.isles.h(b.p[0], b.p[2]), H.isles.SEA);
      if (!o && b.p[1] < g) splat([b.p[0], g + 0.2, b.p[2]], 8);
      if (o || b.p[1] < g || b.t > 4) balls.splice(k, 1);
    }
    for (let k = owed.length - 1; k >= 0; k--)
      if ((owed[k].t -= dt) < 0) {
        const { o, at } = owed.splice(k, 1)[0],
          m = at;
        if (!A.st.herd.includes(o) || o.act === "sit" || Math.hypot(o.x - m.x, o.z - m.z) > 90) continue;
        if (m === A.st.me ? H.g.aboard || WYRM.up || SWIM.on || INDOORS.inside : !A.st.herd.includes(m) || m.inn)
          continue;
        o.yaw = o.want = Math.atan2(m.x - o.x, m.z - o.z);
        // (one in three is a bad shot)
        wind(o, Math.random() < 0.35 ? { x: m.x + 5, y: m.y, z: m.z + 4, up: 0, size: 4 } : m);
      }
    for (let k = bits.length - 1; k >= 0; k--) {
      const q = bits[k];
      if ((q.t += dt) > 0.6) {
        bits.splice(k, 1);
        continue;
      }
      q.v[1] -= 40 * dt;
      for (let a = 0; a < 3; a++) q.p[a] += q.v[a] * dt;
    }
  };
  // to throw from: ashore, out in the snow
  const throws = () => {
    const m = A.st.me;
    return on() && !m.act && H.isles.h(m.x, m.z) > 0.2 && Math.hypot(m.x - H.ember.x, m.z - H.ember.z) > H.ember.r + 6
      ? ["Throw a snowball", cast]
      : null;
  };
  const offer = () => (on() && near() < 17 && H.S.present !== day() && !H.away() ? ["Open a present", unwrap] : null);
  const unwrap = () => {
    H.S.present = day();
    open = 3;
    const t = H.gift(),
      m = A.st.me;
    A.strike(m, "cheer");
    SOUND.chime();
    if (t) H.toast("It's under Create. There's another here tomorrow.", null, t.name + "!");
    else H.toast(H.pick(H.words.presents), null, "A present");
    H.log(t ? "Opened a present: " + t.name.toLowerCase() + "." : "Opened a present under the tree.");
    H.wish("A present under the tree");
    H.keep();
  };
  const scene = (s, out) => {
    if (!on()) return;
    s.snow = [H.ember.x, H.ember.z, H.ember.r * 1.25, 1];
    for (const p of prints)
      for (const e of [-0.45, 0.35])
        out.dot(
          [p.x + Math.sin(p.w) * e * p.k, p.y + 0.3, p.z + Math.cos(p.w) * e * p.k],
          (e > 0 ? 0.85 : 0.65) * p.k,
          [0.6, 0.69, 0.9],
          0.75 * Math.min(1, (50 - p.t) / 15),
          { s: 1, add: 0, lie: 1 },
        );
    for (const b of balls) {
      out.dot(b.p, 1.25, [0.5, 0.6, 0.85], 1, { s: 1, add: 0 });
      out.dot([b.p[0], b.p[1] + 0.2, b.p[2]], 0.95, [0.98, 0.99, 1], 1, { s: 1, add: 0 });
    }
    for (const q of bits) out.dot(q.p, 0.55 * (1 - q.t), [0.97, 0.98, 1], 1 - q.t / 0.6, { s: 0, add: 0 });
    const d = near();
    if (d > 330) return;
    const [x, z] = TREE,
      y = H.isles.h(x, z);
    LIGHTS.forEach(([a, r, u, c], k) => {
      const f = 0.55 + 0.45 * Math.sin(T * 1.6 + k * 2.1);
      out.dot([x + Math.cos(a) * r, y + u, z - Math.sin(a) * r], 0.62, HUES[c], 0.55 + 0.45 * f, { s: 0, add: 0.6 });
      if (d < 140) out.dot([x + Math.cos(a) * r, y + u, z - Math.sin(a) * r], 1.9, HUES[c], 0.2 * f, { s: 0, add: 1 });
    });
    if (H.dark()) out.lamp([x, y + 13, z + 9], 48, [1.3, 0.85, 0.5], 0.9);
    if (open > 0)
      for (let k = 0; k < 40; k++) {
        const q = 1 - open / 3,
          a = k * 2.4,
          r = (3 + (k % 7)) * q * 1.8;
        out.dot(
          [x + 1 + Math.cos(a) * r, y + 3 + (7 + (k % 5) * 2) * Math.sin(q * 3) - q * q * 6, z + 11 + Math.sin(a) * r],
          0.5,
          HUES[k % 5],
          1 - q,
          { s: 1 },
        );
      }
  };
  return { on, build, start, tick, foot, offer, throws, scene, wind, TREE, prints, balls };
})();
