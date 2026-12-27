// What is put out on the isles is carried there: held up over the head, a ring on the ground to show where it would go, and set down with a thump. What stands about can be picked up again. isles.js calls start, take, tick, scene, offer. Author: wingnut.
"use strict";
const CARRY = (() => {
  let H = null,
    A = null,
    T = 0,
    now = null, // {t: what it is, k: how large, turn, part, at: where it is in the air, from, u: how far it has come up}
    down = [], // what is on its way to the ground
    puff = [],
    still = 0;
  const ease = t => t * t * (3 - 2 * t),
    clamp = v => Math.max(0, Math.min(1, v));
  const part = (t, k) => A.R.parts([["area", 0, 0, 0, k, 0, A.sceneryOf(t)]])[0],
    drop = p => A.R.dropParts([p]);
  // over the head, and it lags a little behind him
  const above = () => {
    const m = A.st.me;
    return [m.x, m.y + (m.up || 0) + m.size * 1.02 + Math.abs(Math.sin(m.ph)) * 0.5 * m.amp, m.z];
  };
  // where it would stand: out in front, or as near to that as there is room
  const spot = () => {
    const m = A.st.me,
      r = Math.max(1.2, A.st.props.length ? now.r : now.r) + m.r + 2.4;
    for (const d of [0, 0.35, -0.35, 0.7, -0.7]) {
      const x = m.x + Math.sin(m.yaw + d) * r,
        z = m.z + Math.cos(m.yaw + d) * r;
      if (H.fits(x, z, now.r)) return { x, z, ok: true };
    }
    return { x: m.x + Math.sin(m.yaw) * r, z: m.z + Math.cos(m.yaw) * r, ok: false };
  };
  const hold = v => {
    const m = A.st.me;
    m.ways = Object.assign({ reach: 0, glad: 0, low: 0, look: 0, lean: 0 }, m.ways, { hold: v });
  };
  // up it goes: out of the pack, or off the ground
  const take = (t, k, from) => {
    if (now) away();
    const m = A.st.me,
      q = A.sceneryOf(t);
    now = {
      t,
      k,
      turn: Math.PI,
      part: part(t, k),
      r: from ? from.r : H.reach(q, k),
      from: from
        ? [from.x, A.high(from.x, from.z), from.z]
        : [m.x + Math.sin(m.yaw) * 4, m.y + 2, m.z + Math.cos(m.yaw) * 4],
      u: 0,
      off: !!from,
      yaw: from ? from.yaw : m.yaw + Math.PI,
      at: null,
      sway: [0, 0],
    };
    SOUND.whoosh();
  };
  const lift = p => {
    A.st.props.splice(A.st.props.indexOf(p), 1);
    A.replant();
    if (H.theirs()) H.asks("lift", { a: [p.name, p.x, p.z] });
    take(p.name, p.size, p);
  };
  const away = () => {
    if (!now) return;
    drop(now.part);
    now = null;
    hold(0);
    SOUND.pop();
    H.keep();
  };
  const put = () => {
    const s = now && now.u >= 1 && spot();
    if (!s) return;
    if (!s.ok) {
      SOUND.sad();
      H.toast(FLEET.whose(s.x, s.z) ? FLEET.whose(s.x, s.z) + " says what stands here." : "No room just here.");
      return;
    }
    down.push({ ...now, u: 0, from: now.at.slice(), to: [s.x, A.high(s.x, s.z), s.z], yaw2: now.yaw });
    // (down with it, and up again)
    const m = A.st.me;
    m.look = Math.atan2(s.x - m.x, s.z - m.z);
    A.strike(m, "lift");
    setTimeout(() => m.act === "lift" && (m.stop = true), 420);
    now = null;
    hold(0);
  };
  const near = () => {
    const m = A.st.me;
    return A.st.props
      .filter(p => (!p.fixed || (p.fixed === 2 && H.theirs())) && Math.hypot(p.x - m.x, p.z - m.z) < p.r + m.r + 5)
      .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0];
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    take,
    away,
    get on() {
      return !!now;
    },
    tick: (d, moved) => {
      T += d;
      still = moved ? 0 : still + d;
      const m = A.st.me;
      if (now) {
        if (H.busy()) return away();
        // (off the ground: he goes down for it first, both hands to it, and lifts from the knees)
        now.u = Math.min(1, now.u + d * (now.off ? 1.5 : 2.6));
        const u = now.off ? clamp((now.u - 0.45) / 0.55) : now.u;
        hold(ease(now.off ? clamp((now.u - 0.6) / 0.4) : u));
        if (now.off) {
          if (now.u < 0.6 && m.act !== "lift" && !moved) A.strike(m, "lift");
          else if (now.u >= 0.6 && m.act === "lift") m.stop = true;
          if (now.u < 0.62) m.look = Math.atan2(now.from[0] - m.x, now.from[2] - m.z);
          const p = now.at || now.from,
            w = Math.min(now.r * 0.8, m.size * 0.24),
            near = Math.min(1, (m.size * 0.55) / Math.max(1, Math.hypot(p[0] - m.x, p[2] - m.z)));
          for (const s of [1, -1])
            GRIP.hold(
              m,
              s,
              [
                m.x + (p[0] - m.x) * near + Math.cos(m.yaw) * w * s,
                p[1] + 1.2,
                m.z + (p[2] - m.z) * near - Math.sin(m.yaw) * w * s,
              ],
              0.2,
              now.u < 0.72 ? clamp(now.u / 0.3) : 1 - clamp((now.u - 0.72) / 0.2),
              true,
            );
        }
        const a = above(),
          e = ease(u),
          p = [0, 1, 2].map(i => now.from[i] + (a[i] - now.from[i]) * e);
        p[1] += Math.sin(e * Math.PI) * 3;
        // (heavy: it swings after him)
        if (now.at) {
          const k = 1 - Math.exp(-d * 13);
          now.sway = [
            now.sway[0] + (p[0] - now.at[0] - now.sway[0]) * k,
            now.sway[1] + (p[2] - now.at[2] - now.sway[1]) * k,
          ];
        }
        now.at = p;
        const w = m.yaw + now.turn;
        now.yaw += A.turn(w - now.yaw) * (1 - Math.exp(-d * 10));
      }
      for (const q of down) {
        q.u += d * 2.9;
        if (q.u >= 1 && !q.done) {
          q.done = 1;
          drop(q.part);
          const p = A.place(q.t, q.to[0], q.to[2], q.k, q.yaw2);
          // (on somebody else's isles: they are asked, and say what stands there from then on)
          if (p && H.theirs()) {
            p.fixed = 2;
            H.asks("put", { a: [q.t, q.to[0], q.to[2], q.k, q.yaw2] });
          }
          A.replant();
          SOUND.thud(0.8);
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            puff.push({
              x: q.to[0] + Math.sin(a) * q.r,
              y: q.to[1] + 0.4,
              z: q.to[2] + Math.cos(a) * q.r,
              dx: Math.sin(a),
              dz: Math.cos(a),
              t: 0,
            });
          }
          H.put(p);
        }
      }
      down = down.filter(q => !q.done);
      for (const p of puff) p.t += d;
      puff = puff.filter(p => p.t < 0.7);
    },
    // to be drawn with the rest of what is put out
    scene: (s, out) => {
      const L = [];
      if (now && now.at) {
        A.R.shift(now.part, now.at[0] - now.sway[0] * 3, now.at[1], now.at[2] - now.sway[1] * 3, now.k, now.yaw);
        L.push(now.part);
        const p = spot(),
          c = p.ok ? [1, 0.97, 0.75] : [1, 0.45, 0.35],
          y = A.high(p.x, p.z) + 0.7,
          r = now.r + 0.8;
        const n = Math.round(10 + r * 5);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + T * 0.5;
          out.dot(
            [
              p.x + Math.sin(a) * r,
              Math.max(y, A.high(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r) + 0.7),
              p.z + Math.cos(a) * r,
            ],
            0.62,
            c,
            0.95,
            { lie: 1, s: 1 },
          );
        }
      }
      for (const q of down) {
        const e = Math.min(1, q.u),
          f = e * e,
          p = [0, 1, 2].map(i => q.from[i] + (q.to[i] - q.from[i]) * (i === 1 ? f : ease(e)));
        p[1] += Math.sin(e * Math.PI) * 2.5;
        A.R.shift(q.part, ...p, q.k, q.yaw2);
        L.push(q.part);
      }
      if (L.length) s.props = (s.props || []).concat(L);
      for (const p of puff) {
        const q = p.t / 0.7;
        out.dot(
          [p.x + p.dx * q * 3.5, p.y + q * 0.8, p.z + p.dz * q * 3.5],
          0.8 + q * 1.1,
          H.dust(p.x, p.z),
          0.6 * (1 - q),
          { s: 4 },
        );
      }
    },
    // what the buttons say meanwhile; and near something that is out, once he has stopped, that it can be picked up
    offer: () =>
      now
        ? { act: ["Put it down", put], fish: ["Turn it", () => (now.turn += Math.PI / 4)], deck: ["Put it away", away] }
        : still > 0.5 && !H.busy() && near()
          ? { fish: ["Pick up the " + H.nameOf(near().name), () => near() && lift(near())] }
          : null,
  };
})();
