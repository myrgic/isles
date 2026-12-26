// Captain Bill, his chick Peep, and the Briny Dash: at the landing stage of whichever island one is on, and to any other in a few seconds. One says where, sits down beside him, and he goes: out, round whatever lies between, and in again.
"use strict";
const FERRY = (() => {
  const SIZE = 1.12, // (the boat, of what she is built: about six metres)
    DRAUGHT = 2.4,
    TAU = Math.PI * 2,
    FAST = 185,
    // aboard, in the boat's own measure: across, along, up
    MINE = [-3.4, -0.2, 2.7],
    HIS = [2.6, -0.2, 2.7],
    STANDS = [0, 3.4, -8], // (while he waits: on the boards between the seats)
    HERS = [0, 16.5, 9.4];
  let H = null,
    A = null,
    T = 0,
    bill = null,
    peep = null,
    at = null, // the island they lie at
    X = null, // the ride: {to, P (places along it), d (how far each is), len, s, v, t}
    foam = [],
    cam = null;
  const { sub, len } = b3,
    rnd = (a, b) => a + Math.random() * (b - a);
  // where she lies at an island, and where he stands: beside the stage, as far out as she floats from end to end
  const lies = new Map(),
    berth = i => {
      const key = [i.x, i.z, i.end].join();
      if (!lies.has(key)) {
        let u = i.r * 0.8;
        while (
          u < i.end + 40 &&
          H.isles.h(i.x + i.dx * u + i.dz * 15.5, i.z + i.dz * u - i.dx * 15.5) > H.isles.SEA - 3
        )
          u++;
        lies.set(key, Math.max(i.end - 20, u + 30));
      }
      const u = lies.get(key);
      return [i.x + i.dx * u + i.dz * 15.5, i.z + i.dz * u - i.dx * 15.5, Math.atan2(i.dx, i.dz)];
    },
    stand = (i, back = 0, side = 2.6) => {
      const u = i.end - 12 - back;
      return [i.x + i.dx * u + i.dz * side, i.z + i.dz * u - i.dx * side];
    };
  const hull = () => {
    const b = X || { x: 0, z: 0, yaw: 0, v: 0, tr: 0 },
      [x, z, yaw] = X ? [b.x, b.z, b.yaw] : berth(at),
      k = X ? X.v / FAST : 0;
    return A.b3.trs(
      [x, H.isles.SEA - DRAUGHT + Math.sin(T * 1.7) * 0.25 + k * (2.2 + Math.abs(Math.sin(T * 7.3)) * 1.2), z],
      yaw,
      [SIZE, SIZE, SIZE],
      Math.sin(T * 1.4) * 0.012 - k * (0.1 + 0.035 * Math.sin(T * 7.3)),
      Math.sin(T * 1.1) * 0.02 - (X ? X.tr : 0) * 0.34,
    );
  };
  const put = (b, L, M, turn = 0) => {
    b.deck = A.b3.mm(M, A.b3.trs(L, turn, Array(3).fill(b.k / SIZE)));
    [b.x, b.y, b.z] = [b.deck[12], b.deck[13], b.deck[14]];
    b.up = 0;
  };
  // ---- a way over open water. Where she may go is asked of the sea itself, cell by cell (deep enough, a hull's width and more from any shore, landing stage or ship that lies there); the shortest way through those cells is drawn tight, its corners are rounded, and how fast she goes at each place comes of how sharply it bends there
  const CELL = 22,
    ROOM = 40;
  const chart = (from, to) => {
    const seen = new Map(),
      hulls = H.hulls(),
      stages = H.isles.L.map(i => [i.x + i.dx * i.r, i.z + i.dz * i.r, i.x + i.dx * i.end, i.z + i.dz * i.end]),
      near = (x, z, [a, b, c, d]) => {
        const l = (c - a) ** 2 + (d - b) ** 2 || 1,
          t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l));
        return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t);
      };
    const open = (x, z) => {
      const key = Math.round(x / 6) * 8192 + Math.round(z / 6);
      let v = seen.get(key);
      if (v === undefined) {
        v = !hulls.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 20) && !stages.some(q => near(x, z, q) < 34);
        if (v && H.isles.L.some(i => Math.hypot(i.x - x, i.z - z) < i.r * 1.5 + ROOM))
          for (let k = 0; k < 8 && v; k++) v = H.isles.h(x + Math.sin(k * 0.785) * ROOM, z + Math.cos(k * 0.785) * ROOM) < H.isles.SEA - 3; // prettier-ignore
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
    return { open, clear };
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
    const S = chart(from, to),
      [x0, z0] = berth(from),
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
        if (S.open(...p)) L.push(p);
      }
      return L.length ? L : [off(i, x, z, 110, 0)];
    };
    const reach = L => L.slice(1).reduce((n, p, k) => n + Math.hypot(p[0] - L[k][0], p[1] - L[k][1]), 0),
      A0 = sides(from, x0, z0).sort((p, q) => Math.hypot(p[0] - x1, p[1] - z1) - Math.hypot(q[0] - x1, q[1] - z1))[0],
      B = sides(to, x1, z1);
    let best = null;
    for (const b of B.sort((p, q) => Math.hypot(p[0] - x0, p[1] - z0) - Math.hypot(q[0] - x0, q[1] - z0)).slice(0, 3)) {
      const L = route(A0, b, S);
      if (L && (!best || reach(L) < reach(best))) best = L;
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
    const { P, V, back } = way(at, to),
      D = [0];
    for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const [x, z, yaw] = berth(at);
    X = { from: at, to, P, V, back, D, len: D[D.length - 1], s: 0, v: 0, t: -1.3, x, z, yaw, tr: 0 };
    cam = null;
    m.act = "bench";
    m.actK = 1;
    H.S.firsts.ferry = (H.S.firsts.ferry || 0) + 1;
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
    [peep.x, peep.z] = stand(at, -7, -2.6);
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
      // the wake: foam from the stern, spray from the bow
      for (let q = 0; q < 1 + n * 3; q++) {
        const u = rnd(-7, 7);
        foam.push({ p: [x - f[0] * 27 + f[1] * u, H.isles.SEA + 0.3, z - f[1] * 27 - f[0] * u], v: [f[1] * u * 0.9, 0, -f[0] * u * 0.9], t: 0, l: rnd(1.6, 3), r: rnd(1.4, 3), lie: 1 }); // prettier-ignore
        if (n > 0.3) {
          const g = q % 2 ? 1 : -1;
          foam.push({ p: [x + f[0] * 12 + f[1] * g * 8, H.isles.SEA + 1.4, z + f[1] * 12 - f[0] * g * 8], v: [f[1] * g * rnd(12, 26) + f[0] * X.v * 0.5, rnd(8, 20), -f[0] * g * rnd(12, 26) + f[1] * X.v * 0.5], t: 0, l: rnd(0.4, 0.8), r: rnd(0.5, 1.1) }); // prettier-ignore
        }
      }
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
        ...H.isles.L.filter(i => i !== at).map(i => {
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
          b.append(pic, el("b", "", i.name), el("span", "", L.length ? L.map(LOCALS.called).join(" and ") : "about " + Math.max(5, Math.round(3.5 + d / 190)) + " seconds")); // prettier-ignore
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
    for (const q of foam) {
      q.t += dt;
      if (!q.lie) q.v[1] -= 42 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    foam = foam.filter(q => q.t < q.l && q.p[1] > H.isles.SEA - 0.2);
    if (foam.length > 420) foam.splice(0, foam.length - 420);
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
        H.say(bill, H.S.firsts.ferry ? H.fresh(["Where to?", "Back again! Peep, wake up.", "Lovely day for going somewhere quickly."]) : "Ahoy! Captain Bill. Any island you like, there before your hat lands. No charge, I'd only spend it on fish."); // prettier-ignore
      } else if (l > 70) bill.hi = 0;
    }
  };
  const scene = (s, out) => {
    for (const q of foam) {
      const k = q.t / q.l;
      if (q.lie) out.dot(q.p, q.r * (1 + k * 1.8), [0.93, 0.98, 1], 0.7 * (1 - k), { s: 0, lie: 1 });
      else out.dot(q.p, q.r, [0.9, 0.97, 1], 0.9 * (1 - k), { s: 0 });
    }
    if (AWAY.on || SWIM.under || !at || !bill) return;
    const p = X ? [X.x, X.z] : berth(at);
    if (!X && Math.hypot(s.cam.eye[0] - p[0], s.cam.eye[2] - p[1]) > 270) return;
    const t = H.thing("launch", "launch", hull());
    t.whole = 1;
    if (X) t.pose = Object.assign({}, t.pose, { t: T * 60, ph: T * 30 });
    s.mons.push(t);
    s.mons.push(A.bodyOf(bill), A.bodyOf(peep));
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
    const k = Math.min(1, Math.abs(q[3]) / FAST),
      M = A.b3.trs([b.x + Math.cos(b.yaw) * 3.7, H.isles.SEA - DRAUGHT + k * 2.6, b.z - Math.sin(b.yaw) * 3.7], b.yaw, [SIZE, SIZE, SIZE], -k * 0.1, 0); // prettier-ignore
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
  return {
    seen,
    theirs,
    place: () => (X ? [X.x, X.z, X.yaw, X.v].map(v => Math.round(v * 100) / 100) : 0),
    start: h => {
      H = h;
      A = h.api;
      X = at = bill = peep = cam = null;
      foam = [];
    },
    tick,
    drive,
    eye,
    scene,
    offer,
    page,
    go,
    way,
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
