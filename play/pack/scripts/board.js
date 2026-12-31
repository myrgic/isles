// The notice board by the landing stage on Hearth Isle: a note for each thing there is to do, with how far you have got. Touch one and a trail of sparks goes ahead of you to the place. isles.js calls start, put, offer, open, up, tick, eye, scene, lay, key. Author: wingnut.
"use strict";
const BOARD = (() => {
  const { add, mul, mix, sub, len } = b3,
    AT = PLAN.hearth.BOARD,
    YAW = PLAN.hearth.BOARD_YAW,
    UP = 5.2;
  // (three across, or two on a screen that is higher than it is wide)
  let cols = 3,
    W = 15,
    HT = 9.4;
  let H = null,
    A = null,
    T = 0,
    X = null,
    W3 = null,
    m = null,
    y0 = 0,
    guide = null, // {x, z, t}: where the sparks go
    made = 0;
  const ease = t => t * t * (3 - 2 * t),
    c = Math.cos(YAW),
    s = Math.sin(YAW),
    // across the board, up it, and out from it
    at = (u, v, w = 0) => [AT[0] + c * u + s * w, y0 + UP + v, AT[1] - s * u + c * w];
  // where the six of them hang
  const spot = i => [((i % cols) - (cols - 1) / 2) * 4.55, HT - 2.85 - Math.floor(i / cols) * 3.95],
    PAPER = [0xfff4d8, 0xffe2dc, 0xe2f0ff, 0xe6f6dc, 0xfff0c0, 0xf0e4ff].map(b3.hex);
  const shape = () => {
    cols = innerWidth < innerHeight * 0.85 ? 2 : 3;
    W = cols === 2 ? 10.4 : 15;
    HT = cols === 2 ? 13.3 : 9.4;
  };
  const build = () => {
    shape();
    made = cols;
    const M = new B3Mesh(),
      hx = b3.hex,
      wood = hx(0xa06a3a),
      dark = hx(0x6e4628),
      roof = hx(0xb8492e),
      // a box across, up and out, that turns with the board
      box = (u, v, w, a, b, d, col, tilt = 0) => {
        const P = (i, j, k) => {
          const x = i * a * 0.5,
            y = j * b * 0.5,
            p = at(
              u + x * Math.cos(tilt) - y * Math.sin(tilt),
              v + x * Math.sin(tilt) + y * Math.cos(tilt),
              w + k * d * 0.5,
            );
          return p;
        };
        for (const [n, f] of [
          [
            [s, 0, c],
            [
              [-1, -1, 1],
              [1, -1, 1],
              [1, 1, 1],
              [-1, 1, 1],
            ],
          ],
          [
            [-s, 0, -c],
            [
              [1, -1, -1],
              [-1, -1, -1],
              [-1, 1, -1],
              [1, 1, -1],
            ],
          ],
          [
            [c, 0, -s],
            [
              [1, -1, 1],
              [1, -1, -1],
              [1, 1, -1],
              [1, 1, 1],
            ],
          ],
          [
            [-c, 0, s],
            [
              [-1, -1, -1],
              [-1, -1, 1],
              [-1, 1, 1],
              [-1, 1, -1],
            ],
          ],
          [
            [0, 1, 0],
            [
              [-1, 1, 1],
              [1, 1, 1],
              [1, 1, -1],
              [-1, 1, -1],
            ],
          ],
          [
            [0, -1, 0],
            [
              [-1, -1, -1],
              [1, -1, -1],
              [1, -1, 1],
              [-1, -1, 1],
            ],
          ],
        ])
          M.quad(...f.map(q => P(...q)), col, 0, col === roof && n[1] > 0 ? 0 : -1, n);
      };
    M.seed = b3.rnd(6);
    for (const q of [-1, 1]) {
      box(q * (W / 2 + 0.4), (HT - UP - 1) / 2, 0, 0.9, HT + UP + 2, 0.9, dark);
    }
    for (let i = 0; i < Math.round(HT / 1.56); i++)
      box(0, 0.8 + i * 1.56, 0, W, 1.5, 0.5, mul(wood, 0.93 + (i % 3) * 0.05));
    for (const v of [0, HT]) box(0, v, 0.1, W + 1.4, 0.5, 0.9, dark);
    // a little roof against the rain
    for (const q of [-1, 1]) box(q * W * 0.293, HT + 1.9 - (15 - W) * 0.12, 0.2, W * 0.653, 0.45, 3.2, roof, -q * 0.24);
    // the notes, each a little askew, on a pin
    for (let i = 0; i < 6; i++) {
      const [u, v] = spot(i),
        t = Math.sin(i * 2.7 + 1) * 0.05;
      box(u, v, 0.32, 4.15, 3.45, 0.06, mul(PAPER[i], 1.45), t);
      box(u, v + 1.45, 0.42, 0.36, 0.36, 0.2, [hx(0xe0483c), hx(0x3f8ad8), hx(0x3fa05a)][i % 3]);
    }
    return { m: A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)) };
  };
  const near = () => {
    const b = A.st.me,
      f = at(0, 0, 9);
    return Math.hypot(b.x - f[0], b.z - f[2]) < 10;
  };
  const up = () => {
    if (!X) return;
    X.shut = true;
    W3.show(false);
    document.body.classList.remove("atfire");
    A.cv.focus();
  };
  const lead = n => {
    up();
    guide = { x: n.at[0], z: n.at[1], t: 0, n: 0 };
    SOUND.find(2);
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      W3 = TOUCH("boardtags");
    },
    put: api => {
      A = api;
      y0 = A.high(...AT);
      m = null;
    },
    AT,
    // (where it stands)
    where: () => at(0, 0, 0),
    offer: () => (near() ? ["Read the board", BOARD.open] : null),
    open: () => {
      const cam = H.cam();
      X = { cam: { eye: cam.eye.slice(), to: cam.to.slice(), fov: cam.fov }, u: 0, notes: H.notes() };
      guide = null;
      shape();
      if (m && made !== cols) {
        A.R.drop(m.m);
        m = null;
      }
      H.done("Done");
      document.body.classList.add("atfire");
      W3.show(true);
    },
    up,
    get on() {
      return !!X && !X.shut;
    },
    tick: d => {
      T += d;
      if (guide) {
        guide.t += d;
        const b = A.st.me;
        if (Math.hypot(guide.x - b.x, guide.z - b.z) < 9 || guide.t > 120) guide = null;
      }
      if (!X) return;
      X.u = X.shut ? X.u - d * 2.4 : Math.min(1, X.u + d * 1.5);
      if (X.u <= 0) return void (X = null);
      if (X.shut) return;
      if (X.u > 0.75)
        X.notes.forEach((n, i) => {
          const [u, v] = spot(i),
            e = W3.tag("n" + i, n.t, at(u, v - 0.1, 0.5), () => lead(n), { cls: "note" });
          if (e.dataset.s !== n.s) {
            e.dataset.s = n.s;
            e.replaceChildren(n.t, Object.assign(document.createElement("small"), { textContent: n.s }));
          }
        });
      W3.sweep(A.cv);
    },
    key: e => {
      if (!X || X.shut) return false;
      e.preventDefault();
      if (e.repeat) return true;
      const L = [...document.querySelectorAll("#boardtags button")],
        i = L.indexOf(document.activeElement),
        k = e.code;
      if (/^(Escape|Space|KeyC)$/.test(k)) up();
      else if (/^(KeyE|Enter)$/.test(k)) L[i] ? L[i].click() : up();
      else if (L.length && /^(Arrow|Key[WASD]|Digit)/.test(k)) {
        const by = /Up|KeyW|Digit1/.test(k)
          ? -cols
          : /Down|KeyS/.test(k)
            ? cols
            : /Left|KeyA|Digit[23]/.test(k)
              ? -1
              : 1;
        L[i < 0 ? 0 : (i + by + 6) % 6].focus();
      }
      return true;
    },
    eye: () => {
      if (!X) return null;
      const n = A.camera(),
        a = A.cv.width / A.cv.height || 1,
        // (as far off as it takes for all of it to be in the picture)
        far = Math.max(HT * 1.85, (W * 1.62) / Math.max(0.4, a) + 1),
        k = ease(Math.max(0, Math.min(1, X.u))),
        from = X.shut || X.u >= 1 ? n : X.cam;
      return {
        eye: mix(from.eye, at(0, HT / 2 + 0.6, far), k),
        to: mix(from.to, at(0, HT / 2 + 0.1, 0), k),
        fov: from.fov + (0.62 - from.fov) * k,
        focus: far,
      };
    },
    lay: () => {
      if (!X || X.shut) return;
      const e = BOARD.eye();
      // (as large as the paper they are written on)
      const a = innerHeight / (2 * Math.tan(e.fov / 2) * len(sub(e.to, e.eye)));
      document.getElementById("boardtags").style.setProperty("--note", Math.round(a * 4) + "px");
      document.getElementById("boardtags").style.setProperty("--tall", Math.round(a * 3.1) + "px");
      W3.lay(e, e.fov, true);
    },
    scene: (o, out) => {
      const b = A.st.me;
      // (what the camera goes through on its way thins out, as it does when I walk: S.hole, src/b3dgl.js. The window goes over from me to the board)
      if (X) {
        const k = ease(Math.max(0, Math.min(1, X.u))),
          r = b.size * 0.95 + 2;
        o.hole = {
          p: mix([b.x, b.y + b.size * 0.52, b.z], at(0, HT / 2, 0), k),
          r: r + (Math.hypot(W, HT) * 1.2 - r) * k,
          y: b.y,
          // (whoever is behind the board doesn't show through it)
          far: 260 * (1 - k),
        };
      }
      if (Math.hypot(b.x - AT[0], b.z - AT[1]) < 230) {
        if (!m) m = build();
        o.world = o.world.concat(m);
        if (H.dark() && Math.hypot(b.x - AT[0], b.z - AT[1]) < 40)
          out.lamp(at(0, HT + 1, 4), 22, [1.3, 0.95, 0.6], 0.9);
      }
      if (X && !X.shut) {
        if (A.st.tod !== "day") {
          out.lamps.length = Math.min(3, out.lamps.length);
          out.lamp(at(0, HT * 0.7, 9), 26, [1.25, 1, 0.75], 0.75);
        }

        // (whoever reads is not in his own way)
        o.mons = o.mons.filter(q => Math.hypot(q.M[12] - at(0, 0, 12)[0], q.M[14] - at(0, 0, 12)[2]) > 12);
        return;
      }
      if (!guide) return;
      const d = Math.hypot(guide.x - b.x, guide.z - b.z),
        L = Math.min(d, 46);
      for (let i = 0; i < 26; i++) {
        const q = (i / 26 + T * 0.32) % 1,
          l = 3 + q * L;
        if (l > d) continue;
        const x = b.x + ((guide.x - b.x) / d) * l,
          z = b.z + ((guide.z - b.z) / d) * l,
          y = Math.max(A.high(x, z), H.sea) + 1.2 + Math.sin(l * 0.6 + T * 3) * 0.5;
        out.dot([x, y, z], 0.55 + 0.3 * Math.sin(i * 2 + T * 6), [1, 0.92, 0.5], Math.sin(q * Math.PI), {
          s: 2,
          add: 0.5,
        });
      }
      // and where it is that they go
      const y = Math.max(A.high(guide.x, guide.z), H.sea);
      for (let i = 0; i < 3; i++)
        out.dot([guide.x, y + 9 + i * 2.2 + Math.sin(T * 3) * 0.8, guide.z], 1.4 - i * 0.3, [1, 0.88, 0.4], 0.95, {
          s: 14,
          r: T,
          add: 0.3,
        });
    },
    get guide() {
      return guide;
    },
  };
})();
