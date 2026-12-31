// A word on a thing that can be touched: a button that lies in the picture where the thing does, for a finger, a keyboard and a screen reader alike. The card table and the fire have theirs. TOUCH(id) makes a layer of them; tag says, each moment, what there is and where, sweep takes away what nobody has said since, lay puts them where the camera sees them. Author: wingnut.
"use strict";
const TOUCH = id => {
  const { sub, norm } = b3,
    TAGS = new Map(),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    box = document.createElement("div");
  let now = 0;
  box.id = id;
  box.className = "tags";
  box.hidden = true;
  document.body.append(box);
  // (all there are just now and where: a hand in a headset points at them, headset.js)
  TOUCH.live.push(() => (box.hidden ? [] : [...TAGS.values()].filter(e => e.tagName === "BUTTON" && e.p)));
  return {
    // k: a name for it; on: what a touch does (none: it only says something). o.cls, o.off, o.lit, o.quiet: no click of its own
    tag: (k, text, p, on, o = {}) => {
      let e = TAGS.get(k);
      if (!e) {
        e = document.createElement(on ? "button" : "span");
        box.append(e);
        TAGS.set(k, e);
      }
      const cls = "ct" + (on ? "" : " ctn") + (o.cls ? " " + o.cls : "");
      if (e.dataset.c !== cls) e.className = e.dataset.c = cls;
      if (e.dataset.t !== text) {
        e.dataset.t = text;
        e.textContent = text;
      }
      if (on) {
        e.onclick = () => {
          if (!o.quiet) SOUND.pop();
          on();
        };
        e.disabled = !!o.off;
        if (o.label) e.setAttribute("aria-label", o.label);
      }
      e.p = p;
      e.seen = now;
      e.classList.toggle("on", !!o.lit);
      return e;
    },
    sweep: back => {
      for (const [k, e] of TAGS)
        if (e.seen !== now) {
          if (document.activeElement === e) back.focus();
          e.remove();
          TAGS.delete(k);
        }
      now++;
    },
    // cam: {eye, to}, fov: how much is seen up and down
    lay: (c, fov, free) => {
      const f = norm(sub(c.to, c.eye)),
        r = norm(b3.cross(f, [0, 1, 0])),
        u = b3.cross(r, f),
        w = innerWidth,
        h = innerHeight,
        t = Math.tan(fov / 2),
        L = [];
      for (const e of TAGS.values()) {
        const d = sub(e.p, c.eye),
          z = b3.dot(d, f);
        let x = (0.5 + b3.dot(d, r) / ((z * t * w) / h) / 2) * w,
          y = (0.5 - b3.dot(d, u) / (z * t) / 2) * h;
        const btn = e.tagName === "BUTTON",
          on = z > 1 && x > -60 && x < w + 60 && y > -h * 0.4 && y < h + 40;
        e.style.visibility = on || btn ? "" : "hidden";
        const a = e.offsetWidth / 2 + 8,
          b = e.offsetHeight / 2 + 8;
        x = clamp(x, a, w - a);
        y = clamp(y, b, h - b);
        // (none over another)
        if (!free)
          for (const [p, q, s, v] of L)
            if (Math.abs(p - x) < s + a - 8 && Math.abs(q - y) < v + b - 8)
              y = q > y && y > b + 30 ? q - v - b + 6 : q + v + b - 6;
        L.push([x, y, a, b]);
        e.style.transform = "translate(-50%,-50%) translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
      }
    },
    has: k => TAGS.has(k),
    show: v => {
      box.hidden = !v;
      if (!v) {
        for (const e of TAGS.values()) e.remove();
        TAGS.clear();
      }
    },
  };
};
TOUCH.live = [];
