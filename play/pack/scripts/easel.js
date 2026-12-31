// The easel: where a body is drawn, from in front and from the side, and stands there solid while one draws. It is the studio's own stage, poses and undo (studio.js) with other pages: `kit` is what the studio is given. What is drawn is a model like any other (shape.js), with the outlines under "drawn" (sculpt.js), so it is kept, sent and loaded as all of them are. made.js opens it. A body saved by the shape modeler's page can be brought in as well: `from`.
"use strict";
const EASEL = (() => {
  const S0 = typeof SCULPT === "undefined" ? require("./sculpt.js").SCULPT : SCULPT,
    P0 = S0.PARTS,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r2 = v => Math.round(v * 100) / 100,
    r3 = v => Math.round(v * 1000) / 1000,
    NS = "http://www.w3.org/2000/svg",
    cap = s => s.charAt(0).toUpperCase() + s.slice(1),
    has = (o, k) => Object.hasOwn(o, k);
  // what is on the easel: which part, from where, its outline or the joints, which point, how near
  let E = null,
    H = null;
  const fresh = () => ({ on: "chest", view: "f", what: "line", at: 0, near: false });

  // ---- a model to begin with
  const COLOURS = { skin: "#f4d3bb", suit: "#4c5a84", shoes: "#3a3450", hair: "#6a4a3c", trim: "#f0b04c" },
    INKS = { ink: "#1b1424", white: "#ffffff", eye: "#4a8a7c", tongue: "#e0707c", brow: "#4a342c", tips: "#8a6450", trim: "#f0b04c" }; // prettier-ignore
  // (a stroke may name a colour that isn't there yet)
  const inked = (q, draw) => {
    for (const [, , c] of draw) if (!has(q.colours, c)) q.colours[c] = { c: INKS[c] || "#888888", flat: true };
    return draw;
  };
  const eyesOf = (kind, brows) => [
    ...FORMS.FACES.EYES[kind],
    ...(brows && brows !== "none" ? [["line", FORMS.FACES.BROWS[brows], "brow"]] : []),
  ];
  // (a line is at least 0.05 thick: shape.js)
  const scaled = (draw, by) => draw.map(([s, v, c]) => [s, v.map((n, i) => (s === "line" && !i ? Math.max(0.05, r3(n * by)) : r3(n * by))), c]); // prettier-ignore
  const mouthOf = (kind, w = 0.2) => scaled(FORMS.FACES.MOUTHS[kind](w, 0.05), 1);
  const body = (id, was) => {
    const q = was
      ? structuredClone(was)
      : {
          stand: "two",
          walk: "stroll",
          colours: structuredClone(COLOURS),
          eyes: { at: [0.42, -0.36], size: 0.24, turn: 12, draw: eyesOf("bright", "soft") },
          mouth: { at: [0, -0.92], width: 0.2, draw: mouthOf("smile") },
        };
    if (!was) (inked(q, q.eyes.draw), inked(q, q.mouth.draw));
    const d = structuredClone(BODIES[id].drawn),
      have = q.drawn;
    q.drawn = d;
    // (what they wear goes along, and the colours their parts had)
    if (have) {
      if (have.more) d.more = have.more;
      for (const k of ["hair", "ears", "paws"]) have[k] ? (d[k] = have[k]) : delete d[k];
      for (const k in d.parts) {
        d.parts[k].c = have.parts[k].c;
        have.parts[k].bands ? (d.parts[k].bands = have.parts[k].bands) : delete d.parts[k].bands;
      }
    }
    return q;
  };
  const start = () => body("even");
  // a body out of the shape modeler's page ({J, parts, extra}), or null if it is none
  const from = o => {
    if (!o || typeof o !== "object" || !o.J || !o.parts || o.drawn || o.stand || !o.parts.head || !Array.isArray(o.parts.head.f)) return null; // prettier-ignore
    const q = start(),
      names = ["skin", "suit", "skin", "hair", "trim"],
      round = L => (Array.isArray(L) ? L.map(p => (Array.isArray(p) ? p.map(v => (Number.isFinite(v) ? r2(v) : v)) : p)) : L), // prettier-ignore
      dress = e => ({
        c: (typeof e.m === "number" && names[e.m]) || "skin",
        f: round(e.f),
        ...(e.s ? { s: round(e.s) } : null),
        n: e.n,
        k: e.k,
      }),
      d = { J: {}, parts: {} };
    for (const k of S0.JOINTS) d.J[k] = Array.isArray(o.J[k]) ? o.J[k].map(r2) : o.J[k];
    for (const k in P0) {
      const e = o.parts[k];
      if (!e || typeof e !== "object") return null;
      d.parts[k] = dress(e);
      if (k === "thigh" && e.m === 1) d.parts[k].bands = [[0.5, 2, "skin"]];
    }
    const more = Object.values(o.extra && typeof o.extra === "object" ? o.extra : {}).filter(e => e && typeof e === "object"); // prettier-ignore
    if (more.length)
      d.more = more.map(e => ({ name: (typeof e.name === "string" && e.name ? e.name : "Shape").slice(0, 20), bone: e.bone, at: round([e.at])[0], ...dress(e), ...(e.both ? { both: true } : null), ...(e.cut ? { cut: true } : null) })); // prettier-ignore
    if (o.hair) ((d.hair = "hair"), (d.ears = "skin"));
    if (o.fingers === false) d.paws = true;
    return { ...q, drawn: d };
  };

  // ---- the shapes there are to add, measured by the head
  const oval = (rx, ry, n = 8) => [...Array(n).keys()].map(i => [-ry * Math.cos((i / n) * 2 * Math.PI), rx * Math.sin((i / n) * 2 * Math.PI)]); // prettier-ignore
  const boxy = (rx, ry) => [[-ry, 0], [-ry, rx * 0.8], [-ry * 0.8, rx], [ry * 0.8, rx], [ry, rx * 0.8], [ry, 0], [ry, -rx * 0.8], [ry * 0.8, -rx], [-ry * 0.8, -rx], [-ry, -rx * 0.8]]; // prettier-ignore
  const ADD = {
    ball: ["Ball", '<circle cx="12" cy="12" r="7.5"/>'],
    block: ["Block", '<path d="M6 6h12v12H6z"/>'],
    lock: ["Lock of hair", '<path d="M8 4c8 0 9 8 5 16-1-6-6-8-5-16z"/>'],
    horn: ["Horns", '<path d="M7 20C6 12 9 6 17 4c-4 5-3 10-2 16z"/>'],
    ear: ["Pointed ears", '<path d="M5 18C4 11 12 7 20 5c-2 8-6 13-11 14z"/>'],
    tail: ["Tail", '<path d="M5 6c0 9 4 12 9 12 5 0 6-5 3-7"/>'],
    skirt: ["Skirt or cloak", '<path d="M9 5h6l4 14H5z"/>'],
    hollow: ["Hollow, cuts in", '<circle cx="12" cy="12" r="7" stroke-dasharray="3 3"/>'],
  };
  const middle = d => {
    const { hc, hs } = S0.headBox({ more: [], ...d });
    return { hc, hs, u: (hs[0] + hs[1] + hs[2]) / 3 };
  };
  const added = (d, kind, on) => {
    const { hc, hs, u } = middle(d),
      B = { more: [], ...d },
      scale = (L, k = u) => L.map(p => p.map(v => r2(v * k))),
      head = (x, y, z) => [hc[0] + x * hs[0], hc[1] + y * hs[1], hc[2] + z * hs[2]],
      put = (bone, p) => ({ bone, at: S0.add(p, S0.root(B, bone), -1).map(r2) }),
      base = { name: ADD[kind][0].replace(/,.*/, ""), n: 2, k: 0.12 };
    if (kind === "horn") return { ...base, ...put("head", head(0.5, -0.82, 0.2)), c: "trim", k: 0.06, both: true, f: scale([[0.2, -0.2], [-0.25, -0.16], [-0.65, 0.02], [-1.1, 0.42], [-0.62, 0.36], [-0.2, 0.24], [0.2, 0.22]]), s: scale([[0.2, -0.2], [-0.3, -0.16], [-0.75, -0.07], [-1.1, 0], [-0.75, 0.09], [-0.3, 0.16], [0.2, 0.2]]) }; // prettier-ignore
    if (kind === "ear") return { ...base, ...put("head", head(0.95, -0.1, -0.1)), c: "skin", k: 0.1, both: true, f: scale([[0.3, -0.2], [-0.1, -0.25], [-0.45, 0.35], [-0.75, 1], [-0.2, 0.62], [0.18, 0.25]]), s: scale([[0.3, 0], [0.1, 0.15], [-0.35, 0.12], [-0.75, 0], [-0.35, -0.13], [0.1, -0.15]]) }; // prettier-ignore
    if (kind === "tail") return { ...base, ...put("hips", [0, -0.05, d.J.hips[2] - 0.35]), c: "hair", k: 0.3, joint: "tail", f: scale([[0.35, 0], [0.2, 0.19], [-0.4, 0.2], [-1.2, 0.16], [-1.9, 0], [-1.2, -0.16], [-0.4, -0.2], [0.2, -0.19]], 1), s: scale([[-0.1, 0.2], [0.25, 0.1], [0.35, -0.7], [0.2, -1.4], [-0.4, -1.95], [-1.2, -2.15], [-1.9, -2.05], [-1.2, -1.8], [-0.4, -1.5], [-0.1, -1.1], [-0.15, -0.4]], 1) }; // prettier-ignore
    if (kind === "lock") return { ...base, ...put("head", head(0.55, -0.85, 0.75)), c: "hair", k: 0.05, both: true, f: scale([[-0.25, -0.2], [-0.25, 0.15], [0.25, 0.32], [0.8, 0.3], [1.25, 0.2], [0.8, 0.02], [0.25, -0.12]]), s: scale([[-0.25, -0.35], [-0.25, 0.1], [0.25, 0.3], [0.8, 0.28], [1.25, 0.12], [0.8, 0.02], [0.25, -0.05]]) }; // prettier-ignore
    if (kind === "skirt") return { ...base, ...put("hips", [0, 0, 0]), c: "trim", k: 0.05, n: 2.8, f: scale([[-0.7, -0.66], [-0.7, 0.66], [0.2, 1.2], [1.3, 1.55], [1.3, -1.55], [0.2, -1.2]], 1), s: scale([[-0.7, -0.66], [-0.7, 0.5], [0.2, 0.95], [1.3, 1.2], [1.3, -1.25], [0.2, -1.05]], 1) }; // prettier-ignore
    const e = typeof on === "number" && d.more ? d.more[on] : null,
      host = e ? e.bone : has(P0, on) ? on : "chest",
      s = S0.solid(B, e || host),
      r = clamp(s.T[0][32] * 0.6, 0.14, 0.6),
      c = S0.add(S0.add(S0.add(s.a, s.Y, s.L / 2), s.X, s.T[3][32]), s.Z, s.T[1][32]),
      form = kind === "block" ? boxy(r, r) : oval(r, r);
    return { ...base, ...put(host, c), c: "trim", ...(S0.SIDED.includes(host) ? { both: true } : null), ...(kind === "block" ? { n: 4, k: 0.05 } : kind === "hollow" ? { c: "suit", k: 0.06, cut: true } : null), f: scale(form, 1), s: scale(form, 1) }; // prettier-ignore
  };

  // ---- the paper: x is across, y is down, both in the drawing's own measure
  const partOf = (d, k) => (typeof k === "number" ? d.more[k] : d.parts[k]),
    keyOf = (k, v) => (typeof k === "number" || !P0[k].only ? v : P0[k].only),
    seen = (d, k, v) => typeof k === "number" || !P0[k].only || P0[k].only === v,
    nameOf = (d, k) => (typeof k === "number" ? d.more[k].name || "Shape" : P0[k].label);
  // how a part's own [along, across] lies on the paper, and back
  const plane = (d, k, v) => {
    const F = S0.frame({ more: [], ...d }, typeof k === "number" ? d.more[k] : k),
      W = v === "f" ? F.X : F.Z,
      i = v === "f" ? 0 : 2,
      o = [F.A[i], F.A[1]],
      a = [F.Y[i] * F.L, F.Y[1] * F.L],
      b = [W[i], W[1]],
      D = a[0] * b[1] - a[1] * b[0];
    return {
      to: ([t, w]) => [o[0] + a[0] * t + b[0] * w, o[1] + a[1] * t + b[1] * w],
      back: ([x, y]) => {
        const p = x - o[0],
          q = y - o[1];
        return Math.abs(D) < 0.02 ? null : [(p * b[1] - q * b[0]) / D, (a[0] * q - a[1] * p) / D];
      },
    };
  };
  const loop = (d, k, v) => (typeof k === "number" ? d.more[k][v] : S0.loopOf(k, v, d.parts[k][v]));
  const keysOf = d => [...Object.keys(P0), ...(d.more || []).map((e, i) => i)];
  // (the two drawings of a shape by itself are as high as each other: whoever stretches one, stretches the other)
  const level = (e, by) => {
    const to = by === "f" ? "s" : "f",
      [a, b] = S0.range(S0.curve(e[by])),
      [c, h] = S0.range(S0.curve(e[to])),
      q = (b - a) / Math.max(0.02, h - c);
    e[to] = e[to].map(([t, w]) => [r2(a + (t - c) * q), w]);
  };
  // a joint is moved, and what hangs from it goes along
  const drag = (d, j, v, dx, dy) => {
    const i = v === "f" ? 0 : 2;
    for (const k of [j, ...S0.below(j)]) {
      if (!(i === 0 && ["crown", "chin", "neck", "waist", "hips"].includes(k))) d.J[k][i] = r2(d.J[k][i] + dx);
      d.J[k][1] = r2(d.J[k][1] + dy);
    }
  };

  // ---- the kit's pages
  const T = () => STUDIO.tools,
    look = () => STUDIO.state.look;
  const seg = (label, L, v, f) => {
    const g = H.el("div", "seg");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", label);
    for (const [k, t] of L) {
      const b = T().act(t, () => f(k));
      b.setAttribute("aria-pressed", k === v);
      g.append(b);
    }
    return g;
  };
  const tick1 = (label, v, f) => {
    const i = H.el("input", "");
    i.type = "checkbox";
    i.checked = !!v;
    i.onchange = () => f(i.checked);
    return H.el("label", "check", i, H.el("span", "", label));
  };
  const again = () => T().page(true);
  const inkOf = v => (typeof v === "string" ? v : v.c);
  // which of their colours something has
  const hues = (now, f) => {
    const g = H.el("div", "dots");
    for (const [k, v] of Object.entries(look().colours)) {
      const b = T().act("", () => (f(k), again()), "dot", cap(k));
      b.title = cap(k);
      b.style.background = inkOf(v);
      b.setAttribute("aria-pressed", k === now);
      g.append(b);
    }
    return g;
  };
  const mine = q => partOf(q.drawn, E.on);
  const HINT = {
    line: "Drag a point. Tap another part to draw that one.",
    joint: "Drag a joint. What hangs from it goes along.",
  };

  const paper = () => {
    const svg = document.createElementNS(NS, "svg"),
      make = (n, a, to = svg) => {
        const e = document.createElementNS(NS, n);
        for (const k in a) e.setAttribute(k, a[k]);
        to.append(e);
        return e;
      };
    let box = null,
      grip = null;
    const path = L => "M" + L.map(p => p[0].toFixed(3) + " " + p[1].toFixed(3)).join("L") + "Z";
    const lineOf = (d, k, v) => {
      const P = plane(d, k, v);
      return S0.curve(loop(d, k, v)).map(P.to);
    };
    const whole = () => {
      const d = look().drawn,
        all = (E.near && E.what === "line" && seen(d, E.on, E.view) ? [E.on] : keysOf(d).filter(k => seen(d, k, E.view))).flatMap(k => lineOf(d, k, E.view)), // prettier-ignore
        X = all.map(p => p[0]),
        Y = all.map(p => p[1]),
        two = E.view === "f" && !E.near,
        x1 = Math.max(...X, ...(two ? X.map(x => -x) : [])),
        x0 = Math.min(...X, ...(two ? X.map(x => -x) : [])),
        [y0, y1] = [Math.min(...Y), Math.max(...Y)],
        m = 0.08 * Math.max(x1 - x0, y1 - y0) + 0.05;
      box = [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m];
      svg.setAttribute("viewBox", box.join(" "));
    };
    const paint = () => {
      const q = look(),
        d = q.drawn,
        v = E.view,
        w = svg.clientWidth || 360,
        h = svg.clientHeight || 360,
        px = Math.max(box[2] / w, box[3] / h); // one dot of the screen, in the paper's measure
      svg.replaceChildren();
      const ks = keysOf(d).filter(k => seen(d, k, v) && k !== E.on);
      if (seen(d, E.on, v)) ks.push(E.on);
      for (const k of ks) {
        const e = partOf(d, k),
          on = k === E.on && E.what === "line",
          L = path(lineOf(d, k, v)),
          fill = inkOf(q.colours[e.c] || "#888888"),
          o = { d: L, fill, "fill-opacity": e.cut ? 0.12 : E.near && !on ? 0.16 : on ? 0.95 : 0.6, stroke: on ? "#0b7a66" : "#173349", "stroke-width": px * (on ? 2.5 : 1), "stroke-opacity": on ? 1 : 0.4, "stroke-linejoin": "round", ...(e.cut ? { "stroke-dasharray": px * 5 } : null) }; // prettier-ignore
        make("path", o).dataset.k = k;
        // (the other side is this one in a mirror)
        if (v === "f" && (typeof k === "number" ? e.both : S0.SIDED.includes(k)))
          make("path", { ...o, transform: "scale(-1 1)", "fill-opacity": 0.3, "stroke-width": px }).dataset.k = k;
      }
      const dot = (p, i, on, joint) => {
        make("circle", { cx: p[0], cy: p[1], r: px * (on ? 9 : 7), fill: on ? "#ffd864" : joint ? "#bfe8ff" : "#fff", stroke: "#173349", "stroke-width": px * 2, "pointer-events": "none" }); // prettier-ignore
        // (a finger is wider than a dot)
        make("circle", { cx: p[0], cy: p[1], r: px * 19, fill: "transparent" }).dataset.i = i;
      };
      if (E.what === "joint")
        for (const j of S0.JOINTS) dot([d.J[j][v === "f" ? 0 : 2], d.J[j][1]], j, E.joint === j, true);
      else if (seen(d, E.on, v)) {
        const P = plane(d, E.on, v),
          L = partOf(d, E.on)[v];
        L.forEach((p, i) => i !== E.at && dot(P.to(p), i));
        if (L[E.at]) dot(P.to(L[E.at]), E.at, true);
      }
    };
    const at = e => {
      const M = svg.getScreenCTM();
      if (!M) return [0, 0];
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(M.inverse());
      return [p.x, p.y];
    };
    svg.addEventListener("pointerdown", e => {
      e.preventDefault();
      if (grip) return; // (a second finger)
      const i = e.target.dataset.i,
        k = e.target.dataset.k,
        // (the nearest dot, where several lie under one finger)
        p = at(e);
      svg.focus({ preventScroll: true });
      if (i !== undefined) {
        const D = [...svg.querySelectorAll("[data-i]")].map(c => [Math.hypot(c.cx.baseVal.value - p[0], c.cy.baseVal.value - p[1]), c.dataset.i]).sort((a, b) => a[0] - b[0])[0][1]; // prettier-ignore
        if (E.what === "joint") E.joint = D;
        else E.at = +D;
        grip = { p, move: false, id: e.pointerId };
      } else if (k !== undefined) {
        const n = has(P0, k) ? k : +k;
        if (E.what === "joint" || n !== E.on) {
          if (E.what === "joint") return;
          E.on = n;
          E.at = 0;
          SOUND.tap();
          again();
          return;
        }
        // (a shape by itself is taken as a whole)
        if (typeof n === "number") grip = { p, move: true, id: e.pointerId };
      }
      if (grip) svg.setPointerCapture(e.pointerId);
      paint();
    });
    svg.addEventListener("pointermove", e => {
      if (!grip || e.pointerId !== grip.id) return;
      const p = at(e),
        [dx, dy] = [p[0] - grip.p[0], p[1] - grip.p[1]];
      if (Math.abs(dx) + Math.abs(dy) < box[2] * 0.002) return;
      grip.p = p;
      if (grip.move) shift(dx, dy);
      else nudge(dx, dy);
    });
    const let1 = e => {
      if (!grip || e.pointerId !== grip.id) return;
      grip = null;
      T().settle();
      if (!E.near) (whole(), paint());
    };
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) svg.addEventListener(n, let1);
    svg.addEventListener("keydown", e => {
      const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!D) return;
      e.preventDefault();
      e.stopPropagation();
      nudge(D[0] * step(), D[1] * step());
      T().settle();
    });
    const step = () => box[3] * 0.012;
    // the point (or the joint) that is chosen goes this far
    const nudge = (dx, dy) => {
      T().change(q => {
        const d = q.drawn,
          v = E.view;
        if (E.what === "joint") return E.joint && drag(d, E.joint, v, dx, dy);
        if (!seen(d, E.on, v)) return;
        const e = partOf(d, E.on),
          P = plane(d, E.on, v),
          p = e[v][E.at];
        if (!p) return;
        const c = P.to(p),
          n = P.back([c[0] + dx, c[1] + dy]);
        if (!n) return;
        const own = typeof E.on === "number";
        e[v][E.at] = [r2(clamp(n[0], own ? -9 : -4, own ? 9 : 5)), r2(clamp(n[1], own ? -9 : -4, own ? 9 : 5))];
        if (own) level(e, v);
      }, false);
      paint();
    };
    const shift = (dx, dy) => {
      T().change(q => {
        const e = mine(q);
        e.at[E.view === "f" ? 0 : 2] = r2(clamp(e.at[E.view === "f" ? 0 : 2] + dx, -9, 9));
        e.at[1] = r2(clamp(e.at[1] + dy, -9, 9));
      }, false);
      paint();
    };
    svg.setAttribute("role", "application");
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("aria-label", "The drawing, " + (E.view === "f" ? "from in front" : "from the side") + ". Arrow keys move the chosen point"); // prettier-ignore
    svg.classList.add("paper");
    whole();
    requestAnimationFrame(paint);
    paint();
    return { svg, paint, nudge: (x, y) => (nudge(x * step(), y * step()), T().settle()) };
  };

  const ARROW = {
    left: ["M15 6l-6 6 6 6", -1, 0],
    up: ["M6 15l6-6 6 6", 0, -1],
    down: ["M6 9l6 6 6-6", 0, 1],
    right: ["M9 6l6 6-6 6", 1, 0],
  };
  const draw = () => {
    const q = look(),
      d = q.drawn,
      { act, icon, strip, slider, change, settle } = T(),
      { el } = H;
    if (typeof E.on === "number" && !(d.more && d.more[E.on])) E.on = "chest";
    // (a shoulder is drawn only from in front, a foot only from the side)
    if (E.what === "line") E.view = keyOf(E.on, E.view);
    const e = mine(q),
      own = typeof E.on === "number",
      P = paper(),
      pick = el("select", ""),
      set = f => (change(o => f(mine(o)), true), again());
    for (const k of keysOf(d)) {
      const o = el("option", "", nameOf(d, k) + (typeof k === "number" ? " (added)" : ""));
      o.value = k;
      pick.append(o);
    }
    pick.value = E.on;
    pick.setAttribute("aria-label", "Which part");
    pick.onchange = () => {
      E.on = has(P0, pick.value) ? pick.value : +pick.value;
      E.at = 0;
      again();
    };
    const next = () => {
        if (E.what === "joint") E.joint = S0.JOINTS[(S0.JOINTS.indexOf(E.joint) + 1) % S0.JOINTS.length];
        else E.at = (E.at + 1) % e[E.view].length;
        P.paint();
      },
      more = act("Add a point", () =>
        set(m => {
          const L = m[E.view],
            i = E.at % L.length,
            // (a part in the middle ends where its mirror begins)
            open = !own && P0[E.on].mid && E.view === "f" && i === L.length - 1,
            a = L[open ? i - 1 : i],
            b = L[open ? i : (i + 1) % L.length];
          L.splice(open ? i : i + 1, 0, [r2((a[0] + b[0]) / 2), r2((a[1] + b[1]) / 2)]);
          E.at = open ? i : i + 1;
        }),
      ),
      less = act("Take it out", () =>
        set(m => {
          m[E.view].splice(E.at, 1);
          E.at = Math.max(0, E.at - 1);
          if (own) level(m, E.view);
        }),
      );
    more.disabled = e[E.view] && e[E.view].length >= S0.TOP.points;
    less.disabled = e[E.view] && e[E.view].length <= 3;
    const out = [
      el(
        "section",
        "pick easel",
        seg("From where", [["f", "From the front"], ["s", "From the side"]], E.view, v => {
          if (E.what === "line" && keyOf(E.on, v) !== v) return H.toast("That one is drawn only from " + (v === "f" ? "the side" : "in front") + ".", nameOf(d, E.on)); // prettier-ignore
          E.view = v;
          E.at = 0;
          again();
        }), // prettier-ignore
        P.svg,
        el("p", "dim", HINT[E.what]),
        el(
          "div",
          "row",
          seg("What to move", [["line", "Outline"], ["joint", "Joints"]], E.what, v => {
            E.what = v;
            E.joint = E.joint || "shoulder";
            again();
          }), // prettier-ignore
          ...(E.what === "line" ? [act(E.near ? "See all" : "Closer", () => ((E.near = !E.near), again()))] : []),
        ),
        el(
          "div",
          "row nudges",
          act("Next", next),
          ...Object.entries(ARROW).map(([k, [p, x, y]]) => icon('<path d="' + p + '"/>', () => P.nudge(x, y), "Move it " + k)), // prettier-ignore
          ...(E.what === "line" ? [more, less] : []),
        ),
      ),
    ];
    if (E.what === "joint") return out;
    const size = by =>
        set(m => {
          for (const v of ["f", "s"]) m[v] = m[v].map(p => p.map(n => r2(clamp(n * by, -9, 9))));
        }),
      turn = by =>
        set(m => {
          const [c, s] = [Math.cos(by), Math.sin(by)];
          m[E.view] = m[E.view].map(([t, w]) => [r2(t * c + w * s), r2(w * c - t * s)]);
          level(m, E.view);
        });
    out.push(
      strip(
        "Which part",
        null,
        pick,
        ...(own
          ? [
              el(
                "div",
                "row",
                act("Smaller", () => size(0.9)),
                act("Larger", () => size(1.11)),
                act("Turn left", () => turn(0.2)),
                act("Turn right", () => turn(-0.2)),
              ),
              el(
                "div",
                "row",
                act("One more like it", () => {
                  if (d.more.length >= S0.TOP.more) return H.toast(S0.TOP.more + " shapes are as many as fit.", "Full");
                  change(o => {
                    const n = structuredClone(mine(o));
                    n.at[1] = r2(n.at[1] + 0.2);
                    o.drawn.more.push(n);
                  }, true, true); // prettier-ignore
                  E.on = look().drawn.more.length - 1;
                  again();
                }),
                act("Take it away", () => {
                  change(o => {
                    o.drawn.more.splice(E.on, 1);
                    if (!o.drawn.more.length) delete o.drawn.more;
                  }, true, true); // prettier-ignore
                  E.on = "chest";
                  E.at = 0;
                  again();
                }),
              ),
            ]
          : []),
      ),
      strip(
        "Its colour",
        null,
        hues(e.c, k => change(o => (mine(o).c = k))),
      ),
    );
    // stripes: how far along they go, by the part itself
    const [lo, hi] = S0.range(S0.curve(loop(d, E.on, E.view)));
    const bands = (e.bands || []).map((b, i) =>
      el(
        "div",
        "band",
        ...["Begins", "Ends"].map((t, j) =>
          slider("band" + i + j, t, clamp(b[j], lo, hi), r2(lo), r2(hi), 0.01, v =>
            change(o => (mine(o).bands[i][j] = v), false),
          ),
        ),
        hues(b[2], k => change(o => (mine(o).bands[i][2] = k))),
        el("div", "row", act("Take the stripe off", () => set(m => (m.bands.splice(i, 1), m.bands.length || delete m.bands)))), // prettier-ignore
      ),
    );
    const stripe = act("A stripe", () =>
      set(m => {
        const at = lo + (hi - lo) * 0.4,
          to = lo + (hi - lo) * 0.6,
          c = Object.keys(q.colours).find(k => k !== m.c) || m.c;
        (m.bands = m.bands || []).push([r2(at), r2(to), c]);
      }),
    );
    stripe.disabled = bands.length >= S0.TOP.bands;
    out.push(strip("Stripes on it", null, ...bands, el("div", "row", stripe)));
    out.push(
      strip(
        "How it is",
        null,
        slider("n", "How square", e.n, 1.6, 6, 0.1, v => change(o => (mine(o).n = v), false), "Round, or a box"),
        slider("k", "How soft", e.k, 0.01, 0.5, 0.01, v => change(o => (mine(o).k = v), false), "How far it melts into the rest"), // prettier-ignore
      ),
    );
    if (own) {
      const bone = el("select", "");
      for (const k in P0) {
        const o = el("option", "", P0[k].label);
        o.value = k;
        bone.append(o);
      }
      bone.value = e.bone;
      bone.setAttribute("aria-label", "What it goes with");
      bone.onchange = () =>
        set(m => {
          // (it stays where it is)
          const B = { more: [], ...d },
            p = S0.add(m.at, S0.root(B, m.bone));
          m.bone = bone.value;
          m.at = S0.add(p, S0.root(B, m.bone), -1).map(r2);
        });
      const name = el("input", "");
      name.maxLength = 20;
      name.value = e.name;
      name.setAttribute("aria-label", "Its name");
      name.onkeydown = v => (v.stopPropagation(), v.key === "Enter" && name.blur());
      name.onchange = () => set(m => (m.name = name.value));
      const swing = el("select", "");
      for (const [k, t] of [
        ["", "It stands still"],
        ["hair", "It swings like hair"],
        ["ear", "It twitches like an ear"],
        ["tail", "It wags like a tail"],
        ["hang", "It dangles"],
      ]) {
        // prettier-ignore
        const o = el("option", "", t);
        o.value = k;
        swing.append(o);
      }
      swing.value = e.joint || "";
      swing.disabled = !!e.cut;
      swing.setAttribute("aria-label", "How it moves");
      swing.onchange = () => set(m => (swing.value ? (m.joint = swing.value) : delete m.joint));
      out.push(
        strip(
          "What it goes with",
          null,
          name,
          bone,
          swing,
          tick1("On both sides", e.both, v => set(m => (v ? (m.both = true) : delete m.both))),
          tick1("It cuts a hollow", e.cut, v => set(m => (v ? ((m.cut = true), delete m.joint) : delete m.cut))),
        ),
      );
    }
    return out;
  };
  const shapes = () => {
    const { act, strip, svg, change } = T(),
      { el } = H,
      d = look().drawn,
      L = d.more || [],
      go = i => {
        E.on = i;
        E.at = 0;
        E.what = "line";
        // (a small thing is drawn from up close)
        E.near = true;
        STUDIO.state.tab = "draw";
        SOUND.tap();
        T().page();
      },
      add = el("div", "tiles wrap");
    for (const [k, [t, p]] of Object.entries(ADD)) {
      const b = act(
        "",
        () => {
          const e = added(d, k, E.on);
          change(o => {
            for (const c of [e.c]) if (!has(o.colours, c)) o.colours[c] = COLOURS[c];
            (o.drawn.more = o.drawn.more || []).push(e);
          }, true, true); // prettier-ignore
          go(look().drawn.more.length - 1);
        },
        "tile",
      ); // prettier-ignore
      b.append(svg(p), el("span", "", t));
      b.disabled = L.length >= S0.TOP.more;
      add.append(b);
    }
    return [
      strip("Add something", null, el("p", "dim", "It lands on the part you drew last: " + nameOf(d, typeof E.on === "number" && !L[E.on] ? "chest" : E.on).toLowerCase() + "."), add), // prettier-ignore
      strip(
        "What there is",
        null,
        L.length ? el("div", "row", ...L.map((e, i) => act(e.name || "Shape", () => go(i)))) : el("p", "dim", "Nothing yet but the body."), // prettier-ignore
      ),
    ];
  };
  const bodies = () => {
    const { strip, tile, change, walks, tallness } = T(),
      { el } = H,
      d = look().drawn,
      flag = (k, v) => on => (change(o => (on ? (o.drawn[k] = v) : delete o.drawn[k]), true, true), again());
    return [
      strip(
        "Begin with a body",
        null,
        el("p", "dim", "What you added and its colours stay."),
        el("div", "tiles wrap", ...Object.entries(BODIES).map(([k, B]) => tile(B.name, "all", () => body(k, look()), false, () => change(o => Object.assign(o, body(k, o)), true, true)))), // prettier-ignore
      ),
      strip(
        "Quick hair, ears and hands",
        null,
        tick1("Short, spiky hair", d.hair, flag("hair", has(look().colours, "hair") ? "hair" : d.parts.head.c)),
        tick1("Pointed ears", d.ears, flag("ears", d.parts.head.c)),
        tick1("Paws, without fingers", d.paws, flag("paws", true)),
      ),
      walks(),
      tallness(),
    ];
  };
  const face = () => {
    const { strip, tile, change, slider } = T(),
      { el } = H,
      q = look(),
      brow = E.brow || "soft",
      F = FORMS.FACES,
      eyes = (o, draw) => {
        o.eyes = { at: [0.42, -0.36], size: 0.24, turn: 12, ...o.eyes, draw: inked(o, draw) };
        delete o.eyes.kind;
        delete o.eyes.colour;
        delete o.eyes.other;
        return o;
      },
      lips = (o, k) => {
        const w = o.mouth ? o.mouth.width : 0.2;
        o.mouth = { at: o.mouth ? o.mouth.at : [0, -0.92], width: w, draw: inked(o, mouthOf(k, w)) };
        return o;
      },
      // (from up close a small picture is enough of a body)
      row = (L, f) =>
        el(
          "div",
          "tiles wrap",
          ...L.map(([k, t]) =>
            tile(
              t,
              "near",
              () => f(structuredClone(look()), k),
              false,
              () => change(o => f(o, k), true, true),
            ),
          ),
        ),
      size = (o, w) => {
        const by = w / o.mouth.width;
        o.mouth.width = r2(w);
        if (o.mouth.draw) o.mouth.draw = scaled(o.mouth.draw, by);
      };
    return [
      strip("Eyes", null, row(Object.keys(F.EYES).map(k => [k, cap(k)]), (o, k) => eyes(o, eyesOf(k, brow)))), // prettier-ignore
      strip(
        "Brows",
        null,
        seg("Brows", [["none", "None"], ...Object.keys(F.BROWS).map(k => [k, cap(k)])], brow, k => {
          E.brow = k;
          change(o => {
            if (!o.eyes || !o.eyes.draw) return;
            const L = o.eyes.draw.filter(s => s[2] !== "brow");
            o.eyes.draw = inked(o, k === "none" ? L : [...L, ["line", F.BROWS[k], "brow"]]);
          });
          again();
        }), // prettier-ignore
      ),
      strip(
        "Mouth",
        null,
        row(
          Object.keys(F.MOUTHS).map(k => [k, cap(k)]),
          lips,
        ),
      ),
      strip(
        "Where they are",
        null,
        ...(q.eyes
          ? [
              slider("es", "Size of the eyes", q.eyes.size, 0.08, 0.6, 0.01, v =>
                change(o => (o.eyes.size = v), false),
              ),
              slider("ex", "How far apart", q.eyes.at[0], 0, 0.8, 0.01, v => change(o => (o.eyes.at[0] = v), false)),
              slider("ey", "How high", q.eyes.at[1], -1, 0.6, 0.01, v => change(o => (o.eyes.at[1] = v), false)),
              slider("et", "How they turn", q.eyes.turn || 0, 0, 60, 1, v => change(o => (o.eyes.turn = v), false), "Round the side of the head"), // prettier-ignore
            ]
          : []),
        ...(q.mouth
          ? [
              slider("mw", "Width of the mouth", q.mouth.width, 0.05, 0.6, 0.01, v => change(o => size(o, v), false)),
              slider("my", "How low the mouth is", -q.mouth.at[1], 0.2, 1.15, 0.01, v => change(o => (o.mouth.at[1] = -v), false)), // prettier-ignore
            ]
          : []),
      ),
      ...(q.marks && q.marks.length
        ? [
            strip(
              "Painted on",
              null,
              el("div", "row", ...q.marks.map((m, i) => T().act("Wipe off " + (m.on === "head" ? "one on the face" : "one on the body"), () => { // prettier-ignore
                change(o => (o.marks.splice(i, 1), o.marks.length || delete o.marks), true, true);
                again();
              }))), // prettier-ignore
            ),
          ]
        : []),
    ];
  };
  const colours = () => {
    const { strip, change, settle, act } = T(),
      { el } = H,
      q = look();
    // (one that nothing has can go)
    const used = new Set();
    const see = v => {
      if (Array.isArray(v)) v.forEach(see);
      else if (v && typeof v === "object") for (const k in v) see(v[k]);
      else if (typeof v === "string") used.add(v);
    };
    see([q.drawn, q.eyes, q.mouth, q.marks]);
    const rows = Object.entries(q.colours).map(([k, v]) => {
      const i = el("input", "");
      i.type = "color";
      i.value = inkOf(v);
      i.setAttribute("aria-label", cap(k));
      i.oninput = () => change(o => (typeof o.colours[k] === "string" ? (o.colours[k] = i.value) : (o.colours[k].c = i.value)), false); // prettier-ignore
      i.onchange = settle;
      return el("div", "hue", el("label", "own", i, el("span", "", cap(k))), ...(used.has(k) ? [] : [act("Take it out", () => (change(o => delete o.colours[k]), again()))])); // prettier-ignore
    });
    const more = act("One more colour", () => {
      change(o => {
        let n = 1;
        while (has(o.colours, "colour " + n)) n++;
        o.colours["colour " + n] = "#7cb86c";
      });
      again();
    });
    more.disabled = rows.length >= 24;
    return [strip("Their colours", null, ...rows, el("div", "row", more))];
  };

  const kit = {
    rough: 46,
    tile: 40,
    build: q => q,
    clean: q => q,
    // (as the studio measures: from the feet up, in the measure of the model that comes out of it. With horns and hair, for they are part of how high somebody is)
    measure: q => {
      const { J, more = [] } = q.drawn,
        { hc, hs } = middle(q.drawn),
        B = { more, ...q.drawn },
        low = J.ankle[1] + 0.35,
        ends = more.filter(e => e.bone === "head" && !e.cut).flatMap(e => [S0.solid(B, e).a[1], S0.solid(B, e).b[1]]), // prettier-ignore
        top = Math.min(hc[1] - 1.2 * hs[1], ...ends),
        k = 8.6 / (2.27 * hs[1]),
        h = 2.27 * hs[1] * k,
        b = (low - hc[1] - 1.1 * hs[1]) * k;
      return { T: (low - top) * k, h, b, yS: (low - J.shoulder[1]) * k, yH: (low - J.hip[1]) * k, u: 0.5 * h + 0.17 * b }; // prettier-ignore
    },
    look: q => q.model,
    seal: (look, model) => ({ look: undefined, model, pal: {} }),
    first: was => (was ? "draw" : "begin"),
    pages: {
      begin: ["Body", '<path d="M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM7 10c2-1 8-1 10 0M9.5 10v5l-1 7M14.5 10v5l1 7"/>', [], [], "all"], // prettier-ignore
      draw: ["Draw", '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', [], [], "all"],
      shapes: ["Shapes", '<path d="M4 13h7v7H4zM17 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3l4 7H8z"/>', [], [], "all"],
      face: ["Face", '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 10v1M15.5 10v1M8 14.5c2 2.5 6 2.5 8 0"/>', [], [], "head"], // prettier-ignore
      colours: ["Colours", '<path d="M12 21a9 9 0 1 1 9-9c0 3-2 4-4 4h-2c-2 0-2 2-1 3s0 2-2 2zM7.5 12v.1M10 8v.1M15 8v.1"/>', [], [], "all"], // prettier-ignore
      about: ["Name", '<path d="M4 6h16M4 12h16M4 18h9"/>', [], [], "all"],
    },
    page: { begin: bodies, draw, shapes, face, colours, about: () => STUDIO.state.out.about(STUDIO.state.q) },
  };
  // as STUDIO.open: q is a character whose model is drawn
  const open = (h, q, was, out) => {
    H = h;
    E = fresh();
    return STUDIO.open(q, was, out, kit);
  };
  return { open, start, from, body, ADD, eyesOf, mouthOf, added, kit, plane, drag, level, get at() { return E; } }; // prettier-ignore
})();
