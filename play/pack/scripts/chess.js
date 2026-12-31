// The chess garden on Loose End: a board in the grass, thirty-two pieces as high as one's knee, and Rook, who lives beside it and plays whoever comes. A friend who is over can take the other side, or watch. The rules and Rook's thinking are chessrules.js, the pieces tools/blender/chess.py. Everything is out there: one touches a piece and then a square.
// G is the game as everybody has it: {n: which game, w, b: who sits there (a number of together.js; ROOK), L: the moves so far, [from, to]}. The host's page has the say: whoever is over asks ("chess"), it looks whether that is allowed and tells everybody the whole of it. Each page plays the moves again by itself, which is what makes them move.
// In the save: S.chess {level: how hard Rook tries (0 to 3), won, lost, drawn, kept: a game one got up from}. Author: wingnut.
"use strict";
const CHESS = (() => {
  Object.assign(HD_MONS, HD_CHESS);
  for (const n in HD_CHESS) {
    MON_FACE[n] = HD_CHESS[n].face;
    MON_STANCE[n] = HD_CHESS[n].stance;
  }
  const C = CHESSRULES,
    ROOK = -1,
    SQ = 6,
    HALF = SQ * 4,
    // how high each stands, for a finger to find it
    TALLS = { P: 6.5, R: 7.5, N: 8.5, B: 9.5, Q: 10.5, K: 12 },
    NAMES = { P: "pawn", R: "rook", N: "knight", B: "bishop", Q: "queen", K: "king" },
    { add, sub, mul, dot, cross, norm, len, mix, smooth } = b3,
    rnd = (a, b) => a + Math.random() * (b - a),
    one = L => L[(Math.random() * L.length) | 0];
  // (a palette has its colours the other way round)
  const ink = c => ((c & 255) << 16) | (c & 0xff00) | (c >> 16);
  let W3 = null,
    H = null,
    A = null,
    T = 0,
    M = null, // the middle of the board: {x, y, z, w: which way white sits}
    G = null,
    P = null, // the position
    can = [],
    is = "",
    men = [], // what stands on it, and beside it: {q, at, x, z, y, from, t, l, gone}
    way = [], // moves still to be shown
    pick = -1, // the square that was touched
    cur = -1, // (with keys: the square one is at)
    last = null,
    mind = null, // Rook's thinking
    waits = 0,
    seat = "", // the side I sit at: "w", "b", or "" (I look on, or am not here)
    cam = null,
    done = 0,
    mesh = null,
    dark = null,
    told = 0;
  const bits = [];
  const mine = () => {
      const q = H.S.chess && typeof H.S.chess === "object" && !Array.isArray(H.S.chess) ? H.S.chess : (H.S.chess = {});
      for (const k of ["level", "won", "lost", "drawn"]) if (!Number.isFinite(q[k])) q[k] = 0;
      return q;
    },
    me = () => TOGETHER.id,
    // (whoever plays as Rook has Wingnut across the board)
    foe1 = () => (A.st.me.name === "rook" ? "wingnut" : "rook"),
    rook = () => A.st.herd.find(b => b.name === foe1() && !b.guest) || A.st.herd.find(b => b.name === foe1()),
    who = i => (i === ROOK ? H.cap(H.name(foe1())) : i === me() ? "You" : TOGETHER.who(i)),
    live = () => G && !["mate", "stale", "draw"].includes(is),
    turn = () => (P ? G[P.turn] : null),
    say = (L, k = 1) => {
      const b = rook();
      if (b && Math.random() < k && Math.hypot(A.st.me.x - b.x, A.st.me.z - b.z) < 160) H.say(b, H.fresh(L));
    };
  // ---- where things are. u: across, from white's left; v: from the far side to white's
  const place = (u, v) => [
      M.x + Math.cos(M.w) * u + Math.sin(M.w) * v,
      M.y,
      M.z - Math.sin(M.w) * u + Math.cos(M.w) * v,
    ],
    square = i => place(((i & 7) - 3.5) * SQ, ((i >> 3) - 3.5) * SQ),
    spot = c => place(0, (c === "w" ? 1 : -1) * (HALF + 11));
  const find = () => {
    const i = H.isles.L.find(q => q.id === "loose");
    if (!i) return null;
    const [x, z] = B3_MORE.spotOn(i, PLAN.loose.CHESS);
    // (as high as the highest of the ground under it: nothing comes up through a corner)
    const w = Math.atan2(i.x - x, i.z - z),
      R = HALF + 2.6;
    let y = A.high(x, z);
    for (let a = -1; a <= 1; a += 0.2)
      for (let b = -1; b <= 1; b += 0.2)
        y = Math.max(
          y,
          H.isles.h(x + R * (Math.cos(w) * a + Math.sin(w) * b), z + R * (Math.cos(w) * b - Math.sin(w) * a)),
        );
    return { x, z, y: y + 0.12, w, i };
  };

  // ---- the game. On the page that has the say
  const fresh = (w, b, n) => ({ n, w, b, L: [] });
  const share = () => TOGETHER.on() && !TOGETHER.visiting() && TOGETHER.send({ t: "chess", S: G });
  const host = (i, a, q) => {
    const side = G && (G.w === i ? "w" : G.b === i ? "b" : "");
    if (a === "sit") {
      if (side) return;
      const kept = mine().kept;
      if (!G || (G.w === ROOK && G.b === ROOK)) {
        G = kept && !TOGETHER.people.size && Array.isArray(kept.L) ? { n: Date.now() % 1e6, w: kept.c === "b" ? ROOK : i, b: kept.c === "b" ? i : ROOK, L: kept.L } : fresh(i, ROOK, Date.now() % 1e6); // prettier-ignore
        delete mine().kept;
      }
      // (Rook gives his place to a friend, and they begin anew)
      else if (G.b === ROOK) G = fresh(G.w, i, G.n + 1);
      else if (G.w === ROOK) G = fresh(i, G.b, G.n + 1);
      else return;
    } else if (!side) return;
    else if (a === "go") {
      if (!live() || P.turn !== side || !Array.isArray(q)) return;
      const m = C.moves(replay(G.L)).find(m => m.from === q[0] && m.to === q[1]);
      if (!m) return;
      G = Object.assign({}, G, { L: [...G.L, [m.from, m.to]] });
    } else if (a === "back") {
      if (G[C.other(side)] !== ROOK || G.L.length < 2) return;
      const n = P.turn === side ? 2 : 1;
      G = Object.assign({}, G, { L: G.L.slice(0, -n) });
    } else if (a === "again") {
      // (the other way round)
      if (!live()) G = fresh(G.b, G.w, G.n + 1);
    } else if (a === "up") {
      const foe = G[C.other(side)];
      if (i === me() && foe === ROOK && live() && G.L.length > 1) mine().kept = { L: G.L, c: side };
      G = foe === ROOK ? null : Object.assign({}, G, { [side]: ROOK });
      H.keep();
    }
    took();
    share();
  };
  const ask = (a, q) => (TOGETHER.visiting() ? TOGETHER.send({ t: "chess", a, q }) : host(me(), a, q));
  const replay = L => {
    let p = C.start();
    for (const [f, t] of L) {
      const m = C.moves(p).find(m => m.from === f && m.to === t);
      if (!m) break;
      p = C.play(p, m);
    }
    return p;
  };
  // the same on every page: what is there now, and what of it is still to be shown
  let shownN = null,
    shownL = 0;
  const took = () => {
    mind = null;
    waits = 0.7;
    pick = -1;
    if (!G) {
      if (shownN !== null) set(C.start());
      P = null;
      is = "";
      shownN = null;
      shownL = 0;
      way = [];
      last = null;
      return;
    }
    if (shownN !== G.n || G.L.length < shownL || G.L.length > shownL + 2) {
      way = [];
      const old = Math.max(0, G.L.length - 1);
      set(replay(G.L.slice(0, shownN === G.n ? G.L.length : old)));
      shownN = G.n;
      shownL = shownN === G.n && men.done !== undefined ? men.done : old;
      last = G.L[shownL - 1] || null;
      done = 0;
    }
    P = replay(G.L);
    can = C.moves(P);
    is = C.state(P);
    while (shownL < G.L.length) way.push(G.L[shownL++]);
    const s = G.w === me() ? "w" : G.b === me() ? "b" : "";
    if (s !== seat && on) sit(s);
  };
  const set = p => {
    men = [];
    men.pos = p;
    p.b.forEach((q, i) => {
      if (!q) return;
      const s = square(i);
      men.push({ q, at: i, x: s[0], z: s[2], y: 0, turn: 0, tip: 0 });
    });
    // (what is missing stands beside the board already)
    for (const c of ["w", "b"]) {
      const all = { P: 8, R: 2, N: 2, B: 2, Q: 1, K: 1 };
      for (const q of p.b) if (q && q[0] === c) all[q[1]]--;
      for (const k in all) for (let n = 0; n < all[k]; n++) aside({ q: c + k, at: -1, y: 0, turn: 0, tip: 0 }, true);
    }
  };
  // what has been taken stands beside the board, on the side of whoever took it
  const aside = (o, now) => {
    const c = C.other(o.q[0]),
      n = men.filter(q => q !== o && q.at < 0 && q.q[0] === o.q[0]).length,
      s = c === "w" ? 1 : -1,
      p = place(s * (HALF + 5.5 + (n > 7 ? 4.6 : 0)), s * (HALF - 3 - (n % 8) * 5));
    o.at = -1;
    if (now) {
      [o.x, , o.z] = p;
      men.push(o);
    } else Object.assign(o, { from: [o.x, o.z], to: [p[0], p[2]], t: 0, l: 0.75, up: 15 });
  };

  // ---- a move, as it looks
  const show1 = ([f, t]) => {
    const p = men.pos,
      m = C.moves(p).find(m => m.from === f && m.to === t);
    if (!m) return void set((men.pos = replay(G ? G.L : [])));
    const o = men.find(q => q.at === m.from),
      s = square(m.to),
      far = Math.hypot(s[0] - o.x, s[2] - o.z);
    if (m.takes) {
      const v = men.find(q => q.at === m.on);
      if (v) v.falls = 0.32;
    }
    const slide = m.piece !== "N";
    Object.assign(o, {
      at: m.to,
      from: [o.x, o.z],
      to: [s[0], s[2]],
      t: 0,
      l: 0.34 + far * 0.008,
      up: slide ? 2.6 : 9,
      m,
    });
    if (m.castle) {
      const r = men.find(q => q.at === m.castle[0]),
        e = square(m.castle[1]);
      Object.assign(r, { at: m.castle[1], from: [r.x, r.z], to: [e[0], e[2]], t: -0.18, l: 0.5, up: 10 });
    }
    last = [f, t];
    men.pos = C.play(p, m);
    const st = C.state(men.pos),
      by = p.turn;
    setTimeout(() => after(m, st, by), 420);
  };
  const TALK = {
    begin: ["White moves first. Take your time. I've got a whole tower of it.", "Ah, company. Mind the bishops, they don't look where they're going.", "You move the small ones, I'll move the large ones. That's a joke. Mostly."], // prettier-ignore
    think: ["Hm.", "Processing. That's just what I say when I'm thinking.", "I see three ways. I don't like two of them.", "A raven never forgets a square."], // prettier-ignore
    take: [
      "Thank you. I'll put it over here with the others.",
      "That one had it coming.",
      "Click. Sorry. That's my happy sound.",
    ],
    lose: [
      "Oh! You were looking at that all along.",
      "That was a good one. I was fond of it.",
      "Noted. Filed under 'ow'.",
    ],
    tower: ["Not the rook! That's family.", "You took a rook. I'm not upset. My lamp always does that."],
    check: ["Check. Politely.", "Check. Your king might like a walk."],
    checked: ["Check? Already?", "I did see that. A moment after you did."],
    won: ["Checkmate. You made me work for it. Again?", "And that's mate. Same squares tomorrow?"],
    lost: [
      "Mate! Well played. I'll have to try a little harder next time.",
      "I'm mated. Beautifully. My crown's gone all crooked.",
    ],
    drawn: ["A draw. Nobody has to tidy up alone.", "Even. I like even. It's a very square number."],
    back: ["We'll say that never happened.", "Backwards, then. I can do backwards."],
  };
  const after = (m, st, by) => {
    if (!G) return;
    const solo = G.w === ROOK || G.b === ROOK,
      his = G[by] === ROOK;
    if (m.takes) {
      SOUND.clink();
      if (solo) say(his ? TALK.take : m.takes === "R" ? TALK.tower : TALK.lose, m.takes === "P" ? 0.25 : 0.8);
    } else SOUND.thud(0.5);
    if (m.turns) {
      SOUND.chimes();
      const s = square(m.to);
      for (let k = 0; k < 26; k++) bits.push({ p: [s[0], s[1] + 3, s[2]], v: [rnd(-8, 8), rnd(6, 20), rnd(-8, 8)], t: 0, l: rnd(0.6, 1.3), c: [1, 0.85, 0.4] }); // prettier-ignore
    }
    if (st === "check") {
      SOUND.chime();
      const b = rook(),
        foe = G[C.other(by)];
      if (solo) say(his ? TALK.check : TALK.checked);
      else if (on) H.toast(foe === me() ? "Your king is under fire." : "", "Check");
      if (b && !solo) A.strike(b, "think");
    } else if (["mate", "stale", "draw"].includes(st)) over(st, by);
  };
  const over = (st, by) => {
    done = 1e-3;
    const b = rook(),
      S = mine(),
      won = st === "mate" && seat === by,
      lost = st === "mate" && seat && seat !== by,
      foe = seat && G[C.other(seat)];
    if (st === "mate") {
      const k = men.find(q => q.q === C.other(by) + "K");
      if (k) k.falls = 0.5;
      k && (k.stays = 1);
    }
    if (G.w === ROOK || G.b === ROOK) say(st !== "mate" ? TALK.drawn : G[by] === ROOK ? TALK.won : TALK.lost);
    if (b) A.strike(b, st === "mate" && G[by] === ROOK ? "cheer" : "wave");
    if (!seat) return;
    const how = won ? "won" : lost ? "lost" : "drawn";
    S[how]++;
    H.log(
      (won ? "Won" : lost ? "Lost" : "Drew") +
        " a game of chess against " +
        who(foe) +
        ", in " +
        Math.ceil(G.L.length / 2) +
        " moves.",
    );
    if (won) {
      SOUND.prize();
      A.strike(A.st.me, "cheer");
      if (foe === ROOK) {
        H.earn(25 + 15 * S.level, A.st.me);
        if (S.level === 3) H.wish("Took the tower");
        if (b) H.bond(A.st.me, b, 6);
      }
    } else if (lost) SOUND.sad();
    else SOUND.chimes();
    // (he tries as hard as whoever plays him needs)
    if (foe === ROOK) {
      S.run = won ? Math.max(1, (S.run || 0) + 1) : lost ? Math.min(-1, (S.run || 0) - 1) : 0;
      if (S.run >= 1 && S.level < 3) ((S.level += 1), (S.run = 0));
      else if (S.run <= -2 && S.level > 0) ((S.level -= 1), (S.run = 0));
    }
    H.toast(st === "mate" ? (won ? "Checkmate. Well played." : "Checkmate. " + who(foe) + " won this one.") : st === "stale" ? "No move left, and no check. A draw." : "A draw.", won ? "You won" : lost ? "Good game" : "Even"); // prettier-ignore
    H.keep();
  };

  // ---- sitting down to it
  let on = false;
  const sit = s => {
    const m = A.st.me;
    seat = s;
    cam = null;
    cur = -1;
    if (!s) return;
    const p = spot(s);
    // (a step aside where Rook has been standing)
    m.x = p[0];
    m.z = p[2];
    m.y = A.high(m.x, m.z);
    m.up = 0;
    m.act = "";
    m.yaw = m.want = Math.atan2(M.x - m.x, M.z - m.z);
    A.settleIn(m);
  };
  const enter = () => {
      on = true;
      cam = null;
      H.done("Get up");
      document.body.classList.add("attable");
      W3.show(true);
    },
    leave = () => {
      on = false;
      seat = "";
      pick = -1;
      document.body.classList.remove("attable");
      W3.show(false);
    };
  const come = () => {
    if (on || !M) return;
    enter();
    done = 0;
    SOUND.pop();
    ask("sit");
    if (!TOGETHER.visiting()) took();
    if (G && G[C.other(seat || "w")] === ROOK) say(G.L.length ? ["Where were we? Ah. Here."] : TALK.begin);
  };
  const up = () => {
    if (!on) return;
    if (seat) ask("up");
    leave();
    A.st.yaw = M ? Math.atan2(A.st.me.x - M.x, A.st.me.z - M.z) : A.st.yaw;
  };
  const touch = i => {
    if (!on || !seat || !live() || way.length || P.turn !== seat || turn() !== me() || i < 0) return;
    const m = pick >= 0 && can.find(m => m.from === pick && m.to === i);
    if (m) {
      pick = -1;
      ask("go", [m.from, m.to]);
      return;
    }
    if (P.b[i] && P.b[i][0] === seat) {
      pick = pick === i ? -1 : i;
      SOUND.tap();
      if (pick >= 0 && !can.some(m => m.from === i)) {
        const o = men.find(q => q.at === i);
        if (o) o.no = 0.4;
        if (C.checked(P)) H.toast("Your king is under fire: that comes first.", "Check");
        pick = -1;
      }
    } else pick = -1;
  };
  // which square a finger is on: that of the piece it touches, or the one on the ground there
  const under = (cx, cy) => {
    const e = eye(),
      r = A.cv.getBoundingClientRect(),
      wide = r.width / r.height,
      t = Math.tan(e.fov / 2),
      f = norm(sub(e.to, e.eye)),
      a = norm(cross(f, [0, 1, 0])),
      o = cross(a, f),
      X = ((cx - r.left) / r.width) * 2 - 1,
      Y = 1 - ((cy - r.top) / r.height) * 2,
      on2 = p => {
        const d = sub(p, e.eye),
          z = dot(d, f);
        return [dot(d, a) / (z * t * wide), dot(d, o) / (z * t)];
      },
      d = add(f, add(mul(a, X * t * wide), mul(o, Y * t))),
      k = (M.y - e.eye[1]) / d[1],
      g = add(e.eye, mul(d, k)),
      x = g[0] - M.x,
      z = g[2] - M.z,
      u = Math.floor((Math.cos(M.w) * x - Math.sin(M.w) * z) / SQ + 4),
      v = Math.floor((Math.sin(M.w) * x + Math.cos(M.w) * z) / SQ + 4),
      flat = u >= 0 && u < 8 && v >= 0 && v < 8 ? v * 8 + u : -1;
    if (pick >= 0 && can.some(m => m.from === pick && m.to === flat)) return flat;
    let best = flat,
      near = 1e9;
    for (const q of men) {
      if (q.at < 0) continue;
      const s = square(q.at),
        A0 = on2(s),
        B0 = on2([s[0], s[1] + TALLS[q.q[1]], s[2]]),
        l = [(B0[0] - A0[0]) * wide, B0[1] - A0[1]],
        w = [(X - A0[0]) * wide, Y - A0[1]],
        h = Math.max(0, Math.min(1, (w[0] * l[0] + w[1] * l[1]) / (l[0] ** 2 + l[1] ** 2))),
        n = Math.hypot(w[0] - l[0] * h, w[1] - l[1] * h),
        mineOr = q.q[0] === seat || (pick >= 0 && can.some(m => m.from === pick && m.to === q.at));
      if (mineOr && n < 0.055 && n < near) {
        near = n;
        best = q.at;
      }
    }
    return best;
  };

  // ---- the camera: over one's own side, low enough to see faces and high enough to see squares. It leans in when something is taken, and goes round the king who lies there at the end
  const eye = () => {
    if (!on || !M) return null;
    const s = (seat || "w") === "w" ? 1 : -1,
      FOV = 0.72,
      t = Math.tan(FOV / 2),
      wide = A.cv.width / A.cv.height || 1,
      tall = wide < 1,
      dt = Math.min(0.1, Math.max(0, T - (cam ? cam.t : T))),
      q = done ? smooth(0, 1, Math.min(1, done / 1.4)) : 0,
      a = M.w + (s > 0 ? 0 : Math.PI) + q * (0.35 + done * 0.07) + Math.sin(T * 0.11) * 0.02,
      tip = (tall ? 1.12 : 0.95) * (1 - q * 0.4),
      // (as near as the whole of the board allows, and on a wide picture what has been taken as well)
      far = Math.max((tall ? HALF + 2.5 : HALF + 13) / (t * wide) + HALF * Math.cos(tip), (HALF * Math.sin(tip) + 9) / t) * (1 - 0.3 * q); // prettier-ignore
    cam = cam || { d: far, t: T, hit: 0 };
    cam.d += (far * (cam.hit > 0 ? 0.95 : 1) - cam.d) * (1 - Math.exp(-dt * 5));
    cam.hit = Math.max(0, cam.hit - dt);
    cam.t = T;
    const k = tall ? -3 : -1.5,
      to = [M.x + Math.sin(a) * k, M.y + 1.5, M.z + Math.cos(a) * k];
    return { eye: [to[0] + Math.sin(a) * Math.cos(tip) * cam.d, to[1] + Math.sin(tip) * cam.d, to[2] + Math.cos(a) * Math.cos(tip) * cam.d], to, fov: FOV, focus: cam.d }; // prettier-ignore
  };
  // what can be said beside a move, on the edge of the board nearest to whoever sits there
  const words = () => {
    if (!on || !M) return;
    const s = (seat || "w") === "w" ? 1 : -1,
      at = u => place(u * s, (HALF + 13) * s),
      foe = seat && G ? G[C.other(seat)] : ROOK;
    if (G) {
      const t = !live() ? (is === "mate" ? "Checkmate" : "A draw") : (is === "check" ? "Check. " : "") + (turn() === me() ? (G.L.length < 2 && !mine().won && !mine().lost && !mine().drawn ? "Touch a piece, then a square" : "Your move") : who(turn()) + (turn() === ROOK ? " is thinking" : "'s move")); // prettier-ignore
      W3.tag("turn", t, at(-9), null);
      if (seat && !live() && done > 1.2) W3.tag("again", "Play again", at(10), () => ask("again"), { cls: "go" });
      else if (seat && live() && foe === ROOK && G.L.length > 1) W3.tag("back", "Take it back", at(12), () => (say(TALK.back, 0.6), ask("back"))); // prettier-ignore
    }
    W3.sweep(A.cv);
    const e = eye();
    W3.lay(e, e.fov);
  };

  const tick = dt => {
    T += dt;
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= 26 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    for (let i = bits.length; i--;) if (bits[i].t > bits[i].l) bits.splice(i, 1);
    const m = A.st.me;
    if (!M) M = find();
    if (!M) return;
    if (AWAY.on || Math.hypot(m.x - M.x, m.z - M.z) > 420) {
      if (on) up();
      return;
    }
    if (!men.length) set(C.start());
    if (done) done += dt;
    // (whoever is over hears of it now and then, should they have missed something)
    if (G && TOGETHER.on() && !TOGETHER.visiting() && (told -= dt) < 0) ((told = 3), share());
    let busy = false;
    for (const q of men) {
      if (q.no > 0) q.no -= dt;
      if (q.falls > 0) {
        busy = true;
        if ((q.falls -= dt) <= 0) {
          q.falls = 0;
          if (q.stays) q.tip = 0.001;
          else {
            if (cam) cam.hit = 0.5;
            aside(q);
          }
        }
      }
      if (q.tip > 0) q.tip = Math.min(1.48, q.tip + dt * (0.6 + q.tip * 5));
      if (q.to) {
        q.t += dt;
        const k = Math.max(0, Math.min(1, q.t / q.l)),
          e = k * k * (3 - 2 * k);
        busy = true;
        q.x = q.from[0] + (q.to[0] - q.from[0]) * e;
        q.z = q.from[1] + (q.to[1] - q.from[1]) * e;
        q.y = Math.sin(k * Math.PI) * q.up;
        if (k >= 1) {
          q.y = 0;
          q.to = null;
          if (q.m && q.m.turns) q.q = q.q[0] + q.m.turns;
          q.m = null;
        }
      }
    }
    if (!busy && way.length) show1(way.shift());
    // Rook's move: thought out a little in every picture, so that nothing stands still for it
    if (
      G &&
      !TOGETHER.visiting() &&
      live() &&
      turn() === ROOK &&
      (G.w !== ROOK || G.b !== ROOK) &&
      !way.length &&
      !busy
    ) {
      if ((waits -= dt) < 0.4 && !mind) {
        mind = C.think(P, mine().level);
        say(TALK.think, 0.14);
        const b = rook();
        if (b && !b.act) A.strike(b, "think");
      }
      if (mind) {
        const t0 = performance.now();
        let q = { done: false };
        while (!q.done && performance.now() - t0 < 5) q = mind.next();
        if (q.done) {
          mind.best = q.value;
          const best = q.value;
          mind = { next: () => ({ done: true, value: best }) };
          if (waits < 0 && best) {
            mind = null;
            G = Object.assign({}, G, { L: [...G.L, [best.from, best.to]] });
            took();
            share();
          }
        }
      }
    }
    // (whoever lives about here goes round the board, and keeps well off it while somebody plays)
    for (const b of A.st.herd) {
      const u = Math.cos(M.w) * (b.x - M.x) - Math.sin(M.w) * (b.z - M.z),
        v = Math.sin(M.w) * (b.x - M.x) + Math.cos(M.w) * (b.z - M.z),
        most = HALF + (on ? 16 : 4),
        in1 = most - Math.max(Math.abs(u), Math.abs(v));
      if (in1 <= 0 || b.fly) continue;
      const k = Math.min(in1, dt * (on ? 40 : 14)),
        p = Math.abs(u) > Math.abs(v) ? [u + Math.sign(u || 1) * k, v] : [u, v + Math.sign(v || 1) * k],
        q = place(...p);
      b.x = q[0];
      b.z = q[2];
      if (on) b.to = b.path = null;
    }
    // who is where: Rook on the dark side, or wherever he isn't in the way
    const b = rook();
    // (he lives here and has things to do: he is at the board while he plays, and comes over for it from wherever he was)
    const his = G && (G.w === ROOK || G.b === ROOK);
    if (b && his && !b.guest && !b.held) {
      b.hold = 1;
      b.path = b.then = null;
      if (b.act && b.act !== "think") b.stop = true;
      if (Math.hypot(b.x - M.x, b.z - M.z) > 90) {
        const s = spot(G.w === ROOK ? "w" : "b");
        Object.assign(b, { isle: M.i, x: s[0], z: s[2], inn: null });
        A.settleIn(b);
      }
      const s = G && G.b !== ROOK ? (G.w === ROOK ? spot("w") : place(HALF + 16, -HALF - 6)) : spot("b"),
        l = Math.hypot(s[0] - b.x, s[2] - b.z);
      if (l > 1.5) A.go(b, s[0] - b.x, s[2] - b.z, false, dt);
      else if (G && on) b.want = Math.atan2(M.x - b.x, M.z - b.z);
    }
    if (on) {
      m.up = 0;
      m.crouch = 0;
      if (!seat && G && (G.w === me() || G.b === me())) sit(G.w === me() ? "w" : "b");
      if (H.g.aboard || SWIM.on) up();
    } else {
      // (nobody walks through them)
      for (const q of men) {
        const u = m.x - q.x,
          v = m.z - q.z,
          l = Math.hypot(u, v);
        if (l < 2.7 && l > 0.01 && !q.to) {
          m.x += (u / l) * (2.7 - l);
          m.z += (v / l) * (2.7 - l);
        }
      }
    }
  };
  // (and nothing that crawls about does so on the squares while somebody plays)
  const over1 = (x, z) => on && M && Math.hypot(x - M.x, z - M.z) < HALF * 1.6;
  const near = () => M && !on && Math.hypot(A.st.me.x - M.x, A.st.me.z - M.z) < HALF + 20;
  const offer = o => {
    if (!near()) return false;
    const free = !G || G.w === ROOK || G.b === ROOK,
      foe = G && [G.w, G.b].find(i => i !== ROOK && i !== me());
    const q = free ? [foe !== undefined && G ? "Play " + who(foe) : mine().kept ? "Go on with the game" : "Play chess", come] : ["Watch", () => (enter(), (seat = ""))]; // prettier-ignore
    o.deck = o.deck && o.act ? o.deck : null;
    if (!o.act) o.act = q;
    else if (!o.fish) o.fish = q;
    else o.deck = q;
    return false;
  };
  const key = e => {
    if (!on) return false;
    const k = e.code,
      D = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[k]; // prettier-ignore
    if (k === "Escape" || k === "KeyC") {
      if (pick >= 0) pick = -1;
      else up();
      return true;
    }
    if (D) {
      const s = seat === "b" ? -1 : 1;
      if (cur < 0) cur = pick >= 0 ? pick : seat === "b" ? 11 : 52;
      const u = Math.max(0, Math.min(7, (cur & 7) + D[0] * s)),
        v = Math.max(0, Math.min(7, (cur >> 3) + D[1] * s));
      cur = v * 8 + u;
      return true;
    }
    if (/^(KeyE|Enter|Space)$/.test(k)) {
      if (!e.repeat && live() && cur >= 0) touch(cur);
      else if (!e.repeat && !live() && seat && done > 1.2) ask("again");
    }
    // (nothing else is done from here: whoever stands beside the board isn't talked to)
    return !/^(KeyM|KeyJ|Tab)$/.test(k);
  };

  // ---- into the picture
  const board = () => {
    const B = new B3Mesh(),
      hx = b3.hex,
      light = hx(0xf0ecff),
      deep = hx(0x5a5cae),
      rim = hx(0x3c3a78),
      gold = hx(0xe8bc5c),
      R = HALF + 2.6,
      at = (u, v, y) => {
        const p = place(u, v);
        return [p[0] - M.x, y, p[2] - M.z];
      },
      // (-1: Rook keeps it swept, for no two squares look different under snow)
      flat = (u0, v0, u1, v1, y, c, k = 0) =>
        B.quad(at(u0, v1, y), at(u1, v1, y), at(u1, v0, y), at(u0, v0, y), c, k, -1, [0, 1, 0]);
    B.seed = b3.rnd(5);
    flat(-R, -R, R, R, 0, rim);
    for (const [a, b, c, d] of [[-R, -R, R, -R], [R, -R, R, R], [R, R, -R, R], [-R, R, -R, -R]]) B.quad(at(a, b, 0), at(c, d, 0), at(c, d, -2.5), at(a, b, -2.5), mul(rim, 0.7), 0, 0, [0, 0.4, 0.9]); // prettier-ignore
    const w = 0.45,
      E = HALF + 0.5;
    for (const [a, b, c, d] of [[-E - w, -E - w, E + w, -E], [-E - w, E, E + w, E + w], [-E - w, -E, -E, E], [E, -E, E + w, E]]) flat(a, b, c, d, 0.05, gold); // prettier-ignore
    for (let i = 0; i < 64; i++) {
      const u = ((i & 7) - 4) * SQ,
        v = ((i >> 3) - 4) * SQ,
        lit = ((i & 7) + (i >> 3)) % 2 === 0;
      flat(
        u + 0.07,
        v + 0.07,
        u + SQ - 0.07,
        v + SQ - 0.07,
        0.06,
        mul(lit ? light : deep, 0.95 + ((i * 7) % 5) * 0.02),
      );
    }
    return A.R.mesh(Float32Array.from(B.v), new Float32Array((B.v.length / 11) * 3));
  };
  const scene = (s, o) => {
    if (!M || AWAY.on || SWIM.under) return;
    const e = s.cam && s.cam.eye ? s.cam.eye : [A.st.me.x, 0, A.st.me.z],
      far = Math.hypot(e[0] - M.x, e[2] - M.z),
      V = A.b3;
    for (const q of bits) o.dot(q.p, 0.9, q.c, 1 - q.t / q.l, { s: 2, add: 0.8 });
    if (far > 420) return;
    if (!mesh) mesh = board();
    s.world.push({ m: mesh, M: V.trs([M.x, M.y, M.z], 0, [1, 1, 1]) });
    if (far > 190) return;
    if (!dark) dark = {};
    for (const [i, q] of men.entries()) {
      const c = q.q[0],
        n = "c_" + NAMES[q.q[1]],
        up = (q.at >= 0 && q.at === pick ? 1.5 + Math.sin(T * 5) * 0.25 : 0) + q.y,
        wob = q.no > 0 ? Math.sin(q.no * 40) * 0.09 : q.falls > 0 && !q.stays ? Math.sin(T * 50) * 0.05 : 0,
        ease = (q.lift = (q.lift || 0) + (up - (q.lift || 0)) * (q.to ? 1 : 0.25)),
        t = H.thing(
          "cm" + i,
          n,
          V.trs([q.x, M.y + 0.1 + ease, q.z], M.w + (c === "w" ? Math.PI : 0), [0.98, 0.98, 0.98], q.tip, wob),
        );
      t.whole = 1;
      if (c === "b") {
        const D = dark[n] || (dark[n] = A.kindOf(n).pal.map((r, k) => (k < 3 ? [[0x6c74b8, 0x40488c, 0x2a2e66, 0x181a40], [0xffe9a0, 0xeebb50, 0xc4843a, 0x80502e], [0x9cf0ff, 0x58c8e8, 0x3484b4, 0x205078]][k].slice(0, r.length).map(ink) : r))); // prettier-ignore
        t.pal = D;
        t.palKey = n + ":dark";
      }
      s.mons.push(t);
    }
    // what can be done, on the squares themselves
    const ring = (i, r, c, a) => {
      const p = square(i);
      o.dot([p[0], p[1] + 0.3, p[2]], r, c, a, { s: 6, lie: 1 });
    };
    if (last && G)
      for (const i of last)
        o.dot([square(i)[0], M.y + 0.22, square(i)[2]], 3.1, [1, 0.85, 0.35], 0.3, { s: 0, lie: 1 });
    if (on && seat && live()) {
      if (pick >= 0) {
        ring(pick, 3, [1, 0.95, 0.5], 1);
        for (const m of can)
          if (m.from === pick) {
            if (m.takes) ring(m.to, 3.1, [1, 0.42, 0.36], 0.95 + 0.05 * Math.sin(T * 6));
            else
              o.dot(
                [square(m.to)[0], M.y + 0.3, square(m.to)[2]],
                1.1 + 0.12 * Math.sin(T * 4),
                [0.35, 0.95, 0.75],
                0.95,
                { s: 1, lie: 1 },
              );
          }
      }
      if (cur >= 0 && !document.body.classList.contains("touch")) ring(cur, 2.9, [1, 1, 1], 0.8);
    }
    if (G && P && (is === "check" || is === "mate") && !way.length) ring(P.b.indexOf(P.turn + "K"), 3.4, [1, 0.25, 0.2], 0.7 + 0.3 * Math.sin(T * 5)); // prettier-ignore
    // whose turn it is: a light on their side
    if (G && live()) {
      const p = place(0, (P.turn === "w" ? 1 : -1) * (HALF + 1.6));
      o.dot([p[0], M.y + 0.3, p[2]], 1 + 0.15 * Math.sin(T * 3), [1, 0.9, 0.45], 0.9, { s: 2, lie: 1 });
    }
    if (H.dark()) for (const u of [-1, 1]) for (const v of [-1, 1]) {
      const p = place(u * (HALF + 2), v * (HALF + 2));
      o.dot([p[0], p[1] + 2.4, p[2]], 1.4, [1.2, 0.95, 0.55], 0.95, { s: 0, add: 1 });
      if (u === v) o.lamp([p[0], p[1] + 5, p[2]], 44, [1.25, 1, 0.65], 0.9);
    } // prettier-ignore
  };
  // (no grass comes up through the squares)
  const paved = (x, z) => {
    if (!M) return false;
    const u = x - M.x,
      v = z - M.z,
      c = Math.cos(M.w),
      s = Math.sin(M.w);
    return Math.max(Math.abs(c * u - s * v), Math.abs(s * u + c * v)) < HALF + 3.6;
  };
  return {
    paved,
    rook,
    start: h => {
      H = h;
      A = h.api;
      W3 = W3 || TOUCH("chesstags");
      M = null;
      G = null;
      men = [];
      A.cv.addEventListener("pointerdown", e => {
        if (!on || !seat || (e.pointerType === "mouse" && e.button !== 0)) return;
        cur = -1;
        const i = under(e.clientX, e.clientY);
        if (i >= 0) touch(i);
      });
    },
    tick,
    scene,
    offer,
    eye,
    key,
    up,
    come,
    words,
    over: over1,
    touch,
    under,
    square: i => square(i),
    // from the wire: to the host what somebody asks for, from the host how it stands
    heard: (i, m) => {
      if (["sit", "go", "back", "again", "up"].includes(m.a)) host(i, m.a, m.q);
    },
    told: m => {
      const S = m.S;
      if (!M) M = find();
      if (!M) return;
      if (S === null) G = null;
      else if (
        S &&
        [S.n, S.w, S.b].every(Number.isInteger) &&
        Array.isArray(S.L) &&
        S.L.length < 700 &&
        S.L.every(q => Array.isArray(q) && q.length === 2 && q.every(v => Number.isInteger(v) && v >= 0 && v < 64))
      ) {
        // prettier-ignore
        if (G && G.n === S.n && G.w === S.w && G.b === S.b && G.L.length === S.L.length) return;
        G = S;
      } else return;
      if (!men.length) set(C.start());
      took();
    },
    gone: i => {
      if (G && !TOGETHER.visiting() && (G.w === i || G.b === i)) host(i, "up");
    },
    // (a visit begins or ends)
    reset: () => {
      if (on) leave();
      G = null;
      if (M) took();
    },
    get on() {
      return on;
    },
    get near() {
      return near();
    },
    get state() {
      return { G, P, is, seat, way, men, pick };
    },
  };
})();
