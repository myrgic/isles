// What the light does in the Isles: how dark the corners are, beams of the sun, what the sea mirrors, how far a lamp glows, an edge of light on whoever stands before the sun, and the colours of the picture. src/b3dgl.js draws it (S.look), this says how much of each, by what was chosen in Settings and by the hour. Kept in S.light. Author: wingnut.
"use strict";
const LIGHT = (() => {
  // the three to choose from with one touch; a phone starts with the middle one, for it has less to draw with
  const SETS = {
      plain: { ao: 0, rays: 0, sea: 0, glow: 0.8, rim: 0, tone: "plain", edge: 0, sky: 0, film: 0 },
      soft: { ao: 0.6, rays: 0.6, sea: 0, glow: 1, rim: 0.6, tone: "natural", edge: 0, sky: 0, film: 0 },
      full: { ao: 1, rays: 1, sea: 1, glow: 1.2, rim: 1, tone: "natural", edge: 0.5, sky: 0, film: 0 },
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
    },
    // the light of a real sky for each hour (tools/hdri-sh.js on CC0 "pure skies" of polyhaven.com: kloofendal_48d_partly_cloudy, qwantani_sunset, qwantani_dusk_2, qwantani_night). Only numbers; the pictures are not kept
    ENV = {
      day: [
        0.582, 0.674, 0.953, 0.242, 0.309, 0.52, -0.008, -0.013, -0.025, 0.174, 0.225, 0.335, 0.138, 0.179, 0.277,
        -0.006, -0.011, -0.024, 0.009, 0.008, 0.009, 0.024, 0.02, 0.014, 0.03, 0.039, 0.061,
      ],
      eve: [
        0.972, 0.989, 1.077, -0.032, 0.188, 0.512, 0.032, -0.003, -0.047, 0.29, 0.224, 0.134, 0.152, 0.143, 0.118,
        0.021, 0.012, -0.005, -0.088, -0.077, -0.059, 0.038, 0.026, 0.001, 0.074, 0.067, 0.063,
      ],
      dusk: [
        0.784, 0.617, 0.838, 0.361, 0.371, 0.586, 0.051, 0.03, 0.026, 0.459, 0.265, 0.27, 0.276, 0.179, 0.203, 0.023,
        0.016, 0.016, -0.053, -0.021, -0.005, 0.042, 0.018, 0.01, 0.099, 0.045, 0.034,
      ],
      night: [
        0.768, 0.813, 0.798, 0.31, 0.258, 0.267, -0.199, -0.276, -0.285, 0.144, 0.162, 0.158, 0.079, 0.085, 0.084,
        -0.122, -0.153, -0.155, -0.029, -0.038, -0.033, -0.112, -0.147, -0.149, -0.021, -0.034, -0.033,
      ],
    };
  // (what is being tried out: off in both, each to be turned on by itself)
  const MORE = { sky: 0, film: 0 };
  const GLOWS = { day: 0.9, eve: 1.15, dusk: 1.15, night: 1.5 };
  let H = null,
    tired = 0; // how far the page has asked for less, because the machine can't keep up. Not kept: next time it may
  const add = (a, b) => a.map((v, i) => v + b[i]),
    mul = (a, b) => a.map((v, i) => v * b[i]);
  const mine = () => {
    if (!H.S.light) H.S.light = Object.assign({ set: H.touch ? "soft" : "full" }, SETS[H.touch ? "soft" : "full"]);
    // (kept from before there were these)
    for (const k in MORE) if (H.S.light[k] === undefined) H.S.light[k] = MORE[k];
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
        L = tired ? Object.assign({}, M, { sea: 0, ao: tired > 1 ? 0 : M.ao, rays: tired > 1 ? 0 : M.rays }, MORE) : M;
      if (L.set === "plain") return null;
      const t = TONES[L.tone] || TONES.natural,
        h = L.tone === "plain" ? TINTS.day : four || HOURS.now === null ? TINTS[tod] || TINTS.day : HOURS.blend(TINTS),
        sun = 1 - 0.8 * wet,
        // (no beams in the dark of a storm: they go before it is quite there, and cost nothing then)
        clear = four ? 1 : Math.max(0, 1 - Math.max(CLOUDS.gloom, LOOMS.gloom * 0.6) * 1.25);
      return {
        ao: L.ao * (inside ? 1.15 : 1),
        rays: inside === "sea" ? L.rays * (1 - 0.5 * wet) : inside ? 0 : L.rays * h[2] * sun * clear * 0.6,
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
        env: !L.sky || inside ? null : four || HOURS.now === null ? ENV[tod] || ENV.day : HOURS.blend(ENV),
        sky: L.sky * (inside ? 0 : 1),
        film: L.film,
      };
    },
  };
})();
