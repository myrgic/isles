// The sea chart as it is drawn, for the journal and for whoever raises an island. (Which number lies where is chart.js's.)
// For isles.js: SEACHART.start({api, S, boat, fleet}) before the first; S is asked for each time, for the save may be another one by then.
"use strict";
const SEACHART = (() => {
  const I = B3_ISLES,
    SEA = I.SEA,
    TAU = Math.PI * 2,
    HOME = I.L[0],
    cap = s => s.replace(/^./, c => c.toUpperCase()),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let H = null;
  // where everything is: the isles as they lie, my boats, the dragon, and me. For whoever is raising an island: which are there, which is the new one, and what to do when the sea is touched
  // isles: those to be drawn; mine: the one that is being placed; touch: what a tap does, with where it was; free: the numbers on the chart that can be had, which are written on the water; spot: where each of those lies
  const draw = (isles = I.L.filter(i => !i.old || MORE.mine().been[i.id]), mine, touch, free = [], spot = CHART.at) => {
    const NS = "http://www.w3.org/2000/svg",
      n = (t, a, ...c) => {
        const e = document.createElementNS(NS, t);
        for (const k in a) e.setAttribute(k, a[k]);
        e.append(...c);
        return e;
      },
      hex = c => "#" + c.toString(16).padStart(6, "0"),
      // (how far out there is land, that way)
      lies = (i, a) => {
        let u = i.r * 1.45;
        while (u > 40 && I.h(i.x + Math.cos(a) * u, i.z + Math.sin(a) * u) < SEA + 0.5) u -= 6;
        return u;
      },
      shape = (i, k) => {
        let d = "";
        const n = i.cut ? 96 : 48;
        for (let q = 0; q < n; q++) {
          const a = (q / n) * TAU,
            r = i.cut
              ? lies(i, a) * (1 + (k - 1) * 0.6)
              : (i.r * k) / I.out(i, i.x + Math.cos(a) * i.r, i.z + Math.sin(a) * i.r);
          d += (q ? "L" : "M") + (i.x + Math.cos(a) * r).toFixed(1) + " " + (i.z + Math.sin(a) * r).toFixed(1);
        }
        return d + "Z";
      },
      // (with every island in it, and when one is being placed as far as the ring where the next one goes)
      wide = Math.max(
        CHART.reach(free[0] || 1),
        ...isles.map(i => Math.max(Math.abs(i.x), Math.abs(i.z)) + Math.max(140, i.r * 1.3)),
        ...free.slice(0, 1).map(k => Math.hypot(spot(k).x, spot(k).z) + 100),
      ),
      // (room for the names above and below, which are as large as the whole is wide)
      room = Math.max(1, Math.max(...["x", "z"].map(k => Math.max(...isles.map(i => i[k] + i.r)) - Math.min(...isles.map(i => i[k] - i.r)))) / 2000) * 100, // prettier-ignore
      far = (k, d) =>
        touch ? d * wide : d * Math.max(300, ...isles.map(i => d * i[k] + i.r + (k === "z" ? room + 40 : 150))),
      [x0, z0, x1, z1] = [far("x", -1), far("z", -1), far("x", 1), far("z", 1)],
      v = n("svg", {
        viewBox: [x0, z0, x1 - x0, z1 - z0].map(Math.round).join(" "),
        class: "chart",
        role: "img",
        "aria-label": "A map of the isles",
      }),
      // (what is written keeps its size however much sea there is)
      big = Math.max(1, Math.max(x1 - x0, z1 - z0) / 2000);
    v.style.setProperty("--big", big.toFixed(2));
    if (touch) {
      v.classList.add("touch");
      v.onclick = e => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(v.getScreenCTM().inverse());
        touch({ x: p.x, z: p.y });
      };
    }
    for (const k of free) {
      const { x, z } = spot(k);
      if (Math.max(Math.abs(x), Math.abs(z)) < wide && !isles.some(i => dist(i, { x, z }) < i.r + 60))
        v.append(
          n("circle", { cx: x, cy: z, r: 78, class: "spot" }),
          n("text", { x, y: z + 22 * big, class: "spot" }, String(k)),
        );
    }
    for (const i of isles)
      v.append(
        n("path", { d: shape(i, 1.16), fill: "#8fe0e4" }),
        n("path", {
          d:
            "M" +
            (i.x + i.dx * (i.quay || i.r * 0.84)) +
            " " +
            (i.z + i.dz * (i.quay || i.r * 0.84)) +
            "L" +
            (i.x + i.dx * i.end) +
            " " +
            (i.z + i.dz * i.end),
          stroke: "#8a6242",
          "stroke-width": 11,
        }),
        n("path", Object.assign({ d: shape(i, 1), fill: hex(i.sand) }, i.id === mine ? { class: "mine" } : null)),
        n("path", { d: shape(i, 0.76), fill: hex(i.land) }),
        ...(i.map
          ? i.map.sketch.map(([fill, d]) => n("path", { d, fill, transform: `translate(${i.x} ${i.z})` }))
          : []),
        // (small ones lie side by side on their numbers: every other name goes above)
        n(
          "text",
          {
            x: i.x,
            y: (i.made && i.made.n ? i.made.n % 2 : i.dz > 0.3) ? i.z - i.r - 26 : i.z + i.r + 66 * big,
            class: "isle",
          },
          i.name,
        ),
      );
    const mark = (o, d, c, t, k = 3.6) =>
      v.append(
        n(
          "g",
          { transform: "translate(" + o.x.toFixed(0) + " " + o.z.toFixed(0) + ") scale(" + (k * big).toFixed(2) + ")" },
          n("path", { d, fill: c, stroke: "#fff7e8", "stroke-width": 3, "stroke-linejoin": "round" }),
          n("title", {}, t),
        ),
      );
    const SAIL = {
      rowboat: "M-9 3Q0 11 9 3Z",
      sloop: "M-13 5Q0 15 13 5ZM0 3V-17L11 1Z",
      skiff: "M-10 4Q0 12 10 4ZM0 3V-13L8 1Z",
      brigantine: "M-17 5Q0 17 17 5ZM-5 3V-18L-14 1ZM2 3V-22L14 1Z",
      galleon: "M-21 5Q0 19 21 5ZM-10 3V-17L-19 1ZM-1 3V-25L-11 1ZM4 3V-20L17 1Z",
    };
    // (the storm, where it is just now: not on the map somebody raises an island by)
    if (!touch && H.S.weather !== 0)
      mark(
        CLOUDS.at,
        "M-20 4A9 9 0 0 1-15-12A13 13 0 0 1 9-16A10 10 0 0 1 20 4ZM-3 7L-9 18H-3L-6 27L7 14H1L5 7Z",
        "#46526a",
        "The storm",
      );
    if (!touch)
      mark(
        { x: HOME.x + BOATS.WHO[0], z: HOME.z + BOATS.WHO[1] },
        "M-8-9A9 9 0 0 1 8-9L6-6A5 5 0 0 0 2-9V9A12 12 0 0 0 10 3L14 8A17 17 0 0 1-14 8L-10 3A12 12 0 0 0-2 9V-9A5 5 0 0 0-6-6Z",
        "#8a4a2c",
        "The boatyard",
      );
    // (those that lie together are drawn side by side)
    const lie = [{ x: HOME.x + BOATS.WHO[0], z: HOME.z + BOATS.WHO[1] }];
    if (!TOGETHER.visiting())
      for (const o of [H.boat, ...H.fleet]) {
        const q = { x: o.x, z: o.z };
        for (let k = 0; k < 6 && lie.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 118 * big); k++) q.x += 122 * big;
        lie.push(q);
        mark(q, SAIL[o.kind], "#5a3ea0", cap(BOATS.called(o.kind)));
      }
    if (SAVE.had("dragon") && !WYRM.up)
      mark(WYRM.b, "M-15 -4Q-7 -13 0 -3Q7 -13 15 -4Q7 -3 0 9Q-7 -3 -15 -4Z", "#7c3cc4", "The dragon");
    if (!mine && !touch)
      for (const q of SWIM.left())
        mark(
          q,
          "M-12 -7L-7 -12L0 -5L7 -12L12 -7L5 0L12 7L7 12L0 5L-7 12L-12 7L-5 0Z",
          "#e8a21c",
          "A chest on the sea floor",
          2.5,
        );
    const m = H.api.st.me;
    v.append(
      n("circle", { cx: m.x, cy: m.z, r: 34 * big, fill: "none", stroke: "#e8503c", "stroke-width": 8, class: "ping" }),
      n("circle", { cx: m.x, cy: m.z, r: 16 * big, fill: "#e8503c", stroke: "#fff7e8", "stroke-width": 6 }),
    );
    return v;
  };
  return { start: q => void (H = q), draw };
})();
