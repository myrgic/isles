// The plotting room, for whoever has Developer mode on: the releases behind us, what has been told of since, and the ideas ahead. It draws what the page has with it anyway (NEWS, the notices, ROADMAP), so it is the same for everybody and asks nobody for anything.
//   PLOTROOM.start(h), .page(p)     isles.js
// It shows and it proposes, and does neither for good: an idea one picks becomes a text to hand to somebody, and who may change the game is settled where the game is kept. What is only known there (pull requests, branches, what the next release would hold) is in the plotting room of the dev builds page (area/dev-plotroom.js), and never in here: this page is public and that repository isn't. Author: Cog.
"use strict";
const PLOTROOM = (() => {
  let H = null,
    at = null; // the waypoint that is looked at: a version, or "since"
  const SVG = "http://www.w3.org/2000/svg",
    day = d => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "long" });
  // the releases, the oldest first, and what was told of up to each of them
  const course = () => {
    const L = NOTICES.all().reverse(),
      way = [];
    let since = [];
    for (const n of L)
      if (n.release) {
        way.push({ id: n.release, n, with: since });
        since = [];
      } else since.push(n);
    return { way, since };
  };
  // (an idea leans on others. Those that are in the game already are no hindrance)
  const waits = q => (q.after || []).filter(a => ROADMAP.ideas.some(i => i.name === a));
  const brief = q =>
    [
      "I'd like to take on an idea from the roadmap of Myrgic Isles: " + q.name + ".",
      "",
      "What it is: " + q.say,
      ...(q.has ? ["There already: " + q.has] : []),
      ...(q.after ? ["Leans on: " + q.after.join(", ") + "."] : []),
      "",
      "Look at what is there first, begin with the smallest part somebody could play with, and show it before going on. Whoever looks after the game decides whether it goes in.",
      "",
      "Roadmap: " + q.name,
    ].join("\n");

  const chart = ({ way, since }, pick) => {
    const e = document.createElementNS(SVG, "svg"),
      put = (tag, o, text) => {
        const q = document.createElementNS(SVG, tag);
        for (const k in o) q.setAttribute(k, o[k]);
        if (text != null) q.textContent = text;
        e.append(q);
        return q;
      },
      L = [...way.slice(-4).map(w => [w.id, "v" + w.id, w.with.length]), ["since", "Here", since.length]],
      X = i => 34 + (i * 210) / Math.max(1, L.length - 1),
      Y = i => 92 - i * 7 + (i % 2) * 16;
    e.setAttribute("viewBox", "0 0 360 150");
    e.setAttribute("aria-hidden", "true"); // (the row of buttons below says the same)
    for (const y of [30, 74, 122]) put("path", { class: "swell", d: `M0 ${y}q45-12 90 0t90 0 90 0 90 0` });
    const ahead = ROADMAP.ideas.filter(q => !waits(q).length).length,
      x = X(L.length - 1),
      y = Y(L.length - 1);
    for (const [dx, dy] of [
      [74, -44],
      [82, -6],
      [70, 34],
    ])
      put("path", { class: "ahead", d: `M${x} ${y}q${dx / 2} ${dy / 5} ${dx} ${dy}` });
    put("path", { class: "wake", d: "M" + L.map((_, i) => X(i) + " " + Y(i)).join("L") });
    L.forEach(([id, name], i) => {
      const c = put("circle", { cx: X(i), cy: Y(i), r: id === at ? 11 : 7, class: id === at ? "on" : "" });
      c.onclick = () => pick(id);
      put("text", { x: X(i), y: Y(i) + (i % 2 ? 28 : -17), "text-anchor": "middle" }, name);
    });
    put("text", { x: 352, y: 142, "text-anchor": "end", class: "dim" }, ahead + " ideas free to begin");
    return e;
  };

  const page = p => {
    const el = H.el;
    if (!DEV.on) return p.append(el("p", "", "This opens with Developer mode, in Settings."));
    const c = course(),
      map = el("div", "plotmap"),
      row = el("div", "seg plotway"),
      now = el("div", "plotnow");
    if (at !== "since" && !c.way.some(w => w.id === at))
      at = c.since.length || !c.way.length ? "since" : c.way.at(-1).id;
    row.role = "group";
    row.setAttribute("aria-label", "Where on the way");
    now.setAttribute("aria-live", "polite");
    const list = L =>
      el("ul", "plotlist", ...L.map(n => el("li", "", el("b", "", n.title), el("small", "", " " + day(n.date)))));
    const draw = () => {
      map.replaceChildren(chart(c, pick));
      for (const b of row.children) b.setAttribute("aria-pressed", b.dataset.k === at);
      const w = c.way.find(w => w.id === at),
        L = w ? w.with : c.since;
      now.replaceChildren(
        el("h3", "", w ? w.n.title : "Since the last release"),
        el(
          "p",
          "dim",
          w
            ? day(w.n.date) + ". " + (L.length ? "New on the way there:" : "Nothing more to tell of on the way there.")
            : L.length
              ? "What this page (" + H.version + ") tells of since then:"
              : "Nothing yet. This page is " + H.version + ".",
        ),
        list([...L].reverse()),
      );
    };
    const pick = id => {
      at = id;
      draw();
    };
    for (const [k, t] of [...c.way.slice(-4).map(w => [w.id, w.id]), ["since", "Since"]]) {
      const b = el("button", "", t);
      b.dataset.k = k;
      b.onclick = () => pick(k);
      row.append(b);
    }
    draw();
    const idea = q => {
      const b = el("button", "", "Take it on"),
        box = el("textarea", ""),
        w = waits(q);
      box.hidden = box.readOnly = true;
      box.value = brief(q);
      box.setAttribute("aria-label", "What to hand over");
      b.onclick = async () => {
        box.hidden = false;
        box.select();
        try {
          await navigator.clipboard.writeText(box.value);
          b.textContent = "Copied: hand it to whoever does it";
        } catch (e) {
          b.textContent = "Copy this and hand it over";
        }
      };
      return el(
        "section",
        "it",
        el("h3", "", q.name),
        el("p", "", q.say),
        w.length ? el("p", "", el("b", "", "Waits for: "), w.join(", ") + ".") : null,
        b,
        box,
      );
    };
    const free = ROADMAP.ideas.filter(q => !waits(q).length),
      later = ROADMAP.ideas.filter(q => waits(q).length),
      news = el("button", "", "All that is new");
    news.onclick = () => H.show("news");
    p.append(
      el(
        "p",
        "dim",
        "Where the isles have been, and where they might go. It only shows: nothing here changes the game.",
      ),
      map,
      row,
      now,
      el("div", "row", news),
      el("h3", "", "Ahead: nothing in the way"),
      el("div", "plans", ...free.map(idea)),
      ...(later.length ? [el("h3", "", "Further out"), el("div", "plans", ...later.map(idea))] : []),
    );
  };
  return {
    start: h => {
      H = h;
      DEV.command("plot", {
        say: "opens the plotting room: the releases behind us and the ideas ahead",
        run: () => (H.show("plotroom"), "There it is."),
      });
    },
    page,
  };
})();
