// The isles: a small game to leave running. Six islands in one sea (land.js), friends who live on the first, a boat, a line in the water, and visitors for whoever puts something nice out. Nothing is ever lost, hungry or late. The walking, the drawing and the camera are area.js's; this is what happens.
// Everything said and everything there is stands in words.js. Kept in the browser (localStorage, "isles1"), or in a file. For a script: ISLES.g (what is going on), ISLES.api.sim(seconds). Author: wingnut.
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
    name = n => W.names[n] || MADE.called(n) || n,
    cap = s => s.replace(/^./, c => c.toUpperCase()),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let A = null,
    B = null,
    T = 0,
    last = null,
    quiet = 0,
    kept = true;
  // ---- what is kept
  const KEY = "isles1",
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
    });
  let S = fresh();
  const load = () => {
    try {
      const t = localStorage.getItem(KEY);
      if (t) S = Object.assign(fresh(), JSON.parse(t));
    } catch (e) {
      kept = false;
    }
  };
  const keep = () => {
    if (!A) return;
    S.last = Date.now();
    const m = A.st.me;
    S.at = g.aboard || WYRM.up ? null : [m.x, m.z];
    S.boat = [boat.x, boat.z, boat.yaw, boat.kind];
    S.fleet = fleet.map(o => [o.x, o.z, o.yaw, o.kind]);
    if (!N.visiting()) S.put = putOut();
    for (;;)
      try {
        localStorage.setItem(KEY, JSON.stringify(S));
        kept = true;
        return;
      } catch (e) {
        if (S.album.length > 4 && /quota/i.test(e.name + e.message)) {
          S.album.shift();
          continue;
        }
        kept = false;
        return;
      }
  };
  const putOut = () =>
    A.st.props.filter(p => !p.fixed).map(p => [p.name, +p.x.toFixed(1), +p.z.toFixed(1), p.size, +p.yaw.toFixed(2)]);
  const log = t => {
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
      go: [21, 31],
      turn: 1.5,
      zoom: 1.6,
      cast: 15,
      aft: 10,
      lamps: [[0, 7.5, 14.6]],
      helm: [0, 2.4, Math.PI, "bench", 1.75],
      seats: [
        [0, -7.4, 0, "bench", 1.75],
        [0, 7.2, 0, "", 2.3],
      ],
    },
    sloop: {
      name: "the sloop",
      long: 34,
      wide: 11.5,
      room: 16,
      draught: 4.6,
      go: [38, 58],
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
  };
  const afloat = (kind, x, z, yaw) => ({ kind, x, z, yaw, v: 0, tr: 0, live: {} });
  // boat: the one I took last. fleet: my others, where I left them
  const fleet = [],
    boat = { kind: "rowboat", x: 0, z: 0, yaw: 0, v: 0, tr: 0, live: {}, wake: [], far: 0 },
    fits = (x, z, k) => {
      const R = SHIPS[k].room;
      if (!deep(x, z)) return false;
      if (!R) return true;
      for (let j = 0; j < 10; j++)
        if (I.h(x + Math.sin(j * 0.628) * R, z + Math.cos(j * 0.628) * R) > -4.2) return false;
      return !I.L.some(i => {
        const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
          v = (x - i.x) * i.dz - (z - i.z) * i.dx;
        return u > i.r * 0.84 && u < i.end + 6 + R * 0.45 && Math.abs(v) < 5 + R * 0.6;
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
  // each of my others at its mooring: the sloop off the end of the stage at home, the brigantine at Pinewood, for whoever gets there
  const moor = (k, i, side) => {
    let u = i.end + 14;
    for (; u < i.end + 60 && !fits(i.x + i.dx * u - i.dz * side, i.z + i.dz * u + i.dx * side, k); u += 2);
    return afloat(k, i.x + i.dx * u - i.dz * side, i.z + i.dz * u + i.dx * side, Math.atan2(i.dx, i.dz) + Math.PI / 2);
  };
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
      const t = outside();
      // (slept through some of it: till the hour outside goes on by itself)
      if (g.slept && g.slept[0] !== t) g.slept = null;
      return g.slept ? g.slept[1] : t;
    },
    outside = () => {
      const q = S.clock === "quick" ? ((T / 900) * 24 + 9) % 24 : new Date().getHours() + new Date().getMinutes() / 60;
      return q < 5.5 || q >= 21.5 ? "night" : q < 7.5 || q >= 19.5 ? "dusk" : q >= 17 ? "eve" : "day";
    },
    HOUR = { day: "daytime", eve: "evening", dusk: "dusk", night: "night" };
  const lies = x => I.at(x.x, x.z, 1.6),
    dark = () => g.tod === "night" || g.tod === "dusk";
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
    const el = document.createElement("div");
    el.className = "say" + (bang ? " bang" : "");
    el.textContent = text;
    $("says").append(el);
    g.says.push({ b, el, t: secs });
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
    toastT = img ? 6 : 4.5;
  };
  // ---- getting about
  // (what is put out and is soft, or no higher than a knee, is walked through)
  const SOFT = new Set([
    "log",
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
  const land = (x, z) => A.high(x, z, 10),
    open = (b, x, z) => !A.blocked(Object.assign({}, b, { x: 1e6, z: 1e6, y: 10 }), x, z) && I.h(x, z) > SEA + 0.4;
  const onDock = (i, x, z) => {
      const u = (x - i.x) * i.dx + (z - i.z) * i.dz,
        v = (x - i.x) * i.dz - (z - i.z) * i.dx;
      return u > i.r * 0.84 && Math.abs(v) < 5;
    },
    root = i => [i.x + i.dx * i.r * 0.74, i.z + i.dz * i.r * 0.74];
  const some = (b, i, k = 0.7) => {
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
    const a0 = Math.atan2(dx, dz),
      clear = (a, r) => r > l + 1 || !A.blocked(b, b.x + Math.sin(a) * r, b.z + Math.cos(a) * r),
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
    if (b.slow > 0.6 || b.since > 7 || b.long > 45) {
      b.since = 0;
      b.best = 1e9;
      b.slow = b.long = 0;
      b.path = b.then = null;
      b.job = null;
      b.side = 0;
      const [u, v] = some(b, b.isle, 0.6);
      if (Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) > 60) [b.x, b.z] = [u, v];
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
    homeOf = b => I.L.find(i => i.id === W.homes[b.name]) || HOME,
    seat = k => {
      const a = (k / 6) * TAU + 0.9;
      return [Math.sin(a) * 11, Math.cos(a) * 11];
    },
    free = b => !b.hold && !b.talk && !g.crew.includes(b);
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
  const begin = b => {
    const k = (b.job = choose(b)),
      i = b.isle;
    b.t = rnd(16, 46);
    b.look = undefined;
    if (k === "walk")
      send(b, some(b, i), () => {
        b.t = rnd(3, 9);
        if (Math.random() < 0.3) pose(b, one(["think", "wave", "cheer"]));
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
  const talk = (a, b) => {
    const L = one(W.talks.filter(t => !told.includes(t)) || W.talks) || one(W.talks);
    told.push(L);
    if (told.length > 70) told.shift();
    a.talk = b.talk = { a, b, L: L.slice(), k: 0, t: 0.6 };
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
      (!q.winter || WINTER.on()) &&
      q.at.includes(i.like || i.id) &&
      (!q.on || q.on.includes(tod)) &&
      putOn(i) >= q.need;
  const shore = i => {
    for (let n = 0; n < 60; n++) {
      const a = rnd(TAU),
        x = i.x + Math.cos(a) * i.r * 0.8,
        z = i.z + Math.sin(a) * i.r * 0.8;
      if (I.h(x, z) > SEA + 0.6 && Math.hypot(x - A.st.me.x, z - A.st.me.z) > i.r * 0.7) return [x, z];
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
  const guest = (b, dt) => {
    A.settle(b, dt);
    b.stay -= dt;
    const near = dist(b, A.st.me);
    if (near < 40 && !g.aboard && !WYRM.up) met(b);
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
      if (!open(b, ...to)) to = some(b, b.isle, 0.5);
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
    const L = W.things.filter(t => !S.have[t.id]);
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
      if (m.n === 1 || Math.random() < 0.25) {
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
  const pick = (where, skill) => {
    const i = I.L.find(i => i.id === where),
      at = (i && i.like) || where; // (off an island somebody made, what bites is what bites off the one it is like)
    const L = W.fish.filter(f => (!f.at || f.at.includes(at)) && (!f.on || f.on.includes(g.tod))),
      w = f => (f.w < 10 && skill ? f.w * 1.8 : f.w);
    let r = rnd(L.reduce((s, f) => s + w(f), 0));
    for (const f of L) if ((r -= w(f)) <= 0) return f;
    return L[0];
  };
  const cast = b => {
    const q = water(b, [b.yaw, b.yaw + 0.4, b.yaw - 0.4]);
    if (!q) {
      b.job = null;
      return;
    }
    b.fishing = { b, phase: "cast", t: 0, at: [q[1], q[2]], live: {} };
    pose(b, "fish");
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
      if (L.t > 1.1) {
        to("wait");
        L.wait = rnd(me ? 9 : 22, me ? 28 : 70) / g.quick;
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
      if (L.struck || L.t > 2.4) {
        L.f = pick(b.deck && !lies(b) ? "sea" : (lies(b) || { id: "sea" }).id, L.struck);
        if (me && !L.struck && Math.random() < 0.12) {
          to("wait");
          L.wait = rnd(7, 18) / g.quick;
          say(b, one(["Ah. Nearly.", "It'll be back.", "Slippery."]));
          return;
        }
        L.cm = Math.round(
          L.f.cm[0] + (L.f.cm[1] - L.f.cm[0]) * Math.min(1, Math.pow(Math.random(), 1.6) + (L.struck ? 0.2 : 0)),
        );
        L.bonus = L.struck;
        L.struck = false;
        to("reel");
        pose(b, "reel");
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
      pose(b, "fish");
    }
  };
  const landed = L => {
    const f = L.f,
      b = L.b,
      me = b === A.st.me,
      r = S.fish[f.id] || (S.fish[f.id] = { n: 0, best: 0, first: Date.now() }),
      isNew = !r.n;
    r.n++;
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
    const i = one(I.L.filter(i => i !== g.isle)),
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
    Math.hypot(x, z) < I.edge - 14 &&
    !I.L.some(i => onDock(i, x, z) && (x - i.x) * i.dx + (z - i.z) * i.dz < i.end + 6);
  // (whose boat I am in: mine, or that of a friend I sit with)
  const ship = () => (g.riding === null ? boat : N.boat(g.riding) || boat);
  const hull = (o = boat) => {
    const s = Math.min(1, Math.abs(o.v) / 32),
      q = 12 / SHIPS[o.kind].long;
    return A.b3.trs(
      [o.x, SEA - SHIPS[o.kind].draught + Math.sin(T * 1.3) * 0.2 + s * 0.3, o.z],
      o.yaw,
      [1, 1, 1],
      (Math.sin(T * 1.1) * 0.018 - s * 0.05) * q,
      (Math.sin(T * 0.8 + 1) * 0.03 - o.tr * 0.07) * Math.min(1, q * 1.6),
    );
  };
  const place = (b, x, z, rel, o = boat, y = 2) => {
    b.ship = o;
    b.deck = A.b3.mm(hull(o), A.b3.trs([x, y, z], rel, [b.k, b.k, b.k]));
    b.x = o.x;
    b.z = o.z;
    b.y = SEA + y - SHIPS[o.kind].draught;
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
          .filter(o => !o.guest && !o.fishing && dist(o, m) < (k === "rowboat" ? 32 : 75))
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
    if (o0 && o0 !== boat) take(o0);
    stow();
    rest(m);
    m.act = "";
    m.actK = 0;
    g.aboard = true;
    const C = near4(m).sort((a, b) => b.size - a.size);
    C.forEach((o, i) => {
      takeOn(o);
      o.berth = i === C.length - 1 && C.length > 2 ? 2 : i < 2 ? i : i + 1;
      o.mut = 3 + i * 9;
    });
    g.crew = C;
    g.banter = null;
    g.chatT = 14;
    if (C.length) log("Out in the boat with " + names(C) + ".");
    if (!S.firsts["took_" + boat.kind]) {
      S.firsts["took_" + boat.kind] = 1;
      if (boat.kind === "brigantine") log("Found the brigantine.");
    }
    boat.from = g.isle;
    boat.far = 0;
    A.st.zoom *= g.zk = SHIPS[boat.kind].zoom;
    if (!S.firsts.sail) {
      S.firsts.sail = 1;
      toast("Point where you want to go. Pull up near any shore to get off.", null, "Off we go");
    }
  };
  // a seat in a friend's boat
  const join = p => {
    const m = A.st.me;
    stow();
    rest(m);
    m.act = "";
    m.actK = 0;
    g.aboard = true;
    g.riding = p.id;
    boat.from = g.isle;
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
            !A.blocked(Object.assign({}, m, { x: 1e6, z: 1e6, y: 10 }), x, z)) ||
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
    const i = (g.isle = I.at(p[0], p[1], 1.8) || g.isle),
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
    touchdown(i, boat.from);
    A.st.vis = 0;
    keep();
  };
  const sail = (dx, dz, run, dt) => {
    const l = Math.min(1, Math.hypot(dx, dz)),
      on = l > 0.12 && !g.line,
      Q = SHIPS[boat.kind],
      deep = (x, z) => fits(x, z, boat.kind);
    let d = 0;
    if (on) {
      d = A.turn(Math.atan2(dx, dz) - boat.yaw);
    }
    boat.v +=
      ((on ? Q.go[run ? 1 : 0] * l * (0.35 + 0.65 * Math.max(0, Math.cos(d))) : 0) - boat.v) *
      (1 - Math.exp(-dt * (on ? 1.4 : 0.9)));
    boat.tr += ((on ? A.clamp(d * 1.9, -Q.turn, Q.turn) : 0) - boat.tr) * (1 - Math.exp(-dt * 4));
    boat.yaw += boat.tr * dt;
    const s = boat.v * dt,
      x = boat.x + Math.sin(boat.yaw) * s,
      z = boat.z + Math.cos(boat.yaw) * s,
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
      ...[...N.people.values()].filter(p => p.ship.to).map(p => p.ship),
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
    if (boat.v > 7 && (boat.wt = (boat.wt || 0) - dt) < 0) {
      boat.wt = 0.09;
      boat.wake.push([boat.x - Math.sin(boat.yaw) * Q.aft, boat.z - Math.cos(boat.yaw) * Q.aft, 0, boat.yaw, Q.wide]);
    }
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
      if (!g.aboard) return;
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
    }
    if (!about) {
      const w0 = m.yaw;
      A.go(m, 0, 0, false, dt);
      m.yaw = m.want = w0;
    }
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
      if (g.banter) continue;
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
    } else if (g.crew.length > 1 && (g.chatT -= dt) < 0) {
      const [p, q] = g.crew.slice().sort(() => Math.random() - 0.5),
        L = one(W.talks.filter(t => !told.includes(t)) || []) || one(W.talks);
      told.push(L);
      g.banter = p.talk = q.talk = { a: p, b: q, L: L.slice(), k: 0, t: 0.4 };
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
    pose(m, "fish");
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
  const offer = () => {
    const m = A.st.me,
      o = {},
      w = !g.line && !g.aboard && WYRM.offer();
    if (WYRM.up) return { act: w, fish: ["Breathe fire", WYRM.fire] };
    if (g.aboard) {
      const f =
        DECK.at &&
        !DECK.at.climb &&
        !g.line &&
        g.crew.find(b => b.deck && Math.hypot(b.deck[12] - m.x, b.deck[13] - m.y, b.deck[14] - m.z) < 11);
      if (f) o.act = ["Talk to " + name(f.name), () => hello(f)];
      else if (!g.line && !(DECK.at && (DECK.at.climb || DECK.at.nest)) && ashore()) o.act = ["Go ashore", alight];
      o.fish = !g.line && ship().v < 26 && !(DECK.at && (DECK.at.climb || DECK.at.nest)) ? ["Fish", fishing] : null;
      o.deck = DECK.offer();
    } else if (INDOORS.inside) {
      const f = A.st.herd
        .filter(b => b.inn && b.act !== "sleep" && dist(b, m) < 14)
        .sort((a, b) => dist(a, m) - dist(b, m))[0];
      o.act = INDOORS.offer() || (f ? ["Talk to " + name(f.name), () => hello(f)] : null);
    } else {
      const f = A.st.herd
        .filter(b => dist(b, m) < (b.guest ? 19 + b.r : 13) && !(b.act === "sleep"))
        .sort((a, b) => dist(a, m) - dist(b, m))[0];
      if (g.dig && dist(g.dig, m) < 9) o.act = ["Dig here", dig];
      else if (w && !(f && dist(f, m) < dist(WYRM.b, m) * 0.5)) o.act = w;
      else if (!g.line && SHELLS.offer()) o.act = SHELLS.offer();
      else if (!g.line && WINTER.offer()) o.act = WINTER.offer();
      else if (!g.line && atTable()) o.act = ["Play cards", CARDS.sit];
      else if (!g.line && N.seat()) {
        const p = N.seat();
        o.act = ["Get in with " + p.who, () => join(p)];
      } else if (!g.line && byMe(m))
        o.act = [
          ((k, C) =>
            (k === "rowboat" ? "Row out" : "Sail " + SHIPS[k].name) +
            (C.length > 3 ? " with everybody" : C.length ? " with " + names(C) : ""))(
            byMe(m).kind,
            near4(m, byMe(m).kind),
          ),
          board,
        ];
      else if (f && !g.line) o.act = [f.guest ? "Say hello" : "Talk to " + name(f.name), () => hello(f)];
      if (
        !g.line &&
        water(
          m,
          [0, 1, 2, 3, 4, 5, 6, 7].map(k => m.yaw + k * 0.785),
        )
      )
        o.fish = ["Fish", fishing];
      else if (!g.line && WINTER.throws()) o.fish = WINTER.throws();
    }
    if (g.line) o.fish = g.line.phase === "bite" ? ["Pull!", fishing, "bite"] : ["Stop fishing", fishing];
    return o;
  };
  // somebody (m: me, or a friend over) says hello to b. True: the first time in a while
  const greet = (b, m) => {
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
      first && Math.random() < 0.5
        ? fresh1(W.lines.hello)
        : lineOf(b, b.act === "sit" && b.isle === HOME ? "fire" : ""),
    );
    return first;
  };
  const hello = b => {
    const m = A.st.me;
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    if (b.guest) met(b);
    let first;
    if (N.visiting()) {
      N.hello(b);
      first = !b.guest && !(T - (b.greeted || -999) < 90);
      b.greeted = T;
    } else if ((first = greet(b, m))) bond(m, b, 2);
    if (first) {
      A.strike(m, "wave");
      g.waved = 2.2;
    }
  };
  // whoever goes one way for a second breaks into a run by himself
  let going = 0;
  let now = {};
  const buttons = () => {
    const o = offer();
    for (const k of ["act", "fish", "deck"]) {
      const e = $(k),
        q = o[k];
      e.hidden = !q;
      if (q && e.dataset.t !== q[0]) {
        e.dataset.t = q[0];
        e.textContent = q[0];
        const h = document.createElement("kbd");
        h.textContent = { act: "E", fish: "F", deck: "R" }[k];
        e.append(h);
        e.classList.toggle("bite", q[2] === "bite");
      }
    }
    now = o;
    $("call").hidden = g.aboard || !!g.line || !WYRM.calls();
    $("wings").hidden = !WYRM.up;
    $("mood").hidden = g.aboard || WYRM.up || !!g.line;
  };
  const press = k => {
    quiet = 0;
    const q = now[k];
    if (q) {
      SOUND.pop();
      q[1]();
      buttons();
    }
  };
  // ---- pictures
  const wish = c => {
    if (!g.shot) g.shot = { c, t: 0.9 };
  };
  const snap = c => {
    SOUND.shutter();
    S.album.push([A.cv.toDataURL("image/png"), c, Date.now()]);
    while (S.album.length > 14)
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
    // as: colours of its own {pal, key}, for somebody who is still being made
    portrait = (n, px, turn, as) => {
      const K = A.kindOf(n),
        cv = A.cv,
        w = cv.width,
        h = cv.height,
        wd = Math.max(K.hi + K.up, (K.fr - K.bk) * 1.02, K.wd * 2),
        fish = /^f_/.test(n) && !/boot|bottle|moon/.test(n),
        yaw = turn !== undefined ? turn : fish ? -1.15 : -0.5,
        d = (wd / 2 / Math.tan(0.1)) * 1.08,
        to = [(Math.sin(yaw) * (K.fr + K.bk)) / 2, K.hi / 2 + K.up, (Math.cos(yaw) * (K.fr + K.bk)) / 2];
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
  const vessel = (who, o) =>
    Object.assign(
      thing(
        who,
        o.kind,
        hull(o),
        o.live,
        { soft: 0.8 },
        o.kind === "rowboat" ? [(T * 2.6) % TAU, Math.min(1, Math.abs(o.v) / 8)] : [0, 0],
      ),
      { whole: o.kind === "rowboat" },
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
  const HANDS = new Map(),
    hands = m => {
      let H = HANDS.get(m.name);
      if (!H) {
        const D = HD_MONS[m.name],
          P = monModel(m.name).parts;
        HANDS.set(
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
      return [0, 1, 2].map(a => (o[0][a] + o[1][a]) / 2);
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
          ? t < 0.45
            ? -0.5 + Math.max(0, t) * 0.4
            : 0.95 - Math.max(0, 0.75 - t) * 2.2
          : p === "reel"
            ? 0.3 + 0.08 * Math.sin(t * 14)
            : p === "show"
              ? 0.15
              : p === "bite"
                ? 0.95 + 0.1 * Math.sin(t * 26)
                : 0.8 + 0.02 * Math.sin(T * 1.1);
    const R = V.mm(V.trs(h, yaw, [k, k, k], tip), V.trs([0, -2.2, 0], 0, [1, 1, 1]));
    s.mons.push(thing("rod" + b.id, "rod", R));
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
    } else if (p === "bite") {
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
    for (let i = 1; i <= 6; i++) {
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
  const rings = [];
  const ripple = p => {
    if (rings.length < 24) rings.push([p[0], p[2], 0]);
    SOUND.plop(p[0], p[2]);
  };
  // ---- the frame: what area.js does not know of
  const scene = (s, t) => {
    const V = A.b3,
      out = new B3FX.Out(),
      st = A.st;
    last = s.cam;
    // (the shader has room for eight shores: the nearest)
    const eye = st.free ? { x: st.free.eye[0], z: st.free.eye[2] } : st.me;
    if (I.L.length > 8)
      s.env = Object.assign({}, s.env, {
        isles: I.L.slice()
          .sort((a, b) => dist(a, eye) - a.r - dist(b, eye) + b.r)
          .slice(0, 8)
          .map(i => [i.x, i.z, i.r, i.p]),
      });
    for (const o of [boat, ...(N.visiting() ? [] : fleet)])
      if (dist(o, st.me) < 420) {
        s.mons.push(vessel(o === boat ? "boat" : "boat_" + o.kind, o));
        if (dark() && dist(o, st.me) < 200)
          for (const q of SHIPS[o.kind].lamps)
            out.lamp(
              V.at(hull(o), q),
              o.kind === "rowboat" ? 28 : 32,
              [1, 0.78, 0.42],
              o.kind === "rowboat" ? 0.6 : 0.42,
            );
      }
    // Ember Rock: light from the crater, sparks and smoke over it
    {
      const i = I.L.find(i => i.id === "ember");
      if (dist(i, st.me) < 330) {
        const y = 14;
        if (dist(i, st.me) < 210)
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
      if (dark() && Math.hypot(x - st.me.x, z - st.me.z) < 130)
        out.lamp(
          [x, I.h(x, z) + y, z],
          far,
          c,
          0.9 + 0.12 * Math.sin(T * (id === "pine" ? 9 : 0.8)) * Math.sin(T * 5.3),
        );
    }
    // now and then a star falls
    if (g.tod === "night") {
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
    WEATHER.scene(s, out);
    WINTER.scene(s, out);
    WILD.scene(s, out);
    SHELLS.scene(s, out);
    // no sea inside the nearest rowboats
    s.dry = [boat, ...(N.visiting() ? [] : fleet), ...[...N.people.values()].filter(p => p.ship.to).map(p => p.ship)]
      .filter(o => o.kind === "rowboat")
      .sort((a, b) => dist(a, st.me) - dist(b, st.me))
      .slice(0, 4)
      .map(o => [o.x, o.z, o.yaw, SEA - hull(o)[13]]);
    {
      const i = I.L.find(i => i.id === "loose");
      if (i && dist(i, st.me) < 460) {
        const [x, z] = I.from(i, [I.MILL[0] + 6.6, I.MILL[1]]),
          y = I.h(...I.from(i, I.MILL)) + I.HUB;
        s.mons.push(
          thing(
            "vane",
            "vane",
            V.mm(V.trs([x, y, z], Math.atan2(i.dx, i.dz), [1, 1, 1], 0, T * 0.42), V.trs([0, -21, 0], 0, [1, 1, 1])),
          ),
        );
        if (dist(i, st.me) < 230) {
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
    for (const L of [g.line, ...st.herd.map(b => b.fishing), ...N.scene(s)])
      if (L) {
        const m = s.mons.find(m => m.who === L.b.id);
        if (m && (L.b === st.me || dist(L.b, st.me) < 220)) tackle(s, m, L, out);
      }
    if (Math.hypot(st.me.x, st.me.z) < 230) {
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
    if (dist(TABLE, st.me) < 120) {
      const y = land(TABLE.x, TABLE.z) + 8;
      for (const [x, z, w, c] of [
        [-1.7, 0.5, 0.3, 1],
        [0.3, 1.3, -0.2, 1],
        [1.1, -1.5, 0.7, 1],
        [-0.6, -2, -0.5, 0],
        [2.7, 0.8, 0, 2],
        [3.2, -0.3, 1, 2],
      ])
        out.solid(
          "ball",
          V.trs([TABLE.x + x, y, TABLE.z + z], w, c === 2 ? 0.42 : [0.8, 0.09, 1.15]),
          c === 2 ? [1, 0.72, 0.66, 1] : c ? [1, 0.99, 0.94, 1] : [0.2, 0.55, 0.43, 1],
          c === 2 ? [0.8, 0.5, 0.5, 1] : c ? [0.85, 0.82, 0.76, 1] : [0.12, 0.36, 0.28, 1],
        );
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
    // the wake: two edges that part, and what the keel churned up between them
    boat.wake.forEach(w => {
      const q = w[2] / 3.4,
        b = w[4] || 5,
        c = Math.cos(w[3]),
        s = Math.sin(w[3]),
        // (each patch keeps its own size and place as it ages)
        n = w[5] === undefined ? (w[5] = Math.random() * 99) : w[5],
        foam = (u, v, size, a) =>
          out.dot(
            [w[0] + c * u + s * v, SEA + 0.25, w[1] - s * u + c * v],
            size * (0.17 * b - 0.15),
            [0.93, 0.99, 1],
            a,
            {
              lie: 1,
              s: 1,
            },
          );
      for (const e of [-1, 1])
        for (const k of [0, 1])
          foam(
            e * (b * 0.5 + q * (2 + b * 1.2)) + Math.sin(n + e * 3 + k * 5) * (0.5 + q * 2),
            Math.sin(n * 3 + k * 2 + e) * 2.6,
            (0.95 - 0.35 * k) * (1 - q * 0.7),
            0.8 * (1 - q),
          );
      if (q < 0.6)
        for (const k of [0, 1, 2])
          foam(
            Math.sin(n * 5 + k * 2.1) * b * 0.5,
            Math.sin(n * 7 + k * 4) * 3,
            (1.25 - 0.3 * k) * (1 - q),
            0.75 * (1 - q / 0.6),
          );
    });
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
    if (dark() && !(WINTER.on() && !(g.isle && g.isle.id === "lantern"))) {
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
    const fx = s.fx || { p: new Float32Array(0), n: 0, solids: [] },
      p = new Float32Array((fx.n + out.n) * 16);
    p.set(fx.p.subarray(0, fx.n * 16));
    p.set(out.p.slice(0, out.n * 16), fx.n * 16);
    s.fx = { p, n: fx.n + out.n, solids: fx.solids.concat(out.solids) };
    s.lamps = out.lamps.concat(s.lamps || []).slice(0, 4);
  };
  // out at sea, and in the air, each island has its name over it
  const TOPS = { hearth: 26, palm: 27, pine: 44, ember: 34, lantern: 30, loose: 44 },
    SIGNS = [];
  const signs = () => {
    if (!SIGNS.length)
      for (const i of I.L) {
        const e = el("div", "tag isle", i.name);
        e.style.visibility = "hidden";
        $("says").append(e);
        SIGNS.push({ i, el: e, far: 620, b: { x: i.x, y: i.top || TOPS[i.id] || 30, z: i.z, up: 0 } });
      }
    const m = A.st.me,
      at = g.aboard ? ship() : m,
      show = (g.aboard && !DECK.at) || WYRM.up;
    for (const s of SIGNS) {
      const d = Math.hypot(s.i.x - at.x, s.i.z - at.z),
        v = show ? A.clamp((d - s.i.r - 12) / 30, 0, 1) * A.clamp((600 - d) / 120, 0, 1) : 0;
      s.el.style.opacity = v.toFixed(2);
      s.el.style.display = v > 0.01 ? "" : "none";
    }
    return SIGNS.filter(s => s.el.style.display !== "none");
  };
  const unsign = () => {
    for (const s of SIGNS) s.el.remove();
    SIGNS.length = 0;
  };
  const after = () => {
    if (g.shot && (g.shot.t -= 0.017) <= 0) {
      const c = g.shot.c;
      g.shot = null;
      snap(c);
    }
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
    const said = [];
    for (const s of [...g.says, ...N.tags(), ...signs()]) {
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
                  : b.act === "bench"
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
        const e = s.el.offsetWidth / 2,
          tall = s.el.offsetHeight,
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
        s.el.style.transform = "translate(-50%,-100%) translate(" + cx + "px," + cy + "px)";
      }
    }
  };
  // ---- a moment
  let saveT = 20,
    btnT = 0,
    hourT = 0;
  const tick = (dt, moved) => {
    T += dt;
    const st = A.st,
      m = st.me;
    if (moved) quiet = 0;
    else quiet += dt;
    if (T - A.touch() < 0.1) quiet = 0;
    const away = quiet > 50 && !$("book").open;
    document.body.classList.toggle("idle", away);
    TOUR.tick(dt, quiet, away && !WYRM.up && !INDOORS.inside && !g.line);
    if (away && !g.aboard && !TOUR.on) st.yaw += dt * 0.018;
    if ((hourT -= dt) < 0) {
      hourT = 1;
      const t = TOD();
      if (t !== g.tod) {
        const first = !g.tod;
        g.tod = t;
        if (first) st.tod = t;
        else {
          $("veil").classList.add("on");
          setTimeout(() => {
            st.tod = t;
            setTimeout(() => $("veil").classList.remove("on"), 160);
          }, 560);
        }
      }
      where();
    }
    if (g.waved && (g.waved -= dt) <= 0) {
      g.waved = 0;
      if (m.act === "wave") rest(m);
    }
    if (g.line) line(g.line, dt);
    if (!g.aboard) {
      const i = I.at(m.x, m.z, 1.7);
      if (i) g.isle = i;
    }
    N.tick(dt);
    CARDS.tick(dt);
    ROOMS.tick(dt);
    WYRM.tick(dt);
    INDOORS.tick(dt);
    WINTER.tick(dt);
    if (!N.visiting())
      for (const b of st.herd.slice()) {
        if (b.guest) guest(b, dt);
        else {
          if (b.isle !== homeOf(b) && b.isle !== g.isle && Math.hypot(b.isle.x - m.x, b.isle.z - m.z) > 170) {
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
    WEATHER.tick(dt);
    WILD.tick(dt);
    SHELLS.tick(dt);
    SOUND.tick(dt);
    for (const w of boat.wake) w[2] += dt;
    while (boat.wake.length && boat.wake[0][2] > 3.4) boat.wake.shift();
    for (const h of g.hearts) h.t += dt;
    g.hearts = g.hearts.filter(h => h.t < 2.4);
    g.says = g.says.filter(s => (s.t -= dt) > 0 || (s.el.remove(), false));
    if (toastT > 0 && (toastT -= dt) <= 0) $("toast").hidden = true;
    if ((btnT -= dt) < 0) {
      btnT = 0.15;
      buttons();
    }
    if ((saveT -= dt) < 0) {
      saveT = 20;
      keep();
    }
  };
  const drive = (dx, dz, run, dt) => {
    const on = Math.hypot(dx, dz) > 0.12,
      m = A.st.me;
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
    return false;
  };
  const where = () => {
    const e = $("where"),
      i = g.aboard ? I.at(ship().x, ship().z, 1.75) : WYRM.up ? I.at(A.st.me.x, A.st.me.z, 1.5) : g.isle,
      t = i ? i.name : WYRM.up ? "Above the sea" : "Open sea";
    if (e.dataset.t === t + g.tod) return;
    e.dataset.t = t + g.tod;
    e.replaceChildren(t);
    const s = document.createElement("small");
    s.textContent = cap(HOUR[g.tod] || "");
    e.append(s);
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
  const TABS = { map: "Map", fish: "Fish", guests: "Visitors", friends: "Friends", album: "Album", log: "Diary" },
    MAKE = { things: "Put things out", folk: "Characters", lands: "Islands" },
    isl = L => (L ? L.map(a => (a === "sea" ? "open sea" : I.L.find(i => i.id === a).name)).join(", ") : "Anywhere");
  // ---- the first evening: what you are called, and who you are. S.setup is 0 until that is settled; a save from before there was this has none, and is not asked. However the page is closed, what is picked on it holds
  let picked = null;
  const settling = () => S.setup === 0,
    settled = () => {
      if (!settling()) return;
      S.setup = 1;
      if (picked) {
        N.callMe(picked.name.value);
        be(picked.me);
      }
      picked = null;
      keep();
      if (N.due) show("together");
      else
        toast(
          "Six islands, a few boats, and nowhere to be. Walk about, or fish off the dock.",
          null,
          "Welcome to Hearth Isle" + (N.called ? ", " + N.called : ""),
        );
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
  // where everything is: the isles as they lie, my boats, the dragon, and me. For whoever is raising an island: which are there, which is the new one, and what to do when the sea is touched
  const chart = (isles = I.L, mine, touch) => {
    const NS = "http://www.w3.org/2000/svg",
      n = (t, a, ...c) => {
        const e = document.createElementNS(NS, t);
        for (const k in a) e.setAttribute(k, a[k]);
        e.append(...c);
        return e;
      },
      hex = c => "#" + c.toString(16).padStart(6, "0"),
      shape = (i, k) => {
        let d = "";
        for (let q = 0; q < 48; q++) {
          const a = (q / 48) * TAU,
            r = (i.r * k) / I.out(i, i.x + Math.cos(a) * i.r, i.z + Math.sin(a) * i.r);
          d += (q ? "L" : "M") + (i.x + Math.cos(a) * r).toFixed(1) + " " + (i.z + Math.sin(a) * r).toFixed(1);
        }
        return d + "Z";
      },
      far = (k, d) => (touch ? d * I.edge : d * Math.max(300, ...isles.map(i => d * i[k] + i.r + 50))),
      [x0, z0, x1, z1] = [far("x", -1), far("z", -1), far("x", 1), far("z", 1)],
      v = n("svg", {
        viewBox: [x0, z0, x1 - x0, z1 - z0].map(Math.round).join(" "),
        class: "chart",
        role: "img",
        "aria-label": "A map of the isles",
      });
    if (touch) {
      v.classList.add("touch");
      v.onclick = e => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(v.getScreenCTM().inverse());
        touch({ x: p.x, z: p.y });
      };
    }
    for (const i of isles)
      v.append(
        n("path", { d: shape(i, 1.16), fill: "#8fe0e4" }),
        n("path", {
          d:
            "M" +
            (i.x + i.dx * i.r * 0.84) +
            " " +
            (i.z + i.dz * i.r * 0.84) +
            "L" +
            (i.x + i.dx * i.end) +
            " " +
            (i.z + i.dz * i.end),
          stroke: "#8a6242",
          "stroke-width": 7,
        }),
        n("path", Object.assign({ d: shape(i, 1), fill: hex(i.sand) }, i.id === mine ? { class: "mine" } : null)),
        n("path", { d: shape(i, 0.76), fill: hex(i.land) }),
        n("text", { x: i.x, y: i.dz > 0.3 ? i.z - i.r - 14 : i.z + i.r + 25, class: "isle" }, i.name),
      );
    const mark = (o, d, c, t) =>
      v.append(
        n(
          "g",
          { transform: "translate(" + o.x.toFixed(0) + " " + o.z.toFixed(0) + ")" },
          n("path", { d, fill: c, stroke: "#fff7e8", "stroke-width": 3, "stroke-linejoin": "round" }),
          n("title", {}, t),
        ),
      );
    const SAIL = {
      rowboat: "M-9 3Q0 11 9 3Z",
      sloop: "M-13 5Q0 15 13 5ZM0 3V-17L11 1Z",
      brigantine: "M-17 5Q0 17 17 5ZM-5 3V-18L-14 1ZM2 3V-22L14 1Z",
    };
    if (!N.visiting()) for (const o of [boat, ...fleet]) mark(o, SAIL[o.kind], "#5a3ea0", cap(SHIPS[o.kind].name));
    if (S.firsts.dragon && !WYRM.up)
      mark(WYRM.b, "M-15 -4Q-7 -13 0 -3Q7 -13 15 -4Q7 -3 0 9Q-7 -3 -15 -4Z", "#7c3cc4", "The dragon");
    const m = A.st.me;
    v.append(
      n("circle", { cx: m.x, cy: m.z, r: 17, fill: "none", stroke: "#e8503c", "stroke-width": 4, class: "ping" }),
      n("circle", { cx: m.x, cy: m.z, r: 8, fill: "#e8503c", stroke: "#fff7e8", "stroke-width": 3 }),
    );
    return v;
  };
  const PAGE = {
    map: p => {
      const where = o => {
        const i = I.at(o.x, o.z, 2.1);
        return i ? "at " + i.name : "out at sea";
      };
      p.append(chart());
      const L = N.visiting()
        ? []
        : [boat, ...fleet].map(
            o => cap(SHIPS[o.kind].name) + " is " + (g.aboard && o === boat ? "under you" : where(o)) + ".",
          );
      if (S.firsts.dragon && !WYRM.up) L.push("The dragon is " + where(WYRM.b) + ".");
      const left = SHELLS.left().length;
      L.push(
        left
          ? left + (left === 1 ? " shell lies" : " shells lie") + " on the beaches."
          : "No shells left on the beaches till the next tide.",
      );
      p.append(el("p", "dim", "You are the red dot. " + L.join(" ")));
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

      const L = el(
        "fieldset",
        "who",
        el("legend", "ask", "Who will you be?"),
        ...Object.keys(W.names).map(k => {
          const i = el("input", "");
          i.type = "radio";
          i.name = "who";
          i.value = k;
          i.checked = k === S.me;
          i.onchange = () => {
            picked.me = k;
            n.placeholder = cap(name(k));
          };
          return el("label", "it", i, pic(icon(k, 128)), el("b", "", cap(name(k))), el("span", "", cap(W.quirk[k])));
        }),
      );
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
    },
    fish: p => {
      const n = W.fish.filter(f => S.fish[f.id]).length;
      p.append(
        el("p", "dim", n + " of " + W.fish.length + " found"),
        el(
          "div",
          "grid",
          ...W.fish.map(f => {
            const r = S.fish[f.id];
            return el(
              "div",
              "it" + (r ? "" : " no"),
              pic(icon(f.id)),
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
      );
    },
    guests: p => {
      const n = Object.keys(S.met).length;
      p.append(
        el("p", "dim", n + " of " + W.guests.length + " met. The more you put out on an island, the more come."),
        el(
          "div",
          "grid",
          ...W.guests.map(q => {
            const r = S.met[q.id];
            return el(
              "div",
              "it" + (r ? "" : " no"),
              pic(icon(q.id)),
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
      const N = Object.keys(W.names),
        L = [];
      for (let i = 0; i < N.length; i++)
        for (let j = i + 1; j < N.length; j++) L.push([N[i], N[j], S.bonds[pairOf(N[i], N[j])] || 0]);
      L.sort((a, b) => b[2] - a[2]);
      p.append(
        el("p", "dim", "It grows when they talk, and most of all on a trip in the boat."),
        ...L.map(([a, b]) => {
          const h = hearts(pairOf(a, b)),
            s = el("span", "hearts", "♥".repeat(h) + "♡".repeat(5 - h));
          s.setAttribute("aria-label", h + " of 5 hearts");
          return el("div", "pair", cap(name(a)) + " and " + name(b), s);
        }),
      );
    },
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
              return el("figure", "", i, el("figcaption", "", el("span", "", c + ", " + day(t)), a));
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
    cards: p => CARDS.page(p),
    rooms: p => ROOMS.page(p),
    folk: p => MADE.folkPage(p),
    lands: p => MADE.islePage(p),
    things: p => {
      if (N.visiting()) {
        p.append(el("p", "", "What is out here is " + N.who(0) + "'s. Yours is still standing at home."));
        return;
      }
      const off = g.aboard || WYRM.up,
        on = off ? 0 : putOn(g.isle);
      p.append(
        el(
          "p",
          "dim",
          WYRM.up
            ? "Land first."
            : off
              ? "Go ashore first."
              : "Pick one and it goes down in front of you. " + on + " out on " + g.isle.name + ".",
        ),
        el(
          "div",
          "grid",
          ...W.things
            .filter(t => S.have[t.id])
            .map(t => {
              const b = el("button", "it", pic(sight(t.id)), el("b", "", t.name));
              b.disabled = off;
              b.onclick = () => {
                $("book").close();
                set(t);
              };
              return b;
            }),
        ),
      );
      const near = nearest();
      if (near && !off) {
        const b = el(
          "button",
          "",
          "Pick up the nearest: " + (W.things.find(t => t.id === near.name) || { name: near.name }).name.toLowerCase(),
        );
        b.onclick = () => {
          A.st.props.splice(A.st.props.indexOf(near), 1);
          A.replant();
          keep();
          show("things");
        };
        p.append(el("div", "row", b));
      }
      const left = W.things.filter(t => !S.have[t.id]).length;
      if (left) p.append(el("p", "dim", left + " more to come: visitors leave them, and letters lead to them."));
    },
    set: p => {
      const pick = (l, L, v, f) => {
          const s = el(
            "select",
            "",
            ...L.map(([k, t]) => {
              const o = el("option", "", t);
              o.value = k;
              return o;
            }),
          );
          s.value = v;
          s.id = "set-" + l.replace(/\W+/g, "-");
          s.onchange = () => f(s.value);
          const q = el("label", "", l);
          q.htmlFor = s.id;
          return [q, s];
        },
        L = el(
          "div",
          "set",
          ...(() => {
            const i = myName(),
              l = el("label", "", "Your name");
            i.id = "set-name";
            l.htmlFor = i.id;
            i.onchange = () => {
              N.callMe(i.value);
              i.value = N.called;
            };
            return [l, i];
          })(),
          ...pick(
            "You are",
            Object.keys(W.names).map(n => [n, cap(name(n))]),
            S.me,
            v => be(v),
          ),
          ...pick(
            "The hour",
            [
              ["real", "The same as outside"],
              ["quick", "A day every 15 minutes"],
            ],
            S.clock,
            v => {
              S.clock = v;
              hourT = 0;
              keep();
            },
          ),
          ...pick(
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
          ...pick(
            "Winter",
            [
              ["0", "In its season"],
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
          ...pick(
            "Sound",
            [
              ["1", "On"],
              ["0.4", "Quiet"],
              ["0", "Off"],
            ],
            String(S.sound),
            v => {
              S.sound = +v;
              SOUND.set(S.sound, S.tune);
              keep();
            },
          ),
          ...pick(
            "Music",
            [
              ["1", "On"],
              ["0", "Off"],
            ],
            String(S.tune),
            v => {
              S.tune = +v;
              SOUND.set(S.sound, S.tune);
              keep();
            },
          ),
          ...pick(
            "Picture dots",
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
          ...pick(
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
          S = Object.assign(fresh(), q);
          localStorage.setItem(KEY, JSON.stringify(S));
          A = null;
          location.reload();
        } catch (e) {
          p.append(el("p", "", "That isn't a file from the isles."));
        }
      };
      const wipe = el("button", "", "Start again");
      wipe.onclick = () => {
        if (wipe.dataset.sure) {
          try {
            localStorage.removeItem(KEY);
          } catch (e) {}
          A = null;
          location.reload();
        } else {
          wipe.dataset.sure = 1;
          wipe.textContent = "Sure? Everything here goes";
        }
      };
      p.append(
        L,
        el("div", "row", save, file, wipe),
        el("p", "dim", version().long),
        el(
          "p",
          "dim",
          kept
            ? "Everything is kept in this browser as you go."
            : "This browser won't keep anything for this page, so save to a file before you close it.",
        ),
        el(
          "p",
          "keys dim",
          "W A S D or arrows walk and steer, Shift hurries, Space jumps, E does what the green button says, F fishes, J opens the journal, M the map, B puts things out, P takes a photo. R leaves the wheel and climbs the mast. G calls the dragon, once she knows you. 1 to 5 cheer, wave, sit, think and nap. Drag to look round. On a phone, a tap jumps. With a controller: A is the green button, X the other one, B jumps, Y leaves the wheel or calls the dragon, the triggers climb and dive, the cross waves and sits.",
        ),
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
  const show = t => {
    quiet = 0;
    const b = $("book"),
      tabs = $("tabs"),
      p = $("page");
    p.dataset.tab = t;
    $("title").textContent = TABS[t]
      ? "Journal"
      : t === "together"
        ? "Friends over"
        : t === "cards"
          ? "Twenty-one"
          : t === "rooms"
            ? "Rooms"
            : MAKE[t]
              ? "Create"
              : t === "first"
                ? "Welcome to the isles"
                : "Settings";
    tabs.replaceChildren(
      ...(TABS[t] || MAKE[t]
        ? Object.keys(TABS[t] ? TABS : MAKE).map(k => {
            const e = el("button", "", TABS[k] || MAKE[k]);
            e.role = "tab";
            e.setAttribute("aria-selected", k === t);
            e.onclick = () => show(k);
            return e;
          })
        : []),
    );
    p.replaceChildren();
    PAGE[t](p);
    p.scrollTop = 0;
    if (!b.open) b.showModal();
  };
  const nearest = () =>
    A.st.props.filter(p => !p.fixed && dist(p, A.st.me) < 24).sort((a, b) => dist(a, A.st.me) - dist(b, A.st.me))[0];
  const set = t => {
    const m = A.st.me;
    for (const d of [0, 0.5, -0.5, 1, -1, 1.8, -1.8, 3]) {
      const p = A.place(t.id, m.x, m.z, t.k, m.yaw + Math.PI + d),
        r = p.r + m.r + 2;
      p.x = m.x + Math.sin(m.yaw + d) * r;
      p.z = m.z + Math.cos(m.yaw + d) * r;
      if (
        I.h(p.x, p.z) > SEA + 0.5 &&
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
    toast("No room just here.");
  };
  const be = n => {
    if (n === S.me) return;
    const m = A.st.me,
      b = A.being(n, m.x, m.z);
    S.me = n;
    stow();
    if (WYRM.up) {
      toast("Land first.");
      show("set");
      return;
    }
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
  const TABLE = { x: 1, z: -20 },
    DEALS = [TABLE.x, TABLE.z - 8.6],
    atTable = () => !g.aboard && !WYRM.up && dist(TABLE, A.st.me) < 13,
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
        fetch: () => {
          const L = A.st.herd.filter(b => !b.guest && !b.talk && b.isle === HOME);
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
      const i = A.st.herd.indexOf(b);
      if (i >= 0) A.st.herd.splice(i, 1);
      if (b.talk) {
        const c = b.talk;
        c.a.talk = c.b.talk = null;
      }
      hush(b);
    };
  const gather = (taken = new Set()) => {
    for (const o of g.crew.slice())
      if (taken.has(o.name) || (taken.size && o !== g.crew[0])) {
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
    stow();
    g.next = 12;
    hourT = 0;
  };
  const leaveHome = () => {
      keep();
      clearOut();
      lay([]);
    },
    comeHome = () => {
      clearOut();
      A.st.props = A.st.props.filter(p => p.fixed === 1);
      for (const p of S.put) A.place(...p);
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
  const again = () => {
    const st = A.st,
      m = st.me,
      was = st.arena;
    // (the engine makes land again when it has another name)
    B3_ARENAS.A["isles" + ++sea] = B3_ARENAS.A.isles;
    const up = g.aboard || WYRM.up || g.riding !== null;
    if (!up && !I.at(m.x, m.z, 1.8)) [m.x, m.z] = root(HOME);
    for (const b of st.herd)
      if (!N.visiting() && !I.L.includes(b.isle)) {
        b.isle = b.guest ? HOME : homeOf(b);
        calm(b);
        [b.x, b.z] = some(b, b.isle, 0.5);
      }
    A.enter("isles" + sea, st.tod);
    houses();
    if (was !== "isles") delete B3_ARENAS.A[was];
    A.replant();
    for (const o of [boat, ...fleet])
      if (!fits(o.x, o.z, o.kind)) {
        const q = moor(o.kind, HOME, o.kind === "rowboat" ? 14 : -28);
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
  // onto an island, and the boat I took last comes along
  const land1 = id => {
    const i = I.L.find(i => i.id === id),
      m = A.st.me;
    if (!i || g.aboard || WYRM.up || N.visiting()) return;
    stow();
    if (m.act) rest(m);
    [m.x, m.z] = root(i);
    A.settleIn(m);
    m.yaw = m.want = Math.atan2(-i.dx, -i.dz);
    A.st.yaw = m.yaw + Math.PI;
    A.st.vis = 0;
    g.isle = i;
    const q = moor(boat.kind, i, boat.kind === "rowboat" ? 14 : -28);
    [boat.x, boat.z, boat.yaw, boat.v] = [q.x, q.z, q.yaw, 0];
    boat.live = {};
    where();
  };
  const maker = {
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
    icon,
    chart,
    show: t => show(t),
    keep,
    again,
    portrait: (d, px, turn) => portrait(d.name, px, turn, d),
    here: () => g.isle,
    me: () => A.st.me,
    busy: () => g.aboard || WYRM.up,
    go: id => behind(() => land1(id)),
    // an island is new, other than it was, or gone. was, now: as they are kept; f: lays it down; then I am on it, if it is there
    move: (was, now, f) =>
      behind(() => {
        if (N.visiting()) return; // (then it is laid down on coming home)
        const old = was && I.L.find(i => i.id === was.id),
          on = old ? A.st.props.filter(p => !p.fixed && I.at(p.x, p.z) === old) : [],
          who = old ? A.st.herd.filter(b => b.isle === old) : [];
        f();
        // (what stands there and whoever is there go with it; on land that is smaller now, nearer to the middle)
        if (now) {
          who.forEach(calm);
          for (const p of [...on, ...who]) {
            const dx = p.x - was.x,
              dz = p.z - was.z;
            for (let k = 1; k >= 0; k -= 0.1) {
              p.x = now.x + dx * k;
              p.z = now.z + dz * k;
              if (I.h(p.x, p.z) > SEA + 0.5) break;
            }
          }
        } else {
          A.st.props = A.st.props.filter(p => !on.includes(p));
          if (was && S.rooms) S.rooms = S.rooms.filter(r => r.isle !== was.id);
        }
        again();
        if (now) {
          land1(now.id);
          if (!was) {
            log("Raised an island and called it " + now.name + ".");
            wish(now.name + ", the first day");
            toast("Nobody has ever stood here before.", null, "Welcome to " + now.name);
          }
        }
        keep();
      }),
    // somebody is changed, and has another id: whatever was theirs goes over to it
    swap: (was, id) => {
      const other = q => q.split("+").map(n => (n === was ? id : n));
      for (const k of Object.keys(S.bonds))
        if (k.split("+").includes(was)) {
          S.bonds[other(k).sort().join("+")] = S.bonds[k];
          delete S.bonds[k];
        }
      for (const f of Object.values(S.fish)) if (f.by === was) f.by = id;
      out(was);
      if (S.me === was) as(id);
    },
    // somebody moves in, or shows how they look now
    arrive: (id, isNew) => {
      gather();
      const b = A.st.herd.find(b => b.name === id),
        m = A.st.me;
      if (b && !g.aboard && !WYRM.up) {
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
      }
      keep();
      $("book").close();
    },
    goodbye: id => {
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
      A.st.me = b;
    };
  const wake = (o, dt) => {
    if (o.v > 7 && (o.wt = (o.wt || 0) - dt) < 0) {
      o.wt = 0.09;
      boat.wake.push([
        o.x - Math.sin(o.yaw) * SHIPS[o.kind].aft,
        o.z - Math.cos(o.yaw) * SHIPS[o.kind].aft,
        0,
        o.yaw,
        SHIPS[o.kind].wide,
      ]);
    }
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
    if (b.release) return { short: "v" + v, long: "The Isles, version " + v + "." };
    const from = [b.of, b.commit && b.commit + (b.changed ? " with edits" : "")].filter(Boolean);
    return {
      dev: true,
      short: ["dev", ...from].join(" · "),
      long:
        "The Isles, a dev version" +
        (from.length ? " (" + from.join(", ") + ")" : "") +
        ". The last release was " +
        v +
        ".",
    };
  };
  const start = a => {
    A = a;
    const v = version();
    $("version").textContent = v.short;
    $("version").classList.toggle("dev", !!v.dev);
    A.st.name = "isles";
    load();
    MADE.load(maker);
    if (!Object.hasOwn(W.names, S.me)) S.me = "vroku";
    $("dots").value = S.dots;
    const st = A.st;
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
      ["signw", 13, 43, 0.5, 0.35],
      ["crafts", ...I.from(I.L[5], [9, 20]), 0.62, 0.6],
      ["tub", ...I.from(I.L[5], [-5, -28]), 0.8, 0],
      ["log", 17, 13, 0.9, 0.9],
      ["log", -18, 10, 0.9, -0.8],
      ["fs_stool", TABLE.x, TABLE.z, 1.05, 0.6],
      ["fs_stool", TABLE.x - 9.5, TABLE.z + 1, 0.5, 0],
    ]) {
      const q = A.place(...p);
      if (q) q.fixed = 1;
    }
    houses();
    const news = back();
    for (const p of S.put) {
      A.place(...p);
    }
    A.replant();
    A.settleIn(m);
    const e = [HOME.dx * (HOME.end - 13) - HOME.dz * 14, HOME.dz * (HOME.end - 13) + HOME.dx * 14];
    {
      const old = [S.boat, ...(S.fleet || [])].filter(Boolean),
        was = k => {
          const q = old.find(q => (q[3] || "rowboat") === k);
          return q && fits(q[0], q[1], k) ? afloat(k, q[0], q[1], q[2]) : null;
        },
        all = {
          rowboat: was("rowboat") || afloat("rowboat", HOME.x + e[0], HOME.z + e[1], HOME.dock + 0.2),
          sloop: was("sloop") || moor("sloop", HOME, -28),
          brigantine:
            was("brigantine") ||
            moor(
              "brigantine",
              I.L.find(i => i.id === "pine"),
              -38,
            ),
        },
        k = S.boat && SHIPS[S.boat[3]] ? S.boat[3] : "rowboat";
      Object.assign(boat, all[k]);
      fleet.length = 0;
      for (const n in all) if (n !== k) fleet.push(all[n]);
    }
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
    gather();
    g.isle = I.at(m.x, m.z, 1.8) || HOME;
    spot();
    where();
    $("act").onclick = () => {
      press("act");
      A.cv.focus();
    };
    $("moody").onclick = () => {
      quiet = 0;
      const o = ($("moods").hidden = !$("moods").hidden);
      $("moody").setAttribute("aria-expanded", !o);
      A.cv.focus();
    };
    for (const b of document.querySelectorAll("[data-mood]"))
      b.onclick = () => {
        quiet = 0;
        A.strike(A.st.me, b.dataset.mood);
        $("moods").hidden = true;
        $("moody").setAttribute("aria-expanded", false);
        A.cv.focus();
      };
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
      });
      for (const k of ["pointerup", "pointercancel"]) e.addEventListener(k, () => WYRM.lift(0));
    }
    $("fish").onclick = () => {
      press("fish");
      A.cv.focus();
    };
    $("photo").onclick = () => {
      quiet = 0;
      g.shot = { c: (g.aboard ? "At sea" : WYRM.up ? "In the air" : g.isle.name) + ", " + HOUR[g.tod], t: 0 };
      toast("It's in the album.", null, "Click");
      A.cv.focus();
    };
    for (const b of document.querySelectorAll("[data-tab]")) b.onclick = () => show(b.dataset.tab);
    $("shut").onclick = () => $("book").close();
    $("book").addEventListener("close", () => {
      if ($("page").dataset.tab === "first") settled();
      if ($("book").open) return;
      if ($("page").dataset.tab === "cards") CARDS.up();
      A.cv.focus();
    });
    $("book").addEventListener("click", e => {
      if (e.target === $("book")) $("book").close();
    });
    addEventListener("pagehide", keep);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) keep();
    });
    addEventListener("pointerdown", () => (quiet = 0));
    CARDS.start(cards({}));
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
      only: gather,
      lay,
      leaveHome,
      comeHome,
      put: putOut,
      wake,
      ships: SHIPS,
      sit: (b, o, seat, line, spot) => {
        b.spot = spot || null;
        taker(b, o, seat - 1, line);
      },
      vessel,
    });
    SOUND.start({
      api: A,
      g,
      isles: I,
      ship,
      ships: SHIPS,
    });
    SOUND.set(S.sound, S.tune);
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
      // a word that goes up and is gone
      float: (t, x, y, z) => {
        const e = el("div", "tag up", t);
        $("says").append(e);
        g.says.push({ b: { x, y, z, up: 0 }, el: e, t: 1.1 });
      },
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
      ring: (x, z) => rings.length < 24 && rings.push([x, z, 0.25]),
      first: (k, t) => {
        if (!S.firsts[k]) {
          S.firsts[k] = 1;
          log(t);
          wish(t);
        }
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
      if (!matchMedia("(pointer:coarse)").matches) $("firstname").focus();
    } else if (news) {
      show("log");
      $("title").textContent = "While you were away";
      $("tabs").replaceChildren();
      $("page").replaceChildren(...news.map(t => el("p", "", t)));
    }
    keep();
  };
  const key = e => {
    if ($("book").open) {
      return true;
    }
    const k = e.code;
    quiet = 0;
    if (k === "KeyE" && !e.repeat) press("act");
    else if (k === "KeyF" && !e.repeat) press("fish");
    else if (k === "Space" && g.line) {
      if (!e.repeat && g.line.phase === "bite") press("fish");
    } else if (k === "Space" && g.aboard) {
    } else if (k === "KeyR" && g.aboard) {
      if (!e.repeat) press("deck");
    } else if (k === "KeyG" && !$("call").hidden) {
      if (!e.repeat) $("call").click();
    } else if (k === "KeyT" && (N.on() || ROOMS.line)) {
      N.talk();
    } else if (k === "KeyJ") show("fish");
    else if (k === "KeyM") show("map");
    else if (k === "KeyB") show("things");
    else if (k === "KeyP" && !e.repeat) $("photo").click();
    else if (k === "KeyR" || (/^Digit/.test(k) && (g.line || g.aboard || WYRM.up))) {
    } else return false;
    e.preventDefault();
    return true;
  };
  return {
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
    get S() {
      return S;
    },
    get api() {
      return A;
    },
    start,
    tick,
    drive,
    hollow: INDOORS.hollow,
    scene,
    after,
    key,
    show,
    keep,
    board,
    alight,
    fishing,
    come,
    met,
    set,
    be,
    gift,
    portrait: maker.portrait,
    land: a => {
      a.wide = 302;
      a.edge = I.edge;
    },
  };
})();
globalThis.GAME = ISLES; // (what the engine runs)
