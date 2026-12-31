// Up and about on a ship: whoever isn't steering, or lets go of the wheel, walks the deck, takes the steps to the stern, climbs to the crow's nest and fishes over either side. Where a foot can go is read off the same numbers as the ship herself (`ship` in tools/blender/animals.py): change her and change this.
// All in the ship's own measure: x across, z along (the bow is ahead), y up from her keel. isles.js calls start, offer, press, drive, spot; together.js sends where I am as `e`. Author: wingnut.
"use strict";
const DECK = (() => {
  const LOW = 7.5,
    HIGH = 17.5,
    TAU = Math.PI * 2;
  let H = null,
    A = null,
    at = null, // where I am: {x, z, y, yaw, nest, from, t}. null: at the wheel, or in my seat
    near = "";
  const plan = (long, beam, masts) => {
    const y0 = -long * 0.54,
      y1 = long * 0.46,
      aft = y1 - long * 0.27;
    // half her width at z
    const wide = z => {
      const t = (-z - y0) / long;
      if (t < 0 || t > 1) return 0;
      return (
        beam * Math.sin(Math.PI * Math.min(1, 0.015 + t * 0.64)) ** 0.6 * (1 - (0.16 * Math.max(0, t - 0.6)) / 0.4)
      );
    };
    const wa = wide(-aft) - 0.9,
      my = { 1: [0.4], 2: [0.29, 0.61], 3: [0.24, 0.47, 0.69] }[masts].map(t => y0 + long * t),
      tall = [74, 80, 78][masts - 1],
      // what stands about: [across, along, how near one gets]
      things = [
        ...my.map(y => [0, -y, 2.4]),
        [0, -(y0 + long * 0.2), 3],
        [0, -(aft + long * 0.085) - 0.4, 2],
        [wa - 3, -(aft - 14), 2.4],
        [wa - 5.4, -(aft - 14.7), 2.4],
        [-wa + 3, -(aft - 14), 2.6],
        // (the crack behind the crates and the shrouds: in is easy, out isn't)
        ...(masts === 1 ? [1, -1].map(q => [q * 8.6, -(y0 + long * 0.483), 2.6]) : []),

        ...{ 1: [0.44], 2: [0.36, 0.54], 3: [0.33, 0.42, 0.54, 0.62] }[masts].flatMap(f =>
          [1, -1].map(q => [q * (wide(-(y0 + long * f)) - 4), -(y0 + long * f), 2.7]),
        ),
      ];
    // the floor under a place, for one who stands at y: null where there is none
    const floor = (x, z, y) => {
      if (z > -y0 - 5.5 || z < -y1 + 2.2 || Math.abs(x) > wide(z) - (z > 0 ? 2.6 : 2.2)) return null;
      const s = (-z - (aft - 7.9)) / 7.9,
        steps = Math.abs(Math.abs(x) - (wa - 2.3)) < 2.3;
      const f = -z >= aft - 0.2 ? HIGH : steps && s > 0 ? LOW + (HIGH - LOW) * Math.min(1, s) : LOW;
      if (Math.abs(f - y) > 2.4) return null;
      // (the front of the cabin, and the sides of the steps)
      if (f === LOW && -z > aft - 2) return null;
      return f;
    };
    const free = (x, z, y) => {
      const f = floor(x, z, y);
      if (f === null) return null;
      for (const [u, v, r] of things) if (f > LOW + 2 === -v > aft && Math.hypot(x - u, z - v) < r) return null;
      return f;
    };
    // a step of s that way ends in something round: the same step round it instead, by the side one leans to, or the other if that is shut (w.side keeps to it for a moment)

    const round = (x, z, y, a, s, w) => {
      const X = x + Math.sin(a) * s,
        Z = z + Math.cos(a) * s;
      for (const [u, v, r] of things) {
        if (HIGH - 2 < y !== -v > aft || Math.hypot(X - u, Z - v) >= r) continue;
        const e = Math.atan2(x - u, z - v),
          lean = w.side && w.till > 0 ? w.side : Math.sin(a - e) >= 0 ? 1 : -1;
        for (const q of [lean, -lean]) {
          const b = e + (q * Math.max(Math.abs(Math.sin(a - e)), 0.75) * s) / r,
            p = [u + Math.sin(b) * (r + 0.02), v + Math.cos(b) * (r + 0.02)],
            f = free(...p, y);
          if (f === null) continue;
          w.side = q;
          w.till = 0.5;
          return [...p, f];
        }
      }
      return null;
    };
    const top = my[my.length - 1];
    return {
      // (before the door of the cabin)
      door: [0, -(aft - 4)],
      free,
      round,
      wheel: [0, -(aft + long * 0.085) - 4.6],
      mast: [0, -top],
      nest: { x: 0, z: -top + 2.1, y: tall - 8.4 },
    };
  };
  const PLAN = { sloop: plan(68, 11.5, 1), brigantine: plan(92, 13, 2), galleon: plan(122, 16, 3) };
  const mine = () => H.g.riding === null,
    here = () => PLAN[H.ship().kind];
  const start = h => {
    H = h;
    A = h.api;
  };
  // on foot it is nearer
  const closer = k => {
    A.st.zoom *= k;
    H.g.zk *= k;
  };
  const leave = () => {
    const P = here(),
      m = A.st.me;
    if (!P || at) return;
    H.stow();
    const L = m.deck ? inside(H.ship(), m.deck) : [P.wheel[0] + 4, P.wheel[1], HIGH];
    at = { x: L[0], z: L[1], y: L[2], yaw: m.yaw, nest: 0, t: 0 };
    // (to the side of the wheel, or wherever there is room by the seat)
    if (mine()) at.x = 3.4;
    if (P.free(at.x, at.z, at.y) === null)
      search: for (let r = 1; r < 14; r++)
        for (let k = 0; k < 12; k++) {
          const x = at.x + Math.sin((k / 12) * TAU) * r,
            z = at.z + Math.cos((k / 12) * TAU) * r,
            y = at.y > 40 ? LOW : at.y,
            f = P.free(x, z, y);
          if (f !== null) {
            Object.assign(at, { x, z, y: f });
            break search;
          }
        }
    m.act = "";
    m.actK = 0;
    closer(0.58);
  };
  // a place in the world, in the ship's measure
  const inside = (o, D) => {
    const M = H.hull(o),
      d = [D[12] - M[12], D[13] - M[13], D[14] - M[14]];
    // (her own measure: she is drawn larger than she is built)
    const k = H.ships[o.kind].size ** 2;
    return [0, 2, 1].map(c => (d[0] * M[c * 4] + d[1] * M[c * 4 + 1] + d[2] * M[c * 4 + 2]) / k);
  };
  const back = () => {
    if (!at) return;
    H.stow();
    at = null;
    near = "";
    closer(1 / 0.58);
    for (const o of H.g.crew) if (o.berth === 2) o.spot = null;
    const m = A.st.me;
    m.act = "";
    m.actK = 0;
  };
  // up, or down again. Whoever was up there comes down to make room
  const climb = () => {
    const P = here();
    if (!at || !P || at.climb) return;
    H.stow();
    const up = !at.nest;
    at.climb = { t: 0, up, from: [at.x, at.z, at.y] };
    for (const o of H.g.crew) if (o.berth === 2) o.spot = up ? [P.mast[0] - 5, P.mast[1] - 5, LOW, 0.6] : null;
  };
  // one of the crew stretches their legs. b.spot is where they are, b.roam where they are off to. True: they are walking
  const wander = (b, o, seat, dt, talking) => {
    const P = PLAN[o.kind];
    if (!P || !seat || b.berth === 2 || seat[4] > 40) {
      if (b.roam) b.roam = null;
      if (!P) b.spot = null;
      return false;
    }
    if (!b.roam || !b.spot || b.roam.o !== o) {
      b.roam = { o, t: rnd(26, 6), to: null };
      b.spot = [seat[0], seat[1], seat[4], seat[2]];
    }
    const r = b.roam,
      s = b.spot;
    if (talking) return false;
    if (!r.to) {
      if ((r.t -= dt) > 0) return false;
      r.t = rnd(38, 12);
      // straight there, over boards all the way
      for (let k = 0; k < 14 && !r.to; k++) {
        const a = rnd(TAU),
          d = rnd(17, 5);
        let y = s[2],
          ok = true;
        for (let q = 0.7; q <= d && ok; q += 0.7) {
          const f = P.free(s[0] + Math.sin(a) * q, s[1] + Math.cos(a) * q, y);
          if (f === null) ok = false;
          else y = f;
        }
        const x = s[0] + Math.sin(a) * d,
          z = s[1] + Math.cos(a) * d;
        if (ok && !H.g.crew.some(c => c !== b && c.spot && Math.hypot(c.spot[0] - x, c.spot[1] - z) < 5)) r.to = [x, z];
      }
      return false;
    }
    const dx = r.to[0] - s[0],
      dz = r.to[1] - s[1],
      l = Math.hypot(dx, dz),
      v = (A.speed(b, 0) * 0.72 * dt) / H.ships[o.kind].size,
      f = P.free(s[0] + (dx / l) * v, s[1] + (dz / l) * v, s[2]);
    if (l < 0.6 || f === null) {
      r.to = null;
      return false;
    }
    s[0] += (dx / l) * v;
    s[1] += (dz / l) * v;
    s[2] = f;
    s[3] += A.turn(Math.atan2(dx, dz) - s[3]) * (1 - Math.exp(-dt * 7));
    A.tread(b, v * H.ships[o.kind].size, dt);
    return true;
  };
  const rnd = (a, b = 0) => b + Math.random() * (a - b);
  const set = (b, o, L, line) => {
    H.place(b, L.x, L.z, L.yaw - o.yaw, o, L.y);
    if (line) b.yaw = b.want = L.yaw;
    b.x = b.deck[12];
    b.y = b.deck[13];
    b.z = b.deck[14];
  };
  const drive = (dx, dz, run, dt) => {
    const m = A.st.me,
      o = H.ship(),
      P = here();
    if (!at) return false;
    if (!P) {
      back();
      return false;
    }
    const turnBy = at.last === undefined ? 0 : A.turn(o.yaw - at.last);
    at.last = o.yaw;
    at.yaw += turnBy;
    m.want += turnBy;
    A.st.yaw += turnBy * 0.8;
    let l = Math.min(1, Math.hypot(dx, dz));
    const c = at.climb;
    if (c) {
      // along the mast, hand over hand
      c.t += dt;
      const N = P.nest,
        foot = [P.mast[0], P.mast[1] + 2.6, LOW],
        T1 = 0.35,
        T2 = 2.7,
        T3 = 3.05,
        k = c.up ? c.t : T3 - c.t,
        mix = (a, b, q) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, q)));
      const top = [N.x, N.z, N.y],
        side = [foot[0], foot[1], N.y],
        low = c.up ? c.from : foot,
        p =
          k < T1
            ? mix(low, foot, k / T1)
            : k < T2
              ? mix(foot, side, (k - T1) / (T2 - T1))
              : mix(side, top, (k - T2) / (T3 - T2));
      Object.assign(at, { x: p[0], z: p[1], y: p[2], yaw: o.yaw + Math.PI });
      m.act = k > T1 && k < T2 ? "climb" : "";
      m.actK = m.act ? 1 : 0;
      if (c.t >= T3) {
        at.climb = null;
        at.nest = c.up ? 1 : 0;
        if (!c.up) at.z += 1.2;
        m.want = at.yaw = o.yaw;
        m.act = "";
        m.actK = 0;
      }
      l = 0;
    }
    if (l > 0.12 && H.g.line) H.stow();
    const on = l > 0.12 && !c;
    if (on) {
      m.want = Math.atan2(dx, dz);
      if (m.act) {
        m.act = "";
        m.actK = 0;
      }
    }
    m.amp += ((on && !at.nest ? 1 : 0) - m.amp) * (1 - Math.exp(-dt * 9));
    m.run += ((on && run ? 1 : 0) - m.run) * (1 - Math.exp(-dt * 13));
    if (!c && !H.g.line) at.yaw += A.turn(m.want - at.yaw) * (1 - Math.exp(-dt * (on ? 15 : 0)));
    if (on && !at.nest) {
      // (a deck is short: there he takes it easier than on land)
      const v = A.speed(m, m.run) * (0.62 - 0.06 * m.run) * l,
        a = Math.atan2(dx, dz) - o.yaw,
        s = (v * dt) / H.ships[o.kind].size;
      at.till = (at.till || 0) - dt;
      const by = P.round(at.x, at.z, at.y, a, s, at);
      if (by) Object.assign(at, { x: by[0], z: by[1], y: by[2] });
      else
        for (const k of [0, 0.35, -0.35, 0.75, -0.75, 1.15, -1.15]) {
          const x = at.x + Math.sin(a + k) * s,
            z = at.z + Math.cos(a + k) * s,
            f = P.free(x, z, at.y);
          if (f === null) continue;
          Object.assign(at, { x, z, y: f });
          break;
        }
      A.tread(m, v * dt, dt);
    }
    if (H.g.line) at.yaw = o.yaw + at.cast;
    m.yaw = at.yaw;
    A.go(m, 0, 0, false, 0);
    if (m.act === "fish" || m.act === "cast") m.actK = Math.min(1, m.actK + dt * 2.6);
    set(m, o, at, !!H.g.line);
    m.yaw = at.yaw;
    return true;
  };
  // over the nearer side
  const cast = () => {
    if (!at || at.climb) return null;
    at.cast = at.x >= 0 ? 1.45 : -1.45;
    const o = H.ship(),
      a = o.yaw + at.cast,
      c = H.ships[o.kind].wide - Math.abs(at.x) * H.ships[o.kind].size + 14;
    at.yaw = a;
    set(A.st.me, o, at, true);
    return [a, at.x === null ? 0 : A.st.me.deck[12] + Math.sin(a) * c, A.st.me.deck[14] + Math.cos(a) * c];
  };
  // the third button: what it says, and what it does
  const offer = () => {
    const P = H.g.aboard && here();
    near = "";
    if (!P || H.g.line) return null;
    if (!at) return [(near = mine() && !HELM.b ? "Leave the wheel" : "Get up and about"), leave];
    if (at.climb) return null;
    if (at.nest) return [(near = "Climb down"), climb];
    if (at.y < HIGH - 1 && Math.hypot(at.x - P.mast[0], at.z - P.mast[1]) < 6.5) return [(near = "Climb up"), climb];
    if (at.y < HIGH - 1 && Math.hypot(at.x - P.door[0], at.z - P.door[1]) < 6)
      return [(near = "Go below"), () => CABIN.enter()];
    if (!mine()) return [(near = "Sit down again"), back];
    if (Math.hypot(at.x - P.wheel[0], at.z - P.wheel[1]) < 7.5)
      return [(near = "Take the wheel"), () => (HELM.mine(), back())];
    return null;
  };
  const num = (v, a, b) => (typeof v === "number" && v >= a && v <= b ? v : null);
  return {
    start,
    drive,
    offer,
    back,
    cast,
    leave,
    climb,
    wander,
    PLAN,
    get at() {
      return at;
    },
    // for friends over: where I am on the deck, and theirs, looked at before it is used
    place: () => (at ? [at.x, at.z, at.y, A.turn(at.yaw - H.ship().yaw)].map(v => Math.round(v * 100) / 100) : 0),
    seen: e => {
      if (!Array.isArray(e)) return null;
      const L = [num(e[0], -20, 20), num(e[1], -62, 72), num(e[2], 0, 90), num(e[3], -7, 7)];
      return L.includes(null) ? null : L;
    },
  };
})();
