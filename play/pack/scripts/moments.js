// The camera, when something happens: over your shoulder to whoever you talk to, down to the water when a fish pulls, and round in front of you when you hold it up. It goes there gently, and is back behind you the moment you walk or turn it. Settings can keep it where it is. isles.js calls start, talk, tick, eye, scene. Author: wingnut.
"use strict";
const MOMENTS = (() => {
  const { add, sub, mul, mix, len, norm } = b3;
  let H = null,
    A = null,
    T = 0,
    k = 0, // how much of the picture is the moment's: 0 none, 1 all
    want = null,
    now = null,
    talked = null,
    with1 = null, // whoever it was, till the camera is all the way out again: nothing about the picture goes before that
    secs = 0.75, // how long it takes to get there
    off = 0; // (not again till then: somebody has just taken the camera back)
  const at = b => (b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + (b.up || 0), b.z]),
    // nothing large between the two, and nothing at all where the camera would be
    clear = (e, to, but = []) => {
      const d = sub(to, e),
        l = Math.hypot(d[0], d[2]) || 1,
        near = (x, z, r) => {
          const t = Math.max(0, Math.min(1, ((x - e[0]) * d[0] + (z - e[2]) * d[2]) / (l * l)));
          return Math.hypot(e[0] + d[0] * t - x, e[2] + d[2] * t - z) < r;
        };
      if (e[1] < A.high(e[0], e[2]) + 1.5) return false;
      for (const [x, z, r] of A.st.land.stands) if (r >= 0.5 && near(x, z, r > 1 ? r + 4 : r + 1.2)) return false;
      // (what is put up by a square is asked by its walls: along the way there, but for the last of it)
      for (const p of A.st.props) {
        if (p.r < 2 || Math.hypot(p.x - e[0], p.z - e[2]) > p.r * 2 + l) continue;
        for (let t = 0; t < 0.8; t += 0.08)
          if (
            e[1] + (to[1] - e[1]) * t < A.high(p.x, p.z) + p.h + 1 &&
            A.wall(p, e[0] + d[0] * t, e[2] + d[2] * t) < (p.soft ? 0.5 : 2.5)
          )
            return false;
      }
      for (const [x, z, r] of H.solid())
        if (Math.hypot(e[0] - x, e[2] - z) < r + 3 || (Math.hypot(to[0] - x, to[2] - z) > r && near(x, z, r)))
          return false;
      // (no leaves before the lens)
      for (const [x, z] of H.isles.trees) if (Math.hypot(e[0] - x, e[2] - z) < 11 || near(x, z, 6)) return false;
      for (const [x, z, r] of H.hulls()) if (near(x, z, r)) return false;
      // (nor anybody who stands about)
      for (const b of A.st.herd) if (!but.includes(b) && !b.deck && near(b.x, b.z, b.size * 0.3 + 2.5)) return false;
      return true;
    };
  // For a talk: nothing is refused for being behind something, for that thins out (scene, below). null: in a wall, a hull or the ground, where nobody can look from. Else how much would have to
  const bar = (e, to, f) => {
    if (e[1] < A.high(e[0], e[2]) + 1.5) return null;
    for (const p of A.st.props)
      if (!p.soft && p.r > 2 && e[1] < A.high(p.x, p.z) + p.h + 2 && A.wall(p, e[0], e[2]) < 3) return null;
    for (const [x, z, r] of [...H.hulls(), ...H.solid()]) if (Math.hypot(e[0] - x, e[2] - z) < r + 1) return null;
    const d = sub(to, e),
      l = Math.hypot(d[0], d[2]) || 1,
      by = (x, z, r) => {
        const t = ((x - e[0]) * d[0] + (z - e[2]) * d[2]) / (l * l);
        return t > -0.05 && t < 0.92 && Math.abs((x - e[0]) * d[2] - (z - e[2]) * d[0]) / l < r + 7 * t;
      };
    let n = 0;
    for (const [x, z] of H.isles.trees) if (by(x, z, 6)) n += 22;
    for (const p of A.st.props) if (!p.soft && p.r > 2 && by(p.x, p.z, p.r * 0.8)) n += 26;
    for (const [x, z, r] of H.solid()) if (Math.hypot(to[0] - x, to[2] - z) > r * 0.7 && by(x, z, r * 0.8)) n += 26;
    for (const [x, z] of H.posts()) if (by(x, z, 0)) n += 14;
    for (const b of A.st.herd) if (b !== f && !b.deck && by(b.x, b.z, 2)) n += 16;
    return n;
  };
  const shot = (eye, to, fov = 0.55) => ({ eye, to, fov, at: len(sub(to, eye)) });
  // Where two stand to talk: as far apart as their size asks for. Whoever is nose to nose or shouting takes a step
  const apart = (m, f) => (Math.min(24, m.size) + Math.min(24, f.size)) * 0.36 + 1.5;
  // The two of them side by side in the picture: from behind my shoulder and well out to the side, so that the one who talks is seen three quarters on, over the box with the words. Of all such places the one that has room and is nearest to where the camera is already
  const over = (m, f) => {
    const a = at(m),
      b = at(f),
      raw = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      d = [(b[0] - a[0]) / raw, 0, (b[2] - a[2]) / raw],
      gap = m.deck || f.deck ? raw : apart(m, f),
      h = Math.min(24, Math.max(m.size, f.size)),
      mid = mix(a, b, 0.5),
      tall = innerWidth < innerHeight * 0.9,
      low = innerHeight < 480,
      fov = tall ? 0.62 : 0.5,
      t = Math.tan(fov / 2),
      wide = innerWidth / innerHeight,
      to = add(add(mid, mul(d, gap * 0.08)), [0, h * 0.56, 0]),
      c = A.camera(),
      from = Math.atan2(c.eye[0] - mid[0], c.eye[2] - mid[2]),
      back = Math.atan2(-d[0], -d[2]),
      L = [];
    for (const off of [58, 74, 44, 92, 110])
      for (const q of [1, -1]) {
        const w = back + (q * off * Math.PI) / 180,
          s = Math.sin((off * Math.PI) / 180),
          // (far enough for both, and their heads, in what the words leave free)
          far =
            Math.max((gap * 0.5 * s + h * 0.4) / (t * wide), (h * 0.66) / (t * (low ? 0.5 : 0.62))) +
            gap * 0.5 * Math.abs(Math.cos((off * Math.PI) / 180));
        for (const up of [0.2, 0.55])
          L.push({
            // (f.from: from which side somebody is seen best, who sits where not every side will do)
            cost: Math.abs(off - 60) * 0.9 + Math.abs(A.turn(w - from)) * (f.from ? 6 : 34) + up * 30 + (f.from ? -90 * (Math.sin(w) * f.from[0] + Math.cos(w) * f.from[1]) : 0), // prettier-ignore
            eye: add(to, [Math.sin(w) * far, h * up, Math.cos(w) * far]),
          });
      }
    for (const p of L) p.bar = bar(p.eye, to, f);
    L.sort((p, q) => p.cost + p.bar - q.cost - q.bar);
    const p = L.find(p => p.bar !== null);
    if (!p) return null;
    // (kept by where it is from the middle of the two: they may still be taking a step)
    return { eye: sub(p.eye, mid), to: sub(to, mid), fov, at: len(sub(p.eye, to)), up: tall ? 0.24 : low ? 0.34 : 0.2 };
  };
  // a step nearer, or back, till they stand as they should; and they turn to each other
  const step = dt => {
    const { f } = talked,
      m = A.st.me;
    if (m.deck || f.deck || m.act === "sit" || talked.w === null) return;
    const x = f.x - m.x,
      z = f.z - m.z,
      l = Math.hypot(x, z) || 1,
      e = l - apart(m, f);
    if (Math.abs(e) < 0.4) return;
    const v = (Math.sign(e) * Math.min(Math.abs(e), 15 * dt)) / l,
      both = !f.act && !f.fishing ? 0.5 : 0;
    for (const [b, k] of [
      [m, 1 - both],
      [f, -both],
    ]) {
      const u = b.x + x * v * k,
        w = b.z + z * v * k;
      if (k && !A.blocked(b, u, w)) {
        b.x = u;
        b.z = w;
        b.y = A.high(u, w, b.y);
      }
    }
  };
  // from one view to another round what is looked at, and not through it
  const swing = (a, b, e) => {
    const p = sub(a.eye, a.to),
      q = sub(b.eye, b.to),
      ra = Math.hypot(p[0], p[2]),
      rb = Math.hypot(q[0], q[2]),
      w = Math.atan2(p[0], p[2]) + A.turn(Math.atan2(q[0], q[2]) - Math.atan2(p[0], p[2])) * e,
      r = ra + (rb - ra) * e,
      to = mix(a.to, b.to, e),
      n = (x, y) => (x || 0) + ((y || 0) - (x || 0)) * e;
    return {
      eye: [to[0] + Math.sin(w) * r, to[1] + p[1] + (q[1] - p[1]) * e, to[2] + Math.cos(w) * r],
      to,
      fov: n(a.fov, b.fov),
      up: n(a.up, b.up),
    };
  };
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  // each part of a catch: from behind him down to the water, from the water up to him, and what he holds from in front
  const fish = L => {
    const m = L.b,
      a = at(m),
      w = [L.at[0], H.sea, L.at[1]],
      d = norm([w[0] - a[0], 0, w[2] - a[2]]),
      h = Math.min(m.size, 20),
      side = q => mul([-d[2], 0, d[0]], q),
      make = q =>
        L.phase === "tussle"
          ? shot(
              add(add(add(a, mul(d, -h * 0.75)), side(q * h * 0.8)), [0, h * 1.15, 0]),
              add(mix(a, w, 0.62), [0, 2, 0]),
              0.66,
            )
          : L.phase === "reel"
            ? shot(
                add(add(mix(a, w, 0.95), side(q * 7)), [0, Math.max(3, H.sea + 4 - a[1]), 0]),
                add(a, [0, h * 0.6, 0]),
                0.62,
              )
            : shot(
                add(add(add(a, mul(d, h * 1.3)), side(q * h * 0.45)), [0, h * 0.52, 0]),
                add(add(a, mul(d, h * 0.2)), [0, h * 0.62, 0]),
                0.66,
              );
    // (one side is tried, then the other; what was found for this part of it is kept to)
    if (L.shotOf !== L.phase) {
      L.shotOf = L.phase;
      L.shotSide = [1, -1, 0.3].find(q => {
        const s = make(q);
        return clear(s.eye, s.to);
      });
    }
    return L.shotSide ? make(L.shotSide) : null;
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    // somebody is being talked to, close by
    with: b => !!talked && talked.f === b && T < talked.till && H.on(),
    // (the same one again: from where we are)
    talk: f =>
      (talked =
        talked && talked.f === f && k > 0 ? Object.assign(talked, { till: T + 3.6 }) : { f, till: T + 3.6, t0: T }),
    // as long as it takes to say
    hold: secs => talked && (talked.till = Math.max(talked.till, T + secs + 0.3)),
    // that was all
    done: () => (talked = null),
    // moved: he walks. Whoever drags the picture round has it back as well
    tick: (dt, moved) => {
      T += dt;
      if ((moved || H.touched()) && k > 0) ((off = T + 1.2), (talked = null));
      const m = A.st.me,
        L = H.g.line;
      let w = null;
      if (talked && T < talked.till && H.on()) step(dt);
      if (H.on() && T > off && !A.st.free) {
        if (L && L.b === m && /^(tussle|reel|show)$/.test(L.phase) && !(L.phase === "show" && L.t > 3.1)) w = fish(L);
        else if (talked && T < talked.till && Math.hypot(talked.f.x - m.x, talked.f.z - m.z) < 30) {
          if (talked.w === undefined) talked.w = over(m, talked.f);
          const mid = mix(at(m), at(talked.f), 0.5);
          if (talked.w)
            w = Object.assign({}, talked.w, { eye: add(talked.w.eye, mid), to: add(talked.w.to, mid), chat: 1 });
        }
      }
      if (w) {
        // (from one of its shots to the next it glides; into the first it is blended)
        const q = 1 - Math.exp(-dt * (w.chat ? 6 : 5));
        if (!now || k <= 0) {
          now = w;
          // (the farther round it has to go, the longer it takes)
          const c = A.camera(),
            y = v => Math.atan2(v[0], v[2]);
          secs = 0.65 + 0.35 * Math.abs(A.turn(y(sub(w.eye, w.to)) - y(sub(c.eye, c.to))));
        } else if (w.chat) now = Object.assign(swing(now, w, q), { at: now.at + (w.at - now.at) * q, chat: 1 });
        else
          now = {
            eye: mix(now.eye, w.eye, q),
            to: mix(now.to, w.to, q),
            fov: now.fov + (w.fov - now.fov) * q,
            at: now.at + (w.at - now.at) * q,
          };
      }
      // (it closes once: over is over, whoever ended it, the words, a step or the button)
      if (talked && w && w.chat) with1 = talked;
      else if (talked && k > 0 && with1 === talked && !w) talked = null;
      if (!talked && with1 && !with1.t1) with1.t1 = T;
      if (!w && k <= dt) with1 = null;
      want = w;
      k = Math.max(0, Math.min(1, k + (w ? dt / secs : -dt / 0.7)));
      // Once there, the camera behind it all is turned the same way: when the talk is over it only draws back, and does not swing round again
      if (w && k === 1 && w.chat && !talked.same) {
        talked.same = 1;
        const p = sub(w.eye, w.to);
        A.st.yaw = Math.atan2(p[0], p[2]);
      }
    },
    eye: () => {
      if (k <= 0 || !now) return null;
      const c = A.camera(),
        e = k * k * k * (k * (k * 6 - 15) + 10);
      // (and it is never quite still)
      const s = calm || !with1 ? 0 : (talked ? T : with1.t1 || T) - with1.t0,
        p = sub(now.eye, now.to),
        w = 0.03 * Math.sin(s * 0.5),
        n = 1 - 0.05 * Math.min(1, s / 7),
        q = s
          ? Object.assign({}, now, {
              eye: add(now.to, [
                (p[0] * Math.cos(w) + p[2] * Math.sin(w)) * n,
                p[1],
                (p[2] * Math.cos(w) - p[0] * Math.sin(w)) * n,
              ]),
            })
          : now;
      return Object.assign(swing(c, q, e), { focus: now.at });
    },
    scene: s => {
      if (k > 0.05 && now) s.lens = { at: now.at, wide: 0.016 * k, most: 0.013 * k, deep: now.at * 0.45 };
      // Whatever stands before the two of them, or before the one with the fish, thins out dot by dot, as it does before me when I walk (S.hole, src/b3dgl.js): the window goes over from me to both
      if (k > 0 && now) {
        const m = A.st.me,
          a = at(m),
          e = k * k * (3 - 2 * k),
          b = now.chat && with1 ? at(with1.f) : null,
          mid = b ? mix(a, b, 0.5) : a,
          big = b ? Math.max(m.size, Math.min(26, with1.f.size)) : m.size,
          r = m.size * 0.95 + 2,
          far = b ? Math.hypot(a[0] - b[0], a[2] - b[2]) * 0.5 + big * 0.8 : r;
        s.hole = {
          p: mix(add(a, [0, m.size * 0.52, 0]), add(mid, [0, big * 0.5, 0]), e),
          r: r + (far - r) * e,
          y: b ? Math.min(a[1], b[1]) : a[1],
          far: 260,
        };
      }
      // whoever walks between the lens and the two of you thins out for as long
      if (k > 0.05 && now && with1)
        for (const m of s.mons) {
          const b = A.st.herd.find(b => b.id === m.who);
          if (!b || b === with1.f) continue;
          const d = sub(now.to, now.eye),
            l = Math.hypot(d[0], d[2]) || 1,
            t = ((b.x - now.eye[0]) * d[0] + (b.z - now.eye[2]) * d[2]) / l,
            off = Math.abs((b.x - now.eye[0]) * d[2] - (b.z - now.eye[2]) * d[0]) / l;
          if (t > -b.size && t < l * 0.8 && off < b.size * 0.4 + l * 0.45) m.ghost = Math.max(0.12, 1 - k * 1.1);
        }
    },
    get on() {
      return k > 0;
    },
  };
})();
