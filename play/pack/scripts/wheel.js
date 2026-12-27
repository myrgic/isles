// What the natures of critters look like on a page: a picture for each, a label with it, and the ring of which gets the better of which. Battles (bugs.js) and the book (bag.js) show the same. Author: wingnut.
"use strict";
const WHEEL = (() => {
  const { natures: NT, knacks: KN, bugs: D } = BUGDATA,
    RING = Object.keys(NT).filter(t => !NT[t].loose && NT[t].why),
    NS = "http://www.w3.org/2000/svg",
    PLAIN = { name: "Plain", c: "#7c7468" };
  const of = t => NT[t] || PLAIN,
    svg = (n, o, ...k) => {
      const e = document.createElementNS(NS, n);
      for (const a in o) e.setAttribute(a, o[a]);
      e.append(...k);
      return e;
    },
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k);
      return e;
    };
  // (what a pack brings may have no picture: a round, then)
  const path = t =>
      of(t).icon ? svg("path", { d: of(t).icon, "fill-rule": "evenodd" }) : svg("circle", { cx: 12, cy: 12, r: 6 }),
    icon = t => {
      const e = el("i", "ni", svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, path(t)));
      e.style.setProperty("--hue", of(t).c);
      return e;
    },
    chip = t => {
      const e = el("i", "bn nc", icon(t), of(t).name);
      e.style.setProperty("--hue", of(t).c);
      return e;
    };
  // the ring. mine, foe: whose natures are to be picked out
  const ring = (mine, foe) => {
    const R = 92,
      at = (i, r = R) => {
        const a = (i / RING.length) * Math.PI * 2 - Math.PI / 2;
        return [130 + Math.cos(a) * r, 122 + Math.sin(a) * r];
      },
      g = svg("svg", { viewBox: "0 0 260 244", class: "ring", role: "img" });
    g.setAttribute(
      "aria-label",
      RING.map((t, i) => NT[t].name + " beats " + NT[RING[(i + 1) % RING.length]].name).join(", "),
    );
    RING.forEach((t, i) => {
      // an arrow from each to the one it gets the better of
      const n = RING.length,
        a0 = ((i + 0.27) / n) * Math.PI * 2 - Math.PI / 2,
        a1 = ((i + 0.7) / n) * Math.PI * 2 - Math.PI / 2,
        p = a => [130 + Math.cos(a) * R, 122 + Math.sin(a) * R],
        [x0, y0] = p(a0),
        [x1, y1] = p(a1),
        on = t === mine || t === foe || RING[(i + 1) % n] === mine || RING[(i + 1) % n] === foe,
        w = a1 + Math.PI / 2 + 0.12;
      g.append(
        svg("path", {
          d: `M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}`,
          class: "arrow" + (on ? " on" : ""),
          style: "stroke:" + NT[t].c,
        }),
        svg("path", {
          d: `M${x1 + Math.cos(w) * 9} ${y1 + Math.sin(w) * 9}L${x1 + Math.cos(w + 2.4) * 8} ${y1 + Math.sin(w + 2.4) * 8}L${x1 + Math.cos(w - 2.4) * 8} ${y1 + Math.sin(w - 2.4) * 8}z`,
          class: "tip" + (on ? " on" : ""),
          style: "fill:" + NT[t].c,
        }),
      );
    });
    const spot = (t, x, y) => {
      const who = [t === mine && "Yours", t === foe && "Theirs"].filter(Boolean).join(" & ");
      const q = svg("g", { class: "spot" + (who ? " on" : ""), transform: `translate(${x} ${y})` });
      q.append(svg("circle", { r: 25, style: "fill:" + NT[t].c }));
      const i = svg("g", { transform: "translate(-13 -18) scale(1.08)", class: "pic" }, path(t));
      const n = svg("text", { y: 18 }, NT[t].name);
      q.append(i, n);
      if (who)
        q.append(
          svg("circle", { r: 29, class: "mark" + (t === foe ? " foe" : "") }),
          svg("text", { y: 42, class: "who" }, who),
        );
      g.append(q);
    };
    RING.forEach((t, i) => spot(t, ...at(i)));
    for (const t in NT) if (NT[t].loose) spot(t, 130, 122);
    return g;
  };
  // in words, for one nature
  const against = t => {
      const i = RING.indexOf(t),
        n = RING.length;
      return i < 0 ? null : { beats: RING[(i + 1) % n], fears: RING[(i + n - 1) % n] };
    },
    knack = k => (D[k] && KN[D[k].knack]) || null;
  return { of, icon, chip, ring, against, knack };
})();
