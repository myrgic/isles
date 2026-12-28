// What there is to find in the sea, besides the chests (swim.js): off every island something lies on the ground, with clams about it that have a pearl in them for whoever is quick; and those who live there: a turtle that takes one along, mantas, jellyfish, seahorses, and a whale that goes by. Kept in S.deep: {found: [which], pearls: {clam: the day}, rode}.
"use strict";
const ABYSS = (() => {
  Object.assign(HD_MONS, HD_DEEP);
  for (const n in HD_DEEP) {
    MON_FACE[n] = HD_DEEP[n].face;
    MON_STANCE[n] = HD_DEEP[n].stance;
  }
  const TAU = Math.PI * 2,
    { mix, mul } = b3,
    hx = b3.hex,
    NEAR = 46,
    // off which island, what it is called, what one thinks of it. How each is made is in MAKE
    SITES = {
      hearth: ["wreck", "The other sloop", "Same boat as yours. Same flag. Nobody at home has ever mentioned it."],
      palm: ["bones", "The long bones", "It must have been the size of an island. Perhaps it was one."],
      pine: ["statues", "The quiet ones", "Stone, all of them, and they look a great deal like people you know."],
      ember: ["vents", "The kettles", "The mountain's other end. It's bath temperature, if you like a bath."],
      lantern: ["garden", "The lit garden", "This is where the lights go when nobody's looking. You're looking."],
      loose: ["wheels", "The drowned clock", "It still goes. It's right twice a day, and nobody comes down to check."],
      marsh: ["arches", "The first landing stage", "Somebody lived here before there was a here."],
      frost: [
        "temple",
        "The cold steps",
        "Eleven columns and room for a twelfth. The twelfth is probably a long story.",
      ],
      high: ["pipe", "A very large pipe", "Mossy says it isn't his. Mossy says it very slowly."],
      gold: [
        "racks",
        "The old machines",
        "Still blinking, all of them. One of them says 'hello, sister' and then says nothing.",
      ],
    };
  let H = null,
    A = null,
    T = 0,
    ride = null, // {u: which turtle, t}
    whale = null, // {x, y, z, yaw, turn, v, t, ph, amp}: it goes its own way, whoever looks on
    bits = [];
  const made = new Map(), // an island: {p: where, y, m: its mesh, clams}
    turtles = [],
    rnd = (a, b) => a + Math.random() * (b - a),
    hash = (a, b) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    sea = () => H.isles.SEA;
  const mine = () => {
    const q = H.S.deep && typeof H.S.deep === "object" && !Array.isArray(H.S.deep) ? H.S.deep : (H.S.deep = {});
    if (!Array.isArray(q.found)) q.found = [];
    if (!q.pearls || typeof q.pearls !== "object" || Array.isArray(q.pearls)) q.pearls = {};
    return q;
  };
  // how far out an island's own ground goes; and where the thing lies: beyond that by as much as it takes to be deep, away from the landing stage, and as far from all others as can be
  const shelf = i => i.r * 1.43,
    spot = i => {
      let best = -1e9,
        at = null;
      for (let k = 0; k < 40; k++) {
        const a = i.dock + 1 + (k / 39) * (TAU - 2),
          d = shelf(i) + 104,
          x = i.x + Math.sin(a) * d,
          z = i.z + Math.cos(a) * d,
          w = Math.min(150, H.isles.edge - 70 - Math.hypot(x, z), ...H.isles.L.filter(o => o !== i).map(o => Math.hypot(o.x - x, o.z - z) - shelf(o) - 60)); // prettier-ignore
        if (w > best) ((best = w), (at = [x, z]));
      }
      return at;
    };
  const stone = t => mix(hx(0x5c7c84), hx(0xa8b8a8), t),
    // stone with weed on it: greener above
    old = (k, c = 1) => mul(mix(stone(0.5), hx(0x5c9c74), 0.25 + 0.4 * k), c);
  const MAKE = {
    // (the hull is a model of its own: scene)
    wreck: (M, y) => {
      for (let k = 0; k < 9; k++) {
        const a = k * 0.8,
          d = 26 + (k % 3) * 9;
        M.box(
          Math.cos(a) * d,
          y(Math.cos(a) * d, Math.sin(a) * d) - 0.4,
          Math.sin(a) * d,
          9 + (k % 4) * 3,
          0.8,
          1.6,
          mul(hx(0x7c5c44), 0.7 + (k % 3) * 0.15),
          0,
          0,
          a * 1.7,
        );
      }
      for (const [u, v] of [[20, -8], [-17, 14], [23, 11]]) M.lathe(u, v, [[1.9, y(u, v) - 0.6], [2.4, y(u, v) + 1.6], [1.9, y(u, v) + 3.6], [0.1, y(u, v) + 3.7]], 10, hx(0x8c6444)); // prettier-ignore
    },
    bones: (M, y) => {
      const c = hx(0xe8e0cc);
      for (let k = 0; k < 11; k++) {
        const z = -40 + k * 8,
          r = 15 * Math.sin(Math.PI * (0.18 + 0.68 * (k / 10))),
          g = y(0, z);
        M.ball(0, g + 1.4, z, 2.6, 1.9, 3.2, mul(c, 0.9), { seg: 8, rows: 5, flat: true });
        for (const q of [1, -1]) {
          let was = null;
          for (let j = 0; j <= 7; j++) {
            const a = (j / 7) * 2.35,
              p = [q * Math.sin(a) * r, g + 1 + (1 - Math.cos(a)) * r * 0.86, z + j * 0.35];
            if (was) limb(M, was, p, 1.15 - j * 0.1, 1.05 - j * 0.1, mul(c, 0.75 + j * 0.05));
            was = p;
          }
        }
      }
      const g = y(0, -54);
      M.ball(0, g + 5, -56, 9, 6, 13, mul(c, 0.95), { seg: 12, rows: 8, flat: true, jag: 0.04 });
      for (const q of [1, -1]) {
        M.ball(q * 6.6, g + 7, -61, 2.4, 2.2, 2.6, hx(0x1c2c34), { seg: 9, rows: 5 });
        limb(M, [q * 5, g + 1.4, -48], [q * 2, g + 1, -78], 1.6, 1, mul(c, 0.8));
      }
    },
    statues: (M, y) => {
      for (let k = 0; k < 5; k++) {
        const a = (k / WHO.length) * TAU,
          x = Math.sin(a) * 23,
          z = Math.cos(a) * 23;
        M.lathe(x, z, [[8, y(x, z) - 1.5], [8, y(x, z) + 1.6], [6.6, y(x, z) + 1.8], [6.6, y(x, z) + 3.4], [0.1, y(x, z) + 3.5]], 8, q => old(q, 0.9), { flat: true }); // prettier-ignore
      }
      M.lathe(0, 0, [[12, y(0, 0) - 1], [12, y(0, 0) + 0.9], [0.1, y(0, 0) + 1]], 14, old(0.6), { flat: true }); // prettier-ignore
    },
    vents: (M, y) => {
      for (let k = 0; k < 8; k++) {
        const a = k * 2.4,
          d = 6 + k * 3.6,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          t = 9 + hash(k, 3) * 12;
        M.lathe(x, z, [[4.6, y(x, z) - 1], [3.2, y(x, z) + t * 0.4], [2.2, y(x, z) + t * 0.86], [2.9, y(x, z) + t], [1.7, y(x, z) + t - 0.6]], 9, q => mix(hx(0x3c343c), hx(0x8c5c44), q), { flat: true, jag: 0.12 }); // prettier-ignore
        M.ball(x, y(x, z) + t - 0.8, z, 1.7, 0.7, 1.7, [2.2, 0.8, 0.25], { seg: 8, rows: 4, kind: 1 });
      }
    },
    garden: (M, y) => {
      for (let k = 0; k < 34; k++) {
        const a = k * 2.4,
          d = Math.sqrt(k / 34) * 40,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          t = 3 + hash(k, 5) * 9,
          c = [[0.5, 1.4, 1.5], [1.4, 0.7, 1.5], [1.5, 1.1, 0.5]][k % 3]; // prettier-ignore
        limb(M, [x, y(x, z) - 0.5, z], [x + 1, y(x, z) + t, z + 0.6], 0.4, 0.22, hx(0x3c8c84));
        M.ball(x + 1, y(x, z) + t + 0.8, z + 0.6, 1.5, 1.3, 1.5, c, { seg: 8, rows: 5, kind: 1 });
      }
    },
    wheels: (M, y) => {
      const c = hx(0xb08c54);
      const wheel = (x, z, r, n, lean, up) => {
        const g = y(x, z) + up;
        for (let k = 0; k < n * 2; k++) {
          const at = (q, w, s) => {
              const a = (q / (n * 2)) * TAU;
              return [
                x + Math.cos(a) * w,
                g + Math.sin(a) * w * Math.cos(lean),
                z + Math.sin(a) * w * Math.sin(lean) + s,
              ];
            },
            w = k % 2 ? r : r * 1.17,
            e = mul(c, 0.75 + (k % 4) * 0.08);
          for (const s of [1.3, -1.3])
            M.quad(at(k, r * 0.62, s), at(k + 1, r * 0.62, s), at(k + 1, w, s), at(k, w, s), e);
          M.quad(at(k, w, 1.3), at(k + 1, w, 1.3), at(k + 1, w, -1.3), at(k, w, -1.3), mul(e, 0.7));
          M.quad(
            at(k, r * 0.62, 1.3),
            at(k + 1, r * 0.62, 1.3),
            at(k + 1, r * 0.62, -1.3),
            at(k, r * 0.62, -1.3),
            mul(e, 0.55),
          );
        }
        for (let k = 0; k < 3; k++) {
          const a = k * 1.05;
          limb(M, [x + Math.cos(a) * r * 0.7, g + Math.sin(a) * r * 0.7, z], [x - Math.cos(a) * r * 0.7, g - Math.sin(a) * r * 0.7, z], 0.9, 0.9, mul(c, 0.8)); // prettier-ignore
        }
      };
      wheel(-8, 0, 17, 14, 0.25, 9);
      wheel(17, 9, 10, 9, -0.2, 5);
      wheel(13, -15, 7, 7, 0.5, 3);
      M.lathe(-24, 14, [[7, y(-24, 14) - 1], [7, y(-24, 14) + 1.2], [6.2, y(-24, 14) + 1.4], [0.1, y(-24, 14) + 1.4]], 20, hx(0xd8ccb0)); // prettier-ignore
    },
    arches: (M, y) => {
      for (const [x, z, w, h] of [[0, 0, 15, 22], [-22, 16, 11, 15], [21, 19, 12, 17], [4, 34, 9, 12]]) arch(M, y, x, z, w, h); // prettier-ignore
      for (let k = 0; k < 9; k++)
        M.box(
          -20 + k * 5,
          y(-20 + k * 5, -14) - 0.6,
          -14 + (k % 2),
          4.6,
          1.6,
          5.4,
          old(0.4 + (k % 3) * 0.15),
          0,
          0,
          0.05 * (k % 3),
        );
    },
    temple: (M, y) => {
      const c = hx(0xc8dce8);
      for (let k = 0; k < 3; k++) M.lathe(0, 0, [[34 - k * 4, y(0, 0) - 2 + k * 1.5], [34 - k * 4, y(0, 0) + k * 1.5], [0.1, y(0, 0) + k * 1.5 + 0.05]], 24, mul(c, 0.72 + k * 0.08), { flat: true }); // prettier-ignore
      for (let k = 0; k < 11; k++) {
        const a = (k / 12) * TAU,
          x = Math.sin(a) * 23,
          z = Math.cos(a) * 23,
          b = y(0, 0) + 3,
          t = k % 4 === 1 ? 9 : 19;
        M.lathe(x, z, [[2.9, b], [2.9, b + 1.2], [2, b + 1.6], [1.75, b + t], [2.7, b + t + 0.8], [2.7, b + t + 1.8], [0.1, b + t + 1.8]], 10, q => mul(c, 0.7 + q * 0.32), { flat: true }); // prettier-ignore
        if (k % 4 > 1 || k === 4) {
          const a2 = ((k + 1) / 12) * TAU;
          if (k < 10 && (k + 1) % 4 !== 1)
            limb(M, [x, b + 21.6, z], [Math.sin(a2) * 23, b + 21.6, Math.cos(a2) * 23], 1.6, 1.6, mul(c, 0.9));
        }
      }
      M.ball(0, y(0, 0) + 8, 0, 3.4, 3.4, 3.4, [0.6, 1.3, 1.9], { seg: 12, rows: 8, kind: 1 });
      M.lathe(0, 0, [[3, y(0, 0) + 3], [1.8, y(0, 0) + 5.4], [2.6, y(0, 0) + 6]], 10, mul(c, 0.9)); // prettier-ignore
    },
    pipe: () => {},
    racks: (M, y) => {
      for (let k = 0; k < 10; k++) {
        const row = k < 5 ? 0 : 1,
          x = -22 + (k % 5) * 11,
          z = row ? 13 : -9,
          g = y(x, z),
          t = k === 7 ? 9 : 17;
        M.box(
          x,
          g - 1,
          z,
          7.4,
          t,
          5,
          mix(hx(0x2c3448), hx(0x4c6c74), hash(k, 1) * 0.6),
          0,
          0,
          (hash(k, 2) - 0.5) * 0.24,
        );
      }
      for (let k = 0; k < 7; k++)
        limb(M, [-20 + k * 6, y(0, 2) - 0.2, -5], [-16 + k * 5, y(0, 2) + 0.3, 10], 0.5, 0.5, hx(0x24282c));
    },
  };
  // a beam from a to b, and an arch out of blocks
  const limb = (M, a, b, r0, r1, c) => {
    const d = b3.norm(b3.sub(b, a)),
      u = b3.norm(b3.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = b3.cross(d, u),
      at = (p, r, k) => p.map((q, i) => q + (u[i] * Math.cos(k) + v[i] * Math.sin(k)) * r);
    for (let k = 0; k < 6; k++) {
      const s = (k / 6) * TAU,
        e = ((k + 1) / 6) * TAU,
        n = [0, 1, 2].map(i => u[i] * Math.cos((s + e) / 2) + v[i] * Math.sin((s + e) / 2));
      M.quad(at(a, r0, s), at(a, r0, e), at(b, r1, e), at(b, r1, s), mul(c, 0.82 + 0.25 * Math.max(0, n[1])), 0, 0, n);
    }
  };
  const arch = (M, y, x, z, w, h) => {
    const g = Math.min(y(x - w, z), y(x + w, z)) - 1;
    for (const q of [1, -1]) for (let k = 0; k < 5; k++) M.box(x + q * w, g + (k * (h - w * 0.6)) / 5, z, 4.6 - (k % 2) * 0.4, (h - w * 0.6) / 5 + 0.05, 5.2, old(k / 5, 0.85 + (k % 2) * 0.12)); // prettier-ignore
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * ((k + 0.5) / 9);
      M.box(
        x + Math.cos(a) * w,
        g + h - w * 0.6 + Math.sin(a) * w * 0.7 - 1.6,
        z,
        4.4,
        4,
        5,
        old(0.9, 0.85 + (k % 2) * 0.14),
        0,
        0,
        0,
      );
    }
  };
  const site = i => {
    let q = made.get(i.id);
    if (q) return q;
    const [x, z] = spot(i),
      bed = SWIM.bed,
      clams = [0, 1, 2].map(k => {
        const a = k * 2.1 + 0.7,
          d = 33 + k * 6;
        return { id: i.id + k, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, yaw: a, ph: k * 2.3, snap: 0 };
      });
    for (const c of clams) c.y = bed(c.x, c.z);
    made.set(i.id, (q = { i, kind: SITES[i.id][0], x, z, y: bed(x, z), clams, m: null, a: i.dock }));
    return q;
  };
  const meshOf = q => {
    if (q.m) return q.m;
    const M = new B3Mesh();
    M.seed = b3.rnd(17);
    MAKE[q.kind](M, (u, v) => SWIM.bed(q.x + u, q.z + v) - q.y);
    if (!M.v.length) return null;
    return (q.m = A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)));
  };
  // how far open a clam is: shut for most of the time, then slowly open, and shut at once
  const gape = c => {
      if (c.snap > 0) return 0;
      const u = (T * 0.17 + c.ph) % 1;
      return u < 0.42 ? 0 : u < 0.62 ? b3.smooth(0.42, 0.62, u) : u < 0.93 ? 1 : Math.max(0, 1 - (u - 0.93) / 0.03);
    },
    full = c => mine().pearls[c.id] !== MORE.today();
  const sites = () => H.isles.L.filter(i => SITES[i.id]).map(site);

  // ---- the turtles: one to every other island, round and round it
  const paths = () => {
    if (turtles.length) return turtles;
    H.isles.L.filter(i => SITES[i.id]).forEach((i, k) =>
      turtles.push({ i, a: null, off: 0, way: k % 2 ? 1 : -1, v: 7, x: 0, z: 0, y: 0, yaw: 0, ph: k }),
    );
    return turtles;
  };
  const glide = (u, dt) => {
    const R = shelf(u.i) + 74 + 14 * Math.sin(u.a * 3 + u.ph),
      far = ride && ride.u === u;
    u.v += ((far ? 44 : 7) - u.v) * (1 - Math.exp(-dt * (far ? 0.8 : 1.5)));
    // (where it is comes of the clock, so that it is there on every page; `off` is how far somebody who held on has driven it on)
    u.off += (u.way * (u.v - 7) * dt) / R;
    if (u.to !== undefined) u.off += (u.to - u.off) * (1 - Math.exp(-dt * 4));
    const was = u.a;
    u.a = u.ph * 1.7 + (u.way * 7 * ((Date.now() / 1000) % 1e6)) / (shelf(u.i) + 74) + u.off;
    if (was !== null && Math.abs(u.a - was) < 0.5) u.gone = (u.gone || 0) + Math.abs(u.a - was);
    u.ph2 = (u.ph2 || 0) + dt * (1.2 + u.v * 0.09);
    const at = a => {
      const r = shelf(u.i) + 74 + 14 * Math.sin(a * 3 + u.ph);
      return [u.i.x + Math.cos(a) * r, u.i.z + Math.sin(a) * r];
    };
    [u.x, u.z] = at(u.a);
    const [x, z] = at(u.a + u.way * 0.05),
      g = SWIM.bed(u.x, u.z),
      y = Math.max(g + 7, Math.min(sea() - 9, g + 15 + 6 * Math.sin(u.a * 5)));
    u.y += (y - (u.y || y)) * (u.y ? 1 - Math.exp(-dt * 1.4) : 1);
    if (!u.y) u.y = y;
    u.yaw = Math.atan2(x - u.x, z - u.z);
  };
  const hold = u => {
    ride = { u, t: 0 };
    u.to = undefined;
    u.gone = 0;
    SOUND.chimes();
    if (!mine().rode) {
      mine().rode = 1;
      H.log("Held on to a turtle, and was taken round " + u.i.name + ".");
      H.keep();
    }
    H.toast("All the way round, if you like. Let go when you want.", "Holding on");
  };
  const loose = () => {
    ride = null;
  };
  // for friends who are over: which turtle I hold on to, and how far on it is
  const place = () => (ride ? [turtles.indexOf(ride.u), +ride.u.off.toFixed(3)] : undefined),
    heard = q => {
      if (!Array.isArray(q) || !Number.isInteger(q[0]) || !Number.isFinite(q[1]) || Math.abs(q[1]) > 1e4) return;
      const u = paths()[q[0]];
      if (u && !(ride && ride.u === u)) u.to = q[1];
    };
  // (swim.js asks: is he taken along? Then where he is is said here)
  const carries = (on, dt) => {
    if (!ride) return false;
    const u = ride.u,
      k = 1 - Math.exp(-dt * 7);
    ride.t += dt;
    on.x += (u.x - Math.sin(u.yaw) * 3 - on.x) * k;
    on.z += (u.z - Math.cos(u.yaw) * 3 - on.z) * k;
    on.y += (u.y + 6.4 - on.y) * k;
    on.yaw += A.turn(u.yaw - on.yaw) * k;
    on.v = 9;
    on.vy = 0;
    on.top = on.fall = false;
    on.lay += (0.92 - on.lay) * k;
    on.tip += (1.38 - on.tip) * k;
    if (T - A.touch() > 1.2) A.st.yaw += A.turn(on.yaw + Math.PI + 0.35 - A.st.yaw) * (1 - Math.exp(-dt * 1.6));
    if (u.gone > TAU) {
      loose();
      H.toast("Once round. It gives you a look, and goes on.", "The turtle");
    }
    return true;
  };

  const find = q => {
    const S = mine(),
      [, name, say] = SITES[q.i.id];
    S.found.push(q.i.id);
    SOUND.prize();
    H.toast(say, name);
    H.log("Found " + name[0].toLowerCase() + name.slice(1) + ", in the sea off " + q.i.name + ".");
    H.earn(25, SWIM.on.x, SWIM.on.y + 8, SWIM.on.z);
    for (let k = 0; k < 40; k++) bits.push({ p: [q.x + rnd(-14, 14), q.y + rnd(2, 20), q.z + rnd(-14, 14)], v: [rnd(-2, 2), rnd(2, 8), rnd(-2, 2)], t: 0, l: rnd(1, 2.4) }); // prettier-ignore
    const n = Object.keys(SITES).length;
    if (S.found.length === n) {
      H.wish("Everything that lies below");
      H.log("Found all there is to find in the sea.");
    } else
      setTimeout(() => H.toast(S.found.length + " of " + n + " places in the deep. One off every island.", null), 5200);
    H.keep();
  };
  const near = L => {
    const on = SWIM.on;
    let best = null,
      d = 13;
    for (const c of L) {
      const l = Math.hypot(c.x - on.x, c.z - on.z, (c.y - on.y) * 0.7);
      if (l < d) ((d = l), (best = c));
    }
    return best;
  };
  const offer = () => {
    if (!SWIM.on || !SWIM.under) return null;
    if (ride) return ["Let go", loose];
    const u = near(paths());
    if (u) return ["Hold on to the turtle", () => hold(u)];
    const c = near(
      sites()
        .flatMap(q => (Math.hypot(q.x - SWIM.on.x, q.z - SWIM.on.z) < 90 ? q.clams : []))
        .filter(full),
    );
    if (c)
      return [
        "Take the pearl",
        () => {
          const on = SWIM.on;
          if (gape(c) > 0.55) {
            mine().pearls[c.id] = MORE.today();
            c.snap = 4;
            SOUND.clink();
            H.earn(12, c.x, c.y + 6, c.z);
            H.keep();
            return;
          }
          // (too early, or too late)
          c.snap = 1.2;
          SOUND.thud(0.8);
          H.toast(
            H.fresh([
              "It's shut. It'll open when it thinks you've gone.",
              "Snap. You still have all your fingers. You count them.",
              "Wait till it opens. It can't help itself.",
            ]),
          );
          const a = Math.atan2(on.x - c.x, on.z - c.z);
          on.x += Math.sin(a) * 5;
          on.z += Math.cos(a) * 5;
          on.vy = 7;
        },
      ];
    return null;
  };

  const tick = dt => {
    T += dt;
    for (const q of bits) {
      q.t += dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    bits = bits.filter(q => q.t < q.l);
    if (AWAY.on || !SWIM.on) {
      ride = null;
      return;
    }
    const on = SWIM.on;
    for (const u of paths()) if (Math.hypot(u.i.x - on.x, u.i.z - on.z) < u.i.r + 460) glide(u, dt);
    roam(dt, on);
    for (const q of sites()) {
      const d = Math.hypot(q.x - on.x, q.z - on.z);
      if (d > 160) continue;
      for (const c of q.clams) c.snap = Math.max(0, c.snap - dt);
      if (SWIM.under && d < NEAR && !mine().found.includes(q.i.id)) find(q);
    }
  };

  // the whale keeps to where there is no bottom. It comes out of the haze and goes back into it: never put down or taken away where anybody could see it
  const HAZE = 270,
    clear = (x, z) => SWIM.bed(x, z) < sea() - 100;
  const roam = (dt, on) => {
    if (whale && Math.hypot(whale.x - on.x, whale.z - on.z) > HAZE + 30) whale = null;
    // (there are hours when she'd rather be elsewhere)
    const off = LURK.now === "deep";
    if (!whale) {
      if (off) return;
      const a = Math.random() * Math.PI * 2,
        x = on.x + Math.sin(a) * HAZE,
        z = on.z + Math.cos(a) * HAZE;
      if (!clear(x, z) || !clear(on.x, on.z)) return;
      // (past whoever is there, and not at them)
      const yaw = a + Math.PI + (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.25);
      if (![60, 120, 180].every(d => clear(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d))) return;
      whale = { x, z, y: sea() - 34, yaw, turn: 0, tip: 0, v: 9, t: Math.random() * 20, ph: 0, amp: 0.3 };
    }
    const w = whale;
    w.t += dt;
    if (SWIM.under && !mine().whale && !off && Math.hypot(w.x - on.x, w.z - on.z) < 125) {
      mine().whale = 1;
      H.toast("So that's the big thing in the deep. She goes by as if you were a pebble.", "Only a whale");
      H.log("Met the big thing in the deep that everybody talks about. It's a whale.");
      H.keep && H.keep();
    }
    // how far it is clear that way, up to 220
    const free = q => {
      let d = 30;
      while (d < 220 && clear(w.x + Math.sin(w.yaw + q) * d, w.z + Math.cos(w.yaw + q) * d)) d += 19;
      return d;
    };
    // (she looks about four times a second, and holds to it meanwhile)
    const looks = (w.eyes = (w.eyes || 0) - dt) < 0;
    if (looks) w.eyes = 0.25;
    let to = looks ? 0.02 * Math.sin(w.t * 0.11) : w.to || 0;
    if (looks) w.ahead = free(0);
    if (looks && (w.ahead < 220 || free(0.25) < 150 || free(-0.25) < 150)) {
      let best = -1;
      for (const q of [0.4, -0.4, 0.9, -0.9, 1.5, -1.5, 2.3, -2.3, 3.1]) {
        const f = free(q) - Math.abs(q) * 14 + (q * w.turn > 0 ? 25 : 0);
        if (f > best) ((best = f), (to = Math.sign(q) * (w.ahead < 110 ? 0.34 : 0.16)));
      }
    }
    if (off) {
      const h = A.turn(Math.atan2(w.x - on.x, w.z - on.z) - w.yaw);
      if (w.ahead > 110) to = Math.max(-0.3, Math.min(0.3, h));
      w.v += (19 - w.v) * Math.min(1, dt);
    }
    w.to = to;
    w.turn += (to - w.turn) * (1 - Math.exp(-dt * 0.7));
    w.yaw += w.turn * dt;
    // (a few slow strokes, and then it glides)
    const push = Math.max(0, Math.sin(w.t * 0.32)) ** 0.7;
    w.amp += (0.1 + 0.32 * push - w.amp) * (1 - Math.exp(-dt * 0.9));
    w.ph += dt * (0.45 + 0.55 * push);
    w.v += ((7.5 + 4 * push) * (w.ahead < 110 ? 0.45 : 1) - w.v) * (1 - Math.exp(-dt * 0.8));
    w.x += Math.sin(w.yaw) * w.v * dt;
    w.z += Math.cos(w.yaw) * w.v * dt;
    const y = sea() - 34 + 7 * Math.sin(w.t * 0.09);
    w.tip = -0.9 * ((y - w.y) / Math.max(0.02, dt * w.v));
    w.tip = Math.max(-0.12, Math.min(0.12, w.tip));
    w.y += (y - w.y) * Math.min(1, dt);
  };

  // ---- into the picture
  const GREY = [0xd4dcd8, 0xa8b4b0, 0x7c8c8c, 0x546468],
    greys = new Map(),
    grey = n => {
      if (!greys.has(n))
        greys.set(
          n,
          A.kindOf(n).pal.map(r => r.map((v, j) => (typeof v === "number" ? GREY[j] : v))),
        );
      return greys.get(n);
    };
  const WHO = [
    ["duke", "think"],
    ["rince", "wave"],
    ["bobobson", "flex"],
    ["vroku", "cheer"],
  ];
  for (const [id, [n, act]] of Object.entries(RESIDENTS.each("statue"))) WHO.splice(n, 0, [id, act]);
  const scene = (s, o) => {
    const on = SWIM.on;
    if (!on || AWAY.on) return;
    const V = A.b3,
      thing = (id, n, M, w) => {
        const t = H.thing("dp" + id, n, M, null, null, w);
        s.mons.push(t);
        return t;
      };
    // from above: what isn't found yet sends bubbles up
    if (!SWIM.under) {
      for (const q of sites()) {
        if (mine().found.includes(q.i.id) || Math.hypot(q.x - on.x, q.z - on.z) > 330) continue;
        for (let k = 0; k < 12; k++) {
          const u = (T * 0.5 + k / 12) % 1,
            a = k * 2.4;
          o.dot(
            [q.x + Math.cos(a) * (2 + u * 5), sea() + 0.3, q.z + Math.sin(a) * (2 + u * 5)],
            1.2 + u * 1.6,
            [0.9, 1, 1],
            0.8 * (1 - u),
            { s: 6, lie: 1 },
          );
        }
      }
      return;
    }
    for (const q of bits) o.dot(q.p, 0.8, [1, 0.92, 0.6], 1 - q.t / q.l, { s: 2, add: 0.8 });
    for (const q of sites()) {
      const d = Math.hypot(q.x - on.x, q.z - on.z);
      if (d > 230) continue;
      const m = meshOf(q),
        at = (u, v) => [q.x + u, SWIM.bed(q.x + u, q.z + v), q.z + v];
      if (m) s.world.push({ m, M: V.trs([q.x, q.y, q.z], 0, [1, 1, 1]) });
      if (q.kind === "wreck")
        thing("w" + q.i.id, "sloop", V.trs([q.x, q.y - 3.5, q.z], 0.6, [1.3, 1.3, 1.3], 0.1, 0.42));
      if (q.kind === "pipe") {
        const t = thing("w" + q.i.id, "s_bong", V.trs([q.x, q.y - 6.5, q.z], 0.4, [3.4, 3.4, 3.4], -0.22, 0.3));
        t.whole = 1;
        for (let k = 0; k < 10; k++) {
          const u = (T * 0.2 + k / 10) % 1;
          o.dot(
            [q.x + 8 + Math.sin(k * 3 + T) * 2, q.y + 24 + u * 12, q.z - 4 + Math.cos(k * 2 + T) * 2],
            0.7 + u,
            [0.8, 1, 0.9],
            0.6 * (1 - u),
            { s: 13 },
          );
        }
      }
      if (q.kind === "statues")
        WHO.forEach(([n, act], k) => {
          const a = (k / 5) * TAU,
            p = at(Math.sin(a) * 23, Math.cos(a) * 23),
            K = A.kindOf(n),
            z = 27 / K.hi,
            t = thing("s" + k, n, V.trs([p[0], p[1] + 3.4, p[2]], a + Math.PI, [z, z, z]));
          t.pose = monPose(n, { ph: 0, amp: 0, run: 0, t: 0, id: 0, yaw: 0, still: 1, act, actK: 1 });
          t.pal = grey(n);
          t.palKey = "stone:" + n;
        });
      if (q.kind === "vents")
        for (let k = 0; k < 26; k++) {
          const w = k % 8,
            a = w * 2.4,
            r = 6 + w * 3.6,
            u = (T * 0.45 + hash(k, 9)) % 1,
            p = at(Math.cos(a) * r, Math.sin(a) * r),
            h = 9 + hash(w, 3) * 12;
          o.dot([p[0] + Math.sin(u * 7 + k) * (0.6 + u * 2), p[1] + h + u * (sea() - 3 - p[1] - h), p[2] + Math.cos(u * 6 + k) * (0.6 + u * 2)], 0.6 + u * 1.3, [1, 0.94, 0.86], 0.75 * (1 - u * 0.6), { s: 13 }); // prettier-ignore
        }
      if (q.kind === "racks")
        for (let k = 0; k < 44; k++) {
          const w = k % 10,
            z0 = w < 5 ? -9 : 13,
            p = at(-22 + (w % 5) * 11, z0);
          if (w === 7 && k > 20) continue;
          if (Math.sin(T * (1 + hash(k, 4) * 5) + k) > -0.2)
            o.dot([p[0] - 2.6 + hash(k, 5) * 5.2, p[1] + 1 + hash(k, 6) * 14, p[2] + (hash(k, 7) > 0.5 ? 3 : -3)], 0.42, [[0.3, 0.9, 1], [0.9, 0.5, 1], [0.4, 1, 0.6]][k % 3], 1, { s: 0, add: 0.6 }); // prettier-ignore
        }
      const G = { garden: [0.6, 1.2, 1.4], vents: [1.6, 0.7, 0.3], temple: [0.6, 1.1, 1.7], racks: [0.4, 0.8, 1.5] }[
        q.kind
      ];
      if (G) o.lamp([q.x, q.y + 11, q.z], 46, G, 0.9);
      // what one is after can be told from a way off
      if (!mine().found.includes(q.i.id))
        o.line([q.x, q.y + 4, q.z], [q.x, sea() - 0.5, q.z], 7, [0.75, 0.95, 1], 0.13, 1);
      if (d < 130)
        q.clams.forEach((c, k) => {
          const g = gape(c),
            has = full(c),
            M = V.trs([c.x, c.y - 0.2, c.z], c.yaw, [0.85, 0.85, 0.85]);
          thing("c" + c.id, "clamlow", M);
          // (the lid is the same thing again, turned over about its hinge)
          thing(
            "d" + c.id,
            "clamlow",
            V.mm(M, V.mm(V.trs([0, 2.4, -3], 0, [1, 1, 1], -0.1 - g * 1.05), V.trs([0, 0, 3], 0, [1, -1, 1]))),
          ).whole = 1;
          if (has && g > 0.1) {
            thing("e" + c.id, "pearl", V.trs([c.x, c.y + 1.6, c.z], 0, [0.9, 0.9, 0.9]));
            o.dot([c.x, c.y + 3, c.z], 3.4, [1, 0.95, 1], 0.5 * g, { s: 2, add: 0.8 });
            o.lamp([c.x, c.y + 5, c.z], 13, [1.2, 1.1, 1.3], g);
          }
        });
      if (d < 120)
        for (let k = 0; k < 4; k++) {
          const a = k * 1.6 + q.a,
            p = at(Math.cos(a) * (24 + k * 3), Math.sin(a) * (24 + k * 3));
          thing(
            "h" + q.i.id + k,
            "seahorse",
            V.trs([p[0], p[1] + 5 + Math.sin(T * 0.9 + k) * 1.4, p[2]], a + T * 0.12, [0.36, 0.36, 0.36]),
            [T * 5 + k, 1],
          );
        }
      if (q.kind === "garden" || d < 150)
        for (let k = 0; k < (q.kind === "garden" ? 9 : 3); k++) {
          const a = k * 2.4 + T * 0.02,
            r = 20 + ((k * 13) % 34),
            x = q.x + Math.cos(a) * r,
            z = q.z + Math.sin(a) * r,
            pump = Math.sin(T * 1.7 + k * 2),
            y = Math.min(sea() - 9, SWIM.bed(x, z) + 15 + ((k * 7) % 12) + pump * 1.2);
          thing(
            "j" + q.i.id + k,
            "seajelly",
            V.trs([x, y, z], a, [0.62 - pump * 0.05, 0.62 + pump * 0.07, 0.62 - pump * 0.05]),
            [T * 2 + k, 0.5],
          );
          if (k % 2 === 0) o.dot([x, y + 5, z], 5, k % 4 ? [0.8, 0.6, 1] : [0.55, 0.8, 1], 0.28, { s: 0, add: 1 });
        }
      // two mantas, high over it
      for (let k = 0; k < 2; k++) {
        const w = T * (0.11 + k * 0.02) * (k ? -1 : 1) + k * 3,
          r = 44 + k * 16;
        thing("m" + q.i.id + k, "manta", V.trs([q.x + Math.cos(w) * r, Math.max(q.y + 17, sea() - 12 - k * 4) + Math.sin(T * 0.5 + k) * 2, q.z + Math.sin(w) * r], -w + (k ? Math.PI : 0), [0.95, 0.95, 0.95], 0, k ? -0.2 : 0.2), [T * 2.2 + k, 1]); // prettier-ignore
      }
    }
    for (const u of paths())
      if (Math.hypot(u.x - on.x, u.z - on.z) < 190)
        thing("t" + u.i.id, "seaturtle", V.trs([u.x, u.y, u.z], u.yaw, [0.92, 0.92, 0.92]), [u.ph2 || 0, 1]);
    if (whale) thing("whale", "greatwhale", V.trs([whale.x, whale.y, whale.z], whale.yaw, [1.7, 1.7, 1.7], whale.tip, -whale.turn * 1.6), [whale.ph, whale.amp]); // prettier-ignore
  };
  return {
    SITES,
    // (for a script)
    roam: (dt, on) => roam(dt, on),
    get whale() {
      return whale;
    },
    start: h => {
      H = h;
      A = h.api;
      made.clear();
      whale = null;
      turtles.length = 0;
      ride = null;
    },
    tick,
    scene,
    offer,
    carries,
    place,
    heard,
    mine,
    sites,
    get riding() {
      return !!ride;
    },
    turtles: paths,
  };
})();
