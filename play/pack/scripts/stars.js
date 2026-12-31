// The stars, and the figures in them. The field of them and the pale band across it are drawn dot by dot in the sky (src/b3dgl.js: stars); here is how the sky stands: it goes round with the hours, about a point in the north that keeps still. FIGURES are the brightest ones, put together into somebody or something one knows from the isles. By eye they are only a few stars that stand well together; through the spyglass faint lines join them, and it says who it is (spyglass.js).
// A new one: where it stands (round the sky from the north, and how far down from the still point, in turns and in quarters of a circle), how large, its stars [x, y, how bright 1 to 3] and which are joined. MOST and LINES are how much room the shader has for all of them. isles.js calls tick; hours.js puts `sky` in the picture. Author: wingnut.
"use strict";
const STARS = (() => {
  const TAU = Math.PI * 2,
    MOST = 48,
    LINES = 48,
    // the still point: a little over the sea in the north
    POLE = b3.norm([0, 0.56, -0.83]),
    FIGURES = [
      // two ears, two eyes, a nose, and a tail that goes its own way
      { name: "The Cat", round: 0.02, down: 0.74, size: 0.22, at: [[-1, 1, 2], [-0.55, 0.45, 1], [0.55, 0.45, 1], [1, 1, 2], [0.85, -0.35, 2], [0, -0.85, 3], [-0.85, -0.35, 2], [1.6, -0.9, 1], [2.1, -0.3, 1], [1.95, 0.45, 2]], joins: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [5, 7], [7, 8], [8, 9]] }, // prettier-ignore
      // her sails are full, whatever the wind does
      { name: "The Ship", round: 0.27, down: 0.8, size: 0.24, at: [[-1.3, -0.4, 2], [-0.9, -0.95, 1], [0.8, -0.95, 1], [1.35, -0.3, 2], [0, -0.4, 1], [0, 1.25, 3], [0.85, 0.15, 2], [-0.8, 0.05, 1], [2, 0.05, 1]], joins: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 4], [5, 7], [7, 4], [3, 8]] }, // prettier-ignore
      { name: "The Whale", round: 0.52, down: 0.95, size: 0.26, at: [[-1.5, 0, 3], [-0.8, 0.55, 2], [0.2, 0.5, 1], [1.05, 0, 1], [1.6, 0.6, 2], [2.05, 0.1, 1], [0.1, -0.45, 1], [-0.95, -0.4, 2], [-0.95, 1.15, 1]], joins: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [3, 6], [6, 7], [7, 0], [1, 8]] }, // prettier-ignore
      // wingnut's, of course
      { name: "The Nut", round: 0.7, down: 0.66, size: 0.15, at: [[1, 0, 2], [0.5, 0.87, 1], [-0.5, 0.87, 2], [-1, 0, 1], [-0.5, -0.87, 1], [0.5, -0.87, 3], [0, 0, 1]], joins: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] }, // prettier-ignore
      { name: "The Rook", round: 0.86, down: 0.88, size: 0.19, at: [[-0.7, -1, 2], [0.7, -1, 2], [0.42, 0.35, 1], [-0.42, 0.35, 1], [-0.75, 1, 1], [0.75, 1, 3], [0, 0.68, 1]], joins: [[0, 1], [1, 2], [2, 5], [3, 4], [0, 3], [4, 6], [6, 5]] }, // prettier-ignore
    ],
    dirs = new Float32Array(MOST * 4),
    joins = new Float32Array(LINES * 2),
    // where they are when the sky hasn't turned
    base = [],
    mids = FIGURES.map(() => [0, 1, 0]),
    M = new Float32Array(16);
  let n = 0,
    l = 0,
    T = 0,
    shown = false, // (for a script: the lines, without the glass)
    seen = 0; // how far the lines are up
  // p turned by a about the still point
  const turned = (p, a) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      k = b3.dot(POLE, p) * (1 - c),
      x = b3.cross(POLE, p);
    return p.map((v, i) => v * c + x[i] * s + POLE[i] * k);
  };
  {
    const side = b3.norm(b3.cross([0, 1, 0], POLE)),
      up0 = b3.cross(POLE, side);
    FIGURES.forEach((f, k) => {
      const a = f.round * TAU,
        d = (f.down * Math.PI) / 2,
        // out from the still point that way: its middle, and what is up and across there
        way = b3.add(b3.mul(side, Math.cos(a)), b3.mul(up0, Math.sin(a))),
        mid = b3.norm(b3.add(b3.mul(POLE, Math.cos(d)), b3.mul(way, Math.sin(d)))),
        up = b3.norm(b3.sub(POLE, b3.mul(mid, b3.dot(POLE, mid)))),
        right = b3.cross(mid, up),
        from = n;
      f.mid = mid;
      f.k = k;
      for (const [x, y, w] of f.at) {
        base.push(b3.norm(b3.add(mid, b3.add(b3.mul(right, x * f.size), b3.mul(up, y * f.size)))));
        dirs[n * 4 + 3] = w;
        n++;
      }
      for (const [i, j] of f.joins) {
        joins[l * 2] = from + i;
        joins[l * 2 + 1] = from + j;
        l++;
      }
    });
    if (n > MOST || l > LINES) throw new Error("stars.js: more stars than the sky has room for");
  }
  return {
    FIGURES,
    tick: dt => {
      T += dt;
      const a = ((HOURS.now === null ? 0 : HOURS.now) / 24) * TAU;
      for (let i = 0; i < n; i++) dirs.set(turned(base[i], a), i * 4);
      FIGURES.forEach((f, k) => (mids[k] = turned(f.mid, a)));
      // (the shader asks the other way round: which star is it that stands there now)
      const X = [turned([1, 0, 0], a), turned([0, 1, 0], a), turned([0, 0, 1], a)];
      M.fill(0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[j * 4 + i] = X[i][j];
      M[15] = 1;
      seen += ((GLASS.on || shown ? 1 : 0) - seen) * (1 - Math.exp(-dt * 1.6));
    },
    get sky() {
      return { turn: M, n, l, dirs, joins, seen: seen < 0.01 ? 0 : seen };
    },
    // which figure stands that way (a direction), if it is up and dark enough: its name
    named: (d, wide = 0.2) => {
      if (HOURS.stars < 0.5 || WEATHER.cloud > 0.5) return "";
      let best = "",
        near = wide;
      mids.forEach((m, k) => {
        const o = Math.acos(Math.min(1, b3.dot(m, d)));
        if (m[1] > 0.06 && o < Math.max(near, 0)) ((near = o), (best = FIGURES[k].name));
      });
      return best;
    },
    show: v => (shown = v),
    // (for a script: where the middle of one is)
    where: name => mids[FIGURES.findIndex(f => f.name === name)],
  };
})();
