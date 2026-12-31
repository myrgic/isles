// Clouds that look like somebody. Large, dirty ones, by themselves in the sky and nothing to do with the storm: a heap of cloud with a head leaning out of it, that one may or may not see. Now and then lightning goes off inside, and for as long as that lasts whoever it is can be made out, in their own colours.
// Everything about one follows from who it is. SET says who there is and which colour their lightning has; without a colour it is the strongest one they have on them. Their looks come from the game itself: it takes a picture of their head, `heap` blows its outline up into cloud, and src/b3dcloud.js lays the picture into it when it is lit (S.clouds.looms). So anybody can be one: a new character is a line in SET, or no line at all.
// Where they are and who they are goes by the clock, so everybody sees the same. isles.js calls start, tick, scene. For a script and the console (`loom`): LOOMS.show(who, colour), LOOMS.flash(). Author: wingnut.
"use strict";
const LOOMS = (() => {
  const TAU = Math.PI * 2,
    // who: [the colour of their lightning, red green blue, up to 2]
    SET = {
      vroku: [0.3, 0.66, 1.8],
      rince: null,
      wingnut: [1.75, 0.8, 0.25],
      rook: null,
      cog: null,
      slow: null,
      bobobson: null,
      storm: [1.25, 0.6, 1.8], // (over Thunderhead: storm.js)
    },
    // so many places in the sky for them, and how long one stays (seconds)
    PLACES = 4,
    LONG = 1500,
    STRIKE = 9.5,
    PX = 128,
    // the picture is so wide and high in the measure of the heap (its head some 1.3 high)
    WIDE = 1.6,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    hash = n => {
      const s = Math.sin(n * 91.7 + 47.3) * 43758.5453;
      return s - Math.floor(s);
    },
    quietly = matchMedia("(prefers-reduced-motion:reduce)");
  let H = null,
    shown = null, // {who, c, t}: held before whoever plays, for a script
    flash = -9,
    rumbled = -1,
    gloom = 0,
    about = [], // those near enough to matter, as of the last tick
    there = null, // those of SET who are in this build
    T = 0;
  // those that stay where they are, over somebody's island: name -> {who, x, y, z, k, c, open: how far it has broken up, bolt: a flash down to the ground, as in S.clouds}. Whoever keeps one sets it anew as it changes
  const homes = new Map(),
    turned = new Map(), // which way each of them looks
    flashes = new Map();
  const KIT = new Map(); // who: {ready, face, shape, c}
  const now = () => Date.now() / 1000;
  // ---- out of a picture: the cloud, and the colour of what goes off in it
  const look = (img, seed) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = PX;
    const x = cv.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, PX, PX);
    const p = x.getImageData(0, 0, PX, PX).data,
      in1 = new Float32Array(PX * PX);
    // (how far in each dot lies, by going over it from both ends)
    for (let i = 0; i < PX * PX; i++) in1[i] = p[i * 4 + 3] > 40 && i > PX && i < PX * (PX - 1) ? 99 : 0;
    const at = (u, v) => (u < 0 || v < 0 || u >= PX || v >= PX ? 0 : in1[v * PX + u]);
    for (let v = 0; v < PX; v++) for (let u = 0; u < PX; u++) if (at(u, v)) in1[v * PX + u] = Math.min(at(u, v), at(u - 1, v) + 1, at(u, v - 1) + 1, at(u - 1, v - 1) + 1.4, at(u + 1, v - 1) + 1.4); // prettier-ignore
    for (let v = PX - 1; v >= 0; v--) for (let u = PX - 1; u >= 0; u--) if (at(u, v)) in1[v * PX + u] = Math.min(at(u, v), at(u + 1, v) + 1, at(u, v + 1) + 1, at(u + 1, v + 1) + 1.4, at(u - 1, v + 1) + 1.4); // prettier-ignore
    // the strongest colour on them: of all that are bright and rich the kind there is most of
    const bins = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < PX * PX; i += 3) {
      const [r, g, b, a] = [p[i * 4], p[i * 4 + 1], p[i * 4 + 2], p[i * 4 + 3]],
        hi = Math.max(r, g, b),
        rich = hi - Math.min(r, g, b);
      if (a < 90 || rich < 50 || hi < 90) continue;
      const h = hi === r ? ((g - b) / rich + 6) % 6 : hi === g ? (b - r) / rich + 2 : (r - g) / rich + 4,
        q = bins[Math.floor(h * 2) % 12],
        w = (rich / 255) ** 2;
      q[0] += r * w;
      q[1] += g * w;
      q[2] += b * w;
      q[3] += w;
    }
    const q = bins.sort((a, b) => b[3] - a[3])[0],
      top = Math.max(q[0], q[1], q[2]) || 1,
      own = q[3] > 0.5 ? [0, 1, 2].map(k => 0.18 + 1.6 * (q[k] / top) ** 1.7) : [0.9, 1, 1.7];
    // ---- the heap: [x, y, z, how large, how flat]
    const r = b3.rnd(seed),
      B = [],
      U = u => (u / PX - 0.5) * WIDE,
      V = v => (1 - v / PX) * WIDE,
      E = WIDE / PX;
    // the head: few and large in the middle of it, smaller where it is narrow. Nowhere in rows
    const got = [];
    for (let n = 0; n < 2600 && got.length < 120; n++) {
      const u = (r() * PX) | 0,
        v = (r() * PX) | 0,
        d = in1[v * PX + u];
      if (d < 3.6 || r() < 0.12) continue;
      const s = clamp(d * 0.66, 5, 20) * (0.7 + 0.75 * r());
      if (got.some(g => Math.hypot(g[0] - u, g[1] - v) < (g[2] + s) * 0.66)) continue;
      got.push([u, v, s, d]);
    }
    for (const [u, v, s, d] of got) {
      const k = Math.min(d, 34),
        z = Math.sqrt(k * (68 - k)) * E * 0.95;
      B.push([U(u) + (r() - 0.5) * 0.12, V(v) + (r() - 0.5) * 0.1, Math.max(0, z - s * E * 0.5) + 0.07 * (r() - 0.3), s * E * 1.12, 0.94]); // prettier-ignore
      if (d > 9 && r() < 0.5) B.push([U(u), V(v), -Math.max(0, z - s * E * 0.5), s * E * 1.3, 0.9]);
    }
    // puffs that well out over its edge: a cloud keeps to no line
    const rim = [];
    for (let v = 2; v < PX - 2; v += 2) for (let u = 2; u < PX - 2; u += 2) if (at(u, v) > 0 && at(u, v) < 2.6) rim.push([u, v]); // prettier-ignore
    for (let i = 0; i < 34 && rim.length; i++) {
      const [u, v] = rim[(r() * rim.length) | 0],
        a = Math.atan2(V(v) - 0.75, U(u));
      B.push([U(u) + Math.cos(a) * 0.02, V(v) + Math.sin(a) * 0.02, (r() - 0.6) * 0.4, 0.06 + 0.17 * r() * r(), 0.85]);
    }
    // what it leans out of: a bank of dirty cloud, much wider than itself, higher behind it and drawn out down the wind
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + r() * 0.3,
        k = 0.6 + 0.4 * r();
      B.push([0.18 + Math.cos(a) * k * 1.25, 0.05 + 0.1 * r(), Math.sin(a) * k * 0.6 - 0.12, 0.2 + 0.13 * r(), 0.56]);
    }
    for (let i = 0; i < 12; i++) {
      const u = r() * 2 - 1;
      B.push([0.22 + u * 0.95, 0.18 + 0.34 * r() * (1 - u * u * 0.6), -0.34 - 0.2 * r(), 0.24 + 0.14 * r(), 0.8]);
    }
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      B.push([1.25 + 0.75 * u, 0.12 + 0.12 * u * u + 0.03 * r(), -0.1 + 0.1 * r(), 0.19 * (1 - 0.75 * u), 0.55]);
    }
    for (let i = 0; i < 5; i++) B.push([-1.05 - 0.13 * i, 0.09 + 0.03 * i, 0.05, 0.13 - 0.02 * i, 0.6]);
    // (and of the picture only the large of it is kept: a few dozen dots, that run into one another)
    const soft = document.createElement("canvas"),
      few = document.createElement("canvas");
    few.width = few.height = 30;
    soft.width = soft.height = 60;
    const y = few.getContext("2d"),
      z1 = soft.getContext("2d");
    y.imageSmoothingQuality = z1.imageSmoothingQuality = "high";
    y.drawImage(cv, 0, 0, 30, 30);
    z1.drawImage(few, 0, 0, 60, 60);
    return { face: soft, own, shape: B3CloudShapes.heap(B, -0.05) };
  };
  const kit = who => {
    let q = KIT.get(who);
    if (q) return q.ready ? q : null;
    KIT.set(who, (q = { ready: false, id: who }));
    const u = H.known(who) && H.head(who, PX);
    if (!u) return null;
    const i = new Image();
    i.onload = () => Object.assign(q, look(i, 5 + who.length * 7), { ready: true });
    i.src = u;
    return null;
  };
  // ---- which are up there just now: {who, x, y, z, k: how large, there, torn, n}
  const sky = eye => {
    const t = now(),
      L = [];
    if (shown) {
      L.push({ who: shown.who, c: shown.c, x: shown.at[0], y: 150, z: shown.at[1], k: 270, there: 1, torn: 0, n: 0 });
      return L;
    }
    for (const [id, q] of homes)
      if (Math.hypot(q.x - eye[0], q.z - eye[2]) < 3000) L.push({ id, who: q.who, c: q.c, x: q.x, y: q.y, z: q.z, k: q.k, there: 1, torn: 0.62 * (q.open || 0), dark: 0.74 * (1 - (q.open || 0)), n: 20 + id.length }); // prettier-ignore
    const names = there || (there = Object.keys(SET).filter(n => n !== "storm" && H.known(n)));
    if (!names.length) return L;
    for (let n = 0; n < PLACES; n++) {
      const a = t / LONG + n * 0.37,
        g = Math.floor(a),
        u = a - g,
        h = (g % 9973) * 5.1 + n * 17.3,
        way = hash(h + 1) * TAU,
        d = 900 + (H.wide() * 0.7 - 900) * Math.sqrt(hash(h + 2)),
        // (they go with the wind, like all that is up there)
        x = Math.cos(way) * d + (u - 0.5) * LONG * 1.4,
        z = Math.sin(way) * d + (u - 0.5) * LONG * 0.6,
        // (not every place has one every time: they are to be met with, and not to be always about)
        much =
          hash(h + 6) > 0.5
            ? 0
            : sm(0, 0.16, u) * (1 - sm(0.86, 1, u)) * sm(420, 900, Math.hypot(x - CLOUDS.at.x, z - CLOUDS.at.z));
      if ([...homes.values()].some(q => Math.hypot(q.x - x, q.z - z) < 900)) continue;
      if (much < 0.04 || Math.hypot(x - eye[0], z - eye[2]) > 3000) continue;
      L.push({ who: names[Math.floor(hash(h + 3) * names.length)], x, y: 175 + 50 * hash(h + 4), z, k: 190 + 80 * hash(h + 5), there: much, torn: 0.8 * (1 - much), n: n + 1 }); // prettier-ignore
    }
    return L;
  };
  // how brightly it is lit, 0 to 1: up at once, a while, and slowly down. One light each time, nothing flickers
  const lit = q => {
    const t = now(),
      a = t / STRIKE + q.n * 0.41,
      g = Math.floor(a),
      up = s => (s < 0 ? 0 : s < 0.12 ? s / 0.12 : s < 0.5 ? 1 : Math.exp(-(s - 0.5) * 1.7));
    const k = hash(g * 3.3 + q.n) < 0.62 ? up((a - g) * STRIKE) : 0;
    return (
      Math.max(k, shown ? up(T - flash) : 0, q.id ? up(T - (flashes.has(q.id) ? flashes.get(q.id) : -9)) : 0) *
      (quietly.matches ? 0.5 : 1)
    );
  };
  // (one over an island turns to whoever comes, slowly, and not at all for somebody below it: a roof that went round with one would make one giddy)
  let turnT = 0;
  const turns = (q, d, eye) => {
    const to = Math.atan2(eye[0] - q.x, eye[2] - q.z);
    if (!turned.has(q.id)) turned.set(q.id, to);
    const a = turned.get(q.id),
      off = to - a - TAU * Math.round((to - a) / TAU);
    if (d > 620) turned.set(q.id, a + Math.max(-1, Math.min(1, off)) * Math.min(1, (T - turnT) * 0.35));
    turnT = T;
    return turned.get(q.id);
  };
  return {
    SET,
    homes,
    start: h => (H = h),
    tick: dt => {
      T += dt;
      // They bring weather of their own: the sky goes grey about them and other clouds gather. No rain, and little wind
      const e = H.view()[0];
      let g = 0;
      about = sky(e);
      for (const q of about) g = Math.max(g, q.there * (q.dark === undefined ? 1 : q.dark / 0.74) * (1 - sm(480, 1250, Math.hypot(q.x - e[0], q.z - e[2])))); // prettier-ignore
      gloom += (g - gloom) * (1 - Math.exp(-dt * 0.5));
    },
    // how grey it is for one of them, 0 to 1
    get gloom() {
      return gloom;
    },
    // which one a cloud there would be drawn to: [x, z, how far off, how strongly 0 to 1], or null
    pull: (x, z) => {
      let best = null;
      for (const q of about) {
        const d = Math.hypot(q.x - x, q.z - z),
          k = q.there * (1 - sm(620, 1350, d));
        if (k > 0.02 && (!best || k > best[3])) best = [q.x, q.z, d, k];
      }
      return best;
    },
    scene: s => {
      const C = s.clouds;
      if (!C) return;
      const eye = s.cam.eye,
        out = [];
      let most = null;
      for (const q of sky(eye)) {
        const K = kit(q.who);
        if (!K) continue;
        const d = Math.hypot(q.x - eye[0], q.z - eye[2]),
          near = q.id ? 1 : sm(260, 520, d); // (from right below it is only cloud, and it opens; but one over an island is its roof)
        if (near < 0.03) continue;
        const l = lit(q) * near,
          c = q.c || SET[q.who] || K.own,
          // (it looks at whoever looks at it: so it is somebody from every island)
          yaw = q.id ? turns(q, d, eye) : Math.atan2(eye[0] - q.x, eye[2] - q.z) + 0.1 * Math.sin(now() * 0.05 + q.n),
          g = 0.5 + 0.5 * q.there;
        out.push({ id: K.id, shape: K.shape, face: K.face, wide: WIDE, at: [q.x, q.y, q.z], k: q.k * g, tall: q.k * g * (1 + 0.04 * Math.sin(now() * 0.07 + q.n)), yaw, dark: q.dark === undefined ? 0.68 : q.dark, torn: clamp(q.torn + 0.7 * (1 - near)), lit: l, c }); // prettier-ignore
        if (l > 0.02 && (!most || l / d > most.w)) most = { w: l / d, l, c, d, n: q.n };
      }
      if (out.length) C.looms = out;
      for (const q of homes.values()) if (q.bolt && !C.bolt) C.bolt = q.bolt;
      if (!most) return;
      // and what lies below has a little of its light
      const f = most.l * 0.16 * (1 - sm(500, 1900, most.d)),
        E = s.env;
      if (f > 0.004) s.env = Object.assign({}, E, { sky: E.sky.map((v, i) => v + most.c[i] * f), gnd: E.gnd.map((v, i) => v + most.c[i] * f * 0.4) }); // prettier-ignore
      const beat = Math.floor(now() / STRIKE + most.n * 0.41) * 8 + most.n;
      if (most.l > 0.9 && beat !== rumbled) {
        rumbled = beat;
        if (most.d < 1700) setTimeout(() => H.thunder(0.55 * (1 - most.d / 1900)), Math.min(4500, most.d * 3.2));
      }
    },
    // for a script: that one, over there, with lightning of that colour (or their own); without a name all goes on by itself
    show: (who, c) => {
      if (!who) return void (shown = null);
      const [e, yaw] = H.view();
      shown = { who, c: c || null, at: [e[0] - Math.sin(yaw) * 900, e[2] - Math.cos(yaw) * 900] };
      kit(who);
    },
    // (a name: that of one over an island)
    flash: id => (id ? flashes.set(id, T) : (flash = T)),
    // is there one over an island thereabouts, that other clouds are to leave room for?
    room: (x, z) => {
      for (const q of about) if (Math.abs(q.x - x) < 480 && Math.abs(q.z - z) < 480) return true;
      return false;
    },
    known: who => H.known(who),
    get ready() {
      return [...KIT.values()].filter(q => q.ready).map(q => q.id);
    },
  };
})();
