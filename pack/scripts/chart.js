// The chart: numbered places in the sea about the main islands, and what happens on the way between them. The numbers are one long line, 1, 2, 3 and so on, laid down in a spiral over a grid of hexagons, so that number and place always follow from each other and no table of them is kept anywhere. The rings nearest the middle belong to the main islands. An island that a player raised holds a number (made.js, `n`); friends with the same chart mean the same water by it. Author: Cog.
// For a script:
//   CHART.at(n)      where a number lies, {x, z}. Everybody's is the same, for ever
//   CHART.on(f)      f(what, {isle, n, first}) from now on: "sea" somebody casts off, "sight" an island comes near while one is at sea, "landed" ashore from a boat. isle: as in B3_ISLES.L; n: its number, 0 for one of the main islands; first: never before in this save
//   CHART.now        {how: "sea" or "land", isle: the nearest, d: how far off its shore is}
//   CHART.call(isle) its call: four numbers from 0 to 4, stones by the fire (C D E G A). No two numbers have the same
//   CHART.quiet      true: no signals for now
"use strict";
const CHART = (() => {
  // APART: from each place to its six neighbours, near enough to see across. INNER: the rings that are the main islands'; places: how many numbers there are, two rings of them
  const APART = 420,
    INNER = 2,
    PLACES = 42,
    NEAR = 260,
    FAR = 340,
    KNOWN = 200;
  const before = k => 3 * k * (k - 1); // (how many places lie in the rings within ring k, but for the middle)
  // which ring a number is in
  const ring = n => {
    const i = n + before(INNER + 1);
    let k = INNER + 1;
    while (before(k + 1) < i) k++;
    return k;
  };
  const at = n => {
    const k = ring(n),
      j = n + before(INNER + 1) - before(k) - 1, // (0 to 6k - 1, along the ring)
      side = Math.floor(j / k),
      t = (j % k) + 1,
      corner = s => [Math.cos((s * Math.PI) / 3), Math.sin((s * Math.PI) / 3)],
      [a, b] = [corner(side), corner(side + 1)];
    return {
      x: Math.round((a[0] * (k - t) + b[0] * t) * APART),
      z: Math.round((a[1] * (k - t) + b[1] * t) * APART),
    };
  };
  const good = n => Number.isInteger(n) && n >= 1 && n <= PLACES;
  // the numbers an island of that size can have, the first of them first. L: the islands there are; taken: numbers that are somebody's whose island isn't out there now
  const open = (r, L, taken = new Set()) => {
    const out = [];
    for (let n = 1; n <= PLACES; n++) {
      const { x, z } = at(n);
      if (!taken.has(n) && I().room(x, z, r, L)) out.push(n);
    }
    return out;
  };
  // the number that is meant by a tap on the map
  const near = (x, z, L) =>
    L.map(n => [Math.hypot(at(n).x - x, at(n).z - z), n])
      .filter(q => q[0] < APART * 0.34)
      .sort((a, b) => a[0] - b[0])
      .map(q => q[1])[0];
  const I = () => B3_ISLES,
    numberOf = i => (i && i.made && i.made.n) || 0;
  const call = i => {
    const n = numberOf(i) || PLACES + 1 + Math.max(0, I().L.indexOf(i)),
      v = (n * 387 + 211) % 625;
    return [125, 25, 5, 1].map(q => Math.floor(v / q) % 5);
  };

  // ---- what happens on the way
  let H = null,
    t = 0,
    how = "",
    seen = new Set(); // (whose shore is near already)
  const hear = [];
  const now = { how: "land", isle: null, d: 0 };
  const met = () => {
    const S = H.S;
    if (!Array.isArray(S.sighted)) S.sighted = [];
    return S.sighted;
  };
  const tell = (what, isle) => {
    if (API.quiet) return;
    const L = met(),
      first = !L.includes(isle.id);
    if (first && what !== "sea") {
      L.push(isle.id);
      if (L.length > KNOWN) L.splice(0, L.length - KNOWN);
    }
    for (const f of hear)
      try {
        f(what, { isle, n: numberOf(isle), first });
      } catch (e) {
        console.warn("isles chart: somebody couldn't take a signal", e);
      }
  };
  const tick = dt => {
    if ((t -= dt) > 0) return;
    t = 0.5;
    const p = H.me(),
      was = how,
      L = I().L;
    let isle = null,
      d = 1e9;
    for (const i of L) {
      const q = Math.hypot(p.x - i.x, p.z - i.z) - i.r;
      if (q < d) [isle, d] = [i, q];
    }
    how = H.atSea() ? "sea" : "land";
    Object.assign(now, { how, isle, d });
    // (somewhere else altogether: nothing is near, and on coming back nothing has happened)
    if (H.away()) {
      how = "";
      return;
    }
    const off = i => Math.hypot(p.x - i.x, p.z - i.z) - i.r;
    if (how !== was) {
      // (what is near when one casts off was there all along)
      seen = new Set(L.filter(i => off(i) < FAR).map(i => i.id));
      if (was && how === "sea") tell("sea", isle);
      if (was === "sea" && d < 40) tell("landed", isle);
      if (!was) for (const i of L) if (off(i) < 20 && !met().includes(i.id)) met().push(i.id);
      return;
    }
    if (how !== "sea") return;
    for (const i of L) {
      const q = off(i);
      if (q > FAR) seen.delete(i.id);
      else if (q < NEAR && !seen.has(i.id)) {
        seen.add(i.id);
        tell("sight", i);
      }
    }
  };
  const API = {
    APART,
    PLACES,
    at,
    ring,
    good,
    open,
    near,
    numberOf,
    call,
    now,
    quiet: false,
    on: f => void hear.push(f),
    start: h => (H = h),
    tick,
    // how far out one has to look to see every place up to and in the ring of that number
    reach: n => ring(n) * APART + 140,
  };
  return API;
})();
