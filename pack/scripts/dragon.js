// The dragon of the isles. She lies on Ember Rock till somebody says hello, and after that she comes when she is called, carries whoever asks from island to island, and lands where there is room. How she flies is area.js's (flight); this is when, and with whom.
// isles.js calls start, drive, tick, scene and offer. With friends over each has a dragon of their own, and the others see it (place, seen). For a script: WYRM.b (she), WYRM.up (whether I am on her). Author: wingnut.
"use strict";
const WYRM = (() => {
  let H = null,
    A = null,
    b = null,
    lair = null,
    up = false,
    down = false,
    called = null,
    rise = 0,
    far = 0,
    T = 0,
    mute = 20,
    rec = null,
    slow = 0;
  const TAU = Math.PI * 2,
    SIZE = 36,
    tame = () => !!H.S.firsts.dragon,
    d2 = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  // where she can put herself down, as near to (x, z) as may be
  const room = (x, z, r0 = 0, r1 = 70) => {
    for (let r = r0; r <= r1; r += 4)
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * TAU + r,
          u = x + Math.sin(a) * r,
          v = z + Math.cos(a) * r;
        if (
          H.isles.h(u, v) > H.isles.SEA + 1 &&
          flat(u, v) &&
          !A.blocked(Object.assign({}, b, { x: 1e6, z: 1e6, y: 10 }), u, v)
        )
          return { x: u, z: v };
      }
    return null;
  };
  const flat = (x, z) => {
    const y = H.isles.h(x, z);
    for (let k = 0; k < 6; k++)
      if (Math.abs(H.isles.h(x + Math.sin(k) * 6, z + Math.cos(k) * 6) - y) > 2.2) return false;
    return true;
  };
  const lie = (x, z, yaw) => {
    Object.assign(b, {
      x,
      z,
      yaw,
      want: yaw,
      fly: false,
      air: 0,
      v: 0,
      vy: 0,
      tr: 0,
      tip: 0,
      roll: 0,
      glide: 0,
      amp: 0,
      run: 0,
      live: {},
    });
    b.y = A.high(x, z, 20);
  };
  const home = () => lie(lair.x, lair.z, lair.yaw);
  const start = h => {
    H = h;
    A = h.api;
    b = A.being("dragon", 0, 0, SIZE);
    b.r = 4.5;
    b.guest = H.words.guests.find(g => g.id === "dragon");
    b.stay = 1e9;
    const i = H.isles.L.find(i => i.id === "ember");
    b.isle = i;
    const p = room(i.x + i.dx * i.r * 0.62 - i.dz * i.r * 0.34, i.z + i.dz * i.r * 0.62 + i.dx * i.r * 0.34) || {
      x: i.x + i.dx * i.r * 0.7,
      z: i.z + i.dz * i.r * 0.7,
    };
    lair = Object.assign(p, { yaw: i.dock - 0.5 });
    home();
  };
  // ---- on and off
  const mount = () => {
    const m = A.st.me;
    H.stow();
    H.settle(m);
    up = true;
    down = false;
    called = null;
    far = 0;
    b.from = H.isles.at(b.x, b.z, 1.8);
    b.fly = true;
    b.vy = 15;
    b.live.name = null;
    mute = 9;
    A.st.zoom *= 1.9;
    A.st.vis = 0;
    if (!H.S.firsts.flown) {
      H.S.firsts.flown = 1;
      H.log("Flew for the first time.");
      H.toast(
        document.body.classList.contains("touch")
          ? "Point where you want to go. The arrows climb and dive."
          : "Point where you want to go. Space climbs, C dives, Shift hurries.",
        "Hold on",
      );
      H.wish("The first flight");
    }
  };
  const dismount = () => {
    const m = A.st.me;
    up = down = false;
    m.deck = null;
    m.astride = null;
    A.st.zoom /= 1.9;
    A.st.vis = 0;
    const a = b.yaw + 1.57;
    m.x = b.x + Math.sin(a) * 8;
    m.z = b.z + Math.cos(a) * 8;
    m.y = A.high(m.x, m.z, 20);
    A.settleIn(m);
    m.yaw = m.want = b.yaw;
    m.live = {};
    H.landed(b.from);
  };
  const land = () => {
    const p = room(b.x + Math.sin(b.yaw) * 14, b.z + Math.cos(b.yaw) * 14, 0, 130);
    if (!p) {
      H.toast("Only sea down there. Find an island first.");
      return;
    }
    down = p;
    slow = 0;
  };
  // she comes from over the water, and puts herself down beside whoever called
  const call = () => {
    const m = A.st.me,
      p = room(m.x, m.z, 15, 60);
    if (!p) {
      H.toast("She has circled twice, and can't find room to land.");
      return;
    }
    b.isle = null;
    if (d2(b, m) > 150) {
      const a = A.st.yaw + Math.PI + 0.6;
      lie(m.x + Math.sin(a) * 150, m.z + Math.cos(a) * 150, a + Math.PI);
      b.y = 46;
      b.air = 1;
    }
    b.fly = true;
    if (!b.air) b.vy = 14;
    called = p;
    slow = 0;
    H.say(
      m,
      H.pick([
        "Oi! Down here!",
        "*whistles*",
        "Your taxi number is one, please.",
        "Here, girl! ...Ma'am. Sorry. Ma'am.",
      ]),
    );
  };
  // ---- a moment of flying to a place. True: she is down
  const to = (p, dt) => {
    const dx = p.x - b.x,
      dz = p.z - b.z,
      l = Math.hypot(dx, dz);
    slow += dt;
    const near = l < 16 || (slow > 14 && l < 60);
    if (near) {
      const k = 1 - Math.exp(-dt * 2.2);
      b.x += dx * k;
      b.z += dz * k;
      b.v *= Math.exp(-dt * 3);
    }
    const s = near ? 0 : Math.min(1, l / 45);
    A.flight(b, near ? 0 : (dx / l) * s, near ? 0 : (dz / l) * s, false, l < 34 ? -1 : 0, dt);
    if ((b.fly && l < 3 && b.y < A.high(b.x, b.z, 20) + 1.6) || slow > 30) {
      b.x = p.x;
      b.z = p.z;
      b.fly = false;
      b.v = b.vy = 0;
    }
    return !b.fly;
  };
  const seatMe = () => {
    const m = A.st.me;
    rec = A.bodyOf(b);
    m.astride = [
      Math.max(-0.25, Math.min(0.3, b.vy * 0.012)) + (b.v > 40 ? 0.1 : 0),
      Math.max(-0.5, Math.min(0.5, b.roll * 1.1)),
    ];
    m.deck = b3Ride(rec, m.name, m.k);
    m.x = b.x;
    m.z = b.z;
    m.y = b.y + 13;
    m.yaw = m.want = b.yaw;
    m.up = 0;
    m.amp = 0;
    m.act = "";
    m.actK = 0;
  };
  // true while I am on her
  const drive = (dx, dz, run, dt) => {
    if (!up) return false;
    const on = Math.hypot(dx, dz) > 0.12,
      K = A.keys,
      lift = (K.has("Space") ? 1 : 0) - (K.has("KeyC") ? 1 : 0) + rise;
    if (down && (on || lift > 0)) down = false;
    if (down) {
      if (to(down, dt)) {
        b.fly = false;
        seatMe();
        dismount();
        return true;
      }
    } else {
      A.flight(b, dx, dz, run, A.clamp(lift, -1, 1) || (b.y < 30 ? 0.35 : 0), dt);
      if (!b.fly) {
        seatMe();
        dismount();
        return true;
      }
    }
    far += b.v * dt;
    if (b.v > 8 && T - A.touch() > 1.6) A.st.yaw += A.turn(b.yaw + Math.PI - A.st.yaw) * (1 - Math.exp(-dt * 0.9));
    if ((mute -= dt) < 0) {
      mute = 26 + Math.random() * 30;
      H.say(b, H.pick(H.words.lines.aloft));
    }
    seatMe();
    return true;
  };
  const tick = dt => {
    T += dt;
    if (up) return;
    rec = null;
    if (called) {
      if (to(called, dt)) {
        called = null;
        b.isle = H.isles.at(b.x, b.z, 1.8);
        b.want = b.yaw;
        H.say(
          b,
          H.pick(["*lands like a dropped piano*", "You called.", "*looks at you. Looks at her back. Looks at you*"]),
        );
      }
      return;
    }
    A.settle(b, dt);
    A.go(b, 0, 0, false, dt);
    b.look = undefined;
    if (!b.isle) b.isle = H.isles.at(b.x, b.z, 1.8);
    const m = A.st.me;
    if (d2(b, m) > 210 && d2(b, lair) > 30) {
      b.isle = H.isles.L.find(i => i.id === "ember");
      home();
    }
  };
  const hello = () => {
    H.met(b);
    H.say(b, "You may stay. ...Oh, get on, then.");
    H.S.firsts.dragon = 1;
    H.log("Made friends with the dragon.");
    H.toast("Get on whenever you like. From now on she comes when you call her.", "A friend with wings");
    H.keep();
  };
  // what the green button says of her, if anything
  const offer = () => {
    if (up) return down ? ["Landing…", () => {}] : ["Land", land];
    if (called || b.fly || b.air > 0.1) return null;
    const m = A.st.me;
    if (d2(b, m) > 21) return null;
    return tame() ? ["Ride the dragon", mount] : ["Say hello to the dragon", hello];
  };
  const calls = () => tame() && !up && !called && !b.fly && d2(b, A.st.me) > 21;
  const scene = s => {
    const m = A.st.me;
    if (up ? 1 : d2(b, m) < 290) s.mons.push(rec || A.bodyOf(b));
  };
  // ---- for friends who are over: where she is, in numbers; and theirs, from what they send
  const r2 = v => Math.round(v * 100) / 100,
    place = () =>
      tame() && (up || b.fly || d2(b, A.st.me) < 120)
        ? [r2(b.x), r2(b.y), r2(b.z), r2(b.yaw), r2(b.tip), r2(b.roll), r2(b.air), r2(b.glide), up ? 1 : 0]
        : 0;
  const LIM = [
    [-600, 600],
    [-30, 90],
    [-600, 600],
    [-1e4, 1e4],
    [-1.5, 1.5],
    [-1.5, 1.5],
    [0, 1],
    [0, 1],
    [0, 1],
  ];
  const seen = (p, q) => {
    if (!Array.isArray(q) || LIM.some(([a, c], i) => typeof q[i] !== "number" || !(q[i] >= a && q[i] <= c))) {
      p.wyrm = null;
      return;
    }
    if (!p.wyrm) {
      const w = (p.wyrm = A.being("dragon", q[0], q[2], SIZE));
      w.live = {};
      w.y = q[1];
      w.yaw = q[3];
    }
    p.wyrm.q = q;
  };
  const follow = (p, dt) => {
    const w = p.wyrm;
    if (!w) return;
    const q = w.q,
      k = 1 - Math.exp(-dt * 8);
    if (Math.hypot(q[0] - w.x, q[2] - w.z) > 70) {
      w.x = q[0];
      w.y = q[1];
      w.z = q[2];
      w.yaw = q[3];
      w.live = {};
    }
    w.x += (q[0] - w.x) * k;
    w.y += (q[1] - w.y) * k;
    w.z += (q[2] - w.z) * k;
    w.yaw += A.turn(q[3] - w.yaw) * k;
    w.want = w.yaw;
    w.tip += (q[4] - w.tip) * k;
    w.roll += (q[5] - w.roll) * k;
    w.air += (q[6] - w.air) * k;
    w.glide += (q[7] - w.glide) * k;
    w.v = q[8] ? 30 : 0;
    w.rider =
      q[8] && p.b
        ? Object.assign(w.rider && w.rider.name === p.b.name ? w.rider : { live: {} }, {
            name: p.b.name,
            size: p.b.size,
            K: p.b.K,
          })
        : null;
  };
  // true when it drew whoever rides her too
  const theirs = (s, p) => {
    const w = p.wyrm;
    if (!w) return false;
    const r = A.bodyOf(w);
    s.mons.push(r);
    if (!w.rider) return false;
    s.mons.push(A.riderOf(w, r));
    return true;
  };
  return {
    start,
    drive,
    tick,
    scene,
    offer,
    call,
    calls,
    land,
    mount,
    dismount,
    hello,
    place,
    seen,
    follow,
    theirs,
    room,
    home: () => {
      if (up) {
        seatMe();
        dismount();
      }
      called = null;
      home();
    },
    lift: v => (rise = v),
    get b() {
      return b;
    },
    get up() {
      return up;
    },
    get lair() {
      return lair;
    },
  };
})();
