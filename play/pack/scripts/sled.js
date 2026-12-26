// Penguin bowling on Cold Comfort: down the hill on the sledge, over the ice, and into ten penguins, who don't mind. Three goes. The sledge is moved by the ground alone (it rolls the way the hill falls, and leaves it where it drops away); whatever meets on the ice is a round thing with a weight. isles.js calls start, tick, drive, scene, eye, offer. In the save: S.sled {best}. Author: wingnut.
"use strict";
const SLED = (() => {
  const { add, mix } = b3,
    GOES = 3,
    PULL = 74,
    rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let H = null,
    A = null,
    T = 0,
    X = null, // the game: {go, sum, ph: aim | ride | watch | back, a: the way he looks, x, y, z, vx, vy, vz, air, hit, t}
    P = null, // where: {top, ice, R, d: the way from the one to the other}
    flock = [], // ten: {b, hx, hz: where it stands, x, z, vx, vz, down, yaw, spin}
    snow = [],
    bar = null,
    cam = null;
  const mine = () => {
    const q = H.S.sled && typeof H.S.sled === "object" ? H.S.sled : (H.S.sled = {});
    if (!Number.isFinite(q.best)) q.best = 0;
    return q;
  };
  const h = (x, z) => H.isles.h(x, z);
  const place = () => {
    if (P) return P;
    const i = H.isles.L.find(q => q.id === "frost"),
      a = B3_MORE.spotOn(i, PLAN.frost.HILL),
      c = B3_MORE.spotOn(i, PLAN.frost.POND),
      l = Math.hypot(c[0] - a[0], c[1] - a[1]),
      d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    P = { top: [a[0] + d[0] * 9, a[1] + d[1] * 9], ice: c, R: PLAN.frost.POND[2], d, a: Math.atan2(d[0], d[1]) };
    // four rows, the first of one, as pins stand
    for (let r = 0; r < 4; r++)
      for (let k = 0; k <= r; k++) {
        const b = A.being("penguin", 0, 0, 8);
        flock.push({ b, r, c: k - r / 2, hx: 0, hz: 0, x: 0, z: 0, vx: 0, vz: 0, down: 0, yaw: 0, spin: 0, n: rnd(0, 9) }); // prettier-ignore
      }
    stand();
    return P;
  };
  // (further from each other with every go)
  const stand = () => {
    const w = 6 + (X ? X.go - 1 : 0) * 1.1;
    for (const q of flock) {
      const u = q.r * w * 0.88 - 3,
        v = q.c * w;
      q.hx = P.ice[0] + P.d[0] * u - P.d[1] * v;
      q.hz = P.ice[1] + P.d[1] * u + P.d[0] * v;
    }
    for (const q of flock) Object.assign(q, { x: q.hx, z: q.hz, vx: 0, vz: 0, down: 0, spin: 0, walk: 0, yaw: P.a + Math.PI + rnd(-0.25, 0.25), tip: 0 }); // prettier-ignore
  };
  const ready = () => {
    const m = A.st.me;
    [X.x, X.z] = P.top;
    X.y = h(X.x, X.z);
    X.vx = X.vy = X.vz = 0;
    X.a = P.a + rnd(-0.12, 0.12);
    X.sway = rnd(0, 6);
    X.ph = "aim";
    X.t = 0;
    X.air = 0;
    X.hit = 0;
    m.x = X.x;
    m.z = X.z;
    m.y = X.y;
    stand();
    cam = null;
  };
  const go = () => {
    if (X) return;
    place();
    X = { go: 1, sum: 0, best: 0 };
    ready();
    SOUND.pop();
    document.body.classList.add("sledding");
    if (!H.S.firsts.sled) {
      H.S.firsts.sled = 1;
      H.toast(
        "Point the sledge, push off, and lean to steer. The penguins are looking forward to it.",
        "Penguin bowling",
      );
    }
  };
  const push = () => {
    if (!X || X.ph !== "aim") return;
    X.ph = "ride";
    X.t = 0;
    X.vx = Math.sin(X.a) * 15;
    X.vz = Math.cos(X.a) * 15;
    SOUND.whoosh();
  };
  // (gone: he is somewhere else already, and stays there)
  const stop = gone => {
    if (!X) return;
    const m = A.st.me;
    X = null;
    document.body.classList.remove("sledding");
    if (bar) bar.hidden = true;
    m.deck = null;
    m.act = "";
    m.actK = 0;
    m.ways = undefined;
    stand();
    if (gone === true) return;
    m.x = P.top[0] - P.d[1] * 6;
    m.z = P.top[1] + P.d[0] * 6;
    m.y = A.high(m.x, m.z);
    m.up = 0;
    A.settleIn(m);
    m.yaw = m.want = P.a;
    A.st.yaw = P.a + Math.PI;
  };
  const spray = (x, y, z, n, k = 1) => {
    if (snow.length < 240) for (let i = 0; i < n; i++) snow.push({ p: [x + rnd(-1.5, 1.5), y + rnd(0, 1), z + rnd(-1.5, 1.5)], v: [rnd(-6, 6) * k, rnd(2, 9) * k, rnd(-6, 6) * k], t: 0, l: rnd(0.35, 0.9), r: rnd(0.5, 1.3) }); // prettier-ignore
  };
  const ice = (x, z) => Math.hypot(x - P.ice[0], z - P.ice[1]) < P.R;
  // two round things, a with the weight wa and b with wb, no nearer to each other than r
  const meet = (a, wa, b, wb, r, give) => {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz);
    if (l >= r || l < 1e-4) return 0;
    const nx = dx / l,
      nz = dz / l,
      over = r - l,
      v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz,
      w = wa + wb;
    a.x -= (nx * over * wb) / w;
    a.z -= (nz * over * wb) / w;
    b.x += (nx * over * wa) / w;
    b.z += (nz * over * wa) / w;
    if (v <= 0) return 0;
    const j = ((1 + give) * v * wa * wb) / w;
    a.vx -= (j * nx) / wa;
    a.vz -= (j * nz) / wa;
    b.vx += (j * nx) / wb;
    b.vz += (j * nz) / wb;
    return v;
  };
  const fallen = () => flock.filter(q => q.down).length;
  const knock = (q, v) => {
    if (v < 6.5 || q.down) return;
    q.down = 1;
    q.spin = rnd(-2.6, 2.6);
    spray(q.x, h(q.x, q.z), q.z, 5);
    const n = fallen();
    SOUND.tone(440 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + (n >= 5 ? 1 : 0)), "chimes", 0.5);
    SOUND.thud(0.35);
  };
  const flockOn = dt => {
    for (const q of flock) {
      const v = Math.hypot(q.vx, q.vz);
      if (v > 0.05) {
        const k = Math.max(0, v - (ice(q.x, q.z) ? 7 : 26) * dt) / v;
        q.vx *= k;
        q.vz *= k;
        q.x += q.vx * dt;
        q.z += q.vz * dt;
      }
      if (q.down) {
        // on their bellies, as they like it
        q.tip = Math.min(1.42, q.tip + dt * 9);
        q.yaw += q.spin * dt * Math.min(1, v / 8);
      }
    }
    for (let i = 0; i < flock.length; i++)
      for (let k = i + 1; k < flock.length; k++) {
        const v = meet(flock[i], 1, flock[k], 1, 3.6, 0.55);
        if (v) (knock(flock[i], v), knock(flock[k], v));
      }
  };
  const ride = (dt, x) => {
    const g = 1.4,
      y0 = h(X.x, X.z),
      gx = (h(X.x + g, X.z) - h(X.x - g, X.z)) / (2 * g),
      gz = (h(X.x, X.z + g) - h(X.x, X.z - g)) / (2 * g),
      on = ice(X.x, X.z);
    if (!X.air) {
      const s = 1 + gx * gx + gz * gz;
      X.vx -= (PULL * gx * dt) / s;
      X.vz -= (PULL * gz * dt) / s;
      const v = Math.hypot(X.vx, X.vz),
        k = Math.max(0, v - (on ? 5 : 7 + v * 0.05) * dt) / (v || 1),
        // (ice doesn't care where one leans)
        a = -x * (on ? 0.35 : 1.15) * dt,
        c = Math.cos(a),
        n = Math.sin(a);
      [X.vx, X.vz] = [(X.vx * c + X.vz * n) * k, (X.vz * c - X.vx * n) * k];
      if (v > 14 && Math.random() < dt * (on ? 14 : 45)) spray(X.x, y0, X.z, 1, 0.8);
    }
    X.x += X.vx * dt;
    X.z += X.vz * dt;
    const y1 = h(X.x, X.z);
    if (X.air) {
      X.vy -= PULL * dt;
      X.y += X.vy * dt;
      X.air += dt;
      if (X.y <= y1) {
        X.y = y1;
        if (X.air > 0.25) (spray(X.x, y1, X.z, 14, 1.3), SOUND.thud(0.7));
        X.air = 0;
      }
    } else {
      const vy = (y1 - y0) / dt;
      if (vy < X.vy - 9 && X.vy > -4 && !on)
        X.air = 0.001; // (it drops away faster than he does)
      else ((X.y = y1), (X.vy = vy));
    }
    const v = Math.hypot(X.vx, X.vz);
    if (v > 3) X.a = Math.atan2(X.vx, X.vz);
    if (X.y - y1 < 5)
      for (const q of flock) {
        const s = meet(X, 2.6, q, 1, 4.6, 0.4);
        if (s) {
          knock(q, s);
          if (!X.hit) {
            X.hit = X.t;
            SOUND.thud(1);
            if (navigator.vibrate) navigator.vibrate(30);
          }
        }
      }
  };
  const getUp = dt => {
    // up they get, and back they go
    for (const q of flock) {
      q.tip = Math.max(0, q.tip - dt * 3);
      const l = Math.hypot(q.hx - q.x, q.hz - q.z);
      if (q.tip < 0.3 && l > 0.2) {
        const k = Math.min(1, (Math.max(12, l * 1.6) * dt) / l);
        q.yaw = Math.atan2(q.hx - q.x, q.hz - q.z);
        q.x += (q.hx - q.x) * k;
        q.z += (q.hz - q.z) * k;
        q.walk = 1;
      } else q.walk = 0;
    }
  };
  // whoever comes by on foot, and a friend on the sledge: it is known where they are, and what they run into here falls over here as well. A walk moves a penguin aside, a run has it over
  let quiet = 9;
  const NOOT = ["Noot.", "Excuse me.", "Mind the scarf.", "We're in a queue."],
    FELL = ["Noot!", "Again!", "Rude!", "Wheee!"],
    pick = L => L[(Math.random() * L.length) | 0];
  const watch = dt => {
    if (P)
      for (const b of [A.st.me, ...[...TOGETHER.people.values()].map(p => p.b)]) {
        if (!b) continue;
        const w = b.sledWas;
        // (nobody in the air, and nobody far from here)
        b.sledWas = b.up < 3 && Math.hypot(b.x - P.ice[0], b.z - P.ice[1]) < 90 ? [b.x, b.z] : null;
        if (!b.sledWas) continue;
        const foot = b.act !== "sled";
        // (set back on the hill, they come from nowhere)
        if (!w || Math.hypot(b.x - w[0], b.z - w[1]) > 8) continue;
        const v = Math.min(60, Math.hypot(b.x - w[0], b.z - w[1]) / dt) * (foot ? 0.24 : 1),
          l = Math.hypot(b.x - w[0], b.z - w[1]) || 1,
          n = Math.max(1, Math.ceil(l / 1.5));
        for (let k = 1; k <= n; k++) {
          const a = { x: w[0] + ((b.x - w[0]) * k) / n, z: w[1] + ((b.z - w[1]) * k) / n, vx: ((b.x - w[0]) / l) * v, vz: ((b.z - w[1]) / l) * v }; // prettier-ignore
          for (const q of flock) {
            const f = meet(a, foot ? 6 : 2.6, q, 1, foot ? 3.6 : 4.6, foot ? 0.1 : 0.4);
            if (!f) continue;
            quiet = 0;
            const was = q.down;
            knock(q, f);
            if (foot && b === A.st.me && T - (q.said || -9) > 4) {
              q.said = T;
              H.float(q.down && !was ? pick(FELL) : pick(NOOT), q.x, h(q.x, q.z) + 9, q.z);
            }
          }
        }
      }
    if (!P || quiet > 8) return;
    quiet += dt;
    if (quiet < 3.4) for (let k = 0; k < 4; k++) flockOn(dt / 4);
    else getUp(dt);
    if (quiet > 7.5) (stand(), (quiet = 9));
  };
  const over = () => {
    const S = mine(),
      n = X.sum,
      best = n > S.best;
    if (best) S.best = n;
    H.earn(Math.min(30, 3 + n), A.st.me);
    if (X.best === 10) H.wish("All ten penguins");
    H.toast(
      (best && n ? "Your best yet." : "Your best is " + S.best + ".") + " They'd like to do it again.",
      n + (n === 1 ? " penguin" : " penguins"),
    );
    GAMES.tell("sled", n);
    H.log("Bowled over " + n + (n === 1 ? " penguin" : " penguins") + " on Cold Comfort. They're fine.");
    H.keep();
    stop();
  };
  const tick = dt => {
    T += dt;
    for (const q of snow) {
      q.t += dt;
      q.v[1] -= 26 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    snow = snow.filter(q => q.t < q.l);
    if (!X) return watch(dt);
    if (AWAY.on || H.g.aboard || SWIM.on || WYRM.up) return stop(true);
    X.t += dt;
    if (!bar) {
      bar = H.el("div", "tagbar");
      bar.setAttribute("role", "status");
      document.body.append(bar);
    }
    bar.hidden = false;
    const n = X.ph === "aim" || X.ph === "back" ? 0 : fallen(),
      t = "Go " + X.go + " of " + GOES + "   " + (X.sum + n) + (X.sum + n === 1 ? " penguin" : " penguins");
    if (bar.textContent !== t) bar.textContent = t;
  };
  const drive = (dx, dz, dt) => {
    if (!X) return false;
    const m = A.st.me,
      s = Math.sin(A.st.yaw),
      c = Math.cos(A.st.yaw),
      x = clamp(c * dx - s * dz, -1, 1);
    dt = Math.min(dt, 0.07);
    if (X.ph === "aim") {
      // (it won't quite keep still)
      X.a = P.a + clamp(A.turn(X.a - P.a) - x * dt * 0.7 + Math.cos(X.t * 1.7 + X.sway) * 0.1 * dt, -0.6, 0.6);
      A.st.yaw = X.a + Math.PI;
    } else if (X.ph === "ride" || X.ph === "watch") {
      const k = Math.ceil(dt / 0.009);
      for (let i = 0; i < k; i++) {
        if (X.ph === "ride") ride(dt / k, x);
        flockOn(dt / k);
      }
      if (!X.hit) A.st.yaw = X.a + Math.PI;
      const v = Math.hypot(X.vx, X.vz),
        still = flock.every(q => Math.hypot(q.vx, q.vz) < 1);
      if (X.ph === "ride" && (v < 2.5 || X.t > 9 || h(X.x, X.z) < H.isles.SEA + 0.5)) {
        if (h(X.x, X.z) < H.isles.SEA + 0.5) SOUND.plop(X.x, X.z, 1.2);
        X.ph = "watch";
        X.vx = X.vz = 0;
        X.t = 0;
      }
      if (X.ph === "watch" && ((still && X.t > 0.7) || X.t > 4)) {
        const n = fallen();
        X.sum += n;
        X.best = Math.max(X.best, n);
        H.toast(["They stand there, and look at you.", "One. It says it was tired anyway."][n] || (n === 10 ? "Every single one. They cheer, lying down." : n + " of ten go over."), n === 10 ? "Strike!" : "Go " + X.go); // prettier-ignore
        if (n === 10) (SOUND.prize(), H.earn(5, m));
        X.ph = "back";
        X.t = 0;
      }
    } else if (X.ph === "back") {
      getUp(dt);
      if (X.t > 2.6) {
        if (X.go >= GOES) {
          over();
          return true;
        }
        X.go++;
        ready();
      }
    }
    // on the sledge, which lies as the ground does
    const V = A.b3,
      fx = Math.sin(X.a) * 3,
      fz = Math.cos(X.a) * 3,
      up = X.air ? clamp(-X.vy * 0.012, -0.3, 0.45) : Math.atan2(h(X.x - fx, X.z - fz) - h(X.x + fx, X.z + fz), 6),
      side = X.air ? 0 : Math.atan2(h(X.x - fz, X.z + fx) - h(X.x + fz, X.z - fx), 6);
    X.up = X.up === undefined ? up : X.up + (up - X.up) * (1 - Math.exp(-dt * 14));
    X.side = (X.side || 0) + (side - (X.ph === "ride" ? x * 0.14 : 0) - (X.side || 0)) * (1 - Math.exp(-dt * 10));
    X.M = V.trs([X.x, X.y + 0.1, X.z], X.a, [1, 1, 1], X.up, -X.side);
    m.act = "sled";
    m.actK = 1;
    m.stop = false;
    m.up = 0;
    m.ways = { reach: 0, glad: X.air || (X.ph !== "aim" && X.hit) ? 1 : 0, low: 0, look: 0, lean: x };
    A.go(m, 0, 0, false, 0);
    m.deck = V.mm(X.M, V.trs([0, 1.5, 0.6], 0, Array(3).fill(m.k)));
    [m.x, m.y, m.z] = [m.deck[12], m.deck[13], m.deck[14]];
    m.yaw = m.want = X.a;
    return true;
  };
  const eye = () => {
    if (!X || !X.M) return null;
    const tall = innerWidth < innerHeight,
      dt = Math.min(0.1, Math.max(0, T - (cam ? cam.t : T))),
      f = [Math.sin(X.a), Math.cos(X.a)],
      p = [X.x, X.y, X.z];
    let e, to;
    if (X.hit || X.ph === "watch" || X.ph === "back") {
      // from beside the ice, to see them all go
      const d = P.d,
        k = tall ? 1.3 : 1;
      e = [P.ice[0] - d[0] * 34 * k - d[1] * 20 * k, h(...P.ice) + 25 * k, P.ice[1] - d[1] * 34 * k + d[0] * 20 * k];
      to = [P.ice[0] + d[0] * 6, h(...P.ice) + 2, P.ice[1] + d[1] * 6];
    } else {
      const r = (tall ? 34 : 27) + (X.ph === "aim" ? 0 : 3);
      e = add(p, [-f[0] * r, 17, -f[1] * r]);
      to = add(p, [f[0] * 24, X.ph === "aim" ? 1 : 4, f[1] * 24]);
      e[1] = Math.max(e[1], h(e[0], e[2]) + 5);
    }
    cam = cam || { e, to, t: T };
    const k = 1 - Math.exp(-dt * (X.hit ? 3.2 : 8));
    cam.e = mix(cam.e, e, k);
    cam.to = mix(cam.to, to, k);
    cam.t = T;
    return { eye: cam.e, to: cam.to, fov: tall ? 0.88 : 0.68, focus: Math.hypot(...b3.sub(cam.to, cam.e)) };
  };
  const near = () => {
    const m = A.st.me;
    return !X && H.g.isle && H.g.isle.id === "frost" && !SWIM.on && Math.hypot(place().top[0] - m.x, P.top[1] - m.z) < 10 && Math.abs(m.y - h(...P.top)) < 8; // prettier-ignore
  };
  const offer = o => {
    if (X) {
      o.act = X.ph === "aim" ? ["Push off", push] : null;
      o.fish = X.ph === "aim" ? ["That's enough", stop] : null;
      return true;
    }
    return near() ? ["Bowl some penguins", go] : null;
  };
  const scene = (s, o) => {
    for (const q of snow) o.dot(q.p, q.r * (0.7 + q.t * 0.6), [0.97, 0.99, 1], 0.85 * (1 - q.t / q.l), { s: 0 });
    for (const { b } of TOGETHER.people.values()) if (b && b.act === "sled" && Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < 280) s.mons.push(H.thing("sledge" + b.id, "a_sledge", A.b3.trs([b.x, b.y - 1.5, b.z], b.yaw, [1, 1, 1]))); // prettier-ignore
    if (AWAY.on || SWIM.under) return;
    const i = H.isles.L.find(q => q.id === "frost"),
      e = s.cam && s.cam.eye ? s.cam.eye : [A.st.me.x, 0, A.st.me.z];
    if (Math.hypot(e[0] - i.x, e[2] - i.z) > 330) return;
    place();
    const V = A.b3;
    for (const q of flock) {
      const b = q.b,
        v = Math.hypot(q.vx, q.vz),
        hop =
          X || q.down || quiet < 8
            ? 0
            : Math.max(0, Math.sin(T * 5.2 + q.n * 2)) * (Math.sin(T * 0.6 + q.n) > 0.72 ? 1.1 : 0);
      b.x = q.x;
      b.z = q.z;
      b.y = h(q.x, q.z);
      b.yaw = b.want = q.yaw;
      b.amp = q.walk ? 1 : 0;
      b.ph += b.amp * 0.3;
      const m = A.bodyOf(b);
      m.M = V.trs([q.x, b.y + hop + Math.sin(Math.min(1.42, q.tip)) * 1.7, q.z], q.yaw + (q.down || !X ? 0 : 0.05 * Math.sin(T * 3 + q.n)), Array(3).fill(b.k), q.tip, v > 1 ? 0.06 * Math.sin(T * 14 + q.n) : 0); // prettier-ignore
      s.mons.push(m);
    }
    s.mons.push(
      H.thing("sledge", "a_sledge", X && X.M ? X.M : V.trs([P.top[0], h(...P.top), P.top[1]], P.a, [1, 1, 1], 0.05)),
    );
    if (X && X.ph === "aim") {
      // where it points
      for (let k = 0; k < 13; k++) {
        const r = 9 + k * 4.2 + ((T * 7) % 4.2),
          x = X.x + Math.sin(X.a) * r,
          z = X.z + Math.cos(X.a) * r;
        o.dot([x, h(x, z) + 0.9, z], 0.95 - k * 0.03, [1, 0.62, 0.2], 0.95 - k * 0.055, { s: 0 });
      }
    }
  };
  return {
    start: h1 => {
      H = h1;
      A = h1.api;
      X = P = null;
      flock = [];
    },
    go,
    stop,
    tick,
    drive,
    eye,
    offer,
    scene,
    push,
    top: () => place().top,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
    get flock() {
      return flock;
    },
  };
})();
