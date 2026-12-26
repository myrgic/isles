// Surfing, from any surfboard that stands by the sea: one long wave round the island. Whoever slides down its face gains speed and whoever climbs loses it; over the lip one flies, and can turn in the air, as long as the board points ahead again when it comes down. Behind comes the foam, faster and faster. isles.js calls start, tick, drive, scene, eye, offer. In the save: S.surf {best}. Author: wingnut.
"use strict";
const SURF = (() => {
  const { add, mul, mix, smooth } = b3,
    TAU = Math.PI * 2,
    SECS = 50,
    TOP = 19, // how high the wave is at its best
    rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    one = L => L[(Math.random() * L.length) | 0];
  let H = null,
    A = null,
    T = 0,
    X = null, // the ride: {i, R, way, s (how far along), v, gap (to the foam), u (how high on the face, 0 to 1), vu, air: {y, vy, spin, a}, score, t, L (what floats)}
    wave = null,
    dots = [],
    bar = null,
    cam = null;
  const mine = () => {
    const q = H.S.surf && typeof H.S.surf === "object" ? H.S.surf : (H.S.surf = {});
    if (!Number.isFinite(q.best)) q.best = 0;
    return q;
  };
  // ---- the wave, about the front of its foam: z along it (ahead of the foam: more than 0), q across (out to sea: more than 0), and how high it is there
  const amp = z => TOP * (z < 0 ? 0.74 + 0.26 * smooth(-34, 0, z) : 1 - 0.68 * smooth(26, 132, z)),
    face = u => -13 + 25 * u,
    rise = u => clamp(u, 0, 1.2) ** 1.55;
  const build = () => {
    const M = new B3Mesh(),
      hx = b3.hex,
      deep = hx(0x0c4c88),
      mid = hx(0x1490b8),
      thin = hx(0x48d8c8),
      white = [1.12, 1.42, 1.56];
    M.seed = b3.rnd(9);
    const Z = [],
      N = 15;
    for (let z = -78; z <= 138; z += z < 34 ? 4.5 : 8) Z.push(z);
    // a cut through it: up the face, over the lip, and down the back
    const cut = z => {
      const h = amp(z),
        curl = smooth(-46, -14, z) * (1 - smooth(16, 44, z)),
        L = [];
      for (let k = 0; k <= N; k++) {
        const u = k / N,
          w = 0.5 * Math.sin(z * 0.31 + u * 5) * (1 - u);
        L.push([face(u) + w, rise(u) * h, mix(mix(deep, mid, smooth(0, 0.6, u)), thin, smooth(0.55, 1, u))]);
      }
      // (the lip: thrown forward over the face)
      for (let k = 1; k <= 5; k++) {
        const a = (k / 5) * 2.2 * curl,
          r = 6.4 * curl + 0.01;
        L.push([
          face(1) + 1.2 - Math.sin(a) * r * 1.35,
          h + 1.4 - (1 - Math.cos(a)) * r + Math.sin(a) * 1.3,
          mix(thin, white, 0.35 + 0.65 * (k / 5) * curl),
        ]);
      }
      return L;
    };
    const back = z => {
      const h = amp(z),
        L = [];
      for (let k = 0; k <= 6; k++) {
        const u = k / 6;
        L.push([
          face(1) + 1.2 + u * 34,
          h * (0.5 + 0.5 * Math.cos(u * Math.PI)) + (k ? 0 : 1.4),
          mix(mix(thin, mid, 0.4), deep, u),
        ]);
      }
      return L;
    };
    for (const f of [cut, back]) {
      const C = Z.map(f),
        at1 = (a, b) => [C[a][b][0], C[a][b][1], Z[a]],
        // (smooth: a corner has the colour and the slope of its place, not of a face)
        col = Z.map((z, a) =>
          C[a].map(([, y, c], k) => {
            const u = k / C[a].length,
              streak = 0.5 + 0.5 * Math.sin(u * 23 + z * 0.045 + 0.8 * Math.sin(z * 0.11)),
              broken = 1 - smooth(-24, 8, z + 9 * Math.sin(u * 9 + z * 0.2)),
              w = Math.max(broken * (0.72 + 0.28 * streak), 0.3 * streak ** 14 * smooth(0.25, 0.8, u));
            return mix(mul(c, 0.9 + 0.14 * streak), white, clamp(w));
          }),
        ),
        nor = Z.map((z, a) =>
          C[a].map((q, k) => {
            const u = b3.sub(at1(Math.min(Z.length - 1, a + 1), k), at1(Math.max(0, a - 1), k)),
              v = b3.sub(at1(a, Math.min(C[a].length - 1, k + 1)), at1(a, Math.max(0, k - 1))),
              n = b3.norm(b3.cross(u, v));
            return n[1] < 0 && f === back ? mul(n, -1) : n;
          }),
        );
      for (let a = 0; a < Z.length - 1; a++)
        for (let k = 0; k < C[a].length - 1; k++) {
          const Q = [[a, k], [a + 1, k], [a + 1, k + 1], [a, k + 1]], // prettier-ignore
            p = Q.map(q => at1(...q)),
            c = Q.map(([x, y]) => col[x][y]),
            n = Q.map(([x, y]) => nor[x][y]);
          M.quad(...p, c, 0, 0, n);
          M.quad(p[3], p[2], p[1], p[0], [c[3], c[2], c[1], c[0]], 0, 0, [n[3], n[2], n[1], n[0]]);
        }
    }
    return A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
  };
  // ---- where along the round it is: e out to sea, t ahead
  const at = s => {
    const a = X.a0 + (X.way * s) / X.R;
    return {
      e: [Math.cos(a), Math.sin(a)],
      t: [-Math.sin(a) * X.way, Math.cos(a) * X.way],
      x: X.i.x + Math.cos(a) * X.R,
      z: X.i.z + Math.sin(a) * X.R,
    };
  };
  const place = (s, q, y) => {
    const o = at(s);
    return [o.x + o.e[0] * q, H.isles.SEA + y, o.z + o.e[1] * q];
  };
  const open = (i, R, a0, way) => {
    // (all of the ride over deep water, with nothing of another island in it)
    for (let k = 0; k <= 40; k++) {
      const a = a0 + (way * k * 72) / R;
      for (const q of [-26, 14, 44])
        if (H.isles.h(i.x + Math.cos(a) * (R + q), i.z + Math.sin(a) * (R + q)) > H.isles.SEA - 2.5) return false;
      if (k * 72 > SECS * 58) break;
    }
    return true;
  };
  // how far out, and which way round
  const round = (i, a) => {
    // (past the end of the jetty and whatever is moored to it, if there is room)
    for (const R of [i.end + 60, i.end + 45, i.end + 80, i.end + 25, i.r * 1.24 + 40]) for (const way of [1, -1]) if (open(i, R, a, way)) return [R, way]; // prettier-ignore
    return null;
  };
  const go = p => {
    const i = H.isles.at(p.x, p.z, 1.7);
    if (!i || X) return;
    const a = Math.atan2(p.z - i.z, p.x - i.x);
    const best = round(i, a);
    if (!best) return H.toast("There's too much in the way of a wave here.", "No surf");
    const L = [];
    for (let s = 150; s < SECS * 62; s += rnd(46, 82))
      L.push({ s, u: rnd(0.16, 0.86), k: Math.random() < 0.24 ? "buoy" : "ring" });
    X = { p, i, a0: a, R: best[0], way: best[1], s: 0, v: 50, gap: 30, u: 0.55, vu: 0, air: null, yaw: 0, score: 0, t: 0, L, turns: 0, combo: 1 }; // prettier-ignore
    cam = null;
    SOUND.whoosh();
    document.body.classList.add("surfing");
    if (!H.S.firsts.surf) {
      H.S.firsts.surf = 1;
      H.toast(
        "Down the wave is faster, up is slower. Over the top you fly: push again to spin, and let go to land.",
        "The wave",
      );
    }
  };
  const stop = why => {
    if (!X) return;
    const R = X,
      m = A.st.me,
      S = mine(),
      n = Math.round(R.score),
      best = n > S.best;
    X = null;
    document.body.classList.remove("surfing");
    if (bar) bar.hidden = true;
    m.deck = null;
    m.act = "";
    m.actK = 0;
    m.ways = undefined;
    // (somewhere else already, and there he stays)
    if (why === "gone") return;
    // (washed up by the board)
    const d = Math.hypot(R.p.x - R.i.x, R.p.z - R.i.z) || 1;
    m.x = R.p.x + ((R.p.x - R.i.x) / d) * 7;
    m.z = R.p.z + ((R.p.z - R.i.z) / d) * 7;
    m.up = 0;
    A.settleIn(m);
    m.yaw = m.want = Math.atan2(R.i.x - m.x, R.i.z - m.z);
    A.st.yaw = m.yaw + Math.PI + 0.3;
    for (let k = 0; k < 40; k++) dots.push({ p: [m.x + rnd(-5, 5), m.y + rnd(0, 6), m.z + rnd(-5, 5)], v: [rnd(-14, 14), rnd(8, 26), rnd(-14, 14)], t: 0, l: rnd(0.5, 1), r: rnd(0.6, 1.4) }); // prettier-ignore
    SOUND.plop(m.x, m.z, 1.4);
    if (best) S.best = n;
    H.earn(Math.min(28, 3 + Math.round(n / 200)), m);
    if (why === "end") (SOUND.prize(), A.strike(m, "cheer"));
    if (n >= 2500) H.wish("All the way round");
    H.toast((best && n ? "Your best yet. " : "Your best is " + S.best + ". ") + { foam: "The foam got you.", end: "You rode it out.", up: "" }[why], n + " points"); // prettier-ignore
    GAMES.tell("surf", n);
    H.log("Rode a wave round " + R.i.name + ": " + n + " points.");
    H.keep();
  };
  const hop = () => {
    if (!X || X.air) return;
    fly(13 + Math.max(0, X.vu) * 9);
  };
  const fly = vy => {
    const y = rise(X.u) * amp(X.gap);
    X.air = { y, vy, a: 0, t: 0, u: X.u };
    SOUND.whoosh();
  };
  const splash = (n, q, y, up = 10) => {
    for (let k = 0; k < n; k++) {
      const p = place(X.s, q + rnd(-2, 2), y + rnd(0, 1.5));
      dots.push({ p, v: [rnd(-8, 8), rnd(up * 0.4, up), rnd(-8, 8)], t: 0, l: rnd(0.35, 0.8), r: rnd(0.4, 0.9) });
    }
  };
  const step = (dt, x, pump) => {
    X.t += dt;
    const late = clamp(X.t / SECS);
    // speed: what the slope gives and takes, and what the water takes
    const slope = X.air ? 0 : -X.vu * 21;
    X.v += (slope + (52 - X.v) * 0.34 + (pump && !X.air ? 5 : 0)) * dt;
    X.v = clamp(X.v, 26, 92);
    X.s += X.v * dt;
    X.gap = Math.min(74, X.gap + (X.v - (48 + 13 * late)) * dt);
    if (X.air) {
      const a = X.air;
      a.t += dt;
      a.vy -= 46 * dt;
      a.y += a.vy * dt;
      // (a turn wants a push of its own, not the one that brought him up here; let go, and he comes straight by himself)
      if (Math.abs(x) < 0.35) a.free = 1;
      if (a.free && Math.abs(x) >= 0.35) a.a += x * 8.2 * dt;
      else {
        const to = Math.round(a.a / TAU) * TAU;
        a.a += clamp(to - a.a, -4.4 * dt, 4.4 * dt);
      }
      // (back over the face as it comes down)
      X.u += (Math.min(X.u, 0.86) - X.u) * Math.min(1, dt * 1.8);
      if (a.y <= rise(X.u) * amp(X.gap) && a.vy < 0) {
        const turns = Math.abs(a.a) / TAU,
          off = Math.abs((((a.a % TAU) + TAU + Math.PI) % TAU) - Math.PI);
        X.air = null;
        const n = Math.round(turns);
        if (off > 0.95) {
          // down on his side: the foam comes nearer, and the turns before it count for nothing more
          X.v = Math.min(X.v, 34);
          X.gap = Math.min(X.gap, 42) - 9;
          X.combo = 1;
          H.float("Splash!", ...place(X.s, face(X.u), rise(X.u) * amp(X.gap) + 14));
          splash(26, face(X.u), rise(X.u) * amp(X.gap), 20);
          SOUND.thud(0.8);
        } else if (n || a.t > 0.75) {
          const pts = n * 50 + Math.round(a.t * 20);
          X.score += pts * X.combo;
          H.float(
            (n ? ["", "Once round", "Twice round!", "Three times!!"][Math.min(3, n)] + " +" : "+") + pts * X.combo,
            ...place(X.s, face(X.u), rise(X.u) * amp(X.gap) + 14),
          );
          if (n) {
            X.combo = Math.min(5, X.combo + 1);
            SOUND.chimes();
          }
          X.v += 4 + n * 3;
        }
        X.vu = -0.55;
        SOUND.plop(...(p => [p[0], p[2]])(place(X.s, 0, 0)), 0.5);
        splash(14, face(X.u), rise(X.u) * amp(X.gap), 14);
      }
    } else {
      // up the face with the stick, down by itself; the faster the livelier
      const k = 0.7 + (X.v / 52) * 0.4;
      X.vu += (x * 3.6 * k - 0.95 - X.vu * 1.7) * dt;
      // (a turn at the bottom, out of a good drop: that is where speed comes from)
      if (X.vu < -0.45 && X.u < 0.5) X.drop = 1;
      if (X.drop && X.vu >= 0) {
        X.drop = 0;
        if (X.u < 0.42) {
          X.v += 12;
          X.score += 5 * X.combo;
          splash(16, face(X.u) - 2, 1, 16);
          SOUND.whoosh();
        }
      }
      X.u += X.vu * dt;
      if (X.u < 0.04) {
        X.u = 0.04;
        X.vu = Math.max(0, X.vu);
      }
      if (X.u >= 1) {
        X.u = 1;
        if (X.vu > 0.35) fly(12 + X.vu * 17);
        else X.vu = -0.1;
      }
    }
    // what floats there
    for (const q of X.L) {
      if (q.got || Math.abs(q.s - X.s) > 3.4) continue;
      if (Math.abs(q.u - X.u) < 0.15 && (!X.air || X.air.y - rise(X.u) * amp(X.gap) < 7)) {
        q.got = 1;
        if (q.k === "ring") {
          X.score += 10 * X.combo;
          X.v += 3;
          SOUND.tone(523 * 2 ** (((X.score / 10) % 8) / 8), "chimes", 0.7);
          splash(6, face(q.u), rise(q.u) * amp(X.gap) + 3, 12);
        } else {
          X.v -= 15;
          X.combo = 1;
          SOUND.thud(1);
          splash(16, face(q.u), rise(q.u) * amp(X.gap), 16);
        }
      }
    }
    X.score += dt * 4;
    if (X.gap < 1.5) return "foam";
    if (X.t > SECS) return "end";
    return null;
  };
  // a place on the wave as it is drawn: so far ahead of the board, straight on
  const along = (d, q, y) => {
    const o = at(X.s);
    return [o.x + o.t[0] * d + o.e[0] * q, H.isles.SEA + y, o.z + o.t[1] * d + o.e[1] * q];
  };
  const drive = (dx, dz, dt) => {
    if (!X) return false;
    const m = A.st.me,
      o = at(X.s),
      // (up the wave is out to sea, wherever that is in the picture)
      x = clamp(dx * o.e[0] + dz * o.e[1], -1, 1),
      ahead = dx * o.t[0] + dz * o.t[1];
    X.x = x;
    const why = step(Math.min(dt, 0.05), x, ahead > 0.4);
    if (why) {
      stop(why);
      return true;
    }
    const V = A.b3,
      q = at(X.s),
      h = X.air ? X.air.y : rise(X.u) * amp(X.gap),
      p = place(X.s, face(X.u), h + 0.9),
      yaw = Math.atan2(q.t[0], q.t[1]),
      // it lies as the water does, leans into its turns, and spins in the air
      side = q.t[0] * q.e[1] - q.t[1] * q.e[0] > 0 ? 1 : -1,
      bank = X.air ? 0.15 * x * side : (0.2 + 0.62 * X.u) * -side * 0.75,
      nose = X.air ? -clamp(X.air.vy * 0.012, -0.35, 0.4) : -clamp(X.vu * 0.3, -0.4, 0.4),
      turn = X.air ? X.air.a * side : clamp(X.vu * 0.5, -0.6, 0.6) * side;
    X.M = V.trs(p, yaw + turn, [1, 1, 1], nose, bank);
    m.act = "surf";
    m.actK = 1;
    m.stop = false;
    m.up = 0;
    m.ways = { reach: 0, glad: X.air ? 1 : 0, low: X.air ? 0.7 : clamp(-X.vu * 0.8), look: 0, lean: x };
    A.go(m, 0, 0, false, 0);
    m.deck = V.mm(X.M, V.trs([0, 0, 0], 0, Array(3).fill(m.k)));
    [m.x, m.y, m.z] = [m.deck[12], m.deck[13], m.deck[14]];
    m.yaw = m.want = yaw;
    return true;
  };
  const tick = dt => {
    T += dt;
    for (const q of dots) {
      q.t += dt;
      q.v[1] -= 34 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    dots = dots.filter(q => q.t < q.l && q.p[1] > H.isles.SEA - 0.5);
    if (!X) return;
    if (AWAY.on) return stop("gone");
    // spray: off the lip, from the foam, and behind the board
    if (dots.length < 260) {
      for (let k = 0; k < 3; k++) {
        const z = rnd(-34, 10),
          p = along(z - X.gap, face(1) - 8, amp(z) - 5);
        dots.push({ p, v: [rnd(-6, 6), rnd(2, 13), rnd(-6, 6)], t: 0, l: rnd(0.5, 1), r: rnd(0.8, 1.9) });
      }
      for (let k = 0; k < 2; k++) dots.push({ p: along(rnd(-14, 3) - X.gap, rnd(-13, 3), rnd(1, 6)), v: [rnd(-5, 5), rnd(2, 12), rnd(-5, 5)], t: 0, l: rnd(0.4, 0.9), r: rnd(1, 2.4) }); // prettier-ignore
      if (!X.air) dots.push({ p: along(-9, face(X.u) + rnd(-1, 1), rise(X.u) * amp(X.gap) + 0.6), v: [rnd(-4, 4), rnd(3, 9), rnd(-4, 4)], t: 0, l: rnd(0.3, 0.6), r: rnd(0.5, 1.1) }); // prettier-ignore
    }
    if ((X.hum = (X.hum || 0) - dt) < 0) {
      X.hum = 0.42;
      SOUND.whoosh();
    }
    if (!bar) {
      bar = H.el("div", "tagbar");
      bar.setAttribute("role", "status");
      document.body.append(bar);
    }
    bar.hidden = false;
    const left = Math.max(0, Math.ceil(SECS - X.t)),
      t =
        "0:" +
        String(left).padStart(2, "0") +
        "   " +
        Math.round(X.score) +
        " points" +
        (X.combo > 1 ? "   ×" + X.combo : "");
    if (bar.textContent !== t) bar.textContent = t;
    bar.classList.toggle("me", X.gap < 11);
  };
  const eye = () => {
    if (!X) return null;
    const o = at(X.s),
      tall = innerWidth < innerHeight,
      dt = Math.min(0.1, Math.max(0, T - (cam ? cam.t : T))),
      h = X.air ? X.air.y : rise(X.u) * amp(X.gap),
      p = place(X.s, face(X.u), h),
      far = tall ? 46 : 36,
      side = tall ? 24 : 31,
      // from behind and from the shore, so that the whole wall of water stands beside
      e = add(p, [-o.t[0] * far - o.e[0] * side, 7.5 - h * 0.4, -o.t[1] * far - o.e[1] * side]),
      to = add(p, [o.t[0] * 16 + o.e[0] * 3, (tall ? 6 : 10) - h * 0.12, o.t[1] * 16 + o.e[1] * 3]);
    if (e[1] < H.isles.SEA + 5) e[1] = H.isles.SEA + 5;
    cam = cam || { e: [0, 0, 0], y: e[1], ty: to[1], t: T };
    const k = 1 - Math.exp(-dt * (X.air ? 9 : 6));
    cam.y += (e[1] - cam.y) * k;
    cam.ty += (to[1] - cam.ty) * k;
    cam.t = T;
    e[1] = cam.y;
    to[1] = cam.ty;
    // (so that the stick is read as the picture has it)
    A.st.yaw = Math.atan2(e[0] - to[0], e[2] - to[2]);
    return { eye: e, to, fov: (tall ? 0.86 : 0.7) + clamp((X.v - 50) * 0.004, 0, 0.13), focus: far };
  };
  const offer = o => {
    if (!X) return false;
    o.act = X.air ? null : ["Jump", hop];
    o.fish = ["That's enough", () => stop("up")];
    return true;
  };
  // the wave in the picture. f: the place on the round where the board is {x, z, t: ahead, e: out to sea}; it is straight and the round isn't, so it is laid along there, and its foam is `gap` behind
  const lay = (s, f, gap) => {
    if (!wave) wave = build();
    const V = A.b3,
      side = f.t[0] * f.e[1] - f.t[1] * f.e[0] > 0 ? 1 : -1,
      M = V.trs([f.x, H.isles.SEA - 0.4, f.z], Math.atan2(f.t[0], f.t[1]), [1, 1, 1]);
    // (its other side to the front, by which way round one goes)
    s.world.push({ m: wave, M: V.mm(M, V.trs([0, 0, -gap], 0, [-side, 1, 1])), air: 1 });
  };
  // a friend's wave: the round is found as they found it, and how far the foam is from them isn't told
  const theirs = (s, b) => {
    if (!b.surf) {
      const q = A.st.props.filter(q => q.name === "w_surfboard").sort((u, v) => Math.hypot(u.x - b.x, u.z - b.z) - Math.hypot(v.x - b.x, v.z - b.z))[0], // prettier-ignore
        i = q && H.isles.at(q.x, q.z, 1.7),
        r = i && round(i, Math.atan2(q.z - i.z, q.x - i.x));
      b.surf = r ? { i, R: r[0], way: r[1] } : {};
    }
    const { i, R, way } = b.surf,
      l = i ? Math.hypot(b.x - i.x, b.z - i.z) : 0;
    if (!i || Math.abs(l - R) > 24) return;
    const e = [(b.x - i.x) / l, (b.z - i.z) / l];
    lay(s, { e, t: [-e[1] * way, e[0] * way], x: i.x + e[0] * R, z: i.z + e[1] * R }, 34);
  };
  const scene = (s, o) => {
    for (const q of dots) if (q.t > 0) o.dot(q.p, q.r * (0.7 + q.t), [0.95, 1, 1], 0.85 * (1 - q.t / q.l), { s: 0 });
    // (friends on a wave of their own: that, their board, and the water they throw up)
    for (const { b } of TOGETHER.people.values()) {
      if (b && b.act !== "surf") b.surf = null;
      // (as far off as they are drawn themselves)
      if (!b || b.act !== "surf" || Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) > 280) continue;
      theirs(s, b);
      s.mons.push(
        Object.assign(H.thing("board" + b.id, "a_board", A.b3.trs([b.x, b.y, b.z], b.yaw, [1, 1, 1])), { whole: 1 }),
      );
      if (dots.length < 200) dots.push({ p: [b.x - Math.sin(b.yaw) * 9, b.y + 0.4, b.z - Math.cos(b.yaw) * 9], v: [rnd(-4, 4), rnd(3, 9), rnd(-4, 4)], t: 0, l: rnd(0.3, 0.7), r: rnd(0.5, 1.2) }); // prettier-ignore
    }
    if (!X || !X.M) return;
    lay(s, at(X.s), X.gap);
    s.mons.push(Object.assign(H.thing("board", "a_board", X.M), { whole: 1 }));
    for (const [i, q] of X.L.entries()) {
      const d = q.s - X.s;
      if (q.got || d < -3 || d > 190) continue;
      const z = X.gap + d,
        p = along(d, face(q.u), rise(q.u) * amp(z) + (q.k === "ring" ? 4.6 : 1));
      if (q.k === "ring") {
        o.dot(p, 2.7 + 0.2 * Math.sin(T * 5 + i), [1, 0.84, 0.3], 1, { s: 6 });
        o.dot(p, 3.6, [1, 0.85, 0.4], 0.3, { s: 0, add: 1 });
      } else {
        o.dot([p[0], p[1] + 2 + Math.sin(T * 3 + i) * 0.4, p[2]], 2.4, [1, 0.32, 0.25], 1, { s: 0 });
        o.dot([p[0], p[1] + 5, p[2]], 0.9, [1, 1, 1], 1, { s: 0 });
        o.lamp([p[0], p[1] + 5, p[2]], 14, [1.4, 0.4, 0.3], 0.6);
      }
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      X = null;
    },
    go,
    stop: gone => stop(gone === true ? "gone" : "up"),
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
