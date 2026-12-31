// What stands about out there is there to be used: one sits down on a bench, lies in a hammock, swings, looks through a telescope, plays the drums. It makes no difference whether it came with the island (PLAN, land2.js) or somebody put it out. Friends who live here come and sit down as well. Friends who are over see all of it, for a pose and a place are sent anyway.
// USE says what can be done with what: a model by its name and [the word, how: a function of the thing]. A new thing wants a line there and, if one sits on it, its places in SEATS. isles.js calls start, tick, drive, scene, offer, eye, and asks holds(b) before it lets somebody go about their day. Whoever is moved by words uses the same things by the same act: settle(b, "sit", "sleep" or "use"), leave(b), about(b) for where they stand, and what(b) for what somebody is seen to do there. In the save: S.uses {honey: the day, shells: [the day, how many], far: the furthest leap off a swing}. Author: wingnut.
"use strict";
const USES = (() => {
  const TAU = Math.PI * 2,
    { add, mix } = b3,
    rnd = (a, b) => a + Math.random() * (b - a),
    one = L => L[(Math.random() * L.length) | 0],
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // places, in the thing's own measure: [across, forward, up, which way one looks (0: as the thing does), pose]
  const SEATS = {
    w_bench: [[-3.2, 0.2, 0, 0, "bench"], [3.2, 0.2, 0, 0, "bench"]], // prettier-ignore
    w_deckchair: [[0, 0.4, 2.1, 0, "sit"]],
    w_hammock: [[0, 0, 1.9, 0, "sleep"]],
    w_beanbag: [[0, 1.2, 1.6, 0, "sit"]],
    fs_stool: [[0, 0, 0, 0, "bench"]],
    w_picnic: [[0, -7, 0, 0, "sit"], [7.5, 0, 0, -1.57, "sit"], [-7.5, 0, 0, 1.57, "sit"], [0, 7, 0, 3.14, "sit"]], // prettier-ignore
  };
  let H = null,
    A = null,
    T = 0,
    X = null, // what I am at: {p: the thing, how, t, seat}
    with1 = [], // who has come along: {b, p, seat, there}
    dots = [],
    tune = null, // a record that is on: {t, n, x, z}
    calls = 0,
    label = null;
  const mine = () => {
      const q = H.S.uses && typeof H.S.uses === "object" && !Array.isArray(H.S.uses) ? H.S.uses : (H.S.uses = {});
      if (!Array.isArray(q.shells)) q.shells = [0, 0];
      return q;
    },
    today = () => MORE.today(),
    spot = (p, u, v) => {
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw),
        k = p.size;
      return [p.x + (c * u + s * v) * k, p.z + (-s * u + c * v) * k];
    },
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    everybody = () => [...A.st.herd, ...[...TOGETHER.people.values()].map(p => p.b).filter(Boolean)],
    taken = (x, z, but) => everybody().some(b => b !== but && Math.hypot(b.x - x, b.z - z) < 2.6 && b.act);

  // how high his hips are as he sits (legs are of all lengths): `bench` lets them down by not quite half (ACTS, src/hd2dmon.js)
  const hips = b => {
    const L = HD_MONS[b.name].rig.filter(q => q[5] === "leg" || /^leg/.test(q[0]));
    return L.length ? 0.54 * Math.max(...L.map(q => q[3])) * b.k : 0;
  };
  // ---- to sit, and to lie down
  const seated = (b, p, q) => {
    const [x, z] = spot(p, q[0], q[1]);
    b.x = x;
    b.z = z;
    b.y = A.high(p.x, p.z) + q[2] * p.size;
    // (whoever is short sits with their feet off the ground)
    if (q[4] === "bench") b.y += Math.max(0, (p.name === "fs_stool" ? 5.2 * p.size : 4.7 * p.size) - hips(b));
    b.up = 0;
    b.yaw = b.want = p.yaw + q[3];
    if (b.act !== q[4] || b.stop) {
      b.act = "";
      b.actK = 0;
      A.strike(b, q[4]);
    }
  };
  const sit = p => {
    const m = A.st.me,
      L = SEATS[p.name]
        .map(q => [q, spot(p, q[0], q[1])])
        .filter(([, s]) => !taken(s[0], s[1], m))
        .sort((a, b) => Math.hypot(a[1][0] - m.x, a[1][1] - m.z) - Math.hypot(b[1][0] - m.x, b[1][1] - m.z));
    if (!L.length) return H.toast("There's no room left on it.", null);
    seated(m, p, L[0][0]);
    SOUND.tap();
    X = { p, how: "seat", seat: L[0][0], t: 0, yaw: A.st.yaw };
    calls = rnd(3, 6);
    if (p.name === "w_hammock")
      H.toast(H.fresh(["It sways. You sway. That's the whole plan.", "Five minutes. Or the afternoon."]), null);
  };
  // somebody comes over, as long as there is a place
  const invite = (p, most) => {
    if (H.visiting() || with1.filter(w => w.p === p).length >= most) return;
    const free = (SEATS[p.name] || []).filter(q => {
      const s = spot(p, q[0], q[1]);
      return q !== X.seat && !taken(s[0], s[1]) && !with1.some(w => w.seat === q);
    });
    if (!free.length) return;
    const m = A.st.me,
      b = A.st.herd.filter(b => !b.guest && !b.held && !b.talk && !b.fishing && !b.rider && !b.inn && !b.fly && b.name !== "duke" && b.K.legs !== false && b.act !== "sleep" && !holds(b) && !TAG.holds(b) && dist(b, m) < 120).sort((a, c) => dist(a, m) - dist(c, m))[0]; // prettier-ignore
    if (!b) return;
    b.path = b.then = b.job = null;
    b.stop = true;
    with1.push({ b, p, seat: free[0], t: 0, there: false });
  };
  // by themselves, on an ordinary day: somebody with nothing to do sees a free bench not far off
  let idle = 4;
  const alone = dt => {
    if (H.visiting() || (idle -= dt) > 0) return;
    idle = rnd(5, 12);
    const m = A.st.me;
    if (with1.filter(w => w.solo).length >= 4) return;
    const b = one(A.st.herd.filter(b => !b.guest && !b.held && !b.talk && !b.hold && !b.act && !b.fishing && !b.rider && !b.inn && !b.fly && !b.up && !b.deck && b.name !== "duke" && b.K.legs !== false && !H.g.crew.includes(b) && !holds(b) && !TAG.holds(b) && dist(b, m) < 260)); // prettier-ignore
    if (!b) return;
    const L = [];
    for (const p of A.st.props) {
      if (dist(p, b) > 130 || (X && X.p === p) || (p.name === "fs_stool" && (p.fixed || p.table))) continue;
      if (p.name === "w_swing" && b.size < 18 && !with1.some(w => w.p === p)) L.push([p, null]);
      for (const q of SEATS[p.name] || []) {
        const s = spot(p, q[0], q[1]);
        // (nobody lies down to sleep in the middle of the morning)
        if (q[4] === "sleep" && !H.dark() && Math.random() < 0.5) continue;
        if (!taken(s[0], s[1]) && !with1.some(w => w.p === p && w.seat === q)) L.push([p, q]);
      }
    }
    if (!L.length) return;
    const [p, seat] = one(L);
    b.path = b.then = b.job = null;
    with1.push({ b, p, seat, t: 0, there: false, solo: rnd(18, 55), swing: !seat });
  };
  const holds = b => with1.some(w => w.b === b),
    let1 = w => {
      with1 = with1.filter(q => q !== w);
      TREK.forget(w.b);
      w.b.ways = undefined;
      w.b.stop = true;
      w.b.deck = null;
      w.b.ways = undefined;
      if (w.swing) {
        w.b.act = "";
        w.b.actK = 0;
      }
      w.b.y = A.high(w.b.x, w.b.z);
    };
  const SAID = {
    w_bench: ["Good bench, this.", "You can see all of it from here.", "Budge up.", "I like it when nobody's in a hurry.", "Is that my island or yours? I always forget."], // prettier-ignore
    w_picnic: ["Is anybody having that one?", "I brought nothing. I brought myself.", "Sandwiches taste better on the floor. It's science.", "Pass the round one."], // prettier-ignore
    dance: ["Play it again!", "Oh, I KNOW this one.", "My feet are doing it by themselves."],
  };
  const live = (b, dt) => {
    const w = with1.find(q => q.b === b);
    if (!w) return;
    w.t += dt;
    A.leaping(b, dt);
    A.settle(b, dt);
    if (w.dance) {
      A.go(b, 0, 0, false, dt);
      if (!b.act) A.strike(b, "dance");
      if ((w.dance -= dt) <= 0) let1(w);
      return;
    }
    if (!A.st.props.includes(w.p)) return void (w.off ? leave(b, "taken away") : let1(w)); // (it was picked up)
    if (w.how) return playing(w, dt);
    const [x, z] = w.swing ? spot(w.p, 0, 3) : spot(w.p, w.seat[0], w.seat[1]);
    if (!w.there) {
      const off = Math.hypot(x - b.x, z - b.z);
      // (as near as his feet get him: the rest is past the arm of it, or between it and the table, and there he squeezes through)
      if (off > 3.4 && off < 10 && TREK.there(b)) w.close = true;
      if (w.close && off > 3.4 && off < 12) {
        const v = Math.min(off, 13 * dt);
        A.tread(b, v, dt);
        b.amp += (1 - b.amp) * (1 - Math.exp(-dt * 9));
        b.x += ((x - b.x) / off) * v;
        b.z += ((z - b.z) / off) * v;
        b.want = Math.atan2(x - b.x, z - b.z);
        b.yaw += A.turn(b.want - b.yaw) * (1 - Math.exp(-dt * 8));
        return;
      }
      if (off > 4.5 && w.t < 40 && !w.close) {
        // (the last bit is through what one sits on)
        const q = TREK.next(b, x, z, 4.2, dt);
        if (q) A.go(b, q[0] - b.x, q[1] - b.z, off > 45, dt);
        else A.go(b, 0, 0, false, dt);
        // (there is no way to it: then he thinks of something else)
        if (TREK.there(b) && off >= 9) return void let1(w);
        return;
      }
      if (off > 9) return void let1(w);
      TREK.forget(b);
      if (w.swing && ((X && X.p === w.p) || with1.some(q => q !== w && q.swing && q.there && q.p === w.p)))
        return void let1(w);
      w.there = true;
      w.t = 0;
      if (w.swing) {
        hang(w.p).v = 0.5;
        return;
      }
      seated(b, w.p, w.seat);
      if (X && X.p === w.p) {
        w.met = 1;
        H.bond(A.st.me, b, 2);
        H.say(b, H.fresh(SAID[w.p.name] || SAID.w_bench));
      }
      return;
    }
    if (w.swing) {
      A.go(b, 0, 0, false, 0);
      if (w.off && X && X.p === w.p) return void leave(b, "wanted by whoever plays");
      if (w.t > w.solo || (X && X.p === w.p)) let1(w);
      return;
    }
    seated(b, w.p, w.seat);
    A.go(b, 0, 0, false, dt);
    // (whoever is moved by words speaks for themselves, and stays till they are told otherwise)
    if (w.off) return;
    // (somebody has sat down beside them)
    if (X && X.p === w.p && !w.met && X.t > 1.2) {
      w.met = 1;
      H.bond(A.st.me, b, 2);
      if (b.act !== "sleep") H.say(b, H.fresh(SAID[w.p.name] || SAID.w_bench));
    }
    if (X && X.p === w.p && b.act !== "sleep" && Math.random() < dt * 0.03)
      H.say(b, H.fresh(SAID[w.p.name] || SAID.w_bench));
    // (they stay a while after one has gone)
    if (!X || X.p !== w.p) w.left = (w.left || 0) + dt;
    if (w.solo ? w.t > w.solo && w.left > 1 : w.left > 5) let1(w);
  };

  // somebody moved by words is at the drums or the piano, for as long as a piece is, or at the telescope for as long as they like
  const BEAT = 0.24,
    PIECE = 128, // (beats)
    // (which of the three, for each beat: -1 is a rest)
    RUNS = { w_drums: [0, -1, 1, -1, 0, 0, 1, -1, 0, -1, 1, -1, 0, 0, 1, 2], w_piano: [0, -1, 1, 1, 1, -1, 2, -1, 0, -1, 1, 1, 2, 1, 1, -1] }; // prettier-ignore
  const playing = (w, dt) => {
    const { b } = w;
    if (X && X.p === w.p) return leave(b, "wanted by whoever plays");
    A.go(b, 0, 0, false, dt);
    if (b.act !== w.act || b.stop) {
      b.act = "";
      A.strike(b, w.act);
    }
    if (w.how === "scope") return;
    drummed(dt, b, w);
    if (w.t < (w.n + 3) * BEAT) return;
    if (w.n >= PIECE) return leave(b, "", "You played your piece to the end.");
    const i = RUNS[w.p.name][w.n++ % 16];
    if (i >= 0) struck(b, w, i, clamp(1.15 - dist(b, A.st.me) / 120));
  };

  // ---- the swing. It goes by itself like any weight on a rope; whoever sits on it gives it a push at the right moment, or at the wrong one
  const hang = p => (p.swing = p.swing || { a: 0, v: 0 });
  const swings = () => A.st.props.filter(p => p.name === "w_swing");
  const seatOf = p => {
    const V = A.b3,
      k = p.size;
    return V.mm(V.trs([p.x, A.high(p.x, p.z) - 0.05, p.z], p.yaw, [k, k, k]), V.mm(V.trs([0, 14.4, 0], 0, [1, 1, 1], -hang(p).a), V.trs([0, -14.4, 0], 0, [1, 1, 1]))); // prettier-ignore
  };
  const swing = p => {
    for (const w of with1.slice()) if (w.swing && w.p === p) w.off ? leave(w.b, "wanted by whoever plays") : let1(w);
    X = { p, how: "swing", t: 0, best: 0 };
    hang(p).v = 0.55;
    SOUND.whoosh();
    if (SAVE.first("swing")) {
      H.toast("Push as it starts back down, and it goes higher. Then jump.", "The swing");
    }
  };
  const push = () => {
    if (!X || X.how !== "swing") return;
    const q = hang(X.p),
      // (best just after it has turned)
      good = Math.abs(q.a) > 0.1 ? clamp(Math.abs(q.a) / 0.35) * (q.a * q.v <= 0 ? 1 : 0.15) : 0.8;
    q.v += Math.sign(q.v || 1) * 0.42 * good;
    X.push = 0.35;
    SOUND.whoosh();
    if (good > 0.7) for (let k = 0; k < 6; k++) puff(A.st.me, [1, 0.95, 0.7]);
  };
  const jump = () => {
    const q = hang(X.p),
      m = A.st.me,
      R = 10 * X.p.size,
      f = q.v * R * Math.cos(q.a) * 1.7,
      y = Math.max(0.2, m.y - A.high(m.x, m.z));
    X = { how: "air", t: 0, x: m.x, z: m.z, y, vy: 12 + Math.abs(q.v * R * Math.sin(q.a)) * 1.2, dx: Math.sin(m.yaw) * f, dz: Math.cos(m.yaw) * f }; // prettier-ignore
    m.deck = null;
    m.act = "";
    m.actK = 0;
    SOUND.whoosh();
  };
  const puff = (b, c) => dots.push({ p: [b.x + rnd(-2, 2), b.y + rnd(2, 8), b.z + rnd(-2, 2)], v: [rnd(-3, 3), rnd(1, 6), rnd(-3, 3)], g: 0, t: 0, l: rnd(0.4, 0.9), c, r: 0.5 }); // prettier-ignore

  // ---- a telescope: one's own eye at the end of it, a long way off
  const scope = p => {
    const m = A.st.me,
      [x, z] = spot(p, 0, -6.5);
    m.x = x;
    m.z = z;
    m.y = A.high(x, z);
    m.act = "";
    A.strike(m, "think");
    m.yaw = m.want = p.yaw;
    X = { p, how: "scope", t: 0, ...free(p), y0: A.st.yaw, p0: A.st.pitch, z0: A.st.zoom, fov: 0.2 };
    document.body.classList.add("scope");
    SOUND.tap();
  };
  // which way it looks at first: to an island with nothing in the way, trees above all
  const free = p => {
    const L = H.isles.L.filter(i => Math.hypot(i.x - p.x, i.z - p.z) > i.r + 40).map(i => [Math.atan2(i.x - p.x, i.z - p.z), Math.hypot(i.x - p.x, i.z - p.z)]); // prettier-ignore
    const y = A.high(p.x, p.z) + 13.2 * p.size,
      bodies = [...LOCALS.bodies.values(), ...A.st.herd].map(b => [b.x, b.z]);
    let best = p.yaw,
      far = 600,
      n = 1e9;
    for (const [a, l] of L) {
      let bar = l / 900 + Math.abs(A.turn(a - p.yaw)) * 0.12;
      for (const [x, z] of [...A.st.land.stands, ...bodies]) {
        const u = (x - p.x) * Math.sin(a) + (z - p.z) * Math.cos(a),
          v = Math.abs((x - p.x) * Math.cos(a) - (z - p.z) * Math.sin(a));
        if (u > 4 && u < 190 && v < 9 + u * 0.05) bar += v < 6 ? 1 : 0.4;
      }
      if (bar < n) ((n = bar), (best = a), (far = l));
    }
    return { a: best, e: Math.atan2(9 - y, far) };
  };
  const what = () => {
    // (which island is in the middle of the picture)
    let best = null,
      n = 0.12;
    for (const i of H.isles.L) {
      const l = Math.hypot(i.x - X.p.x, i.z - X.p.z);
      if (l < i.r) continue;
      const d = Math.abs(A.turn(Math.atan2(i.x - X.p.x, i.z - X.p.z) - X.a)) - (i.r / l) * 0.7;
      if (d < n && X.e < 0.25) ((n = d), (best = i));
    }
    return best ? best.name : X.e > 0.35 ? (H.dark() ? "Stars. All of them." : "The sky. There's a lot of it.") : "";
  };

  // ---- to play on: a word, and what it sounds like
  const PLAY = {
    w_drums: {
      at: [0, -5.6, 0],
      L: [["Boom", k => SOUND.tone(98, "drum", 1.1 * k)], ["Tap", k => SOUND.tone(210, "drum", 0.8 * k)], ["Crash", k => k > 0.5 && (SOUND.rattle(3), SOUND.clink())]], // prettier-ignore
    },
    w_piano: {
      at: [0, 6.4, 3.14],
      L: [["Low", k => note([130.8, 146.8, 164.8, 196], k)], ["Middle", k => note([261.6, 293.7, 329.6, 392, 440], k)], ["High", k => note([523.3, 587.3, 659.3, 784, 880], k)]], // prettier-ignore
    },
  };
  let step = 0;
  // (up and down in fifths and thirds, so that whatever is pressed goes with what was)
  const note = (L, k) => {
    step += one([-1, 1, 1, 2, -2]);
    SOUND.tone(L[((step % L.length) + L.length) % L.length], "uke", k);
  };
  const play = p => {
    const m = A.st.me,
      q = PLAY[p.name],
      [x, z] = spot(p, q.at[0], q.at[1]);
    m.x = x;
    m.z = z;
    m.y = A.high(x, z);
    m.yaw = m.want = p.yaw + q.at[2];
    m.act = "";
    A.strike(m, "tinker");
    X = { p, how: "play", t: 0, hits: [], q };
  };
  const strike = i => X && X.how === "play" && struck(A.st.me, X, i, 1);
  // m, who is at it, strikes number i of what is there. X: how it stands with them, loud: how loud it is where I am
  const struck = (m, X, i, loud) => {
    if (loud > 0) X.q.L[i][1](loud);
    X.hits = [...X.hits.filter(t => T - t < 4), T];
    // (the hands take turns at it: drummed, below)
    X.hand = -(X.hand || 1);
    X.hit = { i, s: X.hand, t: 0 };
    for (let k = 0; k < 4; k++) puff(m, one([[1, 0.6, 0.8], [0.6, 0.9, 1], [1, 0.9, 0.5]])); // prettier-ignore
    // (it takes a few in a row for anybody's feet to notice)
    if (X.hits.length > 4) dancers(X.p, 5);
  };
  // at the drums, or whatever else is played standing: both hands over it all the while, and down goes the one whose turn it is
  const drummed = (dt, m = A.st.me, at1 = X) => {
    const X = at1,
      { p } = X,
      drums = p.name === "w_drums",
      M = b3.trs([p.x, A.high(p.x, p.z), p.z], p.yaw, p.size),
      // (which side of the thing is on his left)
      way = Math.cos(p.yaw - m.yaw) < 0 ? -1 : 1,
      q = X.hit;
    if (q) q.t += dt;
    for (const s of [1, -1]) {
      const on = q && q.s === s ? q : null,
        rest = drums ? [s * way * 2, 11.2, way * -0.6] : null,
        to = drums ? [[0, 9.2, way * -2], [s * way * 2, 9.8, 0], [s * way * 5.6, 6.6, -3]][on ? on.i : 1] || rest : null; // prettier-ignore
      let at = rest && b3.at(M, rest);
      if (!rest) at = GRIP.before(m, m.size * 0.36, s * m.size * (0.13 + (on ? on.i * 0.05 : 0)), m.size * 0.42);
      if (on && on.t < 0.36) {
        // (a little up first, then down hard, and back)
        const t = on.t,
          d = t < 0.07 ? -0.35 * Math.sin((t / 0.07) * 1.57) : t < 0.13 ? -0.35 + 1.35 * ((t - 0.07) / 0.06) ** 2 : 1 - clamp((t - 0.13) / 0.23) ** 0.7; // prettier-ignore
        at = drums ? mix(at, b3.at(M, to), d) : add(at, [0, -1.1 * d, 0]);
      } else at = add(at, [0, 0.35 * Math.sin(T * 5 + s), 0]);
      GRIP.hold(m, s, at, 0.25, clamp(X.t * 3), true);
    }
  };
  const dancers = (p, secs) => {
    if (H.visiting()) return;
    for (const b of A.st.herd) {
      const w = with1.find(q => q.b === b);
      if (w && w.dance) w.dance = Math.max(w.dance, secs);
      if (w || b.guest || b.held || b.talk || b.fishing || b.rider || b.inn || b.fly || b.act === "sleep" || dist(b, p) > 62) continue; // prettier-ignore
      b.path = b.then = b.job = null;
      with1.push({ b, p, seat: null, t: 0, dance: secs });
      A.strike(b, "dance");
      if (Math.random() < 0.4) H.say(b, H.fresh(SAID.dance));
    }
  };

  // ---- what is done in a moment
  const honey = p => {
    const S = mine();
    for (let k = 0; k < 14; k++) dots.push({ bee: 1, a: rnd(0, TAU), r1: rnd(3, 8), p: [p.x, 0, p.z], o: [p.x, A.high(p.x, p.z) + rnd(4, 9), p.z], v: [0, 0, 0], g: 0, t: 0, l: rnd(2, 5), c: [1, 0.8, 0.2], r: 0.45 }); // prettier-ignore
    SOUND.buzz();
    A.strike(A.st.me, "think");
    if (S.honey === today()) return H.toast(H.fresh(["They've given what they had for today. They'd like you to know that.", "Bzz. That means tomorrow."]), null); // prettier-ignore
    S.honey = today();
    MORE.add("i_honey", 1);
    SOUND.find(3);
    H.float("+1 honey", p.x, A.high(p.x, p.z) + 10, p.z);
    H.keep();
  };
  const well = p => {
    const S = mine(),
      n = S.shells[0] === today() ? S.shells[1] : 0;
    if (H.shells() < 1) return H.toast("You'd need a shell for that.", null);
    H.pay(1);
    S.shells = [today(), n + 1];
    SOUND.whistle(p.x, p.z);
    A.strike(A.st.me, "think");
    setTimeout(() => SOUND.plop(p.x, p.z, 0.5), 620);
    // (a wish a day has a chance; the ones after that are for the sound)
    if (n < 3 && Math.random() < 0.16) setTimeout(() => (SOUND.prize(), H.earn(25, A.st.me), H.toast("Something threw it back. With interest.", "The well")), 1500); // prettier-ignore
    else setTimeout(() => H.toast(H.fresh(["Plop. Wish made.", "It's a long way down. You'd counted to four.", "Somebody down there says thank you. Probably an echo.", "You wished for the same thing as last time."]), null), 1000); // prettier-ignore
    H.keep();
  };
  const TUNES = [
    [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 7],
    [0, 0, 7, 7, 9, 9, 7, -1, 5, 5, 4, 4, 2, 2, 0, -1],
    [0, 3, 5, 7, 10, 7, 5, 3, 0, 3, 5, 7, 12, 10, 7, 5],
  ];
  const record = p => {
    tune = { t: 0, n: 0, L: one(TUNES), p };
    SOUND.chimes();
    A.strike(A.st.me, "dance");
    dancers(p, 13);
  };
  const snow = p => {
    SOUND.chimes();
    const y = A.high(p.x, p.z);
    for (let k = 0; k < 90; k++) dots.push({ p: [p.x + rnd(-16, 16), y + rnd(10, 30), p.z + rnd(-16, 16)], v: [rnd(-1.5, 1.5), rnd(-4, -2), rnd(-1.5, 1.5)], g: 0, t: -rnd(0, 2), l: rnd(4, 7), c: [1, 1, 1], r: rnd(0.35, 0.7) }); // prettier-ignore
  };
  const pond = p => {
    const m = A.st.me,
      a = Math.atan2(m.x - p.x, m.z - p.z),
      r = p.r + 3.4;
    m.x = p.x + Math.sin(a) * r;
    m.z = p.z + Math.cos(a) * r;
    m.y = A.high(m.x, m.z);
    m.yaw = m.want = a + Math.PI;
    m.act = "";
    A.strike(m, "sit");
    SOUND.plop(m.x, m.z, 0.6);
    X = { p, how: "seat", seat: null, t: 0 };
  };
  const USE = {
    w_bench: ["Sit down", sit],
    w_deckchair: ["Lie back", sit],
    w_hammock: ["Lie in the hammock", sit],
    w_beanbag: ["Sit down", sit],
    w_picnic: ["Have a picnic", sit],
    fs_stool: ["Sit down", sit],
    w_swing: ["Swing", swing],
    w_telescope: ["Look through it", scope],
    w_drums: ["Play the drums", play],
    w_piano: ["Play the piano", play],
    w_beehive: ["Look for honey", honey],
    w_well: ["Throw in a shell", well],
    w_gramophone: ["Put a record on", record],
    w_jukebox: ["Pick a song", record],
    w_snowglobe: ["Shake it", snow],
    w_lilypond: ["Sit by the water", pond],
    w_flag: ["Play tag", p => TAG.play(p)],
    w_surfboard: ["Catch a wave", p => SURF.go(p)],
  };

  // (off a seat one gets up to where one looked, and not into the middle of it)
  const rise = (b, p, seat) => {
    for (const d of [5.4, 7, 9]) {
      const a = p.yaw + seat[3],
        x = b.x + Math.sin(a) * d,
        z = b.z + Math.cos(a) * d;
      if (A.blocked(b, x, z)) continue;
      [b.x, b.z] = [x, z];
      break;
    }
  };
  const up = () => {
    const was = X,
      m = A.st.me;
    X = null;
    if (!was) return;
    document.body.classList.remove("scope");
    if (label) label.hidden = true;
    if (was.how === "scope") [A.st.yaw, A.st.pitch, A.st.zoom] = [was.a + Math.PI, was.p0, was.z0];
    m.deck = null;
    m.stop = true;
    if (was.how === "swing" || was.how === "play") {
      m.act = "";
      m.actK = 0;
      m.ways = undefined;
    }
    if (
      was.how === "seat" &&
      was.seat &&
      Math.hypot(...[0, 1].map(i => [m.x, m.z][i] - spot(was.p, was.seat[0], was.seat[1])[i])) < 2
    )
      rise(m, was.p, was.seat);
    m.y = A.high(m.x, m.z);
  };
  const near = (m = A.st.me, fits = () => true) => {
    let best = null,
      d = 1e9;
    for (const p of A.st.props) {
      if (!fits(p)) continue;
      // (the stools of the card table are for cards)
      if (!Object.hasOwn(USE, p.name) || p.table || (p.name === "fs_stool" && p.fixed)) continue;
      if (p.name === "w_flag" && TAG.state) continue;
      const l = dist(p, m) - Math.min(p.r, 12);
      if (l < 7 && l < d) ((d = l), (best = p));
    }
    return best;
  };
  // ---- by words, for whoever has a body here: an agent who plays, or one who thinks for somebody who lives here
  const CALLED = { w_bench: "bench", w_deckchair: "deck chair", w_hammock: "hammock", w_beanbag: "beanbag", w_picnic: "picnic", fs_stool: "stool", w_swing: "swing", w_drums: "drum kit", w_piano: "piano", w_telescope: "telescope" }, // prettier-ignore
    // what can be done there: "sleep" in a hammock, "use" what isn't sat on, "sit" on all the others
    how = p => (p.name === "w_hammock" ? "sleep" : SEATS[p.name] || p.name === "w_swing" ? "sit" : "use"),
    // (not by b itself, nor by whoever is just getting up)
    inUse = (p, me) => (X && X.p === p) || with1.some(w => w.how && w.p === p) || everybody().some(b => b !== me && !b.stop && /^(tinker|think)$/.test(b.act) && dist(b, p) < 8 * p.size), // prettier-ignore
    rides = p => (X && X.p === p) || with1.some(w => w.swing && w.there && w.p === p) || everybody().some(b => b.act === "swing" && dist(b, p) < 12 * p.size), // prettier-ignore
    room = (p, b) =>
      SEATS[p.name]
        .filter(q => !(X && X.p === p && X.seat === q) && !with1.some(w => w.b !== b && w.p === p && w.seat === q))
        .map(q => [q, ...spot(p, q[0], q[1])])
        .filter(([, x, z]) => !taken(x, z, b))
        .sort((q, r) => Math.hypot(q[1] - b.x, q[2] - b.z) - Math.hypot(r[1] - b.x, r[2] - b.z))[0],
    at = (b, act) => near(b, p => Object.hasOwn(CALLED, p.name) && how(p) === act);
  // b sits down on whatever is at hand, or lies down in it. off(why): it was got off it by something else. -> {name, full}, or null if there is nothing
  const settle = (b, act, off = () => {}) => {
    const p = b.K.acts && !b.rider && at(b, act);
    if (!p) return null;
    const name = CALLED[p.name],
      sw = p.name === "w_swing",
      use = act === "use",
      q = !sw && !use && room(p, b);
    if (use ? inUse(p, b) : sw ? rides(p) : !q) return { name, full: true };
    if (b === A.st.me) {
      USE[p.name][1](p);
      return { name };
    }
    leave(b);
    b.path = b.then = b.job = null;
    b.look = undefined;
    if (use) {
      const scoped = p.name === "w_telescope",
        [u, v, r] = scoped ? [0, -6.5, 0] : PLAY[p.name].at,
        w = { b, p, seat: null, t: 0, there: true, solo: Infinity, off, how: scoped ? "scope" : "play", act: scoped ? "think" : "tinker", hits: [], n: 0, q: PLAY[p.name] }; // prettier-ignore
      with1.push(w);
      [b.x, b.z] = spot(p, u, v);
      b.y = A.high(b.x, b.z);
      b.yaw = b.want = scoped ? free(p).a : p.yaw + r;
      b.act = "";
      A.strike(b, w.act);
      return { name, sees: scoped ? isles(p) : null };
    }
    with1.push({ b, p, seat: sw ? null : q[0], t: 0, there: true, swing: sw, solo: Infinity, off });
    if (sw) {
      hang(p).v = 0.5;
      [b.x, b.z, b.y] = [p.x, p.z, A.high(p.x, p.z)];
      b.act = "swing";
      b.stop = false;
      b.actK = 0.35;
    } else seated(b, p, q[0]);
    return { name };
  };
  // does the ground rise into the way, from a telescope to what is d off?
  const hill = (p, a, d) => {
    const y = A.high(p.x, p.z) + 13.2 * p.size;
    // (the land one looks at is taken to be sixty high)
    for (let u = 8; u < Math.min(d, 420); u += 6)
      if (A.high(p.x + Math.sin(a) * u, p.z + Math.cos(a) * u) > y + ((60 - y) * u) / d) return true;
    return false;
  };
  // the islands to be made out through a telescope, the nearest first: those with nothing standing right before it that way, and no hill
  const isles = p =>
    H.isles.L.map(i => ({ i, d: Math.hypot(i.x - p.x, i.z - p.z), a: Math.atan2(i.x - p.x, i.z - p.z) }))
      .filter(
        ({ i, d, a }) =>
          d > i.r + 40 &&
          !A.st.land.stands.some(([x, z]) => {
            const u = (x - p.x) * Math.sin(a) + (z - p.z) * Math.cos(a);
            return u > 4 && u < 190 && Math.abs((x - p.x) * Math.cos(a) - (z - p.z) * Math.sin(a)) < 6;
          }) &&
          !hill(p, a, d - i.r),
      )
      .sort((p, q) => p.d - q.d)
      .map(({ i }) => i);
  // what somebody is seen to do at one of these, or ""
  const doing = b => {
    const w = b === A.st.me ? X : with1.find(w => w.b === b && w.how);
    return !w || !w.p ? "" : w.how === "play" ? "playing the " + CALLED[w.p.name] : w.how === "scope" ? "looking through a telescope" : ""; // prettier-ignore
  };
  // whatever b is at here is over for it. why, or the whole of it: what they are told
  const leave = (b, why, all) => {
    const w = with1.find(w => w.b === b);
    if (!w) return;
    let1(w);
    if (!w.off) return;
    if (w.seat) rise(b, w.p, w.seat);
    else if (w.swing && !A.blocked(b, ...spot(w.p, 0, 9))) [b.x, b.z] = spot(w.p, 0, 9);
    // (whoever plays stands there now)
    else if (w.how && why)
      for (const t of [1.57, -1.57, Math.PI]) {
        const [x, z] = [b.x + Math.sin(b.yaw + t) * 7, b.z + Math.cos(b.yaw + t) * 7];
        if (A.blocked(b, x, z)) continue;
        [b.x, b.z] = [x, z];
        break;
      }
    b.y = A.high(b.x, b.z);
    if (why || all) w.off(all || "The " + CALLED[w.p.name] + " is " + why + ", so you " + (w.how ? "stopped." : "got up.")); // prettier-ignore
  };
  // the nearest of each kind on the island b is on: {bench: {x, z, isle, near}}, a step in front of it
  const about = b => {
    const o = {},
      // (somebody of that size who is nowhere yet, or what lies higher or lower than b would seem shut off)
      free = Object.assign({}, b, { x: 1e6, z: 1e6, y: undefined }),
      L = A.st.props
        .filter(p => Object.hasOwn(CALLED, p.name) && !p.table && !(p.name === "fs_stool" && p.fixed))
        .filter(p => dist(p, b) < 260 && H.isles.at(p.x, p.z, 1.7) === b.isle)
        .sort((p, q) => dist(p, b) - dist(q, b));
    for (const p of L) {
      const n = CALLED[p.name];
      if (Object.hasOwn(o, n)) continue;
      const a = p.yaw + (p.name === "w_picnic" ? Math.PI : 0),
        d = Math.min(p.r, 12) + 3,
        w = [0, Math.PI, 1.57, -1.57]
          .map(t => [p.x + Math.sin(a + t) * d, p.z + Math.cos(a + t) * d])
          .find(([x, z]) => !A.blocked(free, x, z));
      if (w) o[n] = { x: w[0], z: w[1], isle: b.isle, near: 3 };
    }
    return o;
  };
  const offer = o => {
    if (X) {
      if (X.how === "swing") {
        o.act = ["Push", push];
        o.fish = ["Jump off", jump];
        o.deck = ["Get off", up];
      } else if (X.how === "scope") o.act = ["That's enough", up];
      else if (X.how === "play") {
        [o.act, o.fish, o.deck] = X.q.L.map(([t], i) => [t, () => strike(i)]);
        o.rest = [["Get up", up]];
      } else if (X.how === "air") o.act = null;
      else o.act = ["Get up", up];
      return true;
    }
    const p = near();
    // (on: where it is, for whoever looks or points at it)
    if (p) o.act = Object.assign([USE[p.name][0], () => USE[p.name][1](p)], { on: { x: p.x, y: A.high(p.x, p.z), z: p.z, size: 9 * (p.size || 1), spot: true } }); // prettier-ignore
    return false;
  };
  // (true: the feet stay where they are)
  const drive = (dx, dz, dt) => {
    if (!X) return false;
    const m = A.st.me,
      on = Math.hypot(dx, dz) > 0.12;
    if (X.how === "air") {
      X.t += dt;
      X.vy -= 95 * dt * 0.5;
      m.x += X.dx * dt;
      m.z += X.dz * dt;
      X.y += X.vy * dt;
      const g = A.high(m.x, m.z);
      m.y = g;
      m.up = Math.max(0, X.y);
      if (X.y <= 0 && X.vy < 0) {
        const far = Math.hypot(m.x - X.x, m.z - X.z),
          S = mine();
        m.up = 0;
        X = null;
        SOUND.thud(0.8);
        for (let k = 0; k < 10; k++) puff(m, [0.9, 0.85, 0.7]);
        A.settleIn(m);
        const t = (far / 10).toFixed(1) + " m";
        if (far > (S.far || 0) + 0.5) {
          if (S.far) H.toast("Further than ever before.", t);
          else H.toast("From the swing, over land.", t);
          S.far = far;
          A.strike(m, "cheer");
          H.keep();
        } else H.float(t, m.x, m.y + 16, m.z);
      }
      return true;
    }
    if (X.how === "scope") {
      const s = Math.sin(A.st.yaw),
        c = Math.cos(A.st.yaw);
      // (a drag and the stick turn it, slowly, for it sees far)
      const k = X.fov / 0.75;
      X.a += A.turn(A.st.yaw - X.y0) * k - (c * dx - s * dz) * dt * 0.9 * k;
      X.e = clamp(X.e - (A.st.pitch - X.p0) * k - (s * dx + c * dz) * dt * 0.7 * k, -0.12, 1.1);
      X.fov = clamp((X.fov * A.st.zoom) / X.z0, 0.06, 0.42);
      A.st.yaw = X.y0;
      A.st.pitch = X.p0;
      A.st.zoom = X.z0;
      m.yaw = m.want = X.a;
      A.go(m, 0, 0, false, dt);
      return true;
    }
    if (X.how === "swing" || X.how === "play") {
      if (on && X.how === "play" && X.t > 0.4) {
        up();
        return false;
      }
      // (leaning into it is a push as well)
      if (on && X.how === "swing" && !X.leant) push();
      X.leant = on;
      A.go(m, 0, 0, false, dt);
      return true;
    }
    if (on && X.t > 0.35) up();
    return false;
  };
  const tick = dt => {
    T += dt;
    const m = A.st.me;
    for (const q of dots) {
      q.t += dt;
      if (q.t < 0) continue;
      if (q.bee) {
        q.a += dt * 4;
        q.p = [q.o[0] + Math.cos(q.a) * q.r1, q.o[1] + Math.sin(q.a * 2.3) * 1.6, q.o[2] + Math.sin(q.a) * q.r1];
      } else for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    dots = dots.filter(q => q.t < q.l);
    if (AWAY.on) {
      if (X) up();
      for (const w of with1.slice()) let1(w);
      with1 = [];
      return;
    }
    // the swings: the wind has them, a little
    for (const p of swings()) {
      if (dist(p, m) > 260) continue;
      const q = hang(p),
        busy = X && X.how === "swing" && X.p === p,
        swinger = with1.find(w => w.swing && w.there && w.p === p),
        rides =
          !swinger &&
          everybody().find(
            b =>
              b !== m &&
              /^(bench|swing)$/.test(b.act) &&
              dist(b, p) < 9 * p.size &&
              Math.hypot(b.x - p.x, b.z - p.z) < 9,
          );
      for (let n = 0; n < 2; n++) {
        q.v += (-Math.sin(q.a) * 5.2 - q.v * (busy ? 0.035 : swinger ? 0.06 : 0.5)) * dt * 0.5;
        q.v += (busy ? 0 : Math.sin(T * 1.3 + p.x) * 0.05) * dt;
        q.a += q.v * dt * 0.5;
      }
      if (q.a * Math.sign(q.a) > 1.25) ((q.a = 1.25 * Math.sign(q.a)), (q.v *= -0.2));
      // (a friend who is over sits on it: it goes where they are)
      if (rides && !busy) {
        const f = (rides.x - p.x) * Math.sin(p.yaw) + (rides.z - p.z) * Math.cos(p.yaw);
        q.a += (Math.asin(clamp(f / (10 * p.size), -0.95, 0.95)) - q.a) * Math.min(1, dt * 12);
        q.v = 0;
      }
      const rider = busy ? m : swinger ? swinger.b : null;
      // (whoever lives here pushes as they turn, and never very high)
      if (swinger && Math.sign(q.v) !== swinger.way && Math.abs(q.a) < 0.55) q.v += Math.sign(q.v || 1) * 0.3;
      if (swinger) swinger.way = Math.sign(q.v);
      if (rider) {
        const M = seatOf(p),
          V = A.b3;
        // how he works at it: he lies back as it starts forward and sits up as it goes back, a little ahead of the swing itself, the more so the higher it goes
        const w = 2.28,
          high = Math.hypot(q.a, q.v / w),
          works = high < 0.02 ? 0 : (((q.v / w) * 0.9 - q.a * 0.44) / high) * clamp(high * 1.9 - 0.05, 0, 1);
        q.lean = (q.lean || 0) + (clamp(works + (busy ? (X.push || 0) * 0.5 : 0), -1, 1) - (q.lean || 0)) * (1 - Math.exp(-dt * 9)); // prettier-ignore
        if (rider.act !== "swing") {
          rider.act = "swing";
          rider.actK = 0.35;
        }
        rider.actK = Math.min(1, rider.actK + dt * 3);
        rider.stop = false;
        rider.ways = { reach: 0, glad: 0, look: 0, low: -q.a, lean: q.lean };
        if (busy) X.push = Math.max(0, (X.push || 0) - dt);
        const r = rider.k / p.size,
          up = 4.5 - hips(rider) / p.size;
        rider.deck = V.mm(M, V.trs([0, up, 0], 0, [r, r, r]));
        [rider.x, rider.y, rider.z] = [rider.deck[12], rider.deck[13], rider.deck[14]];
        rider.up = 0;
        rider.yaw = rider.want = p.yaw;
        // (a hand round either rope, said in his own measure: they go along with him)
        for (const s of [1, -1])
          GRIP.hold(rider, s, { own: [(s * 2.4) / r, (4.2 + (rider.size * 0.36) / p.size - up) / r, 0.2 / r] }, 0.25, 1, true); // prettier-ignore
      }
      if (busy) {
        // (the ropes creak as it turns)
        if (Math.sign(q.v) !== X.way && Math.abs(q.a) > 0.25) SOUND.tap();
        X.way = Math.sign(q.v);
      }
    }
    if (tune) {
      tune.t += dt;
      while (tune && tune.t > tune.n * 0.24) {
        const n = tune.n++,
          v = tune.L[n % 16],
          far = Math.hypot(tune.p.x - m.x, tune.p.z - m.z);
        if (far < 120 && v >= 0) SOUND.tone(261.6 * 2 ** (v / 12), "uke", 0.8 * (1 - far / 130));
        if (far < 120 && n % 4 === 0) SOUND.tone(98, "drum", 0.45 * (1 - far / 130));
        if (n > 52) tune = null;
      }
    }
    // (whoever went aboard or into a house, or whom nobody thinks for any more, isn't on it now)
    for (const w of with1.slice()) if (w.off && (!w.b.held || w.b.inn || H.g.crew.includes(w.b))) let1(w);
    alone(dt);
    if (!X) return;
    X.t += dt;
    if (X.how === "play") drummed(dt);
    if (X.how === "seat") {
      // (up by himself: he walked, or was taken somewhere)
      if (
        X.t > 0.3 &&
        (!m.act ||
          m.stop ||
          (X.seat && Math.hypot(...[0, 1].map(i => [m.x, m.z][i] - spot(X.p, X.seat[0], X.seat[1])[i])) > 2))
      )
        up(); // prettier-ignore
      else if (X.seat && TOGETHER.on() && (X.look1 = (X.look1 || 0) + dt) > 0.6) {
        // (two sat down at once, each before they saw the other: whoever has the higher number moves over)
        X.look1 = 0;
        if (
          [...TOGETHER.people.values()].some(
            p => p.b && p.id < TOGETHER.id && p.b.act && Math.hypot(p.b.x - m.x, p.b.z - m.z) < 2.6,
          )
        ) {
          // prettier-ignore
          const q = SEATS[X.p.name].find(q => q !== X.seat && !taken(...spot(X.p, q[0], q[1]), m));
          if (q) seated(m, X.p, (X.seat = q));
          else up();
        }
      } else if ((calls -= dt) < 0) {
        calls = rnd(5, 11);
        if (X.p.name === "w_bench") invite(X.p, 1);
        else if (X.p.name === "w_picnic") invite(X.p, 3);
      }
    }
    if (X && X.how === "scope") {
      if (!label) {
        label = H.el("div", "scopename");
        document.body.append(label);
      }
      const t = what();
      label.hidden = !t;
      if (label.textContent !== t) label.textContent = t;
    }
    if (X && (H.g.aboard || SWIM.on || WYRM.up || INDOORS.inside)) up();
  };
  // ---- the camera. Who sits is looked at from in front, a little to one side; after a while from behind, for what they see
  // (each view keeps to the side it began with: the one with the fewest trees and things in the way, and rather where the camera is already)
  const clear = (n, at, r, yaw, L) => {
    const V = (X.sides = X.sides || {});
    if (V[n] !== undefined) return V[n];
    let best = L[0],
      least = 1e9;
    for (const q of L) {
      const s = Math.sin(yaw + q),
        c = Math.cos(yaw + q);
      let bar = Math.abs(A.turn(yaw + q - A.st.yaw)) * 0.25 + L.indexOf(q) * 0.08;
      const by = (x, z, w) => {
        const u = (x - at[0]) * s + (z - at[2]) * c,
          v = Math.abs((x - at[0]) * c - (z - at[2]) * s);
        if (u > 4 && u < r + 14 && v < w) bar += 2;
      };
      for (const [x, z, w] of A.st.land.stands) if (w >= 0.9) by(x, z, Math.min(w, 14) + 7);
      for (const p of A.st.props) if (p !== X.p && !p.soft && p.h > 7) by(p.x, p.z, p.r + 2);
      if (bar < least) ((least = bar), (best = q));
    }
    return (V[n] = best);
  };
  const eye = () => {
    if (!X) return null;
    const m = A.st.me,
      tall = Math.max(1, Math.min(1.7, 1.15 / (A.cv.width / A.cv.height || 1)));
    if (X.how === "scope") {
      const p = X.p,
        y = A.high(p.x, p.z) + 13.2 * p.size,
        d = [Math.sin(X.a) * Math.cos(X.e), Math.sin(X.e), Math.cos(X.a) * Math.cos(X.e)],
        e = add([p.x, y, p.z], [d[0] * 6 * p.size, 0, d[2] * 6 * p.size]);
      return {
        eye: e,
        to: add(
          e,
          d.map(v => v * 100),
        ),
        fov: X.fov * (tall > 1.2 ? 1.5 : 1),
        focus: 500,
        hard: 1,
      };
    }
    // (whoever turns the camera has it)
    if (X.how === "air" || X.how === "play" || (X.t > 0.5 && T0() - A.touch() < 6)) return null;
    const p = X.p,
      sw = X.how === "swing",
      at = sw ? [p.x, A.high(p.x, p.z) + 7 * p.size, p.z] : [m.x, m.y + 7, m.z],
      n = Math.floor((X.t + 2) / 13) % 2,
      r = (sw ? 44 : n ? 33 : 36) * tall,
      h = sw ? 9 : n ? 13 : 10,
      a =
        m.yaw +
        clear(
          n,
          at,
          r,
          m.yaw,
          sw ? [1.25, -1.25, 1.6, -1.6] : n ? [2.62, -2.62, 2.2, -2.2, 2.95] : [0.62, -0.62, 0.25, -0.3, 1.05, -1.05],
        ) +
        Math.sin(T * 0.13) * 0.06,
      want = [at[0] + Math.sin(a) * r, at[1] + h, at[2] + Math.cos(a) * r],
      look = sw ? at : n ? add(at, [Math.sin(m.yaw) * 14, 1, Math.cos(m.yaw) * 14]) : add(at, [0, -0.5, 0]),
      g = A.high(want[0], want[2]) + 3;
    if (want[1] < g) want[1] = g;
    const dt = Math.min(0.1, Math.max(0, T - (X.ct === undefined ? T : X.ct))),
      k = 1 - Math.exp(-dt * 1.5);
    X.ct = T;
    X.eye = X.eye ? mix(X.eye, want, k) : want;
    X.look = X.look ? mix(X.look, look, k * 1.3) : look;
    return { eye: X.eye, to: X.look, fov: 0.62, see: 1 };
  };
  // (the page's own clock, which A.touch goes by)
  const T0 = () => A.now();
  const scene = (s, o) => {
    if (AWAY.on) return;
    const e = s.cam && s.cam.eye ? s.cam.eye : [A.st.me.x, 0, A.st.me.z];
    for (const q of dots) if (q.t >= 0) o.dot(q.p, q.r, q.c, Math.min(1, (1 - q.t / q.l) * 2), { s: q.bee ? 0 : 1 });
    if (SWIM.under) return;
    for (const p of swings()) {
      if (Math.hypot(p.x - e[0], p.z - e[2]) > 240) continue;
      const t = H.thing("swing" + Math.round(p.x) + "," + Math.round(p.z), "w_swingseat", seatOf(p));
      t.whole = 1;
      s.mons.push(t);
    }
  };
  return {
    USE,
    SEATS,
    start: h => {
      H = h;
      A = h.api;
      X = null;
      with1 = [];
    },
    offer,
    drive,
    tick,
    scene,
    eye,
    holds,
    live,
    up,
    settle,
    leave,
    about,
    what: doing,
    // what is at hand for b, by its name and the word that uses it
    hand: b =>
      ["sit", "sleep", "use"].flatMap(act => {
        const p = b.K.acts && !b.rider && at(b, act);
        return p ? [{ name: CALLED[p.name], act }] : [];
      }),
    // what stands there in its place: of a swing the frame, for its seat moves
    stands: n => (n === "w_swing" ? "w_swingframe" : n),
    get on() {
      return !!X;
    },
    // (one can't be taken off it by anything else)
    get fixed() {
      return !!X && X.how !== "seat";
    },
    get state() {
      return X;
    },
    get company() {
      return with1;
    },
  };
})();
