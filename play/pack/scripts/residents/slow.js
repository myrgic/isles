// How Slack Water lies, and what Slow has built on it: a three-cornered island with a bite out of its front, which is the harbour, and behind the landing a pool with three corners where the water never moves. From there streets go up in terraces to a tower that isn't finished. Everything is from the middle of the island, as [u: toward the water before its stage, v: across that] (shores.js says what each part is for).
// It is built of dark blocks and of light: signs with no words on them, only the shapes Slow draws (a ring, a wave, a triangle). What glows is of kind 1.5, a lamp that is lit when it gets dark.
"use strict";
SHORES.lend(
  "slack",
  (() => {
    const { sin, cos, max, min, abs, hypot, ceil, PI } = Math,
      { sm, noise, beach, sheer } = SHORES,
      // how far inside a triangle a place is: r from its middle to its sides, one corner to the back
      three = (u, v, r) => r - max(u, -0.5 * u + 0.866 * v, -0.5 * u - 0.866 * v),
      POOL = [16, -82, 21],
      TOWER = [-164, 0],
      // where a terrace begins: a little askew, as if two people had measured
      EDGE = [
        [-25, 0.05],
        [-80, -0.06],
        [-130, 0],
      ],
      HIGH = [5.2, 16.5, 31, 44];
    return {
      dock: 0,
      r: 205,
      top: 178,
      berth: 40,
      rock: 0x57507c,
      green: 0x4a4690,
      blocks: 34,
      look: { leaf: [0xa83468, 0xe0586c], tip: 0x8c7ce0, dots: [0x7ff0e4, 0xff8ad0] },
      grow: { leafy: 15, bush: 22, tuft: 190, flower: 60 },
      spots: [
        [0.171, 0.644, "Under the third lamp from the water. Slow counts from the other end."],
        [0.695, 2.476, "By the dish. It has been listening the whole time."],
      ],
      s: (u, v) =>
        min(three(u, v, 128), 203 - hypot(u, v), hypot(u - 152, v) - 94) + 4 * noise(u / 40, v / 40) + 1.6 * noise(u / 15 + 4, v / 15), // prettier-ignore
      y: (u, v, s) => {
        if (s <= 0) return u > 20 ? max(-11, s * 0.42) : sheer(s);
        const low = min(HIGH[0], beach(s) + 2.6 * sm(18, 40, s));
        let y = low;
        for (let k = 0; k < 3; k++) y += (HIGH[k + 1] - y) * sm(1.5, -1.5, u - EDGE[k][0] - EDGE[k][1] * v);
        // (the back falls straight into the sea)
        if (u < -20) y *= sm(0, 5, s);
        const p = three(u - POOL[0], v - POOL[1], POOL[2]);
        return p > -2 ? y + (-6.5 - y) * sm(-1.5, 1.5, p) : y;
      },
      ways: [
        // from the landing up to the first street, on to the second, and to the tower
        {
          p: [
            [14, 12, 5.2],
            [-10, 12, 5.4],
            [-40, 12, 16.5],
          ],
          w: 8,
        },
        {
          p: [
            [-42, 78, 16.5],
            [-52, 82, 17],
            [-84, 52, 30.5],
            [-94, 48, 31],
          ],
          w: 7,
        },
        {
          p: [
            [-94, -46, 31],
            [-106, -44, 32],
            [-134, -28, 43.5],
            [-144, -22, 44],
          ],
          w: 7,
        },
        // the alley: through the first terrace, under the second, and out at a beach that isn't seen from the harbour
        { p: [[4, -34, 5.2], [-20, -34, 5.2], [-74, -36, 5], [-104, -50, 4.4], [-124, -72, 3.2], [-134, -84, 1.6]], w: 8, under: [2.25, 3.7], high: 20 }, // prettier-ignore
      ],
      planks: [[[-44, -60.5], [-44, -11.5], 5]],
      wet: [[[-22, -82], [35, -50], [35, -114], [-22, -82]], [[30, -102], [8, -88], [30, -82], [8, -76], [30, -62]]], // prettier-ignore
      still: 1,
      grass: (s, y, u, v) =>
        sm(22, 32, s + 5 * noise(u / 18, v / 18)) * (three(u - POOL[0], v - POOL[1], POOL[2] + 6) > 0 ? 0 : 1),
      level: [
        [12, 82, 21],
        [TOWER[0], TOWER[1], 17],
      ],
      house: [12, 82],
      clear: [
        [POOL[0], POOL[1], 42],
        [28, 0, 26],
        [-60, 0, 40],
        [-62, 56, 34],
        [-62, -78, 24],
        [-114, 8, 40],
        [-160, 0, 34],
        [100, -122, 20],
      ],
      // (the pool, the seven houses, the tower, the dish)
      built: [[16, -82, 45], [-64, 42, 17], [-63, 72, 15], [-65, 6, 16], [-64, -80, 16], [-113, 18, 16], [-112, 44, 13], [-113, -8, 14], [-164, 0, 24], [100, -122, 12]], // prettier-ignore
      streets: [
        [
          [56, 0],
          [24, 6],
          [-10, 12],
          [-40, 12],
        ],
        [
          [24, 6],
          [26, 40],
          [40, 72],
        ],
        [
          [30, 0],
          [44, -40],
          [46, -82],
        ],
        [
          [-40, -12],
          [-40, 78],
          [-52, 82],
          [-84, 52],
          [-94, 48],
          [-94, -46],
          [-106, -44],
          [-134, -28],
          [-146, -20],
        ],
        [
          [-46, -60],
          [-44, -92],
        ],
        [
          [12, -30],
          [-20, -34],
          [-74, -36],
        ],
        [
          [40, 72],
          [72, 116],
          [96, 136],
        ],
        [
          [46, -82],
          [74, -112],
          [92, -120],
        ],
      ],
      lamps: [
        [44, 11], [44, -11], [18, 24], [30, -24], [-14, 22], [-34, 40], [-34, 66], [-88, 22], [-88, -8], [-88, -32], [-36, -76],
        [54, 92], [84, 122], [60, -104], [-142, 26], [54, -58],
      ], // prettier-ignore
      lamp: { post: 0x2c2848, light: [0x8ff6ee, 0xffc88a, 0xff9ad0] },
      dress: (M, i, { f, at, r, beam, K, trunk }) => {
        const { hex, mul, mix } = b3,
          D = i.lay.dock,
          CYAN = hex(0x5ff2e6),
          PINK = hex(0xff5cb8),
          AMBER = hex(0xffb35c),
          VIOLET = hex(0x9a7cff),
          HUES = [CYAN, PINK, AMBER, VIOLET],
          dark = hex(0x2c2848),
          wall = [hex(0x4c4474), hex(0x3c3a62), hex(0x5c4a78), hex(0x40506e)],
          steel = hex(0x747a96),
          glow = 1.5,
          // a place beside another: a across, b to the front, turned by yaw
          by = (u, v, yaw = 0) => {
            const [x, z] = at(u, v),
              c = cos(D + yaw),
              s = sin(D + yaw);
            return { x, z, yaw: D + yaw, to: (a, y, b) => [x + c * a + s * b, y, z - s * a + c * b], front: [s, 0, c] };
          },
          box = (P, a, y, b, w, h, d, c, kind = 0, num = 0, top) => {
            const [x, , z] = P.to(a, 0, b),
              n = M.stands.length;
            M.box(x, y, z, w, h, d, c, kind, num, P.yaw, top);
            M.stands.length = n;
          },
          // what is as large as a house is in the way, up to its roof
          solid = (P, y, w, d, h) => {
            const q = min(w, d) / 2,
              far = max(w, d) / 2 - q,
              n = ceil(far / q) * 2 + 1;
            for (let k = 0; k < n; k++) {
              const t = n > 1 ? (k / (n - 1)) * 2 - 1 : 0,
                [x, , z] = P.to(w > d ? far * t : 0, 0, w > d ? 0 : far * t);
              M.stands.push([x, z, q, y - 4, y + h]);
            }
          },
          // a disc that looks to the front, and a ring of light
          disc = (P, a, y, b, q, c, kind = 0) => {
            const n = 12,
              p = k => P.to(a + cos((k / n) * 2 * PI) * q, y + sin((k / n) * 2 * PI) * q, b);
            for (let k = 0; k < n; k++) M.tri(P.to(a, y, b), p(k), p(k + 1), c, kind, 0, P.front);
          },
          ring = (P, a, y, b, q, w, c, n = 14, from = 0, to = 1) => {
            const p = k => {
              const t = (from + ((to - from) * k) / n) * 2 * PI;
              return P.to(a + sin(t) * q, y - cos(t) * q, b);
            };
            for (let k = 0; k < n; k++) beam(p(k), p(k + 1.05), w, w, c, glow, 5);
          },
          line = (P, L, b, w, c) => {
            for (let k = 1; k < L.length; k++)
              beam(P.to(L[k - 1][0], L[k - 1][1], b), P.to(L[k][0], L[k][1], b), w, w, c, glow, 5);
          },
          // the signs. what: 0 a ring, 1 a wave, 2 a triangle, 3 three bars, 4 a bowl with something hot in it
          sign = (P, a, y, b, q, what, c, c2 = c) => {
            if (what === 0) (ring(P, a, y, b, q, 0.34, c), ring(P, a, y, b, q * 0.5, 0.26, c2, 10));
            if (what === 1)
              for (const e of [0.35, -0.35]) line(P, Array.from({ length: 13 }, (_, k) => [a + ((k - 6) / 6) * q, y + e * q + sin((k / 12) * 4 * PI) * q * 0.22]), b, 0.3, e > 0 ? c : c2); // prettier-ignore
            if (what === 2) line(P, [[a, y + q], [a - q * 0.9, y - q * 0.6], [a + q * 0.9, y - q * 0.6], [a, y + q]], b, 0.34, c); // prettier-ignore
            if (what === 3) for (const k of [-1, 0, 1]) line(P, [[a - q * (0.9 - abs(k) * 0.25), y + k * q * 0.55], [a + q * (0.9 - abs(k) * 0.25), y + k * q * 0.55]], b, 0.34, k ? c : c2); // prettier-ignore
            if (what === 4) {
              ring(P, a, y, b, q * 0.8, 0.34, c, 8, -0.25, 0.25);
              line(
                P,
                [
                  [a - q * 0.95, y],
                  [a + q * 0.95, y],
                ],
                b,
                0.34,
                c,
              );
              for (const k of [-0.35, 0.05, 0.45]) line(P, [[a + k * q, y + q * 0.3], [a + (k - 0.12) * q, y + q * 0.55], [a + (k + 0.05) * q, y + q * 0.85]], b, 0.24, c2); // prettier-ignore
            }
          },
          // a hanging board of light, on edge to the street: shapes one under another
          banner = (P, a, y, b, h, c, L) => {
            const Q = { ...P, to: (m, n, o) => P.to(a + o, n, b + m), front: [P.front[2], 0, -P.front[0]] };
            box(P, a, y, b, 0.9, h, 4.4, dark);
            for (const e of [0.7, -0.7]) {
              line(Q, [[-1.9, y + 0.3], [1.9, y + 0.3], [1.9, y + h - 0.3], [-1.9, y + h - 0.3], [-1.9, y + 0.3]], e, 0.2, c); // prettier-ignore
              L.forEach((w, k) => sign(Q, 0, y + h - 2.8 - k * 4.4, e, 1.35, w, HUES[(k + w) % 4]));
            }
          },
          // one of the houses. o.w, o.d, o.h: how wide, deep, high; o.done: how much of its top floor there is
          built = (u, v, o) => {
            const P = by(u, v, o.yaw || 0),
              { w, d, h } = o,
              y = f(...at(u, v)),
              c = wall[o.c % 4],
              n = max(1, Math.round((h - 11) / 8));
            box(P, 0, y - 6, 0, w, h + 6, d, c, 11, o.c % 2);
            box(P, 0, y + 10.4, d / 2 + 1.6, w + 0.8, 0.7, 4, mul(c, 0.7));
            solid(P, y, w, d, h);
            // below: a wide front with a light on inside, and a door beside it
            box(P, -w * 0.14, y + 1.6, d / 2, w * 0.56, 7.4, 0.5, mul(AMBER, 0.85), 1.25);
            for (let k = 0; k <= 4; k++)
              box(P, -w * 0.42 + (k * w * 0.56) / 4, y + 1.2, d / 2 + 0.2, 0.45, 8.2, 0.5, dark);
            box(P, w * 0.31, y, d / 2, 5, 9.4, 0.7, mul(HUES[(o.c + 1) % 4], 0.4));
            // above: rows of windows, some of them dark
            for (let q = 0; q < n; q++)
              for (let k = 0; k < Math.floor(w / 6.4); k++) {
                const a = (k + 0.5 - Math.floor(w / 6.4) / 2) * 6,
                  on = r() < 0.62,
                  wy = y + 13 + q * 8;
                if (wy + 4.6 > y + h) continue;
                box(P, a, wy, d / 2, 4, 4.2, 0.4, on ? mix(AMBER, HUES[(q + k) % 4], 0.35) : dark, on ? 1.25 : 5);
                box(P, a, wy - 0.7, d / 2 + 0.3, 4.6, 0.6, 0.9, mul(c, 0.7));
              }
            // the edge of the roof, and what has ended up on it
            box(P, 0, y + h, 0, w + 1, 1, d + 1, mul(c, 0.62));
            line(
              P,
              [
                [-w / 2, y + h + 0.5],
                [w / 2, y + h + 0.5],
              ],
              d / 2 + 0.7,
              0.22,
              HUES[o.c % 4],
            );
            if (o.tank) {
              const [x, , z] = P.to(-w * 0.22, 0, -d * 0.12),
                k = M.stands.length;
              for (const [a, b] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) beam(P.to(-w * 0.22 + a, y + h, -d * 0.12 + b), P.to(-w * 0.22 + a, y + h + 5, -d * 0.12 + b), 0.35, 0.35, dark); // prettier-ignore
              M.lathe(
                x,
                z,
                [
                  [3.6, y + h + 5],
                  [3.6, y + h + 10.5],
                  [0.4, y + h + 12.4],
                ],
                9,
                mul(steel, 0.8),
                { flat: true },
              );
              M.stands.length = k;
            }
            if (o.mast) {
              beam(P.to(w * 0.3, y + h, 0), P.to(w * 0.3, y + h + 15, 0), 0.4, 0.2, steel);
              for (const k of [7, 9.6, 12.2]) beam(P.to(w * 0.3 - 3.6 + k * 0.12, y + h + k, 0), P.to(w * 0.3 + 3.6 - k * 0.12, y + h + k, 0), 0.2, 0.2, steel); // prettier-ignore
              M.ball(...P.to(w * 0.3, y + h + 15.4, 0), 0.7, 0.7, 0.7, PINK, { kind: glow, seg: 6, rows: 4 });
            }
            // (a floor that is only a frame so far)
            if (o.bare) {
              const t = o.bare,
                C = [[-w / 2 + 1, -d / 2 + 1], [w / 2 - 1, -d / 2 + 1], [w / 2 - 1, d / 2 - 1], [-w / 2 + 1, d / 2 - 1]]; // prettier-ignore
              C.forEach(([a, b], k) => {
                const [a1, b1] = C[(k + 1) % 4];
                beam(
                  P.to(a, y + h, b),
                  P.to(a, y + h + t, b),
                  0.55,
                  0.55,
                  AMBER.map(q => q * 0.62),
                );
                if (k !== 2)
                  beam(
                    P.to(a, y + h + t, b),
                    P.to(a1, y + h + t, b1),
                    0.45,
                    0.45,
                    AMBER.map(q => q * 0.62),
                  );
              });
            }
            if (o.sign) sign(P, o.sign[1] || 0, y + h - (o.sign[2] || 5), d / 2 + 0.9, o.sign[3] || 3.4, o.sign[0], HUES[(o.c + 1) % 4], HUES[(o.c + 2) % 4]); // prettier-ignore
            if (o.hang)
              banner(P, o.hang[0] * (w / 2 - 0.6), y + 12, d / 2 + 2.6, o.hang[1], HUES[(o.c + 3) % 4], o.hang[2]);
          };
        built(-64, 42, { w: 25, d: 18, h: 21, c: 0, sign: [4, 0, 6, 3.6], hang: [-1, 13.6, [1, 0, 2]], tank: 1 });
        built(-63, 72, { w: 21, d: 17, h: 33, c: 1, hang: [-1, 18, [0, 3, 1, 2]], mast: 1, bare: 0 });
        built(-65, 6, { w: 22, d: 17, h: 27, c: 2, sign: [1, 0, 6, 5], bare: 8 });
        built(-64, -80, { w: 24, d: 16, h: 24, c: 3, sign: [2, -4, 6, 3.6], hang: [1, 13.6, [3, 0, 1]], tank: 1 });
        built(-113, 18, { w: 24, d: 16, h: 22, c: 1, sign: [0, 0, 6, 3.6], tank: 1 });
        built(-112, 44, { w: 17, d: 14, h: 29, c: 3, hang: [-1, 13.6, [2, 1, 0]], bare: 7 });
        built(-113, -8, { w: 19, d: 15, h: 15, c: 0, mast: 1, sign: [3, -2, 2.6, 2] });

        // ---- the walls of the terraces, and a line of light along the top of each
        const off = (u, v, w) =>
          i.lay.ways.some(
            W =>
              SHORES.line(
                u,
                v,
                W.p.map(p => [p[0], p[1]]),
              ) <
              W.w + w,
          );
        EDGE.forEach(([u0, k], n) => {
          let from = null;
          for (let v = -124; v <= 124; v += 4) {
            const u = u0 + k * v,
              ok = i.lay.s(u, v) > 9 && !off(u, v, 3);
            if (ok) {
              const P = by(u + 1.4, v);
              box(P, 0, HIGH[n] - 2.4, 0, 4.3, HIGH[n + 1] - HIGH[n] + 3, 2.4 + (abs(v / 4) % 2) * 0.5 + r() * 0.12, mul(hex(0x4a4470), 0.86 + r() * 0.26), 11, 3); // prettier-ignore
              if (!from) from = [u, v];
            }
            if (from && (!ok || v === 124)) {
              const [a, b] = [from, [u0 + k * (v - 4), v - 4]].map(q => at(q[0] + 2.4, q[1]));
              beam([a[0], HIGH[n + 1] + 0.9, a[1]], [b[0], HIGH[n + 1] + 0.9, b[1]], 0.24, 0.24, HUES[n], glow, 5);
              from = null;
            }
          }
        });

        // ---- the pool: a rim of cut stone, light under its edge, and a step down to sit on
        {
          const c = q => [0, 1, 2].map(k => { const a = PI + (k * 2 * PI) / 3; return [POOL[0] + cos(a) * q * 2, POOL[1] + sin(a) * q * 2]; }), // prettier-ignore
            O = c(POOL[2] + 3.4),
            I = c(POOL[2] + 0.6),
            y = HIGH[0] + 0.9,
            p = (q, h) => { const [x, z] = at(...q); return [x, h, z]; }, // prettier-ignore
            stone = hex(0x3a3660);
          for (let k = 0; k < 3; k++) {
            const [a, b, d, e] = [O[k], O[(k + 1) % 3], I[(k + 1) % 3], I[k]],
              flat = [p(a, y), p(b, y), p(d, y), p(e, y)],
              up = b3.cross(b3.sub(flat[1], flat[0]), b3.sub(flat[2], flat[0]))[1] > 0,
              Q = L => (up ? L : [...L].reverse());
            M.quad(...Q(flat), stone, 5, 0, [0, 1, 0]);
            M.quad(...Q([p(e, y), p(d, y), p(d, -6), p(e, -6)]), mul(stone, 0.8), 11, 3);
            M.quad(...Q([p(b, y), p(a, y), p(a, y - 4), p(b, y - 4)]), mul(stone, 0.9), 11, 3);
            beam(p(e, 0.2), p(d, 0.2), 0.34, 0.34, CYAN, glow, 5);
            // (a thin stone at each corner, with a light in it)
            const [x, z] = at(...O[k]);
            M.lathe(
              x,
              z,
              [
                [2.6, y - 3],
                [2.2, y + 9],
                [0.2, y + 12],
              ],
              3,
              mul(stone, 1.25),
              { flat: true, turn: D },
            );
            M.ball(x, y + 14.2, z, 1.2, 1.2, 1.2, [CYAN, PINK, VIOLET][k], { kind: glow, seg: 8, rows: 6 });
          }
        }

        // ---- wires across the alley and the street, with lanterns on them
        const wire = (a, ya, b, yb, n, c) => {
          const [p, q] = [at(...a), at(...b)],
            L = t => [p[0] + (q[0] - p[0]) * t, ya + (yb - ya) * t - 14 * t * (1 - t), p[1] + (q[1] - p[1]) * t];
          for (let k = 0; k < 8; k++) beam(L(k / 8), L((k + 1) / 8), 0.12, 0.12, dark, 0, 4);
          for (let k = 1; k <= n; k++) {
            const [x, y, z] = L(k / (n + 1));
            M.ball(x, y - 1.9, z, 1.5, 1.9, 1.5, mul(HUES[(k + c) % 4], 0.95), { kind: glow, seg: 8, rows: 6 });
          }
        };
        wire([-56, -68], 36, [-57, -4], 37, 5, 0);
        wire([-34, -14], 33, [-34, 40], 33, 0, 1);
        wire([-58, 16], 40, [-56, 62], 42, 4, 1);
        wire([-32, -50], 28, [-30, -18], 28, 3, 2);
        wire([-105, -2], 48, [-106, 36], 54, 4, 3);
        for (const [u, v, y] of [[-34, -14, 33], [-34, 40, 33], [-32, -50, 28], [-30, -18, 28]]) {
          const [x, z] = at(u, v);
          beam([x, f(x, z) - 1, z], [x, y + 1.6, z], 0.6, 0.45, dark);
          trunk(x, z, 0.8);
        } // prettier-ignore

        // ---- machines that sell something cold, wherever one might want it
        for (const [u, v, yaw, c] of [[-14, 46, 0, 0], [-14, 53, 0, 1], [-52.5, 26, 0, 3], [-103, -24, 0, 1], [44, 46, 2.4, 0]]) {
          const P = by(u, v, yaw),
            y = f(P.x, P.z);
          box(P, 0, y - 1, 0, 6, 14.5, 4.6, mul(HUES[c], 0.42));
          box(P, -0.6, y + 5.6, 2.3, 4, 6.4, 0.3, mix(HUES[c], [1, 1, 1], 0.55), 1);
          for (let q = 0; q < 6; q++) box(P, -1.9 + (q % 3) * 1.3, y + 6.2 + (q / 3 | 0) * 2.9, 2.6, 0.8, 1.9, 0.4, HUES[(q + c) % 4]); // prettier-ignore
          box(P, 0, y + 1.6, 2.3, 4.4, 1.8, 0.3, dark);
          solid(P, y, 6, 4.6, 13.5);
        } // prettier-ignore

        // ---- the dish on the west arm
        {
          const P = by(100, -122, -0.5),
            y = f(P.x, P.z),
            top = y + 21,
            tilt = 0.75,
            to = (a, h, b) => P.to(a, top + h * cos(tilt) - b * -sin(tilt), b * cos(tilt) - h * sin(tilt)),
            q = 13,
            R = [
              [0, 0],
              [0.4, 0.5],
              [0.72, 1.9],
              [1, 4.2],
            ],
            n = 14;
          for (const a of [0, 2.1, 4.2]) (beam(P.to(sin(a) * 6, y - 1, cos(a) * 6), P.to(0, top - 1, 0), 0.7, 0.55, steel), trunk(...[0, 2].map(k => P.to(sin(a) * 6, 0, cos(a) * 6)[k]), 1)); // prettier-ignore
          for (let j = 1; j < R.length; j++)
            for (let k = 0; k < n; k++) {
              const p = (m, e) => to(sin((e / n) * 2 * PI) * R[m][0] * q, R[m][1], cos((e / n) * 2 * PI) * R[m][0] * q),
                L = [p(j - 1, k), p(j, k), p(j, k + 1), p(j - 1, k + 1)].reverse();
              M.sides(j > 1 ? [...L].reverse() : [L[0], L[1], L[2]].reverse(), mul(hex(0xd8d4ec), 0.8 + 0.06 * j), mul(steel, 0.7)); // prettier-ignore
            }
          beam(to(0, 0, 0), to(0, 11, 0), 0.3, 0.25, steel);
          M.ball(...to(0, 11.6, 0), 1.1, 1.1, 1.1, PINK, { kind: glow, seg: 8, rows: 6 });
        }

        // ---- the tower: rooms hung on two shafts, one at a time, whenever there was one ready. It is as high as the ring has got
        {
          const P = by(...TOWER),
            y = f(P.x, P.z),
            pod = (a, h, b, yaw, c, on) => {
              const [x, , z] = P.to(a, 0, b),
                Q = { x, z, yaw: P.yaw + yaw, front: [sin(P.yaw + yaw), 0, cos(P.yaw + yaw)], to: (m, n, o) => [x + cos(P.yaw + yaw) * m + sin(P.yaw + yaw) * o, n, z - sin(P.yaw + yaw) * m + cos(P.yaw + yaw) * o] }; // prettier-ignore
              box(Q, 0, h, 0, 12.6, 10, 15, c, 0, 0, mul(c, 1.12));
              box(Q, 0, h + 0.8, 7.5, 10.6, 8.4, 0.5, mul(c, 0.82));
              disc(Q, 0, h + 5, 7.9, 3.7, dark);
              disc(Q, 0, h + 5, 8.05, 3, on ? mix(AMBER, HUES[on - 1], 0.4) : hex(0x1c2438), on ? 1.25 : 5);
            },
            H = 98;
          box(P, 0, y - 5, 0, 34, 8, 28, mul(wall[1], 0.8), 11, 3);
          for (const [a, b, h] of [
            [-8, 0, H],
            [8, -2, H - 14],
          ])
            box(P, a, y, b, 9, h, 9, mul(steel, 0.52), 11, 1);
          solid(P, y, 34, 28, 88);
          let n = 0;
          for (let k = 0; k < 7; k++)
            for (const [a, b, yaw] of [[-13.5, 3.5, 0], [0.2, 6, 0], [13.6, 1.5, 0], [-15, -8.5, -PI / 2], [15, -9, PI / 2], [-2, -11, PI]]) {
              n++;
              // (one is missing here and there, and of the last floors most are)
              if ((k === 5 && n % 3 === 0) || (k === 6 && n % 2) || n === 14 || n === 21) continue;
              pod(a, y + 4 + k * 11.6 + (n % 3) * 1.1 + (n % 6) * 0.19, b, yaw + (r() - 0.5) * 0.05, mul(mix(hex(0xb8b4d4), HUES[n % 4], n % 5 === 0 ? 0.3 : 0.06), 0.66 + r() * 0.16), r() < 0.6 ? 1 + (n % 4) : 0); // prettier-ignore
            } // prettier-ignore
          // (what holds the next ones up: a frame, and a crane that has one on its hook)
          const top = y + H,
            rust = mul(AMBER, 0.6);
          for (const [a, b] of [[-13, -5], [-3, -5], [-3, 5], [-13, 5]]) beam(P.to(a, y + 80, b), P.to(a, top + 12, b), 0.6, 0.6, rust); // prettier-ignore
          for (const h of [88, 99, 110]) for (const [a, b, c, d] of [[-13, -5, -3, -5], [-3, -5, -3, 5], [-3, 5, -13, 5], [-13, 5, -13, -5]]) beam(P.to(a, y + h, b), P.to(c, y + h, d), 0.45, 0.45, rust); // prettier-ignore
          beam(P.to(8, y + H - 14, -2), P.to(8, top + 8, -2), 1, 0.8, rust);
          beam(P.to(-2, top + 8, -2), P.to(38, top + 8, -2), 0.8, 0.5, rust);
          beam(P.to(8, top + 17, -2), P.to(36, top + 8.4, -2), 0.25, 0.25, dark);
          beam(P.to(8, top + 8, -2), P.to(8, top + 17, -2), 0.7, 0.4, rust);
          beam(P.to(33, top + 8, -2), P.to(33, top - 11, -2), 0.18, 0.18, dark);
          pod(33, top - 21, -2, 0.35, hex(0x9c8cd0), 2);
          // the ring: seen from Hearth. There is a piece of it still to come
          ring(P, -8, top + 30, 0, 19, 1.25, CYAN, 34, 0.085, 1);
          ring(P, -8, top + 30, 0, 14.6, 0.5, PINK, 26, 0, 0.8);
          for (const a of [-12, -4]) beam(P.to(a, top + 11, 0), P.to(a, top + 12.8, 0), 0.7, 0.7, steel);
          banner(P, -21.4, y + 22, 11, 27, PINK, [0, 1, 2, 3, 4, 0]);
        }

        // ---- somewhere to sit by the water, and pines in tubs, cut by somebody patient
        for (const [u, v, yaw] of [[47, -70, PI], [47, -92, PI], [100, 142, 0.6], [-140, 44, 0.4]]) {
          const P = by(u, v, yaw),
            y = f(P.x, P.z);
          box(P, 0, y + 2.6, 0, 13, 0.8, 4, hex(0x6a4a5c));
          for (const a of [-5, 5]) box(P, a, y - 1, 0, 1, 3.8, 3.4, dark);
        } // prettier-ignore
      },
    };
  })(),
);
