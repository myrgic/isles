// The arrival: whoever is new is brought in from the sea on the dragon's back, over the islands there are most to see on, a word on each, and is set down where the first evening begins. Where it goes follows from where the islands lie as it starts (B3_ISLES.L), and what is shown is who has a line in WORDS here, so islands may move, come and go. Skip ends it at any time; for whoever has asked for less motion it is a row of still pictures. Settings plays it again. Nothing is kept of it: a page that is loaded again in the middle of it goes on with the first evening. isles.js calls start, tick, eye, key, part.
// For the music: ARRIVAL.on, ARRIVAL.at (0 to 1), ARRIVAL.secs (how long all of it takes), ARRIVAL.stop (the island being shown, or ""). Author: Cog.
"use strict";
const ARRIVAL = (() => {
  const $ = i => document.getElementById(i),
    // an island, and what is said of it. The first MOST of those that are there are shown
    WORDS = {
      ember: "A volcano, and it's awake. The dragon who is carrying you lives up here. Come back and say thank you.",
      loose: "Wingnut and Cog live here, by the mill. Their arcade machine plays a city you can walk into.",
      pine: "The tallest hill, with a camp fire near the top. Good trees for hide and seek.",
      lantern: "Everything glows here after dark. Walk into the crystals, and they ring.",
      frost: "It's always winter here. Bring a hat.",
      marsh: "Lily pads you can walk on, and plenty of critters between them.",
      palm: "White sand, an old wreck, and a ball that everybody kicks.",
    },
    OPENING = ["Myrgic Isles", "Hold on tight. We'll go the long way round."],
    HOME = "The fire is lit, and somebody is waiting for you. This is where you begin.",
    AGAIN = "And here you are again.", // (for whoever has watched it once more, wherever that was)
    MOST = 6,
    PACE = 78, // (units a second)
    LONGEST = 62, // (seconds: islands that lie farther apart are flown to faster)
    HIGH = 50, // (over an island, or higher where it is; between them she goes down to the water)
    LOW = 21,
    BRAKE = 190, // (from here on she slows down)
    STILL = 6.5, // (seconds for each picture, for whoever has asked for less motion)
    SHOWN = [4.4, 1.5], // (how long before she is over an island its words come, and how long after they go)
    { add, sub, mul, mix } = b3,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    ease = q => q * q * (3 - 2 * q);
  let H = null,
    A = null,
    F = null, // the flight: {path, long, v, secs, t, stops, from, then, calm}
    out = null, // the picture going over to the usual one, after it: {eye, to, t}
    said = "";

  // ---- the way
  // the shortest way past all of them that ends at `end`
  const order = (L, end) => {
    let best = null,
      least = 1e12;
    const go = (done, left, way) => {
      if (way >= least) return;
      const p = done[done.length - 1];
      if (!left.length) {
        const all = way + (p ? Math.hypot(p.x - end[0], p.z - end[1]) : 0);
        if (all < least) [best, least] = [done, all];
        return;
      }
      for (const i of left)
        go(
          [...done, i],
          left.filter(j => j !== i),
          way + (p ? Math.hypot(p.x - i.x, p.z - i.z) : 0),
        );
    };
    go([], L, 0);
    return best || [];
  };
  // through all the points, round and not in corners; and then so that one step is always as long as the next
  const curve = P => {
    const Q = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b, c, d] = [P[i - 1] || P[i], P[i], P[i + 1], P[i + 2] || P[i + 1]];
      for (let k = 0; k < 40; k++) {
        const t = k / 40;
        Q.push(
          [0, 1].map(
            n =>
              0.5 *
              (2 * b[n] +
                (c[n] - a[n]) * t +
                (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
                (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t),
          ),
        );
      }
    }
    Q.push(P[P.length - 1]);
    const R = [Q[0]];
    let need = STEP;
    for (let i = 1; i < Q.length; i++) {
      let a = Q[i - 1];
      for (
        let l = Math.hypot(Q[i][0] - a[0], Q[i][1] - a[1]);
        l >= need;
        l = Math.hypot(Q[i][0] - a[0], Q[i][1] - a[1])
      ) {
        a = [a[0] + ((Q[i][0] - a[0]) * need) / l, a[1] + ((Q[i][1] - a[1]) * need) / l];
        R.push(a);
        need = STEP;
      }
      need -= Math.hypot(Q[i][0] - a[0], Q[i][1] - a[1]);
    }
    R.push(P[P.length - 1]);
    return R;
  };
  const STEP = 6,
    // how high she has to be there: clear of the land, of what stands on it, and of masts
    clear = (x, z) => {
      let y = LOW;
      for (const i of H.isles.L) {
        const d = Math.hypot(x - i.x, z - i.z) - i.r;
        if (d < 40) y = Math.max(y, HIGH, H.top(i) + 16);
      }
      for (const o of H.fleet())
        if (Math.hypot(x - o.x, z - o.z) < 60) y = Math.max(y, o.kind === "rowboat" ? LOW : 150);
      return y;
    };
  const plan = () => {
    const I = H.isles.L,
      hub = I[0],
      // (watched again, she comes down where one stood)
      shore = H.isles.at(H.from[0], H.from[1], 1.8) || hub,
      yaw = H.yaw, // (she comes in the way the picture is turned afterwards, so that it needn't swing round)
      back = [Math.sin(yaw), Math.cos(yaw)],
      down = WYRM.room(H.from[0] + back[0] * 6, H.from[1] + back[1] * 6, 12, 60) || { x: H.from[0], z: H.from[1] + 14 },
      gate = [down.x + back[0] * (shore.r + 170), down.z + back[1] * (shore.r + 170)],
      L = order(
        Object.keys(WORDS)
          .map(k => I.find(i => i.id === k))
          .filter(i => i && i !== hub && i !== shore)
          .slice(0, MOST),
        gate,
      ),
      P = [];
    const past = (i, a, b) => {
      // (a little to the side of its middle, where the way is shorter)
      const m = [(a[0] + b[0]) / 2 - i.x, (a[1] + b[1]) / 2 - i.z],
        l = Math.hypot(...m) || 1,
        k = Math.min(l, i.r * 0.4) / l;
      return [i.x + m[0] * k, i.z + m[1] * k];
    };
    L.forEach((i, n) => {
      const a = n ? [L[n - 1].x, L[n - 1].z] : null,
        b = n + 1 < L.length ? [L[n + 1].x, L[n + 1].z] : gate;
      if (a) return P.push(past(i, a, b));
      // the first: in from the open sea, with a good look ahead
      const dx = i.x - b[0],
        dz = i.z - b[1],
        l = Math.hypot(dx, dz) || 1,
        // (not from beyond the sky: from the side, then)
        w = [1, -1, 0].map(q => [i.x + ((dx + dz * q) / l) * 300, i.z + ((dz - dx * q) / l) * 300]);
      P.push(w.sort((p, q) => Math.hypot(...p) - Math.hypot(...q))[0]);
      P.push([i.x, i.z]);
    });
    P.push(gate, [down.x + back[0] * 90, down.z + back[1] * 90], [down.x, down.z]);
    const R = curve(P),
      n = R.length,
      ground = H.high(down.x, down.z);
    let Y = R.map(([x, z]) => clear(x, z));
    // up in good time, and down again as gently
    const REACH = 22;
    Y = Y.map((_, i) => Math.max(...Y.slice(Math.max(0, i - REACH), i + REACH + 1)));
    for (let k = 0; k < 3; k++)
      Y = Y.map((_, i) => {
        const S = Y.slice(Math.max(0, i - 9), i + 10);
        return S.reduce((a, b) => a + b, 0) / S.length;
      });
    // (and the last of it is down to the ground, whatever stands about)
    const LAST = 34;
    const path = R.map(([x, z], i) => {
      const q = clamp((n - 1 - i) / LAST, 0, 1);
      return [x, ground + (Y[i] - ground) * ease(q), z];
    });
    const long = (n - 1) * STEP,
      v = Math.max(PACE, (long + BRAKE) / LONGEST),
      stops = L.map(i => {
        let k = 0;
        R.forEach((p, j) => {
          if (Math.hypot(p[0] - i.x, p[1] - i.z) < Math.hypot(R[k][0] - i.x, R[k][1] - i.z)) k = j;
        });
        return { id: i.id, name: i.name, text: WORDS[i.id], at: [i.x, H.top(i) * 0.4, i.z], t: (k * STEP) / v };
      }),
      secs = (long + BRAKE) / v;
    stops.push({
      id: shore.id,
      name: shore.name,
      text: H.first && shore === hub ? HOME : AGAIN,
      at: [shore.x, 8, shore.z],
      t: secs - 2.5,
      last: 1,
    });
    return { path, long, v, secs, stops };
  };
  // how far she has come after so long: evenly, and slower and slower at the end
  const gone = t => {
      const { v, long, secs } = F,
        whole = (long - BRAKE) / v;
      if (t <= whole) return Math.max(0, t) * v;
      const q = clamp((secs - t) / (secs - whole), 0, 1);
      return long - BRAKE * q * q;
    },
    where = t => {
      const p = gone(t) / STEP,
        i = Math.min(F.path.length - 2, Math.floor(p));
      return mix(F.path[i], F.path[i + 1], Math.min(1, p - i));
    },
    // which way she goes, over a second or two of it: near is how much
    heading = (t, near) => {
      const a = where(Math.max(0, t - near)),
        b = where(Math.min(F.secs, t + near));
      return Math.atan2(b[0] - a[0], b[2] - a[2]);
    };
  const stopAt = t => {
    let s = null;
    for (const q of F.stops) if (t > q.t - (q.last ? 6.5 : SHOWN[0]) && (q.last || t < q.t + SHOWN[1])) s = q;
    return s;
  };

  // ---- what is seen of it
  const fly = (t, dt) => {
    const p = where(t),
      q = where(t + 0.25),
      yaw = heading(t, 0.4),
      turn = A.turn(heading(t + 0.5, 0.4) - heading(t - 0.5, 0.4)),
      climb = (q[1] - p[1]) / 0.25,
      left = F.secs - t,
      k = dt ? 1 - Math.exp(-dt * 4) : 1,
      b = WYRM.b;
    WYRM.bear({
      x: p[0],
      // (it goes up and down a little with her wings)
      y: p[1] + (F.calm ? 0 : Math.sin(t * 1.7) * 0.8 * clamp(left - 1, 0, 1)),
      z: p[2],
      yaw,
      v: (gone(t + 0.1) - gone(t)) / 0.1,
      vy: climb,
      roll: b.roll + (clamp(-turn * 0.85, -0.6, 0.6) - b.roll) * k,
      tip: b.tip + (clamp(-climb * 0.012, -0.35, 0.35) - b.tip) * k,
      // long glides, and a few beats of the wings when she climbs, turns or lands
      glide: b.glide + ((F.calm || (climb < 5 && left > 3 && Math.sin(t * 0.8) > -0.45) ? 0.93 : 0) - b.glide) * k,
    });
  };
  // from behind her and a little above, swaying from one side to the other, and over to whatever is being shown
  const look = t => {
    const p = where(t),
      w = heading(t, 1.3),
      f = [Math.sin(w), 0, Math.cos(w)],
      side = [f[2], 0, -f[0]],
      tall = clamp((A.cv.height / A.cv.width - 0.7) * 1.1, 0, 1), // (a phone held upright sees less to the sides)
      sway = F.calm ? 0.5 : Math.sin(t * 0.23 + 0.6),
      far = 80 + 30 * tall,
      eye = add(add(p, mul(f, -far)), add(mul(side, sway * (26 - 17 * tall)), [0, 30 + 8 * tall, 0])),
      s = stopAt(t);
    eye[1] = Math.max(eye[1], H.high(eye[0], eye[2]) + 6);
    let to = add(p, add(mul(f, 60), [0, 2, 0]));
    if (s && !s.last) {
      // (while it lies ahead; what one is right over isn't looked at)
      const d = sub(s.at, eye),
        ahead = d[0] * f[0] + d[2] * f[2],
        q = (s.t - SHOWN[0] - t) / -1.4,
        k = 0.5 * ease(clamp(q, 0, 1)) * ease(clamp((ahead - 60) / 160, 0, 1)),
        l = Math.hypot(...d) || 1;
      to = mix(to, add(eye, mul(d, Math.hypot(...sub(to, eye)) / l)), k);
    }
    return { eye, to, fov: 0.86 };
  };
  const show = s => {
    const [id, name, text] = s ? [s.id, s.name, s.text] : F.t < 5 ? ["sea", ...OPENING] : ["", "", ""];
    if (id === said) return;
    said = id;
    const e = $("shown");
    e.hidden = !id;
    if (!id) return;
    $("shownName").textContent = name;
    $("shownText").textContent = text;
    UI.pop(e);
  };
  const quiet = v => {
    if (typeof CHART !== "undefined") CHART.quiet = v; // (no word of islands in sight, chart.js)
  };

  // ---- from beginning to end
  // then: what comes when she is down. False: not now, and nothing was begun
  const go = then => {
    if (F || !H || H.busy()) return false;
    const m = A.st.me,
      from = [m.x, m.z, m.yaw];
    H.from = from;
    H.yaw = A.st.yaw;
    H.first = !!then;
    H.view = [A.st.yaw, A.st.pitch, A.st.zoom];
    out = null;
    F = Object.assign(plan(), { t: 0, from, then, calm: matchMedia("(prefers-reduced-motion:reduce)").matches, n: 0 });
    said = "";
    document.body.classList.add("arriving");
    $("arrival").hidden = false;
    quiet(true);
    WYRM.b.live = {};
    fly(place(), 0);
    show(null);
    A.cv.focus();
    return true;
  };
  // (as still pictures: a while before each stop, and no way between them)
  const place = () => {
    if (!F.calm) return F.t;
    const s = F.stops[F.n - 1];
    return s ? s.t - (s.last ? 3.2 : 2.6) : 0.5;
  };
  const end = skipped => {
    if (!F) return;
    const { from, then, calm } = F,
      last = look(place());
    F = null;
    document.body.classList.remove("arriving");
    $("arrival").hidden = true;
    $("shown").hidden = true;
    quiet(false);
    // (back where one stood: she has landed beside that)
    WYRM.leave(from);
    // (a wheel or a stick turned meanwhile did nothing that was seen)
    [A.st.yaw, A.st.pitch, A.st.zoom] = H.view;
    H.landed();
    out = skipped || calm ? null : { ...last, t: 0 };
    if (then) then();
  };
  const tick = dt => {
    if (out && (out.t += dt) > 1.6) out = null;
    if (!F) return;
    if (H.over()) return end(true);
    F.t += dt;
    if (F.calm) {
      if (F.t > STILL * (F.n + 1) && ++F.n > F.stops.length) return end();
      fly(place(), 0);
      return show(F.stops[F.n - 1] || null);
    }
    if (F.t >= F.secs) return end();
    fly(F.t, dt);
    show(stopAt(F.t));
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      $("skip").onclick = () => {
        end(true);
        A.cv.focus();
      };
    },
    go,
    tick,
    skip: () => end(true),
    // the keys while it lasts: Escape skips, on a controller B or the menu button. True: the key is taken
    key: e => {
      if (!F) return false;
      const c = e.code,
        pad = !e.isTrusted && document.body.classList.contains("padded");
      if (c === "Escape" || (pad && /^(Space|KeyJ)$/.test(c))) {
        if (!e.repeat) end(true);
        e.preventDefault();
      }
      return true;
    },
    eye: () => {
      if (F) return look(place());
      if (!out) return null;
      const c = A.camera(),
        q = ease(out.t / 1.6);
      return { eye: mix(out.eye, c.eye, q), to: mix(out.to, c.to, q), fov: 0.86 + (c.fov - 0.86) * q };
    },
    // in Settings: once more
    part: () => {
      if (F || H.busy()) return [];
      const b = H.el("button", "", "Watch the arrival again");
      b.onclick = () => {
        $("book").close();
        go(null);
      };
      return [b];
    },
    // where one is kept as being, meanwhile
    get from() {
      return F.from.slice(0, 2);
    },
    get on() {
      return !!F;
    },
    get at() {
      return F ? clamp(F.calm ? F.t / (STILL * (F.stops.length + 1)) : F.t / F.secs, 0, 1) : 0;
    },
    get secs() {
      return F ? (F.calm ? STILL * (F.stops.length + 1) : F.secs) : 0;
    },
    get stop() {
      return F && said !== "sea" ? said : "";
    },
    // (for the tests: which islands, and the way she takes)
    get way() {
      return F && { stops: F.stops, path: F.path };
    },
  };
})();
