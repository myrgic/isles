// Bugs: found about the islands, caught under a jar, and set against each other on the round table with everybody standing round. All of it is seen from where the bugs are: a lens held close, the table as wide as a field (tabletop.js), and whoever leans over it as tall as a church and quite out of focus. The bugs themselves, their moves and who brings them are bugdata.js; their models tools/blender/bugs.py. isles.js calls start, tick, stage, scene, offer, key. Kept in S.bugs: {team, box, seen, got, won}, a bug being {id, k: kind, lv, xp, m: its moves}: critters.js. Author: wingnut.
"use strict";
const BUGS = (() => {
  Object.assign(HD_MONS, HD_BUGS);
  for (const n in HD_BUGS) {
    MON_FACE[n] = HD_BUGS[n].face;
    MON_STANCE[n] = HD_BUGS[n].stance;
  }
  const { bugs: D, moves: MV, natures: NT } = BUGDATA,
    TAU = Math.PI * 2,
    { add, sub, mul, mix, len, norm } = b3,
    OURS = [-13, 1.5, 17],
    THEIRS = [13, 1.5, -18],
    TEAM = 4;
  let H = null,
    A = null,
    T = 0,
    B = null, // what is on: {kind, me, foe, cam, giants, co, ...}
    dt = 0,
    wild = [],
    wildT = 2,
    promptSerial = 0,
    came = ""; // how the last battle ended, for playerBot
  const rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => t * t * (3 - 2 * t),
    one = L => L[Math.floor(Math.random() * L.length)],
    hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255),
    a1 = n => (/^[AEIOU]/.test(n) ? "An " : "A ") + n,
    hue = m => hex(NT[MV[m].t] ? NT[MV[m].t].c : "#d8c8a0");

  // ---- one in some hundreds has colours nobody else of its kind has: m.s. It is a model of its own then, by the name of the kind and _shiny, made when it is first wanted
  const other = (c, turn) => {
      let [r, g, b] = hex(c);
      const top = Math.max(r, g, b),
        low = Math.min(r, g, b),
        l = (top + low) / 2,
        d = top - low;
      if (l > 0.95 || l < 0.09) return c; // (the light in an eye, and the dark of one)
      let s = d < 0.002 ? 0 : d / (1 - Math.abs(2 * l - 1)),
        h = d < 0.002 ? 0 : top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
      // (what is grey is gold then)
      if (s < 0.14) [h, s] = [0.75, 0.62];
      else [h, s] = [(h + turn / 60) % 6, Math.min(1, s * 1.15 + 0.08)];
      const q = (1 - Math.abs(2 * l - 1)) * s,
        x = q * (1 - Math.abs((h % 2) - 1)),
        m = l - q / 2;
      [r, g, b] = [
        [q, x, 0],
        [x, q, 0],
        [0, q, x],
        [0, x, q],
        [x, 0, q],
        [q, 0, x],
      ][Math.floor(h) % 6];
      return (
        "#" +
        [r, g, b]
          .map(v =>
            Math.round((v + m) * 255)
              .toString(16)
              .padStart(2, "0"),
          )
          .join("")
      );
    },
    skin = m => {
      if (!m.s) return m.k;
      const n = m.k + "_shiny";
      if (!HD_MONS[n]) {
        HD_MONS[n] = Object.assign({}, HD_MONS[m.k], {
          // (a shape out of a pack may have such colours of its own: meshes.js)
          pal: HD_MONS[m.k].odd || HD_MONS[m.k].pal.map(c => other(c, D[m.k].turn || 150)),
        });
        // (one with a shape written out in a pack has nothing packed to open again: made.js, know)
        const M = monModel(m.k);
        if (M) MON_M[n] = Object.assign({}, M, { D: HD_MONS[n] });
        MON_FACE[n] = MON_FACE[m.k];
        MON_STANCE[n] = MON_STANCE[m.k];
      }
      return n;
    },
    // how likely that is: more for whoever meets the same kind again and again (S.bugs.run), and for what below.js adds
    lucky = k => {
      const r = mine().run;
      return (1 / 256) * (1 + (r && r.k === k ? Math.min(24, r.n) : 0) / 4) * (H.luck ? H.luck() : 1);
    };

  // ---- the numbers
  // (every one of them has an id once a save was looked through, and one whose kind isn't here is put aside and kept)
  SAVE.part("bugs", q => q && CRITTERS.heal(q));
  const mine = () => H.S.bugs || (H.S.bugs = CRITTERS.heal()),
    // (what one of them is, and what it could have learnt by when, is critters.js; what the numbers are, duel.js)
    { next, can, make } = CRITTERS,
    { stat, most, odds, nm } = DUEL;

  // ---- somebody on the table
  const side = (mon, foe) => {
    const K = A.kindOf(skin(mon)),
      b = A.being(skin(mon), 0, 0, K.hi * D[mon.k].big);
    b.live = {};
    return {
      ...DUEL.fighter(mon),
      land: (B && B.land && B.land.t) || "",
      foe,
      b,
      sees: most(mon),
      home: foe ? THEIRS : OURS,
      off: [0, 0, 0],
      spin: 0,
      tip: 0,
      k: 1,
      flash: 0,
      tint: [1, 1, 1],
      yaw: 0,
      hid: false,
      down: 0,
    };
  };
  const toward = s => {
    const o = s.foe ? OURS : THEIRS;
    return Math.atan2(o[0] - s.home[0], o[2] - s.home[2]);
  };
  const at = s => add([s.home[0], B.floor, s.home[2]], s.off),
    heart = s => add(at(s), [0, (s.b.K.hi * 0.45 + (s.b.K.up || 0)) * D[s.mon.k].big, 0]);
  const drawn = (s, L) => {
    if (s.hid || s.k < 0.02) return;
    const b = s.b,
      k = D[s.mon.k].big * s.k,
      p = at(s);
    [b.x, b.y, b.z] = p;
    b.yaw = b.want = toward(s) + s.yaw;
    b.k = k;
    const m = A.bodyOf(b),
      mid = (b.K.hi * 0.45 + (b.K.up || 0)) * k;
    if (s.spin || s.tip || s.down)
      m.M = A.b3.mm(
        A.b3.trs([p[0], p[1] + mid, p[2]], b.yaw, k, s.spin + s.down * 1.5, s.tip),
        A.b3.trs([0, -mid / k, 0]),
      );
    if (s.flash > 0) m.flash = [...s.tint, Math.min(0.9, s.flash)];
    if (s.sleep) m.pose.look = "sleep";
    m.soul = 0;
    m.whole = 1;
    L.push(m);
  };

  // ---- the giants round about. a: which way from the middle of the table, 0 behind theirs
  const giant = (name, a, d, y, size) => {
    const b = A.being(name, Math.sin(a) * d + 20, -Math.cos(a) * d, size);
    if (!b) return null;
    // (however tall: his face is where it can be seen, and the table hides the rest)
    b.y = y - b.size * 0.8;
    b.yaw = b.want = Math.atan2(-b.x, -b.z);
    b.live = {};
    b.mood = rnd(0, 9);
    return b;
  };
  const crowd = who => {
    const L = [],
      me = H.S.me,
      rest = (H.folk() || Object.keys(H.words.names)).filter(n => n !== me && n !== who && A.kindOf(n)),
      big = n => (A.being(n).size * 12.4) | 0;
    L.push(giant(who, -0.17, 218, 74, big(who)));
    [0.42, -0.72, 0.95, -1.25, 1.5, -1.85, 2.0].forEach(
      (a, i) => rest[i] && L.push(giant(rest[i], a, 226 + (i % 3) * 9, 58 + ((i * 7) % 3) * 9, big(rest[i]))),
    );
    L.push(giant(me, Math.PI + 0.2, 216, 74, big(me)));
    return L.filter(Boolean);
  };
  const act = (g, a, secs = 2) => {
    if (!g) return;
    g.act = a;
    g.actK = 0.01;
    g.till = T + secs;
  };

  // ---- the lens. eye, to: where from and where at; at: how far off it is sharp
  // It sets off gently and comes to rest gently, and goes round what is on the table, never through it: `ride` is the way it takes, the camera itself hangs behind that on a spring, so that a move broken off for another has no corner in it. A cut is only for when nobody sees it, with the picture closed
  const look = (eye, to, sharp, o = {}) => {
    const w = {
        eye,
        to,
        at: sharp === undefined ? len(sub(to, eye)) : sharp,
        fov: o.fov || 0.62,
        pace: o.pace || 2.6,
        fit: o.fit || 0,
      },
      was = B.want;
    B.want = w;
    if (o.cut || !B.cam) {
      B.cam = { eye: eye.slice(), to: to.slice(), at: w.at, fov: w.fov };
      B.ride = null;
      B.haste = null;
      B.rise = 0;
      return;
    }
    // (hardly anywhere else: the same move, with another end)
    if (B.ride && was && len(sub(was.eye, eye)) < 4 && len(sub(was.to, to)) < 4) return;
    const c = B.ride ? along3(B.ride, was) : B.cam,
      turned = Math.abs(A.turn(way(sub(to, eye)) - way(sub(c.to, c.eye))));
    B.ride = {
      u: 0,
      secs: Math.max(2.5 / w.pace, 0.5 + turned * 0.45, 0.4 + len(sub(eye, c.eye)) / 75),
      near: len(sub(to, eye)) < 95 && len(sub(c.to, c.eye)) < 95,
      from: { eye: c.eye.slice(), to: c.to.slice(), at: c.at, fov: c.fov },
    };
  };
  const way = v => Math.atan2(v[0], v[2]),
    flat = v => Math.hypot(v[0], v[2]),
    // from one arm to another about the same middle, the short way round
    swing = (a, b, k) => {
      const y = way(a) + A.turn(way(b) - way(a)) * k,
        r = flat(a) + (flat(b) - flat(a)) * k;
      return [Math.sin(y) * r, a[1] + (b[1] - a[1]) * k, Math.cos(y) * r];
    };
  const along3 = (r, w) => {
    const u = clamp(r.u),
      k = u * u * u * (u * (u * 6 - 15) + 10),
      f = r.from,
      at = f.at + (w.at - f.at) * k,
      fov = f.fov + (w.fov - f.fov) * k;
    if (r.near) {
      // about what it looks at
      const to = mix(f.to, w.to, k);
      return { to, eye: add(to, swing(sub(f.eye, f.to), sub(w.eye, w.to), k)), at, fov };
    }
    // (up to somebody's face, or from one to another: it goes round the table, and turns its head)
    const eye = swing(f.eye, w.eye, k);
    return { eye, to: add(eye, swing(sub(f.to, f.eye), sub(w.to, w.eye), k)), at, fov };
  };
  const rolls = d => {
    const c = B.cam,
      w = B.want;
    let g = w,
      up = 0;

    if (B.ride) {
      B.ride.u += d / B.ride.secs;
      g = along3(B.ride, w);
      // (over whoever stands in the way of it)
      const mid = Math.sin(clamp(B.ride.u) * Math.PI);

      for (const s of [B.me, B.foe])
        if (s && !s.hid) {
          const p = heart(s),
            R = s.b.size * 1.5 + 12,
            l = Math.hypot(g.eye[0] - p[0], g.eye[2] - p[2]);
          up = Math.max(up, (p[1] + s.b.size * 0.75 + 9 - g.eye[1]) * b3.smooth(0, R * 0.55, R - l));
        }
      up *= Math.min(1, mid * 1.6);
    }
    // (gently as well: one move may break off another right over somebody)
    B.rise = (B.rise || 0) + (up - (B.rise || 0)) * (1 - Math.exp(-d * 8));
    g = Object.assign({}, g, { eye: add(g.eye, [0, B.rise, 0]) });
    // (in small steps, or a slow page would shake it)
    const v = B.haste || (B.haste = { eye: [0, 0, 0], to: [0, 0, 0], at: 0, fov: 0 }),
      n = Math.ceil(d / 0.017),
      e = d / n,
      q = 15,
      pull = (x, to, s) => s + (q * q * (to - x) - 2 * q * s) * e;
    for (let i = 0; i < n; i++) {
      for (const k of ["eye", "to"])
        for (let a = 0; a < 3; a++) {
          v[k][a] = pull(c[k][a], g[k][a], v[k][a]);
          c[k][a] += v[k][a] * e;
        }
      for (const k of ["at", "fov"]) {
        v[k] = pull(c[k], g[k], v[k]);
        c[k] += v[k] * e;
      }
    }
  };
  // On a screen held upright both of them side by side would be small, or half out of it: there one looks over the shoulder of one's own, and the other stands further up the picture
  const tall = () => innerWidth < innerHeight * 0.8,
    usual = o =>
      tall()
        ? look([-9, 26, 56], [0, 8, -3], 60, Object.assign({ fit: 1 }, o))
        : look([9, 9, 62], [-2, 13.5, -10], 62, o);
  // how much further off, and how much of the picture's height the middle has to go up by, for both to be in what the cards leave free
  let fitted = null;
  const fits = (c, wide, dt) => {
    const lo = -0.3,
      hi = 0.76, // (of the picture, from its middle up: over the one card, under the other)
      f = norm(sub(c.to, c.eye)),
      r = norm(b3.cross(f, [0, 1, 0])),
      u = b3.cross(r, f),
      t = Math.tan(c.fov / 2);
    let k = 0.75,
      up = 0;
    for (; k < 2.6; k += 0.04) {
      const e = add(c.to, mul(sub(c.eye, c.to), k));
      let a = 1e9,
        b = -1e9,
        w = 0;
      for (const s of [B.me, B.foe]) {
        if (!s) continue;
        // (as wide as its body: wing tips may go out of it)
        const d = sub(heart(s), e),
          z = Math.max(1, b3.dot(d, f)),
          n = Math.min(15, 7 + heart(s)[1] * 0.45);
        w = Math.max(w, (Math.abs(b3.dot(d, r)) + n * 0.8) / (z * t * wide));
        a = Math.min(a, (b3.dot(d, u) - n * 0.9) / (z * t));
        b = Math.max(b, (b3.dot(d, u) + n) / (z * t));
      }
      up = (lo + hi) / 2 - (a + b) / 2;
      if (w < 1 && b - a < hi - lo) break;
    }
    if (!fitted) fitted = { k, up };
    const q = 1 - Math.exp(-dt * 4);
    fitted.k += (k - fitted.k) * q;
    fitted.up += (up - fitted.up) * q;
    return fitted;
  };
  const on = (s, o = {}) => {
    const f = s.foe ? -1 : 1,
      p = heart(s),
      a = toward(s) + (o.turn === undefined ? 0.55 * f : o.turn),
      d = o.d || 36;
    look([p[0] + Math.sin(a) * d, 5 + (o.up || 0), p[2] + Math.cos(a) * d], [p[0], p[1] + 1, p[2]], d, o);
  };

  // ---- what is said, and asked
  const $ = id => document.getElementById(id),
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k);
      return e;
    };
  const nature = t => WHEEL.chip(t);
  function* wait(s) {
    while (s > 0) {
      s -= dt;
      yield;
    }
  }
  function* over(s, f) {
    for (let t = 0; t < s; t += dt) {
      f(t / s);
      yield;
    }
    f(1);
  }
  function* tell(t, more = 0) {
    $("bugsay").textContent = t;
    B.hurry = false;
    let s = 0.75 + t.length * 0.02 + more;
    while (s > 0 && !(B.hurry && s < 0.6 + t.length * 0.01 + more)) {
      s -= dt;
      yield;
    }
  }
  // a move, and all one may know of it before: its nature, how it goes with who is there, how much it takes, how often it lands
  const WORD = { hit: "hits", guard: "guard", quick: "speed", aim: "aim" };
  const face = (e, { move: m, foe, me }) => {
    const v = MV[m],
      g = DUEL.guess(me, foe, m),
      pc = q => Math.min(100, Math.round(q * 100)),
      how =
        g.x === 0
          ? ["none", "Does it good"]
          : v.p && g.x > 1
            ? ["up", "Strong"]
            : v.p && g.x < 1
              ? ["down", "Weak"]
              : null;
    e.classList.add("mv");
    e.style.setProperty("--hue", WHEEL.of(v.t).c);
    e.prepend(WHEEL.icon(v.t));
    const w = v.more || {},
      does = w.sleep
        ? "Sleep"
        : w.heal
          ? "Heals " + Math.round(w.heal * 100) + "%"
          : w.me || w.foe
            ? (w.me ? "Own " : "Their ") + WORD[w.me || w.foe] + (w.by > 0 ? " ▲" : " ▼")
            : "";
    const n = el("span", "nums");
    if (v.p && g.x) n.append(el("span", "", (pc(g.lo) === pc(g.hi) ? "" : pc(g.lo) + "–") + pc(g.hi) + "%"));
    if (does) n.append(el("span", "", does));
    if (g.aim < 100) n.append(el("span", "aim", "◎ " + g.aim));
    e.append(n);
    if (how) e.append(el("em", how[0], how[1]));
    e.setAttribute(
      "aria-label",
      v.name +
        ", " +
        WHEEL.of(v.t).name +
        (how ? ", " + how[1].toLowerCase() + " here" : "") +
        (v.p && g.x ? ", takes up to " + pc(g.hi) + " percent" : "") +
        ", lands " +
        g.aim +
        " in 100. " +
        v.say,
    );
  };
  // L: [{t, sub, n: a nature, off, pic: a drawing, or move: what it does, with me and foe}]; back: what the way out is called. Gives which, or -1
  // o.on: told which of them is thought of; o.first: which that is to begin with
  function* ask(q, L, back, o = {}) {
    $("bugsay").textContent = q;
    let got = null;
    const prompt = { id: ++promptSerial, text: q, choices: [] };
    const on = o.on,
      box = $("bugask"),
      put = (o, i) => {
        const e = el("button", o.cls || "", ...(o.pic ? [UI.drawing(o.pic)] : []), el("b", "", o.t));
        if (o.move) face(e, o);
        else {
          if (o.n !== undefined) e.append(nature(o.n));
          if (o.sub) e.append(el("small", "", o.sub));
        }
        e.disabled = !!o.off;
        e.onclick = () => {
          if (got !== null) return;
          SOUND.pop();
          got = i;
          if (B && B.agentPrompt === prompt) B.agentPrompt = null;
        };
        prompt.choices.push({ name: o.t, button: e });
        if (on && i >= 0) e.onfocus = e.onpointerenter = () => on(i);
        return e;
      };
    box.replaceChildren(...L.map(put));
    if (back) box.append(put({ t: back, cls: "back" }, -1));
    box.dataset.n = L.length;
    box.hidden = false;
    B.asking = true;
    B.agentPrompt = prompt;
    const f = box.children[o.first || 0] || box.querySelector("button:not(:disabled)");
    if (f) f.focus({ preventScroll: true });
    while (got === null) {
      if (o.until) {
        const u = o.until();
        if (u !== undefined) got = u;
      }
      if (got === null) yield;
    }

    B.asking = false;
    if (B && B.agentPrompt === prompt) B.agentPrompt = null;
    box.hidden = true;
    box.replaceChildren();
    return got;
  }
  const UPS = [
    ["hit", "Hits"],
    ["guard", "Guard"],
    ["quick", "Speed"],
    ["aim", "Aim"],
  ];
  const card = s => {
    const e = $(s.foe ? "bugfoe" : "bugme"),
      kn = WHEEL.knack(s.mon.k),
      L = s.foe ? B.foes : B.team,
      left = L ? L.map(m => (m === s.mon ? s.hp : (s.foe ? B.fhp : B.hp).get(m)) > 0) : [],
      id = [s.mon.k, s.mon.lv, s.foe, nm(s.mon)].join();
    if (e.dataset.k !== id) {
      e.dataset.k = id;
      e.style.setProperty("--hue", NT[D[s.mon.k].t].c);
      e.replaceChildren(
        WHEEL.icon(D[s.mon.k].t),
        el(
          "div",
          "what",
          el("div", "top", el("b", s.mon.s ? "shiny" : "", nm(s.mon)), el("span", "lvl", "Lv " + s.mon.lv)),
          el("div", "bh", el("s"), el("u")),
          el("div", "low", el("span", "hp"), el("span", "kn", kn ? kn.name : ""), el("span", "left")),
          ...(s.foe ? [] : [el("div", "bx", el("u"))]),
        ),
        el("div", "ups"),
      );
      e.ghost = s.sees / s.most;
    }
    const h = clamp(s.sees / s.most),
      u = e.querySelector(".bh u"),
      ghost = e.querySelector(".bh s");
    // (what a blow has just taken stays to be seen for a moment)
    if (e.ghost === undefined || e.ghost < h) e.ghost = h;
    if (Math.abs(s.sees - s.hp) < s.most * 0.02) e.ghost += (h - e.ghost) * Math.min(1, dt * 4);
    u.style.width = h * 100 + "%";
    ghost.style.width = e.ghost * 100 + "%";
    u.className = h > 0.5 ? "" : h > 0.22 ? "mid" : "lo";
    e.classList.toggle("tight", h <= 0.22 && s.hp > 0);
    e.querySelector(".hp").textContent = s.foe ? Math.ceil(h * 100) + "%" : Math.ceil(s.sees) + " / " + s.most;
    const dots = left.map(v => (v ? "●" : "○")).join("");
    if (L && L.length > 1) e.querySelector(".left").textContent = dots;
    const ups = e.querySelector(".ups"),
      now = (s.sleep ? "z" : "") + UPS.map(([k]) => s.st[k]).join();
    if (ups.dataset.k !== now) {
      ups.dataset.k = now;
      ups.replaceChildren(
        ...(s.sleep ? [el("span", "zz", "Asleep")] : []),
        ...UPS.filter(([k]) => s.st[k]).map(([k, n]) =>
          el("span", s.st[k] > 0 ? "up" : "down", n + " " + (s.st[k] > 0 ? "▲" : "▼").repeat(Math.abs(s.st[k]))),
        ),
      );
    }
    if (!s.foe) e.querySelector(".bx u").style.width = clamp(s.mon.xp / next(s.mon)) * 100 + "%";
  };
  // a word or a number that flies up from somebody: placed on the picture as it was last drawn
  const pop = (s, t, cls = "") => {
    const e = el("span", "pop " + cls, t);
    $("bugpops").append(e);
    B.pops.push({ e, s, t: 0, p: add(heart(s), [0, 5 + B.pops.filter(q => q.s === s && q.t < 0.5).length * 5, 0]) });
  };
  const floats = d => {
    const c = B.view;
    B.pops = B.pops.filter(q => {
      q.t += d;
      if (q.t > 1.15 || !c) return void q.e.remove();
      const f = norm(sub(c.to, c.eye)),
        r = norm(b3.cross(f, [0, 1, 0])),
        u = b3.cross(r, f),
        v = sub(q.p, c.eye),
        z = Math.max(1, b3.dot(v, f)),
        k = Math.tan(c.fov / 2) * z,
        x = 0.5 + b3.dot(v, r) / ((k * innerWidth) / innerHeight) / 2,
        y = 0.5 - (b3.dot(v, u) / k + (c.up || 0)) / 2;
      q.e.style.transform = `translate(${clamp(x, 0.08, 0.92) * innerWidth}px,${clamp(y, 0.1, 0.9) * innerHeight - q.t * 38}px) translate(-50%,-50%)`; // prettier-ignore
      return true;
    });
  };
  // its knack shows itself: a flag from its side of the picture
  const flag = s => {
    const kn = WHEEL.knack(s.mon.k),
      e = el("div", "flag " + (s.foe ? "foe" : "me"), WHEEL.icon(D[s.mon.k].t), el("div", "", el("small", "", nm(s.mon)), el("b", "", kn.name))); // prettier-ignore
    e.style.setProperty("--hue", NT[D[s.mon.k].t].c);
    for (const q of [...$("bugpops").querySelectorAll(".flag." + (s.foe ? "foe" : "me"))]) q.remove();
    $("bugpops").append(e);
    setTimeout(() => e.remove(), 1900);
  };

  // ---- sparks
  const burst = (p, c, n = 14, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        u = rnd(0.1, 1),
        v = (o.v || 20) * rnd(0.4, 1);
      B.bits.push({
        p: p.slice(),
        v: [Math.cos(a) * v, u * v, Math.sin(a) * v],
        c,
        s: o.s === undefined ? 15 : o.s,
        r: (o.r || 0.9) * rnd(0.6, 1.3),
        t: 0,
        l: (o.l || 0.6) * rnd(0.7, 1.3),
        g: o.g === undefined ? 40 : o.g,
        add: o.add || 0,
      });
    }
  };
  const hits = (s, c, big = 1) => {
    burst(heart(s), c, 12 * big, { s: 14, r: 1.3, v: 26 });
    burst(at(s), [0.86, 0.76, 0.6], 8, { s: 4, r: 2, g: 6, v: 12, l: 0.8 });
    B.shake = 0.7 * big;
    s.flash = 0.8;
    s.tint = [1, 1, 1];
  };

  // ---- what the moves look like: each is over when the blow has landed, and hit() is called as it does
  const go = (s, o) => sub(o.home, s.home),
    HOW = {
      *ram(s, o, c, hit) {
        const d = go(s, o);
        yield* over(0.22, t => (s.off = mul(d, -0.09 * ease(t))));
        yield* over(0.17, t => (s.off = mul(d, -0.09 + 0.88 * t * t)));
        hit();
        yield* over(0.42, t => (s.off = add(mul(d, 0.79 * (1 - ease(t))), [0, Math.sin(t * Math.PI) * 5, 0])));
      },
      *toss(s, o, c, hit) {
        const d = go(s, o);
        yield* over(0.3, t => (s.off = mul(d, 0.76 * ease(t))));
        yield* over(0.16, t => (s.spin = 0.4 * ease(t)));
        hit();
        yield* over(0.55, t => {
          s.spin = 0.4 - 0.75 * Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.5) * (1 - ease(t)) - 0.4 * ease(t);
          o.off = [0, Math.sin(t * Math.PI) * 17, 0];
          o.spin = -TAU * t;
        });
        o.spin = 0;
        o.off = [0, 0, 0];
        B.shake = 0.9;
        burst(at(o), [0.86, 0.76, 0.6], 10, { s: 4, r: 2.2, g: 6, v: 14, l: 0.8 });
        yield* over(0.35, t => {
          s.off = mul(d, 0.76 * (1 - ease(t)));
          s.spin = 0;
        });
      },
      *spin(s, o, c, hit) {
        const d = go(s, o),
          r = add(d, mul(norm(d), 9));
        yield* over(0.4, t => {
          s.spin = t * t * 9;
          s.off = [0, Math.sin(t * Math.PI) * 4, 0];
        });
        let done = false;
        yield* over(0.42, t => {
          s.spin = 9 + t * 16;
          s.off = add(mul(r, t), [0, Math.sin(t * Math.PI) * 6 * (NT.wing.c === NT[D[s.mon.k].t].c ? 2.4 : 0.4), 0]);
          if (t > 0.72 && !done) {
            done = true;
            hit();
          }
          if (Math.random() < 0.6) burst(at(s), c, 1, { s: 0, r: 1.6, v: 3, g: 0, add: 1 });
        });
        yield* over(0.45, t => {
          s.off = add(mul(r, 1 - ease(t)), [0, Math.sin(t * Math.PI) * 15, 0]);
          s.spin = 25 + (TAU * 4 - 25) * t;
        });
        s.spin = 0;
      },
      *drop(s, o, c, hit) {
        const d = go(s, o);
        yield* over(0.18, t => (s.k = 1 - 0.12 * Math.sin(t * Math.PI)));
        yield* over(0.4, t => (s.off = add(mul(d, t * 0.94), [0, 34 * Math.sin(t * Math.PI * 0.5), 0])));
        yield* over(0.13, t => (s.off = add(mul(d, 0.94), [0, 34 - 28 * t * t, 0])));
        hit(1.3);
        yield* over(
          0.45,
          t => (s.off = add(mul(d, 0.94 * (1 - ease(t))), [0, 6 * (1 - t) + Math.sin(t * Math.PI) * 13, 0])),
        );
      },
      *bite(s, o, c, hit) {
        const d = go(s, o),
          a = s.off;
        yield* over(0.24, t => (s.off = add(mul(a, 1 - t), mul(d, 0.74 * ease(t)))));
        const p = heart(o);
        B.claws = { p, t: 0, c };
        yield* wait(0.09);
        hit();
        yield* over(0.3, t => (s.off = mul(d, 0.74 * (1 - ease(t)))));
      },
      *wind(s, o, c, hit) {
        const p = heart(s),
          q = heart(o);
        let done = false;
        yield* over(1, t => {
          s.off = [0, Math.sin(Math.min(1, t * 2) * Math.PI * 0.5) * 5 * (1 - ease(clamp(t * 3 - 2))), 0];
          s.spin = -0.25 * Math.sin(t * Math.PI);
          for (let i = 0; i < 2; i++) {
            const v = mul(norm(sub(q, p)), rnd(60, 90));
            if (t < 0.75)
              B.bits.push({
                p: add(p, [rnd(-5, 5), rnd(-4, 5), rnd(-5, 5)]),
                v,
                c: mix([1, 1, 1], c, 0.35),
                s: 0,
                r: rnd(1, 2.6),
                t: 0,
                l: 0.75,
                g: -4,
                add: 0.4,
                long: 1,
              });
          }
          if (t > 0.45) o.off = [Math.sin(T * 60) * 0.5, 0, -Math.sin(clamp((t - 0.45) * 2) * Math.PI) * 4];
          if (t > 0.6 && !done) {
            done = true;
            hit(0.6);
          }
        });
        s.spin = 0;
        o.off = [0, 0, 0];
      },
      *leaf(s, o, c, hit) {
        yield* over(0.25, t => (s.spin = -0.3 * Math.sin(t * Math.PI)));
        const p = heart(s),
          q = heart(o);
        yield* over(0.55, t => {
          B.shots = [0, 1, 2, 3].map(i => {
            const u = clamp(t * 1.5 - i * 0.14);
            return {
              p: add(mix(p, q, u), [Math.sin(u * Math.PI) * (i - 1.5) * 4, Math.sin(u * Math.PI) * 5, 0]),
              s: 5,
              r: u > 0 && u < 1 ? 2 : 0,
              turn: T * 12 + i,
              c,
            };
          });
        });
        B.shots = [];
        hit();
        yield* wait(0.25);
      },
      *beam(s, o, c, hit) {
        const p = heart(s),
          q = heart(o);
        yield* over(0.5, t => {
          B.lamp = { p, r: 60, c: mul(c, 2.4 * t) };
          B.shots = [{ p, s: 0, r: 9 * t, c: mix(c, [1, 1, 1], 0.4), add: 1 }];
        });
        let done = false;
        yield* over(0.5, t => {
          B.ray = { a: p, b: mix(p, q, clamp(t * 4)), w: 2.8 * Math.sin(Math.min(1, t * 1.4) * Math.PI) + 0.2, c };
          B.lamp = { p: q, r: 70, c: mul(c, 3 * (1 - t)) };
          if (t > 0.3 && !done) {
            done = true;
            hit();
          }
        });
        B.ray = B.lamp = null;
        B.shots = [];
      },
      *flash(s, o, c, hit) {
        const p = heart(s);
        yield* over(0.4, t => (B.shots = [{ p, s: 2, r: 16 * t, turn: T * 3, c: mix(c, [1, 1, 1], 0.6), add: 1 }]));
        B.white = 0.85;
        B.shots = [];
        hit(0);
        yield* wait(0.4);
      },
      *lob(s, o, c, hit) {
        yield* over(0.25, t => (s.spin = -0.35 * Math.sin(t * Math.PI)));
        const p = heart(s),
          q = heart(o),
          L = Array.from({ length: 9 }, () => [rnd(-4, 4), rnd(-3, 4), rnd(-4, 4), rnd(0, 0.3)]);
        yield* over(0.75, t => {
          B.shots = L.map(([x, y, z, w], i) => {
            const u = clamp(t * 1.3 - w);
            return {
              p: add(mix(p, q, u), [x * u, y * u + Math.sin(u * Math.PI) * 11, z * u]),
              s: 4,
              r: 1.5 + u * 1.6,
              turn: i,
              c: hex(B.dust[i % 2]),
            };
          });
        });
        B.shots = [];
        hit(0);
        yield* wait(0.25);
      },
      *self(s, o, c, hit) {
        yield* over(0.7, t => {
          s.k = 1 + 0.16 * Math.sin(t * Math.PI);
          if (Math.random() < 0.5)
            burst(add(at(s), [rnd(-6, 6), 0, rnd(-6, 6)]), mix(c, [1, 1, 1], 0.4), 1, {
              s: 2,
              v: 10,
              g: -14,
              r: 1,
              l: 0.8,
            });
        });
        s.k = 1;
        hit(0);
      },
    };

  // ---- a turn
  // chance, where it decides something: from a seed, so that a battle can be had again (record.js). Two who play each other from two pages roll the same dice in the same order, so that nothing but what each of them chooses has to be sent
  const roll = () => {
    B.dice = (Math.imul(B.dice ^ (B.dice >>> 15), 2246822519) + 1013904223) >>> 0;
    const x = B.dice ^ (B.dice >>> 13);
    return (x >>> 0) / 4294967296;
  };

  // what one of them does (duel.js, strike), as it looks. The words are over there too; here, how long each stands, and what is seen with it
  const STAYS = { goes: -0.25, times: -0.3, crit: -0.2, strong: -0.2, weak: -0.2 };
  function* runs(s, o, m) {
    const v = MV[m],
      c = hue(m);
    B.dust = v.c || ["#ffffff", "#e0e0e0"];
    let blows = 0;
    for (const q of DUEL.strike(s, o, m, roll)) {
      if (q.a === "knack") {
        flag(q.s);
        SOUND.find(2);
        burst(heart(q.s), hex(NT[D[q.s.mon.k].t].c), 10, { s: 2, v: 14, g: -8, r: 1.1, l: 0.8, add: 0.3 });
        yield* wait(0.55);
        continue;
      }
      if (q.a === "blow") {
        blows++;
        yield* HOW[v.how](s, o, c, (big = 1) => {
          const was = o.hp;
          q.land();
          if (was > o.hp) {
            const e = odds(v.t, D[o.mon.k].t);
            pop(o, "" + (was - o.hp), (q.crit ? "crit " : "") + (e > 1 ? "strong" : e < 1 ? "weak" : ""));
          }
          if (v.p) {
            hits(o, mix(c, [1, 1, 1], 0.35), big * (q.crit ? 1.6 : 1));
            SOUND.thud(q.crit || odds(v.t, D[o.mon.k].t) > 1 ? 1.4 : 1);
          } else SOUND.buzz(v.how === "self");
        });
        s.off = [0, 0, 0];
        s.spin = 0;
        continue;
      }
      if (blows && v.p) {
        yield* wait(0.25);
        blows = 0;
      }
      if (q.a === "asleep") on(s, { d: 32 });
      if (q.a === "goes") {
        if (v.p) usual({ pace: 3 });
        else on(v.how === "self" ? s : o, { d: 40, pace: 3.4 });
      }
      if (q.a === "missed") {
        yield* over(0.3, t => (s.off = mul(go(s, o), 0.3 * Math.sin(t * Math.PI * 0.5))));
        const d = one([-1, 1]);
        yield* over(0.4, t => {
          o.off = [Math.sin(t * Math.PI) * 9 * d, Math.sin(t * Math.PI) * 5, 0];
          s.off = mul(go(s, o), 0.3 * (1 - t));
        });
      }
      if (q.a === "missed") pop(o, "Missed", "word");
      if (q.a === "crit") pop(o, "Soft spot!", "word crit");
      if (q.a === "strong") pop(o, "Strong!", "word strong");
      if (q.a === "weak") pop(o, "Weak", "word weak");
      if (q.a === "better" || q.a === "drinks") {
        pop(q.s, "+", "heal");
        burst(heart(q.s), [0.6, 1, 0.6], 10, { s: 2, v: 12, g: -10, r: 1.1, l: 0.9 });
      }
      if (q.a === "ouch") q.s.flash = 0.7;
      if (q.a === "strong") for (const g of B.giants) if (Math.random() < 0.6) act(g, "cheer", 1.6);
      yield* tell(DUEL.says(q), STAYS[q.a]);
    }
    if (blows && v.p) yield* wait(0.25);
  }
  // what comes of a knack when nobody has made a move
  function* shows(G) {
    for (const q of G) {
      if (q.a === "knack") {
        flag(q.s);
        SOUND.find(2);
        yield* wait(0.5);
        continue;
      }
      if (q.a === "better") {
        pop(q.s, "+", "heal");
        burst(heart(q.s), [0.6, 1, 0.6], 8, { s: 2, v: 10, g: -10, r: 1, l: 0.8 });
      }
      yield* tell(DUEL.says(q), -0.45);
    }
  }
  function* falls(s) {
    on(s, { d: 34 });
    SOUND.thud(0.6);
    yield* over(0.7, t => {
      s.down = ease(t) * 2.05;
      s.off = [0, Math.sin(t * Math.PI) * 6, 0];
    });
    burst(add(at(s), [0, 8, 0]), [1, 0.95, 0.5], 6, { s: 14, v: 9, g: -6, r: 1.2, l: 1 });
    yield* tell(nm(s.mon) + (s.foe ? " has had enough." : " needs a rest."));
    yield* over(0.35, t => (s.k = 1 - ease(t)));
    s.hid = true;
  }
  function* arrives(s, how) {
    s.hid = false;
    s.k = 1;
    s.down = 0;
    s.b.live = {};
    if (!B.again && !mine().seen[s.mon.k]) DEX.see(s.mon);
    if (how === "jar") {
      // (tipped out of a jar that came down with it)
      yield* over(0.4, t => {
        B.jar = { p: add(s.home, [0, 70 * (1 - t * t), 0]), k: 1 };
        s.off = [0, 70 * (1 - t * t), 0];
      });
      SOUND.clink();
      B.shake = 0.5;
      yield* over(0.45, t => (B.jar = { p: add(s.home, [0, 90 * ease(t), 0]), k: 1 }));
      B.jar = null;
    } else yield* over(0.5, t => (s.off = [0, Math.sin(t * Math.PI) * 9, (1 - ease(t)) * (s.foe ? -30 : 30)]));
    s.off = [0, 0, 0];
  }
  // so much to the good, and what comes of it
  function* earns(m, n, s) {
    m.xp += n;
    while (m.xp >= next(m) && m.lv < 40) {
      m.xp -= next(m);
      m.lv++;
      const h = most(m);
      if (s) {
        s.hp += h - s.most;
        s.most = h;
        burst(at(s), [1, 0.9, 0.4], 16, { s: 2, v: 18, g: -10, r: 1.2, l: 1 });
        SOUND.prize();
      }
      if (!B.again) DEX.note("level", m);
      yield* tell(nm(m) + " is level " + m.lv + "!");
      yield* learns(m);
      if (D[m.k].grows && m.lv >= D[m.k].grows[1]) yield* grows(m);
    }
  }
  // what is learnt from it
  function* gains(won, foe, share) {
    for (const m of B.team) {
      const s = B.me.mon === m ? B.me : null,
        n = DUEL.worth(foe.lv, B.wild, B.used.has(m), share, B.more);
      if (s) {
        on(s, { d: 38, turn: -0.4 });
        yield* tell(nm(m) + " learnt something from that. +" + n);
      }
      yield* earns(m, n, s);
    }
    if (!B.again) H.keep();
  }
  function* learns(m) {
    for (const [lv, v] of D[m.k].learns)
      if (lv === m.lv && !m.m.includes(v)) {
        if (m.m.length < 4) m.m.push(v);
        else {
          const q = yield* chosen(["learn"], function* () {
            const L = m.m.map(q => ({ t: MV[q].name, n: MV[q].t, sub: MV[q].say })),
              t = nm(m) + " could learn " + MV[v].name + " (" + MV[v].say.toLowerCase() + "). Instead of what?";
            return ["learn", yield* ask(t, L, "Stay as it is")];
          });
          const i = q ? q[1] : -1;
          if (!(i >= 0 && i < m.m.length)) continue;
          m.m[i] = v;
        }
        yield* tell(nm(m) + " learnt " + MV[v].name + ".");
      }
  }
  function* grows(m) {
    const was = nm(m),
      to = D[m.k].grows[0];
    let s = B.me;
    if (s.mon !== m) {
      s.hid = true;
      s = side(m, false);
      B.me = s;
      yield* arrives(s);
    }
    on(s, { d: 40, turn: 0.35, pace: 2 });
    yield* tell("Oh! Something is happening to " + was + "…", 0.4);
    SOUND.whistle(A.st.me.x, A.st.me.z);
    yield* over(2.2, t => {
      s.tint = [1, 0.97, 0.8];
      s.flash = ease(t) * 0.9;
      s.k = 1 + 0.1 * Math.sin(t * t * 40);
      B.lamp = { p: heart(s), r: 80, c: [2.2 * t, 1.9 * t, 1.2 * t] };
      if (Math.random() < 0.5)
        burst(add(at(s), [rnd(-9, 9), 0, rnd(-9, 9)]), [1, 0.95, 0.6], 1, { s: 2, v: 8, g: -26, r: 1.1, l: 1 });
    });
    B.white = 1;
    m.k = to;
    const h = s.hp / s.most,
      old = s.b;
    s.b = A.being(skin(m), 0, 0, A.kindOf(to).hi * D[to].big);
    s.b.ph = old.ph;
    s.most = most(m);
    s.hp = s.sees = Math.max(1, Math.round(h * s.most));
    SOUND.chime();
    burst(heart(s), [1, 0.9, 0.5], 30, { s: 14, v: 34, r: 1.5, l: 1.2 });
    for (const g of B.giants) act(g, "cheer", 3);
    yield* over(0.9, t => {
      s.flash = 0.9 * (1 - t);
      s.k = 1 + 0.25 * Math.sin(t * Math.PI);
    });
    B.lamp = null;
    on(s, { d: 46, turn: 0.35 });
    if (!B.again) {
      DEX.note("grew", m, { x: was });
      H.log("Your " + was + " grew into " + a1(D[to].name).replace("A", "a") + ".");
      H.wish(was + ", now " + a1(D[to].name).replace("A", "a"));
    }
    yield* tell(was + " is " + a1(D[to].name).replace("A", "a") + " now: " + D[to].title + "!", 0.8);
    for (const v of can(to, m.lv)) if (!m.m.includes(v) && m.m.length < 4) m.m.push(v);
    yield* learns(m);
  }

  // it holds something, and it is getting tight: it eats that, once. (Those who play from two pages have copies along, which hold nothing)
  function* nibbles(s) {
    const q = DUEL.bite(s);
    if (!q) return;
    if (!B.again) H.keep();
    on(s, { d: 34 });
    burst(heart(s), [1, 0.9, 0.5], 14, { s: 2, v: 14, g: -10, r: 1.1, l: 0.9 });
    SOUND.pop();
    yield* tell(nm(s.mon) + " eats the " + SNACKS.name(q.food) + " it was holding.", -0.2);
    q.swallow();
    yield* tell(q.says, -0.2);
    if (!B.again && SNACKS.learns(s.mon, q.food)) yield* tell("There is nothing it likes better!", -0.2);
  }
  // something to eat for the wild one: which, or null
  function* treat(o) {
    const L = SNACKS.got(),
      known = DEX.of(o.mon.k).likes,
      i = yield* ask(
        "What do you put down?",
        L.map(([f, n]) => ({
          t: MORE.FOODS[f],
          sub: n + (n > 1 ? " of them" : " left") + (known && SNACKS.likes(o.mon.k, f) ? ". Likes it best" : ""),
        })),
        "Back",
      );
    return i < 0 ? null : L[i][0];
  }
  // it is put down: the wild one stays where it is, and the jar holds better
  function* feeds(o, f) {
    if (!B.again) MORE.add(f, -1);
    o.fed = SNACKS.jar(o.mon.k, f);
    on(o, { d: 40, turn: -0.4 });
    yield* tell("Down comes the " + SNACKS.name(f) + ", as big as a house.", -0.2);
    yield* over(0.8, t => {
      o.off = [0, Math.abs(Math.sin(t * Math.PI * 3)) * 3, 0];
      if (Math.random() < 0.3) burst(heart(o), [1, 0.9, 0.5], 1, { s: 2, v: 9, g: -8, r: 1, l: 0.7 });
    });
    o.off = [0, 0, 0];
    yield* tell(
      nm(o.mon) +
        (SNACKS.likes(o.mon.k, f)
          ? " forgets that you are there. There is nothing it likes better!"
          : " eats, and has no time for anything else."),
    );
    if (!B.again) SNACKS.learns(o.mon, f);
  }

  // ---- the jar: it comes down out of the sky, and the nearer the ring is to the bug when you say so the better it holds. aims: how well it was put down, as DUEL.holds takes it; jar: what comes of that
  function* aims() {
    const o = B.foe;
    let q = 0,
      hit = null;
    const box = $("bugask"),
      e = el("button", "now", el("b", "", "Now!"));
    const prompt = {
      id: ++promptSerial,
      text: "Time the jar as its ring closes.",
      choices: [{ name: "Now!", button: e }],
    };
    e.onclick = () => {
      if (hit !== null) return;
      hit = q;
      if (B && B.agentPrompt === prompt) B.agentPrompt = null;
    };
    box.replaceChildren(e);
    box.dataset.n = 1;
    box.hidden = false;
    B.asking = true;
    B.agentPrompt = prompt;
    e.focus({ preventScroll: true });
    let t = 0;
    while (hit === null && t < 9) {
      t += dt;
      q = Math.abs(((t * 0.62) % 2) - 1); // 1 wide .. 0 closed
      B.ring = { p: add(at(o), [0, 0.6, 0]), r: 6 + q * 16, good: q < 0.18 };
      B.jar = { p: add(at(o), [Math.sin(t * 2) * 2, 21 + Math.sin(t * 3), 0]), k: 1 };
      yield;
    }
    B.asking = false;
    if (B && B.agentPrompt === prompt) B.agentPrompt = null;
    box.hidden = true;
    box.replaceChildren();
    B.ring = null;
    q = hit === null ? 1 : hit;
    return ["aim", q < 0.12 ? 1.5 : q < 0.35 ? 1.15 : 0.8];
  }
  function* jar() {
    const o = B.foe;
    on(o, { d: 56, turn: -0.5, up: 5 });
    act(B.giants[0], "think", 9);
    yield* tell("Up goes the jar. Wait for the ring to close…", -0.4);
    B.jar = { p: add(at(o), [0, 21, 0]), k: 1 };
    const aim = yield* chosen(["aim"], aims);
    if (!aim) return null;
    const well = aim[1],
      from = B.jar.p;
    yield* over(0.2, t => (B.jar = { p: mix(from, at(o), t * t), k: 1 }));
    B.shake = 0.8;
    SOUND.clink();
    burst(at(o), [0.86, 0.76, 0.6], 12, { s: 4, r: 2, g: 6, v: 16, l: 0.7 });
    yield* tell(well > 1.4 ? "Perfect!" : well > 1 ? "Nicely placed." : "A bit crooked…", -0.2);
    const got = roll() < DUEL.holds(o, B.me.mon.lv, well),
      n = got ? 3 : 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      yield* wait(0.35);
      SOUND.clink(0.5);
      yield* over(0.4, t => {
        const w = Math.sin(t * Math.PI * 4) * (1 - t);
        B.jar = { p: add(at(o), [w * 1.6, Math.abs(w) * 0.8, 0]), k: 1, tip: w * 0.14 };
        o.off = [w * 2.4, Math.abs(w) * 3, 0];
      });
      o.off = [0, 0, 0];
    }
    if (!got) {
      SOUND.thud(0.7);
      yield* over(0.4, t => {
        B.jar = { p: add(at(o), [t * 40, Math.sin(t * Math.PI) * 26, -t * 20]), k: 1, tip: -t * 3 };
        o.off = [0, Math.sin(t * Math.PI) * 9, 0];
      });
      B.jar = null;
      o.off = [0, 0, 0];
      yield* tell(
        one([
          "Out again! " + nm(o.mon) + " looks pleased with itself.",
          "So close. The jar went one way, " + nm(o.mon) + " the other.",
          nm(o.mon) + " found the gap.",
        ]),
      );
      return false;
    }
    // (one that is only watched again is caught already)
    const S = mine(),
      m = o.mon,
      fresh = !B.again && !S.got[m.k];
    if (!B.again) {
      m.from = { on: CLOCK.now(), at: H.g.isle.id, how: "caught" };
      DEX.note("caught", m);
      (S.team.length < TEAM ? S.team : S.box).push(m);
    }
    burst(add(at(o), [0, 16, 0]), [1, 0.9, 0.5], 24, { s: 14, v: 30, r: 1.4, l: 1.1 });
    SOUND.prize();
    act(B.giants[0], "cheer", 5);
    look([27, 6, 22], add(heart(o), [-3, 9, 0]), 42, { pace: 2.4 });
    yield* tell("Got it! " + D[m.k].name + ", the " + D[m.k].title + ".", 0.8);
    if (m.s && !B.again) {
      H.log("Caught a shiny " + D[m.k].name + ".");
      H.wish("A shiny " + D[m.k].name);
      yield* tell("There may not be another " + D[m.k].name + " in these colours. Anywhere.", 1);
    }
    if (fresh) {
      H.log("Caught " + a1(D[m.k].name).replace("A", "a") + ", the " + D[m.k].title + ".");
      H.wish(D[m.k].name + ", caught");
      yield* tell(D[m.k].say, 1);
    }
    if (!B.again) {
      yield* tell(
        S.team.includes(m)
          ? nm(m) + " comes along with you."
          : nm(m) + " moves in at home: your four are full. Your bag has them all.",
      );
      H.keep();
    }
    o.hid = true;
    B.jar = null;
    return true;
  }

  // ---- who goes out
  function* whom(must) {
    const L = B.team.map(m => {
      const h = B.hp.get(m);
      return {
        t: nm(m),
        n: D[m.k].t,
        sub:
          "Level " +
          m.lv +
          (h <= 0 ? ", resting" : m === B.me.mon ? ", out now" : ", " + Math.ceil((h / most(m)) * 100) + "%"),
        off: h <= 0 || m === B.me.mon,
      };
    });
    const i = yield* ask(must ? "Who goes next?" : "Who goes instead?", L, must ? "" : "Back");
    return i;
  }
  function* goesIn(i) {
    if (B.me.hp > 0) {
      B.hp.set(B.me.mon, DUEL.leaves(B.me));
      yield* tell("Come back, " + nm(B.me.mon) + "!", -0.3);
      yield* over(0.3, t => (B.me.k = 1 - t));
    }
    B.me = side(B.team[i], false);
    B.me.hp = B.me.sees = B.hp.get(B.team[i]);
    B.used.add(B.team[i]);
    usual();
    yield* tell("Off you go, " + nm(B.me.mon) + "!", -0.4);
    yield* arrives(B.me, "jar");
    yield* shows(DUEL.greets(B.me, B.foe));
  }
  // the same on the other side, where somebody else has chosen
  function* theirs(i, who) {
    if (B.foe.hp > 0) {
      B.fhp.set(B.foe.mon, DUEL.leaves(B.foe));
      yield* tell(who + " takes back " + nm(B.foe.mon) + ".", -0.3);
      yield* over(0.3, t => (B.foe.k = 1 - t));
    }
    B.foe = side(B.foes[i], true);
    B.foe.hp = B.foe.sees = B.fhp.get(B.foes[i]);
    usual();
    yield* tell("Out comes " + nm(B.foe.mon) + "!", -0.3);
    yield* arrives(B.foe, "jar");
    yield* shows(DUEL.greets(B.foe, B.me));
  }

  // who gets the better of whom, with the two who are here picked out, and what each has about it
  const chart = on => {
    const e = $("bugchart");
    e.hidden = !on;
    if (!on || !B || !B.me || !B.foe) return;
    const one = s => {
      const t = D[s.mon.k].t,
        q = WHEEL.against(t),
        kn = WHEEL.knack(s.mon.k);
      return el(
        "section",
        "",
        el("h3", "", nm(s.mon), nature(t)),
        ...(q
          ? [
              el("p", "", el("b", "up", "Strong on "), nature(q.beats)),
              el("p", "", el("b", "down", "Wary of "), nature(q.fears)),
            ]
          : [el("p", "", "Hits everybody hard, and everybody hits it hard.")]),
        ...(kn ? [el("p", "knk", el("b", "", kn.name + ". "), kn.say + ".")] : []),
      );
    };
    const g = B.land;
    e.replaceChildren(
      WHEEL.ring(D[B.me.mon.k].t, D[B.foe.mon.k].t),
      el(
        "div",
        "",
        one(B.me),
        one(B.foe),
        el("p", "key", "Strong is 1.6 times, weak two thirds. Of its own nature a move counts for a quarter more."),
        ...(g && g.t ? [el("p", "key", g.name + ": moves of ", nature(g.t), " count for a fifth more.")] : []),
      ),
    );
  };

  // what whoever plays has chosen: asked for, and written down; or read, when a battle is watched again. Null: there is no more of it
  // kinds: what may come here
  function* chosen(kinds, asks) {
    if (B.again) {
      const L = B.again.did;
      // (long enough to see how things stand)
      yield* wait(0.35);
      return L.length && kinds.includes(L[0][0]) ? L.shift() : null;
    }
    const d = yield* asks();
    if (B.tape) B.tape.did(d);
    return d;
  }
  // whether that can be done as things stand. (A record may come from anywhere)
  const can1 = ([a, w], foe) =>
    a === "move"
      ? B.me.mon.m.includes(w)
      : a === "swap" || a === "next"
        ? B.team[w] !== B.me.mon && B.hp.get(B.team[w]) > 0
        : a === "snack"
          ? B.wild && !foe.fed
          : a === "jar"
            ? B.wild
            : a === "go";
  // and what the other one chose, on another page
  const can2 = ([a, w]) =>
    a === "move"
      ? B.foe.mon.m.includes(w)
      : a === "swap" || a === "next"
        ? !!B.foes[w] && B.foes[w] !== B.foe.mon && B.fhp.get(B.foes[w]) > 0
        : a === "go";

  // the record of the last battle that came to its end, or null
  let lately = null,
    run = null;
  // the last few are kept, newest first, to be watched again. (Down the Long Stair one follows the other: of those, the last)
  const keeps = (o, how) => {
    if (!lately || !lately.did.some(d => ["move", "jar"].includes(d[0]))) return;
    const S = mine(),
      L = S.bouts || (S.bouts = []);
    if (o.hp && o.hp === run) L.shift();
    run = o.hp || null;
    L.unshift({ t: CLOCK.now(), how, r: lately });
    L.length = Math.min(L.length, CRITTERS.BOUTS);
    H.keep();
  };
  // ---- all of a battle. o: {wild: a bug, or foe: one of BUGDATA.table with its team, like: the island}
  const ENDS = {
    won: "you won.",
    lost: "you lost.",
    left: "it was broken off.",
    caught: "you caught it.",
    gone: "it got away.",
  };
  function* fight(o) {
    if (o.wild) DEX.see(o.wild, 1);
    lately = null;
    const r = yield* bout(o);
    lately = B.tape && B.tape.close();
    B.tape = null;
    keeps(o, r);
    if (!B.again) came = ENDS[r] ? "Your last battle: " + ENDS[r] : "";
    if (o.wild && (r === "won" || r === "gone")) DEX.note(r === "won" ? "beat" : "gone", o.wild);
    return r;
  }
  function* bout(o) {
    const S = mine();
    const peer = o.foe && o.foe.peer;
    B.wild = !!o.wild;
    B.team = o.team || (peer ? peer.mine : S.team.slice(0, TEAM));
    B.peer = !!peer;
    B.dice = peer ? peer.dice : o.dice || CHANCE.of("battle").whole();
    B.more = o.more || (H.tea ? H.tea() : 1);
    // (o.hp: how they are after what came before, on the Long Stair)
    B.hp = o.hp || new Map();
    // (somebody caught on the stair may have joined them since)
    for (const m of B.team) if (!B.hp.has(m)) B.hp.set(m, most(m));
    const lead = Math.max(
      0,
      B.team.findIndex(m => B.hp.get(m) > 0),
    );
    B.used = new Set([B.team[lead]]);
    const L = o.wild ? [o.wild] : o.foe.team;
    B.foes = L;
    B.fhp = new Map(L.map(m => [m, most(m)]));
    if (!B.again)
      B.tape = RECORD.table({
        team: B.team,
        ...(o.wild ? { wild: o.wild } : { foes: L, who: o.foe.who, name: o.foe.name || "" }),
        at: B.kind,
        like: B.set.like,
        on: B.where,
        hp: B.team.map(m => B.hp.get(m)),
        tough: o.tough,
        more: B.more,
        seed: B.dice,
        first: peer ? peer.first : undefined,
      });
    const them = o.foe ? o.foe.name || H.cap(H.name(o.foe.who)) : "";
    B.me = side(B.team[lead], false);
    B.me.hp = B.me.sees = B.hp.get(B.team[lead]);
    B.foe = side(L[0], true);
    if (o.tough) B.foe.most = B.foe.hp = B.foe.sees = Math.round(B.foe.most * o.tough);
    B.me.hid = B.foe.hid = true;
    B.ui = false;
    if (B.wild) {
      look([20, 5, 10], [14, 9, -20], 26, { cut: true });
      look([4, 7, 14], [15, 12, -22], 36, { pace: 1 });
      B.foe.hid = false;
      yield* wait(0.5);
      if (o.wild.s) {
        SOUND.prize();
        B.white = 0.5;
        B.foe.shines = 1;
        burst(heart(B.foe), [1, 0.92, 0.5], 40, { s: 2, v: 26, r: 1.5, l: 1.5, g: -4, add: 0.4 });
        yield* over(0.7, t => (B.foe.off = [0, Math.abs(Math.sin(t * Math.PI * 2)) * 6, 0]));
        B.foe.off = [0, 0, 0];
        yield* tell("Wait. Those aren't its colours. A shiny " + nm(o.wild) + "!", 1.2);
      } else yield* tell(o.say || a1(nm(o.wild)) + "! It hasn't seen you, large as you are.", 0.7);
    } else {
      const g = B.giants[0],
        n = them,
        f = [g.x, g.y + g.size * 0.82, g.z];
      // (his face first, sharp; then the lens comes all the way down to the table)
      look([-10, 20, 60], f, len(sub(f, [-10, 20, 60])), { cut: enter.busy, fov: 0.42, pace: 1.7 });
      act(g, "wave", 2.4);
      SOUND.talk(g, o.foe.say[0]);
      yield* wait(0.4);
      yield* tell(n + ": “" + o.foe.say[0] + "”", 1.1);
      usual({ pace: 1.5 });
      yield* wait(0.7);
      yield* tell(n + " tips out " + nm(L[0]) + "!", -0.5);
      yield* arrives(B.foe, "jar");
    }
    usual({ pace: 2 });
    yield* tell("Go on, " + nm(B.me.mon) + "!", -0.5);
    yield* arrives(B.me, "jar");
    B.ui = true;
    // (for the same one first on both pages)
    for (const [a, b] of peer && !peer.first ? [[B.foe, B.me], [B.me, B.foe]] : [[B.me, B.foe], [B.foe, B.me]]) yield* shows(DUEL.greets(a, b)); // prettier-ignore
    let tries = 0,
      idx = 0,
      turn = 0,
      falln = 0;
    for (;;) {
      usual();
      const me = B.me,
        foe = B.foe;
      const todo = yield* chosen(["move", "swap", "jar", "snack", "go"], function* () {
        for (;;) {
          const main = [
              { t: "Fight", pic: "Fight", cls: "big" },
              {
                t: "Bugs",
                pic: "Bugs",
                sub: B.team.filter(m => B.hp.get(m) > 0 || m === me.mon).length + " ready",
                off: B.team.length < 2,
              },
              B.wild
                ? {
                    t: "Jar",
                    pic: "Jar",
                    sub: Math.round(DUEL.holds(foe, me.mon.lv, 1.15) * 100) + "%, put down well",
                  }
                : { t: "Look closer", pic: "Look", sub: "Who beats whom" },
              { t: B.wild ? "Tiptoe off" : "Give up", pic: "Leave" },
              // (once: then it has had enough)
              ...(B.wild && !foe.fed && SNACKS.got().length
                ? [{ t: "Snack", pic: "Snack", sub: "It stays for that" }]
                : []),
            ],
            k = yield* ask("What will " + nm(me.mon) + " do?", main);
          if (k === 0) {
            const i = yield* ask(
              "Which one?",
              me.mon.m.map(m => ({ t: MV[m].name, move: m, me, foe })),
              "Back",
            );
            if (i >= 0) return ["move", me.mon.m[i]];
          } else if (k === 1) {
            B.hp.set(me.mon, me.hp);
            const i = yield* whom(false);
            if (i >= 0) return ["swap", i];
          } else if (k === 2) {
            if (B.wild) return ["jar"];
            else {
              on(foe, { d: 28, turn: 0.35 });
              yield* tell(nm(foe.mon) + ", the " + D[foe.mon.k].title + ". " + D[foe.mon.k].say, 0.2);
              chart(true);
              yield* ask("", [], "Back");
              chart(false);
              usual();
            }
          } else if (k === 4) {
            const f = yield* treat(foe);
            if (f) return ["snack", f];
          } else if (
            !B.wild ||
            // (the way back has the thumb and the key, so pressing twice changes nothing)
            (yield* ask("Are you sure?", [{ t: "Yes, tiptoe off" }], "Keep fighting", { first: 1 })) === 0
          )
            return ["go"];
        }
      });
      // (a record that ends in the middle, or goes another way than the rules do)
      if (!todo || !can1(todo, foe)) return "cut";
      // (somebody on another page chooses as well, and neither sees what before both have)
      let fdo = null;
      if (peer) {
        peer.tell("do", turn, todo);
        if (todo[0] !== "go") {
          on(foe, { d: 40, pace: 1.6 });
          const q = yield* chosen(["they"], function* () {
            return ["they", ...((yield* hears("do", turn++, peer, them)) || ["gone"])];
          });
          if (!q) return "cut";
          if (q[1] !== "gone") fdo = q.slice(1);
          if (B.again && fdo && !can2(fdo)) return "cut";
          if (!fdo || fdo[0] === "go") {
            yield* tell(fdo ? them + " calls it a day." : them + " had to go.", 0.5);
            return fdo ? "won" : "left";
          }
        }
      }
      if (todo[0] === "go") {
        yield* tell(B.wild ? "You tiptoe off. The ground shakes a little." : "You call it a day. No hard feelings.");
        return "left";
      }
      if (!peer && todo[0] === "swap") yield* goesIn(todo[1]);
      if (todo[0] === "snack") yield* feeds(foe, todo[1]);
      if (peer) {
        // who is taken back is taken back first
        B.fhp.set(foe.mon, foe.hp);
        for (const q of peer.first ? [0, 1] : [1, 0])
          if (q === 0 && todo[0] === "swap") yield* goesIn(todo[1]);
          else if (q === 1 && fdo[0] === "swap") yield* theirs(fdo[1], them);
      }
      const mv = todo[0] === "move" && todo[1],
        fm = peer ? fdo[0] === "move" && fdo[1] : todo[0] !== "snack" && DUEL.picks(foe, B.me, roll);
      if (todo[0] === "jar") {
        tries++;
        const got = yield* jar();
        if (got === null) return "cut";
        if (got) {
          yield* gains(true, foe.mon, 0.7);
          return "caught";
        }
        if (tries > 1 && !foe.fed && roll() < 0.14) {
          yield* over(0.8, t => (foe.off = [t * 60, t * t * 70, -t * 60]));
          foe.hid = true;
          yield* tell(nm(foe.mon) + " has had enough of jars, and is off.");
          return "gone";
        }
      }
      // (the quicker first. The dice are thrown for the same one first on both pages)
      const lead1 = !peer || peer.first,
        meFirst = lead1 ? DUEL.before(B.me, mv, B.foe, fm, roll) : !DUEL.before(B.foe, fm, B.me, mv, roll),
        order = [
          [B.me, B.foe, mv],
          [B.foe, B.me, fm],
        ].filter(q => q[2]);
      if (!meFirst) order.reverse();
      for (const [s, t, m] of order) if (s.hp > 0 && t.hp > 0) yield* runs(s, t, m);
      if (B.me.hp > 0 && B.foe.hp > 0)
        for (const s of lead1 ? [B.me, B.foe] : [B.foe, B.me]) yield* shows(DUEL.rounds(s));
      if (B.foe.hp > 0) yield* nibbles(B.me);
      B.hp.set(B.me.mon, B.me.hp);
      B.fhp.set(B.foe.mon, B.foe.hp);
      if (B.foe.hp <= 0) {
        const was = B.foe;
        yield* falls(was);
        // (between two pages what is learnt has to wait: they would no longer be playing the same game)
        if (B.me.hp > 0 && !peer) yield* gains(true, was.mon, 1);
        B.hp.set(B.me.mon, B.me.hp);
        if (peer) {
          if (!L.some(m => B.fhp.get(m) > 0)) return "won";
          const q = yield* chosen(["they"], function* () {
            const i = yield* hears("next", falln++, peer, them);
            return i ? ["they", "next", i[0]] : ["they", "gone"];
          });
          if (!q) return "cut";
          if (q[1] === "gone") return "left";
          if (q[1] !== "next" || !can2(q.slice(1))) return B.again ? "cut" : "left";
          yield* theirs(q[2], them);
        } else {
          if (++idx >= L.length) return "won";
          yield* tell(them + " has " + (L.length - idx) + " more. Out comes " + nm(L[idx]) + "!", -0.2);
          usual();
          B.foe = side(L[idx], true);
          yield* arrives(B.foe, "jar");
          if (B.me.hp > 0) yield* shows(DUEL.greets(B.foe, B.me));
        }
      }
      if (B.me.hp <= 0) {
        yield* falls(B.me);
        if (!B.team.some(m => B.hp.get(m) > 0)) return "lost";
        const q = yield* chosen(["next"], function* () {
          return ["next", yield* whom(true)];
        });
        if (!q || !can1(q, foe)) return "cut";
        if (peer) peer.tell("next", falln++, [q[1]]);
        yield* goesIn(q[1]);
      }
    }
  }
  // what the one on the other page has chosen. Null: gone, or it was given up waiting
  function* hears(what, n, peer, them) {
    const k = what + n;
    if (!peer.box.has(k)) {
      const r = yield* ask(them + " is thinking…", [], "Leave", {
        until: () => (peer.box.has(k) || !peer.here() ? 0 : undefined),
      });
      if (r < 0) {
        peer.tell("do", n, ["go"]);
        return null;
      }
    }
    return peer.box.get(k) || null;
  }
  function* table(foe, then) {
    const S = mine(),
      r = yield* fight({ foe }),
      g = B.giants[0],
      n = foe.name || H.cap(H.name(foe.who)),
      mineG = B.giants[B.giants.length - 1];
    B.ui = false;
    if (r === "won" || r === "lost") DEX.note(r, S.team[0], { of: n });
    if (r === "won") {
      const first = !foe.peer && !foe.cup && !S.won[foe.who];
      if (!foe.peer && !foe.cup) S.won[foe.who] = (S.won[foe.who] || 0) + 1;
      SOUND.chime();
      for (const q of B.giants) act(q, "cheer", 6);
      // up to whoever is yours, looking down at it all
      const f = [mineG.x, mineG.y + mineG.size * 0.8, mineG.z];
      on(B.me, { d: 34, turn: 0.4, pace: 2 });
      yield* wait(0.9);
      look([14, 9, -40], f, len(sub(f, [14, 9, -40])), { pace: 1.3, fov: 0.52 });
      yield* tell("You won, you and " + nm(B.me.mon) + "!", 1.2);
      const e = [g.x, g.y + g.size * 0.82, g.z];
      look([-10, 20, 60], e, len(sub(e, [-10, 20, 60])), { pace: 1.3, fov: 0.42 });
      SOUND.talk(g, foe.say[1]);
      yield* tell(n + ": “" + foe.say[1] + "”", 1.4);
      if (first) {
        H.log("Won at the bug table against " + H.name(foe.who) + ".");
        H.wish("Won against " + H.name(foe.who));
      }
    } else if (r === "lost") {
      act(g, "cheer", 4);
      yield* tell("All of yours are resting. " + n + " won this one.", 0.8);
      yield* tell("They'll be as good as new by the time you've sat down.", 0.6);
    }
    // (against somebody from another page it is all learnt at the end, by those who are really yours)
    if (foe.peer && (r === "won" || r === "lost")) {
      ties = null;
      LOG.write("battle", "You " + r + " against " + foe.name + ".", { with: foe.name, won: r === "won" });
      const lv = foe.team[0].lv;
      for (const m of S.team.slice(0, TEAM)) {
        const n = Math.round((14 + Math.min(lv, m.lv) * 9) * (r === "won" ? 1.6 : 0.9));
        yield* tell(nm(m) + " learnt something from that. +" + n, -0.3);
        yield* earns(m, n, null);
      }
      if (r === "won") H.log("Won a bug battle against " + foe.name + ".");
    }
    if (foe.peer) ties = null;
    if (then) B.then = () => then(r);
    H.keep();
  }
  // the first three, side by side in the light, and which of them it is to be
  function* first() {
    B.ui = false;
    const S = mine(),
      L = BUGDATA.first.map((k, i) => {
        const s = side(make(k, 5), true);
        s.home = [(i - 1) * 21, 1.3, -4 + Math.abs(i - 1) * 4];
        s.yaw = Math.atan2(-s.home[0] * 0.8, 40) - toward(s);
        return s;
      });
    B.extra = L;
    look([-30, 5, 44], [-10, 8, 0], 48, { cut: true });
    look([0, 8, 56], [0, 11, -4], 58, { pace: 1 });
    yield* tell("Three jars were left on the table, with a note: “Look after one of us.”", 1.2);
    for (;;) {
      const i = yield* ask(
        "Which one goes with you?",
        L.map(s => ({ t: nm(s.mon), n: D[s.mon.k].t, sub: D[s.mon.k].title })),
      );
      on(L[i], { d: 32, turn: L[i].yaw });
      yield* tell(D[L[i].mon.k].say, 0.7);
      if ((yield* ask("Is it to be " + nm(L[i].mon) + "?", [{ t: "Yes, this one" }], "Let me see them again")) === 0) {
        const m = L[i].mon;
        m.from = { on: CLOCK.now(), at: "hearth", how: "first" };
        S.team.push(m);
        for (const q of L) DEX.see(q.mon);
        DEX.note("first", m);
        SOUND.prize();
        burst(heart(L[i]), [1, 0.9, 0.5], 24, { s: 14, v: 28, r: 1.3, l: 1.1 });
        yield* over(0.8, t => (L[i].off = [0, Math.abs(Math.sin(t * Math.PI * 2)) * 8, 0]));
        L[i].off = [0, 0, 0];
        H.log(nm(m) + " came along with you: your first bug.");
        H.keep();
        yield* tell(
          "Take care of each other. There are more of them on every island, if you look near the ground.",
          0.9,
        );
        return;
      }
      look([0, 8, 56], [0, 11, -4], 58);
    }
  }

  // ---- in and out: the picture closes to a point, and opens on the other
  const wipe = (shut, then) => {
    const e = $("bugwipe");
    e.classList.toggle("on", shut);
    setTimeout(then, 430);
  };
  // where it is held: told to the picture and to the rules alike, and said in a corner
  const ground = (kind, like, on) => {
    B.set.on = TABLETOP.has(on) ? on : TABLETOP.has(like) && kind !== "table" ? like : "";
    B.where = B.set.on || (kind === "table" ? "table" : like || "hearth");
    B.land = BUGDATA.grounds[B.where] || null;
    B.floor = TABLETOP.set(A.R, kind, B.set).floor;
    const e = $("bugland");
    e.replaceChildren();
    if (B.land) e.append(el("b", "", B.land.name), ...(B.land.t ? [nature(B.land.t), el("span", "", "+20%")] : []));
  };
  // to another place in the middle of it: the picture closes, and opens there
  function* moves(on) {
    if (!TABLETOP.has(on) || B.set.on === on) return;
    let there = false;
    wipe(true, () => {
      if (B) {
        ground(B.kind, B.set.like, on);
        usual({ cut: true });
      }
      wipe(false, () => {});
      there = true;
    });
    while (!there) yield;
  }
  const enter = (kind, like, giants, co, on) => {
    if (B || enter.busy) return;
    enter.busy = true;
    SOUND.pop();
    wipe(true, () => {
      const tod = A.st.tod;
      B = {
        kind,
        set: { like: like || "", tod, snow: H.snowy(like) },
        giants,
        me: null,
        foe: null,
        extra: [],
        bits: [],
        shots: [],
        pops: [],
        floor: 0.1,
        shake: 0,
        white: 0,
        ui: false,
        cam: null,
        want: null,
      };
      usual({ cut: true });
      B.co = co();
      chart(false);
      ground(kind, like, on);
      document.body.classList.add("bugs");
      $("bugs").hidden = false;
      $("bugask").hidden = true;
      $("bugsay").textContent = "";
      B.co.next();
      requestAnimationFrame(() => wipe(false, () => (enter.busy = false)));
    });
  };
  const leave = () => {
    B.co = null;
    // (not after one with a friend: nothing is learnt from that)
    if (B.used && !B.peer && !B.again && H.sipped) H.sipped();
    enter.busy = true;
    wipe(true, () => {
      const then = B.then;
      B = null;
      $("bugpops").replaceChildren();
      TABLETOP.drop(A.R);
      document.body.classList.remove("bugs");
      $("bugs").hidden = true;
      A.cv.focus();
      wipe(false, () => {
        enter.busy = false;
        if (then) then();
      });
    });
  };
  const begin = then =>
    enter("table", "", crowd(Object.keys(H.words.names).find(n => n !== H.S.me)), function* () {
      const at = H.like();
      yield* first();
      // (whoever was called up from below meanwhile isn't where that was to be)
      B.then = () => H.like() === at && then && then();
    });
  const meet = w => {
    if (!mine().team.length) return begin(() => meet(w));
    // (nobody else meets it meanwhile: keepers.js)
    if (!B && !enter.busy) w.met = 1;
    const me = giant(H.S.me, -0.17, 176, 58, (A.being(H.S.me).size * 12.4) | 0);
    enter("patch", w.like, [me], function* () {
      const r = yield* fight({ wild: make(w.k, w.lv, w.s) });
      wild = wild.filter(q => q !== w);
      caught(w);
      if (r === "won" || r === "caught") {
        // (the same kind again and again: that is how one comes by a shiny one)
        const S = mine(),
          q = S.run && S.run.k === w.k ? S.run : (S.run = { k: w.k, n: 0 });
        q.n = Math.min(999, q.n + 1);
        if (q.n === 3 || (q.n % 5 === 0 && q.n <= 25))
          yield* tell(
            q.n +
              " " +
              D[w.k].name +
              " in a row." +
              (q.n < 25 ? " Word gets round. Odd colours turn up like this." : " There can't be many left."),
            0.6,
          );
        H.keep();
      }
    });
  };
  // ---- somebody who is over, with bugs of their own. {id, box: what they have chosen, first: who throws the dice first}
  let ties = null, // the one that is played with
    asking = null, // whom I have asked, and what they say
    asked = null; // who has asked me
  const carry = L =>
      L.slice(0, TEAM).map(m => Object.assign({ k: m.k, lv: m.lv, m: m.m.slice(0, 4) }, m.s ? { s: 1 } : null)),
    // a team out of somebody else's page: all of it as it should be, or none
    sound = L =>
      Array.isArray(L) &&
      L.length > 0 &&
      L.length <= TEAM &&
      L.every(
        m =>
          m &&
          Object.hasOwn(D, m.k) &&
          Number.isInteger(m.lv) &&
          m.lv > 0 &&
          m.lv <= 40 &&
          Array.isArray(m.m) &&
          m.m.length > 0 &&
          m.m.length <= 4 &&
          m.m.every(v => Object.hasOwn(MV, v)),
      )
        ? carry(L)
        : null,
    // everybody at the one level, that of whoever has come less far: it is the choosing that counts
    level = (a, b) => {
      const lv = Math.min(...[a, b].map(L => Math.max(...L.map(m => m.lv))));
      return [a, b].map(L => L.map(m => ({ ...m, lv, xp: 0 })));
    };
  // what somebody says they have chosen, as it should be, or null
  const word = m => {
    if (!["do", "next"].includes(m.a) || !Number.isInteger(m.n) || m.n < 0 || m.n >= 999 || !Array.isArray(m.w))
      return null;
    const [a, b] = m.w,
      at = v => Number.isInteger(v) && v >= 0 && v < TEAM,
      ok =
        m.a === "next"
          ? at(a)
          : a === "go" || (a === "move" && typeof b === "string" && Object.hasOwn(MV, b)) || (a === "swap" && at(b));
    return ok ? [a, b] : null;
  };
  const meets = (id, team, dice, first, early = new Map()) => {
    const [mineL, L] = level(carry(mine().team), team);
    // (what I call them, on my page only)
    mineL.forEach((m, i) => mine().team[i].name && (m.name = mine().team[i].name));
    ties = {
      id,
      first,
      dice: dice || 1,
      mine: mineL,
      box: early,
      here: () => H.people().some(p => p.id === id),
      tell: (a, n, w) => H.tell(id, { t: "bug", a, n, w }),
    };
    const p = H.people().find(p => p.id === id) || { as: "bear", name: "A friend" };
    return {
      who: A.kindOf(p.as) ? p.as : "bear",
      name: p.name,
      team: L,
      peer: ties,
      say: ["Mine have been looking forward to this.", "Good game. Again?"],
    };
  };
  const heard = (id, m) => {
    const no = why => H.tell(id, { t: "bug", a: "no", why }),
      p = H.people().find(p => p.id === id);
    if (!p || !m || typeof m !== "object") return;
    if (m.a === "ask") {
      const team = sound(m.team);
      if (!team) return;
      if (B || enter.busy || H.busy() || CARDTABLE.on || !mine().team.length)
        return no(mine().team.length ? "busy" : "none");
      asked = { id, team, name: p.name, till: T + 40 };
      SOUND.chime();
      H.toast("Their bugs against yours, at the round table.", p.name + " wants to play");
    } else if (m.a === "yes" && asking && asking.id === id) {
      const team = sound(m.team);
      if (team && Number.isInteger(m.dice)) asking.said = { team, dice: m.dice >>> 0, early: new Map() };
    } else if (m.a === "no") {
      if (asking && asking.id === id)
        asking.said = { no: m.why === "none" ? "none" : m.why === "late" ? "late" : "busy" };
      if (asked && asked.id === id) asked = null;
    } else {
      // (whoever has said yes may have chosen before the table is laid here)
      const w = word(m),
        box = ties && ties.id === id ? ties.box : asking && asking.id === id && asking.said ? asking.said.early : null;
      if (w && box && !box.has(m.a + m.n)) box.set(m.a + m.n, w);
    }
  };
  // yes, let's
  const yes = () => {
      const q = asked;
      asked = null;
      // (a pack that one of them needs may have been taken out since)
      if (!(sound(q.team) && mine().team.length)) {
        H.tell(q.id, { t: "bug", a: "no", why: "busy" });
        return null;
      }
      const dice = 1 + Math.floor(Math.random() * 4e9);
      H.tell(q.id, { t: "bug", a: "yes", team: carry(mine().team), dice });
      return meets(q.id, q.team, dice, false);
    },
    accept = () => {
      if (!asked || B || enter.busy) return;
      const foe = yes();
      if (foe) enter("table", "", crowd(foe.who), () => table(foe));
    };
  // whoever is over stands with the others, and is asked first
  function* asks(p) {
    // (they have asked already, and sit there waiting: asking back is a yes)
    if (asked && asked.id === p.id) return yes();
    asking = { id: p.id, said: null };
    H.tell(p.id, { t: "bug", a: "ask", team: carry(mine().team) });
    // (whoever has an older game may not answer at all)
    const till = T + 70;
    yield* ask("Asking " + p.name + "…", [], "Never mind", {
      until: () => (asking.said || T > till || !H.people().some(q => q.id === p.id) ? 0 : undefined),
    });
    const r = asking.said;
    asking = null;
    if (!r || r.no) {
      if (!r) H.tell(p.id, { t: "bug", a: "no" });
      yield* tell(
        r && r.no === "none"
          ? p.name + " has no bugs yet."
          : r && r.no === "late"
            ? p.name + " didn't answer."
            : r
              ? p.name + " is in the middle of something."
              : "Another time, then.",
        0.5,
      );
      return null;
    }
    return meets(p.id, r.team, r.dice, true, r.early);
  }
  // who is up for it: one after another, and nobody before the one before has been beaten
  const rivals = () => {
    const S = mine();
    return BUGDATA.table
      .filter(f => f.who !== H.S.me && A.kindOf(f.who))
      .map((f, i, L) => {
        const n = S.won[f.who] || 0;
        return {
          f,
          n,
          open: !i || !!S.won[L[i - 1].who] || !!n,
          after: i ? L[i - 1].who : "",
          lv: Math.min(40, Math.max(...f.team.map(t => t[1])) + n * 2),
        };
      });
  };
  const set2 = f =>
    Object.assign({}, f, {
      team: f.team.map(([k, lv]) => make(k, Math.min(40, lv + (f.cup ? 0 : (mine().won[f.who] || 0) * 2)))),
    });
  // everybody leans over the table, and the lens goes to whoever is thought of
  function* chooses() {
    const P = H.people().slice(0, 3),
      L = [...P.map(p => ({ p, f: { who: p.as }, open: true, n: 0 })), ...rivals()],
      face = i => {
        const g = B.giants[i],
          p = [g.x, g.y + g.size * 0.8, g.z],
          e = [g.x * 0.1, 9, 56];
        look(e, add(p, [0, -10, 0]), len(sub(p, e)), { fov: 0.62, pace: 3.4 });
      };
    look([0, 5, 74], [0, 30, -100], 60, { cut: true, fov: 0.7 });
    face(0);
    yield* wait(0.5);
    const last = Math.max(0, L.filter(q => q.open).length - 1);
    const i = yield* ask(
      "Who will you play?",
      L.map(q => ({
        t: q.p ? q.p.name : H.cap(H.name(q.f.who)),
        sub: q.p
          ? "Here with you"
          : q.open
            ? "Level " + q.lv + (q.n ? ", won " + q.n : "")
            : "After " + H.name(q.after),
        off: !q.open,
      })),
      "Not now",
      { on: face, first: P.length ? 0 : last },
    );
    if (i < 0) return;
    const who = L[i].f.who,
      g = B.giants.splice(i, 1)[0];
    B.giants.unshift(g);
    SOUND.talk(g, "Me?");
    act(g, "cheer", 1.4);
    yield* wait(0.9);
    // (he comes round to the far side, where one sits who plays)
    const x = g.x,
      z = g.z,
      to = [Math.sin(-0.17) * 218 + 20, -Math.cos(-0.17) * 218],
      M = B.giants.slice(1).filter(o => Math.hypot(o.x - to[0], o.z - to[1]) < 70);
    yield* over(0.6, t => {
      g.x = x + (to[0] - x) * ease(t);
      g.z = z + (to[1] - z) * ease(t);
      for (const o of M) o.x += (o.x < to[0] ? -1 : 1) * dt * 110;
    });
    if (L[i].p) {
      const foe = yield* asks(L[i].p);
      if (foe) yield* table(foe);
    } else {
      const f = BUGDATA.table.find(f => f.who === who);
      yield* moves(f.on);
      yield* table(set2(f));
    }
  }
  const choose = () => {
    if (!mine().team.length) return begin(choose);
    const L = [
        ...H.people()
          .slice(0, 3)
          .map(p => ({ f: { who: A.kindOf(p.as) ? p.as : "bear" } })),
        ...rivals(),
      ],
      big = n => (A.being(n).size * 12.4) | 0,
      G = L.map((q, i) =>
        giant(q.f.who, -0.86 + (1.72 * i) / Math.max(1, L.length - 1), 214, 62 + ((i * 5) % 3) * 8, big(q.f.who)),
      );
    enter("table", "", [...G, giant(H.S.me, Math.PI + 0.2, 216, 74, big(H.S.me))].filter(Boolean), chooses);
  };
  // somebody who is over, asked straight away: no going round the table first
  const challenge = id => {
    const p = H.people().find(p => p.id === id);
    if (!p) return;
    if (!mine().team.length) return begin(() => challenge(id));
    enter("table", "", crowd(A.kindOf(p.as) ? p.as : "bear"), function* () {
      const foe = yield* asks(p);
      if (foe) yield* table(foe);
    });
  };
  const against = foe => {
    if (!mine().team.length) return begin(() => against(foe));
    enter("table", H.like(), crowd(foe.who), () => table(set2(foe), foe.then), foe.on || (BUGDATA.table.find(f => f.who === foe.who) || {}).on); // prettier-ignore
  };
  // ---- down the Long Stair, for below.js: one wild one after another, each a little further along than the last, and nobody gets their strength back but on a landing. done(how far, what lies in the hand at the end)
  const LANDING = 5;
  const descend = done => {
    const S = mine();
    if (!S.team.length) return begin(() => descend(done));
    const me = giant(H.S.me, -0.17, 176, 58, (A.being(H.S.me).size * 12.4) | 0);
    enter("patch", H.like(), [me], function* () {
      const hp = new Map(S.team.slice(0, TEAM).map(m => [m, most(m)])),
        L = Object.keys(D).filter(k => D[k].where.includes("below") || D[k].where.includes("stair"));
      let n = 0,
        purse = 0,
        fell = false;
      for (;;) {
        n++;
        const F = L.filter(k => (D[k].deep || 0) <= n),
          // (the rarer ones are less rare, further down)
          w = k => D[k].often ** (1 / (1 + n * 0.05));
        const die = CHANCE.of("the Long Stair");
        let r = die.roll() * F.reduce((a, k) => a + w(k), 0);
        const k = F.find(k => (r -= w(k)) <= 0) || F[0],
          end = yield* fight({
            wild: make(k, Math.min(40, 13 + n), die.likely(lucky(k) * (1 + n * 0.05))),
            hp,
            tough: 1 + Math.max(0, n - 27) * 0.06,
            say: "Step " + n + ". " + a1(D[k].name) + " was on its way up.",
          });
        if (end === "lost") {
          fell = true;
          break;
        }
        if (end === "left") {
          n--;
          break;
        }
        B.ui = false;
        purse += 1 + Math.floor(n / 4);
        if (n % LANDING === 0) {
          // (those who rest get up again as well, only not all the way)
          for (const m of S.team.slice(0, TEAM))
            hp.set(m, hp.has(m) ? Math.min(most(m), hp.get(m) + Math.ceil(most(m) * 0.45)) : most(m));
          usual();
          yield* tell("A landing. Somebody has left a bench, and a lamp. Everybody gets some strength back.", 0.9);
          const q = yield* ask(
            "Step " + n + ", and " + purse + " shells in your pocket. It goes on down.",
            [
              { t: "Further down", sub: "Should all of yours faint, half the shells are gone" },
              { t: "Up again", sub: "With all " + purse + " shells" },
            ],
            "",
          );
          if (q === 1) break;
        }
      }
      if (fell) {
        n--;
        purse = Math.floor(purse / 2);
        yield* tell("Something carries you up again, quite gently. It keeps half of the shells.", 1.2);
      }
      B.then = () => done(n, purse);
    });
  };
  // ---- a battle that is over, watched again out of its record (record.js): the same critters, the same dice, and what was chosen then. Nothing comes of it: nobody learns, nobody is caught, nothing is written down. then(): once the island is back. done(how it ended: as ever, "cut" where the record goes no further, or "stop" when whoever watched had seen enough). What stands in the way of it, in words, or ""
  const again = (record, o = {}) => {
    const r = RECORD.open(record, o);
    if (r.why) return r.why;
    if (B || enter.busy) return "There is a battle on the table already.";
    const wild = !!r.wild,
      who = Object.hasOwn(HD_MONS, r.who) && A.kindOf(r.who) ? r.who : "bear",
      own = giant(H.S.me, -0.17, 176, 58, (A.being(H.S.me).size * 12.4) | 0);
    enter(
      r.at === "patch" ? "patch" : "table",
      r.like,
      wild ? [own] : crowd(who),
      function* () {
        B.again = { did: r.did, done: o.done };
        B.then = o.then;
        const box = $("bugask");
        box.replaceChildren(
          Object.assign(el("button", "back", el("b", "", "Stop watching")), { onclick: () => (B.again.stop = true) }),
        );
        box.dataset.n = 0;
        box.hidden = false;
        const f = yield* bout({
          team: r.team,
          hp: new Map(r.team.map((m, i) => [m, r.hp[i]])),
          tough: r.tough,
          more: r.more,
          dice: r.seed,
          ...(wild
            ? { wild: r.others[0], say: "It was " + a1(nm(r.others[0])) + "." }
            : {
                foe: {
                  who,
                  name: r.name,
                  team: r.others,
                  say: ["Again? Watch closely."],
                  ...(r.first === undefined
                    ? null
                    : { peer: { mine: r.team, dice: r.seed, first: r.first, tell: () => {} } }),
                },
              }),
        });
        box.hidden = true;
        yield* tell(f === "cut" ? "The record goes no further." : "And that is how it went.", 0.6);
        const { done } = B.again;
        B.again.done = null;
        if (done) done(f);
      },
      r.on,
    );
    return "";
  };
  // ---- somebody in particular, out in the wild. o: {k, lv, tough, say}; done(how it ended)
  const face1 = (o, done) => {
    if (!mine().team.length) return begin(() => face1(o, done));
    const me = giant(H.S.me, -0.17, 176, 58, (A.being(H.S.me).size * 12.4) | 0);
    enter("patch", H.like(), [me], function* () {
      const r = yield* fight({
        wild: make(o.k, o.lv, CHANCE.of("critter").likely(lucky(o.k))),
        tough: o.tough,
        say: o.say,
      });
      if (r === "won") yield* gains(true, B.foe.mon, 0.2);
      B.then = () => done(r);
    });
  };

  // ---- all there is to draw while it is on
  const glass = (out, q) => {
    const M = (y, s) => b3.mm(b3.trs(q.p, 0, q.k, 0, q.tip || 0), b3.trs([0, y, 0], 0, s)),
      c = [0.62, 0.8, 0.9, 0.42],
      w = [1, 1, 1, 1];
    out.solid("tube", M(0, [11.5, 20, 11.5]), c, w, [2, 0.1, 2, 0.2]);
    out.solid("dome", M(20, [11.5, 5.5, 11.5]), c, w, [2, 0.1, 2, 0.35]);
    out.solid("ring", M(0.6, [11.6, 9, 11.6]), [0.7, 0.86, 0.95, 0.45], w, [2, 0, 2, 0.2]);
    for (const [a, h, r] of [
      [0.9, 12, 2.2],
      [1.1, 7, 1.2],
    ])
      out.dot(add(q.p, [Math.cos(a) * 11.6, h, Math.sin(a) * 11.6]), r, [1, 1, 1], 0.55, { s: 0, add: 1, k: 2.4 });
  };
  const stage = (t, w, h) => {
    if (!B) return null;
    const P = TABLETOP.set(A.R, B.kind, B.set),
      out = new B3FX.Out(),
      mons = [],
      c = B.cam,
      wide = w / h;
    for (const s of [...B.extra, B.foe, B.me]) if (s) drawn(s, mons);
    for (const g of B.giants) {
      const m = A.bodyOf(g);
      m.soul = 0;
      m.whole = 1;
      m.ink = [0.1, 0.1, 0.12];
      mons.push(m);
    }
    for (const b of B.bits) {
      const q = 1 - b.t / b.l;
      out.dot(
        b.p,
        b.r * (b.s === 4 ? 1.6 - q * 0.6 : Math.min(1, q * 2)),
        b.c,
        Math.min(1, q * 2) * (b.s === 4 ? 0.5 : 1),
        Object.assign({ s: b.s, r: b.t * 4 + b.r * 9, add: b.add }, b.long ? { s: 9, dir: mul(b.v, 0.05) } : null),
      );
    }
    for (const b of B.shots) out.dot(b.p, b.r, b.c, b.s === 4 ? 0.85 : 1, { s: b.s, r: b.turn || 0, add: b.add || 0 });
    for (const s of [...B.extra, B.foe, B.me])
      if (s && !s.hid && s.sleep)
        for (let i = 0; i < 3; i++) {
          const q = (t * 0.5 + i / 3) % 1;
          out.dot(add(heart(s), [3 + q * 4, 5 + q * 9, 0]), 0.5 + q, [1, 1, 1], 1 - q, { s: 13 });
        }
    if (B.claws) {
      const k = B.claws;
      for (let i = -1; i < 2; i++)
        out.dot(add(k.p, [i * 2.6, i, 3]), 6, mix(k.c, [1, 1, 1], 0.5), 1 - k.t / 0.3, {
          s: 10,
          r: -0.8 + k.t * 3,
          add: 0.3,
        });
    }
    if (B.ray) {
      out.line(B.ray.a, B.ray.b, B.ray.w * 1.8, B.ray.c, 0.8, 1);
      out.line(B.ray.a, B.ray.b, B.ray.w * 0.7, [1, 1, 0.92], 1, 1);
    }
    if (B.ring) {
      out.dot(B.ring.p, B.ring.r * 1.1, B.ring.good ? [0.5, 1, 0.5] : [1, 1, 1], 0.95, { s: 6, lie: 1 });
      out.dot(B.ring.p, 7, [1, 0.9, 0.4], 0.8, { s: 6, lie: 1 });
    }
    // dust in the light, close to the lens and far from it: soft rounds, all of it
    for (let i = 0; i < 44; i++) {
      const f = v => {
          const x = Math.sin(i * 12.99 + v * 78.2) * 43758.5;
          return x - Math.floor(x);
        },
        p = [
          (f(1) - 0.5) * 150 + Math.sin(t * 0.2 + i) * 6,
          3 + ((f(2) * 60 + t * (0.6 + f(4))) % 60),
          (f(3) - 0.5) * 150 + 10,
        ];
      out.dot(p, 0.28 + f(5) * 0.3, P.env.night ? [1, 0.85, 0.5] : [1, 0.98, 0.86], 0.75, { s: 0, add: 0.8 });
    }
    if (B.jar) glass(out, B.jar);
    // (for a picture higher than it is wide the lens is wider, so that both are in it)
    const F =
      wide < 0.8 && B.want && B.want.fit && B.me && B.foe
        ? fits({ eye: B.want.eye, to: B.want.to, fov: 0.75 }, wide, 1 / 60)
        : null;
    if (!F) fitted = null;
    B.fitK = (B.fitK || 0) + ((F ? 1 : 0) - (B.fitK || 0)) * 0.09;
    if (F) B.fitF = { k: F.k, up: F.up };
    const fk = wide < 0.8 && B.fitF ? B.fitK : 0;
    const fov0 = wide < 1.25 ? 2 * Math.atan(Math.tan(c.fov / 2) * Math.min(2.1, 1.3 / wide) ** 0.95) : c.fov,
      k = B.shake > 0 ? B.shake * B.shake * 1.1 : 0,
      j = [Math.sin(t * 71) * k, Math.sin(t * 83 + 1) * k, 0];
    // (never below what they stand on)
    const fov = fk ? fov0 + (0.75 - fov0) * fk : fov0,
      far = wide < 0.8 ? 1.22 + (fk ? (B.fitF.k - 1.22) * fk : 0) : 1;
    const from = wide < 0.8 ? add(c.to, mul(sub(c.eye, c.to), far)) : c.eye.slice();
    from[1] = Math.max(3.4, from[1]);
    const env = P.env,
      lamps = (B.lamp ? [B.lamp] : []).concat(P.lamps);
    return {
      cam: (B.view = {
        eye: add(add(from, j), [Math.sin(t * 0.5) * 0.35, Math.sin(t * 0.37) * 0.22, 0]),
        to: add(c.to, j),
        fov,
        focus: c.at,
        up: wide < 0.8 ? 0.2 + (fk ? (B.fitF.up - 0.2) * fk : 0) : wide < 1.25 ? 0.3 : B.ui || B.asking ? 0.2 : 0.1,
      }),
      env,
      // (snow on all of a patch; round the table, and not on it)
      snow: B.set.snow ? (B.kind === "table" ? [0, 0, 160, 1] : [1e4, 1e4, 0, 1]) : null,
      steps: 90,
      lamps,
      at: [0, 0, 0],
      world: [{ m: P.m, sky: P.sky }],
      mons,
      fx: { p: Float32Array.from(out.p), n: out.n, solids: out.solids },
      post: { bloom: 0.75, vig: 0, dof: 0, sat: 1.1, fade: [1, 1, 0.94, clamp(B.white)] },
      lens: { at: c.at * far, wide: 0.03, most: 0.034, deep: Math.max(7, c.at * (0.32 + 0.35 * fk)) },
    };
  };

  // ---- the ones that are about: a few near you, wherever you are
  // ---- those of friends who are over. Whoever's page thought of one keeps it, says every so often where all of its own are, and is told when somebody else has met one: then it is gone for everybody
  let sayT = 0,
    count = 0;
  const caught = w => {
      if (TOGETHER.on()) TOGETHER.send({ t: "wild", o: w.of === undefined ? TOGETHER.id : w.of, n: w.n });
    },
    says = d => {
      if (!TOGETHER.on() || AWAY.on || (sayT -= d) > 0) return;
      sayT = 1.5;
      TOGETHER.send({ t: "wild", L: wild.filter(w => w.of === undefined && !w.met).map(w => [w.n, w.k, w.s, +w.x.toFixed(1), +w.z.toFixed(1), w.lv]) }); // prettier-ignore
    },
    shared = (i, m) => {
      if (AWAY.on) return;
      if (!Array.isArray(m.L)) {
        // (one is gone: mine, or another's)
        const w = wild.find(w => w.n === m.n && (w.of === undefined ? TOGETHER.id : w.of) === m.o);
        if (w && !w.met) wild = wild.filter(q => q !== w);
        return;
      }
      const L = m.L.slice(0, 6).filter(q => Array.isArray(q) && Number.isInteger(q[0]) && typeof q[1] === "string" && Object.hasOwn(D, q[1]) && [q[3], q[4], q[5]].every(v => Number.isFinite(v) && Math.abs(v) < B3_ISLES.FAR)); // prettier-ignore
      wild = wild.filter(w => w.of !== i || w.met || L.some(q => q[0] === w.n));
      for (const [n, k, s0, x, z, lv] of L) {
        if (wild.some(w => w.of === i && w.n === n) || Math.hypot(x - A.st.me.x, z - A.st.me.z) > 140) continue;
        const at = H.g.isle,
          s = s0 === 1 ? 1 : 0;
        if (!at) continue;
        const b = A.being(skin({ k, s }), x, z, A.kindOf(k).hi * D[k].big * 0.42);
        b.y = A.high(x, z);
        b.yaw = b.want = rnd(0, TAU);
        wild.push({
          of: i,
          n,
          k,
          s,
          b,
          x,
          z,
          t: 0,
          next: 1,
          go: 0,
          hop: 0,
          lv: Math.max(1, Math.min(60, Math.round(lv))),
          like: at.id,
        });
      }
    };
  const about = d => {
    says(d);
    const st = A.st,
      m = st.me,
      i = H.g.isle;
    // (whose pack was taken out is gone with it)
    wild = wild.filter(w => D[w.k]);
    for (const w of wild) {
      w.t += d;
      const b = w.b;
      if (w.go > 0) {
        w.go -= d;
        const s = Math.min(1, d / 0.45);
        b.x += w.dx * s;
        b.z += w.dz * s;
        w.hop = Math.sin(clamp(w.go / 0.45) * Math.PI) * 1.6;
        b.amp = 1;
        b.ph += d * 16;
      } else {
        w.hop = 0;
        b.amp = Math.max(0, b.amp - d * 5);
        if ((w.next -= d) < 0) {
          w.next = rnd(0.8, 4);
          const a = rnd(0, TAU),
            l = rnd(1.5, 4),
            x = b.x + Math.sin(a) * l,
            z = b.z + Math.cos(a) * l;
          if (Math.hypot(x - w.x, z - w.z) < 9 && H.dry(x, z) && !A.blocked(b, x, z)) {
            w.dx = x - b.x;
            w.dz = z - b.z;
            w.go = 0.45;
            b.yaw = b.want = a;
          }
        }
      }
      b.y = A.high(b.x, b.z) + w.hop;
      if (HD_MONS[w.k].gait.plan === "flyer") b.ph += d * 14;
    }
    if (!TOGETHER.on()) wild = wild.filter(w => w.of === undefined || w.met);
    wild = wild.filter(w => w.like === (i && i.id) && Math.hypot(w.b.x - m.x, w.b.z - m.z) < 150);
    if ((wildT -= d) > 0) return;
    wildT = 1.2 * MORE.more();
    const G = i && BUGDATA.wild[i.id];
    if (!G || wild.length >= 5 || H.busy()) return;
    const L = Object.keys(D).filter(k => D[k].where.includes(i.id) && (!D[k].hours || D[k].hours.includes(st.tod)));
    // (what is put out about here draws some of them, and right up to it: lures.js)
    const drawn = LURES.about(st.props, m),
      often = k => D[k].often * LURES.times(drawn, D[k].t);
    if (!L.length) return;
    // (who comes, whether it is a rare one and how strong, all thrown at once: where it turns up takes as many tries as it takes, and is no matter)
    const die = CHANCE.of("critter");
    let r = die.roll() * L.reduce((a, k) => a + often(k), 0);
    const k = L.find(k => (r -= often(k)) <= 0) || L[0],
      s = die.likely(lucky(k)) ? 1 : 0,
      lv = Math.round(G[0] + die.roll() * (G[1] - G[0]));
    for (let n = 0; n < 12; n++) {
      const a = rnd(0, TAU),
        d = rnd(24, 95),
        by = LURES.spot(drawn, D[k].t),
        [x, z] = by || [m.x + Math.sin(a) * d, m.z + Math.cos(a) * d],
        b = A.being(skin({ k, s }), x, z, A.kindOf(k).hi * D[k].big * 0.42);
      // (nobody appears under one's nose)
      if (by && Math.hypot(x - m.x, z - m.z) < 11) continue;
      if (!H.dry(x, z) || A.blocked(b, x, z) || wild.some(w => Math.hypot(w.x - x, w.z - z) < 22)) continue;
      b.y = A.high(x, z);
      b.yaw = b.want = rnd(0, TAU);
      if (H.rang) H.rang();
      if (s) SOUND.chime();
      wild.push({ n: ++count, k, s, b, x, z, t: 0, next: 1, go: 0, hop: 0, lv, like: i.id });
      return;
    }
  };
  // ---- the first of yours comes along on foot, or on the wing
  let pal = null;
  // while one stands about, it goes and has a look at something that was put out nearby. Where to, or null: it stays with one
  const curious = (m, d) => {
    const b = pal.b,
      far = p => Math.hypot(p.x - m.x, p.z - m.z);
    if (pal.see) {
      const { p } = pal.see;
      // (called off at once when one walks on, or picks the thing up)
      if (
        (pal.see.t -= d) > 0 &&
        far(p) < 30 &&
        Math.hypot(pal.see.x - m.x, pal.see.z - m.z) < 3 &&
        A.st.props.includes(p)
      )
        return pal.see.to;
      if (pal.see.t <= 0) pal.glad = LURES.of(p.name) === D[H.S.bugs.team[0].k].t ? 1.6 : 0.6;
      pal.see = null;
      pal.idle = 0;
      pal.back = true;
      return null;
    }
    if (pal.idle < 3 || Math.random() > d * 0.25) return null;
    const L = A.st.props.filter(p => LURES.put(p) && far(p) < 24 && far(p) > 4);
    if (!L.length) return null;
    const p = one(L),
      l = Math.max(0.1, Math.hypot(b.x - p.x, b.z - p.z)),
      r = p.r + b.size * 0.5 + 1.2,
      to = [p.x + ((b.x - p.x) / l) * r, p.z + ((b.z - p.z) / l) * r];
    if (!H.dry(...to) || A.blocked(b, ...to)) return null;
    pal.see = { p, to, x: m.x, z: m.z, t: 5 };
    return to;
  };
  const along = d => {
    const S = H.S.bugs,
      m = A.st.me,
      k = S && S.team[0] && S.alone !== 1 && skin(S.team[0]),
      D1 = k && D[S.team[0].k];
    if (!k || H.busy()) {
      pal = null;
      return;
    }
    const flies = HD_MONS[k].gait.plan === "flyer";
    if (!pal || pal.k !== k || Math.hypot(pal.b.x - m.x, pal.b.z - m.z) > 70) {
      const b = A.being(k, m.x + Math.cos(m.yaw) * 9, m.z - Math.sin(m.yaw) * 9, A.kindOf(k).hi * D1.big * 0.4);
      if (pal && pal.k !== k) [b.x, b.z] = [pal.b.x, pal.b.z];
      b.y = A.high(b.x, b.z);
      b.yaw = b.want = m.yaw;
      pal = { k, b, hop: 0, v: 0, idle: 0, glad: 0 };
    }
    const b = pal.b,
      side = 7 + b.size * 0.5,
      see = curious(m, d),
      to = see || [
        // (at your side and half a step behind: right behind you it was under your feet in the picture)
        m.x - Math.sin(m.yaw) * 2.4 + Math.cos(m.yaw) * side,
        m.z - Math.cos(m.yaw) * 2.4 - Math.sin(m.yaw) * side,
      ],
      dx = to[0] - b.x,
      dz = to[1] - b.z,
      l = Math.hypot(dx, dz),
      far = Math.hypot(m.x - b.x, m.z - b.z);
    // (it lets you get ahead a little, and then hurries)
    const go = pal.v > 0.5 || see || pal.back ? l > 1.2 : far > side + 3.5 || l > side * 0.95;
    if (!see && !go) pal.back = false;
    pal.v += ((go ? Math.min(46, 7 + l * 3.4) : 0) - pal.v) * (1 - Math.exp(-d * 8));
    if (pal.v > 0.4 && l > 0.05) {
      const s = Math.min(l, pal.v * d);
      b.x += (dx / l) * s;
      b.z += (dz / l) * s;
      b.want = Math.atan2(dx, dz);
      pal.idle = 0;
    } else {
      pal.idle += d;
      if (see) b.want = Math.atan2(pal.see.p.x - b.x, pal.see.p.z - b.z);
      // left alone it looks at you, and sometimes about
      else if (pal.idle > 0.8)
        b.want = Math.atan2(m.x - b.x, m.z - b.z) + (Math.sin(T * 0.7) > 0.6 ? Math.sin(T * 1.9) * 1.1 : 0);
    }
    b.yaw += A.turn(b.want - b.yaw) * (1 - Math.exp(-d * 9));
    b.amp += (Math.min(1, pal.v / 9) - b.amp) * Math.min(1, d * 9);
    b.ph += d * (flies ? 14 : 5 + pal.v * 0.9);
    // glad when you are, and now and then for no reason
    if (m.act === "cheer" || m.act === "wave") pal.glad = Math.max(pal.glad, 0.2);
    else if (pal.idle > 4 && Math.random() < d * 0.12) pal.glad = 0.9;
    pal.glad = Math.max(0, pal.glad - d);
    pal.hop = pal.glad > 0 ? Math.abs(Math.sin(T * 9)) * 1.5 : pal.hop * Math.exp(-d * 9);
    const g = Math.max(A.high(b.x, b.z), H.sea);
    b.y += (g + pal.hop - b.y) * (1 - Math.exp(-d * 16));
  };
  // whoever walks beside a friend who is over: which kind, and whether it shines, comes from them; where it goes is worked out here
  const petOf = q => (Array.isArray(q) && typeof q[0] === "string" && Object.hasOwn(D, q[0]) ? { k: q[0], s: q[1] === 1 ? 1 : 0 } : null); // prettier-ignore
  const trail = (p, d) => {
    if (!p.pet || !p.b) return void (p.pal = null);
    const k = skin(p.pet),
      m = p.b;
    if (!HD_MONS[k]) return void (p.pal = null);
    if (!p.pal || p.pal.k !== k || Math.hypot(p.pal.b.x - m.x, p.pal.b.z - m.z) > 80) {
      const b = A.being(k, m.x + Math.cos(m.yaw) * 9, m.z - Math.sin(m.yaw) * 9, A.kindOf(k).hi * D[p.pet.k].big * 0.4);
      b.y = A.high(b.x, b.z);
      b.yaw = b.want = m.yaw;
      b.live = {};
      p.pal = { k, b, v: 0, hop: 0 };
    }
    const q = p.pal,
      b = q.b,
      side = 7 + b.size * 0.5,
      dx = m.x - Math.sin(m.yaw) * 2.4 + Math.cos(m.yaw) * side - b.x,
      dz = m.z - Math.cos(m.yaw) * 2.4 - Math.sin(m.yaw) * side - b.z,
      l = Math.hypot(dx, dz),
      go = q.v > 0.5 ? l > 1.2 : l > side * 0.95;
    q.v += ((go ? Math.min(52, 7 + l * 3.4) : 0) - q.v) * (1 - Math.exp(-d * 8));
    if (q.v > 0.4 && l > 0.05) {
      const s = Math.min(l, q.v * d);
      b.x += (dx / l) * s;
      b.z += (dz / l) * s;
      b.want = Math.atan2(dx, dz);
    } else b.want = Math.atan2(m.x - b.x, m.z - b.z);
    b.yaw += A.turn(b.want - b.yaw) * (1 - Math.exp(-d * 9));
    b.amp += (Math.min(1, q.v / 9) - b.amp) * Math.min(1, d * 9);
    b.ph += d * (HD_MONS[k].gait.plan === "flyer" ? 14 : 5 + q.v * 0.9);
    q.hop = m.act === "cheer" || m.act === "wave" ? Math.abs(Math.sin(T * 9)) * 1.5 : q.hop * Math.exp(-d * 9);
    b.y += (Math.max(A.high(b.x, b.z), H.sea) + q.hop - b.y) * (1 - Math.exp(-d * 16));
  };
  const near = () => {
    const m = A.st.me;
    return wild
      .filter(w => Math.hypot(w.b.x - m.x, w.b.z - m.z) < 12)
      .sort((a, b) => Math.hypot(a.b.x - m.x, a.b.z - m.z) - Math.hypot(b.b.x - m.x, b.b.z - m.z))[0];
  };

  // A reply to exactly the currently offered player prompt. It goes through
  // the same button handler as a human, never the resident critter simulation.
  const playerBot = what => {
    const prompt = B && !B.again && B.asking && B.agentPrompt,
      no = text => ({ ok: false, text, status: "refused" });
    if (what === "look") {
      const own = H.S.bugs,
        m = A.st.me,
        w = near(),
        lines = [
          "Your team: " + (((own && own.team) || []).map(q => nm(q) + " lv " + q.lv).join(", ") || "none") + ".",
          "Home: " + ((own && own.box) || []).length + " critters.",
        ];
      if (B) {
        for (const [label, f] of [
          ["Active", B.me],
          ["Opponent", B.foe],
        ])
          if (f && f.mon)
            lines.push(
              label + ": " + nm(f.mon) + " lv " + f.mon.lv + ", " + Math.round(f.hp) + "/" + most(f.mon) + " HP.",
            );
        if (prompt) {
          lines.push(prompt.text);
          prompt.choices.forEach((c, i) => {
            if (!c.button.disabled) lines.push("choose " + prompt.id + " " + (i + 1) + " (" + c.name + ")");
          });
        } else lines.push($("bugsay").textContent, "Wait for the next choice.");
      } else {
        if (came && !enter.busy) lines.push(came);
        for (const q of wild.filter(q => Math.hypot(q.b.x - m.x, q.b.z - m.z) < 90))
          lines.push(
            "Wild, nobody's: " +
              D[q.k].name +
              " lv " +
              q.lv +
              " at " +
              Math.round(q.b.x) +
              "," +
              Math.round(q.b.z) +
              ".",
          );
        if (w) lines.push("catch (nearest: " + D[w.k].name + ", on foot and out of doors)");
        if (asked) lines.push("accept (incoming challenge, on foot and out of doors)");
        lines.push("play (at the card table on Hearth Isle: go there first)");
      }
      // (names come out of packs, saves and friends' pages: a line is a line, and none of them can look like something on offer)
      return {
        ok: true,
        text: lines.map(t => String(t).replace(/\s+/g, " ").slice(0, 240)).join("\n"),
        status: "observed",
      };
    }
    const c = /^choose (\d+) (\d+)$/.exec(what);
    if (!c) return no("Use look, catch, play, accept, or a numbered choice shown by look.");
    if (!prompt || Number(c[1]) !== prompt.id) return no("That prompt is no longer current. Call critters look.");
    const choice = prompt.choices[Number(c[2]) - 1];
    if (!choice || choice.button.disabled || !choice.button.isConnected)
      return no("That choice is not available. Call critters look.");
    choice.button.click();
    return { ok: true, text: "Choice submitted. Call critters look for its outcome.", status: "submitted" };
  };

  return {
    start: h => {
      H = h;
      A = h.api;
      DEX.start({
        get S() {
          return h.S;
        },
        at: () => (h.g.isle ? h.g.isle.id : "hearth"),
        isleName: h.isleName,
      });
      document.body.append(el("div", "", ""), el("div", "", ""));
      const [q, w] = [...document.body.children].slice(-2);
      w.id = "bugwipe";
      q.id = "bugs";
      q.hidden = true;
      q.innerHTML =
        '<div id="bugpops" aria-hidden="true"></div><div id="bugland"></div><div id="bugfoe" class="bugc"></div><div id="bugme" class="bugc"></div><div id="bugchart" hidden></div><div id="bugbox"><p id="bugsay" role="status"></p><div id="bugask" hidden></div></div>';
      q.addEventListener("pointerdown", () => B && (B.hurry = true));
      A.cv.addEventListener("pointerdown", () => B && (B.hurry = true));
    },
    get on() {
      return !!B;
    },
    // (the middle of what they fight on, how wide that is, and which way it lies from whoever is mine: for one who stands over it, headset.js)
    table: { at: [0, 0, 0], wide: 78, yaw: Math.atan2(THEIRS[0] - OURS[0], THEIRS[2] - OURS[2]) },
    // the picture is closing or opening: nothing else can be begun until that is over
    get busy() {
      return !!enter.busy;
    },
    get state() {
      return B;
    },
    get wild() {
      return wild;
    },
    // somebody else has met this one (keepers.js)
    taken: w => {
      wild = wild.filter(q => q !== w);
      caught(w);
    },
    playerBot,
    shared,
    meet,
    against,
    challenge,
    descend,
    face1,
    again,
    // the record of the last battle that came to its end since the page was opened, or null
    last: () => lately,
    skin,
    mine,
    begin,
    choose,
    make,
    stage,
    tick: d => {
      T += d;
      dt = d;
      if (!B) {
        if (H) {
          about(d);
          along(d);
          if (asked && (T > asked.till || !H.people().some(p => p.id === asked.id))) {
            H.tell(asked.id, { t: "bug", a: "no", why: "late" });
            asked = null;
          }
        }
        return;
      }
      rolls(Math.min(d, 0.1));

      B.shake = Math.max(0, B.shake - d * 2.4);
      B.white = Math.max(0, B.white - d * 1.8);
      if (B.claws && (B.claws.t += d) > 0.3) B.claws = null;
      for (const b of B.bits) {
        b.t += d;
        b.v[1] -= b.g * d;
        b.p = add(b.p, mul(b.v, d));
      }
      B.bits = B.bits.filter(b => b.t < b.l);
      for (const s of [...B.extra, B.me, B.foe])
        if (s) {
          s.flash = Math.max(0, s.flash - d * 3.2);
          s.sees += (s.hp - s.sees) * (1 - Math.exp(-d * 5));
          if (Math.abs(s.hp - s.sees) < 0.3) s.sees = s.hp;
          s.b.ph += d * (HD_MONS[s.mon.k].gait.plan === "flyer" ? 14 : len(s.off) > 0.5 ? 14 : 0);
          s.b.amp += ((len(s.off) > 0.5 ? 1 : 0) - s.b.amp) * Math.min(1, d * 10);
        }
      for (const g of B.giants) {
        if (g.act) g.actK = clamp(g.actK + (T < g.till ? d : -d) * 3);
        if (g.act && T >= g.till && g.actK <= 0) g.act = "";
        // (they shift about, and lean to see)
        g.yaw = Math.atan2(-g.x, -g.z) + Math.sin(T * 0.4 + g.mood) * 0.1;
      }
      $("bugs").classList.toggle("ui", B.ui);
      if (B.ui && B.me && B.foe) {
        card(B.me);
        card(B.foe);
        floats(d);
      }
      if (B.co && B.again && B.again.stop) {
        const { done } = B.again;
        leave();
        if (done) done("stop");
      } else if (B.co && B.co.next().done) leave();
    },
    // (for whoever draws them otherwise)
    theirs: petOf,
    trail,
    // (who walks beside me, for friends: 0 if nobody does just now)
    beside: () => {
      const m = pal && H.S.bugs && H.S.bugs.team[0];
      return m ? [m.k, m.s ? 1 : 0] : 0;
    },
    beings: () => [...(pal ? [pal.b] : []), ...wild.map(w => w.b)],
    // the ones about, in the picture of the island
    scene: (s, out) => {
      if (pal) {
        const m = A.bodyOf(pal.b);
        m.soul = 0;
        if (!s.sprites) s.mons.push(m);
      }
      for (const w of wild) {
        if (CHESS.over(w.b.x, w.b.z)) continue;
        const m = A.bodyOf(w.b);
        m.soul = 0;
        if (!s.sprites) s.mons.push(m);
        // (one in the wrong colours can be seen from a long way off)
        if (w.s) {
          out.lamp([w.b.x, w.b.y + 5, w.b.z], 16, [1, 0.85, 0.35], 0.7);
          for (let i = 0; i < 9; i++) {
            const q = (T * 0.5 + i / 9) % 1,
              a = i * 2.4 + T;
            out.dot(
              [w.b.x + Math.cos(a) * (2 + q * 3), w.b.y + 1 + q * 12, w.b.z + Math.sin(a) * (2 + q * 3)],
              0.9 * Math.sin(q * Math.PI),
              i % 2 ? [1, 0.9, 0.4] : [1, 1, 1],
              1,
              { s: 2, add: 0.6 },
            );
          }
        }
        const q = (T * 0.7 + w.x) % 1.6;
        if (q < 0.7)
          out.dot(
            [w.b.x, w.b.y + w.b.size + 2.2 + q * 1.6, w.b.z],
            0.75 * Math.sin((q / 0.7) * Math.PI),
            [1, 0.95, 0.6],
            1,
            { s: 2, add: 0.3 },
          );
      }
    },
    heard,
    // for a battle with an agent whose page this isn't (minding.js)
    sound,
    word,
    level,
    // who it is that I play with, ask, or am asked by
    get with() {
      const q = ties || asking || asked;
      return q ? q.id : null;
    },
    // somebody waits for an answer: it goes before anything else there is to do
    asked: () => (asked ? ["Play " + asked.name, accept] : null),
    offer: () => {
      const w = near();
      return w
        ? [
            mine().team.length ? "Catch the " + (w.s ? "shiny " : "") + D[w.k].name : "A bug! Look closer",
            () => meet(w),
          ]
        : null;
    },
    // the keys, and a pad's: across the buttons, and the one that is lit
    key: e => {
      if (!B) return false;
      const L = [...$("bugask").querySelectorAll("button:not(:disabled)")],
        i = L.indexOf(document.activeElement),
        k = e.code,
        back = L.find(b => b.classList.contains("back"));
      B.hurry = true;
      if (B.asking && L.length) {
        if (
          /^(Arrow|Key[WASD]$|Digit[1-4]$)/.test(k) ||
          (k === "Digit5" && !document.body.classList.contains("padded"))
        ) {
          const pad = { Digit1: "ArrowUp", Digit2: "ArrowDown", Digit3: "ArrowDown" }[k];
          if (/^Digit/.test(k) && !document.body.classList.contains("padded")) {
            const b = $("bugask").querySelectorAll("button")[+k[5] - 1];
            if (b && !b.disabled) b.click();
          } else {
            const b = L[Math.max(0, i)].getBoundingClientRect(),
              g = pad || k,
              [x, y] = /Up|KeyW/.test(g)
                ? [0, -1]
                : /Down|KeyS/.test(g)
                  ? [0, 1]
                  : /Left|KeyA/.test(g) || k === "Digit4"
                    ? [-1, 0]
                    : [1, 0],
              far = L.map(q => {
                const r = q.getBoundingClientRect(),
                  u = r.x + r.width / 2 - b.x - b.width / 2,
                  v = r.y + r.height / 2 - b.y - b.height / 2,
                  a = u * x + v * y;
                return [a > 4 ? a + 3 * Math.abs(u * y + v * x) : 1e9, q];
              }).sort((a, b) => a[0] - b[0])[0];
            if (far[0] < 1e9) far[1].focus();
          }
        } else if (/^(KeyE|Enter|Space)$/.test(k) && !e.repeat) L[Math.max(0, i)].click();
        else if (/^(Escape|Backspace|KeyF|KeyC)$/.test(k) && back) back.click();
      } else if (B.again && /^(Escape|Backspace|KeyF|KeyC)$/.test(k)) B.again.stop = true;
      e.preventDefault();
      return true;
    },
    // what is learnt away from the table brings it up to the next level and no further (true if it did anything): that, with all that comes of it, is for a battle
    learnt: (m, n) => {
      const was = m.xp;
      if (m.lv < 40) m.xp = Math.max(m.xp, Math.min(next(m) - 1, m.xp + n));
      return m.xp > was;
    },
    // the one that walks along has been made happy
    gladden: () => pal && (pal.glad = 1.6),
    // what the bag shows of them (bag.js)
    book: { bugs: D, moves: MV, natures: NT, TEAM, mine, stat, most, next, nm, nature, skin },
  };
})();
