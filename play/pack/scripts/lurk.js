// Quiet water. Not to be named anywhere a player reads: not in the news, not in the changelog, nowhere in the journal, and nobody in the game knows. Whoever has seen it has nothing to show for it. (Vroku's wish. For Cog and whoever comes after: leave it so, and let no test's name or picture give it away in the game.)
// It is out there, past the shelf, and was before the islands. Those who built the lost isles heard it breathe, in fours; the hand behind the ear on every figure of theirs is no hand (fan, below). It does nothing to anybody and nothing can be done to it: it touches no boat, stops for nobody, and is gone when it is looked at. One may play for weeks and only wonder about a sound.
// LURK.show(kind) for a script: "under", "back", "flash", "deep", "call". Author: wingnut.
"use strict";
const LURK = (() => {
  const { mul, mix, add, sub, norm, cross } = b3,
    TAU = Math.PI * 2,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    N = 24, // joints, STEP apart: three hundred units of it, and the largest ship is fifty
    STEP = 12.5,
    HOUR = 36e5,
    // once in how many seconds of being where it could happen
    ONCE = { under: 130000, back: 150000, deep: 22000, call: 16000, flash: 2500 };
  let H = null,
    A = null,
    T = 0,
    X = null, // what there is of it just now: {kind, t, for, at(s): where it is s units behind its nose, …}
    parts = null,
    seen = 0,
    last = null,
    omen = null, // {kind, t}: the sky has begun to turn, and what for
    dread = 0; // how far it has turned, 0 to 1
  const girth = i =>
    3 + 15.5 * Math.pow(Math.sin(Math.PI * clamp((i + 2.2) / (N + 2.5)) ** 0.62), 0.8) * (1 - 0.72 * sm(9, N, i));
  // ---- what it is made of. Everything is a skin: rows of points round something, bent out of shape by a rule, with a colour for each
  const lerp = (L, u) => {
      const k = clamp(u) * (L.length - 1),
        i = Math.min(L.length - 2, k | 0),
        f = k - i,
        g = f * f * (3 - 2 * f);
      return L[i] + (L[i + 1] - L[i]) * (0.5 * f + 0.5 * g);
    },
    rnd = (a, b = 0) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    grain = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        f = x - i,
        g = y - j,
        u = f * f * (3 - 2 * f),
        w = g * g * (3 - 2 * g);
      return (
        (rnd(i, j) * (1 - u) + rnd(i + 1, j) * u) * (1 - w) + (rnd(i, j + 1) * (1 - u) + rnd(i + 1, j + 1) * u) * w
      );
    },
    rough = (x, y) => grain(x, y) * 0.6 + grain(x * 2.3 + 7, y * 2.3) * 0.4,
    bump = (x, y, r) => Math.exp(-(x * x + y * y) / (r * r));
  const SLATE = [0.085, 0.12, 0.145],
    PALE = [0.42, 0.47, 0.45],
    SCAR = [0.56, 0.6, 0.57],
    GUM = [0.4, 0.13, 0.15],
    GORE = [0.2, 0.035, 0.05],
    BONE = [0.74, 0.71, 0.56],
    WEED = [0.1, 0.17, 0.1];
  const done = M => ({ m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) });
  const skin = (M, nu, nv, at, col, kind = 5, turn = false) => {
    const P = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(at(i / nu, j / nv));
    const id = (i, j) => P[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)],
      n = (i, j) => {
        const c = cross(sub(id(i + 1, j), id(i - 1, j)), sub(id(i, j + 1), id(i, j - 1))),
          l = Math.hypot(...c) || 1;
        return mul(c, (turn ? -1 : 1) / l);
      },
      N1 = [],
      C = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) (N1.push(n(i, j)), C.push(col(i / nu, j / nv, P[j * (nu + 1) + i])));
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = [j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i];
        if (turn) q.reverse();
        M.quad(...q.map(k => P[k]), q.map(k => C[k]), kind, 0, q.map(k => N1[k])); // prettier-ignore
      }
  };
  // something long and round along a line of points: a finger, a tooth, a spine, a feeler
  const limb = (M, L, r, col, { seg = 7, rows = 0, kind = 5 } = {}) => {
    const n = rows || (L.length - 1) * 3,
      p = u => {
        const k = clamp(u) * (L.length - 1),
          i = Math.min(L.length - 2, k | 0),
          f = k - i,
          [a, b, c, d] = [L[Math.max(0, i - 1)], L[i], L[i + 1], L[Math.min(L.length - 1, i + 2)]];
        return b.map((v, q) => v + 0.5 * f * (c[q] - a[q] + f * (2 * a[q] - 5 * v + 4 * c[q] - d[q] + f * (3 * (v - c[q]) + d[q] - a[q])))); // prettier-ignore
      };
    skin(M, seg, n, (a, v) => {
      const c = p(v),
        d = norm(sub(p(Math.min(1, v + 0.04)), p(Math.max(0, v - 0.04)))),
        x = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)),
        y = cross(d, x),
        w = r(v);
      return add(c, add(mul(x, Math.cos(a * TAU) * w), mul(y, Math.sin(a * TAU) * w)));
    }, (a, v) => (typeof col === "function" ? col(v, a) : col), kind); // prettier-ignore
  };
  const tooth = (M, p, l, lean, w = 0.42) =>
    limb(M, [p, add(p, [lean[0] * 0.3, -l * 0.55, lean[1] * 0.2]), add(p, [lean[0], -l, lean[1]])], v => w * (1 - v) ** 0.8 + 0.02, v => mix(mul(BONE, 0.55), BONE, sm(0, 0.5, v)), { seg: 4, rows: 3 }); // prettier-ignore
  // a hand. Palm to +z, fingers up; how: 0 folded, 1 spread. Thirty-odd long
  const hand = (s, how, fine) => {
    const M = new B3Mesh(),
      F = Array.from({ length: 5 }, (_, k) => {
        const thumb = k === 0,
          a = (thumb ? -0.95 : -0.42 + (k - 1) * 0.29) * (0.35 + 0.65 * how),
          l = thumb ? 15 : [0, 23, 27, 26, 20][k],
          curl = (thumb ? 0.5 : 0.62) * (1.7 - 1.05 * how),
          b = [Math.sin(a) * (thumb ? 3 : 8.5), thumb ? 4 : 11, 0.4];
        let p = b,
          t = 0.08;
        const L = [b];
        for (let q = 0; q < 3; q++) {
          t += curl * (q ? 1 : 0.45);
          const d = l * [0.42, 0.32, 0.26][q];
          p = add(p, [Math.sin(a) * Math.cos(t) * d, Math.cos(a) * Math.cos(t) * d, Math.sin(t) * d]);
          L.push(p);
        }
        return L.map(q => [q[0] * s, q[1], q[2]]);
      });
    limb(M, [[0, -7, -1.5], [0, -1, -0.4], [0, 6, 0], [0, 12.5, 0.4]], v => lerp([0.4, 2.8, 4.6, 4.3], v), (v, a) => mix(PALE, SLATE, clamp(0.35 + 0.5 * Math.sin(a * TAU) + rough(v * 6, a * 5) * 0.5)), { seg: fine ? 12 : 7, rows: fine ? 9 : 4 }); // prettier-ignore
    for (const L of F) {
      limb(M, L, v => (1.5 - v * 0.75) * (1 + 0.3 * (bump(v - 0.34, 0, 0.07) + bump(v - 0.67, 0, 0.06))), (v, a) => mix(PALE, SLATE, clamp(0.25 + v * 0.55 + 0.3 * Math.sin(a * TAU))), { seg: fine ? 8 : 5, rows: fine ? 14 : 6 }); // prettier-ignore
      const e = L[3],
        d = norm(sub(e, L[2]));
      limb(M, [sub(e, mul(d, 0.6)), add(e, mul(d, 2)), add(e, add(mul(d, 3.6), [0, -0.5, 0.9]))], v => 0.72 * (1 - v) + 0.03, mul(BONE, 0.42), { seg: 5, rows: 3 }); // prettier-ignore
    }
    // (skin between the fingers, thin, and torn along its edge)
    for (let k = 1; k < 4; k++)
      for (let j = 0; j < 6; j++) {
        const at = (L, u) =>
            [0, 1, 2].map(q =>
              lerp(
                L.map(p => p[q]),
                u,
              ),
            ),
          top = u => 0.62 - 0.1 * rnd(k, Math.round(u * 6)),
          u0 = j / 6,
          u1 = (j + 1) / 6,
          sag = (u, v) => {
            const p = mix(at(F[k], u * top(v)), at(F[k + 1], u * top(v)), v);
            return add(p, [0, -Math.sin(v * Math.PI) * 2.2 * u, 0.4]);
          };
        for (let v = 0; v < 3; v++) if (j < 5 || rnd(k * 3 + v, j) > 0.45) M.sides([sag(u0, v / 3), sag(u0, (v + 1) / 3), sag(u1, (v + 1) / 3), sag(u1, v / 3)], mix([0.2, 0.13, 0.15], SLATE, u1), mul(SLATE, 0.7), { kind: 5, gap: 0.2 }); // prettier-ignore
      }
    return done(M);
  };
  const ring = i => {
    const M = new B3Mesh(),
      a = girth(i),
      b = girth(i + 1),
      n = 34,
      hide = (u, v, p) => {
        const up = Math.cos(u * TAU),
          g = rough(u * 22 + i * 9, v * 5 + i),
          c = mix(SLATE, PALE, sm(0.05, -0.75, up) * 0.85),
          cut = Math.abs(rough(u * 7 + i * 3, v * 2 + i * 5) - 0.5) < 0.012 && up < 0.8;
        // (gills: three on either side of the neck, and red in them)
        if (i > 0 && i < 4 && Math.abs(up + 0.1) < 0.6 && Math.abs(v - 0.35) < 0.07) return GUM;
        return mul(cut ? SCAR : c, (0.55 + 0.75 * g) * (0.5 + 0.5 * sm(0, 0.35, v)));
      };
    // the plate: it swells towards its hind edge, which is notched, and stands off from the next
    skin(M, n, 9, (u, v) => {
      const q = u * TAU,
        up = Math.cos(q),
        lip = v > 0.95,
        r = (a + (b - a) * v) * (0.9 + 0.17 * v * v - (lip ? 0.2 : 0)) * (1 + 0.035 * Math.sin(q * 9 + i) * v + 0.03 * (rough(u * 16 + i, v * 4) - 0.5)),
        ridge = up > 0 ? r * 0.16 * up ** 10 : -0.05 * r * Math.abs(Math.sin(v * 15)) * sm(-0.3, -0.8, up);
      return [Math.sin(q) * r, up * r * 0.88 + ridge, 8.2 - v * 17.2 - (lip ? -0.6 : v * v * (1.4 * Math.abs(Math.sin(q * 5 + i))))];
    }, hide, 5, true); // prettier-ignore
    // the comb: bones with rags between them
    const h = a * (0.62 + 0.3 * rnd(i, 1)) * (1 - 0.35 * sm(12, N, i)),
      y = a * 0.95;
    if (i > 0 && i < N - 1) {
      limb(M, [[0, y - 2, 5], [0, y + h * 0.5, 1.5], [0, y + h, -7]], v => a * 0.085 * (1 - v) + 0.08, v => mix(mul(SLATE, 0.7), BONE, v * v * 0.6), { seg: 6 }); // prettier-ignore
      M.sides([[0, y - 1.5, 4], [0, y + h * 0.44, 1.2], [0, y + h * 0.3 * rnd(i, 4), -6], [0, y - 1.5, -9]], mul(SLATE, 0.8), mul(SLATE, 0.6), { kind: 5, gap: 0.25 }); // prettier-ignore
      for (const e of [-1, 1]) {
        const w = 0.95 + 0.5 * rnd(i, 5 + e);
        limb(M, [[e * a * 0.7, a * 0.55, 3], [e * a * w * 0.95, a * 0.86 * w, -3], [e * a * w * 1.05, a * w, -10]], v => a * 0.06 * (1 - v) + 0.06, v => mix(mul(SLATE, 0.6), BONE, v * 0.6), { seg: 5 }); // prettier-ignore
      }
    }
    // what has settled on it
    for (let k = 0; k < 11; k++) {
      const q = (rnd(i, k) - 0.5) * 3.4,
        r = a * 0.99,
        z = 6 - rnd(k, i) * 13,
        o = 0.35 + rnd(i + 3, k) * 0.7,
        d = [Math.sin(q), Math.cos(q) * 0.88, 0],
        p = [d[0] * r, d[1] * r, z];
      if (k < 7) limb(M, [p, add(p, mul(d, o * 1.3))], v => o * (1.25 - 0.55 * v), v => mul([0.5, 0.5, 0.45], v > 0.9 ? 0.3 : 0.5 + 0.5 * v), { seg: 6, rows: 3 }); // prettier-ignore
      else if (i % 2) limb(M, [p, add(p, [d[0] * 3, 2 - rnd(k, 2) * 3, -5]), add(p, [d[0] * 4, -4, -13 - 8 * rnd(k, 3)])], v => 0.42 * (1 - v) + 0.05, WEED, { seg: 4, rows: 5 }); // prettier-ignore
    }
    return done(M);
  };
  // the skull. u: over the top from one gum to the other; v: from the nape to the snout
  const Wd = [11.5, 13.6, 14.4, 13.6, 11.6, 9.6, 7.8, 5.6, 0.4],
    Tp = [9.4, 11, 11.6, 10, 7, 5, 4, 2.6, -1.4],
    LIP = [-4, -3.2, -2.6, -2, -1.4, -1, -0.9, -1.2, -1.8],
    Z0 = -13,
    ZL = 55,
    EYES = [[17.5, 42, 2.5], [10.5, 58, 1.1], [23, 57, 0.85], [6, 71, 0.75]], // prettier-ignore
    socket = ([z, d, r], k) => {
      const v = (z - Z0) / ZL,
        q = (d / 180) * Math.PI;
      return [
        Math.sin(q) * (lerp(Wd, v) - r * (k || 0.52)),
        lerp(LIP, v) + (lerp(Tp, v) - lerp(LIP, v)) * Math.cos(q),
        z,
      ];
    };
  const skull = () => {
    const M = new B3Mesh(),
      at = (u, v) => {
        const q = (u - 0.5) * Math.PI,
          w = lerp(Wd, v),
          t = lerp(Tp, v),
          b = lerp(LIP, v),
          z = Z0 + v * ZL,
          deg = (Math.abs(q) / Math.PI) * 180;
        let k =
          0.9 * (rough(u * 17, v * 15) - 0.5) + 0.35 * Math.sin(z * 1.9 + 3 * rough(u * 6, v * 5)) * sm(0.45, 0.8, v);
        for (const [ez, d, r] of EYES) {
          const y = ((deg - d) / 57.3) * w,
            x = z - ez;
          k += -r * 1.35 * bump(x, y, r * 1.25) + r * 0.42 * (bump(x, y, r * 2.1) - bump(x, y, r * 1.2));
        }
        // (a brow that hangs over the eye, a bone in the cheek, nostrils shut to slits, a broken crest)
        k +=
          2.9 * bump((z - 15) / 2.1, ((deg - 26) / 57.3) * w, 2.7) +
          1.5 * bump((z - 8) / 3, ((deg - 80) / 57.3) * w, 2.6);
        k -= 1.2 * bump(z - 35, ((deg - 40) / 57.3) * w * 2.4, 1.3);
        k += Math.max(0, 1 - deg / 9) * (1.2 + 1.5 * Math.abs(Math.sin(z * 0.75))) * sm(1, 0.5, v);
        return [Math.sin(q) * (w + k), b + Math.cos(q) * (t - b + k), z];
      };
    skin(M, 46, 44, at, (u, v, p) => {
      const deg = Math.abs(u - 0.5) * 180,
        g = rough(u * 26, v * 24),
        gum = sm(84, 90, deg);
      let c = mix(SLATE, PALE, sm(45, 88, deg) * 0.75);
      if (Math.abs(rough(u * 9 + 3, v * 4) - 0.5) < 0.014) c = SCAR;
      let k = 0.5 + 0.8 * g;
      for (const [z, d, r] of EYES) k *= 1 - 0.8 * bump(p[2] - z, ((deg - d) / 57.3) * lerp(Wd, v), r * 1.25);
      return mix(mul(c, k), GUM, gum);
    }, 5); // prettier-ignore
    // the roof of the mouth, in folds, going back into the dark
    skin(M, 16, 26, (u, v) => {
      const w = lerp(Wd, v) * 0.97,
        x = (u - 0.5) * 2,
        z = Z0 + v * ZL;
      return [x * w, lerp(LIP, v) + (1 - x * x) * (lerp(Tp, v) - lerp(LIP, v)) * 0.42 + 0.3 * Math.sin(z * 2.1) * (1 - x * x), z];
    }, (u, v) => mul(mix(GORE, GUM, sm(0.3, 0.8, v)), 0.6 + 0.5 * rough(u * 9, v * 16)), 5, true); // prettier-ignore
    // the gullet: ribbed, and it goes on
    // prettier-ignore
    skin(M, 22, 12, (u, v) => {
      const r = 10.6 * (1 - v) ** 0.8 + 0.05 + 0.5 * Math.sin(v * 40) * (1 - v);
      return [Math.sin(u * TAU) * r, -3.4 + Math.cos(u * TAU) * r * 0.62, -4 - 14 * v];
    }, (u, v) => mul(mix(GORE, [0.01, 0.005, 0.01], sm(0, 0.7, v)), 0.7 + 0.5 * rough(u * 14, v * 9)), 0);
    // teeth: long, glassy, all of a length nearly, and behind them more
    for (let k = 0; k < 16; k++)
      for (const e of [-1, 1]) {
        const v = 0.3 + (k / 15) * 0.66,
          w = lerp(Wd, v);
        tooth(M, [e * (w - 0.5), lerp(LIP, v) + 0.3, Z0 + v * ZL], (2 + 3.2 * rnd(k, e + 2)) * (k % 4 === 2 ? 1.7 : 1), [-e * 0.6, -1.2 + rnd(k, 3)], 0.62); // prettier-ignore
        if (k % 2)
          tooth(M, [e * (w - 2.6), lerp(LIP, v) + 1.4, Z0 + v * ZL - 1], 2.4 + 1.6 * rnd(k, 9), [-e * 0.9, -1.4], 0.36);
      }
    return done(M);
  };
  const jaw = () => {
    const M = new B3Mesh(),
      J = 41,
      w = v => lerp([12.4, 13.4, 12.8, 11.2, 9.4, 7.4, 0.5], v),
      d = v => lerp([7, 7.6, 7, 5.8, 4.8, 3.8, 0.4], v);
    skin(M, 34, 30, (u, v) => {
      const q = (u - 0.5) * Math.PI,
        k = 0.7 * (rough(u * 13 + 40, v * 12) - 0.5) - 0.5 * Math.abs(Math.sin(q * 7)) * sm(0.9, 0.2, v);
      return [Math.sin(q) * (w(v) + k), -Math.cos(q) * (d(v) + k), v * J];
    }, (u, v) => mix(mul(PALE, 0.45 + 0.75 * rough(u * 18, v * 16)), GUM, sm(0.44, 0.5, Math.abs(u - 0.5))), 5, true); // prettier-ignore
    skin(M, 14, 20, (u, v) => {
      const x = (u - 0.5) * 2,
        // (a tongue, or something that lies where one would be)
        t = 2.6 * bump(x * 2.4, 0, 1) * sm(0.02, 0.2, v) * sm(0.82, 0.6, v);
      return [x * w(v) * 0.97, -(1 - x * x) * d(v) * 0.55 + t + 0.25 * Math.sin(v * 60) * (1 - x * x), v * J];
    }, (u, v) => mul(mix(GORE, GUM, sm(0.1, 0.8, v)), 0.6 + 0.6 * rough(u * 8, v * 18)), 0); // prettier-ignore
    for (let k = 0; k < 15; k++)
      for (const e of [-1, 1]) {
        const v = 0.22 + (k / 14) * 0.72;
        tooth(M, [e * (w(v) - 0.7), -0.4, v * J], -(2.4 + 3.4 * rnd(k, e + 5)) * (k % 5 === 3 || k > 12 ? 1.7 : 1), [-e * 0.5, -0.8 + rnd(k, 6)], 0.66); // prettier-ignore
      }
    // feelers under the chin
    for (let k = 0; k < 7; k++) {
      const x = (k - 3) * 2.3,
        l = 13 + 13 * rnd(k, 8),
        z = 29 - Math.abs(k - 3) * 5;
      limb(M, [[x, -2.6, z], [x * 1.2, -5 - l * 0.4, z - 2], [x * 1.5, -5 - l * 0.8, z - 8], [x * 1.4, -5 - l, z - 15]], v => 0.55 * (1 - v) + 0.09, v => mix(SLATE, PALE, v), { seg: 5, rows: 10 }); // prettier-ignore
    }
    return done(M);
  };
  // an eye: clouded, no lid to speak of, and a pupil as small as it goes. It looks along +z
  const eye = shut => {
    const M = new B3Mesh();
    skin(M, 18, 14, (u, v) => {
      const a = u * TAU,
        b = v * Math.PI;
      return [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)];
    }, (u, v) => { // prettier-ignore
      if (shut) return mul(SLATE, 0.8 + 0.4 * rnd(u * 18, 3));
      const r = v * 14;
      return r < 1.15 ? [0.01, 0.01, 0.015] : r < 4.3 ? mix([0.95, 0.98, 0.86], [0.66, 0.74, 0.68], ((r - 1.4) / 2.9) * (0.7 + 0.5 * rnd(Math.round(u * 18), 1))) : r < 4.8 ? [0.4, 0.42, 0.4] : mix([0.5, 0.52, 0.44], [0.42, 0.16, 0.15], clamp((r - 5) / 5 + 0.3 * rnd(Math.round(u * 18), 2)));
    }, 5, true); // prettier-ignore
    return done(M);
  };
  const glint = () => {
    const M = new B3Mesh();
    skin(M, 10, 4, (u, v) => [Math.cos(u * TAU) * v, Math.sin(u * TAU) * v, 0.06 - 0.06 * v], (u, v) => mix([0.95, 1.25, 1], [0.12, 0.24, 0.24], v), 1); // prettier-ignore
    return done(M);
  };
  // (it takes a while to make: a piece at a time, well before it is wanted)
  const TODO = () => [
    ...Array.from({ length: N }, (_, i) => ["r" + i, () => ring(i)]),
    ["skull", skull],
    ["jaw", jaw],
    ["eye", () => eye(false)],
    ["lid", () => eye(true)],
    ["glint", glint],
    ...[-1, 1].flatMap(s => [0, 1, 2, 3, 4, 5, 6].map(h => ["h" + s + h, () => hand(s, h / 6, true)])),
    ...[-1, 1].map(s => ["w" + s, () => hand(s, 0.5, false)]),
  ];
  let todo = null;
  const build = all => {
    if (!parts) ((parts = {}), (todo = TODO()));
    while (todo.length) {
      const [k, f] = todo.pop();
      parts[k] = f();
      if (!all) break;
    }
    return parts;
  };

  // ---- where it goes. All of it follows from a few numbers (q: which, where, which way, on which side, and a number for chance), so that friends who are there see the same
  const course = (x, z, a, v, deep) => (s, t) => {
    const d = v * t - s,
      // (it goes as an eel does, slowly, the further back the more)
      side = Math.sin(d * 0.021 + t * 0.35) * (5 + s * 0.045);
    return [x + Math.sin(a) * d + Math.cos(a) * side, deep(s, t), z + Math.cos(a) * d - Math.sin(a) * side];
  };
  const SEA = () => H.isles.SEA,
    open = (x, z) => Math.min(...H.isles.L.map(i => Math.hypot(x - i.x, z - i.z) - i.r)),
    facing = () => (last ? Math.atan2(last.to[0] - last.eye[0], last.to[2] - last.eye[2]) : 0),
    any = (a, b) => a + Math.random() * (b - a);
  const KINDS = {
    // under the boat, far down: a darkness that is longer than it ought to be; and it has eyes
    under: q => {
      const a = q.w + q.s * (0.5 + 0.7 * q.r),
        v = 34;
      return {
        for: 17,
        at: course(q.x - Math.sin(a) * v * 5.5, q.z - Math.cos(a) * v * 5.5, a, v, () => SEA() - 60),
        shade: t => 0.7 * sm(0, 4.5, t) * (1 - sm(10, 16, t)),
        gaze: t => sm(3.2, 4.2, t) * (1 - sm(7.4, 7.8, t)) * (Math.abs(t - 5.4) < 0.1 ? 0 : 1),
      };
    },
    // a long way off, not where one is looking: a back goes over, and another, and it is the same one
    back: q => {
      const w = q.w + q.s * (0.32 + 0.3 * q.r),
        d = 560 + 240 * q.r,
        a = w + q.s * 1.5;
      return {
        for: 15,
        looks: true,
        at: course(
          q.x + Math.sin(w) * d - Math.sin(a) * 90,
          q.z + Math.cos(w) * d - Math.cos(a) * 90,
          a,
          24,
          (s, t) => {
            const up = sm(1, 5, t) * (1 - sm(9, 13.5, t));
            // (never the head)
            return SEA() - 30 + up * sm(20, 70, s) * (15 + 19 * Math.sin(s * 0.036 - t * 0.7 + 0.6));
          },
        ),
      };
    },
    // in the storm, for as long as the lightning lasts: it is standing up out of the water
    flash: q => {
      const w = q.w + q.s * (0.1 + 0.25 * q.r),
        d = 330 + 90 * q.r,
        x = q.x + Math.sin(w) * d,
        z = q.z + Math.cos(w) * d;
      return {
        for: 0.95,
        first: () => CLOUDS.strike(x + Math.sin(w) * 90, z + Math.cos(w) * 90, SEA()),
        at: neck(x, z, w + Math.PI, () => 1),
        turn: 1,
        gape: () => 0.75,
        cup: () => 1,
      };
    },
    // whoever calls it from a beach or a boat: it comes up, it takes a look, it goes
    rise: q => {
      // (times, in seconds: 0 the water boils, 2.2 it breaks, 5.4 it looks about, 7.6 it has found who called, 11.4 it draws back, 12.1 it opens, 16 it goes down as far as the eyes, and waits; 21 it is gone)
      const B = 2.2,
        up = t => {
          const a = clamp((t - B) / 2.5),
            // (it shoots up too far, and settles)
            o = a <= 0 ? 0 : 1 - Math.exp(-5.2 * a) * Math.cos(a * 5.4) * (1 - a * 0.25),
            low = sm(16, 18.8, t),
            end = sm(20.8, 22.4, t);
          return o * (1 - low) + 0.47 * low - 0.6 * end;
        },
        roar = t => sm(12, 12.3, t) * (1 - sm(14.9, 15.8, t));
      return {
        for: 23,
        up,
        at: neck(
          q.x,
          q.z,
          q.w,
          up,
          t =>
            13 * sm(8.2, 10.6, t) * (1 - sm(15.4, 17, t)) -
            22 * sm(11.1, 11.8, t) * (1 - sm(11.95, 12.25, t)) +
            27 * roar(t),
        ),
        // (it doesn't know at once where the voice came from)
        turn: t => sm(7.1, 7.7, t),
        seek: t => 0.75 * Math.sin((t - 5) * 2.1) * sm(4.6, 5.6, t) * (1 - sm(7, 7.6, t)),
        cock: t => 0.46 * sm(8.6, 9.3, t) * (1 - sm(10.9, 11.4, t)) - 0.12 * sm(17.5, 18.5, t),
        roar,
        gape: t => 0.07 + 0.035 * Math.sin(t * 1.9) + 0.08 * sm(9.4, 9.6, t) * (1 - sm(9.8, 10, t)) + roar(t) * 0.95,
        cup: t => sm(7.8, 9.8, t) * (1 - 0.55 * sm(11.1, 11.7, t) * (1 - sm(12, 12.3, t))) * (1 - sm(15.6, 17.4, t)),
        lids: t => (Math.abs(t - 10.2) < 0.09 || Math.abs(t - 19.7) < 0.13 ? 0 : 1),
        cry: 12,
        boil: t => sm(0, 1.6, t) * (1 - sm(2.6, 4, t)),
        beats: [[0.1, "boil"], [B + 0.15, "breach"], [12.1, "roar"], [17.2, "settle"], [21, "gone"]], // prettier-ignore
      };
    },
    // where there is no bottom. First there is something, a long way out; then it has been going round one for some time; then it has a face
    deep: q => {
      const R = d => 60 + 66 * (1 - sm(-300, 330, d)) + 170 * sm(395, 640, d),
        L = [],
        y0 = Math.min(SEA() - 26, q.y + 7);
      // (the line it takes, laid out once: round q, closer and closer, and down)
      let a = 0;
      for (let d = -640; d <= 700; d += 5) (L.push([a, R(d), d]), (a += 5 / R(d)));
      const a0 = L[((640 + 352) / 5) | 0][0],
        // how far it has come: it slows to nothing before the one it looks at, and leaves all at once
        go = t =>
          26 * Math.min(t, 11) +
          (t > 11 ? 15 * (1 - Math.exp(-(t - 11) / 0.62)) * 1.6 : 0) +
          (t > 19.5 ? 46 * (t - 19.5) ** 1.35 : 0) +
          42,
        put = d => {
          const k = clamp((d + 640) / 5, 0, L.length - 1.001),
            i = k | 0,
            f = k - i,
            A1 = L[i][0] + (L[i + 1][0] - L[i][0]) * f,
            r = L[i][1] + (L[i + 1][1] - L[i][1]) * f,
            w = q.w + q.s * (A1 - a0 + 0.3);
          return [
            q.x + Math.sin(w) * r,
            y0 - 34 * (1 - sm(-120, 250, d)) - 190 * sm(400, 640, d),
            q.z + Math.cos(w) * r,
          ];
        };
      return {
        for: 26,
        at: (s, t) => {
          const p = put(go(t) - s);
          // (a wave goes down it all the time, larger towards the tail; and as it opens the head comes at whoever it looks at)
          const a = sm(10, 90, s),
            d = Math.hypot(q.x - p[0], q.z - p[2]) || 1,
            c = a * (4 + s * 0.035) * Math.sin(s * 0.034 - t * 1.05),
            f =
              Math.max(0, 1 - s / 100) ** 1.5 *
                (15 * sm(15, 16.6, t) * (1 - sm(19.1, 19.7, t)) - 7 * sm(14.2, 14.9, t) * (1 - sm(15, 15.7, t))) +
              c * 0.55;
          return [
            p[0] + ((q.x - p[0]) / d) * f,
            p[1] + 6.5 * a * Math.sin(s * 0.03 - t * 0.62) + 1.6 * Math.sin(t * 0.9),
            p[2] + ((q.z - p[2]) / d) * f,
          ];
        },
        signs: true,
        cock: t => 0.4 * sm(12.6, 13.3, t) * (1 - sm(14.3, 14.9, t)),
        roar: t => sm(15.6, 16.4, t) * (1 - sm(19, 19.6, t)),
        turnAt: t => sm(8.5, 12, t) * (1 - sm(19.4, 19.9, t)),
        gape: t => 0.07 + 0.05 * Math.sin(t * 1.1) + 0.95 * sm(14.6, 17.4, t) * (1 - sm(19.3, 19.7, t)),
        cup: t => sm(12, 14.5, t) * (1 - sm(19.3, 19.9, t)),
        lids: t => (t < 9.5 || Math.abs(t - 13.4) < 0.13 ? 0 : 1),
        cry: 15.2,
        near: 34,
      };
    },
    // nothing but what those with their hands to their ears were waiting for
    call: () => ({ for: 9, at: null, sounds: 1 }),
  };
  // a neck of it out of the water, bent over at the top. w: which way it looks; up(t): how far it is out; lean(t): how far the head comes forward.
  // Nothing in it moves at once: what the head does goes down the neck as along a rope, later the further down
  const neck =
    (x, z, w, up, lean = () => 0) =>
    (s, t = 0) => {
      const u = s / 165,
      q = Math.max(0, 1 - s / 62),
      top = Math.max(0, 1 - u) ** 0.75,
      t1 = t - s * 0.0095,
      side = (7.5 * Math.sin(t1 * 0.83) + 3.6 * Math.sin(t1 * 1.71 + 1.3)) * top,
      f = lean(t - s * 0.004) * Math.max(0, 1 - s / 130) ** 1.6,
      // (out of the water there is a neck; behind it, now and then, a length of back that slides over and under again)
      back = s > 172 ? 40 * Math.max(0, Math.sin((s - 172) * 0.036 - t * 0.85)) * up(t - 1.2) - 26 : 0,
      on = -46 * Math.min(1.2, u) - Math.max(0, s - 172) * 0.72 + 40 * q * q + f,
      y = s > 172 ? SEA() - 14 + back : SEA() - 14 + (100 * (1 - u ** 1.6) - 15 * q * q) - 128 * (1 - up(t - s * 0.0035)) + 2.4 * Math.sin(t1 * 1.25) * top - Math.max(0, f) * 0.32 * q; // prettier-ignore
      const w1 = side + (s > 172 ? 22 * Math.sin((s - 172) * 0.03 + t * 0.3) : 0);
      return [x + Math.sin(w) * on + Math.cos(w) * w1, y, z + Math.cos(w) * on - Math.sin(w) * w1];
    };
  // ---- what it does to the water. Drops, foam and mist: {p, v, t, l, r, k: 0 a drop, 1 foam in the air, 2 mist, 3 foam that lies there, 4 bubbles}
  let bits = [],
    rings = [],
    was = [],
    wet = [];
  const fling = (k, p, v, r, l) => bits.length < 620 && bits.push({ k, p, v, r, l, t: 0 }),
    ringed = (x, z, h, v = 38) => rings.length < 5 && rings.push({ x, z, r: 4, h, v });
  const beat = (what, c) => {
    const y = SEA();
    if (what === "boil") ringed(c[0], c[2], 0.9, 20);
    if (what === "breach") {
      SOUND.surge(1);
      ringed(c[0], c[2], 6.5, 40);
      for (let i = 0; i < 150; i++) {
        const a = any(0, TAU),
          f = any(4, 24),
          h = any(18, 58);
        fling(0, [c[0] + Math.sin(a) * any(8, 17), y, c[2] + Math.cos(a) * any(8, 17)], [Math.sin(a) * f, h, Math.cos(a) * f], any(0.9, 2.6), any(2.2, 3.8)); // prettier-ignore
      }
      for (let i = 0; i < 84; i++) {
        const a = any(0, TAU);
        fling(1, [c[0] + Math.sin(a) * any(6, 16), y + any(0, 5), c[2] + Math.cos(a) * any(6, 16)], [Math.sin(a) * any(3, 13), any(10, 44), Math.cos(a) * any(3, 16)], any(5, 13), any(1.1, 2.6)); // prettier-ignore
      }
      setTimeout(() => X && ringed(c[0], c[2], 3.4, 36), 900);
    }
    if (what === "roar") ringed(c[0], c[2], 2.6, 52);
    if (what === "settle") (SOUND.surge(0.35), ringed(c[0], c[2], 1.6, 26));
    if (what === "gone") {
      SOUND.surge(0.6);
      ringed(c[0], c[2], 3.2, 30);
      for (let i = 0; i < 50; i++) {
        const a = any(0, TAU);
        fling(0, [c[0] + Math.sin(a) * 9, y, c[2] + Math.cos(a) * 9], [-Math.sin(a) * any(2, 8), any(10, 26), -Math.cos(a) * any(2, 8)], any(0.8, 2), any(1.2, 2.4)); // prettier-ignore
      }
    }
  };
  const water = dt => {
    const y = SEA();
    for (const b of bits) {
      b.t += dt;
      const g = [34, 13, -1.5, 0, -16][b.k];
      b.v[1] -= g * dt;
      if (b.k === 1 || b.k === 2) for (const j of [0, 2]) b.v[j] *= 1 - 1.4 * dt;
      for (let j = 0; j < 3; j++) b.p[j] += b.v[j] * dt;
      if (b.k === 0 && b.v[1] < 0 && b.p[1] < y + 0.2) {
        b.t = b.l;
        if (Math.random() < 0.16)
          (fling(3, [b.p[0], y + 0.3, b.p[2]], [0, 0, 0], any(1.4, 2.6), any(0.8, 1.6)),
            RIPPLES.poke(b.p[0], b.p[2], 2, 0.2));
      }
    }
    bits = bits.filter(b => b.t < b.l && !(b.k === 4 && b.p[1] > y - 0.5));
    for (const r of rings) {
      r.r += r.v * dt;
      r.v += (30 - r.v) * dt * 0.4;
    }
    rings = rings.filter(r => r.r < 460);
    // (lower the further out it is)
    SWELL.rings = rings.map(r => [r.x, r.z, r.r, (r.h * sm(0, 14, r.r) * (1 - r.r / 460)) / Math.sqrt(1 + r.r / 46)]);
    if (!X || !X.at || X.shade) return void (was = []);
    const P = Array.from({ length: N + 1 }, (_, i) => {
      const p = X.at(i * STEP + 6, X.t);
      return [p[0], p[1] - X.sink, p[2]];
    });
    for (const q of X.beats || [])
      if (!q[2] && X.t >= q[0]) ((q[2] = 1), beat(q[1], X.kind === "rise" ? X.at(150, 6) : P[0]));
    if (X.kind === "deep") {
      // bubbles off its back as it goes, and a cloud of them out of its mouth
      if (!was.length) was = P;
      for (let i = 0; i < N; i++) {
        const v = Math.hypot(P[i][0] - was[i][0], P[i][1] - was[i][1], P[i][2] - was[i][2]) / Math.max(dt, 0.001);
        if (Math.random() < v * dt * 0.05) fling(4, [P[i][0] + any(-1, 1) * girth(i), P[i][1] + girth(i) * 0.8, P[i][2] + any(-1, 1) * girth(i)], [any(-2, 2), any(1, 4), any(-2, 2)], any(0.25, 0.9), any(1.5, 3.5)); // prettier-ignore
      }
      was = P;
      const g = X.gape(X.t);
      if (g > 0.55 && last && Math.random() < dt * 40) {
        const h = P[0],
          d = norm(sub(last.eye, h)),
          o = add(h, mul(d, 34));
        fling(4, [o[0] + any(-5, 5), o[1] - 6 + any(-5, 5), o[2] + any(-5, 5)], [d[0] * any(9, 20), any(-1, 5), d[2] * any(9, 20)], any(0.3, 1.5), any(1.4, 3)); // prettier-ignore
      }
      return;
    }
    // wherever it goes through the top of the water: foam about it, the more the faster it goes; and what is out runs with water, less and less
    for (let i = 0; i < N; i++) {
      const p = P[i],
        o = was[i] || p,
        v = (p[1] - o[1]) / Math.max(dt, 0.001),
        g = girth(i),
        inIt = Math.abs(p[1] - y) < g + 3;
      wet[i] = p[1] < y - g * 0.4 ? 1 : Math.max(0, (wet[i] || 0) - dt * 0.16);
      if (inIt) {
        const go = Math.min(3, 0.25 + Math.abs(v) * 0.09 + Math.hypot(p[0] - o[0], p[2] - o[2]) * 0.03);
        if (Math.random() < dt * 7 * go) {
          const a = any(0, TAU);
          fling(3, [p[0] + Math.sin(a) * g * 1.05, y + 0.35, p[2] + Math.cos(a) * g * 1.05], [Math.sin(a) * any(1, 5), 0, Math.cos(a) * any(1, 5)], any(2, 4.5) * (0.6 + go * 0.25), any(1.4, 3)); // prettier-ignore
          if (go > 0.9) fling(1, [p[0] + Math.sin(a) * g, y + 1, p[2] + Math.cos(a) * g], [Math.sin(a) * 5, any(5, 13), Math.cos(a) * 5], any(2.4, 6), any(0.7, 1.5)); // prettier-ignore
        }
      }
      if (p[1] > y + g * 0.3 && wet[i] > 0.02 && Math.random() < dt * 26 * wet[i]) {
        const a = any(-2.2, 2.2);
        fling(0, [p[0] + Math.sin(a) * g * 0.9, p[1] - g * 0.6 * Math.random(), p[2] + Math.cos(a) * g * 0.9], [any(-1.5, 1.5), any(-6, 1), any(-1.5, 1.5)], any(0.5, 1.3), 3); // prettier-ignore
      }
    }
    was = P;
    // it breathes on whoever called it
    const r = X.roar ? X.roar(X.t) : 0;
    if (r > 0.4 && last) {
      const h = P[0],
        d = norm(sub(last.eye, h)),
        o = add(h, mul(d, 38));
      if (Math.random() < dt * 46) fling(0, [o[0] + any(-7, 7), o[1] - 4, o[2] + any(-7, 7)], [d[0] * any(20, 52) + any(-7, 7), any(-3, 9), d[2] * any(20, 52) + any(-7, 7)], any(0.25, 0.8), any(1, 2.2)); // prettier-ignore
      if (Math.random() < dt * 24) fling(2, [o[0] + d[0] * 16, o[1] - 7, o[2] + d[2] * 16], [d[0] * any(16, 34) + any(-5, 5), any(-3, 2), d[2] * any(16, 34) + any(-5, 5)], any(4, 9), any(1, 2)); // prettier-ignore
    }
    if (X.boil && Math.random() < dt * 34 * X.boil(X.t)) {
      const a = any(0, TAU),
        c = X.at(150, 6),
        f = any(0, 26);
      fling(
        3,
        [c[0] + Math.sin(a) * f, y + 0.35, c[2] + Math.cos(a) * f],
        [Math.sin(a) * 4, 0, Math.cos(a) * 4],
        any(3, 8),
        any(0.8, 1.7),
      );
      if (Math.random() < 0.4)
        fling(1, [c[0] + Math.sin(a) * f, y, c[2] + Math.cos(a) * f], [0, any(6, 15), 0], any(2.4, 6), any(0.6, 1.1));
    }
  };
  const wets = o => {
    for (const b of bits) {
      const u = b.t / b.l,
        a = Math.min(1, b.t * 9) * (1 - u);
      if (b.k === 0)
        o.dot(b.p, b.r, [0.86, 0.96, 1], 0.9 * Math.min(1, (1 - u) * 3), {
          s: 7,
          add: -1,
          k: 1 + Math.min(1.4, Math.abs(b.v[1]) * 0.03),
        });
      else if (b.k === 1) o.dot(b.p, b.r * (0.7 + 0.8 * u), [0.93, 0.98, 1], 0.8 * a, { s: 4, add: -1, r: b.r * 3 });
      else if (b.k === 2) o.dot(b.p, b.r * (0.5 + 1.9 * u), [0.42, 0.5, 0.52], 0.1 * a, { s: 4, add: -1, r: b.r * 2 });
      else if (b.k === 3)
        o.dot(b.p, b.r * (0.7 + 0.9 * u), [0.92, 0.98, 1], 0.62 * a, { s: 4, add: -1, lie: 1, r: b.r * 5 });
      else o.dot(b.p, b.r, [0.75, 0.95, 1], 0.7 * Math.min(1, (1 - u) * 4), { s: 13 });
    }
  };
  const mine = () => {
    // (twenty hours by the clock at the least between one and the next, and before the first)
    if (!Number.isFinite(H.S.hush) || H.S.hush > Date.now()) H.S.hush = Date.now();
    return H.S.hush;
  };
  const here = () => {
    const m = A.st.me;
    return { x: m.x, y: m.y, z: m.z, w: facing(), s: Math.random() < 0.5 ? -1 : 1, r: Math.random() };
  };
  const begin = (kind, at = here()) => {
    const q = KINDS[kind](at);
    // (never through an island)
    if (q.at && kind !== "rise")
      for (let t = 0; t <= q.for; t += q.for / 4)
        for (let k = 0; k <= 300; k += 60) {
          const p = q.at(k, t);
          if (open(p[0], p[2]) < (kind === "deep" ? 20 : 45)) return false;
        }
    if (q.first) q.first();
    X = Object.assign({ kind, t: 0, gazed: 0, sink: 0, o: at }, q);
    seen = 0;
    if (q.at && !q.shade) build(true);
    if (kind !== "flash") X.breath = kind === "call" ? 0 : kind === "deep" || kind === "rise" ? 1 : 2.5;
    return true;
  };
  // ---- it can be asked. Those who swept the street knew how, and one other does. Not to be written down any plainer than this
  let due = 0,
    rest = 9;
  const shore = (m, w) =>
    [12, 24, 36, 48, 60].some(d => H.isles.h(m.x + Math.sin(w) * d, m.z + Math.cos(w) * d) < SEA() - 0.5);
  const asked = (m, dt) => {
    if (m.act === "sit") return void (rest = 0);
    const from = rest;
    rest += dt;
    if (m.act !== "think" || from > 1.5) return;
    rest = 9;
    if (AWAY.on || INDOORS.inside || due || (X && X.at)) return;
    const w = Math.atan2(CLOUDS.at.x - m.x, CLOUDS.at.z - m.z),
      // (they or their camera: either will do, and not to the degree)
      to = Math.min(Math.abs(A.turn(m.yaw - w)), Math.abs(A.turn(facing() - w)));
    if (to > 0.8 || ![0, -0.5, 0.5].some(q => shore(m, w + q))) return;
    SOUND.fathom(0.5);
    due = 12;
  };
  const come = () => {
    if (AWAY.on || INDOORS.inside) return;
    const at = Object.assign(here(), SWIM.under ? {} : { w: Math.atan2(CLOUDS.at.x - A.st.me.x, CLOUDS.at.z - A.st.me.z) }),
      out1 = m => begin(m.k, m) !== false && TOGETHER.on() && TOGETHER.send({ t: "hush", k: m.k, x: Math.round(m.x), y: Math.round(m.y), z: Math.round(m.z), w: +m.w.toFixed(2), s: m.s, r: +m.r.toFixed(2) }); // prettier-ignore
    if (SWIM.under && out1(Object.assign({}, at, { k: "deep" }))) return;
    // (as near to where one is looking as there is water for it)
    for (const d of [230, 280, 340, 410, 490, 570])
      for (let k = 0; k < 13; k++) {
        const w = at.w + at.s * 0.3 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.24,
          x = at.x + Math.sin(w) * d,
          z = at.z + Math.cos(w) * d;
        if (open(x, z) > 62) return void out1(Object.assign({}, at, { k: "rise", x, z, w: w + Math.PI }));
      }
  };
  // from a friend's page: everything in it is looked at first
  const heard = m => {
    const n = (v, a) => typeof v === "number" && Math.abs(v) <= a;
    if (
      !["deep", "rise"].includes(m.k) ||
      !n(m.x, 5000) ||
      !n(m.z, 5000) ||
      !n(m.y, 300) ||
      !n(m.w, 20) ||
      !n(m.r, 1) ||
      Math.abs(m.s) !== 1
    )
      return false;
    const me = A.st.me;
    if (!AWAY.on && !INDOORS.inside && !(X && X.at) && Math.hypot(m.x - me.x, m.z - me.z) < 1500) begin(m.k, { x: m.x, y: m.y, z: m.z, w: m.w, s: m.s, r: m.r }); // prettier-ignore
    return true;
  };
  const tick = dt => {
    T += dt;
    const m = A.st.me;
    // the weather knows first: it turns before anything is there, and is a good while in clearing up. Nobody says why
    const bad = AWAY.on ? 0 : omen || due || (X && X.at) ? 1 : X && X.kind === "call" ? 0.45 : 0;
    dread += (bad - dread) * (1 - Math.exp(-dt * (bad > dread ? 0.3 : 0.05)));
    if (dread < 0.004) dread = 0;
    if (omen && (omen.t -= dt) <= 0) {
      const k = omen.kind;
      omen = null;
      // (whoever has gone ashore or into a house meanwhile has only seen it get dark)
      if (!X && !AWAY.on && !INDOORS.inside && !H.busy() && (k === "deep" ? SWIM.under : H.aboard()) && open(m.x, m.z) > 140 && begin(k) !== false) H.S.hush = Date.now(); // prettier-ignore
    }
    if (X || bits.length || rings.length) water(dt);
    asked(m, dt);
    if (due && (due -= dt) <= 0) ((due = 0), come());
    if (X) {
      X.t += dt;
      if (X.breath !== undefined && X.t > X.breath)
        (SOUND.fathom(X.kind === "deep" || X.kind === "rise" ? 1 : 0.6), (X.breath = undefined));
      if (X.cry && X.t > X.cry) (SOUND.maw(1), (X.cry = 0));
      if (X.at) {
        const p = X.at(20, X.t);
        // (it is taller than one looks: whoever faces it finds their eyes going up)
        if (
          X.kind === "rise" &&
          last &&
          !SWIM.under &&
          X.up(X.t) > 0.12 &&
          b3.dot(
            norm([last.to[0] - last.eye[0], 0, last.to[2] - last.eye[2]]),
            norm([p[0] - last.eye[0], 0, p[2] - last.eye[2]]),
          ) > 0.75
        )
          // prettier-ignore
          A.st.pitch += (Math.min(A.st.pitch, -0.05) - A.st.pitch) * (1 - Math.exp(-dt * 1.1));
        if (X.looks && last) {
          // (looked at, it goes down. Not at once: just when one is sure)
          const f = norm(sub(last.to, last.eye)),
            d = norm(sub(p, last.eye));
          if (b3.dot(f, d) > 0.965) X.gazed += dt;
          if (X.gazed > 3.2) X.sink += dt * (4 + X.sink * 0.9);
        }
        // (and nobody gets near it)
        if (!X.shade && Math.hypot(p[0] - m.x, p[2] - m.z) < (X.near || (X.kind === "rise" ? 110 : 300))) X.sink += dt * (X.kind === "deep" ? 60 : 30); // prettier-ignore
      }
      if (X.t > X.for || X.sink > 170 || AWAY.on) X = null;
      return;
    }
    if (due && !parts) build();
    if (todo && todo.length) build();
    if ((seen += dt) < 1) return;
    seen = 0;
    // once a second: could it be now?
    if (AWAY.on || INDOORS.inside || TOUR.on || due || omen || !SAVE.had("sail") || H.busy()) return;
    const since = Date.now() - mine(),
      far = open(m.x, m.z),
      known = LOST.done ? 1.8 : 1,
      gloom = HOURS.stars > 0.4 || WEATHER.cloud > 0.6 ? 2 : HOURS.lit > 0.4 ? 1.4 : 0.35,
      // (and the storm is its weather)
      rough = 1 + 5 * CLOUDS.gloom,
      may = (kind, k) => Math.random() < (k * known * (kind === "flash" ? 1 : rough)) / ONCE[kind];
    let kind = null;
    if (since > (CLOUDS.near > 0.45 ? 9 : 20) * HOUR) {
      // (made ready where it might be wanted)
      if (far > 140 && !parts) build();
      if (SWIM.under && far > 190) kind = may("deep", gloom > 1 ? 1.5 : 1) ? "deep" : null;
      else if (H.aboard() && far > 150) {
        if (CLOUDS.near > 0.45 && !WINTER.on() && may("flash", 1)) kind = "flash";
        else if (may("under", 1)) kind = "under";
        else if (gloom >= 1 && may("back", gloom)) kind = "back";
      }
    }
    if (kind) {
      if (kind !== "flash") omen = { kind, t: 13 + 7 * Math.random() };
      else if (begin(kind) !== false) H.S.hush = Date.now();
      return;
    }
    // (it is heard more often than seen, and only that)
    if (since > 0.7 * HOUR && far > 90 && gloom >= 1.4 && may("call", 1)) begin("call");
  };
  const scene = (s, o) => {
    last = s.cam;
    if (bits.length && !AWAY.on && !INDOORS.inside) wets(o);
    if (!X || !X.at || AWAY.on || INDOORS.inside) return;
    const t = X.t,
      P = Array.from({ length: N + 3 }, (_, i) => {
        const p = X.at((i - 1) * STEP + 14, t);
        return [p[0], p[1] - X.sink, p[2]];
      });
    if (X.shade) {
      // from above it is not seen itself: the sea is darker there (uDeep in src/b3dgl.js)
      const Q = Array.from({ length: 8 }, (_, k) => {
          const i = Math.round((k / 7) * (N - 1));
          return [P[i][0], P[i][2], girth(i) * (i < 2 ? 1.5 : 1.25), X.shade(t)];
        }),
        f = norm([P[0][0] - P[1][0], 0, P[0][2] - P[1][2]]);
      s.beneath = {
        n: 8,
        at: Q.flat(),
        eyes: [P[0][0] + f[0] * 5, P[0][2] + f[2] * 5, f[2] * 7.5, -f[0] * 7.5],
        lit: X.gaze(t),
      };
      return;
    }
    // (what is under water isn't seen from above it, nor the other way about)
    if (X.kind === "deep" && !SWIM.under) return;
    const Q = build(true),
      eye1 = s.cam.eye,
      way = (a, b) => {
        const d = sub(a, b);
        return [Math.atan2(d[0], d[2]), -Math.atan2(d[1], Math.hypot(d[0], d[2]))];
      };
    for (let i = 0; i < N; i++) {
      const [yaw, tip] = way(P[i], P[i + 2]),
        // (it swallows, and breathes)
        fat = 1 + 0.045 * Math.sin(t * 1.7 - i * 0.55),
        M = b3.trs(P[i + 1], yaw, [fat, fat, 1], tip, 0.14 * Math.sin(t * 0.8 - i * 0.32));
      if (P[i + 1][1] < SEA() - 40 && !SWIM.under) continue;
      s.world.push({ m: Q["r" + i].m, M });
      // (small hands, all down its sides, and what they do)
      if (i > 3 && i < N - 5 && i % 2 === 0)
        for (const e of [-1, 1])
          s.world.push({ m: Q["w" + e].m, M: b3.mm(M, b3.trs([e * girth(i) * 0.86, -girth(i) * 0.42, 1], e * 1.1, 0.3 + girth(i) * 0.016, 2.1 + 0.35 * Math.sin(t * 1.3 - i * 0.8), e * -0.5)) }); // prettier-ignore
      // the four signs of what answered, down its side, lit one after the other as it breathes
      const k = i - 5;
      if (X.signs && k >= 0 && k < 8 && k % 2 === 0) {
        const b = Math.max(0, Math.sin((t * 0.55 - k * 0.32) * 1.4)) ** 3;
        if (b > 0.06) for (const e of [-1, 1]) s.world.push({ m: LOST.sign(LOST.theirs[k / 2], 0.12 + Math.round(b * 5) * 0.11), M: b3.mm(M, b3.trs([e * girth(i) * 1.1, 1.5, 0], (e * Math.PI) / 2, girth(i) * 0.26)) }); // prettier-ignore
      }
    }
    if (X.kind === "back") return;
    // the head: along the neck, and then round to whoever is there
    const [y0, t0] = way(P[0], P[1]),
      h = P[0],
      [y1, t1] = way(eye1, h),
      k = X.turnAt ? X.turnAt(t) : typeof X.turn === "function" ? X.turn(t) : X.turn || 0,
      shake = X.roar ? X.roar(t) : 0,
      yaw =
        y0 +
        clamp(A.turn(y1 - y0), -2, 2) * k +
        0.05 * Math.sin(t * 0.8) +
        (X.seek ? X.seek(t) : 0) +
        0.028 * shake * Math.sin(t * 33),
      tip = t0 + (clamp(t1, -0.7, 0.9) - t0) * k,
      roll = 0.14 * k * Math.sin(t * 0.45 + 1) + (X.cock ? X.cock(t) : 0) + 0.04 * shake * Math.sin(t * 26 + 1),
      M = b3.trs(h, yaw, 1, tip, roll),
      gape = X.gape(t),
      cup = X.cup(t);
    s.world.push({ m: Q.skull.m, M });
    s.world.push({
      m: Q.jaw.m,
      M: b3.mm(M, b3.trs([0, -3.4, -8], 0, 1, gape * 0.66 + (gape > 0.6 ? 0.012 * Math.sin(t * 47) : 0))),
    });
    // (the hand behind the ear)
    for (const e of [-1, 1]) {
      const n = Math.round(cup * 6);
      s.world.push({ m: Q["h" + e + n].m, M: b3.mm(M, b3.trs([e * (11 + cup * 2), 1.5, -7], e * (-0.5 + 0.35 * cup), 1.12, -0.95 * (1 - cup) + 0.05 * Math.sin(t * 1.7 + e), e * (-1.25 + 0.4 * cup))) }); // prettier-ignore
    }
    // (it is not asleep. All of them turn to the one who looks)
    const lid = X.lids ? X.lids(t) : 1;
    EYES.forEach(([z, d, r], n) => {
      for (const e of [-1, 1]) {
        const c = socket([z, d, r]),
          p = b3.at(M, [e * c[0], c[1], c[2]]),
          [a, b] = way(eye1, p),
          open1 = lid && !(n && Math.sin(t * 2.1 + n * 7 + e) > 0.93);
        s.world.push({ m: (open1 ? Q.eye : Q.lid).m, M: b3.trs(p, a, r, b) });
        if (open1) s.world.push({ m: Q.glint.m, M: b3.trs(add(p, mul(norm(sub(eye1, p)), r * 1.02)), a, r * 0.2, b) });
      }
    });
    // (a light far down its throat, and what little there is of it on the teeth)
    const u = SWIM.under ? 1 : 0.8;
    if (gape > 0.15)
      o.lamp(b3.at(M, [0, -5 - gape * 5, 12]), 30, [0.55, 1.25, 1], (SWIM.under ? 0.8 : 0.25) * gape * u);
    o.lamp(b3.at(M, [0, 13, 52]), 74, [0.5, 0.95, 1.05], (X.kind === "deep" ? 1.5 * k : 0.6) * u);
  };
  return {
    start: h => ((H = h), (A = h.api)),
    tick,
    scene,
    heard,
    show: begin,
    get now() {
      return X && X.kind;
    },
    get dread() {
      return dread;
    },
    // (for a script)
    at: t => X && (X.t = t),
  };
})();
