// A rowing race off Hearth Isle: four rowboats, a drum, and as far as the two flags. The oars go with the drum by themselves; whoever pulls just as the ring closes on the boat gets the most out of a stroke. isles.js calls start, go, tick, eye, scene, lay, key. Kept in S.rowed: {best, won, n}. Author: wingnut.
"use strict";
const REGATTA = (() => {
  const TAU = Math.PI * 2,
    { add, sub, mul, mix, len } = b3,
    LANES = [-46, -32, -18, -4],
    FROM = PLAN.hearth.r + 42,
    LONG = 300,
    DRAG = 0.55,
    PULL = 8.6,
    BEAT = 1.12,
    // how well they keep time, how strong they are, and how much of it they keep for the end
    CREW = {
      rince: [0.8, 1.02, 0.1],
      vroku: [0.8, 1, 0.12],
      slowbrow: [0.72, 0.97, 0.3],
      bobobson: [0.68, 1.07, 0],
      duke: [0.84, 0.93, 0.05],
      wingnut: [0.86, 0.98, 0.05],
      cog: [0.93, 0.95, 0],
      storm: [0.9, 1.0, 0.2],
    };
  let H = null,
    A = null,
    T = 0,
    X = null,
    W3 = null,
    marks = null;
  const rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => t * t * (3 - 2 * t);

  // ---- the course: a buoy every so often between the lanes, and at the end two poles with a line of flags
  const course = () => {
    if (marks) return marks;
    const M = new B3Mesh(),
      hx = b3.hex,
      red = hx(0xe0483c),
      white = hx(0xfff8ea),
      sea = H.sea,
      o = { num: -1 },
      x0 = LANES[0] - 8,
      x1 = LANES[3] + 8;
    M.seed = b3.rnd(8);
    for (let z = FROM; z <= FROM + LONG; z += 25)
      for (let i = 0; i <= 4; i++) {
        const x = x0 + ((x1 - x0) * i) / 4,
          c = i === 0 || i === 4 ? red : white;
        M.ball(x, sea + 0.25, z, 0.75, 0.75, 0.75, k => mul(c, 0.7 + k * 0.4), { seg: 9, rows: 6, num: -1 });
      }
    for (const z of [FROM, FROM + LONG]) {
      for (const x of [x0, x1]) {
        M.lathe(
          x,
          z,
          [
            [1.7, sea - 0.4],
            [1.9, sea + 0.4],
            [1.2, sea + 1.1],
            [0.35, sea + 1.2],
            [0.28, sea + 17],
            [0.05, sea + 17.6],
          ],
          12,
          (j, k) => (j > 0.55 ? white : red),
          o,
        );
      }
      if (z === FROM) continue;
      const n = 26,
        at = q => [x0 + (x1 - x0) * q, sea + 16.4 - Math.sin(q * Math.PI) * 3, z];
      for (let i = 0; i < n; i++) {
        const a = at(i / n),
          b = at((i + 1) / n),
          m = mix(a, b, 0.5),
          c = [red, white, hx(0x3f8ad8), hx(0xf2c040)][i % 4];
        for (const s of [1, -1]) {
          M.tri(a, b, [m[0], m[1] - 2.6, m[2]], c, 0, -1, [0, 0, s]);
        }
      }
    }
    return (marks = { m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) });
  };

  // ---- who rows
  const crew = (name, lane) => {
    const n = A.kindOf(name) ? name : "bear",
      b = A.being(n, 0, 0);
    b.live = {};
    b.act = "row";
    b.actK = 1;
    return {
      name,
      b,
      o: { kind: "rowboat", x: LANES[lane], z: FROM - 6, yaw: 0, v: 0, tr: 0, live: {}, ph: 0 },
      lane,
      q: 0,
      was: 0,
      wake: [],
      end: 0,
      way: CREW[name] || [0.76, 1, 0.1],
      glad: 0,
      kick: 0,
    };
  };
  const far = r => clamp((r.o.z - FROM) / LONG);

  // ---- the camera
  const shot = (eye, to, o = {}) => {
    X.want = { eye, to, fov: o.fov || 0.62, pace: o.pace || 2 };
    if (o.cut) X.cam = { eye: eye.slice(), to: to.slice(), fov: X.want.fov };
  };
  const SEE = {
    // along the line-up, just over the water
    line: t =>
      shot([LANES[3] + 10 - t * 50, H.sea + 8, FROM - 33], [LANES[3] - 2 - t * 38, H.sea + 8, FROM - 6], { pace: 6 }),
    chase: () => {
      const o = X.me.o,
        lead = Math.max(...X.all.map(r => r.o.z)),
        mid = (LANES[1] + LANES[2]) / 2;
      shot(
        [o.x + (X.me.lane < 2 ? -11 : 11), H.sea + 11.5, o.z - 23],
        [mix([o.x], [mid], 0.45)[0], H.sea + 5, o.z + 12 + clamp(lead - o.z, 0, 20) * 0.5],
        { pace: 2.6, fov: 0.7 },
      );
    },
    side: () => {
      const o = X.me.o;
      shot(
        [LANES[X.me.lane < 2 ? 0 : 3] + (X.me.lane < 2 ? -26 : 26), H.sea + 5.5, o.z + 9],
        [o.x, H.sea + 6.5, o.z + 2],
        { pace: 3, fov: 0.62 },
      );
    },
    end: () =>
      shot([LANES[3] + 30, H.sea + 6, FROM + LONG + 20], [(LANES[1] + LANES[2]) / 2, H.sea + 6.5, FROM + LONG - 14], {
        fov: 0.7,
        pace: 5,
      }),
    // (they row with their backs to where they go: a face is seen from behind the boat)
    won: r => shot([r.o.x + 8, H.sea + 5.5, r.o.z - 25], [r.o.x, H.sea + 10.5, r.o.z], { pace: 1.8, fov: 0.6 }),
  };

  // ---- a stroke. q: how good, 0 to 1
  const stroke = (r, q) => {
    r.o.v += PULL * (0.45 + 0.6 * q) * r.way[1];
    r.kick = 1;
    r.q = q;
    r.pulled = X.beat;
    for (const s of [1, -1])
      for (let i = 0; i < 4 + q * 5; i++)
        X.bits.push({
          p: [r.o.x + s * rnd(6, 9.5), H.sea + 0.4, r.o.z + rnd(-1, 2)],
          v: [s * rnd(-1, 3), rnd(3, 8), rnd(-9, -3)],
          t: 0,
          l: rnd(0.35, 0.7),
          r: rnd(0.3, 0.6),
        });
    if (r === X.me) SOUND.plop(A.st.me.x, A.st.me.z, 0.5 + q * 0.4);
  };
  const pull = () => {
    if (!X || X.phase !== "row" || X.me.end) return;
    const e = Math.min(X.t % 1, 1 - (X.t % 1)) * BEAT * X.pace,
      n = Math.round(X.t);
    // (one stroke to a beat)
    if (X.me.pulled === n) return;
    X.me.pulled = n;
    const q = e < 0.075 ? 1 : e < 0.14 ? 0.72 : e < 0.23 ? 0.35 : 0.05;
    stroke(X.me, q);
    X.me.pulled = n;
    X.hits.push(q);
    X.run = q > 0.7 ? X.run + 1 : 0;
    X.word = [
      q === 1 ? (X.run > 3 ? X.run + " in time!" : "Clean!") : q > 0.7 ? "Good" : q > 0.3 ? "A bit off" : "Splash…",
      T,
    ];
    if (q === 1) SOUND.tone(392 + Math.min(8, X.run) * 33, "chimes", 0.5);
    if (navigator.vibrate) navigator.vibrate(q > 0.7 ? 14 : 5);
  };
  const place = r =>
    1 + X.all.filter(o => o !== r && (o.end && r.end ? o.end < r.end : o.end || (!r.end && o.o.z > r.o.z))).length;
  const TH = ["", "First", "Second", "Third", "Last"];

  const over = () => {
    const n = place(X.me),
      S = H.S.rowed || (H.S.rowed = { n: 0, won: 0, best: 0 }),
      best = !S.best || X.me.end < S.best;
    S.n++;
    if (best) S.best = Math.round(X.me.end * 100) / 100;
    if (n === 1) {
      S.won++;
      SOUND.chime();
      H.first("race", "First past the flags", "Won a rowing race off Hearth Isle");
    }
    H.shells(n === 1 ? 6 : n === 2 ? 3 : 1);
    X.sum = [
      TH[n] + ", in " + X.me.end.toFixed(1) + " s" + (best && S.n > 1 ? ", your best" : ""),
      "+" + (n === 1 ? 6 : n === 2 ? 3 : 1) + " shell" + (n < 3 ? "s" : ""),
    ];
    const w = X.all.find(r => place(r) === 1);
    w.glad = 1;
    if (w !== X.me) H.speak(w.b, H.pick(H.words.regatta.won));
    else H.speak(X.all.find(r => r !== X.me).b, H.pick(H.words.regatta.lost));
    H.rowed(X.all.filter(r => r !== X.me && r.id === null).map(r => r.name));
  };

  // ---- who is over rows as well, each on their own page: whoever starts it asks, says who is in which lane, and rows for the friends who live here. Every page moves its own boat, says a few times a second where that is, and draws the others where they say they are
  let asking = null, // {id: yes or no}
    asked = null; // {id, name, till}
  const begin = (list, mine, starter) => {
    const cam = H.cam();
    X = {
      phase: "line",
      u: 0,
      t: 0,
      beat: 0,
      pace: 1,
      slow: 1,
      bits: [],
      hits: [],
      run: 0,
      word: null,
      cam: { eye: cam.eye.slice(), to: cam.to.slice(), fov: cam.fov },
      sum: null,
      all: [],
      tell: 0,
      starter,
    };
    X.all = list.map((q, i) =>
      Object.assign(crew(q.as, i), { id: q.id, who: q.name || "", sim: i === mine || (starter && q.id === null) }),
    );
    X.me = X.all[mine];
    SEE.line(0);
    X.cam = { eye: X.want.eye, to: X.want.to, fov: 0.62 };
    document.body.classList.add("atfire");
    H.done("Leave");
    W3.show(true);
    H.veil();
  };
  // four lanes: mine is one of the two in the middle, then whoever is over, then whoever lives here
  const lanes = P => {
    const L = (P.length ? H.locals() : H.company()).filter(n => n !== H.me() && !P.some(p => p.as === n)),
      all = [...P, ...L.map(n => ({ id: null, as: n }))].slice(0, 3);
    if (!all.length) return null;
    all.splice(1, 0, { id: H.id(), as: H.me(), name: H.name() });
    return all;
  };
  const go = () => {
    if (X || asking) return;
    const P = H.people();
    if (!P.length) {
      const L = lanes([]);
      if (L)
        begin(
          L,
          L.findIndex(q => q.id === H.id()),
          true,
        );
      return;
    }
    asking = { yes: new Set(), no: new Set(), t: 0, P };
    for (const p of P) H.tell(p.id, { t: "row", a: "ask" });
    H.toast("They have a moment to say yes.", "Asking " + P.map(p => p.name).join(", "));
  };
  // (those who said yes; nobody waits longer than it takes to find an oar)
  const gather = d => {
    if (!asking) return;
    asking.t += d;
    const here = asking.P.filter(p => H.people().some(q => q.id === p.id));
    if (asking.t < 14 && here.some(p => !asking.yes.has(p.id) && !asking.no.has(p.id))) return;
    const P = here.filter(p => asking.yes.has(p.id)),
      L = H.busy() ? null : lanes(P);
    asking = null;
    if (!L) return;
    const list = L.map(q => ({ id: q.id, as: q.as, name: q.name || "" }));
    for (const p of P) H.tell(p.id, { t: "row", a: "go", L: list });
    begin(
      list,
      list.findIndex(q => q.id === H.id()),
      true,
    );
  };
  const num = (v, a, b) => typeof v === "number" && Number.isFinite(v) && v >= a && v <= b;
  const heard = (id, m) => {
    const p = H.people().find(p => p.id === id);
    if (!p || !m) return;
    if (m.a === "ask") {
      if (X || asking || H.busy()) return H.tell(id, { t: "row", a: "no" });
      asked = { id, name: p.name, till: T + 13 };
      SOUND.chime();
      H.toast("Off the landing stage, now.", p.name + " wants to race");
    } else if ((m.a === "yes" || m.a === "no") && asking) asking[m.a].add(id);
    else if (m.a === "go" && !X && asked && asked.said && asked.id === id) {
      asked = null;
      const ok =
        Array.isArray(m.L) &&
        m.L.length > 1 &&
        m.L.length <= 4 &&
        m.L.every(
          q => q && (q.id === null || (Number.isInteger(q.id) && q.id >= 0 && q.id < 4)) && typeof q.as === "string",
        );
      const mine = ok ? m.L.findIndex(q => q.id === H.id()) : -1;
      if (mine < 0 || H.busy()) return;
      begin(
        m.L.map((q, i) => ({ id: q.id, as: i === mine ? H.me() : q.as, name: H.clean(q.name || "", 16) })),
        mine,
        false,
      );
      X.from = id;
    } else if (m.a === "at" && X && Array.isArray(m.B)) {
      // [lane, how far, how fast, when it came in]
      for (const b of m.B.slice(0, 4)) {
        if (!Array.isArray(b) || !Number.isInteger(b[0])) continue;
        const r = X.all[b[0]];
        // (somebody's own boat, or one that whoever began it rows for)
        if (!r || r.sim || !(r.id === id || (r.id === null && X.from === id))) continue;
        if (!num(b[1], FROM - 20, FROM + LONG + 80) || !num(b[2], 0, 60) || !(b[3] === 0 || num(b[3], 5, 200)))
          continue;
        r.far = [b[1], b[2]];
        if (b[3] && !r.end) r.end = b[3];
      }
    }
  };
  const tells = d => {
    if (!H.people().length || (X.tell -= d) > 0) return;
    X.tell = 0.22;
    const B = X.all
      .filter(r => r.sim)
      .map(r => [r.lane, Math.round(r.o.z * 100) / 100, Math.round(r.o.v * 100) / 100, Math.round(r.end * 100) / 100]);
    for (const r of X.all) if (r.id !== null && r !== X.me) H.tell(r.id, { t: "row", a: "at", B });
  };
  const up = () => {
    if (!X) return;
    X = null;
    W3.show(false);
    document.body.classList.remove("atfire");
    A.cv.focus();
  };

  return {
    start: h => {
      H = h;
      A = h.api;
      W3 = TOUCH("racetags");
      A.cv.addEventListener("pointerdown", pull);
    },
    go,
    up,
    pull,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
    heard,
    // somebody waits for a yes
    asked: () =>
      asked && !asked.said
        ? [
            "Race " + asked.name,
            () => {
              asked.said = true;
              asked.till = T + 20;
              H.tell(asked.id, { t: "row", a: "yes" });
            },
          ]
        : null,
    get waits() {
      return !!asking;
    },
    tick: d => {
      T += d;
      if (asked && T > asked.till) {
        if (!asked.said) H.tell(asked.id, { t: "row", a: "no" });
        asked = null;
      }
      if (!X) return gather(d);
      // (whoever has gone home in the middle of it drifts)
      tells(d);
      const lead = Math.max(...X.all.map(r => r.o.z)),
        left = FROM + LONG - lead;
      // the last strokes of whoever is first are seen slowly
      const near = X.phase === "row" && left < 13 && !X.all.some(r => r.end);
      X.slow += ((near ? 0.38 : 1) - X.slow) * (1 - Math.exp(-d * 7));
      d *= X.slow;
      X.u += d;
      if (X.phase === "line") {
        SEE.line(clamp(X.u / 3.4));
        if (X.u > 0.6 && !X.said) {
          X.said = true;
          H.speak(X.all.find(r => r !== X.me).b, H.pick(H.words.regatta.ready));
        }
        if (X.u > 3.5) {
          X.phase = "ready";
          X.u = 0;
          X.n = 4;
        }
      } else if (X.phase === "ready") {
        SEE.chase();
        const n = 3 - Math.floor(X.u / 0.9);
        if (n !== X.n) {
          X.n = n;
          if (n > 0) SOUND.tone(330, "drum");
          else {
            SOUND.tone(660, "drum");
            SOUND.whistle(A.st.me.x, A.st.me.z);
            X.phase = "row";
            X.u = 0;
            X.t = 0.35;
            X.clock = 0;
            for (const r of X.all) r.pulled = -1;
          }
        }
      } else {
        X.clock += d;
        // the drum goes quicker toward the end
        X.pace = 1 - 0.2 * ease(clamp((far(X.me) - 0.6) / 0.3));
        const was = X.t;
        X.t += d / (BEAT * X.pace);
        // (a beat gone by without a pull: the oars dip all the same, and that is all)
        if (X.t % 1 > 0.3 && was % 1 <= 0.3 && !X.me.end && X.me.pulled !== Math.floor(X.t) && X.t > 1) {
          X.me.pulled = Math.floor(X.t);
          X.me.o.v += PULL * 0.3;
          X.run = 0;
        }
        if (Math.floor(X.t) !== Math.floor(was)) {
          X.beat = Math.floor(X.t);
          SOUND.thump(1.3);
          for (const r of X.all)
            if (r !== X.me && !r.end) {
              // (whoever is behind digs in, a little)
              const [time, , save] = r.way,
                back = clamp((lead - r.o.z) / 40) * 0.12,
                last = far(r) > 0.7 ? save * 0.5 : -save * 0.1;
              if (r.sim) stroke(r, clamp(time + rnd(-0.32, 0.2) + back + last));
              else r.kick = 1;
            }
        }
        const lost = left > 0 ? 0 : 1;
        if (X.phase === "row") {
          if (left < 34 || lost) SEE.end();
          else if (far(X.me) > 0.36 && far(X.me) < 0.5) SEE.side();
          else SEE.chase();
        }
        for (const r of X.all) {
          if ((r.sim && !r.end && r.o.z + 6 >= FROM + LONG) || (!r.sim && r.end && !r.in)) {
            r.in = true;
            if (r.sim) r.end = X.clock;
            if (!X.first) {
              X.first = r;
              SOUND.whistle(A.st.me.x, A.st.me.z);
              for (let i = 0; i < 90; i++)
                X.bits.push({
                  p: [rnd(LANES[0] - 6, LANES[3] + 6), H.sea + 15, FROM + LONG + rnd(-1, 1)],
                  v: [rnd(-6, 6), rnd(2, 12), rnd(-7, 7)],
                  t: 0,
                  l: rnd(1.2, 2.6),
                  r: rnd(0.4, 0.75),
                  c: [
                    [1, 0.4, 0.35],
                    [1, 0.85, 0.35],
                    [0.4, 0.75, 1],
                    [0.5, 0.95, 0.5],
                  ][i % 4],
                  paper: 1,
                });
            }
          }
        }
        if (
          (X.phase === "row" &&
            X.me.end &&
            X.all.filter(r => r.end).length >= Math.min(X.all.length, 2) &&
            X.clock > Math.max(...X.all.map(r => r.end)) + 0.8) ||
          (X.phase === "row" && X.first && X.clock > X.first.end + 22)
        ) {
          if (!X.me.end) X.me.end = X.clock;
          X.phase = "done";
          X.u = 0;
          over();
        }
        if (X.phase === "done") SEE.won(X.all.find(r => place(r) === 1));
      }
      for (const r of X.all) {
        const o = r.o;
        if (r.far) {
          // (where it says it is, and it glides there)
          r.far[0] += r.far[1] * d;
          r.far[1] *= Math.exp(-d * DRAG);
          o.z += (r.far[0] - o.z) * (1 - Math.exp(-d * 6));
          o.v = r.far[1];
        } else o.v *= Math.exp(-d * (r.end ? 1.1 : DRAG));
        if (!r.far) o.z += o.v * d;
        // the oars: into the water on the beat, for everybody
        const ph =
          X.phase === "row" || X.phase === "done"
            ? r.end
              ? r.o.ph + d * 2
              : X.t * TAU
            : 0.6 + 0.12 * Math.sin(T * 2 + r.lane);
        o.ph = ph;
        r.kick = Math.max(0, r.kick - d * 3);
        if (o.v > 2 && (r.wt = (r.wt || 0) - d) < 0) {
          r.wt = 0.12;
          r.wake.push([o.x, o.z - 7, 0]);
        }
        for (const w of r.wake) w[2] += d;
        while (r.wake.length && r.wake[0][2] > 2.2) r.wake.shift();
      }
      for (const b of X.bits) {
        b.t += d;
        b.p = add(b.p, mul(b.v, d));
        b.v[1] -= d * (b.paper ? 7 : 20);
        if (b.paper) b.v = mul(b.v, 1 - d * 1.2);
      }
      X.bits = X.bits.filter(b => b.t < b.l);
      const c = X.cam,
        w = X.want,
        k = 1 - Math.exp(-(d / X.slow) * w.pace);
      c.eye = mix(c.eye, w.eye, k);
      c.to = mix(c.to, w.to, k);
      c.fov += (w.fov - c.fov) * k;
      // what there is to say and to press
      const o = X.me.o,
        over2 = [o.x, H.sea + 24, o.z];
      if (X.phase === "ready") W3.tag("count", X.n > 0 ? "" + X.n : "Row!", over2, null, { cls: "big" });
      if (X.phase === "row") {
        if (X.t < 3) W3.tag("how", "Pull as the ring closes", [o.x, H.sea + 27, o.z], null);
        if (!X.me.end) {
          W3.tag("pull", "Pull!", [o.x + (X.me.lane < 2 ? -7 : 7), H.sea + 1, o.z - 9], pull, {
            quiet: 1,
            cls: "pull",
          });
          W3.tag(
            "place",
            TH[place(X.me)] + " · " + Math.max(0, Math.round(FROM + LONG - o.z - 6)) + " to go",
            [o.x, H.sea + 21, o.z + 4],
            null,
          );
        }
        if (X.word && T - X.word[1] < 0.7) W3.tag("word", X.word[0], over2, null, { lit: X.run > 1 });
      }
      for (const r of X.all)
        if (r.who && r !== X.me && X.phase !== "line") W3.tag("who" + r.lane, r.who, [r.o.x, H.sea + 17, r.o.z], null);
      if (X.phase === "done" && X.sum) {
        const r = X.all.find(r => place(r) === 1).o;
        W3.tag("sum", X.sum.join(" · "), [r.x, H.sea + 23, r.z], null, { cls: "big" });
        if (X.u > 1) W3.tag("again", "Once more", [r.x, H.sea + 1.5, r.z], () => (up(), go()));
      }
      W3.sweep(A.cv);
    },
    key: e => {
      if (!X) return false;
      e.preventDefault();
      if (e.repeat) return true;
      if (/^(Escape|KeyC)$/.test(e.code)) up();
      else if (X.phase === "done") {
        const b = document.querySelector("#racetags button");
        if (b && /^(KeyE|Enter|Space)$/.test(e.code)) b.click();
      } else if (/^(KeyE|KeyF|Enter|Space|KeyR|Arrow\w+)$/.test(e.code)) pull();
      return true;
    },
    eye: () => {
      if (!X) return null;
      const c = X.cam,
        a = A.cv.width / A.cv.height || 1;
      X.fov = a < 1.3 ? 2 * Math.atan(Math.tan(c.fov / 2) * Math.min(1.9, 1.3 / a) ** 0.85) : c.fov;
      return { eye: c.eye, to: c.to, fov: X.fov, focus: len(sub(c.to, c.eye)), at: [X.me.o.x, 0, X.me.o.z] };
    },
    lay: () => X && W3.lay(X.cam, X.fov),
    scene: (s, out) => {
      if (!X) return;
      s.world = s.world.concat(course());
      for (const r of X.all) {
        const o = r.o,
          b = r.b,
          at = H.hull(o);
        s.mons.push(H.vessel("race" + r.lane, o));
        b.act = X.phase === "done" && r.glad ? "cheer" : X.phase === "row" || X.phase === "done" ? "row" : "bench";
        b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, clock: (((o.ph % TAU) + TAU) % TAU) / 2.6, bare: 1 };
        b.actK = 1;
        const [x, z, yaw, , y] = H.seat;
        b.deck = b3.mm(at, b3.trs([x, y, z], yaw, [b.k, b.k, b.k]));
        const m = A.bodyOf(b);
        m.soul = 0;
        m.whole = 1;
        s.mons.push(m);
        for (const w of r.wake) {
          const q = w[2] / 2.2;
          for (const k of [1, -1])
            out.dot([w[0] + k * (1.4 + q * 4.2), H.sea + 0.2, w[1]], 0.75 + q * 0.9, [1, 1, 1], 0.7 * (1 - q), {
              lie: 1,
              s: 1,
            });
        }
        if (o.v > 4)
          for (const k of [1, -1])
            out.dot([o.x + k * 2.2, H.sea + 0.35, o.z + 7.5], 0.9 + o.v * 0.03, [1, 1, 1], 0.5, { s: 4 });
      }
      // the ring that closes on mine: there on the beat
      if (X.phase === "row" && !X.me.end) {
        const f = X.t % 1,
          k = f < 0.12 ? 0 : 1 - (f - 0.12) / 0.88,
          c = f < 0.12 || f > 0.9 ? [0.55, 1, 0.5] : [1, 1, 1];
        out.dot([X.me.o.x, H.sea + 0.5, X.me.o.z], 9.5 + k * 13, c, 0.95, { s: 6, lie: 1 });
        out.dot([X.me.o.x, H.sea + 0.45, X.me.o.z], 9.5, [1, 0.88, 0.4], 0.75, { s: 6, lie: 1 });
      }
      for (const b of X.bits) {
        const q = 1 - b.t / b.l;
        out.dot(b.p, b.r * (b.paper ? 1 : 0.5 + q * 0.5), b.c || [0.9, 0.97, 1], Math.min(1, q * 2), {
          s: b.paper ? 15 : 7,
          r: b.paper ? b.t * 6 + b.p[0] : 0,
        });
      }
      s.lens = { at: len(sub(X.cam.to, X.cam.eye)), wide: 0.014, most: 0.012, deep: 26 };
    },
  };
})();
