// What the light does in the Isles: how dark the corners are, beams of the sun, what the sea mirrors, how far a lamp glows, an edge of light on whoever stands before the sun, and the colours of the picture. src/b3dgl.js draws it (S.look), this says how much of each, by what was chosen in Settings and by the hour. Kept in S.light. Author: wingnut.
"use strict";
const LIGHT = (() => {
  // the three to choose from with one touch; a phone starts with the middle one, for it has less to draw with
  const SETS = {
      plain: { ao: 0, rays: 0, sea: 0, glow: 0.8, rim: 0, tone: "plain", edge: 0 },
      soft: { ao: 0.6, rays: 0.6, sea: 0, glow: 1, rim: 0.6, tone: "natural", edge: 0 },
      full: { ao: 1, rays: 1, sea: 1, glow: 1.2, rim: 1, tone: "natural", edge: 0.5 },
    },
    // [what is added to the dark, what the light is multiplied by, how hard, how rich]
    TONES = {
      plain: [[0, 0, 0], [1, 1, 1], 0, 1],
      natural: [[0.004, 0.004, 0.012], [1.02, 1.005, 0.985], 0.14, 1.05],
      golden: [[0.028, 0.012, -0.004], [1.1, 1.01, 0.86], 0.16, 1.08],
      film: [[-0.008, 0.012, 0.03], [1.07, 1.0, 0.92], 0.34, 0.96],
      dream: [[0.05, 0.03, 0.065], [1.05, 1.0, 1.05], 0, 1.12],
      storm: [[0, 0.012, 0.03], [0.93, 1.0, 1.08], 0.2, 0.74],
      old: [[0.035, 0.022, 0.006], [1.1, 1.0, 0.8], 0.16, 0.34],
    },
    // and what the hour does to them
    TINTS = {
      day: [[0, 0, 0], [1, 1, 1], 1],
      eve: [[0.012, 0.004, 0.014], [1.05, 1, 0.96], 1.4],
      dusk: [[0.012, 0.0, 0.02], [1.05, 0.99, 0.98], 1.45],
      night: [[0, 0.004, 0.018], [0.98, 1.0, 1.05], 0.7],
    };
  const GLOWS = { day: 0.9, eve: 1.15, dusk: 1.15, night: 1.5 };
  let H = null,
    tired = 0; // how far the page has asked for less, because the machine can't keep up. Not kept: next time it may
  const add = (a, b) => a.map((v, i) => v + b[i]),
    mul = (a, b) => a.map((v, i) => v * b[i]);
  const mine = () => {
    if (!H.S.light) H.S.light = Object.assign({ set: H.touch ? "soft" : "full" }, SETS[H.touch ? "soft" : "full"]);
    return H.S.light;
  };
  return {
    SETS,
    start: h => (H = h),
    get mine() {
      return mine();
    },
    // one of the three
    all: k => (H.S.light = Object.assign({ set: k }, SETS[k])),
    // or one thing by itself
    one: (k, v) => {
      const L = mine();
      L[k] = v;
      const at = Object.keys(SETS).find(n => Object.keys(SETS[n]).every(q => SETS[n][q] === L[q]));
      L.set = at || "own";
    },
    // what is drawn now. inside: in a house there is no sun to shine through anything; "sea": under water there is (swim.js)
    ease: n => (tired = n),
    // (four: not in the isles, where the hour flows, but somewhere it is one of four)
    look: (tod, inside, wet = 0, four = false) => {
      const M = mine(),
        L = tired ? Object.assign({}, M, { sea: 0, ao: tired > 1 ? 0 : M.ao, rays: tired > 1 ? 0 : M.rays }) : M;
      if (L.set === "plain") return null;
      const t = TONES[L.tone] || TONES.natural,
        h = L.tone === "plain" ? TINTS.day : four || HOURS.now === null ? TINTS[tod] || TINTS.day : HOURS.blend(TINTS),
        sun = 1 - 0.8 * wet;
      return {
        ao: L.ao * (inside ? 1.15 : 1),
        rays: inside === "sea" ? L.rays * (1 - 0.5 * wet) : inside ? 0 : L.rays * h[2] * sun * 0.6,
        haze: inside ? 0 : L.rays * 0.7 * sun,
        sea: L.sea,
        glow: L.glow * (four || HOURS.now === null ? GLOWS[tod] || 0.9 : HOURS.blend(GLOWS)),
        emit: Math.max(0, L.glow - 0.5) * 1.3,
        rim: inside ? 0 : L.rim * 0.8 * sun,
        lift: add(t[0], h[0]),
        gain: mul(t[1], h[1]),
        hard: t[2],
        rich: t[3],
        edge: L.edge * 0.5,
      };
    },
  };
})();
