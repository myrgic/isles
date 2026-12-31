// Captain Bill, his chick Peep, and the Briny Dash: at the landing stage of whichever island one is on, and to any other in a few seconds. One says where, sits down beside him, and he goes: out, round whatever lies between, and in again.
"use strict";
const FERRY = (() => {
  const SIZE = 1.12, // (the boat, of what she is built: about six metres)
    DRAUGHT = 2.4,
    TAU = Math.PI * 2,
    FAST = 185,
    SIDE = 21, // (how far from the middle of a landing stage she lies: clear of its broad end)
    // aboard, in the boat's own measure: across, along, up
    MINE = [-2.6, 2.3, 1.4],
    HIS = [1.9, 1.7, 1.6],
    STANDS = [0, 3.4, -8], // (while he waits: on the boards between the seats)
    HERS = [0, 10.2, 15];
  let H = null,
    A = null,
    T = 0,
    bill = null,
    peep = null,
    at = null, // the island they lie at
    X = null, // the ride: {to, P (places along it), d (how far each is), len, s, v, t}
    cam = null;
  const { sub, len } = b3,
    rnd = (a, b) => a + Math.random() * (b - a);
  // where she lies at an island, and where he stands: beside the stage, as far out as she floats from end to end
  const lies = new Map(),
    berth = i => {
      const key = [i.x, i.z, i.end].join();
      if (!lies.has(key)) {
        let u = i.quay || i.r * 0.8;
        while (
          u < i.end + 40 &&
          H.isles.h(i.x + i.dx * u + i.dz * SIDE, i.z + i.dz * u - i.dx * SIDE) > H.isles.SEA - 3
        )
          u++;
        lies.set(key, Math.max(i.end - 20, u + 30));
      }
      const u = lies.get(key);
      return [i.x + i.dx * u + i.dz * SIDE, i.z + i.dz * u - i.dx * SIDE, Math.atan2(i.dx, i.dz)];
    },
    stand = (i, back = 0, side = 9) => {
      const u = i.end - 12 - back;
      return [i.x + i.dx * u + i.dz * side, i.z + i.dz * u - i.dx * side];
    };
  const hull = () => {
    const b = X || { x: 0, z: 0, yaw: 0, v: 0, tr: 0 },
      [x, z, yaw] = X ? [b.x, b.z, b.yaw] : berth(at),
      k = X ? X.v / FAST : 0,
      [up, dips, leans] = SWELL.ride(x, z, yaw, 60, 24);
    return A.b3.trs(
      [x, H.isles.SEA - DRAUGHT + Math.sin(T * 1.7) * 0.25 + k * (2.2 + Math.abs(Math.sin(T * 7.3)) * 1.2) + up, z],
      yaw,
      [SIZE, SIZE, SIZE],
      Math.sin(T * 1.4) * 0.012 - k * (0.1 + 0.035 * Math.sin(T * 7.3)) + dips,
      Math.sin(T * 1.1) * 0.02 - (X ? X.tr : 0) * 0.34 + leans,
    );
  };
  const put = (b, L, M, turn = 0) => {
    b.deck = A.b3.mm(M, A.b3.trs(L, turn, Array(3).fill(b.k / SIZE)));
    [b.x, b.y, b.z] = [b.deck[12], b.deck[13], b.deck[14]];
    b.up = 0;
  };
  // ---- a way over open water. Where she may go is asked of the sea itself, cell by cell (deep enough, a hull's width and more from any shore, landing stage or ship that lies there); the shortest way through those cells is drawn tight, its corners are rounded, and how fast she goes at each place comes of how sharply it bends there
  const CELL = 22,
    ROOMS = [[40, 3], [26, 3], [15, 3], [12, 1], [7, 0.6]]; // prettier-ignore
  // room: how much water she wants about her, deep: and below her
  const chart = (room, deep) => {
    const seen = new Map(),
      hulls = H.hulls(),
      stages = H.isles.L.map(i => [i.x + i.dx * (i.quay || i.r * 0.84), i.z + i.dz * (i.quay || i.r * 0.84), i.x + i.dx * i.end, i.z + i.dz * i.end]), // prettier-ignore
      near = (x, z, [a, b, c, d]) => {
        const l = (c - a) ** 2 + (d - b) ** 2 || 1,
          t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l));
        return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t);
      };
    const open = (x, z) => {
      const key = Math.round(x / 6) * 8192 + Math.round(z / 6);
      let v = seen.get(key);
      if (v === undefined) {
        v =
          !hulls.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 20) &&
          !stages.some(q => near(x, z, q) < 24 + room / 2);
        if (v && H.isles.L.some(i => Math.hypot(i.x - x, i.z - z) < i.r * 1.7 + room))
          for (let k = 0; k < 8 && v; k++) v = H.isles.h(x + Math.sin(k * 0.785) * room, z + Math.cos(k * 0.785) * room) < H.isles.SEA - deep; // prettier-ignore
        seen.set(key, v);
      }
      return v;
    };
    const clear = (a, b) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9);
      for (let k = 1; k < n; k++)
        if (!open(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)) return false;
      return true;
    };
    // a place on her way that has come too near to a landing stage or a ship that lies there (corners are cut when they are rounded): away from it, straight. least: how near she may come
    const off = (p, least) => {
      let [x, z] = p;
      for (const [a, b, c, d] of stages) {
        if (Math.abs(a - x) > 400 || Math.abs(b - z) > 400) continue;
        const l = (c - a) ** 2 + (d - b) ** 2 || 1,
          t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)),
          u = x - a - (c - a) * t,
          v = z - b - (d - b) * t,
          q = Math.hypot(u, v);
        if (q < least && q > 0.01) ((x += (u / q) * (least - q)), (z += (v / q) * (least - q)));
      }
      for (const [a, b, r] of hulls) {
        const q = Math.hypot(x - a, z - b);
        if (q < r + 12 && q > 0.01) ((x += ((x - a) / q) * (r + 12 - q)), (z += ((z - b) / q) * (r + 12 - q)));
      }
      // (and off the sand)
      let u = 0,
        v = 0;
      for (let k = 0; k < 8; k++)
        if (H.isles.h(x + Math.sin(k * 0.785) * 13, z + Math.cos(k * 0.785) * 13) > H.isles.SEA - deep) ((u -= Math.sin(k * 0.785)), (v -= Math.cos(k * 0.785))); // prettier-ignore
      const l = Math.hypot(u, v);
      return l > 0.01 ? [x + (u / l) * 4, z + (v / l) * 4] : [x, z];
    };
    // water all the way, straight from the one to the other
    const wet = (a, b) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
      for (let k = 0; k <= n; k++)
        if (H.isles.h(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n) > H.isles.SEA - deep)
          return false;
      return true;
    };
    return { open, clear, off, wet };
  };
  const route = (a, b, { open, clear }) => {
    if (clear(a, b)) return [a, b];
    const at = (i, j) => [a[0] + i * CELL, a[1] + j * CELL],
      far = (i, j) => Math.hypot(b[0] - a[0] - i * CELL, b[1] - a[1] - j * CELL),
      G = new Map([["0,0", { i: 0, j: 0, g: 0, f: far(0, 0), up: null }]]),
      heap = [G.get("0,0")];
    const push = q => {
        let k = heap.push(q) - 1;
        while (k && heap[(k - 1) >> 1].f > q.f) ((heap[k] = heap[(k - 1) >> 1]), (k = (k - 1) >> 1));
        heap[k] = q;
      },
      pop = () => {
        const top = heap[0],
          q = heap.pop();
        if (heap.length) {
          let k = 0;
          for (;;) {
            let c = 2 * k + 1;
            if (c >= heap.length) break;
            if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
            if (heap[c].f >= q.f) break;
            heap[k] = heap[c];
            k = c;
          }
          heap[k] = q;
        }
        return top;
      };
    let end = null;
    for (let n = 0; heap.length && n < 14000; n++) {
      const q = pop();
      if (q.done) continue;
      q.done = 1;
      if (far(q.i, q.j) < CELL * 1.5) {
        end = q;
        break;
      }
      for (let u = -1; u < 2; u++)
        for (let v = -1; v < 2; v++) {
          if (!u && !v) continue;
          const i = q.i + u,
            j = q.j + v,
            g = q.g + CELL * Math.hypot(u, v),
            key = i + "," + j,
            o = G.get(key);
          if ((o && o.g <= g) || !open(...at(i, j))) continue;
          const w = { i, j, g, f: g + far(i, j), up: q };
          if (o) o.done = 1;
          G.set(key, w);
          push(w);
        }
    }
    if (!end) return null;
    const W = [b];
    for (let q = end; q; q = q.up) W.unshift(at(q.i, q.j));
    // (drawn tight: from each to the furthest that can be seen from there)
    const out = [W[0]];
    for (let k = 0; k < W.length - 1;) {
      let n = W.length - 1;
      while (n > k + 1 && !clear(W[k], W[n])) n--;
      out.push(W[(k = n)]);
    }
    return out;
  };
  const mixp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // the whole of it: {P (places, STEP apart), V (how fast at each), back (from which on she goes astern)}
  const STEP = 5;
  const way = (from, to) => {
    let S = null;
    const [x0, z0] = berth(from),
      [x1, z1] = berth(to),
      off = (i, x, z, u, v) => [x + i.dx * u + i.dz * v, z + i.dz * u - i.dx * v];
    // out of the one and into the other: straight off, to whichever side is open; there past her berth, and astern into it
    const sides = (i, x, z) => {
      const L = [];
      for (const [u, v] of [
        [74, 60],
        [74, -60],
        [110, 0],
        [110, 70],
        [110, -70],
        [150, 40],
        [150, -40],
      ]) {
        // prettier-ignore
        const p = off(i, x, z, u, v);
        if (S.open(...p) && S.wet(off(i, x, z, 44, 0), p)) L.push(p);
      }
      return L.length ? L : [off(i, x, z, 110, 0)];
    };
    const reach = L => L.slice(1).reduce((n, p, k) => n + Math.hypot(p[0] - L[k][0], p[1] - L[k][1]), 0),
      by = (x, z) => (p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z);
    let best = null,
      A0,
      B;
    // (with all the room she would like; in a narrow bay she makes do with less, and over a bar that closes a lagoon, as on Palm Cay, she skims)
    for (const [room, deep] of ROOMS) {
      S = chart(room, deep);
      A0 = sides(from, x0, z0).sort(by(x1, z1))[0];
      B = sides(to, x1, z1).sort(by(x0, z0));
      for (const b of B.slice(0, 3)) {
        const L = route(A0, b, S);
        if (L && (!best || reach(L) < reach(best))) best = L;
      }
      if (best) break;
    }
    const turn = off(to, x1, z1, 46, 0),
      K = [[x0, z0], off(from, x0, z0, 44, 0), ...(best || [A0, B[0]]), turn];
    // corners rounded: as wide as there is room for
    const F = [K[0]];
    for (let k = 1; k < K.length - 1; k++) {
      const [a, b, c] = [K[k - 1], K[k], K[k + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        m = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (l < 1 || m < 1) continue;
      const d = Math.min(95, l * 0.49, m * 0.49),
        p = mixp(b, a, d / l),
        q = mixp(b, c, d / m);
      for (let j = 0; j <= 10; j++) F.push(mixp(mixp(p, b, j / 10), mixp(b, q, j / 10), j / 10));
    }
    F.push(turn);
    // places at even steps
    const even = L => {
      const out = [L[0]];
      let left = STEP;
      for (let k = 1; k < L.length; k++) {
        const l = Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]);
        let t = left;
        for (; t <= l; t += STEP) out.push(mixp(L[k - 1], L[k], t / l));
        left = t - l;
      }
      return out;
    };
    let P = even(F);
    // (and what is left of the corners is worn off)
    for (let n = 0; n < 6; n++)
      P = P.map((p, k) => (k < 2 || k > P.length - 3 ? p : mixp(p, mixp(P[k - 2], P[k + 2], 0.5), 0.5)));
    // clear of every stage, her own at both ends as well: there no nearer than she lies, and further off the further she has come
    for (let n = 0; n < 9; n++) {
      P = P.map((p, k) => (k < 2 || k > P.length - 3 ? p : S.off(p, Math.min(34, SIDE - 0.5 + Math.max(0, Math.min(k, P.length - 1 - k) - 6) * 1.2)))); // prettier-ignore
      P = P.map((p, k) => (k < 2 || k > P.length - 3 ? p : mixp(p, mixp(P[k - 1], P[k + 1], 0.5), 0.5)));
    }
    const back = P.length;
    P = [...P, ...even([P[P.length - 1], [x1, z1]]).slice(1), [x1, z1]];
    const V = P.map((p, k) => {
      if (k >= back) return 24;
      const a = P[Math.max(0, k - 5)],
        b = P[Math.min(back - 1, k + 5)],
        u = Math.atan2(p[0] - a[0], p[1] - a[1]),
        w = Math.atan2(b[0] - p[0], b[1] - p[1]),
        bend = Math.abs(A.turn(w - u)) / (STEP * 5);
      return k < 1 || k > back - 2 ? FAST : Math.min(FAST, Math.sqrt(150 / Math.max(bend, 1e-4)));
    });
    // (she takes her time to stop, and to get going)
    V[back - 1] = Math.min(V[back - 1], 16);
    V[V.length - 1] = 5;
    for (let k = V.length - 2; k >= 0; k--) V[k] = Math.min(V[k], Math.sqrt(V[k + 1] ** 2 + 2 * 62 * STEP));
    return { P, V, back };
  };
  const go = id => {
    const to = H.isles.L.find(i => i.id === id),
      m = A.st.me;
    if (!to || !at || to === at || X) return;
    // (out of the water, over her side)
    if (SWIM.on) SWIM.out();
    const { P, V, back } = way(at, to),
      D = [0];
    for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const [x, z, yaw] = berth(at);
    X = { from: at, to, P, V, back, D, len: D[D.length - 1], s: 0, v: 0, t: -1.3, x, z, yaw, tr: 0 };
    cam = null;
    m.act = "bench";
    m.actK = 1;
    SAVE.count("ferry");
    H.log("Over to " + to.name + " with Captain Bill.");
    H.say(bill, H.fresh(["Hold on to something. Not that.", "All aboard the Briny Dash! That's you. That's all.", "She'll do forty knots. Thirty of them on purpose.", "Peep! Lines! …He's a chick, he can't do lines."])); // prettier-ignore
    SOUND.fire();
  };
  const land = () => {
    const i = X.to,
      from = X.from,
      m = A.st.me;
    X = null;
    at = i;
    m.deck = null;
    m.act = "";
    m.actK = 0;
    m.ways = undefined;
    const p = stand(i, 26, 0);
    [m.x, m.z] = p;
    m.up = 0;
    m.yaw = m.want = Math.atan2(-i.dx, -i.dz);
    A.settleIn(m);
    A.st.yaw = Math.atan2(i.dx, i.dz) + 0.25;
    H.arrive(i, from);
    bill.deck = peep.deck = null;
    ashore();
    H.say(bill, H.fresh([i.name + "! Mind the step. There's no step. Mind it anyway.", "There you are. Dry, mostly.", "Shout when you want back. I'll be here, I'm always here."])); // prettier-ignore
    LOCALS.closer("bill", bill, 1);
    H.keep();
  };
  const ashore = () => {
    [bill.x, bill.z] = stand(at);
    [peep.x, peep.z] = stand(at, -5, 4);
    for (const b of [bill, peep]) {
      b.deck = null;
      b.act = "";
      b.actK = 0;
      b.y = A.high(b.x, b.z);
      b.yaw = b.want = Math.atan2(-at.dx, -at.dz);
      b.live = {};
    }
  };
  const drive = dt => {
    if (!X) return false;
    const m = A.st.me;
    X.t += dt;
    if (X.t > 0) {
      const left = X.len - X.s,
        want = Math.max(5, X.V[X.i || 0]) * (X.quick ? 1.5 : 1);
      X.v += (want - X.v) * (1 - Math.exp(-dt * (want > X.v ? 1 : 6)));
      X.s = Math.min(X.len, X.s + X.v * dt);
      let i = X.i || 0;
      while (i < X.D.length - 2 && X.D[i + 1] < X.s) i++;
      X.i = i;
      const k = (X.s - X.D[i]) / (X.D[i + 1] - X.D[i] || 1),
        [x, z] = [0, 1].map(q => X.P[i][q] + (X.P[i + 1][q] - X.P[i][q]) * k),
        // (she looks a little ahead of herself, the further the faster; before the last bit she brings her bow about, and goes astern to where she lies)
        j = Math.min(X.back - 1, i + 2 + Math.round(X.v / 45)),
        out = Math.atan2(X.to.dx, X.to.dz),
        about = i > X.back - 6,
        w = A.turn((about ? out : Math.atan2(X.P[j][0] - x, X.P[j][1] - z)) - X.yaw);
      X.x = x;
      X.z = z;
      const turn = Math.max(-2.1, Math.min(2.1, w * (about ? 2.6 : 4.2)));
      X.tr += (turn - X.tr) * (1 - Math.exp(-dt * 6));
      X.yaw += X.tr * dt;
      const f = [Math.sin(X.yaw), Math.cos(X.yaw)],
        n = X.v / FAST;
      WAKE.hull(X, 28 * SIZE, 8.4 * SIZE, X.tr);
      if ((X.beat = (X.beat || 0) - dt) < 0) {
        X.beat = 0.34 - 0.16 * n;
        SOUND.thump(0.25 + 0.35 * n);
      }
      if (left < 1.2) {
        land();
        return true;
      }
    }
    const M = hull();
    m.act = "bench";
    m.actK = 1;
    m.stop = false;
    A.go(m, 0, 0, false, dt);
    A.go(bill, 0, 0, false, dt);
    A.go(peep, 0, 0, false, dt);
    bill.act = "bench";
    bill.actK = 1;
    bill.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, arms: [[-1.12, 0, -0.1 + X.tr * 0.12], [-0.4, 0, -0.1], [-1.12, 0, -0.1 - X.tr * 0.12], [-0.4, 0, -0.1]] }; // prettier-ignore
    put(m, MINE, M);
    put(bill, HIS, M);
    put(peep, HERS, M);
    m.yaw = m.want = bill.yaw = bill.want = peep.yaw = X.yaw;
    return true;
  };
  const eye = () => {
    if (!X) return null;
    const f = [Math.sin(X.yaw), Math.cos(X.yaw)],
      y = H.isles.SEA,
      n = X.v / FAST,
      left = X.len - X.s,
      tall = innerWidth < innerHeight,
      // three views, each going over into the next: alongside while they get in, behind while they go, high up for the landing
      side = X.t < 0.9 ? 1 : 0,
      end = left < 170 ? 1 : 0,
      dt = Math.min(0.1, Math.max(0, T - (cam ? cam.t : T))),
      k = cam ? 1 - Math.exp(-dt * 2.2) : 1,
      // (eased in how far round, how far off and how high: eased as a place it would cut across her in every turn)
      want = {
        a: side ? -1.05 : end ? 0.62 : 0.22 * Math.sin(T * 0.23),
        r: (side ? 66 : end ? 100 : 78 + n * 14) * (tall ? 1.2 : 1),
        h: (side ? 23 : end ? 44 : 29 + n * 4) * (tall ? 1.15 : 1),
        f: side ? 2 : 14 + n * 14,
      };
    cam = cam || Object.assign({ yaw: X.yaw }, want);
    for (const q in want) cam[q] += (want[q] - cam[q]) * k;
    cam.yaw += A.turn(X.yaw - cam.yaw) * (1 - Math.exp(-dt * 3.2));
    cam.t = T;
    const a = cam.yaw + Math.PI + cam.a,
      e = [X.x + Math.sin(a) * cam.r, y + cam.h, X.z + Math.cos(a) * cam.r];
    return { eye: e, to: [X.x + f[0] * cam.f, y + 8, X.z + f[1] * cam.f], fov: 0.7 + 0.2 * n, focus: len(sub(e, [X.x, y + 8, X.z])) }; // prettier-ignore
  };
  const SAYS = [
    "Retired three times. The sea keeps asking.",
    "That's Peep. He's first mate. He outranks me before breakfast.",
    "I had a friend with a boat and a gull. Or a gull with a boat. Long time ago, in the south.",
    "The Briny Dash. Named her after an old sailor who'd never say no to a trip.",
    "You can sail yourself, of course. It's lovely. It's slow. It's lovely.",
    "What's in the bill? None of your business. A sandwich.",
    "There's water out there I don't cross at night. No reason. Lovely stars, though.",
    "My gran used to say the sea breathes in fours. My gran said a lot of things.",
    "They come back pale and tell me there's something big in the deep. It's the whale. It's always the whale.",
    "Lovely thing, that whale. Goes round at her own pace. Wouldn't hurt a shrimp.",
  ];
  // (second: something else comes first here, such as one's own boat, and he has the third button)
  const offer = (o, second) => {
    if (X) {
      if (X.t > 1 && X.len - X.s > 260 && !X.quick) o.act = ["Faster!", () => ((X.quick = 1), SOUND.whoosh(), H.say(bill, "Faster, they say! FASTER!"))]; // prettier-ignore
      return;
    }
    const m = A.st.me;
    if (!bill || !at) return;
    if (Math.hypot(m.x - bill.x, m.z - bill.z) > 34) return;
    o[second ? "deck" : "act"] = Object.assign(["Speedboat", () => H.show("ferry")], { on: bill });
    o.also = Object.assign(["Talk to Captain Bill", () => H.chat(bill, () => H.fresh(SAYS))], { on: bill });
  };
  const page = p => {
    const el = H.el;
    p.append(el("p", "dim", "Captain Bill takes you over in the Briny Dash. Where to?"));
    if (!at) return;
    p.append(
      el(
        "div",
        "grid ports",
        ...H.isles.L.filter(i => i !== at && (!i.old || LOST.told(i.id))).map(i => {
          const b = el("button", "it port"),
            d = Math.hypot(i.x - at.x, i.z - at.z),
            L = LOCALS.on(i.id).filter(LOCALS.met),
            c = "#" + (i.land || 0x8cc860).toString(16).padStart(6, "0"),
            s = "#" + (i.sand || 0xf0dca4).toString(16).padStart(6, "0"),
            pic = el("i", "isle");
          pic.style.setProperty("--land", c);
          pic.style.setProperty("--sand", s);
          pic.style.setProperty("--big", Math.min(74, Math.round(i.r * 0.48)) + "%");
          b.type = "button";
          b.append(pic, el("b", "", i.old ? LOST.called(i) : i.name), el("span", "", L.length ? L.map(LOCALS.called).join(" and ") : "about " + Math.max(5, Math.round(3.5 + d / 190)) + " seconds")); // prettier-ignore
          b.onclick = () => {
            H.shut();
            go(i.id);
          };
          return b;
        }),
      ),
    );
  };
  const tick = dt => {
    T += dt;
    if (AWAY.on) return;
    if (!bill) {
      bill = A.being("bill", 0, 0, 17.5);
      peep = A.being("peep", 0, 0, 5.5);
    }
    const m = A.st.me;
    if (!X) {
      // (he is always at the island one is at. Nobody sees him go)
      const i = H.isles.L.slice().sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - a.r - Math.hypot(b.x - m.x, b.z - m.z) + b.r)[0]; // prettier-ignore
      if (i && i !== at && (!at || Math.hypot(at.x - m.x, at.z - m.z) > at.r + 150)) {
        at = i;
        ashore();
      }
      if (!at) return;
      // (he waits on board, out of everybody's way, and Peep on the stage)
      bill.act = "";
      bill.actK = 0;
      bill.ways = undefined;
      A.go(bill, 0, 0, false, dt);
      {
        // (he turns to whoever is near)
        const out = Math.atan2(at.dx, at.dz),
          to = Math.hypot(m.x - bill.x, m.z - bill.z) < 46 ? A.turn(Math.atan2(m.x - bill.x, m.z - bill.z) - out) : 0;
        bill.seat = (bill.seat || 0) + A.turn(to - (bill.seat || 0)) * Math.min(1, dt * 4);
        put(bill, STANDS, hull(), bill.seat);
        bill.from = [at.dx, at.dz];
        bill.yaw = bill.want = out + bill.seat;
      }
      for (const b of [peep]) {
        b.ways = undefined;
        A.settle(b, dt);
        A.go(b, 0, 0, false, dt);
        const l = Math.hypot(m.x - b.x, m.z - b.z);
        b.want =
          l < 34 ? Math.atan2(m.x - b.x, m.z - b.z) : Math.atan2(-at.dx, -at.dz) + Math.sin(T * 0.3 + b.size) * 0.6;
        b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 4);
        if (b.act && b.actK >= 1 && Math.random() < dt * 0.6) b.stop = true;
      }
      const l = Math.hypot(m.x - bill.x, m.z - bill.z);
      if (l < 38 && !bill.hi && !H.g.aboard) {
        bill.hi = 1;
        A.strike(bill, "wave");
        H.say(bill, SAVE.had("ferry") ? H.fresh(["Where to?", "Back again! Peep, wake up.", "Lovely day for going somewhere quickly."]) : "Ahoy! Captain Bill. Any island you like, there before your hat lands. No charge, I'd only spend it on fish."); // prettier-ignore
      } else if (l > 70) bill.hi = 0;
    }
  };
  const scene = (s, out) => {
    if (AWAY.on || SWIM.under || !at || !bill) return;
    const p = X ? [X.x, X.z] : berth(at);
    const far = A.afar(620);
    if (!X && Math.hypot(s.cam.eye[0] - p[0], s.cam.eye[2] - p[1]) > far) return;
    const t = H.thing("launch", "launch", hull());
    t.whole = 1;
    if (X) t.pose = Object.assign({}, t.pose, { t: T * 60, ph: T * 30 });
    s.mons.push(...[t, A.bodyOf(bill), A.bodyOf(peep)].map(q => (X ? q : Object.assign(q, { far }))));
    if (H.dark()) {
      const M = hull();
      out.lamp(A.b3.at(M, [0, 10.6, 21.8]), 40, [1.5, 1.2, 0.6], 1);
    }
  };
  // a friend who is on the way in her: [x, z, which way, how fast]
  const seen = q =>
    Array.isArray(q) && q.length === 4 && q.every(v => Number.isFinite(v) && Math.abs(v) < 1e4) ? q : null;
  const theirs = (s, p) => {
    const q = p.ferry,
      b = p.b,
      o = (p.launch = p.launch || { x: q[0], z: q[1], yaw: q[2] });
    // (she is where they sit, whatever was heard last)
    o.yaw = b.yaw;
    o.x = b.x + Math.cos(b.yaw) * 3.7;
    o.z = b.z - Math.sin(b.yaw) * 3.7;
    const k = Math.min(1, Math.abs(q[3]) / FAST),
      M = A.b3.trs([o.x, H.isles.SEA - DRAUGHT + k * 2.6, o.z], b.yaw, [SIZE, SIZE, SIZE], -k * 0.1, 0); // prettier-ignore
    WAKE.hull(o, 28 * SIZE, 8.4 * SIZE);
    s.mons.push(H.thing("launch" + p.id, "launch", M));
    if (!p.crew) p.crew = [A.being("bill", b.x, b.z, 17.5), A.being("peep", b.x, b.z, 5.5)];
    p.crew.forEach((c, i) => {
      c.live = c.live || {};
      c.act = "bench";
      c.actK = 1;
      put(c, i ? HERS : HIS, M);
      c.yaw = c.want = b.yaw;
      s.mons.push(A.bodyOf(c));
    });
  };
  // for whoever swims up to her: the word on the button, or nothing
  const wet = () => {
    if (X || !bill || !at) return null;
    const [x, z] = berth(at),
      m = A.st.me;
    return Math.hypot(m.x - x, m.z - z) < 34 ? Object.assign(["Climb into the speedboat", () => H.show("ferry")], { on: bill }) : null; // prettier-ignore
  };
  return {
    wet,
    seen,
    theirs,
    place: () => (X ? [X.x, X.z, X.yaw, X.v].map(v => Math.round(v * 100) / 100) : 0),
    start: h => {
      H = h;
      A = h.api;
      X = at = bill = peep = cam = null;
    },
    tick,
    drive,
    eye,
    scene,
    offer,
    page,
    go,
    way,
    // (the boat one sits in)
    get hull() {
      return X;
    },
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
    get at() {
      return at;
    },
    // (where she lies: nobody else ties up there)
    berth: () => (at && !X ? berth(at) : null),
  };
})();
