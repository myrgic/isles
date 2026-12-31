// Hide and seek in Pinewood: you count, they run, and then they are behind the trees somewhere. They can't keep quiet for long. isles.js calls start, go, stop, tick, scene, offer. Kept in S.sought: {best, n}. Author: wingnut.
"use strict";
const SEEK = (() => {
  const { add, mul } = b3,
    MANY = 4,
    COUNT = 4.2,
    LONG = 90;
  let H = null,
    A = null,
    T = 0,
    X = null,
    W3 = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // places behind something: on the far side of a tree from where I stand, on dry ground, and not two together
  const places = i => {
    const m = A.st.me,
      L = A.st.land.stands
        .filter(([x, z, r]) => r >= 1 && Math.hypot(x - i.x, z - i.z) < i.r * 0.92 && Math.hypot(x - m.x, z - m.z) > 24)
        .map(q => [q, Math.random()])
        .sort((a, b) => a[1] - b[1]),
      out = [];
    for (const [[x, z, r]] of L) {
      const d = Math.hypot(x - m.x, z - m.z),
        a = Math.atan2(x - m.x, z - m.z) + rnd(-0.5, 0.5),
        p = [x + Math.sin(a) * (r + 3.4), z + Math.cos(a) * (r + 3.4)];
      if (!d || !H.dry(...p) || out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 17)) continue;
      out.push([...p, a + Math.PI]);
      if (out.length === MANY) break;
    }
    return out;
  };
  const stop = () => {
    if (!X) return;
    X = null;
    W3.show(false);
    H.dark(false);
  };
  const go = () => {
    const i = H.isle(),
      P = places(i),
      N = H.names()
        .map(n => [n, Math.random()])
        .sort((a, b) => a[1] - b[1])
        .map(q => q[0]);
    // (somebody has cleared the wood: changes.js)
    if (P.length < 2) return H.toast("There are too few trees left to hide behind.");
    X = { i, t: -COUNT, got: 0, say: 0, all: [], sum: null, end: 0 };
    X.all = P.slice(0, N.length).map((p, k) => {
      const b = A.being(N[k], p[0], p[1]);
      b.y = A.high(p[0], p[1]);
      b.live = {};
      b.act = k % 2 ? "sit" : "";
      b.actK = k % 2 ? 1 : 0;
      b.yaw = b.want = p[2];
      return { b, p, found: 0, next: rnd(5, 12) };
    });
    H.dark(true);
    W3.show(true);
  };
  const end = won => {
    const S = H.S.sought || (H.S.sought = { best: 0, n: 0 }),
      t = Math.round(X.t * 10) / 10,
      best = won && (!S.best || t < S.best);
    S.n++;
    if (best) S.best = t;
    X.end = 6;
    X.sum = won
      ? "All " + X.all.length + " in " + t.toFixed(1) + " s" + (best && S.n > 1 ? ", your best" : "")
      : X.got + " of " + X.all.length + ". Come out, come out!";
    if (won) SOUND.prize();
    else SOUND.sad();
    for (const q of X.all) {
      if (!q.found) q.found = 0.01;
      q.b.act = "cheer";
      q.b.actK = 0;
    }
    H.over(won, t, X.got);
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      W3 = TOUCH("seektags");
    },
    go,
    stop,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
    offer: () =>
      X
        ? X.end
          ? null
          : ["Give up", () => (X.t < 0 ? stop() : end(false))]
        : H.isle().id === "pine"
          ? ["Hide and seek", go]
          : null,
    tick: d => {
      T += d;
      if (!X) return;
      if (H.away()) return stop();
      const m = A.st.me,
        was = X.t,
        head = [m.x, m.y + m.size * 1.35 + 7, m.z];
      X.t += X.end ? 0 : d;
      if (X.t < 0) {
        const n = Math.ceil((-X.t / COUNT) * 4) - 1;
        W3.tag("count", n > 0 ? "" + n : "Ready or not…", head, null, { cls: "big" });
        if (Math.ceil((-was / COUNT) * 4) !== Math.ceil((-X.t / COUNT) * 4)) SOUND.tone(330, "drum", 0.8);
      } else if (was < 0) {
        H.dark(false);
        SOUND.whistle(m.x, m.z);
      } else if (!X.end) {
        for (const q of X.all) {
          if (q.found) continue;
          const l = Math.hypot(q.b.x - m.x, q.b.z - m.z);
          if (l < 8.5) {
            q.found = 0.01;
            X.got++;
            q.b.act = "cheer";
            q.b.actK = 0;
            H.speak(q.b, H.pick(H.words.seek.found));
            SOUND.find(X.got + 1);
            if (X.got === X.all.length) {
              end(true);
              break;
            }
          } else if ((q.next -= d) < 0) {
            // (somebody can't help it)
            q.next = rnd(9, 17) - Math.min(5, X.t / 14);
            H.speak(q.b, H.pick(H.words.seek.hush));
            q.shake = 1;
          }
        }
        if (X && !X.end && X.t > LONG) end(false);
        if (X && !X.end)
          W3.tag("left", "Found " + X.got + " of " + X.all.length + " · " + X.t.toFixed(0) + " s", head, null);
      } else {
        W3.tag("sum", X.sum, head, null, { cls: "big" });
        if ((X.end -= d) <= 0) return stop();
      }
      for (const q of X.all) {
        const b = q.b;
        q.shake = Math.max(0, (q.shake || 0) - d);
        if (q.found) {
          // found: he comes along
          q.found += d;
          b.actK = Math.min(1, b.actK + d * 3);
          if (q.found > 1.6) {
            b.act = "";
            const l = Math.hypot(m.x - b.x, m.z - b.z),
              k = X.all.indexOf(q);
            const v = l > 9 + k * 4 ? Math.min(36, l * 2) : 0;
            b.want = Math.atan2(m.x - b.x, m.z - b.z);
            b.yaw += A.turn(b.want - b.yaw) * Math.min(1, d * 7);
            b.x += Math.sin(b.yaw) * v * d;
            b.z += Math.cos(b.yaw) * v * d;
            b.amp += ((v ? 1 : 0) - b.amp) * Math.min(1, d * 8);
            b.run = v > 24 ? 1 : 0;
            b.ph += v * d * 0.62;
          } else b.yaw += A.turn(Math.atan2(m.x - b.x, m.z - b.z) - b.yaw) * Math.min(1, d * 7);
        }
        b.y = A.high(b.x, b.z);
      }
      W3.sweep(A.cv);
    },
    lay: cam => X && cam && W3.lay(cam, cam.fov, true),
    scene: (s, out) => {
      if (!X) return;
      const names = new Set(X.all.map(q => q.b.name)),
        me = A.st.me.id;
      s.mons = s.mons.filter(q => q.who === me || !names.has(q.name));
      if (X.t < 0) return;
      for (const q of X.all) {
        const m = A.bodyOf(q.b);
        // (nobody shows through a tree who is hiding behind it)
        m.soul = 0;
        s.mons.push(m);
        if (q.shake > 0)
          for (let i = 0; i < 6; i++) {
            const a = i * 1.05 + T * 5,
              u = 1 - q.shake;
            out.dot(
              [
                q.b.x + Math.cos(a) * (2 + u * 3),
                q.b.y + q.b.size * 0.9 + u * 5 + (i % 3),
                q.b.z + Math.sin(a) * (2 + u * 3),
              ],
              0.55,
              [1, 0.95, 0.6],
              q.shake,
              { s: 11 },
            );
          }
      }
    },
  };
})();
