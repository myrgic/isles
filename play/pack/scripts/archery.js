// Archery in Pinewood, with Juniper: eight arrows, five targets between the trees, each further off than the last. An arrow drops as it flies and the wind takes it, so one aims a little high and a little to one side. isles.js calls start, tick, drive, scene, eye, offer. In the save: S.archery {best, rounds}. Author: wingnut.
"use strict";
const ARCHERY = (() => {
  const { add, sub, mul, norm, cross, mix } = b3,
    ARROWS = 8,
    FALL = 30,
    rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let H = null,
    A = null,
    T = 0,
    X = null, // the round: {b, x, z, left, score, ph: aim | draw | fly | end, a, e, p, wind, L (targets), F (the arrow in the air)}
    stuck = [], // where arrows have come to rest: {M, t}
    bits = [],
    bar = null;
  const mine = () => {
    const q = H.S.archery && typeof H.S.archery === "object" ? H.S.archery : (H.S.archery = {});
    if (!Number.isFinite(q.best)) q.best = 0;
    return q;
  };
  const range = () => {
    const i = H.isles.L.find(q => q.id === "pine"),
      [x, z] = B3_MORE.spotOn(i, PLAN.pine.RANGE);
    // (which way one shoots: across, away from the way up)
    return { x, z, a: Math.atan2(-i.dz, i.dx) };
  };
  // a target: how far off, how far to one side, how large. The far ones are a little larger, or nobody would see them
  const lay = n => {
    const R = range();
    return [36, 54, 72, 92, 112].map((d, k) => {
      const w = (k % 2 ? 1 : -1) * (n % 2 ? 1 : -1) * rnd(5, 9 + d * 0.12),
        x = R.x + Math.sin(R.a) * d + Math.cos(R.a) * w,
        z = R.z + Math.cos(R.a) * d - Math.sin(R.a) * w;
      return { x, z, y: A.high(x, z), k: 0.8 + k * 0.07, yaw: Math.atan2(R.x - x, R.z - z), hit: 0, d };
    });
  };
  const go = b => {
    const R = range(),
      m = A.st.me;
    X = { b, x: R.x, z: R.z, left: ARROWS, score: 0, ph: "aim", a: R.a, a0: R.a, e: 0.06, p: 0, t: 0, wind: 0, L: lay(0), F: null, last: 0, y0: A.st.yaw, p0: A.st.pitch, log: [] }; // prettier-ignore
    VIEW.face(R.a);
    stuck = [];
    m.x = R.x;
    m.z = R.z;
    A.settleIn(m);
    m.y = A.high(m.x, m.z);
    m.act = "";
    A.strike(m, "aim");
    X.wind = gust();
    // (the eye is on the nearest to begin with)
    {
      const q = X.L[0];
      X.a = Math.atan2(q.x - m.x, q.z - m.z) - 0.1;
      X.e = Math.atan2(q.y + 9 - m.y - 14, q.d + 25);
    }
    document.body.classList.add("aiming");
    SOUND.pop();
    H.say(b, H.fresh(["Eight arrows. They drop, so aim over it. And mind the wind.", "Breathe out, then let go. Not the other way round.", "The far one's worth no more. It just feels better."])); // prettier-ignore
  };
  const gust = () => {
    const v = rnd(-1, 1);
    return Math.sign(v) * Math.round(Math.abs(v) ** 1.3 * 5) * 2.6;
  };
  const stop = () => {
    if (!X) return;
    const R = X;
    X = null;
    document.body.classList.remove("aiming", "loosed");
    if (bar) bar.hidden = true;
    A.st.yaw = R.a + Math.PI;
    A.st.pitch = R.p0;
    A.st.me.stop = true;
    A.st.me.ways = undefined;
  };
  const draw = () => {
    if (!X || X.ph !== "aim") return;
    X.ph = "draw";
    X.p = 0;
    X.held = 0;
    SOUND.tap();
  };
  const dirOf = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  const nock = () => {
    const m = A.st.me;
    return [m.x + Math.cos(X.a) * 1.2, m.y + 11.4, m.z - Math.sin(X.a) * 1.2];
  };
  const loose = () => {
    if (!X || X.ph !== "draw" || X.p < 0.15) return;
    const v = 62 + 118 * X.p,
      e = X.by ? { eye: X.by.at, to: add(X.by.at, mul(X.by.d, 30)) } : X.eye || eye(),
      // (the arrow goes to what the eye is on, but for falling and the wind: it leaves from beside the eye)
      u = norm(sub(e.to, e.eye)),
      // (as far off as what the eye is on: the target nearest to the middle of the picture, or somewhere among them)
      on = X.L.map(q => {
        const w = sub([q.x, q.y + 9 * q.k, q.z], e.eye),
          l = Math.hypot(...w);
        return [Math.hypot(...cross(u, mul(w, 1 / l))), l];
      }).sort((a, b) => a[0] - b[0])[0],
      far = add(e.eye, mul(u, on[0] < 0.09 ? on[1] : 90)),
      p = X.by ? X.by.at : nock();
    X.F = { p, v: mul(norm(sub(far, p)), v), t: 0, tail: [] };
    X.ph = "fly";
    X.left--;
    X.t = 0;
    SOUND.whoosh();
  };
  const land = (what, pts) => {
    const F = X.F;
    F.done = 0;
    F.hit = what;
    X.last = pts;
    X.log.push(pts);
    X.score += pts;
    stuck.push({ p: F.p.slice(), d: norm(F.v), t: 0 });
    if (stuck.length > 24) stuck.shift();
    if (what === "target") {
      SOUND.thud(0.9);
      if (pts === 10) {
        SOUND.prize();
        for (let i = 0; i < 26; i++) bits.push({ p: F.p.slice(), v: [rnd(-12, 12), rnd(2, 18), rnd(-12, 12)], t: 0, l: rnd(0.5, 1.1), c: [1, 0.85, 0.3] }); // prettier-ignore
      } else SOUND.clink();
    } else if (what === "water") SOUND.plop(F.p[0], F.p[2], 0.5);
    else SOUND.thud(0.4);
    H.float(pts ? "+" + pts : "Missed", F.p[0], F.p[1] + 5, F.p[2]);
  };
  const flies = dt => {
    const F = X.F,
      n = Math.max(1, Math.ceil((Math.hypot(...F.v) * dt) / 1.2)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      const o = F.p.slice();
      F.v[1] -= FALL * h;
      // (the wind blows across)
      F.v[0] += Math.cos(X.a0) * X.wind * h;
      F.v[2] -= Math.sin(X.a0) * X.wind * h;
      F.p = add(F.p, mul(F.v, h));
      F.t += h;
      for (const q of X.L) {
        // through the face of it?
        const f = [Math.sin(q.yaw), Math.cos(q.yaw)],
          c = [q.x + f[0] * 0.7 * q.k, q.y + 9 * q.k, q.z + f[1] * 0.7 * q.k],
          s0 = (o[0] - c[0]) * f[0] + (o[2] - c[2]) * f[1],
          s1 = (F.p[0] - c[0]) * f[0] + (F.p[2] - c[2]) * f[1];
        if (s0 < 0 || s1 > 0) continue;
        const u = s0 / (s0 - s1 || 1),
          p = mix(o, F.p, u),
          side = (p[0] - c[0]) * f[1] - (p[2] - c[2]) * f[0],
          r = Math.hypot(side, p[1] - c[1]) / q.k;
        if (r > 5.5) continue;
        F.p = p;
        q.hit = 1;
        F.at = q;
        return land("target", r < 1.1 ? 10 : r < 2.3 ? 8 : r < 3.5 ? 5 : r < 4.8 ? 3 : 1);
      }
      for (const [x, z, r] of A.st.land.stands) if (Math.hypot(F.p[0] - x, F.p[2] - z) < Math.min(1.5, r) && F.p[1] < A.high(x, z) + 16) return land("tree", 0); // prettier-ignore
      const g = H.isles.h(F.p[0], F.p[2]);
      if (F.p[1] < Math.max(g, H.isles.SEA)) {
        F.p[1] = Math.max(g, H.isles.SEA) + 0.2;
        return land(g < H.isles.SEA ? "water" : "ground", 0);
      }
    }
    F.tail.push(F.p.slice());
    if (F.tail.length > 14) F.tail.shift();
    if (F.t > 4) land("away", 0);
  };
  const next = () => {
    X.F = null;
    if (X.left > 0) {
      X.ph = "aim";
      X.t = 0;
      X.p = 0;
      if (X.left % 2 === 0) X.wind = gust();
      return;
    }
    const S = mine(),
      n = X.score,
      best = n > S.best;
    X.ph = "end";
    S.rounds = (S.rounds || 0) + 1;
    if (best) S.best = n;
    H.earn(Math.round(n / 3), A.st.me);
    LOCALS.closer("juniper", X.b, n >= 40 ? 4 : 2);
    H.say(X.b, H.fresh(n >= 60 ? ["Who taught you? Don't say me. Say me.", "I've got nothing to add. I hate that."] : n >= 35 ? ["That's proper shooting, that.", "The trees thank you. Most of them."] : ["You hit the island. That's a start.", "The arrows are fine. They've had worse."])); // prettier-ignore
    if (n >= 55) H.wish("A steady hand");
    if (n >= 35) (SOUND.prize(), A.strike(A.st.me, "cheer"));
    H.toast(best && S.rounds > 1 ? "Your best yet." : "Your best is " + S.best + ".", n + " points");
    GAMES.tell("archery", n);
    H.log("Shot " + n + " points with Juniper in Pinewood.");
    H.keep();
    const b = X.b;
    stop();
    return b;
  };
  // ---- Juniper by herself, while nobody shoots with her and somebody is about to see it: she aims, draws, lets go, and is mostly right
  let own = null; // {b, L: the targets she has a clear way to, q: the one she is at, ph: rest | aim | fly, t, for, a, e, from, to, secs}
  const practise = dt => {
    const b = LOCALS.bodies.get("juniper"),
      m = A.st.me,
      l = b ? Math.hypot(b.x - m.x, b.z - m.z) : 1e9;
    // (whoever comes near is looked at, and spoken to)
    if (!b || X || LOCALS.busy || AWAY.on || l < 32 || l > 220) {
      if (own && own.ph !== "rest" && b && !X) {
        b.stop = true;
        b.ways = undefined;
      }
      own = null;
      return;
    }
    shown = shown || lay(0);
    if (!own || own.b !== b) {
      const free = q => !A.st.land.stands.some(([x, z, r]) => {
        const u = clamp(((x - b.x) * (q.x - b.x) + (z - b.z) * (q.z - b.z)) / Math.hypot(q.x - b.x, q.z - b.z) ** 2, 0.06, 0.95);
        return Math.hypot(b.x + (q.x - b.x) * u - x, b.z + (q.z - b.z) * u - z) < r + 1;
      }); // prettier-ignore
      own = { b, L: shown.filter(free), ph: "rest", t: 0, for: rnd(1.5, 4) };
    }
    const O = own;
    O.t += dt;
    if (!O.L.length) return;
    if (O.ph === "rest") {
      if (O.t < O.for || b.act) return;
      const q = O.L[(Math.random() * O.L.length) | 0],
        r = 4.6 * Math.random() ** 1.6,
        w = rnd(0, 6.28);
      O.q = q;
      O.from = [b.x, b.y + b.size * 0.67, b.z];
      O.to = [
        q.x + Math.cos(q.yaw) * Math.cos(w) * r * q.k,
        q.y + (9 + Math.sin(w) * r) * q.k,
        q.z - Math.sin(q.yaw) * Math.cos(w) * r * q.k,
      ];
      O.a = Math.atan2(O.to[0] - b.x, O.to[2] - b.z);
      const d = Math.hypot(O.to[0] - b.x, O.to[2] - b.z);
      O.e = Math.atan2(O.to[1] - O.from[1] + d * 0.12, d);
      O.secs = d / 125;
      O.pts = r < 1.1;
      O.ph = "aim";
      O.t = 0;
      A.strike(b, "aim");
      return;
    }
    // (she stands as she shoots)
    b.act = "aim";
    b.stop = false;
    b.actK = Math.min(1, (b.actK || 0) + dt * 4);
    b.want = O.a;
    b.yaw += A.turn(O.a - b.yaw) * Math.min(1, dt * 6);
    b.ways = { reach: O.ph === "aim" ? clamp((O.t - 0.9) / 0.9) : 0, glad: 0, low: 0, look: 0, lean: 0 };
    if (O.ph === "aim" && O.t > 2.5) {
      O.ph = "fly";
      O.t = 0;
      if (l < 120) SOUND.whoosh();
    } else if (O.ph === "fly" && !O.done && O.t > O.secs) {
      O.done = 1;
      const p = path(O, 1),
        d = norm(sub(p, path(O, 0.96)));
      stuck.push({ p, d, t: 0 });
      if (stuck.length > 24) stuck.shift();
      O.q.hit = 1;
      if (Math.hypot(p[0] - m.x, p[2] - m.z) < 110) SOUND.thud(0.5);
      if (O.pts) H.float("10", p[0], p[1] + 5, p[2]);
    } else if (O.ph === "fly" && O.t > O.secs + 0.9) {
      O.ph = "rest";
      O.t = 0;
      O.done = 0;
      O.for = rnd(3.5, 9);
      b.stop = true;
      b.ways = undefined;
    }
  };
  const path = (O, u) => {
    const p = mix(O.from, O.to, u);
    p[1] += 4 * u * (1 - u) * Math.hypot(O.to[0] - O.from[0], O.to[2] - O.from[2]) * 0.03;
    return p;
  };
  const tick = dt => {
    T += dt;
    practise(dt);
    if (!X && shown) for (const q of shown) q.hit = Math.max(0, q.hit - dt * 1.6);
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= 26 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    bits = bits.filter(q => q.t < q.l);
    for (const q of stuck) q.t += dt;
    // (she fetches them, when nobody looks)
    if (!X && stuck.length && stuck[0].t > 60) stuck.shift();
    if (!X) return;
    const m = A.st.me;
    if (AWAY.on || H.g.aboard || SWIM.on || WYRM.up) return stop();
    X.t += dt;
    for (const q of X.L) q.hit = Math.max(0, q.hit - dt * 1.6);
    if (X.ph === "draw") {
      X.held += dt;
      if (!HEADSET.on) X.p = Math.min(1, X.p + dt / 0.85);
    }
    if (X.ph === "fly") {
      if (X.F.done === undefined) flies(dt);
      else if ((X.F.done += dt) > (X.F.hit === "target" ? 1.25 : 0.75)) next();
    }
    if (!X) return;
    if (m.act !== "aim" || m.stop) {
      m.act = "";
      m.actK = 0;
      A.strike(m, "aim");
    }
    m.actK = 1;
    m.ways = { reach: X.ph === "draw" ? X.p : 0, glad: 0, low: 0, look: 0, lean: 0 };
    m.yaw = m.want = X.a;
    if (!bar) {
      bar = H.el("div", "tagbar");
      bar.setAttribute("role", "status");
      document.body.append(bar);
    }
    bar.hidden = false;
    document.body.classList.toggle("loosed", X.ph === "fly");
    const w = Math.round(Math.abs(X.wind) / 2.6),
      t = X.left + (X.left === 1 ? " arrow" : " arrows") + "   " + X.score + (X.score === 1 ? " point" : " points") + "   " + (w ? (X.wind > 0 ? "wind " + "›".repeat(w) : "‹".repeat(w) + " wind") : "no wind"); // prettier-ignore
    if (bar.textContent !== t) bar.textContent = t;
  };
  // drags and the stick move the aim, slowly; what is drawn too long begins to tremble
  const drive = (dx, dz, dt) => {
    if (!X) return false;
    const s = Math.sin(A.st.yaw),
      c = Math.cos(A.st.yaw),
      k = 0.34;
    // (with a headset on it goes where the two hands point it, clasp.js)
    if (HEADSET.on) return (A.go(A.st.me, 0, 0, false, dt), true);
    X.a += A.turn(A.st.yaw - X.y0) * k - (c * dx - s * dz) * dt * 0.42;
    X.e = clamp(X.e - (A.st.pitch - X.p0) * k - (s * dx + c * dz) * dt * 0.34, -0.3, 0.6);
    X.a = X.a0 + clamp(A.turn(X.a - X.a0), -0.75, 0.75);
    if (!HEADSET.on) {
      A.st.yaw = X.y0;
      A.st.pitch = X.p0;
    }
    A.go(A.st.me, 0, 0, false, dt);
    return true;
  };
  const eye = () => {
    if (!X) return null;
    const m = A.st.me,
      tall = innerWidth < innerHeight,
      dt = Math.min(0.1, Math.max(0, T - (X.ct === undefined ? T : X.ct)));
    X.ct = T;
    X.zoom = (X.zoom || 0) + ((X.ph === "draw" ? X.p : 0) - (X.zoom || 0)) * (1 - Math.exp(-dt * 7));
    // (behind the arrow, and there it stays for a moment)
    if (X.F && (X.F.t > 0.1 || X.F.done !== undefined)) {
      const F = X.F,
        d = norm([F.v[0], F.v[1] * 0.4, F.v[2]]),
        r = F.hit === "target" ? 17 : 15,
        e = add(F.p, [-d[0] * r + d[2] * 3, 3.2 - d[1] * r * 0.4, -d[2] * r - d[0] * 3]),
        g = A.high(e[0], e[2]) + 2;
      if (e[1] < g) e[1] = g;
      X.fe = X.fe ? mix(X.fe, e, 1 - Math.exp(-dt * 11)) : X.eye ? X.eye.eye : e;
      X.ft = X.ft ? mix(X.ft, F.p, 1 - Math.exp(-dt * 16)) : add(X.fe, mul(d, 30));
      return { eye: X.fe, to: X.ft, fov: tall ? 0.7 : 0.55, focus: 20 };
    }
    X.fe = X.ft = null;
    const shake = X.ph === "draw" && X.held > 2.2 ? Math.min(1, (X.held - 2.2) * 0.5) * 0.011 : 0.0012,
      a = X.a + Math.sin(T * 3.1) * shake + Math.sin(T * 7.7) * shake * 0.5,
      e = X.e + Math.cos(T * 2.7) * shake + Math.sin(T * 9.1) * shake * 0.4,
      d = dirOf(a, e),
      back = (tall ? 33 : 23) - (tall ? 5 : 6) * X.zoom,
      off = tall ? 5.8 : 7,
      // (over the shoulder of the drawing arm)
      p = [
        m.x - Math.sin(a) * back - Math.cos(a) * off,
        m.y + 17.4 - 1.2 * X.zoom,
        m.z - Math.cos(a) * back + Math.sin(a) * off,
      ];
    X.eye = { eye: p, to: add(p, mul(d, 100)), fov: (tall ? 0.9 : 0.7) - 0.2 * X.zoom, focus: 80 };
    return X.eye;
  };
  const offer = o => {
    if (!X) return false;
    o.act = X.ph === "aim" ? ["Draw", draw] : X.ph === "draw" ? ["Let go", loose] : null;
    if (X.ph === "aim") o.fish = ["Put it down", stop];
    return true;
  };
  // the bow in somebody's hand, its string to the other
  const bow = (s, o, m, a, e, pull, nocked) => {
    const V = A.b3,
      body = s.mons.find(q => q.who === m.id && q.name === m.name);
    if (!body || !body.pose) return;
    const d = dirOf(a, e),
      k = m.size / 17,
      M = V.trs(H.hands(body, 0), Math.atan2(d[0], d[2]), [k, k, k], -e, 0.12),
      mid = V.at(M, [0, 0, -1.4 - 6.4 * pull]);
    s.mons.push(H.thing("bow" + m.id, "a_bow", M));
    GRIP.hold(m, -1, mid, 0.2, clamp(0.35 + pull * 2), true); // (the other hand on the string)
    for (const q of [7.4, -7.4]) o.line(V.at(M, [0, q, -1.4]), mid, 0.07, [0.8, 0.76, 0.68], 0.55);
    if (nocked) shaft(s, "nock" + m.id, add(mid, mul(d, 8.6)), d);
  };
  const shaft = (s, id, p, d) =>
    s.mons.push(
      H.thing(
        id,
        "a_arrow",
        A.b3.trs(sub(p, mul(d, 4.4)), Math.atan2(d[0], d[2]), [1, 1, 1], -Math.asin(clamp(d[1], -1, 1))),
      ),
    );
  const scene = (s, o) => {
    if (AWAY.on || SWIM.under) return;
    const V = A.b3,
      R = X || range(),
      e = s.cam && s.cam.eye ? s.cam.eye : [A.st.me.x, 0, A.st.me.z];
    for (const q of bits) o.dot(q.p, 0.9, q.c, 1 - q.t / q.l, { s: 2, add: 0.8 });
    if (Math.hypot(e[0] - R.x, e[2] - R.z) > A.afar(600)) return;
    // (they stand there when nobody shoots as well)
    const L = X ? X.L : (shown = shown || lay(0));
    if (X) shown = X.L;
    for (const [i, q] of L.entries()) s.mons.push(H.thing("tgt" + i, "a_target", V.trs([q.x, q.y - 0.1, q.z], q.yaw, [q.k, q.k, q.k], q.hit > 0 ? -0.12 * Math.sin(q.hit * 9) * q.hit : 0))); // prettier-ignore
    // (friends who shoot: how far they draw isn't told: half way)
    for (const { b } of TOGETHER.people.values()) if (b && b.act === "aim") bow(s, o, b, b.yaw, 0.05, 0.5, true);
    for (const [i, q] of stuck.entries()) shaft(s, "stk" + i, q.p, q.d);
    if (own && own.ph !== "rest") {
      bow(s, o, own.b, own.a, own.e, own.b.ways ? own.b.ways.reach : 0, own.ph === "aim");
      if (own.ph === "fly" && !own.done) {
        const u = Math.min(1, own.t / own.secs);
        shaft(s, "own", path(own, u), norm(sub(path(own, u + 0.02), path(own, u))));
      }
    }
    if (!X) return;
    const F = X.F;
    if (F && F.done === undefined) {
      shaft(s, "fly", F.p, norm(F.v));
      F.tail.forEach((p, i) => o.dot(p, 0.35 * (i / F.tail.length), [1, 1, 1], 0.5 * (i / F.tail.length), { s: 0 }));
    }
    bow(s, o, A.st.me, X.a, X.e, X.ph === "draw" ? X.p : 0, X.ph !== "fly");
    // which way the wind goes: seeds on it
    if (X.wind)
      for (let i = 0; i < 26; i++) {
        const u = (T * Math.abs(X.wind) * 0.035 + i / 26) % 1,
          d0 = 14 + ((i * 29) % 90),
          w = (u - 0.5) * 70 * Math.sign(X.wind),
          x = X.x + Math.sin(X.a0) * d0 + Math.cos(X.a0) * w,
          z = X.z + Math.cos(X.a0) * d0 - Math.sin(X.a0) * w;
        o.dot([x, A.high(x, z) + 4 + ((i * 7) % 13) + Math.sin(T * 2 + i) * 0.7, z], 0.3, [1, 1, 0.9], 0.75 * Math.sin(u * Math.PI), { s: 0 }); // prettier-ignore
      }
  };
  let shown = null;
  return {
    start: h => {
      H = h;
      A = h.api;
      X = null;
      stuck = [];
      shown = null;
    },
    go,
    // ---- in a headset: may the string be drawn? It is; and it is let go of (too little, and nothing has happened)
    get ready() {
      return !!X && X.ph === "aim";
    },
    draws: () => draw(),
    looses: () => {
      if (!X || X.ph !== "draw") return;
      if (X.p < 0.15) X.ph = "aim";
      else loose();
    },
    // the hand that holds the bow, which way it points, and how far it is drawn
    hands: (at, d, pull) => {
      if (!X || X.ph === "fly") return;
      X.by = { at, d };
      X.a = Math.atan2(d[0], d[2]);
      X.e = Math.asin(clamp(d[1], -1, 1));
      if (pull !== null) X.p = pull;
    },
    stop,
    tick,
    drive,
    eye,
    offer,
    scene,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
  };
})();
