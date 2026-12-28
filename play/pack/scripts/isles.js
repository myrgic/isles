// The isles: a small game to leave running. Eight islands in one sea (land.js), friends who live on the first, a boat, a line in the water, and visitors for whoever puts something nice out. Nothing is ever lost, hungry or late. The walking, the drawing and the camera are area.js's; this is what happens.
// Everything said and everything there is stands in words.js. Kept in the browser (localStorage, "isles1" and beside it: slots.js), or in a file. For a script: ISLES.g (what is going on), ISLES.api.sim(seconds). Author: wingnut.
"use strict";
const ISLES = (() => {
  const $ = i => document.getElementById(i),
    N = TOGETHER,
    W = WORDS,
    I = B3_ISLES,
    SEA = I.SEA,
    TAU = Math.PI * 2,
    rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
    one = L => L[(Math.random() * L.length) | 0],
    TILLS = { mossy: "Mossy", nettle: "Nettle", raccoon: "Madam Tuppence" }, // (who have a counter, and are none of the friends)
    name = n => W.names[n] || TILLS[n] || LOCALS.called(n) || AWAY.called(n) || MADE.called(n) || n,
    cap = s => s.replace(/^./, c => c.toUpperCase()),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let gone = false,
    leaving = false, // (the page is about to load again: nothing is kept any more)
    A = null,
    B = null,
    T = 0,
    last = null,
    quiet = 0,
    kept = true;
  // ---- what is kept
  const KEY = SLOTS.at(SLOTS.KEY),
    fresh = () => ({
      v: 1,
      me: "vroku",
      clock: "real",
      dots: 540,
      ink: 0.5,
      sound: 1,
      weather: 1,
      tune: 1,
      fish: {},
      met: {},
      rooms: null,
      made: null, // the islands and characters I made (made.js)
      quietRooms: false,
      bonds: {},
      have: Object.fromEntries(W.things.filter(t => t.own).map(t => [t.id, 1])),
      put: [],
      album: [],
      log: [],
      at: null,
      boat: null,
      fleet: null,
      last: 0,
      letter: null,
      firsts: {},
      yard: { boats: ["rowboat"], own: {}, look: {} },
      wide: 9,
    });
  // a save from before the isles were as wide as they are: what I had put out goes along with its island, beside whatever it stood by, and the boats are at their moorings. Once from when they were half as wide (no `wide`), and once from after that (1)
  const widen = q => {
    if (q.wide > 1) return q;
    const mine = (q.made && Array.isArray(q.made.isles) && q.made.isles) || [],
      put = (Array.isArray(q.put) ? q.put : []).filter(
        p => Array.isArray(p) && Number.isFinite(p[1]) && Number.isFinite(p[2]),
      );
    q.at = q.boat = q.fleet = null;
    // (which of them it stood on: [x, z, how wide, …])
    const on = (p, L) => L.map(i => [Math.hypot(p[1] - i[0], p[2] - i[1]) - i[2], i]).sort((a, b) => a[0] - b[0])[0][1];
    if (!q.wide) {
      const L = [
        ...["hearth", "palm", "pine", "ember", "lantern", "loose"]
          .map(k => I.BEFORE[k])
          .map(i => [i[0] / 1.3, i[1] / 1.3, i[2] / 1.5, 1.3]),
        ...mine.map(i => [i.x, i.z, i.r, 1]),
      ];
      for (const p of put) {
        const i = on(p, L);
        p[1] = i[0] * 1.3 + (p[1] - i[0]) * i[3];
        p[2] = i[1] * 1.3 + (p[2] - i[1]) * i[3];
      }
      for (const i of mine) {
        i.x *= 1.3;
        i.z *= 1.3;
      }
    }
    const L = [
      ...I.L.filter(i => I.BEFORE[i.id]).map(i => [...I.BEFORE[i.id].slice(0, 3), i]),
      ...mine.map(i => [i.x, i.z, i.r, null]),
    ];
    for (const p of put) {
      const [x, z, r, i] = on(p, L),
        u = p[1] - x,
        v = p[2] - z;
      if (!i) {
        p[1] = x * I.APART + u;
        p[2] = z * I.APART + v;
        continue;
      }
      const by = I.BEFORE[i.id]
          .slice(3)
          .map(q => [Math.hypot(u - q[0][0], v - q[0][1]), q])
          .sort((a, b) => a[0] - b[0])[0],
        k = (i === I.L[0] ? 160 : i.core0 || i.r) / r;
      [p[1], p[2]] =
        by && by[0] < 24
          ? [i.was[0] + by[1][1][0] + u - by[1][0][0], i.was[1] + by[1][1][1] + v - by[1][0][1]]
          : [i.was[0] + u * k, i.was[1] + v * k];
    }
    for (const i of mine) {
      i.x *= I.APART;
      i.z *= I.APART;
    }
    q.wide = 2;
    return q;
  };
  // (the rooms of one's own that are drawn on the ground there: rooms.js. f: from where a place was to where it is)
  const redrawn = (q, f, gone = new Set()) => {
    const fit = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
    for (const t of Array.isArray(q.rooms) ? q.rooms : []) {
      if (gone.has(t)) continue;
      const L = t && (Array.isArray(t.pts) ? t.pts : [t.at]);
      if (!L || !L.length || !L.every(fit)) continue;
      const to = f(L[0][0], L[0][1]);
      if (to) for (const p of L) [p[0], p[1]] = to(p[0], p[1]);
    }
  };
  // where things stood on Hearth until it was built anew about a bay, for what people had put beside them
  const WAS = {
    GARDEN: [-39, -123], PATCH: [-141, 12], CART: [-85.5, -19.5], HOME: [-124.5, -75], COTTAGE: [79.5, -97.5], VAN: [142.5, 54], TABLE: [27, -132], BOARD: [36, 147], STALL: [-87, 96], TREE: [-45, -87],
    THINGS: [[-51, 22.5], [3, 81], [57, -159], [108, 135], [78, 156], [-45, 156], [-135, 69], [-36, -168], [-18, -174], [180, -21], [13.5, 183]],
  }; // prettier-ignore
  // a save from before Hearth Isle was laid out half as wide again and Storm's island lay further out: what stood by the house stands by the house, what stood by the van by the van, and the rest goes along with the ground
  const spread = q => {
    if (q.wide > 2) return q;
    q.wide = 3;
    const P = WAS,
      k = PLAN.SPREAD,
      marks = [[0, 0], [9, 9], [0, 146], ...["GARDEN", "PATCH", "CART", "HOME", "COTTAGE", "VAN", "TABLE", "BOARD", "STALL", "TREE"].map(n => P[n].map(v => v / k)), ...P.THINGS.map(v => v.map(n => n / k))]; // prettier-ignore
    for (const p of Array.isArray(q.put) ? q.put : []) {
      if (!Array.isArray(p) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
      const [x, z] = [p[1], p[2]];
      if (Math.hypot(x, z) < 205) {
        const m = marks.map(m => [Math.hypot(x - m[0], z - m[1]), m]).sort((a, b) => a[0] - b[0])[0],
          // (the fire and the well's own middle stay where they are)
          at = m[1][0] === 9 ? [9, 9] : m[1].map(v => v * k);
        [p[1], p[2]] = m[0] < 30 ? [at[0] + x - m[1][0], at[1] + z - m[1][1]] : [x * k, z * k];
      } else if (Math.hypot(x + 440, z + 640) < 175) [p[1], p[2]] = [x - 100, z - 130];
    }
    redrawn(q, (x, z) =>
      Math.hypot(x, z) < 205
        ? (x, z) => [x * k, z * k]
        : Math.hypot(x + 440, z + 640) < 175
          ? (x, z) => [x - 100, z - 130]
          : null,
    );
    // (and he wakes up at home, and the boats lie where boats lie)
    q.at = q.boat = q.fleet = null;
    return q;
  };
  // a save from before there was this much water between them: what I had put out goes along with the island it stands on, and so do the islands I raised (those on the chart to where their number is now)
  // (each of these steps takes it to where things lay after that step, and the next one goes on from there: `then` in land.js is where ours lay after this one)
  const part = q => {
    if (q.wide > 3) return q;
    q.wide = 4;
    const mine = (q.made && Array.isArray(q.made.isles) && q.made.isles) || [],
      // (whoever had to move aside for a wide island lay where `lay` says, and so did all that stood there)
      lay = (q.lay && typeof q.lay === "object" && q.lay) || {},
      aside = id => {
        const p = Object.hasOwn(lay, id) && lay[id];
        return Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? { x: p[0], z: p[1], r: p[2] } : null;
      },
      friends = ((q.chart && Array.isArray(q.chart.L) && q.chart.L) || [])
        .map(e => (e && e.out && e.isle) || {})
        .filter(i => CHART.good(i.n) && Number.isFinite(i.r)),
      L = [
        ...I.L.filter(i => i.was).map(i => ({ x: i.was[0], z: i.was[1], r: i.then[2], to: i.then.slice(0, 2) })),
        // (one with a number lies where that is, whatever it says of itself)
        ...mine
          .map(i => {
            const c = CHART.good(i.n) && lain(i.n);
            return c
              ? { x: c.x / I.APART2, z: c.z / I.APART2, r: i.r || 90, ...aside(i.id), to: [c.x, c.z], i }
              : { x: i.x, z: i.z, r: i.r || 90, ...aside(i.id), to: [i.x * I.APART2, i.z * I.APART2], i };
          })
          .filter(i => Number.isFinite(i.x) && Number.isFinite(i.z)),
        // (friends' islands on my chart lay by their numbers too, and those out of packs lie where the pack says, now as then)
        ...friends.map(({ id, n, r }) => {
          const c = lain(n);
          return { id, x: c.x / I.APART2, z: c.z / I.APART2, r, ...aside(id), to: [c.x, c.z] };
        }),
        // (but Slow's and Cog's went further out with ours. In a save from before there were any, one of mine may lie where they were, and then what is there is mine)
        ...PACKS.places(q.packs)
          .map(({ id, x, z, r, ours }) => {
            const [k, w] = ours ? [I.APART2, I.WIDE] : [1, 1];
            return { id, x: x / w / k, z: z / w / k, r, ours, ...aside(id), to: [x / w, z / w] };
          })
          .filter(i => !i.ours || aside(i.id) || !mine.some(m => Math.hypot(m.x - i.x, m.z - i.z) < (m.r || 90) + i.r)),
      ];
    const near = (x, z) => L.map(i => [Math.hypot(x - i.x, z - i.z) - i.r, i]).sort((a, b) => a[0] - b[0])[0][1];
    for (const p of Array.isArray(q.put) ? q.put : []) {
      if (!Array.isArray(p) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
      const n = near(p[1], p[2]);
      p[1] += n.to[0] - n.x;
      p[2] += n.to[1] - n.z;
    }
    redrawn(q, (x, z) => {
      const n = near(x, z);
      return (x, z) => [x + n.to[0] - n.x, z + n.to[1] - n.z];
    });
    for (const { i, to } of L) if (i) [i.x, i.z] = to;
    // (and that is where each lies as far as the save knows. From there on it is `lie` in made.js that moves them, with all that is on them)
    q.lay = Object.fromEntries(L.filter(p => p.id || (p.i && p.i.n)).map(p => [p.id || p.i.id, [...p.to, p.r]]));
    q.at = q.boat = q.fleet = null;
    return q;
  };
  // where a number lay before the sea was as wide as it is
  const lain = n => CHART.at(n, 630);
  // from here on whatever has gone with an island is in `gone`, and no later step moves it again: where one island lies now another may have lain.
  // First of all the islands players raised, those of friends and those out of packs, for the wider sea. (If they lie elsewhere than their number says, because a wide one has made them move aside, that is `lie`'s in made.js)
  const others = (q, gone) => {
    if (q.wide > 7) return q;
    const mine = ((q.made && Array.isArray(q.made.isles) && q.made.isles) || []).filter(
        i => i && Number.isFinite(i.x) && Number.isFinite(i.z),
      ),
      lay = (q.lay && typeof q.lay === "object" && q.lay) || {},
      lies = (id, x, z, r) => {
        const p = Object.hasOwn(lay, id) && lay[id];
        return Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? { x: p[0], z: p[1], r: p[2] } : { x, z, r };
      },
      charted = ({ id, n, r }, i) => ({ id, i, ...lies(id, lain(n).x, lain(n).z, r || 90), to: [CHART.at(n).x, CHART.at(n).z] }),
      L = [
        ...mine.map(i =>
          CHART.good(i.n) ? charted(i, i) : { id: i.id, i, ...lies(i.id, i.x, i.z, i.r || 90), to: [i.x * I.WIDE, i.z * I.WIDE] },
        ),
        ...((q.chart && Array.isArray(q.chart.L) && q.chart.L) || [])
          .map(e => (e && e.out && e.isle) || {})
          .filter(i => CHART.good(i.n) && Number.isFinite(i.r))
          .map(i => charted(i)),
        // (Slow's and Cog's: in a save from before there were any, one of mine may lie where they came to be, and then what is there is mine)
        ...PACKS.places(q.packs)
          .map(({ id, x, z, r, ours }) => {
            const w = ours ? I.WIDE : 1;
            return { id, ours, ...lies(id, x / w, z / w, r), to: [x, z] };
          })
          .filter(o => !o.ours || Object.hasOwn(lay, o.id) || !mine.some(m => Math.hypot(m.x - o.x, m.z - o.z) < (m.r || 90) + o.r)),
      ]; // prettier-ignore
    const on = (x, z) =>
      L.map(o => [Math.hypot(x - o.x, z - o.z) - o.r, o])
        .filter(o => o[0] < 30)
        .sort((a, b) => a[0] - b[0])
        .map(o => o[1])[0];
    for (const p of Array.isArray(q.put) ? q.put : []) {
      if (!Array.isArray(p) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
      const o = on(p[1], p[2]);
      if (!o) continue;
      p[1] += o.to[0] - o.x;
      p[2] += o.to[1] - o.z;
      gone.add(p);
    }
    for (const t of Array.isArray(q.rooms) ? q.rooms : []) {
      const p = t && (Array.isArray(t.pts) ? t.pts[0] : t.at),
        o = Array.isArray(p) && on(...p);
      if (!o) continue;
      redrawn({ rooms: [t] }, () => (x, z) => [x + o.to[0] - o.x, z + o.to[1] - o.z]);
      gone.add(t);
    }
    for (const { i, to } of L) if (i) [i.x, i.z] = to;
    q.lay = Object.fromEntries(L.map(o => [o.id, [...o.to, o.r]]));
    // (the lost isles lie where they lie, for `lie`: what stands on them is taken along by the steps below)
    for (const i of I.L) if (i.old) q.lay[i.id] = [i.x, i.home, i.r];
    q.at = q.boat = q.fleet = null;
    return q;
  };
  // and one from before the lost isles grew: where they lay, and how large they were
  const grown = (q, gone) => {
    if (q.wide > 4) return q;
    q.wide = 5;
    const L = [["crown", 81, -3145, 238], ["ears", -864, -2875, 205], ["stair", 945, -2781, 215]].map(([id, x, z, r]) => ({ x, z, r, i: I.L.find(i => i.id === id) })); // prettier-ignore
    const on = (x, z, w) => L.find(o => o.i && Math.hypot(x - o.x, z - o.z) < o.r * 1.1 + w);
    for (const p of Array.isArray(q.put) ? q.put : []) {
      const o = Array.isArray(p) && !gone.has(p) && on(p[1], p[2], 0);
      if (!o) continue;
      p[1] = o.i.x + ((p[1] - o.x) * o.i.r) / o.r;
      p[2] = o.i.home + ((p[2] - o.z) * o.i.r) / o.r;
      gone.add(p);
    }
    const near = v => Array.isArray(v) && v.length > 1 && v.slice(0, 3).some((_, k) => Number.isFinite(v[k]) && Number.isFinite(v[k + 1]) && on(v[k], v[k + 1], 700)); // prettier-ignore
    if (near(q.at) || near(q.boat)) q.at = q.boat = q.fleet = null;
    return q;
  };
  // and one from before Hearth was built anew: what was by the house is by the house, what was by the van by the van. What was nowhere in particular stays where it was, if there is still land, or goes to the nearest there is
  const anew = (q, gone) => {
    if (q.wide > 5) return q;
    q.wide = 6;
    // (what somebody had shaped on our islands was drawn on maps of land that isn't there any more. It is kept, and laid out nowhere)
    if (q.made && q.made.ours && Object.keys(q.made.ours).length) [q.shaped, q.made.ours] = [q.made.ours, {}];
    const P = PLAN.hearth,
      marks = [[[0, 0], [0, 0]], ...["GARDEN", "PATCH", "CART", "HOME", "COTTAGE", "VAN", "TABLE", "BOARD", "STALL", "TREE"].map(n => [WAS[n], P[n]])], // prettier-ignore
      dry = (x, z) =>
        I.h(x, z) > SEA + 1 && !P.clear.some(c => c[2] > 40 && Math.hypot(c[0] - x, c[1] - z) < c[2] * 0.8),
      by = (x, z) => marks.map(m => [Math.hypot(x - m[0][0], z - m[0][1]), m]).sort((a, b) => a[0] - b[0])[0];
    for (const p of Array.isArray(q.put) ? q.put : []) {
      if (!Array.isArray(p) || !Number.isFinite(p[1]) || !Number.isFinite(p[2]) || Math.hypot(p[1], p[2]) > 262)
        continue;
      if (gone.has(p)) continue;
      gone.add(p);
      const [x, z] = [p[1], p[2]],
        [d, [from, to]] = by(x, z);
      if (d < 44) [p[1], p[2]] = [to[0] + x - from[0], to[1] + z - from[1]];
      if (d < 44 && d > 30 ? !(I.h(p[1], p[2]) > SEA + 0.6) : d >= 44 && !dry(p[1], p[2])) {
        for (let k = 0; k < 400; k++) {
          const a = k * 2.4,
            u = x + Math.sin(a) * k * 0.5,
            v = z + Math.cos(a) * k * 0.5;
          if (dry(u, v)) {
            [p[1], p[2]] = [u, v];
            break;
          }
        }
      }
    }
    redrawn(
      q,
      (x, z) => {
        const [d, [from, to]] = by(x, z);
        return Math.hypot(x, z) > 262 || d > 60 ? null : (x, z) => [to[0] + x - from[0], to[1] + z - from[1]];
      },
      gone,
    );
    q.at = q.boat = q.fleet = null;
    return q;
  };
  // and one from before the nine others had shores of their own, and lay further apart: what stood by something goes with that, the rest with the ground
  const apart = (q, gone) => {
    if (q.wide > 6) return q;
    q.wide = 7;
    const LAY = { palm: [-714, -316], pine: [564, -744], ember: [878, 281], frost: [-1101, 225], marsh: [-153, -880], high: [1127, -285], gold: [-810, -1155], loose: [372, 888], lantern: [-531, 714] }, // prettier-ignore
      K = PLAN.K,
      L = Object.entries(LAY).map(([id, [x, z]]) => ({
        x,
        z,
        i: I.L.find(i => i.id === id),
        k: id === "marsh" || id === "frost" ? 1 : K,
      }));
    for (const p of Array.isArray(q.put) ? q.put : []) {
      if (!Array.isArray(p) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
      const o = !gone.has(p) && L.find(o => o.i && Math.hypot(p[1] - o.x, p[2] - o.z) < 240);
      if (!o) continue;
      gone.add(p);
      const [P, W] = [PLAN[o.i.id], PLAN.WAS[o.i.id]],
        own = ["marsh", "frost", "high", "gold"].includes(o.i.id),
        flat = v => (own ? [v[0], v[1]] : [o.i.dx * v[0] + o.i.dz * v[1], o.i.dz * v[0] - o.i.dx * v[1]]),
        [a, b] = [p[1] - o.x, p[2] - o.z],
        marks = Object.keys(W).filter(n => Array.isArray(W[n]) && typeof W[n][0] === "number" && P[n]).map(n => [flat(W[n]), flat(P[n])]), // prettier-ignore
        m = marks.map(m => [Math.hypot(a - m[0][0], b - m[0][1]), m]).sort((s, t) => s[0] - t[0])[0];
      let [x, z] = m && m[0] < 30 ? [m[1][1][0] + a - m[1][0][0], m[1][1][1] + b - m[1][0][1]] : [a * o.k, b * o.k];
      // (where there was land and is water now: to the nearest that is dry)
      const [x0, z0] = [x, z];
      for (let k = 0; k < 500 && !(I.h(o.i.x + x, o.i.z + z) > SEA + 2.4); k++) [x, z] = [x0 + Math.sin(k * 2.4) * k * 0.5, z0 + Math.cos(k * 2.4) * k * 0.5]; // prettier-ignore
      [p[1], p[2]] = [o.i.x + x, o.i.z + z];
    }
    redrawn(
      q,
      (x, z) => {
        const o = L.find(o => o.i && Math.hypot(x - o.x, z - o.z) < 240);
        return o && ((x, z) => [o.i.x + (x - o.x) * o.k, o.i.z + (z - o.z) * o.k]);
      },
      gone,
    );
    q.at = q.boat = q.fleet = null;
    return q;
  };
  // and one from before the sea was as wide as it is: every island has gone further out, and what stands on it with it. Those people raised keep their numbers, and those are further apart now
  const farther = (q, gone) => {
    if (q.wide > 7) return q;
    q.wide = 8;
    const LAY = { palm: [-830, -410], pine: [750, -730], ember: [830, 460], frost: [-1080, 270], marsh: [-10, -950], high: [1360, -70], gold: [-730, -1150], loose: [320, 1060], lantern: [-500, 870], crown: [100, -3460], ears: [-1300, -3080], stair: [1310, -2980] }, // prettier-ignore
      L = I.L.filter(i => LAY[i.id]).map(i => ({ x: LAY[i.id][0], z: LAY[i.id][1], r: i.r * 1.6, to: [i.x, i.home || i.z] })),
      on = (x, z) => L.map(o => [Math.hypot(x - o.x, z - o.z) / o.r, o]).sort((a, b) => a[0] - b[0]).filter(o => o[0] < 1).map(o => o[1])[0]; // prettier-ignore
    for (const p of Array.isArray(q.put) ? q.put : []) {
      if (!Array.isArray(p) || gone.has(p) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
      const o = on(p[1], p[2]);
      if (o) ((p[1] += o.to[0] - o.x), (p[2] += o.to[1] - o.z));
    }
    redrawn(
      q,
      (x, z) => {
        const o = on(x, z);
        return o && ((x, z) => [x + o.to[0] - o.x, z + o.to[1] - o.z]);
      },
      gone,
    );
    q.at = q.boat = q.fleet = null;
    return q;
  };
  // and one from before Slow's and Cog's islands were built anew: what was put out there lies as far from the middle as it did, or on the nearest ground beside it that is dry, level and nobody's way
  const rebuilt = q => {
    if (q.wide > 8) return q;
    q.wide = 9;
    const WAS = 90, // (neither was wider than that)
      lay = (q.lay && typeof q.lay === "object" && q.lay) || {},
      L = PACKS.places(q.packs)
        // (one that the save has never laid out has nothing on it: what lies there is the player's own)
        .filter(
          o =>
            o.ours &&
            Object.hasOwn(SHORES.LENT, o.lay) &&
            Array.isArray(lay[o.id]) &&
            lay[o.id].slice(0, 2).every(Number.isFinite),
        ) // prettier-ignore
        .map(o => ({ S: SHORES.LENT[o.lay], x: lay[o.id][0], z: lay[o.id][1] })),
      on = (x, z, w) => L.find(o => Math.hypot(x - o.x, z - o.z) < w);
    for (const p of Array.isArray(q.put) ? q.put : []) {
      const o = Array.isArray(p) && Number.isFinite(p[1]) && Number.isFinite(p[2]) && on(p[1], p[2], WAS);
      if (!o) continue;
      const [a, b] = [p[1] - o.x, p[2] - o.z];
      for (let k = 0; k < 900; k++) {
        const [x, z] = [a + Math.sin(k * 2.4) * Math.sqrt(k) * 6, b + Math.cos(k * 2.4) * Math.sqrt(k) * 6];
        if (!SHORES.free(o.S, x, z, 4)) continue;
        [p[1], p[2]] = [o.x + x, o.z + z];
        break;
      }
    }
    const near = v => Array.isArray(v) && [0, 1].some(k => Number.isFinite(v[k]) && Number.isFinite(v[k + 1]) && on(v[k], v[k + 1], 330)); // prettier-ignore
    if (near(q.at) || near(q.boat) || (Array.isArray(q.fleet) && q.fleet.some(near))) q.at = q.boat = q.fleet = null;
    return q;
  };
  const mended = q => {
    const gone = new Set();
    part(spread(widen(q)));
    for (const f of [others, grown, anew, apart, farther, rebuilt]) f(q, gone);
    // (the rings lie as far apart as the islands do: a time from the narrower sea could never be beaten)
    if (q.sky && typeof q.sky === "object" && !q.sky.wide) {
      q.sky.wide = 1;
      if (q.sky.best > 0) q.sky.best = Math.round(q.sky.best * 17.5) / 10;
      for (const k in q.sky.ways || {}) if (q.sky.ways[k] > 0) q.sky.ways[k] = Math.round(q.sky.ways[k] * 17.5) / 10;
    }
    // (and one from before Chips had his yard: whoever had the two ships keeps them)
    q.yard = BOATS.clean(q.yard || { boats: ["sloop", "brigantine"] });
    return q;
  };
  let S = fresh();
  const load = () => {
    try {
      const t = localStorage.getItem(KEY);
      if (t) S = Object.assign(fresh(), mended(JSON.parse(t)));
    } catch (e) {
      kept = false;
    }
  };
  // the pictures are some megabytes. Kept with the rest they were all written again at every save, while the picture stood still, and a browser asked for that much at once may forget it: they are in its database instead, and only go there when there is a new one. Where there is none (or none that opens) they stay with the rest, as they used to
  const ALBUM = (() => {
    const OWN = SLOTS.at("album"); // (each of my isles has its own)
    let db = null,
      safe = false,
      last = "";
    const sign = () => S.album.map(q => q[2]).join(),
      put = then => {
        const s = sign();
        if (!db || s === last) return;
        const t = db.transaction("kept", "readwrite");
        t.objectStore("kept").put(S.album, OWN);
        t.oncomplete = () => {
          last = s;
          if (then) then();
        };
      };
    return {
      get safe() {
        return safe;
      },
      keep: () => safe && put(),
      // what is there and what came with the save, in the order it was taken
      open: () =>
        new Promise(done => {
          const q = indexedDB.open("isles", 1);
          q.onupgradeneeded = () => q.result.createObjectStore("kept");
          q.onerror = q.onblocked = done;
          q.onsuccess = () => {
            db = q.result;
            const g = db.transaction("kept").objectStore("kept").get(OWN);
            g.onerror = done;
            g.onsuccess = () => {
              const had = Array.isArray(g.result) ? g.result : [],
                mine = S.album.map(p => p[2]);
              S.album = had
                .filter(p => !mine.includes(p[2]))
                .concat(S.album)
                .sort((a, b) => a[2] - b[2])
                .slice(-40); // (as many as the drawer holds: see snap)
              last = had.map(p => p[2]).join();
              // (only when they are in there do they leave the other place)
              const good = () => {
                safe = true;
                keep();
                done();
              };
              if (sign() === last) good();
              else put(good);
            };
          };
        }).catch(() => {}),
      // the pictures of other isles of mine, or these: put there, or gone. It says whether that is so
      give: (id, L) =>
        new Promise(done => {
          if (!db) return done(false);
          const t = db.transaction("kept", "readwrite"),
            o = t.objectStore("kept");
          if (L) o.put(L, SLOTS.at("album", id));
          else o.delete(SLOTS.at("album", id));
          t.oncomplete = () => done(true);
          t.onerror = t.onabort = () => done(false);
        }).catch(() => false),
    };
  })();
  // true: it is safe there now
  const keep = () => {
    if (!A || leaving) return false;
    if (settling() && SLOTS.begun()) return false; // (they were begun in another tab while this one still asks)
    if (!SLOTS.same()) {
      if (!gone)
        toast(
          "They were deleted or begun again in another tab. What you do here isn't kept any more.",
          null,
          "These isles are gone",
        );
      gone = true;
      kept = false;
      return false;
    }
    S.last = Date.now();
    const m = A.st.me;
    // (for whoever swims: where they went in)
    S.at = AWAY.on
      ? AWAY.kept.at
      : ARRIVAL.on
        ? ARRIVAL.from
        : g.aboard || WYRM.up
          ? null
          : SWIM.on
            ? SWIM.on.from
            : [m.x, m.z];
    S.boat = [boat.x, boat.z, boat.yaw, boat.kind];
    S.fleet = fleet.map(o => [o.x, o.z, o.yaw, o.kind]);
    if (!N.visiting() && !AWAY.on) S.put = putOut();
    for (;;)
      try {
        // (the pictures lie in a drawer of their own, once they are safe there: ALBUM)
        localStorage.setItem(
          KEY,
          JSON.stringify(S, (k, v) => (v === S.album && ALBUM.safe ? undefined : v)),
        );
        ALBUM.keep();
        kept = true;
        return true;
      } catch (e) {
        // (pictures that lie in the drawer take no room here: letting go of them would help nobody)
        if (!ALBUM.safe && S.album.length > 4 && /quota/i.test(e.name + e.message)) {
          S.album.shift();
          continue;
        }
        kept = false;
        return false;
      }
  };
  const putOut = () =>
    A.st.props.filter(p => !p.fixed).map(p => [p.name, +p.x.toFixed(1), +p.z.toFixed(1), p.size, +p.yaw.toFixed(2)]);
  const log = t => {
    LOG.write("journal", t);
    S.log.unshift([Date.now(), t]);
    S.log.length = Math.min(S.log.length, 60);
  };
  // ---- what is going on
  // long, wide: half her size; room: how much open water she wants about her; draught: how deep she lies; helm and seats: [across, along, the way they look, how, how high]
  const SHIPS = {
    rowboat: {
      name: "the rowboat",
      long: 12,
      wide: 5,
      room: 0,
      draught: 1.75,
      go: [26, 39],
      turn: 1.5,
      zoom: 1.6,
      cast: 15,
      aft: 10,
      lamps: [[2.4, 7.6, -13.2]],
      helm: [0, 2.4, Math.PI, "bench", 1.75],
      seats: [
        [0, -7.4, 0, "bench", 1.75],
        [0, 7.2, 0, "", 2.3],
      ],
    },
    // (one sail, and whoever has the tiller sits in the stern)
    skiff: {
      name: "the skiff",
      long: 18,
      wide: 6.4,
      room: 0,
      draught: 2.1,
      go: [38, 58],
      turn: 1.25,
      zoom: 1.95,
      cast: 17,
      aft: 15,
      lamps: [[2, 11, -19]],
      helm: [0, -10.6, 0, "bench", 2.1],
      seats: [
        [0, 1.4, 0, "bench", 1.8],
        [2.6, 7.5, 0.2, "", 2.6],
        [-2.8, -4.4, -0.2, "", 2.4],
      ],
    },
    sloop: {
      name: "the sloop",
      long: 34,
      wide: 11.5,
      room: 16,
      draught: 4.6,
      go: [48, 74],
      turn: 0.8,
      zoom: 2.7,
      cast: 24,
      aft: 32,
      lamps: [
        [8, 26, -34.7],
        [-8, 26, -34.7],
        [0, 15, -11],
      ],
      helm: [0, -23.6, 0, "helm", 17.5],
      seats: [
        [-3.4, 16.5, 0.3, "", 7.5],
        [3.6, -7, -0.5, "", 7.5],
        [0, 11.7, 0, "", 65.6],
      ],
    },
    brigantine: {
      name: "the brigantine",
      long: 46,
      wide: 13,
      room: 22,
      draught: 4.9,
      go: [43, 66],
      turn: 0.62,
      zoom: 3.2,
      cast: 26,
      aft: 43,
      lamps: [
        [9, 26, -45.7],
        [-9, 26, -45.7],
        [0, 15, -15.5],
      ],
      helm: [0, -30, 0, "helm", 17.5],
      seats: [
        [-3.6, 9.5, 0.3, "", 7.5],
        [4, -11.5, -0.5, "", 7.5],
        [0, -4.2, 0, "", 71.6],
        [0, 38, 0, "", 7.5],
        [-7, -29, -0.4, "", 17.5],
      ],
    },
    galleon: {
      name: "the galleon",
      long: 61,
      wide: 16,
      room: 29,
      draught: 5.2,
      go: [46, 72],
      turn: 0.46,
      zoom: 3.9,
      cast: 30,
      aft: 57,
      lamps: [
        [11, 26, -59.5],
        [-11, 26, -59.5],
        [0, 15, -22.5],
      ],
      helm: [0, -38, 0, "helm", 17.5],
      seats: [
        [-4.4, 14, 0.3, "", 7.5],
        [5, -9, -0.5, "", 7.5],
        [0, -16.2, 0, "", 69.6],
        [0, 50, 0, "", 7.5],
        [-9, -37, -0.4, "", 17.5],
        [6, 26, 0.6, "", 7.5],
      ],
    },
  };
  // How large each is on the isles, where somebody is 17 high. What is aboard (helm, seats, lamps, deck.js) stays in the ship's own measure and goes with her; how long and wide she is, how deep and how much water she wants are in the isles'
  for (const [n, k] of Object.entries({ rowboat: 1.25, skiff: 1.4, sloop: 1.5, brigantine: 1.75, galleon: 1.9 })) {
    const q = SHIPS[n];
    q.size = k;
    for (const v of ["long", "wide", "room", "draught", "aft"]) q[v] *= k;
    q.cast += q.wide * (1 - 1 / k);
    q.zoom *= k ** 0.7;
    q.go = q.go.map(v => v * k ** 0.4);
    q.turn *= k ** -0.3;
  }
  const R0 = k => !SHIPS[k].room; // (an open boat, that no one walks about in)
  const afloat = (kind, x, z, yaw) => ({ kind, x, z, yaw, v: 0, tr: 0, live: {} });
  // boat: the one I took last. fleet: my others, where I left them
  const fleet = [],
    boat = { kind: "rowboat", x: 0, z: 0, yaw: 0, v: 0, tr: 0, live: {}, far: 0 },
    fits = (x, z, k) => {
      const R = SHIPS[k].room;
      if (!deep(x, z)) return false;
      if (!R) return true;
      for (let j = 0; j < 10; j++)
        if (I.h(x + Math.sin(j * 0.628) * R, z + Math.cos(j * 0.628) * R) > -4.2) return false;
      if (BOATS.inTheWay(x, z, SHIPS[k].wide + 1)) return false;
      return !I.L.some(i => {
        const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
          v = (x - i.x) * i.dz - (z - i.z) * i.dx;
        return u > (i.quay || i.r * 0.84) && u < i.end + 6 + R * 0.45 && Math.abs(v) < 5 + R * 0.6;
      });
    };
  const take = o => {
    const i = fleet.indexOf(o);
    if (i < 0) return;
    fleet[i] = afloat(boat.kind, boat.x, boat.z, boat.yaw);
    Object.assign(boat, o, { v: 0, tr: 0 });
  };
  // how far a hull is, and the nearest of mine within a stride
  const toHull = (o, m) => {
    const q = SHIPS[o.kind],
      s = Math.sin(o.yaw),
      c = Math.cos(o.yaw),
      x = m.x - o.x,
      z = m.z - o.z,
      u = Math.max(-q.long * 0.8, Math.min(q.long * 0.8, x * s + z * c));
    return Math.hypot(x - s * u, z - c * u) - q.wide;
  };
  const byMe = m =>
    [boat, ...(N.visiting() ? [] : fleet)]
      .map(o => [toHull(o, m), o])
      .filter(q => q[0] < 20)
      .sort((a, b) => a[0] - b[0])
      .map(q => q[1])[0] || null;
  // which side of a landing stage is mine, and how far over: the other one is Captain Bill's (ferry.js), and a ship lies across, so by half her length and more
  const overBy = k => (SHIPS[k].room ? SHIPS[k].long * 1.5 + 10 : 15);
  // each of my others at its mooring: the sloop off the end of the stage at home, the brigantine at Pinewood, for whoever gets there
  // (side: how far over from the landing stage her middle lies. She lies across, so a large one by half her length and a little at the least, or she would close the way in)
  const moor = (k, i, side) => {
    const Q = SHIPS[k],
      off = Q.room ? Math.max(Math.abs(side), Q.long * 1.5 + 8) : Math.abs(side),
      // (on the other side, where this one is too shallow for her)
      at = v => {
        for (let u = i.end + Math.max(14, Q.wide + 2); u < i.end + 60; u += 2) {
          const x = i.x + i.dx * u - i.dz * v,
            z = i.z + i.dz * u + i.dx * v;
          if (fits(x, z, k)) return [x, z];
        }
        return null;
      },
      a = Math.sign(side) || 1,
      [x, z] = at(a * off) ||
        at(-a * off) ||
        at(side) || [i.x + i.dx * (i.end + 60) - i.dz * side, i.z + i.dz * (i.end + 60) + i.dx * side];
    return afloat(k, x, z, Math.atan2(i.dx, i.dz) + Math.PI / 2);
  };
  // (a large one whose hull lies over a landing stage or across the way in to it, as they came to lie when they grew: to one side, there)
  const cleared = o => {
    const i =
      SHIPS[o.kind].room &&
      I.L.find(i => {
        for (let u = i.end - 6; u < i.end + 64; u += 4)
          if (toHull(o, { x: i.x + i.dx * u, z: i.z + i.dz * u }) < 2) return true;
        return false;
      });
    if (!i) return o;
    const q = moor(o.kind, i, (o.z - i.z) * i.dx - (o.x - i.x) * i.dz < 0 ? -1 : 1);
    return fits(q.x, q.z, q.kind) ? q : o;
  };
  const RING = PLAN.ember.RING; // (on Ember Rock, from its middle: toward the water, across)
  const g = {
    aboard: false,
    riding: null,
    crew: [],
    get mate() {
      return this.crew[0] || null;
    },
    line: null,
    isle: I.L[0],
    guests: [],
    says: [],
    tod: "",
    hearts: [],
    shot: null,
    next: 12,
    seen: -99,
    quick: 1,
    dig: null,
  };
  // the hour: the one outside, or a day in a quarter of an hour
  const TOD = () => {
      const theirs = N.hour();
      if (theirs) return theirs;
      if (g.hour) return g.hour; // (said in the console)
      const t = outside();
      // (slept through some of it: till the hour outside goes on by itself)
      if (g.slept && g.slept[0] !== t) g.slept = null;
      return g.slept ? g.slept[1] : t;
    },
    oclock = () =>
      S.clock === "quick" ? ((T / 900) * 24 + 9) % 24 : new Date().getHours() + new Date().getMinutes() / 60,
    // for the dial: the hour it is, or one that goes with the light there is (slept into, or a friend's)
    // the hour the light is making for: the one it is, or where only a word is known (slept into, a friend's, said in the console) one that goes with that
    aim = () => {
      if (N.clock() !== null) return N.clock();
      const t = TOD();
      return t !== outside() || (N.hour() && t) ? HOURS.WORD[t] : oclock();
    },
    hourNow = () => (HOURS.now === null ? oclock() : HOURS.now),
    outside = () => {
      const q = oclock();

      return q < 5.5 || q >= 21.5 ? "night" : q < 7.5 || q >= 19.5 ? "dusk" : q >= 17 ? "eve" : "day";
    },
    HOUR = { day: "daytime", eve: "evening", dusk: "dusk", night: "night" };
  const lies = x => I.at(x.x, x.z, 1.6),
    // (when the lamps are up)
    dark = () => HOURS.lit > 0.5;
  // ---- words. Nothing is said twice while anybody could remember it
  const told = [];
  const fresh1 = L => {
    const F = L.filter(t => !told.includes(t)),
      t = one(F.length ? F : L);
    told.push(t);
    if (told.length > 70) told.shift();
    return t;
  };
  const say = (b, text, secs = Math.min(7, 2.2 + text.length * 0.055), bang) => {
    g.says = g.says.filter(s => {
      if (s.b !== b) return true;
      s.el.remove();
      return false;
    });
    // (whoever you have stopped to talk to has a box at the foot of the picture; the rest say it over their heads)
    const near = !bang && MOMENTS.with(b),
      el = near ? UI.box(b.name, cap(name(b.name)), text) : document.createElement("div");
    if (near) {
      for (const s of g.says) if (s.box) s.t = 0;
      secs = Math.max(secs, 3.4);
      MOMENTS.hold(secs);
    } else {
      el.className = "say" + (bang ? " bang" : "");
      if (bang) el.textContent = text;
      else UI.type(el, text);
    }
    $("says").append(el);
    g.says.push({ b, el, t: secs, box: near, text });
    N.said(b, text, bang);
    SOUND.talk(b, text);
  };
  const lineOf = (b, ctx) => {
    const q = W.quirk[b.name],
      L = [
        [W.lines.any, 3],
        [W.lines[q] || W.lines.any, 4],
      ];
    const own = MADE.says(b.name);
    if (own.length) L.push([own, 1 + own.length * 1.5]);
    if (ctx && W.lines[ctx]) L.push([W.lines[ctx], 5]);
    if (dark() && ctx !== "boat") L.push([W.lines.night, 1.5]);
    if (WEATHER.wet > 0.4) L.push([WINTER.on() ? W.lines.snow : W.lines.rain, 9]);
    else if (WINTER.on()) L.push([W.lines.snow, 2.5]);
    let r = rnd(L.reduce((s, l) => s + l[1], 0));
    for (const [l, w] of L) if ((r -= w) <= 0) return fresh1(l);
    return fresh1(W.lines.any);
  };
  const pairOf = (a, b) => [a, b].sort().join("+"),
    bond = (a, b, k = 1) => {
      const p = pairOf(a.name, b.name),
        was = S.bonds[p] || 0;
      S.bonds[p] = Math.min(50, was + k);
      g.hearts.push({ a, b, t: 0 });
      if (Math.floor(S.bonds[p] / 10) > Math.floor(was / 10)) {
        const t = cap(name(a.name)) + " and " + name(b.name) + " are closer than they were.";
        log(t);
        toast(t);
      }
    },
    hearts = p => Math.min(5, Math.floor((S.bonds[p] || 0) / 10));
  let toastT = 0;
  const toast = (t, img, b) => {
    LOG.write("notice", b ? b + ": " + t : t);
    const e = $("toast");
    e.replaceChildren();
    if (img) {
      const i = new Image();
      i.src = img;
      i.alt = "";
      e.append(i);
    }
    const d = document.createElement("div");
    if (b) {
      const h = document.createElement("b");
      h.textContent = b;
      d.append(h);
    }
    d.append(t);
    e.append(d);
    e.hidden = false;
    UI.pop(e);
    toastT = img ? 6 : 4.5;
  };
  // ---- getting about
  // (what is put out and is soft, or no higher than a knee, is walked through)
  const SOFT = new Set([
    "log",
    "w_picnic",
    "flower",
    "shrub",
    "obj_cushion",
    "obj_ball",
    "fs_stool",
    "vase",
    "balloons",
    "bonsai",
    "pot_palm",
    "signw",
  ]);
  const land = (x, z) => A.high(x, z),
    open = (b, x, z) =>
      !A.blocked(Object.assign({}, b, { x: 1e6, z: 1e6, y: undefined }), x, z) && I.h(x, z) > SEA + 0.4;
  const onDock = (i, x, z) => {
      const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
        v = (x - i.x) * i.dz - (z - i.z) * i.dx;
      return u > (i.quay || i.r * 0.84) && Math.abs(v) < 5;
    },
    root = i => {
      const u = i.quay ? i.quay - 14 : i.r * 0.74;
      return [i.x + i.dx * u, i.z + i.dz * u];
    };
  const some = (b, i, k = 0.7) => {
    // (where the land has cliffs and rivers, only what one can walk to)
    if (i.map)
      for (let n = 0; n < 40 && i.map.open.length; n++) {
        const [a, c] = i.map.middle(one(i.map.open)),
          x = i.x + a + rnd(-1.5, 1.5),
          z = i.z + c + rnd(-1.5, 1.5);
        if (Math.hypot(a, c) < i.r * k && open(b, x, z)) return [x, z];
      }
    for (let n = 0; n < 40; n++) {
      const a = rnd(TAU),
        d = i.r * k * Math.sqrt(Math.random()),
        x = i.x + Math.cos(a) * d,
        z = i.z + Math.sin(a) * d;
      if (open(b, x, z)) return [x, z];
    }
    return [i.x + i.dx * 20, i.z + i.dz * 20];
  };
  // where to stand and talk to somebody: on the near side if that bears, else as near to it as does. Out on a landing stage that is along the boards, never beside them in the sea
  const beside = (b, o) => {
    const a0 = Math.atan2(b.x - o.x, b.z - o.z);
    for (const k of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI]) {
      const x = o.x + Math.sin(a0 + k) * 7.5,
        z = o.z + Math.cos(a0 + k) * 7.5;
      if (open(b, x, z) || (onDock(o.isle, x, z) && land(x, z) > 0.5)) return [x, z];
    }
    return null;
  };
  // a place by a fire, a towel: the first that nobody has, or is on the way to
  const spotFor = (b, i, k) =>
    I.SPOTS(i).find(
      q =>
        (q[3] === "sit") === (k === "sit") &&
        ![A.st.me, ...A.st.herd].some(
          o =>
            o !== b &&
            (Math.hypot(o.x - q[0], o.z - q[1]) < 3.5 ||
              (o.path && Math.hypot(o.path[o.path.length - 1][0] - q[0], o.path[o.path.length - 1][1] - q[1]) < 1)),
        ),
    );
  const send = (b, to, then) => {
    const i = b.isle,
      p = [];
    if (onDock(i, b.x, b.z) !== onDock(i, to[0], to[1])) p.push(root(i));
    p.push(to);
    // round by the steps and the bridges, if there are any
    if (i.map) {
      const L = [[b.x, b.z], ...p];
      p.length = 0;
      for (let k = 1; k < L.length; k++) {
        const [a, c] = [L[k - 1], L[k]],
          way = i.map.route(a[0] - i.x, a[1] - i.z, c[0] - i.x, c[1] - i.z);
        p.push(...(way ? way.map(q => [q[0] + i.x, q[1] + i.z]) : [c]));
      }
    }
    b.path = p;
    b.then = then || null;
    b.long = 0;
    b.slow = 0;
    b.since = 0;
    b.best = 1e9;
    b.tries = 0;
    b.stop = !!b.act;
  };
  // true while on the way
  const walk = (b, dt) => {
    if (!b.path) return false;
    const q = b.path[0],
      dx = q[0] - b.x,
      dz = q[1] - b.z,
      l = Math.hypot(dx, dz);
    if (l < (b.path.length > 1 ? 4 : 1.6)) {
      b.path.shift();
      if (!b.path.length) {
        b.path = null;
        const f = b.then;
        b.then = null;
        if (f) f();
      }
      return true;
    }
    // he looks a few steps ahead, and goes round what stands there, by the side he began with
    const to = TREK.next(b, q[0], q[1], b.path.length > 1 ? 3.6 : 1.4, dt);
    if (!to) {
      A.go(b, 0, 0, false, dt);
      return true;
    }
    // (as near as one can get to that: near enough)
    if (l < 9 && TREK.there(b)) {
      TREK.forget(b);
      b.path.shift();
      if (!b.path.length) {
        b.path = null;
        const f = b.then;
        b.then = null;
        if (f) f();
      }
      return true;
    }
    const a0 = Math.atan2(to[0] - b.x, to[1] - b.z),
      // (they wade, and no deeper: into the Marsh's ponds nobody goes, unless they are in one already)
      wades = b.y < -1.4,
      clear = (a, r) => {
        const x = b.x + Math.sin(a) * r,
          z = b.z + Math.cos(a) * r;
        return r > l + 1 || (!A.blocked(b, x, z) && (wades || A.high(x, z, b.y) > -1.4));
      },
      q0 = b.side || (b.id % 2 ? 1 : -1);
    let a = a0;
    if (b.keepT > 0 && clear(b.keepA, 2)) {
      b.keepT -= dt;
      a = b.keepA;
    } else if (!clear(a0, 2.2) || !clear(a0, 5)) {
      a = undefined;
      for (const k of [0.45, 0.9, 1.35, 1.8, 2.3, 2.8])
        for (const e of [q0, -q0])
          if (a === undefined && clear(a0 + k * e, 2.2) && clear(a0 + k * e, 4.5)) {
            a = a0 + k * e;
            b.side = e;
            b.keepA = a;
            b.keepT = 0.45;
          }
      if (a === undefined) a = a0;
    } else if (l < 3 || Math.random() < dt * 0.5) b.side = 0;
    const x = b.x,
      z = b.z;
    b.stuck = false;
    A.go(b, Math.sin(a), Math.cos(a), b.hurry || false, dt);
    if (b.act || b.actK > 0) return true;
    b.slow = (b.slow || 0) * 0.98 + (Math.hypot(b.x - x, b.z - z) < b.K.go * b.k * dt * 0.2 && b.amp > 0.7 ? 0.02 : 0);
    b.long = (b.long || 0) + dt;
    // truly wedged, or far too long about it: he thinks of something else, a step from where he was
    if (b.bestN !== b.path.length || !(l > b.best - 1)) {
      b.best = l;
      b.bestN = b.path.length;
      b.since = 0;
    } else b.since = (b.since || 0) + dt;
    if (b.slow > 0.6 || b.since > 16 || b.long > 60) {
      b.since = 0;
      b.best = 1e9;
      b.slow = b.long = 0;
      b.path = b.then = null;
      b.job = null;
      b.side = 0;
      const [u, v] = some(b, b.isle, 0.6);
      if (!b.held && Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) > 60) [b.x, b.z] = [u, v];
      else A.settleIn(b);
    }
    return true;
  };
  const pose = (b, a) => {
      if (b.act === a && !b.stop) return;
      b.act = a;
      b.actK = Math.min(b.actK, 0.01);
      b.stop = false;
    },
    rest = b => {
      if (b.act) b.stop = true;
    },
    face = (b, o) => {
      b.look = Math.atan2(o.x - b.x, o.z - b.z);
    };
  const idle = (b, dt) => {
    A.go(b, 0, 0, false, dt);
    if (b.look !== undefined) {
      const d = A.turn(b.look - b.yaw);
      b.yaw += d * (1 - Math.exp(-dt * 5));
      b.want = b.yaw;
      if (Math.abs(d) < 0.02) b.look = undefined;
    }
  };
  // ---- friends
  const HOME = I.L[0],
    // whom I asked to live elsewhere than they did (S.moved), and the island of mine that is home (S.home): where the game opens and friends land. Hearth Isle is that for everybody who chose no other, and what goes on there (the fire, the board, the race) stays there
    homeOf = b =>
      (S.moved && Object.hasOwn(S.moved, b.name) && I.L.find(i => i.id === S.moved[b.name])) ||
      I.L.find(i => i.id === W.homes[b.name]) ||
      I.L.find(i => i.id === RESIDENTS.home(b.name)) ||
      HOME,
    homeIsle = () => (S.home && !N.visiting() && I.L.find(i => i.made && i.id === S.home)) || HOME,
    seat = k => {
      const a = (k / 6) * TAU + 0.9;
      return [Math.sin(a) * 11, Math.cos(a) * 11];
    },
    free = b => !b.hold && !b.talk && !b.held && !g.crew.includes(b);
  const choose = b => {
    const w = Object.assign({}, W.likes[W.quirk[b.name]] || W.likes.dreamy),
      home = b.isle === HOME;
    if (dark()) {
      w.sit *= 3;
      w.nap = w.nap * 3 + 1;
      w.walk *= 0.4;
      w.fish *= 0.5;
    }
    if (!home || A.st.herd.some(o => o !== b && o.job === "fish")) w.fish = 0;
    if (!home) w.sit *= 0.6;
    if (b.isle.id !== "loose") delete w.tinker;
    else if (!w.tinker) w.tinker = 0;
    let r = rnd(Object.values(w).reduce((s, v) => s + v, 0));
    for (const k in w) if ((r -= w[k]) <= 0) return k;
    return "walk";
  };
  // those one can be go where they like (the Duke has his tables): from island to island when nobody looks, and mostly to where somebody is who plays, mine or a friend who is over. On the same island they keep about them
  const roams = b =>
      !b.guest &&
      !b.held &&
      Object.hasOwn(W.names, b.name) &&
      (!W.npc.includes(b.name) || (b.name === "storm" && STORM.whole)),
    players = () => [
      { x: A.st.me.x, z: A.st.me.z, at: g.isle, out: g.aboard || WYRM.up || !!SWIM.on || AWAY.on || FERRY.on },
      ...[...N.people.values()]
        .filter(p => p.b && !p.place)
        .map(p => ({ x: p.b.x, z: p.b.z, at: I.at(p.b.x, p.b.z, 1.6), out: p.on >= 0 })),
    ];
  let roamT = 9;
  const roam = dt => {
    if ((roamT -= dt) > 0 || AWAY.on || CARDTABLE.on || BUGS.on || SEEK.on || GREEN.on) return;
    roamT = rnd(9, 20);
    const P = players(),
      far = (x, z, d) => P.every(p => Math.hypot(p.x - x, p.z - z) > d),
      L = A.st.herd.filter(b => roams(b) && free(b) && !b.inn && !b.fishing && b.act !== "sleep" && far(b.x, b.z, 150));
    if (!L.length) return;
    const b = one(L),
      wanted = P.filter(
        p => p.at && !p.out && p.at !== b.isle && A.st.herd.filter(o => roams(o) && o.isle === p.at).length < 3,
      ),
      p = wanted.length && Math.random() < 0.8 ? one(wanted) : null,
      i = p ? p.at : Math.random() < 0.35 ? one(I.L.filter(i => !i.old && far(i.x, i.z, i.r + 90))) : null;
    if (!i || i === b.isle) return;
    // (ashore at the landing stage, or somewhere on the beach if somebody would see them come out of nowhere)
    let at = null;
    for (let n = 0; n < 40 && !at; n++) {
      const [x, z] = n ? some(b, i, 0.86) : root(i);
      if (far(x, z, 78)) at = [x, z];
    }
    if (!at) return;
    b.isle = i;
    b.path = b.then = null;
    b.act = "";
    b.actK = 0;
    [b.x, b.z] = at;
    b.live = {};
    b.came = p ? T : 0;
    A.settleIn(b);
    b.job = "walk";
    b.t = 1;
    if (p) send(b, near2(b, p), () => (b.t = rnd(3, 8)));
  };
  // a place some steps from somebody, where one can stand
  const near2 = (b, p) => {
    for (let n = 0; n < 16; n++) {
      const a = rnd(TAU),
        d = rnd(12, 34),
        q = [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d];
      if (open(b, ...q)) return q;
    }
    return some(b, b.isle);
  };
  const begin = b => {
    // (the Duke sits by his tables, and nowhere else)
    const k0 = choose(b),
      k = (b.job = b.name === "duke" && /^(sit|nap|fish)$/.test(k0) ? "walk" : k0),
      i = b.isle;
    b.t = rnd(16, 46);
    b.look = undefined;
    // (whoever plays draws them: more often than not a walk ends near one of them)
    const by = k === "walk" && roams(b) && Math.random() < 0.6 && players().filter(p => p.at === i && !p.out);
    if (k === "walk")
      send(b, by && by.length ? near2(b, one(by)) : b.name === "duke" ? some2(b, TABLE, 34) : some(b, i), () => {
        b.t = rnd(3, 9);
        if (b.came && T - b.came < 60) {
          b.came = 0;
          const p = by && by.length ? by[0] : A.st.me;
          face(b, p);
          pose(b, "wave");
          if (dist(b, A.st.me) < 60) say(b, fresh1(W.lines.came));
          return;
        }
        if (Math.random() < 0.3) pose(b, one(["think", "wave", "cheer", "dance", "laugh", "flex"]));
      });
    else if (k === "sit" && i === HOME) {
      const s = [0, 1, 2, 3, 4, 5].filter(n => !A.st.herd.some(o => o.seat === n));
      b.seat = s.length ? one(s) : undefined;
      if (b.seat === undefined) {
        b.job = null;
        return;
      }
      const n = b.seat;
      send(b, seat(n), () => {
        if (b.seat !== n) return;
        face(b, { x: 0, z: 0 });
        pose(b, "sit");
        b.t = rnd(30, 80);
      });
    } else if ((k === "sit" || k === "nap") && spotFor(b, i, k)) {
      const q = spotFor(b, i, k);
      send(b, [q[0], q[1]], () => {
        face(b, { x: q[2][0], z: q[2][1] });
        if (q[3] === "sleep" && b.K.legs !== false) b.want += Math.PI / 2; // (he lies across, his head to his right)
        pose(b, q[3]);
        b.t = rnd(40, 110);
      });
    } else if (k === "sit")
      send(b, some(b, i), () => {
        pose(b, "sit");
        b.t = rnd(20, 50);
      });
    else if (k === "tinker") {
      const p = I.from(i, [I.BENCH[0] + 6.4, I.BENCH[1] + rnd(-2.5, 2.5)]),
        c = I.from(i, I.BENCH);
      send(b, p, () => {
        face(b, { x: c[0], z: c[1] });
        pose(b, "tinker");
        b.t = rnd(30, 80);
      });
    } else if (k === "nap")
      send(b, some(b, i, 0.55), () => {
        pose(b, "sleep");
        b.t = rnd(40, 120);
      });
    else if (k === "fish") {
      const q = b.name.length % 2 ? 1 : -1,
        u = i.end - 9;
      send(b, [i.x + i.dx * u + i.dz * q * 2.4, i.z + i.dz * u - i.dx * q * 2.4], () => {
        b.look = b.yaw = b.want = Math.atan2(i.dz * q, -i.dx * q);
        b.t = rnd(70, 170);
        cast(b);
      });
    } else {
      const L = A.st.herd.filter(
        o => o !== b && !o.guest && o.isle === i && free(o) && o.job !== "nap" && o.job !== "fish",
      );
      if (!L.length) {
        b.job = null;
        return;
      }
      const o = one(L),
        t = beside(b, o);
      if (!t) {
        b.job = null;
        return;
      }
      send(b, t, () => {
        if (!free(o) || dist(o, b) > 14) {
          b.job = null;
          return;
        }
        talk(b, o);
      });
    }
  };
  // what a and b talk about, and which of them begins: mostly what is between those two (W.between), while there is some they haven't said lately
  const topic = (a, b) => {
    const wink =
      [a, b].every(q => (g.aboard ? g.crew.includes(q) : dist(q, A.st.me) < 60)) && ASIDE.between(a.name, b.name);
    if (wink) return wink[0] === a.name ? { a, b, L: wink[2].slice() } : { a: b, b: a, L: wink[2].slice() };
    const own = W.between.filter(
        t => !told.includes(t) && ((t[0] === a.name && t[1] === b.name) || (t[0] === b.name && t[1] === a.name)),
      ),
      t = own.length && Math.random() < 0.7 ? one(own) : one(W.talks.filter(t => !told.includes(t))) || one(W.talks);
    told.push(t);
    if (told.length > 70) told.shift();
    if (!own.includes(t)) return { a, b, L: t.slice() };
    return t[0] === a.name ? { a, b, L: t[2].slice() } : { a: b, b: a, L: t[2].slice() };
  };
  const talk = (a, b) => {
    a.talk = b.talk = { ...topic(a, b), k: 0, t: 0.6 };
    const p = pairOf(a.name, b.name);
    if (hearts(p) >= 3 && Math.random() < 0.5) a.talk.L.push(one(W.close));
    for (const q of [a, b]) {
      if (q.path) {
        q.path = null;
        q.then = null;
        q.job = "chat";
      }
      q.t = Math.max(q.t || 0, 12);
    }
    face(a, b);
    if (b.act !== "sit") face(b, a);
  };
  const chatter = (c, dt) => {
    c.t -= dt;
    if (c.t > 0) return;
    const L = c.L;
    if (c.k < L.length) {
      const w = c.k % 2 ? c.b : c.a;
      say(w, L[c.k]);
      c.t = 2.4 + L[c.k].length * 0.045;
      c.k++;
      return;
    }
    bond(c.a, c.b, 2);
    c.a.talk = c.b.talk = null;
    for (const q of [c.a, c.b])
      if (q.job === "chat" && q.act !== "sit" && Math.random() < 0.4) {
        pose(q, "wave");
        q.t = 3;
      } else if (q.job === "chat") q.t = 1;
  };
  const friend = (b, dt) => {
    A.settle(b, dt);
    A.leaping(b, dt);
    if (b.fishing) line(b.fishing, dt);
    if (b.talk) {
      if (b.talk.a === b) chatter(b.talk, dt);
      idle(b, dt);
      return;
    }
    if (b.hold > 0) {
      b.hold -= dt;
      if (b.hold <= 0) b.hold = 0;
      idle(b, dt);
      return;
    }
    if (b.held) return SEAT.live(b, dt);
    // (they sit with somebody, or dance: uses.js)
    if (TAG.holds(b)) return TAG.live(b, dt);
    if (USES.holds(b)) return USES.live(b, dt);
    if (JAM.holds(b)) return JAM.live(b, dt);
    if (walk(b, dt)) return;
    idle(b, dt);
    b.t -= dt;
    if (b.job && b.t > 0) {
      b.mut = (b.mut === undefined ? rnd(5, 30) : b.mut) - dt;
      if (b.mut < 0) {
        b.mut = rnd(24, 70);
        if (b.act !== "sleep" && dist(b, A.st.me) < 90 && g.says.length < 3)
          say(b, lineOf(b, b.inn ? "indoors" : b.job === "sit" && b.isle === HOME ? "fire" : ""));
      }
      return;
    }
    if (b.fishing) {
      b.fishing = null;
    }
    if (b.act) {
      rest(b);
      return;
    }
    b.seat = undefined;
    if (!INDOORS.out(b)) begin(b);
  };
  // ---- visitors: for whoever puts things out
  const putOn = i => A.st.props.filter(p => !p.fixed && I.at(p.x, p.z) === i).length,
    may = (q, i, tod) =>
      !q.lives &&
      (!q.winter || WINTER.on() || (q.cold && q.cold.includes(i.id))) &&
      q.at.includes(i.like || i.id) &&
      (!q.on || q.on.includes(tod)) &&
      putOn(i) >= q.need;
  const shore = i => {
    for (let n = 0; n < 60; n++) {
      const a = rnd(TAU),
        x = i.x + Math.cos(a) * i.r * 0.8,
        z = i.z + Math.sin(a) * i.r * 0.8;
      if (
        I.h(x, z) > SEA + 0.6 &&
        Math.hypot(x - A.st.me.x, z - A.st.me.z) > i.r * 0.7 &&
        (!i.map || i.map.reach(x - i.x, z - i.z))
      )
        return [x, z];
    }
    return [i.x - i.dx * i.r * 0.7, i.z - i.dz * i.r * 0.7];
  };
  const come = (q, i) => {
    const [x, z] = shore(i),
      b = A.being(q.id, x, z);
    A.settleIn(b);
    b.guest = q;
    b.isle = i;
    b.t = 0;
    b.stay = rnd(110, 240);
    b.r = Math.min(b.r, 4);
    b.live = {};
    A.st.herd.push(b);
    g.guests.push(b);
    return b;
  };
  // not on foot: in a boat, on the dragon, or in the water
  // (away: under the isles, where nothing of theirs is)
  const adrift = () => FERRY.on || g.aboard || WYRM.up || !!SWIM.on || AWAY.on;
  const guest = (b, dt) => {
    A.settle(b, dt);
    b.stay -= dt;
    const near = dist(b, A.st.me);
    if (near < 40 && !adrift()) met(b);
    if (b.stay < 0 && (near > 75 || b.going > 14)) {
      leave(b);
      return;
    }
    if (b.stay < 0) b.going = (b.going || 0) + dt;
    if (b.hold > 0) {
      b.hold -= dt;
      if (b.hold <= 0) b.hold = 0;
      idle(b, dt);
      return;
    }
    if (walk(b, dt)) return;
    idle(b, dt);
    b.t -= dt;
    if (b.t < 0) {
      const P = A.st.props.filter(p => !p.fixed && I.at(p.x, p.z) === b.isle);
      let to =
        b.stay < 0
          ? shore(b.isle)
          : P.length && Math.random() < 0.5
            ? (p => [p.x + rnd(-7, 7), p.z + rnd(-7, 7)])(one(P))
            : some(b, b.isle, 0.62);
      if (!open(b, ...to) || (b.isle.map && !b.isle.map.reach(to[0] - b.isle.x, to[1] - b.isle.z)))
        to = some(b, b.isle, 0.5);
      send(b, to, () => {
        b.t = rnd(5, 18);
        if (b.guest && near < 70 && Math.random() < 0.4 && g.says.length < 3) say(b, one(b.guest.say));
      });
    }
  };
  const met = b => {
    if (b.met) return;
    b.met = true;
    const q = b.guest,
      m = S.met[q.id] || (S.met[q.id] = { n: 0, first: Date.now() });
    m.n++;
    const the = /^(The|Be) /.test(q.name) ? q.name : "A " + q.name.toLowerCase().replace("t. rex", "T. rex");
    if (m.n === 1) {
      log(the.replace(/^A ([aeiou])/i, "An $1") + " came to " + b.isle.name + ", for the first time.");
      toast("Somebody new on " + b.isle.name, null, q.name);
      wish(q.name + ", first visit");
    }
  };
  const gift = () => {
    const L = W.things.filter(t => !S.have[t.id] && !(t.buy > 60) && !t.green);
    if (!L.length) return null;
    const t = L[0];
    S.have[t.id] = 1;
    return t;
  };
  const leave = b => {
    A.st.herd.splice(A.st.herd.indexOf(b), 1);
    g.guests.splice(g.guests.indexOf(b), 1);
    g.says = g.says.filter(s => s.b !== b || (s.el.remove(), false));
    if (b.met) {
      const m = S.met[b.guest.id];
      if (m.n === 1 || CHANCE.of("gift").likely(0.25)) {
        const t = gift();
        if (t) {
          m.gift = t.name;
          log(b.guest.name + " left you something: " + t.name.toLowerCase() + ".");
          toast("It's under Create.", null, b.guest.name + " left you: " + t.name.toLowerCase());
        }
      }
    }
  };
  // ---- the line in the water: {b, phase, t, at: [x, z], fish}
  const water = (b, yaws) => {
    for (const a of yaws)
      for (const d of [15, 19, 24]) {
        const x = b.x + Math.sin(a) * d,
          z = b.z + Math.cos(a) * d;
        if (I.h(x, z) < SEA - 1.2 && !I.L.some(i => onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 2))
          return [a, x, z];
      }
    return null;
  };
  const pick = (where, skill, die) => {
    const i = I.L.find(i => i.id === where),
      at = (i && i.like) || where; // (off an island somebody made, what bites is what bites off the one it is like)
    const L = W.fish.filter(
        f => (!f.at || f.at.includes(at)) && (!f.on || f.on.includes(g.tod)) && (!f.wet || WEATHER.wet > 0.3),
      ),
      w = f => (f.w < 10 && skill ? f.w * (MORE.has("line") ? 2.6 : 1.8) : f.w);
    let r = die.roll() * L.reduce((s, f) => s + w(f), 0);
    for (const f of L) if ((r -= w(f)) <= 0) return f;
    return L[0];
  };
  const cast = b => {
    const q = water(b, [b.yaw, b.yaw + 0.4, b.yaw - 0.4]);
    if (!q) {
      b.job = null;
      return;
    }
    b.fishing = { b, phase: "cast", t: -0.4, at: [q[1], q[2]], live: {} };
    pose(b, "cast");
  };
  // (something at the other end pulls: he feels it in his shoulders)
  const tug = (L, dt, every, v) => {
    if ((L.tug = (L.tug || 0) - dt) > 0) return;
    L.tug = every * rnd(0.7, 1.3);
    const b = L.b,
      p = b.deck ? [b.deck[12], b.deck[14]] : [b.x, b.z];
    GRIP.knock(b, { x: 2 * p[0] - L.at[0], z: 2 * p[1] - L.at[1] }, v);
  };
  const line = (L, dt) => {
    const b = L.b,
      me = b === A.st.me;
    L.t += dt;
    const to = p => {
      L.phase = p;
      L.t = 0;
    };
    if (L.phase === "cast") {
      // (thrown by his own clock; as the float flies he goes after it a little)
      if (b.act === "cast") b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, clock: Math.max(0, L.t + 0.4) };
      if (L.t > 1.1) {
        to("wait");
        b.ways = undefined;
        if (b.act === "cast") b.act = "fish"; // (it ends as that begins)
        L.wait = rnd(me ? 9 : 22, me ? 28 : 70) / g.quick / (me && MORE.has("line") ? 2.2 : 1);
      }
    } else if (L.phase === "wait") {
      if (L.t > L.wait) {
        to("bite");
        if (me) {
          say(b, "!", 2.4, true);
          if (navigator.vibrate) navigator.vibrate([35, 45, 35]);
        }
      }
    } else if (L.phase === "bite") {
      tug(L, dt, 0.5, 3.2);
      if (L.struck || L.t > 2.4) {
        // (what others catch has dice of its own: they fish while one does something else)
        const die = CHANCE.of(me ? "fish" : "their fish");
        L.f = pick(b.deck && !lies(b) ? "sea" : (lies(b) || { id: "sea" }).id, L.struck, die);
        if (me && !L.struck && die.likely(0.12)) {
          to("wait");
          L.wait = rnd(7, 18) / g.quick;
          say(b, one(["Ah. Nearly.", "It'll be back.", "Slippery."]));
          return;
        }
        L.cm = Math.round(
          L.f.cm[0] + (L.f.cm[1] - L.f.cm[0]) * Math.min(1, Math.pow(die.roll(), 1.6) + (L.struck ? 0.2 : 0)),
        );
        L.bonus = L.struck;
        // (pulled in time, it has to be got in: every press brings it nearer, and by and by it tires)
        if (me && L.struck) {
          L.haul = 0;
          L.taps = 0;
          L.from = L.at.slice();
          to("tussle");
        } else to("reel");
        L.struck = false;
        pose(b, "reel");
      }
    } else if (L.phase === "tussle") {
      L.haul += dt * 0.17;
      tug(L, dt, 0.62, 5);
      const p = b.deck ? [b.deck[12], b.deck[14]] : [b.x, b.z],
        d = [p[0] - L.from[0], p[1] - L.from[1]],
        l = Math.hypot(...d) || 1,
        q = Math.min(1, L.haul) * 0.45,
        w = Math.sin(L.t * 3.1) * (2.6 - 1.6 * L.haul) + Math.sin(L.t * 7.3) * 0.5;
      L.at = [L.from[0] + d[0] * q - (d[1] / l) * w, L.from[1] + d[1] * q + (d[0] / l) * w];
      if (L.haul >= 1) {
        if (L.taps > 2) L.cm = Math.min(L.f.cm[1], Math.round(L.cm * 1.08));
        to("reel");
      }
    } else if (L.phase === "reel") {
      if (L.t > 1.7) {
        to("show");
        pose(b, "cheer");
        landed(L);
      }
    } else if (L.phase === "show" && L.t > 3.6) {
      L.f = null;
      to("cast");
      L.t = -0.4;
      pose(b, "cast");
    }
  };
  const landed = L => {
    const f = L.f,
      b = L.b,
      me = b === A.st.me,
      r = S.fish[f.id] || (S.fish[f.id] = { n: 0, best: 0, first: Date.now() }),
      isNew = !r.n;
    r.n++;
    if (me && !N.visiting()) MARKET.caught(f, L.cm);
    if (me) EVENING.did("fish");
    const best = L.cm > r.best;
    if (best) {
      r.best = L.cm;
      r.by = b.name;
    }
    const w = me ? "You" : cap(name(b.name));
    if (isNew) {
      log(w + " caught the first " + f.name.toLowerCase() + ", " + L.cm + " cm.");
      wish(f.name + ", " + L.cm + " cm");
    } else if (best || f.w < 10)
      log(
        w +
          " caught " +
          (/^[aeiou]/i.test(f.name) ? "an " : "a ") +
          f.name.toLowerCase() +
          ", " +
          L.cm +
          " cm" +
          (best ? ", the longest yet." : "."),
      );
    if (me || (isNew && !g.aboard))
      toast(
        isNew ? f.say : best ? L.cm + " cm, your longest yet." : L.cm + " cm",
        icon(f.id),
        (me ? "" : cap(name(b.name)) + " caught: ") + f.name + (isNew ? ", a new one!" : ""),
      );
    const o =
      A.st.herd.find(o => !o.guest && o !== b && free(o) && o.act !== "sleep" && dist(o, b) < 34) ||
      (g.aboard && me && g.crew.length ? one(g.crew) : null);
    if (o && Math.random() < 0.6) say(o, fresh1(f.id === "f_boot" ? W.boot : W.caught));
    if (f.id === "f_bottle" && me) letter();
  };
  const letter = () => {
    const i = one(I.L.filter(i => i !== g.isle && !i.old)),
      k = (Math.random() * i.spots.length) | 0,
      q = i.spots[k];
    S.letter = { isle: i.id, k };
    log('A letter: "' + q[2] + '" Signed, ' + i.name + ".");
    setTimeout(
      () => toast('"' + q[2] + '" It says ' + i.name + " on the back.", icon("f_bottle"), "There's a letter inside"),
      2600,
    );
    spot();
  };
  const spot = () => {
    g.dig = null;
    if (!S.letter) return;
    const i = I.L.find(i => i.id === S.letter.isle),
      q = i && i.spots[S.letter.k],
      b = A.st.me;
    if (!q) {
      S.letter = null;
      return;
    }
    let x = i.x + Math.cos(q[1]) * q[0] * i.r,
      z = i.z + Math.sin(q[1]) * q[0] * i.r;
    for (let n = 1; n < 80 && !open(b, x, z); n++) {
      const a = n * 2.4;
      x += Math.cos(a) * n * 0.35;
      z += Math.sin(a) * n * 0.35;
    }
    g.dig = { x, z };
  };
  const dig = () => {
    const t = gift();
    S.letter = null;
    g.dig = null;
    A.strike(A.st.me, "cheer");
    if (t) {
      log("Dug up " + t.name.toLowerCase() + ", just where the letter said.");
      toast("It's under Create.", null, "You dug up: " + t.name.toLowerCase());
    } else {
      log("Dug up a very old sandwich, just where the letter said.");
      toast("Still wrapped, too.", null, "You dug up: a very old sandwich");
    }
    wish("Just where the letter said");
    keep();
  };
  // ---- the boat goes where you point it
  const deep = (x, z) =>
    I.h(x, z) < -4.6 &&
    !BOATS.inTheWay(x, z, 5) &&
    Math.hypot(x, z) < I.edge - 14 &&
    !I.L.some(i => onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 6);
  // (whose boat I am in: mine, or that of a friend I sit with)
  const ship = () => (g.riding === null ? boat : N.boat(g.riding) || boat);
  // A hull is heavy: the water pushes it up as far as it lies too deep, and it comes to rest only after a while. So it lags behind a wave, rides up and falls back; it leans out of a turn, lifts its bow as it gathers way, and dips when somebody steps aboard. The larger the slower
  const buoyed = o => {
    const Q = SHIPS[o.kind],
      s = Math.min(1, Math.abs(o.v) / 32),
      q = 12 / Q.long,
      k = Q.size,
      [up, dips, leans] = SWELL.ride(o.x, o.z, o.yaw, Q.long * k, Q.long * k * 0.4),
      a = Math.sin(o.yaw) * Q.long * k * 0.36,
      b = Math.cos(o.yaw) * Q.long * k * 0.36,
      c = Math.cos(o.yaw) * Q.wide * 0.8,
      d = -Math.sin(o.yaw) * Q.wide * 0.8,
      R = RIPPLES.at,
      bow = R(o.x + a, o.z + b),
      aft = R(o.x - a, o.z - b),
      l = R(o.x + c, o.z + d),
      r = R(o.x - c, o.z - d),
      m = Math.min(1, q * 1.3),
      // where it would lie if it weighed nothing
      to = [
        up + (bow + aft + l + r) * 0.16 * m + s * 0.3 + Math.sin(T * 1.3) * 0.12,
        dips +
          (((aft - bow) * 0.5) / Q.long) * m -
          (o.push || 0) * 0.0042 * m -
          s * 0.045 * q +
          Math.sin(T * 1.1) * 0.01 * q,
        leans +
          (((l - r) * 0.4) / Q.wide) * m -
          o.tr * (0.035 + s * 0.045) * Math.min(1, q * 1.6) +
          Math.sin(T * 0.8 + 1) * 0.018 * Math.min(1, q * 1.6),
      ],
      S = o.sea || (o.sea = { p: to.slice(), v: [0, 0, 0], t: T }),
      dt = T - S.t;
    S.t = T;
    if (dt < 0 || dt > 0.4) ((S.p = to.slice()), (S.v = [0, 0, 0]));
    else if (dt > 0) {
      const w = [9.5, 5.4, 3.9].map(v => v * Math.min(1.25, Math.max(0.42, Math.sqrt(14 / (Q.long * k))))),
        z = [0.5, 0.36, 0.2],
        // (never so far off that air shows under the keel)
        far = [0.55, 0.12, 0.3],
        n = Math.ceil(dt / 0.02);
      for (let e = 0; e < n; e++)
        for (let i = 0; i < 3; i++) {
          S.v[i] += ((to[i] - S.p[i]) * w[i] * w[i] - 2 * z[i] * w[i] * S.v[i]) * (dt / n);
          S.p[i] = Math.max(to[i] - far[i], Math.min(to[i] + far[i], S.p[i] + S.v[i] * (dt / n)));
        }
    }
    return S.p;
  };
  const hull = (o = boat) => {
    const [y, tip, roll] = buoyed(o);
    return A.b3.trs(
      [o.x, SEA - SHIPS[o.kind].draught + y, o.z],
      o.yaw,
      Array(3).fill(SHIPS[o.kind].size),
      tip,
      Math.max(-0.42, Math.min(0.42, roll)),
    );
  };
  // what goes through the water about here pushes it aside: hulls, and whoever swims
  const stir = dt => {
    const racing = SAILRACE.hulls();
    const m = A.st.me;
    for (const o of [
      boat,
      ...(N.visiting() ? [] : fleet),
      ...TRAFFIC.hulls(true),
      ...[...N.people.values()].filter(p => p.ship.to).map(p => p.ship),
    ]) {
      const Q = SHIPS[o.kind];
      if (dist(o, m) < 420)
        WAKE.hull(o, Q.long * (Q.room ? 1.06 : 1.02), Q.wide * (racing.includes(o) ? 0.55 : 1), o.tr); // (four side by side would leave nothing of the sea)
      if (dist(o, m) > 110) continue;
      const v = Math.abs(o.v),
        s = Math.sin(o.yaw),
        c = Math.cos(o.yaw);
      // (somebody steps aboard, or off it)
      const on = o === ship() && g.aboard ? 1 : 0;
      if (o.sea && o.load !== undefined && o.load !== on) {
        o.sea.v[0] -= on ? 3.4 : -2;
        o.sea.v[2] += 0.5 * (12 / Q.long);
        RIPPLES.poke(o.x, o.z, Q.wide * 1.2, 0.5);
      }
      o.load = on;
      if (v > 1.5)
        for (const [e, k] of [[0.42, 1], [0.1, 0.5], [-0.42, 0.75]]) RIPPLES.press(o.x + s * Q.long * e, o.z + c * Q.long * e, Q.wide * (e > 0.3 ? 0.62 : 0.95), Math.min(1.1, v * 0.028) * k * Math.min(1, 8 / Q.wide), dt); // prettier-ignore
      // (it rocks, and sends that out as well)
      if (o.sea && Math.abs(o.sea.v[0]) > 0.5)
        RIPPLES.press(o.x, o.z, Q.wide, Math.min(0.5, Math.abs(o.sea.v[0]) * 0.12), dt);
    }
    const w = SWIM.on;
    if (w && (w.top || w.y > SEA - 6)) RIPPLES.press(w.x + Math.sin(w.yaw) * 3, w.z + Math.cos(w.yaw) * 3, 2.4, Math.min(1.1, 0.05 + w.v * 0.042) * (0.6 + 0.6 * Math.max(0, Math.sin(T * 7))), dt); // prettier-ignore
    for (const p of N.people.values())
      if (p.b && p.swam && dist(p.b, m) < 90) RIPPLES.press(p.b.x, p.b.z, 2.4, 0.4, dt);
  };
  const place = (b, x, z, rel, o = boat, y = 2) => {
    b.ship = o;
    const k = SHIPS[o.kind].size;
    b.deck = A.b3.mm(hull(o), A.b3.trs([x, y, z], rel, Array(3).fill(b.k / k)));
    b.x = o.x;
    b.z = o.z;
    b.y = SEA + y * k - SHIPS[o.kind].draught;
    b.up = 0;
  };
  // the tallest sits first, the smallest gets the crow's nest
  const taker = (b, o, k, line) => {
    const H = SHIPS[o.kind],
      [x, z, r, , y] = b.spot
        ? [b.spot[0], b.spot[1], b.spot[3], "", b.spot[2]]
        : k < 0
          ? H.helm
          : H.seats[k] || H.seats[0];
    place(b, x, z, line ? 1.45 : r, o, y);
    b.yaw = o.yaw + (line ? 1.45 : r);
  };
  const near4 = (m, k = boat.kind) =>
    N.people.size
      ? []
      : A.st.herd
          .filter(o => !o.guest && !o.fishing && dist(o, m) < (R0(k) ? 32 : 75))
          .sort((a, b) => dist(a, m) - dist(b, m))
          .slice(0, SHIPS[k].seats.length);
  const names = L =>
    L.length < 2
      ? L.map(b => name(b.name)).join("")
      : L.slice(0, -1)
          .map(b => name(b.name))
          .join(", ") +
        " and " +
        name(L[L.length - 1].name);
  const takeOn = o => {
    A.st.herd.splice(A.st.herd.indexOf(o), 1);
    if (o.talk) {
      const c = o.talk;
      c.a.talk = c.b.talk = null;
    }
    o.path = o.then = o.talk = null;
    o.inn = o.cushion = null;
    o.job = null;
    o.seat = undefined;
    o.hold = 0;
    o.act = "";
    o.actK = 0;
    o.stop = false;
    o.live = {};
  };
  const board = () => {
    const m = A.st.me,
      o0 = byMe(m);
    // (somebody is waiting in the boat I jumped from)
    const wait = g.crew.length > 0;
    if (!wait && o0 && o0 !== boat) take(o0);
    const wet = !!SWIM.on;
    if (wet) SWIM.out();
    stow();
    rest(m);
    m.act = "";
    m.actK = 0;
    g.aboard = true;
    const C = wait ? g.crew : wet ? [] : near4(m).sort((a, b) => b.size - a.size);
    if (!wait)
      C.forEach((o, i) => {
        takeOn(o);
        o.berth = i === C.length - 1 && C.length > 2 ? 2 : i < 2 ? i : i + 1;
        o.mut = 3 + i * 9;
      });
    g.crew = C;
    g.banter = null;
    g.chatT = 14;
    if (C.length && !wait) log("Out in the boat with " + names(C) + ".");
    if (!S.firsts["took_" + boat.kind]) {
      S.firsts["took_" + boat.kind] = 1;
    }
    if (!wait) {
      boat.from = g.isle;
      boat.far = 0;
    }
    if (PHOTO.on) PHOTO.shut(); // (or it would give back how near it was ashore)
    A.st.zoom *= g.zk = SHIPS[boat.kind].zoom;
    if (!S.firsts.sail) {
      S.firsts.sail = 1;
      toast("Point where you want to go. Pull up near any shore to get off.", null, "Off we go");
    }
  };
  // a seat in a friend's boat
  const join = p => {
    const m = A.st.me;
    if (SWIM.on) SWIM.out();
    stow();
    rest(m);
    m.act = "";
    m.actK = 0;
    g.aboard = true;
    g.riding = p.id;
    boat.from = g.isle;
    if (PHOTO.on) PHOTO.shut(); // (or it would give back how near it was ashore)
    A.st.zoom *= g.zk = SHIPS[p.ship.kind].zoom;
    log("Out in the boat with " + p.who + ".");
    toast("You can fish while they steer.", null, "In " + p.who + "'s boat");
  };
  const ashore = () => {
    const m = A.st.me,
      boat = ship();
    let best = null;
    for (let r = 6; r < 40 + SHIPS[boat.kind].room && !best; r += 2)
      for (let k = 0; k < 24 && !best; k++) {
        const a = (k / 24) * TAU + boat.yaw,
          x = boat.x + Math.sin(a) * r,
          z = boat.z + Math.cos(a) * r;
        if (
          (I.L.some(i => onDock(i, x, z) && land(x, z) > 0.5) &&
            !A.blocked(Object.assign({}, m, { x: 1e6, z: 1e6, y: undefined }), x, z)) ||
          (open(m, x, z) && I.h(x, z) > SEA + 0.7)
        )
          best = [x, z];
      }
    return best;
  };
  // the first time on an island is worth a word
  const touchdown = (i, from) => {
    if (i !== from && !S.firsts["on_" + i.id]) {
      S.firsts["on_" + i.id] = 1;
      log("First time on " + i.name + ".");
      toast("Put something out here and see who comes.", null, i.name);
      wish("Landfall on " + i.name);
    }
  };
  // over the side, for a swim. Whoever came along waits in the boat
  const overboard = () => {
    const m = A.st.me,
      o = ship(),
      Q = SHIPS[o.kind],
      side = [1, -1]
        .map(k => {
          const a = o.yaw + (k * Math.PI) / 2,
            d = Q.wide + 5;
          return [I.h(o.x + Math.sin(a) * (d + 12), o.z + Math.cos(a) * (d + 12)), a, d];
        })
        .sort((p, q) => p[0] - q[0])[0];
    DECK.back();
    stow();
    g.aboard = false;
    g.riding = null;
    m.deck = null;
    A.st.zoom /= g.zk;
    if (o === boat) boat.v = 0;
    m.yaw = side[1];
    m.up = 0;
    SWIM.go(o.x + Math.sin(side[1]) * side[2], o.z + Math.cos(side[1]) * side[2], SEA + m.size * 0.6 + 2, true);
    A.st.vis = 0;
    keep();
  };
  // the crew steps off at p, on island i
  const disembark = (p, i) => {
    const m = A.st.me,
      C = g.crew;
    g.crew = [];
    g.banter = null;
    C.forEach((o, k) => {
      o.deck = o.talk = null;
      o.act = "";
      o.actK = 0;
      o.isle = i;
      o.x = p[0] + Math.sin(k * 2.1) * 3;
      o.z = p[1] + Math.cos(k * 2.1) * 3;
      A.settleIn(o);
      o.live = {};
      A.st.herd.push(o);
      o.job = "walk";
      o.t = 4 + k * 3;
      if (i !== boat.from) {
        bond(m, o, 5);
        for (const q of C) if (q !== o && C.indexOf(q) > k) bond(o, q, 3);
        if (!k)
          say(
            o,
            one([
              "Land! Lovely, solid land.",
              "That was brilliant. Again?",
              "We made it! I mean, of course we did.",
              "Best crossing yet.",
            ]),
          );
      }
    });
  };
  const alight = () => {
    const p = ashore(),
      m = A.st.me,
      o0 = ship();
    if (!p) return;
    DECK.back();
    stow();
    g.aboard = false;
    g.riding = null;
    m.deck = null;
    m.act = "";
    m.actK = 0;
    m.x = p[0];
    m.z = p[1];
    m.y = land(...p);
    m.yaw = m.want = Math.atan2(p[0] - o0.x, p[1] - o0.z);
    if (o0 === boat) boat.v = 0;
    A.st.zoom /= g.zk;
    const i = (g.isle = I.at(p[0], p[1], 1.8) || g.isle);
    disembark(p, i);
    touchdown(i, boat.from);
    A.st.vis = 0;
    keep();
  };
  const sail = (dx, dz, run, dt) => {
    if (SAILRACE.held) dx = dz = 0;
    const l = Math.min(1, Math.hypot(dx, dz)),
      on = l > 0.12 && !g.line,
      Q = SHIPS[boat.kind],
      // (the longer she is, the longer she takes: to be under way, to come round, to lie still again. And a ship with no way on hardly answers her wheel)
      slow = (12 / Q.long) ** 0.34,
      hears = Q.room ? Math.min(1, 0.4 + Math.abs(boat.v) / 32) : 1,
      deep = (x, z) => fits(x, z, boat.kind);
    let d = 0;
    if (on) {
      d = A.turn(Math.atan2(dx, dz) - boat.yaw);
    }
    boat.v +=
      ((on ? Q.go[run ? 1 : 0] * l * (0.35 + 0.65 * Math.max(0, Math.cos(d))) : 0) - boat.v) *
      (1 - Math.exp(-dt * (on ? 1.7 : 1.05) * slow));
    boat.tr += ((on ? A.clamp(d * 1.9, -Q.turn, Q.turn) * hears : 0) - boat.tr) * (1 - Math.exp(-dt * 4.6 * slow));
    boat.yaw += boat.tr * dt;
    // (she goes on the old way for a moment, and slides to the outside of a turn; and how hard she is pushed lifts her bow)
    boat.push =
      (boat.push || 0) +
      ((boat.v - (boat.v1 === undefined ? boat.v : boat.v1)) / Math.max(dt, 0.001) - (boat.push || 0)) *
        (1 - Math.exp(-dt * 3));
    boat.v1 = boat.v;
    boat.slip = (boat.slip || 0) + (-boat.tr * boat.v * 0.22 - (boat.slip || 0)) * (1 - Math.exp(-dt * 1.5));
    const s = boat.v * dt,
      x = boat.x + Math.sin(boat.yaw) * s + Math.cos(boat.yaw) * boat.slip * dt,
      z = boat.z + Math.cos(boat.yaw) * s - Math.sin(boat.yaw) * boat.slip * dt,
      ok = deep(x, z) || !deep(boat.x, boat.z);
    if (ok) {
      boat.x = x;
      boat.z = z;
    } else if (deep(x, boat.z)) {
      boat.x = x;
      boat.v *= 1 - dt * 2;
    } else if (deep(boat.x, z)) {
      boat.z = z;
      boat.v *= 1 - dt * 2;
    } else boat.v *= 1 - dt * 6;
    if (!deep(boat.x, boat.z)) {
      let bx = 0,
        bz = 0;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU,
          q = I.h(boat.x + Math.sin(a) * 8, boat.z + Math.cos(a) * 8);
        bx -= Math.sin(a) * q;
        bz -= Math.cos(a) * q;
      }
      const n = Math.hypot(bx, bz) || 1;
      boat.x += (bx / n) * dt * 9;
      boat.z += (bz / n) * dt * 9;
    }
    // boats go round each other, not through
    for (const o of [
      ...(N.visiting() ? [] : fleet),
      ...TRAFFIC.hulls(),
      // (but in a race nobody is held up by it)
      ...(SAILRACE.on ? [] : [...N.people.values()].filter(p => p.ship.to).map(p => p.ship)),
    ]) {
      const W = SHIPS[o.kind];
      if (Math.hypot(o.x - boat.x, o.z - boat.z) > W.long + Q.long + 14) continue;
      for (const a of [-0.62, 0, 0.62])
        for (const b of [-0.62, 0, 0.62]) {
          const ex = boat.x + Math.sin(boat.yaw) * Q.long * a - o.x - Math.sin(o.yaw) * W.long * b,
            ez = boat.z + Math.cos(boat.yaw) * Q.long * a - o.z - Math.cos(o.yaw) * W.long * b,
            e = Math.hypot(ex, ez) || 1,
            over = Q.wide + W.wide - e;
          if (over <= 0) continue;
          const u = boat.x + (ex / e) * Math.min(over, dt * 30),
            w = boat.z + (ez / e) * Math.min(over, dt * 30);
          if (deep(u, w) || !deep(boat.x, boat.z)) {
            boat.x = u;
            boat.z = w;
          }
          boat.v *= 1 - Math.min(0.5, dt * 1.5);
        }
    }
    boat.far += Math.abs(s);
    if (boat.v > 9 && T - A.touch() > 1.6)
      A.st.yaw += A.turn(boat.yaw + Math.PI - A.st.yaw) * (1 - Math.exp(-dt * 0.8));
  };
  // sitting in a friend's boat: it goes where they steer. They step off, and so do I; they are gone, and I am back on the sand
  const ride = (dx, dz, run, dt) => {
    const m = A.st.me,
      o = N.boat(g.riding),
      p = N.people.get(g.riding);
    if (!o || !p) {
      DECK.back();
      stow();
      g.aboard = false;
      g.riding = null;
      m.deck = null;
      m.act = "";
      m.actK = 0;
      m.x = 4;
      m.z = 24;
      A.settleIn(m);
      g.isle = HOME;
      A.st.zoom /= g.zk;
      A.st.vis = 0;
      return;
    }
    if (p.on !== p.id) {
      alight();
      // (they are gone, and there is no shore: nobody is left sitting there)
      if (g.aboard) overboard();
      return;
    }
    if (DECK.drive(dx, dz, run, dt)) return;
    const k = N.berth(),
      w = () => {
        taker(m, o, k, !!g.line);
        m.want = m.yaw;
      };
    w();
    if (!g.line) {
      m.act = (SHIPS[o.kind].seats[k] || [])[3] || "";
      m.actK = m.act ? 1 : 0;
      m.stop = false;
    }
    A.go(m, 0, 0, false, dt);
    w();
  };
  const drift = (dt, about) => {
    const m = A.st.me;
    if (!about) taker(m, boat, -1, !!g.line);
    if (!g.line && !about) {
      m.act = boat.kind === "rowboat" && boat.v > 4 ? "row" : SHIPS[boat.kind].helm[3];
      m.actK = 1;
      m.stop = false;
      if (boat.kind === "rowboat") m.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, clock: T };
      if (boat.kind === "rowboat") GRIP.oars(m, hull(boat), (T * 2.6) % TAU, Math.min(1, Math.abs(boat.v) / 8));
      else if (SHIPS[boat.kind].room)
        GRIP.wheel(m, hull(boat), [0, 22.5, { sloop: -18.7, brigantine: -25.3, galleon: -33.6 }[boat.kind]], boat.tr);
    } else if (!about) m.ways = undefined;
    if (!about) {
      const w0 = m.yaw;
      A.go(m, 0, 0, false, dt);
      m.yaw = m.want = w0;
    }
    crewed(dt);
  };
  // those who came along, in their places
  const crewed = dt => {
    const m = A.st.me;
    for (const o of g.crew) {
      const afoot = DECK.wander(
        o,
        boat,
        SHIPS[boat.kind].seats[o.berth],
        dt,
        g.banter && (g.banter.a === o || g.banter.b === o),
      );
      taker(o, boat, o.berth);
      o.want = o.yaw;
      A.go(o, 0, 0, false, dt);
      if (afoot) o.amp = 1;
      const a = SHIPS[boat.kind].seats[o.berth][3];
      if ((o.act !== "wave" && o.act !== "cheer") || (!a && o.mut < 4)) {
        o.act = a;
        o.actK = a ? 1 : 0;
      }
      o.stop = false;
      if (g.banter || o.held) continue;
      o.mut -= dt;
      if (o.mut < 0) {
        o.mut = rnd(20, 44);
        say(o, lineOf(o, "boat"));
        if (!a && Math.random() < 0.6) {
          o.act = "cheer";
          o.actK = 0.1;
          o.mut = Math.max(o.mut, 8);
        }
        if (Math.random() < 0.3) bond(m, o, 1);
      }
    }
    // two of the crew get talking
    if (g.banter) {
      const c = g.banter;
      chatter(c, dt);
      if (!c.a.talk) {
        g.banter = null;
        g.chatT = rnd(24, 50);
      }
    } else if (g.crew.filter(b => !b.held).length > 1 && (g.chatT -= dt) < 0) {
      const [p, q] = g.crew.filter(b => !b.held).sort(() => Math.random() - 0.5);
      g.banter = p.talk = q.talk = { ...topic(p, q), k: 0, t: 0.4 };
    }
  };
  const stow = () => {
    if (g.line) {
      g.line = null;
      const m = A.st.me;
      rest(m);
    }
  };
  const fishing = () => {
    const m = A.st.me;
    if (g.line) {
      if (g.line.phase === "bite") {
        g.line.struck = true;
        return;
      }
      if (g.line.phase === "tussle") {
        g.line.haul += 0.13;
        g.line.taps++;
        ripple([g.line.at[0], SEA, g.line.at[1]]);
        if (navigator.vibrate) navigator.vibrate(18);
        return;
      }
      stow();
      return;
    }
    if (g.aboard) {
      const o = ship();
      if (o === boat) boat.v *= 0.2;
      let q = DECK.cast();
      if (!q) {
        taker(m, o, g.riding === null ? -1 : N.berth(), true);
        const a = o.yaw + 1.45,
          c = SHIPS[o.kind].cast;
        q = [a, m.deck[12] + Math.sin(a) * c, m.deck[14] + Math.cos(a) * c];
      }
      g.line = { b: m, phase: "cast", t: 0, at: [q[1], q[2]], live: {} };
      pose(m, "fish");
      return;
    }
    const a0 = m.yaw,
      q = water(
        m,
        [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].map(k => a0 + k),
      );
    if (!q) return;
    m.act = "";
    m.actK = 0;
    m.look = q[0];
    g.line = { b: m, phase: "cast", t: -0.4, at: [q[1], q[2]], live: {} };
    pose(m, "cast");
    if (!S.firsts.fish) {
      S.firsts.fish = 1;
      toast(
        "You can put this down: the line minds itself. Pull when it bites and you may get something better.",
        null,
        "Now we wait",
      );
    }
  };
  // ---- what the buttons say
  // (an offer that is about somebody, a boat or the dragon: a click on them takes it up as well)
  const about = (b, q) => Object.assign(q, { on: b });
  const besides = (o, q) => {
    if (!o.deck) o.deck = q;
    else (o.rest || (o.rest = [])).push(q);
  };
  const offer = () => {
    if (AWAY.on) {
      if (PHOTO.on) return PHOTO.offer();
      const o = AWAY.offer();
      // (somebody in here has asked me to play)
      if (BUGS.asked() && o.act !== null && !AWAY.shows) return Object.assign(o, { act: BUGS.asked() });
      // (or to swap critters: beside what there is to do in here, and in its place only if all three buttons are taken)
      if (TRADE.asked() && o.act !== null && !AWAY.shows) {
        o[["act", "deck", "fish"].find(k => !o[k]) || "act"] = TRADE.asked();
        return o;
      }
      // (a friend who is in there as well, if there is nothing else to be done)
      if (o.act === undefined && !AWAY.shows && FRIENDS.near()) o.act = FRIENDS.near();
      return o;
    }
    const m = A.st.me,
      o = {},
      w = !g.line && !g.aboard && !SWIM.on && WYRM.offer();
    if (FERRY.on) {
      const o = { act: null, fish: null, deck: null };
      FERRY.offer(o);
      return o;
    }
    if (JAM.on) return JAM.offer();
    if (WYRM.up) return { act: w, fish: ["Breathe fire", WYRM.fire], deck: RINGS.offer() };
    if (SWIM.on) {
      const c = g.crew.length ? (toHull(boat, m) < 20 ? boat : null) : byMe(m);
      const p = SWIM.top && !g.crew.length && N.seat();
      return {
        act:
          SWIM.offer() ||
          ABYSS.offer() ||
          (p ? ["Get in with " + p.who, () => join(p)] : SWIM.top && c ? about(c, ["Climb aboard", board]) : null),
      };
    }
    if (g.aboard) {
      const f =
        DECK.at &&
        !DECK.at.climb &&
        !g.line &&
        g.crew.find(b => b.deck && Math.hypot(b.deck[12] - m.x, b.deck[13] - m.y, b.deck[14] - m.z) < 11);
      if (f) o.act = about(f, ["Talk to " + name(f.name), () => hello(f)]);
      else if (!g.line && !(DECK.at && (DECK.at.climb || DECK.at.nest)) && ashore()) o.act = ["Go ashore", alight];
      else if (!g.line && !DECK.at && ship().v < 8 && !(g.riding === null && N.aboard(N.id)) && !SEEK.on)
        o.act = ["Go for a swim", overboard];
      o.fish = !g.line && ship().v < 26 && !(DECK.at && (DECK.at.climb || DECK.at.nest)) ? ["Fish", fishing] : null;
      o.deck = DECK.offer();
      // (up and about on a deck: a tune, or somebody else's)
      if (!g.line && DECK.at && !DECK.at.climb && !DECK.at.nest)
        for (const q of [...JAM.others(), ["Make music", () => show("music")]].slice(0, 2))
          if (!o.deck) o.deck = q;
          else (o.rest || (o.rest = [])).push(q);
      // (under way there is nothing else to do with that hand. Lying still there is, and then they fold)
      if (!g.line && !DECK.at && BOATS.guns()) {
        if (o.act) besides(o, BOATS.guns());
        else o.act = BOATS.guns();
      }
      // (somebody passes: there is time for a word)
      if (!g.line && !f && !SAILRACE.on && TRAFFIC.offer()) {
        const was = o.act;
        o.act = TRAFFIC.offer();
        if (was) besides(o, was);
      }
      if (SAILRACE.on) {
        o.act = BOATS.guns();
        o.fish = o.rest = null;
        o.deck = SAILRACE.during();
      }
      if (!g.line && !DECK.at && SAILRACE.offer()) {
        const was = o.act;
        o.act = SAILRACE.offer();
        if (was) besides(o, was);
      }
    } else if (INDOORS.inside) {
      const f = A.st.herd
        .filter(b => b.inn && b.act !== "sleep" && dist(b, m) < 14)
        .sort((a, b) => dist(a, m) - dist(b, m))[0];
      const talk = f ? about(f, ["Talk to " + name(f.name), () => hello(f)]) : null;
      o.act = INDOORS.offer() || talk;
      o.fish = DECORATOR.offer();
    } else {
      const near = A.st.herd
          .filter(b => (MOMENTS.with(b) || dist(b, m) < (b.guest ? 19 + b.r : 17)) && !(b.act === "sleep"))
          .sort((a, b) => dist(a, m) - dist(b, m)),
        f = near[0],
        free = !g.line;
      // Whatever there is to do here, all of it, the likeliest first. Three have a button, and the rest come with More (buttons)
      let aboard = null;
      const acts = [],
        fish = [],
        deck = [],
        ask = (p, second) => {
          const q = { act: null, fish: null, deck: null };
          p.offer(q, second);
          if (q.act) acts.push(q.act);
          if (q.also) acts.push(q.also);
          if (q.fish) fish.push(q.fish);
          if (q.deck) deck.push(q.deck);
        };
      // (somebody one has turned to and stands close by comes first)
      const facing = f && dist(f, m) < 9 && Math.abs(A.turn(Math.atan2(f.x - m.x, f.z - m.z) - m.yaw)) < 0.7,
        word = b => {
          const [t, f, ...k] = MARKET.wants(b) || [b.guest ? "Say hello" : "Talk to " + name(b.name), () => hello(b)];
          return about(b, [t, () => (EVENING.did("talk"), f()), ...k]);
        },
        talk = f && free ? word(f) : null;
      if (GREEN.on || GREEN.state.cut) {
        GREEN.offer(o);
        return o;
      }
      if (STORM.on) {
        STORM.offer(o);
        return o;
      }
      if (LOCALS.busy) {
        LOCALS.offer(o);
        return o;
      }
      // (somebody is after me: nothing else is of any interest)
      if (TAG.on && TAG.state.ph === "go") {
        o.act = ["Jump", () => A.leap(m)];
        return o;
      }
      if (STUDIO.on || COUNTER.on || BOATS.on || LOST.showing) return o;
      if (SLED.on) {
        SLED.offer(o);
        return o;
      }
      if (STONES.on) {
        STONES.offer(o);
        return o;
      }
      if (SURF.on) {
        SURF.offer(o);
        return o;
      }
      if (ARCHERY.on) {
        ARCHERY.offer(o);
        return o;
      }
      if (USES.on) {
        USES.offer(o);
        return o;
      }
      // (Rook stands by his board: who is right beside him can talk to him first)
      const chess = {},
        rook = LOCALS.bodies.get("rook"),
        byRook = rook && dist(rook, m) < 14;
      if (CHESS.near) CHESS.offer(chess);
      if (chess.act && !byRook) acts.push(chess.act);
      if (free && SLED.offer({})) acts.push(SLED.offer({}));
      if (g.dig && dist(g.dig, m) < 9) acts.push(["Dig here", () => GRIP.dig([g.dig.x, 0, g.dig.z], dig)]);
      if (free && AWAY.at()) acts.push([AWAY.at()[0], () => through()]);
      if (talk && (facing || MOMENTS.with(f))) acts.push(talk);
      if (w) acts.push(about(WYRM.b, w));
      if (free) {
        for (const p of [SHELLS, WINTER]) if (p.offer()) acts.push(p.offer());
        if (atTable()) acts.push(["Sit down for cards", CARDS.sit]);
        ask(GREEN);
        ask(PATCH);
        // (he is always there: so after one's own boat and a friend's, where there is one)
        const boats = !!(N.seat() || byMe(m));
        if (!boats) ask(FERRY);
        ask(LOCALS);
        if (chess.act && byRook) fish.unshift(chess.act);
        ask(STORM);
        ask(LOST);
        ask(MARKET);
        if (BUGS.offer()) acts.push(BUGS.offer());
        if (g.isle === HOME && BOARD.offer()) acts.push(BOARD.offer());
        {
          const q = {};
          USES.offer(q);
          if (q.act) acts.push(q.act);
          if (TAG.offer()) acts.unshift(TAG.offer());
        }
        if (N.seat()) {
          const p = N.seat();
          aboard = ["Get in with " + p.who, () => join(p)];
          acts.push(aboard);
        }
        if (byMe(m))
          acts.push(
            about(byMe(m), [
              ((k, C) =>
                (k === "rowboat" ? "Row out" : "Sail " + BOATS.called(k)) +
                (C.length > 3 ? " with everybody" : C.length ? " with " + names(C) : ""))(
                byMe(m).kind,
                near4(m, byMe(m).kind),
              ),
              board,
            ]),
          );
        if (boats) ask(FERRY, true);
        if (talk && !acts.includes(talk)) acts.push(talk);
        if (FRIENDS.near()) acts.push(FRIENDS.near());
        for (const b of near.slice(1, 3)) {
          const q = word(b);
          acts.push(b.guest ? about(b, ["Say hello to " + b.guest.name, q[1]]) : q);
        }
        ask(MORE);
        ask(GRIP);
        if (atTable()) fish.unshift(["Bug battle", BUGS.choose]);
        fish.push(...JAM.others());
        if (JAM.byFire()) fish.unshift(["Make music", () => show("music")]);
        if (
          water(
            m,
            [0, 1, 2, 3, 4, 5, 6, 7].map(k => m.yaw + k * 0.785),
          )
        )
          fish.push(["Fish", fishing]);
        if (WINTER.throws()) fish.push(WINTER.throws());
        if (!N.visiting()) {
          if (atTable() && LEAGUE.offer()) deck.unshift(LEAGUE.offer());
          if (MARKET.byFire()) deck.push(["Cook something", () => show("kitchen")]);
        }
      }
      // (two may offer the same: once is enough)
      const said = new Set(),
        once = q => q && !said.has(q[0]) && said.add(q[0]);
      for (const L of [acts, fish, deck]) L.splice(0, L.length, ...L.filter(once));
      // (a seat in a friend's boat doesn't go behind More for somebody who stands in the way: it has the third button then, before Bill's)
      if (acts.indexOf(aboard) > 0) deck.unshift(...acts.splice(acts.indexOf(aboard), 1));
      o.act = acts.shift() || null;
      o.fish = fish.shift() || null;
      o.deck = deck.shift() || null;
      o.rest = [...acts, ...fish, ...deck];
    }
    if (PHOTO.on) return PHOTO.offer();
    // (on the landing stage at home, with somebody about to race)
    if (
      !g.aboard &&
      !g.line &&
      !WYRM.up &&
      g.isle === HOME &&
      onDock(HOME, m.x, m.z) &&
      !REGATTA.waits &&
      (N.visiting() ? crowd().length > 0 : A.st.herd.some(b => !b.guest && b.isle === HOME))
    )
      besides(o, ["Row a race", REGATTA.go]);
    if (!g.aboard && !g.line && !INDOORS.inside && !WYRM.up && !N.on() && g.isle && SEEK.offer())
      besides(o, SEEK.offer());
    const c = !g.line && !SEEK.on && CARRY.offer();
    if (c && c.act) return c;
    if (c && c.fish && !g.aboard && !INDOORS.inside) {
      if (!o.fish) o.fish = c.fish;
      else if (o.rest) o.rest.push(c.fish);
    }
    if (!g.aboard && !INDOORS.inside && (BUGS.asked() || REGATTA.asked())) o.act = BUGS.asked() || REGATTA.asked();
    if (TRADE.asked()) {
      // (whatever the button was for is still there, one further; in a boat or a room it stays what it was)
      if (g.aboard || INDOORS.inside || BUGS.asked() || REGATTA.asked()) besides(o, TRADE.asked());
      else {
        if (o.act) (o.rest || (o.rest = [])).push(o.act);
        o.act = TRADE.asked();
      }
    }
    if (g.line)
      o.fish =
        g.line.phase === "bite"
          ? ["Pull!", fishing, "bite"]
          : g.line.phase === "tussle"
            ? ["Reel in!", fishing, "bite"]
            : ["Stop fishing", fishing];
    // (the next thing of the first evening, for whoever has no finger or mouse to press the card with)
    const eve = !g.line && !(c && c.act) && EVENING.act();
    if (eve) {
      if (!o.act) o.act = eve;
      else if (!o.deck) o.deck = eve;
      else (o.rest = o.rest || []).push(eve);
    }
    return o;
  };
  // the ring on Ember Rock (below.js): where it stands, whether I do too, and what it says to that
  const ringAt = () => {
      const i = I.L.find(i => i.id === "ember"),
        [x, z] = I.from(i, RING);
      return i && { x, z, y: I.h(x, z) - 0.6, yaw: Math.atan2(i.x - x, i.z - z) + 0.5 };
    },
    byRing = () => g.isle && g.isle.id === "ember" && dist(ringAt(), A.st.me) < 9,
    // (p: a place that somebody offers to take me to, without standing at its door)
    through = p => {
      if (CARRY.on || SEEK.on || TOUR.on) return toast("Not with your hands full.");
      const q = p ? [0, p] : AWAY.at();
      if (q) AWAY.go(q[1]);
    },
    // to where a friend is, without the way to its door
    follow = id => {
      const q = AWAY.place(id);
      if (!q || AWAY.on) return;
      if (
        g.line ||
        SEEK.on ||
        TOUR.on ||
        CARRY.on ||
        INDOORS.inside ||
        adrift() ||
        BUGS.on ||
        CARDTABLE.on ||
        JAM.on ||
        CHESS.on ||
        REGATTA.on ||
        BOARD.on
      )
        return toast("Go ashore, or put down whatever you're doing, and you can follow them.");
      AWAY.go(q);
    };
  // somebody (m: me, or a friend over) says hello to b. True: the first time in a while
  const greet = (b, m) => {
    if (SEAT.greeted(b, m)) {
      const first = !(T - (b.greeted || -999) < 90);
      b.greeted = T;
      return first;
    }
    b.path = b.then = null;
    b.hold = 6;
    if (b.act !== "sit") face(b, m);
    if (b.guest) {
      say(b, one(b.guest.say));
      b.stay = Math.max(b.stay, 20);
      return false;
    }
    const first = !(T - (b.greeted || -999) < 90);
    b.greeted = T;
    if (b.act !== "sit") pose(b, first ? "wave" : "think");
    say(
      b,
      (m === A.st.me && ASIDE.of(b.name)) ||
        (first && Math.random() < 0.5
          ? fresh1(W.lines.hello)
          : lineOf(b, b.act === "sit" && b.isle === HOME ? "fire" : "")),
    );
    return first;
  };
  // somebody who keeps a shop: as with a friend, words of their own
  const chat = (b, words) => {
    const box = g.says.find(s => s.b === b && s.box && s.t > 0);
    if (box) {
      if (UI.told(box.el)) return;
      box.t = 0;
      MOMENTS.done();
      b.enough = T + 1.2;
      return;
    }
    if (T < (b.enough || 0)) return;
    const m = A.st.me;
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    MOMENTS.talk(b);
    say(b, words());
    A.strike(b, "wave");
  };
  const hello = b => {
    const m = A.st.me,
      box = g.says.find(s => s.b === b && s.box && s.t > 0);
    // pressed again while it is being said: then it is said at once, and pressed once more, that was all. The next line is for whoever comes back to it
    if (box) {
      if (UI.told(box.el)) return;
      box.t = 0;
      MOMENTS.done();
      b.enough = T + 1.2;
      return;
    }
    if (T < (b.enough || 0) || g.says.some(s => s.b === b && s.t > 0.4)) return;
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    if (!g.aboard && !INDOORS.inside) MOMENTS.talk(b);
    if (b.guest) met(b);
    let first;
    if (N.visiting()) {
      N.hello(b);
      first = !b.guest && !(T - (b.greeted || -999) < 90);
      b.greeted = T;
    } else if ((first = greet(b, m))) bond(m, b, 2);
    if (b.held) setTimeout(N.talk); // (the words are yours to find; a moment later, or the key that began this would be the first of them)
    if (first) {
      A.strike(m, "wave");
      g.waved = 2.2;
    }
  };
  // whoever goes one way for a second breaks into a run by himself
  let going = 0;
  let now = {},
    all = []; // (what the buttons offer, those behind More too)
  const buttons = () => {
    const o = offer(),
      rest = (!PHOTO.on && !AWAY.on && !g.line && o.rest) || [],
      // (on foot, with nothing going on: one button, and the others fold out of it. folds.js)
      one = !!o.rest && !PHOTO.on && !AWAY.on && !g.line && !(g.aboard && !rest.length) && !INDOORS.inside,
      every = [o.act, o.fish, o.deck, ...rest].filter(Boolean);
    all = every.filter(q => q.on);
    now = Object.assign({}, o);
    FOLDS.set(every, one);
    if (one) {
      [o.act, o.fish, o.deck] = [every[0] || null, null, null];
      now.act = o.act;
    }
    for (const k of ["act", "fish", "deck"]) {
      const e = $(k),
        q = o[k];
      e.hidden = !q;
      if (q && e.dataset.t !== q[0]) {
        e.dataset.t = q[0];
        const h = document.createElement("kbd"),
          w = document.createElement("span");
        h.textContent = { act: "E", fish: "F", deck: "R" }[k];
        w.textContent = q[0];
        e.replaceChildren(UI.drawing(q[0]), w, h);
        e.classList.toggle("bite", q[2] === "bite");
      }
    }
    $("call").hidden =
      AWAY.on ||
      g.aboard ||
      !!SWIM.on ||
      !!g.line ||
      PHOTO.on ||
      GREEN.on ||
      USES.fixed ||
      ARCHERY.on ||
      SURF.on ||
      STONES.on ||
      SLED.on ||
      STUDIO.on ||
      COUNTER.on ||
      BOATS.on ||
      !WYRM.calls();
    // (under a thumb they lie round the corner: the first in it, the others about it)
    if (APP.touch) {
      let n = 0;
      for (const k of ["act", "fish", "deck"]) if (!$(k).hidden) $(k).dataset.at = n++;
      // (the dragon can be called nearly everywhere: she has a small place of her own, and leaves the thumb's to what there is to do here)
      $("call").dataset.at = 3;
      if (!$("talk").hidden) $("talk").dataset.at = $("call").hidden ? Math.min(n, 3) : 4;
      $("more").dataset.at = "more";
    }
    $("wings").hidden = !WYRM.up && !SWIM.on;
    $("mood").hidden = (adrift() && !AWAY.on) || !!g.line;
    $("hop").hidden = $("mood").hidden || INDOORS.inside || !!A.st.me.K.flies;
  };
  // where over somebody, or a boat, a mark can stand on the glass
  const over1 = b => {
    const E = last,
      V = A.b3;
    if (!E) return null;
    const f = V.norm(V.sub(E.to, E.eye)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      u = V.cross(r, f),
      k = innerHeight / 2 / Math.tan(E.fov / 2),
      p = b.deck
        ? [b.deck[12], b.deck[13] + (b.size || 10) + 2, b.deck[14]]
        : [b.x, (b.y || 0) + (b.up || 0) + (SHIPS[b.kind] ? 9 : (b.size || 10) + 2.4), b.z],
      d = V.sub(p, E.eye),
      far = V.dot(d, f);
    if (far < 4) return null;
    const x = innerWidth / 2 + (V.dot(d, r) * k) / far,
      y = innerHeight / 2 - (V.dot(d, u) * k) / far;
    return x < 30 || x > innerWidth - 30 || y < 120 || y > innerHeight - 170 ? null : [x, y];
  };
  let chatty = 0;
  const press = k => {
    quiet = 0;
    takeUp(now[k]);
  };
  const takeUp = q => {
    if (q) {
      // (whoever is still saying something is let finish)
      if (
        /^(Talk to|Say something)/.test(q[0]) &&
        q[1].length === 0 &&
        T < chatty &&
        !g.says.some(s => s.box && s.t > 0)
      )
        return;
      chatty = T + 1.6;
      SOUND.pop();
      GRIP.press(q[0]);
      q[1]();
      buttons();
    }
  };
  // something else has the picture, and nobody in it is for pressing
  const elsewhere = () => PHOTO.on || CARDTABLE.on || CHESS.on || BUGS.on || REGATTA.on || BOARD.on || ARRIVAL.on;
  // which of those a mouse is over: whoever it is about, as wide on the screen as they are, and the nearest to the middle of them
  const pointed = (e, only) => {
    const E = last;
    if (!E || $("book").open || (AWAY.on && AWAY.here?.pointer)) return null;
    if (elsewhere()) return null;
    const V = A.b3,
      f = V.norm(V.sub(E.to, E.eye)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      u = V.cross(r, f),
      k = innerHeight / 2 / Math.tan(E.fov / 2);
    let best = null,
      least = 1;
    for (const q of only || [...all, ...FRIENDS.about()]) {
      const b = q.on,
        s = SHIPS[b.kind],
        // (a boat is long: three rounds in a row)
        L = s
          ? [-0.6, 0, 0.6].map(i => [
              b.x + Math.sin(b.yaw) * s.long * i,
              3,
              b.z + Math.cos(b.yaw) * s.long * i,
              Math.max(s.wide, s.long * 0.4),
            ])
          : b.deck
            ? [[b.deck[12], b.deck[13] + b.size / 2, b.deck[14], b.size * 0.6]]
            : [[b.x, b.y + (b.up || 0) + b.size / 2, b.z, b.size * 0.6]];
      for (const [x, y, z, w] of L) {
        const d = V.sub([x, y, z], E.eye),
          far = V.dot(d, f);
        if (far < 1) continue;
        const c =
          Math.hypot(
            innerWidth / 2 + (V.dot(d, r) * k) / far - e.clientX,
            innerHeight / 2 - (V.dot(d, u) * k) / far - e.clientY,
          ) / Math.max(16, (w * k) / far);
        if (c < least) {
          least = c;
          best = q;
        }
      }
    }
    return best;
  };
  // ---- pictures
  const wish = c => {
    if (!g.shot) g.shot = { c, t: 0.9 };
  };
  // dev: how the picture is made out of what is on the screen (photo.js); then: who is to have it
  const snap = (c, dev, then) => {
    SOUND.shutter();
    A.again(); // (a phone doesn't keep what is on the screen: it is drawn once more, and read at once)
    const u = dev ? dev(A.cv, c) : A.cv.toDataURL("image/png");
    S.album.push([u, c, Date.now()]);
    if (then) then(u);
    // (in its drawer there is room for more than in the save)
    while (S.album.length > (ALBUM.safe ? 40 : 14))
      S.album.splice(
        S.album.findIndex(a => !a[3]),
        1,
      );
    keep();
  };
  const ICON = new Map(),
    icon = (n, px = 64) => {
      const k = n + px;
      let u = ICON.get(k);
      if (!u) ICON.set(k, (u = portrait(n, px)));
      return u;
    },
    // as: colours of its own {pal, key}, for somebody who is still being made. near: a part of them only, [how high its middle is, how wide], as the model is measured
    portrait = (n, px, turn, as, now, near) => {
      const K = A.kindOf(n),
        cv = A.cv,
        w = cv.width,
        h = cv.height,
        wd = near ? near[1] : Math.max(K.hi + K.up, (K.fr - K.bk) * 1.02, K.wd * 2),
        fish = /^f_/.test(n) && !/boot|bottle|moon/.test(n),
        yaw = turn !== undefined ? turn : fish ? -1.15 : -0.5,
        d = (wd / 2 / Math.tan(0.1)) * 1.08,
        to = near
          ? [0, near[0], 0]
          : [(Math.sin(yaw) * (K.fr + K.bk)) / 2, K.hi / 2 + K.up, (Math.cos(yaw) * (K.fr + K.bk)) / 2];
      cv.width = cv.height = px;
      if (!g.env) g.env = b3Arena("plain", { tod: "day" }).env;
      A.R.draw(
        {
          cam: { eye: [to[0], to[1] + d * 0.2, to[2] + d], to, fov: 0.2 },
          env: Object.assign({}, g.env, { fog: [9e3, 9.9e3, 0, 0] }),
          time: 0,
          world: [],
          mons: [
            Object.assign(
              thing("i", n, A.b3.trs([0, 0, 0], yaw, [1, 1, 1])),
              now === undefined
                ? null
                : { pose: A.monPose(n, { ph: 0, amp: 0, run: 0, t: now, id: 0, yaw: 0, fine: 1 }), shut: false },
              as ? { pal: as.pal, palKey: as.key } : null,
            ),
          ],
          fx: null,
          post: { bloom: 0, vig: 0, dof: 0, sat: 1, fade: [0, 0, 0, 0] },
        },
        px * 4,
        px * 4,
        4,
        4,
        1,
      );
      const u = clear(cv, px);
      cv.width = w;
      cv.height = h;
      return u;
    };
  // (the sky behind it taken away: whatever has the colour of the corners, from the edges in)
  const clear = (cv, n = 64) => {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(cv, 0, 0);
    const d = x.getImageData(0, 0, n, n),
      p = d.data,
      seen = new Uint8Array(n * n),
      q = [];
    for (let i = 0; i < n; i++) q.push(i, n * (n - 1) + i, i * n, i * n + n - 1);
    const r = [p[0], p[1], p[2]],
      off = i => Math.abs(p[i * 4] - r[0]) + Math.abs(p[i * 4 + 1] - r[1]) + Math.abs(p[i * 4 + 2] - r[2]);
    // (and what is seen of it through a ring: a patch of its very colour, and not a dot)
    for (let i = 0; i < n * (n - 2); i++)
      if ([0, 1, 2, 3].every(k => (i % n) + k < n && off(i + k) < 5 && off(i + n + k) < 5)) q.push(i);
    while (q.length) {
      const i = q.pop();
      if (seen[i]) continue;
      seen[i] = 1;
      if (off(i) > 36) continue;
      p[i * 4 + 3] = 0;
      const u = i % n;
      if (u) q.push(i - 1);
      if (u < n - 1) q.push(i + 1);
      if (i >= n) q.push(i - n);
      if (i < n * (n - 1)) q.push(i + n);
    }
    x.putImageData(d, 0, 0);
    return c.toDataURL();
  };
  // a boat, and its oars if it has them: they keep time with the one who rows (`row` in src/hd2dmon.js)
  // whatever f has drawn is gone, dot by dot, before the place where it stops being drawn at all
  const dusk = (s, far, f) => {
    const n = s.mons.length;
    f();
    for (let k = n; k < s.mons.length; k++) if (!s.mons[k].far) s.mons[k].far = far;
  };
  const vessel = (who, o) =>
    BOATS.paint(
      BOATS.trim(
        Object.assign(
          thing(
            who,
            o.kind,
            hull(o),
            o.live,
            { soft: 0.8 },
            o.kind === "rowboat"
              ? [(o.ph === undefined ? T * 2.6 : o.ph) % TAU, o.ph === undefined ? Math.min(1, Math.abs(o.v) / 8) : 1]
              : [0, 0],
          ),
          { whole: R0(o.kind) },
        ),
        o,
      ),
      o,
    );
  const thing = (who, n, M, live, o, [ph, amp] = [0, 0]) => {
    const K = A.kindOf(n),
      p = A.monPose(n, { ph, amp, run: 0, t: T * 60, id: 0, yaw: 0, fine: 1 });
    if (live) A.alive(live, n, p, M, Object.assign({ air: 1 }, o));
    return {
      who,
      name: n,
      pose: p,
      M,
      pal: K.pal,
      palKey: n,
      flash: [1, 1, 1, 0],
      ink: K.ink,
      tint: null,
      shut: false,
    };
  };
  // where his hands are: the far end of what he has at the end of each arm
  const GRASPS = new Map(),
    hands = (m, side) => {
      let H = GRASPS.get(m.name);
      if (!H) {
        const D = HD_MONS[m.name],
          P = monModel(m.name).parts;
        GRASPS.set(
          m.name,
          (H = [1, -1].map(q => {
            let i = -1;
            D.rig.forEach((r, k) => {
              if (/^(arm|elbow|fingers)$/.test(r[5]) && r[2] * q > 0) i = k;
            });
            if (i < 0) return [0, [q * D.rig[0][3] * 0.12, D.rig[0][3] * 1.25, D.rig[0][3] * 0.3]]; // (whose hands are in his pockets holds it all the same)
            const p = P[i].p;
            let lo = 1e9;
            for (let v = 1; v < p.length; v += 3) lo = Math.min(lo, p[v]);
            const c = [0, 0, 0];
            let n = 0;
            for (let v = 0; v < p.length; v += 3)
              if (p[v + 1] < lo + 1.6) {
                for (let a = 0; a < 3; a++) c[a] += p[v + a];
                n++;
              }
            return [i, c.map(v => v / n)];
          })),
        );
      }
      const o = H.map(([i, c]) => {
        const w = m.pose.L[i],
          q = [0, 1, 2].map(a => w.m[a * 3] * c[0] + w.m[a * 3 + 1] * c[1] + w.m[a * 3 + 2] * c[2] + w.o[a]);
        return A.b3.at(m.M, q);
      });
      // (side: 0 the left one, 1 the right; else the middle between them)
      return side === undefined ? [0, 1, 2].map(a => (o[0][a] + o[1][a]) / 2) : o[side];
    };
  // the rod, the line, the float, and what hangs on it
  const tackle = (s, m, L, out) => {
    const V = A.b3,
      b = L.b,
      yaw = b.yaw,
      h = hands(m),
      k = b.size / 17,
      t = L.t,
      p = L.phase,
      tip =
        p === "cast"
          ? t < 0.36
            ? -0.75 + 0.55 * Math.max(0, -t / 0.4) // (back over the shoulder)
            : t < 0.56
              ? -0.75 + 1.9 * ease1((t - 0.36) / 0.2) // (and round)
              : 0.8 + 0.35 * Math.exp(-(t - 0.56) * 9) * Math.cos((t - 0.56) * 24)
          : p === "reel"
            ? 0.3 + 0.08 * Math.sin(t * 14)
            : p === "show"
              ? 0.15
              : p === "bite"
                ? 0.95 + 0.1 * Math.sin(t * 26)
                : 0.8 + 0.02 * Math.sin(T * 1.1);
    const R = V.mm(V.trs(h, yaw, [k, k, k], tip), V.trs([0, -2.2, 0], 0, [1, 1, 1]));
    // (put down while he holds up what was on it)
    const down = p === "show" && b === A.st.me;
    if (!down) s.mons.push(thing("rod" + b.id, "rod", R));
    const top = V.at(R, [0, 26.6, 0]),
      far = [L.at[0], SEA + 0.25, L.at[1]];
    let bob = far.slice(),
      f = null;
    if (p === "cast") {
      const q = Math.max(0, Math.min(1, (t - 0.45) / 0.65)),
        e = q * q * (3 - 2 * q);
      bob = q <= 0 ? [top[0], top[1] - 3, top[2]] : [0, 1, 2].map(a => top[a] + (far[a] - top[a]) * e);
      bob[1] += Math.sin(q * Math.PI) * 5;
    } else if (p === "wait") {
      bob[1] += Math.sin(T * 2.1 + b.id) * 0.13;
      // somebody down there is thinking it over: a shadow goes round the float, and closer
      const left = L.wait - t;
      if (L.wait && left < 6.5 && Math.hypot(far[0] - A.st.me.x, far[2] - A.st.me.z) < 90) {
        const q = Math.max(0, left / 6.5),
          a = b.id * 1.7 + q * 9,
          R = 1.1 + q * 7.5,
          k = Math.min(1, (1 - q) * 4);
        for (let n = 0; n < 4; n++) {
          const w = a + (n * 0.62) / Math.max(1.4, R * 0.6);
          out.dot(
            [far[0] + Math.cos(w) * R, SEA + 0.12 - n * 0.01, far[2] + Math.sin(w) * R],
            [0.85, 1.0, 0.75, 0.42][n],
            [0.04, 0.13, 0.27],
            0.5 * k,
            { lie: 1, s: 1 },
          );
        }
      }
    } else if (p === "bite" || p === "tussle") {
      if (p === "tussle")
        for (let n = 0; n < 7; n++) {
          const u = (t * 2.3 + n / 7) % 1,
            w = n * 2.4 + Math.floor(t * 2.3 + n / 7);
          out.dot(
            [far[0] + Math.sin(w) * u * 1.8, SEA + 0.3 + u * (1 - u) * 7, far[2] + Math.cos(w) * u * 1.8],
            0.42 * (1 - u * 0.5),
            [0.9, 0.97, 1],
            0.9 * (1 - u),
            { s: 7 },
          );
        }
      bob[1] -= 0.8 + 0.5 * Math.sin(t * 17);
      if (!L.rt || T - L.rt > 0.35) {
        L.rt = T;
        ripple(far);
      }
    } else if (p === "reel" || p === "show") {
      const hold = [
          b.x + Math.sin(yaw) * b.size * 0.42,
          (b.deck ? m.M[13] : b.y) + b.size * (b.deck ? 0.62 : 0.62),
          b.z + Math.cos(yaw) * b.size * 0.42,
        ],
        q = p === "show" ? 1 : Math.max(0, Math.min(1, (t - 0.7) / 1)),
        e = q * q * (3 - 2 * q);
      if (p === "reel" && t < 0.75 && (!L.rt || T - L.rt > 0.16)) {
        L.rt = T;
        ripple(far);
      }
      bob = [0, 1, 2].map(a => far[a] + (hold[a] + (a === 1 ? 3 : 0) - far[a]) * e);
      bob[1] += Math.sin(q * Math.PI) * 9;
      if (q > 0) {
        const K = A.kindOf(L.f.id),
          len = Math.max(K.fr - K.bk, K.hi),
          z = Math.min(1.5, Math.max(0.62, 0.5 + L.cm / 60)) * (6.2 / len) * 1.15,
          up = /boot|bottle|moon/.test(L.f.id);
        f = thing(
          "f" + b.id,
          L.f.id,
          V.mm(
            V.trs(
              [bob[0], bob[1] - 1, bob[2]],
              yaw + 1.57 + Math.sin(T * 2) * 0.25,
              [z, z, z],
              up ? 0 : -1.25 - 0.12 * Math.sin(T * 9),
            ),
            V.trs([0, -K.hi * (up ? 1 : 0.5), up ? 0 : -K.fr], 0, [1, 1, 1]),
          ),
          L.live,
        );
        s.mons.push(f);
      }
    }
    const sag = p === "wait" || p === "show" ? Math.min(3, Math.hypot(top[0] - bob[0], top[2] - bob[2]) * 0.12) : 0.3;
    let a = top;
    for (let i = 1; i <= 6 && !down; i++) {
      const q = i / 6,
        c = [0, 1, 2].map(j => top[j] + (bob[j] - top[j]) * q);
      c[1] -= Math.sin(q * Math.PI) * sag;
      out.line(a, c, 0.045, dark() ? [0.5, 0.56, 0.7] : [0.86, 0.88, 0.88], 0.7, 0);
      a = c;
    }
    if (p !== "show") {
      out.solid("ball", V.trs(bob, 0, 0.62), [0.92, 0.24, 0.18, 1], [0.5, 0.1, 0.1, 1]);
      out.solid("ball", V.trs([bob[0], bob[1] + 0.42, bob[2]], 0, 0.46), [1, 1, 1, 1], [0.7, 0.7, 0.75, 1]);
    }
  };
  // a word that goes up and is gone
  const float = (t, x, y, z, c = "") => {
    const e = el("div", ("tag up " + c).trim(), t);
    $("says").append(e);
    g.says.push({ b: { x, y, z, up: 0 }, el: e, t: 1.1 });
  };
  const rings = [];
  // (the water does it by itself where it is worked out, ripples.js; further off a ring is drawn)
  const ringed = (x, z, t = 0, much = 0.22) => {
    if (RIPPLES.has(x, z)) RIPPLES.poke(x, z, 1.8 + much * 1.6, much);
    else if (rings.length < 24) rings.push([x, z, t]);
  };
  const ripple = p => {
    ringed(p[0], p[2], 0, 0.55);
    SOUND.plop(p[0], p[2]);
  };
  // ---- the frame: what area.js does not know of
  const scene = (s, t) => {
    if (!AWAY.on) s.env = HOURS.env(s.env, WEATHER.cloud, WEATHER.puddles);
    const V = A.b3,
      out = new B3FX.Out(),
      st = A.st;
    out.most = 60; // (which of them there is room for is seen to at the end: pour)
    last = s.cam;
    // (whoever makes somebody sees them, and the sea)
    if (STUDIO.on) {
      s.snow = null;
      STUDIO.scene(s, out);
      return pour(s, out);
    }
    if (AWAY.on) {
      STORM.scene(s, out);
      s.env = Object.assign({}, s.env, { isles: null });
      s.snow = null;
      AWAY.scene(s, out);
      if (PHOTO.on) PHOTO.scene(s);
      else if (AWAY.id !== "city") MOMENTS.scene(s);
      // (in the city everybody is a sprite: city.js sees to them)
      if (AWAY.id !== "city") N.scene(s, out);
      BUGS.scene(s, out);
      return pour(s, out);
    }
    AWAY.doors(s, out, T);
    // (the shader has room for eight shores: the nearest)
    const eye = st.free ? { x: st.free.eye[0], z: st.free.eye[2] } : st.me;
    if (I.L.length > 8)
      s.env = Object.assign({}, s.env, {
        // (one of them out of sight: with none at all the shader takes it for a sea without shores)
        isles: [{ x: 1e6, z: 1e6, r: 1, p: 0 }, ...I.L.filter(i => !i.cut)]
          .sort((a, b) => dist(a, eye) - a.r - dist(b, eye) + b.r)
          .slice(0, 8)
          .map(i => [i.x, i.z, i.r, i.p]),
      });
    for (const o of [boat, ...(N.visiting() ? [] : fleet)])
      if (dist(o, st.me) < A.afar(SHIPS[o.kind].room ? 2200 : 800)) {
        const t = Object.assign(vessel(o === boat ? "boat" : "boat_" + o.kind, o), {
          far: A.afar(SHIPS[o.kind].room ? 2200 : 800),
        });
        s.mons.push(t);
        BOATS.gear(s, out, t, o);
        if (dark() && dist(o, st.me) < 900)
          for (const q of SHIPS[o.kind].lamps)
            out.lamp(V.at(hull(o), q), R0(o.kind) ? 28 : 32, BOATS.glow(o), R0(o.kind) ? 0.6 : 0.42);
      }
    // Ember Rock: light from the crater, sparks and smoke over it
    {
      const i = I.L.find(i => i.id === "ember");
      if (dist(i, st.me) < A.afar(1500)) {
        const y = SHORES.ALL.ember.TOP - 1.5;
        if (dist(i, st.me) < A.afar(900))
          out.lamp([i.x, y + 6, i.z], 46, [1.5, 0.55, 0.16], (dark() ? 1.7 : 0.5) * (0.88 + 0.12 * Math.sin(T * 2.3)));
        for (let k = 0; k < 26; k++) {
          const q = (T * (0.1 + (k % 5) * 0.022) + k * 0.381) % 1,
            a = k * 2.4 + T * 0.25;
          out.dot(
            [i.x + Math.cos(a) * (2 + q * 7) + q * 6, y + q * (18 + (k % 4) * 6), i.z + Math.sin(a) * (2 + q * 7)],
            0.55 * (1 - q * 0.6),
            [1, 0.62 - 0.3 * q, 0.2],
            (1 - q) * (dark() ? 1 : 0.7),
            { s: 0, add: 1 },
          );
        }
        for (let k = 0; k < 9; k++) {
          const q = (T * 0.055 + k / 9) % 1;
          out.dot(
            [i.x + q * 26 + Math.sin(k * 2.1 + T * 0.3) * 2, y + 3 + q * 34, i.z + q * 6 + Math.cos(k * 1.7) * 2],
            3 + q * 10,
            dark() ? [0.34, 0.26, 0.3] : [0.5, 0.45, 0.46],
            0.42 * Math.sin(q * Math.PI),
            { s: 0 },
          );
        }
      }
    }
    // the camp fire in Pinewood, and what the arch on Lantern Reef gives off
    for (const [id, at, y, c, far] of [
      ["pine", I.CAMP, 4, [1.3, 0.68, 0.28], 26],
      ["lantern", I.ARCH, 13, [0.62, 0.5, 1.15], 40],
    ]) {
      const i = I.L.find(i => i.id === id),
        [x, z] = I.from(i, at);
      if (dark() && Math.hypot(x - st.me.x, z - st.me.z) < 400)
        out.lamp(
          [x, I.h(x, z) + y, z],
          far,
          c,
          0.9 + 0.12 * Math.sin(T * (id === "pine" ? 9 : 0.8)) * Math.sin(T * 5.3),
        );
    }
    // now and then a star falls
    if (HOURS.stars > 0.5) {
      const n = Math.floor(T / 11),
        q = (T / 11 - n) * 11,
        w = v => (((Math.sin(n * 12.9898 + v * 78.233) * 43758.5453) % 1) + 1) % 1;
      if (q < 0.9 && w(1) < 0.7) {
        const a = w(2) * TAU,
          e = 0.5 + w(3) * 0.4,
          c = [Math.cos(a) * 330, 330 * e, Math.sin(a) * 330];
        for (let k = 0; k < 16; k++) {
          const u = q * 150 - k * 3.2;
          if (u > 0)
            out.dot(
              [st.me.x + c[0] - Math.sin(a) * u, c[1] - u * 0.35, st.me.z + c[2] + Math.cos(a) * u],
              2.6 * (1 - k / 18),
              [0.9, 0.95, 1],
              (1 - k / 16) * Math.sin((q / 0.9) * Math.PI),
              { s: 0, add: 1 },
            );
        }
      }
    }
    if (!SWIM.under) {
      WEATHER.scene(s, out);
      if (!INDOORS.inside && !SWIM.under && KNOBS.clouds()) CLOUDS.scene(s, WEATHER.cloud);
      WINTER.scene(s, out);
    }
    if (!INDOORS.inside) CARDTABLE.scene(s, out);
    REGATTA.scene(s, out);
    if (!INDOORS.inside) BOARD.scene(s, out);
    RINGS.scene(s, out);
    SEEK.scene(s, out);
    TOYS.scene(s, out);
    PHOTO.held(s);
    if (PHOTO.on) PHOTO.scene(s);
    else if (!CARDTABLE.on && !CHESS.on && !REGATTA.on && !BOARD.on) MOMENTS.scene(s);
    CARRY.scene(s, out);
    GRIP.scene(s, out);
    JAM.scene(s, out);

    if (!INDOORS.inside) BUGS.scene(s, out);
    WILD.scene(s, out);
    DRIFT.scene(s, out);
    TRAFFIC.scene(s, out);
    SAILRACE.scene(s, out);
    SHELLS.scene(s, out);
    MARKET.scene(s, out);
    dusk(s, A.afar(1500) - 90, () => GREEN.scene(s, out));
    dusk(s, A.afar(900) - 90, () => PATCH.scene(s, out));
    CHESS.scene(s, out);
    USES.scene(s, out);
    TAG.scene(s, out);
    LOCALS.scene(s, out);
    STORM.scene(s, out);
    FERRY.scene(s, out);
    MORE.scene(s, out);
    BOATS.scene(s, out);
    COUNTER.scene(s);
    LOST.scene(s, out);
    // no sea inside the nearest rowboats
    // (where grass may stand, on a machine that draws it blade by blade, and who treads on it)
    if (!AWAY.on && !INDOORS.inside) {
      s.lawn = (x, z, y) => A.high(x, z, y + 9) < y + 0.4 && open(A.st.me, x, z);
      s.lawnBy = [A.st.me.x, A.st.me.y, A.st.me.z];
    }
    s.dry = [boat, ...(N.visiting() ? [] : fleet), ...[...N.people.values()].filter(p => p.ship.to).map(p => p.ship)]
      .filter(o => R0(o.kind))
      .sort((a, b) => dist(a, st.me) - dist(b, st.me))
      .slice(0, 4)
      .map(o => [o.x, o.z, o.yaw, SEA + SWELL.at(o.x, o.z) - hull(o)[13]]);
    {
      const i = I.L.find(i => i.id === "loose");
      if (i && dist(i, st.me) < A.afar(1500)) {
        const [x, z] = I.from(i, [I.MILL[0] + 6.6, I.MILL[1]]),
          y = I.h(...I.from(i, I.MILL)) + I.HUB;
        s.mons.push(
          thing(
            "vane",
            "vane",
            V.mm(V.trs([x, y, z], Math.atan2(i.dx, i.dz), [1, 1, 1], 0, T * 0.42), V.trs([0, -21, 0], 0, [1, 1, 1])),
          ),
        );
        s.mons[s.mons.length - 1].far = A.afar(1500) - 60;
        if (dist(i, st.me) < A.afar(500)) {
          const p = I.from(i, I.MILL),
            a = [p[0] - i.dz * 7.4, p[1] + i.dx * 7.4];
          for (let k = 0; k < 7; k++) {
            const q = (T * 0.11 + k / 7) % 1;
            out.dot(
              [a[0] + q * 9 + Math.sin(k * 2 + T * 0.5) * q * 1.6, y - 6 + q * 17, a[1] + q * 3],
              1.4 + q * 4.2,
              [1, 0.98, 0.95],
              0.5 * Math.sin(q * Math.PI),
              { s: 0 },
            );
          }
          if (dark()) {
            const q = I.from(i, I.BENCH);
            out.lamp([q[0], I.h(...q) + 9, q[1]], 30, [1, 0.75, 0.4], 1);
          }
        }
      }
    }
    for (const o of g.crew) s.mons.push(A.bodyOf(o));
    WYRM.scene(s, out);
    const lines = N.scene(s, out);
    // (after whoever is over is in the picture: they hold things as well)
    dusk(s, A.afar(600) - 90, () => ARCHERY.scene(s, out));
    SURF.scene(s, out);
    STONES.scene(s, out);
    SLED.scene(s, out);
    for (const L of [g.line, ...st.herd.map(b => b.fishing), ...lines])
      if (L) {
        const m = s.mons.find(m => m.who === L.b.id);
        if (m && (L.b === st.me || dist(L.b, st.me) < 220)) tackle(s, m, L, out);
      }
    if (Math.hypot(st.me.x, st.me.z) < 420) {
      const y = land(0, 5) + 0.6,
        f = 0.8 + 0.2 * Math.sin(T * 11) * Math.sin(T * 7.3);
      out.lamp([0, y + 4, 0], dark() ? 46 : 22, [1, 0.6, 0.25], (dark() ? 1.25 : 0.35) * f);
      for (let i = 0; i < 12; i++) {
        const q = (T * 0.32 + i * 0.37) % 1,
          a = i * 2.4;
        out.dot(
          [Math.cos(a) * (0.4 + q * 1.6) + Math.sin(T + i) * 0.6, y + 1.5 + q * 9, Math.sin(a) * (0.4 + q * 1.6)],
          0.36 * (1 - q),
          [1, 0.62 - 0.3 * q, 0.2],
          1 - q,
          { s: 0, add: 1 },
        );
      }
    }
    ROOMS.scene(out, land);
    for (const r of rings) {
      const q = r[2] / 0.9;
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU,
          R = 0.5 + q * 3.2;
        out.dot([r[0] + Math.cos(a) * R, SEA + 0.14, r[1] + Math.sin(a) * R], 0.62, [1, 1, 1], 0.75 * (1 - q), {
          lie: 1,
        });
      }
    }
    for (const h of g.hearts) {
      const c = [0, 1, 2].map(
        a => (a === 0 ? h.a.x + h.b.x : a === 1 ? h.a.y + h.b.y + h.a.size + h.b.size : h.a.z + h.b.z) / 2,
      );
      for (let i = 0; i < 3; i++) {
        const q = h.t / 1.8 - i * 0.14;
        if (q > 0 && q < 1)
          out.dot(
            [c[0] + Math.sin(i * 2.2 + q * 4) * 1.6, c[1] + 1 + q * 6, c[2] + Math.cos(i * 2.2) * 1.2],
            1.5,
            [1, 0.45, 0.55],
            Math.sin(q * Math.PI),
            { s: 12 },
          );
      }
    }
    if (g.dig && dist(g.dig, st.me) < 60) {
      const y = land(g.dig.x, g.dig.z);
      for (let i = 0; i < 9; i++) {
        const q = (T * 0.4 + i / 9) % 1,
          a = i * 2.4;
        out.dot(
          [g.dig.x + Math.cos(a) * 1.8, y + 0.4 + q * 5, g.dig.z + Math.sin(a) * 1.8],
          0.7,
          [1, 0.92, 0.5],
          Math.sin(q * Math.PI),
          { s: 2, add: 1 },
        );
      }
    }
    if (dark() && !SWIM.under && !(WINTER.on() && !(g.isle && g.isle.id === "lantern"))) {
      const F = new B3FX.Out();
      B3FX.ambient(F, g.isle && g.isle.id === "lantern" ? "wisp" : "firefly", T);
      if (!g.aboard)
        for (let i = 0; i < F.n; i++) {
          F.p[i * 16] += st.me.x;
          F.p[i * 16 + 2] += st.me.z;
          F.p[i * 16 + 1] = F.p[i * 16 + 1] * 0.4 + land(st.me.x, st.me.z);
          out.p.push(...F.p.slice(i * 16, i * 16 + 16));
          out.n++;
        }
    }
    INDOORS.scene(s, out);
    SWIM.scene(s, out);
    LURK.scene(s, out);
    RIPPLES.scene(s);
    WAKE.scene(s, out);
    STRIDE.scene(s, out);
    ABYSS.scene(s, out);
    if (!SWIM.under && !INDOORS.inside) SWELL.scene(s, out);
    pour(s, out);
  };
  // A lamp that wasn't there a moment ago comes up, and one that is gone goes down: nothing is switched on or off in the blink of a picture. Known again by where it is and how far it shines, for some are carried
  let glims = [],
    glimT = 0;
  const EASED = L => {
    const d = T - glimT,
      jump = d > 0.4 || d < 0 || !glims.length,
      out = [];
    glimT = T;
    for (const q of glims) q.old = true;
    for (const q of L) {
      let was = null,
        near = 9;
      for (const o of glims) {
        const e = Math.abs(o.r - q.r) + Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1], o.p[2] - q.p[2]);
        if (o.old && e < near) ((near = e), (was = o));
      }
      if (was) was.old = false;
      out.push({ p: q.p, r: q.r, c: q.c, k: jump ? 1 : Math.min(1, (was ? was.k : 0) + d * 1.4) });
    }
    if (!jump) for (const q of glims) if (q.old && q.k > 0.03) out.push({ p: q.p, r: q.r, c: q.c, k: q.k - d * 1.4 });
    glims = out;
    return out.filter(q => q.k > 0).map(q => ({ p: q.p, r: q.r, c: q.c.map(v => v * q.k) }));
  };
  // all of it into the picture
  const pour = (s, out) => {
    const fx = s.fx || { p: new Float32Array(0), n: 0, solids: [] },
      p = new Float32Array((fx.n + out.n) * 16);
    p.set(fx.p.subarray(0, fx.n * 16));
    p.set(out.p.slice(0, out.n * 16), fx.n * 16);
    s.fx = { p, n: fx.n + out.n, solids: fx.solids.concat(out.solids) };
    // (sat down, or at something that has its own camera: what stands about there is what one came for)
    if (s.hole && s.hole.knee && (USES.on || CARDTABLE.on || CHESS.on)) s.hole.keep = 60;
    if (!KNOBS.blur()) s.post = Object.assign({}, s.post, { dof: 0 });
    s.look = LIGHT.look(A.st.tod, INDOORS.inside || (SWIM.under && "sea"), WEATHER.cloud || 0, AWAY.on);
    // (at the card table and the fire the light is set for the lamps that are nearest)
    // There is room for eight, or four: those that matter most from here, by how bright and how near they are, and not whoever asked first. One that is about to lose its place, or is far off, goes down slowly: no light is switched off by somebody walking
    {
      const few = s.look && !CARDTABLE.on && !CHESS.on ? 8 : 4,
        e =
          CARDTABLE.on || CHESS.on || !s.cam
            ? null
            : [(s.cam.to[0] + s.cam.eye[0]) / 2, 0, (s.cam.to[2] + s.cam.eye[2]) / 2],
        L = EASED(out.lamps.concat(s.lamps || []));
      if (!e) s.lamps = L.slice(0, few);
      else {
        for (const q of L) {
          q.d = Math.hypot(q.p[0] - e[0], q.p[2] - e[2]);
          q.s = (Math.max(...q.c) * q.r) / (18 + q.d);
        }
        L.sort((a, b) => b.s - a.s);
        const next = L[few] ? L[few].s : 0;
        s.lamps = L.slice(0, few).map(q => {
          const k = Math.min(1, next ? (q.s / next - 1) * 5 : 1) * A.clamp((330 - q.d) / 80, 0, 1);
          return { p: q.p, r: q.r, c: q.c.map(v => v * k) };
        });
      }
    }
    if (s.look && CARDTABLE.on) s.look.glow = Math.min(s.look.glow, 0.9);
  };
  // out at sea, and in the air, each island has its name over it
  const TOPS = {
      hearth: 26,
      palm: 27,
      pine: 44,
      ember: 34,
      lantern: 30,
      loose: 44,
      marsh: 24,
      frost: 32,
      high: 66,
      gold: 46,
    },
    SIGNS = [];
  // Can he get away from where he stands? He tries it, with his own legs and hands: a run of two seconds each way, before anybody sees him. What stands in his way can't be asked for this, for much of it can be climbed
  const shutIn = m => {
    const was = Object.assign({}, m),
      back = () => {
        for (const k in m) if (!(k in was)) delete m[k];
        Object.assign(m, was, { mv: undefined });
      };
    try {
      for (let a = 0; a < 8; a++) {
        back();
        for (let t = 0; t < 60; t++) {
          A.go(m, Math.sin(a * 0.7854), Math.cos(a * 0.7854), true, 1 / 30);
          if (Math.hypot(m.x - was.x, m.z - was.z) > 7) return false;
        }
      }
      return true;
    } finally {
      back();
    }
  };
  // home from wherever one is on foot or in the water, whatever is in the way: for whoever is stuck, and for whoever has walked enough. On a visit to where one arrived
  const homeward = () =>
    behind(() => {
      if (AWAY.on || g.aboard || WYRM.up || FERRY.on || (!SWIM.on && stuck()))
        return toast(stuck() || "Go ashore first.");
      // (these go on wherever one is put, and one would shoot from the doorstep)
      if ([ARCHERY, SLED, STONES, SURF].some(q => q.on)) return toast("Finish what you're doing first.");
      if (JAM.on) JAM.quit();
      if (SWIM.on) SWIM.out();
      const m = A.st.me,
        i = N.visiting() ? HOME : homeIsle(),
        [x, z] = i === HOME ? [4, 24] : root(i);
      Object.assign(m, { x, z, y: 10, up: 0, uv: 0, act: "", actK: 0, stop: false, amp: 0, look: undefined });
      A.settleIn(m);
      A.st.vis = 0;
      g.isle = i;
      where();
      buttons();
      keep();
      toast("Here you are, safe and sound.", null, i.name);
    });
  // where one has been before one can be again at once, boat and all
  const stuck = () =>
    g.line || SEEK.on || CARRY.on || INDOORS.inside || WYRM.up || SWIM.on || g.aboard
      ? "Go ashore, or put down whatever you're doing, and you can be anywhere you've been before."
      : "";
  const ferry = p => {
    if (N.on() || AWAY.on) return;
    const B = MORE.mine().been,
      L = I.L.filter(i => B[i.id] && i !== g.isle);
    if (!L.length) return;
    const why = stuck();
    p.append(
      el("h3", "", "The ferry"),
      el("p", "dim", why || "It takes you anywhere you've been before, and tows your boat along."),
      el(
        "div",
        "row ferry",
        ...L.map(i => {
          const b = el("button", "", i.name);
          b.disabled = !!why;
          b.onclick = () => over(i);
          return b;
        }),
      ),
    );
  };
  // (to: a place on it, and not by its jetty)
  const over = (i, to) =>
    behind(() => {
      if (N.on() || AWAY.on || g.aboard || !I.L.includes(i)) return;
      const m = A.st.me,
        u = i.r * 0.8;
      let x = i.x + i.dx * u,
        z = i.z + i.dz * u;
      if (to) {
        // (the nearest free step to it, from whichever side there is one)
        let q = null;
        const y = m.y;
        m.y = I.h(...to); // (what is in his way is asked from where he stands: from the shore a hill is a wall)
        for (let r = 13; r < 40 && !q; r += 4)
          for (let k = 0; k < 16 && !q; k++) {
            const a = Math.atan2(i.dx, i.dz) + k * 0.3927,
              p = [to[0] + Math.sin(a) * r, to[1] + Math.cos(a) * r];
            if (I.h(...p) > SEA + 0.6 && Math.abs(I.h(...p) - I.h(...to)) < 5 && !A.blocked(m, ...p)) q = p;
          }
        if (q) [x, z] = q;
        else m.y = y;
      }
      for (let k = 1; k < 40 && A.blocked(m, x, z); k++) {
        x -= i.dx * 1.5;
        z -= i.dz * 1.5;
      }
      if (![boat, ...fleet].some(o => dist(o, { x: i.x + i.dx * i.end, z: i.z + i.dz * i.end }) < 60))
        Object.assign(boat, moor(boat.kind, i, overBy(boat.kind)), { v: 0, tr: 0 });
      m.x = x;
      m.z = z;
      m.y = land(x, z);
      m.up = m.uv = 0;
      m.act = "";
      const f = to ? Math.atan2(to[0] - x, to[1] - z) : Math.atan2(-i.dx, -i.dz);
      m.yaw = m.want = f;
      A.st.yaw = f + Math.PI + (to ? 0.5 : 0);
      A.settleIn(m);
      A.st.vis = 0;
      g.isle = i;
      touchdown(i, HOME);
      SOUND.whistle(m.x, m.z);
      UI.land(i.name, cap(HOUR[g.tod] || ""));
      keep();
    });
  const signs = () => {
    if (!SIGNS.length)
      for (const i of I.L) {
        const e = el("div", "tag isle", i.name);
        e.style.visibility = "hidden";
        $("says").append(e);
        SIGNS.push({ i, el: e, far: 3000, b: { x: i.x, y: i.top || TOPS[i.id] || 30, z: i.z, up: 0 } });
      }
    const m = A.st.me,
      at = g.aboard ? ship() : m,
      show = (g.aboard && !DECK.at) || WYRM.up || (!!SWIM.on && !SWIM.under);
    for (const s of SIGNS) {
      const d = Math.hypot(s.i.x - at.x, s.i.z - at.z),
        v =
          show && (!s.i.old || MORE.mine().been[s.i.id])
            ? A.clamp((d - s.i.r - 12) / 30, 0, 1) * A.clamp((880 - d) / 150, 0, 1)
            : 0;
      s.el.style.opacity = v.toFixed(2);
      s.el.style.display = v > 0.01 ? "" : "none";
    }
    return SIGNS.filter(s => s.el.style.display !== "none");
  };
  // the names on the posts one walks by
  const unsign = () => {
    for (const s of SIGNS) s.el.remove();
    SIGNS.length = 0;
  };
  const MEASURED = new WeakMap();
  const after = () => {
    if (g.shot && (g.shot.t -= 0.017) <= 0) {
      const { c, dev, then } = g.shot;
      g.shot = null;
      snap(c, dev, then);
    }
    CARDTABLE.lay();
    CHESS.words();
    REGATTA.lay();
    BOARD.lay();
    RINGS.lay(last);
    SAILRACE.lay(last);
    SEEK.lay(last);

    // the words, over the heads of whoever says them
    const E = last;
    if (!E) return;
    const V = A.b3,
      f = V.norm(V.sub(E.to, E.eye)),
      r = V.norm(V.cross(f, [0, 1, 0])),
      u = V.cross(r, f),
      t = Math.tan(E.fov / 2),
      w = innerWidth,
      h = innerHeight;
    // (words that would lie over somebody else's go above them)
    const said = [],
      full = UI.taken();
    for (const s of [
      ...g.says,
      ...N.tags(),
      ...SEAT.tags(),
      ...signs(),
      ...AWAY.tags(),
      ...MARKET.tags(),
      ...GREEN.tags(),
      ...PATCH.tags(),
    ]) {
      if (s.box) continue;

      const b = s.b,
        y =
          (b.deck ? b.deck[13] : b.y + b.up) +
          (b.size || 0) *
            (s.tag
              ? -0.12
              : b.K && !b.K.legs
                ? 1.04
                : b.act === "sit"
                  ? 0.68
                  : b.act === "bench" || b.act === "table"
                    ? 0.84
                    : b.act === "sleep"
                      ? 0.4
                      : 1.04),
        d = V.sub([b.deck ? b.deck[12] : b.x, y, b.deck ? b.deck[14] : b.z], E.eye),
        z = V.dot(d, f),
        x = (0.5 + V.dot(d, r) / ((z * t * w) / h) / 2) * w,
        q = (0.5 - V.dot(d, u) / (z * t) / 2) * h,
        // (an island's name stands back where the page says which one this is)
        on = z > 3 && z < (s.far || 190) && x > -40 && x < w + 40 && q > 20 && q < h && !(s.i && x < 210 && q < 125);
      s.el.style.visibility = on ? "" : "hidden";
      if (on) {
        // (measured when what it says is new: to measure it is to have the whole page laid out)
        const said1 = s.el.textContent + w,
          M = MEASURED.get(s.el),
          size = M && M[0] === said1 && M[1] ? M : [said1, s.el.offsetWidth, s.el.offsetHeight];
        if (size !== M) MEASURED.set(s.el, size);
        const e = size[1] / 2,
          tall = size[2],
          cx = Math.round(Math.max(e + 8, Math.min(w - e - 8, x)));
        let cy = Math.round(s.tag ? q + tall : Math.max(tall + 58, q - 10));
        if (!s.tag && !s.i) {
          for (let n = 0; n < 4; n++) {
            const o = said.find(
              o => Math.abs(o[0] - cx) < o[2] + e + 4 && cy > o[1] - o[3] - 2 && cy - tall < o[1] + 2,
            );
            if (!o || o[1] - o[3] - 4 < tall + 4) break;
            cy = o[1] - o[3] - 4;
          }
          said.push([cx, cy, e, tall]);
        }
        // (a sign's name or a price doesn't lie on a button: there it isn't shown)
        if (
          s.i !== undefined &&
          full.some(o => cx + e > o.left && cx - e < o.right && cy > o.top && cy - tall < o.bottom)
        )
          s.el.style.visibility = "hidden";
        s.el.style.transform = "translate(-50%,-100%) translate(" + cx + "px," + cy + "px)";
      }
    }
  };
  // ---- whoever may turn up on this island is made ready before he does, one at a time, and only while nobody would notice: a body takes a moment to make, and that would be a hitch in the middle of a step
  let aheadT = 1,
    readied = "";
  const queue = [];
  const ahead = (dt, moved) => {
    if (g.isle && readied !== g.isle.id) {
      readied = g.isle.id;
      queue.length = 0;
      const B = BUGDATA.bugs;
      queue.push(
        ...Object.keys(B).filter(k => B[k].where.includes(readied)),
        ...W.guests.filter(q => (q.at || []).includes(readied)).map(q => q.id),
      );
    }
    aheadT = moved && !UI.titled ? 0.6 : aheadT - dt;
    if (aheadT > 0 || !queue.length || BUGS.on || g.line) return;
    aheadT = 0.35;
    const k = queue.shift();
    if (HD_MONS[k]) A.R.ready(k);
  };
  // ---- a moment
  let saveT = 20,
    btnT = 0,
    hourT = 0;
  // Behind the title: I am seen from the front, from wherever the view is best: nobody and nothing between, and something to look at behind me. The picture turns there by itself, slowly, and never stands quite still
  let best = null,
    looked = 0;
  const portray = dt => {
    const m = A.st.me;
    if (g.aboard || INDOORS.inside || WYRM.up || SWIM.on || m.act) return;
    if ((looked -= dt) < 0) {
      looked = 2.5;
      const own = Math.hypot(I.L[0].x - m.x, I.L[0].z - m.z) < I.L[0].r;
      let top = -1e9;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU,
          s = Math.sin(a),
          c = Math.cos(a);
        let v = best === null ? 0 : -1.2 * Math.abs(A.turn(a - best));
        const by = (x, z, r, w) => {
          const u = (x - m.x) * s + (z - m.z) * c,
            q = Math.abs((x - m.x) * c - (z - m.z) * s);
          // before me on the way to the lens it costs; behind me and a little to one side it is welcome
          if (u > 2 && u < 62 && q < r + 3 + u * 0.12) v -= w;
          else if (u < -12 && u > -110 && q > 6 && q < 14 + -u * 0.35) v += w * 0.22;
        };
        for (const b of st4()) by(b.x, b.z, 4, 3.4);
        for (const p of A.st.props) if (p.r > 1.6) by(p.x, p.z, Math.min(20, p.r), p.house ? 5 : 1.6);
        for (const [x, z] of I.trees) if (Math.hypot(x - m.x, z - m.z) < 130) by(x, z, 9, 3);
        // the sea behind, and not only grass
        if (I.h(m.x - s * 130, m.z - c * 130) < SEA) v += 1.4;
        if (own && u0(m, s, c)) v += 0.8;
        if (v > top) {
          top = v;
          best = best === null || top > -1e8 ? a : best;
        }
      }
    }
    if (best === null) return;
    const to = best + Math.sin(T * 0.16) * 0.12,
      first = T < 1.5;
    A.st.yaw += A.turn(to - A.st.yaw) * (first ? 1 : Math.min(1, dt * 0.55));
    A.st.pitch += (0.2 - A.st.pitch) * (first ? 1 : Math.min(1, dt));
    m.want = best;
    if (first) m.yaw = best;
    else m.yaw += A.turn(m.want - m.yaw) * Math.min(1, dt * 2);
  };
  const st4 = () => A.st.herd.filter(b => !b.deck && dist(b, A.st.me) < 90),
    // (the fire is behind me, a little to the side)
    u0 = (m, s, c) => -m.x * s - m.z * c < -10;
  const tick = (dt, moved) => {
    T += dt;
    KNOBS.tick(dt);
    const st = A.st,
      m = st.me;
    if (moved || BUGS.on || CARDTABLE.on || JAM.on || CHESS.on || REGATTA.on || BOARD.on) quiet = 0;
    else quiet += dt;
    if (T - A.touch() < 0.1 || ARRIVAL.on || BOT.acting) quiet = 0;
    const away = quiet > 50 && !$("book").open;
    document.body.classList.toggle("idle", away);
    TOUR.tick(dt, quiet, away && !WYRM.up && !SWIM.on && !AWAY.on && !INDOORS.inside && !g.line);
    if (away && !g.aboard && !TOUR.on) st.yaw += dt * 0.018;
    if (UI.titled) portray(dt);
    BOT.tick(dt);
    REEL.tick(dt); // (before the places away: it goes when one goes there)
    if (AWAY.on) {
      JAM.hush();
      return under(dt, moved);
    }
    ARRIVAL.tick(dt);
    HOURS.tick(dt, aim());
    TREK.tick();
    stir(dt);
    RIPPLES.tick(dt, A.st.me.x, A.st.me.z);
    WAKE.tick(dt, A.st.me.x, A.st.me.z);
    STRIDE.tick(dt);
    LURK.tick(dt);
    if ((hourT -= dt) < 0) {
      hourT = 1;
      const t = TOD();
      if (t !== g.tod) {
        g.tod = t;
        // (what one sees goes over by itself: hours.js)
        st.tod = t;
      }
      where();
    }
    if (g.waved && (g.waved -= dt) <= 0) {
      g.waved = 0;
      if (m.act === "wave") rest(m);
    }
    if (g.line) line(g.line, dt);
    if (!g.aboard) {
      const i = !ARRIVAL.on && I.at(m.x, m.z, 1.7);
      if (i && !SURF.on) g.isle = i; // (a wave comes by the others, and lands nobody there)
    }
    N.tick(dt);
    EVENING.tick(dt);
    PANEL.tick();
    EIDOLONS.tick();
    SEAT.tick(dt);
    CARDS.tick(dt);
    CARDTABLE.tick(dt);
    REGATTA.tick(dt);
    BOARD.tick(dt);
    RINGS.tick(dt);
    SEEK.tick(dt);
    TOYS.tick(dt);
    UI.tick(dt);
    ahead(dt, moved);

    PHOTO.tick(dt);

    CARRY.tick(dt, moved);
    // (before the hands: they go where the instrument has them in this same picture)
    JAM.tick(dt, moved);
    GRIP.tick(dt, moved);
    PHOTO.gaze();
    MOMENTS.tick(dt, moved);

    ROOMS.tick(dt);
    WYRM.tick(dt);
    SWIM.tick(dt);
    ABYSS.tick(dt);
    if (SWIM.on && g.crew.length) crewed(dt);
    INDOORS.tick(dt);
    WINTER.tick(dt);
    BUGS.tick(dt);
    if (!N.visiting()) roam(dt);
    if (!N.visiting())
      for (const b of st.herd.slice()) {
        if (b.guest) guest(b, dt);
        else {
          if (
            !b.held &&
            !roams(b) &&
            b.isle !== homeOf(b) &&
            b.isle !== g.isle &&
            Math.hypot(b.isle.x - m.x, b.isle.z - m.z) > 170
          ) {
            b.isle = homeOf(b);
            b.path = b.then = null;
            b.job = null;
            b.act = "";
            b.actK = 0;
            [b.x, b.z] = some(b, b.isle, 0.5);
            b.live = {};
            A.settleIn(b);
          }
          friend(b, dt);
        }
      }
    if (!N.visiting() && (g.next -= dt) < 0) {
      g.next = rnd(16, 34) / g.quick;
      for (const i of I.L)
        if (
          !i.old &&
          (Math.hypot(i.x - m.x, i.z - m.z) < i.r + 130 || N.near(i.x, i.z, i.r + 130)) &&
          g.guests.filter(b => b.isle === i).length < 2
        ) {
          const L = W.guests.filter(q => may(q, i, g.tod) && !g.guests.some(b => b.guest === q));
          if (L.length && Math.random() < 0.55) {
            const N = L.filter(q => !S.met[q.id]);
            come(one(N.length && Math.random() < 0.6 ? N : L), i);
            break;
          }
        }
    }
    for (const L of [rings]) for (let k = L.length - 1; k >= 0; k--) if ((L[k][2] += dt) > 0.9) L.splice(k, 1);

    CLOUDS.tick(dt, st.me);
    WEATHER.tick(dt);
    WILD.tick(dt);
    DRIFT.tick(dt);
    TRAFFIC.tick(dt);
    SAILRACE.tick(dt);
    SHELLS.tick(dt);
    // (going aboard, taking a picture and looking about each change how far off the camera is, and undo it again: whatever they make of it between them, it isn't left inside somebody's head)
    if (!PHOTO.on && A.st.zoom < 0.34) A.st.zoom = 1;
    MORE.tick(dt, moved);
    MARKET.tick(dt);
    COUNTER.tick(dt);
    BOATS.tick(dt);
    SWELL.tick(dt, WEATHER.cloud + CLOUDS.near * 0.7);
    LOST.tick(dt);
    GREEN.tick(dt, moved);
    PATCH.tick(dt, moved);
    LOCALS.tick(dt);
    CHESS.tick(dt);
    USES.tick(dt);
    TAG.tick(dt);
    ARCHERY.tick(dt);
    SURF.tick(dt);
    STONES.tick(dt);
    SLED.tick(dt);
    STUDIO.tick(dt);
    STORM.tick(dt);
    FERRY.tick(dt);
    for (const h of g.hearts) h.t += dt;
    g.hearts = g.hearts.filter(h => h.t < 2.4);
    always(dt);
  };
  // down there the isles stand still: only what goes wherever one is
  const under = (dt, moved) => {
    STORM.tick(dt);
    if (g.waved && (g.waved -= dt) <= 0) {
      g.waved = 0;
      if (A.st.me.act === "wave" || A.st.me.act === "cheer") rest(A.st.me);
    }
    N.tick(dt);
    SEAT.tick(dt);
    // (friends may sit at my card table while I am in here)
    if (!N.visiting() && N.people.size) {
      const h = A.st.herd;
      A.st.herd = AWAY.kept.herd;
      try {
        CARDS.tick(dt);
      } finally {
        A.st.herd = h;
      }
    }
    UI.tick(dt);
    PHOTO.tick(dt);
    MOMENTS.tick(dt, moved);
    ahead(dt, moved);
    AWAY.tick(dt, moved);
    if ((hourT -= dt) < 0) {
      hourT = 1;
      where();
    }
    BUGS.tick(dt);
    always(dt);
  };
  // the words over their heads, the buttons, the sound, and the saving
  const always = dt => {
    FRIENDS.tick();
    NEARBY.tick(dt);
    TRADE.tick(dt);
    CHART.tick(dt);
    FLEET.tick();
    CONSTELLATION.tick();
    COURIER.tick();
    SOUND.tick(dt);
    g.says = g.says.filter(s => (s.t -= dt) > 0 || (s.el.remove(), false));
    if (toastT > 0 && (toastT -= dt) <= 0) $("toast").hidden = true;
    if ((btnT -= dt) < 0) {
      btnT = 0.15;
      buttons();
    }
    FOLDS.tick(!$("book").open && !elsewhere() && !g.says.some(s => s.box && s.t > 0), over1);
    if ((saveT -= dt) < 0) {
      saveT = 20;
      keep();
    }
  };
  let eyeOf = "";
  const EYES = [
    ["studio", () => STUDIO.eye()],
    ["decor", () => DECORATOR.eye()],
    ["counter", () => COUNTER.eye()],
    ["refit", () => BOATS.eye()],
    ["old", () => LOST.eye()],
    ["arrival", () => ARRIVAL.eye()],
    ["cards", () => CARDTABLE.eye()],
    ["chess", () => CHESS.eye()],
    ["use", () => USES.eye()],
    ["bow", () => ARCHERY.eye()],
    ["surf", () => SURF.eye()],
    ["stones", () => STONES.eye()],
    ["sled", () => SLED.eye()],
    ["circle", () => GREEN.eye()],
    ["ferry", () => FERRY.eye()],
    ["storm", () => STORM.eye()],
    ["regatta", () => REGATTA.eye()],
    ["board", () => BOARD.eye()],
    ["photo", () => PHOTO.eye()],
    ["jam", () => JAM.eye()],
    ["swim", () => SWIM.eye()],
    ["away", () => AWAY.on && AWAY.eye()],
    // (pictures of a few dozen dots are not to be looked at closely)
    ["moment", () => (AWAY.id === "city" ? null : MOMENTS.eye())],
  ];
  const drive = (dx, dz, run, dt) => {
    const on = Math.hypot(dx, dz) > 0.12,
      m = A.st.me;
    // (through a door to somewhere else: whatever was being played is over, and he stays where he has come to)
    if (AWAY.on) for (const q of [SURF, SLED, STONES, ARCHERY]) if (q.on) q.stop(true);
    if (STUDIO.drive()) return true;
    if (COUNTER.drive(dx, dz, dt)) return true;
    if (BOATS.drive(dx)) return true;
    if (LOST.showing) return true;
    if (SURF.drive(dx, dz, dt)) return true;
    if (STONES.drive(dx, dz, dt)) return true;
    if (SLED.drive(dx, dz, dt)) return true;
    if (BUGS.on || CARDTABLE.on || CHESS.on || REGATTA.on || BOARD.on || (SEEK.on && SEEK.state.t < 0)) return true;
    if (USES.on && USES.drive(dx, dz, dt)) return true;
    if (TAG.drive(dt)) return true;
    if (ARCHERY.drive(dx, dz, dt)) return true;
    // (with the camera in one's hands one walks about with it)
    if (PHOTO.on && !PHOTO.walks) {
      if (Math.hypot(dx, dz) > 0.12) PHOTO.pan(dx, dz, dt);
      return true;
    }
    if (AWAY.on) {
      if (AWAY.shows) return true;
      if (AWAY.here?.drive?.(dx, dz, run, dt)) return true;
      if (!on && m.look !== undefined) {
        idle(m, dt);
        return true;
      }
      m.look = undefined;
      return false;
    }
    if (FERRY.drive(dt)) return true;
    if (WYRM.drive(dx, dz, run, dt)) return true;
    if (g.riding !== null) {
      ride(dx, dz, run, dt);
      return true;
    }
    if (g.aboard) {
      if (on && g.line) stow();
      // (nobody at the wheel: she drifts to a stop)
      const about = !!DECK.at;
      sail(about ? 0 : dx, about ? 0 : dz, run, dt);
      drift(dt, about && DECK.drive(dx, dz, run, dt));
      return true;
    }
    if (SWIM.on) return SWIM.drive(dx, dz, run, dt);
    if (g.line) {
      if (on) {
        stow();
        return false;
      }
      idle(m, dt);
      return true;
    }
    if (!on && m.look !== undefined) {
      idle(m, dt);
      return true;
    }
    m.look = undefined;
    return SWIM.drive(dx, dz, run, dt);
  };
  const where = () => {
    if (SURF.on) return;
    if (AWAY.on) {
      const e = $("where"),
        q = AWAY.sub();
      if (e.dataset.t === q) return;
      e.dataset.t = q;
      e.replaceChildren(AWAY.name, el("small", "", q));
      UI.land(AWAY.name, q);
      LOG.write("place", AWAY.name + (q ? ", " + q : ""));
      return;
    }
    const e = $("where"),
      i = g.aboard ? I.at(ship().x, ship().z, 1.75) : WYRM.up || SWIM.on ? I.at(A.st.me.x, A.st.me.z, 1.5) : g.isle,
      t = i ? i.name : WYRM.up ? "Above the sea" : SWIM.under ? "Under the sea" : "Open sea";
    if (e.dataset.t === t + g.tod) return;
    e.dataset.t = t + g.tod;
    if (t !== e.firstChild?.data) LOG.write("place", t);
    e.replaceChildren(t);
    const s = document.createElement("small");
    s.textContent = cap(HOUR[g.tod] || "");
    e.append(s);
    if (i && !ARRIVAL.on && !FERRY.on) UI.land(i.name, cap(HOUR[g.tod] || ""));
  };
  // ---- the book
  const el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k.filter(v => v !== null && v !== undefined));
      return e;
    },
    pic = u => {
      const i = new Image();
      i.src = u;
      i.alt = "";
      return i;
    },
    day = t => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  // The first picture of anybody takes a while (their mesh is made for it), and there are many: so the page comes first, and then one picture at a time, with room between for whoever is clicking
  const due = [],
    nextFace = () => {
      if (!A) return; // (the page is on its way out)
      const [im, n, px] = due.shift();
      if (due.length) setTimeout(nextFace);
      if (im.isConnected) im.src = icon(n, px);
    },
    inTurn = (n, px = 64) => {
      if (ICON.has(n + px)) return pic(icon(n, px));
      const im = pic("");
      if (due.push([im, n, px]) === 1) setTimeout(nextFace);
      return im;
    };
  // how many there are of all there could be, and a bar that says the same
  const found = (n, of, word) => {
    const u = el("u", ""),
      i = el("i", "", u);
    u.style.width = (n / of) * 100 + "%";
    i.setAttribute("aria-hidden", "true");
    if (!n) u.hidden = true;
    return el("div", "found", n + " of " + of + " " + word, i);
  };
  const TABS = {
      map: "Map",
      errands: "To do",
      fish: "Fish",
      guests: "Visitors",
      friends: "Friends",
      album: "Album",
      guide: "Guide",
      log: "Diary",
    },
    BAGS = BAG.TABS,
    MAKE = { things: "Things", folk: "Characters", lands: "Islands" },
    MEET = { together: "Friends", agents: "Agents" },
    isl = L => (L ? L.map(a => (a === "sea" ? "open sea" : I.L.find(i => i.id === a).name)).join(", ") : "Anywhere");
  // ---- the first evening: what you are called, and who you are. S.setup is 0 until that is settled; a save from before there was this has none, and is not asked. However the page is closed, what is picked on it holds
  let picked = null;
  const settling = () => S.setup === 0,
    settled = () => {
      if (!settling()) return;
      if (SLOTS.same() && SLOTS.begun()) {
        // (begun in another tab since this one asked: over to that, and not over it)
        leaving = true;
        location.reload();
        return;
      }
      S.setup = 1;
      NOTICES.begun(S); // (to somebody new all of it is)
      if (picked) {
        N.callMe(picked.name.value);
        be(picked.me);
      }
      picked = null;
      keep();
      // whoever meets one here: the Duke, who is always about, or else the first there is
      const L = A.st.herd.filter(b => !b.guest && b.isle === HOME),
        who = L.find(b => b.name === "duke") || L[0],
        m = A.st.me;
      EVENING.begin(who ? who.name : "");
      keep();
      // (whoever has an invitation is waited for, and isn't flown about)
      if (N.due || !ARRIVAL.go(() => welcome(who))) welcome(who);
    },
    // ashore, and somebody comes to say hello
    welcome = who => {
      const m = A.st.me;
      if (who) {
        calm(who);
        who.act = "";
        who.actK = 0;
        who.x = m.x + Math.sin(m.yaw + 0.5) * 11;
        who.z = m.z + Math.cos(m.yaw + 0.5) * 11;
        A.settleIn(who);
        face(who, m);
        who.hold = 8;
        A.strike(who, "wave");
      }
      keep();
      if (N.due) show("together");
      else if (who)
        say(
          who,
          "Welcome to Hearth Isle" +
            (N.called ? ", " + N.called : "") +
            "! Stay the evening, and I'll show you how we live.",
        );
    };
  // over to others of my isles: these are kept, and the page opens again on those
  const openSlot = id => {
    if (leaving) return;
    if (SLOTS.same()) keep();
    try {
      SLOTS.choose(id);
    } catch (e) {
      return;
    }
    leaving = true;
    location.reload();
  };
  // new isles beside these, begun afresh or out of a file, and over to them. It says why, if it can't
  const moreIsles = async (q, later = 0) => {
    let id = null;
    try {
      // (the album goes to its drawer, where there is one. Till it is there the pictures stay with the rest)
      id = SLOTS.add(q ? JSON.stringify({ ...q, album: [] }) : SLOTS.NEW);
      if (!id) return "That is as many as fit in this browser. Save one to a file, then delete it here.";
      await LOG.drop(id); // (of whoever had the number before)
      if (!(await ALBUM.give(id, q ? q.album : null)) && q)
        localStorage.setItem(SLOTS.at(SLOTS.KEY, id), JSON.stringify(q));
    } catch (e) {
      if (id) SLOTS.drop(id);
      return "There is no room for more in this browser. Save one to a file, then delete it here.";
    }
    if (later) setTimeout(() => openSlot(id), later);
    else openSlot(id);
    return "";
  };
  const ago = t => {
    const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
    return d < 1
      ? "today"
      : d < 2
        ? "yesterday"
        : "on " + new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  };
  const myName = () => {
    const i = el("input", "");
    i.maxLength = 16;
    i.value = N.called;
    i.autocomplete = "nickname";
    i.spellcheck = false;
    i.placeholder = cap(name(S.me));
    return i;
  };
  // everybody there is to be, with a picture: on the first page and in Settings
  const everybody = (label, me, f) =>
    el(
      "fieldset",
      "who",
      el("legend", "ask", label),
      ...Object.keys(W.names)
        .filter(k => !W.npc.includes(k))
        .map(k => {
          const i = el("input", "");
          i.type = "radio";
          i.name = "who";
          i.value = k;
          i.checked = k === me;
          i.onchange = () => f(k);
          return el("label", "it", i, inTurn(k, 128), el("b", "", cap(name(k))), el("span", "", cap(W.quirk[k])));
        }),
    );
  // where everything is: the isles as they lie, my boats, the dragon, and me. For whoever is raising an island: which are there, which is the new one, and what to do when the sea is touched
  // isles: those to be drawn; mine: the one that is being placed; touch: what a tap does, with where it was; free: the numbers on the chart that can be had, which are written on the water; spot: where each of those lies
  const chart = (
    isles = I.L.filter(i => !i.old || MORE.mine().been[i.id]),
    mine,
    touch,
    free = [],
    spot = CHART.at,
  ) => {
    const NS = "http://www.w3.org/2000/svg",
      n = (t, a, ...c) => {
        const e = document.createElementNS(NS, t);
        for (const k in a) e.setAttribute(k, a[k]);
        e.append(...c);
        return e;
      },
      hex = c => "#" + c.toString(16).padStart(6, "0"),
      // (how far out there is land, that way)
      lies = (i, a) => {
        let u = i.r * 1.45;
        while (u > 40 && I.h(i.x + Math.cos(a) * u, i.z + Math.sin(a) * u) < SEA + 0.5) u -= 6;
        return u;
      },
      shape = (i, k) => {
        let d = "";
        const n = i.cut ? 96 : 48;
        for (let q = 0; q < n; q++) {
          const a = (q / n) * TAU,
            r = i.cut
              ? lies(i, a) * (1 + (k - 1) * 0.6)
              : (i.r * k) / I.out(i, i.x + Math.cos(a) * i.r, i.z + Math.sin(a) * i.r);
          d += (q ? "L" : "M") + (i.x + Math.cos(a) * r).toFixed(1) + " " + (i.z + Math.sin(a) * r).toFixed(1);
        }
        return d + "Z";
      },
      // (with every island in it, and when one is being placed as far as the ring where the next one goes)
      wide = Math.max(
        CHART.reach(free[0] || 1),
        ...isles.map(i => Math.max(Math.abs(i.x), Math.abs(i.z)) + Math.max(140, i.r * 1.3)),
        ...free.slice(0, 1).map(k => Math.hypot(spot(k).x, spot(k).z) + 100),
      ),
      // (room for the names above and below, which are as large as the whole is wide)
      room = Math.max(1, Math.max(...["x", "z"].map(k => Math.max(...isles.map(i => i[k] + i.r)) - Math.min(...isles.map(i => i[k] - i.r)))) / 2000) * 100, // prettier-ignore
      far = (k, d) =>
        touch ? d * wide : d * Math.max(300, ...isles.map(i => d * i[k] + i.r + (k === "z" ? room + 40 : 150))),
      [x0, z0, x1, z1] = [far("x", -1), far("z", -1), far("x", 1), far("z", 1)],
      v = n("svg", {
        viewBox: [x0, z0, x1 - x0, z1 - z0].map(Math.round).join(" "),
        class: "chart",
        role: "img",
        "aria-label": "A map of the isles",
      }),
      // (what is written keeps its size however much sea there is)
      big = Math.max(1, Math.max(x1 - x0, z1 - z0) / 2000);
    v.style.setProperty("--big", big.toFixed(2));
    if (touch) {
      v.classList.add("touch");
      v.onclick = e => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(v.getScreenCTM().inverse());
        touch({ x: p.x, z: p.y });
      };
    }
    for (const k of free) {
      const { x, z } = spot(k);
      if (Math.max(Math.abs(x), Math.abs(z)) < wide && !isles.some(i => dist(i, { x, z }) < i.r + 60))
        v.append(
          n("circle", { cx: x, cy: z, r: 78, class: "spot" }),
          n("text", { x, y: z + 22 * big, class: "spot" }, String(k)),
        );
    }
    for (const i of isles)
      v.append(
        n("path", { d: shape(i, 1.16), fill: "#8fe0e4" }),
        n("path", {
          d:
            "M" +
            (i.x + i.dx * (i.quay || i.r * 0.84)) +
            " " +
            (i.z + i.dz * (i.quay || i.r * 0.84)) +
            "L" +
            (i.x + i.dx * i.end) +
            " " +
            (i.z + i.dz * i.end),
          stroke: "#8a6242",
          "stroke-width": 11,
        }),
        n("path", Object.assign({ d: shape(i, 1), fill: hex(i.sand) }, i.id === mine ? { class: "mine" } : null)),
        n("path", { d: shape(i, 0.76), fill: hex(i.land) }),
        ...(i.map
          ? i.map.sketch.map(([fill, d]) => n("path", { d, fill, transform: `translate(${i.x} ${i.z})` }))
          : []),
        // (small ones lie side by side on their numbers: every other name goes above)
        n(
          "text",
          {
            x: i.x,
            y: (i.made && i.made.n ? i.made.n % 2 : i.dz > 0.3) ? i.z - i.r - 26 : i.z + i.r + 66 * big,
            class: "isle",
          },
          i.name,
        ),
      );
    const mark = (o, d, c, t, k = 3.6) =>
      v.append(
        n(
          "g",
          { transform: "translate(" + o.x.toFixed(0) + " " + o.z.toFixed(0) + ") scale(" + (k * big).toFixed(2) + ")" },
          n("path", { d, fill: c, stroke: "#fff7e8", "stroke-width": 3, "stroke-linejoin": "round" }),
          n("title", {}, t),
        ),
      );
    const SAIL = {
      rowboat: "M-9 3Q0 11 9 3Z",
      sloop: "M-13 5Q0 15 13 5ZM0 3V-17L11 1Z",
      skiff: "M-10 4Q0 12 10 4ZM0 3V-13L8 1Z",
      brigantine: "M-17 5Q0 17 17 5ZM-5 3V-18L-14 1ZM2 3V-22L14 1Z",
      galleon: "M-21 5Q0 19 21 5ZM-10 3V-17L-19 1ZM-1 3V-25L-11 1ZM4 3V-20L17 1Z",
    };
    // (the storm, where it is just now: not on the map somebody raises an island by)
    if (!touch && S.weather !== 0)
      mark(
        CLOUDS.at,
        "M-20 4A9 9 0 0 1-15-12A13 13 0 0 1 9-16A10 10 0 0 1 20 4ZM-3 7L-9 18H-3L-6 27L7 14H1L5 7Z",
        "#46526a",
        "The storm",
      );
    if (!touch)
      mark(
        { x: HOME.x + BOATS.WHO[0], z: HOME.z + BOATS.WHO[1] },
        "M-8-9A9 9 0 0 1 8-9L6-6A5 5 0 0 0 2-9V9A12 12 0 0 0 10 3L14 8A17 17 0 0 1-14 8L-10 3A12 12 0 0 0-2 9V-9A5 5 0 0 0-6-6Z",
        "#8a4a2c",
        "The boatyard",
      );
    // (those that lie together are drawn side by side)
    const lie = [{ x: HOME.x + BOATS.WHO[0], z: HOME.z + BOATS.WHO[1] }];
    if (!N.visiting())
      for (const o of [boat, ...fleet]) {
        const q = { x: o.x, z: o.z };
        for (let k = 0; k < 6 && lie.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 118 * big); k++) q.x += 122 * big;
        lie.push(q);
        mark(q, SAIL[o.kind], "#5a3ea0", cap(BOATS.called(o.kind)));
      }
    if (S.firsts.dragon && !WYRM.up)
      mark(WYRM.b, "M-15 -4Q-7 -13 0 -3Q7 -13 15 -4Q7 -3 0 9Q-7 -3 -15 -4Z", "#7c3cc4", "The dragon");
    if (!mine && !touch)
      for (const q of SWIM.left())
        mark(
          q,
          "M-12 -7L-7 -12L0 -5L7 -12L12 -7L5 0L12 7L7 12L0 5L-7 12L-12 7L-5 0Z",
          "#e8a21c",
          "A chest on the sea floor",
          2.5,
        );
    const m = A.st.me;
    v.append(
      n("circle", { cx: m.x, cy: m.z, r: 34 * big, fill: "none", stroke: "#e8503c", "stroke-width": 8, class: "ping" }),
      n("circle", { cx: m.x, cy: m.z, r: 16 * big, fill: "#e8503c", stroke: "#fff7e8", "stroke-width": 6 }),
    );
    return v;
  };
  const PAGE = {
    friend: (p, what) => FRIENDS.page(p, what && what.id, what && what.note),
    trade: p => TRADE.page(p),
    map: p => {
      const where = o => {
        const i = I.at(o.x, o.z, 2.1);
        return i ? "at " + i.name : "out at sea";
      };
      p.append(chart());
      const L = [];
      if (!N.visiting()) {
        const by = new Map();
        for (const o of [boat, ...fleet]) {
          const k = g.aboard && o === boat ? "under you" : where(o);
          by.set(k, [...(by.get(k) || []), BOATS.called(o.kind)]);
        }
        for (const [k, q] of by)
          L.push(
            cap(q.length > 1 ? q.slice(0, -1).join(", ") + " and " + q[q.length - 1] : q[0]) +
              (q.length > 1 ? " are " : " is ") +
              k +
              ".",
          );
      }
      if (S.firsts.dragon && !WYRM.up) L.push("The dragon is " + where(WYRM.b) + ".");
      const left = SHELLS.left().length;
      L.push(
        left
          ? left + (left === 1 ? " shell lies" : " shells lie") + " on the beaches."
          : "No shells left on the beaches till the next tide.",
      );
      const deep = SWIM.left().length;
      L.push(
        deep
          ? (deep === 1 ? "The cross marks a chest" : "The " + deep + " crosses mark chests") + " on the sea floor."
          : "No chests left on the sea floor till the next tide.",
      );
      if (S.weather !== 0) L.push("The storm is where the cloud is, and goes round.");
      p.append(el("p", "dim", "You are the red dot. " + L.join(" ")));
      ferry(p);
    },
    errands: p => {
      p.append(el("h3", "", "Somebody would like"));
      MARKET.page(p);
      p.append(el("h3", "", "Games"));
      GAMES.page(p);
      const f = el("button", "", "Figures from Greenhorn Isle");
      f.onclick = () => show("figures");
      p.append(f);
    },
    first: p => {
      const n = myName(),
        l = el("label", "ask", "What should your friends call you?"),
        go = el("button", "go", "Start");
      n.id = "firstname";
      l.htmlFor = n.id;
      picked = { name: n, me: S.me };
      n.onkeydown = e => {
        if (e.key === "Enter") go.click();
      };
      go.onclick = () => {
        $("book").close();
        settled();
      }; // (the dialog says that it closed a moment later: too late for whoever leaves at once)

      const L = everybody("Who will you be?", S.me, k => {
        picked.me = k;
        n.placeholder = cap(name(k));
      });
      p.append(
        l,
        n,
        L,
        el(
          "div",
          "row last",
          go,
          el("p", "dim", "You'll meet the others about the isles. Both can be changed in Settings."),
        ),
      );
      // (whoever began new ones by mistake, or thought better of it: nothing is in these yet)
      const was = SLOTS.before();
      if (was) {
        const back = el("button", "back", "Back to my other isles");
        back.onclick = () => {
          picked = null;
          // (those that friends have a link to stay, and those that were begun in another tab)
          if (SLOTS.empty()) SLOTS.drop(SLOTS.on);
          if (N.asked) history.replaceState(null, "", "#visit=" + N.asked); // (who came on an invitation goes on it all the same)
          openSlot(was.id);
        };
        p.append(back);
      }
    },
    fish: p => {
      const n = W.fish.filter(f => S.fish[f.id]).length;
      p.append(
        found(n, W.fish.length, "found"),
        el(
          "div",
          "grid",
          ...W.fish.map(f => {
            const r = S.fish[f.id];
            return el(
              "div",
              "it" + (r ? "" : " no"),
              inTurn(f.id),
              el("b", "", r ? f.name : "Not yet"),
              r ? f.say : null,
              r
                ? el(
                    "div",
                    "",
                    el(
                      "span",
                      "",
                      r.n +
                        " caught, longest " +
                        r.best +
                        " cm" +
                        (r.by && r.by !== S.me ? " (" + name(r.by) + ")" : ""),
                    ),
                  )
                : el(
                    "span",
                    "",
                    isl(f.at) + (f.on ? ". " + cap(f.on.map(o => HOUR[o]).join(" or ")) + "." : ". Any time."),
                  ),
            );
          }),
        ),
        el("h3", "", "From the sea floor"),
        el("p", "dim", "Swim out to where gold comes up from the deep, and dive for the chest."),
        found(SWIM.list.filter(q => SWIM.have[q.id]).length, SWIM.list.length, "found"),
        el(
          "div",
          "grid",
          ...SWIM.list.map(q => {
            const k = SWIM.have[q.id];
            return el(
              "div",
              "it" + (k ? "" : " no"),
              pic(SWIM.icon(q)),
              el("b", "", k ? q.name : "Not yet"),
              k ? q.say : null,
              k > 1 ? el("div", "", el("span", "", k + " of them")) : null,
            );
          }),
        ),
      );
    },
    guests: p => {
      const n = W.guests.filter(q => S.met[q.id]).length;
      p.append(
        found(n, W.guests.length, "met"),
        el("p", "dim", "The more you put out on an island, the more come."),
        el(
          "div",
          "grid",
          ...W.guests.map(q => {
            const r = S.met[q.id];
            return el(
              "div",
              "it" + (r ? "" : " no"),
              inTurn(q.id),
              el("b", "", r ? q.name : "Not yet"),
              el(
                "span",
                "",
                r
                  ? r.n +
                      (r.n === 1 ? " visit" : " visits") +
                      " since " +
                      day(r.first) +
                      (r.gift ? ". Left you: " + r.gift.toLowerCase() : "")
                  : (q.winter ? "Any island, in winter" : isl(q.at)) +
                      (q.lives
                        ? ". She lives there."
                        : q.need
                          ? ". Likes to see " + q.need + " thing" + (q.need > 1 ? "s" : "") + " out."
                          : "."),
              ),
            );
          }),
        ),
      );
    },
    friends: p => {
      const L = [],
        all = Object.keys(W.names),
        row = k => {
          const h = hearts(k),
            e = el("span", "hearts", "♥".repeat(h) + "♡".repeat(5 - h));
          e.role = "img";
          e.setAttribute("aria-label", h + " of 5 hearts");
          return e;
        },
        by = (a, b) => (S.bonds[b[0]] || 0) - (S.bonds[a[0]] || 0);
      for (const a of all) for (const b of all.slice(all.indexOf(a) + 1)) L.push([pairOf(a, b), a, b]);
      const mine = L.filter(q => q.includes(S.me)).sort(by),
        rest = L.filter(q => !q.includes(S.me)).sort(by),
        near = rest.filter(q => hearts(q[0])),
        far = rest.length - near.length;
      p.append(
        el("p", "dim", "It grows when you talk, and most of all on a trip in the boat."),
        el(
          "div",
          "grid close",
          ...mine.map(([k, a, b]) => {
            const o = a === S.me ? b : a;
            return el("div", "it", inTurn(o), el("b", "", cap(name(o))), row(k));
          }),
        ),
        el("div", "row", el("span", "dim", "An agent, such as Claude, can think for whoever is yours."), toAgents()),
      );
      LOCALS.page(p);
      p.append(
        el("h3", "", "Among themselves"),
        ...near.map(([k, a, b]) => el("div", "pair", cap(name(a)) + " and " + name(b), row(k))),
      );
      if (far)
        p.append(
          el(
            "p",
            "dim",
            (near.length ? far + " more pairs are" : "They are all") + " still getting to know each other.",
          ),
        );
    },
    eidolon: (p, id) => EIDOLONS.page(p, id),
    album: p => {
      if (!S.album.length) {
        p.append(
          el("p", "", "No pictures yet. The good moments take their own, and Photo takes one whenever you like."),
        );
        return;
      }
      p.append(
        el(
          "div",
          "shots",
          ...S.album
            .slice()
            .reverse()
            .map(([u, c, t]) => {
              const a = el("a", "", "Save");
              a.href = u;
              a.download = c.replace(/[^\w]+/g, "-").toLowerCase() + ".png";
              const i = pic(u);
              i.alt = c;
              const s = el("button", "", "Share");
              s.setAttribute("aria-label", "Share: " + c);
              s.onclick = () => SHARE.picture(u, c.replace(/[^\w]+/g, "-").toLowerCase());
              return el(
                "figure",
                "",
                i,
                el("figcaption", "", el("span", "", c + ", " + day(t)), a, ...(SHARE.pictures ? [s] : [])),
              );
            }),
        ),
      );
    },
    log: p => {
      p.append(
        S.log.length
          ? el(
              "ul",
              "log",
              ...S.log.map(([t, s]) =>
                el(
                  "li",
                  "",
                  el(
                    "time",
                    "",
                    new Date(t).toLocaleString(undefined, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  ),
                  s,
                ),
              ),
            )
          : el("p", "", "Nothing has happened yet, which is also nice."),
      );
    },
    together: p => N.page(p),
    agents: p => {
      EIDOLONS.hall(p);
      p.append(el("h3", "", "Agents on this page"), ...BOT.part(oneOf));
    },
    team: (p, what) => BAG.page("team", p, what),
    bugs: (p, what) => BAG.page("bugs", p, what),
    items: p => BAG.page("items", p),
    kitchen: p => BAG.page("kitchen", p),
    ferry: p => FERRY.page(p),
    memory: (p, q) => STORM.page(p, q),
    garden: p => BAG.page("garden", p),
    hats: p => BAG.page("hats", p),
    league: p => BAG.page("league", p),
    rooms: p => ROOMS.page(p),
    packs: p => PACKS.page(p),
    share: p => SHARE.page(p),
    music: p => JAM.page(p),
    guide: p => GUIDE.page(p),
    folk: p => MADE.folkPage(p),
    lands: p => MADE.islePage(p),
    decor: (p, what) => DECORATOR.page(p, what),
    things: p => {
      if (!GUESTS.may) {
        p.append(
          el(
            "p",
            "",
            "What is out here is " +
              N.who(0) +
              "'s. Yours is still standing at home. If they trust you, you can put things out here as well.",
          ),
        );
        return;
      }
      const off = adrift(),
        on = off ? 0 : putOn(g.isle);
      p.append(
        el(
          "p",
          "dim",
          WYRM.up
            ? "Land first."
            : off
              ? SWIM.on
                ? "Swim ashore first."
                : "Go ashore first."
              : "Pick one, carry it where you like, and put it down. " + on + " out on " + g.isle.name + ".",
        ),
        el(
          "div",
          "grid",
          ...W.things
            .filter(t => S.have[t.id])
            .map(t => {
              const b = el("button", "it", pic(sight(t.id)), el("b", "", t.name), el("small", "", LURES.says(t.id)));
              b.disabled = off;
              b.onclick = () => {
                $("book").close();
                set(t);
              };
              return b;
            }),
        ),
      );
      const left = W.things.filter(t => !S.have[t.id]).length;
      if (left) p.append(el("p", "dim", left + " more to come: visitors leave them, and letters lead to them."));
    },
    // who lives on that island of mine: anybody of ours can be asked over, and sent home again
    neighbour: (p, id) => {
      const i = I.L.find(i => i.made && i.id === (id || S.home));
      if (N.visiting() || !i) {
        p.append(
          el(
            "p",
            "",
            N.visiting()
              ? "Go home first. These are somebody else's isles."
              : "Raise an island first. It's under Create.",
          ),
        );
        return;
      }
      if (adrift()) return p.append(el("p", "", "Go ashore first."));
      const make = el("button", "", "Make somebody new");
      make.onclick = () => MADE.newFolk(i.id);
      p.append(
        el("p", "dim", "Who should live on " + i.name + "? They still get about, and can go back whenever you say."),
        el(
          "div",
          "grid",
          ...Object.keys(W.names)
            .filter(n => n !== S.me && !W.npc.includes(n) && !MADE.knows(n))
            .map(n => {
              const here = homeOf({ name: n }) === i,
                b = el(
                  "button",
                  "it",
                  inTurn(n, 128),
                  el("b", "", cap(name(n))),
                  el("span", "", here ? "Lives here" : "Ask them over"),
                );
              b.setAttribute("aria-pressed", here);
              b.onclick = () => {
                moveIn(n, here ? null : i);
                if (here) show("neighbour", i.id);
                else $("book").close();
              };
              return b;
            }),
        ),
        el("div", "row", make),
      );
    },
    // what might come, and what has (roadmap.js)
    roadmap: p => {
      const day = d => new Date(d + "T12:00Z").toLocaleDateString(undefined, { day: "numeric", month: "long" }),
        more = (word, t) => (t ? el("p", "", el("b", "", word + " "), t) : null);
      p.append(
        el("p", "dim", "Ideas for the isles. They are no promises, and nobody has settled what comes first."),
        el(
          "div",
          "plans",
          ...ROADMAP.ideas.map(q =>
            el(
              "section",
              "it",
              el("h3", "", q.name),
              el("p", "", q.say),
              more("There already:", q.has),
              more("Leans on:", q.after && q.after.join(", ") + "."),
            ),
          ),
        ),
        el("h3", "", "In the game"),
        el(
          "ul",
          "log",
          ...ROADMAP.done.map(q =>
            el("li", "", el("b", "", q.name), el("small", "", " " + day(q.day)), el("div", "", q.say)),
          ),
        ),
      );
    },
    past: p => PANEL.log(p),
    plotroom: p => PLOTROOM.page(p),
    figures: p => FIGURE.page(p),
    news: p => {
      // (by the clock of whoever reads it)
      const day = d =>
          new Date(d).toLocaleString(undefined, {
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }),
        // a paragraph may begin with when that part of it came, "@2026-12-27T10:44Z "
        part = t => {
          const m = /^@(\d{4}-\d\d-\d\dT\d\d:\d\dZ) /.exec(t),
            p = el("p", "", m ? t.slice(m[0].length) : t);
          if (m) {
            const w = el(
              "time",
              "when",
              new Date(m[1]).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
            );
            w.dateTime = m[1];
            p.prepend(w);
          }
          return p;
        },
        still = matchMedia("(prefers-reduced-motion:reduce)").matches,
        // (a video plays while it can be seen, and no longer)
        seen = new IntersectionObserver(
          L => {
            for (const { target: v, isIntersecting: on } of L)
              if (!on) v.pause();
              else {
                if (!v.src) v.src = NOTICES.media(v.dataset.src);
                if (!still) v.play().catch(() => {});
              }
          },
          { root: p, threshold: 0.35 },
        ),
        // (and a picture is only made ready when it is nearly there)
        soon = new IntersectionObserver(
          L => {
            for (const { target: i, isIntersecting: on } of L)
              if (on && !i.src) {
                i.src = NOTICES.media(i.dataset.src);
                soon.unobserve(i);
              }
          },
          { root: p, rootMargin: "400px" },
        ),
        // (whoever has never looked would find everything marked)
        last = S.news !== undefined;
      for (const n of NOTICES.all()) {
        const a = el("article", "piece"),
          who = el("p", "by", el("span", "", cap(name(n.by)) + ", " + day(n.date)));
        const face = later(n.by, 40);
        who.prepend(face);
        // (whoever plays a release can't open them: the repository is private)
        for (const k of (ENGINE.pack.build || {}).release ? [] : n.prs) {
          const l = el("a", "", "#" + k);
          l.href = "https://github.com/myrgic/oracle-modeller/pull/" + k;
          l.target = "_blank";
          l.rel = "noopener";
          l.title = "The pull request it came with";
          who.append(l);
        }
        const h = el("h3", "", n.title);
        if (last && NOTICES.isNew(n, S)) h.append(el("i", "fresh", "New"));
        a.append(h, who);
        // (a release has its films: reel.js)
        if (n.release && REEL.films(n).length) a.append(...REEL.show(n));
        for (const m of n.media) {
          if (n.release && m.kind === "video") continue;
          const v = el(m.kind === "video" ? "video" : "img", "");
          v.dataset.src = m.src;
          if (m.kind === "video") {
            v.muted = v.loop = v.playsInline = v.controls = true;
            v.preload = "none";
            v.setAttribute("aria-label", m.alt);
            if (m.poster) v.poster = NOTICES.media(m.poster);
            seen.observe(v);
          } else {
            v.alt = m.alt;
            soon.observe(v);
          }
          a.append(v);
        }
        a.append(...n.text.map(part));
        p.append(a);
      }
      NOTICES.seen(S);
      fresh2();
      keep();
    },
    set: p => {
      const pick = oneOf,
        part = (t, ...k) => el("section", "", el("h3", "", t), ...k),
        rows = (...k) => el("div", "set", ...k.flat());
      const plans = el("button", "", "Roadmap"),
        what = el("button", "", "See what's new"),
        news = part(
          "What's new",
          el("p", "dim", "The latest: " + ((NOTICES.all()[0] || {}).title || "nothing yet") + "."),
          what,
          plans,
        );
      plans.style.marginLeft = "10px";
      plans.onclick = () => show("roadmap");
      what.onclick = () => show("news");
      const mine = myName(),
        ml = el("label", "", "Your name");
      mine.id = "set-name";
      ml.htmlFor = mine.id;
      mine.onchange = () => {
        N.callMe(mine.value);
        mine.value = N.called;
      };
      p.append(
        part(
          "You",
          rows([ml, mine]),
          everybody("You are", S.me, k => {
            be(k);
            mine.placeholder = cap(name(S.me));
          }),
        ),
        part(
          "Controls",
          rows(
            pick("Play with", [["", "By itself"], ["mouse", "Mouse and keys"], ["touch", "Touch"]], HANDS.mine, v => HANDS.set(v)), // prettier-ignore
          ),
          el("p", "dim", "By itself it goes by what you use: touch the screen and the thumb buttons come, move the mouse and they go. To look round, hold the right button of the mouse, or use two fingers on the trackpad."),
        ), // prettier-ignore
        part("Sound", KNOBS.sound(pick, rows)),
        part("Graphics", ...KNOBS.picture(el, pick, rows)),
        part(
          "The isles",
          rows(
            pick(
              "The hour",
              [
                ["real", "As outside"],
                ["quick", "15-minute days"],
              ],
              S.clock,
              v => {
                S.clock = v;
                hourT = 0;
                keep();
              },
            ),
            pick(
              "Close-ups",
              [
                ["1", "When something happens"],
                ["0", "Never"],
              ],
              String(S.closeups === 0 ? 0 : 1),
              v => {
                S.closeups = +v;
                keep();
              },
            ),
            pick(
              "Weather",
              [
                ["1", "Comes and goes"],
                ["0", "Always fair"],
              ],
              String(S.weather === 0 ? 0 : 1),
              v => {
                S.weather = +v;
                keep();
              },
            ),
            pick(
              "Winter",
              [
                ["0", "In season"],
                ["1", "All year"],
                ["-1", "Never"],
              ],
              String(S.winter || 0),
              v => {
                S.winter = +v;
                keep();
                // (the land is built with it or without it)
                if (!N.people.size) location.reload();
              },
            ),
          ),
        ),
        ...(APP.touch
          ? []
          : [
              part(
                "Mouse and trackpad",
                rows(
                  pick(
                    "Scrolling",
                    [
                      ["", "Automatic"],
                      ["turn", "Looks round"],
                      ["zoom", "Zooms"],
                    ],
                    S.scroll || "",
                    v => {
                      S.scroll = A.st.scroll = v;
                      keep();
                    },
                  ),
                ),
              ),
            ]),
        part(
          "Tell somebody",
          el("p", "dim", "A link to the game and a code to point a camera at. For a link to your own isles: Connect."),
          SHARE.button("Share Myrgic Isles", () => SHARE.about(show => show("set"))),
        ),
        ...(L => (L.length ? [part("This device", rows(...L))] : []))(APP.rows(el, pick, keep)),
        part(
          "Light",

          el("p", "dim", "Plain is the easiest on a phone or an old computer."),
          (() => {
            const box = el("div", ""),
              // (a slider isn't made anew while it is held: only the word over them is put right)
              turn = (label, k, most = 1) =>
                KNOBS.slide(label, {
                  v: Math.round((LIGHT.mine[k] / most) * 100),
                  says: v => (v ? v + "%" : "Off"),
                  f: v => {
                    LIGHT.one(k, (v / 100) * most);
                    for (const b of box.querySelectorAll('[aria-labelledby="set-All-of-it"] button'))
                      b.setAttribute("aria-pressed", b.textContent.toLowerCase() === LIGHT.mine.set);
                  },
                }),
              one = (label, k, list) =>
                pick(label, list, String(LIGHT.mine[k]), v => {
                  LIGHT.one(k, k === "tone" ? v : +v);
                  keep();
                  draw();
                }),
              draw = () => {
                const L = LIGHT.mine,
                  at = document.activeElement && box.contains(document.activeElement) ? document.activeElement : null,
                  row = at && at.parentNode.getAttribute("aria-labelledby"),
                  say = at && at.textContent;
                box.replaceChildren(
                  rows(
                    pick(
                      "All of it",
                      [
                        ["plain", "Plain"],
                        ["soft", "Soft"],
                        ["full", "Full"],
                      ],
                      L.set,
                      v => {
                        LIGHT.all(v);
                        keep();
                        draw();
                      },
                    ),
                    one("Colours", "tone", [
                      ["natural", "Natural"],
                      ["golden", "Golden"],
                      ["film", "Film"],
                      ["dream", "Dream"],
                      ["storm", "Cold"],
                      ["old", "Old photo"],
                    ]),
                    turn("Glow", "glow", 2),
                    turn("Sunbeams", "rays"),
                    turn("Shaded corners", "ao"),
                    turn("Edge light", "rim"),
                    turn("Dark rim", "edge"),
                  ),
                );
                if (row)
                  for (const b of box.querySelectorAll('[aria-labelledby="' + row + '"] button'))
                    if (b.textContent === say) b.focus();
              };
            draw();
            return box;
          })(),
        ),
        part(
          "Picture",
          rows(
            pick(
              "Dots",
              [
                ["216", "Chunky"],
                ["360", "Pixelly"],
                ["540", "Normal"],
                ["1080", "Smooth"],
              ],
              String(S.dots),
              v => {
                S.dots = +v;
                $("dots").value = v;
                keep();
              },
            ),
            pick(
              "Outlines",
              [
                ["0", "None"],
                ["0.5", "Soft"],
                ["1", "Bold"],
              ],
              String(S.ink),
              v => {
                S.ink = +v;
                keep();
              },
            ),
          ),
        ),
      );
      const save = el("button", "", "Save to a file"),
        file = el("label", "file", "Open a saved file"),
        inp = el("input", "");
      inp.type = "file";
      inp.accept = ".json,application/json";
      file.append(inp);
      save.onclick = () => {
        keep();
        const a = el("a", "");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" }));
        a.download = "isles.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      };
      inp.onchange = async () => {
        try {
          const q = JSON.parse(await inp.files[0].text());
          if (q.v !== 1 || !q.fish) throw 0;
          await once(() => another(Object.assign(fresh(), mended(q))));
        } catch (e) {
          tell("That isn't a file from the isles.");
        }
      };
      // a double click is no answer to "Sure?", nor is a key held down: there has to be a moment's peace before it
      const meant = b => {
          const was = +b.dataset.sure;
          return (b.dataset.sure = Date.now()) - was > 600;
        },
        wipe = el("button", "wipe", "Start again");
      wipe.onclick = async () => {
        if (!SLOTS.same()) return keep(); // (they are somebody else's by now: that is said)
        if (wipe.dataset.sure) {
          if (!meant(wipe)) return;
          leaving = true; // (nothing is kept from here on, or the old ones were back before the page is gone)
          try {
            localStorage.setItem(KEY, SLOTS.NEW);
            SLOTS.choose(SLOTS.on); // (and not those that another tab went over to)
            SLOTS.renew(); // (another tab that has them open is not to write the old ones back)
            localStorage.removeItem(SLOTS.at("isles.links")); // (nor is an agent of theirs to come back: harness.js)
            await ALBUM.give(SLOTS.on);
            await LOG.clear();
          } catch (e) {}
          location.reload();
        } else {
          wipe.dataset.sure = Date.now();
          wipe.textContent = "Sure? Everything here goes";
        }
      };
      const packs = el("button", "", "Packs");
      packs.onclick = () => show("packs");
      const said = el("p", "said", ""),
        tell = t => (said.textContent = t),
        // (they would be left standing in the sea)
        company = () => {
          const c = N.visiting() || N.people.size > 0;
          if (c) tell("Say goodnight to your friends first.");
          return c;
        },
        another = async q => {
          const no = await moreIsles(q);
          if (no) tell(no);
        },
        more = el("button", "", "Start another"),
        slots = el("ul", "slots");
      said.setAttribute("role", "status");
      inp.addEventListener("click", () => (inp.value = "")); // (the same file twice is a change as well)
      // (once is enough: a second press comes while the page is on its way out)
      let busy = false;
      const once = async f => {
        if (busy || leaving || company()) return;
        busy = true;
        await f();
        busy = false;
      };
      more.onclick = () => once(another);
      // (it may be an old list: another tab has deleted these, and there are others by that number)
      const still = q => {
        const ok = SLOTS.mark(q.id) === q.mark;
        if (!ok) mooring();
        return ok;
      };
      const mooring = () =>
        slots.replaceChildren(
          ...SLOTS.list().map(q => {
            const li = el("li", q.on ? "on" : ""),
              called = q.name || (W.names[q.me] ? cap(name(q.me)) : "") || "Isles " + q.id,
              row = el("div", "row");
            if (q.on) row.append(el("b", "", "Open now"));
            else {
              const go = el("button", "", "Open"),
                off = el("button", "wipe", "Delete");
              go.setAttribute("aria-label", "Open " + called);
              off.setAttribute("aria-label", "Delete " + called);
              go.onclick = () => once(() => still(q) && openSlot(q.id));
              off.onclick = async () => {
                if (!off.dataset.sure) {
                  off.dataset.sure = Date.now();
                  off.textContent = "Sure? It can't be undone";
                  off.setAttribute("aria-label", "Sure? Delete " + called + ". It can't be undone");
                  return;
                }
                if (!meant(off) || !still(q)) return;
                SLOTS.drop(q.id);
                await ALBUM.give(q.id);
                LOG.drop(q.id);
                mooring();
                more.focus();
              };
              if (!q.broken) row.append(go);
              row.append(off);
            }
            li.append(
              W.names[q.me] ? inTurn(q.me, 96) : el("span", "face", ""),
              el(
                "div",
                "",
                el("b", "", called),
                el(
                  "span",
                  "dim",
                  q.broken
                    ? "These can't be read"
                    : !q.begun
                      ? "Not begun yet"
                      : q.on
                        ? "Isles " + q.id
                        : "Isles " + q.id + (q.last ? ", last played " + ago(q.last) : ""),
                ),
              ),
              row,
            );
            return li;
          }),
        );
      mooring();
      // which controller: what is printed on it, and which button says yes. Whatever is pressed is told, to see whether it is right
      const controller = () => {
        const box = el("div"),
          told = el("p", "dim", ""),
          said = {
            a: "Yes",
            b: "Back, jump",
            w: "The second button, or the bag",
            n: "More, or the third button",
            l: "Further off. In here, the tab before",
            r: "Nearer. In here, the next tab",
            zl: "Dive. On foot, what you can always do",
            zr: "Jump, climb",
            minus: "Map",
            plus: "The menu",
          },
          draw = () => {
            const n = k => A.padName(k);
            told.textContent = "Press a button on it, and here is what it does.";
            box.replaceChildren(
              el("dl", "how", ...Object.entries(said).flatMap(([k, t]) => [el("dt", "", n(k)), el("dd", "", t)]), el("dt", "", "Cross"), el("dd", "", "Wave, sit, cheer, think. In here, and wherever there is something to choose, from one thing to the next, as with the left stick")), // prettier-ignore
            );
          },
          set = () => {
            A.pads(S.pad, S.padSwap);
            keep();
            draw();
          },
          hears = e => {
            if (!told.isConnected) return document.removeEventListener("padded", hears);
            if (said[e.detail]) told.textContent = A.padName(e.detail) + ": " + said[e.detail] + ".";
          };
        document.addEventListener("padded", hears);
        const rows = el("div", "set");
        rows.append(
          ...pick("Buttons", [["nintendo", "Nintendo"], ["xbox", "Xbox"], ["ps", "PlayStation"]], S.pad || "nintendo", v => ((S.pad = v), set())), // prettier-ignore
          ...pick("If yes and back are the wrong way round", [["", "They aren't"], ["1", "Swap them"]], S.padSwap ? "1" : "", v => ((S.padSwap = v ? 1 : 0), set())), // prettier-ignore
        );
        draw();
        const e = el("section", "", el("h3", "", "Controller"), rows, told, box);
        return e;
      };
      // what does what: on a phone the touches, elsewhere the keys, and a controller's buttons for whoever has one
      const how = (t, c, L) =>
        el(
          "section",
          c,
          el("h3", "", t),
          el("dl", "how", ...L.flatMap(([k, v]) => [el("dt", "", k), el("dd", "", v)])),
        );
      p.append(
        part(
          "Your isles",
          el(
            "p",
            "dim",
            kept
              ? "Everything is kept in this browser as you go. You can have several isles here, each a game of its own with its own link for friends. A file takes one to another browser, and opens as isles of its own beside these."
              : "This browser won't keep anything for this page, so save to a file before you close it.",
          ),
          slots,
          el("div", "row", more, file, save, wipe, ...EVENING.part(), ...ARRIVAL.part()),
          said,
        ),
        part(
          "Packs",
          el("p", "dim", "Characters, islands, fish and visitors that somebody has made, in one file."),
          packs,
        ),
        part(
          "Agents and bots",
          el("p", "dim", "Whether they may play here, and their links, are under Connect now."),
          el("div", "row", toAgents()),
        ),
        part("Developer mode and the log", ...PANEL.part(pick)),
        how("Touch", "touches", [
          ["Stick", "Walk and steer. Hold it one way to run"],
          ["Drag", "Look round"],
          ["Pinch", "Nearer and further"],
          ["Tap", "Jump"],
          ["▲  ▼", "In the water: come up and dive. Wade in deep to swim"],
        ]),
        how("Keys", "keys", [
          ["W A S D", "Walk and steer, or the arrows"],
          ["Shift", "Hurry"],
          ["Space", "Jump"],
          ["C  Space", "In the water: dive, and come up. Wade in deep to swim"],
          ["E  F  R", "What the button with that letter says. It changes with where you are"],
          ["X", "More: what else there is to do here"],
          ["G", "Call the dragon, once she knows you"],
          ["J  M", "Journal, map"],
          ["I", "Bag"],
          ["B", "Put things out"],
          ["P", "The camera"],
          ["1 to 8", "Cheer, wave, sit, think, nap, dance, laugh, flex"],
          ["9", "Music: pick a tune and an instrument"],
          ["T", "Talk, with friends over"],
          ["Click", "On somebody near, a boat or the dragon: what their button says"],
        ]),
        how("Trackpad", "keys", [
          ["Two fingers", "Look round"],
          ["Pinch", "Nearer and further"],
        ]),
        how("Mouse", "keys", [
          ["Right button", "Hold it and move: look round"],
          ["Wheel", "Nearer and further"],
        ]),
        controller(),
        el("h3", "", "Stuck?"),
        el("p", "", "If there's no way out of where you are, go home from here. It's in the smiley menu too."),
        el(
          "div",
          "row",
          Object.assign(el("button", "", "Take me home"), { onclick: () => ($("book").close(), homeward()) }),
        ),
        news,
        el("p", "dim", version().long),
      );
    },
  };
  const SIGHT = new Map(),
    sight = n => {
      let u = SIGHT.get(n);
      if (!u) {
        const w = A.cv.width,
          h = A.cv.height;
        AREA.piece(n, 64, 64, 0.6);
        u = clear(A.cv);
        A.live(true);
        SIGHT.set(n, u);
        A.cv.width = w;
        A.cv.height = h;
      }
      return u;
    };
  // the button to What's new: it says what is new until that has been looked at, and is a small round one after
  const fresh2 = () => {
      const e = $("fresh"),
        L = (NOTICES.mend(S), NOTICES.all()),
        n = L.find(n => NOTICES.isNew(n, S)) || L[0];
      e.hidden = !n || settling();
      if (!n) return;
      const seen = !NOTICES.isNew(n, S);
      e.classList.toggle("seen", seen);
      $("freshest").textContent = n.title;
      e.title = "What's new";
      e.setAttribute("aria-label", seen ? "What's new" : "What's new: " + n.title);
    },
    // somebody's picture, drawn when there is time for it
    later = (n, px) => {
      const i = new Image();
      i.alt = "";
      i.className = "face";
      setTimeout(() => (i.src = icon(n, px * 2)), 60);
      return i;
    };
  // a few things to choose from, all of them to be seen, and the one that holds pressed in
  const oneOf = (label, L, v, f) => {
    const q = el("span", "", label),
      g = el(
        "div",
        "seg",
        ...L.map(([k, t]) => {
          const b = el("button", "", t);
          b.setAttribute("aria-pressed", k === v);
          b.onclick = () => {
            if (b.getAttribute("aria-pressed") === "true") return;
            for (const o of g.children) o.setAttribute("aria-pressed", o === b);
            f(k);
          };
          return b;
        }),
      );
    q.id = "set-" + label.replace(/\W+/g, "-");
    g.role = "group";
    g.setAttribute("aria-labelledby", q.id);
    return [q, g];
  };
  const toAgents = () => {
    const b = el("button", "", "Agents");
    b.onclick = () => show("agents");
    return b;
  };
  // what: which of those on that page, where one of them has a page of its own (bag.js)
  const show = (t, what) => {
    if (!$("lost").hidden) return; // (a book would lie over the only button there is)
    quiet = 0;
    const b = $("book"),
      tabs = $("tabs"),
      p = $("page");
    p.dataset.tab = b.dataset.tab = t;

    $("title").textContent = TABS[t]
      ? "Journal"
      : BAGS[t]
        ? "Bag"
        : MEET[t]
          ? "Connect"
          : t === "friend"
            ? FRIENDS.title(what && what.id)
            : t === "trade"
              ? "Swap critters"
              : t === "ferry"
                ? "The Briny Dash"
                : t === "memory"
                  ? "What Storm remembers"
                  : t === "rooms"
                    ? "Rooms"
                    : t === "decor"
                      ? "Decorate"
                      : t === "music"
                        ? "Music"
                        : MAKE[t]
                          ? "Create"
                          : t === "first"
                            ? "Welcome to Myrgic Isles"
                            : t === "roadmap"
                              ? "Roadmap"
                              : t === "news"
                                ? "What's new"
                                : t === "packs"
                                  ? "Packs"
                                  : t === "neighbour"
                                    ? "Neighbours"
                                    : t === "eidolon"
                                      ? "Eidolons"
                                      : t === "past"
                                        ? "Log"
                                        : t === "plotroom"
                                          ? "Plotting room"
                                          : t === "figures"
                                            ? "Figures"
                                            : t === "share"
                                              ? SHARE.title()
                                              : "Settings";
    tabs.replaceChildren(
      ...(TABS[t] || MAKE[t] || BAGS[t] || MEET[t]
        ? Object.entries([TABS, MAKE, BAGS, MEET].find(q => q[t])).map(([k, word]) => {
            const e = el("button", "", UI.sign(k), el("span", "", word));
            e.id = "tab-" + k;
            e.role = "tab";
            e.setAttribute("aria-selected", k === t);
            e.setAttribute("aria-controls", "page");
            e.tabIndex = k === t ? 0 : -1;
            e.onclick = () => show(k);
            return e;
          })
        : []),
    );
    const tab = $("tab-" + t);
    b.classList.toggle("tabbed", !!tab);
    for (const [k, v] of [
      ["role", "tabpanel"],
      ["aria-labelledby", "tab-" + t],
    ])
      if (tab) p.setAttribute(k, v);
      else p.removeAttribute(k);
    p.replaceChildren();
    PAGE[t](p, what);
    // (a page with nothing on it yet but a word says so in the middle, under its picture)
    if (p.children.length === 1 && p.firstElementChild.tagName === "P" && UI.sign(t).children.length)
      p.replaceChildren(el("div", "bare", el("span", "", UI.sign(t)), p.firstElementChild));
    // (Settings are long: a row of words to go straight to a part of them)
    if (t === "set") {
      const L = [...p.querySelectorAll("section > h3")].filter(h => h.offsetParent !== null || !b.open);
      p.prepend(
        el(
          "nav",
          "jump",
          ...L.map(h => {
            const q = el("button", "", h.textContent);
            // (only the page moves: asked of the heading itself, the whole book would go with it)
            q.onclick = () =>
              p.scrollTo({
                top: p.scrollTop + h.getBoundingClientRect().top - p.getBoundingClientRect().top - 58,
                behavior: "smooth",
              });
            return q;
          }),
        ),
      );
    }
    const was = b.open && b.contains(document.activeElement);
    if (!b.open) {
      b.showModal();
      SOUND.ui("open");
    }
    p.scrollTop = 0; // (a shut book doesn't scroll: only now)
    // (the keyboard and the controller go on from the tab that is open, and where there are none from the top of the page)
    if (what && $("bagback")) $("bagback").focus({ preventScroll: true });
    else if (tab) {
      tab.focus({ preventScroll: true });
      tab.scrollIntoView({ block: "nearest", inline: "center" });
    } else if (!was) p.focus();
  };
  // out of the bag and up over his head: where it goes is for him to say (carry.js)
  const set = t => CARRY.take(t.id, t.k);
  // (straight down in front of him, without being asked: for a script)
  const putDown = t => {
    const m = A.st.me;
    for (const d of [0, 0.5, -0.5, 1, -1, 1.8, -1.8, 3]) {
      const p = A.place(t.id, m.x, m.z, t.k, m.yaw + Math.PI + d),
        r = p.r + m.r + 2;
      p.x = m.x + Math.sin(m.yaw + d) * r;
      p.z = m.z + Math.cos(m.yaw + d) * r;
      if (
        I.h(p.x, p.z) > SEA + 0.5 &&
        !FLEET.whose(p.x, p.z) &&
        !onDock(g.isle, p.x, p.z) &&
        !A.st.props.some(q => q !== p && dist(q, p) < (q.r + p.r) * 0.6)
      ) {
        A.replant();
        g.next = Math.min(g.next, 14);
        keep();
        return;
      }
      A.st.props.pop();
    }
    toast(FLEET.whose(m.x, m.z) ? FLEET.whose(m.x, m.z) + " says what stands here." : "No room just here.");
  };
  // Whoever I am, head, chest and arms, in dots with a black line round them: for the boat of the loading screen
  const bust = async n => {
    const K = A.kindOf(n),
      N = 124,
      i = new Image(),
      // (the eyes open: of a few moments the first in which nobody blinks)
      now = [0, 9, 18, 27, 36, 45, 54, 63]
        .map(k => T * 60 + k)
        .find(t => !A.monPose(n, { ph: 0, amp: 0, run: 0, t, id: 0, yaw: 0, fine: 1 }).shut);
    i.src = portrait(n, N * 2, 0.34, null, now);
    await i.decode();
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.imageSmoothingQuality = "high";
    x.drawImage(i, 0, 0, N, N);
    const p = x.getImageData(0, 0, N, N).data,
      is = (u, v) => u >= 0 && v >= 0 && u < N && v < N && p[(v * N + u) * 4 + 3] > 200,
      // (its outermost dots have some of the sky in them: they go, and the line stands in their place)
      full = (u, v) => is(u, v) && is(u - 1, v) && is(u + 1, v) && is(u, v - 1) && is(u, v + 1),
      R = Array.from({ length: N }, (_, v) => v),
      rows = R.filter(v => R.some(u => full(u, v))),
      top = rows[0],
      tall = rows.at(-1) - top + 1,
      // the middle of the chest: a good half of the way up to the chin (the lowest corner of the head)
      q = A.monPose(n, { ph: 0, amp: 0, run: 0, t: 0, id: 0, yaw: 0, fine: 1 }),
      head = q.L[HD_ANIMALS[n] ? HD_ANIMALS[n].rig.findIndex(r => r[5] === "head") : -1];
    let chin = K.hi * 0.55;
    if (head) {
      chin = 1e9;
      for (let v = 0, V = head.M.p, m = head.m; v < V.length; v += 3)
        chin = Math.min(chin, m[3] * V[v] + m[4] * V[v + 1] + m[5] * V[v + 2] + head.o[1]);
    }
    const h = Math.round(tall * (1 - Math.max(0.1, Math.min(0.5, (chin / (K.hi + K.up)) * 0.56)))),
      some = R.filter(u => R.slice(top, top + h).some(v => full(u, v))),
      l = some[0],
      w = some.at(-1) - l + 1,
      W = Math.max(w, h) + 2,
      o = document.createElement("canvas");
    o.width = o.height = W;
    const y = o.getContext("2d"),
      dx = (W - w) >> 1,
      dy = W - h,
      d = y.createImageData(W, W),
      // (what is below the boat's edge is no wider than the boat)
      seen = (a, b) => full(a, b) && (b - top + dy < W * 0.88 || Math.abs(a - l + dx - W / 2) < W * 0.29);
    for (let v = 0; v < W; v++)
      for (let u = 0; u < W; u++) {
        const a = u - dx + l,
          b = v - dy + top,
          at = (v * W + u) * 4;
        if (seen(a, b)) {
          const k = (b * N + a) * 4;
          // (few shades, as if somebody had set each dot)
          for (let j = 0; j < 3; j++) d.data[at + j] = Math.round(p[k + j] / 17) * 17;
          d.data[at + 3] = 255;
        } else if (seen(a - 1, b) || seen(a + 1, b) || seen(a, b - 1) || seen(a, b + 1))
          d.data.set([10, 10, 16, 255], at);
      }
    y.putImageData(d, 0, 0);
    return o.toDataURL();
  };
  const aboard = async () => {
    try {
      if (!BUGS.on && !CARDTABLE.on) {
        const me = S.me,
          pic = await bust(me);
        localStorage.setItem("isles1boat", JSON.stringify({ v: 2, me, pic }));
      }
    } catch (e) {} // (no room: then there is a drawing)
  };
  const be = n => {
    if (n === S.me) {
      delete S.meant; // (whoever stood in for another is chosen now)
      return;
    }
    setTimeout(aboard, 3000);
    if (WYRM.up || SWIM.on || AWAY.on) {
      toast(WYRM.up ? "Land first." : AWAY.on ? "On the isles, not here." : "Swim ashore first.");
      show("set");
      return;
    }
    const m = A.st.me,
      b = A.being(n, m.x, m.z);
    S.me = n;
    delete S.meant;
    stow();
    {
      const o = g.crew.find(o => o.name === n);
      if (o) {
        g.crew.splice(g.crew.indexOf(o), 1);
        g.banter = null;
        for (const q of g.crew) q.talk = null;
      }
    }
    const old = A.st.herd.findIndex(o => o.name === n && !o.guest);
    b.yaw = b.want = m.yaw;
    b.live = {};
    b.r = 1.8;
    if (N.visiting()) {
      A.st.me = b;
      if (!g.aboard) A.settleIn(b);
      A.st.vis = 0;
      keep();
      return;
    }
    if (old >= 0) A.st.herd.splice(old, 1);
    const f = A.being(m.name, m.x + 8, m.z);
    f.isle = g.aboard ? HOME : g.isle;
    f.r = 1.8;
    A.st.me = b;
    if (g.aboard) [f.x, f.z] = some(f, HOME, 0.5);
    else A.settleIn(b);
    A.settleIn(f);
    A.st.herd.push(f);
    A.st.vis = 0;
    keep();
  };
  // ---- the card table (cards.js): where it stands, who comes over to deal, and where he stands to do it (he comes round by the right, where no stool is)
  // near enough to the fire, and somebody to play with
  // who is at home on Hearth Isle and has nothing better to do, the nearest to the fire first
  const company = () =>
    N.visiting()
      ? []
      : A.st.herd
          .filter(
            b =>
              !b.guest &&
              Object.hasOwn(W.names, b.name) &&
              b.isle === HOME &&
              !b.talk &&
              !b.held &&
              dist(b, { x: 0, z: 0 }) < 170,
          )
          .sort((a, b) => dist(a, { x: 0, z: 0 }) - dist(b, { x: 0, z: 0 }))
          .map(b => b.name);
  // whoever is over, and where I am
  const crowd = () =>
    N.on()
      ? [...N.people.values()]
          .filter(p => p.b && N.here(p))
          .map(p => ({ id: p.id, name: p.who, as: p.b.name, b: p.b, on: p.on }))
      : [];
  let speak = null; // (somebody who is only there for a while, at the table or by the fire, says something: nobody else over hears it)
  // somewhere within so many steps of a place
  const some2 = (b, c, r) => {
    for (let n = 0; n < 30; n++) {
      const a = rnd(TAU),
        d = rnd(11, r),
        q = [c.x + Math.sin(a) * d, c.z + Math.cos(a) * d];
      if (open(b, ...q)) return q;
    }
    return some(b, b.isle);
  };
  const TABLE = { x: PLAN.hearth.TABLE[0], z: PLAN.hearth.TABLE[1] },
    DEALS = [TABLE.x, TABLE.z - 8.6],
    atTable = () => !adrift() && dist(TABLE, A.st.me) < 16,
    cards = h =>
      Object.assign(h, {
        get S() {
          return S;
        },
        words: W,
        el,
        cap,
        name,
        log,
        keep,
        gift,
        show,
        clean: N.clean,
        pick: fresh1,
        toast: (t, title) => toast(t, null, title),
        gifts: () => W.things.some(t => !S.have[t.id]),
        showing: t => $("book").open && $("page").dataset.tab === t,
        first: (k, c, t) => {
          if (S.firsts[k]) return;
          S.firsts[k] = 1;
          log(t + ".");
          wish(c);
        },
        here: b => A.st.herd.includes(b),
        has: n => typeof n === "string" && !!A.kindOf(n),
        me: () => A.st.me.name,
        cam: () => last,
        over: i => N.looks(i),
        company: () =>
          A.st.herd
            .filter(
              b =>
                !b.guest && !b.held && b.K.legs !== false && Object.hasOwn(W.names, b.name) && b.name !== A.st.me.name,
            )
            .sort((a, b) => dist(a, TABLE) - dist(b, TABLE))
            .map(b => b.name),
        fetch: () => {
          const L = A.st.herd.filter(b => !b.guest && !b.talk && !b.held && b.isle === HOME);
          return L.find(b => b.name === "duke") || L.find(b => b.act !== "sleep") || L[0] || null;
        },
        call: b => {
          if (b.talk) return;
          b.seat = undefined;
          b.fishing = null;
          if (Math.hypot(b.x - DEALS[0], b.z - DEALS[1]) < 3) {
            b.path = b.then = null;
            if (b.act) rest(b);
            b.hold = 0.5;
            b.job = "walk";
            b.t = 4;
            if (b.look === undefined && Math.abs(A.turn(Math.atan2(TABLE.x - b.x, TABLE.z - b.z) - b.yaw)) > 0.1)
              face(b, TABLE);
          } else if (!b.path || b.job !== "deal") {
            b.hold = 0;
            b.job = "deal";
            send(b, DEALS);
            if (b.z > TABLE.z - 6) b.path.unshift([TABLE.x + 11, TABLE.z + 3], [TABLE.x + 9.5, TABLE.z - 6]);
          }
        },
      });
  // ---- the friends who live here, but for me, whoever is out in the boat, and those a friend who is over walks as
  const hush = b => {
      if (b) g.says = g.says.filter(s => s.b !== b || (s.el.remove(), false));
    },
    drop = b => {
      for (const L of [A.st.herd, AWAY.on ? AWAY.kept.herd : []]) if (L.includes(b)) L.splice(L.indexOf(b), 1);
      if (b.talk) {
        const c = b.talk;
        c.a.talk = c.b.talk = null;
      }
      hush(b);
    };
  // looks: what friends who are over look like. Whoever lives here and looks the same steps aside for them, but not somebody an agent thinks for just now
  let looks = new Set();
  const gather = (looks = new Set()) => {
    const taken = new Set([...looks].filter(n => !SEAT.get(n)));
    for (const o of g.crew.slice())
      if (taken.has(o.name) || (looks.size && o !== g.crew[0])) {
        hush(o);
        g.crew.splice(g.crew.indexOf(o), 1);
        g.banter = null;
        for (const q of g.crew) {
          q.talk = null;
          q.berth = 0;
        }
      } // (a real friend needs the seat more)
    for (const b of A.st.herd.slice()) if (!b.guest && taken.has(b.name)) drop(b);
    for (const n of Object.keys(W.names))
      if (
        n !== S.me &&
        !taken.has(n) &&
        !g.crew.some(o => o.name === n) &&
        !A.st.herd.some(b => b.name === n && !b.guest)
      ) {
        const b = A.being(n, 0, 0);
        b.isle = homeOf(b);
        [b.x, b.z] = some(b, b.isle, 0.55);
        A.settleIn(b);
        b.live = {};
        b.yaw = b.want = rnd(TAU);
        b.t = rnd(1, 9);
        b.r = 1.8;
        b.job = "walk";
        A.st.herd.push(b);
      }
  };
  // going to see a friend: my own things and company are put by, and what is out there is laid down here; and home again
  const lay = L => {
    A.st.props = A.st.props.filter(p => p.fixed === 1);
    for (const q of L) {
      const p = A.place(...q);
      if (p) p.fixed = 2;
    }
    A.replant();
  };
  const clearOut = () => {
    for (const b of A.st.herd.slice()) drop(b);
    g.guests = [];
    for (const o of g.crew) hush(o);
    g.crew = [];
    g.banter = null;
    WYRM.home();
    if (SWIM.on) {
      SWIM.out();
      [A.st.me.x, A.st.me.z] = root(homeIsle());
      A.settleIn(A.st.me);
    }
    stow();
    g.next = 12;
    hourT = 0;
  };
  const leaveHome = () => {
      g.quick = 1; // (the console may have hurried things along at home)
      AWAY.out();
      keep();
      left = [boat.x, boat.z];
      clearOut();
      lay([]);
    },
    comeHome = () => {
      AWAY.out();
      arrived = false;
      clearOut();
      A.st.props = A.st.props.filter(p => p.fixed === 1);
      for (const p of S.put) A.place(...p);
      FLEET.lay();
      A.replant();
      gather();
      keep();
    };
  // ---- what somebody made (made.js) comes and goes while everything runs
  let sea = 0;
  // whatever they were about, they are done with it
  const calm = b => {
    if (b.talk) {
      const c = b.talk;
      c.a.talk = c.b.talk = null;
    }
    b.path = b.then = b.job = b.fishing = null;
    b.seat = b.look = undefined;
  };
  // the land laid out anew. Nobody is left standing in the water, and no boat on land
  // ours, and those on islands that players raised
  const houses = () => {
    A.st.props = A.st.props.filter(p => !p.house);
    for (const h of INDOORS.HOUSES(I)) {
      const q = A.place(h.name, h.x, h.z, h.size, h.yaw);
      if (q) q.fixed = q.house = 1;
    }
  };
  // f lays the sea out anew: what stands on the islands that players raised, whoever is there and the boats beside them go along with those that come to lie elsewhere. but: the id of one that is seen to otherwise. Before `again`
  const carry = (f, but) => {
    // (while I am in a realm, what stands on the isles is what was kept, and so is where I left them)
    const st = A.st,
      K = AWAY.on ? AWAY.kept : null,
      { herd, props } = K || st,
      left = K && { x: K.at[0], z: K.at[1] },
      over = N.visiting(),
      was = I.L.filter(i => i.made || i.old).map(({ id, x, z, r }) => ({ id, x, z, r })),
      on = o =>
        was
          .map(i => [Math.hypot(o.x - i.x, o.z - i.z) - i.r, i])
          .filter(q => q[0] < 60)
          .sort((a, b) => a[0] - b[0])
          .map(q => q[1])[0],
      // (what a host has lying about comes from the host. I am there myself, though)
      all = [
        left || st.me,
        ...(over ? [boat] : [boat, ...fleet, ...props.filter(p => !p.fixed), ...herd]),
        ...(WYRM.b && !WYRM.up ? [WYRM.b] : []),
      ].map(o => [o, on(o)]);
    f();
    for (const [o, i] of all) {
      const to = i && i.id !== but && I.L.find(q => q.id === i.id),
        dx = to ? to.x - i.x : 0,
        dz = to ? to.z - i.z : 0;
      if (!dx && !dz) continue;
      if (herd.includes(o)) calm(o);
      o.x += dx;
      o.z += dz;
    }
    if (left) K.at = [left.x, left.z];
  };
  // the same for my boats alone, while the picture is still or again of another sea than mine: f puts the save right, and they lie where it says. The one I took last as well, if I haven't moved it since I left home (`left`)
  let left = null;
  const moored = f => {
    const still = left && !g.aboard && boat.x === left[0] && boat.z === left[1],
      L = still ? [boat, ...fleet] : fleet;
    S.fleet = L.map(o => [o.x, o.z, o.yaw, o.kind]);
    // (where it is over there says nothing about my own sea)
    S.boat = null;
    f();
    L.forEach((o, k) => ([o.x, o.z] = S.fleet[k]));
    if (still) left = [boat.x, boat.z];
    S.fleet = fleet.map(o => [o.x, o.z, o.yaw, o.kind]);
    S.boat = [boat.x, boat.z, boat.yaw, boat.kind];
  };
  let owed = false;
  const again = () => {
    // (while I am in a realm its land is the one that is up: the isles are laid out when I am back)
    if (AWAY.on) return void (owed = true);
    owed = false;
    const st = A.st,
      m = st.me,
      was = st.arena;
    // (the engine makes land again when it has another name)
    B3_ARENAS.A["isles" + ++sea] = B3_ARENAS.A.isles;
    // (land has risen where I swim: then I stand on it, and am not left in a river or a pond of it)
    // (on one of ours the ground says whether I swim there: a bay reaches far in)
    if (SWIM.on && (I.h(m.x, m.z) > SEA - 0.9 || (q => q && q.made && !q.cut)(I.at(m.x, m.z, 0.95)))) SWIM.out();
    SWIM.again();
    const up = adrift() || g.riding !== null;
    if (!up) {
      const i = I.at(m.x, m.z, 1.8);
      if (!i) [m.x, m.z] = root(homeIsle());
      // (a friend may have changed the land under my feet: out of the water, and from where there is no way off)
      else if (
        !onDock(i, m.x, m.z) &&
        (I.h(m.x, m.z) < SEA || (i.map && i.map.lost.includes(i.map.cellAt(m.x - i.x, m.z - i.z))))
      )
        [m.x, m.z] = root(i);
    }
    for (const b of st.herd)
      if (!N.visiting() && !I.L.includes(b.isle)) {
        b.isle = b.guest ? HOME : homeOf(b);
        calm(b);
        [b.x, b.z] = some(b, b.isle, 0.5);
      }
    // (the engine sets everybody down where there is ground: not whoever swims)
    const swims = SWIM.on && [m.x, m.y, m.z];
    if (!N.visiting()) FLEET.lay();
    A.enter("isles" + sea, st.tod);
    if (swims) [m.x, m.y, m.z] = swims;
    houses();
    if (g.crew.length && !g.aboard && !SWIM.on) disembark([m.x, m.z], I.at(m.x, m.z, 1.8) || HOME);
    if (was !== "isles") delete B3_ARENAS.A[was];
    A.replant();
    // (those I left at home lie in my own sea, whatever is there in this one)
    for (const o of N.visiting() ? [boat] : [boat, ...fleet])
      if (!fits(o.x, o.z, o.kind)) {
        const q = moor(o.kind, HOME, overBy(o.kind));
        [o.x, o.z, o.yaw, o.v] = [q.x, q.z, q.yaw, 0];
      }
    g.isle = I.at(m.x, m.z, 1.8) || HOME;
    if (g.line) stow();
    unsign();
    WILD.flock();
    SHELLS.again();
    spot();
    where();
  };
  // behind a curtain, for the land takes a moment
  const behind = f => {
    $("book").close();
    $("veil").classList.add("on");
    setTimeout(() => {
      try {
        f();
      } finally {
        setTimeout(() => $("veil").classList.remove("on"), 160);
      }
    }, 560);
  };
  // what a place is called, for whoever only knows its short name
  const isleName = id =>
    ({
      below: BELOW.NAME,
      above: ABOVE.NAME,
      city: CITY.NAME,
      raid: "a dragon's egg",
      royal: "wherever the last cup is won",
      hymn: "the end of a hymn",
      stair: "the Long Stair",
      dream: "a dream",
    })[id] || (I.L.find(i => i.id === id) || { name: "an island" }).name;
  // onto an island, and the boat I took last comes along
  const land1 = id => {
    const i = I.L.find(i => i.id === id),
      m = A.st.me;
    if (!i || adrift() || N.visiting()) return;
    setDown(i);
  };
  const setDown = i => {
    const m = A.st.me;
    stow();
    if (m.act) rest(m);
    [m.x, m.z] = root(i);
    A.settleIn(m);
    m.yaw = m.want = Math.atan2(-i.dx, -i.dz);
    A.st.yaw = m.yaw + Math.PI;
    A.st.vis = 0;
    g.isle = i;
    const q = moor(boat.kind, i, overBy(boat.kind));
    [boat.x, boat.z, boat.yaw, boat.v] = [q.x, q.z, q.yaw, 0];
    boat.live = {};
    where();
  };
  // out of the boat and onto that island with everybody in it, for land that has risen beside her
  const stepOff = i => {
    const m = A.st.me;
    if (!g.aboard) return;
    DECK.back();
    stow();
    g.aboard = false;
    g.riding = null;
    m.deck = null;
    m.act = "";
    m.actK = 0;
    boat.v = 0;
    A.st.zoom /= g.zk;
    [m.x, m.z] = root(i);
    g.isle = i;
    disembark([m.x, m.z], i);
  };
  // somebody of ours goes to live on that island, or back to where they always lived
  const moveIn = (n, i) => {
    if (!S.moved) S.moved = {};
    if (i) S.moved[n] = i.id;
    else delete S.moved[n];
    const b = A.st.herd.find(b => b.name === n && !b.guest),
      m = A.st.me;
    if (b && i && i === g.isle && !adrift()) {
      calm(b);
      b.act = "";
      b.actK = 0;
      b.isle = i;
      b.x = m.x + Math.sin(m.yaw + 0.7) * 12;
      b.z = m.z + Math.cos(m.yaw + 0.7) * 12;
      A.settleIn(b);
      face(b, m);
      b.hold = 3;
      A.strike(b, "wave");
      say(b, "So this is it! I like it here already.");
    }
    if (i) {
      log(cap(name(n)) + " moved to " + i.name + ".");
      toast("They live here now.", icon(n), cap(name(n)) + " moved in");
      if (i.id === S.home) EVENING.did("neighbour");
    } else log(cap(name(n)) + " moved back.");
    keep();
  };
  let arrived = false;
  const maker = {
    homeIsle,
    settleAt: id => {
      S.home = id || undefined;
      EVENING.chose(id);
      keep();
    },
    // over at a friend's: the island that is home there ("" where it is Hearth Isle), once, on the way in. If they make another one home later, nobody is snatched away
    landAt: id => {
      if (!N.visiting() || arrived) return;
      arrived = true;
      const i = I.L.find(i => i.id === id);
      if (i && !adrift()) setDown(i);
    },
    get api() {
      return A;
    },
    get S() {
      return S;
    },
    words: W,
    isles: I,
    el,
    cap,
    pic,
    face: inTurn,
    icon,
    chart,
    show: t => show(t),
    keep,
    again,
    carry,
    moored,
    portrait: (d, px, turn, now, near) => portrait(d.name, px, turn, d, now, near),
    shut: () => $("book").close(),
    be: n => be(n),
    here: () => g.isle,
    me: () => A.st.me,
    busy: () => adrift() && !(g.aboard && g.riding === null && !N.on() && EVENING.raising()),
    go: id => behind(() => land1(id)),
    // something has happened on these isles: in the journal, and said
    told: t => {
      log(t);
      toast(t);
    },
    // is whoever plays only walking about, so that the land may be made anew about them?
    idle: () =>
      !(
        adrift() ||
        settling() ||
        UI.titled ||
        N.visiting() ||
        EVENING.on ||
        ARRIVAL.on ||
        INDOORS.inside ||
        !!g.line ||
        CARDTABLE.on ||
        JAM.on ||
        CHESS.on ||
        REGATTA.on ||
        BOARD.on ||
        BUGS.on ||
        SEEK.on ||
        TAG.on ||
        ARCHERY.on ||
        SLED.on ||
        STONES.on ||
        SURF.on ||
        CARRY.on ||
        PHOTO.on ||
        USES.on ||
        GREEN.on ||
        STUDIO.on ||
        !$("chat").hidden ||
        $("book").open
      ),
    // an island is new, other than it was, or gone. was, now: as they are kept; f: lays it down; then I am on it, if it is there
    // (stay: somebody else does it, and I am not taken there. A function that says, once the curtain is down, whether it may still be)
    move: (was, now, f, stay) =>
      behind(() => {
        if (N.visiting()) return; // (then it is laid down on coming home)
        if (stay && !stay()) return;
        if (stay) TOUR.stop();
        const old = was && I.L.find(i => i.id === was.id),
          on = old ? A.st.props.filter(p => !p.fixed && I.at(p.x, p.z) === old) : [],
          who = old ? A.st.herd.filter(b => b.isle === old) : [];
        carry(f, was && was.id);
        if (!was && now) stepOff(I.L.find(i => i.id === now.id));
        // (what stands there and whoever is there go with it; on land that is smaller now, nearer to the middle)
        if (now) {
          who.forEach(calm);
          const { map } = I.L.find(i => i.id === now.id) || {};
          for (const p of [...on, ...who]) {
            const dx = p.x - was.x,
              dz = p.z - was.z;
            // (where there is a river now, or a wall, to the nearest place that will do)
            if (map) {
              const [x, z] = map.near(dx, dz, who.includes(p));
              [p.x, p.z] = [now.x + x, now.z + z];
              continue;
            }
            for (let k = 1; k >= 0; k -= 0.1) {
              p.x = now.x + dx * k;
              p.z = now.z + dz * k;
              if (I.h(p.x, p.z) > SEA + 0.5) break;
            }
          }
        } else {
          A.st.props = A.st.props.filter(p => !on.includes(p));
          if (was && S.home === was.id) delete S.home;
          if (was && S.moved) for (const n in S.moved) if (S.moved[n] === was.id) delete S.moved[n];
          if (was && S.rooms) S.rooms = S.rooms.filter(r => r.isle !== was.id);
        }
        again();
        if (now && !stay) {
          land1(now.id);
          if (!was) {
            log("Raised an island and called it " + now.name + ".");
            wish(now.name + ", the first day");
            toast("Nobody has ever stood here before.", null, "Welcome to " + now.name);
            if (EVENING.on && !S.home) S.home = now.id;
            EVENING.did("raise");
          }
        }
        keep();
      }),
    // somebody is changed, and has another id: whatever was theirs goes over to it
    swap: (was, id) => {
      EIDOLONS.gone(was, id);
      const other = q => q.split("+").map(n => (n === was ? id : n));
      for (const k of Object.keys(S.bonds))
        if (k.split("+").includes(was)) {
          S.bonds[other(k).sort().join("+")] = S.bonds[k];
          delete S.bonds[k];
        }
      for (const f of Object.values(S.fish)) if (f.by === was) f.by = id;
      // (what they learnt on Greenhorn Isle, and their hat)
      for (const q of [S.greenhorn && S.greenhorn.who, S.more && S.more.wear])
        if (q && q[was]) {
          q[id] = q[was];
          delete q[was];
        }
      out(was);
      if (S.me === was) as(id);
    },
    // somebody moves in, or shows how they look now
    arrive: (id, isNew) => {
      gather();
      const b = A.st.herd.find(b => b.name === id),
        m = A.st.me;
      if (b && !adrift()) {
        b.isle = g.isle;
        b.x = m.x + Math.sin(m.yaw + 0.7) * 12;
        b.z = m.z + Math.cos(m.yaw + 0.7) * 12;
        A.settleIn(b);
        face(b, m);
        b.hold = 3;
        A.strike(b, "wave");
        say(b, MADE.says(id)[0] || (isNew ? "Hello! Is this where I live?" : "How do I look?"));
      }
      if (isNew) {
        log(cap(name(id)) + " moved in.");
        toast("They live here now.", icon(id), cap(name(id)) + " moved in");
        if (S.home && W.homes[id] === S.home) EVENING.did("neighbour");
      }
      keep();
      $("book").close();
    },
    goodbye: id => {
      EIDOLONS.gone(id);
      out(id);
      for (const k of Object.keys(S.bonds)) if (k.split("+").includes(id)) delete S.bonds[k];
      for (const f of Object.values(S.fish)) if (f.by === id) delete f.by;
      if (S.me === id) {
        out("vroku");
        as("vroku");
      }
      log(cap(name(id)) + " moved away.");
    },
  };
  // whoever is called that is gone from the isles, and from the boat
  const out = n => {
      for (const b of A.st.herd.slice()) if (!b.guest && b.name === n) drop(b);
      const o = g.crew.find(o => o.name === n);
      if (!o) return;
      hush(o);
      g.crew.splice(g.crew.indexOf(o), 1);
      g.banter = null;
      for (const q of g.crew) q.talk = null;
    },
    // I am somebody else, just where I am
    as = n => {
      const m = A.st.me,
        b = A.being(n, m.x, m.z);
      b.yaw = b.want = m.yaw;
      b.y = m.y;
      b.r = 1.8;
      b.live = {};
      hush(m);
      S.me = n;
      delete S.meant;
      A.st.me = b;
    };
  // ---- while you were away
  const back = () => {
    const m = S.last ? Math.min(1440, (Date.now() - S.last) / 6e4) : 0;
    if (m < 10) return null;
    const N = Object.keys(W.names).filter(n => n !== S.me),
      out = [],
      n = Math.min(9, Math.floor(m / 11)),
      got = {};
    for (let i = 0; i < n; i++) {
      const L = W.fish.filter(f => (!f.at || f.at.includes("hearth")) && f.w > 8);
      let r = rnd(L.reduce((s, f) => s + f.w, 0));
      const f = L.find(f => (r -= f.w) <= 0) || L[0],
        by = one(N),
        cm = Math.round(rnd(f.cm[0], f.cm[1])),
        q = S.fish[f.id] || (S.fish[f.id] = { n: 0, best: 0, first: Date.now() });
      q.n++;
      if (cm > q.best) {
        q.best = cm;
        q.by = by;
      }
      (got[by] = got[by] || []).push("a " + f.name.toLowerCase());
    }
    for (const b in got) {
      const L = [...new Set(got[b])];
      out.push(
        cap(name(b)) + " caught " + (L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L[L.length - 1] : L[0]) + ".",
      );
    }
    const [a, b] = N.slice().sort(() => Math.random() - 0.5),
      p = pairOf(a, b);
    S.bonds[p] = Math.min(50, (S.bonds[p] || 0) + Math.min(8, Math.ceil(m / 60)));
    out.push(
      cap(name(a)) +
        " and " +
        name(b) +
        " " +
        one([
          "talked until the fire went out.",
          "went to look at a rock, and agreed about it.",
          "had a small argument about soup. It's fine now.",
          "built a sandcastle, and then a better one.",
        ]),
    );
    const trip = CARE.word();
    if (trip) out.unshift(trip);
    if (S.put.length || m > 120) out.push(one(W.prints));
    if (m > 90) {
      const t = gift();
      if (t) out.push("Somebody has left you something: " + t.name.toLowerCase() + ".");
    }
    out.forEach(log);
    return out;
  };
  // which version this is: a release by its number, and anything else as what it was built from (build in area/pack.js)
  const version = () => {
    const { version: v, build: b = {} } = ENGINE.pack;
    if (b.release) return { short: "v" + v + " alpha", long: "Myrgic Isles, version " + v + ", an alpha." };
    const from = [b.of, b.commit && b.commit + (b.changed ? " with edits" : "")].filter(Boolean);
    return {
      dev: true,
      short: ["dev", ...from].join(" · "),
      long:
        "Myrgic Isles, a dev version" +
        (from.length ? " (" + from.join(", ") + ")" : "") +
        ". The last release was " +
        v +
        ".",
    };
  };
  const start = a => {
    A = a;
    // Whatever is on the list (W.things) is as large as the list says, whoever put it out and whenever: what lay here before the list was put right, and what a friend with an older version sends, comes out at its size too. setUp: at any size, for what belongs to an island
    A.setUp = A.place;
    A.place = (n, x, z, k, yaw) => A.setUp(n, x, z, (W.things.find(t => t.id === n) || { k }).k, yaw);
    A.st.speed = SPEED;
    const v = version();
    $("version").textContent = v.short;
    $("version").classList.toggle("dev", !!v.dev);
    A.st.name = "isles";
    load();
    ASIDE.start({
      get S() {
        return S;
      },
      words: W.asides,
      dev: !!v.dev,
      keep,
      one,
      name,
      company: () => N.visiting() || N.people.size > 0,
      busy: () => EVENING.on,
    });
    DEV.start({
      on: () => !!S.dev,
      set: v => {
        if (S.dev && !v) PANEL.undo();
        S.dev = v ? 1 : 0;
        keep();
        PANEL.button();
      },
      away: () => N.visiting(),
    });
    LOG.write("game", "Started, " + v.short, { seed: CHANCE.seed });
    ALBUM.open();
    MADE.load(maker);
    S.eve = EVENING.clean(S.eve);
    if (typeof S.home !== "string") delete S.home;
    if (!S.moved || typeof S.moved !== "object") delete S.moved;
    // (every critter has an id from here on, and one whose kind isn't here is put aside and kept: so the packs have to be in before)
    if (S.bugs) S.bugs = CRITTERS.heal(S.bugs);
    LEND.start({ ...maker, S, keep, el, toast }).catch(() => {}); // (without them the packs just aren't told of)
    // (who came with a pack that is off now is not forgotten: S.meant, till I choose to be somebody else)
    if (S.meant && Object.hasOwn(W.names, S.meant)) {
      S.me = S.meant;
      delete S.meant;
    }
    if (!Object.hasOwn(W.names, S.me) || W.npc.includes(S.me)) {
      S.meant = S.me;
      S.me = "vroku"; // (nobody is the Duke but the Duke)
    }
    $("dots").value = S.dots;
    const st = A.st;
    st.scroll = S.scroll || "";
    g.tod = TOD();
    const m = A.being(S.me, ...(S.at || [4, 24])) || A.being("vroku", 4, 24);
    st.me = m;
    m.live = {};
    m.r = 1.8;
    st.herd = [];
    st.props = [];
    st.yaw = -0.3;
    st.pitch = 0.3;
    st.zoom = 1.15;
    A.enter("isles", g.tod);
    sea = 0;
    for (const p of [
      ["fs_stool", BOARD.AT[0], BOARD.AT[1], 0.1, 0],
      ["crafts", ...I.from(I.L[5], PLAN.loose.CRAFTS), 0.62, 0.6],
      ["tub", ...I.from(I.L[5], PLAN.loose.TUB), 0.8, 0],
      ["log", 17, 13, 0.9, 0.9],
      ["log", -18, 10, 0.9, -0.8],
      ["fs_stool", TABLE.x, TABLE.z, 0.2, 0],
      // (benches, a well, a pond: land2.js, PLAN)
      ...I.L.flatMap(i =>
        PLAN[i.id] ? PLAN[i.id].props.map(([n, u, v, k, w]) => [n, ...B3_MORE.spotOn(i, [u, v]), k, w]) : [],
      ),
    ]) {
      const q = A.setUp(...p);
      if (q) q.fixed = 1;
      // (what stops whoever walks into the card table. The table itself is cardtable.js's, and hides it)
      if (q && p[0] === "fs_stool")
        Object.assign(
          q,
          p[1] === TABLE.x && p[2] === TABLE.z
            ? { table: CARDTABLE.R, soft: false, r: 3 }
            : { table: 5.5, soft: false, r: 3 },
        );
    }
    CARDTABLE.put(A, TABLE.x, TABLE.z);
    BOARD.put(A);
    houses();
    // (before back, which asks where whoever was sent out is)
    CHART.start({
      get S() {
        return S;
      },
      me: () => (g.aboard ? ship() : A.st.me),
      atSea: () => g.aboard,
      away: () => AWAY.on,
    });
    FLEET.start({
      visiting: () => N.visiting(),
      behind,
      news: () => N.news(),
      tell: f => N.toHost(f),
      toast: (t, title) => toast(t, null, title),
      // (the boat I am in is where one of these would be)
      under: L => g.aboard && L.some(i => Math.hypot(ship().x - i.x, ship().z - i.z) < i.r + 40),
      // (nobody is in the middle of something that new land would tear them out of)
      calm: () =>
        !AWAY.on &&
        !ARRIVAL.on &&
        !INDOORS.inside &&
        !BUGS.on &&
        !CARDTABLE.on &&
        !REGATTA.on &&
        !SEEK.on &&
        !RINGS.on &&
        !CARRY.on &&
        !SWIM.on &&
        !SURF.on &&
        !FERRY.on &&
        !SLED.on &&
        !ARCHERY.on &&
        !TAG.on &&
        !CHESS.on &&
        !STUDIO.on &&
        !$("book").open &&
        !g.line,
      // (my boats, for one that is moored goes along with the land)
      boats: () => [boat, ...fleet],
    });
    CONSTELLATION.start({ el, toast: (t, title) => toast(t, null, title), visiting: () => N.visiting() });
    COURIER.start({ el, keep, toast: (t, title) => toast(t, null, title), visiting: () => N.visiting() });
    CARE.start({
      get S() {
        return S;
      },
      keep,
      log,
      nm: BUGS.book.nm,
      learnt: BUGS.learnt,
      earn: CARDS.earn,
      gift,
      isleName,
    });
    const news = back(),
      // (after a while away one wakes at home. Else where one was)
      woke = homeIsle() !== HOME && S.last && Date.now() - S.last > 6e5 ? homeIsle() : null;
    if (woke) {
      S.at = root(woke);
      [m.x, m.z] = S.at;
    }
    for (const p of S.put) {
      A.place(...p);
    }
    FLEET.lay();
    A.replant();
    A.settleIn(m);
    // (nobody is left in the sea where an island was, of a pack that is off now, nor where there is no way out: home, or by the boat)
    if (A.blocked({ ...m, x: 1e6, z: 1e6, y: undefined }, m.x, m.z) || shutIn(m)) {
      S.at = null;
      m.x = 4;
      m.z = 24;
      A.settleIn(m);
    }
    const e = [HOME.dx * (HOME.end - 13) - HOME.dz * 14, HOME.dz * (HOME.end - 13) + HOME.dx * 14];
    {
      const old = [S.boat, ...(S.fleet || [])].filter(Boolean),
        at1 = k => {
          const [x, z, yaw] = BOATS.BERTH[k];
          return afloat(k, HOME.x + x, HOME.z + z, yaw);
        },
        was = k => {
          const q = old.find(q => (q[3] || "rowboat") === k);
          return q && fits(q[0], q[1], k) ? cleared(afloat(k, q[0], q[1], q[2])) : null;
        },
        all = {
          rowboat: was("rowboat") || afloat("rowboat", HOME.x + e[0], HOME.z + e[1], HOME.dock + 0.2),
          ...(BOATS.has("skiff", S.yard) && { skiff: was("skiff") || moor("skiff", HOME, 34) }),
          ...(BOATS.has("sloop", S.yard) && { sloop: was("sloop") || moor("sloop", HOME, overBy("sloop")) }),
          ...(BOATS.has("brigantine", S.yard) && {
            brigantine:
              was("brigantine") ||
              moor(
                "brigantine",
                I.L.find(i => i.id === "pine"),
                overBy("brigantine"),
              ),
          }),
          ...(BOATS.has("galleon", S.yard) && { galleon: was("galleon") || at1("galleon") }),
        },
        k = S.boat && all[S.boat[3]] ? S.boat[3] : "rowboat";
      Object.assign(boat, all[k]);
      fleet.length = 0;
      for (const n in all) if (n !== k) fleet.push(all[n]);
    }
    // (and the boat with one, or there would be no way off)
    if (woke && ![boat, ...fleet].some(o => Math.hypot(o.x - woke.x, o.z - woke.z) < woke.end + 60))
      Object.assign(boat, moor(boat.kind, woke, overBy(boat.kind)), { v: 0, tr: 0 });
    if (!S.at && S.boat && S.last) {
      const p = ashore();
      if (p) {
        m.x = p[0];
        m.z = p[1];
        A.settleIn(m);
      } else {
        m.x = 4;
        m.z = 24;
      }
    }
    WYRM.start({
      api: A,
      isles: I,
      words: W,
      get S() {
        return S;
      },
      say,
      log,
      met,
      keep,
      stow,
      wish,
      pick: fresh1,
      settle: m => {
        rest(m);
        m.act = "";
        m.actK = 0;
      },
      toast: (t, title) => toast(t, null, title),
      landed: from => {
        const m = A.st.me,
          i = (g.isle = I.at(m.x, m.z, 1.8) || g.isle);
        touchdown(i, from);
        keep();
      },
    });
    SWIM.start({
      api: A,
      isles: I,
      words: W,
      g,
      get S() {
        return S;
      },
      thing,
      pick: one,
      touch: HANDS.phone,
      keep,
      log,
      wish,
      toast: (t, u, title) => toast(t, u, title),
      earn: (n, x, y, z) => {
        CARDS.earn(n);
        float("+" + n, x, y, z);
      },
      ripple,
      ring: (x, z) => ringed(x, z, 0.25),
      // whatever one is about is put by before going in
      ready: () => {
        stow();
        g.waved = 0;
        rest(A.st.me);
      },
      busy: () => INDOORS.inside || CARRY.on || SEEK.on || !!g.line || REGATTA.on || TOUR.on,
      landed: from => {
        const m = A.st.me,
          i = (g.isle = I.at(m.x, m.z, 1.8) || g.isle);
        disembark([m.x, m.z], i);
        touchdown(i, from);
        keep();
      },
      // on a landing stage
      stage: (x, z) => I.L.some(i => onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 2),
      // is a hull there, for somebody that deep in the water
      hulls: (x, z, y) =>
        [boat, ...(N.visiting() ? [] : fleet), ...[...N.people.values()].filter(p => p.ship.to).map(p => p.ship)].some(
          o => toHull(o, { x, z }) < 1.5 && y > SEA - SHIPS[o.kind].draught - A.st.me.size * 0.3,
        ),
    });
    gather();
    g.isle = I.at(m.x, m.z, 1.8) || HOME;
    spot();
    where();
    $("act").onclick = () => {
      press("act");
      A.cv.focus();
    };
    // a jump, as high as it is held
    for (const [e, on] of [
      ["pointerdown", 1],
      ["pointerup", 0],
      ["pointercancel", 0],
      ["lostpointercapture", 0],
    ])
      // prettier-ignore
      $("hop").addEventListener(e, q => {
        q.preventDefault();
        if (on) $("hop").setPointerCapture(q.pointerId);
        A.st.hop = !!on;
        quiet = 0;
      });
    for (const b of document.querySelectorAll("[data-mood]"))
      b.onclick = () => {
        quiet = 0;
        A.strike(A.st.me, b.dataset.mood);
        A.cv.focus();
      };
    FOLDS.start({
      now: () => now,
      take: q => ((quiet = 0), takeUp(q)),
      where: () => A.st.me,
      away: () => AWAY.on,
      music: () => show("music"),
      home: homeward,
      // (a page that has just been opened keeps the keys)
      back: () => ((quiet = 0), $("book").open || A.cv.focus()),
      across: A.across,
      drawing: UI.drawing,
      sound: SOUND.ui,
    });
    $("deck").onclick = () => {
      press("deck");
      A.cv.focus();
    };
    $("call").onclick = () => {
      quiet = 0;
      WYRM.call();
      buttons();
      A.cv.focus();
    };
    for (const [i, v] of [
      ["climb", 1],
      ["dive", -1],
    ]) {
      const e = $(i);
      e.addEventListener("pointerdown", q => {
        e.setPointerCapture(q.pointerId);
        WYRM.lift(v);
        SWIM.lift(v);
      });
      for (const k of ["pointerup", "pointercancel"])
        e.addEventListener(k, () => {
          WYRM.lift(0);
          SWIM.lift(0);
        });
    }
    $("fish").onclick = () => {
      press("fish");
      A.cv.focus();
    };
    $("photo").onclick = () => {
      quiet = 0;
      if (PHOTO.on) PHOTO.shut();
      else if (SWIM.on) {
        // (nowhere to stand with it: it is taken from where one looks)
        g.shot = { c: (SWIM.under ? "Under the sea" : "In the water") + ", " + HOUR[g.tod], t: 0 };
        toast("It's in the album.", null, "Click");
      } else if (!CARDTABLE.on && !CHESS.on && !BUGS.on && !REGATTA.on && !BOARD.on) PHOTO.open();
      A.cv.focus();
    };
    for (const b of document.querySelectorAll("[data-tab]")) b.onclick = () => show(b.dataset.tab);
    $("shut").onclick = () => $("book").close();
    $("book").addEventListener("close", () => {
      if ($("page").dataset.tab === "first") settled();
      if ($("book").open) return;
      if (!PANEL.on) A.cv.focus(); // (its line has been given the keys already)
    });
    // the arrows go from tab to tab, and Home and End to the first and the last
    $("tabs").addEventListener("keydown", e => {
      const L = [...$("tabs").children],
        i = L.indexOf(e.target),
        to = { ArrowRight: i + 1, ArrowLeft: i - 1 + L.length, Home: 0, End: L.length - 1 }[e.key];
      if (i < 0 || to === undefined) return;
      e.preventDefault();
      L[to % L.length].click();
    });
    $("book").addEventListener("click", e => {
      if (e.target === $("book")) $("book").close();
    });
    addEventListener("pagehide", keep);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) keep();
    });
    addEventListener("pointerdown", () => (quiet = 0));
    // (a mouse that is moved wants the buttons back; one that trembles doesn't)
    addEventListener("pointermove", e => {
      if (e.pointerType === "mouse" && Math.hypot(e.movementX, e.movementY) > 2) quiet = 0;
    });
    // (somebody zooms who is there)
    addEventListener("wheel", () => (quiet = 0), { passive: true });
    // a click on whoever or whatever a button is about does what the button does. One that has moved meanwhile is no click
    let down = null,
      tap = null;
    A.cv.addEventListener("pointerdown", e => {
      tap = e.pointerType !== "mouse" && e.isPrimary ? [e.clientX, e.clientY, T] : null;
      down = e.pointerType === "mouse" && e.button === 0 ? [e.clientX, e.clientY] : null;
    });
    A.cv.addEventListener("pointerup", e => {
      const d = down;
      // (a finger that only touches a friend chooses them; one that moves turns the camera)
      if (
        e.pointerType !== "mouse" &&
        tap &&
        Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 10 &&
        T - tap[2] < 0.4
      )
        takeUp(pointed(e, FRIENDS.about()));
      tap = null;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = null;
      if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 6) takeUp(pointed(e));
    });
    A.cv.addEventListener("pointermove", e => {
      if (e.pointerType === "mouse") A.cv.classList.toggle("over", !!pointed(e));
    });
    CARDS.start(cards({}));
    const done = t => ($("getup").firstChild.textContent = t);
    CARDTABLE.start({
      api: A,
      done,
      icon,
      dark,
      has: n => !!A.kindOf(n),
      words: W,
      pick: one,
      speak: (speak = (b, t) => {
        g.says = g.says.filter(s => s.b !== b || (s.el.remove(), false));
        const e = el("div", "say", t);
        $("says").append(e);
        g.says.push({ b, el: e, t: 2.2 + t.length * 0.035 });
        SOUND.talk(b, t);
      }),
    });
    $("getup").onclick = () =>
      BOARD.on ? BOARD.up() : REGATTA.on ? REGATTA.up() : PHOTO.on ? PHOTO.shut() : CHESS.on ? CHESS.up() : CARDS.up();
    if (APP.touch)
      for (const k of ["call", "talk"]) {
        const e = $(k),
          w = el("span", "", e.firstChild.data);
        e.firstChild.replaceWith(UI.drawing(w.textContent), w);
      }
    // (who sits in the boat while it loads next time: page.html, #boot)
    setTimeout(aboard, 7000);
    APP.start({
      get S() {
        return S;
      },
      keep,
      toast: t => toast(t),
    });
    UI.start({
      shells: CARDS.purse,
      hour: hourNow,
      landed: () => {
        const i = adrift() ? null : g.isle;
        if (i) UI.land(i.name, cap(HOUR[g.tod] || ""));
      },
    });
    LIGHT.start({
      touch: HANDS.phone,
      get S() {
        return S;
      },
    });
    TOYS.start({
      api: A,
      isles: I,
      palm: I.L.find(i => i.id === "palm"),
      reef: I.L.find(i => i.id === "lantern"),
      get S() {
        return S;
      },
      sea: SEA,
      pick: one,
      free,
      send,
      first: (k, c, t) => {
        if (S.firsts[k]) return;
        S.firsts[k] = 1;
        log(t + ".");
        wish(c);
      },
    });
    SEEK.start({
      api: A,
      toast,
      words: W,
      pick: one,
      get S() {
        return S;
      },
      speak: (b, t) => speak(b, t),
      isle: () => g.isle,
      dry: (x, z) =>
        I.h(x, z) > SEA + 0.8 && !A.blocked(Object.assign({}, A.st.me, { x: 1e6, z: 1e6, y: undefined }), x, z),
      names: () =>
        Object.keys(W.names).filter(n => n !== S.me && !RESIDENTS.leaves(n, "seek") && !SEAT.get(n) && A.kindOf(n)),
      away: () => adrift() || INDOORS.inside || !g.isle || g.isle.id !== "pine",
      dark: v => $("veil").classList.toggle("on", v),
      over: (won, t, n) => {
        CARDS.earn(won ? 6 : n);
        if (won && !S.firsts.seek) {
          S.firsts.seek = 1;
          log("Found everybody in Pinewood, in " + t.toFixed(1) + " s.");
          wish("Everybody found");
        }
        toast("+" + (won ? 6 : n) + " shells.", null, won ? "Found them all" : "They won that one");
        keep();
      },
    });
    RINGS.start({
      api: A,
      isles: I,
      get S() {
        return S;
      },
      dragon: () => (WYRM.up && A.st.me.deck ? WYRM.b : null),
      sinks: () => WYRM.sinks,
      fire: () => WYRM.fire(),
      toast: (t, title) => toast(t, null, title),
      over: (t, best, n) => {
        CARDS.earn(8);
        if (!S.firsts.rings) {
          S.firsts.rings = 1;
          log("Flew the dragon through all the rings, in " + t.toFixed(1) + " s.");
          wish("The last of the rings");
        } else if (best) log("Round the rings in " + t.toFixed(1) + " s, the best yet.");
        toast("+8 shells for the show.", null, t.toFixed(1) + " s round the isles");
        keep();
      },
    });
    BOARD.start({
      api: A,
      done,
      dark,
      sea: SEA,
      cam: () => last,
      // what there is to do on the isles, and how far one has got with it
      notes: () => {
        const B = S.bugs || { got: {}, won: {} },
          D = BUGDATA.bugs,
          n = Object.keys(B.got).length,
          beaten = BUGDATA.table.filter(f => f.who !== S.me && B.won[f.who]).length,
          R = S.rowed,
          kinds = Object.keys(S.fish).length;
        return [
          {
            t: "Cards tonight",
            s: "Twenty-one at the round table. You have " + CARDS.purse() + " shells.",
            at: [TABLE.x, TABLE.z + 14],
          },
          {
            t: "Bugs wanted",
            s: n
              ? n + " of " + Object.keys(D).length + " kinds caught. Look for the sparkles."
              : "Look for a sparkle near the ground.",
            at: BUGS.wild[0] ? [BUGS.wild[0].b.x, BUGS.wild[0].b.z] : [TABLE.x, TABLE.z + 14],
          },
          {
            t: "Bug battles",
            s: beaten ? "Round table. " + beaten + " of us beaten so far." : "At the round table. Bring your own.",
            at: [TABLE.x, TABLE.z + 14],
          },
          { t: "Music by the fire", s: "Bring a tune and pick a part. We take the rest.", at: [3, 11] },
          {
            t: "Rowing race",
            s:
              R && R.best
                ? "Landing stage. Your best: " + R.best.toFixed(1) + " s."
                : "From the landing stage. Loser cooks.",
            at: [0, HOME.end - 4],
          },
          kinds < 6 && !S.sky
            ? {
                t: "Gone fishing",
                s: kinds
                  ? kinds + (kinds > 1 ? " kinds" : " kind") + " so far. The big ones bite after dark."
                  : "Off the landing stage. Rod provided.",
                at: [0, HOME.end - 4],
              }
            : S.firsts.dragon && SWIM.left().length
              ? {
                  t: "Sunken treasure",
                  s: "Gold in the water off every isle. Can you swim?",
                  at: (([q]) => [q.x, q.z])(SWIM.left().sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))),
                }
              : {
                  t: "Seen: a dragon",
                  s:
                    S.sky && S.sky.best
                      ? "Rings: " + S.sky.best.toFixed(1) + " s. Beat it."
                      : "On Ember Rock. Friendly. Probably.",
                  at: [I.L.find(i => i.id === "ember").x, I.L.find(i => i.id === "ember").z],
                },
        ];
      },
    });
    REGATTA.start({
      api: A,
      done,
      speak: (b, t) => speak(b, t),
      words: W,
      pick: one,
      get S() {
        return S;
      },
      sea: SEA,
      hull,
      vessel,
      seat: SHIPS.rowboat.helm,
      cam: () => last,
      me: () => A.st.me.name,
      company: () => company(),
      locals: () =>
        A.st.herd
          .filter(b => !b.guest && !b.held && Object.hasOwn(W.names, b.name) && !RESIDENTS.leaves(b.name, "row"))
          .map(b => b.name),
      id: () => (N.on() ? N.id : 0),
      name: () => (N.on() ? N.myName : ""),
      people: () => crowd(),
      tell: N.to,
      clean: N.clean,
      toast: (t, title) => toast(t, null, title),
      busy: () =>
        adrift() ||
        INDOORS.inside ||
        BUGS.on ||
        CARDTABLE.on ||
        JAM.on ||
        CHESS.on ||
        PHOTO.on ||
        BOARD.on ||
        $("book").open,

      veil: () => {
        $("veil").classList.add("on");
        requestAnimationFrame(() => $("veil").classList.remove("on"));
      },
      shells: n => {
        CARDS.earn(n);
        keep();
      },
      first: (k, c, t) => {
        if (S.firsts[k]) return;
        S.firsts[k] = 1;
        log(t + ".");
        wish(c);
      },
      rowed: L => {
        for (const k of L) {
          const b = A.st.herd.find(b => b.name === k);
          if (b) bond(A.st.me, b, 1);
        }
      },
    });
    PHOTO.start({
      api: A,
      pose,
      rest,
      send,
      busy: () => BUGS.on || CARDTABLE.on || JAM.on || CHESS.on || $("book").open,
      fits: (x, z) =>
        I.h(x, z) > SEA + 0.5 && !A.blocked(Object.assign({}, A.st.me, { x: 1e6, z: 1e6, y: undefined }), x, z),
      near: () =>
        adrift() || INDOORS.inside || N.visiting()
          ? []
          : A.st.herd
              .filter(
                b =>
                  !b.guest && free(b) && b.act !== "sleep" && Object.hasOwn(W.names, b.name) && dist(b, A.st.me) < 60,
              )
              .sort((a, b) => dist(a, A.st.me) - dist(b, A.st.me)),
      snap: (dev, then) => {
        g.shot = {
          dev,
          then,
          c: (g.aboard ? "At sea" : WYRM.up ? "In the air" : g.isle.name) + ", " + HOUR[g.tod],
          t: 0,
        };
      },
      album: () => (PHOTO.shut(), show("album")),
      hands,
      canWalk: () => !g.aboard && !WYRM.up && !SWIM.on && !g.line,
      click: () => SOUND.tap(),
      tock: () => SOUND.tone(880, "chimes", 0.5),
      good: () => SOUND.find(4),
      bodies: () => [...A.st.herd, ...LOCALS.bodies.values(), ...crowd().map(p => p.b)],
      friends: () => crowd().map(p => p.b),
      done,
    });
    JAM.start({
      api: A,
      get S() {
        return S;
      },
      // both feet on the ground, or on a deck, and nothing in his hands
      can: () => {
        const m = A.st.me;
        return !(
          AWAY.on ||
          FERRY.on ||
          WYRM.up ||
          SWIM.on ||
          (g.aboard && !DECK.at) ||
          (DECK.at && (DECK.at.climb || DECK.at.nest)) ||
          !!g.line ||
          CARRY.on ||
          CARDTABLE.on ||
          CHESS.on ||
          BUGS.on ||
          REGATTA.on ||
          BOARD.on ||
          SEEK.on ||
          TAG.on ||
          ARCHERY.on ||
          SLED.on ||
          STONES.on ||
          SURF.on ||
          USES.on ||
          GREEN.on ||
          STUDIO.on ||
          PHOTO.on ||
          m.up > 1 ||
          m.fly
        );
      },
      // is there room for somebody to stand?
      fits: (x, z) =>
        I.h(x, z) > SEA + 0.5 && !A.blocked(Object.assign({}, A.st.me, { x: 1e6, z: 1e6, y: undefined }), x, z),
      byFire: () => !INDOORS.inside && dist(A.st.me, { x: 0, z: 0 }) < 16,
      // an evening on which somebody may play for themself
      quiet: () =>
        dark() && !GREEN.on && !adrift() && !INDOORS.inside && !CARDTABLE.on && !BUGS.on && !REGATTA.on && !PHOTO.on,
      few: () => APP.touch,
      indoors: () => INDOORS.inside,
      words: W,
      hands,
      pick: one,
      name,
      cap,
      speak: (b, t) => speak(b, t),
      toast: (t, title) => toast(t, null, title),
      keep,
      show: () => show("music"),
      shut: () => {
        $("book").close();
        A.cv.focus();
      },
      mine: () => buttons(),
      page: () => show("music"),
      pageOpen: () => $("book").open && $("page").dataset.tab === "music",
      now: () => T,
      played: (L, n) => {
        for (const k of L) {
          const b = A.st.herd.find(b => b.name === k);
          if (b) bond(A.st.me, b, 2);
        }
        if (!S.firsts.music) {
          S.firsts.music = 1;
          log(
            L.length
              ? "Played a tune with " + names(L.map(k => ({ name: k }))) + "."
              : "Played a tune, all the way through.",
          );
          wish("The first song");
        }
        keep();
      },
    });
    N.start({
      api: A,
      g,
      boat,
      isles: I,
      words: W,
      el,
      cap,
      name,
      say,
      toast: (t, title) => toast(t, null, title),
      hush,
      drop,
      greet,
      met,
      show,
      settling,
      only: L => {
        // (while I am somewhere else, once I am back: moved)
        looks = L;
        if (!AWAY.on) gather(L);
      },
      follow,
      through,
      tod: () => TOD(),
      get S() {
        return S;
      },
      lay,
      leaveHome,
      comeHome,
      put: putOut,
      ships: SHIPS,
      sit: (b, o, seat, line, spot) => {
        b.spot = spot || null;
        taker(b, o, seat - 1, line);
      },
      vessel,
    });
    SEAT.start({
      api: A,
      g,
      N,
      isles: I,
      table: TABLE,
      cap,
      name,
      say,
      send,
      walk,
      idle,
      pose,
      rest,
      cast,
      beside,
      homeOf,
      clean: N.clean,
      visiting: N.visiting,
      changed: id => EIDOLONS.changed(id),
    });
    ARRIVAL.start({
      api: A,
      isles: I,
      el,
      top: i => i.top || TOPS[i.id] || 30,
      high: (x, z) => A.high(x, z),
      fleet: () => [boat, ...fleet],
      // whoever is in the middle of something, or has friends over, isn't taken away from it
      busy: () =>
        adrift() ||
        N.on() ||
        N.visiting() ||
        N.asked ||
        INDOORS.inside ||
        !!g.line ||
        CARDTABLE.on ||
        JAM.on ||
        CHESS.on ||
        REGATTA.on ||
        BOARD.on ||
        BUGS.on ||
        SEEK.on ||
        CARRY.on ||
        PHOTO.on,
      // (an invitation that is opened meanwhile goes before it)
      over: () => N.on() || N.visiting() || N.asked,
      landed: () => {
        g.isle = I.at(A.st.me.x, A.st.me.z, 1.8) || g.isle;
        where();
        buttons(); // (at once, or the first press would still be the dragon's)
        keep();
      },
    });
    REEL.start({
      get S() {
        return S;
      },
      el,
      keep,
      toast: t => toast(t),
      show: () => show("news"),
      busy: () => UI.titled || settling() || N.visiting() || EVENING.on || ARRIVAL.on || AWAY.on || !!AWAY.shows,
    });
    EVENING.start({
      api: A,
      get S() {
        return S;
      },
      el,
      face: n => (Object.hasOwn(W.names, n) ? inTurn(n, 96) : null),
      visiting: () => N.visiting(),
      adrift,
      atSea: () => g.aboard && !I.at(ship().x, ship().z, 2.2),
      home: () => (homeIsle() === HOME ? "" : homeIsle().name),
      out: () => (homeIsle() === HOME ? 0 : putOn(homeIsle())),
      toast: (t, title) => toast(t, null, title),
      pling: () => SOUND.ui("title"),
      keep,
      open: k => {
        quiet = 0;
        if (k === "raise") MADE.newIsle(N.called && N.called.length < 14 ? N.called + "'s Isle" : "");
        else show(k === "things" ? "things" : "neighbour");
      },
      done: () => {
        const n = homeIsle().name;
        log("Made a home on " + n + ".");
        wish("the first evening at home, on " + n);
        toast(
          "The game opens here from now on, and friends land here. The ferry on the map goes back to Hearth Isle.",
          null,
          "You're home",
        );
      },
    });
    BOT.start({
      api: A,
      get S() {
        return S;
      },
      el,
      keep,
      be,
      after,
      settling,
      toast: (t, title) => toast(t, null, title),
      people: () => Object.keys(W.names).filter(k => !W.npc.includes(k)),
      // what is asked on the first page, answered
      begin: (called, me) => {
        if (!picked) show("first");
        if (called) picked.name.value = called;
        if (me) picked.me = me;
        $("book").close();
        settled();
      },
      open: openSlot,
      another: later => moreIsles(null, later),
    });
    SHARE.start({
      el,
      cap,
      nameOf: name,
      show,
      keep,
      settling,
      toast: (t, title) => toast(t, null, title),
      get S() {
        return S;
      },
    });
    EIDOLONS.start({
      api: A,
      N,
      words: W,
      el,
      cap,
      name,
      show,
      keep,
      face: inTurn,
      toast: (t, title) => toast(t, null, title),
      get S() {
        return S;
      },
    });
    SOUND.start({
      api: A,
      g,
      isles: I,
      ship,
      ships: SHIPS,
      home: homeIsle,
    });
    KNOBS.start({ api: A, keep, touch: HANDS.phone, get S() { return S; } }); // prettier-ignore
    GRIP.start({
      api: A,
      g,
      thing,
      name,
      crowd: () => crowd().map(p => p.b),
      dust: (x, z) => (WINTER.on() ? [0.95, 0.97, 1] : [0.86, 0.77, 0.6]),
      adrift: () => adrift() || !!SWIM.on || WYRM.up,
      // (it does a friendship good, though not as much as a talk)
      fived: b => {
        bond(A.st.me, b, 1);
        if (!b.act) b.look = Math.atan2(A.st.me.x - b.x, A.st.me.z - b.z);
      },
    });
    CARRY.start({
      api: A,
      reach: (q, k) => b3Foot(q.q) * k,
      // there is ground, and nothing else on it
      fits: (x, z, r) =>
        I.h(x, z) > SEA + 0.5 &&
        !FLEET.whose(x, z) &&
        !(I.at(x, z) && onDock(I.at(x, z), x, z)) &&
        !A.st.props.some(q => dist(q, { x, z }) < (q.r + r) * 0.6) &&
        Math.hypot(x - TABLE.x, z - TABLE.z) > 13 + r,
      busy: () => adrift() || INDOORS.inside || !GUESTS.may || BUGS.on || CARDTABLE.on,
      theirs: () => GUESTS.trusted,
      asks: (k, q) => GUESTS.ask(k, q),
      put: () => {
        g.next = Math.min(g.next, 14);
        keep();
      },
      keep,
      toast: t => toast(t),
      dust: (x, z) => (WINTER.on() ? [0.95, 0.97, 1] : [0.86, 0.77, 0.6]),
      nameOf: n => (W.things.find(t => t.id === n) || { name: n }).name.toLowerCase(),
    });
    MOMENTS.start({
      isles: I,
      posts: () => [...B3_MORE.POSTS, ...PLAN.hearth.POLES],
      // what stands there that is drawn by itself, and that the land knows nothing of
      solid: () => {
        const G = I.L.find(i => i.id === "high");
        return [
          [...MARKET.AT, 11],
          ...BOATS.SOLID.map(([x, z, r]) => [HOME.x + x, HOME.z + z, r]),
          ...(G
            ? [
                [...GREEN.SHOP.slice(0, 2), 17],
                [...GREEN.SHED.slice(0, 2), 19],
                [...GREEN.HOUSE.slice(0, 2), GREEN.mine().own.g_house ? 22 : 0],
                [...GREEN.TOWER, 12],
              ].map(([x, z, r]) => [G.x + x, G.z + z, r])
            : []),
        ];
      },
      api: A,
      g,
      sea: SEA,
      // the ships, as rounds along their length: the camera keeps out of them
      hulls: () =>
        (AWAY.on ? [] : [boat, ...fleet]).flatMap(o =>
          g.aboard && o === ship()
            ? []
            : [-0.7, -0.35, 0, 0.35, 0.7].map(q => [
                o.x + Math.sin(o.yaw) * SHIPS[o.kind].long * q,
                o.z + Math.cos(o.yaw) * SHIPS[o.kind].long * q,
                SHIPS[o.kind].wide * 0.75 + 3,
              ]),
        ),
      on: () => S.closeups !== 0 && !WYRM.up && !SWIM.on && !TOUR.on,
      touched: () => T - A.touch() < 0.1,
    });
    MINDING.start({
      api: A,
      get S() {
        return S;
      },
      keep,
      log,
      pose,
      title: id => cap(name(id)),
      sits: SEAT.sits,
      held: SEAT.bodies,
      hint: SEAT.hint,
    });
    BUGS.start({
      api: A,
      g,
      get S() {
        return S;
      },
      words: W,
      cap,
      name,
      log,
      keep,
      show,
      wish,
      toast: (t, title) => toast(t, null, title),
      // (those an agent thinks for are here as well, on this very page: minding.js)
      people: () => [...crowd(), ...MINDING.people()],
      tell: (id, m) => MINDING.tell(id, m) || N.to(id, m),
      face: inTurn,
      isleName,
      folk: AWAY.names,
      like: () => AWAY.id,
      luck: () => AWAY.luck() * MORE.luck(),
      rang: BELOW.rang,
      tea: BELOW.tea,
      sipped: BELOW.sipped,
      dry: (x, z) => (AWAY.on ? AWAY.dry(x, z) : I.h(x, z) > SEA + 1.2),
      sea: SEA - 0.4,
      snowy: like => WINTER.on() && like !== "ember" && !AWAY.on,
      busy: () => (adrift() && !AWAY.on) || INDOORS.inside || AWAY.shows,
    });
    KEEPERS.start({
      get S() {
        return S;
      },
      keep,
      name: n => cap(name(n)),
      table: TABLE,
      at: b => (b.isle || g.isle || HOME).id,
    });
    NEARBY.start({
      api: A,
      // (whoever has hidden is not given away, and at a table or in a game there is something else to do)
      who: () =>
        UI.titled || SEEK.on || elsewhere() || AWAY.on || g.line
          ? []
          : [
              ...A.st.herd
                .filter(b => (INDOORS.inside ? b.inn : !b.inn))
                .map(b => ({ b, name: cap(b.guest ? b.guest.name : name(b.name)) })),
              // (indoors, the friends who are in the same house)
              ...crowd().filter(p => !INDOORS.inside || INDOORS.holds(p.b)),
            ],
      offer: b => all.find(q => q.on === b),
      take: takeUp,
    });
    FRIENDS.start({
      api: A,
      el,
      cap,
      name,
      show,
      face: inTurn,
      people: () => crowd(),
      isleAt: b => {
        if (AWAY.on) return AWAY.name.replace("The", "the");
        const i = !b.deck && I.at(b.x, b.z, 1.8);
        return i ? isleName(i.id) : "";
      },
      talk: () => N.talk(),
      // why there is no battle just now
      cant: () =>
        INDOORS.inside
          ? "Not in here. Go outside first."
          : adrift() && !AWAY.on
            ? "Not out here. Go ashore first."
            : "",
    });
    TRADE.start({
      get S() {
        return S;
      },
      el,
      show,
      toast: (t, title) => toast(t, null, title),
      keep,
      log,
      face: inTurn,
      people: () => crowd(),
      me: () => N.id,
      tell: N.to,
      at: () => ($("book").open ? $("page").dataset.tab : ""),
      chime: () => SOUND.ui("open"),
      glad: () => SOUND.ui("good"),
      busy: () => BUGS.on || CARDTABLE.on || JAM.on || CHESS.on || REGATTA.on || PHOTO.on || AWAY.shows,
    });
    CARE.pay();
    const more = {
      through,
      api: A,
      g,
      isles: I,
      get S() {
        return S;
      },
      words: W,
      el,
      cap,
      name,
      thing,
      say,
      chat,
      hello: (b, t) => {
        const m = A.st.me;
        m.look = Math.atan2(b.x - m.x, b.z - m.z);
        b.path = b.then = null;
        b.hold = 8;
        if (b.act !== "sit") face(b, m);
        MOMENTS.talk(b);
        say(b, t);
      },
      fresh: fresh1,
      float,
      toast: (t, title) => toast(t, null, title),
      log,
      wish,
      keep,
      bond,
      dark,
      found,
      face: inTurn,
      show,
      shut: () => $("book").close(),
      visiting: () => N.visiting(),
      away: () => AWAY.on,
      isleNames: L => L.map(isleName).join(" or "),
      a: (n, big) => (/^[aeiou]/i.test(n) ? "an " : "a ") + (big ? n : n[0].toLowerCase() + n.slice(1)),
      shells: CARDS.purse,
      pay: n => CARDS.earn(-n),
      earn: (n, b) => {
        CARDS.earn(n);
        float("+" + n, b.x, (b.y || 0) + (b.size || 10) * 0.8, b.z);
      },
    };
    MORE.start(more);
    COUNTER.start(more);
    Object.assign(more, {
      vessel,
      ships: SHIPS,
      boat,
      fleet: () => (N.visiting() ? [boat] : [boat, ...fleet]),
      // a boat just bought lies where it was for sale
      launch: (k, x, z, yaw) => fleet.push(afloat(k, x, z, yaw)),
      // and one that has to make room goes to the stage at home
      away1: o => Object.assign(o, moor(o.kind, HOME, overBy(o.kind)), { v: 0, tr: 0, sea: null, live: {} }),
    });
    more.toHull = toHull;
    BOATS.start(more);
    DRIFT.start(more);
    more.place = place;
    more.ship = ship;
    TRAFFIC.start(more);
    SAILRACE.start(more);
    SWELL.start(more);
    LOST.start(more);
    MARKET.start(more);
    more.portrait = (d, px, turn, now, near) => portrait(d.name, px, turn, d.pal ? d : undefined, now, near);
    more.hands = hands;
    more.company = () => company();
    GREEN.start(more);
    GUESTS.start({
      get S() {
        return S;
      },
      keep,
      api: A,
      words: W,
      toast: (t, title) => toast(t, null, title),
      nameOf: n => (W.things.find(t => t.id === n) || { name: n }).name.toLowerCase(),
      put: (t, x, z, k, yaw) => {
        if (!(I.h(x, z) > SEA + 0.5) || FLEET.whose(x, z)) return false;
        const p = A.place(t, x, z, k, yaw);
        if (!p) return false;
        A.replant();
        SOUND.thud(0.6);
        keep();
        return true;
      },
      lift: p => {
        A.st.props.splice(A.st.props.indexOf(p), 1);
        A.replant();
        keep();
      },
    });
    PATCH.start(
      Object.assign(Object.create(more), { ask: q => GUESTS.ask("patch", { q }), tell: () => GUESTS.cropped() }),
    );
    Object.assign(more, {
      hearts: k => hearts(pairOf(S.me, k)),
      pair: k => pairOf(S.me, k),
      // (somebody can stand there)
      free: (x, z) => open(A.st.me, x, z) && I.h(x, z) > 1.2,
      item: id => {
        const t = MORE.FOODS[id] || (MARKET.DISHES[id] || [id])[0];
        return more.a(t);
      },
      face: (n, px) => inTurn(n, px),
      arrive: (i, from) => {
        g.isle = i;
        A.st.vis = 0;
        touchdown(i, from);
      },
    });
    LOCALS.start(more);
    more.isleNames = L => L.map(isleName).join(" or ");
    more.today = () => MORE.today();
    GUIDE.start(more);
    USES.start(more);
    ARCHERY.start(more);
    SURF.start(more);
    STONES.start(more);
    SLED.start(more);
    STUDIO.start(more);
    GAMES.start(
      Object.assign(Object.create(more), {
        over,
        stuck: () => (N.on() || AWAY.on ? "You can go straight there when you're on your own isles." : stuck()),
        shut: () => $("book").close(),
        face: inTurn,
        MORE,
      }),
    );
    TAG.start(Object.assign(Object.create(more), { name }));
    CHESS.start(Object.assign(Object.create(more), { done: t => done(t) }));
    // (whatever was left where he lies now goes over to my side)
    for (const o of [boat, ...fleet])
      for (const i of I.L) {
        const u = (o.x - i.x) * i.dx + (o.z - i.z) * i.dz - i.end,
          v = (o.x - i.x) * i.dz - (o.z - i.z) * i.dx,
          w = SHIPS[o.kind].long;
        if (SHIPS[o.kind].room && u > -60 && u < 70 && v < 15 + w + 10 && v > -w - 8)
          Object.assign(o, moor(o.kind, i, overBy(o.kind)));
      }
    more.hulls = () => [boat, ...fleet].map(o => [o.x, o.z, SHIPS[o.kind].long]);
    FERRY.start(more);
    more.saying = b => g.says.some(q => q.b === b && q.t > 0);
    STORM.start(more);
    ABYSS.start(
      Object.assign(Object.create(more), {
        earn: (n, x, y, z) => {
          CARDS.earn(n);
          float("+" + n, x, y, z);
        },
      }),
    );
    LEAGUE.start(more);
    BAG.start({
      show,
      toast: (t, title) => toast(t, null, title),
      keep,
      found,
      pic,
      sight,
      face: inTurn,
      portrait,
      isleName,
      shells: CARDS.purse,
      things: () => W.things.filter(t => S.have[t.id]),
      // why nothing can be put out just now
      cant: () =>
        !GUESTS.may
          ? "Not while you are over at " + N.who(0) + "'s."
          : WYRM.up
            ? "Land first."
            : SWIM.on
              ? "Swim ashore first."
              : AWAY.on
                ? "Nothing of yours would stay where you put it, here."
                : adrift()
                  ? "Go ashore first."
                  : "",
      called: n => cap(String(name(n))),
      // why no battle can be watched just now
      still: () =>
        adrift() || AWAY.on || INDOORS.inside || !GUESTS.may || g.line || [WYRM.up, SWIM.on, CARDTABLE.on, JAM.on, CHESS.on, REGATTA.on, BOARD.on, SEEK.on, TAG.on, ARCHERY.on, SLED.on, STONES.on, SURF.on, CARRY.on, RINGS.on, USES.on, PHOTO.on, BUGS.on].some(Boolean) // prettier-ignore
          ? "Come back to this when you stand on an island, with nothing else going on."
          : "",
      take: t => {
        $("book").close();
        set(t);
      },
      finds: () =>
        SWIM.list
          .filter(q => SWIM.have[q.id])
          .map(q => ({ name: q.name, say: q.say, n: SWIM.have[q.id], pic: SWIM.icon(q) })),
    });
    $("purse").onclick = () => show("team");
    AWAY.start({
      el,
      show,
      ship,
      dark,
      portrait,
      face: (n, px) => inTurn(n, px),
      api: A,
      g,
      get S() {
        return S;
      },
      thing,
      say,
      cap,
      fresh: fresh1,
      log,
      keep,
      wish,
      behind,
      ring: ringAt,
      atRing: byRing,
      float,
      isles: I,
      toast: (t, title) => toast(t, null, title),
      waved: () => (g.waved = 2.2),
      nameOf: name,
      berth: () => (N.on() ? N.id : 0),
      moved: () => {
        if (!AWAY.on && !N.visiting()) gather(looks);
        g.says = g.says.filter(s => (s.el.remove(), false));
        g.shot = null;
        A.st.vis = 0;
        hourT = 0;
        readied = "";
        $("where").dataset.t = "";
        where();
        if (owed && !AWAY.on) again();
      },
      // the land up here again
      back: () => {
        A.st.tod = g.tod = TOD();
        A.enter(sea ? "isles" + sea : "isles", g.tod);
      },
      company: () => N.visiting() || N.people.size > 0,
      shells: CARDS.purse,
      pay: n => CARDS.earn(-n),
      earn: (n, b) => {
        CARDS.earn(n);
        float("+" + n, b.x, b.y + (b.size || 10) * 0.8, b.z);
      },
    });
    SHELLS.start({
      api: A,
      g,
      isles: I,
      get S() {
        return S;
      },
      thing,
      keep,
      log,
      toast: (t, title) => toast(t, icon("shell"), title),
      float,
    });
    TREK.start(A);
    A.detail(S.detail || "");
    A.pads(S.pad, S.padSwap);
    RIPPLES.start({ isles: I });
    WAKE.start(I);
    STRIDE.start({
      api: A,
      isles: I,
      g,
      ember: I.L.find(i => i.id === "ember"),
      ring: (x, z) => ringed(x, z, 0.25),
    });
    LURK.start({
      api: A,
      isles: I,
      get S() {
        return S;
      },
      aboard: () => !!g.aboard,
      busy: () => $("book").open || elsewhere() || !!g.line,
    });
    CLOUDS.start({
      on: () => S.weather !== 0,
      snow: () => WINTER.on(),
      high: (x, z) => Math.max(I.h(x, z), I.SEA),
      thunder: v => !AWAY.on && !SWIM.under && SOUND.thunder(v * (INDOORS.inside ? 0.5 : 1)),
      word: () => g.aboard && toast("Into the storm. The waves are high in there."),
    });
    WEATHER.start({
      api: A,
      g,
      isles: I,
      get S() {
        return S;
      },
      near: () => A.st.herd.some(b => !b.guest && dist(b, A.st.me) < 70),
      // somebody notices
      word: () => {
        const b = A.st.herd.filter(b => !b.guest && b.act !== "sleep" && dist(b, A.st.me) < 70)[0];
        if (b && !N.visiting()) say(b, fresh1(WINTER.on() ? W.lines.snow : W.lines.rain));
      },
    });
    WINTER.start({
      g,
      fresh: fresh1,
      say,
      face,
      api: A,
      isles: I,
      ember: I.L.find(i => i.id === "ember"),
      words: W,
      S,
      log,
      wish,
      toast,
      keep,
      gift,
      dark,
      pick: one,
      away: () => N.visiting(),
    });
    DECORATOR.start({ el, show, toast, api: A, isles: I });
    INDOORS.start({
      free,
      send,
      pose,
      alone: () => !N.people.size,
      api: A,
      g,
      isles: I,
      words: W,
      S,
      say,
      log,
      wish,
      toast,
      pick: one,
      fish: (n, p, yaw, k) => {
        const K = A.kindOf(n);
        return thing("in" + n, n, A.b3.trs(p, yaw, [k / K.hi, k / K.hi, k / K.hi]));
      },
      // what comes after this part of the day, and to sleep till then
      later: () =>
        N.visiting()
          ? null
          : {
              day: ["eve", "the evening"],
              eve: ["night", "the night"],
              dusk: ["night", "the night"],
              night: ["day", "the morning"],
            }[g.tod],
      sleep: t => {
        g.slept = [outside(), t];
        hourT = 0;
        S.firsts.slept || log("Slept through a good bit of the day.");
        S.firsts.slept = 1;
        setTimeout(() => {
          rest(A.st.me);
          say(A.st.me, one(W.woke));
        }, 900);
      },
    });
    TOUR.start({ api: A, g, isles: I, ship, hull: toHull, fleet: () => [boat, ...fleet] });
    WILD.start({
      api: A,
      g,
      isles: I,
      ship,
      ships: SHIPS,
      thing,
      ripple,
      time: () => T,
      ring: (x, z) => ringed(x, z, 0.25),
      first: (k, t) => {
        if (!S.firsts[k]) {
          S.firsts[k] = 1;
          log(t);
          wish(t);
        }
      },
    });
    PLOTROOM.start({ el, show, version: v.short });
    PANEL.start({
      api: A,
      g,
      isles: I,
      el,
      show,
      be,
      version: v.short,
      away: () => N.visiting(),
      // (where one plays with others, nobody is faster for having Developer mode on)
      fair: () => N.visiting() || TAG.on || SEEK.on || (AWAY.on && N.people.size > 0),
      busy: () =>
        adrift() ||
        CARDTABLE.on ||
        BUGS.on ||
        REGATTA.on ||
        CARRY.on ||
        JAM.on ||
        CHESS.on ||
        BOARD.on ||
        SEEK.on ||
        TAG.on ||
        ARCHERY.on ||
        SURF.on ||
        SLED.on,
      names: () => Object.fromEntries(Object.entries(W.names).filter(q => !W.npc.includes(q[0]))),
      here: () => (AWAY.on ? AWAY.name : (I.at(A.st.me.x, A.st.me.z, 1.7) || { name: "the sea" }).name),
      go: id => maker.go(id),
      stand: (x, z) => {
        const i = I.at(x, z, 1.7),
          m = A.st.me;
        if (!i || !open(m, x, z) || (i.map && !i.map.reach(x - i.x, z - i.z)))
          throw new Error("Nobody can stand there.");
        stow();
        if (m.act) rest(m);
        [m.x, m.z] = [x, z];
        A.settleIn(m);
        A.st.vis = 0;
        g.isle = i;
        where();
      },
      hour: t => {
        g.hour = t;
        hourT = 0;
      },
      shells: n => {
        CARDS.earn(n);
        keep();
        return CARDS.purse();
      },
    });
    DECK.start({ api: A, g, ship, ships: SHIPS, hull, place, stow });
    ROOMS.start({
      api: A,
      isles: I,
      words: W,
      el,
      show,
      toast: (t, title) => toast(t, null, title),
      kept: () => S.rooms,
      keepRooms: L => {
        S.rooms = L;
        keep();
      },
      open: () => !S.quietRooms,
      setOpen: v => {
        S.quietRooms = !v;
        keep();
      },
    });
    // (who one is comes before what has happened, and before an invitation)
    if ((!S.last && S.setup === undefined) || settling()) {
      S.setup = 0;
      show("first");
      if (!HANDS.phone) $("firstname").focus();
    } else {
      const away = () => {
        if (!news || $("book").open) return;
        show("log");
        $("title").textContent = "While you were away";
        $("tabs").replaceChildren();
        $("page").replaceChildren(el("ul", "log", ...news.map(t => el("li", "", t))));
      };
      // (whoever comes on an invitation is on the way already)
      if (SHARE.HASH.test(location.hash)) away();
      else UI.title(away);
    }
    fresh2();
    NOTICES.fetch().then(some => {
      if (!some) return;
      fresh2();
      if (!settling()) keep();
    });
    keep();
    SLOTS.opened();
  };
  // at the card table: E takes a card (or what is lit), F stands, R doubles, T splits, 1 to 3 stake, the arrows go from one thing to the next, and Escape gets up
  const atCards = e => {
    const L = [...document.querySelectorAll("#cardtags button.ct:not(:disabled)")],
      by = n => L.find(b => b.dataset.t.startsWith(n)),
      B = L.filter(b => /^\d+$/.test(b.dataset.t)).sort((a, b) => a.dataset.t - b.dataset.t),
      i = L.indexOf(document.activeElement),
      k = e.code;
    e.preventDefault();
    if (e.repeat) return;
    let b = null;
    if (/^(Escape|Space|KeyC)$/.test(k)) CARDS.up();
    else if (/^(KeyE|Enter)$/.test(k)) {
      b = L[i] || by("Hit") || B[0];
      if (!b) CARDTABLE.hurry();
    } else if (k === "KeyF") b = by("Stand");
    else if (k === "KeyR") b = by("Double");
    else if (k === "KeyT") b = by("Split");
    else if (/^Digit[1-3]$/.test(k) && !document.body.classList.contains("padded")) b = B[+k[5] - 1];
    else if (/^(Arrow|Digit|Key[WASD])/.test(k) && L.length) {
      const x = q => q.getBoundingClientRect().x,
        M = L.slice().sort((p, q) => x(p) - x(q)),
        n = M.indexOf(document.activeElement),
        way = /Left|Up|KeyA|KeyW|Digit[13]/.test(k) ? -1 : 1;
      M[n < 0 ? (way > 0 ? 0 : M.length - 1) : (n + way + M.length) % M.length].focus();
    }
    if (b) b.click();
  };
  // ---- a controller (area.js). What a button is to do here: the keys it presses, for each of its parts. Where something is to be chosen b always goes back, and never says yes
  const choosing = () => BUGS.on || CHESS.on || CARDTABLE.on || BOARD.on || BOATS.on;
  const pad = k => {
    quiet = 0;
    if (!$("lost").hidden) return ["KeyE"];
    if (UI.titled) return ["Enter"];
    if (ARRIVAL.on) return /^(b|plus)$/.test(k) ? ["Escape"] : ["KeyE"];
    if (CARDTABLE.on) return (padCards(k), ["None"]);
    const way = { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"] }[k];
    if (choosing() || PHOTO.on || COUNTER.on) {
      if (k === "a") return ["KeyE"];
      if (k === "b") return ["Escape"];
      if (PHOTO.on && PHOTO.pad(k)) return ["None"];
      // (the two others: the next pose, the next colour)
      if (PHOTO.on && (k === "y" || k === "x" || k === "n")) return [k === "y" ? "KeyF" : "KeyR"];
      if (way && !PHOTO.on) return way;
      return ["None"];
    }
    if (REGATTA.on) return k === "plus" ? ["Escape"] : null;
    if (!$("gh").hidden) return k === "n" ? ["KeyR"] : null;
    if (FOLDS.pad(k)) return ["None"];
    const there = id => !$(id).hidden && !!$(id).offsetParent;
    if (k === "n") return there("deck") ? ["KeyR"] : ["KeyX"];
    if (k === "w") return there("fish") ? ["KeyF"] : there("call") ? ["KeyG"] : ["KeyI"];
    if (k === "r3") return ["KeyP"];
    return null;
  };
  // the same table with a controller. While one plays each thing to be done has a button of its own (page.html shows them); while one stakes, the cross goes from stake to stake. + gets up at any time, b only when nothing is at stake
  const padCards = k => {
    const L = [...document.querySelectorAll("#cardtags button.ct:not(:disabled)")],
      by = n => L.find(b => b.dataset.t === n),
      row = L.slice().sort((p, q) => p.getBoundingClientRect().x - q.getBoundingClientRect().x),
      i = row.indexOf(document.activeElement);
    if (k === "plus") return CARDS.up();
    if (by("Hit") || by("Stand")) {
      const b = by({ a: "Hit", b: "Stand", w: "Double", n: "Split" }[k]);
      if (b) b.click();
    } else if (!L.length) {
      if (k === "a") CARDTABLE.hurry();
    } else if (k === "b") CARDS.up();
    else if (k === "a") (row[i] || row.findLast(b => b.classList.contains("on")) || row[0]).click();
    else if (/^(up|down|left|right)$/.test(k)) {
      const way = /left|up/.test(k) ? -1 : 1;
      row[i < 0 ? (way > 0 ? 0 : row.length - 1) : (i + way + row.length) % row.length].focus();
    }
  };
  const key = e => {
    const k = e.code;
    if (!$("lost").hidden) {
      // (a controller has no Enter: its A is E here)
      if (k === "KeyE" && !e.repeat) $("again").click();
      return true;
    }
    if ($("book").open) {
      return true;
    }
    quiet = 0;
    if (ARRIVAL.key(e)) return true;
    if (PANEL.key(e)) return true;
    if (BUGS.key(e) || CHESS.key(e) || REGATTA.key(e) || BOARD.key(e)) return true;
    if (PHOTO.on && PHOTO.key(e)) return true;
    if (PHOTO.on && k === "Escape") {
      PHOTO.shut();
      return true;
    }

    if (CARDTABLE.on) {
      atCards(e);
      return true;
    }
    if (FOLDS.press(k, e.repeat)) {
    } else if (k === "KeyE" && !e.repeat) press("act");
    else if (k === "KeyF" && !e.repeat) press("fish");
    else if (k === "Space" && g.line) {
      if (!e.repeat && /^(bite|tussle)$/.test(g.line.phase)) press("fish");
    } else if (k === "Space" && g.aboard) {
    } else if (k === "KeyR" && now.deck) {
      if (!e.repeat) press("deck");
    } else if (k === "KeyG" && !$("call").hidden) {
      if (!e.repeat) $("call").click();
    } else if (k === "KeyT" && (N.on() || ROOMS.line || SEAT.any())) {
      N.talk();
    } else if (k === "KeyJ") show("fish");
    else if (k === "KeyI") show("team");
    else if (k === "KeyM") show("map");
    else if (k === "KeyB") show("things");
    else if (k === "KeyP" && !e.repeat) $("photo").click();
    else if (k === "Digit9" && !JAM.on && !g.line && !adrift()) show("music");
    else if (k === "KeyR" || (/^Digit/.test(k) && (g.line || adrift()))) {
    } else return false;
    e.preventDefault();
    return true;
  };
  return {
    // (can he get away from where he is? For a script)
    shutIn,
    pad,
    // (there the stick goes from one thing to the next as well)
    padSteps: () => !UI.titled && (choosing() || !!FOLDS.unfolded()),
    padMet: () => {
      if (S.pad || S.firsts.pad) return;
      S.firsts.pad = 1;
      keep();
      toast(
        "With Nintendo's buttons: " +
          A.padName("a") +
          " is on the right, and says yes. For another kind, look under Controller in Settings.",
        null,
        "A controller",
      );
    },
    g,
    boat,
    fleet,
    ships: SHIPS,
    spot,
    join,
    keen: (x, y, dt) => {
      going = Math.hypot(x, y) > 0.85 ? going + dt : 0;
      return going > 0.4 && !g.aboard && !WYRM.up;
    },
    soft: n => SOFT.has(n),
    ink: () => S.ink,
    ease: n => LIGHT.ease(n),
    // the picture is gone, and only loading the page again brings it back (area.js). It lies over everything, for behind it all goes on and looks as if it could be played. (No dialog: a browser shuts one at the second Escape, whatever the page says)
    lost: () => {
      const e = $("lost");
      if (!e.hidden) return;
      if ($("book").open) $("book").close();
      $("lostkept").hidden = !keep();
      $("again").onclick = () => location.reload();
      e.hidden = false;
      for (const o of document.body.children) if (o !== e) o.inert = true;
      $("again").focus();
    },
    get S() {
      return S;
    },
    get api() {
      return A;
    },
    start,
    tick,
    steer: hands => BOT.steer(hands),
    drive,
    hollow: (p, b, x, z) =>
      p.table
        ? Math.hypot(x - p.x, z - p.z) < p.table + b.r &&
          Math.hypot(b.x - p.x, b.z - p.z) > Math.hypot(x - p.x, z - p.z)
        : INDOORS.hollow(p, b, x, z),
    // is b in this house, or in a wall of it?
    within: (p, b) => !p.table && INDOORS.within(p, b.x, b.z),
    // whose camera it is just now: the first that wants it. who() says which, for one goes over into the next (goOver, area/area.js)
    eye: () => {
      for (const [n, f] of EYES) {
        const e = f();
        if (e) {
          eyeOf = n;
          return e;
        }
      }
      return null;
    },
    who: () => eyeOf,
    stands: USES.stands,
    // (the isles, however many of them somebody has raised, have one land for every hour)
    flows: arena => /^isles/.test(arena),
    // (nobody falls through the rock over a cave because it is too steep to stand on there)
    // open water, where somebody who jumps off something ends up
    open: (x, z) =>
      !AWAY.on &&
      I.h(x, z) < SEA - 1.4 &&
      !I.L.some(i => onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 2),
    // (at the water, feet first; or already on the way down, from high up over deep water: then he dives)
    plunge: (b, there, { vx, vz }) => {
      if (SWIM.on) return;
      const y = b.y + b.up;
      if (!there) {
        const t = (Math.sqrt(b.uv * b.uv + 200 * Math.max(0, y - SEA)) + b.uv) / 100;
        if (y < SEA + 20 || [0.4, 0.7, 1].some(k => I.h(b.x + vx * t * k, b.z + vz * t * k) > SEA - 9)) return;
      }
      SWIM.leap(b, vx, vz, !there);
    },
    jumped: () => SOUND.hop(),
    raw: (x, z) => (AWAY.on ? -99 : I.h(x, z)),
    lid: (b, x, z, y) => {
      if (AWAY.on) return false;
      const i = I.L.find(i => i.cut && Math.hypot(x - i.x, z - i.z) < i.r * 1.2);
      if (!i) return false;
      const top = OLDLAND.over(i.id, x - i.x, z - i.z);
      return top > y + 12 && top > b.y - 5;
    },
    scene,
    stage: (t, w, h) => {
      const X = BUGS.stage(t, w, h);
      if (X) X.look = LIGHT.look(A.st.tod, true, 0, true);
      return X;
    },
    after,
    key,
    show,
    keep,
    board,
    alight,
    fishing,
    come,
    met,
    set: putDown,
    carry: set,
    be,
    gift,
    before: () => PACKS.before(),
    portrait: maker.portrait,
    land: a => {
      const p = AWAY.place(a.name);
      if (p) {
        a.wide = p.wide;
        a.edge = p.edge;
        return;
      }
      // (in cells of 1.5, and as far as there may be an island: past it nothing bears, and whoever is there stands in the sea)
      a.wide = Math.ceil(I.edge / 1.5);
      a.tall = 170; // (higher than any land there is, and the stones on it)
      a.edge = I.edge;
    },
  };
})();
globalThis.GAME = ISLES; // (what the engine runs)
