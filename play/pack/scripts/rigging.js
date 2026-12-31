// The wind, and what it does with a boat: sails that fill and go slack, flags that stream away from it, lanterns that hang plumb while the ship leans about them. The cloth is bent by the card, corner by corner (B3_VS_MON in src/b3dgl.js: a part whose fourth number is below nought is cloth), so that it costs the page next to nothing.
// The wind goes one way for all (WAY, as the clouds do), stronger here than there: gusts travel over the sea, and boats that lie apart fill one after another. It makes nobody slower: into the wind the sails flap, and she goes on all the same.
// boats.js calls trim and brace for every boat with sails, and cloth for what is painted on them; isles.js calls lamp for the light of her lanterns. RIG.wind(x, z): how hard it blows there, about 1. Author: wingnut.
"use strict";
const RIG = (() => {
  const WAY = [0.92, 0.39],
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    turned = a => Math.atan2(Math.sin(a), Math.cos(a)),
    still = matchMedia("(prefers-reduced-motion:reduce)");
  let H = null,
    A = null,
    T = 0,
    held = null; // (for a script: the wind, held at so much)
  const start = h => {
    H = h;
    A = h.api;
  };
  const wind = (x, z) => {
    if (held !== null) return held;
    // (along the wind, and across it: long gusts that come over the water)
    const u = x * WAY[0] + z * WAY[1] - T * 26,
      v = z * WAY[0] - x * WAY[1],
      g = Math.sin(u * 0.011 + 1.7 * Math.sin(v * 0.004)) * 0.6 + Math.sin(u * 0.027 + v * 0.009 + 2) * 0.4;
    return 0.86 + 0.26 * g + 0.75 * CLOUDS.gloom + 0.5 * LURK.dread + 0.2 * WEATHER.cloud;
  };
  // the wind as she has it: [how far from behind it comes, 1 to -1, how far from the left]
  const from = o => {
    const s = Math.sin(o.yaw),
      c = Math.cos(o.yaw);
    return [s * WAY[0] + c * WAY[1], c * WAY[0] - s * WAY[1]];
  };
  const state = o =>
    o.rg || (o.rg = { t: T, f: 0.3, v: 0, side: 0, luff: 0, ph: 0, flag: null, q: [0, 0], w: [0, 0], was: 0 });
  // how far the yards are braced round to it, on top of what the wheel does
  const brace = o => {
    const [c, s] = from(o);
    return clamp(Math.atan2(s, Math.max(0.35, c)) * 0.42, -0.42, 0.42);
  };
  // m, by rows, times R, about the part's own place
  const turn = (L, i, r, R) => {
    const k = L[i],
      m = k.m,
      M = Array(9);
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) M[a * 3 + b] = m[a * 3] * R[b] + m[a * 3 + 1] * R[3 + b] + m[a * 3 + 2] * R[6 + b];
    L[i] = Object.assign({}, k, {
      m: M,
      o: k.o.map((v, j) => v + (m[j * 3] - M[j * 3]) * r[2] + (m[j * 3 + 1] - M[j * 3 + 1]) * r[3] + (m[j * 3 + 2] - M[j * 3 + 2]) * r[4]), // prettier-ignore
    });
  };
  const tick = dt => (T += dt);
  // t: she as she is drawn, o: she herself, sails: as boats.js has them, set: how far they are let down
  const trim = (t, o, sails, shown) => {
    const Q = state(o),
      L = t.pose.L,
      B = t.pose.B || (t.pose.B = new Float32Array(L.length * 8)),
      rig = HD_MONS[o.kind].rig,
      dt = clamp(T - Q.t, 0, 0.1),
      k = shown ? 0.95 : wind(o.x, o.z),
      [c, s] = shown ? [1, 0] : from(o),
      calm = still.matches ? 0.3 : 1,
      drawn = sm(-0.86, -0.4, c),
      hard = Math.min(1, Math.abs(o.tr || 0) * Math.min(1, Math.abs(o.v || 0) / 24));
    Q.t = T;
    // it fills like something with weight: a little too far, and back
    const n = Math.ceil(dt / 0.025);
    for (let i = 0; i < n; i++) {
      const h = dt / n,
        to = 0.1 + drawn * (0.5 + 0.48 * Math.min(1.5, k)) * (1 - 0.25 * hard);
      Q.v += ((to - Q.f) * 26 - Q.v * 5.2) * h;
      Q.f += Q.v * h;
    }
    Q.side += (clamp(s * 2.4, -1, 1) * (0.45 + 0.5 * k) * (0.35 + 0.65 * drawn) - Q.side) * (1 - Math.exp(-dt * 2.4));
    Q.luff += ((1 - drawn) * 0.46 + hard * 0.07 + 0.045 * k - Q.luff) * (1 - Math.exp(-dt * 3));
    Q.ph = (Q.ph + dt * (4.2 + 4.4 * k + 5 * (1 - drawn))) % (Math.PI * 200);
    if (o === H.boat && (o.set || 0) > 0.6) {
      // (one hears it when it fills, and when it doesn't)
      if (Q.f > 0.8 && Q.was) ((Q.was = 0), SOUND.canvas(1));
      if (Q.f < 0.45) Q.was = 1;
      if (drawn < 0.4 && (Q.flap = (Q.flap || 0) - dt) < 0) ((Q.flap = 0.3 + 0.35 * Math.random()), SOUND.canvas(0.35));
    }
    // plumb is where the world says, not the deck: a lantern swings to it and past it
    const M = t.M,
      g = [-M[1] / Math.hypot(M[0], M[1], M[2]), -M[9] / Math.hypot(M[8], M[9], M[10])];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        Q.w[j] += ((g[j] * 1.5 * calm - Q.q[j]) * 11 - Q.w[j] * 0.9) * h;
        Q.q[j] = clamp(Q.q[j] + Q.w[j] * h, -0.7, 0.7);
      }
    // what is seen of the wind from aboard: her own way against it
    const wx = s * 24 * k,
      wz = c * 24 * k - (o.v || 0) * 0.55,
      to = Math.atan2(wx, wz);
    if (Q.flag === null) Q.flag = to;
    Q.flag += turned(to - Q.flag) * (1 - Math.exp(-dt * 2.6));
    for (let i = 0; i < rig.length; i++) {
      const r = rig[i],
        n0 = r[0],
        b = i * 8;
      if (n0.startsWith("flag")) {
        // (she is built with it streaming aft)
        const a = Q.flag - Math.PI + 0.12 * Math.sin(Q.ph * 0.31 + i) * calm,
          [e, f] = [Math.cos(a), Math.sin(a)];
        turn(L, i, r, [e, 0, f, 0, 1, 0, -f, 0, e]);
        B.set([1, 0, r[4], -3, 0, (0.5 + 0.3 * k) * calm, Q.ph * 1.5 + i, 1], b);
      } else if (n0.startsWith("lamp")) {
        const [a, e] = Q.q,
          [ca, sa, ce, se] = [Math.cos(a), Math.sin(a), Math.cos(e), Math.sin(e)];
        // (its foot goes to the side by a, and ahead by e)
        turn(L, i, r, [ca, -sa, 0, sa * ce, ca * ce, se, -sa * se, -ca * se, ce]);
        B.fill(0, b, b + 8);
      } else if (n0 === "jib") {
        // (it stands to the lee side, whichever that is)
        B.set([1, 0, 0, -2, Math.abs(Q.side) < 0.06 ? 0.06 : Q.side, Q.luff * 2.2 * calm, Q.ph, 1], b);
      } else if (/^(sail|top)/.test(n0)) {
        const q = sails.find(v => v[0] === n0);
        if (q) B.set([q[3], q[1], q[4], -1, Q.f, Q.luff * calm, Q.ph + i * 1.9, q[5]], b);
        else {
          const [top, tall, wide] = n0 === "sail2" ? [48.58, 17.6, 18] : TOPS[o.kind][+n0[3]];
          B.set([tall, top, wide, -1, Q.f, Q.luff * calm, Q.ph + i * 1.9, 5.5], b);
        }
      }
    }
    return t;
  };
  // (the upper sails of the galleon: where their yard is, how tall, half as wide)
  const TOPS = { galleon: [[72, 17.1, 15.5], [84, 22, 17.5], [66, 14.4, 13.5]] }; // prettier-ignore
  // what is painted on a sail goes with it: the same bend, in the measure of the picture (20 by 20)
  const cloth = (o, i) => {
    const Q = o.rg,
      n = HD_MONS[o.kind].rig.findIndex(r => r[0] === "sail" + i);
    return Q && [20, 0, 20, -1, Q.f, Q.luff * (still.matches ? 0.3 : 1), Q.ph + n * 1.9, 20];
  };
  // the light of a lantern sways with it. q: where it hangs, in her measure
  const lamp = (o, q) => (o.rg ? [q[0] + o.rg.q[0] * 7, q[1], q[2] + o.rg.q[1] * 7] : q);
  return { start, tick, wind, trim, brace, cloth, lamp, WAY, hold: v => (held = v) };
})();
