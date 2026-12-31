// Greenhorn Isle: where one is to learn how things were done in the old online games, a lesson at a time. It is the first island with a mind to rules of its own (`rules` in its map), which are lessons.js's: here are the land, its houses and fences, who lives there, and a marked place with a sign for each lesson. A raft goes there from the landing stage of the island that has one (`ports`). Where everything lies is greenhornmap.js (written by tools/greenhorn-map.js, read by grid.js); going and coming back is away.js's. Everything on it is our own. Author: Cog.
"use strict";
const GREENHORN = (() => {
  const TAU = Math.PI * 2,
    HX = b3.hex,
    { mix, mul, smooth } = b3,
    NAME = "Greenhorn Isle",
    SEA = -1.6,
    WALL = 21, // how high a wall is, and a fence
    FENCE = 6.4,
    G = GRID.read(GREENHORN_MAP),
    SQ = GREENHORN_MAP.squares[0],
    N = GRID.N,
    TILE = G.T,
    HALF = (N * TILE) / 2,
    // tiles, counted from the north-west corner, and places, from the middle of the island
    to = v => v * TILE - HALF,
    from = v => Math.floor((v + HALF) / TILE),
    inside = (a, b) => a >= 0 && b >= 0 && a < N && b < N,
    h = (x, z) => G.h(x + HALF, z + HALF),
    wallAt = (a, b) => (inside(a, b) ? parseInt(SQ.walls[b][a], 16) : 0),
    floorAt = (a, b) => (inside(a, b) ? SQ.floor[b][a] : "."),
    flagAt = (a, b) => (inside(a, b) ? parseInt(SQ.flags[b][a], 16) : 2),
    things = k => GREENHORN_MAP.things.filter(t => t[0] === k),
    WAYS = [...things("door"), ...things("gate")],
    // is this piece of an edge one that one goes through? (its middle, in tiles; turned: it runs north to south)
    open = (x, z, turned) =>
      WAYS.some(
        t => t[4] === (turned ? 1 : 0) && Math.abs((turned ? x - t[1] : z - t[2]) || 0) < 0.1 && Math.abs(turned ? z - t[2] : x - t[1]) < t[3] / 2, // prettier-ignore
      );
  // the houses: every floor that hangs together, as [west, north, east, south] in tiles
  const HOUSES = [],
    ROOF = [0xb8503c, 0x4a7fa8, 0x8a5aa0, 0xd09a3c, 0x4f8f6a];
  for (let b = 0; b < N; b++)
    for (let a = 0; a < N; a++) {
      if (floorAt(a, b) === "." || HOUSES.some(q => a >= q[0] && a < q[2] && b >= q[1] && b < q[3])) continue;
      let c = a,
        d = b;
      while (floorAt(c, b) !== ".") c++;
      while (floorAt(a, d) !== ".") d++;
      HOUSES.push([a, b, c, d]);
    }
  const houseAt = (x, z) => HOUSES.findIndex(q => x > to(q[0]) && x < to(q[2]) && z > to(q[1]) && z < to(q[3]));

  // ---- the lessons: a sign that says what will be there, and a picture of it on the ground
  const SAYS = [
      "Everybody starts here. Sir Trimley shows you how to look about and get in the way.",
      "Chop a tree, light a fire, catch something small, burn it, try again.",
      "Flour and water make dough. Dough and a stove make bread. You'd be surprised how many forget the stove.",
      "What there is to do, and how to remember that you haven't done it.",
      "Two sorts of rock make one sort of metal. Then you hit it.",
      "Swords, shields and arrows. The straw men have been told.",
      "Put things in. Take things out. Count them. It's more fun than it sounds.",
      "Quiet, please. There's a lesson in that as well.",
      "Magic. Mind the hat, and stand back from the ducks.",
    ],
    ART = [
      "..aaa..../.a...a.../.a...a.../..aaa..../...a...../...aa..../...a...../...aaa...",
      "...aaa.../..aaaaa../.aaaaaaa./..aaaaa../.aaaaaaa./....b..../....b..../...bbb...",
      ".........\/..aaaaa../.aaaaaaa./.abababaa/.aaaaaaa./.aaaaaaa./..aaaaa../.........",
      ".aaa.aaa./abbbabbba/abbbabbba/abbbabbba/abbbabbba/abbbabbba/aaaa.aaaa/....a....",
      "..aaaaa../.aa.b.aa./.a..b..a./....b..../....b..../....b..../....b..../....b....",
      ".......a./......aa./.....aa../....aa.../.b.aa..../..ba...../..bb...../.b..b....",
      "...aaa.../..abbba../.abbabba./.abbabba./.abbabba./..abbba../...aaa.../.........",
      "....a..../....a..../..aaaaa../....a..../....a..../...aaa.../..aaaaa../.........",
      "....a..../....a..../...aaa.../aaaabaaaa/...aaa.../..aa.aa../.aa...aa./.........",
    ].map(s => s.replace("\\", "").split("/")),
    INK = [0xf2c14a, 0x7cc454, 0xe8b070, 0xf4ecd8, 0xb8c4d0, 0xe8604a, 0xf0c838, 0xf8f0ff, 0x9a7cf0],
    PLACES = things("lesson").map((t, i) => {
      const x = to(t[1]),
        z = to(t[2]),
        r = t[3] * TILE * 0.72;
      // (its sign stands behind it, or against the wall of the room)
      return { i, x, z, r, name: t[5], say: SAYS[i], sx: x + r * 0.72, sz: z - r * 0.86 };
    });

  const STAGE = things("stage")[0],
    KNIGHT = things("knight")[0],
    PIER = [to(STAGE[1]), to(STAGE[2]) - 6, 250], // [x, from, to]
    BOAT = [PIER[0] + 13, 238];
  const FOLK = {
    knight: {
      name: "Sir Trimley",
      about: "Black armour, gold trim. He would like you to notice the trim.",
      tall: 20,
      at: [to(KNIGHT[1]), to(KNIGHT[2])],
      to: [0, to(54)],
      team: [["clobber", 5]],
      meet: "Welcome to Greenhorn Isle! Nine lessons, best in the land. I give the first. I'm told it's the easiest.",
      say: [
        "Go round by the gates and have a look. There's a sign wherever there's something to learn.",
        "I measured the whole island. Sixty-four squares by sixty-four. I counted twice. I had the time.",
        "First lesson: always bring an axe. Second lesson: always bring more room for things than axes.",
        "They asked for somebody with experience. I've got two hundred million of it.",
        "You arrive here with nothing and leave with a dagger. That's called progress.",
        "Nobody's failed yet. Somebody did set fire to the sprats, but that's on the plan.",
      ],
      play: ["You want a battle? In here? Mind the furniture.", "Good fight! I wasn't using my good armour."],
    },
  };
  for (const [n, name, about, tall, at, look, meet, say, play] of GREENHORN_SAYS.FOLK)
    FOLK[n] = { name, about, tall, at: at.map(to), to: look.map(to), team: [["clobber", 5]], meet, say, play };

  let H = null,
    A = null,
    T = 0,
    lid = null, // the house whose roof is off, and how far
    k = 0;
  const WAY = "Take the raft to " + NAME;
  // (what somebody learnt here, and who they are here, goes along when they get another id)
  SAVE.part(
    "greenhorn",
    q => q,
    q => q.who,
  );
  const mine = () => H.S.greenhorn || (H.S.greenhorn = {});

  // ---- the picture
  B3_ARENAS.TOD.greenhorn = B3_ARENAS.TOD.day;
  B3_ARENAS.A.greenhorn = (M, t) => {
    const K = B3_ARENAS.K,
      r = b3.rnd(6464),
      solid = [],
      WOOD = HX(0xa87a50),
      DARK = HX(0x6b4a34),
      box = (x, y, z, w, hi, d, c, kind = 0, yaw = 0, num = 0) => M.box(x, y, z, w, hi, d, c, kind, num, yaw),
      flat = (x0, z0, x1, z1, y, c, kind = 0, num = 0) =>
        M.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, kind, num, [0, 1, 0]);
    K.sky(M, t, { clouds: 12, seed: 33 });
    // ---- the ground, as the map has it
    const sand = mul(HX(0xf0dca4), 1.3),
      land = HX(0x7cc05a),
      path = mix(sand, HX(0xc09a66), 0.62);
    G.draw(M, -HALF, -HALF, 1e4, (g, x, z, y) => {
      if (g === "p") return [mul(path, 0.94 + 0.1 * Math.abs(Math.sin(x * 0.7 + z * 1.3))), 1];
      if (g === "g") return [mul(land, 0.93 + 0.12 * Math.abs(Math.sin(x * 0.11) * Math.cos(z * 0.09))), 0];
      return [y < SEA ? mul(sand, 0.7) : g === "w" ? mul(sand, 0.8) : sand, 1];
    });
    // ---- the sea, in squares, and none under dry land. At each corner it is told how far off the land is, for the foam. What isn't joined to it is a pond, and still
    const low = (a, b) => !inside(a, b) || G.h(a * TILE + 0.01, b * TILE + 0.01) < SEA,
      salt = new Set(["0,0"]),
      todo = [[0, 0]],
      coast = [];
    while (todo.length) {
      const [a, b] = todo.pop();
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        const p = a + u,
          q = b + v;
        if (!inside(p, q) || salt.has(p + "," + q)) continue;
        if (!low(p, q)) coast.push([to(p), to(q)]);
        else {
          salt.add(p + "," + q);
          todo.push([p, q]);
        }
      }
    }
    const wat = HX(0x3f9fc8),
      foam = (x, z) => 2 + Math.min(90, ...coast.map(p => Math.hypot(p[0] - x, p[1] - z) - 3)),
      water = (x0, z0, x1, z1, T) =>
        M.quad([x0, SEA, z1], [x1, SEA, z1], [x1, SEA, z0], [x0, SEA, z0], wat, 3, T, [0, 1, 0]);
    for (let b = -8; b < N + 8; b++)
      for (let a = -8; a < N + 8; a++) {
        const C = [[a, b + 1], [a + 1, b + 1], [a + 1, b], [a, b]]; // prettier-ignore
        if (!C.some(c => low(...c))) continue;
        const pond = inside(a, b) && !C.some(c => !inside(...c) || salt.has(c + ""));
        water(to(a), to(b), to(a + 1), to(b + 1), pond ? 24 : C.map(c => foam(to(c[0]), to(c[1]))));
      }
    const E0 = to(-8),
      E1 = to(N + 8),
      FAR = 3000;
    water(-FAR, -FAR, FAR, E0, 92);
    water(-FAR, E1, FAR, FAR, 92);
    water(-FAR, E0, E0, E1, 92);
    water(E1, E0, FAR, E1, 92);
    // ---- the houses: a floor, walls with beams and windows, a roof that is taken off for whoever is in
    HOUSES.forEach(([a0, b0, a1, b1], i) => {
      const y = 0.16,
        x0 = to(a0),
        z0 = to(b0),
        x1 = to(a1),
        z1 = to(b1),
        stone = floorAt(a0, b0) === "s",
        base = h((x0 + x1) / 2, (z0 + z1) / 2) + y,
        roof = HX(ROOF[i % ROOF.length]);
      for (let b = b0; b < b1; b++)
        for (let a = a0; a < a1; a++) {
          if (stone) flat(to(a), to(b), to(a + 1), to(b + 1), base, mul(HX(0xb8b0a8), (a + b) % 2 ? 0.96 : 1.08));
          else
            for (let n = 0; n < 3; n++)
              flat(to(a), to(b) + (n * TILE) / 3, to(a + 1), to(b) + ((n + 1) * TILE) / 3, base, mul(WOOD, 0.95 + r() * 0.22)); // prettier-ignore
        }
      // (its edge, down to the ground)
      for (const [x, z, w, d] of [
        [(x0 + x1) / 2, z0, x1 - x0, 0.9],
        [(x0 + x1) / 2, z1, x1 - x0, 0.9],
        [x0, (z0 + z1) / 2, 0.9, z1 - z0],
        [x1, (z0 + z1) / 2, 0.9, z1 - z0],
      ])
        box(x, base - 1.5, z, w, 1.44, d, HX(0x8c847c));
      const plaster = mix(HX(0xf4e8d0), roof, 0.08);
      const piece = (x, z, turned, n) => {
        const W = turned ? [1.2, TILE] : [TILE, 1.2],
          thin = turned ? [1, TILE] : [TILE, 1],
          up = base - 0.05,
          pane = !stone || n % 2;
        solid.push(...[-2, 2].map(q => [x + (turned ? 0 : q), z + (turned ? q : 0), 1.7]));
        box(x, up, z, W[0], 2.6, W[1], HX(0x9c948c));
        if (n % 2 && pane) {
          // a window: what is under it, over it and either side of it
          box(x, up + 2.6, z, thin[0], 5, thin[1], plaster);
          box(x, up + 13.6, z, thin[0], WALL - 14.2, thin[1], plaster); // (it ends inside the beam)
          for (const q of [-1, 1])
            box(x + (turned ? 0 : q * 3), up + 7.6, z + (turned ? q * 3 : 0), turned ? 1.15 : 1.9, 6, turned ? 1.9 : 1.15, plaster); // prettier-ignore
          box(x, up + 7.4, z, turned ? 1.7 : 4.6, 0.5, turned ? 4.6 : 1.7, DARK);
          box(x, up + 7.9, z, turned ? 0.4 : 0.4, 5.7, 0.4, DARK);
        } else box(x, up + 2.6, z, thin[0], WALL - 3.2, thin[1], plaster);
        box(x, up + WALL - 1.2, z, turned ? 1.5 : TILE, 1.25, turned ? TILE : 1.5, DARK);
      };
      const post = (x, z) => box(x, base - 0.1, z, 1.9, WALL + 0.25, 1.9, DARK);
      for (let a = a0, n = 0; a < a1; a++, n++)
        for (const b of [b0, b1]) if (!open(a + 0.5, b, false)) piece(to(a + 0.5), to(b), false, n);
      for (let b = b0, n = 0; b < b1; b++, n++)
        for (const a of [a0, a1]) if (!open(a, b + 0.5, true)) piece(to(a), to(b + 0.5), true, n);
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) post(x, z); // prettier-ignore
      // the doorways: two posts, what lies across them, a mat
      for (const d of things("door").filter(d => d[1] >= a0 && d[1] <= a1 && d[2] >= b0 && d[2] <= b1)) {
        const [, x, z, w, turn] = d,
          half = (w * TILE) / 2;
        for (const q of [-1, 1]) {
          post(to(x) + (turn ? 0 : q * half), to(z) + (turn ? q * half : 0));
          solid.push([to(x) + (turn ? 0 : q * half), to(z) + (turn ? q * half : 0), 1]);
        }
        box(to(x), base + WALL - 2.6, to(z), turn ? 1.5 : half * 2, 2.45, turn ? half * 2 : 1.5, DARK);
        flat(to(x) - (turn ? 3 : 5), to(z) - (turn ? 5 : 3), to(x) + (turn ? 3 : 5), to(z) + (turn ? 5 : 3), base + 0.12, mul(roof, 0.8), 8); // prettier-ignore
      }
      // the roof, over the longer side
      const along = x1 - x0 >= z1 - z0,
        o = 3.4,
        X = [x0 - o, x1 + o],
        Z = [z0 - o, z1 + o],
        e = base + WALL - 1.4,
        top = e + 15,
        mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2,
        rows = 7;
      for (const s of [-1, 1])
        for (let j = 0; j < rows; j++) {
          // (row upon row of shingles, each a little over the next)
          const p = (u, v) => {
              const w = along ? (Z[1] - Z[0]) / 2 : (X[1] - X[0]) / 2,
                off = s * w * (1 - v),
                y = e + (top - e) * v;
              return along ? [u, y, mz + off] : [mx + off, y, u];
            },
            [u0, u1] = along ? X : Z,
            v0 = (j - (j ? 0.35 : 0)) / rows,
            v1 = (j + 1) / rows,
            lift = q => [q[0], q[1] + 0.55, q[2]],
            c = mul(roof, 0.86 + 0.05 * (j % 3) + 0.03 * j),
            q = [lift(p(u0, v0)), lift(p(u1, v0)), p(u1, v1), p(u0, v1)];
          if (along === s > 0) M.quad(...q, c);
          else M.quad(q[1], q[0], q[3], q[2], c);
        }
      // (its underside, and its two ends)
      const ends = along
        ? [[x0, z0, x0, z1, -1, 0], [x1, z1, x1, z0, 1, 0]] // prettier-ignore
        : [[x1, z0, x0, z0, 0, -1], [x0, z1, x1, z1, 0, 1]]; // prettier-ignore
      for (const [ax, az, bx, bz, nx, nz] of ends)
        M.tri([ax, e + 1.3, az], [bx, e + 1.3, bz], [(ax + bx) / 2, top - 1.4, (az + bz) / 2], plaster, 0, 0, [
          nx,
          0,
          nz,
        ]);
      box(mx, top - 0.5, mz, along ? X[1] - X[0] : 1.6, 1.2, along ? 1.6 : Z[1] - Z[0], mul(roof, 0.7));
    });
    // ---- the fences: posts and two rails, and a gate that stands open where a way goes through
    for (let b = 0; b <= N; b++)
      for (let a = 0; a <= N; a++)
        for (const turned of [false, true]) {
          if (!(wallAt(a, b) & (turned ? 8 : 1))) continue;
          if (floorAt(a, b) !== "." || floorAt(turned ? a - 1 : a, turned ? b : b - 1) !== ".") continue;
          const x = to(a + (turned ? 0 : 0.5)),
            z = to(b + (turned ? 0.5 : 0));
          if (open(a + (turned ? 0 : 0.5), b + (turned ? 0.5 : 0), turned)) continue;
          const y = Math.max(h(x, z), SEA - 1.2),
            c = mul(WOOD, 0.9 + r() * 0.2);
          solid.push(...[-2, 2].map(q => [x + (turned ? 0 : q), z + (turned ? q : 0), 1.3]));
          for (const q of [-1, 1])
            box(x + (turned ? 0 : q * TILE * 0.25), y - 1.6, z + (turned ? q * TILE * 0.25 : 0), 0.9, FENCE + 1.6, 0.9, mul(c, 0.82)); // prettier-ignore
          for (const v of [2.2, 4.6]) box(x, y + v, z, turned ? 0.5 : TILE, 0.8, turned ? TILE : 0.5, c);
        }
    for (const [, x, z, w, turn] of things("gate")) {
      const half = (w * TILE) / 2;
      for (const q of [-1, 1]) {
        const px = to(x) + (turn ? 0 : q * half),
          pz = to(z) + (turn ? q * half : 0),
          y = h(px, pz);
        solid.push([px, pz, 1.2]);
        box(px, y - 1, pz, 1.8, 11, 1.8, DARK);
        box(px, y + 10, pz, 2.6, 0.8, 2.6, mul(WOOD, 1.1));
        M.ball(px, y + 11.8, pz, 1, 1.1, 1, HX(0xf2c14a), { seg: 8, rows: 5, kind: 5 });
        // its leaf, turned back out of the way
        const lx = px + (turn ? 3.4 : 0),
          lz = pz + (turn ? 0 : 3.4);
        for (const v of [1.4, 3.4, 5.4]) box(lx, y + v, lz, turn ? 5.6 : 0.5, 0.8, turn ? 0.5 : 5.6, mul(WOOD, 1.05));
      }
    }
    // ---- the lessons: a round of stone with a picture on it, and a sign
    for (const L of PLACES) {
      const y = Math.max(h(L.x, L.z), h(L.x + L.r, L.z), h(L.x - L.r, L.z), h(L.x, L.z + L.r), h(L.x, L.z - L.r)) + (houseAt(L.x, L.z) >= 0 ? 0.3 : 0.12); // prettier-ignore
      M.lathe(L.x, L.z, [[L.r, y - 1.4], [L.r, y], [L.r - 1, y + 0.1]], 28, HX(0x8e8a94), { flat: true }); // prettier-ignore
      M.lathe(L.x, L.z, [[L.r - 1.4, y + 0.1], [L.r - 1.4, y + 0.16]], 28, HX(0xb4aeb8)); // prettier-ignore
      const px = (L.r * 1.25) / 9,
        ink = HX(INK[L.i % INK.length]);
      ART[L.i % ART.length].forEach((row, j) =>
        [...row].forEach((c, n) => {
          if (c === ".") return;
          const x = L.x + (n - 4.5) * px,
            z = L.z + (j - 4) * px;
          flat(x, z, x + px, z + px, y + 0.24, c === "a" ? ink : mul(ink, 0.55));
        }),
      );
      const sy = h(L.sx, L.sz) + 0.1;
      box(L.sx, sy - 1, L.sz, 0.9, 8, 0.9, DARK);
      box(L.sx, sy + 5.6, L.sz + 0.6, 7.4, 4.6, 0.6, mul(WOOD, 1.18));
      box(L.sx, sy + 5.2, L.sz + 0.6, 8, 0.5, 0.9, DARK);
      box(L.sx, sy + 10.1, L.sz + 0.6, 8, 0.5, 0.9, DARK);
      box(L.sx, sy + 7.1, L.sz + 1, 1.8, 1.8, 0.2, ink);
      solid.push([L.sx, L.sz, 1.2]);
    }
    // ---- the landing stage, and a lamp at its end
    for (let z = PIER[1]; z < PIER[2]; z += 2.6)
      box(PIER[0], 0.5, z, 15, 0.6, 2.62, mul(HX(0xb8885c), 0.84 + r() * 0.26));
    for (let z = PIER[1] + 10; z <= PIER[2]; z += 10)
      for (const q of [-1, 1])
        M.lathe(PIER[0] + q * 7.8, z, [[0.7, -9], [0.7, 3], [0.4, 3.5]], 7, HX(0x7a5638)); // prettier-ignore
    M.lathe(PIER[0] - 7, PIER[2] - 3, [[0.5, 1], [0.4, 12]], 6, DARK); // prettier-ignore
    M.ball(PIER[0] - 7, 13, PIER[2] - 3, 1.2, 1.4, 1.2, [1.1, 1, 0.8], { kind: 1, seg: 8, rows: 5 });
    solid.push([PIER[0] - 7, PIER[2] - 3, 1]);
    // ---- what grows, and what lies about
    for (const [kind, a, b, s, way, tint] of GREENHORN_MAP.things) {
      const x = to(a),
        z = to(b),
        y = h(x, z),
        hue = (way * 7) % 1;
      if (kind === "tree") {
        // (those one can fell are drawn by lessons.js)
        if (Math.hypot(a - 17, b - 48) > 9.5)
          K.leafy(M, x, z, s * 1.5, HX(parseInt(tint.slice(1), 16)), { y, leaves: 90 });
        solid.push([x, z, 1.9]);
      } else if (kind === "rock") {
        M.rock(x, z, 4.6 * s, 5.4 * s, mix(HX(0x9a948c), HX(0x8a7a70), hue), { y });
        solid.push([x, z, 4.4 * s]);
      } else if (kind === "bush")
        K.bush(M, x, z, 0.8 * s, HX(0x5aad4c), { y, leaves: 24, dots: hue < 0.4 ? HX(0xff8aa8) : null });
      else if (kind === "flower") K.flower(M, x, z, HX(parseInt(tint.slice(1), 16)), y);
      else if (kind === "grass") M.tuft(x, z, 1.8 * s, 5, mul(land, 0.72), { y, tip: mix(land, HX(0xf4f0a0), 0.4) });
    }
    LESSONS.build(M, solid);
    M.stands = solid;
    return {
      env: K.env(t, {
        isles: [[0, 0, 200, 0]], // (that there is foam at all; where, the water says itself)
        wat: HX(0x1f7fb0),
        wat2: HX(0x4cbccc),
        fog: [330, 1000, 0.95, 0],
      }),
      amb: "none",
    };
  };

  // ---- what there is to do
  const near = (x, z, r) => Math.hypot(A.st.me.x - x, A.st.me.z - z) < r;
  const offer = () => {
    const o = {},
      L = PLACES.find(L => near(L.x, L.z, L.r + 2) || near(L.sx, L.sz, 9)),
      act = LESSONS.offer();
    if (act) o.act = act;
    if (L)
      o[act ? "deck" : "act"] = ["Read the sign", () => H.toast(L.say, "Lesson " + (L.i + 1) + ": " + L.name)]; // prettier-ignore
    else if (!act && A.st.me.z > PIER[1] + 14) o.act = ["Sail back to the isles", () => AWAY.up()];
    return o;
  };
  const tick = dt => {
    T += dt;
    LESSONS.tick(dt);
    const i = houseAt(A.st.me.x, A.st.me.z);
    if (i >= 0 && (lid === null || lid === i || k < 0.02)) lid = i;
    k = Math.max(0, Math.min(1, k + (i >= 0 && i === lid ? dt : -dt) * 3.4));
  };
  const scene = (s, out) => {
    s.env = Object.assign({}, s.env, { isles: [[0, 0, 200, 0]] });
    LESSONS.scene(s, out);
    s.mons.push(afloat(BOAT[0], BOAT[1], 0));
    out.lamp([PIER[0] - 7, 13, PIER[2] - 3], 18, [1, 0.8, 0.5], 0.25);
    if (k > 0.01 && lid !== null) {
      const [a0, b0, a1, b1] = HOUSES[lid],
        w = (to(a1) - to(a0)) / 2,
        d = (to(b1) - to(b0)) / 2,
        x = (to(a0) + to(a1)) / 2,
        z = (to(b0) + to(b1)) / 2,
        q = smooth(0, 1, k);
      s.cut = {
        c: [x, z, 1, 0],
        a: [w - 1.1, d - 1.1, w + 4.2, d + 4.2],
        b: [h(x, z) + 0.1, WALL + 0.2, q, 0],
        d: 0.01,
      };
    }
  };

  // ---- the raft that goes there, at the landing stage of every island that has one (`raft` in made.js); the first of them is Sir Trimley's (locals.js). Should there be none, as when an island had no room, it lies at Loose End: nobody is ever shut out
  const ports = () => {
      // (a friend's island on my chart keeps its raft to itself: he doesn't move away because of it. Over at a friend's, all there is is theirs)
      const lent = TOGETHER.visiting() ? [] : FLEET.out().map(i => i.id);
      const L = B3_ISLES.L.filter(i => i.made && i.made.raft && !lent.includes(i.id));
      return L.length ? L : B3_ISLES.L.filter(i => i.id === "loose");
    },
    berths = new Map(),
    wet = (i, u, v) => {
      const [x, z] = B3_ISLES.from(i, [u, v]);
      return B3_ISLES.h(x, z) < SEA - 1.6;
    },
    // where it floats, beside the stage and across from Captain Bill's; where one steps on to it; and its ferryman's place, on dry land by the foot of the stage
    berth = i => {
      const key = [i.x, i.z, i.r, i.end, i.dock].join();
      let q = berths.get(i.id);
      if (q && q.key === key && q.map === i.map) return q;
      const dry = u => {
        const [x, z] = B3_ISLES.from(i, [u, -19]);
        return B3_ISLES.h(x, z) > SEA + 2;
      };
      let u = i.lay ? i.quay : i.r * 0.8,
        v = i.r * 1.1;
      while (u < i.end + 30 && ![-13, 0, 13].every(a => [-14, -28].every(b => wet(i, u + a, b)))) u++;
      while (v > 0 && !dry(v)) v--;
      q = { key, map: i.map, i, raft: B3_ISLES.from(i, [u, -21]), at: B3_ISLES.from(i, [Math.min(u, i.end - 3), 0]), man: B3_ISLES.from(i, [v - 4, -19]), yaw: Math.atan2(i.dx, i.dz) }; // prettier-ignore
      berths.set(i.id, q);
      return q;
    };
  const afloat = (x, z, yaw) =>
    H.thing("ghraft", "raft", A.b3.trs([x, SEA - 0.9 + Math.sin(T * 1.1) * 0.22, z], yaw, [0.78, 0.78, 0.78], Math.sin(T * 0.9) * 0.025)); // prettier-ignore
  const door = (s, out, t) => {
    T = t;
    const m = A.st.me;
    for (const i of ports()) {
      const { raft, yaw } = berth(i);
      if (Math.hypot(raft[0] - m.x, raft[1] - m.z) > 340) continue;
      s.mons.push(Object.assign(afloat(raft[0], raft[1], yaw), { who: "ghraft" + i.id }));
      out.lamp([raft[0] + Math.sin(yaw) * 10, SEA + 7, raft[1] + Math.cos(yaw) * 10], 16, [1, 0.8, 0.5], 0.25);
    }
    // (whoever knew the way from Loose End is told once where it is now)
    const S = mine(),
      to = ports()[0],
      was = B3_ISLES.L.find(i => i.id === "loose");
    if (S.moved || TOGETHER.visiting() || !was || !to || to === was) return;
    if (!(S.come || (H.S.locals && H.S.locals.knight && H.S.locals.knight.met))) return void (S.moved = 1);
    const q = berth(was).at;
    if (!near(q[0], q[1], 30)) return;
    S.moved = 1;
    H.toast(
      "Sir Trimley has moved to " + to.name + ", and the way to " + NAME + " with him. Captain Bill can take you.",
    );
  };

  return AWAY.add({
    id: "greenhorn",
    NAME,
    FOLK,
    mine,
    spot: [PIER[0], 214],
    face: Math.PI,
    view: [0, 0.62, 1.5],
    wide: 176,
    edge: 262,
    style: {
      prompt:
        "An old island of first lessons. Everybody arrives with nothing and leaves handy. Plain homespun, a good pair of boots, everything a little too new. No magic showing yet.",
      // (what they do is in lessons.js: luck, fit and learn)
      values: {
        handy: "Wood, fish and ore come more easily",
        sturdy: "More health to lose",
        curious: "Every lesson teaches a little more",
      },
      like: {
        handy: { handy: 6, sturdy: 3, curious: 3 },
        daring: { handy: 3, sturdy: 6, curious: 3 },
        stormy: { handy: 2, sturdy: 6, curious: 4 },
        dreamy: { handy: 3, sturdy: 3, curious: 6 },
        dozy: { handy: 3, sturdy: 5, curious: 4 },
        unbothered: { handy: 4, sturdy: 5, curious: 3 },
        eager: { handy: 4, sturdy: 3, curious: 5 },
        attentive: { handy: 5, sturdy: 2, curious: 5 },
        grand: { handy: 3, sturdy: 5, curious: 4 },
      },
      cut: {
        part: { top: "shirt", print: "none", pattern: "plain", jacket: "vest", legs: "trousers", shoes: "boots", hat: "straw", neck: "bandana", glasses: "none", back2: "pack", glow: "none" }, // prettier-ignore
        colour: { top: "#f0e4c8", trim: "#c89c5c", jacket: "#7c9c4c", legs: "#7c5c3c", shoes: "#5c4028", soles: "#3c2818", hat: "#e8c870", metal: "#c89c5c" }, // prettier-ignore
      },
      hat: "h_straw",
    },
    start: q => {
      H = q;
      A = q.api;
      LESSONS.start(q);
      FIGURE.start(q);
    },
    begin: first => {
      lid = null;
      k = 0;
      LESSONS.begin();
      if (!first) return;
      H.toast("Click where you want to go. Sir Trimley is waiting in the house.", NAME);
      H.log("Went over on the raft to " + NAME + ".");
    },
    sub: () => {
      const m = A.st.me,
        L = PLACES.slice().sort((p, q) => Math.hypot(p.x - m.x, p.z - m.z) - Math.hypot(q.x - m.x, q.z - m.z))[0];
      return m.z > PIER[1] + 10 ? "The landing stage" : L.name;
    },
    // where somebody may stand: on land, and in no wall
    dry: (x, z) => inside(from(x), from(z)) && h(x, z) > -1 && !(flagAt(from(x), from(z)) & 6),
    at: () => ports().some(i => near(...berth(i).at, 12)) && WAY,
    WAY,
    ports,
    berth,
    // (for what is built on it: the map, and how its tiles lie)
    LESSONS: PLACES,
    HOUSES,
    houseAt,
    land: { to, from, wallAt, open, flagAt, h },
    // the pointer is the lessons' own there (lessons.js)
    pointer: true,
    drive: (...a) => LESSONS.drive(...a),
    end: () => LESSONS.end(),
    offer,
    tick,
    scene,
    door,
    eye: () => null,
  });
})();
