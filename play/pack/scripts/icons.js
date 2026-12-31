// Little pictures of whoever and whatever there is, as data URLs: the game draws its own model once, small, and the sky behind it is taken away.
//   ICONS.icon(n, px)      n by its short name ("slowbrow", "f_koi", "w_bench"), px wide and high. Made once and kept
//   ICONS.has(n, px)       whether it was made already
//   ICONS.portrait(n, px, turn, as, now, near)   the same, made anew each time, and turned
//   ICONS.clear(cv, n)     what is on that canvas, without what is behind it
// For isles.js: ICONS.start({api, thing}) before the first of them, api: that of area.js, thing: how a model is put into a picture.
"use strict";
const ICONS = (() => {
  let H = null,
    env = null;
  const ICON = new Map(),
    icon = (n, px = 64) => {
      const k = n + px;
      let u = ICON.get(k);
      if (!u) ICON.set(k, (u = portrait(n, px)));
      return u;
    },
    // as: colours of its own {pal, key}, for somebody who is still being made. near: a part of them only, [how high its middle is, how wide], as the model is measured
    portrait = (n, px, turn, as, now, near) => {
      const K = H.api.kindOf(n),
        cv = H.api.cv,
        w = cv.width,
        h = cv.height,
        wd = near ? near[1] : Math.max(K.hi + K.up, (K.fr - K.bk) * 1.02, K.wd * 2),
        fish = /^f_/.test(n) && !/boot|bottle|moon/.test(n),
        yaw = turn !== undefined ? turn : fish ? -1.15 : -0.5,
        d = (wd / 2 / Math.tan(0.1)) * 1.08,
        to = near
          ? [0, near[0], 0]
          : [(Math.sin(yaw) * (K.fr + K.bk)) / 2, K.hi / 2 + K.up, (Math.cos(yaw) * (K.fr + K.bk)) / 2];
      cv.width = cv.height = px;
      if (!env) env = b3Arena("plain", { tod: "day" }).env;
      H.api.R.draw(
        {
          cam: { eye: [to[0], to[1] + d * 0.2, to[2] + d], to, fov: 0.2 },
          env: Object.assign({}, env, { fog: [9e3, 9.9e3, 0, 0] }),
          time: 0,
          world: [],
          mons: [
            Object.assign(
              H.thing("i", n, H.api.b3.trs([0, 0, 0], yaw, [1, 1, 1])),
              now === undefined
                ? null
                : { pose: H.api.monPose(n, { ph: 0, amp: 0, run: 0, t: now, id: 0, yaw: 0, fine: 1 }), shut: false },
              as ? { pal: as.pal, palKey: as.key } : null,
            ),
          ],
          fx: null,
          post: { bloom: 0, vig: 0, dof: 0, sat: 1, fade: [0, 0, 0, 0] },
        },
        px * 4,
        px * 4,
        4,
        4,
        1,
      );
      const u = clear(cv, px);
      cv.width = w;
      cv.height = h;
      return u;
    };
  // (the sky behind it taken away: whatever has the colour of the corners, from the edges in)
  const clear = (cv, n = 64) => {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(cv, 0, 0);
    const d = x.getImageData(0, 0, n, n),
      p = d.data,
      seen = new Uint8Array(n * n),
      q = [];
    for (let i = 0; i < n; i++) q.push(i, n * (n - 1) + i, i * n, i * n + n - 1);
    const r = [p[0], p[1], p[2]],
      off = i => Math.abs(p[i * 4] - r[0]) + Math.abs(p[i * 4 + 1] - r[1]) + Math.abs(p[i * 4 + 2] - r[2]);
    // (and what is seen of it through a ring: a patch of its very colour, and not a dot)
    for (let i = 0; i < n * (n - 2); i++)
      if ([0, 1, 2, 3].every(k => (i % n) + k < n && off(i + k) < 5 && off(i + n + k) < 5)) q.push(i);
    while (q.length) {
      const i = q.pop();
      if (seen[i]) continue;
      seen[i] = 1;
      if (off(i) > 36) continue;
      p[i * 4 + 3] = 0;
      const u = i % n;
      if (u) q.push(i - 1);
      if (u < n - 1) q.push(i + 1);
      if (i >= n) q.push(i - n);
      if (i < n * (n - 1)) q.push(i + n);
    }
    x.putImageData(d, 0, 0);
    return c.toDataURL();
  };
  return { start: q => void (H = q), icon, portrait, clear, has: (n, px = 64) => ICON.has(n + px) };
})();
