// The captain's cabin, behind the door under the wheel of any ship with a deck: a place of its own (away.js), looked at from where its fourth wall would be, as one looks into a doll's house. Windows over the stern with the sea going up and down in them, a desk with a chart, a bunk, a seat under the windows, a lantern that hangs straight while everything else doesn't, and a shelf for what one has done.
// It is made as one goes in, in the ship's own paint. While one is in it she lies where she is. Every ship has the same one, so two friends who go below, each in their own, meet. Author: wingnut
"use strict";
const CABIN = (() => {
  const TAU = Math.PI * 2,
    { mix, mul, norm } = b3,
    HX = b3.hex,
    W = 80,
    D = 54,
    TALL = 31,
    SEAT = [0, -20.6],
    BED = [30, -4],
    DESK = [-22, -9],
    EXIT = [0, 24],
    NAME = "The captain's cabin";
  let H = null,
    A = null,
    T = 0,
    rest = null, // where one sits or lies: {x, z, act, yaw}
    was = null, // how it was on deck
    lantern = null,
    view = null,
    hours = "";
  const DAY = { top: 0x5cb8ec, low: 0xd8f0f8, sea: 0x1f7cb0, sea2: 0x2f98c4 },
    DUSK = { top: 0x7c5ca8, low: 0xf8a880, sea: 0x3c5c94, sea2: 0x6c6ca8 },
    NIGHT = { top: 0x0a1130, low: 0x1c2950, sea: 0x08132c, sea2: 0x112044 };
  B3_ARENAS.TOD.cabin = {
    sun: norm([0.25, 0.8, 0.6]),
    sunC: [0.34, 0.27, 0.2],
    sky: [0.44, 0.39, 0.38],
    gnd: [0.34, 0.25, 0.2],
    top: HX(0x0c0809),
    mid: HX(0x120c0c),
    low: HX(0x181010),
    fogC: HX(0x120c0c),
    cloud: HX(0x181010),
    cloud2: HX(0x181010),
    fog: [500, 1200, 0, 0],
    wat: [0.1, 0.3, 0.5],
    wat2: [0.2, 0.5, 0.7],
    day: 0.5,
    wind: 0.2,
  };
  B3_ARENAS.A.cabin = (M, t) => {
    const hue = BOATS.hues(was ? was.o : { kind: "sloop", look: {} }),
      r = b3.rnd(41),
      [WOOD, TAR, PALE, BAND, , , GOLD] = hue.map(c => HX(parseInt(c.slice(1), 16))),
      RED = mix(BAND, HX(0x8c2c34), 0.25),
      CREAM = HX(0xf4e8d0),
      box = (x, y, z, w, h, d, c, kind = 0, yaw = 0) => M.box(x, y, z, w, h, d, c, kind, 0, yaw);
    // the floor: boards from the door to the stern
    for (let i = 0; i < 20; i++)
      box(-W / 2 + (i + 0.5) * (W / 20), -1, 0, W / 20 - 0.14, 1, D, mul(PALE, 0.78 + r() * 0.24));
    // (dark behind it all, or the day would come in between the planks)
    const DARK = HX(0x1c1210),
      sheet = (...P) => M.quad(...P, DARK);
    sheet([-70, -1.2, 60], [70, -1.2, 60], [70, -1.2, -D / 2 - 1], [-70, -1.2, -D / 2 - 1]);
    for (const q of [-1, 1]) {
      const X0 = q * (W / 2 + 1.2),
        X1 = q * (W / 2 + 8);
      M.sides([[X0, -2, 60], [X0, -2, -D / 2 - 2], [X1, 70, -D / 2 - 2], [X1, 70, 60]], DARK, DARK); // prettier-ignore
      M.sides([[X0 - q * 3, -2, -D / 2 - 1.2], [q * 130, -2, -D / 2 - 1.2], [q * 130, 90, -D / 2 - 1.2], [X0 - q * 3, 90, -D / 2 - 1.2]], DARK, DARK); // prettier-ignore
    }
    M.sides([[-60, 24.4, -D / 2 - 1.5], [60, 24.4, -D / 2 - 1.5], [60, 120, -D / 2 - 1.5], [-60, 120, -D / 2 - 1.5]], DARK, DARK); // prettier-ignore
    M.sides([[-60, -30, -D / 2 - 1.5], [60, -30, -D / 2 - 1.5], [60, 10, -D / 2 - 1.5], [-60, 10, -D / 2 - 1.5]], DARK, DARK); // prettier-ignore
    // the walls lean out a little toward the top, as her sides do, with a panel of her band below and planks over it
    for (const q of [-1, 1]) {
      const at = y => q * (W / 2 + y * 0.09);
      for (let i = 0; i < 9; i++) {
        const y0 = (i * TALL) / 9,
          y1 = ((i + 1) * TALL) / 9 - 0.12,
          c = mul(i < 3 ? BAND : WOOD, 0.82 + r() * 0.22),
          P = [[at(y0), y0, D / 2], [at(y0), y0, -D / 2], [at(y1), y1, -D / 2], [at(y1), y1, D / 2]]; // prettier-ignore
        M.quad(...(q < 0 ? P : P.reverse()), c);
      }
      for (let k = 0; k < 5; k++) {
        const z = -D / 2 + 3 + k * 12;
        for (let i = 0; i < 6; i++)
          box(at((i * TALL) / 6) - q * 0.6, (i * TALL) / 6, z, 1.5, TALL / 6, 1.7, mul(TAR, 1.15));
      }
      box(at(11) - q * 0.5, 10.4, 0, 1, 0.9, D, GOLD);
    }
    // the stern: three windows in gold, wood about them
    const back = -D / 2,
      SILL = 10.5,
      HIGH = 13,
      X = [-24, 0, 24],
      w = 17;
    box(0, 0, back - 0.7, W, SILL, 1.4, mul(BAND, 0.95));
    for (let i = 0; i < 4; i++)
      box(0, SILL + HIGH + i * 1.9, back - 0.7, W + 5, 1.8, 1.4, mul(WOOD, 0.86 + 0.07 * (i % 2)));
    for (const [a, b] of [[-W / 2 - 3, X[0] - w / 2], [X[0] + w / 2, X[1] - w / 2], [X[1] + w / 2, X[2] - w / 2], [X[2] + w / 2, W / 2 + 3]]) box((a + b) / 2, SILL, back - 0.7, b - a, HIGH, 1.4, mul(WOOD, 0.95)); // prettier-ignore
    for (const x of X) {
      for (const u of [-w / 2, -w / 6, w / 6, w / 2]) box(x + u, SILL, back + 0.1, 0.7, HIGH, 0.7, GOLD);
      for (const y of [0, HIGH / 2, HIGH - 0.6]) box(x, SILL + y, back + 0.1, w + 0.6, 0.7, 0.7, GOLD);
      // curtains, tied to the sides
      for (const q of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const y = SILL + HIGH + 1 - i * 3.1,
            k = [1, 0.85, 0.62, 0.5, 0.62][i];
          box(
            x + q * (w / 2 + 0.6 - k * 1.5),
            y - 3,
            back + 1.2,
            3.2 * k + 1,
            3.2,
            1.3,
            mul(RED, 0.9 + 0.12 * (i % 2)),
            8,
          );
        }
      box(x, SILL + HIGH + 0.6, back + 1.3, w + 7, 0.8, 0.8, GOLD);
    }
    // beams overhead, only toward the stern: from where one looks they would hide everything
    for (let k = 0; k < 3; k++) box(0, TALL - 1.6, -D / 2 + 4 + k * 9, W + 5, 1.8, 2, mul(TAR, 1.1));
    // the seat under the windows, and its cushions
    box(0, 0, back + 4, 52, 4.6, 6, mul(WOOD, 0.9));
    for (let i = -2; i < 3; i++) box(i * 8.6, 1, back + 7.05, 6.6, 2.6, 0.3, mul(PALE, 0.9));
    box(0, 4.6, back + 4, 52, 1.2, 6, RED, 8);
    for (const [x, c] of [[-22, CREAM], [-13, GOLD], [14, BAND], [22, CREAM]]) M.ball(x, 7.8, back + 2.6, 3, 2.6, 1.6, c, { seg: 10, rows: 7, kind: 8 }); // prettier-ignore
    // the bunk: a box with a drawer, a quilt in squares, a pillow
    {
      const [x, z] = BED;
      box(x + 1, 0, z, 16, 5, 34, mul(WOOD, 0.88));
      for (const q of [-1, 1]) {
        box(x - 7.1, 1.2, z + q * 8, 0.4, 2.8, 13, mul(PALE, 0.92));
        M.ball(x - 7.6, 2.6, z + q * 8, 0.5, 0.5, 0.5, GOLD, { seg: 7, rows: 5 });
        box(x + 1, 5, z + q * 16.6, 16, q < 0 ? 7 : 3, 0.9, mul(TAR, 1.2));
      }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) box(x - 5 + i * 4, 5, z - 5.6 + j * 3.3, 3.96, 1.3, 3.26, [CREAM, BAND, RED, GOLD][(i + j * 3) % 4], 8); // prettier-ignore
      M.ball(x + 1, 6.6, z - 12, 6, 1.7, 3, CREAM, { seg: 12, rows: 7, kind: 8 });
    }
    // the desk: a chart held down by what was to hand, a candle, a globe beside it
    {
      const [x, z] = DESK;
      box(x, 7.2, z, 24, 1, 12, mul(PALE, 0.95));
      for (const u of [-9.6, 9.6]) box(x + u, 0, z, 3.4, 7.2, 10, mul(WOOD, 0.85));
      M.quad(
        [x - 7.5, 8.3, z + 4.4],
        [x + 5.5, 8.3, z + 4],
        [x + 5.8, 8.3, z - 4],
        [x - 7.2, 8.3, z - 4.4],
        HX(0xe8d8b0),
      );
      for (const [u, v, k, c] of [[-4, 1, 1.5, 0x6cae5c], [-1, -1.6, 1, 0xd8b878], [1.6, 1.8, 0.8, 0x8c6c5c], [3.6, -1, 1.1, 0x6cae5c], [-5.4, -2.2, 0.8, 0xf0f4f8]]) M.lathe(x + u, z + v, [[k, 8.34], [k, 8.42]], 9, HX(c)); // prettier-ignore
      M.lathe(
        x + 9,
        z - 3,
        [
          [1.5, 8.2],
          [1.5, 8.6],
          [0.5, 8.8],
        ],
        9,
        GOLD,
      );
      M.lathe(
        x + 9,
        z - 3,
        [
          [0.55, 8.6],
          [0.5, 11.6],
        ],
        8,
        CREAM,
      );
      M.ball(x + 9, 12.4, z - 3, 0.4, 0.8, 0.4, HX(0xffd068), { seg: 7, rows: 6, kind: 1 });
      box(x - 9, 8.2, z + 2.6, 3.4, 1.1, 4.6, BAND, 0, 0.3);
      box(x - 9.2, 9.3, z + 2.4, 3, 0.9, 4.2, RED, 0, -0.1);
      box(x - 1, 0, z + 11.6, 6.4, 4.8, 6, mul(WOOD, 0.95));
      box(x - 1, 4.8, z + 11.6, 6.6, 0.8, 6.2, RED, 8);
      const g = [x + 18, z + 3];
      M.lathe(
        ...g,
        [
          [3, 0],
          [2.6, 0.7],
          [0.6, 1.2],
          [0.6, 5],
        ],
        10,
        mul(WOOD, 0.8),
      );
      M.ball(g[0], 9, g[1], 4, 4, 4, (v, u) => (Math.sin(u * 19 + v * 7) + Math.sin(v * 13 - u * 11) > 0.55 ? HX(0x7cb45c) : HX(0x3c8cbc)), { seg: 16, rows: 11 }); // prettier-ignore
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        M.ball(g[0] + Math.cos(a) * 4.5, 9 + Math.sin(a) * 4.5, g[1], 0.3, 0.3, 0.3, GOLD, { seg: 5, rows: 4 });
      }
    }
    // a round rug, and the shelf on the left
    for (const [k, c, y] of [[12, BAND, 0.06], [10.4, CREAM, 0.12], [9.4, RED, 0.18], [4.6, GOLD, 0.24], [3.6, BAND, 0.3]]) for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, b = ((i + 1) / 30) * TAU; M.tri([4, y, 9], [4 + Math.cos(b) * k, y, 9 + Math.sin(b) * k], [4 + Math.cos(a) * k, y, 9 + Math.sin(a) * k], c, 8, 0, [0, 1, 0]); } // prettier-ignore
    for (const y of [13, 21.5]) {
      box(-W / 2 + 3, y, 2, 6, 0.8, 27, mul(PALE, 0.86));
      for (const z of [-9, 13]) box(-W / 2 + 1.4, y - 2, z, 2, 2, 1, mul(TAR, 1.1));
    }
    let z = 9.4;
    for (let i = 0; i < 9; i++) {
      const k = 1 + r() * 0.9;
      box(
        -W / 2 + 2.6,
        22.3,
        z,
        3.6,
        3.6 + r() * 1.8,
        k - 0.1,
        [RED, BAND, CREAM, GOLD, mul(WOOD, 0.8)][(r() * 5) | 0],
      );
      z -= k;
    }
    return { env: Object.assign({}, t) };
  };
  // ---- the lantern, and what is outside: both go their own way
  const things = () => {
    if (!lantern) {
      const M = new B3Mesh(),
        dark = HX(0x4c5464);
      M.seed = b3.rnd(3);
      M.lathe(0, 0, [[0.18, -8], [0.18, 0]], 6, HX(0xb89c74)); // prettier-ignore
      M.lathe(0, 0, [[0.4, -7.6], [2.4, -8.8], [2.4, -9.3]], 10, dark); // prettier-ignore
      M.lathe(0, 0, [[1.8, -13.2], [2, -11.4], [1.8, -9.3]], 10, HX(0xffd470), { kind: 1 }); // prettier-ignore
      M.lathe(0, 0, [[1.6, -14.4], [2.4, -13.9], [2.4, -13.2]], 10, dark); // prettier-ignore
      for (let i = 0; i < 4; i++)
        M.box(Math.cos(i * 1.571) * 2.1, -13.3, Math.sin(i * 1.571) * 2.1, 0.3, 4.1, 0.3, dark);
      lantern = A.R.mesh(new Float32Array(M.v));
    }
    const like = H.dark() ? "night" : A.st.tod === "eve" || A.st.tod === "dusk" || hours === "dusk" ? "dusk" : "day";
    if (!view || view.like !== like) {
      const M = new B3Mesh(),
        c = { day: DAY, dusk: DUSK, night: NIGHT }[like],
        q = (y0, y1, a, b, z = 0) =>
          M.quad([-95, y0, z], [95, y0, z], [95, y1, z], [-95, y1, z], [a, a, b, b], 1, 0, [0, 0, 1]);
      q(16.4, 44, HX(c.low), HX(c.top));
      q(9, 16.5, HX(c.sea2), mix(HX(c.sea2), HX(c.low), 0.35), 0.1);
      q(-14, 9.1, HX(c.sea), HX(c.sea2), 0.1);
      // an island, far off
      for (const [x, k, y] of [[-34, 9, 2.6], [-26, 6, 1.8], [30, 7, 2.2]]) M.ball(x, 16.3, 0.4, k, y, 0.3, mix(HX(c.sea), HX(c.low), 0.4), { seg: 12, rows: 6, kind: 1 }); // prettier-ignore
      if (view) A.R.drop(view.m);
      view = { like, m: A.R.mesh(new Float32Array(M.v)) };
    }
    return view;
  };
  // ---- going below, and up again
  const enter = () => {
    if (AWAY.on || !H.g.aboard || H.g.line) return;
    was = { o: H.ship() };
    AWAY.go(place);
  };
  const place = AWAY.add({
    id: "cabin",
    NAME,
    FOLK: {},
    mine: () => H.S.cabin || (H.S.cabin = {}),
    spot: [0, 17],
    face: Math.PI,
    view: [0, 0.3, 1],
    wide: 60,
    edge: 88,
    start: h => {
      H = h;
      A = h.api;
    },
    begin: () => {
      const g = H.g,
        m = A.st.me;
      // (ashore, as far as anybody asks: a page that is shut here is opened on the beach)
      Object.assign(was || (was = {}), { aboard: g.aboard, ship: m.ship });
      AWAY.kept.at = [4, 24];
      g.aboard = false;
      m.deck = m.ship = null;
      rest = null;
      hours = A.st.tod === "cabin" ? "" : A.st.tod;
      if (!H.S.cabin.said) {
        H.S.cabin.said = 1;
        H.log("Went below, and had the cabin to myself.");
      }
    },
    end: () => {
      rest = null;
    },
    // (once the sea is there again: on deck, where one was)
    home: () => {
      const g = H.g;
      if (was && was.aboard) {
        g.aboard = true;
        A.st.me.ship = was.ship;
      }
      was = null;
    },
    showing: false,
    sub: () => (H.ship ? "Below" : ""),
    dry: () => true,
    at: () => null,
    door: () => {},
    luck: () => 1,
    offer: () => {
      const m = A.st.me,
        by = (p, d) => Math.hypot(m.x - p[0], m.z - p[1]) < d;
      if (rest) return { act: ["Get up", () => up()] };
      if (by(EXIT, 9)) return { act: ["On deck", () => AWAY.up()] };
      if (by([SEAT[0], SEAT[1] + 5], 10) || (Math.abs(m.x) < 26 && m.z < -13)) return { act: ["Sit by the window", () => lie({ x: Math.max(-20, Math.min(20, m.x)), z: SEAT[1] - 0.2, y: 5.7, act: "sit", yaw: 0 })] }; // prettier-ignore
      if (by([BED[0] - 8, BED[1]], 11))
        return { act: ["Lie down", () => lie({ x: BED[0] + 1, z: BED[1] - 1, act: "sleep", yaw: -Math.PI / 2 })] };
      if (by([DESK[0], DESK[1] + 7], 12)) return { act: ["Look at the chart", () => H.show("map")] };
      return {};
    },
    tick: (dt, moved) => {
      T += dt;
      const m = A.st.me;
      if (!rest) return;
      if (moved) return up();
      m.x = rest.x;
      m.z = rest.z;
      m.y = rest.y === undefined ? A.high(m.x, m.z, 9) : rest.y;
      m.act = rest.act;
      m.actK = 1;
      m.stop = false;
      m.yaw = m.want = rest.yaw;
    },
    scene: (s, out) => {
      const V = A.b3,
        v = things(),
        roll = Math.sin(T * 0.62) * 0.022,
        lift = Math.sin(T * 0.47 + 1) * 0.9;
      s.world = s.world.slice();
      s.world.push({ m: v.m, M: V.trs([0, lift, -D / 2 - 11], 0, [1, 1, 1], 0, roll) });
      const L = [2, TALL - 0.6, -2],
        a = Math.sin(T * 1.05) * 0.075,
        b = Math.sin(T * 0.8 + 2) * 0.05;
      s.world.push({ m: lantern, M: V.trs(L, 0, [1, 1, 1], a, b) });
      const p = [L[0] - Math.sin(b) * 11, L[1] - 11, L[2] + Math.sin(a) * 11];
      out.lamp(p, 74, [1.4, 1.0, 0.58], 0.62 + 0.04 * Math.sin(T * 9));
      out.lamp(
        [DESK[0] + 9, 13, DESK[1] - 2],
        26,
        [1.5, 0.95, 0.4],
        0.8 + 0.08 * Math.sin(T * 11) + 0.05 * Math.sin(T * 17),
      );
      if (v.like !== "night")
        out.lamp([0, 17, -D / 2 + 9], 46, v.like === "day" ? [0.75, 0.95, 1.1] : [1.2, 0.7, 0.55], 0.7);
      // light on the water, going by
      for (let k = 0; k < 34; k++) {
        const u = ((k * 0.618 + T * 0.012 * (1 + (k % 3))) % 1) * 2 - 1,
          y = -2 + ((k * 0.382) % 1) * 17;
        out.dot([u * 52, y + lift + Math.sin(T * 1.3 + k) * 0.3, -D / 2 - 10.4], 0.26 + 0.16 * Math.sin(T * 2 + k * 2.4), [0.92, 0.98, 1], v.like === "night" ? 0.3 : 0.6, { s: 1 }); // prettier-ignore
      }
      // what one has done, small, on the shelf
      const F = [
        ["f_duck", ((H.S.rowed || {}).won || 0) > 0],
        ["f_dragon", ((H.S.sky || {}).best || 0) > 0],
        ["f_angler", !!H.S.below],
        ["f_seraph", !!H.S.above],
        ["d_chest", ((H.S.sunk || {}).got || []).length > 2],
      ];
      F.forEach(([n, got], k) => got && s.mons.push(H.thing("cb" + k, n, V.trs([-W / 2 + 3.4, n[0] === "d" ? 15 : 14.4, 12.5 - k * 5.4], Math.PI / 2, Array(3).fill(n[0] === "d" ? 0.62 : 0.58))))); // prettier-ignore
      s.mons.push(H.thing("cbg", "w_gramophone", V.trs([-33, 0, -20], 0.7, [0.8, 0.8, 0.8])));
    },
    // from where the wall would be. She rides at anchor: so does this, a little
    eye: () => {
      const m = A.st.me,
        tall = innerWidth < innerHeight,
        k = tall ? 1.24 : 1,
        x = m.x * (tall ? 0.72 : 0.34),
        s = Math.sin(T * 0.62) * 0.5;
      return {
        eye: [x * 0.8 + s, 31 + Math.sin(T * 0.47) * 0.35, 72 * k],
        to: [x + s * 0.4, 10.5, -8],
        fov: tall ? 0.74 : 0.69,
        focus: 72 * k,
      };
    },
  });
  const lie = q => {
    rest = q;
    A.st.me.path = null;
    SOUND.pop();
  };
  const up = () => {
    const m = A.st.me;
    if (!rest) return;
    if (rest.act === "sleep") [m.x, m.z] = [BED[0] - 11, BED[1]];
    else m.z = SEAT[1] + 7.5;
    rest = null;
    m.act = "";
    m.actK = 0;
    m.y = A.high(m.x, m.z, 3);
  };
  return {
    enter,
    place,
    // below, and she has me aboard
    get aboard() {
      return AWAY.id === "cabin" && !!was && !!was.aboard;
    },
  };
})();
