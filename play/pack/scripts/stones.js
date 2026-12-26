// Stacking stones, with Basalt on Ember Rock. A stone hangs over the pile and goes to and fro; let go, and it lies where it falls. What stands above any stone has to have its middle over that stone, or the pile comes down there: so a stone that hangs over on one side can be made good by the next. isles.js calls start, tick, drive, scene, eye, offer. In the save: S.stones {best, pile: what was left standing}. Author: wingnut.
"use strict";
const STONES = (() => {
  const { mix } = b3,
    rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let H = null,
    A = null,
    T = 0,
    X = null, // the pile: {b, x, z, y, r: which way across, L: [{w, h, d, u (its middle, across), y, k, a}], cur (what hangs), ph: hang | drop | settle | fall | end, lean}
    old = null, // the last one that stood is left standing
    dust = [],
    bar = null,
    cam = null;
  const mine = () => {
    const q = H.S.stones && typeof H.S.stones === "object" ? H.S.stones : (H.S.stones = {});
    if (!Number.isFinite(q.best)) q.best = 0;
    return q;
  };
  const place = () => {
    const i = H.isles.L.find(q => q.id === "ember");
    const [x, z] = B3_MORE.spotOn(i, PLAN.ember.PILE);
    return { x, z, y: A.high(x, z) };
  };
  // where the pile is, and which way across it goes: along the beach, so that there is sky behind it and not the hill
  const MOST = 60;
  const spot = () => {
    const p = place(),
      i = H.isles.L.find(q => q.id === "ember"),
      a = Math.atan2(p.x - i.x, p.z - i.z) - 0.8;
    return { ...p, a, r: [Math.cos(a), -Math.sin(a)] };
  };
  const stone = n => {
    const w = n ? rnd(3.2, 5.4) * (1 - Math.min(0.45, n * 0.022)) : 7;
    return {
      w,
      h: n ? rnd(2.4, 4) : 3,
      d: n ? clamp(w * rnd(0.8, 1), 3, 5) : 6,
      k: (Math.random() * 3) | 0,
      a: rnd(-0.5, 0.5),
      u: 0,
      y: 0,
      t: 0,
    };
  };
  const top = () => X.L.reduce((h, q) => h + q.h, 0);
  const hang = () => {
    const n = X.L.length,
      q = stone(n);
    q.ph = rnd(0, 6.28);
    X.cur = q;
    X.ph = "hang";
    X.t = 0;
  };
  const go = b => {
    const p = spot(),
      { a } = p,
      m = A.st.me;
    X = { b, ...p, L: [], ph: "hang", t: 0, lean: 0, vl: 0, n: 0, pile: mine().pile };
    mine().pile = null;
    old = null;
    cam = null;
    const s = stone(0);
    s.set = 1;
    X.L.push(s);
    m.x = p.x - X.r[0] * 15 - Math.sin(a) * 5;
    m.z = p.z - X.r[1] * 15 - Math.cos(a) * 5;
    A.settleIn(m);
    m.y = A.high(m.x, m.z);
    m.want = m.yaw = Math.atan2(p.x - m.x, p.z - m.z);
    X.home = [b.x, b.z, b.yaw];
    b.x = p.x + X.r[0] * 16 + Math.sin(a) * 4;
    b.z = p.z + X.r[1] * 16 + Math.cos(a) * 4;
    b.y = A.high(b.x, b.z);
    b.yaw = b.want = Math.atan2(p.x - b.x, p.z - b.z);
    document.body.classList.add("stacking");
    hang();
    H.say(b, H.fresh(["There is no hurry. I have been stood here since the sea was hot.", "A stone knows where its middle is. Ask it.", "If it leans, do not take away. Put on. The other side."])); // prettier-ignore
  };
  const stop = () => {
    if (!X) return;
    const R = X;
    // (nothing begun: the one that stood there stands there still)
    if (R.n < 1 && R.ph === "hang" && R.pile) mine().pile = R.pile;
    old = undefined;
    X = null;
    document.body.classList.remove("stacking");
    if (bar) bar.hidden = true;
    const b = R.b;
    if (R.home) {
      [b.x, b.z, b.yaw] = R.home;
      b.want = b.yaw;
      b.y = A.high(b.x, b.z);
      b.act = "";
      b.actK = 0;
    }
    A.st.yaw = R.a + Math.PI + 0.3;
  };
  const drop = () => {
    if (!X || X.ph !== "hang" || X.t < 0.25) return;
    X.ph = "drop";
    X.t = 0;
    X.v = 0;
    SOUND.whoosh();
  };
  // does it stand? the middle of all that is above a stone, against how far that stone reaches (and the one on it touches). What is left over of that, least of all: less than nothing, and it goes there
  const stands = () => {
    let least = 1,
      at = -1,
      side = 0;
    for (let i = 0; i < X.L.length - 1; i++) {
      let m = 0,
        c = 0;
      for (const q of X.L.slice(i + 1)) {
        const g = q.w * q.h * q.d;
        m += g;
        c += g * q.u;
      }
      c /= m;
      const p = X.L[i],
        q = X.L[i + 1],
        // (stones are round at the edge: they touch over most of their width and not all of it)
        lo = Math.max(p.u - p.w * 0.76, q.u - q.w * 0.76),
        hi = Math.min(p.u + p.w * 0.76, q.u + q.w * 0.76),
        half = (hi - lo) / 2,
        off = c - (hi + lo) / 2,
        left = half <= 0 ? -1 : (half - Math.abs(off)) / half;
      if (left < least) ((least = left), (at = i), (side = half <= 0 ? Math.sign(q.u - p.u) : Math.sign(off)));
    }
    return { least, at, side };
  };
  const puff = (u, y, n, k = 1) => {
    const p = [X.x + X.r[0] * u, y, X.z + X.r[1] * u];
    for (let i = 0; i < n; i++)
      dust.push({
        p: p.slice(),
        v: [rnd(-7, 7) * k, rnd(0.5, 5) * k, rnd(-7, 7) * k],
        t: 0,
        l: rnd(0.4, 0.9),
        r: rnd(0.7, 1.6),
      });
  };
  const finish = () => {
    const n = X.n,
      S = mine(),
      best = n > S.best,
      b = X.b;
    if (best) S.best = n;
    H.earn(Math.min(30, 2 * n), A.st.me);
    LOCALS.closer("basalt", b, n >= 8 ? 4 : 2);
    if (n >= 10) H.wish("Ten stones high");
    H.toast(best && n ? "Your best yet." : "Your best is " + S.best + ".", n + (n === 1 ? " stone" : " stones"));
    GAMES.tell("stones", n);
    H.log("Stacked " + n + (n === 1 ? " stone" : " stones") + " with Basalt.");
    H.keep();
    stop();
    H.say(b, H.fresh(n >= 12 ? ["I will tell the mountain about this.", "Hm! HM! That is my loudest."] : n >= 6 ? ["It stood. Then it didn't. That is all anything does.", "Good. The stones enjoyed that."] : ["Down is where stones are happiest. No harm.", "Again. We have until the sea dries up."])); // prettier-ignore
  };
  const tick = dt => {
    T += dt;
    for (const q of dust) {
      q.t += dt;
      q.v[1] -= 6 * dt;
      for (let i = 0; i < 3; i++) ((q.p[i] += q.v[i] * dt), (q.v[i] *= Math.exp(-dt * 2.5)));
    }
    dust = dust.filter(q => q.t < q.l);
    if (!X) return;
    if (AWAY.on || H.g.aboard || SWIM.on || WYRM.up) return stop();
    X.t += dt;
    const c = X.cur,
      n = X.L.length,
      b = X.b;
    b.act = X.ph === "fall" ? "" : "cheer";
    b.actK = Math.min(0.75, (b.actK || 0) + dt * 2);
    b.want = b.yaw = Math.atan2(X.x - b.x, X.z - b.z);
    // it leans as it is loaded, and trembles when there is little to spare
    const s = stands();
    X.near = s.least;
    const want = X.ph === "fall" ? X.lean : s.side * (1 - clamp(s.least, 0, 1)) ** 2 * 0.05;
    X.vl += ((want - X.lean) * 60 - X.vl * 5) * dt;
    X.lean += X.vl * dt;
    if (X.ph === "hang") {
      const w = 1.3 + Math.min(2.4, n * 0.1);
      c.u = Math.sin(X.t * w + c.ph) * (9 + Math.min(4, n * 0.3));
      c.y = X.y + top() + 9;
    } else if (X.ph === "drop") {
      X.v += 95 * dt;
      c.y -= X.v * dt;
      const p = X.L[n - 1],
        to = X.y + top();
      if (c.y <= to) {
        c.u -= 0;
        if (Math.abs(c.u - p.u) > p.w * 0.76 + c.w * 0.45) {
          // it went by altogether
          X.ph = "miss";
          return;
        }
        c.y = to;
        X.L.push(c);
        X.cur = null;
        X.ph = "settle";
        X.t = 0;
        X.vl += (c.u - p.u) * 0.045;
        SOUND.thud(0.7);
        puff(c.u, to, 9);
      }
    } else if (X.ph === "miss") {
      X.v += 95 * dt;
      c.y -= X.v * dt;
      if (c.y < X.y) {
        SOUND.thud(1);
        puff(c.u, X.y, 14, 1.3);
        X.misses = (X.misses || 0) + 1;
        if (X.misses >= 3) return finish();
        H.toast(X.misses === 1 ? "Two more may go by." : "One more may go by.", "Beside it");
        hang();
      }
    } else if (X.ph === "settle") {
      if (X.t > 0.42) {
        if (s.least < 0) {
          X.ph = "fall";
          X.t = 0;
          for (const [i, q] of X.L.entries())
            if (i > s.at) {
              q.f = {
                x: q.u,
                y: X.y + X.L.slice(0, i).reduce((h, r) => h + r.h, 0),
                z: 0,
                vx: s.side * (4 + (i - s.at) * 3.2) + rnd(-1, 1),
                vy: rnd(0, 3),
                vz: rnd(-3, 3),
                r: 0,
                vr: -s.side * rnd(1.5, 4),
              };
            }
          SOUND.rattle(X.x, X.z);
        } else {
          X.n = n - 1;
          const q = X.L[n - 1],
            p = X.L[n - 2],
            off = Math.abs(q.u - p.u);
          H.float(off < 0.5 ? "Perfect" : String(X.n), X.x + X.r[0] * q.u, X.y + top() + 3, X.z + X.r[1] * q.u);
          if (off < 0.5) SOUND.chimes();
          else SOUND.tone(330 * 2 ** ([0, 2, 4, 7, 9][X.n % 5] / 12 + Math.floor(X.n / 5)), "chimes", 0.6);
          if (X.n === 10) H.wish("Ten stones high");
          hang();
        }
      }
    } else if (X.ph === "fall") {
      for (const q of X.L) {
        const f = q.f;
        if (!f || f.still) continue;
        f.vy -= 60 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.z += f.vz * dt;
        f.r += f.vr * dt;
        if (f.y < X.y) {
          f.y = X.y;
          if (f.vy < -9) {
            f.vy *= -0.28;
            f.vx *= 0.6;
            f.vr *= 0.5;
            SOUND.thud(0.5);
            puff(f.x, X.y, 6);
          } else ((f.still = 1), (f.r = Math.round(f.r / Math.PI) * Math.PI));
        }
      }
      if (X.t > 2.3) return finish();
    }
    if (!X) return;
    if (!bar) {
      bar = H.el("div", "tagbar");
      bar.setAttribute("role", "status");
      document.body.append(bar);
    }
    bar.hidden = false;
    const t = X.n + (X.n === 1 ? " stone" : " stones") + (X.misses ? "   " + "●".repeat(3 - X.misses) + "○".repeat(X.misses) : "") + (X.near < 0.25 && X.L.length > 2 ? "   It leans!" : ""); // prettier-ignore
    if (bar.textContent !== t) bar.textContent = t;
    bar.classList.toggle("me", X.near < 0.25);
  };
  const drive = (dx, dz, dt) => {
    if (!X) return false;
    A.go(A.st.me, 0, 0, false, dt);
    return true;
  };
  const eye = () => {
    if (!X) return null;
    const tall = innerWidth < innerHeight,
      h = top(),
      want = Math.max(6, h - 1),
      dt = Math.min(0.1, Math.max(0, T - (cam ? cam.t : T)));
    cam = cam || { h: want, t: T };
    cam.h += ((X.ph === "fall" ? want * 0.5 : want) - cam.h) * (1 - Math.exp(-dt * 2.5));
    cam.t = T;
    const d = (tall ? 70 : 50) + Math.min(14, cam.h * 0.25),
      a = X.a + Math.PI + 0.06 * Math.sin(T * 0.23),
      y = X.y + cam.h;
    return {
      eye: [X.x + Math.sin(a) * d, y + 10, X.z + Math.cos(a) * d],
      to: [X.x, y + (tall ? 1 : 3), X.z],
      fov: tall ? 0.72 : 0.62,
      focus: d,
    };
  };
  const offer = o => {
    if (!X) return false;
    o.act = X.ph === "hang" ? ["Let go", drop] : null;
    if (X.ph === "hang") o.fish = X.n > 1 ? ["Leave it standing", leave] : ["Not now", () => stop()];
    return true;
  };
  // it is left as it is, for whoever comes by
  const leave = () => {
    const R = X;
    X.cur = null;
    finish();
    if (R.L.length < 3) return;
    old = R;
    const r2 = v => Math.round(v * 100) / 100;
    mine().pile = R.L.slice(0, MOST).map(q => [q.k, r2(q.w), r2(q.h), r2(q.d), r2(q.a), r2(q.u)]);
    H.keep();
  };
  // the pile from the save, as it was: [which stone, how wide, high and deep, how it is turned, how far to one side]
  const kept = () => {
    const L = mine().pile;
    if (!Array.isArray(L) || L.length < 3 || L.length > MOST || !L.every(q => Array.isArray(q) && q.length === 6 && q.every(Number.isFinite) && [0, 1, 2].includes(q[0]) && q.slice(1, 4).every(v => v > 0.5 && v < 9) && Math.abs(q[5]) < 40)) return null; // prettier-ignore
    return { ...spot(), lean: 0, L: L.map(([k, w, h, d, a, u]) => ({ k, w, h, d, a, u })) };
  };
  const scene = (s, o) => {
    if (AWAY.on || SWIM.under) return;
    for (const q of dust) o.dot(q.p, q.r * (0.7 + q.t), [0.78, 0.72, 0.7], 0.6 * (1 - q.t / q.l), { s: 0 });
    // (left from another day)
    if (old === undefined) old = kept();
    const R = X || old;
    if (!R) return;
    const V = A.b3,
      e = s.cam && s.cam.eye ? s.cam.eye : [A.st.me.x, 0, A.st.me.z];
    if (Math.hypot(e[0] - R.x, e[2] - R.z) > 300) return;
    const yaw = Math.atan2(-R.r[1], R.r[0]),
      put = (id, q, u, y, side, lean) => s.mons.push(H.thing("st" + id, "a_stone" + q.k, V.mm(V.trs([R.x + R.r[0] * u + Math.sin(R.a) * side, y + q.h / 2, R.z + R.r[1] * u + Math.cos(R.a) * side], yaw, [1, 1, 1], 0, lean), V.trs([0, 0, 0], q.a, [q.w, q.h / 2, q.d])))); // prettier-ignore
    let y = R.y - 0.5;
    const shake = X && X.near < 0.25 ? Math.sin(T * 31) * 0.05 : 0;
    for (const [i, q] of R.L.entries()) {
      if (q.f) put(i, q, q.f.x, q.f.y - 0.4, q.f.z, q.f.r);
      else {
        // (the higher, the further it goes over)
        const h = y - R.y;
        put(i, q, q.u + h * R.lean * -1 * -1 + shake * h * 0.1, y, 0, -R.lean);
      }
      y += q.h;
    }
    if (!X || !X.cur) return;
    const c = X.cur,
      p = [X.x + X.r[0] * c.u, c.y + c.h / 2, X.z + X.r[1] * c.u];
    put("cur", c, c.u, c.y, 0, X.ph === "hang" ? Math.sin(T * 2.2) * 0.05 : 0);
    // Basalt holds it up there, without touching it
    if (X.ph === "hang") {
      const g = [1, 0.66, 0.25];
      o.lamp(p, 24, g, 0.8);
      for (let i = 0; i < 9; i++) {
        const a = T * 1.6 + (i * 6.283) / 9;
        o.dot([p[0] + X.r[0] * Math.cos(a) * (c.w + 1.3), p[1] + Math.sin(a * 2) * 0.9, p[2] + X.r[1] * Math.cos(a) * (c.w + 1.3)].map((v, k) => v + (k === 1 ? 0 : [Math.sin(X.a), 0, Math.cos(X.a)][k] * Math.sin(a) * (c.d + 1.3))), 0.5, g, 0.9, { s: 2, add: 0.8 }); // prettier-ignore
      }
      const b = X.b,
        h = [b.x, b.y + b.size * 0.95, b.z];
      for (let i = 0; i < 14; i++) {
        const u = (i / 14 + T * 0.55) % 1,
          q = mix(h, p, u);
        o.dot([q[0], q[1] + Math.sin(u * Math.PI) * 4, q[2]], 0.42, g, 0.7 * Math.sin(u * Math.PI), { s: 2, add: 0.8 });
      }
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      X = null;
      old = undefined;
    },
    go,
    stop,
    tick,
    drive,
    eye,
    offer,
    scene,
    drop,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
  };
})();
