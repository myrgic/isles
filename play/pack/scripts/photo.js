// The camera you carry: Photo opens it. Friends who are about come over, stand beside you and hold still in one pose or another, what turns the camera anywhere goes round, what brings it nearer does so, the stick moves what is in the middle, and the lens blurs what is behind as much as you like. isles.js calls start, open, shut, tick, eye, scene, offer, pan. Author: wingnut.
"use strict";
const PHOTO = (() => {
  const { add, sub, mul, mix, len } = b3,
    POSES = [
      ["Mixed", ["cheer", "wave", "flex", "laugh", "dance", "sit", "think", ""]],
      ["Cheer", ["cheer"]],
      ["Wave", ["wave"]],
      ["Dance", ["dance"]],
      ["Laugh", ["laugh"]],
      ["Flex", ["flex"]],
      ["Sit", ["sit"]],
      ["Think", ["think"]],
      ["Just stand", [""]],
    ],
    BLURS = [
      ["a little", 0.02, 0.016],
      ["a lot", 0.05, 0.032],
      ["none", 0, 0],
    ],
    MOST = 4;
  let H = null,
    A = null,
    T = 0,
    X = null,
    pose = 0,
    blur = 0;
  // beside me, seen from the camera: right, left, further right, further left, a little behind
  const spot = i => {
    const m = A.st.me,
      side = [1, -1, 2, -2][i] * 8.6,
      back = i > 1 ? 4 : 1.5,
      c = Math.cos(X.yaw),
      s = Math.sin(X.yaw);
    return [m.x + c * side - s * back, m.z - s * side - c * back];
  };
  const stands = (b, i) => {
    const L = POSES[pose][1],
      a = L[(i + 1) % L.length];
    if (b.act !== a) {
      if (a) H.pose(b, a);
      else if (b.act) H.rest(b);
    }
  };
  const label = () => ({
    act: [
      "Take it",
      () => {
        H.snap();
        const f = document.getElementById("finder");
        f.classList.remove("flash");
        void f.offsetWidth;
        f.classList.add("flash");
      },
    ],
    fish: ["Pose: " + POSES[pose][0].toLowerCase(), () => (pose = (pose + 1) % POSES.length)],
    deck: ["Blur: " + BLURS[blur][0], () => (blur = (blur + 1) % BLURS.length)],
  });
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    open: () => {
      if (X) return;
      const st = A.st,
        m = st.me,
        c = A.camera();
      X = {
        yaw: st.yaw,
        off: [0, 0],
        cam: { eye: c.eye, to: c.to, fov: c.fov },
        u: 0,
        was: [st.pitch, st.zoom],
        L: H.near().slice(0, MOST),
      };
      st.pitch = Math.min(st.pitch, 0.16);
      st.zoom = 1;
      X.L.forEach((b, i) => {
        const p = spot(i);
        b.photo = H.fits(p[0], p[1]) ? p : null;
        if (b.photo) H.send(b, p);
      });
      m.look = st.yaw;
      document.body.classList.add("shooting");
      document.getElementById("finder").hidden = false;
      H.done("Done");
    },
    shut: () => {
      if (!X) return;
      for (const b of X.L) {
        b.photo = null;
        if (b.act) H.rest(b);
        b.hold = 0.5;
      }
      if (A.st.me.act) H.rest(A.st.me);
      [A.st.pitch, A.st.zoom] = X.was;
      X = null;
      document.body.classList.remove("shooting");
      document.getElementById("finder").hidden = true;
      A.cv.focus();
    },
    get on() {
      return !!X;
    },
    // the stick, across and nearer, in the picture's own directions
    pan: (dx, dz, dt) => {
      const l = Math.hypot(X.off[0] + dx * dt * 14, X.off[1] + dz * dt * 14);
      if (l < 22) X.off = [X.off[0] + dx * dt * 14, X.off[1] + dz * dt * 14];
    },
    tick: dt => {
      T += dt;
      if (!X) return;
      if (H.busy()) return PHOTO.shut();
      X.u = Math.min(1, X.u + dt * 1.6);
      const m = A.st.me,
        e = X.cam.eye;
      if (!A.st.me.deck) {
        // (nobody walks while it is open, so what walking looks after is looked after here)
        m.yaw += A.turn(Math.atan2(e[0] - m.x, e[2] - m.z) - m.yaw) * Math.min(1, dt * 8);
        m.want = m.yaw;
        m.amp *= Math.exp(-dt * 9);
        m.actK = Math.max(0, Math.min(1, m.actK + (m.act && !m.stop ? dt * 2.6 : -dt * 4.5)));
        if (m.actK === 0 && m.stop) {
          m.act = "";
          m.stop = false;
        }
        if (X.u >= 1) stands(m, 0);
      }
      X.L.forEach((b, i) => {
        if (!b.photo) return;
        b.hold = 1;
        const d = Math.hypot(b.x - b.photo[0], b.z - b.photo[1]);
        if (d > 2 && b.path && b.path.length) {
          b.hold = 0;
          return;
        }
        b.path = b.then = null;
        b.want = b.yaw + A.turn(Math.atan2(e[0] - b.x, e[2] - b.z) - b.yaw);
        b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 8);
        stands(b, i + 1);
      });
    },
    eye: () => {
      if (!X) return null;
      const st = A.st,
        m = st.me,
        a = A.cv.width / A.cv.height || 1,
        q = m.deck ? [m.deck[12], m.deck[13], m.deck[14]] : [m.x, m.y + (m.up || 0), m.z],
        h = Math.min(m.size, 30),
        // (as many as came, that wide)
        wide = X.L.filter(b => b.photo).length,
        d = (h * 1.5 + 13 + wide * 5) * st.zoom * Math.max(1, Math.min(2.4, 1.25 / a)),
        to = [q[0] + X.off[0], q[1] + h * 0.56, q[2] + X.off[1]],
        eye = [
          to[0] + Math.sin(st.yaw) * Math.cos(st.pitch) * d,
          to[1] + Math.sin(st.pitch) * d,
          to[2] + Math.cos(st.yaw) * Math.cos(st.pitch) * d,
        ];
      eye[1] = Math.max(eye[1], A.high(eye[0], eye[2]) + 1.6);
      const k = X.u * X.u * (3 - 2 * X.u);
      X.cam.eye = mix(X.cam.eye, eye, X.u < 1 ? k : 0.3);
      X.cam.to = mix(X.cam.to, to, X.u < 1 ? k : 0.3);
      X.cam.fov += (0.6 - X.cam.fov) * 0.2;
      // (see: what stands before the lens opens up, as it does when he walks)
      return { eye: X.cam.eye, to: X.cam.to, fov: X.cam.fov, focus: len(sub(q, X.cam.eye)), see: true };
    },
    scene: s => {
      if (!X) return;
      const [, wide, most] = BLURS[blur],
        m = A.st.me,
        at = len(sub([m.deck ? m.deck[12] : m.x, X.cam.to[1], m.deck ? m.deck[14] : m.z], X.cam.eye));
      s.lens = wide ? { at, wide, most, deep: 7 } : null;
    },
    offer: () => (X ? label() : null),
  };
})();
