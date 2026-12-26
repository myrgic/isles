// Who is near, in words: a list of buttons for whoever plays by a screen reader, by the keyboard alone or with a program that reads the page, since the picture is one thing to all of those. Each says who it is, how far off and which way as one looks now. Pressed, it talks to them if they are close enough to, and else turns the picture to them, so that walking ahead goes there. Nobody sees it until the keyboard comes to it (page.html, #nearby). isles.js calls start and tick, and says who may be told of. Author: Cog.
"use strict";
const NEARBY = (() => {
  const SEEN = 120, // (as far off as one makes somebody out)
    MOST = 6;
  let H = null,
    wait = 0;
  const box = () => document.getElementById("nearby"),
    rows = new Map(), // somebody's body: their button
    // which way from where one looks: walking ahead is into the picture (area.js, loop)
    way = (dx, dz) => {
      const s = Math.sin(H.api.st.yaw),
        c = Math.cos(H.api.st.yaw),
        right = dx * c - dz * s,
        ahead = -dx * s - dz * c,
        a = Math.atan2(right, ahead),
        side = a < 0 ? "left" : "right",
        n = Math.abs(a);
      return n < 0.35
        ? "ahead"
        : n < 1.2
          ? "ahead to the " + side
          : n < 2
            ? "to the " + side
            : n < 2.8
              ? "behind to the " + side
              : "behind you";
    };
  const press = b => {
    const q = H.offer(b);
    if (q) H.take(q);
    else {
      const m = H.api.st.me;
      H.api.st.yaw = Math.atan2(m.x - b.x, m.z - b.z);
    }
    // (and from there the keys walk)
    H.api.cv.focus();
  };
  const tell = () => {
    const m = H.api.st.me,
      far = q => Math.hypot(q.b.x - m.x, q.b.z - m.z),
      L = H.who()
        .filter(q => far(q) < SEEN)
        .sort((a, b) => far(a) - far(b))
        .slice(0, MOST),
      here = new Set(L.map(q => q.b));
    for (const [b, e] of rows)
      if (!here.has(b)) {
        // (the keyboard isn't left on somebody who has gone)
        if (document.activeElement === e) H.api.cv.focus();
        e.remove();
        rows.delete(b);
      }
    for (const { b, name } of L) {
      let e = rows.get(b);
      if (!e) {
        e = document.createElement("button");
        e.onclick = () => press(b);
        rows.set(b, e);
        box().append(e);
      }
      // (ten units are a metre)
      const t =
        name +
        ", " +
        (H.offer(b) ? "close by" : Math.max(1, Math.round(far({ b }) / 10)) + " m") +
        ", " +
        way(b.x - m.x, b.z - m.z);
      if (e.textContent !== t) e.textContent = t;
    }
    // (the nearest first; but nothing moves under the keyboard)
    const order = L.map(q => rows.get(q.b));
    if (!box().contains(document.activeElement) && order.some((e, i) => box().children[i] !== e))
      box().replaceChildren(...order);
    box().hidden = !L.length;
  };
  return {
    start: h => {
      H = h;
      // (the space bar presses a button here, and isn't a jump)
      box().addEventListener("keydown", e => e.code === "Space" && e.stopPropagation());
    },
    tick: dt => {
      if (!H || (wait -= dt) > 0) return;
      wait = 0.5;
      tell();
    },
  };
})();
