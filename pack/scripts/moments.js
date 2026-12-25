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
      for (const p of A.st.props) if (!p.soft && p.r > 2 && near(p.x, p.z, p.r + 1)) return false;
      for (const [x, z, r] of H.hulls()) if (near(x, z, r)) return false;
      // (nor anybody who stands about)
      for (const b of A.st.herd) if (!but.includes(b) && !b.deck && near(b.x, b.z, b.size * 0.3 + 2.5)) return false;
      return true;
    };
  const shot = (eye, to, fov = 0.55) => ({ eye, to, fov, at: len(sub(to, eye)) });
  // the two of them, from the side where there is room, and a little nearer the one who is talked to
  const over = (m, f) => {
    const a = at(m),
      b = at(f),
      gap = Math.hypot(b[0] - a[0], b[2] - a[2]),
      d = norm([b[0] - a[0], 0, b[2] - a[2]]),
      r = [-d[2], 0, d[0]],
      h = Math.min(24, Math.max(m.size, f.size)),
      to = add(mix(a, b, 0.55), [0, h * 0.58, 0]);
    for (const n of [1, 0.8])
      for (const q of [1, -1])
        for (const lean of [-0.35, 0.1, -0.7]) {
          const e = add(add(add(mix(a, b, 0.5), mul(r, q * (h * 0.95 + gap * 0.75) * n)), mul(d, h * lean)), [
            0,
            h * 0.72,
            0,
          ]);
          // (a phone held upright sees little to either side: from farther off, both are in it)
          if (clear(e, to, [f]))
            return shot(
              add(to, mul(sub(e, to), Math.min(1.75, Math.max(1, (1.15 * innerHeight) / innerWidth) ** 0.8))),
              to,
              0.6,
            );
        }
    return null;
  };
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
    talk: f => (talked = { f, till: T + 3.6 }),
    // moved: he walks. Whoever drags the picture round has it back as well
    tick: (dt, moved) => {
      T += dt;
      if ((moved || H.touched()) && k > 0) ((off = T + 1.2), (talked = null));
      const m = A.st.me,
        L = H.g.line;
      let w = null;
      if (H.on() && T > off && !A.st.free) {
        if (L && L.b === m && /^(tussle|reel|show)$/.test(L.phase) && !(L.phase === "show" && L.t > 3.1)) w = fish(L);
        else if (talked && T < talked.till && Math.hypot(talked.f.x - m.x, talked.f.z - m.z) < 30)
          w = talked.w || (talked.w = over(m, talked.f)) || null;
      }
      if (w) {
        // (from one of its shots to the next it glides; into the first it is blended)
        const q = 1 - Math.exp(-dt * 5);
        if (!now || k <= 0) now = w;
        else
          now = {
            eye: mix(now.eye, w.eye, q),
            to: mix(now.to, w.to, q),
            fov: now.fov + (w.fov - now.fov) * q,
            at: now.at + (w.at - now.at) * q,
          };
      }
      want = w;
      k = Math.max(0, Math.min(1, k + (w ? dt / 0.75 : -dt / 0.5)));
    },
    eye: () => {
      if (k <= 0 || !now) return null;
      const c = A.camera(),
        e = k * k * (3 - 2 * k);
      return {
        eye: mix(c.eye, now.eye, e),
        to: mix(c.to, now.to, e),
        fov: c.fov + (now.fov - c.fov) * e,
        focus: now.at,
      };
    },
    scene: s => {
      if (k > 0.05 && now) s.lens = { at: now.at, wide: 0.016 * k, most: 0.013 * k, deep: now.at * 0.45 };
      // whoever walks between the lens and the two of you thins out for as long
      if (k > 0.05 && now && talked)
        for (const m of s.mons) {
          const b = A.st.herd.find(b => b.id === m.who);
          if (!b || b === talked.f) continue;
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
