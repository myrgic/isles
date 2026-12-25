// The isles: one sea with six islands in it, for isles.js. An arena like those of src/b3darena.js, only wide: B3_ISLES.L says where each island lies, B3_ISLES.h(x, z) how high the ground is anywhere (the sea floor too), B3_ISLES.SEA where the water stands. Author: wingnut.
// (in node only, and in one line, for area/pack.js leaves it out of the page)
// prettier-ignore
const B3_ISLES = (() => {
  const H = b3.hex,
    mix = b3.mix,
    mul = b3.mul,
    sm = (a, b, v) => (a < b ? b3.smooth(a, b, v) : 1 - b3.smooth(b, a, v)),
    TAU = Math.PI * 2,
    SEA = -1.6;
  // dock: which way the landing stage runs out from the middle; spots: where something may lie buried [how far out of its radius, which way], and what a letter says of it
  // how the lava of Ember Rock runs: [which way, how far out of its radius, half its width, how much it wanders]
  const LAVA = [
    [0.5, 0.62, 1.5, 0.35],
    [1.75, 0.5, 1.1, -0.4],
    [2.9, 0.66, 1.7, 0.3],
    [4.2, 0.46, 1.0, 0.5],
    [5.45, 0.6, 1.4, -0.35],
  ];
  const L = [
    {
      id: "hearth",
      name: "Hearth Isle",
      x: 0,
      z: 0,
      r: 62,
      p: 0.4,
      dock: 0,
      sand: 0xf0dca4,
      land: 0x86cc60,
      num: 0,
      spots: [
        [0.62, 2.5, "Home is where the fire is. Behind the house, where nobody sweeps."],
        [0.7, 4.1, "Turn your back on the boat and walk till your feet get sandy."],
      ],
    },
    {
      id: "palm",
      name: "Palm Cay",
      x: -215,
      z: -95,
      r: 48,
      p: 2.1,
      dock: 1.2,
      sand: 0xf8e6b4,
      land: 0xeedc9c,
      num: 1,
      spots: [
        [0.5, 3.6, "Where the coconuts fall and nobody minds."],
        [0.62, 5.4, "Ask the tallest palm. It won't answer, but dig anyway."],
      ],
    },
    {
      id: "pine",
      name: "Pinewood",
      x: 170,
      z: -225,
      r: 68,
      p: 3.7,
      dock: 5.6,
      sand: 0xd8c49c,
      land: 0x5c9c58,
      num: 0,
      spots: [
        [0.12, 0, "As high as the pines go, and then look down."],
        [0.58, 2.2, "In among the pines, where it is always a bit Sunday."],
      ],
    },
    {
      id: "ember",
      name: "Ember Rock",
      x: 265,
      z: 85,
      r: 54,
      p: 5.2,
      dock: 4.4,
      sand: 0x6c5a58,
      land: 0x4c3e42,
      num: 2,
      spots: [
        [0.66, 1.0, "Warm underfoot, and warmer the wrong way."],
        [0.7, 2.9, "In the lee of the smoking hill."],
      ],
    },
    {
      id: "lantern",
      name: "Lantern Reef",
      x: -160,
      z: 215,
      r: 52,
      p: 1.3,
      dock: 2.6,
      sand: 0xe4d8f0,
      land: 0x5a9a98,
      num: 0,
      spots: [
        [0.3, 4.6, "Where the lamps grew by themselves."],
        [0.6, 0.6, "Follow the glow until your shoes light up."],
      ],
    },
    {
      id: "loose",
      name: "Loose End",
      x: 112,
      z: 268,
      r: 56,
      p: 0.9,
      dock: 3.53,
      sand: 0xecc8a0,
      land: 0x74b888,
      num: 0,
      spots: [
        [0.6, 0.9, "Under the big one. No, the REALLY big one."],
        [0.66, 4.0, "Righty tighty, lefty loosey, three steps and dig."],
      ],
    },
  ];
  // on Loose End, from its middle: [toward the water, across]
  const MILL = [-16, -21],
    BENCH = [-3, -17.5],
    HUB = 25;
  for (const i of L) {
    i.dx = Math.sin(i.dock);
    i.dz = Math.cos(i.dock);
    i.end = i.r * 1.0 + 19;
  }
  // how far out of an island a place is: 0 its middle, 1 the water's edge
  const out = (i, x, z) => {
    const dx = x - i.x,
      dz = z - i.z,
      a = Math.atan2(dz, dx),
      k = 1 + 0.09 * Math.sin(a * 2 + i.p) + 0.06 * Math.sin(a * 3 + i.p * 2.3) + 0.035 * Math.sin(a * 5 + i.p * 4);
    return Math.hypot(dx, dz) / (i.r * k);
  };
  const rise = {
    hearth: (d, x, z) => 1.2 * sm(0.7, 0.2, d) + 0.35 * Math.sin(x * 0.11) * Math.cos(z * 0.13),
    palm: (d, x, z) => 0.7 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) * sm(0.8, 0.5, d),
    pine: (d, x, z) => 12 * sm(0.72, 0.05, d) + 1.1 * Math.sin(x * 0.09) * Math.cos(z * 0.1) * sm(0.8, 0.5, d),
    ember: d => 17 * sm(0.6, 0.17, d) - (d < 0.17 ? 5 * sm(0.17, 0.1, d) : 0),
    loose: (d, x, z) => 2.2 * sm(0.78, 0.35, d) + 0.5 * Math.sin(x * 0.12 + 1) * Math.cos(z * 0.11) * sm(0.8, 0.5, d),
    lantern: (d, x, z) => 2.6 * sm(0.75, 0.3, d) + 0.8 * Math.sin(x * 0.16) * Math.sin(z * 0.14) * sm(0.8, 0.5, d),
  };
  const on = (i, x, z) => {
    const d = out(i, x, z);
    if (d >= 1) return Math.max(-11, SEA - (d - 1) * 30);
    const y = SEA + 3 * sm(1, 0.8, d);
    return d < 0.84 ? y + rise[i.id](d, x - i.x, z - i.z) * sm(0.84, 0.7, d) : y;
  };
  const h = (x, z) => {
    let y = -11;
    for (const i of L) if (Math.abs(x - i.x) < i.r * 1.7 && Math.abs(z - i.z) < i.r * 1.7) y = Math.max(y, on(i, x, z));
    return y;
  };
  const at = (x, z, k = 1.35) => L.find(i => out(i, x, z) < k) || null;
  const O = typeof B3_ARENAS !== "undefined" ? B3_ARENAS : null,
    K = O && O.K;
  if (O)
    O.A.isles = (M, t) => {
      K.sky(M, t, { clouds: 12, seed: 21, stars: 720 });
      const r = M.seed;
      // the sea, in squares, and none under dry land: a sheet that size laid close beneath the ground shows through it
      const sq = 32,
        far = 480,
        wat = H(0x3f9fc8),
        quad = (x0, z0, x1, z1) =>
          M.quad([x0, SEA, z1], [x1, SEA, z1], [x1, SEA, z0], [x0, SEA, z0], wat, 3, 1, [0, 1, 0]),
        cut = (x, z, w) => {
          let n = 0;
          for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) if (h(x + u * w, z + v * w) > SEA + 0.8) n++;
          if (n === 9) return;
          if (n && w > 5) {
            const q = w / 2;
            cut(x, z, q);
            cut(x + q, z, q);
            cut(x, z + q, q);
            cut(x + q, z + q, q);
            return;
          }
          quad(x, z, x + w, z + w);
        };
      for (let x = -far; x < far; x += sq) for (let z = -far; z < far; z += sq) cut(x, z, sq);
      for (let k = 0; k < 4; k++)
        for (let j = -3; j < 3; j++) {
          const E = 1600,
            c = [
              [-E, -E, E, -far],
              [-E, far, E, E],
              [-E, -far, -far, far],
              [far, -far, E, far],
            ][k];
          if (j === -3) quad(...c);
        }
      for (const i of L) {
        const sand = H(i.sand),
          land = H(i.land),
          path = mix(sand, H(0xc9a870), 0.5),
          f = (x, z) => on(i, x, z),
          inland = (x, z) => sm(0.8, 0.72, out(i, x, z) + 0.03 * Math.sin(x * 0.5) * Math.cos(z * 0.6)),
          way = (x, z) => {
            const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
              v = (x - i.x) * i.dz - (z - i.z) * i.dx;
            return u > 4 && Math.abs(v + Math.sin(u * 0.2) * 1.2) < 3.4 ? 1 : 0;
          };
        M.ground(
          0,
          i.r * 1.36,
          30,
          76,
          f,
          (x, z) => {
            const y = f(x, z),
              k = inland(x, z);
            let c = mix(y < SEA + 0.5 ? mul(sand, 0.78) : sand, land, k);
            if (i.id === "pine") c = mix(c, H(0x4a8450), sm(5, 11, y) * 0.6);
            if (i.id === "ember") c = mix(c, H(0x2c2428), sm(5, 15, y));
            if (way(x, z) && i.id !== "ember") c = mix(c, path, 0.75 * k);
            return y < -3 ? mul(c, 0.7) : c;
          },
          {
            num: (x, z) => (inland(x, z) > 0.5 && !(way(x, z) && i.id !== "ember") ? i.num : i.id === "ember" ? 2 : 1),
            x: i.x,
            z: i.z,
          },
        );
        // the landing stage: boards on posts, a lamp at its end
        const wood = H(0xb8885c),
          y0 = 0.9,
          from = i.r * 0.84,
          yaw = Math.atan2(i.dx, i.dz);
        for (let u = from; u < i.end; u += 2.6)
          M.box(i.x + i.dx * u, y0 - 0.6, i.z + i.dz * u, 8, 0.6, 2.62, mul(wood, 0.84 + r() * 0.26), 0, 0, yaw);
        for (let u = from + 6; u < i.end + 1; u += 9)
          for (const q of [-1, 1]) {
            const x = i.x + i.dx * u + i.dz * q * 4.2,
              z = i.z + i.dz * u - i.dx * q * 4.2;
            M.lathe(
              x,
              z,
              [
                [0.5, -9],
                [0.5, y0 + 1.5],
                [0.3, y0 + 1.9],
              ],
              7,
              H(0x7a5638),
            );
          }
        {
          const x = i.x + i.dx * (i.end - 1) + i.dz * 4.2,
            z = i.z + i.dz * (i.end - 1) - i.dx * 4.2;
          M.lathe(
            x,
            z,
            [
              [0.4, y0],
              [0.3, y0 + 8],
            ],
            6,
            H(0x4a3a34),
          );
          M.ball(x, y0 + 8.8, z, 1, 1.2, 1, t.stars || t.day === 0.35 ? [1.5, 1.2, 0.6] : [1.1, 1, 0.8], {
            seg: 8,
            rows: 5,
            kind: 1,
          });
        }
        const free = (x, z, q) => {
            const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
              v = Math.abs((x - i.x) * i.dz - (z - i.z) * i.dx);
            return !(u > 0 && v < q);
          },
          strew = (n, a, b, fn, q = 7, hard = false) => {
            for (let k = 0; k < n; k++) {
              const w = ((k + r() * 0.8) / n) * TAU * 3.7,
                d = i.r * (a + (b - a) * Math.sqrt(r())),
                x = i.x + Math.cos(w) * d,
                z = i.z + Math.sin(w) * d;
              if (free(x, z, q)) {
                const n0 = M.stands.length;
                fn(x, z, f(x, z));
                if (!hard) M.stands.length = n0;
              }
            }
          }, // (only what is said to stand in the way does (trunk): leaves, bushes, mushrooms and pebbles are walked through)
          big = [],
          trunk = (x, z, w) => big.push([x, z, w]);
        strew(16, 0.86, 0.98, (x, z, y) =>
          M.lathe(
            x,
            z,
            [
              [0.8, y],
              [0.5, y + 0.35],
              [0.05, y + 0.6],
            ],
            6,
            [H(0xffb7a0), H(0xfff0dc), H(0xe9a3c4)][(r() * 3) | 0],
            { flat: true },
          ),
        );
        strew(
          9,
          0.93,
          1.12,
          (x, z, y) =>
            M.rock(
              x,
              z,
              1.6 + r() * 2.4,
              1.6 + r() * 2,
              i.id === "ember" ? H(0x4c4046) : i.id === "lantern" ? H(0x9088b0) : H(0xb0a08c),
              { y },
            ),
          9,
        );
        if (i.id === "hearth") {
          strew(
            9,
            0.62,
            0.76,
            (x, z, y) => {
              K.leafy(M, x, z, 0.8 + r() * 0.35, mix(H(0x4fa348), H(0x7cc454), r()), { y });
              trunk(x, z, 1.2);
            },
            14,
          );
          strew(
            12,
            0.5,
            0.78,
            (x, z, y) => K.bush(M, x, z, 0.6 + r() * 0.4, H(0x5aad4c), { y, dots: r() < 0.5 ? H(0xff8aa8) : null }),
            12,
          );
          strew(
            150,
            0.1,
            0.78,
            (x, z, y) => {
              if (Math.hypot(x, z) > 15) M.tuft(x, z, 1.3 + r() * 1.3, 5, H(0x62ad48), { y, tip: H(0xaee06a) });
            },
            4,
          );
          strew(
            60,
            0.3,
            0.78,
            (x, z, y) => K.flower(M, x, z, [H(0xfff4f8), H(0xff9ab8), H(0xffe070), H(0xb8a0ff)][(r() * 4) | 0], y),
            4,
          );
          // the fire, and a ring of stones and logs about it
          const y = f(0, 0);
          for (let k = 0; k < 11; k++) {
            const a = (k / 11) * TAU;
            M.rock(Math.cos(a) * 3, Math.sin(a) * 3, 0.8, 0.9, H(0x9a948c), { y, kit: false });
          }
          for (let k = 0; k < 3; k++) {
            const a = k * 2.1 + 0.4,
              p = q => [Math.cos(a) * q * 2, y + 0.4 + (q > 0 ? 1.2 : 0), Math.sin(a) * q * 2];
            const A = p(-1),
              B = p(1),
              n = [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4];
            for (const s of [1, -1])
              M.quad(
                [A[0] - n[0], A[1], A[2] - n[2]],
                [A[0] + n[0], A[1] + 0.4 * s, A[2] + n[2]],
                [B[0] + n[0], B[1] + 0.4 * s, B[2] + n[2]],
                [B[0] - n[0], B[1], B[2] - n[2]],
                H(0x6b4a32),
                0,
                0,
                [0, 1, 0],
              );
          }
          K.flame(M, 0, y + 0.7, 0, 1.9);
          K.flame(M, 0.7, y + 0.5, 0.5, 1.2);
          K.flame(M, -0.6, y + 0.5, -0.5, 1.3);
          M.stands.push([0, 0, 3.4]);
        } else if (i.id === "palm") {
          strew(
            15,
            0.25,
            0.8,
            (x, z, y) => {
              K.palm(M, x, z, 0.95 + r() * 0.5, { y });
              trunk(x, z, 0.95);
            },
            9,
          );
          strew(50, 0.3, 0.8, (x, z, y) => M.tuft(x, z, 2 + r() * 1.6, 5, H(0x8fae5a), { y, tip: H(0xd9dc8a) }));
          strew(10, 0.3, 0.7, (x, z, y) => M.ball(x, y + 0.6, z, 0.75, 0.75, 0.8, H(0x8a6440), { seg: 7, rows: 5 }));
        } else if (i.id === "pine") {
          strew(
            46,
            0.22,
            0.8,
            (x, z, y) => {
              K.pine(M, x, z, 0.95 + r() * 0.75, mix(H(0x2f7a4c), H(0x4f9a5a), r()), { y });
              trunk(x, z, 1);
            },
            9,
          );
          strew(80, 0.15, 0.8, (x, z, y) => M.tuft(x, z, 1.5 + r() * 1.6, 5, H(0x4f8f4c), { y, tip: H(0x8cc070) }));
          strew(14, 0.2, 0.7, (x, z, y) => {
            M.lathe(
              x,
              z,
              [
                [0.28, y],
                [0.22, y + 1.1],
              ],
              6,
              H(0xf4e8d0),
            );
            M.ball(x, y + 1.1, z, 0.9, 0.6, 0.9, H(0xd85a44), { seg: 8, rows: 4, half: true });
          });
          const x = i.x,
            z = i.z;
          for (const [u, v, s] of [
            [4, 1, 2.6],
            [-3.4, 3, 2],
            [-1, -4, 2.3],
          ])
            M.rock(x + u, z + v, s, s * 1.6, H(0xa8a49c), { y: f(x + u, z + v) });
        } else if (i.id === "ember") {
          M.ground(0, i.r * 0.145, 5, 26, () => 11.2 + 2, H(0xff7a22), { kind: 4, x: i.x, z: i.z });
          // it runs over the rim and down to the stones, and lies there in pools
          for (const [a0, long, wide, bend] of LAVA) {
            const at = (u, v) => {
              const d = i.r * (0.15 + (long - 0.15) * u),
                a = a0 + bend * Math.sin(u * 5 + a0 * 3) * u,
                w = (wide * (1.15 - u * 0.45) + 0.35 * Math.sin(u * 19 + a0)) * v,
                x = i.x + Math.cos(a) * d - Math.sin(a) * w,
                z = i.z + Math.sin(a) * d + Math.cos(a) * w;
              return [x, f(x, z) + 0.16 + 0.22 * (1 - v * v), z];
            };
            const n = 26;
            for (let k = 0; k < n; k++)
              for (const [v0, v1] of [
                [1, 0],
                [0, -1],
              ])
                M.quad(
                  at(k / n, v0),
                  at((k + 1) / n, v0),
                  at((k + 1) / n, v1),
                  at(k / n, v1),
                  H(0xff7a22),
                  4,
                  0,
                  [0, 1, 0],
                );
            const [x, , z] = at(1, 0);
            M.ground(0, wide * 1.7, 3, 14, (x, z) => f(x, z) + 0.18, H(0xff7a22), { kind: 4, x, z });
          }
          strew(26, 0.55, 0.86, (x, z, y) => M.rock(x, z, 1.4 + r() * 2.6, 1.8 + r() * 3, H(0x54464a), { y }), 9);
          strew(
            12,
            0.62,
            0.84,
            (x, z, y) => K.crystal(M, x, z, 0.45 + r() * 0.4, [1.3, 0.62, 0.25], { y, kind: 1, n: 3 }),
            9,
          );
          strew(26, 0.55, 0.86, (x, z, y) => M.tuft(x, z, 1.5 + r(), 4, H(0x7a6a50), { y, tip: H(0xd89050) }));
        } else if (i.id === "loose") {
          // Loose End, where Wingnut lives: a mill, a workshop, a wing nut far too big for anything, and what is left over from building the rest
          const P = (u, v) => [i.x + i.dx * u + i.dz * v, i.z + i.dz * u - i.dx * v],
            brass = H(0xe0a840),
            cop = H(0xc8704c),
            steel = H(0x98a4b4),
            teal = H(0x3c9c98),
            face = Math.atan2(i.dx, i.dz),
            glowy = t.stars || t.day === 0.35,
            lampC = glowy ? [1.5, 1.15, 0.55] : [1.15, 1, 0.75];
          const cog = (x, y, z, s, c, n = 10) => {
            M.lathe(
              x,
              z,
              [
                [s * 0.34, y],
                [s * 0.34, y + 0.55],
                [s * 0.8, y + 0.55],
                [s * 0.8, y],
              ],
              18,
              c,
              { cap: false },
            );
            M.lathe(
              x,
              z,
              [
                [s * 0.8, y - 0.2],
                [s * 0.8, y + 0.6],
                [s * 0.34, y + 0.6],
              ],
              18,
              c,
              { cap: false },
            );
            for (let k = 0; k < n; k++) {
              const a = (k / n) * TAU;
              M.box(
                x + Math.sin(a) * s * 0.88,
                y - 0.1,
                z + Math.cos(a) * s * 0.88,
                s * 0.24,
                0.7,
                s * 0.3,
                c,
                0,
                0,
                a,
              );
            }
          };
          const bolt = (x, y, z, s, c) => {
            M.lathe(
              x,
              z,
              [
                [0.55 * s, y - 0.5],
                [0.55 * s, y + 2.2 * s],
                [1.15 * s, y + 2.2 * s],
                [1.15 * s, y + 3 * s],
                [0.8 * s, y + 3.2 * s],
              ],
              6,
              c,
              { flat: true, kind: 5 },
            );
          };
          {
            const [x, z] = P(-27, 13),
              y = f(x, z),
              q = [Math.cos(face), -Math.sin(face)];
            M.lathe(
              x,
              z,
              [
                [8.6, y - 3],
                [8.2, y + 3],
                [6.6, y + 7],
                [5.4, y + 8.4],
                [3.4, y + 8.8],
              ],
              14,
              k => mul(brass, 0.72 + k * 0.4),
              { kind: 5 },
            );
            M.lathe(
              x,
              z,
              [
                [3.2, y + 8],
                [3.2, y + 15],
                [2.7, y + 15.6],
              ],
              12,
              steel,
              { kind: 5 },
            );
            for (let k = 0; k < 6; k++)
              M.lathe(
                x,
                z,
                [
                  [3.2, y + 9 + k],
                  [3.75, y + 9.35 + k],
                  [3.2, y + 9.7 + k],
                ],
                12,
                mul(steel, 0.8),
                { cap: false, kind: 5 },
              );
            // (each wing one flat, rounded lobe, narrow at its root)
            for (const s of [1, -1]) {
              const R = 26,
                G = 14,
                at = (a, b) => {
                  const l = -Math.cos((a / R) * Math.PI),
                    r0 = Math.sin((a / R) * Math.PI),
                    r = Math.pow(r0, 0.8) * (0.66 + 0.34 * b3.smooth(-1, 0.35, l)),
                    w = (b / G) * TAU,
                    p = l * 12.2,
                    q1 = Math.cos(w) * r * 6.4,
                    d = Math.sin(w) * r * 2.5,
                    o = 11.6 + p * 0.58 + q1 * 0.81,
                    up = 11.8 + p * 0.81 - q1 * 0.58;
                  return [x + q[0] * s * o + i.dx * d, y + up, z + q[1] * s * o + i.dz * d];
                };
              for (let a = 0; a < R; a++)
                for (let b = 0; b < G; b++) {
                  const A = at(a, b),
                    B = at(a, b + 1),
                    C = at(a + 1, b + 1),
                    D = at(a + 1, b);
                  let n = b3.cross(b3.sub(C, A), b3.sub(D, B));
                  const m = at(R / 2, G / 4),
                    c0 = at(R / 2, (G * 3) / 4),
                    mid = [0, 1, 2].map(k => (m[k] + c0[k]) / 2);
                  if (b3.dot(n, b3.sub(A, mid)) < 0) n = b3.mul(n, -1);
                  if (b3.len(n) < 1e-6) continue;
                  M.quad(A, B, C, D, mul(brass, 0.8 + (0.28 * a) / R), 5, 0, b3.norm(n));
                }
            }
            M.stands.push([x, z, 9]);
            for (let k = 0; k < 7; k++) {
              const a = k * 1.3;
              M.tuft(x + Math.cos(a) * 9.6, z + Math.sin(a) * 9.6, 2.4, 6, H(0x5aa878), {
                y: f(x + Math.cos(a) * 9.6, z + Math.sin(a) * 9.6),
                tip: H(0xb4e4a0),
              });
            }
          }
          {
            const [x, z] = P(MILL[0], MILL[1]),
              y = f(x, z);
            M.lathe(
              x,
              z,
              [
                [8.4, y - 2],
                [8.0, y + 2],
                [6.6, y + 13],
                [5.6, y + 23],
                [5.4, y + 24],
              ],
              12,
              (k, a) => mul(H(0xf0e2c8), (Math.round(a * 12) % 2 ? 0.94 : 1.03) * (0.84 + k * 0.16)),
              { flat: true },
            );
            for (const [h1, r1] of [
              [2, 8.3],
              [12.4, 6.95],
              [23.4, 5.9],
            ])
              M.lathe(
                x,
                z,
                [
                  [r1, y + h1],
                  [r1 + 0.25, y + h1 + 0.5],
                  [r1, y + h1 + 1],
                ],
                12,
                cop,
                { flat: true, cap: false },
              );
            M.lathe(
              x,
              z,
              [
                [7.0, y + 24],
                [6.2, y + 27],
                [4.4, y + 30],
                [1.8, y + 31.8],
                [0.5, y + 32.4],
                [0.35, y + 36],
              ],
              12,
              k => mix(H(0x2c7c80), H(0x54b8a8), k),
              { flat: true },
            );
            M.ball(x, y + 36, z, 0.8, 0.8, 0.8, brass, { kind: 5 });
            const e = (h1, w, g, k) => {
              const r1 = 8 - (h1 / 24) * 2.4;
              M.box(x + i.dx * r1, y + h1 - g / 2, z + i.dz * r1, w, g, 0.8, k, k === lampC ? 1 : 0, 0, face);
            };
            e(4, 4.6, 8, H(0x7a4a34));
            e(4, 3.8, 7.2, H(0x3c8884));
            e(15, 3.4, 3.8, H(0x7a4a34));
            e(15.1, 2.5, 3, lampC);
            const [px, pz] = [x - i.dz * 7.4, z + i.dx * 7.4];
            M.lathe(
              px,
              pz,
              [
                [1.0, y - 1],
                [1.0, y + 17],
                [1.5, y + 17],
                [1.5, y + 18],
                [1.1, y + 18],
              ],
              9,
              cop,
              { kind: 5 },
            );
            cog(
              ...P(MILL[0] + 11, MILL[1] + 6).reduce((o, v, k) => (k ? [o[0], f(o[0], v) + 0.15, v] : [v]), []),
              3.4,
              brass,
            );
          }
          // the bench he is always at: a slab on two barrels, a vice, a lamp, something half finished
          {
            const [x, z] = P(...BENCH),
              y = f(x, z),
              B = (u, v) => [x + i.dx * u + i.dz * v, z + i.dz * u - i.dx * v];
            for (const v of [-4, 4]) {
              const [a, b] = B(0, v);
              M.lathe(
                a,
                b,
                [
                  [1.5, y - 0.5],
                  [1.8, y + 1.8],
                  [1.5, y + 4],
                ],
                9,
                H(0x9a6844),
              );
            }
            M.box(x, y + 4, z, 4.4, 0.7, 12, H(0xc08850), 0, 0, face);
            {
              const [a, b] = B(-0.3, -4);
              M.box(a, y + 4.7, b, 1.6, 1.6, 1.4, steel, 5, 0, face);
              M.box(a, y + 6.3, b, 2.6, 0.5, 1.0, mul(steel, 0.8), 5, 0, face);
            }
            {
              const [a, b] = B(0, 0.8);
              cog(a, y + 4.8, b, 1.5, brass, 8);
            }
            {
              const [a, b] = B(-1, 4.6);
              M.lathe(
                a,
                b,
                [
                  [0.8, y + 4.7],
                  [0.25, y + 5],
                  [0.2, y + 8],
                ],
                7,
                cop,
              );
              M.ball(a, y + 8.6, b, 0.95, 0.95, 0.95, lampC, { kind: 1, seg: 8, rows: 5 });
            }
            {
              const [a, b] = B(0.8, -1.8);
              bolt(a, y + 4.9, b, 0.34, steel);
            }
            M.stands.push([x, z, 3.6]);
          }
          // lamps on poles along the way up from the water
          for (let u = 2; u < 44; u += 10)
            for (const q of [-1, 1]) {
              const [x, z] = P(u, q * 7.4),
                y = f(x, z);
              M.lathe(
                x,
                z,
                [
                  [0.42, y - 0.5],
                  [0.3, y + 7],
                ],
                6,
                H(0x5c4a48),
              );
              M.ball(
                x,
                y + 7.7,
                z,
                0.95,
                1.05,
                0.95,
                (q * u) % 20 > 0 ? [lampC[0], lampC[1] * 0.8, lampC[2] * 0.8] : lampC,
                { kind: 1, seg: 8, rows: 5 },
              );
              M.stands.pop();
              M.stands.pop();
            }
          strew(
            8,
            0.62,
            0.78,
            (x, z, y) => {
              K.leafy(M, x, z, 0.7 + r() * 0.35, mix(H(0xe08a48), H(0xf0b45c), r()), { y });
              trunk(x, z, 1.2);
            },
            13,
          );
          strew(
            22,
            0.3,
            0.82,
            (x, z, y) => bolt(x, y - 0.6 - r() * 0.8, z, 0.5 + r() * 0.55, [steel, brass, cop][(r() * 3) | 0]),
            8,
          );
          strew(11, 0.35, 0.8, (x, z, y) => cog(x, y + 0.1, z, 1 + r() * 1.6, [brass, cop, teal][(r() * 3) | 0], 8), 8);
          strew(150, 0.15, 0.8, (x, z, y) => M.tuft(x, z, 1.3 + r() * 1.5, 5, H(0x4c9c78), { y, tip: H(0xa8e4a4) }), 4);
          strew(
            44,
            0.25,
            0.78,
            (x, z, y) => K.flower(M, x, z, [H(0xffc46a), H(0xff9a6a), H(0x9af0e0), H(0xfff4e0)][(r() * 4) | 0], y),
            5,
          );
        } else {
          strew(
            16,
            0.2,
            0.8,
            (x, z, y) => {
              K.crystal(M, x, z, 0.55 + r() * 0.7, [H(0x7adcf0), H(0xb898ff), H(0xff9ae0)][(r() * 3) | 0], {
                y,
                kind: t.stars || t.day === 0.35 ? 1 : 5,
              });
              trunk(x, z, 1.1);
            },
            9,
          );
          strew(
            20,
            0.25,
            0.82,
            (x, z, y) => {
              const s = 0.7 + r() * 1.1,
                c = [H(0x8af0e0), H(0xc8a8ff), H(0xffb0e4)][(r() * 3) | 0];
              M.lathe(
                x,
                z,
                [
                  [0.35 * s, y],
                  [0.28 * s, y + 2.4 * s],
                ],
                7,
                H(0xe8e0f4),
              );
              M.ball(x, y + 2.3 * s, z, 1.7 * s, 1.1 * s, 1.7 * s, k => mul(c, 0.9 + k * 0.4), {
                seg: 10,
                rows: 4,
                half: true,
                kind: t.stars || t.day === 0.35 ? 1 : 0,
              });
            },
            8,
          );
          strew(90, 0.2, 0.82, (x, z, y) => M.tuft(x, z, 1.4 + r() * 1.4, 5, H(0x4c8c90), { y, tip: H(0x9ae8d8) }));
        }
        M.stands.push(...big);
      }
      return {
        env: Object.assign(
          K.env(t, {
            isles: L.map(i => [i.x, i.z, i.r, i.p]),
            wat: t.stars ? H(0x0f3466) : t.day === 0.35 ? H(0x2a5a94) : H(0x1f7fb0),
            wat2: t.stars ? H(0x245a92) : t.day === 0.35 ? H(0x5a86b8) : H(0x4cbccc),
            fog: [170, 620, 0.95, 0],
          }),
        ),
        amb: "none",
      };
    };
  return {
    L,
    LAVA,
    h,
    at,
    out,
    SEA,
    edge: 430,
    MILL,
    BENCH,
    HUB,
    from: (i, [u, v]) => [i.x + i.dx * u + i.dz * v, i.z + i.dz * u - i.dx * v],
  };
})();
