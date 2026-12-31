// Hips and feet in a headset, from trackers that SteamVR knows of. A browser says nothing of them, so a small program on the player's own computer reads them and tells them here (tools/steamvr/bridge.py): docs/STEAMVR.md. Off until it is turned on in Settings, and only listened for while a headset is on.
// SteamVR and the browser each have a middle of the room of their own. The headset is in both, so what lies between the two is known from that. Which way a tracker is strapped on is learnt when one is measured: standing upright, as one does then anyway.
// headset.js: at(m) for where they are in the browser's room, learn() when it measures; `stand` bends a body to them, one's own (view.js) and a friend's (together.js). Author: wingnut.
"use strict";
const TRACKERS = (() => {
  const { sub, add, mul, norm, cross, dot, len } = b3,
    PORT = 8797,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    turned = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
  let line = null,
    wait = 0,
    said = null, // {h, t} as it came
    when = -9,
    yaw = null, // how far SteamVR's room is turned against the browser's
    rest = null; // what each looked like when one stood upright: {hip: direction from the head, left: {y, f}, right: {y, f}}
  const shut = () => {
    if (line) ((line.onclose = null), line.close());
    line = said = null;
  };
  const open = () => {
    if (line || performance.now() < wait) return;
    wait = performance.now() + 5000;
    try {
      line = new WebSocket("ws://127.0.0.1:" + PORT);
    } catch {
      return void (line = null);
    }
    line.onmessage = e => {
      try {
        const q = JSON.parse(e.data),
          ok = m => Array.isArray(m) && m.length === 12 && m.every(v => typeof v === "number" && isFinite(v));
        if (!ok(q.h) || !Array.isArray(q.t)) return;
        said = { h: q.h, t: q.t.filter(t => Array.isArray(t) && ok(t[1])).slice(0, 12) };
        when = performance.now();
      } catch {
        // (not for us)
      }
    };
    line.onclose = () => (line = said = null);
  };
  // m: the headset as the browser has it. {hip, left, right}: {p: place in that room, f: which way its own front looks}
  const at = (on, m) => {
    if (!on) return (line && shut(), null);
    open();
    if (!said || performance.now() - when > 1500) return null;
    const h = said.h,
      flat = Math.abs(m[9]) < 0.8,
      d = turned(Math.atan2(m[8], m[10]) - Math.atan2(h[2], h[10]));
    // (slowly: the two are told a moment apart, and a head that turns would shake the feet)
    if (yaw === null) yaw = d;
    else if (flat) yaw += turned(d - yaw) * 0.02;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      way = v => [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]],
      o = {},
      L = said.t.map(([r, q]) => ({ r, p: add([m[12], m[13], m[14]], way([q[3] - h[3], q[7] - h[7], q[11] - h[11]])), M: [way([q[0], q[4], q[8]]), way([q[1], q[5], q[9]]), way([q[2], q[6], q[10]])] })); // prettier-ignore
    for (const q of L) if (q.r && !o[q.r]) o[q.r] = q;
    // (nobody has said what is on what: the lowest two are feet, and of the rest the lowest is at the hips)
    const free = L.filter(q => !q.r).sort((a, b) => a.p[1] - b.p[1]);
    if (!o.left && !o.right && free.length > 1) {
      const right = [m[0], 0, m[2]],
        [a, b] = free.splice(0, 2);
      [o.left, o.right] = dot(sub(a.p, b.p), right) < 0 ? [a, b] : [b, a];
    }
    if (!o.hip && free.length) o.hip = free[0];
    return o.hip || o.left || o.right ? o : null;
  };
  // which of its own ways is `v` for something that is turned as M is, and back again
  const into = (M, v) => M.map(a => dot(a, v)),
    out = (M, v) => add(add(mul(M[0], v[0]), mul(M[1], v[1])), mul(M[2], v[2]));
  const learn = (o, m) => {
    rest = null;
    if (!o) return;
    const f = norm([-m[8], 0, -m[10]]);
    rest = { hip: o.hip && norm(sub(o.hip.p, [m[12], m[13], m[14]])) };
    for (const k of ["left", "right"]) rest[k] = o[k] && { y: o[k].p[1], f: into(o[k].M, f) };
  };
  // what a body is to do about it, in the room: {lean: [from, to], left: {p, f, up}, right}
  const does = (o, m) => {
    if (!o || !rest) return null;
    const q = {};
    if (o.hip && rest.hip) q.lean = [rest.hip, norm(sub(o.hip.p, [m[12], m[13], m[14]]))];
    for (const k of ["left", "right"]) if (o[k] && rest[k]) q[k] = { p: o[k].p, up: o[k].p[1] - rest[k].y, f: out(o[k].M, rest[k].f) }; // prettier-ignore
    return q;
  };
  // ---- the body. me: as it is to be drawn; q: {lean: [from, to], feet: {1: {p, f}, -1: ...}} on the isles. All of it from the hips down goes where the hips are, about the head, and each leg reaches from there to its foot; the knee bends as knees do
  const stand = (me, q) => {
    const I = b3Limbs(me.name),
      M = me.M,
      k2 = M[0] ** 2 + M[1] ** 2 + M[2] ** 2,
      own = v => [0, 1, 2].map(a => (M[a * 4] * v[0] + M[a * 4 + 1] * v[1] + M[a * 4 + 2] * v[2]) / k2),
      { mm, mv, onto, at: on } = B3B;
    if (!I.bends || I.legs.length !== 2) return;
    const L = (me.pose = Object.assign({}, me.pose, { L: me.pose.L.slice() })).L,
      turn = (list, R, a, to) => {
        for (const j of list) L[j] = Object.assign({}, L[j], { m: mm(R, L[j].m), o: add(mv(R, sub(L[j].o, a)), to) });
      };
    if (q.lean && I.head >= 0) {
      const a = on(L[I.head], I.R[I.head].slice(2, 5)),
        skull = new Set([I.head, ...I.kids[I.head]]);
      turn(
        L.map((_, j) => j).filter(j => !skull.has(j)),
        onto(norm(own(q.lean[0])), norm(own(q.lean[1]))),
        a,
        a,
      );
    }
    for (const l of I.legs) {
      const f = q.feet && q.feet[l.side];
      if (!f) continue;
      const A = on(L[l.i], l.P),
        B = on(L[l.s], l.K),
        foot = l.f < 0 ? l.s : l.f,
        C = on(L[foot], l.ankle),
        t = own(sub(f.p, [M[12], M[13], M[14]])),
        ahead = norm(own(f.f)),
        J = B3B.joint(A, B, C, t, ahead);
      turn([l.i, ...I.kids[l.i]], onto(sub(B, A), sub(J.B, A)), A, A);
      const C1 = on(L[foot], l.ankle);
      turn([l.s, ...I.kids[l.s]], onto(sub(C1, J.B), sub(J.C, J.B)), J.B, J.B);
      if (l.f < 0) continue;
      // (the sole as the foot that wears the tracker has it)
      const x = norm(cross([0, 1, 0], ahead)),
        y = cross(ahead, x),
        R0 = [x[0], y[0], ahead[0], x[1], y[1], ahead[1], x[2], y[2], ahead[2]];
      for (const j of [l.f, ...I.kids[l.f]]) L[j] = Object.assign({}, L[j], { m: R0, o: sub(J.C, mv(R0, l.ankle)) });
    }
  };
  return {
    at,
    learn,
    does,
    stand,
    shut,
    // (for a script: as if it had come over the line)
    hear: q => ((said = q), (when = performance.now())),
    get on() {
      return !!said && performance.now() - when < 1500;
    },
  };
})();
