// Old saves brought up to date: OLDSAVES.mend(q) takes a save as it was kept, by whichever version, and gives it back as one of today's.
// Whenever islands were moved or grew, what people had put out had to go along. Each such change is a step here, and `wide` in a save says how many it has had. A new one comes at the end: it lets a save by that has had it (q.wide), counts it, and is put on the list in `mend`; `fresh` in isles.js says how many there are.
"use strict";
const OLDSAVES = (() => {
  const I = B3_ISLES,
    SEA = I.SEA;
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
  const mend = q => {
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
  return { mend };
})();
