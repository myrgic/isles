// Swimming, and what lies on the sea floor. Whoever wades on where the beach falls away swims; down there are weed, coral, fish and a few chests, each with shells in it and mostly something to keep. Nobody runs out of breath: nothing on the isles hurries anybody.
// Where the shore is and how deep it gets is asked of land.js (h, out, r), so islands of any size have their sea floor. isles.js calls start, drive, tick, eye, scene and offer; together.js sends where I swim as `w` (place, seen, show). What there is to find is `sunk` in words.js. Kept in S.sunk: {tide, got: the chests opened, have: how often each thing was found}. Author: Cog.
"use strict";
const SWIM = (() => {
  const TAU = Math.PI * 2,
    TIDE = 3 * 3600e3, // (as with the shells: another tide, other chests)
    TILE = 48,
    CELL = 4,
    FAR = 3, // how many tiles there are to each side
    GONE = 170, // how far the bottom falls away out at sea
    LOWEST = 54, // how deep anybody gets, where there is no bottom to stop him
    DEEP = 27, // how much deeper it gets beyond where the islands' own ground ends
    REACH = 13; // how near one has to be to a chest
  let H = null,
    A = null,
    I = null,
    T = 0,
    shoal = -99, // (when it was last said that it is too shallow)
    on = null, // {x, y, z: the middle of the body, yaw, v, vy, lay: 0 upright to 1 flat, tip, roll, top: at the surface, fall, from: where I was last dry}
    lift = 0,
    dip = 0, // how much of the camera is the one under water
    under = false,
    tide = -1,
    sites = [],
    open = null, // the chest that is being opened: {id, t, what, n}
    told = -99,
    foamT = 0,
    airT = 1,
    chest = null;
  const tiles = new Map(),
    loot = new Map(),
    ajar = new Map(),
    bits = [];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => b3.smooth(a, b, v),
    ease = (dt, r) => 1 - Math.exp(-dt * r),
    hash = (...n) => {
      const x = Math.sin(n.reduce((s, v, i) => s + v * [12.9898, 78.233, 37.719, 4.581][i], 0)) * 43758.5453;
      return x - Math.floor(x);
    };
  // ---- how deep it is. Near an island it is the island's own ground, and from where that ends it goes on down
  const off = (x, z) => {
    let d = 1e9;
    for (const i of I.L)
      if (Math.hypot(x - i.x, z - i.z) - i.r * 1.4 < Math.min(d, 330)) d = Math.min(d, (I.out(i, x, z) - 1.34) * i.r);
    return d;
  };
  const bed = (x, z) => {
    const h = I.h(x, z);
    if (h > -10.9) return h;
    const o = off(x, z),
      k = sm(26, 96, o); // (from where the island's own ground has ended: begun before it, that hung over the slope as a shelf)
    return (
      // (and past the shelf it falls away: out at sea there is no bottom that anybody has seen)
      h -
      DEEP * k -
      GONE * sm(150, 250, o) +
      k * (2.6 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.052) + 1.1 * Math.sin(x * 0.13 + z * 0.09))
    );
  };
  // ---- a piece of the sea floor, with what grows there
  const lay = (a, b) => {
    const M = new B3Mesh(),
      hx = b3.hex,
      { mix, mul } = b3,
      n = TILE / CELL,
      x0 = a * TILE,
      z0 = b * TILE,
      r = (M.seed = b3.rnd((a + 500) * 7919 + (b + 500) * 104729)),
      Y = [];
    for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) Y.push(bed(x0 + i * CELL, z0 + j * CELL));
    const y = (i, j) => Y[i + 1 + (j + 1) * (n + 3)],
      // (under the islands' own ground, which is drawn finer)
      P = (i, j) => [x0 + i * CELL, y(i, j) - (y(i, j) > -11 ? 0.4 : 0), z0 + j * CELL],
      N = (i, j) => b3.norm([y(i - 1, j) - y(i + 1, j), 2 * CELL, y(i, j - 1) - y(i, j + 1)]),
      C = (i, j) => {
        const k = 0.5 + 0.5 * Math.sin((x0 + i * CELL) * 0.031 + 2) * Math.cos((z0 + j * CELL) * 0.037);
        return mix(
          mix(hx(0xe8dcb0), hx(0x9cb8a4), k),
          hx(0x7894a8),
          sm(-14, -38, y(i, j)) * 0.7 + sm(-48, -110, y(i, j)) * 0.28,
        );
      };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const q = [
          [i, j + 1],
          [i + 1, j + 1],
          [i + 1, j],
          [i, j],
        ];
        if (q.every(k => y(...k) > I.SEA) || q.every(k => y(...k) < -150)) continue;
        M.quad(
          ...q.map(k => P(...k)),
          q.map(k => C(...k)),
          6,
          1,
          q.map(k => N(...k)),
        );
      }
    // weed that reaches for the light: ribbons, each a little out of line with the next
    const weed = (x, z, g) => {
      const top = Math.min(I.SEA - 2.5, g + 7 + r() * 20),
        c = mix(hx(0x2f7a4a), hx(0x9aa83c), r());
      for (let k = 0; k < 4 + r() * 4; k++) {
        const u = x + (r() - 0.5) * 5,
          v = z + (r() - 0.5) * 5,
          t = r() * 3.14,
          tall = Math.max(3, (top - g) * (0.55 + r() * 0.45)),
          m = Math.max(3, Math.round(tall / 3)),
          w = 0.5 + r() * 0.45,
          at = (q, s) => {
            const e = w * (1 - q * 0.65) * s,
              l = Math.sin(q * 5 + k) * 0.8 * q;
            return [u + Math.cos(t) * e + l, g - 0.3 + q * tall, v + Math.sin(t) * e + l * 0.6];
          };
        for (let e = 0; e < m; e++) {
          const p = e / m,
            q = (e + 1) / m,
            c0 = mul(c, 0.55 + 0.6 * p),
            c1 = mul(c, 0.55 + 0.6 * q),
            // (how much it sways grows with how far up it is)
            s0 = 0.36 + p * 1.5,
            s1 = 0.36 + q * 1.5;
          M.quad(at(p, -1), at(p, 1), at(q, 1), at(q, -1), [c0, c0, c1, c1], 2, [s0, s0, s1, s1], [0, 0.6, 0.8]);
        }
      }
    };
    const HUES = [0xff7a6c, 0xff9ac0, 0xffb04c, 0xb48cf0, 0xf4e07a, 0x6cd8d0].map(hx);
    const coral = (x, z, g) => {
      const c = HUES[(r() * HUES.length) | 0],
        s = 0.8 + r() * 1.1,
        kind = r();
      if (kind < 0.42)
        // fingers
        for (let k = 0; k < 6; k++) {
          const w = k * 1.05 + r(),
            d = s * (0.4 + r() * 1.1),
            u = x + Math.cos(w) * d,
            v = z + Math.sin(w) * d,
            t = s * (2.2 + r() * 2.8),
            l = [Math.cos(w) * 0.32, Math.sin(w) * 0.32];
          M.lathe(
            u,
            v,
            [
              [0.55 * s, g - 0.4],
              [0.42 * s, g + t * 0.6],
              [0.5 * s, g + t * 0.92],
              [0.12, g + t],
            ],
            7,
            q => mul(c, 0.62 + 0.5 * q),
            { lean: l },
          );
        }
      else if (kind < 0.75)
        // a brain, or a cushion
        M.ball(
          x,
          g + 0.2,
          z,
          2.4 * s,
          1.9 * s,
          2.2 * s,
          (k, i) => mul(c, 0.6 + k * 0.45 + (((i * 14) | 0) % 2) * 0.12),
          {
            seg: 14,
            rows: 6,
            half: true,
          },
        );
      // tables, one over the other
      else
        for (const [t, w] of [
          [1.8, 2.7],
          [3.5, 1.9],
        ])
          M.lathe(
            x + t * 0.2,
            z,
            [
              [0.3, g - 0.4],
              [0.4, g + t * s * 0.8],
              [w * s, g + t * s],
              [w * s * 0.92, g + t * s + 0.35],
            ],
            10,
            q => mul(c, 0.6 + 0.45 * q),
          );
    };
    const put = (n, f) => {
      for (let k = 0; k < n; k++) {
        const x = x0 + r() * TILE,
          z = z0 + r() * TILE,
          g = bed(x, z);
        if (g < I.SEA - 4.5 && g > -64 && !sites.some(s => Math.hypot(s.x - x, s.z - z) < 9)) f(x, z, g);
      }
    };
    // (thick in some places and bare in others)
    const lush = hash(a, b, 3),
      reef = clamp(1.25 - off(x0 + TILE / 2, z0 + TILE / 2) / 90, 0.25, 1);
    put(1 + r() * 3, (x, z, g) => {
      const s = 1.6 + r() * r() * 7;
      M.rock(x, z, s, s * (0.7 + r() * 0.6), mix(hx(0x8c98a0), hx(0x6c8478), r()), { y: g - 0.3 });
    });
    put(lush * 8, weed);
    // Woods of kelp, taller than anybody, some nearly up to the light: a stalk, and leaves to both sides that shine where they are thin
    const kelp = (x, z, g) => {
      const top = Math.min(I.SEA - 3 - r() * 7, g + 34),
        tall = top - g;
      if (tall < 9 || MARKS.deep(x, z, g + 1)) return;
      const n = Math.round(tall / 2.6),
        c = mix(hx(0x3f6c34), hx(0xa89a3c), r() * 0.8),
        way = r() * TAU,
        bent = 2.5 + r() * 3,
        s = q => 0.3 + 1.25 * q,
        at = q => [x + Math.sin(way) * bent * q * q + Math.sin(q * 6 + way) * 0.5, g - 0.4 + q * tall, z + Math.cos(way) * bent * q * q]; // prettier-ignore
      for (let k = 0; k < n; k++) {
        const q = k / n,
          u = (k + 1) / n,
          a = at(q),
          b = at(u),
          e = mul(c, 0.85 + 0.75 * q);
        M.quad([a[0] - 0.26, a[1], a[2]], [a[0] + 0.26, a[1], a[2]], [b[0] + 0.24, b[1], b[2]], [b[0] - 0.24, b[1], b[2]], mul(e, 0.7), 2, [s(q), s(q), s(u), s(u)], [0, 0.6, 0.8]); // prettier-ignore
        if (k < 1) continue;
        const t = way + k * 2.2 + r() * 0.6,
          l = (5 + r() * 3.6) * (1.1 - 0.5 * q),
          [w, v] = [Math.sin(t), Math.cos(t)],
          m = [a[0] + w * l * 0.48, a[1] + 1.6 + l * 0.12, a[2] + v * l * 0.48],
          h = [a[0] + w * l, a[1] + 0.4, a[2] + v * l],
          p = 0.42 + l * 0.085,
          tip = mix(e, hx(0xf0e478), 0.45);
        M.tri(a, [m[0] + v * p, m[1], m[2] - w * p], [m[0] - v * p, m[1] - 0.2, m[2] + w * p], [e, tip, tip], 2, s(q), [0, 0.8, 0.6]); // prettier-ignore
        M.tri([m[0] + v * p, m[1], m[2] - w * p], h, [m[0] - v * p, m[1] - 0.2, m[2] + w * p], [tip, mul(tip, 1.1), tip], 2, [s(q), s(q) + 0.2, s(q)], [0, 0.8, 0.6]); // prettier-ignore
      }
    };
    const wood = sm(0.5, 0.72, 0.5 + 0.5 * Math.sin(x0 * 0.0137 + 1.7) * Math.cos(z0 * 0.0161 + 0.6) + 0.22 * (hash(a, b, 9) - 0.5)); // prettier-ignore
    put(wood * (HANDS.phone ? 9 : 17), (x, z, g) => (g < -15 && g > -50 ? kelp(x, z, g) : 0));
    // and rock that stands up out of the bottom, worn as what stands above
    if (hash(a, b, 12) < 0.3)
      put(1, (x, z, g) => {
        if (g > -17 || g < -52) return;
        const h = Math.min(I.SEA - 6 - g, 9 + r() * 24),
          w = 3.5 + r() * 5 + h * 0.12,
          t = r() * TAU;
        MARKS.stone(M, [0, 0.4, 0.75, 1].map(u => [x + Math.sin(t) * u * u * h * 0.22, g - 4 + (h + 4) * u, z + Math.cos(t) * u * u * h * 0.22]), u => w * (1.25 - 0.95 * u ** 1.3), { seg: 9, rows: 11, seed: 1 + ((r() * 40) | 0), thick: 0.6 + r() * 0.4, turn: r() * 3 }); // prettier-ignore
      });
    put((1.1 - lush) * 10 * reef, coral);
    put(6 + lush * 14, (x, z, g) =>
      M.tuft(x, z, 1.6 + r() * 2.2, 5, hx(0x3f8a5c), { y: g - 0.2, tip: hx(0xa8d88c), spread: 1.6 }),
    );
    put(3, (x, z, g) => {
      const c = [0xff8a5c, 0xf4c04c, 0xe87ab0].map(hx)[(r() * 3) | 0],
        w = r() * 6;
      for (let k = 0; k < 5; k++) {
        const p = w + (k / 5) * TAU,
          e = q => [x + Math.cos(p + q) * 0.42, g + 0.12, z + Math.sin(p + q) * 0.42];
        M.tri([x, g + 0.5, z], e(0.63), [x + Math.cos(p) * 1.5, g + 0.12, z + Math.sin(p) * 1.5], c, 0, -1, [0, 1, 0]);
        M.tri(
          [x, g + 0.5, z],
          [x + Math.cos(p) * 1.5, g + 0.12, z + Math.sin(p) * 1.5],
          e(-0.63),
          mul(c, 0.86),
          0,
          -1,
          [0, 1, 0],
        );
      }
    });
    return mesh(M);
  };
  const mesh = M => (M.v.length ? A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) : null);
  // those about me, one more in each picture, the nearest first
  let round = null;
  const near = [];
  for (let a = -FAR; a <= FAR; a++) for (let b = -FAR; b <= FAR; b++) near.push([a, b]);
  near.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
  const floor = most => {
    const a = Math.floor(on.x / TILE),
      b = Math.floor(on.z / TILE),
      L = [];
    for (const [u, v] of near) {
      const k = a + u + "," + (b + v);
      if (!tiles.has(k)) {
        if (most-- <= 0) continue;
        tiles.set(k, { m: lay(a + u, b + v), a: a + u, b: b + v });
      }
      const t = tiles.get(k);
      if (t.m) L.push({ m: t.m });
    }
    for (const [k, t] of tiles)
      if (Math.max(Math.abs(t.a - a), Math.abs(t.b - b)) > FAR + 2) {
        if (t.m) A.R.drop(t.m);
        tiles.delete(k);
      }
    return L;
  };
  const clear = () => {
    for (const t of tiles.values()) if (t.m) A.R.drop(t.m);
    tiles.clear();
  };
  // ---- the chests. Where they lie follows from the hour, one off each island, out where it is deep
  const mine = () => H.S.sunk || (H.S.sunk = { tide: 0, got: [], have: {} });
  const wash = () => {
    const now = Math.floor(CLOCK.now() / TIDE);
    // (not while one is being opened)
    if (now === tide || open) return;
    tide = now;
    const q = mine();
    if (q.tide !== now) {
      q.tide = now;
      q.got = [];
    }
    ajar.clear();
    sites = [];
    I.L.forEach((i, n) => {
      // (between two islands it may be shallower)
      for (let k = 0; k < 160; k++) {
        const a = hash(now % 9973, n, k, 1) * TAU,
          d = i.r * 1.34 + 34 + hash(now % 9973, n, k, 2) * 22 + Math.min(k, 60) * 0.5,
          x = i.x + Math.sin(a) * d,
          z = i.z + Math.cos(a) * d;
        if (
          Math.abs(A.turn(a - i.dock)) < 0.5 ||
          Math.hypot(x, z) > I.edge - 26 ||
          bed(x, z) > (k < 70 ? -21 : -14) ||
          // (nor where the sea floor falls away: nobody dives that deep)
          bed(x, z) < 8 - LOWEST ||
          sites.some(s => Math.hypot(s.x - x, s.z - z) < 40) ||
          // (nor at the foot of a wall: who swims over it is held up by what is on top)
          [0, 1, 2, 3, 4, 5, 6, 7].some(
            q => bed(x + 4 * Math.sin(q * 0.785), z + 4 * Math.cos(q * 0.785)) > bed(x, z) + 6,
          )
        )
          continue;
        sites.push({ id: i.id, isle: i, x, z, y: bed(x, z), yaw: hash(now % 9973, n, k, 3) * TAU });
        break;
      }
    });
    clear();
  };
  const left = () => (wash(), sites.filter(s => !mine().got.includes(s.id)));
  // a small picture in dots is what a find looks like in the journal, and pulled up into blocks what it looks like in the water
  const PIC = new Map(),
    icon = q => {
      if (!PIC.has(q.id)) {
        const c = document.createElement("canvas"),
          x = c.getContext("2d");
        c.width = c.height = 64;
        each(q, (i, j, h) => {
          x.fillStyle = h;
          x.fillRect(8 + i * 4, 8 + j * 4, 4, 4);
        });
        PIC.set(q.id, c.toDataURL());
      }
      return PIC.get(q.id);
    },
    each = (q, f) => q.art.forEach((l, j) => [...l].forEach((c, i) => c !== "." && f(i, j, q.ink[c])));
  // a box from one corner to the other
  const box = (M, [x0, y0, z0], [x1, y1, z1], c, kind = 0) => {
    const q = (a, b, d, e, k) => M.quad(a, b, d, e, b3.mul(c, k), kind, -1);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 1);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0.84);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 0.92);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 0.92);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 1.08);
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0.7);
  };
  const block = q => {
    if (!loot.has(q.id)) {
      const M = new B3Mesh(),
        u = 0.44;
      each(q, (i, j, h) =>
        box(M, [(i - 6) * u, (11 - j) * u, -0.5], [(i - 5) * u, (12 - j) * u, 0.5], b3.hex(parseInt(h.slice(1), 16))),
      );
      loot.set(q.id, mesh(M));
    }
    return loot.get(q.id);
  };
  const build = () => {
    const wood = b3.hex(0x9a5c30),
      dark = b3.hex(0x6e3e22),
      iron = b3.hex(0xe0b04c),
      B = new B3Mesh(),
      L = new B3Mesh(),
      G = new B3Mesh();
    box(B, [-4, 0, -2.6], [4, 0.6, 2.6], dark);
    box(B, [-4, 0, 2.1], [4, 3.6, 2.6], wood);
    box(B, [-4, 0, -2.6], [4, 3.6, -2.1], wood);
    box(B, [-4, 0, -2.6], [-3.5, 3.6, 2.6], wood);
    box(B, [3.5, 0, -2.6], [4, 3.6, 2.6], wood);
    for (const x of [-2.9, 2.2]) box(B, [x, -0.1, -2.75], [x + 0.7, 3.7, 2.75], iron, 5);
    box(B, [-0.7, 2.1, 2.6], [0.7, 3.7, 3], iron, 5);
    // the lid, from its hinge: a half round along x
    const n = 7,
      arc = (q, r) => [Math.sin((q / n) * Math.PI) * r * 0.72, 2.6 + Math.cos((q / n) * Math.PI) * -r];
    for (let q = 0; q < n; q++)
      for (const [x0, x1, r, c, k] of [
        [-4, 4, 2.6, b3.mul(wood, 0.95 + (q % 2) * 0.12), 0],
        [-2.95, -2.15, 2.76, iron, 5],
        [2.15, 2.95, 2.76, iron, 5],
      ]) {
        const [a, b] = arc(q, r),
          [d, e] = arc(q + 1, r);
        L.quad([x1, a, b], [x0, a, b], [x0, d, e], [x1, d, e], c, k, -1);
        if (k) continue;
        L.tri([x1, 0, 2.6], [x1, a, b], [x1, d, e], dark, 0, -1);
        L.tri([x0, 0, 2.6], [x0, d, e], [x0, a, b], dark, 0, -1);
      }
    // what is in it
    const r = b3.rnd(5);
    for (let k = 0; k < 46; k++) {
      const x = (r() - 0.5) * 6,
        z = (r() - 0.5) * 3.4,
        y = 1.9 + r() * 1.2 - Math.abs(x) * 0.12;
      box(G, [x - 0.45, y, z - 0.45], [x + 0.45, y + 0.3, z + 0.45], b3.mul([1.2, 0.92, 0.36], 0.8 + r() * 0.4), 5);
    }
    box(G, [-3.5, 0.6, -2.1], [3.5, 2, 2.1], [0.8, 0.58, 0.2]);
    return { box: mesh(B), lid: mesh(L), gold: mesh(G) };
  };
  const LIST = () => H.words.sunk;
  const at = () => [on.x, on.y, on.z];
  const reach = () =>
    on && !open && !on.top
      ? left()
          .filter(s => b3.len(b3.sub([s.x, s.y + 3, s.z], at())) < REACH)
          .sort((a, b) => b3.len(b3.sub([a.x, a.y, a.z], at())) - b3.len(b3.sub([b.x, b.y, b.z], at())))[0]
      : null;
  const unlock = s => {
    const q = mine(),
      have = LIST().filter(l => q.have[l.id]),
      not = LIST().filter(l => !q.have[l.id]);
    // (mostly something that hasn't been found yet, till all of it has)
    const die = CHANCE.of("chest");
    open = {
      s,
      t: 0,
      n: 4 + Math.floor(die.roll() * 5),
      what: die.one(not.length && (!have.length || die.likely(0.85)) ? not : have),
    };
    ajar.set(s.id, 0);
    SOUND.door();
  };
  const found = () => {
    const { what: w, n, s } = open,
      q = mine(),
      first = !q.have[w.id];
    // (only now: whoever leaves before finds it shut again)
    q.got.push(s.id);
    q.have[w.id] = (q.have[w.id] || 0) + 1;
    SOUND.prize();
    H.earn(n, s.x, s.y + 12, s.z);
    H.toast(
      (first ? w.say : "Another one. The sea must be getting them somewhere.") + " And " + n + " shells.",
      icon(w),
      w.name + (first ? ", a new one!" : ""),
    );
    if (first) {
      H.log("Found " + w.name.toLowerCase() + " in a chest on the sea floor off " + s.isle.name + ".");
      H.wish(w.name);
      if (LIST().every(l => q.have[l.id])) H.log("Found everything there is to find on the sea floor.");
    }
    H.keep();
  };
  // ---- in and out
  const splash = (x, z, big = 1) => {
    SOUND.plop(x, z, big);
    H.ripple([x, 0, z]);
    RIPPLES.poke(x, z, 2.4 + big, 0.9 * big);
    for (let k = 0; k < 16 * big; k++) {
      const a = Math.random() * TAU,
        v = (4 + Math.random() * 7) * big;
      bits.push({
        p: [x + Math.cos(a) * 1.5, I.SEA + 0.4, z + Math.sin(a) * 1.5],
        v: [Math.cos(a) * v, (9 + Math.random() * 12) * big, Math.sin(a) * v],
        t: 0,
        l: 0.7,
        s: 0.5 + Math.random() * 0.6,
      });
    }
  };
  const air = (p, n = 1, s = 1) => {
    if (bits.length < 220)
      for (let k = 0; k < n; k++)
        bits.push({
          p: p.map(v => v + (Math.random() - 0.5) * 1.6 * s),
          v: [0, 7 + Math.random() * 5, 0],
          t: 0,
          l: 6,
          s: (0.25 + Math.random() * 0.4) * s,
          b: Math.random() * 6,
        });
  };
  // he is somewhere else all at once, in or out of the water: the picture goes over to it, and doesn't cut
  const slide = f => {
    const was = A.camera().to;
    f();
    const is = A.camera().to,
      s = A.st.slide || [0, 0, 0];
    A.st.slide = [0, 1, 2].map(i => s[i] + was[i] - is[i]);
    if (Math.hypot(...A.st.slide) > 40) A.st.slide = null; // (that was a journey)
  };
  // so deep it must be for the camera to go under as well: in less it lies between the ground and the light, and sees neither. And so deep to duck under at all: there he is seen from above
  const THIN = 13,
    DUCK = 6.5,
    thin = (x, z, k = THIN) => I.SEA - bed(x, z) < k;
  // fall: over the edge of something, and not walked in
  const go = (...a) => slide(() => go1(...a));
  const go1 = (x, z, y, fall, from = null) => {
    const m = A.st.me;
    H.ready();
    on = {
      x,
      z,
      y,
      yaw: m.yaw,
      v: fall ? 15 : 8,
      vy: fall ? 13 : 0,
      lay: 0,
      tip: 0,
      roll: 0,
      top: !fall,
      fall: !!fall,
      beat: 0,
      from,
      isle: H.g.isle,
    };
    m.act = "swim";
    m.actK = fall ? 0.3 : 1;
    m.stop = false;
    m.up = m.uv = m.crouch = 0;
    m.look = undefined;
    lift = 0;
    if (!fall) splash(x, z, 0.6);
    if (T - told > 1200 || !SAVE.had("swum")) {
      told = T;
      H.toast(
        (document.body.classList.contains("touch")
          ? "The arrows go down and up."
          : document.body.classList.contains("padded")
            ? A.padName("zl") + " dives, " + A.padName("zr") + " comes up. Hold it."
            : "C dives, Space comes up.") + " Chests lie where gold comes up from the deep.",
        null,
        "In you go",
      );
    }
    if (SAVE.first("swum")) {
      H.log("Went for a swim.");
    }
    seat(0);
  };
  // from the air, with all the speed he has. head: he dives, else it is feet first
  const leap = (b, vx, vz, head) => {
    const uv = b.uv || 0;
    go(b.x, b.z, b.y + b.up + b.size * 0.5, true, [b.x - Math.sin(b.yaw) * 4, b.z - Math.cos(b.yaw) * 4]);
    on.v = Math.hypot(vx, vz);
    if (on.v > 4) on.yaw = Math.atan2(vx, vz);
    on.vy = uv;
    on.head = head;
    on.air = true;
    b.actK = 0.05;
    seat(0);
  };
  const out = () => {
    const m = A.st.me;
    on = null;
    if (open && open.t < 1.1) ajar.delete(open.s.id);
    open = null;
    dip = 0;
    under = false;
    SOUND.under(false);
    m.deck = null;
    m.act = "";
    m.actK = 0;
    m.stop = false;
    m.live = {};
    if (m.ways) delete m.ways.clock;
    if (m.touch) m.touch.swims = false;
  };
  const ashore = (x, z) => slide(() => ashore1(x, z));
  const ashore1 = (x, z) => {
    const m = A.st.me,
      o = on;
    out();
    m.x = x;
    m.z = z;
    m.y = A.high(x, z);
    m.yaw = m.want = o.yaw;
    m.amp = 0.6;
    splash(x, z, 0.4);
    H.landed(o.isle);
  };
  // where this body is, for a middle, a way and how far it is tipped over
  const body = (b, [x, y, z], yaw, tip, roll) =>
    b3.mm(b3.trs([x, y, z], yaw, [b.k, b.k, b.k], tip, roll), b3.trs([0, -b.K.hi * 0.5, 0], 0, 1));
  const seat = dt => {
    const m = A.st.me;
    m.deck = body(m, at(), on.yaw, on.tip, on.roll);
    m.x = on.x;
    m.z = on.z;
    m.y = on.y - m.size * 0.5;
    m.yaw = m.want = on.yaw;
    m.amp *= Math.exp(-dt * 9);
    m.run = 0;
    // (who has wings has no use for them here)
    m.fly = false;
    m.air = m.vy = 0;
    m.act = "swim";
    m.actK = Math.min(1, m.actK + dt * 3);
    m.stop = false;
    // (the strokes keep time with how fast one goes)
    on.beat += dt * (0.55 + 0.9 * clamp(on.v / 30) + 0.4 * clamp(Math.abs(on.vy) / 14));
    // (pace: how much of a swimmer he is, and not one who keeps his place; deep: under the water there is another stroke)
    // (dive: 1 head first, and still so while it carries him down; -1 feet first)
    (m.touch || (m.touch = {})).swims = true; // (his arms may go straight ahead of him: b3Fold, src/b3dbody.js)
    const dive = on.fall ? (on.air && !on.head ? -1 : 1) : !on.top && on.vy < -11 ? 0.8 : 0;
    on.dive = (on.dive || 0) + (dive - (on.dive || 0)) * ease(dt, 7);
    m.ways = Object.assign({}, m.ways, {
      dive: on.dive,
      clock: on.beat,
      pace: on.fall ? 0 : on.lay,
      deep: on.top ? 0 : 1,
      bare: 1,
    });
  };
  // how far down the middle of him hangs when he is upright: so that his mouth is out of the water, whoever has a large head as well
  const HANG = new Map(),
    hang = m => {
      const k = m.name + m.size;
      if (!HANG.has(k)) {
        let v = m.size * 0.25;
        if (m.K.acts) v = clamp((INSTR.who(m.name).mouth[1] - m.K.hi * 0.5) * m.k - 1.4, m.size * 0.04, m.size * 0.3);
        HANG.set(k, v);
      }
      return HANG.get(k);
    };
  // how high the middle of the body lies when it floats: flat it lies in the water, upright the head looks out
  const float = m =>
    I.SEA -
    (m.size * 0.05 * on.lay + hang(m) * (1 - on.lay)) +
    Math.sin(T * 1.7) * 0.25 +
    (on.top ? SWELL.at(on.x, on.z) + RIPPLES.at(on.x, on.z) * 0.4 : 0);
  // what is in the way of somebody at that depth
  const shut = (x, z, y) => {
    if (Math.hypot(x, z) > I.edge - 10) return true;
    if (H.hulls(x, z, y) || MARKS.hit(x, z, 1.5) || (y < -14 && MARKS.deep(x, z, y))) return true;
    return y > I.SEA - 5 && H.stage(x, z) && !H.stage(on.x, on.z);
  };
  // how deep somebody stands: nearly to the waist
  const waist = b => Math.min(6, b.size * 0.38);
  // an edge he can get his hands on, from the water: boards, a rock, a step. a: which way he looks for it. {x, z, y: where he would stand}
  const ledge = a => {
    const m = A.st.me;
    for (const d of [3, 4.6, 6.4]) {
      const x = on.x + Math.sin(a) * d,
        z = on.z + Math.cos(a) * d,
        y = A.top(x, z, I.SEA + 9);
      if (y < I.SEA + 0.8 || y > I.SEA + 12) continue;
      // (room to stand, a step further in)
      const o = A.top(x + Math.sin(a) * 1.8, z + Math.cos(a) * 1.8, y);
      if (Math.abs(o - y) > 3) continue;
      return { x, z, y, a };
    }
    return null;
  };
  // up over it by his hands, as on land (grab, src/b3dmove.js)
  const haul = q =>
    slide(() => {
      const m = A.st.me,
        o = on;
      if (!q) q = o && o.edge;
      if (!o || !q) return;
      out();
      const y0 = I.SEA - m.size * 0.4;
      Object.assign(m, { x: o.x, z: o.z, y: y0, up: 0, uv: 0, yaw: q.a, want: q.a, amp: 0 });
      m.mv = { vx: 0, vz: 0, off: 0, want: 9, held: true, push: 0, lean: 0, past: 0, kept: 0, from: [o.x, o.z], side: 1, x: o.x, z: o.z, grab: { x0: o.x, z0: o.z, x1: q.x, z1: q.z, y0, y1: q.y, t: 0, tall: Math.min(1.5, (q.y - y0) / 9), a: q.a } }; // prettier-ignore
      splash(o.x, o.z, 0.7);
      H.landed(o.isle);
    });
  const drive = (dx, dz, run, dt) => {
    const m = A.st.me,
      l = Math.min(1, Math.hypot(dx, dz)),
      push = l > 0.12,
      ux = push ? dx / Math.hypot(dx, dz) : 0,
      uz = push ? dz / Math.hypot(dx, dz) : 0;
    if (!on) {
      if (!push || m.deck || H.busy() || (m.mv && m.mv.grab)) return false;
      // (off the edge of something he falls first, like anywhere: leap, below)
      if (m.up > 0.02) return false;
      // (on boards of any kind it doesn't matter how deep it is below them)
      if (H.stage(m.x, m.z) || m.y > Math.max(I.SEA - 0.5, I.h(m.x, m.z) + 1.4)) return false;
      // or on, from where one can still stand
      const h = I.h(m.x + ux * 2, m.z + uz * 2);
      if (h > I.SEA - waist(m) || h >= I.h(m.x, m.z) || I.h(m.x, m.z) > I.SEA) return false;
      m.yaw = Math.atan2(ux, uz);
      // (as he stood, and as fast as he walked: the water takes his weight, and then he lies down on it)
      const v = m.mv ? Math.hypot(m.mv.vx, m.mv.vz) : 8;
      go(m.x, m.z, m.y + m.size * 0.5, false, [m.x, m.z]);
      on.v = Math.max(8, v * 0.7);
      on.vy = -4;
      m.actK = 0.1;
      return true;
    }
    // (on somebody's back he is taken along: deep.js)
    if (ABYSS.carries(on, dt)) {
      seat(dt);
      return true;
    }
    const K = A.keys,
      up = A.clamp((K.has("Space") ? 1 : 0) - (K.has("KeyC") ? 1 : 0) + lift, -1, 1),
      want = push ? Math.atan2(dx, dz) : on.yaw,
      d = A.turn(want - on.yaw);
    on.yaw += d * ease(dt, on.fall ? 1 : 4.5);
    on.v +=
      ((push ? (run ? 33 : 21) * l * (0.4 + 0.6 * Math.max(0, Math.cos(d))) : 0) - on.v) *
      ease(dt, on.fall ? 0.25 : push ? 2.6 : 1.5);
    on.roll += (clamp(-d * 0.35, -0.4, 0.4) * (push ? 1 : 0) - on.roll) * ease(dt, 4);
    // (each stroke pulls, and between them he runs out)
    const s = on.v * dt * (1 + (push && !on.fall ? 0.3 * Math.sin(on.beat * TAU * 2) * clamp(on.v / 14) : 0));
    // on land again, where there is somewhere to stand
    // (straight ahead; and before rock too steep to climb wherever beside it there is a place, or he would push against it for good)
    if (push && on.top)
      for (const k of (on.jam || 0) > 0.4 ? [0, 0.5, -0.5, 1, -1, 1.5, -1.5] : [0]) {
        const x = on.x + Math.sin(on.yaw + k) * 2.5,
          z = on.z + Math.cos(on.yaw + k) * 2.5,
          h = I.h(x, z);
        if (
          h > I.SEA - waist(m) * 0.85 &&
          h < I.SEA + 4.5 &&
          h > I.h(on.x, on.z) - 0.2 &&
          !H.stage(x, z) &&
          !A.blocked(Object.assign({}, m, { x: 1e6, z: 1e6, y: undefined, low: I.SEA - waist(m) - 0.8 }), x, z)
        ) {
          ashore(x, z);
          return true;
        }
      }
    // out onto whatever stands in the water: he swims at it for a moment, or presses for up
    if (on.y > I.SEA - m.size * 0.7 && !on.fall) {
      const q = push ? ledge(on.yaw) : null;
      on.press = q ? (on.press || 0) + dt : 0;
      if (q && (on.press > 0.22 || (up > 0 && on.top))) {
        haul(q);
        return true;
      }
      // (and for the button: the nearest there is, whichever way he looks)
      if ((on.look = (on.look || 0) - dt) < 0) {
        on.look = 0.2;
        on.edge = null;
        for (let k = 0; k < 8 && !on.edge; k++) on.edge = ledge(on.yaw + [0, 1, -1, 2, -2, 3, -3, 4][k] * 0.7854);
      }
    } else on.edge = null;
    // round what is in the way, by the least turn that is free
    let moved = false;
    const deepAt = (x, z) => I.h(x, z) < I.SEA - 0.9 || I.h(x, z) < I.h(on.x, on.z);
    for (const k of [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5]) {
      const x = on.x + Math.sin(on.yaw + k) * s,
        z = on.z + Math.cos(on.yaw + k) * s;
      if (!deepAt(x, z) || (shut(x, z, on.y) && !shut(on.x, on.z, on.y))) continue;
      on.x = x;
      on.z = z;
      moved = true;
      break;
    }
    if (!moved) on.v *= Math.exp(-dt * 8);
    on.jam = moved || !push ? 0 : (on.jam || 0) + dt;
    // (nobody swims into a chest)
    for (const q of sites) {
      const x = on.x - q.x,
        z = on.z - q.z,
        l = Math.hypot(x, z) || 1;
      if (l < 9 && on.y < q.y + 9) {
        const k = ((9 - l) / l) * ease(dt, 9);
        on.x += x * k;
        on.z += z * k;
      }
    }
    // up and down
    // (upright at the top he draws up his legs where it isn't deep: else he would stand there like a post)
    const g = Math.max(bed(on.x, on.z), I.SEA - LOWEST) + m.size * (0.12 + (on.top ? 0.08 : 0.3) * (1 - on.lay)),
      f = float(m);
    if (on.fall) {
      on.vy = Math.max(-88, on.vy - (on.air ? 100 : 62) * dt);
      on.y += on.vy * dt;
      if (on.air && !on.wet && on.y < I.SEA + m.size * 0.42) {
        on.wet = true;
        const hit = Math.min(2.6, 0.7 + Math.abs(on.vy) / 32);
        splash(on.x, on.z, hit);
        WAKE.dab(on.x, on.z, 3 + hit * 3, 0.95);
      }
      if (on.y < f) {
        on.fall = false;
        on.bob = true;
        const hit = Math.min(2.2, 0.7 + Math.abs(on.vy) / 34);
        on.vy *= on.air ? 0.62 : 0.5;
        on.v *= 0.6;
        if (!on.wet) splash(on.x, on.z, hit);
        air([on.x, on.y - 3, on.z], 14, 1.4);
      }
    } else if (on.top) {
      if (up < 0 && thin(on.x, on.z, DUCK) && T - shoal > 20) {
        shoal = T;
        H.toast("It's too shallow to dive here. Swim a little further out.");
      }
      if (up < 0 && g < f - 1.5 && !thin(on.x, on.z, DUCK)) {
        on.top = false;
        on.vy = -9;
        splash(on.x, on.z, 0.8);
      } else {
        // (held up by as much water as he takes the place of: he bobs)
        on.vy += ((Math.max(f, g) - on.y) * 46 - on.vy * 5.2) * Math.min(dt, 0.05);
        on.y += on.vy * dt;
        if (on.y < g) ((on.y = g), (on.vy = 0));
      }
    } else {
      // (after a leap the water carries him up again, unless he would rather go on down. On his way in he is still at the top for a moment, and that isn't being up again)
      if (up || (on.y >= f - 0.4 && on.vy > -2)) on.bob = false;
      // (where it gets shallow it carries him up by itself)
      const lift1 = thin(on.x, on.z, DUCK);
      on.vy += ((lift1 ? 19 : on.bob ? 13 : up * 17) - on.vy) * ease(dt, lift1 ? 6 : 3.4);
      on.y += on.vy * dt;
      if (on.y < g) {
        on.y += (g - on.y) * ease(dt, 12);
        on.vy = Math.max(on.vy, 0);
      }
      if (on.y >= f - 0.4 && on.vy > -2) {
        on.top = true;
        splash(on.x, on.z, 0.8);
      }
    }
    // flat when there is somewhere to go, upright when not; down there one hangs half over
    const pace = clamp(on.v / 14),
      // (where he could stand soon he gets his feet under him)
      stands = on.fall ? 1 : clamp((I.SEA - bed(on.x, on.z) - waist(m)) / 5),
      flat = on.fall
        ? on.air && !on.head
          ? 0
          : 1
        : on.top
          ? pace * stands
          : Math.max(
              on.bob && !on.head ? 0.2 : 0.55,
              pace * 0.9,
              clamp(Math.abs(on.vy) / 10) * (on.bob && !on.head ? 0.3 : 1),
            ),
      climb = on.top ? 0 : Math.atan2(on.vy, Math.max(7, on.v));
    on.lay += (flat - on.lay) * ease(dt, stands < 0.9 ? 7 : 3.6);
    // (a dive: head first, along the way he falls)
    const nose = !on.air ? 1.9 : on.head ? Math.min(2.75, 1.57 + Math.atan2(-on.vy, Math.max(8, on.v))) : 0.12;
    on.tip +=
      ((on.fall ? nose : 0.18 * stands + 1.25 * on.lay - climb * (on.bob && !on.head ? 0.2 : 0.95)) - on.tip) *
      ease(dt, on.fall ? (on.air ? 4.5 : 3) : 4.5);
    // the camera comes round behind
    if (on.v > 7 && T - A.touch() > 1.6) A.st.yaw += A.turn(on.yaw + Math.PI - A.st.yaw) * ease(dt, 0.8);
    seat(dt);
    return true;
  };
  // ---- a moment
  const tick = dt => {
    T += dt;
    if (A.st.slide) {
      A.st.slide = A.st.slide.map(v => v * Math.exp(-dt * 4.5));
      if (Math.hypot(...A.st.slide) < 0.05) A.st.slide = null;
    }
    wash();
    for (let k = bits.length - 1; k >= 0; k--) {
      const b = bits[k],
        air = b.b !== undefined;
      b.t += dt;
      b.p = b3.add(b.p, b3.mul(b.v, dt));
      if (air) b.p[0] += Math.sin(T * 5 + b.b) * dt * 1.5;
      else b.v[1] -= 42 * dt;
      if (b.t > b.l || (air ? b.p[1] > I.SEA - 0.4 : b.p[1] < I.SEA)) bits.splice(k, 1);
    }
    for (const [k, v] of ajar) ajar.set(k, Math.min(1, v + dt * 1.3));
    if (open) {
      const was = open.t;
      open.t += dt;
      if (was < 1.1 && open.t >= 1.1) found();
      if (open.t > 4.6) open = null;
      // (he looks at what comes out)
      else if (on && on.v < 6) on.yaw += A.turn(Math.atan2(open.s.x - on.x, open.s.z - on.z) - on.yaw) * ease(dt, 4);
    }
    const deep = !!on && !on.top && !on.fall;
    // (a short ducking after a jump is seen from above: or the picture would go under and come straight up again)
    dip = clamp(dip + (deep && on.y < I.SEA - (on.bob ? 13 : 4) && !thin(on.x, on.z) ? dt : -dt) * 2.4);
    if (!on) return;
    if ((airT -= dt) < 0) {
      airT = deep ? 1.1 + Math.random() * 1.4 : 0.6;
      if (deep) {
        const h = A.st.me.size * 0.45;
        air(
          [
            on.x + Math.sin(on.yaw) * Math.sin(on.tip) * h,
            on.y + Math.cos(on.tip) * h,
            on.z + Math.cos(on.yaw) * Math.sin(on.tip) * h,
          ],
          3 + ((Math.random() * 3) | 0),
          0.8,
        );
      }
    }
    if (on.top && on.v > 6 && (foamT -= dt) < 0) {
      foamT = 0.55 - on.v * 0.008;
      H.ring(on.x - Math.sin(on.yaw) * 5, on.z - Math.cos(on.yaw) * 5);
    }
    SHOALS.tick(dt, on, under);
  };
  // ---- the picture. Under water the camera is this one, above it the usual one, and it is never half in and half out
  const eye = () => {
    const was = under;
    under = false;
    if (!on || dip <= 0) {
      if (was) SOUND.under(false);
      return null;
    }
    const m = A.st.me,
      a = A.camera(),
      k = dip * dip * (3 - 2 * dip),
      c = [on.x, on.y + m.size * 0.12, on.z],
      tall = Math.max(1, Math.min(1.6, (1.25 / (A.cv.width / A.cv.height || 1)) ** 0.62)),
      far = (SPEED.high * 1.7 + 15) * A.st.zoom * tall; // (as far for everybody)
    let e = null;
    for (let d = far; d > 9; d -= 3) {
      const p = clamp(A.st.pitch, -0.5, 1.1),
        q = [
          c[0] + Math.sin(A.st.yaw) * Math.cos(p) * d,
          c[1] + Math.sin(p) * d,
          c[2] + Math.cos(A.st.yaw) * Math.cos(p) * d,
        ],
        b = bed(q[0], q[2]) + 2.6;
      q[1] = clamp(q[1], Math.min(b, I.SEA - 2.4), I.SEA - 2.4);
      e = q;
      if (b < I.SEA - 3) break;
    }
    const w = b3.mix(a.eye, e, k);
    if (w[1] < I.SEA + 2.2) w[1] = k > 0.45 ? Math.min(w[1], I.SEA - 2.2) : Math.max(w[1], I.SEA + 2.2);
    under = w[1] < I.SEA;
    if (under !== was) SOUND.under(under);
    return { eye: w, to: b3.mix(a.to, c, k), fov: a.fov + (0.8 - a.fov) * k };
  };
  const DEEPS = {
    day: [[0.09, 0.44, 0.58], 1],
    eve: [[0.1, 0.36, 0.5], 0.9],
    dusk: [[0.07, 0.22, 0.38], 0.72],
    night: [[0.025, 0.1, 0.22], 0.55],
  };
  const dress = s => {
    const E = s.env,
      [c, k] = HOURS.blend(DEEPS),
      // (darker the deeper one is)
      d = 1 - 0.3 * clamp((I.SEA - on.y) / 40),
      // (and past the shelf the green goes out of it: there is only blue, and it goes on)
      far = sm(120, 260, off(on.x, on.z)),
      // (and it has something of the colour these waters have from above)
      own = WATERS.now.crest.map(v => 0.55 + 0.45 * Math.min(1.25, v)),
      fogC = c.map((v, i) => v * d * own[i] * (1 - far * [0.72, 0.52, 0.2][i]));
    s.env = Object.assign({}, E, {
      fogC,
      fog: [14, 172, 1, 0],
      sunC: E.sunC.map((v, i) => v * [0.62, 0.95, 1][i] * d),
      sky: [0.36, 0.66, 0.76].map(v => v * k * d),
      gnd: [0.2, 0.42, 0.46].map(v => v * k * d),
      wat: [0.3, 0.72, 0.84].map(v => v * k),
      wat2: [0.55, 0.93, 0.98].map(v => v * k),
    });
    s.flashW = [...fogC, 1];
    // (how the light comes down: as much from the side as water lets it)
    const u = b3.norm(E.sun),
      w = [u[0] / 1.33, 0, u[2] / 1.33];
    w[1] = Math.sqrt(Math.max(0.2, 1 - w[0] * w[0] - w[2] * w[2]));
    s.sea = { y: I.SEA, light: HOURS.blend({ day: 1, eve: 0.85, dusk: 0.5, night: 0.34 }), way: b3.norm(w), open: far };
    s.snow = null;
  };
  const scene = (s, o) => {
    const m = A.st.me,
      eye0 = A.st.free ? A.st.free.eye : [m.x, 0, m.z],
      got = mine().got;
    if (under) {
      dress(s);
      s.world = s.world.concat(floor(tiles.size ? 2 : 9));
      // (all round, past everything: the water itself, bright above and dark below)
      if (!round) {
        const M = new B3Mesh();
        M.ball(0, 0, 0, 1, 1, 1, [0, 0, 0], { seg: 20, rows: 12, kind: 7 });
        round = mesh(M);
      }
      if (s.cam) s.world.push({ m: round, M: b3.trs(s.cam.eye, 0, 620) });
      // (weed and coral thin out before whoever swims behind them)
      s.hole = { p: at(), r: m.size * 0.8 + 3, y: on.y - m.size * 0.5, far: 260 };
    }
    // (while one is still on top the sea floor is made ready)
    else if (on) floor(1);
    // the chests: seen from above by the gold that comes up
    for (const q of sites) {
      const d = Math.hypot(q.x - eye0[0], q.z - eye0[2]),
        shutNow = !got.includes(q.id);
      if (shutNow && d < 340 && !under) {
        for (let k = 0; k < 9; k++) {
          const u = (T * 0.32 + k / 9) % 1,
            a = k * 2.4 + T * 0.3;
          o.dot(
            [q.x + Math.cos(a) * (1.2 + u * 2.6), I.SEA + 0.6 + u * 15, q.z + Math.sin(a) * (1.2 + u * 2.6)],
            1.5 - u * 0.6,
            [1, 0.86, 0.36],
            Math.sin(u * Math.PI),
            { s: 2, add: 0.8 },
          );
        }
        for (let k = 0; k < 2; k++) {
          const u = (T * 0.4 + k / 2) % 1;
          o.dot([q.x, I.SEA + 0.25, q.z], 1.5 + u * 7, [1, 0.93, 0.6], 0.7 * (1 - u), { s: 6, lie: 1 });
        }
      }
      if (!under || d > 190) continue;
      if (!chest) chest = build();
      const v = ajar.has(q.id) ? ajar.get(q.id) : shutNow ? 0 : 1,
        w = v * v * (3 - 2 * v),
        M = b3.trs([q.x, q.y - 0.3, q.z], q.yaw, 1.15);
      s.world.push({ m: chest.box, M }, { m: chest.lid, M: b3.mm(M, b3.trs([0, 3.6, -2.6], 0, 1, -1.9 * w)) });
      const now = open && open.s === q ? open : null;
      if (shutNow || now) s.world.push({ m: chest.gold, M });
      if (shutNow || now) {
        for (let k = 0; k < 10; k++) {
          const u = (T * 0.16 + k / 10) % 1,
            a = k * 2.4 + T * 0.4;
          o.dot(
            [q.x + Math.cos(a) * 2.6, q.y + 4 + u * (I.SEA - q.y - 5), q.z + Math.sin(a) * 2.6],
            1.1,
            [1, 0.86, 0.4],
            Math.sin(u * Math.PI),
            { s: 2, add: 0.8 },
          );
        }
        o.line([q.x, q.y + 3, q.z], [q.x, I.SEA - 0.5, q.z], 4.2, [1, 0.85, 0.45], 0.16, 1);
        if (d < 60) o.lamp([q.x, q.y + 7, q.z], 24, [1.2, 0.85, 0.35], 0.8 + 0.5 * w);
      }
      if (now && now.t > 0.5 && now.t < 4.6) {
        const u = clamp((now.t - 0.5) / 0.9),
          z = 1 - clamp((now.t - 4.1) / 0.5),
          y = q.y + 4 + 6.5 * u * (2 - u) + Math.sin(T * 2) * 0.3,
          b = block(now.what);
        if (b) s.world.push({ m: b, M: b3.trs([q.x, y, q.z], q.yaw + now.t * 1.7, (0.35 + 0.95 * u) * z + 0.01) });
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * TAU + T;
          o.dot(
            [q.x + Math.cos(a) * 5, y + 2.6 + Math.sin(a * 2 + T * 2) * 2, q.z + Math.sin(a) * 5],
            1.1 * z,
            [1, 0.92, 0.5],
            0.9 * u,
            {
              s: 2,
              add: 0.6,
            },
          );
        }
      }
    }
    for (const b of bits)
      if (b.b === undefined ? !under : under)
        o.dot(b.p, b.s, [0.92, 0.99, 1], b.b === undefined ? 1 - b.t / b.l : 0.85, { s: b.b === undefined ? 1 : 13 });
    if (!on) return;
    if (!under) {
      // white water about whoever swims
      if (on.top)
        for (let k = 0; k < 9; k++) {
          const u = (T * 1.1 + k / 9) % 1,
            w = k * 2.4,
            r = m.size * 0.16 + u * 2.4,
            b = -on.lay * m.size * 0.42 * (k % 3 ? 1 : -0.7);
          o.dot(
            [
              on.x + Math.sin(on.yaw) * b + Math.cos(w) * r,
              I.SEA + 0.22,
              on.z + Math.cos(on.yaw) * b + Math.sin(w) * r,
            ],
            0.5 + u * 0.7,
            [0.94, 1, 1],
            0.8 * (1 - u) * (0.35 + clamp(on.v / 16)),
            { s: 1, lie: 1 },
          );
        }
      return;
    }
    SHOALS.scene(s, m);
    // what drifts about, and shows where a beam is: it glints as it turns
    const lit = HOURS.blend({ day: 1, eve: 0.8, dusk: 0.45, night: 0.3 });
    // (beams, where the picture has none of its own: src/b3dgl.js, B3_FS_AIR)
    const own = LIGHT.look(A.st.tod, "sea");
    if (!own || !own.rays)
      for (let k = 0; k < 9; k++) {
        const u = Math.floor(on.x / 30) + (k % 3) - 1,
          v = Math.floor(on.z / 30) + Math.floor(k / 3) - 1,
          x = (u + hash(u, v, 5)) * 30,
          z = (v + hash(u, v, 6)) * 30,
          w = s.sea.way,
          l = 26 / w[1];
        o.line([x, I.SEA - 0.5, z], [x - w[0] * l, I.SEA - 26, z - w[2] * l], 2 + 3 * hash(u, v, 7), [0.5, 1, 0.94], 0.1 * lit * (0.55 + 0.45 * Math.sin(T * 0.6 + k * 2)), 1); // prettier-ignore
      }
    // strings of bubbles, from cracks in the bottom: always in the same places, now more and now fewer
    for (let u = -2; u <= 2; u++)
      for (let v = -2; v <= 2; v++) {
        const a = Math.floor(on.x / 44) + u,
          b = Math.floor(on.z / 44) + v;
        if (hash(a, b, 31) > 0.34) continue;
        const x = (a + hash(a, b, 32)) * 44,
          z = (b + hash(a, b, 33)) * 44,
          g = bed(x, z);
        if (g > -12 || g < -60) continue;
        const n = 5 + Math.round(4 * Math.max(0, Math.sin(T * 0.4 + a + b * 2)));
        for (let k = 0; k < n; k++) {
          const f = (T * (0.13 + 0.02 * (k % 3)) + k / n) % 1,
            y = g + 0.6 + f * (I.SEA - 1.5 - g);
          o.dot([x + Math.sin(T * 2.4 + k * 2) * 0.5 * (0.3 + f), y, z + Math.cos(T * 2.1 + k * 3) * 0.5 * (0.3 + f)], 0.16 + 0.34 * f + 0.1 * (k % 3), [0.86, 1, 1], 0.7 * Math.min(1, (1 - f) * 8), { s: 13 }); // prettier-ignore
        }
      }
    for (let k = 0; k < 90; k++) {
      const w = v => (((hash(k, v) * 90 + T * (0.35 + 0.7 * hash(k, v + 7))) % 90) + 90) % 90,
        x = Math.floor((on.x - w(1)) / 90 + 1) * 90 + w(1) - 45,
        z = Math.floor((on.z - w(2)) / 90 + 1) * 90 + w(2) - 45,
        y = Math.min(I.SEA - 1.5, on.y + 24 - ((((hash(k, 3) * 60 + T * 0.35) % 60) + 60) % 60));
      if (y > bed(x, z) + 0.5) o.dot([x, y + 0.6 * Math.sin(T * 0.7 + k), z], 0.13 + 0.16 * hash(k, 5) ** 2, [0.72, 1, 0.94], (0.28 + 0.45 * Math.max(0, Math.sin(T * (0.8 + hash(k, 6)) + k)) ** 3) * (0.5 + 0.5 * lit), { s: 1 }); // prettier-ignore
    }
  };
  // ---- for friends who are over: how deep I swim and how I lie in the water; and theirs, from what they send
  const r2 = v => Math.round(v * 100) / 100,
    LIM = [
      [-60, 30],
      [-3, 4],
      [-1, 1],
      [0, 1e6],
    ];
  return {
    // (something large went through the top of the water there)
    burst: (x, z, big) => splash(x, z, big),
    start: h => {
      H = h;
      A = h.api;
      I = h.isles;
      tide = -1;
      SHOALS.start(h);
      round = null;
    },
    drive,
    tick,
    eye,
    scene,
    bed,
    icon,
    left,
    leap,
    go,
    offer: () => {
      const s = reach();
      return s ? ["Open the chest", () => unlock(s)] : null;
    },
    lift: v => (lift = v),
    bed,
    waist,
    climb: () => haul(),
    edge: () => !!on && !!on.edge,
    // out of the water without swimming ashore: into a boat, or because the isles are others now
    out,
    // (the land has been laid out anew)
    again: () => {
      tide = -1;
      open = null;
      SHOALS.clear();
      clear();
    },
    get on() {
      return on;
    },
    get top() {
      return !!on && on.top;
    },
    get under() {
      return under;
    },
    get list() {
      return LIST();
    },
    get have() {
      return mine().have;
    },
    place: () => (on ? [r2(on.y), r2(on.tip), r2(on.roll), r2(on.beat % 1e5)] : 0),
    seen: q =>
      Array.isArray(q) && LIM.every(([a, b], i) => typeof q[i] === "number" && q[i] >= a && q[i] <= b)
        ? q.slice(0, 4)
        : null,
    // p.swim is what was last heard, p.swam what is shown of it
    show: (p, dt) => {
      const b = p.b,
        q = p.swim;
      if (!q) {
        p.swam = null;
        if (b.touch) b.touch.swims = false;
        return;
      }
      const w = p.swam || (p.swam = q.slice()),
        k = ease(dt, 8);
      for (let i = 0; i < 3; i++) w[i] += (q[i] - w[i]) * k;
      w[3] = Math.abs(q[3] - w[3]) > 3 ? q[3] : w[3] + (q[3] - w[3]) * k;
      b.deck = body(b, [b.x, w[0], b.z], b.yaw, w[1], w[2]);
      b.amp = b.up = 0;
      (b.touch || (b.touch = {})).swims = true;
      b.act = "swim";
      b.actK = 1;
      b.stop = false;
      b.ways = Object.assign({}, b.ways, { clock: w[3], pace: clamp((w[1] - 0.18) / 1.2), deep: w[0] < I.SEA - b.size * 0.4 ? 1 : 0, bare: 1 }); // prettier-ignore
    },
  };
})();
