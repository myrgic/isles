// The way there. Whoever walks by himself, to a seat, a fire or a friend, asks where to put his feet next: TREK.next(b, x, z, reach) gives a place to head for, straight there when nothing is between, and otherwise round whatever is, by a way that is searched for (A*, over cells of two units, asking the land itself what bears and what blocks). A search is done a little in each picture, never more than a millisecond or so, and meanwhile he sets out the way he can see. Author: wingnut.
"use strict";
const TREK = (() => {
  const CELL = 2,
    MOST = 9000, // cells looked at before one makes do with the nearest found
    SLICE = 1.2, // milliseconds in a picture, for all of them together
    ROUND = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]; // prettier-ignore
  let A = null,
    line = [];
  // can he stand there, coming from a place that high? How high it is then, or null. (asked as if he came from far away: `blocked` lets whoever is in something out of it)
  const stand = (b, x, z, y) => {
    const q = { K: b.K, r: b.r * 0.92, x: 1e6, z: 1e6, y, inn: b.inn, id: b.id };
    const h = A.high(x, z, y);
    if (h < -1.4 && !(b.y < -1.4)) return null;
    if (Math.abs(h - y) > 2.8) return null;
    return A.blocked(q, x, z) ? null : h;
  };
  // is it free all the way? skip: how near its end no longer matters (that may be the bench itself)
  const open = (b, x0, z0, y0, x1, z1, skip = 0) => {
    const l = Math.hypot(x1 - x0, z1 - z0),
      n = Math.ceil((l - skip) / 1.4);
    let y = y0;
    for (let k = 1; k <= n; k++) {
      const t = (k * 1.4) / l;
      if (t >= 1) break;
      const h = stand(b, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, y);
      if (h === null) return false;
      y = h;
    }
    return true;
  };
  function* search(b, t) {
    const key = (i, j) => (i + 16384) * 32768 + j + 16384,
      I0 = Math.round(b.x / CELL),
      J0 = Math.round(b.z / CELL),
      far = (i, j) => Math.hypot(i * CELL - t.x, j * CELL - t.z),
      seen = new Map(),
      heap = [],
      up = q => {
        let k = heap.push(q) - 1;
        while (k > 0) {
          const p = (k - 1) >> 1;
          if (heap[p].f <= heap[k].f) break;
          [heap[p], heap[k]] = [heap[k], heap[p]];
          k = p;
        }
      },
      down = () => {
        const top = heap[0],
          q = heap.pop();
        if (heap.length) {
          heap[0] = q;
          for (let k = 0; ;) {
            let c = k * 2 + 1;
            if (c >= heap.length) break;
            if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
            if (heap[k].f <= heap[c].f) break;
            [heap[k], heap[c]] = [heap[c], heap[k]];
            k = c;
          }
        }
        return top;
      };
    const first = { i: I0, j: J0, y: b.y, g: 0, f: 0, up: null, done: false };
    seen.set(key(I0, J0), first);
    up(first);
    let best = first,
      least = far(I0, J0);
    for (let n = 0; heap.length && n < MOST; n++) {
      if (n % 12 === 11) yield;
      const q = down();
      if (q.done) continue;
      q.done = true;
      const d = far(q.i, q.j);
      if (d < least) {
        least = d;
        best = q;
      }
      if (d <= Math.max(t.reach, CELL * 0.8)) break;
      for (const [u, v, w] of ROUND) {
        const i = q.i + u,
          j = q.j + v,
          k = key(i, j),
          was = seen.get(k),
          g = q.g + w * CELL;
        if (was && (was.done || was.no || was.g <= g)) continue;
        // (not between two corners that touch)
        if (u && v) {
          const a = seen.get(key(q.i + u, q.j)),
            c = seen.get(key(q.i, q.j + v));
          if ((a && a.no) || (c && c.no)) continue;
        }
        const y = stand(b, i * CELL, j * CELL, q.y);
        if (y === null) {
          if (!was) seen.set(k, { no: true });
          continue;
        }
        const o = { i, j, y, g, f: g + far(i, j) * 1.15, up: q, done: false };
        seen.set(k, o);
        up(o);
      }
    }
    // back along it, and only the corners of it kept
    const P = [];
    for (let q = best; q; q = q.up) P.unshift([q.i * CELL, q.j * CELL, q.y]);
    const L = [];
    let k = 0;
    while (k < P.length - 1) {
      let m = Math.min(P.length - 1, k + 24);
      while (m > k + 1 && !open(b, P[k][0], P[k][1], P[k][2], P[m][0], P[m][1])) m--;
      L.push(P[m]);
      k = m;
      yield;
    }
    t.way = L;
    t.left = least;
  }
  const ask = (b, t) => {
    t.way = null;
    t.look = 0;
    t.at = [b.x, b.z];
    t.since = 0;
    // (what one can see one needn't look for)
    if (open(b, b.x, b.z, b.y, t.x, t.z, t.reach)) {
      t.way = [[t.x, t.z, b.y]];
      t.left = 0;
      return;
    }
    line = line.filter(q => q.b !== b);
    line.push({ b, t, run: search(b, t) });
  };
  const next = (b, x, z, reach = 1.6, dt = 1 / 60) => {
    let t = b.trek;
    if (!t || Math.hypot(t.x - x, t.z - z) > 1.5) {
      t = b.trek = { x, z, reach, tries: 0, way: null, left: 0 };
      ask(b, t);
    }
    if (!t.way) return open(b, b.x, b.z, b.y, b.x + (x - b.x) * 0.2, b.z + (z - b.z) * 0.2) ? [x, z] : null; // (still looking)
    // (he gets nowhere: somebody put a table there meanwhile, or he was pushed)
    t.since += dt;
    if (t.since > 1.3) {
      if (Math.hypot(b.x - t.at[0], b.z - t.at[1]) < 1.2 && t.tries++ < 4) {
        ask(b, t);
        return t.way ? t.way[0] : null;
      }
      t.at = [b.x, b.z];
      t.since = 0;
    }
    while (t.way.length > 1 && Math.hypot(t.way[0][0] - b.x, t.way[0][1] - b.z) < 1.8) t.way.shift();
    if ((t.look -= dt) < 0 && t.way.length > 1) {
      t.look = 0.3;
      if (open(b, b.x, b.z, b.y, t.way[1][0], t.way[1][1])) t.way.shift();
    }
    return t.way[0] || [x, z];
  };
  return {
    start: api => (A = api),
    next,
    // as near as he will ever get: he is at the end of his way
    there: b =>
      !!b.trek &&
      !!b.trek.way &&
      b.trek.way.length <= 1 &&
      (!b.trek.way[0] || Math.hypot(b.trek.way[0][0] - b.x, b.trek.way[0][1] - b.z) < 2),
    forget: b => {
      b.trek = null;
      line = line.filter(q => q.b !== b);
    },
    tick: () => {
      if (!line.length) return;
      const t0 = performance.now();
      while (line.length && performance.now() - t0 < SLICE) if (line[0].run.next().done) line.shift();
    },
  };
})();
