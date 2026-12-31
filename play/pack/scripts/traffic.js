// Others at sea: a few boats that go from one island to the next all day, each done up in its own way (boats.js) and crewed by penguins. They keep clear of islands and of whoever plays, take their sails up where they stop, and answer when they are hailed: now and then they have seen gulls going round over something (drift.js), and say where.
// With friends about they are the host's: that page says twice a second where each is, and the others sail them on from there (tell, heard). For a script: TRAFFIC.list. Author: wingnut
"use strict";
const TRAFFIC = (() => {
  const TAU = Math.PI * 2,
    MANY = HANDS.phone ? 3 : 5,
    FLEET = [
      ["The Soggy Biscuit", "sloop", { paint: "cherry", cloth: "snow", mark: "anchor", head: "duck", flag: "red" }],
      ["Marmalade", "skiff", { paint: "bee", cloth: "sun", mark: "sun", flag: "gold" }],
      ["No Refunds", "brigantine", { paint: "moss", cloth: "leaf", mark: "crown", head: "swan", flag: "green", deck: "drums" }],
      ["Grandmother", "sloop", { paint: "candy", cloth: "rose", mark: "paw", head: "cat", flag: "pink", rig: "many" }],
      ["Probably Fine", "skiff", { paint: "ghost", cloth: "navy", mark: "bones", flag: "white", lamp: "blue" }],
    ], // prettier-ignore
    SAYS = [
      "We don't know where we're going either. We're very good at it.",
      "Fish? No, we're looking for some. We thought you might be one.",
      "That way's the wrong way. So's the other. We went the other.",
      "He's the captain. I'm the captain on Tuesdays.",
      "Lovely boat. Is it meant to do that?",
      "Mind the big wet bit in the middle.",
      "We've been at sea six weeks. We can see our house from here.",
      "We had a map. We had a snack. Then we had no map.",
    ];
  let H = null,
    A = null,
    T = 0,
    list = [],
    over = false, // (I am at a friend's, and these are theirs)
    tellT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // where a boat waits off an island: out past its landing stage, to the side that is nobody's
  const off = (i, n) => {
    const v = (n % 2 ? 1 : -1) * (130 + n * 20);
    let p;
    // (and in deep water all round: some islands put an arm round their landing stage)
    for (let k = 0; k < 24; k++) {
      const u = i.end + 150 + n * 24 + k * 22;
      p = { x: i.x + i.dx * u - i.dz * v, z: i.z + i.dz * u + i.dx * v };
      if (open(p)) break;
    }
    return p;
  };
  const open = p => Array.from({ length: 9 }, (_, a) => [Math.sin(a * 0.785), Math.cos(a * 0.785), a ? 45 : 0]).every(([s, c, r]) => clear(p.x + s * r, p.z + c * r, 12)); // prettier-ignore
  const clear = (x, z, r) =>
    H.isles.h(x, z) < -7 &&
    !BOATS.inTheWay(x, z, r) &&
    !MARKS.any(x, z, r) &&
    H.isles.L.every(i => Math.hypot(i.x - x, i.z - z) > i.r * 0.9 + r);
  const next = q => {
    const L = H.isles.L.filter(i => !i.old && i !== q.isle && !list.some(o => o !== q && o.isle === i));
    // (one of the nearer ones: nobody goes across the whole sea for a loaf)
    L.sort((a, b) => Math.hypot(a.x - q.o.x, a.z - q.o.z) - Math.hypot(b.x - q.o.x, b.z - q.o.z));
    q.isle = L[Math.floor(Math.random() * Math.min(4, L.length))];
    q.to = off(q.isle, q.n);
    q.wait = 0;
  };
  const crew = o =>
    Array.from({ length: H.ships[o.kind].room ? 3 : 2 }, (_, k) => {
      const b = A.being("penguin", o.x, o.z, 11.5 + (k % 2));
      b.live = {};
      return b;
    });
  const one = n => {
    const [name, kind, look] = FLEET[n];
    return { n, name, o: { kind, look, x: 0, z: 0, yaw: rnd(0, TAU), v: 0, tr: 0, live: {} }, said: -99, wait: 0 };
  };
  const make = () => {
    list = FLEET.slice(0, MANY).map((_, n) => {
      const q = one(n),
        L = H.isles.L.filter(i => !i.old),
        i = L[(n * 2 + 1 + Math.floor(Math.random() * 2)) % L.length];
      Object.assign(q.o, off(i, n));
      q.isle = i;
      q.wait = rnd(0, 20);
      q.crew = crew(q.o);
      return q;
    });
  };
  const go = (q, dt) => {
    const o = q.o,
      Q = H.ships[o.kind],
      m = A.st.me;
    if (q.wait > 0) {
      q.wait -= dt;
      o.v *= Math.exp(-dt * 0.8);
      o.tr *= Math.exp(-dt * 2);
      if (q.wait <= 0) next(q);
    } else {
      if (!q.to) next(q);
      const d = [q.to.x - o.x, q.to.z - o.z],
        l = Math.hypot(...d) || 1;
      if (l < 34) {
        q.wait = rnd(25, 60);
        return;
      }
      // toward it, and round whatever lies between
      let [x, z] = [d[0] / l, d[1] / l];
      const round = (cx, cz, r, k) => {
        const u = o.x - cx,
          v = o.z - cz,
          e = Math.hypot(u, v) || 1,
          near = (r - e) / 170;
        if (near <= -1 || (u * x + v * z) / e > 0.5) return;
        const w = Math.min(1, near + 1) * k,
          s = -v * x + u * z > 0 ? 1 : -1;
        x += (u / e) * w * 0.8 + (-v / e) * s * w * 1.3;
        z += (v / e) * w * 0.8 + (u / e) * s * w * 1.3;
      };
      for (const i of H.isles.L) if (i !== q.isle || l > i.r + 260) round(i.x, i.z, i.r * 1.15 + Q.long, 1.5);
      for (const p of MARKS.list)
        if (Math.hypot(p.x - o.x, p.z - o.z) < 500 + (p.r || 0)) round(p.x, p.z, (p.r || 75) + Q.long, 1.3);
      const home = H.isles.L[0];
      round(home.x + 470, home.z - 60, 210 + Q.long, 1.5);
      for (const p of list) if (p !== q) round(p.o.x, p.o.z, Q.long + H.ships[p.o.kind].long, 1);
      const mine = H.g.aboard ? H.ship() : m;
      round(mine.x, mine.z, Q.long + 40, 1);
      const a = A.turn(Math.atan2(x, z) - o.yaw),
        // (hailed, she goes easy for a while)
        go =
          Q.go[0] *
          (T - q.said < 9 ? 0.25 : 0.82) *
          (0.45 + 0.55 * Math.max(0, Math.cos(a))) *
          Math.min(1, 0.25 + l / 160);
      o.v += (go - o.v) * (1 - Math.exp(-dt * 0.5));
      o.tr += (Math.max(-Q.turn, Math.min(Q.turn, a * 0.9)) * 0.6 - o.tr) * (1 - Math.exp(-dt * 1.6));
    }
    o.yaw += o.tr * dt;
    const X = o.x + Math.sin(o.yaw) * o.v * dt,
      Z = o.z + Math.cos(o.yaw) * o.v * dt;
    if (clear(X, Z, Q.wide) || !clear(o.x, o.z, Q.wide)) ((o.x = X), (o.z = Z));
    else {
      // (run in somewhere all the same: she backs off, and thinks of another island)
      o.v = 0;
      o.yaw += dt * 0.6;
      if ((q.lost = (q.lost || 0) + dt) > 6) ((q.lost = 0), next(q));
    }
  };
  // a friend's: on the way she was going, and eased toward where she is said to be
  const follow = (q, dt) => {
    const o = q.o,
      p = q.at,
      k = 1 - Math.exp(-dt * 2.5);
    p.t += dt;
    if (p.t < 2) {
      p.yaw += p.tr * dt;
      p.x += Math.sin(p.yaw) * p.v * dt;
      p.z += Math.cos(p.yaw) * p.v * dt;
    }
    if (Math.hypot(p.x - o.x, p.z - o.z) > 120) Object.assign(o, { x: p.x, z: p.z, yaw: p.yaw });
    o.x += (p.x - o.x) * k;
    o.z += (p.z - o.z) * k;
    o.yaw += A.turn(p.yaw - o.yaw) * k;
    o.v += ((p.t < 2 ? p.v : 0) - o.v) * k;
    o.tr += (p.tr - o.tr) * k;
  };
  // from the host: where they all are. From somebody who is over: which was hailed
  const heard = m => {
    if (!H) return;
    if (!H.visiting()) {
      const q = list.find(q => q.n === m.n);
      if (q) q.said = T;
      return;
    }
    if (!over || !Array.isArray(m.L)) return;
    const E = H.isles.edge || B3_ISLES.edge,
      L = m.L.slice(0, FLEET.length).filter(q => Array.isArray(q) && q.length === 6 && q.every(Number.isFinite) && FLEET[q[0]] && Math.abs(q[1]) < E && Math.abs(q[2]) < E && Math.abs(q[4]) < 200 && Math.abs(q[5]) < 9); // prettier-ignore
    for (const [n, x, z, yaw, v, tr] of L) {
      let q = list.find(q => q.n === n);
      if (!q) {
        q = one(n);
        Object.assign(q.o, { x, z, yaw, v, tr });
        q.crew = crew(q.o);
        list.push(q);
      }
      q.at = { x, z, yaw, v, tr, t: 0 };
    }
    list = list.filter(q => L.some(p => p[0] === q.n));
  };
  const seat = (q, dt) => {
    const Q = H.ships[q.o.kind];
    q.crew.forEach((b, k) => {
      const s = k ? Q.seats[(k - 1) % Q.seats.length] : Q.helm,
        look =
          T - q.said < 8
            ? A.turn(Math.atan2(A.st.me.x - q.o.x, A.st.me.z - q.o.z) - q.o.yaw)
            : s[2] + Math.sin(T * 0.3 + k * 2 + q.n) * 0.5;
      b.turned = (b.turned === undefined ? look : b.turned) + A.turn(look - (b.turned || 0)) * Math.min(1, dt * 3);
      H.place(b, s[0], s[1], b.turned, q.o, s[4]);
      b.yaw = b.want = q.o.yaw + b.turned;
      A.go(b, 0, 0, false, dt);
      H.place(b, s[0], s[1], b.turned, q.o, s[4]);
    });
  };
  const near = () => {
    if (!H || AWAY.on) return null;
    const m = A.st.me;
    let best = null,
      d = 150;
    for (const q of list) {
      const l = H.toHull(q.o, m);
      if (l < d) ((d = l), (best = q));
    }
    return best;
  };
  const WAYS = ["south", "south-east", "east", "north-east", "north", "north-west", "west", "south-west"];
  const way = (a, b) => WAYS[(Math.round(Math.atan2(b.x - a.x, b.z - a.z) / (TAU / 8)) + 8) % 8];
  const hail = q => {
    q.said = T;
    if (over) TOGETHER.send({ t: "boats", n: q.n }); // (she goes easy for them as well)
    const b = q.crew[0];
    SOUND.clink();
    // what they have seen: the nearest there is that nobody has had
    const L = (over ? [] : DRIFT.list).filter(p => DRIFT.left(p).length).sort((a, c) => dist(a, q.o) - dist(c, q.o)),
      p = L[0],
      i =
        p &&
        H.isles.L.filter(i => !i.old).sort(
          (a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z),
        )[0];
    if (p && (q.told !== p || Math.random() < 0.35) && Math.random() < 0.7) {
      q.told = p;
      H.say(b, H.fresh(["Gulls! Going round and round, " + way(i, p) + " of " + i.name + ". We didn't stop. We had soup on.", "Something's floating " + way(i, p) + " of " + i.name + ". Wasn't us. Might have been us."])); // prettier-ignore
    } else H.say(b, H.fresh(SAYS));
    for (const c of q.crew) A.strike(c, "wave");
    if (SAVE.first("hailed" + q.n)) {
      H.log(
        "Passed " +
          (q.name[0] === "T" ? q.name[0].toLowerCase() + q.name.slice(1) : "the " + q.name) +
          " at sea. Penguins, all of them.",
      );
      H.keep();
    }
  };
  const tick = dt => {
    T += dt;
    if (over !== H.visiting()) {
      over = H.visiting();
      list = [];
    }
    if (!over && TOGETHER.on() && list.length && (tellT -= dt) < 0) {
      tellT = 0.5;
      const r = v => Math.round(v * 100) / 100;
      TOGETHER.send({ t: "boats", L: list.map(({ n, o }) => [n, r(o.x), r(o.z), r(o.yaw), AWAY.on ? 0 : r(o.v), AWAY.on ? 0 : r(o.tr)]) }); // prettier-ignore
    }
    if (AWAY.on) return;
    if (!over && !list.length) make();
    const m = A.st.me;
    for (const q of list) {
      if (over) follow(q, dt);
      else go(q, dt);
      if (dist(q.o, m) < 700) seat(q, dt);
    }
  };
  const show = (s, out, q) => {
    const o = q.o,
      e = s.cam.eye,
      far = A.afar(H.ships[o.kind].room ? 2200 : 1100),
      d = Math.hypot(e[0] - o.x, e[2] - o.z);
    if (d > far) return;
    const t = H.vessel("tr" + q.n, o);
    t.far = far;
    s.mons.push(t);
    BOATS.gear(s, out, t, o);
    if (dist(o, A.st.me) < 650) for (const b of q.crew) s.mons.push(Object.assign(A.bodyOf(b), { far: 600 }));
    if (H.dark() && d < 700)
      for (const l of H.ships[o.kind].lamps) out.lamp(A.b3.at(t.M, RIG.lamp(o, l)), 30, BOATS.glow(o), 0.5);
  };
  const scene = (s, out) => {
    if (AWAY.on || SWIM.under || INDOORS.inside) return;
    for (const q of list) show(s, out, q);
  };
  return {
    off,
    open,
    start: h => {
      H = h;
      A = h.api;
      list = [];
    },
    tick,
    heard,
    scene,
    crew,
    seat,
    show,
    // what one can do about the nearest of them
    offer: () => {
      const q = SAILRACE.on ? null : near();
      return q && T - q.said > 9 ? Object.assign(["Hail " + (q.name[0] === "T" ? "the" + q.name.slice(3) : "the " + q.name), () => hail(q)], { on: q.crew[0] }) : null;
    },
    // (all: those in a race as well, which go through the water but hold nobody up)
    hulls: all => (H && !AWAY.on ? [...list.map(q => q.o), ...(all ? SAILRACE.hulls() : [])] : []),
    get list() {
      return list;
    },
  }; // prettier-ignore
})();
