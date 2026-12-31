// What one does with one's own two hands in a headset: turn the wheel of a ship, pull the oars, draw a bow, strike at a bite. As in VRChat, a fist (grip) takes hold and holds for as long as it is closed, and the trigger uses; what can be held is felt in the hand before it is taken, and is let go of wherever one likes. Whoever would rather press buttons still can: none of it is the only way.
// headset.js says where the hands are (HEADSET.hand) and calls tick; isles.js asks steer for the boat. docs/VR_MARK2.md says what VRChat does and why. Author: wingnut.
"use strict";
const CLASP = (() => {
  const { sub, dot, norm, len } = b3,
    clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v)),
    OTHER = { left: "right", right: "left" };
  let H = null,
    A = null,
    T = 0,
    on = {}, // what each hand has hold of: "wheel", "oar", "string"
    fist = {},
    felt = {},
    turn = 0, // how far the wheel is round, in turns of a hand: left is more than 0
    way = 0, // how hard she is to go, as the stick has set it: her sails stay as they are when it is let go
    was = {},
    stroke = [0, 0], // the oar on her left, and the one on her right
    struck = 0,
    click = 0;
  const hand = s => HEADSET.hand(s);
  // where the wheel is, and which ways her own are
  const wheel = () => {
    const h = H.helm();
    if (!h || !h.wheel) return null;
    const M = h.hull;
    return { c: b3.at(M, h.wheel), x: norm([M[0], M[1], M[2]]), y: norm([M[4], M[5], M[6]]) };
  };
  const angle = (w, p) => {
    const d = sub(p, w.c);
    return Math.atan2(dot(d, w.y), dot(d, w.x));
  };
  // is there something for that hand to take hold of? What it is, or ""
  const at = s => {
    const h = hand(s);
    if (!h) return "";
    const w = wheel(),
      helm = H.helm();
    if (w && len(sub(h.at, w.c)) < 7.5) return "wheel";
    if (helm && !helm.wheel) return "oar";
    if (ARCHERY.on && s === "right" && ARCHERY.ready && hand("left") && len(sub(h.at, hand("left").at)) < HEADSET.unit * 0.5) return "string"; // prettier-ignore
    return "";
  };
  const takes = s => {
    const what = at(s);
    if (!what) return false;
    on[s] = what;
    HEADSET.buzz(s, 0.8, 35);
    if (what === "wheel") {
      was[s] = angle(wheel(), hand(s).at);
      // (she keeps the way she has on)
      if (!way && H.helm().boat.v > 3) way = clamp(H.helm().boat.v / 26, 0, 1);
    }
    if (what === "string") ARCHERY.draws();
    return true;
  };
  const drops = s => {
    const what = on[s];
    on[s] = "";
    if (what === "string") (ARCHERY.looses(), HEADSET.buzz("left", 1, 40));
  };
  const tick = dt => {
    T += dt;
    for (const s of ["left", "right"]) {
      const h = hand(s),
        shut = !!(h && h.grip);
      if (fist[s] && !shut && on[s]) drops(s);
      fist[s] = shut;
      if (on[s] && (!h || at(s) === "" && on[s] !== "string" && !H.helm())) on[s] = ""; // prettier-ignore
      // (felt before it is taken: once, as the hand comes to it)
      const near = on[s] ? "" : at(s);
      if (near && near !== "oar" && near !== felt[s]) HEADSET.buzz(s, 0.25, 12);
      felt[s] = near;
    }
    const helm = H.helm();
    if (!helm) {
      turn = way = 0;
      stroke = [0, 0];
    } else if (helm.wheel) {
      const w = wheel();
      let by = 0,
        n = 0;
      for (const s of ["left", "right"])
        if (on[s] === "wheel") {
          const a = angle(w, hand(s).at);
          by += A.turn(a - was[s]);
          was[s] = a;
          n++;
        }
      if (n) {
        turn = clamp(turn - by / n, -1.7, 1.7);
        // (one feels the spokes go by)
        const k = Math.round(turn / 0.32);
        if (k !== click) for (const s of ["left", "right"]) if (on[s] === "wheel") HEADSET.buzz(s, 0.3, 8);
        click = k;
      } else {
        // (let go, she comes back to straight ahead by herself; and the stick turns her as well)
        const x = A.stick.x;
        turn += ((Math.abs(x) > 0.2 ? -x * 1.5 : 0) - turn) * (1 - Math.exp(-dt * 1.3));
      }
      if (n || way) way = clamp(way - (Math.abs(A.stick.y) > 0.25 ? A.stick.y : 0) * dt * 0.8, 0, 1);
    } else {
      // the oars: a hand that is closed and drawn toward one's chest pulls, the more the faster
      const L = [0, 0],
        f = [-Math.sin(A.st.yaw), 0, -Math.cos(A.st.yaw)],
        left = [Math.cos(helm.boat.yaw), 0, -Math.sin(helm.boat.yaw)],
        m = A.st.me.deck;
      for (const s of ["left", "right"]) {
        const h = hand(s);
        if (!h || !h.grip || !m) continue;
        const i = dot(sub(h.at, [m[12], m[13], m[14]]), left) > 0 ? 0 : 1;
        L[i] = Math.max(L[i], clamp(-dot(h.v, f), 0, 2));
        if (L[i] > 0.5 && Math.random() < dt * 14) HEADSET.buzz(s, 0.25, 10);
      }
      for (const i of [0, 1]) stroke[i] += (L[i] - stroke[i]) * (1 - Math.exp(-dt * (L[i] > stroke[i] ? 7 : 0.9)));
    }
    // a bite: strike, up with the rod. And while the fish pulls, every heave counts
    const l = H.line();
    if (l && /^(bite|tussle)$/.test(l.phase)) {
      if (l !== was.line) (HEADSET.buzz("left", 1, 180), HEADSET.buzz("right", 1, 180));
      was.line = l;
      if ((struck -= dt) <= 0 && ["left", "right"].some(s => hand(s) && hand(s).v[1] > 1.1)) {
        struck = 0.28;
        H.strike();
      }
    } else was.line = null;
    // the bow: from the hand at the string to the hand that holds it
    if (ARCHERY.on && hand("left")) {
      const b = hand("left"),
        q = on.right === "string" && hand("right");
      if (q) {
        const d = sub(b.at, q.at),
          l = len(d) / HEADSET.unit;
        ARCHERY.hands(b.at, l > 0.08 ? norm(d) : b.d, clamp((l - 0.1) / 0.45, 0, 1));
        const k = Math.floor(l / 0.06);
        if (k !== was.pull) HEADSET.buzz("right", 0.2, 7);
        was.pull = k;
      } else ARCHERY.hands(b.at, b.d, null);
    }
  };
  // for the boat: [dx, dz, run] as the rest wants it, or null, and one steers by looking as ever
  const steer = () => {
    const h = HEADSET.on && H.helm();
    if (!h) return null;
    const b = h.boat;
    let l = way,
      w = turn / 1.7;
    if (!h.wheel) {
      l = clamp((stroke[0] + stroke[1]) * 0.75, 0, 1);
      w = clamp((stroke[1] - stroke[0]) * 1.2);
    } else if (!way && !Object.values(on).includes("wheel")) return null;
    if (l < 0.05) return h.wheel ? [0, 0, false] : null;
    const a = b.yaw + w * 1.1;
    l = Math.max(0.14, l);
    return [Math.sin(a) * l, Math.cos(a) * l, l > 0.9];
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    tick,
    steer,
    // a fist was made: is it for something here? Then it is for nothing else
    takes,
    holds: s => !!on[s],
    // (are both hands wanted for something? Then there is no menu over one of them)
    get busy() {
      const l = H.line();
      return ARCHERY.on || !!on.left || !!on.right || !!(l && /^(bite|tussle)$/.test(l.phase));
    },
    get state() {
      return { on, turn, way, stroke };
    },
    OTHER,
  };
})();
