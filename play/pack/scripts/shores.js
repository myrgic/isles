// How the land lies on the nine islands people live on, but for Hearth. Each is its own idea and has its own function; none is a round with something at the back (docs/ISLAND_STUDY.md, "No two alike"). All of it from the middle of the island, as [u: toward the water before its stage, v: across that].
//   place   where things stand (over PLAN, land2.js): a name: [u, v]; props, signs, folk, ways as the plan has them; leave out what stays
//   s(u, v)       how far inside the shore, in units; below 0 out in the water
//   y(u, v, s, q) how high it is. q: {flat: as the island was before, noise}
//   ways    what is cut into the land: {p: [[u, v, height], ...], w, under, high}
//   planks  bridges: [[u, v], [u, v], half as wide]
//   grass(s, y, u, v)  0 to 1, how green it is there; berth: from where on the stage is looked for
// What each is built of besides (columns, bergs, crystals ...) is at the end: SHORES.dress. Author: wingnut.
"use strict";
const SHORES = (() => {
  const { sin, cos, hypot, atan2, max, min, abs, PI, floor } = Math,
    TAU = PI * 2,
    clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    hash = (x, z) => {
      const s = sin(x * 127.1 + z * 311.7) * 43758.5453;
      return s - floor(s);
    },
    noise = (x, z) => {
      const i = floor(x),
        j = floor(z),
        u = x - i,
        v = z - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v);
      return ((hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b) * 2 - 1; // prettier-ignore
    },
    rag = (u, v, k = 1) => k * (6 * noise(u / 42, v / 42) + 3 * noise(u / 16 + 4, v / 16)),
    // from the water over the sand to where grass begins; q < 0: down to the ground of the sea
    beach = q =>
      q > 0 ? 0.1 + 1.5 * sm(0, 20, q) + 1.9 * sm(16, 52, q) : max(-11, 0.13 * q - (q < -34 ? (-34 - q) * 0.2 : 0)),
    // rock that stands in the sea: nothing before it but water
    sheer = q => (q > 0 ? 0 : max(-11, 0.9 * q)),
    line = (u, v, L) => {
      let d = 1e9;
      for (let k = 1; k < L.length; k++) {
        const [p, q] = [L[k - 1], L[k]],
          a = q[0] - p[0],
          b = q[1] - p[1],
          t = clamp(((u - p[0]) * a + (v - p[1]) * b) / (a * a + b * b));
        d = min(d, hypot(u - p[0] - a * t, v - p[1] - b * t) - (p[2] || 0) - ((q[2] || 0) - (p[2] || 0)) * t);
      }
      return d;
    },
    round = (L, u, v) => max(...L.map(([a, b, r]) => r - hypot(u - a, v - b))),
    P = (a, r, y) => [cos(a) * r, sin(a) * r, y], // (0: toward the water)
    turn = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n));

  const ALL = {
    // ---- Palm Cay: a ring of sand, and the sea inside it. One comes in between two stones that lean toward each other
    palm: {
      dock: 1.2,
      place: {
        WRECK: [-62, 122], SHADE: [-198, -52], BALL: [-178, 40],
        props: [["w_surfboard", -70, -206, 1.1, 0.4], ["w_deckchair", -190, -84, 1, 1.0], ["w_hammock", -218, 4, 1.15, 0.9], ["w_castle", 30, 186, 0.62, 0.3], ["w_drums", -150, 8, 0.85, 2.2]],
        signs: [["The wreck", -94, 142], ["The ball", -160, 62]],
        ways: [[[-122, 0], [-160, 4], [-196, -40]], [[-140, 6], [-160, 70], [-120, 140], [-60, 172]], [[-160, 4], [-150, -90], [-90, -170], [0, -186]]],
        clear: [[-62, 122, 28], [-198, -52, 20], [-178, 40, 25], [30, 186, 10], [-70, -206, 8], [-190, -84, 8], [-150, 8, 9]],
        folk: [[-158, -26], [-190, 84]],
      },
      s: (u, v) => {
        const r = hypot(u * 0.97, v),
          a = abs(atan2(v, u)),
          w = 27 + 40 * sm(1.95, 2.7, a) + 7 * sin(atan2(v, u) * 5 + 1);
        // the way in, and a second one that only a rowboat takes
        return min(w - abs(r - 178), hypot(u - 178, v) - 74, 8 + hypot(u - 30, v + 176) - 22) + rag(u, v, 0.8);
      },
      y: (u, v, s) => {
        const y = beach(s);
        return hypot(u, v) < 178 ? max(y, -8.5) + (hypot(u - 30, v + 176) < 34 ? 0 : 0) : y;
      },
      berth: -150,
      ways: [],
      planks: [[[52, -182], [2, -186], 5]],
      grass: (s, y, u, v) => sm(20, 32, s + 5 * noise(u / 20, v / 20)),
      grow: { palm: 74, bush: 26, tuft: 200, flower: 40 },
      nook: [96, -164],
      great: [[158, 92, 24, 20, 78, -0.5, 0.3], [168, -94, 22, 18, 66, 0.4, 0.3], [180, 112, 12, 10, 24, 0.3, 0], [186, -116, 10, 8, 18, 1.3, 0]],
    },

    // ---- Pinewood: one mountain with a wood on it, that goes up in steps to where the light comes down
    pine: {
      dock: 5.6,
      place: {
        CAMP: [70, -96], RANGE: [104, 160], BEAM: [-66, 6],
        props: [["w_telescope", -62, -22, 1, 2.0], ["w_bench", 40, 30, 0.95, 2.6], ["w_mushroom", 60, 66, 1.2, 0], ["w_mushroom", 42, 86, 0.96, 1], ["w_mushroom", 76, 88, 0.84, 2], ["w_mushroom", 40, 58, 1.08, 3], ["w_gnome", 58, 78, 0.5, 0.8]],
        signs: [["The camp", 74, -58], ["Archery", 92, 138]],
        ways: [[[130, 0], [84, 0], [60, 14], [36, 34]], [[84, 0], [78, -40], [72, -78]], [[84, 0], [92, 60], [100, 128]]],
        clear: [[70, -96, 26], [104, 160, 14], [104, 130, 18], [104, 104, 20], [104, 76, 20], [104, 48, 20], [58, 74, 28], [-66, 6, 16]],
        folk: [[52, -30], [92, -66], [84, 120]],
      },
      s: (u, v) => 205 * (1 - hypot((u + 14) / 158, (v + 6) / 232)) * 0.86 + rag(u, v, 1.4) + 10 * sin(v / 31 + 1),
      y: (u, v, s) => {
        const low = s > 0 ? beach(s) + 3.4 * sm(26, 56, s) : beach(s),
          d = line(u, v, [[-78, -120], [-66, -30], [-62, 30], [-84, 128]]) + 7 * noise(u / 38 + 7, v / 38),
          t = clamp(1 - d / 118),
          h = 124 * t ** 1.25 * (0.72 + 0.28 * sm(150, 20, abs(v))),
          // (in steps: wide, and then steep)
          st = 19,
          k = floor(h / st),
          f = h / st - k,
          up = st * (k + sm(0.52, 0.98, f)) + f * 2;
        // (its back falls straight into the sea)
        return s > 0 ? max(low, 5 + up * sm(2, 16, s)) : low;
      },
      berth: 96,
      ways: [
        { p: [[36, 34, 7], [14, 62, 14], [-2, 100, 25], [-10, 60, 34], [-14, 10, 44], [-12, -44, 54], [-22, -92, 64], [-34, -48, 74], [-38, 4, 85], [-42, 50, 95], [-54, 40, 104], [-64, 8, 112]], w: 8 },
        { p: [[20, -110, 7], [-20, -122, 8], [-64, -128, 9], [-112, -130, 6], [-138, -128, 3]], w: 10, under: [0.7, 3.1], high: 25 },
      ],
      grass: (s, y, u, v) => sm(18, 30, s + 6 * noise(u / 20, v / 20)),
      grow: { pine: 150, leafy: 10, bush: 60, tuft: 260, flower: 60 },
      falls: [{ at: [6, -52, 36], to: [34, -56, 6], w: 8 }],
      nook: [-66, -127],
      great: [[-96, 44, 18, 15, 52, 0.4, 0.1], [-104, -30, 15, 12, 40, 1.2, 0.1], [128, -120, 15, 11, 17, 0.5, 0], [140, -104, 7, 6, 8, 1.4, 0], [116, 206, 12, 10, 14, 1, 0]],
    },

    // ---- Ember Rock: a mountain that is still being made. Black sand, columns, and what comes down goes on into the sea
    ember: {
      dock: 4.4,
      TOP: 96,
      place: { ways: [[[150, 0], [122, 10], [98, 62], [66, 112]], [[122, 10], [60, 106], [-10, 124], [-76, 98], [-112, 24]]] },
      s: (u, v) => {
        const d = 200 * (1 - hypot((u + 6) / 192, (v + 4) / 168)) + 12 * sin(atan2(v, u) * 4 + 0.6);
        // (a tongue where it runs into the sea, and another, older one)
        return max(d, -line(u, v, [[60, -110, 40], [130, -170, 34], [176, -196, 24]]), -line(u, v, [[-90, 120, 40], [-120, 196, 26]])) + rag(u, v, 1.2);
      },
      y: (u, v, s) => {
        const r = hypot(u, v),
          n = noise(u / 26, v / 26),
          cone = r > 32 ? 98 * clamp(1 - (r - 32) / 124) ** 1.55 + 2 * n * sm(40, 60, r) : 98,
          rim = r < 32 ? 95.9 + 2.1 * sm(24, 31, r) : cone;
        return s > 0 ? max(beach(s) + 2 * sm(20, 50, s), rim * sm(0, 20, s)) : beach(s);
      },
      berth: 128,
      ways: [
        { p: turn(44, t => { const a = 0.35 + t * 8.6, r = 124 - 90 * t; return P(a, r, max(8, 98 * clamp(1 - (r - 32) / 124) ** 1.55 + 1)); }), w: 7.5 },
        { p: [P(2.5, 118, 9), P(2.52, 96, 9), P(2.56, 70, 9.5), P(2.6, 52, 10)], w: 11, under: [0.8, 3], high: 26 },
      ],
      grass: () => 0,
      grow: { tuft: 120 },
      nook: P(2.6, 54),
      great: [],
    },

    // ---- Cold Comfort: a hollow in a glacier. Ice stands round it on three sides and goes straight down into the water behind
    frost: {
      dock: 1.45,
      place: {},
      s: (u, v) => {
        const a = atan2(v, u),
          r = hypot(u, v),
          edge = 194 + 13 * sin(a * 3 + 1) + 9 * sin(a * 7) + 5 * sin(a * 13 + 2);
        return (abs(a) < 0.8 ? edge - 62 * sm(0.8, 0.3, abs(a)) : edge) - r + 4 * noise(u / 14, v / 14);
      },
      y: (u, v, s, q) => {
        const a = atan2(v, u),
          r = hypot(u, v),
          open = sm(1.02, 0.78, abs(a)),
          wall = sm(118 + 5 * noise(u / 18, v / 18), 126 + 5 * noise(u / 18, v / 18), r) * (1 - open),
          top = 50 + 13 * sin(a * 3 + 0.4) + 6 * sin(a * 8) + 4 * noise(u / 20, v / 20),
          low = r < 112 ? q.flat : s > 0 ? beach(s) : beach(s);
        let y = r < 128 && r >= 104 ? q.flat + (max(3, low) - q.flat) * sm(104, 116, r) : low;
        if (s <= 0) return open > 0.5 ? beach(s) : sheer(s);
        y += (top - y) * wall;
        // two cracks right through it
        for (const [c, w] of [[2.72, 8.5], [-1.9, 7]]) {
          const d = abs(u * sin(c) - v * cos(c)) + 2.5 * noise(r / 15, c);
          if (u * cos(c) + v * sin(c) > 90) y += (3.2 - y) * sm(w + 3, w - 2, d);
        }
        return y;
      },
      berth: 78,
      ways: [
        { p: [[74, 66, 4], [58, 100, 8], ...turn(9, t => P(1.12 + t * 1.36, 122 + 9 * t, 11 + 38 * t))], w: 7.5 },
        { p: turn(10, t => P(2.48 + t * 2.0, 146, 49 + 7 * sin(t * 6))), w: 8 },
      ],
      spans: [{ from: P(2.6, 146, 51), to: P(2.86, 146, 53), w: 9, thick: 9, bow: 2 }, { from: P(4.26, 146, 49), to: P(4.5, 146, 48), w: 9, thick: 9, bow: 2 }],
      grass: () => 1,
      grow: { pine: 26, tuft: 40 },
      nook: P(2.72, 140),
      islets: [[250, 96, 17], [214, 150, 24], [268, 158, 12], [160, 216, 19], [244, -92, 15], [206, -152, 26], [262, -164, 14], [140, -226, 18], [-120, 236, 20], [-236, 110, 17], [-250, -60, 22], [-140, -224, 15]],
      great: [],
    },

    // ---- Soggy Bottom: hardly an island. Hummocks in water to the knee, trees that stand in it, and boards from one to the next
    marsh: {
      dock: 0,
      place: {},
      LUMPS: [[-128, 64, 30], [-150, -24, 26], [-104, -104, 34], [-30, -150, 28], [44, -140, 33], [116, -112, 24], [-60, 140, 33], [22, 150, 27], [92, 122, 32], [-196, 30, 21], [-172, -96, 20], [-20, -212, 22], [-128, 138, 20], [30, 214, 23], [160, 150, 19], [150, -168, 20]],
      s(u, v) {
        return max(94 + 9 * sin(atan2(v, u) * 5) - hypot(u, v), round(this.LUMPS, u, v)) + rag(u, v, 0.9);
      },
      y: (u, v, s, q) => {
        const r = hypot(u, v),
          mud = s > 0 ? 0.2 + 1.7 * sm(0, 9, s) + 0.7 * sm(10, 26, s) : max(-1.9, 0.22 * s),
          // (past the last trees it is sea, as deep as anywhere: a little less, and it stood over the sea floor as a shelf; and a boat finds water enough before the stage)
          deep = max(sm(232, 262, r + 10 * noise(u / 30, v / 30)), sm(38, 26, abs(v)) * sm(104, 122, u));
        const y = r < 100 ? q.flat + (mud - q.flat) * sm(78, 96, r) : mud;
        return y + (min(y, -11) - y) * (s > 6 ? 0 : deep);
      },
      berth: 70,
      ways: [],
      planks: [
        [[-88, 40], [-108, 54], 4], [[-94, -8], [-128, -20], 4], [[-66, -66], [-80, -80], 4], [[-20, -92], [-26, -126], 4], [[40, -84], [44, -112], 4], [[70, -120], [96, -114], 4],
        [[-36, 88], [-50, 112], 4], [[16, 94], [20, 126], 4], [[60, 74], [76, 100], 4], [[46, 142], [64, 132], 4], [[-156, 52], [-178, 38], 4], [[-162, -46], [-168, -78], 4], [[-26, -176], [-22, -192], 4], [[24, 176], [28, 192], 4], [[-86, 140], [-110, 138], 4], [[118, 136], [144, 146], 4], [[126, -132], [140, -152], 4],
      ],
      grass: (s, y, u, v) => sm(4, 13, s + 4 * noise(u / 14, v / 14)),
      grow: { leafy: 14, bush: 50, tuft: 420, flower: 50 },
      nook: [-172, -100],
      great: [],
    },

    // ---- High Tide: somebody has made the whole hill into fields, one over the other, with walls between them
    high: {
      dock: 4.97,
      place: {},
      STEP: [[46, 9], [-40, 9], [-92, 9], [-146, 10], [-182, 10]],
      s: (u, v) => min(172 - abs(v + 6 * sin(u / 40)), 178 - u + 10 * sin(v / 34), u + 226 - 14 * cos(v / 50)) * 0.9 + rag(u, v, 1.1) - 62 * sm(60, 190, abs(v)) ** 2 * (0.4 + 0.6 * sm(-40, 150, u)) - 40 * sm(110, 175, abs(v)) * sm(-120, -220, u),
      y(u, v, s) {
        let y = 3.6;
        for (const [at, up] of this.STEP) {
          // (an edge runs as the ground let it: round the beds, and in before the house)
          const e = at + 9 * sin(v / 27 + at) + (at === -40 ? -24 * sm(6, 24, v) : at === -92 ? -34 * sm(20, 40, v) : 0);
          y += up * sm(e + 2, e - 3, u);
        }
        y += 0.3 * noise(u / 12, v / 12);
        return s > 0 ? min(beach(s) + 200 * sm(8, 40, s), y) : u < -60 ? sheer(s) : beach(s);
      },
      berth: 110,
      ways: [
        { p: [[70, 4, 3.7], [56, 5, 5], [32, 6, 12.5], [6, 8, 12.6], [-24, 10, 12.6], [-54, 12, 21.6], [-84, 14, 21.6], [-112, 10, 30.6], [-132, 0, 30.6], [-160, -6, 40.6], [-172, -8, 40.6], [-196, -10, 50.6]], w: 8 },
      ],
      grass: (s, y) => sm(16, 26, s),
      grow: { palm: 9, leafy: 9, bush: 30, tuft: 220, flower: 160 },
      nook: [-198, 48],
      great: [[-214, -44, 15, 12, 40, 0.5, 0.1], [-214, 26, 12, 10, 30, 1.2, 0.1]],
    },

    // ---- Thunderhead: it was struck, and came apart along the crack
    gold: {
      dock: 0.62,
      place: {},
      CRACK: [[-46, -260], [-128, -150], [-96, -84], [-132, -30], [-100, 26], [-134, 84], [-98, 150], [-150, 262]],
      s(u, v) {
        const a = atan2(v, u) / TAU + 0.5,
          // (a shore like a torn edge)
          t = (a * 11) % 1,
          w = abs(t * 2 - 1);
        return 168 + (24 + 46 * hash(floor(a * 11), 3)) * w + (u < -60 ? 18 : 0) - hypot(u * 0.96, v * 0.98) + rag(u, v, 0.8);
      },
      y(u, v, s) {
        const c = line(u, v, this.CRACK) + 1.6 * noise(u / 9, v / 9),
          back = u < line2(this.CRACK, v),
          up = back ? 34 + 15 * sm(0.1, 0.5, noise(u / 34 + 2, v / 34)) + 3 * noise(u / 13, v / 13) : 0,
          y = s > 0 ? max(beach(s) + 1.4 * sm(30, 60, s), up * sm(2, 9, s)) : back ? sheer(s) : beach(s);
        return min(y, c < 14 ? -9 + (y + 9) * sm(9, 13.5, c) : y);
      },
      berth: 116,
      ways: [
        { p: [[-150, -96, 34.5], [-166, -60, 38], [-168, -10, 43], [-158, 40, 46], [-164, 84, 48]], w: 8 },
        { p: [[-58, -112, 5], [-72, -112, 14], [-80, -128, 24], [-78, -150, 34]], w: 7.5 },
        { p: [[-142, -174, 34], [-160, -150, 34], [-152, -110, 34.5]], w: 8 },
      ],
      spans: [{ from: [-84, -152, 34], to: [-146, -172, 34], w: 8, thick: 9, bow: 2 }],
      planks: [],
      grass: (s, y, u, v) => sm(22, 36, s + 6 * noise(u / 20, v / 20)),
      grow: { leafy: 9, bush: 26, tuft: 200, flower: 60 },
      nook: [-176, 96],
      great: [[-188, 40, 13, 11, 148, 0.2, 0.03], [-196, -26, 11, 10, 118, 0.9, 0.05], [-182, 112, 10, 9, 104, 0.4, 0.06], [-204, 76, 9, 8, 84, 1.4, 0.08], [-176, -84, 10, 9, 92, 2, 0.04], [-196, -112, 8, 7, 66, 0.3, 0.08], [-68, 168, 9, 8, 74, 0.8, 0.1], [-46, 186, 7, 6, 48, 0.2, 0.14], [-56, -178, 9, 8, 62, 1.1, 0.1], [118, 158, 8, 7, 46, 0.6, 0.1], [134, 170, 6, 5, 28, 1.3, 0.12], [146, -138, 8, 7, 52, 1.9, 0.1]],
    },

    // ---- Loose End: it has come to pieces, and somebody has put boards down
    loose: {
      dock: 3.53,
      place: {
        // (each on a piece of its own)
        SHOP: [2, 152], CRAFTS: [42, 168], CHESS: [142, 148], TOWER: [188, 198], DECKS: [192, 134], RIVET: [48, -140], MILL: [-28, -172], BENCH: [26, -146], TUB: [44, -186], NUT: [-122, 128],
        props: [["w_telescope", -150, 152, 1, 0.4], ["w_clock", 62, -26, 0.95, 1.2], ["w_gramophone", 30, -166, 0.68, 0.9]],
        signs: [["The workshop", 40, 128], ["The mill", 6, -124], ["Chess", 106, 176]],
        ways: [[[84, 0], [30, 0], [22, 50]], [[30, 0], [20, -50]], [[30, 0], [-22, -6]], [[22, 104], [16, 128]], [[14, -104], [10, -140]], [[94, 158], [112, 156]], [[12, -132], [40, -138]]],
        clear: [[142, 148, 44], [188, 198, 27], [160, 206, 22], [192, 134, 24], [48, -140, 19], [2, 152, 38], [42, 168, 11], [-28, -172, 26], [26, -146, 15], [44, -186, 13], [-122, 128, 26], [30, 8, 16]],
        folk: [[48, 26], [-2, -138], [14, 30], [110, 170]],
      },
      BITS: [[30, 0, 64], [14, 160, 60], [6, -164, 66], [-128, 134, 46], [-150, -22, 74], [160, 162, 68], [-60, -92, 13], [-46, 88, 14], [122, -96, 15], [-196, 74, 12]],
      s(u, v) {
        const a = atan2(v, u);
        return round(this.BITS, u, v) + 5 * sin(a * 9 + u / 30) + rag(u, v, 0.7);
      },
      y: (u, v, s) => {
        // (as if cut out with a spade: earth to the edge, and then nothing)
        const top = 6.5 + 1.2 * noise(u / 24, v / 24),
          front = hypot(u - 30, v) < 74 && u > 50,
          e = hypot(u + 150, (v + 22) * 0.94) + 6 * noise(u / 20, v / 20),
          hill = 6 + 26 * sm(60, 50, e) + 22 * sm(38, 29, e),
          c = abs((u + 150) * 0.34 + (v + 22) * 0.94 + 4 * sin(u / 9));
        let y = s > 0 ? (front ? min(top, beach(s) + 2 * sm(12, 40, s)) : max(top * sm(0, 3.5, s), 0)) : front ? beach(s) : sheer(s);
        if (e < 74 && s > 0) y = max(y, hill * sm(0, 6, s));
        return e < 80 && s > 0 ? y + (6.4 - y) * sm(10.5, 7, c) * (y > 7 ? 1 : 0) : y;
      },
      berth: 66,
      ways: [
        { p: [[-88, -8, 6.6], [-98, 20, 11], [-122, 38, 20], [-150, 44, 28], [-176, 34, 32.5], [-168, 18, 40], [-152, 14, 51]], w: 7 },
        { p: [[-144, -44, 54], [-160, -52, 54]], w: 9 },
      ],
      spans: [{ from: [-150, 10, 52], to: [-148, -46, 53], w: 7.5, thick: 8, bow: 3 }],
      planks: [[[66, 158], [102, 158], 5], [[22, 58], [22, 106], 5], [[16, -58], [12, -106], 5], [[-28, -6], [-84, -10], 5], [[-40, 150], [-88, 140], 4.5], [[-134, 92], [-146, 46], 4.5]],
      grass: (s, y, u, v) => sm(5, 11, s) * (hypot(u - 30, v) < 74 && u > 50 ? sm(20, 30, s) : 1),
      grow: { leafy: 34, bush: 34, tuft: 220, flower: 60 },
      nook: [-120, -34],
      great: [],
    },

    // ---- Lantern Reef: what is left above water of a ring round something very deep
    lantern: {
      dock: 2.6,
      place: {
        ARCH: [-92, 0], WAS: [-118, 108],
        props: [["w_lilypond", -112, -104, 1.7, 0], ["w_bench", -92, -122, 0.95, -0.6], ["w_snowglobe", -148, 40, 0.83, 0.4]],
        signs: [["The bells", -66, 40], ["The still water", -96, -80]],
        ways: [[[-46, 0], [-86, 0]], [[-60, 4], [-84, 50], [-100, 82]], [[-60, -4], [-84, -56], [-100, -84]]],
        clear: [[-92, 0, 20], [-118, 108, 48], [-112, -104, 20], [-148, 40, 13]],
        folk: [[-66, 26], [-150, -40], [-60, -60]],
      },
      s: (u, v) => min(206 - hypot(u, v), hypot(u - 112, v * 0.94) - 158) + rag(u, v, 0.7),
      y: (u, v, s) => {
        const r = hypot(u - 112, v * 0.94);
        // (a shelf one could stand on, and then the hole)
        if (r < 158 && s < 0) return r > 112 ? (u > 100 && abs(v) < 66 ? beach(s) : max(beach(s), -1.8)) : -1.8 - 9.2 * sm(112, 98, r);
        return beach(s) + (s > 0 ? 3 * sm(20, 50, s) : 0);
      },
      berth: -84,
      ways: [],
      grass: (s, y, u, v) => sm(14, 24, s + 5 * noise(u / 18, v / 18)),
      grow: { tuft: 260, flower: 90 },
      nook: [-176, -30],
      great: [],
    },
  }; // prettier-ignore
  // where a line is, by v
  function line2(L, v) {
    for (let k = 1; k < L.length; k++)
      if (v <= L[k][1])
        return L[k - 1][0] + ((L[k][0] - L[k - 1][0]) * (v - L[k - 1][1])) / (L[k][1] - L[k - 1][1] || 1);
    return L[L.length - 1][0];
  }

  // ---- from there to the island's own measure, x and z
  // (id: what it is called here; S: one of the tables above)
  const settle = (id, S) => {
    const dx = sin(S.dock),
      dz = cos(S.dock);
    S.id = id;
    S.at = ([u, v, ...r]) => [dx * u + dz * v, dz * u - dx * v, ...r];
    S.uv = (x, z) => [x * dx + z * dz, x * dz - z * dx];
    S.inside = (x, z) => S.s(...S.uv(x, z));
    if (S.islets) {
      const own = S.s;
      S.s = (u, v) => max(own.call(S, u, v), round(S.islets, u, v) + rag(u, v, 0.4));
      const high = S.y;
      S.y = (u, v, s, q) =>
        round(S.islets, u, v) > own.call(S, u, v)
          ? s > 0
            ? 0.6 + 1.6 * sm(0, 8, s)
            : sheer(s)
          : high.call(S, u, v, s, q);
    }
    return S;
  };
  for (const [id, S] of Object.entries(ALL)) settle(id, S);

  // ---- the plan (land2.js) as it is on these: some speak of it as [u, v], some as [x, z]
  const plan = (PLAN, FOLK) => {
    for (const [id, S] of Object.entries(ALL)) {
      const P = PLAN[id],
        own = ["marsh", "frost", "high", "gold"].includes(id),
        to = own ? S.at : q => q.slice(),
        N = S.place,
        named = q => [q[0], ...to(q.slice(1, 3)), ...q.slice(3)];
      for (const [k, v] of Object.entries(N))
        if (k === "folk") FOLK[id] = v.map(S.at);
        else if (k === "ways") P.ways = v.map(L => L.map(to));
        else if (k === "props" || k === "signs") P[k] = v.map(named);
        else if (k === "clear") P.clear = v.map(to);
        else P[k] = [...to(v), ...(P[k] || []).slice(2)];
      // what has to be level
      S.level = P.clear.map(q => (own ? [...S.uv(q[0], q[1]), q[2]] : q));
    }
  };

  // ---- lands that aren't the nine's: an island out of a pack names one (`lay`, made.js), and lies like that instead of in a round. It is written there as data (`ground`), and lands.js makes a table like those above of it, and besides:
  //   r, top   how far out it reaches, and how high it is; rock, blocks, look: the colour of its rock, how many worn blocks stand against its cliffs, and {leaf, tip, dots} of what grows there
  //   level    [[u, v, how far round], ...]: what has to be level; house: [u, v], where one stands if there is one
  //   clear    [[u, v, how far round], ...]: where nothing grows besides; built, the same: where nothing can be put down, because something stands there; streets: [[[u, v], ...], ...]: trodden ways, coloured like a path; climb: [[u, v], ...], if there is one: the way up to a house that stands on something, from its foot to the balcony and indoors (isles.js goes by it, and nothing is drawn); lamps: [[u, v], ...]
  //   wet      [[[u, v], ...], ...]: brooks and pools inland, along their middle: there the sea is looked for in small squares; still: 1 if no wave gets there
  //   lamp     {post, light: [colours in turn], tall}, if they aren't to look like ours
  //   dress(M, i, tools)  what is built there
  const LENT = {};
  const lend = (id, S) => {
    LENT[id] = settle(id, S);
    S.kept = [...S.level, ...(S.clear || []), ...(S.lamps || []).map(q => [...q, 3])];
  };
  // is there something at a place of such an island, or a way to it?
  const held = (S, x, z, w) => {
    const [u, v] = S.uv(x, z);
    return S.kept.some(q => hypot(u - q[0], v - q[1]) < q[2] + w) || S.streets.some(L => line(u, v, L) < 5 + w * 0.6);
  };
  // is there room to put something down: dry, level, and neither on a way nor in anything built?
  const free = (S, x, z, w) => {
    const [u, v] = S.uv(x, z),
      y = (u, v) => S.y(u, v, S.s(u, v), {}),
      h = y(u, v);
    return (
      S.s(u, v) > 12 &&
      h > 2 &&
      [[w, 0], [-w, 0], [0, w], [0, -w]].every(([a, b]) => abs(y(u + a, v + b) - h) < w * 0.35) &&
      ![...S.level, ...(S.built || []), ...(S.lamps || []).map(q => [...q, 2])].some(q => hypot(u - q[0], v - q[1]) < q[2] + w) &&
      !S.streets.some(L => line(u, v, L) < 5 + w)
    ); // prettier-ignore
  };

  // ---- what each is made of, besides rock and trees. {f: how high, block: a worn stone (oldland.js), K: colours and plants, r}
  const dress = (M, i, { f, block, K, r, lit, beam, trunk, rock, moss, off }) => {
    const { mul, mix, hex } = b3,
      S = i.lay || ALL[i.id],
      at = (u, v) => {
        const [x, z] = S.at([u, v]);
        return [i.x + x, i.z + z];
      },
      put = (u, v, a, b, h, yaw, lean, tone = 1, col = rock, sink = 4) => {
        const [x, z] = at(u, v);
        block(M, x, f(x, z) - sink, z, a, b, h + sink, yaw, lean, mul(col, (0.92 + r() * 0.2) * tone), moss, r);
      };
    for (const [u, v, a, b, h, yaw, lean] of S.great || []) put(u, v, a, b, h, yaw + S.dock, lean);
    if (S.dress) S.dress(M, i, { f, at, put, K, r, lit, beam, trunk, off, block, moss });
    // (the lamps along the ways of a lent one: those of ours are put up by land2.js)
    if (i.lay)
      (S.lamps || []).forEach(([u, v], k) => {
        const [x, z] = at(u, v),
          y = f(x, z),
          { post = 0x6a4a38, light = [0xffd890], tall = 15 } = S.lamp || {};
        if (!B3_MORE.POSTS.some(p => p[0] === x && p[1] === z)) B3_MORE.POSTS.push([x, z]);
        beam([x, y - 0.5, z], [x, y + tall, z], 0.5, 0.36, hex(post), 0, 6);
        M.ball(x, y + tall + 1, z, 1.35, 1.55, 1.35, hex(light[k % light.length]), { kind: 1.5, seg: 8, rows: 5 });
      });
    if (i.id === "ember") {
      // columns, six-sided, broken off at every height: one goes up them like stairs
      for (const [cu, cv, n, far] of [
        [96, 130, 74, 44],
        [-60, -146, 90, 50],
        [-176, 30, 64, 40],
        [150, -186, 46, 32],
      ]) {
        const w = 5.4;
        for (let k = 0; k < n * 3; k++) {
          const q = (k % 14) - 7,
            p = floor(k / 14) - 7,
            u = cu + (q + (p % 2) * 0.5) * w * 1.74,
            v = cv + p * w * 1.5,
            d = hypot(u - cu, v - cv) / far;
          if (d > 1) continue;
          const [x, z] = at(u, v),
            y = f(x, z);
          if (y < -7 || y > 26 || off(x - i.x, z - i.z) < 7) continue;
          const h = max(1.4, (1 - d) * 22 * (0.55 + 0.45 * hash(q, p)) + 2.6 * floor(3 * hash(p, q + 9))),
            n0 = M.stands.length,
            c = mul(hex(0x4c4450), 0.8 + 0.4 * hash(q + 3, p));
          M.lathe(x, z, [[w, y - 5], [w, y + h - 0.35], [w - 0.5, y + h], [0.05, y + h]], 6, t => mul(c, t > 0.6 ? 1.35 : 1), { flat: true, turn: S.dock }); // prettier-ignore
          M.stands.length = n0;
          M.stands.push([x, z, w * 0.9, y - 6, y + h]);
        }
      }
    }
    if (i.id === "frost") {
      // bergs: each on a shoal of its own, so that no boat goes through one
      const ice = hex(0xbfe2f6);
      for (const [u, v, w] of S.islets) {
        const n = 1 + (w > 14) + (w > 20);
        for (let k = 0; k < n; k++) {
          const a = r() * TAU;
          put(
            u + cos(a) * w * 0.35 * k,
            v + sin(a) * w * 0.35 * k,
            w * (0.62 - k * 0.14),
            w * (0.5 - k * 0.1),
            w * (1.5 + r() * 1.5) * (1 - k * 0.3),
            r() * TAU,
            0.08 + r() * 0.16,
            1.3,
            ice,
            9,
          );
        }
      }
      for (let k = 0; k < 34; k++) {
        const a = 1.1 + r() * 4.1,
          d = 196 + r() * 12;
        put(cos(a) * d, sin(a) * d, 9 + r() * 8, 7 + r() * 5, 30 + r() * 30, a + S.dock, -0.05, 1.2, ice, 14);
      }
    }
    if (i.id === "marsh") {
      // trees that stand in the water on their roots
      const bark = hex(0x5c4a38);
      for (let k = 0, n = 0; k < 900 && n < 44; k++) {
        const a = r() * TAU,
          d = 96 + r() * 128,
          [u, v] = [cos(a) * d, sin(a) * d],
          s = S.s(u, v);
        if (s > -3 || s < -40 || (abs(v) < 42 && u > 40) || S.planks.some(q => line(u, v, q.slice(0, 2)) < 11))
          continue;
        const [x, z] = at(u, v),
          t = 0.8 + r() * 0.6;
        if (M.things.some(q => q[3] > 0 && hypot(q[1] - x, q[2] - z) < 17)) continue;
        for (let q = 0; q < 6; q++) {
          const w = (q / 6) * TAU + r() * 0.4;
          beam(
            [x + cos(w) * 5.4 * t, -3, z + sin(w) * 5.4 * t],
            [x + cos(w) * 0.8, 5.6 * t, z + sin(w) * 0.8],
            0.42,
            0.62,
            mul(bark, 0.8 + r() * 0.3),
            0,
            5,
          );
        }
        K.leafy(M, x, z, t, mix(hex(0x5c7c34), hex(0x8ca444), r()), { y: 4.4 * t, leaves: 60 });
        M.stands.push([x, z, 2.2]);
        n++;
      }
      // and what else grows where it is always wet
      for (const [u, v, h, w, c] of [
        [-128, 66, 58, 27, 0xc8583c],
        [-108, -108, 44, 22, 0xd89040],
        [-96, -92, 26, 13, 0xd89040],
        [92, 126, 50, 24, 0x9c5c9c],
        [-60, 146, 30, 15, 0xc8583c],
      ]) {
        const [x, z] = at(u, v),
          y = f(x, z) - 1,
          cap = hex(c);
        M.lathe(x, z, [[4.6, y], [3.2, y + h * 0.3], [2.6, y + h * 0.7], [3.4, y + h * 0.84]], 9, t => mul(hex(0xe8dcc0), 0.7 + 0.35 * t)); // prettier-ignore
        M.lathe(x, z, [[2, y + h * 0.8], [w * 0.7, y + h * 0.75], [w, y + h * 0.77], [w * 0.94, y + h * 0.86], [w * 0.66, y + h * 0.97], [w * 0.3, y + h * 1.03], [0.1, y + h * 1.05]], 14, t => (t < 0.3 ? hex(0xf0e4c8) : mul(cap, 0.8 + 0.35 * t))); // prettier-ignore
        for (let k = 0; k < 11; k++) {
          const a = k * 2.4,
            q = 0.2 + 0.62 * ((k * 0.37) % 1);
          M.ball(x + cos(a) * w * q, y + h * (1.03 - 0.2 * q * q), z + sin(a) * w * q, 1.9, 0.8, 1.9, hex(0xfff4dc), {
            seg: 7,
            rows: 4,
          });
        }
        M.stands.push([x, z, 4.4]);
      }
    }
    if (i.id === "high") {
      // walls along the edges of the fields: stones laid on one another by hand
      const c = hex(0xb8a88c);
      for (let k = 0; k < S.STEP.length; k++) {
        const a = S.STEP[k][0];
        for (let v = -160; v < 160; v += 5.2) {
          let u = a + 60;
          const y1 = q => { const [x, z] = at(q, v); return f(x, z); }; // prettier-ignore
          while (u > a - 70 && y1(u - 4) - y1(u) < 4) u -= 2;
          if (u <= a - 70) continue;
          const [x, z] = at(u - 2, v),
            [x0, z0] = at(u + 2, v);
          if (off(x - i.x, z - i.z) < 5 || S.s(u, v) < 12) continue;
          const low = f(x0, z0),
            top = y1(u - 8);
          for (let j = 0; j < 4; j++) M.box(x0 + (r() - 0.5), low + ((top - low) * j) / 4 - 0.5, z0 + (r() - 0.5), 3.4 + r(), (top - low) / 4 + 0.5, 5 + r() * 0.6, mul(c, 0.72 + r() * 0.36), 0, 0, S.dock + 0.06 * (r() - 0.5) + 0); // prettier-ignore
        }
      }
      // rows of what is grown there
      for (const [u0, u1, v0, v1] of [
        [-146, -112, 40, 130],
        [-176, -152, -120, -30],
        [-84, -52, -150, -70],
        [6, 36, -150, -80],
        [-30, 30, 96, 104],
      ])
        for (let u = u0; u < u1; u += 6.4)
          for (let v = v0; v < v1; v += 3.6) {
            const [x, z] = at(u, v);
            if (off(x - i.x, z - i.z) < 4 || S.s(u, v) < 24) continue;
            M.tuft(x, z, 1.7 + r(), 5, hex(0x4c9440), { y: f(x, z), tip: hex(0xd8d860) });
          }
    }
    if (i.id === "lantern") {
      // light that has grown: the great ones along its back, small ones where they broke
      const C = [
        [0.42, 1.1, 1.25],
        [0.95, 0.55, 1.3],
        [0.45, 0.7, 1.35],
      ];
      for (const [u, v, h, n] of [
        [-184, 6, 74, 5],
        [-168, -70, 52, 4],
        [-160, 84, 0, 0],
        [-128, -152, 44, 4],
        [-96, 172, 48, 4],
        [-20, -190, 36, 3],
        [10, 188, 32, 3],
        [70, -176, 22, 3],
        [88, 170, 20, 3],
      ])
        for (let k = 0; k < n; k++) {
          const a = k * 2.4 + 0.5,
            d = k ? 7 + k * 2.6 : 0,
            [x, z] = at(u + cos(a) * d, v + sin(a) * d),
            y = f(x, z) - 2,
            q = h * (k ? 0.3 + 0.4 * r() : 1),
            w = 2 + q * 0.075,
            c = C[k % 3],
            lean = [cos(a) * (k ? 0.26 : 0.05), sin(a) * (k ? 0.26 : 0.05)];
          M.lathe(x, z, [[w * 0.8, y], [w, y + q * 0.34], [w * 0.86, y + q * 0.72], [0.05, y + q]], 6, t => c.map(m => m * (0.5 + 0.55 * t) * (lit ? 1.15 : 0.8)), { flat: true, kind: lit ? 1 : 5, lean: lean.map(m => -m), turn: a }); // prettier-ignore
          M.stands.push([x, z, w]);
        }
    }
  };
  return { ALL, LENT, lend, held, free, plan, dress, line, noise, sm, beach, sheer };
})();
