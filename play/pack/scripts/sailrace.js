// A race under sail, once round Hearth Isle by eight buoys with flags on them: three crews of penguins (traffic.js) against whoever comes to the line in a boat with a sail, each in the same sort of boat. It is started from the line itself, off the boatyard. Whoever has won has a sail nobody can buy (boats.js, "First over the line").
// S.raced = {n, won, best: {kind: seconds}}. For a script: SAILRACE.state, SAILRACE.course. Author: wingnut
"use strict";
const SAILRACE = (() => {
  const TAU = Math.PI * 2,
    NEAR = 82, // (that near to a buoy is round it)
    // the buoys, from the middle of Hearth Isle: how far round (from the south, and on to the east), how far out
    COURSE = [
      [1.02, 860],
      [1.62, 900],
      [2.3, 780],
      [3.0, 700],
      [3.72, 800],
      [4.5, 700],
      [5.3, 760],
      [6.1, 620],
    ],
    LINE = [0.58, 700],
    PAY = [70, 40, 20, 10],
    CREWS = [
      ["The Soggy Biscuit", 0.915, { paint: "cherry", cloth: "snow", mark: "anchor", head: "duck", flag: "red" }],
      ["Grandmother", 0.865, { paint: "candy", cloth: "rose", mark: "paw", head: "cat", flag: "pink" }],
      ["No Refunds", 0.82, { paint: "moss", cloth: "leaf", mark: "crown", head: "swan", flag: "green" }],
    ],
    ORDER = ["First", "Second", "Third", "Last"];
  let H = null,
    A = null,
    T = 0,
    X = null, // {ph: "wait" | "go" | "done", t, n: the next buoy, L: the others, place, over: how many are in}
    W3 = null, // (words over places: touch.js)
    marks = null;
  const $ = id => document.getElementById(id),
    home = () => H.isles.L[0],
    spot = ([a, r]) => [home().x + Math.sin(a) * r, home().z + Math.cos(a) * r],
    course = () => COURSE.map(spot),
    line = () => spot(LINE),
    mine = () => H.S.raced || (H.S.raced = { n: 0, won: 0, best: {} }),
    // which way one sets off
    way = () => {
      const [x, z] = line(),
        [u, v] = course()[0];
      return Math.atan2(u - x, v - z);
    };
  const ready = () => {
    const b = H.boat;
    return H.g.aboard && H.g.riding === null && !AWAY.on && b.kind !== "rowboat";
  };
  // friends who are at the line as well, in a boat of their own with a sail
  const rivals = () => {
    const [x, z] = line();
    return [...TOGETHER.people]
      .filter(
        ([id, p]) =>
          p.ship.to && p.on === id && p.ship.kind !== "rowboat" && Math.hypot(p.ship.x - x, p.ship.z - z) < 330,
      )
      .map(([id, p]) => [id, p.who]);
  };
  // with: the numbers of all who race, when they are people. Then there are no penguins: every page would have its own
  const start = with_ => {
    if (!ready() || X) return;
    const F = with_ ? null : rivals(),
      ids = with_ || (F.length ? [TOGETHER.id, ...F.map(q => q[0])].sort((a, b) => a - b) : null);
    if (!with_ && ids) TOGETHER.send({ t: "sail", a: "go", L: ids });
    const [x, z] = line(),
      a = way(),
      Q = H.ships[H.boat.kind],
      many = ids ? ids.length : 4,
      gap = ids ? 44 : Q.wide * 2 + 16,
      put = (o, k) => Object.assign(o, { x: x + Math.cos(a) * (k - (many - 1) / 2) * gap, z: z - Math.sin(a) * (k - (many - 1) / 2) * gap, yaw: a, v: 0, tr: 0, slip: 0, sea: null }); // prettier-ignore
    put(H.boat, ids ? ids.indexOf(TOGETHER.id) : 0);
    H.boat.set = 0;
    A.st.yaw = a + Math.PI;
    X = {
      ph: "wait",
      t: -3.4,
      said: 4,
      n: 0,
      in: [],
      // friends: how far each has got, and how long he took once he is in
      F: new Map((ids || []).filter(i => i !== TOGETHER.id).map(i => [i, { next: 0, time: null }])),
      L: ids
        ? []
        : CREWS.map(([name, pace, look], k) => {
            const o = put({ kind: H.boat.kind, look, live: {} }, k + 1);
            return { n: 20 + k, name, pace: pace * (0.985 + Math.random() * 0.03), o, next: 0, said: -99, crew: TRAFFIC.crew(o), lane: (k - 1) * 0.42, off: Math.random() * TAU };
          }),
    }; // prettier-ignore
    SOUND.pop();
    W3 = W3 || TOUCH("racetags");
    W3.show(true);
    $("racing").hidden = false;
    show();
  };
  // what comes from a friend: that it begins, or that he is over the line
  const heard = (i, m) => {
    if (m.a === "go") {
      const L = Array.isArray(m.L) ? m.L.slice(0, 8).filter(v => Number.isInteger(v) && v >= 0 && v < 99) : [],
        [x, z] = line();
      if (
        L.length > 1 &&
        L.includes(TOGETHER.id) &&
        L.includes(i) &&
        ready() &&
        Math.hypot(H.boat.x - x, H.boat.z - z) < 420
      )
        start([...new Set(L)].sort((a, b) => a - b));
    } else if (m.a === "in" && X && X.F.has(i) && typeof m.s === "number" && m.s > 5 && m.s < 3600)
      X.F.get(i).time = m.s;
    else if (m.a === "out" && X) X.F.delete(i);
  };
  const stop = () => {
    if (X && X.F.size && X.ph !== "done") TOGETHER.send({ t: "sail", a: "out" });
    X = null;
    if (W3) W3.show(false);
    $("racing").hidden = true;
  };
  // how far somebody has got: buoys behind him, and how near the next one is
  const along = (n, o) => {
    const C = course(),
      [x, z] = C[Math.min(n, C.length - 1)],
      [u, v] = n ? C[Math.min(n, C.length) - 1] : line();
    return n + (n >= C.length ? 1 : 1 - Math.min(1, Math.hypot(x - o.x, z - o.z) / Math.hypot(x - u, z - v)));
  };
  const place = () => {
    const me = along(X.n, H.boat);
    let n = X.in.length + X.L.filter(q => !X.in.includes(q) && along(q.next, q.o) > me).length;
    for (const [i, f] of X.F) {
      const p = TOGETHER.people.get(i);
      if (f.time !== null || (p && along(f.next, p.ship) > me)) n++;
    }
    return n;
  };
  const secs = t =>
    Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0") + "." + Math.floor((t * 10) % 10);
  // which way the next buoy is from where one looks: to the left below nothing, to the right above it
  const turn = () => {
    const c = course()[Math.min(X.n, COURSE.length - 1)];
    return -A.turn(Math.atan2(c[0] - H.boat.x, c[1] - H.boat.z) - (A.st.yaw + Math.PI));
  };
  const show = () => {
    const e = $("racing"),
      p = place(),
      t =
        X.ph === "wait"
          ? ["On your marks", ""]
          : X.ph === "done"
            ? [ORDER[X.place] + " over the line", secs(X.time) + (X.record ? ", your best" : "")]
            : [
                (turn() < -0.55 ? "◀  " : "") + ORDER[p] + (turn() > 0.55 ? "  ▶" : ""),
                X.n + " of " + COURSE.length + "  ·  " + secs(X.t),
              ];
    if (e.dataset.t === t.join()) return;
    e.dataset.t = t.join();
    e.replaceChildren(H.el("b", "", t[0]), H.el("span", "", t[1]));
  };
  const finish = () => {
    const S = mine(),
      k = H.boat.kind,
      t = Math.round(X.t * 10) / 10;
    X.place = Math.min(3, X.in.length + [...X.F.values()].filter(f => f.time !== null && f.time < t).length);
    X.time = t;
    if (X.F.size) TOGETHER.send({ t: "sail", a: "in", s: t });
    X.record = !S.best[k] || t < S.best[k];
    X.ph = "done";
    X.end = T;
    S.n++;
    if (X.record) S.best[k] = t;
    H.earn(PAY[X.place], A.st.me);
    if (X.place === 0) {
      if (!S.won++)
        H.toast("Chips has a sail for that, and only for that. Ask him about emblems.", "First over the line");
      H.wish("Won a race under sail");
      SOUND.prize();
      BOATS.fire(H.boat, 1);
    } else SOUND.clink();
    H.log(
      (X.place ? ORDER[X.place] : "First, by a beak,") +
        " in a race round Hearth Isle, " +
        secs(t) +
        " in the " +
        k +
        ".",
    );
    H.keep();
  };
  const tick = dt => {
    T += dt;
    if (!X) return;
    if (!H.g.aboard || AWAY.on || H.g.riding !== null) return stop();
    const C = course(),
      b = H.boat;
    X.t += dt;
    if (X.ph === "wait") {
      const n = Math.ceil(-X.t);
      if (n < X.said && n > 0) {
        X.said = n;
        SOUND.tone(392, "chimes", 0.8);
        H.float(String(n), b.x, 26, b.z);
      }
      if (X.t >= 0) {
        X.ph = "go";
        SOUND.tone(784, "chimes", 1);
        SOUND.boom(b.x, b.z);
        H.float("Go!", b.x, 26, b.z);
      }
      b.v = b.tr = 0;
    }
    if (X.ph === "go" && Math.hypot(C[X.n][0] - b.x, C[X.n][1] - b.z) < NEAR + H.ships[b.kind].wide) {
      X.n++;
      SOUND.tone(523 * 2 ** ((X.n * 2) / 12), "chimes", 0.9);
      if (X.n === C.length) finish();
    }
    const Q = H.ships[b.kind],
      me = along(X.n, b);
    for (const [i, f] of X.F) {
      const p = TOGETHER.people.get(i);
      if (!p) X.F.delete(i);
      // (told by where his boat is, a little generously, for it is shown a moment late; and if one was missed the next will do)
      else
        for (let k = f.next; k < Math.min(C.length - 1, f.next + 3); k++)
          if (Math.hypot(C[k][0] - p.ship.x, C[k][1] - p.ship.z) < NEAR + 60) f.next = k + 1;
    }
    for (const q of X.L) {
      const o = q.o,
        over = q.next >= C.length,
        p = C[Math.min(q.next, C.length - 1)],
        r = q.next + 1 < C.length ? C[q.next + 1] : null,
        // (each takes the buoys a little nearer or further out than the next, and looks ahead to the one after)
        i = home(),
        e = Math.hypot(p[0] - i.x, p[1] - i.z),
        w = 1 + (q.lane * 40 + Math.sin(T * 0.23 + q.off) * 16) / e,
        near = r ? Math.max(0, 1 - Math.hypot(p[0] - o.x, p[1] - o.z) / 240) * 0.35 : 0,
        tx = i.x + (p[0] - i.x) * w + (r ? (r[0] - p[0]) * near : 0),
        tz = i.z + (p[1] - i.z) * w + (r ? (r[1] - p[1]) * near : 0),
        a = A.turn(Math.atan2(tx - o.x, tz - o.z) - o.yaw),
        // (whoever is far ahead goes easy, and whoever is far behind finds something in the locker)
        kind = 1 + Math.max(-0.07, Math.min(0.03, (me - along(q.next, o)) * 0.06)),
        want =
          X.ph === "wait"
            ? 0
            : over
              ? Q.go[0] * 0.5
              : Q.go[1] *
                q.pace *
                kind *
                (0.35 + 0.65 * Math.max(0, Math.cos(a))) *
                (Math.abs(a) > 0.9 && Math.hypot(p[0] - o.x, p[1] - o.z) < 210 ? 0.45 : 1); // (or she would go round and round it)
      o.v += (want - o.v) * (1 - Math.exp(-dt * 1.7 * (12 / Q.long) ** 0.34));
      o.tr +=
        (Math.max(-Q.turn, Math.min(Q.turn, a * 1.9)) * (X.ph === "wait" ? 0 : 1) - o.tr) * (1 - Math.exp(-dt * 4));
      o.yaw += o.tr * dt;
      o.x += Math.sin(o.yaw) * o.v * dt;
      o.z += Math.cos(o.yaw) * o.v * dt;
      // (hull by hull, and not by their middles: whoever is run into gives way to the side, and nobody is held up by it)
      for (const u of [H.boat, ...X.L.map(l => l.o)]) {
        if (u === o || Math.hypot(u.x - o.x, u.z - o.z) > Q.long * 2) continue;
        for (const f of [-0.62, 0, 0.62])
          for (const g of [-0.62, 0, 0.62]) {
            const ex = o.x + Math.sin(o.yaw) * Q.long * f - u.x - Math.sin(u.yaw) * Q.long * g,
              ez = o.z + Math.cos(o.yaw) * Q.long * f - u.z - Math.cos(u.yaw) * Q.long * g,
              e = Math.hypot(ex, ez) || 1,
              m = Math.min(Q.wide * 2 - e, dt * 16);
            if (m > 0) {
              // across her own way, whichever side she is on already
              const [c, v] = [Math.cos(o.yaw), Math.sin(o.yaw)],
                k = (ex * c - ez * v || q.lane + 0.1) >= 0 ? 1 : -1;
              o.x += c * k * m;
              o.z -= v * k * m;
            }
          }
      }
      if (!over && X.ph !== "wait" && Math.hypot(p[0] - o.x, p[1] - o.z) < NEAR + Q.wide) {
        q.next++;
        if (q.next === C.length) {
          X.in.push(q);
          for (const c of q.crew) A.strike(c, "cheer");
        }
      }
      TRAFFIC.seat(q, dt);
    }
    if (X.ph === "done" && T - X.end > 9) return stop();
    W3.sweep(A.cv);
    show();
  };
  // ---- the buoys: a round float with a pole and a flag, the two of the line larger
  const buoy = () => {
    if (marks) return marks;
    const M = new B3Mesh(),
      hx = b3.hex,
      red = hx(0xe0483c),
      white = hx(0xfff8ea);
    M.seed = b3.rnd(4);
    M.lathe(0, 0, [[4.2, -1.4], [5.4, 0.2], [5, 1.8], [3, 3], [1, 3.4]], 14, t => (t > 0.3 && t < 0.62 ? white : red), { num: -1 }); // prettier-ignore
    M.lathe(
      0,
      0,
      [
        [0.5, 3],
        [0.36, 27],
      ],
      7,
      white,
      { num: -1 },
    );
    M.ball(0, 27.4, 0, 0.9, 0.9, 0.9, hx(0xf8c040), { seg: 8, rows: 5, num: -1 });
    const N = 8;
    for (let k = 0; k < N; k++) {
      const u = [k / N, (k + 1) / N],
        P = (q, v) => [0.3 + q * 13, 26 - v * 7.6 * (1 - q * 0.45) - q * 1.7, Math.sin(q * 5) * 0.9 * q];
      for (let j = 0; j < 2; j++)
        M.sides([P(u[0], j / 2), P(u[0], (j + 1) / 2), P(u[1], (j + 1) / 2), P(u[1], j / 2)], (k + j) % 2 ? white : red, (k + j) % 2 ? white : red, { kind: 0 }); // prettier-ignore
    }
    return (marks = A.R.mesh(new Float32Array(M.v)));
  };
  const scene = (s, out) => {
    if (AWAY.on || SWIM.under || INDOORS.inside) return;
    const e = s.cam.eye,
      far = A.afar(1500),
      V = A.b3,
      sea = H.isles.SEA,
      C = course(),
      a = way(),
      [x, z] = line(),
      w = 74,
      put = (px, pz, k) => {
        if (Math.hypot(e[0] - px, e[2] - pz) < far)
          s.world.push({ m: buoy(), M: V.trs([px, sea + SWELL.at(px, pz), pz], 0.7 + Math.sin(T * 0.4 + px) * 0.1, [k, k, k], Math.sin(T * 0.9 + pz) * 0.05, Math.cos(T * 0.8 + px) * 0.05) }); // prettier-ignore
      };
    if (Math.hypot(e[0] - home().x, e[2] - home().z) > far + 900) return;
    s.world = s.world.slice();
    for (const q of [-w, w]) put(x + Math.cos(a) * q, z - Math.sin(a) * q, 1.3);
    if (!X) return;
    C.forEach(([u, v], k) => k >= X.n && put(u, v, 1));
    // the one that comes next has a ring of light round it, and a light over it that is seen from far off
    if (X.n < C.length) {
      const [u, v] = C[X.n],
        y = sea + SWELL.at(u, v);
      for (let k = 0; k < 40; k++) {
        const b = (k / 40) * TAU + T * 0.35;
        out.dot([u + Math.sin(b) * NEAR * 0.8, y + 1.6 + Math.sin(T * 3 + k) * 0.5, v + Math.cos(b) * NEAR * 0.8], 1.5, [1, 0.84, 0.36], 0.85, { s: 0, add: 0.7 }); // prettier-ignore
      }
      // (and its number, which sails don't hide)
      if (W3 && Math.abs(turn()) < 0.75)
        W3.tag("next", X.n + 1 < C.length ? String(X.n + 1) : "Last", [u, y + 38, v], null, { cls: "big" });
      for (let k = 0; k < 14; k++)
        out.dot([u, y + 34 + k * 5 + ((T * 14) % 5), v], 1.9 - k * 0.09, [1, 0.8, 0.3], 0.8 - k * 0.05, {
          s: 0,
          add: 0.8,
        });
    }
    for (const q of X.L) TRAFFIC.show(s, out, q);
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      X = null;
    },
    begin: () => start(),
    heard,
    tick,
    scene,
    stop,
    // (nobody is off before the word)
    get held() {
      return !!X && X.ph === "wait";
    },
    get on() {
      return !!X;
    },
    // (in a race there is little else to do with one's hands: isles.js)
    during: () => (X && X.ph !== "done" ? ["Give up the race", stop] : null),
    lay: cam => X && cam && W3 && W3.lay(cam, cam.fov, true),
    offer: () => {
      if (X) return null;
      if (!ready()) return null;
      const [x, z] = line();
      if (Math.hypot(H.boat.x - x, H.boat.z - z) > 190) return null;
      const F = rivals();
      return ["Race " + (F.length ? F.map(q => q[1]).join(" and ") : "the penguins"), () => start()];
    },
    hulls: () => (X ? X.L.map(q => q.o) : []),
    won: () => (H.S.raced || {}).won > 0,
    course,
    line,
    get state() {
      return X;
    },
  };
})();
