// The patch on Hearth Isle: eight rows of eight, for the same strains as Mossy's garden (green.js), and Nettle beside it, who takes jars instead of shells. A plant here gives one jar where Mossy's give three, and wants no topping: it is worked by the row. What is picked hangs on the frame beside it, and goes in jars from there. Kept in S.green.patch: {b: 64 of 0 or [strain, how far along, how wet, when that was so], line: [[strain, how good, since when]]}.
// It is not sixty-four models: each row is one mesh, made anew when something in it has grown a step.
"use strict";
const PATCH = (() => {
  const N = 8,
    [PX, PZ] = PLAN.hearth.PATCH,
    GAP = 7.2,
    HALF = (N * GAP) / 2,
    FRAME = [PX, PZ - HALF - 7],
    CART = PLAN.hearth.CART,
    STAND = [CART[0] + 7, CART[1] + 5],
    // (where one stands before her, and the way from there to her)
    LOOK = -1.75,
    FRONT = [STAND[0] - Math.sin(LOOK) * 24, STAND[1] - Math.cos(LOOK) * 24],
    LINE = 64,
    WET = 0.55,
    DRY = 60,
    TAU = Math.PI * 2,
    { mix, mul } = b3,
    STEPS = [0.1, 0.32, 0.6, 1];
  let H = null,
    A = null,
    T = 0,
    slow = 0,
    who = null,
    rows = [],
    rack = null,
    todo = [],
    drops = [],
    goods = [],
    plates = [],
    face = null,
    busy = null,
    fast = 1;
  const rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    G = () => GREEN.mine(),
    S = k => GREEN.STRAINS[k],
    nm = k => S(k)[0],
    at = i => [PX + ((i % N) - (N - 1) / 2) * GAP, PZ + (Math.floor(i / N) - (N - 1) / 2) * GAP],
    ground = (x, z) => H.isles.h(x, z),
    // (whoever is over may work here as well: what they do is asked of whoever's isles these are)
    here = () => H.home() && !AWAY.on && !INDOORS.inside && !SWIM.on && !H.g.aboard && !WYRM.up,
    row = i => Array.from({ length: N }, (_, k) => Math.floor(i / N) * N + k),
    step = b => STEPS.findIndex(q => b[1] < q) + 5 * (STEPS.findIndex(q => b[1] < q) < 0);

  // ---- what is kept. Whatever isn't what it should be goes
  let seen = null,
    sum = null;
  // (what a friend who is over sees is what whoever lives here last said)
  const mine = () => {
    if (H.visiting()) return sum || (sum = { b: Array(64).fill(0), line: [] });
    const g = G(),
      P = g.patch;
    if (P && P === seen) return P;
    const now = Date.now(),
      num = (v, a, b) => (Number.isFinite(v) ? clamp(v, a, b) : a),
      Q = P && typeof P === "object" ? P : {},
      B = Array.isArray(Q.b) ? Q.b : [],
      known = k => typeof k === "string" && Object.hasOwn(GREEN.STRAINS, k);
    return (g.patch = seen =
      {
        b: Array.from({ length: N * N }, (_, i) => {
          const q = B[i];
          return Array.isArray(q) && known(q[0]) ? [q[0], num(q[1], 0, 1), num(q[2], 0, 1), num(q[3], 0, now)] : 0;
        }),
        line: (Array.isArray(Q.line) ? Q.line : [])
          .filter(q => Array.isArray(q) && known(q[0]))
          .slice(0, LINE)
          .map(q => [q[0], Math.round(num(q[1], 1, 5)), num(q[2], 0, now)]),
      });
  };
  const grow = () => {
    const now = Date.now(),
      quick = (G().own.g_compost ? 1.2 : 1) * fast;
    for (const b of mine().b) {
      if (!b) continue;
      const secs = Math.max(0, (now - b[3]) / 1000),
        d = Math.min(b[2], (secs / (S(b[0])[2] * 60)) * quick);
      b[3] = now;
      if (b[1] >= 1) continue;
      b[1] = Math.min(1, b[1] + d);
      b[2] = Math.max(0, b[2] - d);
      if (b[1] > 0.9995) b[1] = 1;
    }
  };

  // ---- the work. Everything goes through `can` and `does`, whoever does it: what: sow, water, pick, hang (jars)
  const CAN = {
    sow: b => !b,
    water: b => b && b[1] < 1 && b[2] < WET * 0.7,
    pick: b => b && b[1] >= 1,
  };
  const bits = (x, y, z, c, n, up = 9, k = 5) => {
      for (let i = 0; i < n; i++)
        drops.push({
          p: [x + rnd(-1.5, 1.5), y + rnd(0, 2), z + rnd(-1.5, 1.5)],
          v: [rnd(-6, 6), rnd(up * 0.4, up), rnd(-6, 6)],
          t: 0,
          c,
          k,
        });
    },
    rgb = c => b3.hex(c);
  const one = (what, i, k) => {
    const P = mine(),
      b = P.b[i],
      [x, z] = at(i),
      y = ground(x, z);
    if (!CAN[what](b)) return 0;
    if (what === "sow") {
      P.b[i] = [k, 0, 0, Date.now()];
      bits(x, y + 1, z, [0.42, 0.29, 0.2], 7, 7, 0);
      SOUND.plop(x, z, 0.35);
    } else if (what === "water") {
      b[2] = WET;
      for (let n = 0; n < 9; n++)
        drops.push({
          p: [x + rnd(-1.6, 1.6), y + rnd(5, 8), z + rnd(-1.6, 1.6)],
          v: [0, rnd(-9, -2), 0],
          t: 0,
          c: [0.55, 0.85, 1],
          k: 0,
        });
    } else {
      if (P.line.length >= LINE) return 0;
      P.line.push([b[0], clamp(2 + (Math.random() < 0.4) + (G().own.i_snips ? 1 : 0), 1, 5), Date.now()]);
      P.b[i] = 0;
      bits(x, y + 5, z, rgb(S(b[0])[6][0]), 9);
      SOUND.card();
    }
    rows[Math.floor(i / N)] = null;
    return 1;
  };
  const jar = by => {
    const P = mine(),
      g = G(),
      L = P.line.filter(q => (Date.now() - q[2]) * fast > DRY * 1000),
      n = {};
    if (!L.length) return;
    P.line = P.line.filter(q => !L.includes(q));
    for (const [k, q] of L) {
      const j = g.jars[k] || (g.jars[k] = { n: 0, q });
      j.q = (j.q * j.n + q) / (j.n + 1);
      j.n = Math.min(999, j.n + 1);
      n[k] = (n[k] || 0) + 1;
    }
    GREEN.learn(Math.ceil(L.length / 4));
    SOUND.clink();
    SOUND.prize();
    const t = Object.keys(n)
      .map(k => n[k] + (n[k] > 1 ? " jars of " : " jar of ") + nm(k))
      .join(", ");
    H.toast((by ? by + " put up " : "") + t + ".", "In the jar");
    H.keep();
    send();
  };
  // one after another along the row, as a hand would
  const run = (what, L, k) => {
    L.forEach((i, n) => todo.push({ t: T + 0.35 + n * 0.09, what, i, k }));
  };
  const does = (what, L, k) => {
    const m = A.st.me,
      [x, z] = at(L[0]);
    if (L.length < 2) m.want = Math.atan2(x - m.x, z - m.z);
    busy = { act: { sow: "sow", water: "pour", pick: "sow" }[what], t: 0.9 + L.length * 0.1, what };
    A.strike(m, busy.act);
    if (what === "water") SOUND.plop(m.x, m.z, 1);
    if (H.visiting()) return H.ask({ do: what, l: L, k });
    run(what, L, k);
    if (!H.S.firsts.patch) {
      H.S.firsts.patch = 1;
      H.log("Put something in the patch at home.");
    }
  };
  // (asked for by whoever is over: only what could be asked for)
  const asked = (q, by) => {
    if (!q || typeof q !== "object") return;
    if (q.do === "jar") return jar(by);
    if (!Object.hasOwn(CAN, q.do) || !Array.isArray(q.l)) return;
    const L = [...new Set(q.l)].filter(i => Number.isInteger(i) && i >= 0 && i < N * N).slice(0, N);
    run(q.do, L, typeof q.k === "string" && G().know[q.k] ? q.k : G().sow);
  };
  const said = () => {
    const P = mine();
    return {
      b: P.b.map(b => (b ? [b[0], Math.round(b[1] * 100) / 100, Math.round(b[2] * 100) / 100] : 0)),
      line: P.line.map(q => [q[0], q[1], (Date.now() - q[2]) * fast > DRY * 1000 ? 1 : 0]),
      sow: G().sow,
    };
  };
  const heard = q => {
    if (!q || !Array.isArray(q.b)) return;
    const known = k => typeof k === "string" && Object.hasOwn(GREEN.STRAINS, k),
      num = v => (Number.isFinite(v) ? clamp(v) : 0),
      now = Date.now();
    sum = {
      b: Array.from({ length: N * N }, (_, i) => {
        const b = q.b[i];
        return Array.isArray(b) && known(b[0]) ? [b[0], num(b[1]), num(b[2]), now] : 0;
      }),
      line: (Array.isArray(q.line) ? q.line : [])
        .filter(l => Array.isArray(l) && known(l[0]))
        .slice(0, LINE)
        .map(l => [l[0], 3, l[2] ? 0 : now]),
      sow: known(q.sow) ? q.sow : "haze",
    };
    rows = rows.map(r => (r ? Object.assign(r, { key: r.key + "?" }) : r)); // (looked at again)
  };
  let told = "",
    since = 0;
  const send = () => {
    since = 0;
    const q = said(),
      t = JSON.stringify(q);
    if (t === told) return;
    told = t;
    H.tell(q);
  };

  // ---- Nettle, and what is on the crates: for so many jars, whichever one has most of
  const jars = () => Object.values(G().jars).reduce((a, j) => a + j.n, 0);
  const wish = () => {
    const L = Object.keys(G().know);
    return L[Math.floor(MORE.dice(MORE.today() % 9973, 733) * L.length)] || "haze";
  };
  const spend = (n, k) => {
    const J = G().jars;
    if (k) {
      if (!J[k] || J[k].n < n) return false;
      if (!(J[k].n -= n)) delete J[k];
      return true;
    }
    if (jars() < n) return false;
    while (n-- > 0) {
      const m = Object.keys(J).sort((a, b) => J[b].n - J[a].n)[0];
      if (!--J[m].n) delete J[m];
    }
    return true;
  };
  const wares = () => {
    const g = G(),
      L = [],
      day = MORE.today(),
      new1 = Object.keys(GREEN.STRAINS).filter(k => !g.know[k] && !S(k)[7].cross);
    const seed = new1[Math.floor(MORE.dice(day % 9973, 97) * Math.min(3, new1.length))];
    if (seed)
      L.push({
        id: "i_jar",
        strain: seed,
        name: nm(seed) + " seeds",
        n: 6 + 2 * Math.min(6, Math.round((S(seed)[7].buy || 40) / 25)),
        about: S(seed)[8],
        got: () => ((g.know[seed] = 1), (g.sow = seed), H.toast(S(seed)[8], nm(seed))),
      });
    const t = H.words.things.filter(t => (t.green || t.buy) && !H.S.have[t.id]);
    if (t.length) {
      const w = t[Math.floor(MORE.dice(day % 9973, 211) * t.length)];
      L.push({
        id: w.id,
        name: w.name,
        n: Math.max(4, Math.min(24, Math.round((w.green || w.buy) / 9))),
        got: () => ((H.S.have[w.id] = 1), H.toast("It's under Create, to put out where you like.", w.name)),
      });
    }
    const p = Object.keys(GREEN.PIECES).filter(k => !g.own[k] && GREEN.PIECES[k][5])[1];
    if (p)
      L.push({
        id: p,
        name: GREEN.PIECES[p][0],
        n: Math.max(5, Math.min(30, Math.round(GREEN.PIECES[p][5] / 8))),
        about: GREEN.PIECES[p][4],
        got: () => ((g.own[p] = 1), (g.use = p), H.toast(GREEN.PIECES[p][4], GREEN.PIECES[p][0])),
      });
    return L;
  };
  const restock = () => {
    const L = wares();
    goods = L.map((w, i) => Object.assign(w, COUNTER.lay(L.length, FRONT, LOOK, { gap: 0.5, r: 26 })[i]));
    for (const p of plates) p.el.remove();
    plates = [];
  };
  const say = t => (H.say(who, t), A.strike(who, "wave"));
  const size = q => {
    const big = A.kindOf(q.id);
    return Math.min(1, 7 / Math.max(1, big.hi, big.wd * 1.6));
  };
  const shop = () => ({
    who,
    name: "Nettle",
    hue: "#6c5a34",
    at: FRONT,
    face: LOOK,
    hello: H.fresh([
      "Jars. I take jars. Have a look and tell me how many you can spare.",
      "Shells are for the beach. This is a serious business.",
      "Go on then. Look with your eyes.",
    ]),
    bye: () => H.fresh(["Mm.", "Off you go. Water something.", "Come back with more jars."]),
    asks: () => {
      const k = wish(),
        j = G().jars[k];
      return [
        ...(j && j.n >= DEAL ? [["5 " + nm(k) + " for " + GREEN.price(k) * DEAL * 2, deal]] : []),
        ["What do you want?", () => say("Looking for " + nm(wish()) + " today. Five jars, double shells.")],
      ];
    },
    goods: () =>
      goods.map(q => ({
        x: q.x,
        z: q.z,
        high: A.kindOf(q.id).hi * size(q),
        id: q.id,
        name: q.name,
        price: q.n + " jars",
        about: q.about,
        short: "That's " + q.n + " jars. You've " + (jars() || "none") + ". I can count, I just don't like to.",
        can: () => jars() >= q.n,
        buy: () => (swap(q), "Done. No, you can't have them back. What else?"),
      })),
  });
  const swap = q => {
    if (!spend(q.n))
      return say("That's " + q.n + " jars. You've " + (jars() || "none") + ". I can count, I just don't like to.");
    SOUND.prize();
    A.strike(A.st.me, "cheer");
    q.got();
    H.log("Swapped " + q.n + " jars with Nettle for " + q.name + ".");
    restock();
    H.keep();
  };
  const DEAL = 5;
  const deal = () => {
    const k = wish(),
      v = GREEN.price(k) * DEAL * 2;
    if (!spend(DEAL, k)) return;
    H.earn(v, who);
    SOUND.clink();
    say(
      H.fresh([
        "Five of the good stuff. " + v + " shells, and I never saw you.",
        "*eats one on the spot* Yep. That's it. That's the one.",
      ]),
    );
    H.keep();
  };
  const SAYS = [
    "Shells are heavy. Jars are light. That's my whole business.",
    "I ate the last contract. It was a good contract.",
    "Plant the whole row at once. Nobody's got time for one hole.",
    "It only grows while the earth's dark. Pale earth is thirsty earth.",
    "Mossy grows three jars to a plant. Mossy also takes three days to say hello.",
    "That hat had a brim all the way round, once.",
    "Sit by the fire with it. Tastes better with people.",
    "I'll take anything you've got too much of. I am also like that.",
  ];

  // ---- what one can do here
  const offer = o => {
    if (!here()) return;
    const m = A.st.me,
      P = mine(),
      u = m.x + Math.sin(m.yaw) * 2.2,
      v = m.z + Math.cos(m.yaw) * 2.2,
      my = !H.visiting();
    if (Math.abs(m.x - FRAME[0]) < 17 && Math.abs(m.z - FRAME[1]) < 5) {
      const n = P.line.filter(q => (Date.now() - q[2]) * fast > DRY * 1000 || (!my && !q[2])).length;
      if (n)
        o.act = [
          "Jar it up, " + n,
          () => {
            busy = { act: "hang", t: 1.3 };
            A.strike(m, "hang");
            my ? jar() : H.ask({ do: "jar" });
          },
        ];
      return;
    }
    const c = Math.round((u - PX) / GAP + (N - 1) / 2),
      r = Math.round((v - PZ) / GAP + (N - 1) / 2);
    if (c >= 0 && c < N && r >= 0 && r < N && Math.abs(m.x - PX) < HALF + 4 && Math.abs(m.z - PZ) < HALF + 4) {
      const i = r * N + c,
        b = P.b[i],
        k = my ? G().sow : P.sow || "haze",
        all = what => row(i).filter(j => CAN[what](P.b[j])),
        both = (what, a, b2) => {
          const L = all(what);
          if (CAN[what](b)) o.act = [a, () => does(what, [i], k)];
          if (L.length > 1 || (L.length && !o.act)) o.fish = [b2, () => does(what, L, k)];
          return !!(o.act || o.fish);
        };
      // (what is ready first, then what is thirsty, then what is empty)
      if (b && b[1] >= 1 && P.line.length >= LINE)
        o.act = ["The frame is full: jar some", () => H.toast("It's the long frame at the back of the patch.")];
      else both("pick", "Pick it", "Pick the row") || both("water", "Water it", "Water the row");
      if (!o.act && both("sow", "Plant " + nm(k), "Plant the row") && my) {
        const L = Object.keys(G().know);
        if (L.length > 1)
          o.deck = [
            "Other seeds",
            () => {
              G().sow = L[(L.indexOf(G().sow) + 1) % L.length];
              H.toast(S(G().sow)[8], nm(G().sow));
              SOUND.ui("on");
              H.keep();
              send();
            },
          ];
      }
      if (!o.act && b && b[1] < 1)
        o.act = [
          "Say something nice to it",
          () => (
            A.strike(m, "wave"),
            H.toast(H.fresh(["It heard you.", "It stands a little straighter.", "All sixty-four of them heard that."]))
          ),
        ];
      return;
    }
    if (!who) return;
    if (Math.hypot(who.x - m.x, who.z - m.z) < 20 || goods.some(q => Math.hypot(q.x - m.x, q.z - m.z) < 7)) {
      o.act = Object.assign(["Trade with Nettle", () => COUNTER.open(shop())], { on: who });
      const k = wish(),
        j = G().jars[k];
      if (j && j.n >= DEAL) o.fish = ["5 " + nm(k) + " for " + GREEN.price(k) * DEAL * 2, deal];
    }
  };

  // ---- a step
  const tick = (dt, moved) => {
    T += dt;
    const m = A.st.me;
    for (const d of drops) {
      d.t += dt;
      d.v[1] -= 34 * dt;
      for (let i = 0; i < 3; i++) d.p[i] += d.v[i] * dt;
    }
    drops = drops.filter(d => d.t < 0.9);
    if (todo.length) {
      const L = todo.filter(q => q.t <= T);
      if (L.length) {
        todo = todo.filter(q => q.t > T);
        let n = 0,
          got = 0;
        for (const q of L) {
          const d = one(q.what, q.i, q.k);
          n += d;
          if (q.what === "pick") got += d;
        }
        if (got) GREEN.learn(got / 4);
        if (n && !todo.length) H.keep();
        if (n) send();
      }
    }
    if (busy) {
      busy.t -= dt;
      if (busy.t < 0 || moved) {
        if (m.act === busy.act) m.stop = true;
        busy = null;
      }
    }
    if ((slow -= dt) < 0) {
      slow = 0.5;
      if (!H.visiting()) {
        grow();
        if ((since += 0.5) > 4) send();
      }
    }
    if (!who) {
      who = A.being("nettle", STAND[0], STAND[1], 13);
      who.y = A.high(who.x, who.z);
      who.yaw = who.want = 1.35;
      who.live = {};
    }
    if (AWAY.on || Math.hypot(m.x - who.x, m.z - who.z) > A.afar(600)) return;
    A.settle(who, dt);
    A.go(who, 0, 0, false, dt);
    const l = Math.hypot(m.x - who.x, m.z - who.z);
    who.want = l < 34 ? Math.atan2(m.x - who.x, m.z - who.z) : 1.35 + Math.sin(T * 0.21) * 0.5;
    who.yaw += A.turn(who.want - who.yaw) * Math.min(1, dt * 3);
    if (who.act && who.actK >= 1 && Math.random() < dt * 0.6) who.stop = true;
    if (!here()) return;
    if (!goods.length) restock();
    if (l < 24 && !who.hi) {
      who.hi = 1;
      restock();
      say(
        H.S.firsts.nettle
          ? "Looking for " + nm(wish()) + " today. Five jars, double shells."
          : "Nettle. I trade. You've sixty-four holes there and nothing in them, which is a crime where I'm from.",
      );
      if (!H.S.firsts.nettle) {
        H.S.firsts.nettle = 1;
        H.log("Met Nettle, who trades, by the patch.");
      }
    } else if (l > 70) who.hi = 0;
  };

  // ---- how it is drawn
  const mesh = M => ({ m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) });
  const leaf = (M, p, a, up, l, n, c, w) => {
    // a hand of leaves from p, out along a: n fingers of it, each two halves with a fold between
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2),
        q = a + t * 1.5,
        k = l * (1 - 0.5 * Math.abs(t)),
        d = [Math.cos(q), Math.sin(q)],
        tip = [p[0] + d[0] * k, p[1] + up * k - k * 0.12, p[2] + d[1] * k],
        mid = s => [
          p[0] + d[0] * k * 0.45 - d[1] * s * k * 0.16,
          p[1] + up * k * 0.62,
          p[2] + d[1] * k * 0.45 + d[0] * s * k * 0.16,
        ];
      M.tri(p, mid(1), tip, [mul(c, 0.72), c, mul(c, 1.18)], 2, [w * 0.6, w * 0.8, w], [0, 1, 0]);
      M.tri(p, tip, mid(-1), [mul(c, 0.62), mul(c, 1.02), mul(c, 0.84)], 2, [w * 0.6, w, w * 0.8], [0, 1, 0]);
    }
  };
  const TALL = [1.6, 4, 7, 9.2, 10];
  const plant = (M, x, y, z, k, n, dry, i) => {
    const [Bc, Rc, Lc, Dc, Fc] = S(k)[6].map(rgb),
      pale = c => (dry ? mix(c, [0.72, 0.66, 0.36], 0.34) : c),
      h = TALL[n] * (0.92 + ((i * 37) % 9) * 0.02) * (dry ? 0.86 : 1),
      thin = S(k)[1] === "tall" ? 0.85 : 1.1,
      o = { seg: 5, rows: 4, flat: true, kind: 2, num: 0.12, jag: 0.1 };
    if (n > 0) M.lathe(x, z, [[0.32, y - 0.4], [0.24, y + h * 0.5], [0.1, y + h * 0.9]], 5, mul(rgb(0x7c9c4c), dry ? 0.9 : 1), { kind: 2, num: 0.05, cap: false }); // prettier-ignore
    const L = [2, 5, 8, 9, 10][n];
    for (let j = 0; j < L; j++) {
      const t = j / Math.max(1, L - 1),
        a = j * 2.4 + i * 1.3,
        out = n ? (0.4 + 1.5 * Math.sin(Math.PI * (0.25 + 0.6 * t))) * thin * (n > 1 ? 1 : 0.5) : 0,
        l = (n ? 2.9 - t * 1.1 : 1.5) * (n > 1 ? 1 : 0.72);
      leaf(M, [x + Math.cos(a) * out, y + (n ? h * (0.16 + 0.72 * t) : 0.7), z + Math.sin(a) * out], a, dry ? -0.35 : 0.22 + t * 0.35, l, n ? 5 : 1, pale(j % 3 ? Lc : Dc), 0.2 + 0.4 * t); // prettier-ignore
    }
    if (n < 3) return;
    const ripe = n > 3,
      top = [[0, h * 0.92, 0, ripe ? 1.05 : 0.7]];
    for (let j = 0; j < 4; j++) top.push([Math.cos(j * 1.57 + i) * 1.7 * thin, h * (0.6 + (j % 2) * 0.12), Math.sin(j * 1.57 + i) * 1.7 * thin, ripe ? 0.72 : 0.45]); // prettier-ignore
    const leafy = mix(Bc, Lc, 0.3);
    top.forEach(([u, v, w, r], n) => {
      // knobs on one another, narrower as they go up
      for (let q = 0; q < 4; q++) {
        const e = r * (0.95 - q * 0.19),
          a = q * 2.4 + n + i;
        M.ball(x + u + Math.cos(a) * r * 0.22, y + v + q * r * 0.72 - r * 0.5, z + w + Math.sin(a) * r * 0.22, e, e * 0.78, e, (t, g) => mul(pale(leafy), 0.62 + t * 0.55 + (((g * 5) | 0) % 2) * 0.1), o); // prettier-ignore
      }
      for (let q = 0; q < (ripe ? 5 : 2); q++) {
        const a = q * 2.1 + i + n,
          t = q / 5,
          k = r * (0.95 - t * 0.5),
          f = [x + u + Math.cos(a) * k, y + v + r * (t * 2.3 - 0.2), z + w + Math.sin(a) * k];
        if (ripe && q % 2) M.ball(f[0], f[1], f[2], 0.17, 0.17, 0.17, Fc, { seg: 4, rows: 3, flat: true, kind: 2, num: 0.12 });
        else M.tri([f[0], f[1] - 0.14, f[2]], [f[0], f[1] + 0.14, f[2]], [x + u + Math.cos(a) * k * 1.7, f[1] + r * 0.5, z + w + Math.sin(a) * k * 1.7], Rc, 2, 0.14, [0, 1, 0]); // prettier-ignore
      }
    });
  };
  const drawn = r => {
    const P = mine(),
      L = row(r * N).map(i => P.b[i]),
      key = L.map(b => (b ? b[0] + step(b) + (b[1] < 1 && b[2] <= 0 ? "d" : b[2] > 0 ? "w" : "") : "-")).join();
    if (rows[r] && rows[r].key === key) return rows[r];
    const M = new B3Mesh();
    M.seed = b3.rnd(11 + r);
    L.forEach((b, c) => {
      const i = r * N + c,
        [x, z] = at(i),
        y = ground(x, z),
        wet = b && b[2] > 0,
        e = mul(rgb(0x7a5138), wet ? 0.6 : 1),
        h = GAP / 2;
      // the ridge: a slope on either side and a top, from the middle of one gap to the middle of the next
      const Y = (u, up) => ground(x + u, z) + up,
        Q = (u, v, up) => [x + u, Y(u, up), z + v];
      M.quad(Q(-h, 2.5, -0.35), Q(h, 2.5, -0.35), Q(h, 1.5, 0.75), Q(-h, 1.5, 0.75), [mul(e, 0.8), mul(e, 0.8), e, e]);
      M.quad(Q(-h, 1.5, 0.75), Q(h, 1.5, 0.75), Q(h, -1.5, 0.75), Q(-h, -1.5, 0.75), mul(e, 1.06));
      M.quad(Q(h, -2.5, -0.35), Q(-h, -2.5, -0.35), Q(-h, -1.5, 0.75), Q(h, -1.5, 0.75), [mul(e, 0.7), mul(e, 0.7), mul(e, 0.9), mul(e, 0.9)]); // prettier-ignore
      if (!c || c === N - 1) {
        const s = c ? 1 : -1,
          E = [Q(s * h, 2.5, -0.35), Q(s * h, 1.5, 0.75), Q(s * h, -1.5, 0.75), Q(s * h, -2.5, -0.35)];
        M.quad(...(c ? [E[0], E[3], E[2], E[1]] : E), mul(e, 0.78));
      }
      for (let q = 0; q < 4; q++)
        M.ball(
          x + (M.seed() - 0.5) * GAP,
          y + 0.72,
          z + (M.seed() - 0.5) * 2.6,
          0.42,
          0.3,
          0.4,
          mul(e, 0.8 + M.seed() * 0.45),
          {
            seg: 5,
            rows: 3,
            flat: true,
          },
        );
      if (b) plant(M, x, y + 0.7, z, b[0], step(b) > 4 ? 4 : step(b), b[1] < 1 && b[2] <= 0, i);
      else M.ball(x, y + 0.72, z, 0.95, 0.12, 0.95, mul(e, 0.55), { seg: 8, rows: 3, flat: true }); // (a hole)
    });
    if (rows[r] && rows[r].m) A.R.drop(rows[r].m);
    return (rows[r] = Object.assign(mesh(M), { key }));
  };
  const frame = () => {
    const P = mine(),
      key = P.line.length + ":" + P.line.map(q => q[0][0]).join("");
    if (rack && rack.key === key) return rack;
    const M = new B3Mesh(),
      [x, z] = FRAME,
      y = ground(x, z),
      W = rgb(0x9a6c46);
    M.seed = b3.rnd(3);
    for (const u of [-15, 0, 15])
      for (const v of [-1.8, 1.8]) M.lathe(x + u, z + v, [[0.5, ground(x + u, z + v) - 0.6], [0.42, y + 14.4]], 7, W); // prettier-ignore
    for (const v of [-1.8, 1.8]) M.box(x, y + 14, z + v, 32, 0.6, 0.6, mul(W, 0.86));
    for (const u of [-15, 0, 15]) M.box(x + u, y + 14.4, z, 0.6, 0.6, 5.4, mul(W, 1.05));
    // a bunch hangs for every one or two that are there
    P.line.slice(0, 32).forEach((q, i) => {
      const u = x - 14 + (i % 16) * 1.86,
        v = z + (i < 16 ? 1.8 : -1.8),
        [Bc, Rc, Lc] = S(q[0])[6].map(rgb);
      M.box(u, y + 12.6, v, 0.14, 1.5, 0.14, rgb(0xe8dcc0), 0, -1);
      for (let j = 0; j < 3; j++)
        M.ball(u + (j % 2 ? 0.2 : -0.16), y + 12.3 - j * 1.05, v, 0.72 - j * 0.12, 0.8, 0.7 - j * 0.1, mul(j ? Bc : mix(Bc, Lc, 0.5), 0.92 - j * 0.05), { seg: 6, rows: 4, flat: true, kind: 2, num: 0.1 }); // prettier-ignore
      leaf(M, [u, y + 12.6, v], i * 2.4, -0.5, 1.6, 3, Lc, 0.2);
    });
    if (rack && rack.m) A.R.drop(rack.m);
    return (rack = Object.assign(mesh(M), { key }));
  };
  const scene = (s, out) => {
    const m = A.st.me,
      eye = s.cam.eye,
      d = Math.hypot(eye[0] - PX, eye[2] - PZ);
    for (const q of drops)
      out.dot([q.p[0], Math.max(q.p[1], H.isles.SEA), q.p[2]], 0.5, q.c, 1 - q.t, { s: q.k, r: q.t * 6 });
    if (AWAY.on || SWIM.under || INDOORS.inside || d > A.afar(900)) return;
    s.world = s.world.slice();
    let made = 0;
    for (let r = 0; r < N; r++) {
      // (no more than two rows are made anew in one picture)
      if (rows[r] && made > 1) s.world.push(rows[r]);
      else {
        const was = rows[r],
          q = drawn(r);
        if (q !== was) made++;
        s.world.push(q);
      }
    }
    s.world.push(frame());
    const cy = ground(...CART),
      thing = (id, n, p, yaw, k) => s.mons.push(H.thing("pt" + id, n, A.b3.trs(p, yaw, [k, k, k])));
    thing("cart", "g_cart", [CART[0], cy - 0.1, CART[1]], 1.75, 1);
    if (who && d < A.afar(600)) s.mons.push(A.bodyOf(who));
    if (H.dark()) out.lamp([CART[0] + 4, cy + 13, CART[1] + 3], 30, [1.5, 1.05, 0.5], 1);
    if (d > A.afar(420)) return;
    if (here())
      goods.forEach((q, i) => {
        const y = ground(q.x, q.z),
          k = size(q),
          [up, turn, more] = COUNTER.lift(q),
          t = H.thing("ptw" + i, q.id, A.b3.trs([q.x, y + 3.1 + up, q.z], q.yaw + turn, [k * more, k * more, k * more])); // prettier-ignore
        thing("crate" + i, "i_crate", [q.x, y - 0.1, q.z], q.yaw, 0.9);
        if (q.strain) Object.assign(t, GREEN.painted(q.id, q.strain));
        s.mons.push(t);
      });
    // what is ready glints, a few at a time
    mine().b.forEach((b, i) => {
      if (!b || b[1] < 1) return;
      const u = (T * 0.35 + i * 0.619) % 1.6,
        [x, z] = at(i);
      if (u < 1)
        out.dot([x + Math.sin(i * 5) * 1.5, ground(x, z) + 5 + ((i * 7) % 6), z + Math.cos(i * 5) * 1.5], 0.8 * Math.sin(u * Math.PI), rgb(S(b[0])[6][4]), 0.95, { s: 2, add: 0.7 }); // prettier-ignore
    });
    if (busy && busy.what === "water") s.mons.push(GREEN.canOf(m, s));
  };
  const tags = () => {
    const m = A.st.me;
    if (!here() || BUGS.on || COUNTER.on) {
      for (const p of plates) p.el.remove();
      plates = [];
    } else if (goods.length && plates.length !== goods.length && Math.hypot(m.x - STAND[0], m.z - STAND[1]) < 60) {
      for (const p of plates) p.el.remove();
      plates = goods.map(q => {
        const el = H.el("div", "tag price jars");
        document.getElementById("says").append(el);
        return { q, el, b: { x: q.x, y: ground(q.x, q.z) + 10, z: q.z, up: 0 }, far: 46, i: 1 };
      });
    }
    for (const p of plates) {
      const t = p.q.n + " jars";
      if (p.t !== t) p.el.textContent = p.t = t;
    }
    const c = Math.round((m.x + Math.sin(m.yaw) * 2.2 - PX) / GAP + (N - 1) / 2),
      r = Math.round((m.z + Math.cos(m.yaw) * 2.2 - PZ) / GAP + (N - 1) / 2),
      b = here() && !BUGS.on && c >= 0 && c < N && r >= 0 && r < N && mine().b[r * N + c];
    if (!b) {
      if (face) (face.el.remove(), (face = null));
      return plates;
    }
    if (!face) {
      const el = H.el("div", "tag grows");
      document.getElementById("says").append(el);
      face = { el, b: { x: 0, y: 0, z: 0, up: 0 }, far: 40, i: 1 };
    }
    const [x, z] = at(r * N + c),
      left = Math.max(
        1,
        Math.ceil(((1 - b[1]) * S(b[0])[2]) / (fast * (H.visiting() ? 1 : G().own.g_compost ? 1.2 : 1))),
      ),
      t = nm(b[0]) + (b[1] >= 1 ? ", ready" : b[2] <= 0 ? ", thirsty" : ", " + left + " min");
    Object.assign(face.b, { x, z, y: ground(x, z) + 4 + TALL[Math.min(4, step(b))] });
    if (face.t !== t) face.el.textContent = face.t = t;
    return [...plates, face];
  };
  return {
    start: h => {
      // (asked through and not copied: what there is of S may be another one later)
      H = Object.create(h);
      if (!H.ask) H.ask = H.tell = () => {};
      H.home = () => !!h.g.isle && h.g.isle.id === "hearth";
      A = h.api;
      seen = sum = who = null;
      goods = [];
      todo = [];
    },
    tick,
    scene,
    offer,
    tags,
    asked,
    heard,
    said,
    left: () => (sum = null),
    mine,
    get who() {
      return who;
    },
    set fast(v) {
      fast = v;
    },
  };
})();
