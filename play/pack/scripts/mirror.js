// Mirrors in a headset, as one has them in VRChat: one to stand before, which goes where one puts it, and a small one of one's own face at the edge of what one sees. Both are off until somebody asks for them, for whatever is in them is drawn once more. A panel beside the mirror says how large it is, how clear, what it shows (me, people, everything), whether a fist can take it, whether it stays or comes along, and keeps three ways of having it.
// What is seen in a mirror is what one would see from behind it, through its frame, from as far behind as one stands before it. That is all this does: a camera there, whose picture ends at the four corners of the mirror. Where only people are asked for there is no land to draw, so it is quick, and one sees through it all round them.
// headset.js: draw after both eyes, pane() and panel() among its own, anchor before that. What was chosen is kept (S.mirror). Author: wingnut.
"use strict";
const MIRROR = (() => {
  const { add, sub, mul, dot, cross } = b3,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    PX = 640,
    // (as most have theirs: oneself and nothing behind, no frame, a little to be seen through; it comes along, and no fist takes it by mistake. One points and reaches through it at whatever is behind: it is in nobody's way. Vroku, 2026-12-30)
    PLAIN = { w: 1.1, h: 1.9, clear: 0.85, shows: "me", grab: 0, along: 1 },
    SHOWS = [["me", "Me"], ["people", "People"], ["all", "Everything"]]; // prettier-ignore
  let H = null,
    at = null, // {c: its middle in the room, r, u, n: to its right, up, and out of it; w: where that is on the isles, [c, n]}
    gl = null,
    T = null, // one picture for each eye, and one of the face
    face = false,
    turn = 0,
    laid = null, // where the face is just now, in the room
    save = false; // the next slot that is pressed is written to
  const kept = () => {
    const o = H.S.mirror && typeof H.S.mirror === "object" ? H.S.mirror : (H.S.mirror = {});
    for (const k in PLAIN) if (typeof o[k] !== typeof PLAIN[k]) o[k] = PLAIN[k];
    o.w = clamp(o.w, 0.3, 3.5);
    o.h = clamp(o.h, 0.3, 2.6);
    o.clear = clamp(o.clear, 0.2, 1);
    if (!SHOWS.some(q => q[0] === o.shows)) o.shows = "me";
    if (!Array.isArray(o.slots)) o.slots = [null, null, null];
    return o;
  };
  const set = (k, v) => {
    kept()[k] = v;
    kept();
    H.keep();
  };
  const picture = () => {
    const t = gl.createTexture(),
      f = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PX, PX, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f };
  };
  // is it by somebody, between their knees and the top of their hat? What they hold is
  const by = (M, bodies) =>
    bodies.some(b => {
      const q = b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + (b.up || 0), b.z],
        s = b.size || 16;
      return Math.hypot(M[12] - q[0], M[14] - q[2]) < s * 0.55 && M[13] > q[1] + s * 0.12 && M[13] < q[1] + s * 1.3;
    });
  // what may be on or in the hands of somebody, by the names such things go by (thing, isles.js), and not a hat for sale that lies near
  const HELD = /^(hat|hi|bow|nock|rod|round|scoop|board|sledge|can$|held|photo|cam|glass|spy|carry)/;
  // the people there are, or me alone, with whatever each has on or in their hands
  const only = (mons, bodies) =>
    mons.filter(
      m =>
      bodies.some(b => m.who === b.id && m.name === b.name) || (typeof m.who === "string" && HELD.test(m.who) && by(m.M, bodies)), // prettier-ignore
    );
  // one picture: from p, with x to the right, u up and k toward whoever looks; P: how it is thrown
  const shoot = (s, whole, { p, x, u, k, P, near, fov }, shows, f, go) => {
    const was = {};
    const lend = o => {
      for (const q in o) {
        was[q] = s[q];
        s[q] = o[q];
      }
    };
    // (in here I have a head, and my hat on it)
    const mons = whole.map(m => (m.bare ? Object.assign({}, m, { bare: null }) : m));
    lend({
      cam: {
        eye: p,
        to: sub(p, mul(k, 40)),
        fov,
        focus: 200,
        V: new Float32Array([x[0], u[0], k[0], 0, x[1], u[1], k[1], 0, x[2], u[2], k[2], 0, -dot(x, p), -dot(u, p), -dot(k, p), 1]), // prettier-ignore
        PJ: P,
        near,
        again: true,
        into: { f, at: [0, 0, PX, PX], alone: shows !== "all" },
      },
      mons: shows === "all" ? mons : only(mons, H.people(shows === "me")),
      panes: null,
    });
    if (shows !== "all")
      lend({
        world: s.world.filter(w => w.M && !w.sky && !w.air && by(w.M, H.people(shows === "me"))),
        props: [],
        sprites: null,
        fx: null,
        sea: null,
        snow: null,
        clouds: null,
      });
    try {
      go(s);
    } finally {
      // (or whoever wipes the picture before the next one wipes this)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      for (const q in was) s[q] = was[q];
    }
  };
  const throws = (l, r, b, t, n, far) => {
    const P = new Float32Array(16);
    P[0] = (2 * n) / (r - l);
    P[5] = (2 * n) / (t - b);
    P[8] = (r + l) / (r - l);
    P[9] = (t + b) / (t - b);
    P[10] = (far + n) / (n - far);
    P[11] = -1;
    P[14] = (2 * far * n) / (n - far);
    return P;
  };
  // place, way: from the room to the isles; eyes: where each eye is on the isles; go(s): draws it as large as an eye is drawn
  const draw = (s, eyes, { place, way, unit, whole }, go) => {
    if (!at && !face) return;
    if (!T) T = [picture(), picture(), picture()];
    const far = (s.env && s.env.far) || 900,
      O = kept(),
      n0 = turn++;
    if (at) {
      // (each eye's picture in every other of ours)
      const i = n0 % eyes.length,
        e = eyes[i],
        c = place(at.c),
        [r, u, n] = [at.r, at.u, at.n].map(way),
        d = dot(sub(e, c), n);
      // (from behind there is nothing in it)
      if (d > unit * 0.05) {
        const w = (O.w * unit) / 2,
          h = (O.h * unit) / 2,
          p = sub(e, mul(n, 2 * d)),
          x = mul(r, -1),
          o = sub(c, p),
          ox = dot(o, x),
          oy = dot(o, u);
        shoot(s, whole, { p, x, u, k: mul(n, -1), P: throws(ox - w, ox + w, oy - h, oy + h, d, far), near: d, fov: 2 * Math.atan(h / d) }, O.shows, T[i].f, go); // prettier-ignore
      }
    }
    if (face && n0 % 3 === 0) {
      // from a little before my own face, straight at it
      const f = H.face(),
        k = f.d,
        x = b3.norm(cross([0, 1, 0], k)),
        u = cross(k, x),
        l = f.size * 1.5,
        t = Math.tan(0.17),
        n = l * 0.3;
      shoot(s, whole, { p: add(f.at, mul(k, l)), x, u, k, P: throws(-n * t, n * t, -n * t, n * t, n, far), near: n, fov: 0.34 }, "me", T[2].f, go); // prettier-ignore
    }
  };
  // ---- the panel beside it
  const pan = { cv: null, v: 0, t: "", rows: [], over: -1, w: 0.42, h: 0.6 };
  const list = () => {
    const O = kept(),
      cm = v => Math.round(v * 100) + " cm",
      step = (k, by) => () => set(k, +(O[k] + by).toFixed(2)),
      both = k => () => (set("w", +(O.w * k).toFixed(2)), set("h", +(O.h * k).toFixed(2))),
      load = i => () => {
        if (save) {
          O.slots[i] = Object.fromEntries(Object.keys(PLAIN).map(k => [k, O[k]]));
          save = false;
        } else if (O.slots[i])
          for (const k in PLAIN) if (typeof O.slots[i][k] === typeof PLAIN[k]) O[k] = O.slots[i][k];
        kept();
        H.keep();
      },
      // [what is said, [[a word, what it does, is it so just now], …]]
      L = [
        [
          "Size",
          [
            ["Smaller", both(0.87)],
            ["Larger", both(1.15)],
          ],
        ],
        [
          "Width " + cm(O.w),
          [
            ["−", step("w", -0.1)],
            ["+", step("w", 0.1)],
          ],
        ],
        [
          "Height " + cm(O.h),
          [
            ["−", step("h", -0.1)],
            ["+", step("h", 0.1)],
          ],
        ],
        ["Clear", [1, 0.85, 0.6, 0.35].map(v => [Math.round(v * 100) + "%", () => set("clear", v), O.clear === v])],
        ["Shows", SHOWS.map(([k, t]) => [t, () => set("shows", k), O.shows === k])],
        [
          "It",
          [
            ["Stays here", () => set("along", 0), !O.along],
            ["Comes along", () => set("along", 1), !!O.along],
          ],
        ],
        [
          "Fist",
          [
            ["Can take it", () => set("grab", 1), !!O.grab],
            ["Can't", () => set("grab", 0), !O.grab],
          ],
        ],
        [
          "Face",
          [
            ["Off", () => (face = false), !face],
            ["On", () => (face = true), face],
          ],
        ],
        [save ? "Save as" : "Mine", [...[0, 1, 2].map(i => [(O.slots[i] ? "● " : "") + (i + 1), load(i)]), [save ? "Not now" : "Save", () => (save = !save), save]]], // prettier-ignore
        ["", [["Put it away", () => (at = null)]]],
      ],
      key = JSON.stringify([L, pan.over]);
    if (key === pan.t) return pan;
    pan.t = key;
    if (!pan.cv) ((pan.cv = document.createElement("canvas")), (pan.cv.width = 560), (pan.cv.height = 640));
    const W = 560,
      TALL = 640,
      ROW = 61,
      g = pan.cv.getContext("2d");
    g.clearRect(0, 0, W, TALL);
    g.fillStyle = "#12324af2";
    g.beginPath();
    g.roundRect(0, 0, W, TALL, 26);
    g.fill();
    g.textBaseline = "middle";
    pan.rows = [];
    L.forEach(([t, B], j) => {
      const y = 14 + j * ROW,
        x0 = t ? 172 : 16,
        w = (W - 14 - x0) / B.length;
      g.font = "600 21px sans-serif";
      g.fillStyle = "#c9dbe6";
      g.textAlign = "left";
      g.fillText(t, 20, y + ROW / 2, 148);
      B.forEach(([b, f, is], i) => {
        const n = pan.rows.length,
          x = x0 + i * w,
          lit = n === pan.over;
        pan.rows.push([x / W, y / TALL, (x + w) / W, (y + ROW) / TALL, f]);
        g.fillStyle = lit ? "#ffc62e" : is ? "#fff" : "#2c5672";
        g.beginPath();
        g.roundRect(x + 3, y + 5, w - 6, ROW - 10, 15);
        g.fill();
        g.fillStyle = lit || is ? "#12324a" : "#fff";
        g.font = "700 20px sans-serif";
        g.textAlign = "center";
        g.fillText(b, x + w / 2, y + ROW / 2 + 1, w - 16);
      });
    });
    pan.v++;
    return pan;
  };
  return {
    start: h => (H = h),
    // put up before whoever asks, or taken away. e: where their eyes are in the room, a: which way they look, floor: how high the floor is there
    toggle: (g, e, a, floor) => {
      gl = g;
      if (at) return (at = null);
      const n = [Math.sin(a), 0, Math.cos(a)],
        O = kept();
      at = { c: [e[0] - n[0] * 1.3, Math.max(floor + O.h / 2 + 0.05, Math.min(e[1] - 0.15, floor + 0.95)), e[2] - n[2] * 1.3], r: cross([0, 1, 0], n), u: [0, 1, 0], n, w: null }; // prettier-ignore
      return at;
    },
    draw,
    // It stays where it is on the isles, and one walks away from it; or it comes along. there, back: from the room to the isles, and from there; swim: is what I stand on under way itself?
    anchor: (there, back, sails) => {
      if (!at) return;
      if (at.w && !kept().along && !sails && !at.held) [at.c, at.n] = back(...at.w);
      at.r = cross([0, 1, 0], at.n);
      at.w = there(at.c, at.n);
    },
    // what hangs there for eye i, as headset.js hangs its own
    pane: (i, flat, eye, view) => {
      if (!T) return [];
      const neg = v => mul(v, -1),
        O = kept(),
        L = [];
      if (at) L.push({ tex: T[i % 2].t, deep: true, clear: O.clear, M: flat(at.c, neg(at.r), neg(at.u), O.w, O.h) });
      if (face) {
        // (low and to the left of what one looks at, and it stays there)
        const [x, u, k] = view;
        laid = add(eye, add(mul(k, -0.62), add(mul(x, -0.27), mul(u, -0.17))));
        L.push({ tex: T[2].t, clear: 1, M: flat(laid, neg(x), neg(u), 0.17, 0.17) });
      }
      return L;
    },
    panel: e => {
      if (!at) return null;
      list();
      const O = kept(),
        side = O.w / 2 + pan.w / 2 + 0.04,
        c = add(at.c, add(mul(at.r, side), mul(at.n, 0.06)));
      pan.h = (pan.w * 640) / 560;
      // (as high as one's own breast, however high the mirror hangs)
      c[1] = e[1] - 0.3;
      return Object.assign(pan, { c });
    },
    // may a hand there take hold of it?
    near: p => {
      if (!at || !kept().grab) return false;
      const d = sub(p, at.c);
      return Math.abs(dot(d, at.r)) < kept().w / 2 + 0.12 && Math.abs(d[1]) < kept().h / 2 + 0.12 && Math.abs(dot(d, at.n)) < 0.22; // prettier-ignore
    },
    held: v => at && (at.held = v),
    move: (d, a) => {
      if (!at) return;
      at.c = add(at.c, d);
      const c = Math.cos(a),
        s = Math.sin(a),
        n = at.n;
      at.n = [c * n[0] + s * n[2], 0, -s * n[0] + c * n[2]];
    },
    // (for a script)
    set,
    face: v => (face = v),
    off: () => ((at = null), (face = false)),
    get on() {
      return !!at || face;
    },
    get up() {
      return !!at;
    },
  };
})();
