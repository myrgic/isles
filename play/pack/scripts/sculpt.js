// A body as it is drawn: every part of it has an outline seen from in front and one seen from the side, on a bone, and what lies inside both is solid. The solids melt into one skin where they meet. That is the shape modeler Chaz's side made as a page (July to December 2026), here as a way to make a character in the game: shape.js takes a body like this under "drawn", with the same colours, eyes and marks as any other model, and easel.js is where one is drawn. Data, never code: a few thousand letters that go to a friend and are made solid there.
//   {J: {crown, chin, neck, waist, hips, shoulder, elbow, wrist, knuckles, tip, hip, knee, ankle, toe}   the joints, [x, y, z]. Those with a side to them are its left one
//    parts: {head, neck, chest, hips, shoulder, upperArm, foreArm, hand, thigh, shin, foot}               {c: colour, f: from in front, s: from the side, n: how square, k: how far it melts, bands: [[from, to, colour]]}
//    more: [{name, bone, at, c, f, s, n, k, both, cut, joint, bands}]                                      whatever else there is: horns, ears, hair, clothes
//    hair, ears: a colour, for those everybody can have; paws: true, for no fingers}
// The measure is the modeler's: a head is about 2.3 high, y goes DOWN, z the way they face. A point of a part's outline is [how far along the bone, 0 to 1, how far across]; the parts in the middle of the body (head, neck, chest, hips) have only their left half in f. A point of what is in more is [how far down, how far across] from its own place `at`, which goes with the bone.
// What comes out is cut at the joints into parts that turn, and each corner near a cut goes partly with the other side (S: [the other part, how much]), so that a shoulder or a hip bends as skin does. Nothing here knows the page.
"use strict";
const SCULPT = (() => {
  const TOP = { more: 48, points: 24, bands: 5 },
    MOST = { box: 1.6e6, all: 4e6 }; // (cells: in the box round all of it, and in those round each solid together)
  // the parts: from which joint to which, its bone. mid: in the middle, half of it is drawn. only: with one outline
  const PARTS = {
    head: { a: "chin", b: "crown", mid: true, label: "Head", n: 2.25, k: 0.08 },
    neck: { a: "neck", b: "chin", mid: true, label: "Neck", n: 2.1, k: 0.2 },
    chest: { a: "waist", b: "neck", mid: true, label: "Chest", n: 2.9, k: 0.18 },
    hips: { a: "hips", b: "waist", mid: true, label: "Hips", n: 2.6, k: 0.22 },
    shoulder: { a: "neck", b: "shoulder", only: "f", label: "Shoulder", n: 2.2, k: 0.24 },
    upperArm: { a: "shoulder", b: "elbow", label: "Upper arm", n: 2.7, k: 0.1 },
    foreArm: { a: "elbow", b: "wrist", label: "Forearm", n: 2.8, k: 0.09 },
    hand: { a: "wrist", b: "knuckles", label: "Hand", n: 2.8, k: 0.08 },
    thigh: { a: "hip", b: "knee", label: "Thigh", n: 2.8, k: 0.08 },
    shin: { a: "knee", b: "ankle", label: "Shin", n: 2.9, k: 0.1 },
    foot: { a: "ankle", b: "toe", only: "s", label: "Foot", n: 2.9, k: 0.12 },
  };
  const JOINTS = ["crown", "chin", "neck", "waist", "hips", "shoulder", "elbow", "wrist", "knuckles", "tip", "hip", "knee", "ankle", "toe"], // prettier-ignore
    SIDED = ["shoulder", "upperArm", "foreArm", "hand", "thigh", "shin", "foot"],
    ARM = ["upperArm", "foreArm", "hand"],
    LEG = ["thigh", "shin", "foot"],
    // (what hangs from what, for whoever moves a joint)
    BELOW = { hips: ["waist", "hip"], waist: ["neck"], neck: ["chin", "shoulder"], chin: ["crown"], shoulder: ["elbow"], elbow: ["wrist"], wrist: ["knuckles"], knuckles: ["tip"], hip: ["knee"], knee: ["ankle"], ankle: ["toe"] }, // prettier-ignore
    // what is in more may swing by itself: these roles of shape.js
    SWINGS = ["hair", "ear", "tail", "hang"];
  const below = j => (BELOW[j] || []).flatMap(c => [c, ...below(c)]);

  // ---- numbers
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = a => Math.hypot(a[0], a[1], a[2]),
    unit = a => {
      const l = len(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    flip = (p, m) => [p[0] * m, p[1], p[2]],
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    smooth = t => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t)),
    through = (A, B, C, D, u) =>
      0.5 * (2 * B + (C - A) * u + (2 * A - 5 * B + 4 * C - D) * u * u + (3 * B - A - 3 * C + D) * u * u * u),
    cr = (a, t) => {
      const n = a.length,
        i = clamp(Math.floor(t), 0, n - 2);
      return through(a[Math.max(0, i - 1)], a[i], a[i + 1], a[Math.min(n - 1, i + 2)], t - i);
    },
    smin = (a, b, k) => {
      const h = Math.max(k - Math.abs(a - b), 0) / k;
      return Math.min(a, b) - h * h * k * 0.25;
    };

  // ---- one solid along a bone. w: half as wide, f: how far to the front, b: to the back, all along it; s: how far it leans aside. n: 2 is round, 4 a box
  const N = 64;
  const seg = (a, b, front, w, f, bk, o = {}) => {
    const d = add(b, a, -1),
      Y = unit(d),
      X = unit(cross(Y, front)),
      Z = cross(X, Y),
      T = [[], [], [], []];
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * (w.length - 1);
      T[0].push(Math.max(0.012, cr(w, t)));
      T[1].push(cr(f, t));
      T[2].push(cr(bk, t));
      T[3].push(0);
    }
    return { a, b, X, Y, Z, L: len(d), T, n: o.n || 2.3, p: 0, k: o.k || 0.14, e: o.e || 0.07, c: o.c, R: Math.max(...w, ...f.map(Math.abs), ...bk.map(Math.abs)) + 0.02 }; // prettier-ignore
  };
  // how far a place is from it: less than nothing is inside. Its ends are blunt and a little rounded
  const far = (s, x, y, z) => {
    x -= s.a[0];
    y -= s.a[1];
    z -= s.a[2];
    const X = s.X,
      Y = s.Y,
      Z = s.Z,
      T = s.T,
      h = x * Y[0] + y * Y[1] + z * Y[2],
      t = Math.max(0, Math.min(N - 0.001, (h / s.L) * N)),
      i = t | 0,
      q = t - i,
      f = T[1][i] + (T[1][i + 1] - T[1][i]) * q,
      b = T[2][i] + (T[2][i + 1] - T[2][i]) * q,
      r = Math.max(0.012, (f - b) / 2);
    let u = Math.abs(x * X[0] + y * X[1] + z * X[2] - T[3][i] - (T[3][i + 1] - T[3][i]) * q),
      v = (x * Z[0] + y * Z[1] + z * Z[2] - (f + b) / 2) / r,
      w = T[0][i] + (T[0][i + 1] - T[0][i]) * q;
    if (s.p) w *= 1 - s.p * Math.max(0, Math.min(1, (h / s.L - 0.6) / 0.3)) * Math.max(0, Math.min(1, v));
    u /= w;
    v = Math.abs(v);
    const n = s.n,
      un = u ** (n - 1),
      vn = v ** (n - 1),
      S = un * u + vn * v,
      g = S ** (1 / n);
    let d;
    if (g < 0.15) d = -0.85 * Math.min(w, r);
    else {
      const c = S ** (1 / n - 1);
      d = (g - 1) / Math.max(Math.hypot((c * un) / w, (c * vn) / r), 0.3 / Math.max(w, r));
    }
    const e = Math.max(-h, h - s.L),
      k = s.e,
      j = Math.max(0, k - Math.abs(d - e)) / k;
    return d > 0 && e > 0 ? Math.hypot(d, e) : Math.max(d, e) + (j * j * k) / 4;
  };

  // ---- outlines
  // the whole way round: of a part in the middle only the left half is written down
  const loopOf = (k, view, P) =>
    PARTS[k] && PARTS[k].mid && view === "f" ? [...P, ...[...P].reverse().map(([t, w]) => [t, -w])] : P;
  const curve = (P, sub = 8) => {
    const n = P.length,
      o = [];
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
      for (let s = 0; s < sub; s++) o.push([0, 1].map(q => through(a[q], b[q], c[q], d[q], s / sub)));
    }
    return o;
  };
  // how far across it goes, at each of these heights
  const profile = (P, ts) =>
    ts.map(t => {
      let lo = 9e9,
        hi = -9e9;
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length];
        if (a[0] <= t === b[0] <= t) continue;
        const x = a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
      return hi < lo ? null : [lo, hi];
    });
  const range = P => [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0]))];

  // ---- the body's own axes
  // where a bone begins: what is in more goes with that
  const root = (B, bone) =>
    bone === "shoulder" ? mix(B.J.neck, B.J.shoulder, 0.2) : B.J[(PARTS[bone] || PARTS.chest).a];
  // Y along the bone, X across as seen from in front, Z across from the side. A foot lies flat, with Z up
  const frame = (B, k) => {
    if (typeof k !== "string") {
      // (what is on a limb was turned with it: `stand`)
      const w = B.turn ? (ARM.includes(k.bone) ? B.turn[0] : LEG.includes(k.bone) ? B.turn[1] : 0) : 0,
        c = Math.cos(w),
        n = Math.sin(w),
        [x, y, z] = k.at;
      return { A: add(root(B, k.bone), [x * c - y * n, x * n + y * c, z]), Y: [-n, c, 0], X: [c, n, 0], Z: [0, 0, 1], L: 1 }; // prettier-ignore
    }
    const p = PARTS[k],
      A = B.J[p.a],
      E = k === "foot" ? [B.J.toe[0], A[1], B.J.toe[2]] : B.J[p.b],
      d = add(E, A, -1),
      L = Math.max(0.05, len(d)),
      Y = d.map(v => v / L),
      ref = k === "foot" ? [0, -1, 0] : [0, 0, 1],
      Z = unit(add(ref, Y, -dot(ref, Y)));
    let X = cross(Y, Z);
    if (X[0] < 0 || (Math.abs(X[0]) < 0.3 && X[1] > 0 && k === "shoulder")) X = X.map(v => -v);
    return { A, Y, Z, X, L };
  };
  // the solid that lies inside both of its outlines. m: -1 for the right one
  const solid = (B, k, m = 1) => {
    const own = typeof k !== "string",
      q = own ? k : B.parts[k],
      thin = own ? 0.05 : 0.16,
      F = frame(B, k),
      cf = curve(loopOf(k, "f", q.f)),
      cs = q.s && curve(q.s);
    let [t0, t1] = range(cf);
    if (cs) {
      const [a, b] = range(cs);
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
    }
    if (t1 - t0 < 0.02) t1 = t0 + 0.02;
    // (an end that comes to a point is cut off where it is thinner than anything could be)
    const ends = c => {
        const ts = [...Array(41).keys()].map(i => t0 + ((t1 - t0) * (i + 0.5)) / 41),
          pr = profile(c, ts).map(v => (v ? v[1] - v[0] : 0)),
          most = Math.max(...pr) * thin;
        let a = 0,
          b = 40;
        while (a < 20 && pr[a] <= most) a++;
        while (b > 20 && pr[b] <= most) b--;
        return [ts[a] - (t1 - t0) / 82, ts[b] + (t1 - t0) / 82];
      },
      c1 = ends(cf),
      c2 = cs ? ends(cs) : c1;
    t0 = Math.max(c1[0], c2[0]);
    t1 = Math.max(t0 + 0.02, Math.min(c1[1], c2[1]));
    const ts = [...Array(N + 1).keys()].map(i => t0 + (t1 - t0) * clamp(i / N, 0.003, 0.997)),
      fill = a => {
        let l = a.find(Boolean) || [-0.05, 0.05];
        return a.map(v => (l = v || l));
      },
      W = fill(profile(cf, ts)),
      D = cs
        ? fill(profile(cs, ts))
        : W.map(([a, b]) => {
            const h = ((b - a) / 2) * 0.95;
            return [-h, h];
          }),
      T = [
        W.map(([a, b]) => Math.max(0.015, (b - a) / 2)),
        D.map(v => v[1]),
        D.map(v => Math.min(v[0], v[1] - 0.03)),
        W.map(([a, b]) => ((a + b) / 2) * m),
      ],
      big = Math.max(...T[0]);
    return {
      a: flip(add(F.A, F.Y, t0 * F.L), m),
      b: flip(add(F.A, F.Y, t1 * F.L), m),
      X: flip(F.X, m).map(v => v * m),
      Y: flip(F.Y, m),
      Z: flip(F.Z, m),
      L: Math.max(0.03, (t1 - t0) * F.L),
      T,
      n: q.n,
      p: k === "head" ? 0.2 : 0,
      k: Math.max(0.01, q.k),
      e: Math.min(k === "head" ? 0.05 : 0.16, big * 0.4),
      R: Math.max(...T[0].map((w, i) => w + Math.abs(T[3][i])), ...T[1].map(Math.abs), ...T[2].map(Math.abs)) + 0.02,
      c: q.c,
      // (a stripe of another colour, from and to along the bone)
      bands: (q.bands || []).map(([a, b, c]) => [(a - t0) * F.L, (b - t0) * F.L, c]),
      cut: !!q.cut,
    };
  };
  // the box the head fills: hc its middle, hs how large it is beside one that is 1 wide, high and deep
  const headBox = B => {
    const F = frame(B, "head"),
      q = B.parts.head,
      cf = curve(loopOf("head", "f", q.f)),
      cs = curve(q.s),
      ys = cf.map(p => F.A[1] + F.Y[1] * p[0] * F.L),
      zs = cs.map(p => F.A[2] + F.Y[2] * p[0] * F.L + F.Z[2] * p[1]),
      top = Math.min(...ys),
      low = Math.max(...ys),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs),
      hy = (low - top) / 2.27;
    return { hs: [Math.max(...cf.map(p => p[1])) / 0.97, hy, (z1 - z0) / 1.96], hc: [0, top + hy, (z0 + z1) / 2 + (0.02 * (z1 - z0)) / 1.96] }; // prettier-ignore
  };
  // the fingers: [root, two bends, tip] of each and how thick. The palm says how thick, the joint `tip` how long
  const digits = B => {
    const J = B.J,
      F = frame(B, "hand"),
      P = solid(B, "hand"),
      i = N - 4,
      hw = Math.max(0.04, (P.T[1][i] - P.T[2][i]) / 2),
      zc = (P.T[1][i] + P.T[2][i]) / 2,
      ac = F.Z,
      pn = F.X.map(v => -v),
      pe = J.knuckles,
      dh = unit(add(J.tip, pe, -1)),
      fl = Math.max(0.15, len(add(J.tip, pe, -1))) / 1.3,
      o = add(add(pe, ac, zc), P.X, P.T[3][i]),
      out = [];
    for (let j = 0; j < 4; j++) {
      const c = (1.5 - j) * hw * 0.55,
        l = fl * [1, 1.14, 1.06, 0.84][j],
        b0 = add(add(o, ac, c), dh, -0.1),
        d1 = unit(add(add(dh, ac, (1.5 - j) * 0.13), pn, 0.12)),
        k1 = add(b0, d1, l * 0.58),
        d2 = unit(add(d1, pn, 0.22));
      out.push({ c: [b0, k1, add(k1, d2, l * 0.29), add(k1, d2, l * 0.56)], r: hw * 0.265 });
    }
    const w = add(pe, J.wrist, -1),
      pd = unit(w),
      t0 = add(add(J.wrist, pd, len(w) * 0.24), ac, zc + hw * 0.55),
      td = unit(add(add(pd, ac, 0.85), pn, 0.25)),
      tk = add(t0, td, hw * 0.72),
      te = unit(add(pd, ac, 0.3));
    out.push({ c: [t0, tk, add(tk, te, fl * 0.28), add(tk, te, fl * 0.56)], r: hw * 0.32, thumb: true });
    return out;
  };

  // ---- how they stand while they are made: arms down beside them and legs under them, however they were drawn, for that is how every pose in the game begins. Only the joints move: the outlines go with their bones
  const turnAll = (J, from, names, w) => {
    const c = Math.cos(w),
      s = Math.sin(w),
      o = J[from];
    for (const n of names) {
      const [x, y, z] = add(J[n], o, -1);
      J[n] = [o[0] + x * c - y * s, o[1] + x * s + y * c, z + o[2]];
    }
  };
  const stand = B => {
    const J = Object.fromEntries(JOINTS.map(k => [k, [...B.J[k]]])),
      M = { ...B, J },
      out = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), // (from straight down)
      wide = q => solid(M, q),
      core = [wide("chest"), wide("hips"), wide("thigh")];
    // the legs: a little apart, no more
    const l = out(J.hip, J.ankle),
      leg = l - clamp(l, -0.02, 0.07);
    turnAll(J, "hip", ["knee", "ankle", "toe"], leg);
    // the arms: as close as they hang without being in the body
    const had = out(J.shoulder, J.wrist),
      from = J.shoulder,
      names = ["elbow", "wrist", "knuckles", "tip"],
      was = names.map(n => [...J[n]]);
    for (let w = 0.1; ; w += 0.03) {
      names.forEach((n, i) => (J[n] = [...was[i]]));
      turnAll(J, "shoulder", names, had - w);
      M.turn = [had - w, leg];
      if (w > 0.55) break;
      const arm = ["upperArm", "foreArm", "hand"].map(k => wide(k));
      let clear = true;
      for (const a of arm)
        for (let i = 0; i <= 8 && clear; i++) {
          const p = add(a.a, a.Y, (a.L * i) / 8);
          if (p[1] < from[1] + 0.9) continue; // (at the shoulder they are one)
          clear = Math.min(...core.map(s => far(s, ...add(p, a.X, a.T[3][i * 8])))) > a.T[0][i * 8] + 0.02;
        }
      if (clear) break;
    }
    return M;
  };

  // ---- what there is to melt, by what turns as one: the body, the head, each arm, each leg, and what swings by itself
  const gather = B => {
    const J = B.J,
      at = (m, L) => L.map(k => solid(B, k, m)),
      G = { core: at(1, ["chest", "hips", "neck", "shoulder"]), head: [solid(B, "head")], arm1: at(1, ARM), leg1: at(1, LEG), "arm-1": at(-1, ARM), "leg-1": at(-1, LEG), swing: [] }, // prettier-ignore
      { hs, hc } = headBox(B),
      W = (x, y, z) => [hc[0] + x * hs[0], hc[1] + y * hs[1], hc[2] + z * hs[2]],
      sc = (hs[0] + hs[1] + hs[2]) / 3,
      up = a => a.map(v => v * sc);
    G.core.push(solid(B, "shoulder", -1));
    const skin = B.parts.head.c;
    // the tip of a nose
    G.head.push(seg(W(0, 0.62, 0.8), W(0, 0.79, 0.84), [0, 0, 1], up([0.02, 0.04, 0.06]), up([0.02, 0.06, 0.13]), up([-0.1, -0.1, -0.1]), { n: 2, k: 0.05, c: skin, e: 0.04 })); // prettier-ignore
    if (B.ears)
      for (const m of [-1, 1]) G.head.push(seg(W(m * 0.8, 0.38, 0), W(m * 2.36, -0.18, -0.42), [0, -1, 0], up([0.13, 0.17, 0.15, 0.11, 0.05]), up([0.13, 0.16, 0.13, 0.09, 0.05]), up([-0.13, -0.17, -0.1, -0.07, -0.05]), { n: 2.1, k: 0.05, c: B.ears, e: 0.03 })); // prettier-ignore
    if (B.hair) {
      G.cap = { hs, hc, c: B.hair };
      const R = Math.PI / 180;
      for (const [an, y1, r, l] of [
        [52, 0.98, 0.17, 0.2],
        [78, 1.12, 0.2, 0.24],
        [104, 1.22, 0.22, 0.3],
        [130, 1.3, 0.24, 0.3],
        [156, 1.38, 0.24, 0.26],
        [180, 1.42, 0.24, 0.24],
      ])
        // prettier-ignore
        for (const m of an === 180 ? [1] : [-1, 1]) {
          const sx = m * Math.sin(an * R),
            cz = Math.cos(an * R);
          G.head.push(seg(W(sx * 1.06, 0.25, cz * 1.06 - 0.08), W(sx * (1.1 + l), y1, cz * (1.06 + l) - 0.08), [sx, 0, cz], up([r, r * 1.1, r * 0.75, 0.015]), up([0.16, 0.17, 0.11, 0.01]), up([-0.12, -0.13, -0.09, -0.01]), { n: 2, k: 0.06, c: B.hair, e: 0.03 })); // prettier-ignore
        }
      G.head.push(seg(W(0, -1.25, -0.1), W(0.32, -1.62, -0.02), [0, 0, 1], up([0.1, 0.09, 0.05, 0.01]), up([0.08, 0.08, 0.05, 0.01]), up([-0.08, -0.08, -0.05, -0.01]), { n: 2, k: 0.08, c: B.hair, e: 0.02 })); // prettier-ignore
    }
    for (const e of B.more)
      for (const m of e.both ? [1, -1] : [1]) {
        const s = solid(B, e, m),
          on = ARM.includes(e.bone) ? "arm" + m : LEG.includes(e.bone) ? "leg" + m : e.bone === "head" ? "head" : "core"; // prettier-ignore
        if (e.joint && !e.cut) {
          // it hangs by the end that is nearer to what it hangs from
          const c = on === "head" ? hc : flip(root(B, e.bone), m),
            end = [s.a, s.b].sort((p, q) => len(add(p, c, -1)) - len(add(q, c, -1)))[0];
          G.swing.push({ s, on: e.bone, m: e.both ? m : 0, role: e.joint, at: mix(end, mix(s.a, s.b, 0.5), 0.12) });
        } else G[on].push(s);
      }
    return { G, hs, hc };
  };

  // ---- fields: how far every place of a lattice is from what there is. All of them lie on one lattice, so two that are the same somewhere give the same skin there, to the last bit
  const NONE = 1;
  const boxOf = (L, cell, pad = 0.15, within) => {
    const lo = [9e9, 9e9, 9e9],
      hi = [-9e9, -9e9, -9e9];
    for (const s of L)
      for (const p of [s.a, s.b])
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], p[i] - s.R - pad);
          hi[i] = Math.max(hi[i], p[i] + s.R + pad);
        }
    const o = lo.map((v, i) => Math.floor((within ? Math.max(v, within.o[i] * cell) : v) / cell)),
      e = hi.map((v, i) => Math.ceil((within ? Math.min(v, (within.o[i] + within.n[i]) * cell) : v) / cell)), // prettier-ignore
      n = o.map((v, i) => Math.max(1, e[i] - v + 2));
    return { o, n, size: n[0] * n[1] * n[2] };
  };
  // how far from its bone it can matter, at every height of it, squared
  const girth = (s, more) => {
    const g = s.T[0].map((w, i) => Math.abs(s.T[3][i]) + Math.hypot(w, Math.max(Math.abs(s.T[1][i]), Math.abs(s.T[2][i])))); // prettier-ignore
    return g.map((v, i) => (Math.max(v, g[Math.max(0, i - 1)], g[Math.min(N, i + 1)]) + more) ** 2);
  };
  // near: only there is it asked for: {at, r}
  const raster = (L, box, cell, near) => {
    const { o, n } = box,
      F = new Float32Array(box.size).fill(NONE),
      // (further off than anything melts, nothing is asked)
      reach = Math.min(0.4, Math.max(0.15, ...L.map(s => s.k)) + 2 * cell);
    for (const s of L) {
      const m = s.R + reach,
        wide = girth(s, reach),
        lo = -reach,
        hi = s.L + reach,
        step = N / s.L,
        b0 = [0, 1, 2].map(i => Math.max(0, Math.floor(Math.max(Math.min(s.a[i], s.b[i]) - m, near ? near.at[i] - near.r : -9e9) / cell) - o[i])), // prettier-ignore
        b1 = [0, 1, 2].map(i => Math.min(n[i] - 1, Math.ceil(Math.min(Math.max(s.a[i], s.b[i]) + m, near ? near.at[i] + near.r : 9e9) / cell) - o[i])), // prettier-ignore
        Y = s.Y;
      for (let z = b0[2]; z <= b1[2]; z++)
        for (let y = b0[1]; y <= b1[1]; y++) {
          const py = (o[1] + y) * cell,
            pz = (o[2] + z) * cell,
            ey = py - s.a[1],
            ez = pz - s.a[2];
          for (let x = b0[0], i = (z * n[1] + y) * n[0] + x; x <= b1[0]; x++, i++) {
            const px = (o[0] + x) * cell,
              ex = px - s.a[0],
              al = ex * Y[0] + ey * Y[1] + ez * Y[2];
            if (al < lo || al > hi || ex * ex + ey * ey + ez * ez - al * al > wide[Math.max(0, Math.min(N, (al * step) | 0))]) continue; // prettier-ignore
            const d = far(s, px, py, pz);
            if (d > reach) continue;
            F[i] = s.cut ? -smin(-F[i], d, s.k) : smin(F[i], d, s.k);
          }
        }
    }
    return F;
  };
  // the hair that lies on a head: thick at the top, in points round its hem, shorter over the face
  const cap = ({ hs, hc }, x, y, z) => {
    const u = (x - hc[0]) / hs[0],
      v = (y - hc[1]) / hs[1],
      w = (z - hc[2]) / hs[2],
      g = Math.hypot(u / 1.3, (v + 0.19) / 1.15, (w + 0.08) / 1.3),
      an = Math.atan2(u, w + 0.08),
      f = Math.cos(an),
      zig = Math.abs(((((an / Math.PI) * 9) % 1) + 1) % 1 - 0.5) * 2, // prettier-ignore
      hem = (f > 0 ? 0.72 - 0.66 * f ** 1.5 : 0.72 - 0.3 * f) + (zig - 0.5) * 0.2;
    return (Math.max((g - 1) * 1.22, (v - hem) * 0.75, 0.06 - (g - 0.72) * 1.1) * (hs[0] + hs[1] + hs[2])) / 3;
  };
  const E12 = [[0, 1, 0, 0, 0, 0], [2, 3, 0, 1, 0, 0], [4, 5, 0, 0, 1, 0], [6, 7, 0, 1, 1, 0], [0, 2, 0, 0, 0, 1], [1, 3, 1, 0, 0, 1], [4, 6, 0, 0, 1, 1], [5, 7, 1, 0, 1, 1], [0, 4, 0, 0, 0, 2], [1, 5, 1, 0, 0, 2], [2, 6, 0, 1, 0, 2], [3, 7, 1, 1, 0, 2]]; // prettier-ignore
  // the skin of a field (naive surface nets): {V: places, N: which way it looks, I}
  const skinOf = (F, { o, n }, cell) => {
    const [nx, ny, nz] = n,
      sy = nx,
      sz = nx * ny,
      id = new Int32Array(F.length).fill(-1),
      V = [],
      No = [],
      I = [],
      lp = (a, b, t) => a + (b - a) * t,
      c = new Float64Array(8);
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          const i = z * sz + y * sy + x;
          c[0] = F[i];
          c[1] = F[i + 1];
          c[2] = F[i + sy];
          c[3] = F[i + sy + 1];
          c[4] = F[i + sz];
          c[5] = F[i + sz + 1];
          c[6] = F[i + sz + sy];
          c[7] = F[i + sz + sy + 1];
          let k = 0;
          for (let j = 0; j < 8; j++) if (c[j] < 0) k++;
          if (!k || k === 8) continue;
          let X = 0,
            Y = 0,
            Z = 0,
            q = 0;
          for (const [a, b, dx, dy, dz, ax] of E12)
            if (c[a] < 0 !== c[b] < 0) {
              const t = c[a] / (c[a] - c[b]);
              X += dx + (ax === 0 ? t : 0);
              Y += dy + (ax === 1 ? t : 0);
              Z += dz + (ax === 2 ? t : 0);
              q++;
            }
          X /= q;
          Y /= q;
          Z /= q;
          const g = [
              lp(lp(c[1] - c[0], c[3] - c[2], Y), lp(c[5] - c[4], c[7] - c[6], Y), Z),
              lp(lp(c[2] - c[0], c[3] - c[1], X), lp(c[6] - c[4], c[7] - c[5], X), Z),
              lp(lp(c[4] - c[0], c[5] - c[1], X), lp(c[6] - c[2], c[7] - c[3], X), Y),
            ],
            // (onto the skin itself: the middle of where it is crossed lies a little beside it)
            v = lp(lp(lp(c[0], c[1], X), lp(c[2], c[3], X), Y), lp(lp(c[4], c[5], X), lp(c[6], c[7], X), Y), Z),
            g2 = Math.max(dot(g, g), 1e-9),
            by = clamp(-v / g2, -0.4 / Math.sqrt(g2), 0.4 / Math.sqrt(g2));
          id[i] = V.length;
          V.push([
            (o[0] + x + clamp(X + g[0] * by, 0, 1)) * cell,
            (o[1] + y + clamp(Y + g[1] * by, 0, 1)) * cell,
            (o[2] + z + clamp(Z + g[2] * by, 0, 1)) * cell,
          ]);
          No.push(unit(g));
        }
    const Q = (a, b, c1, d, f) => {
      if (a < 0 || b < 0 || c1 < 0 || d < 0) return;
      // (the shorter way across, so that a ridge isn't a saw)
      const l = (p, q) => len(add(V[p], V[q], -1));
      const T = l(a, c1) <= l(b, d) ? [a, b, c1, a, c1, d] : [a, b, d, b, c1, d];
      if (f) T.reverse();
      I.push(...T);
    };
    for (let z = 1; z < nz - 1; z++)
      for (let y = 1; y < ny - 1; y++)
        for (let x = 1; x < nx - 1; x++) {
          const i = z * sz + y * sy + x,
            s = F[i] < 0;
          if (s !== F[i + 1] < 0) Q(id[i - sy - sz], id[i - sz], id[i], id[i - sy], s);
          if (s !== F[i + sy] < 0) Q(id[i - 1 - sz], id[i - 1], id[i], id[i - sz], s);
          if (s !== F[i + sz] < 0) Q(id[i - 1 - sy], id[i - sy], id[i], id[i - 1], s);
        }
    let No2 = No;
    for (let r = 0; r < 2; r++) {
      const A = No2.map(v => [v[0] * 2, v[1] * 2, v[2] * 2]);
      for (let i = 0; i < I.length; i += 3)
        for (let e = 0; e < 3; e++) {
          const p = I[i + e],
            q = I[i + ((e + 1) % 3)];
          if (dot(No2[p], No2[q]) > 0.3)
            for (let k = 0; k < 3; k++) {
              A[p][k] += No2[q][k];
              A[q][k] += No2[p][k];
            }
        }
      No2 = A.map(unit);
    }
    return { V, N: No2, I };
  };
  // which colour a place has: that of whatever is nearest. L: solids; hues: [names]. [how far from each colour]
  const hueAt =
    (L, hues, capOf, wide = L.map(s => girth(s, 0.3))) =>
    p => {
      const D = new Array(hues.length).fill(9);
      for (let n = 0; n < L.length; n++) {
        const s = L[n];
        const h = (p[0] - s.a[0]) * s.Y[0] + (p[1] - s.a[1]) * s.Y[1] + (p[2] - s.a[2]) * s.Y[2],
          e = Math.max(0, -h, h - s.L),
          r2 = (p[0] - s.a[0]) ** 2 + (p[1] - s.a[1]) ** 2 + (p[2] - s.a[2]) ** 2 - h * h;
        if (e > 0.3 || r2 > wide[n][Math.max(0, Math.min(N, ((h / s.L) * N) | 0))]) continue;
        const d = Math.abs(far(s, p[0], p[1], p[2])) * (s.cut ? 0.9 : 1) - (s.cut ? 0.004 : 0);
        let own = d;
        for (const [a, b, c] of s.bands || []) {
          const out = Math.max(a - h, h - b), // (less than nothing: in it)
            i = hues.indexOf(c);
          D[i] = Math.min(D[i], d + Math.max(0, out) * 0.7);
          own = Math.max(own, d + Math.max(0, -out) * 0.7);
        }
        const i = hues.indexOf(s.c);
        D[i] = Math.min(D[i], own);
      }
      if (capOf) {
        const i = hues.indexOf(capOf.c);
        D[i] = Math.min(D[i], Math.abs(cap(capOf, p[0], p[1], p[2])));
      }
      return D;
    };

  // ---- cutting. A mesh is {V, N, I, X: more numbers for each corner}. w: a number for each: [what has less than nothing, what has more], with corners of their own along the cut
  const cutBy = (M, w) => {
    const side = [0, 1].map(() => ({ V: [], N: [], I: [], X: [], at: new Map() })),
      own = (s, k, f) => {
        const o = side[s];
        let i = o.at.get(k);
        if (i === undefined) {
          const [v, n, x] = f();
          o.at.set(k, (i = o.V.length));
          o.V.push(v);
          o.N.push(n);
          o.X.push(x);
        }
        return i;
      },
      put = (s, i) => own(s, i, () => [M.V[i], M.N[i], M.X[i]]),
      edge = (s, a, b) => {
        if (a > b) [a, b] = [b, a];
        const t = w[a] / (w[a] - w[b]);
        return own(s, a + "," + b, () => [
          mix(M.V[a], M.V[b], t),
          unit(mix(M.N[a], M.N[b], t)),
          mix(M.X[a], M.X[b], t),
        ]);
      };
    for (let i = 0; i < M.I.length; i += 3) {
      const T = [M.I[i], M.I[i + 1], M.I[i + 2]],
        up = T.map(k => w[k] >= 0);
      if (up[0] === up[1] && up[1] === up[2]) {
        side[+up[0]].I.push(...T.map(k => put(+up[0], k)));
        continue;
      }
      const j = up[0] === up[1] ? 2 : up[1] === up[2] ? 0 : 1,
        [o, a, b] = [T[j], T[(j + 1) % 3], T[(j + 2) % 3]],
        s = +up[j];
      side[s].I.push(put(s, o), edge(s, o, a), edge(s, o, b));
      const r = 1 - s,
        [p, q, A1, B1] = [edge(r, o, a), edge(r, o, b), put(r, a), put(r, b)];
      side[r].I.push(p, A1, B1, p, B1, q);
    }
    return side.map(({ V, N, I, X }) => ({ V, N, I, X }));
  };
  // a ball, to be seen from outside
  const ball = (c, r, n = 14) => {
    const o = { V: [], N: [], I: [], X: [] },
      h = n / 2;
    for (let i = 0; i <= h; i++)
      for (let j = 0; j < n; j++) {
        const a = (i / h) * Math.PI,
          b = (j / n) * 2 * Math.PI,
          q = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
        o.V.push(add(c, q, r));
        o.N.push(q);
        o.X.push([]);
        if (!i) continue;
        const k = i * n + j,
          l = i * n + ((j + 1) % n);
        o.I.push(k, l, k - n, l, l - n, k - n);
      }
    return o;
  };
  const join = (...L) => {
    const o = { V: [], N: [], I: [], X: [] };
    for (const M of L) {
      const b = o.V.length;
      for (const k of ["V", "N", "X"]) o[k] = o[k].concat(M[k]);
      for (const i of M.I) o.I.push(i + b);
    }
    return o;
  };
  // the pieces of a mesh that hang together, the largest first
  const pieces = M => {
    const up = Int32Array.from(M.V, (_, i) => i),
      top = i => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      };
    for (let i = 0; i < M.I.length; i += 3) for (const j of [1, 2]) up[top(M.I[i + j])] = top(M.I[i]);
    const L = new Map();
    for (let i = 0; i < M.I.length; i += 3) {
      const k = top(M.I[i]);
      if (!L.has(k)) L.set(k, []);
      L.get(k).push(M.I[i], M.I[i + 1], M.I[i + 2]);
    }
    return [...L.values()].sort((a, b) => b.length - a.length).map(I => ({ ...M, I }));
  };
  // without the crumbs a point leaves that is thinner than a cell
  const whole = M => join(...pieces(M).filter((q, i) => !i || q.I.length > 120));
  // (corners that nobody uses any more go)
  const lean = M => {
    const at = new Map(),
      o = { V: [], N: [], I: [], X: [] };
    for (const i of M.I) {
      let j = at.get(i);
      if (j === undefined) {
        at.set(i, (j = o.V.length));
        for (const k of ["V", "N", "X"]) o[k].push(M[k][i]);
      }
      o.I.push(j);
    }
    return o;
  };
  // each colour by itself, its border where two are just as near and not along the lattice. [[the colour, a mesh], ...]
  const byHue = (M, hues) => {
    let rest = M;
    const out = [];
    for (let h = 0; h < hues.length && rest.I.length; h++) {
      const [no, yes] = cutBy(rest, rest.X.map(D => D.reduce((m, d, i) => (i > h && d < m ? d : m), 99) - D[h])); // prettier-ignore
      if (yes.I.length) out.push([h, yes]);
      rest = no;
    }
    return out;
  };

  // ---- the whole of it. fine: how many cells there are to its height; by: how many times as large they are after all. {parts: [{name, role, arg, of, at, meshes}], hc, hs, scale, low}
  const make = (B0, fine = 95, by = 1) => {
    const B = stand(B0),
      J = B.J,
      { G, hs, hc } = gather(B),
      ys = Object.values(J).map(p => p[1]),
      total = Math.max(...ys) - Math.min(...ys) + 0.3,
      hues = [...new Set([...Object.values(B.parts), ...B.more].flatMap(q => [q.c, ...(q.bands || []).map(b => b[2])]).concat(B.hair || [], B.ears || []))]; // prettier-ignore
    let cell = total / fine;
    // (whoever is far wider than they are high is made coarser, and takes no longer)
    // (and so is whatever has a great deal in it: all there is to look through, each solid by itself, is held to MOST. What comes from somebody else can't keep a device busy for longer than that)
    const hood = G.cap ? [{ a: hc, b: hc, R: 1.7 * Math.max(...hs) }] : [],
      all = [
        ...G.core,
        ...G.head,
        ...hood,
        ...["arm1", "arm-1", "leg1", "leg-1"].flatMap(k => G[k]),
        ...G.swing.map(q => q.s),
      ],
      load = () =>
        Math.max(boxOf(all, cell).size / MOST.box, all.reduce((n, s) => n + boxOf([s], cell).size, 0) / MOST.all);
    for (let i = 0, k; i < 6 && (k = load()) > 1; i++) cell *= Math.cbrt(k) * 1.02;
    cell *= by;

    // where a limb meets the body: its middle, how thick it is there, which way it leaves
    const meet = (m, arm) => {
      const at = flip(arm ? J.shoulder : J.hip, m),
        s = G[(arm ? "arm" : "leg") + m][0],
        i = clamp(Math.round((dot(add(at, s.a, -1), s.Y) / s.L) * N), 0, N),
        r = clamp((s.T[0][i] + (s.T[1][i] - s.T[2][i]) / 2) / 2, 0.12, 1.2),
        n = unit(arm ? [m, 0.55, 0] : [m * 0.55, 1, 0]);
      return { at, r, n, r0: r * 2.3 + 0.1, k: arm ? 0.13 : 0.1, by: G[(arm ? "arm" : "leg") + m] };
    };
    const from = ({ at }, p) => Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]),
      ramp = (q, p) => Math.max(0, from(q, p) - q.r0) * 1.5;
    const each = (box, f) => {
      const { o, n } = box;
      for (let z = 0, i = 0; z < n[2]; z++)
        for (let y = 0; y < n[1]; y++)
          for (let x = 0; x < n[0]; x++, i++) f(i, [(o[0] + x) * cell, (o[1] + y) * cell, (o[2] + z) * cell]);
    };
    const J4 = { "arm1": meet(1, true), "arm-1": meet(-1, true), "leg1": meet(1, false), "leg-1": meet(-1, false) }; // prettier-ignore
    const solidAt = (L, p) => {
      let d = NONE;
      for (const s of L) {
        const e = far(s, p[0], p[1], p[2]);
        if (e <= 0.4) d = s.cut ? -smin(-d, e, s.k) : smin(d, e, s.k);
      }
      return d;
    };
    // on which side of the seam a place of the skin is: more than nothing is the limb's
    const side = (q, p, child) => {
      if (child && from(q, p) > q.r0 * 1.7) return 9;
      const a = add(p, q.at, -1),
        up = ramp(q, p),
        w = Math.min(dot(a, q.n), solidAt(G.core, p) - solidAt(q.by, p));
      return child ? w + up : w - up;
    };
    // how much a corner near a seam goes with the other side: half at the seam itself, on both sides of it
    const share = (w, band, d, ring) =>
      smooth(0.5 - Math.abs(w) / (2 * band)) * (1 - smooth((d - ring) / (ring * 0.8)));

    const out = [];
    const part = (name, role, arg, of, at, mesh, seams = []) => {
      const i = out.length;
      out.push({ name, role, arg, of, at, meshes: byHue(mesh, hues), seams });
      return i;
    };
    const dress = (M, L, capOf) => (
      (M.X = M.V.map(
        (
          f => p =>
            f(p)
        )(hueAt(L, hues, capOf)),
      )),
      M
    );
    // a corner's [other part, how much], as it is at the end: worked out from where it is
    const ringOf = (M, w, at) => {
      let r = 0;
      for (let i = 0; i < M.V.length; i++) if (Math.abs(w[i]) < cell * 1.2) r = Math.max(r, len(add(M.V[i], at, -1)));
      return r;
    };

    // the body, with the beginnings of all four limbs
    {
      const box = boxOf([...G.core, ...Object.values(J4).map(q => ({ a: q.at, b: q.at, R: q.r0 * 1.2 }))], cell),
        C = raster(G.core, box, cell),
        F = C.slice();
      for (const q of Object.values(J4)) {
        const near = { at: q.at, r: q.r0 * 1.5 },
          L = raster(q.by, box, cell, near),
          { o, n } = box,
          b0 = [0, 1, 2].map(i => Math.max(0, Math.floor((q.at[i] - near.r) / cell) - o[i])),
          b1 = [0, 1, 2].map(i => Math.min(n[i] - 1, Math.ceil((q.at[i] + near.r) / cell) - o[i]));
        for (let z = b0[2]; z <= b1[2]; z++)
          for (let y = b0[1]; y <= b1[1]; y++)
            for (let x = b0[0], i = (z * n[1] + y) * n[0] + x; x <= b1[0]; x++, i++) {
              if (L[i] >= NONE) continue;
              const d = smin(C[i], L[i] + ramp(q, [(o[0] + x) * cell, (o[1] + y) * cell, (o[2] + z) * cell]), q.k);
              if (d < F[i]) F[i] = d;
            }
      }
      let M = dress(skinOf(F, box, cell), [...G.core, ...Object.values(J4).flatMap(q => q.by.slice(0, 1).concat(q.by.slice(3)))]); // prettier-ignore
      const seams = [];
      for (const [k, q] of Object.entries(J4)) {
        const w = M.V.map(p => (from(q, p) > q.r0 * 1.7 ? -9 : side(q, p, false)));
        q.ring = ringOf(M, w, q.at);
        // (what lies beyond the seam and has nothing to do with the limb stays)
        const [stay, gone] = cutBy(M, w);
        M = join(stay, ...pieces(gone).slice(1).map(lean));
        seams.push({ to: k, w: p => side(q, p, false), at: q.at, ring: q.ring, band: q.r * 0.75, fork: k.startsWith("leg") ? 1 : 0 }); // prettier-ignore
      }
      // (and a filling inside the hips. Each leg is made without the other, so where both meet the skins don't quite: what is seen there then is this, and not the sky)
      {
        const all = [...G.core, ...J4.leg1.by, ...J4["leg-1"].by],
          low = J.hip[1],
          L = [-1, 0, 1].map(m => {
            // (as far down as there is something thick enough)
            const best = [0, 0.15, 0.3, 0.45]
              .map(y => [m * J.hip[0] * 0.8, low + y * (m ? 0.6 : 1), (J.hip[2] + J.hips[2]) / 2 - 0.05])
              .map(c => [c, -solidAt(all, c)])
              .sort((a, b) => b[1] - a[1])[0];
            return best[1] > 2 * cell ? ball(best[0], best[1] * 0.86) : null;
          }).filter(Boolean); // prettier-ignore
        if (L.length) M = join(M, dress(join(...L), all));
      }
      part("body", "", 0, -1, [...J.hips], M, seams);
    }
    // the head, over the end of the neck
    {
      const L = G.head,
        box = boxOf(G.cap ? [...L, { a: hc, b: hc, R: 1.7 * Math.max(...hs) }] : L, cell),
        F = raster(L, box, cell);
      if (G.cap)
        each(box, (i, p) => {
          if (Math.abs(p[0] - hc[0]) > 1.7 * hs[0]) return;
          const d = cap(G.cap, ...p);
          if (d < F[i]) F[i] = d;
        });
      part("head", "head", 0, 0, add(J.chin, [0, 0.1, -0.05]), lean(whole(dress(skinOf(F, box, cell), L, G.cap))));
    }
    // the limbs, each with a little of the body to grow out of
    const HANDS = B.paws ? [] : digits(B);
    const tube = ({ c, r }, m, hue) => {
      const V = [],
        No = [],
        I = [],
        R = 9,
        P = c.map(p => flip(p, m)),
        S = [];
      for (let i = 0; i <= 9; i++) {
        const t = (i / 9) * 3,
          j = Math.min(2, t | 0),
          at = [0, 1, 2].map(q => through(...[Math.max(0, j - 1), j, j + 1, Math.min(3, j + 2)].map(k => P[k][q]), t - j)); // prettier-ignore
        S.push([at, r * (1 - 0.12 * (t / 3))]);
      }
      const end = unit(add(P[3], P[2], -1)),
        [last, lr] = S.pop();
      for (const [d, k] of [[-0.55, 1], [0, 0.94], [0.45, 0.76], [0.78, 0.42]]) S.push([add(last, end, lr * d), lr * k]); // prettier-ignore
      let side0 = null;
      S.forEach(([at, q], i) => {
        const d = unit(add(S[Math.min(S.length - 1, i + 1)][0], S[Math.max(0, i - 1)][0], -1)),
          u = unit(side0 ? add(side0, d, -dot(side0, d)) : cross(d, Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0])),
          v = cross(d, u);
        side0 = u;
        for (let j = 0; j < R; j++) {
          const a = (j / R) * Math.PI * 2,
            n = add(u.map(x => x * Math.cos(a)), v, Math.sin(a)); // prettier-ignore
          V.push(add(at, n, q));
          No.push(unit(add(n, d, i > S.length - 4 ? [0.35, 0.8, 1.6][i - S.length + 3] : 0)));
        }
        if (i)
          for (let j = 0; j < R; j++) {
            const [a, b] = [(i - 1) * R + j, (i - 1) * R + ((j + 1) % R)];
            I.push(a, a + R, b, b, a + R, b + R);
          }
      });
      V.push(add(last, end, lr * 0.95));
      No.push(end);
      for (let j = 0, k = (S.length - 1) * R; j < R; j++) I.push(k + j, V.length - 1, k + ((j + 1) % R));
      // (all of them the same way round as the skin of a field)
      const [a, b, q] = [V[I[0]], V[I[1]], V[I[2]]];
      if (dot(cross(add(b, a, -1), add(q, a, -1)), No[I[0]]) > 0) I.reverse();
      return { V, N: No, I, X: V.map(() => hues.map(h => (h === hue ? 0 : 9))) };
    };
    const ids = { body: 0 };
    for (const [name, arm] of [
      ["arm", true],
      ["leg", false],
    ])
      // prettier-ignore
      for (const m of [1, -1]) {
        // (the right one is the left one seen in a mirror, unless something is on one of them only)
        if (m < 0 && B.more.every(e => e.both || e.joint || !(arm ? ARM : LEG).includes(e.bone))) {
          for (const k of arm ? ["arm", "hand", "fingers"] : ["leg", "shin", "foot"]) {
            const o = out[ids[k + 1]];
            if (!o) continue;
            const other = t => (t === "body" ? t : t.replace(/1$/, "-1"));
            ids[k + "-1"] = out.length;
            out.push({
              ...o,
              name: o.name.replace(/^(arm|leg)l/, "$1r"),
              arg: -1,
              of: k === "arm" || k === "leg" ? 0 : ids[{ hand: "arm", fingers: "hand", shin: "leg", foot: "shin" }[k] + "-1"], // prettier-ignore
              at: flip(o.at, -1),
              meshes: o.meshes.map(([h, M]) => [h, { V: M.V.map(v => flip(v, -1)), N: M.N.map(v => flip(v, -1)), I: [...M.I].reverse() }]), // prettier-ignore
              seams: o.seams.map(q => ({ ...q, to: other(q.to), at: flip(q.at, -1), w: p => q.w(flip(p, -1)) })),
            });
          }
          continue;
        }
        const q = J4[name + m],
          near = { at: q.at, r: q.r0 * 1.5 },
          box = boxOf([...q.by, { a: q.at, b: q.at, R: q.r0 }], cell),
          F = raster(q.by, box, cell),
          C = raster(G.core, box, cell, near);
        each(box, (i, p) => {
          if (C[i] < NONE) F[i] = smin(C[i] + ramp(q, p), F[i], q.k);
        });
        const J2 = (arm ? ["elbow", "wrist"] : ["knee", "ankle"]).map(k => flip(J[k], m)),
          M = dress(skinOf(F, box, cell), [...q.by, ...G.core]),
          mine = lean(pieces(cutBy(M, M.V.map(p => side(q, p, true)))[1])[0]); // prettier-ignore
        // the joints further down: a level cut across the bones, and how thick it is there
        const across = (p, above, under) => {
          const n = unit(add(unit(add(p, above, -1)), unit(add(under, p, -1))));
          return x => dot(add(x, p, -1), n);
        };
        const w1 = across(J2[0], q.at, J2[1]),
          half = side1 => {
            const s = q.by[side1],
              i = 3;
            return (s.T[0][i] + (s.T[1][i] - s.T[2][i]) / 2) / 2;
          },
          top = { to: "body", w: p => side(q, p, true), at: q.at, ring: q.ring, band: q.r * 0.75, fork: arm ? 0 : 2 };
        const [up, rest] = cutBy(mine, mine.V.map(w1)), // prettier-ignore
          ring = (mesh, w, at) => ringOf(mesh, mesh.V.map(w), at) || 0.3,
          r1 = ring(mine, w1, J2[0]),
          low1 = (arm ? "hand" : "shin") + m,
          s1 = to => ({ to, w: w1, at: J2[0], ring: r1, band: half(1) * 0.95 });
        const n0 = name + (m > 0 ? "l" : "r");
        ids[name + m] = part(n0, name, m, 0, q.at, up, [top, s1(low1)]);
        if (arm) {
          const hue = B.parts.hand.c,
            thumb = HANDS.filter(f => f.thumb).map(f => tube(f, m, hue)),
            low = part(n0 + "elbow", "elbow", m, ids[name + m], J2[0], join(rest, ...thumb), [s1(name + m)]);
          ids["hand" + m] = low;
          const F4 = HANDS.filter(f => !f.thumb).map(f => tube(f, m, hue));
          if (F4.length) ids["fingers" + m] = part(n0 + "fingers", "fingers", m, low, flip(mix(J.wrist, J.knuckles, 0.9), m), join(...F4));
        } else {
          const w2 = (n => x => dot(add(x, J2[1], -1), n))(unit(add(J2[1], J2[0], -1))),
            [shin, foot] = cutBy(rest, rest.V.map(w2)), // prettier-ignore
            r2 = ring(rest, w2, J2[1]),
            s2 = to => ({ to, w: w2, at: J2[1], ring: r2, band: half(2) * 0.6 + 0.04 }),
            k = part(n0 + "shin", "shin", m, ids[name + m], J2[0], shin, [s1(name + m), s2("foot" + m)]);
          ids["foot" + m] = part(n0 + "foot", "foot", m, k, J2[1], foot, [s2("shin" + m)]);
          ids["shin" + m] = k;
        }
      }
    // what swings
    G.swing.forEach(({ s, on, m, role, at }, i) => {
      const box = boxOf([s], cell),
        o = m || 1,
        of = on === "head" ? 1 : ARM.includes(on) ? ids[(on === "upperArm" ? "arm" : "hand") + o] : LEG.includes(on) ? ids[{ thigh: "leg", shin: "shin", foot: "foot" }[on] + o] : 0; // prettier-ignore
      part("more" + i + role, role, m, of, at, dress(skinOf(raster([s], box, cell), box, cell), [s]));
    });

    // ---- as the engine has it: y up, and about as high as everybody is
    const V1 = out.flatMap(p => p.meshes.flatMap(([, M]) => M.V)),
      low = V1.reduce((m, v) => Math.max(m, v[1]), -9e9),
      high = V1.reduce((m, v) => Math.min(m, v[1]), 9e9),
      // (as large as the heads of the others are, for the face is laid on in dots of one size)
      scale = Math.min(8.6 / (2.27 * hs[1]), 56 / (low - high)),
      put = p => [p[0] * scale, (low - p[1]) * scale, p[2] * scale];
    return {
      hues,
      scale,
      put,
      hc,
      hs,
      parts: out.map((p, i) => {
        const V = [],
          No = [],
          C = [],
          S = [],
          I = [];
        for (const [h, M] of p.meshes) {
          const b = C.length;
          M.V.forEach((v, j) => {
            V.push(put(v));
            No.push(M.N[j][0], -M.N[j][1], M.N[j][2]);
            C.push(h);
            let to = 0,
              most = 0;
            for (const q of p.seams) {
              let k = share(q.w(v), q.band, len(add(v, q.at, -1)), q.ring * 1.02);
              // (between the legs both seams meet, and what goes with both goes with neither: there all of it stays with the body)
              if (q.fork) {
                const f = smooth(Math.abs(v[0]) / (0.3 * q.ring));
                k *= q.fork === 1 ? f : 2 - f;
              }
              if (k > most) {
                most = k;
                to = ids[q.to];
              }
            }
            S.push(to, most);
          });
          for (const j of M.I) I.push(j + b);
          // (a hem at every seam, under the skin of the other side: two parts that only touch let a dot of the sky through)
          for (const q of p.seams) {
            const w = M.V.map(q.w),
              on = i => Math.abs(w[i]) < 1e-5,
              rims = new Map();
            for (let i = 0; i < M.I.length; i += 3)
              for (let e = 0; e < 3; e++) {
                const [a, c, d] = [M.I[i + e], M.I[i + ((e + 1) % 3)], M.I[i + ((e + 2) % 3)]];
                if (on(a) && on(c) && !on(d)) rims.set(a + "," + c, [a, c, Math.sign(w[d])]);
              }
            const hem = new Map(),
              under = (i, s) => {
                if (hem.has(i)) return hem.get(i);
                const v = M.V[i],
                  n = M.N[i],
                  g = unit([0, 1, 2].map(k => q.w(v.map((x, j) => x + (j === k ? 1e-3 : 0))) - w[i])),
                  u = add(add(v, g, -s * cell * 0.9), n, -cell * 0.35),
                  k = C.length;
                V.push(put(u));
                No.push(n[0], -n[1], n[2]);
                C.push(h);
                S.push(S[2 * (b + i)], S[2 * (b + i) + 1]);
                hem.set(i, k);
                return k;
              };
            for (const [a, c, s] of rims.values()) {
              if (rims.has(c + "," + a)) continue;
              const [x, y] = [under(a, s), under(c, s)];
              I.push(c + b, a + b, x, c + b, x, y);
            }
          }
        }
        return { name: p.name, role: p.role, arg: p.arg, of: p.of, at: put(p.at), V, N: No, C, S, I };
      }),
    };
  };

  // ---- taking one in. R: the reader of shape.js, hue(v, at): the name of a colour
  const read = (o, at, R, hue) => {
    o = R.only(o, at, ["J", "parts", "more", "hair", "ears", "paws"]);
    const J = {},
      q = R.only(o.J, at + ".J", JOINTS);
    for (const k of JOINTS) J[k] = R.nums(q[k], at + ".J." + k, 3, -14, 14);
    for (const k of ["crown", "chin", "neck", "waist", "hips"]) J[k][0] = 0;
    for (const [a, b] of [["crown", "chin"], ["chin", "neck"], ["neck", "waist"], ["waist", "hips"], ["hip", "knee"], ["knee", "ankle"]]) // prettier-ignore
      if (!(J[b][1] > J[a][1] + 0.05)) R.bad(at + ".J." + b, "has to be further down than " + a + ": y goes down here"); // prettier-ignore
    for (const [a, b, l] of [
      ["shoulder", "elbow", 0.2],
      ["elbow", "wrist", 0.2],
      ["wrist", "knuckles", 0.05],
      ["knuckles", "tip", 0.05],
      ["chin", "crown", 0.5],
    ])
      // prettier-ignore
      if (len(add(J[a], J[b], -1)) < l) R.bad(at + ".J." + b, "is too near to " + a);
    if (J.shoulder[0] < 0.1 || J.hip[0] < 0.05) R.bad(at + ".J", "the shoulder and the hip are its left ones, so x has to be more than 0"); // prettier-ignore
    const high = J.ankle[1] - J.crown[1];
    if (high < 2.5 || high > 24) R.bad(at + ".J", "from crown to ankle there may be 2.5 to 24, and there are " + Math.round(high * 100) / 100); // prettier-ignore
    const line = (L, w, lo, hi) => R.list(L, w, 3, TOP.points).map((p, i) => R.nums(p, w + "[" + i + "]", 2, lo, hi));
    const looks = (n, w, F) => {
      const d = {
        c: hue(n.c, w + ".c"),
        n: R.num(n.n, w + ".n", 1.6, 8, F.n),
        k: R.num(n.k, w + ".k", 0.01, 1, F.k),
      };
      const L = R.list(n.bands, w + ".bands", 0, TOP.bands).map((b, i) => {
        const v = w + ".bands[" + i + "]";
        if (!Array.isArray(b) || b.length !== 3) return R.bad(v, "has to be [from, to, colour]") || [0, 1, ""];
        return [R.num(b[0], v + "[0]", -9, 9), R.num(b[1], v + "[1]", -9, 9), hue(b[2], v + "[2]")];
      });
      if (L.length) d.bands = L;
      return d;
    };
    const P = R.only(o.parts, at + ".parts", Object.keys(PARTS)),
      parts = {};
    for (const k in PARTS) {
      const w = at + ".parts." + k,
        F = PARTS[k],
        n = R.only(P[k], w, ["c", "f", "s", "n", "k", "bands"]);
      parts[k] = { ...looks(n, w, F), f: line(n.f, w + ".f", -4, 5) };
      if (F.only !== "f") parts[k].s = line(n.s, w + ".s", -4, 5);
      else if (n.s !== undefined) R.bad(w + ".s", "a shoulder has only an outline from in front");
    }
    const more = R.list(o.more, at + ".more", 0, TOP.more).map((e, i) => {
      const w = at + ".more[" + i + "]",
        n = R.only(e, w, ["name", "bone", "at", "c", "f", "s", "n", "k", "both", "cut", "joint", "bands"]),
        d = { name: typeof n.name === "string" ? n.name.replace(/[^\p{L}\p{N} '-]/gu, "").slice(0, 20) : "", bone: R.one(n.bone, w + ".bone", Object.keys(PARTS)) }; // prettier-ignore
      d.at = R.nums(n.at, w + ".at", 3, -9, 9);
      Object.assign(d, looks(n, w, { n: 2, k: 0.12 }), { f: line(n.f, w + ".f", -9, 9), s: line(n.s, w + ".s", -9, 9) }); // prettier-ignore
      if (R.yes(n.both, w + ".both")) d.both = true;
      if (R.yes(n.cut, w + ".cut")) d.cut = true;
      if (n.joint !== undefined) d.joint = R.one(n.joint, w + ".joint", SWINGS);
      if (d.cut && d.joint) R.bad(w, "what is cut away can't swing");
      return d;
    });
    if (more.reduce((n, e) => n + (e.joint ? (e.both ? 2 : 1) : 0), 0) > 12)
      R.bad(at + ".more", "12 of them may have a joint, counting both of a pair");
    const d = { J, parts };
    if (more.length) d.more = more;
    for (const k of ["hair", "ears"]) if (o[k] !== undefined) d[k] = hue(o[k], at + "." + k);
    if (R.yes(o.paws, at + ".paws")) d.paws = true;
    return d;
  };
  const full = d => ({ ...d, more: d.more || [] });

  return { TOP, PARTS, JOINTS, SIDED, SWINGS, BELOW, below, N, curve, loopOf, range, frame, root, solid, headBox, digits, read, make: (d, fine, by) => make(full(d), fine, by), add, dot, unit, len, mix }; // prettier-ignore
})();
