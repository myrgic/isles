// What came to the isles with Soggy Bottom and Cold Comfort: snow and steam over there, ice to slide on, pads to jump from, trees to shake, what lies about to be picked up, hats, and what a good meal does for one. What is sold and cooked is market.js, the cups league.js. Kept in S.more: {day, shaken, tide, got, pantry, buff, hats, wear, been, tick}. Author: wingnut.
"use strict";
const MORE = (() => {
  for (const L of [HD_LIFE, HD_WARES, HD_REALMS]) {
    Object.assign(HD_MONS, L);
    for (const n in L) {
      MON_FACE[n] = L[n].face;
      MON_STANCE[n] = L[n].stance;
    }
  }
  const TAU = Math.PI * 2,
    TIDE = 3 * 3600e3,
    // what lies about, and where
    FOODS = {
      i_apple: "Apple",
      i_egg: "Egg",
      i_coconut: "Coconut",
      i_cone: "Pine cone",
      i_shroom: "Mushroom",
      i_pepper: "Ember pepper",
      i_glow: "Glowberry",
      i_honey: "Honey",
      i_lotus: "Lotus",
      i_berry: "Ice berry",
      i_trim: "Trim",
    },
    LIES = {
      hearth: ["i_apple", "i_egg", "i_egg"],
      palm: ["i_coconut", "i_egg"],
      pine: ["i_cone", "i_shroom", "i_shroom"],
      ember: ["i_pepper"],
      lantern: ["i_glow"],
      loose: ["i_honey", "i_apple"],
      marsh: ["i_lotus", "i_shroom", "i_lotus"],
      frost: ["i_berry", "i_berry", "i_cone"],
      high: ["i_coconut", "i_apple", "i_honey"],
      gold: ["i_apple", "i_honey", "i_glow"],
    },
    FALLS = { leafy: "i_apple", palm: "i_coconut", pine: "i_cone" },
    // what a meal does: for so many minutes
    BUFFS = {
      feet: ["Quick feet", "You're quicker on your feet"],
      line: ["Keen line", "Fish can't wait to meet you"],
      bugs: ["Lucky jar", "Critters come out, and more of them shine"],
      heart: ["Warm heart", "Everybody's twice as pleased to see you"],
    };
  let H = null,
    A = null,
    T = 0,
    tide = -1,
    lying = [],
    leaves = [],
    glide = [0, 0],
    was = null,
    hop = 0,
    falls = [],
    shown = "";
  const day = () => CLOCK.today().toDateString(),
    // the same all day (or all tide), and another for each k
    dice = (n, k = 0) => {
      const v = Math.sin(n * 12.9898 + k * 78.233 + 4.1) * 43758.5453;
      return v - Math.floor(v);
    },
    today = () => Math.floor((CLOCK.now() - CLOCK.today().getTimezoneOffset() * 6e4) / 864e5);
  // (a hat goes along with whoever gets another id)
  SAVE.part(
    "more",
    q => q,
    q => q.wear,
  );
  const mine = () => {
    const S = H.S.more || (H.S.more = {});
    for (const k of ["pantry", "wear", "been"]) if (!S[k] || typeof S[k] !== "object") S[k] = {};
    for (const k of ["shaken", "got", "hats"]) if (!Array.isArray(S[k])) S[k] = [];
    if (S.day !== today()) {
      S.day = today();
      S.shaken = [];
    }
    return S;
  };
  const adrift = () => H.g.aboard || WYRM.up || SWIM.on || AWAY.on || INDOORS.inside;
  const add = (id, n = 1) => {
    const P = mine().pantry;
    P[id] = Math.max(0, (P[id] || 0) + n);
    if (!P[id]) delete P[id];
    H.keep();
  };
  const buff = () => {
    const b = mine().buff;
    return b && b.until > CLOCK.now() ? b : null;
  };
  const has = k => {
    const b = H && buff();
    return !!b && b.k === k;
  };

  // ---- what lies about, new with every tide
  const wash = () => {
    const now = Math.floor(CLOCK.now() / TIDE),
      S = mine();
    if (now === tide) return;
    tide = now;
    if (S.tide !== now) {
      S.tide = now;
      S.got = [];
    }
    lying = [];
    H.isles.L.forEach((i, n) => {
      const L = LIES[i.like || i.id] || LIES.hearth;
      for (let k = 0; k < (i.made ? 2 : 4); k++)
        for (let t = 0; t < 20; t++) {
          const a = dice(now % 9973, n * 31 + k * 7 + t * 3.3) * TAU,
            d = i.r * (0.2 + 0.52 * Math.sqrt(dice(now % 9973, n * 17 + k * 5 + t * 1.7 + 50))),
            x = i.x + Math.cos(a) * d,
            z = i.z + Math.sin(a) * d,
            y = H.isles.h(x, z);
          if (y < H.isles.SEA + 2 || A.blocked(A.st.me, x, z) || (i.map && !i.map.reach(x - i.x, z - i.z))) continue;
          lying.push({
            key: i.id + k,
            id: L[Math.floor(dice(now % 9973, n + k * 11) * L.length)],
            x,
            z,
            y: A.high(x, z),
          });
          break;
        }
    });
  };
  const pick = () => {
    const m = A.st.me,
      S = mine();
    for (const q of lying)
      if (!S.got.includes(q.key) && Math.hypot(q.x - m.x, q.z - m.z) < 4.4 && m.up < 3) {
        S.got.push(q.key);
        found(q.id, q.x, q.y + 5, q.z);
        return;
      }
  };
  const found = (id, x, y, z) => {
    add(id);
    SOUND.find(3);
    H.float("+1 " + FOODS[id].toLowerCase(), x, y, z);
    if (SAVE.first("pantry")) {
      H.toast("It's in your bag, under Kitchen. By the fire on Hearth Isle you can make something of it.", FOODS[id]);
    }
  };

  // ---- the trees: each gives something up once a day
  const treeBy = () => {
    if (adrift()) return null;
    const m = A.st.me;
    let best = null,
      d = 5.6;
    H.isles.trees.forEach(([x, z, k], i) => {
      const l = Math.hypot(x - m.x, z - m.z);
      if (l < d) {
        d = l;
        best = { x, z, k, i };
      }
    });
    return best;
  };
  const shake = t => {
    const S = mine(),
      key = Math.round(t.x) + "," + Math.round(t.z),
      m = A.st.me,
      isle = H.g.isle && (H.g.isle.like || H.g.isle.id),
      r = Math.random();
    m.want = Math.atan2(t.x - m.x, t.z - m.z);
    A.strike(m, "cheer");
    H.g.waved = 0.8;
    SOUND.whoosh();
    const col =
      isle === "frost"
        ? [0.96, 0.98, 1]
        : isle === "loose"
          ? [0.94, 0.6, 0.25]
          : t.k === "palm"
            ? [0.4, 0.7, 0.3]
            : [0.45, 0.75, 0.32];
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * TAU,
        d = 1 + Math.random() * 8;
      leaves.push({
        x: t.x + Math.cos(a) * d,
        y: A.high(m.x, m.z) + 14 + Math.random() * 12,
        z: t.z + Math.sin(a) * d,
        t: 0,
        a,
        c: col,
        s: isle === "frost" ? 8 : 5,
      });
    }
    if (S.shaken.includes(key)) return H.toast("Leaves. It has given all it's giving till tomorrow.");
    S.shaken.push(key);
    H.keep();
    const fall = (id, f) => falls.push({ id, f, x: (t.x + m.x) / 2, z: (t.z + m.z) / 2, y: 19, v: 0, t: 0 });
    if (r < 0.5) {
      const id = isle === "frost" ? "i_berry" : isle === "loose" && r < 0.25 ? "i_honey" : FALLS[t.k];
      fall(id, q => found(id, q.x, A.high(q.x, q.z) + 4, q.z));
    } else if (r < 0.68) {
      const n = 1 + Math.floor(Math.random() * 3);
      fall("shell", q => H.earn(n, { x: q.x, y: A.high(q.x, q.z), z: q.z, size: 4 }));
    } else if (r < 0.84) {
      const i = H.g.isle,
        L = Object.keys(BUGDATA.bugs).filter(k => BUGDATA.bugs[k].where.includes(isle)),
        k = L[Math.floor(Math.random() * L.length)],
        G = BUGDATA.wild[isle];
      if (!k || !G || !i) return;
      setTimeout(() => {
        if (adrift() || BUGS.on) return;
        BUGS.face1(
          {
            k,
            lv: Math.round(G[0] + Math.random() * (G[1] - G[0])),
            say: "Something was asleep up there. " + BUGDATA.bugs[k].name + "! It isn't now",
          },
          () => {},
        );
      }, 900);
    } else if (r < 0.92)
      H.toast(
        ["Who?", "Somebody up there says: “Do you MIND?”", "A small voice, high up: “Five more minutes.”"][
          Math.floor(Math.random() * 3)
        ],
        "There's somebody up there",
      );
    else {
      const id = FALLS[t.k];
      for (let i = 0; i < 3; i++)
        setTimeout(() => fall(id, q => found(id, q.x, A.high(q.x, q.z) + 4 + i, q.z)), i * 160);
    }
  };

  // ---- hats. Where one sits follows from the head it is for: as high as it is still two thirds as wide as it ever gets
  const FIT = new Map(),
    // (some would rather have it elsewhere: up, back, how large)
    ODD = RESIDENTS.each("hat"),
    fit = name => {
      let f = FIT.get(name);
      if (f !== undefined) return f;
      const R = A.monPose(name, { ph: 0, amp: 0, run: 0, t: 36, id: 0, still: 1, yaw: 0, air: 0 }),
        // (in a shape of somebody's own each part has its number before its name)
        i = R.L.findIndex(P => /^(p\d+)?head$/.test(P[0]));
      if (i < 0) return (FIT.set(name, null), null);
      const skull = R.L[i].M.p,
        hair = R.L.find(P => /^p\d+hair$/.test(P[0]));
      let p = skull;
      if (hair) {
        // (a hat goes over the hair, as far down as the middle of the head)
        let a = 1e9,
          z = -1e9;
        for (let k = 1; k < skull.length; k += 3) {
          a = Math.min(a, skull[k]);
          z = Math.max(z, skull[k]);
        }
        p = Array.from(skull);
        for (let k = 0; k < hair.M.p.length; k += 3)
          if (hair.M.p[k + 1] > (a + z) / 2) p.push(hair.M.p[k], hair.M.p[k + 1], hair.M.p[k + 2]);
      }
      const n = p.length / 3;
      let lo = 1e9,
        hi = -1e9;
      for (let k = 0; k < n; k++) {
        lo = Math.min(lo, p[k * 3 + 1]);
        hi = Math.max(hi, p[k * 3 + 1]);
      }
      const B = 24,
        bins = Array.from({ length: B }, () => [1e9, -1e9, 1e9, -1e9]);
      for (let k = 0; k < n; k++) {
        const q = bins[Math.min(B - 1, Math.floor(((p[k * 3 + 1] - lo) / (hi - lo || 1)) * B))];
        q[0] = Math.min(q[0], p[k * 3]);
        q[1] = Math.max(q[1], p[k * 3]);
        q[2] = Math.min(q[2], p[k * 3 + 2]);
        q[3] = Math.max(q[3], p[k * 3 + 2]);
      }
      const wide = bins.map(q => (q[1] > q[0] ? (q[1] - q[0]) / 2 : 0)),
        most = Math.max(...wide.slice(B / 3));
      let j = B - 1;
      while (j > B / 3 && wide[j] < most * 0.6) j--;
      const q = bins[j],
        w = Math.max(most * 0.45, Math.min(wide[j], ((q[3] - q[2]) / 2) * 1.25)),
        o = ODD[name] || [0, 0, 1];
      f = {
        i,
        y: lo + ((j + 0.2) / B) * (hi - lo) + o[0],
        x: (q[0] + q[1]) / 2,
        z: (q[2] + q[3]) / 2 - w * 0.06 + o[1],
        k: (w / 4) * 1.06 * o[2],
      };
      FIT.set(name, f);
      return f;
    };
  const mm = b3.mm;
  const hatted = (s, b, hat) => {
    const m = s.mons.find(m => m.who === b.id),
      f = m && HD_MONS[hat] && fit(b.name);
    if (!f || !m.pose || !m.pose.L[f.i]) return;
    const P = m.pose.L[f.i],
      R = P.m,
      o = P.o,
      // (by columns, as the card has it)
      J = [R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, o[0], o[1], o[2], 1],
      M = mm(mm(m.M, J), [f.k, 0, 0, 0, 0, f.k, 0, 0, 0, 0, f.k, 0, f.x, f.y, f.z, 1]);
    s.mons.push(Object.assign(H.thing("hat" + b.id, hat, M), { whole: 1 }));
  };
  const hatOf = n => {
    const w = mine().wear[n];
    return w && mine().hats.includes(w) ? w : "";
  };
  // a hat is mine from now on. Whether it is a new one
  const hat = id => {
    const L = mine().hats;
    return !L.includes(id) && !!L.push(id);
  };
  const wear = (n, id) => {
    const S = mine();
    // (there is one of each: whoever had it on hasn't now)
    for (const k in S.wear) if (S.wear[k] === id) delete S.wear[k];
    if (id) S.wear[n] = id;
    else delete S.wear[n];
    H.keep();
  };

  // ---- the ice, and the pads
  const skate = (dt, moved) => {
    const m = A.st.me,
      i = H.g.isle,
      M = B3_MORE;
    if (!i || adrift()) {
      was = null;
      glide = [0, 0];
      return;
    }
    if (i.id === "frost") {
      const [u, v, r] = M.POND,
        on = Math.hypot(m.x - i.x - u, m.z - i.z - v) < r - 0.5;
      if (on && was && !m.up) {
        const vx = (m.x - was[0]) / Math.max(dt, 0.001),
          vz = (m.z - was[1]) / Math.max(dt, 0.001),
          e = Math.min(1, dt * (moved ? 1.5 : 0.45));
        glide[0] += ((moved ? vx * 1.9 : 0) - glide[0]) * e;
        glide[1] += ((moved ? vz * 1.9 : 0) - glide[1]) * e;
        const l = Math.hypot(...glide);
        if (l > 46) glide = glide.map(q => (q / l) * 46);
        const x = m.x + (glide[0] - (moved ? vx : 0) * 0.5) * dt,
          z = m.z + (glide[1] - (moved ? vz : 0) * 0.5) * dt;
        if (!A.blocked(m, x, z) && Math.hypot(x - i.x - u, z - i.z - v) < r + 1) {
          m.x = x;
          m.z = z;
          m.y = A.high(x, z, m.y);
        } else glide = glide.map(q => -q * 0.5);
        if (l > 9 && Math.random() < dt * 30)
          leaves.push({ x: m.x, y: m.y + 0.4, z: m.z, t: 0.6, a: Math.random() * TAU, c: [0.95, 0.98, 1], s: 0 });
        if (l > 12 && SAVE.first("skate")) {
          H.log("Skated on Cold Comfort, mostly on purpose.");
        }
      } else glide = [0, 0];
    } else if (i.id === "marsh") {
      const on = M.PADS.some(([u, v, r]) => Math.hypot(m.x - i.x - u, m.z - i.z - v) < r + 0.4);
      // (a leaf that size gives, and then it gives back)
      if (on && m.up > 0 && hop === 0 && m.uv > 5) {
        m.uv *= 1.62;
        SOUND.tone && SOUND.tap();
        leaves.push(
          ...Array.from({ length: 10 }, (_, k) => ({
            x: m.x + Math.cos(k * 0.63) * 3,
            y: H.isles.SEA + 0.6,
            z: m.z + Math.sin(k * 0.63) * 3,
            t: 0.3,
            a: k,
            c: [0.75, 0.9, 1],
            s: 7,
          })),
        );
      }
    }
    hop = m.up > 0 ? 1 : 0;
    was = [m.x, m.z];
  };
  const spring = () => {
    const i = H.g.isle;
    if (!i || i.id !== "frost" || adrift()) return null;
    const [u, v] = B3_MORE.SPRING,
      m = A.st.me;
    return Math.hypot(m.x - i.x - u, m.z - i.z - v) < 11 && m.act !== "sit" ? [i.x + u, i.z + v] : null;
  };

  // ---- a moment
  const tick = (dt, moved) => {
    T += dt;
    wash();
    const S = mine();
    if (H.g.isle && !adrift() && !S.been[H.g.isle.id]) {
      S.been[H.g.isle.id] = 1;
      H.keep();
    }
    A.st.haste = has("feet") && !AWAY.on ? 1.3 : 1;
    if (S.buff && S.buff.until <= CLOCK.now()) {
      H.toast("The " + S.buff.name.toLowerCase() + " has worn off.", BUFFS[S.buff.k][0]);
      S.buff = null;
      H.keep();
    }
    if (!adrift()) pick();
    skate(dt, moved);
    for (const q of leaves) {
      q.t += dt * 0.5;
      q.y -= dt * (q.s === 5 || q.s === 8 ? 5.5 : 1);
      q.x += Math.sin(q.a + T * 3) * dt * 2.5;
    }
    leaves = leaves.filter(q => q.t < 1);
    for (const q of falls) {
      q.t += dt;
      q.v -= 60 * dt;
      q.y += q.v * dt;
      if (q.y < 0) {
        if (q.v < -9) {
          q.y = 0;
          q.v *= -0.4;
        } else if (!q.done) {
          q.done = 1;
          q.f(q);
        }
      }
    }
    falls = falls.filter(q => !q.done);
  };
  const scene = (s, out) => {
    const m = A.st.me,
      V = A.b3,
      eye = s.cam.eye,
      night = H.dark(),
      near = (x, z, r) => Math.hypot(x - eye[0], z - eye[2]) < r;
    if (!SWIM.under && !INDOORS.inside) {
      const S = mine();
      for (const q of lying)
        if (!S.got.includes(q.key) && near(q.x, q.z, 190)) {
          s.mons.push(
            H.thing(
              "lie" + q.key,
              q.id,
              V.trs(
                [q.x, q.y + 0.15 + Math.max(0, Math.sin(T * 2 + q.x)) * 0.35, q.z],
                T * 0.5 + q.x,
                [0.62, 0.62, 0.62],
              ),
            ),
          );
          const w = (T * 0.45 + q.x * 0.1) % 2.2;
          if (w < 0.6)
            out.dot([q.x + 1, q.y + 3, q.z], 0.9 * Math.sin((w / 0.6) * Math.PI), [1, 1, 0.85], 0.9, {
              s: 2,
              add: 0.6,
            });
        }
      for (const q of falls)
        s.mons.push(
          H.thing("fall" + q.x + q.t, q.id, V.trs([q.x, A.high(q.x, q.z) + q.y, q.z], q.t * 4, [0.62, 0.62, 0.62])),
        );
      for (const i of H.isles.L) {
        if (i.id !== "frost" && i.id !== "marsh") continue;
        if (!near(i.x, i.z, i.r + 170)) continue;
        if (i.id === "frost") {
          // it snows, a little, always
          const cx = eye[0] + (m.x - eye[0]) * 0.6,
            cz = eye[2] + (m.z - eye[2]) * 0.6;
          for (let k = 0; k < 90; k++) {
            // (each falls where it falls, whoever walks by)
            const t = T * (0.07 + (k % 5) * 0.012) + k * 0.618,
              u = t % 1,
              n = Math.floor(t),
              x = WEATHER.field(WEATHER.hash(k * 3.1 + n * 7.7), cx, 52),
              z = WEATHER.field(WEATHER.hash(k * 5.3 + n * 3.3), cz, 52);
            if (H.isles.out(i, x, z) < 1.25)
              out.dot([x + Math.sin(T * 0.6 + k) * 3, 34 * (1 - u) - 1, z], 0.34 + (k % 3) * 0.14, [1, 1, 1], 0.9 * WEATHER.rim(x, z, cx, cz, 52), { s: k % 4 ? 0 : 8, r: T + k }); // prettier-ignore
          }
          const [u, v] = B3_MORE.SPRING,
            x = i.x + u,
            z = i.z + v,
            y = H.isles.h(x, z);
          for (let k = 0; k < 12; k++) {
            const q = (T * 0.13 + k / 12) % 1;
            out.dot(
              [x + Math.cos(k * 2.4) * 4 + q * 3, y + 1 + q * 13, z + Math.sin(k * 2.4) * 4],
              1.6 + q * 3.4,
              [1, 1, 1],
              0.34 * Math.sin(q * Math.PI),
              { s: 0 },
            );
          }
          const [a, b] = B3_MORE.IGLOO;
          if (night)
            out.lamp(
              [i.x + a, H.isles.h(i.x + a, i.z + b) + 3, i.z + b + 13],
              26,
              [1.4, 0.8, 0.35],
              1.1 + 0.1 * Math.sin(T * 9),
            );
        } else {
          for (let k = 0; k < 34; k++) {
            const [u, v, r] = B3_MORE.POOLS[k % 5],
              a = k * 1.9 + Math.sin(T * 0.21 + k) * 1.2,
              d = r * (0.3 + 0.6 * (0.5 + 0.5 * Math.sin(T * 0.17 + k * 2.2))),
              p = [
                i.x + u + Math.cos(a) * d,
                1.5 + 2.4 * (0.5 + 0.5 * Math.sin(T * 0.7 + k * 1.3)),
                i.z + v + Math.sin(a) * d,
              ];
            if (night) {
              const g = Math.max(0, Math.sin(T * 1.4 + k * 2.1));
              out.dot(p, 0.5 + g * 0.5, [0.75, 1, 0.45], g, { s: 0, add: 1 });
            } else if (k < 9)
              out.dot(
                [p[0], p[1] + 1, p[2]],
                0.75,
                [
                  [0.4, 0.75, 1],
                  [1, 0.6, 0.8],
                  [1, 0.9, 0.5],
                ][k % 3],
                1,
                { s: 2, r: T * 9 + k },
              );
          }
          const [a, b] = B3_MORE.HUT;
          if (night) out.lamp([i.x + a + 6.6, 14, i.z + b + 10], 36, [1.5, 1, 0.45], 1.1);
        }
      }
    }
    for (const q of leaves)
      out.dot([q.x, q.y, q.z], q.s === 7 ? 0.8 : 0.7, q.c, Math.min(1, (1 - q.t) * 2), { s: q.s, r: q.a + T * 2 });
    if (!AWAY.on && !BUGS.on)
      for (const b of [m, ...A.st.herd]) if (hatOf(b.name) && !b.guest) hatted(s, b, hatOf(b.name));
  };
  // what can be done here, if nothing better: [act, fish, deck]
  const offer = o => {
    const m = A.st.me;
    if (H.g.line || adrift()) return;
    const w = spring();
    if (w && !o.act) {
      o.act = [
        "Get in the warm spring",
        () => {
          [m.x, m.z] = w;
          m.y = A.high(...w);
          m.want = m.yaw = Math.PI / 2;
          A.strike(m, "sit");
          SOUND.plop();
          H.toast(
            H.fresh([
              "Aaaaaah.",
              "You can't feel your toes, and then you can, and it's marvellous.",
              "Snow lands on your head and gives up.",
            ]),
          );
        },
      ];
    }
    const t = !o.act && treeBy();
    if (t) o.act = ["Shake the tree", () => shake(t)];
    const f =
      hatOf(m.name) &&
      A.st.herd.find(
        b =>
          !b.guest &&
          !b.held &&
          Object.hasOwn(H.words.names, b.name) &&
          Math.hypot(b.x - m.x, b.z - m.z) < 12 &&
          b.act !== "sleep",
      );
    if (f && !o.deck)
      o.deck = [
        "Lend " + H.name(f.name) + " your hat",
        () => {
          wear(f.name, hatOf(m.name));
          A.strike(f, "cheer");
          SOUND.pop && SOUND.pop();
          H.say(
            f,
            H.fresh([
              "How do I look? Don't answer that.",
              "I'm never taking this off.",
              "It's still warm. That's nice. Is that nice?",
              "Finally. Somebody dresses me properly.",
              "I feel taller.",
            ]),
          );
        },
      ];
  };
  const eat = (k, mins, name) => {
    mine().buff = { k, until: CLOCK.now() + mins * 6e4, name };
    H.toast(BUFFS[k][1] + ", for " + mins + " minutes.", BUFFS[k][0]);
    H.keep();
  };
  // the page with hats on
  const hats = p => {
    const S = mine(),
      el = H.el,
      L = H.words.hats.filter(h => S.hats.includes(h.id));
    p.append(H.found(L.length, H.words.hats.length, "yours"));
    if (!L.length)
      p.append(
        el("p", "dim", "None yet. Madam Tuppence has some, at her stall on Hearth Isle, and cups come with one."),
      );
    else p.append(el("p", "dim", "Touch one to put it on. Go up to somebody with it on to lend it to them."));
    p.append(
      el(
        "div",
        "grid",
        ...H.words.hats.map(h => {
          const own = S.hats.includes(h.id);
          if (!own)
            return el(
              "div",
              "it no",
              H.face(h.id),
              el("b", "", "Not yet"),
              el("span", "", (h.buy || h.green) + " shells"),
            );
          // (a hat on somebody who has moved away is back in the bag. If they came with a pack, they have it on again when they are back)
          const who = Object.keys(S.wear).find(k => S.wear[k] === h.id && Object.hasOwn(H.words.names, k)),
            b = el(
              "button",
              "it",
              H.face(h.id),
              el("b", "", h.name),
              h.say,
              el("span", "", who === H.S.me ? "You have it on" : who ? "On " + H.name(who) : ""),
            );
          b.onclick = () => {
            wear(H.S.me, who === H.S.me ? "" : h.id);
            SOUND.ui("on");
            H.show("hats");
          };
          return b;
        }),
      ),
    );
  };
  return {
    FOODS,
    BUFFS,
    start: q => {
      H = q;
      A = q.api;
      tide = -1;
    },
    tick,
    scene,
    offer,
    mine,
    add,
    buff,
    has,
    eat,
    dice,
    today,
    hat,
    hats,
    hatOf,
    hatted,
    wear,
    fit,
    shake,
    treeBy,
    get lying() {
      return lying;
    },
    // (for lucky, in bugs.js)
    luck: () => (has("bugs") ? 3 : 1),
    more: () => (has("bugs") ? 0.5 : 1),
  };
})();
