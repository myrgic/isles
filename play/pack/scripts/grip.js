// What hands are for: they go down for a shell, take hold of what is lifted, work a spade, clap against somebody else's; and people look at one another, talk with their hands, and stagger if one runs into them. How a body does it is src/b3dbody.js; here is what it does it with, and when. isles.js calls start, tick, scene, offer. Author: wingnut.
"use strict";
const GRIP = (() => {
  const { add, sub, mul, mix, norm, len } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => t * t * (3 - 2 * t),
    // up to one, there for a while, and down again
    hump = (t, a, b, c) => ease(clamp(t / a)) * (1 - ease(clamp((t - b) / (c - b))));
  let H = null,
    A = null,
    T = 0,
    job = null, // what I am in the middle of: {how, t, ...}
    spade = null,
    bits = [],
    shoved = [], // who has just been run into
    held = []; // what somebody holds on to for a moment: {b, side, at (a place, or a function of the time), k, t, till}
  const touch = b => b.touch || (b.touch = {}),
    head = b => [
      b.deck ? b.deck[12] : b.x,
      (b.deck ? b.deck[13] : b.y + (b.up || 0)) + b.size * 0.8,
      b.deck ? b.deck[14] : b.z,
    ],
    d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    // a place before somebody: so far on, so far to the left, so high
    before = (b, fwd, side, up) => [
      b.x + Math.sin(b.yaw) * fwd + Math.cos(b.yaw) * side,
      b.y + up,
      b.z + Math.cos(b.yaw) * fwd - Math.sin(b.yaw) * side,
    ];
  // everybody there is to be seen, and whoever is over
  const folk = () => [A.st.me, ...A.st.herd, ...LOCALS.bodies.values(), ...H.crowd()].filter(b => b && b.K && b.K.acts);
  const onFoot = m => !m.deck && !m.up && !m.air && !m.rider && !H.adrift();
  // ---- what is asked for
  // a hand of somebody's goes to a place for so long. side: 1 the left, -1 the right, 0 whichever is nearer
  const hold = (b, side, at, secs, k = 1, still = false) => {
    // (with a headset on my hands are where mine are, whatever anybody here has for them to do; but for an instrument)
    if (HEADSET.on && b === A.st.me && !at.mine && !JAM.on) return side || 1;
    const p = at.own ? null : typeof at === "function" ? at(0) : at,
      s = side || (Math.sin(b.yaw) * (p[2] - b.z) - Math.cos(b.yaw) * (p[0] - b.x) < 0 ? 1 : -1);
    held = held.filter(q => q.b !== b || q.side !== s);
    held.push({ b, side: s, at, k, t: 0, till: secs, still }); // (still: said anew with every picture, so neither come up nor let go of here)
    return s;
  };
  // something small is picked up in passing: down to it, and into a pocket
  const scoop = (p, name, size) => {
    const m = A.st.me;
    if (!onFoot(m) || (m.act && !m.stop) || CARRY.on) return;
    const side = hold(m, 0, () => p, 0.3);
    held = held.filter(q => q.b !== m || q.side !== side);
    held.push({ b: m, side, scoop: p, name, size, k: 1, t: 0, till: 0.72, at: () => p });
  };
  // ---- what is steered and rowed. Each hand where the thing is that it holds, said in the measure of who holds it (own: they are on the same boat)
  const flip = M => {
    // (a turn, a size and a place, undone)
    const k = 1 / (M[0] * M[0] + M[1] * M[1] + M[2] * M[2]);
    return p => {
      const d = [p[0] - M[12], p[1] - M[13], p[2] - M[14]];
      return [0, 1, 2].map(i => (M[i * 4] * d[0] + M[i * 4 + 1] * d[1] + M[i * 4 + 2] * d[2]) * k);
    };
  };
  const to = (b, s, p, k = 1) => b.deck && hold(b, s, { own: flip(b.deck)(p) }, 0.25, k, true);
  // the oars, as far round as they are, and how much they swing (vessel, isles.js); he sits with his back to where he goes
  const oars = (b, hull, ph, amp) => {
    const P = A.monPose("rowboat", { ph, amp, run: 0, t: 0, id: 0, yaw: 0, fine: 1 });
    for (const q of [1, -1]) {
      const w = P.L[q > 0 ? 2 : 3],
        v = [q * 1.25, 7.45, -0.6],
        r = i => w.m[i * 3] * v[0] + w.m[i * 3 + 1] * v[1] + w.m[i * 3 + 2] * v[2] + w.o[i];
      to(b, -q, b3.at(hull, [r(0), r(1), r(2)]));
    }
  };
  // the wheel of a ship, c its middle: he goes along with it as it turns, and hand over hand when it has gone too far
  const wheel = (b, hull, c, turn) => {
    for (const s of [1, -1]) {
      const a = turn * 1.5 + (s > 0 ? 0 : Math.PI),
        over = ((a + Math.PI / 5 + 20 * Math.PI) % ((Math.PI * 2) / 5)) - Math.PI / 5,
        w = (s > 0 ? 0.35 : Math.PI - 0.35) + (s > 0 ? over : over) * 0.9;
      to(b, s, b3.at(hull, [c[0] + Math.cos(w) * 3, c[1] + Math.sin(w) * 3, c[2] - 0.4]));
    }
  };
  // a push, from a place: he sways away from it
  const knock = (b, from, v) => {
    const d = norm([b.x - from.x, 0, b.z - from.z]);
    touch(b).kick = [d[0] * v, d[2] * v];
  };
  // what a button does to a thing, the hand does too: out to whatever stands nearest before him
  const press = word => {
    const m = A.st.me;
    if (job || !onFoot(m) || (m.act && !m.stop)) return;
    if (!/^(Put a record|Pick a song|Look for honey|Throw in|Shake it|Go in|Knock|Open|Light|Read|Look at the board)/.test(word)) return; // prettier-ignore
    const p = A.st.props.filter(p => d2(p, m) < p.r + m.r + 9).sort((a, b) => d2(a, m) - a.r - d2(b, m) + b.r)[0],
      a = p && !/^(Go in|Knock)/.test(word) ? Math.atan2(p.x - m.x, p.z - m.z) : m.yaw,
      up = p ? Math.min(m.size * 0.72, Math.max(m.size * 0.3, p.h * 0.75)) : m.size * 0.5,
      far = m.size * 0.42;
    m.look = a;
    hold(m, -1, [m.x + Math.sin(a) * far, m.y + up, m.z + Math.cos(a) * far], 0.7);
  };
  // down on his knees at something, both hands in it, and then what comes of that
  const rummage = (at, then) => {
    const m = A.st.me;
    if (!onFoot(m)) return then();
    m.look = Math.atan2(at[0] - m.x, at[2] - m.z);
    A.strike(m, "lift");
    for (const s of [1, -1])
      hold(m, s, t => [at[0] + Math.cos(m.look ?? m.yaw) * s * 1.6, at[1] + 0.5 * Math.sin(t * 13 + s), at[2] - Math.sin(m.look ?? m.yaw) * s * 1.6], 0.95); // prettier-ignore
    setTimeout(then, 800);
  };
  // a hole is dug, and then what there is to be done with it
  const dig = (at, then) => {
    const m = A.st.me;
    if (job || !onFoot(m)) return then();
    m.look = Math.atan2(at[0] - m.x, at[2] - m.z);
    A.strike(m, "dig");
    job = { how: "dig", t: 0, at, then, n: 0 };
  };
  // whose hand I could clap mine against: there, upright, with an arm to do it with
  const other = () => {
    const m = A.st.me;
    if (!onFoot(m) || !b3Limbs(m.name).arms[-1]) return null;
    return [...A.st.herd, ...LOCALS.bodies.values()]
      .filter(
        b =>
          b.K &&
          b.K.acts &&
          !b.held &&
          !b.inn &&
          !b.deck &&
          (!b.act || b.act === "talk" || b.act === "wave") &&
          b.amp < 0.3 &&
          d2(b, m) < 16 &&
          b3Limbs(b.name).arms[-1],
      )
      .sort((a, b) => d2(a, m) - d2(b, m))[0];
  };
  const five = b => {
    const m = A.st.me;
    if (job) return;
    // (as far apart as both their arms and a little less)
    const reach = q => {
        const a = b3Limbs(q.name).arms[-1],
          l = a.E ? len(sub(a.E, a.S)) + len(sub(a.H, a.E)) : len(sub(a.H, a.S));
        // (an elbow stays bent: nobody holds an arm out straight, src/b3dbody.js)
        return l * q.k * (a.E ? 0.71 : 0.96);
      },
      gap = Math.max((reach(m) + reach(b)) * 0.88, (m.size + b.size) * 0.255),
      a = Math.atan2(m.x - b.x, m.z - b.z);
    // (as high as the smaller of them can well stretch, or up at the other's shoulder; and nearer to whoever has the less arm left for it)
    const low = q => b3Limbs(q.name).arms[-1].S[1] * q.k,
      high = Math.min(
        low(m) + reach(m) * 0.75,
        low(b) + reach(b) * 0.75,
        Math.max(low(m), low(b)) + 2,
        ...[m, b].filter(q => !b3Limbs(q.name).arms[-1].E).map(q => low(q) - reach(q) * 0.15),
      ),
      on = q => Math.sqrt(Math.max(0.2, 1 - ((high - low(q)) / reach(q)) ** 2)) * reach(q);
    job = {
      how: "five",
      t: 0,
      b,
      a,
      share: on(m) / (on(m) + on(b)),
      high,
      from: [m.x, m.z],
      to: [b.x + Math.sin(a) * gap, b.z + Math.cos(a) * gap],
    };
    b.path = b.then = null;
    b.rest = Math.max(b.rest || 0, 2);
    if (b.act) b.stop = true;
    if (m.act) m.stop = true;
  };
  const done = () => {
    const m = A.st.me;
    if (job.how === "dig") {
      m.stop = !!m.act;
      m.ways = undefined;
    }
    if (job.b && job.b.act === "fivel") job.b.stop = true;
    if (m.act === "five") m.stop = true;
    job = null;
  };
  const five1 = (dt, moved) => {
    const m = A.st.me,
      { b } = job,
      t = job.t;
    if ((moved && t > 0.15) || !A.st.herd.concat([...LOCALS.bodies.values()]).includes(b)) return done();
    m.look = job.a + Math.PI;
    b.look = job.a;
    if (t < 0.42) {
      const e = ease(clamp(t / 0.4)),
        x = job.from[0] + (job.to[0] - job.from[0]) * e,
        z = job.from[1] + (job.to[1] - job.from[1]) * e;
      if (!A.blocked(m, x, z)) {
        A.tread(m, Math.hypot(x - m.x, z - m.z), dt);
        [m.x, m.z] = [x, z];
        m.y = A.high(x, z, m.y);
      }
    }
    if (t > 0.12 && !job.up) {
      job.up = true;
      for (const q of [m, b]) {
        q.act = "";
        A.strike(q, q === m ? "five" : "fivel");
      }
    }
    // the hands meet in the middle, and not before
    const y = (m.y + b.y) / 2 + job.high,
      // (off to the side, clear of both their heads: my right hand, and the hand that is opposite it)
      side = (m.size + b.size) * 0.15,
      mid = [
        m.x + (b.x - m.x) * job.share + Math.cos(job.a) * side,
        y,
        m.z + (b.z - m.z) * job.share - Math.sin(job.a) * side,
      ],
      go = t < 0.62 ? 0 : t < 0.76 ? ((t - 0.62) / 0.14) ** 2 : 1; // (wound back, and at it)
    for (const q of [m, b]) {
      const s = q === m ? -1 : 1,
        back = before(q, -1.5, s * q.size * 0.3, q.size * 0.9),
        up = ease(clamp((t - 0.2) / 0.3)) * (1 - ease(clamp((t - 0.98) / 0.3)));
      touch(q).hands = {
        [s]: { at: mix(back, add(mid, [Math.sin(q.yaw) * 0.9, 0, Math.cos(q.yaw) * 0.9]), clamp(go)), k: up },
      };
      touch(q).look = { at: t > 0.4 && t < 0.9 ? mid : head(q === m ? b : m), k: 1 };
    }
    if (t >= 0.84 && !job.hit) {
      job.hit = true;
      SOUND.clap();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        bits.push({ p: mid.slice(), v: [Math.sin(a) * 13 * Math.cos(job.a), Math.cos(a) * 13, -Math.sin(a) * 13 * Math.sin(job.a)], t: 0, c: [1, 0.93, 0.55], g: 0, r: 0.42 }); // prettier-ignore
      }
      knock(m, b, 9);
      knock(b, m, 9);
      H.fived(b);
    }
    if (t > 1.4) done();
  };
  const dig1 = (dt, moved) => {
    const m = A.st.me;
    if (moved && job.t > 0.3) {
      // (whoever walks off has dug enough: what was there is there)
      const f = job.then;
      done();
      return f();
    }
    m.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, clock: job.t };
    const n = Math.floor(job.t * 0.9 + 0.35);
    if (n > job.n) {
      job.n = n;
      const p = before(m, m.size * 0.42, 0, 0.4);
      for (let i = 0; i < 9; i++)
        bits.push({
          p: p.slice(),
          v: [
            (Math.random() - 0.5) * 7 + Math.cos(m.yaw) * 8,
            10 + Math.random() * 9,
            (Math.random() - 0.5) * 7 - Math.sin(m.yaw) * 8,
          ],
          t: 0,
          c: mul(H.dust(p[0], p[2]), 0.6 + Math.random() * 0.3),
          g: 38,
          r: 0.35 + Math.random() * 0.35,
        });
      SOUND.thud(0.35);
    }
    if (job.t > 2.9) {
      const f = job.then;
      done();
      f();
    }
  };
  // ---- from picture to picture
  let bumped = 0;
  const tick = (dt, moved) => {
    T += dt;
    const m = A.st.me,
      L = folk(),
      says = H.g.says.filter(s => s.t > 0.25 && s.b && s.b.K),
      partner = says.length && says.find(s => s.box);
    for (const b of L) {
      const q = touch(b);
      q.hands = null;
      q.look = null;
      // (whoever an agent thinks for looks where they look: seat.js)
      if (b.held && b.gaze && b.act !== "sleep") q.look = b.gaze;
      if (b.act === "sleep" || b.held) continue;
      // whom he looks at: whoever he talks to or who talks to him, and me when I am near
      if (b !== m) {
        const l = d2(b, m),
          near = l < 30 && !H.adrift() && !(b.act && /^(fish|cast|reel|aim|table|dance|sow)$/.test(b.act));
        if (b.sees) q.look = { at: b.sees, k: 1 };
        else if (near) q.look = { at: head(m), k: clamp((30 - l) / 10) * (b.amp > 0.4 ? 0.5 : 1) };
        // with his hands, while he says something
        const speaks = says.some(s => s.b === b);
        if (speaks && !b.act && b.amp < 0.05 && !b.deck && !b.guest && l < 60) {
          A.strike(b, "talk");
          b.tells = true;
        } else if (b.tells && !speaks) {
          b.tells = false;
          if (b.act === "talk") b.stop = true;
        }
      }
      if (b.act === "sow") {
        // hands in the earth: now the one and now the other
        const k = clamp(b.actK * 1.4);
        q.hands = {};
        for (const s of [1, -1]) {
          const w = T * 5 + (s > 0 ? 0 : Math.PI);
          q.hands[s] = {
            at: before(
              b,
              b.size * (0.29 + 0.05 * Math.cos(w)),
              s * b.size * 0.12,
              0.5 + 1.5 * Math.max(0, Math.sin(w)),
            ),
            k,
            bow: 0.3,
          };
        }
      }
      if (b.act === "dig") {
        const M = blade(b);
        q.hands = {};
        for (const [s, u] of [[1, 5.4], [-1, 9.6]]) q.hands[s] = { at: b3.at(M, [0, u, 0]), k: clamp(b.actK * 1.6) }; // prettier-ignore
        b.spade = M;
      } else b.spade = null;
    }
    // me: whoever speaks to me, else whoever is before me
    // (with a headset on I look where I look: one sees it in a mirror)
    if (HEADSET.on) {
      const h = VIEW.head(),
        k = Math.cos(h.tip) * 60;
      touch(m).look = { at: [h.at[0] - Math.sin(h.yaw) * k, h.at[1] - Math.sin(h.tip) * 60, h.at[2] - Math.cos(h.yaw) * k], k: 1 }; // prettier-ignore
    } else if (partner && partner.b !== m && partner.b.x !== undefined) touch(m).look = { at: head(partner.b), k: 1 };
    else if (!H.adrift() && !m.act) {
      let best = null,
        far = 26;
      for (const b of L)
        if (b !== m && b.act !== "sleep") {
          const l = d2(b, m) + Math.abs(A.turn(Math.atan2(b.x - m.x, b.z - m.z) - m.yaw)) * 7;
          if (l < far) {
            far = l;
            best = b;
          }
        }
      if (best) touch(m).look = { at: head(best), k: clamp((26 - far) / 9) * (m.amp > 0.4 ? 0.6 : 0.9) };
    }
    // into somebody at a run: both feel it
    if ((bumped -= dt) < 0 && onFoot(m) && m.amp > 0.5)
      for (const b of L)
        if (b !== m && !b.deck && !b.up && b.act !== "sleep" && d2(b, m) < ((m.r || 2) + (b.r || 2)) * 0.9 + 0.6) {
          const to = Math.abs(A.turn(Math.atan2(b.x - m.x, b.z - m.z) - m.yaw));
          if (to > 1) continue;
          bumped = 1.1;
          const v = 7 + 9 * (m.fast || 0);
          knock(b, m, v * Math.min(1.4, m.size / b.size));
          knock(m, b, v * 0.7);
          // (and a step aside, where there is room for one)
          const w =
            Math.atan2(b.x - m.x, b.z - m.z) + (A.turn(Math.atan2(b.x - m.x, b.z - m.z) - m.yaw) < 0 ? -0.7 : 0.7);
          if (!b.act || b.act === "talk") shoved.push({ b, dx: Math.sin(w), dz: Math.cos(w), t: 0, v });
          SOUND.thud(0.25);
          break;
        }
    for (const q of shoved) {
      q.t += dt;
      const s = q.v * (1 - q.t / 0.3) * dt,
        x = q.b.x + q.dx * s,
        z = q.b.z + q.dz * s;
      if (s > 0 && !A.blocked(q.b, x, z)) {
        [q.b.x, q.b.z] = [x, z];
        q.b.y = A.high(x, z, q.b.y);
        A.tread(q.b, s, dt);
        q.b.amp = Math.max(q.b.amp, 0.6 * (1 - q.t / 0.3));
      }
    }
    shoved = shoved.filter(q => q.t < 0.3);
    for (const q of held) {
      q.t += dt;
      const h = touch(q.b).hands || (touch(q.b).hands = {});
      if (q.scoop) {
        // down, up again with it, and into the pocket
        const pocket = before(q.b, 0.6, q.side * q.b.size * 0.17, q.b.size * 0.36),
          front = before(q.b, q.b.size * 0.22, q.side * q.b.size * 0.16, q.b.size * 0.56),
          // (whoever runs on does not stay bent over it: no further back than beside him)
          l = Math.hypot(q.scoop[0] - q.b.x, q.scoop[2] - q.b.z),
          p =
            l > q.b.size * 0.5 || q.b.amp > 0.5
              ? before(q.b, q.b.size * (0.2 - q.t * 0.7), q.side * q.b.size * 0.27, q.b.size * 0.27)
              : q.scoop, // (at a run he does not go down for it: a sweep of the arm, and it leaps into his hand)
          t = q.t;
        q.p = t < 0.2 ? p : t < 0.42 ? mix(p, front, ease((t - 0.2) / 0.22)) : mix(front, pocket, ease(clamp((t - 0.42) / 0.2))); // prettier-ignore
        q.leaps = p !== q.scoop;
        h[q.side] = { at: q.p, k: hump(t, 0.14, 0.58, q.till), bow: q.leaps ? 0 : undefined };
      } else {
        // (what is said anew with every picture is let go of when it no longer is)
        const k = q.still ? q.k * (1 - ease(clamp((q.t - 0.06) / (q.till - 0.06)))) : q.k * hump(q.t, Math.min(0.16, q.till * 0.4), q.till * 0.65, q.till), // prettier-ignore
          at = typeof q.at === "function" ? q.at(q.t) : q.at;
        h[q.side] = at.own ? { own: at.own, k, bow: 0, plays: at.plays } : { at, k, bow: at.bow }; // (who sits on it does not bend for it)
      }
    }
    held = held.filter(q => q.t < q.till);
    if (job) {
      job.t += dt;
      if (job.how === "five") five1(dt, moved);
      else dig1(dt, moved);
    }
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= q.g * dt;
      q.p = add(q.p, mul(q.v, dt * (q.g ? 1 : 1 - q.t * 1.6)));
    }
    bits = bits.filter(q => q.t < 0.6);
  };
  // where the spade is, in the hands of whoever digs: into the ground, and up over the side
  const blade = b => {
    const t = b.ways && b.ways.clock !== undefined ? b.ways.clock : T,
      u = (t * 0.9) % 1,
      d = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.55),
      side = u > 0.45 ? Math.sin(((u - 0.45) / 0.55) * Math.PI) : 0,
      k = b.size / 16,
      p = before(b, (6.4 + d * 0.4) * k, side * 3.4 * k, (2.2 - 2.9 * d + side * 1.6) * k);
    return b3.trs(p, b.yaw, k, -0.42 + 0.16 * d - side * 0.4, side * 0.35);
  };
  const tool = () => {
    if (spade) return spade;
    const M = new B3Mesh(),
      W = [0.62, 0.43, 0.27],
      I = [0.56, 0.6, 0.66];
    M.seed = b3.rnd(5);
    M.lathe(0, 0, [[0.24, 2.2], [0.22, 10.6]], 7, W); // prettier-ignore
    M.box(0, 10.5, 0, 1.8, 0.42, 0.42, mul(W, 0.86));
    M.box(0, 0.4, 0, 1.9, 2.2, 0.26, I, 5);
    M.lathe(0, 0, [[0.05, -0.7], [0.95, 0.45]], 4, mul(I, 1.1), { kind: 5, squash: 0.28, flat: true }); // prettier-ignore
    M.box(0, 2.4, 0, 0.62, 0.9, 0.5, mul(I, 0.8), 5);
    return (spade = A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3)));
  };
  const scene = (s, out) => {
    for (const b of folk())
      if (b.spade && b.actK > 0.35) {
        s.world = s.world.slice();
        s.world.push({ m: tool(), M: b.spade });
      }
    for (const q of held)
      if (q.scoop && q.p && q.name && (q.leaps || q.t > 0.17) && q.t < 0.6) {
        const k = q.size * (1 - 0.8 * clamp((q.t - 0.42) / 0.18)),
          u = q.leaps ? clamp(q.t / 0.2) : 1,
          at = mix(q.scoop, q.p, u);
        at[1] += Math.sin(u * Math.PI) * 1.6;
        s.mons.push(H.thing("scoop", q.name, b3.trs(at, q.b.yaw + 1 + (1 - u) * 5, [k, k, k])));
      }
    for (const q of bits) out.dot(q.p, q.r * (1 - q.t * 1.2), q.c, 1, q.g ? { s: 4 } : { s: 2, add: 0.5 });
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    tick,
    scene,
    hold,
    scoop,
    knock,
    oars,
    wheel,
    press,
    rummage,
    dig,
    five,
    before,
    get busy() {
      return !!job;
    },
    offer: o => {
      const b = !job && other();
      if (b) o.act = Object.assign(["High five, " + H.name(b.name) + "!", () => five(b)], { on: b });
    },
  };
})();
