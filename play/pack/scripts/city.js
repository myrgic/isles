// Rince City Online: what the arcade machine on Loose End plays. A game in the game, large, wet and lit up, with levels, loot, a chat that never stops and a queue. In here are the land, the people and the picture (everybody in it is a sprite: sprites.js); how one fights, what one is asked to do and what one finds is mmo.js. The way in and out is away.js's, the critters are bugdata.js's, the models tools/blender/rincecity.py's. Kept in S.city. Author: wingnut.
"use strict";
const CITY = (() => {
  Object.assign(HD_MONS, HD_CITY);
  for (const n in HD_CITY) {
    MON_FACE[n] = HD_CITY[n].face;
    MON_STANCE[n] = HD_CITY[n].stance;
  }
  // the second dragon is the first one in other colours
  const again = (n, to, f) => {
    HD_MONS[to] = Object.assign({}, HD_MONS[n], { pal: HD_MONS[n].pal.map(f) });
    MON_FACE[to] = MON_FACE[n];
    MON_STANCE[to] = MON_STANCE[n];
  };
  const turned =
    (order, by = 1) =>
    c => {
      const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
      return (
        "#" +
        order
          .map(i =>
            Math.min(255, Math.round(v[i] * by))
              .toString(16)
              .padStart(2, "0"),
          )
          .join("")
      );
    };
  again("voltwyrm", "kernel", turned([2, 1, 0], 1.08)); // (what was cyan is amber, what was pink is violet)
  again("glitchrat", "glitchrat2", turned([1, 2, 0]));
  again("sweeper", "sweeper2", turned([0, 2, 1], 0.9));
  again("suit", "suit2", turned([2, 0, 1]));
  again("repohound", "repohound2", turned([0, 1, 1], 0.8));

  const TAU = Math.PI * 2,
    HX = b3.hex,
    { mix, mul, add, sub, norm, len, smooth } = b3,
    NAME = "Rince City",
    PITCH = 54, // from one street to the next
    STREET = 12, // half as wide as one
    SIZE = 300,
    PLAZA = 64,
    // a ring to fight in, at the end of each of the four avenues, and one in a corner
    RINGS = {
      sump: [0, 252],
      row: [252, 0],
      scrap: [-252, 0],
      core: [0, -252],
      null: [-184, -184],
      club: [184, 184],
      mall: [-184, 184],
      feed: [184, -184],
    },
    ZONES = {
      plaza: { name: "Plaza Rince", lv: "Safe", c: [1, 0.3, 0.75] },
      sump: { name: "The Sump", lv: "1–7", c: [0.25, 1, 0.6], b: 0x1c2a2c },
      row: { name: "Corporate Row", lv: "7–14", c: [0.25, 0.85, 1], b: 0x232842 },
      scrap: { name: "The Scrapfields", lv: "13–20", c: [1, 0.55, 0.2], b: 0x30242a },
      core: { name: "The Core", lv: "19–28", c: [1, 0.25, 0.3], b: 0x2a1a30 },
      null: { name: "The Null Sector", lv: "30, raid", c: [0.75, 0.35, 1], b: 0x18141f },
      club: { name: "The Undercroft", lv: "12", c: [0.55, 1, 0.25], b: 0x2a1a38 },
      mall: { name: "Mall Function", lv: "18", c: [1, 0.35, 0.45], b: 0x38202c },
      feed: { name: "The Feed", lv: "24", c: [0.3, 0.6, 1], b: 0x1a2040 },
    },
    // the fast line: from the plaza to where each of the four begins
    PADS = {
      sump: [
        [-22, 46],
        [0, 118],
      ],
      row: [
        [46, 22],
        [118, 0],
      ],
      scrap: [
        [-46, -22],
        [-118, 0],
      ],
      core: [
        [22, -46],
        [0, -118],
      ],
    },
    DOOR = [15, 40],
    FOLK = {
      cyrince: {
        name: "Rince_Prime",
        tall: 17,
        at: [-6, 20],
        to: [-6, 40],
        team: [
          ["voxelpede", 34],
          ["boombeetle", 35],
          ["bassquito", 35],
          ["modemoth", 36],
        ],
        meet: "Oi oi! New one! Mind the rain, it's mostly battery. I made this place. Or it made me, the credits are a bit unclear.",
        say: [
          "Real me's upstairs being nice to a dragon. I'm the one who read the terms and conditions.",
          "Used to be a proper scene down here. Then the DJs got tusks.",
          "Don't trust the suits. There's nobody in them. I've checked. With a bat.",
          "Four on the floor, choom. When the ring goes out, you JUMP.",
          "Servers go down for maintenance every Tuesday. We all just stand there. It's quite peaceful.",
        ],
        play: ["Bugs? In MY code? Alright, let's have it.", "GG. That's going in the patch notes."],
      },
      fixer: {
        name: "Patch",
        tall: 12,
        at: [25, 12],
        to: [10, 10],
        team: [
          ["grubcoin", 29],
          ["trojanthopper", 30],
          ["debugger", 31],
        ],
        meet: "Psst. You want? I have. You don't want? I have that also. No refunds, no receipts, no names.",
        say: [
          "Is crate. Could be anything in crate! Could even be crate.",
          "All my prices are fair. It is the world that is not fair.",
          "This? Fell off a drone. That? Also. The drone? Fell off a bigger drone.",
          "Legendary drop rate is one in fifty. I know because I wrote it. In very small letters.",
        ],
        play: ["We play. If you lose, you did not see the backpack.", "Bah. Take, take. Is good for business."],
      },
    };
  let H = null,
    yaw1 = 0,
    looked = -9,
    A = null,
    T = 0,
    show = null,
    lives = {},
    dots = 0;
  const mine = () => MMO.mine(),
    zoneAt = (x, z) => {
      if (Math.hypot(x, z) < PLAZA + 6) return "plaza";
      for (const k of ["null", "club", "mall", "feed"]) if (Math.hypot(x - RINGS[k][0], z - RINGS[k][1]) < 62) return k;
      return Math.abs(x) > Math.abs(z) ? (x > 0 ? "row" : "scrap") : z > 0 ? "sump" : "core";
    };
  // ---- which squares have a house on them
  const rnd2 = (i, j, k = 0) => {
    const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const house = (i, j) => {
    const x = (i + 0.5) * PITCH,
      z = (j + 0.5) * PITCH,
      d = Math.hypot(x, z);
    if (d < PLAZA + 18 || d > SIZE + 30) return false;
    for (const k in RINGS) if (Math.hypot(x - RINGS[k][0], z - RINGS[k][1]) < 62) return false;
    // (and here and there a yard)
    return rnd2(i, j) > 0.13;
  };
  const high = (i, j) => {
    const x = (i + 0.5) * PITCH,
      z = (j + 0.5) * PITCH,
      id = zoneAt(x, z);
    return (
      (id === "row" ? 44 : id === "scrap" ? 13 : 24) +
      rnd2(i, j, 100) * (id === "row" ? 52 : id === "scrap" ? 16 : 34) +
      Math.hypot(x, z) * 0.04
    );
  };
  // the houses between the camera and me, and between it and what is beside me: they are left out while they are there
  const gone = new Map();
  let was = 0;
  const cut = (eye, me) => {
    const dt = Math.min(0.1, Math.max(0, T - was));
    was = T;
    const now = new Set(),
      a = Math.atan2(eye[0] - me.x, eye[2] - me.z);
    for (const [u, v] of [
      [0, 0],
      [-15, 0],
      [15, 0],
      [-8, 13],
      [8, 13],
      [0, -16],
    ]) {
      const x = me.x + Math.cos(a) * u + Math.sin(a) * v,
        z = me.z - Math.sin(a) * u + Math.cos(a) * v;
      if (!open(x, z)) continue;
      for (let k = 0; k <= 24; k++) {
        const q = k / 24,
          px = x + (eye[0] - x) * q,
          pz = z + (eye[2] - z) * q,
          i = Math.floor(px / PITCH),
          j = Math.floor(pz / PITCH);
        if (house(i, j) && !open(px, pz) && 6 + (eye[1] - 6) * q < high(i, j) + 8) now.add(i + "," + j);
      }
    }
    for (const k of now) if (!gone.has(k)) gone.set(k, 1);
    const L = [];
    for (const [k, v] of gone) {
      const w = Math.max(0, Math.min(1, v + (now.has(k) ? -4 : 4) * dt));
      if (w >= 1 && !now.has(k)) {
        gone.delete(k);
        continue;
      }
      gone.set(k, w);
      const [i, j] = k.split(",");
      L.push([(+i + 0.5) * PITCH, (+j + 0.5) * PITCH, PITCH / 2 - STREET + 4.6, w]);
    }
    return L.sort((p, q) => p[3] - q[3]).slice(0, 10);
  };
  const N = Math.ceil((SIZE + 40) / PITCH);
  const open = (x, z) => {
    if (Math.hypot(x, z) > SIZE) return false;
    const i = Math.floor(x / PITCH),
      j = Math.floor(z / PITCH),
      u = x - i * PITCH,
      v = z - j * PITCH;
    return !(house(i, j) && u > STREET && u < PITCH - STREET && v > STREET && v < PITCH - STREET);
  };

  const NIGHT = {
    sun: [-0.4, 0.78, 0.45],
    sunC: [0.5, 0.48, 0.72],
    sky: [0.62, 0.5, 0.88],
    gnd: [0.44, 0.26, 0.54],
    top: HX(0x07041a),
    mid: HX(0x24104a),
    low: HX(0xa02a78),
    fogC: HX(0x3a1650),
    cloud: HX(0x7a2c78),
    cloud2: HX(0x1e0f3c),
    stars: false,
    far: true,
  };
  B3_ARENAS.TOD.city = NIGHT;
  B3_ARENAS.A.city = (M, t) => {
    const r = b3.rnd(2077),
      solid = [],
      ROAD = HX(0x1e1a30),
      PAVE = HX(0x2e2844),
      box = (x, y, z, w, h, d, c, kind = 0, yaw = 0) => M.box(x, y, z, w, h, d, c, kind, 0, yaw),
      flat = (x0, z0, x1, z1, y, c, kind = 0, num = 0) =>
        M.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, kind, num, [0, 1, 0]);
    B3_ARENAS.K.sky(M, Object.assign({}, t, { sun: [0.5, 0.34, -0.8], stars: false }), { clouds: 12, seed: 9, y: -14 });
    // the rest of it, as far as one can see: towers behind towers
    for (let i = 0; i < 150; i++) {
      const a = r() * TAU,
        d = 325 + r() * 70,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        w = 12 + r() * 16,
        h = 40 + r() * r() * 170,
        c = mix(HX(0x1a1236), t.fogC, 0.3 + r() * 0.3),
        n = [Math.sin(-a - 1.5708), 0, Math.cos(-a - 1.5708)],
        P = (u, y, o = 0) => [x - Math.sin(a) * u - Math.cos(a) * o, y, z + Math.cos(a) * u - Math.sin(a) * o];
      M.quad(P(-w, -30), P(w, -30), P(w, h), P(-w, h), c, 7);
      M.quad(P(w, -30), P(-w, -30), P(-w, h), P(w, h), c, 7);
      for (let k = 0; k < 9; k++) {
        const u = (r() - 0.5) * w * 1.6,
          y = 6 + r() * (h - 12),
          e = mix([ZONES.row, ZONES.sump, ZONES.scrap, ZONES.plaza][k % 4].c, t.fogC, 0.35);
        M.quad(P(u - 1.4, y, 1), P(u + 1.4, y, 1), P(u + 1.4, y + 2.4, 1), P(u - 1.4, y + 2.4, 1), e, 7);
        M.quad(P(u + 1.4, y, 1), P(u - 1.4, y, 1), P(u - 1.4, y + 2.4, 1), P(u + 1.4, y + 2.4, 1), e, 7);
      }
    }
    // ---- the ground: streets, squares, yards. Where a house stands there is none, and so nobody walks there
    for (let i = -N; i < N; i++)
      for (let j = -N; j < N; j++) {
        const x = i * PITCH,
          z = j * PITCH,
          cx = x + PITCH / 2,
          cz = z + PITCH / 2;
        if (Math.hypot(cx, cz) > SIZE + 44) continue;
        const zn = ZONES[zoneAt(cx, cz)],
          c = mix(ROAD, mul(zn.c, 0.2), 0.3),
          tint = q => mul(c, 0.92 + 0.16 * q);
        flat(x - STREET, z - STREET, x + STREET, z + STREET, 0, tint(rnd2(i, j, 1)), 6, 3);
        flat(x + STREET, z - STREET, x + PITCH - STREET, z + STREET, 0, tint(rnd2(i, j, 2)), 6, 3);
        flat(x - STREET, z + STREET, x + STREET, z + PITCH - STREET, 0, tint(rnd2(i, j, 3)), 6, 3);
        if (!house(i, j))
          flat(
            x + STREET,
            z + STREET,
            x + PITCH - STREET,
            z + PITCH - STREET,
            0,
            mix(PAVE, mul(zn.c, 0.25), 0.3),
            6,
            3,
          );
        // lines down the middle, and at the crossings
        const pale = mul(zn.c, 0.55);
        for (let k = 0; k < 4; k++) {
          const u = STREET + 3 + k * 7;
          if (rnd2(i, j, 10 + k) > 0.2) flat(x + u, z - 0.3, x + u + 3.4, z + 0.3, 0.4, pale, 1);
          if (rnd2(i, j, 20 + k) > 0.2) flat(x - 0.3, z + u, x + 0.3, z + u + 3.4, 0.46, pale, 1);
        }
        // and what has been raining all year, with the light of the signs in it
        for (let k = 0; k < 2; k++) {
          const px = x + (rnd2(i, j, 30 + k) - 0.5) * 30 + (k ? 0 : PITCH / 2),
            pz = z + (rnd2(i, j, 40 + k) - 0.5) * (k ? 40 : 10),
            w = 2 + rnd2(i, j, 50 + k) * 4,
            e = [ZONES.plaza.c, zn.c, ZONES.row.c][k + (rnd2(i, j, 60) > 0.5 ? 1 : 0)];
          if (!open(px, pz) || Math.hypot(px, pz) < PLAZA + 2) continue; // (the plaza is paved)
          // (no two that touch are as high as one another)
          const wet = 0.06 + 0.035 * ((i & 1) + 2 * (j & 1) + 4 * k);
          M.lathe(
            px,
            pz,
            [
              [w, wet - 0.05],
              [w, wet],
            ],
            9,
            mix(HX(0x1c1638), mul(e, 0.3), 0.6),
            { kind: 5, squash: 0.6 },
          );
          flat(px - w * 0.2, pz - w * 0.34, px + w * 0.2, pz + w * 0.34, 0.36, mul(e, 0.5), 1);
        }
      }
    // ---- the houses
    const SIGN = [
      ["11101", "10101", "10111"],
      ["01110", "10001", "01110"],
      ["10101", "01010", "10101"],
      ["11111", "00100", "11111"],
      ["10111", "10101", "11101"],
      ["11011", "01110", "00100"],
    ];
    for (let i = -N; i < N; i++)
      for (let j = -N; j < N; j++) {
        if (!house(i, j)) continue;
        const cx = (i + 0.5) * PITCH,
          cz = (j + 0.5) * PITCH,
          id = zoneAt(cx, cz),
          zn = ZONES[id],
          q = k => rnd2(i, j, 100 + k),
          w = PITCH / 2 - STREET,
          tall = high(i, j),
          body = mix(HX(zn.b), HX(0x140f24), q(1) * 0.5),
          neon = [zn.c, ZONES.plaza.c, zn.c, ZONES.row.c, [1, 0.9, 0.3]];
        // (what is under it, seen while it is left out: the plot, not filled in yet. It lies low, so that nobody walks there)
        flat(cx - w, cz - w, cx + w, cz + w, -3.6, HX(0x0c0820));
        for (let k = -3; k < 4; k++) {
          const u = (k * w) / 3.2;
          flat(cx - w, cz + u - 0.12, cx + w, cz + u + 0.12, -3.5, mul(zn.c, 0.35), 1);
          flat(cx + u - 0.12, cz - w, cx + u + 0.12, cz + w, -3.5, mul(zn.c, 0.35), 1);
        }
        for (const e of [-1, 1]) {
          flat(cx - w, cz + e * w - 0.25, cx + w, cz + e * w + 0.25, 0.52, mul(zn.c, 0.9), 1);
          flat(cx + e * w - 0.25, cz - w, cx + e * w + 0.25, cz + w, 0.52, mul(zn.c, 0.9), 1);
        }
        // (a step back half way up, for the tall ones)
        const steps =
          tall > 46
            ? [
                [w, 0, tall * 0.55],
                [w * 0.74, tall * 0.55, tall],
              ]
            : [[w, 0, tall]];
        steps.forEach(([s, y0, y1], n) => {
          box(cx, y0, cz, s * 2, y1 - y0, s * 2, body);
          box(cx, y1 - 0.2, cz, s * 2 + 0.8, 0.9, s * 2 + 0.8, mul(body, 1.5));
          for (let f = 0; f < 4; f++) {
            const a = (f * TAU) / 4,
              cs = Math.cos(a),
              sn = Math.sin(a),
              P = (u, y, o = 0.06) => [cx + cs * u + sn * (s + o), y, cz - sn * u + cs * (s + o)],
              pane = (u0, u1, v0, v1, c, k = 1, o) =>
                M.quad(P(u0, v0, o), P(u1, v0, o), P(u1, v1, o), P(u0, v1, o), c, k, 0, [sn, 0, cs]);
            const rows = Math.floor((y1 - y0 - 7) / 5);
            for (let v = 0; v < rows; v++)
              for (let u = 0; u < 4; u++) {
                const e = rnd2(i * 7 + f, j * 5 + v, u + n * 9);
                if (e < 0.42) continue;
                const x0 = -s + 2.2 + (u * (s * 2 - 3)) / 4,
                  c =
                    e > 0.93
                      ? mul(neon[Math.floor(e * 1000) % 5], 0.9)
                      : e > 0.72
                        ? mul([1, 0.78, 0.42], 0.62)
                        : mix(body, [0.4, 0.44, 0.8], 0.24);
                pane(x0, x0 + s * 0.3, y0 + 7.4 + v * 5, y0 + 9.8 + v * 5, c, e > 0.72 ? 1 : 5);
              }
            if (n) continue;
            // the street: a shutter or a shop, and a line of light over it
            const o = rnd2(i, j, 200 + f);
            pane(-s + 1, s - 1, 5.6, 6.0, mul(neon[Math.floor(o * 50) % 5], 0.95), 1, 0.3);
            if (o > 0.45) {
              const c = neon[Math.floor(o * 90) % 5];
              pane(-4.5, 4.5, 0.6, 4.8, mix(body, mul(c, 0.7), 0.55), 1, 0.12);
              pane(-1.1, 1.1, 0.0, 4.4, HX(0x0c0818), 0, 0.2);
              box(...P(0, 5.1, 1.5), 10, 0.5, 3, mul(c, 0.5), 0, a);
            } else
              for (let k = 0; k < 5; k++)
                pane(-5 + k * 0.1, 5 - k * 0.1, 0.5 + k * 0.9, 1.1 + k * 0.9, mul(body, k % 2 ? 1.6 : 1.3), 0, 0.12);
            // a sign that hangs out over the street, and one as large as the wall
            if (rnd2(i, j, 210 + f) > 0.5) {
              const c = neon[Math.floor(o * 70) % 5],
                g = SIGN[Math.floor(o * 60) % 6],
                y = 9 + rnd2(i, j, 220 + f) * Math.max(1, Math.min(18, y1 - 26)),
                u0 = s * (o > 0.7 ? 0.62 : -0.62);
              const m = P(u0, y, 1.9);
              box(m[0], y, m[2], 0.7, 13, 3.6, HX(0x0e0a1c), 0, a);
              for (let L = 0; L < 3; L++)
                g.forEach((row, v) =>
                  [...row].forEach((ch, h) => {
                    if (ch !== "1") return;
                    const p = P(u0 + 0.44, y + 11.6 - L * 4 - v * 1.05, 0.45 + h * 0.62),
                      p2 = P(u0 - 0.44, y + 11.6 - L * 4 - v * 1.05, 0.45 + h * 0.62);
                    box(p[0], p[1], p[2], 0.14, 0.8, 0.5, c, 1, a);
                    box(p2[0], p2[1], p2[2], 0.14, 0.8, 0.5, c, 1, a);
                  }),
                );
            } else if (y1 > 30 && rnd2(i, j, 230 + f) > 0.55) {
              const c = neon[Math.floor(o * 40) % 5],
                y = 15 + o * (y1 - 30);
              pane(-s + 2, s - 2, y, y + 11, HX(0x120c26), 0, 0.3);
              pane(-s + 2.5, s - 2.5, y + 0.6, y + 10.4, mul(c, 0.36), 1, 0.36);
              const g = SIGN[Math.floor(o * 33) % 6];
              g.forEach((row, v) =>
                [...row].forEach(
                  (ch, h) =>
                    ch === "1" &&
                    pane(-6.6 + h * 2.7, -4.4 + h * 2.7, y + 7.2 - v * 2.8, y + 9.4 - v * 2.8, c, 1, 0.46),
                ),
              );
            }
          }
        });
        // on the roof
        const top = steps[steps.length - 1];
        if (q(4) > 0.5)
          M.lathe(
            cx + 3,
            cz - 2,
            [
              [3, tall],
              [3, tall + 5],
              [0.4, tall + 7],
            ],
            9,
            mul(body, 1.4),
          );
        box(cx - 4, tall, cz + 3, 0.5, 10 + q(5) * 12, 0.5, mul(body, 1.7));
        box(cx - 4, tall + 10 + q(5) * 12, cz + 3, 1, 1, 1, [1.4, 0.2, 0.2], 1);
        if (q(6) > 0.6) box(cx + top[0] * 0.4, tall, cz + top[0] * 0.4, 5, 2.4, 4, mul(body, 1.3));
        // pipes and wires over the street
        if (q(7) > 0.55 && house(i + 1, j))
          for (let k = 0; k < 3; k++) {
            const y = 13 + k * 1.3 + q(8) * 7;
            if (y > tall - 2) continue;
            for (let n = 0; n < 6; n++) {
              const sag = u => y - 7 * Math.sin((u / 6) * Math.PI) * 0.35;
              const x0 = cx + w + (n / 6) * STREET * 2,
                x1 = cx + w + ((n + 1) / 6) * STREET * 2,
                z0 = cz - 5 + k * 5;
              M.quad(
                [x0, sag(n), z0],
                [x1, sag(n + 1), z0],
                [x1, sag(n + 1) + 0.3, z0],
                [x0, sag(n) + 0.3, z0],
                HX(0x0c0818),
                0,
              );
              M.quad(
                [x1, sag(n + 1), z0],
                [x0, sag(n), z0],
                [x0, sag(n) + 0.3, z0],
                [x1, sag(n + 1) + 0.3, z0],
                HX(0x0c0818),
                0,
              );
            }
          }
      }
    // ---- the plaza
    for (let i = 0; i < 48; i++) {
      const p = (d, a) => [Math.cos((a / 48) * TAU) * d, 0.1, Math.sin((a / 48) * TAU) * d];
      M.quad(
        p(21, i + 1),
        p(PLAZA - 6, i + 1),
        p(PLAZA - 6, i),
        p(21, i),
        mix(HX(0x3a3054), HX(0x4c3e6c), i % 2 ? 0.2 : 0.8),
        0,
        0,
        [0, 1, 0],
      );
      for (const [d, w, c] of [
        [20.4, 0.5, ZONES.plaza.c],
        [40, 0.3, ZONES.row.c],
        [PLAZA - 6, 0.6, ZONES.plaza.c],
      ])
        if (i % 6 || d < 30)
          M.quad(
            [...p(d, i + 0.9)].map((v, k) => (k === 1 ? 0.16 : v)),
            [...p(d + w, i + 0.9)].map((v, k) => (k === 1 ? 0.16 : v)),
            [...p(d + w, i)].map((v, k) => (k === 1 ? 0.16 : v)),
            [...p(d, i)].map((v, k) => (k === 1 ? 0.16 : v)),
            c,
            1,
            0,
            [0, 1, 0],
          );
    }
    M.lathe(
      0,
      0,
      [
        [9, 0],
        [9, 1.6],
        [7.6, 1.9],
        [7.2, 1.2],
      ],
      14,
      HX(0x3a3058),
      { flat: true },
    );
    M.lathe(
      0,
      0,
      [
        [7.2, 1.0],
        [7.2, 1.3],
      ],
      14,
      mul(ZONES.row.c, 0.9),
      { kind: 1 },
    );
    solid.push([0, 0, 9]);
    // stalls, with a roof of coloured light and something steaming
    for (const [x, z, a, c] of [
      [31, 15, -2.2, ZONES.scrap.c],
      [-32, 16, 2.1, ZONES.sump.c],
      [-30, -24, 0.9, ZONES.row.c],
      [36, -20, -0.9, ZONES.plaza.c],
    ]) {
      box(x, 0, z, 11, 3.4, 4, HX(0x3c3050), 0, a);
      box(x, 3.4, z, 11.6, 0.5, 4.8, mul(c, 0.7), 1, a);
      for (const u of [-5, 5]) box(x + Math.cos(a) * u, 0, z - Math.sin(a) * u, 0.5, 9, 0.5, HX(0x5a4c7c));
      box(x, 9, z, 13, 0.7, 7, mul(c, 0.42), 0, a);
      box(x, 8.4, z, 13.2, 0.4, 7.2, c, 1, a);
      for (const u of [-4, 0, 4]) solid.push([x + Math.cos(a) * u, z - Math.sin(a) * u, 2.9]);
    }
    // the pads of the fast line
    for (const k in PADS)
      for (const [x, z] of PADS[k]) {
        M.lathe(
          x,
          z,
          [
            [4.6, 0],
            [4.6, 0.4],
            [3.8, 0.6],
          ],
          8,
          HX(0x4a3e70),
          { flat: true },
        );
        M.lathe(
          x,
          z,
          [
            [3.6, 0.58],
            [3.6, 0.7],
          ],
          8,
          mul(ZONES[k].c, 1),
          { kind: 1 },
        );
      }
    // ---- where the big ones are: a floor of light, stacks of loudspeakers, a crowd barrier
    for (const k in RINGS) {
      const [x, z] = RINGS[k],
        c = ZONES[k].c;
      for (let u = -5; u < 5; u++)
        for (let v = -5; v < 5; v++) {
          if (Math.hypot(u + 0.5, v + 0.5) > 5.1) continue;
          const e = rnd2(u, v, k.length + 3);
          flat(
            x + u * 6 + 0.25,
            z + v * 6 + 0.25,
            x + u * 6 + 5.75,
            z + v * 6 + 5.75,
            0.34, // (over whatever puddle is there)
            mix(HX(0x1a142c), mul((u + v) % 2 ? c : ZONES.plaza.c, 0.5), 0.2 + e * 0.35),
            1,
          );
        }
      const out = Math.atan2(x, z);
      if (k === "scrap" || k === "null" || k === "mall") {
        // (a nest: heaps of what was once cars)
        for (let i = 0; i < 26; i++) {
          const a = r() * TAU,
            d = 37 + r() * 11,
            px = x + Math.cos(a) * d,
            pz = z + Math.sin(a) * d;
          if (Math.abs(off(Math.atan2(px - x, pz - z), out + Math.PI)) < 0.6) continue;
          for (let j = 0, n = 1 + ((r() * 4) | 0); j < n; j++)
            box(
              px + (r() - 0.5) * 2,
              j * 2.6 - (i % 6) * 0.04, // (no two tops in one place)
              pz + (r() - 0.5) * 2,
              7,
              2.6,
              4,
              mix(HX(0x4a3a4c), mul(c, 0.5), r() * 0.6),
              0,
              r() * 3,
            );
          solid.push([px, pz, 3.8]);
        }
        continue;
      }
      for (let i = -3; i < 4; i++) {
        const a = out + i * 0.24,
          px = x + Math.sin(a) * 40,
          pz = z + Math.cos(a) * 40;
        for (let j = 0; j < 4 - (Math.abs(i) % 2); j++) {
          box(px, j * 6.2, pz, 8, 6, 6, HX(0x120e20), 0, a);
          for (const u of [-1.9, 1.9]) {
            const qx = px - Math.sin(a) * 3.1 + Math.cos(a) * u,
              qz = pz - Math.cos(a) * 3.1 - Math.sin(a) * u;
            for (let n = 0; n < 10; n++) {
              const p = (R, w) => [
                qx + Math.cos(a) * Math.cos(w) * R,
                j * 6.2 + 3 + Math.sin(w) * R,
                qz - Math.sin(a) * Math.cos(w) * R,
              ];
              M.quad(
                p(1.7, (n / 10) * TAU),
                p(1.3, (n / 10) * TAU),
                p(1.3, ((n + 1) / 10) * TAU),
                p(1.7, ((n + 1) / 10) * TAU),
                (i + j) % 2 ? c : ZONES.plaza.c,
                1,
              );
            }
          }
        }
        solid.push([px, pz, 4.6]);
      }
    }
    // lamps, and what stands about on pavements
    for (let i = -N; i <= N; i++)
      for (let j = -N; j <= N; j++) {
        const x = i * PITCH + STREET - 1.2,
          z = j * PITCH + STREET - 1.2;
        if (
          Math.hypot(x, z) > SIZE - 6 ||
          Math.hypot(x, z) < PLAZA ||
          Object.values(RINGS).some(p => Math.hypot(p[0] - x, p[1] - z) < 50)
        )
          continue;
        const c = ZONES[zoneAt(x, z)].c;
        box(x, 0, z, 0.6, 12, 0.6, HX(0x3a3254));
        box(x - 1.6, 11.6, z, 4, 0.5, 0.8, HX(0x3a3254));
        box(x - 2.6, 11.1, z, 2, 0.5, 1.2, mix(c, [1, 1, 1], 0.4), 1);
        solid.push([x, z, 0.9]);
        const e = rnd2(i, j, 300);
        if (e > 0.6) {
          box(x - 13.4, 0, z, 2.6, 3.2, 2, HX(0x4c3e6c), 0, e * 9);
          box(x - 13.4, 3.2, z, 2.9, 0.4, 2.3, HX(0x2a2244), 0, e * 9);
          solid.push([x - 13.4, z, 1.5]);
        } else if (e > 0.42) {
          // a machine that sells something hot in a tin
          box(x, 0, z - 13.6, 3, 6.4, 2.6, HX(0x2a2248));
          box(x - 1.6, 1.6, z - 13.6, 0.2, 4, 2, mul(c, 0.8), 1);
          solid.push([x, z - 13.6, 1.9]);
        }
      }
    M.stands = solid;
    return {
      env: {
        day: 0.4,
        sun: norm(t.sun),
        sunC: t.sunC,
        sky: t.sky,
        gnd: t.gnd,
        fogC: t.fogC,
        fog: [110, 430, 0.92, 0],
        wind: 0,
      },
      amb: "none",
    };
  };
  const off = (a, b) => ((((a - b + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

  // ---- a moment
  const near = (x, z, r) => Math.hypot(A.st.me.x - x, A.st.me.z - z) < r;
  const go = k => {
    const m = A.st.me,
      home = near(...PADS[k][0], 7),
      to = PADS[k][home ? 1 : 0];
    H.behind(() => {
      if (AWAY.here !== CITY) return;
      [m.x, m.z] = [to[0], to[1] + 5];
      m.y = 0;
      A.st.vis = 0;
    });
  };
  const talk = b => {
    if (AWAY.talk(b))
      AWAY.tell(b, b.name === "cyrince" ? MMO.word() || H.fresh(FOLK.cyrince.say) : H.fresh(FOLK[b.name].say));
  };
  const play = b => AWAY.play(b);
  const offer = () => {
    if (show && show.how === "first") return {};
    const f = MMO.offer();
    if (f && f.act) return f;
    const o = f || {},
      b = AWAY.who();
    if (b && FOLK[b.name]) {
      const quest = b.name === "cyrince" && MMO.quest(b),
        n = b.name === "fixer" && MMO.crate(b);
      o.act = quest || Object.assign(["Talk to " + FOLK[b.name].name, () => talk(b)], { on: b });
      if ((mine().met || {})[b.name]) {
        o.fish = ["Bug battle, level " + AWAY.level(b.name), () => play(b)];
        if (n) o.deck = MMO.sells() || n;
        else if (quest) o.deck = Object.assign(["Talk to " + FOLK[b.name].name, () => talk(b)], { on: b });
      }
      return o;
    }
    if (near(...DOOR, 8)) o.act = ["Log out", () => AWAY.up()];
    else if (BUGS.offer()) o.act = BUGS.offer();
    else
      for (const k in PADS)
        for (const i of [0, 1])
          if (near(...PADS[k][i], 6))
            o.act = [i ? "Fast line to the plaza" : "Fast line to " + ZONES[k].name, () => go(k)];
    return o;
  };
  const tick = (dt, moved) => {
    T += dt;
    if (BUGS.on) return RAID.rest(dt);
    if (show) {
      show.t += dt;
      if (show.t > show.of || (moved && show.how === "again" && show.t > 0.8)) {
        const f = show.then;
        show = null;
        if (f) f();
      }
    }
    AWAY.film(show && show.how === "first");
    A.st.haste = MMO.rides ? 1.75 : 1;
    // (it is looked at a little from above, as such games are)
    const st = A.st,
      m1 = st.me;
    if (Math.abs(st.yaw - yaw1) > 0.0001) looked = T; // (somebody turned it, not I)
    if (st.pitch < 0.52) st.pitch += (0.52 - st.pitch) * Math.min(1, dt * 3);
    if (st.pitch > 1.1) st.pitch += (1.1 - st.pitch) * Math.min(1, dt * 3);
    // (when one of the big ones is awake it is looked at from further off, and from behind me, unless I look about myself)
    const f = MMO.state.mobs.find(MMO.wakes);
    const far = f ? (f.D.raid ? 2.05 : 1.75) : 0;
    if (st.zoom < far) st.zoom += (far - st.zoom) * Math.min(1, dt * 1.5);
    if (f && T - looked > 2.5) {
      const dx = m1.x - f.b.x,
        dz = m1.z - f.b.z;
      if (Math.hypot(dx, dz) > 9) st.yaw += off(Math.atan2(dx, dz), st.yaw) * Math.min(1, dt * 0.9);
    }
    yaw1 = st.yaw;
    MMO.tick(dt, moved);
  };
  const eye = () => {
    if (!show) return null;
    const c = A.camera(),
      q = show.t / show.of,
      k = 1 - smooth(0.8, 1, q);
    if (show.how !== "first") return null;
    const u = smooth(0, 0.82, q),
      a = 1.1 - u * 1.1,
      e = [Math.sin(a) * (190 - 110 * u), 120 - 88 * u, Math.cos(a) * (190 - 110 * u)],
      to = [0, 26 - 16 * u, 0];
    return { eye: mix(c.eye, e, k), to: mix(c.to, to, k), fov: c.fov + (0.9 - c.fov) * k, focus: len(sub(to, e)) };
  };

  // ---- the machine, on Loose End
  const SPOT = [24, 6].map(v => v * PLAN.K),
    machineAt = () => {
      const i = H.isles.L.find(i => i.id === "loose"),
        [x, z] = H.isles.from(i, SPOT);
      return [x, H.isles.h(x, z), z, Math.atan2(i.dx, i.dz)];
    };
  const door = (s, out, t) => {
    T = t;
    const [x, y, z, yaw] = machineAt();
    if (Math.hypot(x - A.st.me.x, z - A.st.me.z) > 260) return;
    s.mons.push(H.thing("cabinet", "cabinet", A.b3.trs([x, y, z], yaw, [0.5, 0.5, 0.5])));
    const f = [Math.sin(yaw), Math.cos(yaw)];
    out.lamp(
      [x + f[0] * 5, y + 9, z + f[1] * 5],
      18,
      [1.0, 0.35, 0.9],
      0.7 + 0.2 * Math.sin(T * 7) * Math.sin(T * 2.3),
    );
    for (let i = 0; i < 7; i++) {
      const u = (T * 0.35 + i / 7) % 1;
      out.dot(
        [x + Math.sin(i * 2.4) * 2.4, y + 14 + u * 7, z + Math.cos(i * 2.4) * 1.4],
        0.5,
        [ZONES.plaza.c, ZONES.row.c, [1, 0.9, 0.3]][i % 3],
        1 - u,
        { s: 15, add: 0.5 },
      );
    }
  };

  // ---- the picture. Everybody is a sprite
  const lamps0 = [];
  const scene = (s, out) => {
    const V = A.b3,
      m = A.st.me,
      cam = s.cam,
      way = Math.atan2(cam.eye[0] - cam.to[0], cam.eye[2] - cam.to[2]),
      f = [Math.sin(way), Math.cos(way)],
      L = [],
      seen = (x, z, r = 175) => {
        const dx = x - cam.eye[0],
          dz = z - cam.eye[2];
        return Math.hypot(x - m.x, z - m.z) < r && dx * -f[0] + dz * -f[1] > -12;
      };
    SPRITES.fresh(5);
    const put = (b, o = {}) => {
      if (!seen(b.x, b.z)) return;
      const q = SPRITES.of(b, way, Object.assign({ step: T * 7 + b.id * 3 }, o));
      if (!q) return;
      const y = (b.y || 0) + (b.up || 0) + (o.up || 0);
      L.push({ p: [b.x + (o.dx || 0), y, b.z + (o.dz || 0)], img: q, k: q.k, flash: o.flash, see: b === m || o.see });
      // (its shadow is a round spot, as it always was)
      out.dot([b.x + (o.dx || 0), 0.5, b.z + (o.dz || 0)], Math.min(9, b.size * 0.3), [0.02, 0.01, 0.06], 0.5, {
        lie: 1,
        s: 0,
      });
    };
    put(m, Object.assign(MMO.mine1(), MMO.rides ? { up: 2.6 + Math.sin(T * 5) * 0.3 } : {}));
    if (MMO.rides) put(MMO.board(), { up: 0.7 + Math.sin(T * 5) * 0.3 });
    for (const b of A.st.herd) put(b);
    for (const b of BUGS.beings()) put(b);
    for (const p of RAID.mates()) put(p.b, MMO.mate1(p));
    MMO.scene(out, put, seen, way);
    s.mons = [];
    s.sprites = L;
    s.gone = show && show.how === "first" ? [] : cut(cam.eye, m);
    // he who made it, thrice as large as life over the fountain, made of light
    const h = H.thing(
      "holo",
      "cyrince",
      V.trs([0, 5 + Math.sin(T * 0.8) * 0.6, 0], T * 0.4, [1.05, 1.05, 1.05]),
      lives,
      undefined,
      [T * 5, 0.25],
    );
    h.ghost = 0.62;
    h.tint = [0.35, 1.25, 1.5, 0.85];
    h.off = Math.hypot(m.x, m.z) > 190;
    if (!h.off) s.mons.push(h);
    for (let i = 0; i < 3; i++)
      out.solid(
        "ring",
        V.trs([0, 6 + ((T * 7 + i * 14) % 42), 0], T, [8, 0.5, 8]),
        [0.3, 1, 1, 0.5],
        [1, 1, 1, 0.5],
        [1, 0, 1, 0.7],
      );
    out.lamp([0, 16, 0], 48, [0.35, 0.9, 1.1], 0.8);
    // the machine again, from inside: the way out
    s.mons.push(H.thing("exit", "cabinet", V.trs([DOOR[0], 0, DOOR[1]], 0, [0.5, 0.5, 0.5])));
    for (const k in PADS)
      for (const [x, z] of PADS[k]) {
        if (!seen(x, z)) continue;
        out.line([x, 0.6, z], [x, 22, z], 3.2, ZONES[k].c, 0.22, 1);
        for (let i = 0; i < 2; i++)
          out.solid(
            "ring",
            V.trs([x, 1 + ((T * 6 + i * 5) % 10), z], T, [3.4, 0.4, 3.4]),
            [...ZONES[k].c, 0.7],
            [1, 1, 1, 0.7],
            [1, 0, 1, 0.6],
          );
      }
    // light of the signs, where one stands
    const zn = ZONES[zoneAt(m.x, m.z)];
    out.lamp([m.x + 9, 9, m.z - 9], 26, zn.c, 0.5);
    out.lamp([m.x - 11, 10, m.z + 5], 24, ZONES.plaza.c, 0.4);
    for (const k in RINGS)
      if (seen(...RINGS[k], 150)) {
        const [x, z] = RINGS[k],
          b = MMO.beat % 1;
        out.lamp([x, 14, z], 46, k === "null" ? ZONES.null.c : ZONES[k].c, 0.6 + 0.7 * (1 - b) ** 2);
        for (let i = 0; i < 4; i++) {
          const a = T * 0.5 + i * 1.57;
          out.line(
            [x + Math.cos(i * 1.57 + 0.7) * 38, 30, z + Math.sin(i * 1.57 + 0.7) * 38],
            [x + Math.cos(a) * 16, 0, z + Math.sin(a) * 16],
            2.4,
            i % 2 ? ZONES.plaza.c : ZONES[k].c,
            0.22,
            1,
          );
        }
      }
    // cars that fly, for that was promised
    for (let i = 0; i < 26; i++) {
      const lane = (i % 7) - 3,
        way = i % 2 ? 1 : -1,
        u = ((((T * (22 + (i % 5) * 7) * way + i * 97) % 640) + 640) % 640) - 320,
        y = 54 + (i % 4) * 11,
        x = i % 3 ? u : lane * PITCH * 1.5,
        z = i % 3 ? lane * PITCH * 1.5 : u,
        d = i % 3 ? [way, 0] : [0, way];
      if (Math.hypot(x - m.x, z - m.z) > 260) continue;
      out.line([x - d[0] * 7, y, z - d[1] * 7], [x, y, z], 0.9, [1, 0.25, 0.3], 0.8, 0.8);
      out.line([x, y, z], [x + d[0] * 5, y, z + d[1] * 5], 0.9, [1, 0.95, 0.8], 0.9, 0.8);
    }
    // and it rains
    for (let i = 0; i < 110; i++) {
      const t = T * 1.9 + i * 0.618,
        u = t % 1,
        n = Math.floor(t),
        x = WEATHER.field(WEATHER.hash(i * 3.1 + n * 7.7), m.x, 50),
        z = WEATHER.field(WEATHER.hash(i * 5.3 + n * 3.3), m.z, 50),
        y = 40 * (1 - u);
      out.line([x, y, z], [x + 0.5, y + 3.2, z], 0.07, [0.7, 0.75, 1], 0.45, 0.4);
      if (i % 3 === 0 && open(x, z))
        out.dot([x + 3, 0.2, z + 3], 0.2 + u * 0.9, [0.7, 0.8, 1], 0.5 * (1 - u), { s: 6, lie: 1 });
    }
  };

  return AWAY.add({
    id: "city",
    NAME,
    FOLK,
    ZONES,
    RINGS,
    PADS,
    PLAZA,
    SIZE,
    PITCH,
    mine,
    spot: [0, 41],
    face: Math.PI,
    view: [0, 0.6, 1.3],
    wide: 206,
    edge: SIZE,
    start: q => {
      H = q;
      A = q.api;
      SPRITES.start(q.api);
      MMO.start(q);
    },
    begin: first => {
      // (as many dots high as such a machine had, or fewer if that was wished for)
      const e = document.getElementById("dots");
      dots = e.value;
      e.value = Math.min(+dots, 396);
      lives = {};
      show = {
        t: 0,
        how: first ? "first" : "again",
        of: first ? 8.5 : 1.2,
        then: () =>
          first &&
          H.toast(
            "Rince_Prime by the fountain has something for you to do: there's a sign over him.",
            "Welcome to " + NAME,
          ),
      };
      MMO.begin(first);
      if (first) {
        H.log("Put a shell in the old machine on Loose End, and was in it.");
        H.wish(NAME);
      }
    },
    end: () => {
      show = null;
      A.st.haste = 1;
      document.getElementById("dots").value = H.S.dots || dots;
      MMO.end();
    },
    get showing() {
      return !!show && show.how === "first";
    },
    sub: () => {
      const z = ZONES[zoneAt(A.st.me.x, A.st.me.z)];
      return z.name + (z.lv === "Safe" ? "" : ", level " + z.lv);
    },
    zoneAt,
    open,
    dry: (x, z) =>
      open(x, z) &&
      Math.hypot(x, z) > PLAZA - 20 &&
      !Object.values(RINGS).some(p => Math.hypot(p[0] - x, p[1] - z) < 44),
    at: () => {
      const [x, , z] = machineAt();
      // (or by the door that Echo has opened: storm.js)
      if (STORM.through()) return "Through Echo's door";
      return Math.hypot(x - A.st.me.x, z - A.st.me.z) < 9 && H.g.isle && H.g.isle.id === "loose" && "Insert a shell";
    },
    tags: () => MMO.tags(),
    luck: () => 1,
    offer,
    tick,
    scene,
    door,
    eye,
  });
})();
