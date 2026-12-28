// Shells on the beaches: what is played for at the card table (cards.js) is picked up by walking over it. A few lie on every shore, and others have washed up three hours later. The chest on Palm Cay has some more in it, once a day. Kept in `beach`: which tide it was, and what is gone. Author: wingnut.
"use strict";
const SHELLS = (() => {
  const TAU = Math.PI * 2,
    EACH = 6,
    TIDE = 3 * 3600e3;
  let H = null,
    A = null,
    T = 0,
    tide = -1,
    L = [];
  const start = h => {
    H = h;
    A = h.api;
    tide = -1;
  };
  const wash = () => {
    const now = Math.floor(CLOCK.now() / TIDE);
    if (now === tide && H.S.beach) return;
    tide = now;
    const S = H.S;
    if (!S.beach || S.beach.tide !== now) S.beach = { tide: now, got: [], chest: (S.beach && S.beach.chest) || 0 };
    L = [];
    H.isles.L.forEach((i, n) => {
      for (let k = 0; k < EACH; k++) {
        const w = v => {
          const x = Math.sin(now * 12.9898 + n * 78.233 + k * 37.719 + v * 4.581) * 43758.5453;
          return x - Math.floor(x);
        };
        const a = ((k + w(1) * 0.8) / EACH) * TAU;
        // (along that line, where the sand is widest between grass and water)
        for (let d = 0.83 + w(2) * 0.1; d < 1; d += 0.02) {
          const x = i.x + Math.cos(a) * i.r * d,
            z = i.z + Math.sin(a) * i.r * d,
            e = H.isles.out(i, x, z),
            u = (x - i.x) * i.dx + (z - i.z) * i.dz,
            v = Math.abs((x - i.x) * i.dz - (z - i.z) * i.dx);
          if (e < 0.84 || e > 0.95 || H.isles.h(x, z) < H.isles.SEA || (u > 0 && v < 7)) continue;
          L.push({ id: n * EACH + k, x, z, y: H.isles.h(x, z), yaw: w(3) * TAU, k: 0.62 + w(4) * 0.3 });
          break;
        }
      }
    });
  };
  const left = () => L.filter(s => !H.S.beach.got.includes(s.id));
  const earn = (n, x, y, z) => {
    CARDS.earn(n);
    H.float("+" + n, x, y, z);
  };
  const tick = dt => {
    T += dt;
    wash();
    const m = A.st.me;
    if (H.g.aboard || WYRM.up || SWIM.on || m.up > 3) return;
    for (const s of left())
      if (Math.hypot(s.x - m.x, s.z - m.z) < 3.6 + m.size * 0.06) {
        H.S.beach.got.push(s.id);
        GRIP.scoop([s.x, s.y + 0.4, s.z], "shell", s.k);
        earn(1, s.x, s.y + 6, s.z);
        SOUND.find(H.S.beach.got.length);
        if (!H.S.firsts.shell) {
          H.S.firsts.shell = 1;
          H.toast("The Duke plays cards for them, at the round table on Hearth Isle.", "A shell");
        }
        H.keep();
        break;
      }
  };
  // the chest beside the wreck
  const chest = () => {
    const i = H.isles.L.find(i => i.id === "palm"),
      [x, z] = H.isles.CHEST(i);
    return { x, z, y: H.isles.h(x, z) };
  };
  const offer = () => {
    const c = chest(),
      m = A.st.me;
    return Math.hypot(c.x - m.x, c.z - m.z) < 10 ? ["Look in the chest", look] : null;
  };
  const day = () => CLOCK.today().toDateString();
  const look = () => {
    wash();
    const c = chest(),
      m = A.st.me;
    m.look = Math.atan2(c.x - m.x, c.z - m.z);
    if (H.S.beach.chest === day()) {
      H.toast("Only the gold, and that's glued down. Somebody fills it up at night.", "Nothing new");
      return;
    }
    H.S.beach.chest = day();
    earn(10, c.x, c.y + 8, c.z);
    SOUND.prize();
    GRIP.rummage([c.x, c.y + 3, c.z], () => A.strike(m, "cheer"));
    H.log("Found ten shells in the chest on Palm Cay.");
    H.toast("Ten shells under the gold. The gold is glued down.", "In the chest");
    H.keep();
  };
  const scene = (s, out) => {
    const m = A.st.me;
    for (const q of left()) {
      if (Math.hypot(q.x - m.x, q.z - m.z) > 170) continue;
      s.mons.push(H.thing("shell" + q.id, "shell", A.b3.trs([q.x, q.y + 0.05, q.z], q.yaw, [q.k, q.k, q.k])));
      const w = (T * 0.45 + q.id * 0.37) % 1;
      if (w < 0.22)
        out.dot([q.x + 0.4, q.y + 1.5, q.z], 1.5 * Math.sin((w / 0.22) * Math.PI), [1, 0.98, 0.88], 0.95, {
          s: 2,
          add: 0.6,
        });
    }
  };
  return {
    start,
    tick,
    scene,
    offer,
    left: () => (wash(), left()),
    // (the islands are others than they were)
    again: () => (tide = -1),
  };
})();
