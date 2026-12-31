// From where one sees the isles: from a way off, as ever; over the shoulder; or out of one's own eyes. Q goes from one to the next, and so does coming nearer (a wheel, two fingers, a controller's shoulders) than the nearest there is; it is under Settings as well, and among what there is to do.
// Out of one's own eyes there is a HEAD, and the camera is only what looks out of it: where the head is (upon the body as it is posed, on foot, on a bench, on a deck that leans), and which way it is turned. The body goes after the head: it stands still while one looks about, and turns once one has turned far enough. Whoever looks down sees it, without its head. A headset gives the turn of the head and a little of its place, and all else can stay as it is: docs/rfcs/vr.md.
// Whatever has a camera of its own (the spyglass, cards, a race, swimming, the dragon) has it as before, and gives it back.
// isles.js: start, tick, eye (after all others), scene (last), key, nearer, wheel (steering without turning round); area/area.js reads st.near for the view over the shoulder. Author: wingnut.
"use strict";
const VIEW = (() => {
  const { sub } = b3,
    TAU = Math.PI * 2,
    NAMES = ["", "shoulder", "eyes"],
    SAYS = { "": "From a way off", shoulder: "Over the shoulder", eyes: "Through your own eyes" },
    // how wide one sees, from top to bottom of the picture
    WIDE = { narrow: 0.9, "": 1.08, wide: 1.28 },
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    calm = matchMedia("(prefers-reduced-motion:reduce)");
  let H = null,
    A = null,
    T = 0,
    how = "", // what is wished for
    worn = false, // is it a headset that looks
    lies = null, // {by: how far the body is moved to be under the head, thumbs: {1, -1}: which way the thumb of each hand points} (headset.js)
    near = 0, // how far over the shoulder it is already
    on = false, // are these my own eyes just now
    was = null, // [pitch] of before
    body = 0, // which way the body stands
    turning = false,
    ship = null, // [who carries me, which way that lay]
    rel = null, // where the joint of the head is, from the feet, in the world's directions: [x, y, z]
    push = 1, // how hard somebody goes on coming nearer, or drawing back
    pushT = 0,
    dot = null;
  const turned = a => a - TAU * Math.round(a / TAU);
  const feet = m => (m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z]);
  const size = m => m.size || 16;
  const set = (v, quiet) => {
    if (!NAMES.includes(v)) v = "";
    if (v === how) return;
    how = v;
    push = 1;
    H.S.view = v;
    H.keep();
    if (!quiet) H.say(SAYS[v]);
    if (v !== "eyes") free();
    // (over the shoulder one stands behind him: he turns round to what is being looked at)
    const m = A.st.me;
    if (v === "shoulder" && !m.act && !m.deck && !H.walks()) m.want = A.st.yaw + Math.PI;
  };
  const next = () => set(NAMES[(NAMES.indexOf(how) + 1) % 3]);
  // ---- a mouse that looks about without a button held. The browser gives it back with Escape, and so does whatever has to be clicked on
  const free = () => {
    if (document.pointerLockElement === A.cv) document.exitPointerLock();
  };
  const grab = () => {
    if (!on || worn || H.busy() || !matchMedia("(pointer:fine)").matches || !A.cv.requestPointerLock) return;
    const p = A.cv.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  };
  const locked = () => document.pointerLockElement === A.cv;
  const listen = () => {
    document.addEventListener("mousemove", e => {
      // (now and then a browser tells of a leap across the whole screen that nobody made)
      if (locked() && on && Math.abs(e.movementX) < 300 && Math.abs(e.movementY) < 300) A.turnBy(e.movementX * 0.0026, e.movementY * 0.0023); // prettier-ignore
    });
    A.cv.addEventListener("mousedown", e => {
      if (!on || e.button !== 0) return;
      if (!locked()) return grab();
      e.preventDefault();
      H.act();
    });
  };
  // ---- the head
  const head = () => {
    const m = A.st.me,
      f = feet(m),
      s = size(m),
      r = rel || [0, 0, 0, s * 0.84],
      a = A.st.yaw;
    // (a little before the neck: else one would look down into one's own collar)
    return {
      at: [f[0] + r[0] - Math.sin(a) * s * 0.13, f[1] + r[3], f[2] + r[2] - Math.cos(a) * s * 0.13],
      yaw: a,
      tip: A.st.pitch,
    };
  };
  const eye = () => {
    const may = (worn || how === "eyes") && H.can();
    if (may !== on) {
      on = may;
      const st = A.st;
      if (on) {
        was = st.pitch;
        st.pitch = 0.04;
        body = st.yaw + Math.PI;
        rel = null;
        ship = null;
      } else {
        if (was !== null) st.pitch = Math.max(0.16, was);
        was = null;
        free();
      }
      document.body.classList.toggle("eyes", on);
    }
    if (!on) return null;
    const q = head(),
      p = q.tip,
      e = q.at,
      tall = A.cv.height > A.cv.width ? 1.14 : 1;
    return { eye: e, to: sub(e, [Math.sin(q.yaw) * Math.cos(p) * 40, Math.sin(p) * 40, Math.cos(q.yaw) * Math.cos(p) * 40]), fov: (WIDE[H.S.sight] || WIDE[""]) * tall, focus: 200 }; // prettier-ignore
  };
  // what is in the middle of what I see, and can be done something with: said beside the dot
  const aim = () => {
    const p = A.st.pitch,
      a = A.st.yaw;
    return on && !worn && H.holds() ? H.aimed(head().at, [-Math.sin(a) * Math.cos(p), -Math.sin(p), -Math.cos(a) * Math.cos(p)]) : null; // prettier-ignore
  };
  const point = dt => {
    if ((aimT -= dt) > 0 || !dot) return;
    aimT = 0.08;
    const q = aim(),
      t = q ? q[0] : "";
    if (t !== dot.dataset.t) ((dot.dataset.t = t), dot.classList.toggle("on", !!t));
  };
  let aimT = 0,
    round = 0;
  const tick = dt => {
    T += dt;
    point(dt);
    const st = A.st,
      m = st.me;
    if (T - pushT > 0.9) push = 1;
    // (at the wheel of a ship there is no room behind one's shoulder for her sails, and none in a house)
    const want = how === "shoulder" && !worn && !H.helm() && !H.indoors() ? 1 : 0;
    near += (want - near) * (1 - Math.exp(-dt * 5));
    if (Math.abs(want - near) < 0.002) near = want;
    st.near = near > 0 ? near : 0;
    if (locked() && H.busy()) free();
    if (!on || !H.holds()) return;
    // what carries me turns me with it
    const o = H.carrier();
    if (o) {
      if (!ship || ship[0] !== o) {
        // (whoever has just come aboard looks ahead)
        ship = [o, o.yaw];
        if (!H.walks() && !(worn && o.gentle)) {
          round += turned(o.yaw + Math.PI - st.yaw);
          st.yaw = o.yaw + Math.PI;
        }
      }
      // (deck.js brings the eyes four fifths of the way already)
      const by = turned(o.yaw - ship[1]);
      st.yaw += by * (H.walks() && !worn ? 0.2 : 1);
      round += by;
      body += by;
      ship[1] = o.yaw;
    } else ship = null;
    // the body goes after the head: at once when one walks, and else not before one has looked well round
    const face = st.yaw + Math.PI,
      off = turned(face - body),
      goes = m.amp > 0.25;
    if (Math.abs(off) > 1 || goes) turning = true;
    if (turning) body += off * (1 - Math.exp(-dt * (goes ? 12 : 6)));
    if (!goes && Math.abs(off) < 0.06) turning = false;
    if (!goes && !m.act && !m.deck && !H.walks()) m.want = body;
  };
  // which of its parts hang on the head
  const PARTS = new Map(),
    above = p => {
      const k = p.L.map(q => q[0]).join();
      let r = PARTS.get(k);
      if (!r) {
        r = p.L.map(() => false);
        p.L.forEach((q, i) => (r[i] = /^(p\d+)?head$/.test(q[0])));
        PARTS.set(k, r);
      }
      return r;
    };
  // A forearm turns about itself as the hand that holds the controller does: thumb up is how it hangs. What is further out goes along
  const wrists = (me, rig) => {
    const L = (me.pose = Object.assign({}, me.pose, { L: me.pose.L.slice() })).L,
      M = me.M,
      { norm, dot, cross, mul } = b3;
    for (const [n, side] of [
      ["arml", 1],
      ["armr", -1],
    ]) {
      // prettier-ignore
      const e = rig.findIndex(r => r[0] === n + "elbow"),
        a = rig.findIndex(r => r[0] === n),
        t = lies.thumbs[side];
      if (e < 0 || a < 0 || !t) continue;
      const own = v => norm([0, 1, 2].map(q => M[q * 4] * v[0] + M[q * 4 + 1] * v[1] + M[q * 4 + 2] * v[2])),
        at = (P, r) => [0, 1, 2].map(q => P.m[q * 3] * r[2] + P.m[q * 3 + 1] * r[3] + P.m[q * 3 + 2] * r[4] + P.o[q]),
        p = at(L[e], rig[e]),
        // (the forearm goes on the way the upper arm was built)
        d0 = norm([2, 3, 4].map(q => rig[e][q] - rig[a][q])),
        d = norm([0, 1, 2].map(q => L[e].m[q * 3] * d0[0] + L[e].m[q * 3 + 1] * d0[1] + L[e].m[q * 3 + 2] * d0[2])),
        off = v => sub(v, mul(d, dot(v, d))),
        up = off(Math.abs(d[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0]),
        th = off(own(t));
      if (Math.hypot(...up) < 0.1 || Math.hypot(...th) < 0.2) continue;
      const u = norm(up),
        h = norm(th),
        w = clamp(Math.atan2(dot(cross(u, h), d), dot(u, h)), -1.9, 1.9),
        [c, s, k] = [Math.cos(w), Math.sin(w), 1 - Math.cos(w)],
        [x, y, z] = d,
        R = [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; // prettier-ignore
      L.forEach((P, j) => {
        let q = j;
        for (let g = 0; q >= 0 && q !== e && g < 6; g++) q = rig[q][1];
        if (q !== e) return;
        const m = Array.from({ length: 9 }, (_, i) => [0, 1, 2].reduce((v, g) => v + R[((i / 3) | 0) * 3 + g] * P.m[g * 3 + (i % 3)], 0)), // prettier-ignore
          o = sub(P.o, p);
        L[j] = Object.assign({}, P, { m, o: [0, 1, 2].map(i => p[i] + R[i * 3] * o[0] + R[i * 3 + 1] * o[1] + R[i * 3 + 2] * o[2]) }); // prettier-ignore
      });
    }
  };
  // My own arms are as long as they have to be for each hand to be where mine is. Both its bones grow by as much, so that its elbow is bent just as it was (b3Fold has the last word on that, and keeps it); by a third at the most, and beyond that a hand stops short, as it does in VRChat
  const arms = me => {
    const I = b3Limbs(me.name),
      L = me.pose.L,
      M = me.M,
      k2 = M[0] * M[0] + M[1] * M[1] + M[2] * M[2],
      { len, mul, add, norm, dot } = b3;
    for (const s of [1, -1]) {
      const a = I.arms[s],
        w = lies.to && lies.to[s];
      if (!a || a.e < 0 || !w) continue;
      const at = (P, v) =>
          [0, 1, 2].map(q => P.m[q * 3] * v[0] + P.m[q * 3 + 1] * v[1] + P.m[q * 3 + 2] * v[2] + P.o[q]),
        d = [w[0] - M[12], w[1] - M[13], w[2] - M[14]],
        t = [0, 1, 2].map(q => (M[q * 4] * d[0] + M[q * 4 + 1] * d[1] + M[q * 4 + 2] * d[2]) / k2),
        A0 = at(L[a.i], a.S),
        f = clamp(len(sub(t, A0)) / (len(sub(at(L[a.last], a.H), A0)) || 1), 0.8, 1.35);
      // (and turned the little that is missing)
      const u = norm(sub(at(L[a.last], a.H), A0)),
        v = norm(sub(t, A0));
      if (Math.acos(clamp(dot(u, v), -1, 1)) < 0.35) {
        const R = B3B.onto(u, v);
        for (const j of [a.i, ...I.kids[a.i]]) L[j] = Object.assign({}, L[j], { m: B3B.mm(R, L[j].m), o: add(A0, B3B.mv(R, sub(L[j].o, A0))) }); // prettier-ignore
      }
      if (Math.abs(f - 1) < 0.01) continue;
      // each bone longer the way it lies, and no thicker (one saw it at once: Vroku, 2026-12-30)
      const B = at(L[a.e], a.E),
        C = at(L[a.last], a.H),
        low = [a.e, ...I.kids[a.e]],
        end = a.last !== a.e ? [a.last, ...I.kids[a.last]] : [],
        longer = (list, from, to, by) => {
          const v = norm(sub(to, from)),
            R = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => (r === c ? 1 : 0) + (f - 1) * v[r] * v[c]));
          for (const j of list) L[j] = Object.assign({}, L[j], { m: B3B.mm(R, L[j].m), o: add(add(from, by), B3B.mv(R, sub(L[j].o, from))) }); // prettier-ignore
        };
      longer(
        [a.i, ...I.kids[a.i]].filter(j => !low.includes(j)),
        A0,
        B,
        [0, 0, 0],
      );
      longer(
        low.filter(j => !end.includes(j)),
        B,
        C,
        mul(sub(B, A0), f - 1),
      );
      for (const j of end) L[j] = Object.assign({}, L[j], { o: add(L[j].o, mul(sub(C, A0), f - 1)) });
    }
  };
  const NONE = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const scene = (s, cam) => {
    if (!on || !H.holds()) return;
    const m = A.st.me,
      me = s.mons.find(q => q.who === m.id && q.name === m.name);
    s.lens = null;
    // (on its way in, or out: he is whole till the camera is all but there)
    const q0 = head().at,
      there = worn || !cam || Math.hypot(cam.eye[0] - q0[0], cam.eye[1] - q0[1], cam.eye[2] - q0[2]) < size(m) * 0.55;
    if (there) {
      s.all = s.mons;
      s.cut = null;
      s.mons = s.mons.filter(q => q.who !== "hat" + m.id);
    }
    if (!me || !me.pose) return;
    const rig = HD_MONS[m.name] && HD_MONS[m.name].rig,
      L = me.pose.L,
      i = rig ? rig.findIndex(r => /^(p\d+)?head$/.test(r[0])) : above(me.pose).indexOf(true);
    // the body as it stands under the head, whichever way its feet are going
    const by = m.deck || m.act ? 0 : turned(body - m.yaw);
    if (Math.abs(by) > 0.01) me.M = b3.mm(b3.mm(b3.trs([me.M[12], me.M[13], me.M[14]], by), b3.trs([-me.M[12], -me.M[13], -me.M[14]])), me.M); // prettier-ignore
    if (worn && lies) {
      me.M = b3.mm(b3.trs(lies.by), me.M);
      if (lies.steps && HD_MONS[m.name]) TRACKERS.stand(me, lies.steps);
      if (rig) (wrists(me, rig), arms(me));
    }
    if (i < 0 || !rig) return;
    const r = rig[i],
      M = me.M,
      k = Math.hypot(M[4], M[5], M[6]),
      p = L[i].m,
      o = L[i].o,
      c = [2, 3, 4].map((_, j) => p[j * 3] * r[2] + p[j * 3 + 1] * r[3] + p[j * 3 + 2] * r[4] + o[j]),
      at = b3.at(M, c),
      f = feet(m),
      // (the eyes are higher than the joint, by as much as they are when one stands)
      up = Math.max(size(m) * 0.12, size(m) * 0.84 - r[3] * k),
      to = [at[0] - f[0], 0, at[2] - f[2], at[1] - f[1] + up],
      w = rel ? 1 - Math.exp(-(calm.matches ? 2.5 : 9) / 60) : 1;
    rel = rel ? rel.map((v, j) => v + (to[j] - v) * w) : to;
    if (!there) return;
    // and what hangs on it: gone for these eyes, and there for the sun and for the water (bare, src/b3dgl.js)
    const gone = L.map((_, j) => {
      for (let q = j, n = 0; q >= 0 && n < 12; q = rig[q][1], n++) if (q === i) return true;
      return false;
    });
    me.bare = Object.assign({}, me.pose, {
      L: L.map((q, j) => (gone[j] ? Object.assign({}, q, { m: NONE, o: c }) : q)),
    });
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      how = NAMES.includes(H.S.view) ? H.S.view : "";
      dot = document.getElementById("aim");
      if (dot) dot.hidden = false;
      listen();
    },
    tick,
    eye,
    scene,
    set,
    aim,
    // a headset is put on, or taken off
    worn: v => ((worn = v), v || (lies = null)),
    lay: v => (lies = v),
    // whoever has a headset on is turned round once, to look at what now begins: a is where to
    face: a => {
      if (worn) round += turned(a + Math.PI - A.st.yaw);
    },
    // how far whatever carries me has turned since that was last asked. In a headset only that may turn the world: a game that holds the camera still would hold one's head
    carried: () => {
      const v = round;
      round = 0;
      return v;
    },
    // how far before, beside and above the feet the head is
    get rel() {
      return rel;
    },
    // which way the body stands, and how far it is turned round from where the feet go
    get body() {
      return body;
    },
    next,
    head,
    NAMES,
    SAYS,
    get how() {
      return how;
    },
    get on() {
      return on;
    },
    key: e => {
      if (e.code !== "KeyQ" || e.repeat) return e.code === "KeyQ";
      next();
      // (a key is the player's own doing, and only then does a browser let go of the pointer)
      if (how === "eyes") setTimeout(grab, 60);
      return true;
    },
    // nearer than the nearest is the next view, and further off the one before. True: it was that
    nearer: k => {
      const i = NAMES.indexOf(how);
      if (!H.can()) return false;
      if (i === 0 && (k > 1 || A.st.zoom > 0.37)) return false;
      pushT = T;
      // (further in than one's own eyes there is nothing: that is not kept, or one would have to go all the way back out of it)
      push = i === 2 && k < 1 ? 1 : push * k;
      if (push < 0.8 && i < 2) set(NAMES[H.helm() ? 2 : i + 1]);
      else if (push > 1.25 && i > 0) {
        set(NAMES[H.helm() ? 0 : i - 1]);
        if (i === 1) A.st.zoom = Math.max(A.st.zoom, 0.55);
      }
      return true;
    },
    // at a wheel or a tiller, seen from there, to the side is to the side of the ship, wherever one looks: [dx, dz] as the rest wants it
    wheel: (dx, dz, yaw) => {
      if (!on) return [dx, dz];
      const c = Math.cos(A.st.yaw),
        s = Math.sin(A.st.yaw),
        x = c * dx - s * dz,
        y = s * dx + c * dz,
        l = Math.min(1, Math.max(-y, Math.abs(x) * 0.55)),
        a = yaw - x * 1.5;
      return l > 0.12 ? [Math.sin(a) * l, Math.cos(a) * l] : [0, 0];
    },
  };
})();
