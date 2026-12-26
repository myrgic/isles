// Rings in the sky, for whoever rides the dragon: once round all six islands, against the clock. She keeps to their height by herself, so all there is to do is steer; each ring gives her a push. isles.js calls start, go, stop, tick, scene, lay, offer. Kept in S.sky: {best, n}. Author: wingnut.
"use strict";
const RINGS = (() => {
  const { add, sub, mul, mix, len, norm } = b3,
    BIG = 13,
    CLIMB = 17, // how quickly she goes to a ring's height
    // over what they go, and how high; the way between is rounded
    // [what it is called, the rings]. The first is the one there always was
    WIDER = 1.62, // (they were laid out when the isles were so much narrower)
    WAYS = [
      [
        "Once round",
        [
          ["ember", 74, 30, 40],
          ["ember", 58, -60, 60],
          ["loose", 46, 70, -40],
          ["loose", 40, -20, 30],
          ["lantern", 62, 120, 40],
          ["lantern", 34, 20, 0],
          ["lantern", 60, -60, -60],
          ["palm", 40, 30, 70],
          ["palm", 30, -10, 0],
          ["palm", 56, 60, -70],
          ["hearth", 70, 0, -20],
          ["pine", 48, -90, 50],
          ["pine", 62, 0, -10],
          ["pine", 50, 80, 60],
          ["ember", 66, -20, -80],
          ["ember", 80, 0, 0],
        ],
      ],
      [
        "The cold run",
        [
          ["hearth", 60, -40, 60],
          ["lantern", 50, 0, -70],
          ["lantern", 34, -40, 0],
          ["frost", 40, 60, 90],
          ["frost", 26, 40, 20],
          ["frost", 44, -30, -20],
          ["frost", 60, -20, -90],
          ["palm", 40, -60, -20],
          ["palm", 24, 0, 0],
          ["marsh", 36, -90, 30],
          ["marsh", 22, -20, 10],
          ["marsh", 40, 40, -30],
          ["pine", 60, -60, 70],
          ["hearth", 60, 20, -30],
        ],
      ],
      [
        "Low and quick",
        [
          ["ember", 30, -80, 40],
          ["hearth", 24, 110, 30],
          ["hearth", 30, 40, 60],
          ["loose", 24, -70, -110],
          ["loose", 28, -60, 0],
          ["lantern", 22, 120, 40],
          ["lantern", 26, 40, 60],
          ["lantern", 24, 20, -90],
          ["hearth", 24, -110, 20],
          ["palm", 26, 80, 60],
          ["hearth", 26, -40, -120],
          ["hearth", 34, 40, -70],
        ],
      ],
      [
        "Up the chimney",
        [
          ["pine", 40, 0, 110],
          ["pine", 66, 40, 30],
          ["pine", 92, -10, -30],
          ["pine", 104, -90, 0],
          ["marsh", 80, 60, 20],
          ["marsh", 50, 0, 40],
          ["hearth", 90, 0, -100],
          ["ember", 100, -120, -40],
          ["ember", 70, -40, 0],
          ["ember", 46, 0, 0],
          ["ember", 70, 40, 50],
          ["ember", 104, 60, -40],
        ],
      ],
    ];
  let H = null,
    A = null,
    T = 0,
    X = null,
    W3 = null,
    bits = [],
    high = null, // she, while she may fly higher than she does otherwise
    which = 0;
  // (never lower than she can go there: she keeps over the tree tops, and those grow, and somebody may have put something up)
  const lay = () => {
    const b = H.dragon(),
      least = (x, z) => {
        let y = -9;
        for (let k = 0; k < 9; k++)
          y = Math.max(y, A.over(x + (k ? Math.cos(k * 0.785) * 9 : 0), z + (k ? Math.sin(k * 0.785) * 9 : 0)));
        return b ? y + 2 + mid(b) : y;
      };
    return WAYS[which][1]
      .map(([id, y, x, z]) => {
        const i = H.isles.L.find(i => i.id === id),
          X = i.x + x * WIDER,
          Z = i.z + z * WIDER;
        return { p: [X, Math.max(least(X, Z), y + (id === "pine" || id === "ember" ? 12 : 0)), Z] };
      })
      .map((r, k, L) => ({ p: r.p, d: norm(sub(L[Math.min(L.length - 1, k + 1)].p, L[Math.max(0, k - 1)].p)) }));
  };
  const burst = (p, c, n, v) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        u = Math.random() * 2 - 1,
        r = Math.sqrt(1 - u * u);
      bits.push({
        p: p.slice(),
        v: [Math.cos(a) * r * v, u * v, Math.sin(a) * r * v],
        c,
        t: 0,
        l: 0.6 + Math.random() * 0.8,
      });
    }
  };
  // how far over her feet her middle is: that is what goes through a ring
  const mid = b => b.size * 0.45;
  // Some rings hang higher than she flies otherwise. While one is next, her roof is lifted to it; and afterwards it sinks, and she with it, as gently as she climbs
  const roof = (b, y, d) => {
    if (b) high = b;
    if (!high) return;
    const to = Math.max(A.ROOF, y);
    high.roof = Math.max(to, (high.roof || A.ROOF) - CLIMB * d);
    if (high.roof > A.ROOF) return;
    delete high.roof;
    high = null;
  };
  const stop = () => {
    X = null;
    W3.show(false);
  };
  const HUE = i =>
    [
      [1, 0.82, 0.35],
      [1, 0.55, 0.45],
      [0.5, 0.9, 1],
      [0.75, 0.6, 1],
      [0.6, 1, 0.6],
    ][i % 5];
  return {
    start: h => {
      H = h;
      A = h.api;
      W3 = TOUCH("ringtags");
    },
    go: () => {
      X = { i: 0, t: 0, on: false, L: lay(), n: which };
      W3.show(true);
      SOUND.chime();
      H.toast(
        "Through all " + X.L.length + " of them, as quick as she'll go. The clock starts at the first.",
        WAYS[which][0],
      );
    },
    stop,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
    offer: () => (X ? ["Leave the rings", stop] : ["Fly the rings: " + WAYS[which][0].toLowerCase(), RINGS.go]),
    WAYS,
    tick: d => {
      T += d;
      for (const b of bits) {
        b.t += d;
        b.p = add(b.p, mul(b.v, d));
        b.v = mul(b.v, 1 - d);
      }
      bits = bits.filter(b => b.t < b.l);
      const b = X && H.dragon();
      roof(b, b && !X.done ? X.L[X.i].p[1] - mid(b) : 0, d);
      if (!X) return;
      if (!b) return stop();
      if (X.done) {
        if ((X.done -= d) <= 0) stop();
        W3.sweep(A.cv);
        return;
      }
      if (X.on) X.t += d;
      const r = X.L[X.i],
        c = [b.x, b.y + mid(b), b.z],
        to = sub(r.p, c),
        flat = Math.hypot(to[0], to[2]);
      // (she sees the ring as well, and holds its height; not when she is told to land or to dive, or nobody could get off her here)
      if (flat < 170 && !H.sinks())
        b.y = Math.max(A.high(b.x, b.z) + 6, b.y + Math.max(-1, Math.min(1, to[1] / 6)) * CLIMB * d);
      if (len(to) < BIG + 3) {
        X.on = true;
        X.i++;
        b.v += 15;
        SOUND.tone(262 * 2 ** (((X.i * 2 + Math.floor(X.i / 3)) % 25) / 12), "chimes", 0.9);
        burst(r.p, HUE(X.i - 1), 34, 24);
        if (navigator.vibrate) navigator.vibrate(20);
        if (X.i === X.L.length) {
          const S = H.S.sky || (H.S.sky = { best: 0, n: 0 }),
            t = Math.round(X.t * 10) / 10,
            // (each way round has its own best; the first one's stands where it always did)
            B = S.ways && typeof S.ways === "object" ? S.ways : (S.ways = {}),
            old = X.n ? B[X.n] : S.best,
            best = !old || t < old;
          S.n++;
          if (best) X.n ? (B[X.n] = t) : (S.best = t);
          which = (which + 1) % WAYS.length;
          X.done = 5;
          SOUND.prize();
          H.fire();
          for (const [k, q] of [
            [0, 10],
            [1, 16],
            [2, 22],
          ])
            burst(add(r.p, [0, q, 0]), HUE(k * 2), 60, 30);
          H.over(t, best, S.n);
          X.sum = t.toFixed(1) + " s" + (best && old ? ", your best" : old && !best ? " · best " + old.toFixed(1) : "");
        }
      }
      if (X && !X.done)
        W3.tag(
          "ring",
          X.on ? X.i + 1 + " of " + X.L.length + " · " + X.t.toFixed(1) + " s" : "To the first ring",
          add(X.L[X.i].p, [0, BIG + 5, 0]),
          null,
          { lit: X.on },
        );
      W3.sweep(A.cv);
    },
    lay: cam => X && cam && W3.lay(cam, cam.fov, true),
    scene: (s, out) => {
      for (const b of bits)
        out.dot(b.p, 1.5 * (1 - (b.t / b.l) * 0.6), b.c, 1 - b.t / b.l, { s: 2, add: 0.5, r: b.t * 4 });
      if (!X || X.done) {
        if (X && X.sum) {
          const b = H.dragon();
          if (b) W3.tag("sum", X.sum, [b.x, b.y + b.size * 1.3, b.z], null, { cls: "big" });
        }
        return;
      }
      const b = H.dragon();
      for (let i = X.i; i < Math.min(X.L.length, X.i + 4); i++) {
        const r = X.L[i],
          n = i === X.i,
          k = n ? 1 + 0.05 * Math.sin(T * 6) : 0.82,
          c = HUE(i),
          M = b3.trs(
            r.p,
            Math.atan2(r.d[0], r.d[2]),
            [BIG * k, BIG * k * (n ? 1.5 : 1), BIG * k],
            Math.PI / 2 - Math.asin(r.d[1]),
          );
        out.solid(
          "ring",
          M,
          [...mul(c, n ? 1.12 : 0.8), n ? 1 : 0.55],
          [1, 1, 1, 1],
          n ? [1, 0, 1, 0.2] : [2, 0, 1, 0.5],
        );
        // lights that run round it
        if (n || i === X.i + 1)
          for (let j = 0; j < 10; j++) {
            const a = (j / 10) * Math.PI * 2 + T * (n ? 1.6 : 0.5),
              s1 = norm(b3.cross([0, 1, 0], r.d)),
              u = b3.cross(r.d, s1),
              p = add(r.p, add(mul(s1, Math.cos(a) * BIG * k), mul(u, Math.sin(a) * BIG * k)));
            out.dot(p, n ? 1.5 : 0.9, c, 0.6, { s: 0, add: 1 });
          }
      }
      // where the next one is, when it can't be seen
      if (b) {
        const p = X.L[X.i].p,
          f = [b.x, b.y + b.size * 0.8, b.z],
          l = len(sub(p, f));
        for (let j = 0; j < 9; j++) {
          const q = ((j / 9 + T * 0.7) % 1) * Math.min(1, 60 / l);
          out.dot(mix(f, p, q), 0.9, HUE(X.i), 0.75 * (1 - (q * l) / 60), { s: 2 });
        }
      }
    },
  };
})();
