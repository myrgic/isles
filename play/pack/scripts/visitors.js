// Visitors: who comes to an island where enough has been put out, what they do there, and what they leave when they go. Who there is stands in words.js (W.guests).
//   VISITORS.putOn(i)          how many things of mine stand on the island i
//   VISITORS.may(q, i, tod)    would q (of W.guests) come to i at this time of day? VISITORS.come(q, i) brings them
//   VISITORS.guest(b, dt)      what one of them does, every moment. In the end they go
//   VISITORS.met(b)            I have met them: the first time it is noted, and remembered in the save (S.met)
//   VISITORS.gift()            the next thing I don't have yet, given to me, or null
// When somebody comes is worked out in tick of isles.js.
// For isles.js: VISITORS.start({g, ...}) before the first of them. g.guests is who is there, and is kept there.
"use strict";
const VISITORS = (() => {
  const W = WORDS,
    I = B3_ISLES,
    TAU = Math.PI * 2,
    SEA = I.SEA,
    { say, toast } = SPEECH;
  let H, A, g, rnd, one, dist, log, wish, adrift, walk, idle, open, some, send;
  const putOn = i => A.st.props.filter(p => !p.fixed && I.at(p.x, p.z) === i).length,
    may = (q, i, tod) =>
      !q.lives &&
      (!q.winter || WINTER.on() || (q.cold && q.cold.includes(i.id))) &&
      q.at.includes(i.like || i.id) &&
      (!q.on || q.on.includes(tod)) &&
      putOn(i) >= q.need;
  const shore = i => {
    for (let n = 0; n < 60; n++) {
      const a = rnd(TAU),
        x = i.x + Math.cos(a) * i.r * 0.8,
        z = i.z + Math.sin(a) * i.r * 0.8;
      if (
        I.h(x, z) > SEA + 0.6 &&
        Math.hypot(x - A.st.me.x, z - A.st.me.z) > i.r * 0.7 &&
        (!i.map || i.map.reach(x - i.x, z - i.z))
      )
        return [x, z];
    }
    return [i.x - i.dx * i.r * 0.7, i.z - i.dz * i.r * 0.7];
  };
  const come = (q, i) => {
    const [x, z] = shore(i),
      b = A.being(q.id, x, z);
    A.settleIn(b);
    b.guest = q;
    b.isle = i;
    b.t = 0;
    b.stay = rnd(110, 240);
    b.r = Math.min(b.r, 4);
    b.live = {};
    A.st.herd.push(b);
    g.guests.push(b);
    return b;
  };
  const guest = (b, dt) => {
    A.settle(b, dt);
    b.stay -= dt;
    const near = dist(b, A.st.me);
    if (near < 40 && !adrift()) met(b);
    if (b.stay < 0 && (near > 75 || b.going > 14)) {
      leave(b);
      return;
    }
    if (b.stay < 0) b.going = (b.going || 0) + dt;
    if (b.hold > 0) {
      b.hold -= dt;
      if (b.hold <= 0) b.hold = 0;
      idle(b, dt);
      return;
    }
    if (walk(b, dt)) return;
    idle(b, dt);
    b.t -= dt;
    if (b.t < 0) {
      const P = A.st.props.filter(p => !p.fixed && I.at(p.x, p.z) === b.isle);
      let to =
        b.stay < 0
          ? shore(b.isle)
          : P.length && Math.random() < 0.5
            ? (p => [p.x + rnd(-7, 7), p.z + rnd(-7, 7)])(one(P))
            : some(b, b.isle, 0.62);
      if (!open(b, ...to) || (b.isle.map && !b.isle.map.reach(to[0] - b.isle.x, to[1] - b.isle.z)))
        to = some(b, b.isle, 0.5);
      send(b, to, () => {
        b.t = rnd(5, 18);
        if (b.guest && near < 70 && Math.random() < 0.4 && g.says.length < 3) say(b, one(b.guest.say));
      });
    }
  };
  const met = b => {
    if (b.met) return;
    b.met = true;
    const q = b.guest,
      m = H.S.met[q.id] || (H.S.met[q.id] = { n: 0, first: Date.now() });
    m.n++;
    const the = /^(The|Be) /.test(q.name) ? q.name : "A " + q.name.toLowerCase().replace("t. rex", "T. rex");
    if (m.n === 1) {
      log(the.replace(/^A ([aeiou])/i, "An $1") + " came to " + b.isle.name + ", for the first time.");
      toast("Somebody new on " + b.isle.name, null, q.name);
      wish(q.name + ", first visit");
    }
  };
  const gift = () => {
    const L = W.things.filter(t => !H.S.have[t.id] && !(t.buy > 60) && !t.green);
    if (!L.length) return null;
    const t = L[0];
    SAVE.give(t.id);
    return t;
  };
  const leave = b => {
    A.st.herd.splice(A.st.herd.indexOf(b), 1);
    g.guests.splice(g.guests.indexOf(b), 1);
    g.says = g.says.filter(s => s.b !== b || (s.el.remove(), false));
    if (b.met) {
      const m = H.S.met[b.guest.id];
      if (m.n === 1 || CHANCE.of("gift").likely(0.25)) {
        const t = gift();
        if (t) {
          m.gift = t.name;
          log(b.guest.name + " left you something: " + t.name.toLowerCase() + ".");
          toast("It's under Create.", null, b.guest.name + " left you: " + t.name.toLowerCase());
        }
      }
    }
  };
  return {
    start(h) {
      H = h;
      ({ A, g, rnd, one, dist, log, wish, adrift, walk, idle, open, some, send } = h);
    },
    putOn,
    may,
    come,
    guest,
    met,
    gift,
  };
})();
