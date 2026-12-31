// The spyglass: everybody has one, from the beginning. V, or Spyglass among what there is to do and under Items in the bag. It is held to the eye wherever one stands on an island or in a boat; what turns the camera points it, what brings the camera nearer draws it out. It sways with one's breath, the more the further it is drawn, and comes to rest while it is held still.
// The picture is really drawn from there, through a long lens (`eye`), and the haze is thinner in it: what stands out there as a grey shape has colours in it. Whatever is held in the middle for a moment is named. Friends see it in one's hands. isles.js calls start, open, shut, tick, eye, scene, held, key, pad. Author: wingnut.
"use strict";
const GLASS = (() => {
  const { sub } = b3,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    sm = (a, b, v) => b3.smooth(a, b, v),
    // how wide one sees: drawn right out, as it is taken up, pushed in
    LONG = 0.045,
    FIRST = 0.17,
    SHORT = 0.36,
    // where the game's own camera is held meanwhile, so that it can be turned either way
    MID = 0.7;
  let H = null,
    A = null,
    X = null, // {u: how far it is up, yaw, tip, fov, goal, was, still: for how long it has been held still, seen, at}
    T = 0,
    box = null,
    kit = null;
  const el = (t, c, ...k) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    e.append(...k);
    return e;
  };
  const build = () => {
    box = document.getElementById("glass");
    const b = (t, key, f) => {
      const e = el("button", "", el("span", "", t), el("kbd", "", key));
      e.onclick = () => (f(), A.cv.focus());
      return e;
    };
    box.append(
      el("div", "tube"),
      el("p", "seen"),
      el("div", "with", b("Nearer", "E", () => draw(0.72)), b("Wider", "F", () => draw(1.4)), b("Put away", "V", () => GLASS.shut())), // prettier-ignore
    );
    box.children[1].setAttribute("role", "status");
  };
  const draw = k => {
    if (!X) return;
    const g = clamp(X.goal * k, LONG, SHORT);
    if (g !== X.goal) H.click();
    X.goal = g;
  };
  const head = () => {
    const m = A.st.me;
    return m.deck
      ? [m.deck[12], m.deck[13] + m.size * 0.84, m.deck[14]]
      : [m.x, m.y + (m.up || 0) + m.size * 0.84, m.z];
  };
  // what is in the middle of it: an island, a wreck, a boat
  const names = () => {
    const e = head(),
      hit = (x, z, r) => {
        const d = Math.hypot(x - e[0], z - e[2]),
          off = Math.abs(A.turn(Math.atan2(e[0] - x, e[2] - z) - X.yaw)) * d;
        return d > r + 40 && off < r * 0.8 + d * X.fov * 0.05 ? d : 0;
      };
    // (up among the stars it is they that have names)
    if (X.tip < -0.07) {
      const c = Math.cos(X.tip);
      return STARS.named([-Math.sin(X.yaw) * c, -Math.sin(X.tip), -Math.cos(X.yaw) * c], 0.1 + X.fov * 0.6);
    }
    if (X.tip > 0.3) return "";
    let best = "",
      near = 1e9;
    const see = (n, x, z, r) => {
      const d = hit(x, z, r);
      if (d && d < near) ((near = d), (best = n));
    };
    for (const [n, x, z, r] of H.sights()) see(n, x, z, r);
    for (const q of MARKS.list) if (q.wreck || q.name) see(q.name || "A wreck", q.x, q.z, q.r || 34);
    // (not through a hill)
    if (best)
      for (let d = 30; d < near - 60; d += d < 300 ? 12 : 40)
        if (A.high(e[0] - Math.sin(X.yaw) * d, e[2] - Math.cos(X.yaw) * d) > e[1] + Math.tan(-X.tip) * d + 4) return "";
    return best;
  };
  const mesh = () => {
    if (kit) return kit;
    // along +z, its small end at the eye
    const M = new B3Mesh(),
      ring = (r0, r1, z0, z1, c, k = 0) => {
        const n = 9;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2],
            P = (t, r, z) => [Math.cos(t) * r, Math.sin(t) * r, z];
          M.quad(P(a, r0, z0), P(b, r0, z0), P(b, r1, z1), P(a, r1, z1), c, k, -1);
          M.tri([0, 0, z1], P(a, r1, z1), P(b, r1, z1), c, k, -1, [0, 0, 1]);
          M.tri([0, 0, z0], P(b, r0, z0), P(a, r0, z0), c, k, -1, [0, 0, -1]);
        }
      },
      gold = b3.hex(0xe0ac48),
      hide = b3.hex(0x7a3c34);
    ring(0.62, 0.5, -0.3, 0.2, gold, 5);
    ring(0.44, 0.44, 0.2, 2.6, gold, 5);
    ring(0.66, 0.66, 2.6, 2.9, gold, 5);
    ring(0.62, 0.66, 2.9, 5.4, hide);
    ring(0.86, 0.9, 5.4, 6, gold, 5);
    ring(0.7, 0.7, 6, 6.04, b3.hex(0xa8dcf0), 5);
    return (kit = A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)));
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      if (!box) build();
    },
    get on() {
      return !!X;
    },
    // could it be taken up just now?
    get may() {
      return !X && H.can();
    },
    open: () => {
      if (X || !H.can()) return;
      const st = A.st,
        m = st.me;
      X = { u: 0, yaw: st.yaw, tip: VIEW.on ? clamp(st.pitch, -1.15, 0.5) : clamp((st.pitch - 0.36) * 0.5, -0.12, 0.2), fov: 0.75, goal: FIRST, was: [st.pitch, st.zoom], still: 0, seen: "", at: 0 }; // prettier-ignore
      st.pitch = MID;
      st.zoom = 1;
      // (on foot one turns to what one looks at)
      if (!m.deck) m.want = m.yaw;
      box.hidden = false;
      document.body.classList.add("shooting", "spying");
      H.click();
    },
    shut: () => {
      if (!X) return;
      const st = A.st;
      if (st.me.act === "spy") H.rest(st.me);
      [st.pitch, st.zoom] = X.was;
      st.yaw = X.yaw;
      X = null;
      box.hidden = true;
      box.children[1].textContent = "";
      document.body.classList.remove("shooting", "spying");
      A.cv.focus();
    },
    // the stick points it as well, slowly
    pan: (dx, dz, dt) => {
      if (!X) return;
      X.yaw -= dx * dt * X.fov * 1.6;
      X.tip = clamp(X.tip + dz * dt * X.fov * 1.4, -1.15, 0.5);
      X.still = 0;
    },
    tick: dt => {
      T += dt;
      if (!X) return;
      if (!H.can()) return GLASS.shut();
      const st = A.st,
        m = st.me,
        k = X.fov / 0.62,
        du = A.turn(st.yaw - (X.last === undefined ? st.yaw : X.last)),
        dv = st.pitch - MID;
      // (the further it is drawn out, the finer: a hand's width on the glass is always the same way across the picture)
      X.yaw += du * k;
      X.tip = clamp(X.tip + dv * k, -1.15, 0.5);
      X.last = st.yaw;
      st.pitch = MID;
      if (st.zoom !== 1) {
        X.goal = clamp(X.goal * st.zoom ** 1.6, LONG, SHORT);
        st.zoom = 1;
      }
      X.u = Math.min(1, X.u + dt * 2.8);
      X.fov += (X.goal - X.fov) * (1 - Math.exp(-dt * 7));
      X.still = Math.abs(du) + Math.abs(dv) > 0.0015 ? 0 : X.still + dt;
      if (!m.deck) {
        m.yaw += A.turn(X.yaw + Math.PI - m.yaw) * Math.min(1, dt * 9);
        m.want = m.yaw;
        m.amp *= Math.exp(-dt * 9);
        m.actK = Math.max(0, Math.min(1, m.actK + (m.act && !m.stop ? dt * 2.6 : -dt * 4.5)));
        if (m.actK === 0 && m.stop) ((m.act = ""), (m.stop = false));
        if (!m.act) H.pose(m, "spy");
      }
      if ((X.at -= dt) < 0) {
        X.at = 0.25;
        const n = X.still > 0.7 ? names() : X.still > 0 ? X.seen : "";
        if (n !== X.seen) box.children[1].textContent = X.seen = n;
      }
      box.style.setProperty("--up", sm(0, 1, X.u).toFixed(3));
    },
    eye: () => {
      if (!X) return null;
      const e = head(),
        // breath, and a hand that is never quite still. Held on something it settles
        s = 0.013 * X.fov * (1 + 1.6 * Math.exp(-X.still * 0.9)) * 2.2,
        yaw = X.yaw + s * (Math.sin(T * 0.83) + 0.5 * Math.sin(T * 1.9 + 1)),
        p = X.tip + s * (Math.sin(T * 1.13 + 2) + 0.4 * Math.sin(T * 2.6)),
        f = 0.75 + (X.fov - 0.75) * sm(0.15, 1, X.u);
      return { eye: e, to: sub(e, [Math.sin(yaw) * Math.cos(p) * 40, Math.sin(p) * 40, Math.cos(yaw) * Math.cos(p) * 40]), fov: f, focus: 400, see: true }; // prettier-ignore
    },
    scene: s => {
      if (!X) return;
      const m = A.st.me,
        F = s.env.fog;
      if (F) s.env = Object.assign({}, s.env, { fog: [F[0] * 2.4, F[1] * 1.35, F[2], F[3] * 0.5] });
      s.hole = null;
      s.lens = null;
      const no = m.id + m.name;
      s.mons = s.mons.filter(q => q.who + q.name !== no);
    },
    // in the hands of whoever has one up
    held: s => {
      const L = [A.st.me, ...H.friends()].filter(b => b && b.act === "spy" && b.actK > 0.4 && !(X && b === A.st.me));
      if (!L.length) return;
      s.world = s.world.slice();
      for (const b of L) {
        const m = s.mons.find(q => q.who === b.id && q.name === b.name);
        if (!m || !m.pose) continue;
        const p = H.hands(m, 1),
          k = b.size / 16;
        s.world.push({ m: mesh(), M: b3.trs([p[0] - Math.sin(b.yaw) * k, p[1] + 0.3 * k, p[2] - Math.cos(b.yaw) * k], b.yaw, k, 0) }); // prettier-ignore
      }
    },
    key: e => {
      if (!X) return false;
      const k = e.code;
      if (k === "KeyV" || k === "Escape") return (e.repeat || GLASS.shut(), true);
      if (k === "KeyE" || k === "Equal") return (draw(0.82), true);
      if (k === "KeyF" || k === "Minus") return (draw(1.22), true);
      return /^(Space|Digit\d|KeyR|KeyG|KeyC|KeyP)$/.test(k);
    },
    // (for a script: point it there)
    aim: (x, z, fov) => {
      const e = head();
      X.yaw = Math.atan2(e[0] - x, e[2] - z);
      X.last = undefined;
      X.tip = 0;
      if (fov) X.goal = X.fov = fov;
      X.u = 1;
    },
  };
})();
