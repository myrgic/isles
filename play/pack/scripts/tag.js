// Tag: at any flag on any island, with those who live there and whoever is over. Somebody is it, whoever they touch is it next, and after a minute and a quarter whoever was it for the shortest time has won.
// G is the game as everybody has it: {n, x, z: the flag, ph: "wait" | "go" | "done", t: what is left of that, it, P: [who plays], T: {who: how long they were it}, safe: who can't be touched just now}. Who somebody is: a player's number (together.js), or "b" and the number of a friend who lives there. The host's page has the say. Whoever is it says themselves whom they touch, for on their own page they are where they are; for friends who live there the host's page does. "tag" on the line. isles.js calls start, tick, drive, scene, and asks holds(b). Author: wingnut.
"use strict";
const TAG = (() => {
  const FIELD = 92,
    SECS = 75,
    WAIT = 6,
    MOST = 6,
    TAU = Math.PI * 2,
    REACH = 5.4,
    rnd = (a, b) => a + Math.random() * (b - a),
    one = L => L[(Math.random() * L.length) | 0];
  let H = null,
    A = null,
    T = 0,
    G = null,
    told = 0,
    still = 0, // (just caught: a moment to get one's breath)
    bar = null,
    seen = "",
    asked = 0,
    wet = 0,
    legs = new Map(); // how those who live there run: {a: which way, next, tired}
  const me = () => TOGETHER.id,
    host = () => !TOGETHER.visiting(),
    body = q => (typeof q === "string" ? (host() ? A.st.herd.find(b => "b" + b.id === q) : TOGETHER.living(+q.slice(1))) : q === me() ? A.st.me : (TOGETHER.people.get(q) || {}).b), // prettier-ignore
    called = q => {
      if (q === me()) return "You";
      if (typeof q !== "string") return TOGETHER.who(q);
      const b = body(q);
      return b ? H.name(b.name) : "Somebody";
    },
    mineIn = () => !!G && G.P.includes(me()),
    goes = () => !!G && G.ph === "go";
  const share = () => {
    if (!TOGETHER.on() || !host()) return;
    told = 1;
    TOGETHER.send({ t: "tag", S: G && Object.assign({}, G, { t: +G.t.toFixed(1), T: Object.fromEntries(Object.entries(G.T).map(([k, v]) => [k, +v.toFixed(1)])) }) }); // prettier-ignore
  };

  // ---- the host's page
  const begin = (i, x, z) => {
    if (G && G.ph !== "done") return;
    // (a flag on the beach: the field lies further in, or half of it would be sea)
    const isle = H.isles.at(x, z, 1.4),
      off = isle ? Math.hypot(x - isle.x, z - isle.z) : 0,
      most = isle ? Math.max(0, isle.r * 0.98 - FIELD) : 0;
    if (off > most) {
      x = isle.x + ((x - isle.x) / off) * most;
      z = isle.z + ((z - isle.z) / off) * most;
    }
    const P = [i];
    for (const b of A.st.herd
      .filter(
        b =>
          !b.guest &&
          !b.held &&
          !b.talk &&
          !b.fishing &&
          !b.rider &&
          !b.inn &&
          !b.fly &&
          !b.deck &&
          b.name !== "duke" &&
          b.K.legs !== false &&
          !H.g.crew.includes(b) &&
          Math.hypot(b.x - x, b.z - z) < 190,
      ) // prettier-ignore
      .sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))
      .slice(0, 3)) {
      P.push("b" + b.id);
      b.path = b.then = b.job = null;
      b.stop = true;
    }
    G = { n: Date.now() % 1e6, x, z, ph: "wait", t: WAIT, it: null, P, T: {}, safe: null };
    legs.clear();
    share();
  };
  const join = i => {
    if (!G || G.ph !== "wait" || G.P.includes(i)) return;
    // (a friend who lives there makes room)
    if (G.P.length >= MOST)
      G.P.splice(
        G.P.findIndex(q => typeof q === "string"),
        1,
      );
    G.P.push(i);
    share();
  };
  const got = (by, who) => {
    if (!goes() || G.it !== by || who === by || !G.P.includes(who) || (G.safe && G.safe[0] === who)) return;
    G.it = who;
    G.safe = [by, 2.6];
    share();
    changed();
  };
  const leaves = i => {
    if (!G || !G.P.includes(i)) return;
    G.P = G.P.filter(q => q !== i);
    if (G.P.length < 2 || !G.P.some(q => typeof q !== "string")) G = null;
    else if (G.it === i) G.it = one(G.P);
    share();
  };
  // somebody who lives there, running: after somebody, or away from whoever is it. They go round what stands about, get a little out of breath, and don't leave the field
  const runs = (b, q, dt) => {
    const L = legs.get(q) || { a: b.yaw, next: 0, puff: 1 };
    legs.set(q, L);
    const it = G.it === q,
      foe = it ? L.after && body(L.after) : body(G.it);
    if (it && (!foe || (L.next -= dt) < 0)) {
      L.next = rnd(2, 4);
      // (whoever is nearest, and now and then somebody else)
      const O = G.P.filter(p => p !== q && !(G.safe && G.safe[0] === p) && body(p)).sort((p, r) => Math.hypot(body(p).x - b.x, body(p).z - b.z) - Math.hypot(body(r).x - b.x, body(r).z - b.z)); // prettier-ignore
      L.after = Math.random() < 0.8 ? O[0] : one(O);
    }
    if (!foe) return A.go(b, 0, 0, false, dt);
    const dx = foe.x - b.x,
      dz = foe.z - b.z,
      l = Math.hypot(dx, dz) || 1,
      far = Math.hypot(b.x - G.x, b.z - G.z);
    let want = Math.atan2(dx, dz),
      v = 0;
    if (it) v = 38.5;
    else if (l < 46) {
      // away, and rather along the edge than into it
      want += Math.PI;
      if (far > FIELD * 0.72) {
        const home = Math.atan2(G.x - b.x, G.z - b.z);
        want += A.turn(home - want) * Math.min(1, (far - FIELD * 0.72) / (FIELD * 0.2)) * 0.75;
      }
      v = 41;
    } else if (l > 70 && Math.random() < dt * 0.3) A.strike(b, one(["wave", "cheer", "dance"]));
    // (nobody runs flat out for long)
    L.puff = Math.max(0, Math.min(1, L.puff + dt * (v ? -0.13 : 0.35)));
    v *= 0.82 + 0.18 * L.puff;
    if (b.act && v) {
      b.act = "";
      b.actK = 0;
    }
    if (!v) return A.go(b, 0, 0, false, dt);
    const free = a => {
      const x = b.x + Math.sin(a) * 6,
        z = b.z + Math.cos(a) * 6;
      return !A.blocked(b, x, z) && !A.blocked(b, b.x + Math.sin(a) * 2.5, b.z + Math.cos(a) * 2.5) && H.isles.h(x, z) > 0.4 && Math.hypot(x - G.x, z - G.z) < FIELD; // prettier-ignore
    };
    let a = want;
    for (const o of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3]) {
      const s = o * (L.side || 1);
      if (free(want + s)) {
        a = want + s;
        if (o) L.side = Math.sign(s);
        break;
      }
    }
    b.yaw += A.turn(a - b.yaw) * (1 - Math.exp(-dt * 9));
    b.want = b.yaw;
    const x = b.x + Math.sin(b.yaw) * v * dt,
      z = b.z + Math.cos(b.yaw) * v * dt;
    if (!A.blocked(b, x, z) && H.isles.h(x, z) > 0.2) {
      b.x = x;
      b.z = z;
    } else b.yaw += L.side ? L.side * dt * 5 : dt * 5;
    b.y = A.high(b.x, b.z, b.y);
    b.amp += (1 - b.amp) * Math.min(1, dt * 9);
    b.run += (1 - b.run) * Math.min(1, dt * 7);
    A.tread(b, v * dt, dt);
  };
  const live = (b, dt) => {
    const q = "b" + b.id;
    A.settle(b, dt);
    A.leaping(b, dt);
    if (G.ph === "wait") {
      // (to the flag, each to a place of their own)
      const a = (G.P.indexOf(q) / G.P.length) * TAU,
        x = G.x + Math.sin(a) * 13,
        z = G.z + Math.cos(a) * 13,
        l = Math.hypot(x - b.x, z - b.z);
      if (l > 3) {
        const v = Math.min(42, Math.max(18, l / Math.max(0.6, G.t - 0.8)));
        b.yaw = b.want = Math.atan2(x - b.x, z - b.z);
        const u = b.x + Math.sin(b.yaw) * v * dt,
          w = b.z + Math.cos(b.yaw) * v * dt;
        if (!A.blocked(b, u, w)) [b.x, b.z] = [u, w];
        else A.go(b, x - b.x, z - b.z, true, dt);
        b.y = A.high(b.x, b.z, b.y);
        b.amp = 1;
        b.run += (1 - b.run) * Math.min(1, dt * 7);
        A.tread(b, v * dt, dt);
      } else {
        A.go(b, 0, 0, false, dt);
        b.want = Math.atan2(G.x - b.x, G.z - b.z);
        b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 6);
      }
      return;
    }
    if (G.ph === "done" || (G.it === q && G.pause > 0)) return A.go(b, 0, 0, false, dt);
    runs(b, q, dt);
  };
  const holds = b => !!G && host() && G.P.includes("b" + b.id);

  // ---- on every page: what has changed, said and heard
  const SAID = {
    caught: ["Oh no. It's me.", "That was my tail! That doesn't count!", "Right. RIGHT.", "I let you."],
    glad: ["Can't catch me!", "Too slow!", "Over here! No, over HERE."],
  };
  const changed = () => {
    if (!G) return;
    const k = G.n + G.ph + G.it;
    if (k === seen) return;
    const was = seen;
    seen = k;
    const b = G.it !== null && body(G.it);
    if (G.ph === "go") {
      if (!was.startsWith(G.n + "go")) {
        SOUND.whistle(G.x, G.z);
        SOUND.prize();
      } else SOUND.thud(0.9);
      if (G.it === me()) {
        still = 0.8;
        H.toast("Touch somebody.", "You're it!");
        SOUND.sad();
      }
      if (b) {
        for (let i = 0; i < 16; i++) puffs.push({ p: [b.x + rnd(-2, 2), b.y + rnd(3, 12), b.z + rnd(-2, 2)], v: [rnd(-9, 9), rnd(4, 14), rnd(-9, 9)], t: 0, l: rnd(0.4, 0.9) }); // prettier-ignore
        if (host() && typeof G.it === "string") {
          G.pause = 0.9;
          if (Math.random() < 0.7) H.say(b, H.fresh(SAID.caught));
        }
        if (host() && G.safe && typeof G.safe[0] === "string" && Math.random() < 0.6 && body(G.safe[0])) H.say(body(G.safe[0]), H.fresh(SAID.glad)); // prettier-ignore
      }
    } else if (G.ph === "done") over();
  };
  const table = () => G.P.map(q => [G.T[q] || 0, q]).sort((a, b) => a[0] - b[0]);
  const over = () => {
    const L = table();
    SOUND.whistle(G.x, G.z);
    if (host()) for (const [i, [, q]] of L.entries()) if (typeof q === "string" && body(q)) A.strike(body(q), i ? "wave" : "cheer"); // prettier-ignore
    if (!mineIn()) return;
    const at = L.findIndex(q => q[1] === me()),
      S = (H.S.tag = H.S.tag && typeof H.S.tag === "object" ? H.S.tag : { won: 0, played: 0 });
    S.played++;
    if (at === 0) {
      S.won++;
      SOUND.prize();
      A.strike(A.st.me, "cheer");
      H.wish("Never it for long");
    }
    H.earn([24, 14, 8][at] || 5, A.st.me);
    if (host()) for (const [, q] of L) if (typeof q === "string" && body(q)) H.bond(A.st.me, body(q), 2);
    H.toast(L.map(([t, q], i) => i + 1 + ". " + called(q) + ", " + Math.round(t) + " s").join("  ·  "), at === 0 ? "You won" : called(L[0][1]) + " won"); // prettier-ignore
    H.log(
      "Played tag: " + (at === 0 ? "won." : "came in " + ["", "second", "third", "fourth", "fifth", "sixth"][at] + "."),
    );
    H.keep();
  };
  let puffs = [];
  const tick = dt => {
    T += dt;
    for (const q of puffs) {
      q.t += dt;
      q.v[1] -= 24 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    puffs = puffs.filter(q => q.t < q.l);
    still = Math.max(0, still - dt);
    show();
    if (!G) return;
    G.t -= dt;
    if (G.pause > 0) G.pause -= dt;
    if (G.safe && (G.safe[1] -= dt) <= 0) G.safe = null;
    const m = A.st.me;
    if (goes() && G.it !== null) G.T[G.it] = (G.T[G.it] || 0) + dt;
    // whom I touch, if I am it
    if (goes() && G.it === me() && !still)
      for (const q of G.P) {
        const b = q !== me() && !(G.safe && G.safe[0] === q) && body(q);
        if (b && !(b.up > 2.4) && Math.hypot(b.x - m.x, b.z - m.z) < REACH && Math.abs((b.y || 0) - m.y) < 9) {
          if (host()) got(me(), q);
          else if (T - asked > 0.5) {
            asked = T;
            TOGETHER.send({ t: "tag", a: "got", q });
          }
          break;
        }
      }
    // (the sea is no place to hide)
    wet = goes() && mineIn() && SWIM.on && G.it !== me() ? wet + dt : 0;
    if (wet > 1.5) {
      wet = 0;
      H.toast("Nobody can catch you in there.", "Out of the water!");
      if (host()) got(G.it, me());
      else TOGETHER.send({ t: "tag", a: "wet" });
    }
    // (whoever goes off in a boat, on the dragon or for a swim is out of it)
    if (mineIn() && (H.g.aboard || WYRM.up || AWAY.on || Math.hypot(m.x - G.x, m.z - G.z) > FIELD + 90)) {
      if (host()) leaves(me());
      else TOGETHER.send({ t: "tag", a: "out" });
      if (!G) return;
      if (!host()) G.P = G.P.filter(q => q !== me());
      H.toast("You've run off the field.", "Out");
    }
    if (!host()) {
      if (G.t < -4) G = null;
      return;
    }
    if (goes() && typeof G.it === "string" && !(G.pause > 0)) {
      const b = body(G.it);
      if (!b) leaves(G.it);
      else
        for (const q of G.P) {
          const o = q !== G.it && !(G.safe && G.safe[0] === q) && body(q);
          // (a leap at the right moment saves one)
          if (o && Math.hypot(b.x - o.x, b.z - o.z) < REACH - 0.6 && !(o.up > 2.4)) {
            got(G.it, q);
            break;
          }
        }
    }
    if (!G) return;
    if (G.t <= 0) {
      if (G.ph === "wait") {
        if (G.P.length < 2) {
          H.toast("There's nobody about to play with.", "Tag");
          G = null;
          share();
          return;
        }
        Object.assign(G, { ph: "go", t: SECS, it: one(G.P), T: {}, safe: null, pause: 1.2 });
      } else if (G.ph === "go") Object.assign(G, { ph: "done", t: 4, safe: null });
      else G = null;
      share();
      changed();
      if (!G) return;
    }
    changed();
    if (TOGETHER.on() && (told -= dt) < 0) share();
  };
  const show = () => {
    const on = !!G && G.ph !== "done" && (mineIn() || Math.hypot(A.st.me.x - G.x, A.st.me.z - G.z) < FIELD + 40);
    if (!bar) {
      if (!on) return;
      bar = H.el("div", "tagbar");
      bar.setAttribute("role", "status");
      document.body.append(bar);
    }
    bar.hidden = !on;
    if (!on) return;
    const s = Math.max(0, Math.ceil(G.t)),
      t = G.ph === "wait" ? "Tag in " + s : (G.it === me() ? "You're it!" : called(G.it) + " is it") + "  " + ((s / 60) | 0) + ":" + String(s % 60).padStart(2, "0"); // prettier-ignore
    if (bar.textContent !== t) bar.textContent = t;
    bar.classList.toggle("me", goes() && G.it === me());
  };
  // caught: a moment of standing there
  const drive = dt => {
    if (!still || !goes()) return false;
    A.go(A.st.me, 0, 0, false, dt);
    return true;
  };
  const start = p => {
    if (host()) begin(me(), p.x, p.z);
    else TOGETHER.send({ t: "tag", a: "start", q: [p.x, p.z] });
    SOUND.whistle(p.x, p.z);
  };
  const offer = () => {
    if (!G || G.ph !== "wait" || mineIn() || Math.hypot(A.st.me.x - G.x, A.st.me.z - G.z) > 150) return null;
    return ["Join the game of tag", () => (host() ? join(me()) : TOGETHER.send({ t: "tag", a: "join" }))];
  };
  const scene = (s, o) => {
    for (const q of puffs) o.dot(q.p, 0.8, [1, 0.6, 0.3], 1 - q.t / q.l, { s: 2, add: 0.6 });
    if (!G || AWAY.on) return;
    const e = s.cam && s.cam.eye ? s.cam.eye : [G.x, 0, G.z];
    if (Math.hypot(e[0] - G.x, e[2] - G.z) > 330) return;
    // the edge of the field
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * TAU + T * 0.02,
        x = G.x + Math.sin(a) * FIELD,
        z = G.z + Math.cos(a) * FIELD,
        y = H.isles.h(x, z);
      if (y > -1)
        o.dot([x, Math.max(y, H.isles.SEA) + 0.5, z], 0.8, k % 2 ? [1, 0.85, 0.35] : [1, 1, 1], 0.8, { s: 1 });
    }
    if (G.it === null || G.ph !== "go") return;
    const b = body(G.it);
    if (!b) return;
    // whoever is it can be told from anywhere: a light over them, and a ring at their feet
    const h = (b.size || 16) + 5 + Math.sin(T * 5) * 0.8,
      y = b.y + (b.up || 0);
    o.dot([b.x, y + h, b.z], 2.3, [1, 0.42, 0.25], 1, { s: 2, add: 0.4 });
    o.dot([b.x, y + h, b.z], 5, [1, 0.5, 0.2], 0.45, { s: 0, add: 1 });
    o.line([b.x, y + h + 2, b.z], [b.x, y + h + 26, b.z], 1.6, [1, 0.55, 0.25], 0.35, 1);
    o.dot([b.x, b.y + 0.35, b.z], 4.4 + 0.4 * Math.sin(T * 6), [1, 0.45, 0.25], 0.95, { s: 6, lie: 1 });
    o.lamp([b.x, y + 9, b.z], 24, [1.5, 0.6, 0.3], 0.8);
    if (G.safe) {
      const f = body(G.safe[0]);
      if (f) o.dot([f.x, f.y + 0.35, f.z], 3.6, [0.5, 0.9, 1], 0.7, { s: 6, lie: 1 });
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      G = null;
    },
    play: start,
    tick,
    drive,
    scene,
    offer,
    holds,
    live,
    heard: (i, m) => {
      if (
        m.a === "start" &&
        Array.isArray(m.q) &&
        m.q.length === 2 &&
        m.q.every(v => Number.isFinite(v) && Math.abs(v) < B3_ISLES.FAR)
      )
        begin(i, m.q[0], m.q[1]); // prettier-ignore
      else if (m.a === "join") join(i);
      else if (m.a === "got" && (typeof m.q === "string" || Number.isInteger(m.q))) got(i, m.q);
      else if (m.a === "wet" && G) got(G.it, i);
      else if (m.a === "out") leaves(i);
    },
    told: m => {
      const S = m.S;
      if (S === null) return void (G = null);
      const who = q => Number.isInteger(q) || (typeof q === "string" && /^b\d{1,9}$/.test(q));
      if (!S || ![S.n, S.x, S.z, S.t].every(Number.isFinite) || !["wait", "go", "done"].includes(S.ph) || !Array.isArray(S.P) || S.P.length > MOST || !S.P.every(who) || !(S.it === null || who(S.it))) return; // prettier-ignore
      const T1 = {};
      for (const q of S.P) if (S.T && Number.isFinite(S.T[q])) T1[q] = S.T[q];
      G = { n: S.n, x: S.x, z: S.z, ph: S.ph, t: S.t, it: S.it, P: S.P, T: T1, safe: Array.isArray(S.safe) && who(S.safe[0]) && Number.isFinite(S.safe[1]) ? [S.safe[0], S.safe[1]] : null }; // prettier-ignore
      changed();
    },
    gone: i => host() && leaves(i),
    reset: () => (G = null),
    get on() {
      return mineIn() && G.ph !== "done";
    },
    get state() {
      return G;
    },
  };
})();
