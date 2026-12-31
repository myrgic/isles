// The studio: where a character is made out of parts (forms.js). Whoever is being made stands on a little stage out at sea, as they will look in the game, and every choice is a picture of them with it. made.js opens it and takes back what comes of it; isles.js calls start, tick, drive, scene and eye. Nothing of it is in the save. Author: wingnut.
"use strict";
const STUDIO = (() => {
  const TAU = Math.PI * 2,
    HIGH = 20, // how tall they stand here, whatever they are in the game
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let H = null,
    A = null,
    T = 0,
    X = null, // what is being made: {q: the character as made.js has it, out: what to call at the end, b: their body, name: their model's, past, next: looks to go back and forward to, tab, keep: what the dice leave alone, ...}
    ui = null,
    n = 0,
    sun = [0.4, 0.8, 0.5];
  // ---- models. One for whoever stands there; one for each picture, gone again when it is taken
  const figure = (look, kit = PARTED, fine) => {
    const r = SHAPES.check(kit.build(look), fine);
    if (r.problems) return ((figure.why = r.problems), null);
    const G = r.built,
      name = "studio_" + ++n;
    HD_MONS[name] = G.D;
    MON_M[name] = { D: G.D, front: G.front, parts: G.parts };
    MON_FACE[name] = G.face;
    MON_STANCE[name] = G.D.stance;
    return { name, model: r.model };
  };
  const forget = name => {
    if (!name) return;
    for (const o of [HD_MONS, MON_M, MON_FACE, MON_STANCE]) delete o[name];
    A.forget(name);
  };

  // ---- the pages: [its name, a drawing for it, the parts on it, the sizes on it, how near one looks]
  const PAGES = {
    kind: ["Kind", '<path d="M12 20c-4 0-6-1.500-6-4s3-4 6-4 6 1.500 6 4-2 4-6 4zM6 11a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM18 11a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM10 8a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM15 8a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4z"/>'.replace(/500/g, "5"), [], [], "all"], // prettier-ignore
    start: ["People", '<path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16 11a2.5 2.5 0 1 0-1-4.8M16 14c3 0 5 2 5.5 5"/>', [], [], "all"], // prettier-ignore
    body: ["Body", '<path d="M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM7 10c2-1 8-1 10 0M9.5 10v5l-1 7M14.5 10v5l1 7"/>', ["coat"], ["heads", "legs", "arms", "shoulders", "chest", "waist", "belly", "hips", "limbs", "neck", "hands", "feet"], "all"], // prettier-ignore
    face: ["Face", '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 10v1M15.5 10v1M8 14.5c2 2.5 6 2.5 8 0"/>', ["eyes", "brows", "mouth", "muzzle", "face", "marks", "pair", "beard"], ["eyes", "apart", "low", "wide", "muzzle"], "head"], // prettier-ignore
    hair: ["Hair", '<path d="M5 20c-2-9 1-16 7-16s9 7 7 16M8 20v-8c4 0 6-1 7-3 1 2 1 3 1 5v6"/>', ["fringe", "back", "braid"], ["hair"], "head"], // prettier-ignore
    head: [
      "Head",
      '<path d="M3 16h18M6 16c0-7 2-10 6-10s6 3 6 10M12 6V3"/>',
      ["hat", "ears", "horns", "glasses"],
      ["ears"],
      "crown",
    ],
    clothes: ["Clothes", '<path d="M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-1 2-7 2-8 0z"/>', ["top", "print", "pattern", "jacket", "neck", "legs", "shoes", "gloves"], [], "all"], // prettier-ignore
    more: ["Extras", '<path d="M12 12c-6-8-10-4-9 0s5 4 9 0c6-8 10-4 9 0s-5 4-9 0zM12 12v8"/>', ["tail", "wings", "back2", "glow"], ["tail"], "back"], // prettier-ignore
    colours: ["Colours", '<path d="M12 21a9 9 0 1 1 9-9c0 3-2 4-4 4h-2c-2 0-2 2-1 3s0 2-2 2zM7.5 12v.1M10 8v.1M15 8v.1"/>', [], [], "all"], // prettier-ignore
    about: ["Name", '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', [], [], "all"],
  };
  // what a picture of a part shows: [the middle's height, how wide, which way they are turned], by how they measure
  const SHOT = {
    head: m => [m.b + 0.5 * m.h, 1.5 * m.h, -0.42],
    near: m => [m.b + 0.32 * m.h, 1.02 * m.h, -0.2],
    crown: m => [m.b + 0.72 * m.h, 2.05 * m.h, -0.42],
    nape: m => [m.b + 0.15 * m.h, 2.2 * m.h, -2.5],
    chest: m => [(m.yS + m.yH) / 2 + 0.02 * m.u, 1.75 * m.u, -0.4],
    neck: m => [m.yS, 1.3 * m.u, -0.25],
    legs: m => [m.yH * 0.52, Math.max(m.yH * 1.12, 1.3 * m.u), -0.45],
    shoes: m => [0.19 * m.u, 1.0 * m.u, -0.75],
    hands: m => [m.yH * 1.04, 1.5 * m.u, -0.5],
    all: m => [m.T * 0.53, m.T * 1.22, -0.42],
    rear: m => [m.yH * 1.25, m.T * 1.15, -2.45],
  };
  const SHOWN = { eyes: "near", brows: "near", mouth: "near", marks: "near", pair: "near", face: "head", muzzle: "head", beard: "head", fringe: "head", back: "nape", braid: "crown", hat: "crown", ears: "crown", horns: "crown", glasses: "near", top: "chest", print: "chest", pattern: "chest", jacket: "all", neck: "neck", legs: "legs", shoes: "shoes", gloves: "hands", coat: "all", tail: "rear", wings: "rear", back2: "rear", glow: "all" }; // prettier-ignore
  // (what can't be seen in the picture isn't built for it)
  const LESS = {
    legs: "none",
    shoes: "bare",
    jacket: "none",
    gloves: "none",
    tail: "none",
    wings: "none",
    back2: "none",
  };
  const forShot = (look, k) =>
    ["near", "head", "crown"].includes(SHOWN[k]) ? { ...look, part: { ...look.part, ...LESS, ...(SHOWN[k] === "near" ? { hat: "none", back: look.part.back === "none" ? "none" : "short" } : null) } } : look; // prettier-ignore
  const picture = (look, shot, px) => {
    const kit = X.kit,
      f = figure(look, kit, kit.tile);
    if (!f) return "";
    const [y, w, turn] = SHOT[shot](kit.measure(look)),
      now = [0, 40, 80, 120, 160].find(
        t => !A.monPose(f.name, { ph: 0, amp: 0, run: 0, t, id: 0, yaw: 0, fine: 1 }).shut,
      );
    let u = "";
    try {
      u = H.portrait({ name: f.name }, px, turn, now, [y, w]);
    } finally {
      forget(f.name);
    }
    return u;
  };

  // ---- the one on the stage
  const spot = () => {
    if (X.at) return X.at;
    // (open sea, with islands on the horizon and none near by)
    let best = null;
    for (let x = -1100; x <= 1100; x += 55)
      for (let z = -1100; z <= 1100; z += 55) {
        const d = Math.min(...H.isles.L.map(i => Math.hypot(i.x - x, i.z - z) - i.r));
        if (d > 230 && d < 520 && (!best || Math.abs(d - 330) < best[2])) best = [x, z, Math.abs(d - 330)];
      }
    return (X.at = best || [0, 1400, 0]);
  };
  const dressUp = fine => {
    const t0 = performance.now(),
      f = figure(X.look, X.kit, fine);
    X.due = 0;
    X.since = 0;
    X.cost = (performance.now() - t0) / 1000;
    // (only what was made whole is known to be good: rough, it may hold where the whole one doesn't)
    X.loose = !!fine;
    if (!f) return false;
    if (!fine) X.good = structuredClone(X.look);
    const [x, z] = spot(),
      was = X.b,
      b = A.being(f.name, x, z, HIGH);
    if (was) for (const k of ["ph", "amp", "act", "actK", "stop", "ways"]) b[k] = was[k];
    b.y = H.isles.SEA + 3;
    X.b = b;
    X.gone.push(X.name);
    X.name = f.name;
    X.model = f.model;
    return true;
  };
  // look: what they are to be. step: whether it is one to come back to (not each of a slider's)
  const change = (f, step = true, big) => {
    const was = structuredClone(X.look);
    f(X.look);
    X.look = X.kit.clean(X.look);
    if (same(was, X.look)) return;
    // (a body that takes a while to make is made in `tick`: roughly while a hand is on it, and whole once it rests)
    if (X.kit.rough) X.due = step ? 2 : Math.max(1, X.due);
    else if (!dressUp()) {
      X.look = was;
      dressUp();
      return;
    }
    if (step) {
      X.past.push(X.held || was);
      if (X.past.length > 60) X.past.shift();
      X.next = [];
      X.held = null;
    } else X.held = X.held || was;
    X.pop = big ? 1 : 0.5;
    if (big) SOUND.pop();
    stale(320);
    buttons();
  };
  const settleSlide = () => {
    if (!X || !X.held) return;
    X.past.push(X.held);
    X.held = null;
    X.next = [];
    if (X.kit.rough) X.due = 2;
    buttons();
  };
  const walkBack = (from, to) => {
    settleSlide();
    if (!from.length) return;
    to.push(X.look);
    X.look = from.pop();
    if (X.kit.rough) X.due = 2;
    else dressUp();
    X.pop = 0.5;
    SOUND.tap();
    page();
  };

  // ---- pictures, one at a time and only of what is on the screen, once the hand rests
  const stale = (ms = 0) => {
    if (!X) return;
    X.rest = ms / 1000;
    for (const t of X.tiles) t.due = true;
  };
  const oneTile = () => {
    if (X.rest > 0 || !X.tiles.length) return;
    const box = ui.page.getBoundingClientRect(),
      t = X.tiles.find(t => {
        if (!t.due) return false;
        const r = t.e.getBoundingClientRect();
        return (
          r.width &&
          r.bottom > box.top - 60 &&
          r.top < box.bottom + 60 &&
          r.right > box.left - 90 &&
          r.left < box.right + 90
        );
      });
    if (!t) return;
    t.due = false;
    const look = t.look(),
      k = JSON.stringify([t.shot, look]);
    if (t.was === k) return;
    t.was = k;
    const u = X.seen.get(k) || picture(look, t.shot, 88);
    if (X.seen.size > 260) X.seen.delete(X.seen.keys().next().value);
    X.seen.set(k, u);
    if (u) t.img.src = u;
  };

  // ---- the panel
  const el = (...a) => H.el(...a),
    act = (t, f, c = "", label) => {
      const b = el("button", c, t);
      b.type = "button";
      if (label) b.setAttribute("aria-label", label);
      b.onclick = f;
      return b;
    },
    svg = d => {
      const i = el("i", "");
      i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; // prettier-ignore
      return i;
    },
    icon = (d, f, label, c = "") => {
      const b = act("", f, "round " + c, label);
      b.title = label;
      b.append(svg(d));
      return b;
    };
  const DRAWN = {
    back: '<path d="M9 7 4 12l5 5M4 12h10c4 0 6 2 6 5"/>',
    on: '<path d="m15 7 5 5-5 5M20 12H10c-4 0-6 2-6 5"/>',
    dice: '<path d="M5 5h14v14H5zM9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1"/>',
    open: '<path d="M7 11V8a4 4 0 0 1 7.5-2M5 11h14v9H5z"/>',
    shut: '<path d="M8 11V8a4 4 0 0 1 8 0v3M5 11h14v9H5z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
  };
  const buttons = () => {
    if (!ui) return;
    ui.back.disabled = !X.past.length && !X.held;
    ui.on.disabled = !X.next.length;
  };
  // (whatever a lock holds, the dice leave alone)
  const lock = names => {
    const held = () => names.every(k => X.keep.has(k)),
      b = act("", () => {
        const h = held();
        for (const k of names) h ? X.keep.delete(k) : X.keep.add(k);
        SOUND.tap();
        show();
      }, "lock"); // prettier-ignore
    const show = () => {
      const h = held();
      b.replaceChildren(svg(h ? DRAWN.shut : DRAWN.open));
      b.setAttribute("aria-pressed", h);
      b.title = h ? "The dice leave this alone" : "The dice may change this";
      b.setAttribute("aria-label", b.title);
    };
    show();
    return b;
  };
  const tile = (label, shot, look, on, f) => {
    const img = el("img", ""),
      b = act("", () => {
        f();
        SOUND.tap();
      }, "tile"); // prettier-ignore
    img.alt = "";
    img.draggable = false;
    img.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
    b.append(img, el("span", "", label));
    b.setAttribute("aria-pressed", !!on);
    X.tiles.push({ e: b, img, shot, look, due: true, was: "" });
    return b;
  };
  const strip = (label, names, ...kids) => {
    const s = el("section", "pick", el("h3", "", label, ...(names ? [lock(names)] : [])));
    s.append(...kids);
    return s;
  };
  const partRow = k => {
    const row = el("div", "tiles");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", FORMS.PARTED[k]);
    for (const [v, t] of Object.entries(FORMS.PARTS[k])) {
      const b = tile(
        t,
        SHOWN[k],
        () => forShot({ ...X.look, part: { ...X.look.part, [k]: v } }, k),
        X.look.part[k] === v,
        () => {
          for (const o of row.children) o.setAttribute("aria-pressed", o === b);
          change(o => (o.part[k] = v), true, true);
          lookAt(k);
        },
      );
      row.append(b);
    }
    // (the one they have is in sight)
    requestAnimationFrame(() => {
      const on = row.querySelector("[aria-pressed=true]");
      if (on) row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.clientWidth / 2;
    });
    return strip(FORMS.PARTED[k], ["part." + k], row);
  };
  const slider = (k, label, v, a, b, step, f, hint) => {
    const i = el("input", ""),
      l = el("label", "slide", el("span", "", label, ...(hint ? [el("small", "", hint)] : [])), i);
    i.type = "range";
    [i.min, i.max, i.step, i.value] = [a, b, step, v];
    const full = () => i.style.setProperty("--at", ((i.value - a) / (b - a)) * 100 + "%");
    full();
    i.oninput = () => (full(), f(+i.value));
    i.onchange = settleSlide;
    return l;
  };
  const sizes = L =>
    L.length
      ? strip(
          "Sizes",
          L.map(k => "size." + k),
          ...L.filter(k => k !== "muzzle" || X.look.part.muzzle !== "none").map(k => {
            const [label, a, b, , hint] = FORMS.SIZES[k];
            return slider(
              k,
              label,
              X.look.size[k],
              a,
              b,
              0.01,
              v => (change(o => (o.size[k] = v), false), lookAt(k)),
              hint,
            );
          }),
        )
      : null;
  const colourRow = (k, label) => {
    const i = el("input", ""),
      dots = el("div", "dots"),
      has = v => X.look.colour[k] === v,
      L = k === "skin" ? FORMS.SKINS : k === "hair" || k === "tips" ? FORMS.HAIRS : ["#ffffff", "#f8e8d0", "#ffd864", "#ff9c4c", "#f0607c", "#ff9cc8", "#a878f0", "#5c6cc8", "#5cb8f0", "#48d0b8", "#7cb86c", "#8c5c3c", "#5c4870", "#2c2840"]; // prettier-ignore
    i.type = "color";
    i.value = X.look.colour[k];
    i.setAttribute("aria-label", label);
    const put = (v, step) => {
      change(o => {
        o.colour[k] = v;
        // (the hair underneath goes with the hair)
        if (k === "hair" && !X.keep.has("colour.tips")) o.colour.tips = FORMS.tipsOf(v);
      }, step); // prettier-ignore
      i.value = v;
      for (const d of dots.children) d.setAttribute("aria-pressed", has(d.dataset.c));
    };
    i.oninput = () => put(i.value, false);
    i.onchange = settleSlide;
    for (const v of L) {
      const d = act("", () => (put(v, true), SOUND.tap()), "dot", label + " " + v);
      d.dataset.c = v;
      d.style.background = v;
      d.setAttribute("aria-pressed", has(v));
      dots.append(d);
    }
    return el("div", "hue", el("label", "own", i, el("span", "", label)), dots, lock(["colour." + k]));
  };
  const builds = () =>
    el(
      "div",
      "tiles",
      ...Object.entries(FORMS.START).map(([k, s]) =>
        tile(
          s.name,
          "all",
          () => FORMS.start(k, X.look),
          false,
          () => change(o => Object.assign(o, FORMS.start(k, o)), true, true),
        ),
      ),
    );
  const PAGE = {
    kind: () => {
      const of = person => Object.entries(FORMS.KINDS).filter(([, K]) => !!K.person === person),
        some = L =>
          el(
            "div",
            "tiles wrap",
            ...L.map(([id, K]) =>
              tile(
                K.name,
                "head",
                () => forShot(FORMS.become(X.look, id), "face"),
                false,
                () => {
                  change(o => Object.assign(o, FORMS.become(o, id)), true, true);
                  pose("wave");
                },
              ),
            ),
          );
      return [
        strip("Animals", null, some(of(false))),
        strip("People", null, some(of(true))),
        strip("Build", null, builds()),
      ];
    },
    start: () => [
      strip(
        "Begin with somebody",
        null,
        el(
          "div",
          "tiles wrap",
          ...Object.entries(FORMS.CAST).map(([k, s]) =>
            tile(
              s.name,
              "all",
              () => FORMS.start(k),
              false,
              () => {
                change(o => Object.assign(o, FORMS.start(k)), true, true);
                if (!X.q.name || X.lent) ((X.q.name = X.lent = s.name), (ui.name.value = s.name));
                pose("wave");
              },
            ),
          ),
        ),
      ),
    ],
    colours: () => {
      const text = JSON.stringify(FORMS.build(X.look).colours),
        used = Object.entries(FORMS.COLOURS).filter(([k]) => text.includes('"' + k + '"'));
      return [
        strip(
          "Clothes that go together",
          null,
          el(
            "div",
            "sets",
            ...FORMS.DRESS.map(D => {
              const b = act("", () => {
                change(o => ["top", "trim", "jacket", "legs", "shoes", "soles", "hat"].forEach((k, i) => (o.colour[k] = D[i])), true, true); // prettier-ignore
                page(true);
              }, "set", "Clothes in " + D.slice(0, 3).join(", ")); // prettier-ignore
              for (const v of D.slice(0, 5)) {
                const i = el("i", "");
                i.style.background = v;
                b.append(i);
              }
              return b;
            }),
          ),
        ),
        strip("One by one", null, ...used.map(([k, [label]]) => colourRow(k, label))),
      ];
    },
    about: () => X.out.about(X.q),
  };
  const page = stay => {
    if (!ui) return;
    const PAGES = X.kit.pages,
      PAGE = X.kit.page,
      [, , parts, L] = PAGES[X.tab],
      top = stay ? ui.page.scrollTop : 0;
    X.tiles = [];
    ui.page.replaceChildren(
      ...(PAGE[X.tab] ? PAGE[X.tab]() : []),
      ...(X.tab === "body" ? [walks()] : []),
      ...parts.map(partRow),
      ...[sizes(L)].filter(Boolean),
      ...(X.tab === "body" ? [tallness()] : []),
    );
    ui.page.scrollTop = top;
    for (const b of ui.tabs.children) {
      const on = b.dataset.k === X.tab;
      b.setAttribute("aria-pressed", on);
      if (on)
        ui.tabs.scrollTo({ left: b.offsetLeft - ui.tabs.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" });
    }
    X.view = PAGES[X.tab][4];
    X.near = null;
    buttons();
  };
  const tallness = () =>
    strip(
      "In the game",
      null,
      slider("tall", "How tall", X.q.tall, 8, 26, 1, v => (X.q.tall = v)),
    );
  const walks = () => {
    const g = el("div", "seg");
    for (const [k, t] of Object.entries(FORMS.WALKS)) {
      const b = act(t, () => {
        for (const o of g.children) o.setAttribute("aria-pressed", o === b);
        change(o => (o.walk = k));
        pose("walk");
      });
      b.setAttribute("aria-pressed", X.look.walk === k);
      g.append(b);
    }
    return strip("How they walk", null, g);
  };
  // the eye goes to what is being changed, for a while
  const lookAt = k => {
    const v = { shoes: "feet", feet: "feet", legs: "low", tail: "back", wings: "back", back2: "back", back: X.tab === "hair" ? "nape" : null, top: "trunk", print: "trunk", neck: "trunk", chest: "trunk", waist: "trunk", belly: "trunk", hat: "crown", ears: "crown", horns: "crown", glasses: "head" }[k]; // prettier-ignore
    X.near = v ? { v, t: v === "nape" ? 3.2 : 4 } : null;
  };
  const pose = k => {
    X.pose = k === X.pose && k !== "wave" ? "" : k;
    X.posed = 0;
    const b = X.b;
    b.act = "";
    b.actK = 0;
    if (ui) for (const e of ui.poses.children) e.setAttribute("aria-pressed", e.dataset.k === X.pose);
  };
  const POSES = [["", "Stand"], ["walk", "Walk"], ["run", "Run"], ["wave", "Wave"], ["cheer", "Cheer"], ["dance", "Dance"], ["sit", "Sit"], ["flex", "Flex"], ["sleep", "Sleep"]]; // prettier-ignore
  const build = () => {
    const name = el("input", "");
    name.maxLength = 16;
    name.placeholder = "Their name";
    name.value = X.q.name;
    name.setAttribute("aria-label", "Their name");
    name.oninput = () => ((X.q.name = name.value), (X.lent = ""));
    // (a name is typed, and doesn't walk anybody about)
    name.onkeydown = e => {
      e.stopPropagation();
      if (e.key === "Enter") name.blur();
    };
    ui = {
      name,
      back: icon(DRAWN.back, () => (X.held ? settleSlide() : 0, walkBack(X.past, X.next)), "Undo"),
      on: icon(DRAWN.on, () => walkBack(X.next, X.past), "Do it again"),
      dice: icon(DRAWN.dice, () => {
        change(o => Object.assign(o, X.kit.chance(Math.random, o, [...X.keep])), true, true);
        X.goal = Math.round(X.spin / TAU) * TAU + TAU; // (once round, and they face you)
        page(true);
      }, "Surprise me", "dice"), // prettier-ignore
      tabs: el("div", "tabs"),
      page: el("div", "page"),
      poses: el("div", "poses"),
      me: el("input", ""),
    };
    ui.tabs.setAttribute("role", "group");
    ui.tabs.setAttribute("aria-label", "What to change");
    for (const [k, [t, d]] of Object.entries(X.kit.pages)) {
      const b = act("", () => {
        if (X.tab === k) return;
        X.tab = k;
        SOUND.tap();
        page();
      }); // prettier-ignore
      b.dataset.k = k;
      b.append(svg(d), el("span", "", t));
      ui.tabs.append(b);
    }
    for (const [k, t] of POSES) {
      const b = act(t, () => (pose(k), SOUND.tap()));
      b.dataset.k = k;
      b.setAttribute("aria-pressed", k === X.pose);
      ui.poses.append(b);
    }
    ui.me.type = "checkbox";
    ui.me.checked = !!X.asMe;
    const go = act(X.was ? "Keep the changes" : "Move them in", () => finish(true), "go"),
      leave = icon(DRAWN.x, () => {
        if ((X.past.length || X.held) && !leave.dataset.sure) {
          leave.dataset.sure = 1;
          H.toast("Once more, and what you made is gone.", "Leave?");
          setTimeout(() => delete leave.dataset.sure, 3500);
          return;
        }
        finish(false);
      }, "Leave without keeping"); // prettier-ignore
    ui.root = el(
      "div",
      "studio",
      el("div", "crown", leave, name, ui.back, ui.on, ...(X.kit.chance ? [ui.dice] : [])),
      ui.tabs,
      ui.page,
      el("div", "end", el("label", "me", ui.me, el("span", "", "Play as them")), go),
    );
    ui.over = el("div", "studio-poses", ui.poses);
    ui.root.id = "studio";
    // (what is done here isn't done to the game behind)
    for (const e of ["pointerdown", "touchstart", "wheel", "keydown"])
      ui.root.addEventListener(e, v => v.stopPropagation(), { passive: true });
    ui.root.addEventListener("keydown", e => {
      if (e.key === "Escape") leave.click();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z")
        (e.preventDefault(), (e.shiftKey ? ui.on : ui.back).click());
    });
    // (a controller goes about in here as it does in the book, and its button for going back is this: area.js, inBook)
    ui.root.addEventListener("cancel", e => (e.preventDefault(), leave.click()));
    document.body.append(ui.root, ui.over);
    page();
  };

  // ---- open(q: a character as made.js has it, with its look; was: the id of whoever they were; out: {done(q, me), left(), about(q)})
  // kit: what is made here, and with which pages. Ours are the parts of forms.js; easel.js brings another
  const PARTED = {
    build: q => FORMS.build(q),
    clean: q => FORMS.clean(q),
    measure: q => FORMS.measure(q),
    chance: (...a) => FORMS.chance(...a),
    look: q => q.look,
    seal: (look, model) => ({ look, model, pal: {} }),
    first: was => (was ? "face" : "kind"),
    pages: PAGES,
    page: PAGE,
  };
  const open = (q, was, out, kit = PARTED) => {
    if (X) shut();
    q = structuredClone(q);
    X = { q, was, out, kit, due: 0, since: 0, cost: 0, look: kit.clean(kit.look(q)), b: null, name: "", gone: [], past: [], next: [], held: null, keep: new Set(), tiles: [], seen: new Map(), tab: kit.first(was), view: "all", near: null, spin: 0, goal: undefined, tilt: 0, zoom: 1, pose: "", pop: 0, rest: 0, lent: "", asMe: false, yaw0: A.st.yaw, pitch0: A.st.pitch, zoom0: A.st.zoom, veil: 1 }; // prettier-ignore
    if (!dressUp()) {
      X = null;
      return false;
    }
    document.body.classList.add("in-studio");
    build();
    pose("wave");
    SOUND.whoosh();
    return true;
  };
  const shut = () => {
    if (!X) return;
    const q = X;
    X = null;
    if (ui) (ui.root.remove(), ui.over.remove());
    ui = null;
    document.body.classList.remove("in-studio");
    [A.st.yaw, A.st.pitch, A.st.zoom] = [q.yaw0, q.pitch0, q.zoom0];
    for (const k of [...q.gone, q.name]) forget(k);
  };
  const finish = keep => {
    settleSlide();
    if (keep && !firm()) return;
    const { q, look, model, out, kit } = X,
      me = ui.me.checked;
    shut();
    if (keep) out.done(Object.assign(q, kit.seal(look, model)), me);
    else out.left();
  };

  // a body that is due, for a kit that takes its time. Roughly, and no oftener than leaves the hand free; or whole
  const making = now => {
    const whole = now || X.due === 2;
    if (!whole && X.since < X.cost * 1.5) return true;
    // (while a hand is on it nothing is taken back: whether it can be made is settled when it rests)
    if (dressUp(whole ? undefined : X.kit.rough) || !whole) return true;
    const why = (figure.why || [""])[0];
    // (it can't be made: as they were when it last could)
    X.look = structuredClone(X.good);
    if (X.past.length && same(X.past.at(-1), X.look)) X.past.pop();
    dressUp();
    H.toast(why, "That can't be made");
    page(true);
    return false;
  };
  // is whoever stands there made whole, so that they can be kept? If not they are now; false if that couldn't be
  const firm = () => !(X.due || X.loose) || making(true);
  // ---- every moment
  const tick = dt => {
    T += dt;
    if (!X) return;
    X.rest -= dt;
    X.since += dt;
    if (X.due) making();
    // (whoever they were a moment ago is let go once nothing draws them any more)
    if (X.gone.length > 1) forget(X.gone.shift());
    const b = X.b;
    X.pop = Math.max(0, X.pop - dt * 3.2);
    X.posed += dt;
    const go = X.pose === "walk" ? 1 : X.pose === "run" ? 1 : 0;
    b.amp += (go - b.amp) * Math.min(1, dt * 7);
    b.run += ((X.pose === "run" ? 1 : 0) - b.run) * Math.min(1, dt * 7);
    b.ph += dt * (7.2 + 4 * b.run) * b.amp;
    const k = go ? "" : X.pose;
    if (k && b.act !== k) ((b.act = k), (b.actK = 0));
    b.stop = false;
    b.actK = k ? Math.min(1, b.actK + dt * 4) : Math.max(0, b.actK - dt * 4);
    if (!k && !b.actK) b.act = "";
    // (a wave is a wave, and then they stand)
    if (X.pose === "wave" && X.posed > 2.4) {
      X.pose = "";
      if (ui) for (const e of ui.poses.children) e.setAttribute("aria-pressed", e.dataset.k === "");
    }
    if (X.near && (X.near.t -= dt) < 0) X.near = null;
    if (X.goal !== undefined) {
      X.spin = Math.min(X.goal, X.spin + dt * 9);
      if (X.spin >= X.goal) X.goal = undefined;
    }
  };
  // (the pictures are taken just before the game draws itself: they use its canvas)
  const drive = () => {
    if (!X) return false;
    const st = A.st,
      m = st.me,
      dy = A.turn(st.yaw - X.yaw0),
      dp = st.pitch - X.pitch0;
    X.spin -= dy * 1.25;
    X.tilt = clamp(X.tilt + dp * 0.8, -0.25, 0.7);
    X.zoom = clamp((X.zoom * st.zoom) / X.zoom0, 0.55, 1.7);
    if (dy) X.goal = undefined;
    [st.yaw, st.pitch, st.zoom] = [X.yaw0, X.pitch0, X.zoom0];
    m.v = 0;
    m.amp = 0;
    oneTile();
    return true;
  };
  const VIEW = {
    // [how high the middle is, how much is to be seen, which way they are turned], in their own height
    all: () => [0.54, 1.42, 0],
    head: m => [(m.b + 0.5 * m.h) / m.T, (1.75 * m.h) / m.T, 0],
    crown: m => [(m.b + 0.68 * m.h) / m.T, (2.3 * m.h) / m.T, 0],
    nape: m => [(m.b + 0.3 * m.h) / m.T, (2.3 * m.h) / m.T, 2.5],
    trunk: m => [(m.yS + m.yH) / 2 / m.T, (2.3 * m.u) / m.T, 0],
    low: m => [(m.yH * 0.6) / m.T, (1.5 * m.yH) / m.T, 0],
    feet: m => [(0.25 * m.u) / m.T, (1.5 * m.u) / m.T, 0.5],
    back: () => [0.5, 1.35, 2.5],
  };
  const eye = () => {
    if (!X) return null;
    const dt = Math.min(0.1, Math.max(0, T - (X.et === undefined ? T : X.et))),
      [x, z] = spot(),
      m = X.kit.measure(X.look),
      v = X.near ? X.near.v : X.view,
      [mid, see, face] = VIEW[v](m),
      k = X.et === undefined ? 1 : 1 - Math.exp(-dt * 5.5);
    X.et = T;
    X.mid = X.mid === undefined ? mid : X.mid + (mid - X.mid) * k;
    X.see = X.see === undefined ? see : X.see + (see - X.see) * k;
    X.face = X.face === undefined ? face : X.face + (face - X.face) * k;
    // the part of the window that the panel leaves free: they stand in the middle of that
    const r = ui ? ui.root.getBoundingClientRect() : { top: innerHeight, left: innerWidth, width: 0 },
      tall = r.width > innerWidth * 0.8,
      w = tall ? innerWidth : r.left,
      h = tall ? r.top - 58 : innerHeight, // (and what is written on the row of poses)
      fov = 0.5,
      half = Math.tan(fov / 2),
      asp = innerWidth / innerHeight,
      need = X.see * HIGH * X.zoom, // how high a piece of the world has to fit in there
      d = Math.max(
        need / (2 * half * (h / innerHeight)),
        (need * (X.near || X.view !== "all" ? 0.6 : 0.56)) / (2 * half * asp * (w / innerWidth)),
      ),
      // (from the side the sun is on, so that a face is never in its own shade)
      a = Math.atan2(sun[0], sun[2]) - 0.62,
      p = 0.1 + X.tilt,
      f = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)],
      R = [Math.cos(a), 0, -Math.sin(a)],
      U = [-Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p)],
      ox = (1 - w / innerWidth) * d * half * asp,
      oy = -(1 - h / innerHeight) * d * half,
      c = [x, X.b.y + X.mid * HIGH, z].map((q, i) => q + R[i] * ox + U[i] * oy);
    X.a = a;
    return { eye: c.map((q, i) => q + f[i] * d), to: c, fov, focus: d };
  };
  const scene = (s, o) => {
    if (s.env && s.env.sun) sun = s.env.sun;
    if (!X || !X.b) return;
    const V = A.b3,
      [x, z] = spot(),
      b = X.b,
      sway = Math.sin(T * 0.9) * 0.18,
      a = X.a || 0;
    b.x = x;
    b.z = z;
    b.y = H.isles.SEA + 3.4 + sway;
    b.yaw = b.want = a + X.spin + (X.face || 0);
    s.mons.length = 0;
    s.mons.push(H.thing("stage", "a_stage", V.trs([x, H.isles.SEA + 2.7 + sway, z], a, [1, 1, 1], Math.sin(T * 0.7) * 0.006, Math.sin(T * 0.53) * 0.006))); // prettier-ignore
    const m = A.bodyOf(b),
      p = 1 + 0.035 * Math.sin(X.pop * Math.PI) * (X.pop > 0 ? 1 : 0);
    m.M = V.mm(m.M, V.trs([0, 0, 0], 0, [2 - p, p, 2 - p]));
    s.mons.push(m);
    s.hole = null;
    // their own light, for whoever makes somebody by night
    const night = HOURS.blend({ day: 0, eve: 0, dusk: 0.45, night: 1 });
    if (night) {
      const f = [Math.sin(a), Math.cos(a)];
      o.lamp([x + f[0] * 16 + f[1] * 8, b.y + 20, z + f[1] * 16 - f[0] * 8], 46, [1, 0.94, 0.84], 0.8 * night);
      o.lamp([x - f[0] * 12, b.y + 17, z - f[1] * 12], 30, [1, 0.8, 0.5], 0.6 * night);
    }
    if (X.pop > 0.55)
      for (let i = 0; i < 10; i++) {
        const q = i * 2.4 + X.past.length,
          r = 7 + (1 - X.pop) * 9;
        o.dot([x + Math.cos(q) * r, b.y + 5 + ((i * 7) % 15), z + Math.sin(q) * r], 0.7, [1, 0.92, 0.6], X.pop, {
          s: 2,
          add: 0.7,
        });
      }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    open,
    shut,
    tick,
    drive,
    eye,
    scene,
    figure,
    // (for a kit's own pages)
    tools: { change, settle: settleSlide, firm: () => !X || firm(), page, pose, strip, slider, tile, act, icon, svg, walks, tallness, look: v => (X.near = v ? { v, t: 4 } : null) }, // prettier-ignore
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
  };
})();
