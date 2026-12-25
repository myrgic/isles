// Music by the fire on Hearth Isle. Whoever is about sits down with something to play on; five stones lie in the light and each has a note. One of them plays a few notes, the stones light up, and you play them back; phrase by phrase it becomes a song, and at the end everybody plays all of it. Nobody can lose: what goes wrong is played again. The five notes go with each other whatever is done, so touching stones for no reason sounds well too. isles.js calls start, sit, tick, eye, scene, lay, key. Author: wingnut.
"use strict";
const FIRESIDE = (() => {
  const TAU = Math.PI * 2,
    { add, sub, mul, mix, len } = b3,
    // the stones: a hue and a note each
    HUES = [0xff6a5a, 0xffb03a, 0x7ae06a, 0x4ac0ff, 0xc88aff].map(b3.hex),
    NOTES = [261.63, 293.66, 329.63, 392, 440],
    MINE = 0.25, // where I sit, and where the others do
    ROUND = [1.42, -0.95, 2.62, -2.15],
    OUT = 10.4,
    BEAT = 0.42,
    PHRASES = 4,
    // what each of them plays on, how that is held (right arm, elbow, left arm, elbow) and how it sounds
    PLAYS = {
      slowbrow: "chimes",
      bobobson: "drum",
      furry: "drum",
      rince: "uke",
      vroku: "uke",
      duke: "flute",
      wingnut: "chimes",
      cog: "chimes",
    },
    HELD = {
      uke: t => [
        [-0.75, 0, -0.55],
        [-1.25 + 0.35 * t, 0, -0.7],
        [-0.95, 0, 0.1],
        [-1.35, 0, 0.2],
      ],
      drum: t => [
        [-0.95 + 0.4 * t, 0, -0.1],
        [-0.7 + 0.5 * t, 0, -0.1],
        [-0.95 + 0.4 * (1 - t), 0, 0.1],
        [-0.7 + 0.4 * (1 - t), 0, 0.1],
      ],
      flute: t => [
        [-1.25, 0, -0.5],
        [-1.5 + 0.06 * t, 0, -0.6],
        [-1.25, 0, 0.35],
        [-1.6 + 0.06 * t, 0, 0.5],
      ],
      chimes: t => [
        [-1.05 + 0.35 * t, 0, -0.25],
        [-0.85 + 0.5 * t, 0, -0.2],
        [-0.5, 0, 0.2],
        [-0.4, 0, 0.1],
      ],
    };
  let H = null,
    A = null,
    T = 0,
    dt = 0,
    X = null,
    W3 = null,
    y0 = 0,
    kit = null;
  const rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    one = L => L[Math.floor(Math.random() * L.length)],
    at = (a, r, y = 0) => [Math.sin(a) * r, y0 + y, Math.cos(a) * r],
    stone = i => {
      const p = at(MINE + (2 - i) * -0.41, 6.1);
      return [p[0], A.high(p[0], p[2]) + 0.3, p[2]];
    };

  // ---- what is played on, and the stones
  const mesh = M => ({ m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) });
  const things = () => {
    if (kit) return kit;
    const H2 = b3.hex,
      make = f => {
        const M = new B3Mesh();
        M.seed = b3.rnd(5);
        f(M);
        return mesh(M);
      },
      wood = H2(0xc07a3c),
      dark = H2(0x5e3c26),
      o = { num: -1 };
    kit = {
      // (each about where it is held)
      uke: make(M => {
        for (const [x, r] of [
          [-1.5, 1.35],
          [0.1, 1.05],
        ]) {
          const n = 16,
            P = (i, z) => [x + Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, z];
          for (let i = 0; i < n; i++) {
            M.quad(P(i, 0.35), P(i + 1, 0.35), P(i + 1, -0.35), P(i, -0.35), dark, 0, -1);
            M.quad([x, 0, 0.36], P(i, 0.36), P(i + 1, 0.36), [x, 0, 0.36], wood, 0, -1, [0, 0, 1]);
          }
        }
        M.ball(-0.5, 0, 0.3, 0.42, 0.42, 0.12, H2(0x2a1c18), { seg: 10, rows: 5, num: -1 });
        M.box(2.6, -0.2, 0.2, 3.6, 0.42, 0.26, dark, 0, -1);
        M.box(4.7, -0.35, 0.2, 0.8, 0.72, 0.26, H2(0xe0b050), 0, -1);
        for (const q of [-0.12, 0.02, 0.16]) M.box(1.3, q, 0.42, 6.4, 0.04, 0.04, H2(0xfff6e0), 0, -1);
      }),
      drum: make(M => {
        M.lathe(
          0,
          0,
          [
            [1.25, -1.6],
            [1.6, 0.6],
            [1.7, 1.2],
          ],
          18,
          (j, k) => (Math.floor(k * 9) % 2 ? H2(0xb8452e) : H2(0xe0a03a)),
          o,
        );
        M.lathe(
          0,
          0,
          [
            [1.72, 1.1],
            [1.74, 1.35],
            [0.05, 1.4],
          ],
          18,
          H2(0xfbeccb),
          o,
        );
      }),
      flute: make(M => {
        M.box(1.2, 0, 0, 5.2, 0.36, 0.36, H2(0xe8c878), 0, -1);
        for (let i = 0; i < 5; i++) M.box(0.4 + i * 0.6, 0.3, 0, 0.2, 0.12, 0.2, dark, 0, -1);
      }),
      chimes: make(M => {
        M.box(0, 1.6, 0, 3.6, 0.26, 0.3, dark, 0, -1);
        for (let i = 0; i < 5; i++) {
          const l = 2.4 - i * 0.32;
          M.box(-1.4 + i * 0.7, 1.55 - l, 0, 0.32, l, 0.2, mul(HUES[i], 0.92), 5, -1);
        }
      }),
      stones: HUES.map((c, i) =>
        [false, true].map(lit =>
          make(M =>
            M.ball(0, 0, 0, 0.98, 0.55, 0.86, lit ? mul(c, 1.9) : mix(mul(c, 0.62), [0.4, 0.38, 0.4], 0.3), {
              seg: 9,
              rows: 6,
              jag: 0.12,
              flat: true,
              kind: lit ? 1 : 0,
              num: -1,
            }),
          ),
        ),
      ),
    };
    return kit;
  };

  // ---- who sits there
  const body = (name, a) => {
    const n = A.kindOf(name) ? name : "bear",
      b = A.being(n, 0, 0),
      p = at(a, OUT);
    b.live = {};
    b.act = "sit";
    b.actK = 0;
    [b.x, b.z] = [p[0], p[2]];
    b.y = A.high(b.x, b.z);
    b.yaw = b.want = a + Math.PI;
    b.a = a;
    b.plays = PLAYS[name] || one(["uke", "drum", "chimes"]);
    b.strum = 0;
    b.glad = 0;
    return b;
  };
  // what he plays on, where his hands are
  const held = (b, m) => {
    const h = H.hands(m),
      k = b.size / 17,
      f = [Math.sin(b.yaw), 0, Math.cos(b.yaw)],
      off =
        b.plays === "drum"
          ? [f[0] * 0.3, -1.5 * k, f[2] * 0.3]
          : b.plays === "chimes"
            ? [f[0] * 1.4 * k, -0.9 * k, f[2] * 1.4 * k]
            : [f[0] * 0.5, 0, f[2] * 0.5];
    return {
      m: things()[b.plays].m,
      M: b3.trs(add(h, off), b.yaw + (b.plays === "flute" ? 0.25 : 0), k * 0.92, 0, b.plays === "uke" ? 0.35 : 0),
    };
  };
  const played = (b, i) => {
    if (b) b.strum = 1;
    if (i === undefined) return;
    X.lit[i] = 1;
    X.flare = Math.min(1.6, X.flare + 0.28);
    SOUND.tone(NOTES[i], b ? b.plays : "uke");
    const c = HUES[i],
      p = stone(i);
    for (let k = 0; k < 7; k++)
      X.bits.push({
        p: [p[0], p[1] + 0.6, p[2]],
        v: [rnd(-3, 3), rnd(5, 11), rnd(-3, 3)],
        c,
        t: 0,
        l: rnd(0.5, 1),
        s: 2,
      });
    for (let k = 0; k < 5; k++)
      X.bits.push({
        p: [rnd(-1, 1), y0 + 2, rnd(-1, 1)],
        v: [rnd(-1, 1), rnd(7, 14), rnd(-1, 1)],
        c: mix(c, [1, 0.8, 0.4], 0.3),
        t: 0,
        l: rnd(0.8, 1.6),
        s: 0,
      });
  };

  // ---- the camera
  const shot = (eye, to, o = {}) =>
    (X.want = { eye, to, fov: o.fov || 0.62, pace: o.pace || 1.8, at: o.at || len(sub(to, eye)) });
  const SHOTS = {
    wide: () => shot(at(MINE + 0.75 + Math.sin(T * 0.12) * 0.2, 27, 13), [0, y0 + 4.5, 0], { pace: 0.9 }),
    // (out of my own eyes: my head would be before the stones)
    mine: () => shot(at(MINE, 14.2, 10.8), at(MINE, 0.4, 3.6), { fov: 0.98, pace: 2.6 }),
    face: b => shot(at(b.a + 2.7, 3.2, 5.4), [b.x, b.y + b.size * 0.5, b.z], { fov: 0.62, pace: 2.4 }),
    round: () => shot(at(MINE + 1.3 + (X.spin = (X.spin || 0) + dt * 0.3), 27, 13), [0, y0 + 5, 0], { pace: 1.6 }),
  };

  // ---- how an evening goes
  function* wait(s) {
    while (s > 0) {
      s -= dt;
      yield;
    }
  }
  const say = (b, t) => H.speak(b, t),
    words = k => H.pick(H.words.fireside[k]);
  // a phrase: it goes up and down by steps mostly, and comes home at the end of the song
  const phrase = (n, last) => {
    const L = [];
    let i = Math.floor(rnd(0, 5));
    for (let k = 0; k < n; k++) {
      L.push(i);
      i = clamp(i + one([-1, 1, 1, -1, 2, -2, 0]), 0, 4);
    }
    if (last) L[n - 1] = 0;
    return L;
  };
  function* plays(b, L, pace = BEAT) {
    for (const i of L) {
      played(b, i);
      yield* wait(pace);
    }
  }
  function* evening() {
    yield* wait(1.1);
    say(one(X.seats), words("hello"));
    yield* wait(1.6);
    for (;;) {
      X.song = [];
      for (let n = 0; n < PHRASES; n++) {
        const b = X.seats[n % X.seats.length],
          L = phrase(3 + Math.floor((n + X.songs) / 2), n === PHRASES - 1);
        for (let tries = 0; ; tries++) {
          X.view = () => SHOTS.face(b);
          yield* wait(0.75);
          X.view = SHOTS.mine;
          yield* wait(tries ? 0.3 : 0.5);
          yield* plays(b, L, BEAT * (tries ? 1.25 : 1));
          yield* wait(0.2);
          // and now you
          X.turn = L;
          X.done = 0;
          X.miss = false;
          X.idle = 0;
          while (X.done < L.length && !X.miss) {
            // (somebody who has forgotten how it went only has to wait)
            if (X.idle > 9) X.miss = true;
            yield;
          }
          X.turn = null;
          if (!X.miss) break;
          yield* wait(0.35);
          if (tries < 3) say(b, words("again"));
          yield* wait(0.9);
        }
        X.song.push(...L);
        X.flare = 1.6;
        for (const q of X.seats) q.glad = 1;
        X.me.glad = 1;
        SOUND.find(n + 2);
        if (Math.random() < 0.6 && n < PHRASES - 1) say(one(X.seats), words("yes"));
        yield* wait(1);
      }
      // all of it, by all of them
      X.view = SHOTS.round;
      say(X.seats[0], words("all"));
      yield* wait(1.3);
      X.band = true;
      for (let r = 0; r < 2; r++)
        for (let k = 0; k < X.song.length; k++) {
          const i = X.song[k];
          played(X.me, i);
          for (const [n, q] of X.seats.entries()) {
            q.strum = 1;
            // (a third or a fifth above, by turns; and a drum on every beat)
            if ((k + n) % 2 === 0) SOUND.tone(NOTES[(i + 2) % 5] * (n % 2 ? 2 : 1), q.plays, 0.55);
          }
          X.lit[(i + 2) % 5] = 1;
          yield* wait(BEAT * 0.86);
        }
      X.band = false;
      SOUND.chime();
      X.flare = 2;
      for (const q of [X.me, ...X.seats]) q.glad = 3;
      X.view = SHOTS.wide;
      X.songs++;
      H.played(
        X.seats.map(q => q.name),
        X.songs,
      );
      yield* wait(1);
      say(one(X.seats), words("end"));
      yield* wait(3);
      X.more = true;
      while (X.more) yield;
    }
  }
  const touch = i => {
    if (!X) return;
    played(X.me, i);
    X.idle = 0;
    if (!X.turn) return;
    if (X.turn[X.done] === i) X.done++;
    else X.miss = true;
  };

  // ---- of an evening, when nobody asks them to: whoever sits by the fire plays a little to himself
  let band = [],
    next = 0,
    tune = [];
  const hum = d => {
    const m = A.st.me,
      near = H.quiet() && Math.hypot(m.x, m.z) < 90;
    const L = near
      ? A.st.herd
          .filter(b => !b.guest && b.act === "sit" && b.actK > 0.9 && !b.inn && Math.hypot(b.x, b.z) < 14)
          .slice(0, 3)
      : [];
    for (const b of band) if (!L.includes(b)) b.ways = undefined;
    band = L;
    for (const b of band) {
      b.plays = b.plays || PLAYS[b.name] || "uke";
      b.strum = Math.max(0, (b.strum || 0) - d * 4);
      b.ways = {
        reach: 0,
        glad: 0,
        low: 0,
        look: 0,
        lean: 0,
        bare: 1,
        arms: HELD[b.plays](Math.sin(b.strum * Math.PI)),
      };
    }
    if (!band.length || (next -= d) > 0) return;
    next += BEAT * 1.15;
    if (next < 0) next = 0;
    // (a few notes, and then a rest)
    if (!tune.length)
      tune = [...phrase(4 + Math.floor(rnd(0, 4)), Math.random() < 0.5), ...Array(3 + Math.floor(rnd(0, 7))).fill(-1)];
    const i = tune.shift(),
      v = Math.max(0, 1 - Math.hypot(m.x, m.z) / 90) ** 1.5 * 0.6;
    if (i < 0) return;
    band.forEach((b, k) => {
      if (k && Math.random() < 0.55) return;
      b.strum = 1;
      SOUND.tone(NOTES[k ? (i + 2) % 5 : i], b.plays, v * (k ? 0.5 : 1));
    });
  };
  const hums = s => {
    if (!band.length) return;
    s.world = s.world.slice();
    for (const b of band) {
      const m = s.mons.find(m => m.who === b.id);
      if (m) s.world.push(held(b, m));
    }
  };

  return {
    start: h => {
      H = h;
      A = h.api;
      W3 = TOUCH("firetags");
    },
    sit: cam => {
      if (X) return;
      const L = H.company().slice(0, ROUND.length);
      if (!L.length) return;
      y0 = A.high(0, 0);
      X = {
        me: body(H.me(), MINE),
        seats: L.map((n, i) => body(n, ROUND[i])),
        cam: { eye: cam.eye.slice(), to: cam.to.slice(), fov: cam.fov, at: len(sub(cam.to, cam.eye)) },
        view: () => SHOTS.wide(),
        lit: [0, 0, 0, 0, 0],
        bits: [],
        flare: 0,
        songs: 0,
        beat: 0,
        u: 0,
        fov: 0.62,
      };
      X.me.plays = "uke";
      SHOTS.wide();
      X.co = evening();
      H.done("Get up");
      document.body.classList.add("atfire");
      W3.show(true);
    },
    up: () => {
      if (!X) return;
      X = null;
      W3.show(false);
      document.body.classList.remove("atfire");
      A.cv.focus();
    },
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
    touch,
    tick: d => {
      T += d;
      dt = d;
      if (!X) return hum(d);
      X.u += d;
      X.idle += d;
      X.co.next();
      X.view();
      const c = X.cam,
        w = X.want,
        k = 1 - Math.exp(-d * w.pace);
      c.eye = mix(c.eye, w.eye, k);
      c.to = mix(c.to, w.to, k);
      c.fov += (w.fov - c.fov) * k;
      c.at += (w.at - c.at) * k;
      X.flare = Math.max(0, X.flare - d * 0.8);
      X.lit = X.lit.map(v => Math.max(0, v - d * 2.6));
      // a soft beat under it, once there is something to keep time to
      if ((X.beat -= d) < 0) {
        X.beat += BEAT * (X.band ? 0.86 : 2);
        if (X.song && X.song.length) SOUND.thump(X.band ? 1 : 0.4);
      }
      for (const b of [X.me, ...X.seats]) {
        b.actK = clamp(X.u * 2);
        b.strum = Math.max(0, b.strum - d * 4.5);
        b.glad = Math.max(0, b.glad - d);
        const g = b.glad > 0 ? Math.min(1, b.glad * 2) : 0,
          t = Math.sin(b.strum * Math.PI),
          L = HELD[b.plays](t),
          up = [
            [-2.5 + 0.2 * Math.sin(T * 11), 0, 0.4],
            [-0.3, 0, 0],
            [-2.5 - 0.2 * Math.sin(T * 11), 0, 0.4],
            [-0.3, 0, 0],
          ];
        b.ways = {
          reach: 0,
          glad: 0,
          low: 0,
          look: 0,
          lean: 0,
          bare: 1,
          arms:
            b === X.me && g < 0.5
              ? HELD.uke(t)
              : L.map((v, i) => v.map((q, j) => q + ((g > 0.5 ? up[i][j] : q) - q) * (g > 0.5 ? (g - 0.5) * 2 : 0))),
        };
        b.sway = 0;
        b.yaw = b.a + Math.PI + 0.09 * Math.sin((T * Math.PI) / (BEAT * 4) + b.a);
      }
      for (const b of X.bits) {
        b.t += d;
        b.p = add(b.p, mul(b.v, d));
        b.v = mul(b.v, 1 - d * 0.9);
        b.v[1] += d * (b.s ? -9 : 1.5);
      }
      X.bits = X.bits.filter(b => b.t < b.l);
      // the stones are there to be touched whenever it is not somebody else who plays
      const names = ["low", "second", "middle", "fourth", "high"];
      if (X.turn || X.more)
        for (let i = 0; i < 5; i++)
          W3.tag("s" + i, "" + (i + 1), add(stone(i), [0, 0.5, 0]), () => touch(i), {
            cls: "stone",
            quiet: 1,
            lit: X.lit[i] > 0.4,
            label: "The " + names[i] + " stone",
          });
      if (X.turn)
        W3.tag(
          "turn",
          "You: " + "●".repeat(X.done) + "○".repeat(X.turn.length - X.done),
          add(at(MINE, 2.2), [0, 7.5, 0]),
          null,
        );
      if (X.more)
        W3.tag("more", "Another one", add(at(MINE, 1), [0, 5, 0]), () => ((X.more = false), (X.view = SHOTS.mine)));
      W3.sweep(A.cv);
    },
    // 1 to 5 are the stones; the arrows go along them
    key: e => {
      if (!X) return false;
      e.preventDefault();
      if (e.repeat) return true;
      const k = e.code,
        L = [...document.querySelectorAll("#firetags button")];
      if (/^(Escape|Space|KeyC)$/.test(k)) H.up();
      else if (/^Digit[1-5]$/.test(k) && !document.body.classList.contains("padded"))
        (X.turn || X.more) && touch(+k[5] - 1);
      else if (/^(KeyE|Enter)$/.test(k))
        (L.includes(document.activeElement) ? document.activeElement : L[L.length - 1] || A.cv).click();
      else if (L.length && /^(Arrow|Digit|Key[AD])/.test(k)) {
        const i = L.indexOf(document.activeElement),
          way = /Left|KeyA|Digit[23]/.test(k) ? -1 : 1;
        L[i < 0 ? Math.min(2, L.length - 1) : (i + way + L.length) % L.length].focus();
      }
      return true;
    },
    eye: () => {
      if (!X) return null;
      const c = X.cam,
        a = A.cv.width / A.cv.height || 1;
      X.fov = a < 1.3 ? 2 * Math.atan(Math.tan(c.fov / 2) * Math.min(1.9, 1.3 / a) ** 0.8) : c.fov;
      return { eye: c.eye, to: c.to, fov: X.fov, focus: c.at };
    },
    lay: () => X && W3.lay(X.cam, X.fov, true),
    scene: (s, out) => {
      if (!X) return hums(s);
      const K = things(),
        all = [X.me, ...X.seats],
        names = new Set([A.st.me.name, ...all.map(b => b.name)]);
      s.mons = s.mons.filter(q => {
        const d = Math.hypot(q.M[12], q.M[14]);
        return !(d < 16 || (names.has(q.name) && d < 60));
      });
      s.world = s.world.slice();
      for (const b of all) {
        const m = A.bodyOf(b);
        if (b === X.me && len(sub(X.cam.eye, [b.x, b.y + b.size * 0.6, b.z])) < 13.5) continue;
        m.soul = 0;
        m.whole = 1;
        s.mons.push(m);
        if (b.actK > 0.6 && b.glad < 0.5) s.world.push(held(b, m));
      }
      for (let i = 0; i < 5; i++) {
        const p = stone(i),
          v = X.lit[i];
        s.world.push({ m: K.stones[i][v > 0.12 ? 1 : 0].m, M: b3.trs([p[0], p[1] + v * 0.35, p[2]], i, 1 + v * 0.25) });
        if (v > 0.05) out.dot([p[0], p[1] + 0.6, p[2]], 2.6 * v + 0.8, HUES[i], 0.5 * v, { s: 0, add: 1 });
      }
      // the fire takes part
      const f = X.flare,
        i = X.lit.indexOf(Math.max(...X.lit)),
        c = mix([1.4, 0.75, 0.3], HUES[i], X.lit[i] * 0.55);
      out.lamps.length = Math.min(3, out.lamps.length);
      out.lamps.unshift({ p: [0, y0 + 5, 0], r: 34 + f * 9, c: mul(c, 0.75 + f * 0.45) });
      for (let k = 0; k < 9; k++) {
        const q = (T * 1.3 + k * 0.37) % 1;
        out.dot(
          [Math.sin(k * 2.4) * 0.9, y0 + 1.4 + q * (3.5 + f * 4), Math.cos(k * 2.4) * 0.9],
          (1.7 + f * 0.8) * (1 - q * 0.7),
          mix([1, 0.62, 0.2], HUES[i], X.lit[i] * 0.4),
          0.9 * (1 - q),
          { s: 3, add: 0.8 },
        );
      }
      for (const b of X.bits) {
        const q = 1 - b.t / b.l;
        out.dot(b.p, (b.s ? 0.7 : 0.45) * (0.4 + q * 0.6), b.c, q, { s: b.s, add: 0.6, r: b.t * 5 });
      }
      s.lens = { at: X.cam.at, wide: 0.018, most: 0.014, deep: X.cam.at * 0.5 };
    },
  };
})();
