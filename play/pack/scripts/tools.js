// The tools of Developer mode: a page of cards beside the log and the console, each to be folded open, with switches and buttons for what one tries things out with. Get about, stop the time, any hour of the day, the storm where one stands, whoever is about, things and critters to have, and parts of the picture left out. The way of it (what goes on in a row at the top, then cards) is that of the debug drawer in oracles-web.
//   TOOLS.start(h)   isles.js, before anything of it is drawn
//   TOOLS.page()     the element, for panel.js; TOOLS.show(on): whether it is looked at
//   TOOLS.scene(s, out)   each picture, when all is in it that is to be
// Whatever a button does is a command as well (DEV.command, log.js), so it can be typed, is in the log, and is refused on a visit as the others are. A new one: a command here or in the file it is about, and a button in CARDS. Nothing here writes to the save but `give`, `critter` and `once`. Author: wingnut.
"use strict";
const TOOLS = (() => {
  const LAYERS = { people: "People", things: "Things", sparks: "Sparks, rain", clouds: "Clouds" },
    RATES = [0.25, 0.5, 1, 2, 4],
    R = 14, // the red dots reach so many of them to each side
    GAP = 2.6;
  let H = null,
    A = null,
    root = null,
    looked = 0, // the timer, while it is looked at
    hidden = {},
    walls = false,
    rate = 1,
    at = 0, // which of the dots is asked about next
    spot = [null, null],
    now = "You"; // the card a phone shows
  const small = matchMedia("(max-width:560px),(max-height:480px)"),
    grid = new Map(),
    open = new Set(["You", "Go to"]);

  const me = () => A.st.me,
    fits = () => {
      if (H.fair()) throw new Error("Not where you play with others.");
    },
    alone = () => {
      fits();
      if (TOGETHER.people.size) throw new Error("Not while friends are over: it would stop them too.");
    },
    num = (t, lo, hi, what) => {
      const n = Number(t);
      if (t === undefined || t === "" || !(n >= lo && n <= hi))
        throw new Error(what + " is a number from " + lo + " to " + hi + ".");
      return n;
    },
    flag = (t, now) => {
      if (t !== undefined && t !== "on" && t !== "off") throw new Error("Say on or off.");
      return t === undefined ? !now : t === "on";
    };

  // ---- whoever is about, the nearest first. Not friends who are over: they are where their own page says
  const about = () => {
    const theirs = new Set([...TOGETHER.people.values()].map(p => p.b)),
      m = me();
    return A.st.herd
      .filter(b => !theirs.has(b))
      .map(b => ({ b, d: Math.hypot(b.x - m.x, b.z - m.z), name: H.nameOf(b) }))
      .sort((p, q) => p.d - q.d);
  };
  const who = n => {
    const q = about().find(q => q.name.toLowerCase().startsWith(n.toLowerCase()));
    if (!n || !q) throw new Error("Nobody called " + (n || "that") + " is about.");
    return q;
  };

  const commands = () => {
    const { command } = DEV;
    command("ghost", {
      use: "[on | off]",
      say: "you walk through walls, trees and cliffs",
      home: true,
      run: ([v]) => {
        fits();
        if (H.busy()) throw new Error("Get off first: on foot, and on the isles.");
        const on = flag(v, me().ghost);
        for (const b of [me(), ...A.st.herd]) b.ghost = false;
        me().ghost = on;
        if (!on) A.settleIn(me());
        return on ? "Nothing is in your way." : "You bump into things again.";
      },
    });
    command("unstuck", {
      say: "sets you down at the nearest place where one can stand",
      home: true,
      run: () => {
        if (H.busy()) throw new Error("Get off first: on foot, and on the isles.");
        A.settleIn(me());
        return "There you are.";
      },
    });
    command("spot", {
      use: "keep | back [1 | 2]",
      say: "remembers where you stand and which way you look, and takes you back there. Till the page is loaded again",
      home: true,
      run: ([what, n = "1"]) => {
        const i = num(n, 1, 2, "Which") - 1,
          st = A.st;
        if (what === "keep") {
          spot[i] = [me().x, me().z, st.yaw, st.pitch, st.zoom];
          return "Kept as " + (i + 1) + ".";
        }
        if (what !== "back") throw new Error("Say keep or back.");
        if (!spot[i]) throw new Error("Nothing is kept as " + (i + 1) + " yet.");
        if (H.busy()) throw new Error("Get off first: on foot, and on the isles.");
        const [x, z, yaw, pitch, zoom] = spot[i];
        H.stand(x, z);
        Object.assign(st, { yaw, pitch, zoom });
        return "Back at " + (i + 1) + ".";
      },
    });
    command("time", {
      use: "stop | go | step [PICTURES] | TIMES",
      say: "stops the isles, lets them go on by so many pictures, or makes them go 0.25 to 4 times as fast",
      home: true,
      run: ([v, n = "1"]) => {
        if (v === "go") pace(1);
        else {
          alone();
          if (v === "stop") pace(0);
          else if (v === "step") {
            pace(0);
            A.st.steps = Math.round(num(n, 1, 600, "PICTURES"));
          } else pace(num(v, 0.25, 4, "TIMES"));
        }
        return rate === 0 ? "Stopped at " + A.now().toFixed(2) + " s." : "Time goes " + rate + " times as fast.";
      },
    });
    command("clock", {
      use: "HOUR | real",
      say: "makes it that hour, 0 to 24 (13.5 is half past one), and it stays so",
      home: true,
      run: ([v]) => {
        const h = v === "real" ? null : num(v, 0, 24, "HOUR") % 24;
        H.clock(h);
        return h === null ? "As the clock has it." : "It is " + words(h) + ".";
      },
    });
    command("storm", {
      use: "here | away | real | strike",
      say: "the storm over you, on the other side of the sea, or on its way as ever; or one flash of lightning",
      run: ([v]) => {
        const m = me();
        if (v === "strike") {
          const x = m.x - Math.sin(A.st.yaw) * 90,
            z = m.z - Math.cos(A.st.yaw) * 90;
          CLOUDS.strike(x, z, Math.max(H.isles.h(x, z), H.isles.SEA));
          SOUND.thunder(0.8);
          return "There!";
        }
        if (!["here", "away", "real"].includes(v)) throw new Error("Say here, away, real or strike.");
        CLOUDS.park(v === "here" ? [m.x, m.z] : v === "away" ? [m.x + 4000, m.z] : null);
        return v === "here" ? "Here it comes." : v === "away" ? "Gone." : "On its way.";
      },
    });
    command("loom", {
      use: "WHO [RED GREEN BLUE] | flash | off",
      say: "a cloud that looks like that one, before you, with lightning in it of that colour (0 to 255 each) or their own; flash: now; off: as ever",
      run: ([v, ...c]) => {
        if (v === "flash") return (LOOMS.flash(), "There!");
        if (v === "off") return (LOOMS.show(), "As ever.");
        const n = String(v || "").toLowerCase();
        if (!LOOMS.known(n)) throw new Error("Nobody of that name: vroku, wingnut, rook ...");
        LOOMS.show(n, c.length === 3 ? c.map(q => (num(q, 0, 255, "a colour") / 255) * 1.8) : null);
        LOOMS.flash();
        return "Look up.";
      },
    });
    command("who", {
      say: "who is about, how far off, and what they do",
      run: () =>
        about()
          .slice(0, 20)
          .map(q => q.name + ", " + Math.round(q.d) + " steps" + (q.b.act ? ", " + q.b.act : "")),
    });
    command("bring", {
      use: "WHO",
      say: "whoever is about comes to stand beside you",
      home: true,
      run: a => {
        const { b, name } = who(a.join(" ")),
          m = me();
        if (H.busy()) throw new Error("Get off first: on foot, and on the isles.");
        if (b.deck || b.rider) throw new Error(name + " is aboard.");
        H.calm(b);
        b.act = "";
        b.actK = 0;
        b.x = m.x + Math.sin(m.yaw + 0.6) * 10;
        b.z = m.z + Math.cos(m.yaw + 0.6) * 10;
        // (or whoever sends them anywhere has them walk to the landing stage of the island they came from)
        b.isle = H.isles.at(m.x, m.z, 1.8) || b.isle;
        A.settleIn(b);
        return name + " is here.";
      },
    });
    command("visit", {
      use: "WHO",
      say: "takes you to somebody who is about",
      home: true,
      run: a => {
        if (H.busy()) throw new Error("Get off first: on foot, and on the isles.");
        const { b, name } = who(a.join(" "));
        H.stand(b.x + Math.sin(b.yaw) * 9, b.z + Math.cos(b.yaw) * 9);
        return "Beside " + name + ".";
      },
    });
    command("give", {
      use: "THING | all",
      say: "a thing to put out is yours. Without a name it says what there is that you haven't got",
      home: true,
      run: a => {
        const n = a.join(" ").toLowerCase(),
          L = H.things();
        if (!n) return L.filter(t => !H.S.have[t.id]).map(t => t.id + ": " + t.name);
        const M = n === "all" ? L : L.filter(t => t.id === n || t.name.toLowerCase() === n);
        if (!M.length) throw new Error("There is no " + n + ".");
        for (const t of M) H.S.have[t.id] = 1;
        H.keep();
        return n === "all" ? "All " + M.length + " of them are yours." : M[0].name + " is yours.";
      },
    });
    command("once", {
      use: "[NAME]",
      say: "what happens only the first time, and has. With a name, it will be the first time again",
      home: true,
      run: ([n]) => {
        const F = H.S.firsts;
        if (!n) return Object.keys(F).sort().join(", ") || "Nothing yet.";
        if (!Object.hasOwn(F, n)) throw new Error(n + " hasn't happened.");
        delete F[n];
        H.keep();
        return "It will be the first time again.";
      },
    });
    command("hide", {
      use: Object.keys(LAYERS).join(" | ") + " | nothing",
      say: "leaves part of the picture out, or shows it again",
      run: ([k]) => {
        if (k === "nothing") hidden = {};
        else if (!Object.hasOwn(LAYERS, k || ""))
          throw new Error("Say " + Object.keys(LAYERS).join(", ") + " or nothing.");
        else hidden[k] = !hidden[k];
        const L = Object.keys(LAYERS).filter(k => hidden[k]);
        return L.length ? "Left out: " + L.join(", ") + "." : "All of it is shown.";
      },
    });
    command("lens", {
      use: "[on | off]",
      say: "the camera flies by itself, also while the time is stopped: the keys one walks with move it, E and Q up and down, Shift faster",
      home: true,
      run: ([v]) => {
        fits();
        if (AWAY.on || H.busy()) throw new Error("On foot, and on the isles.");
        const on = flag(v, A.st.free);
        A.st.free = on ? { eye: A.camera().eye.slice() } : null;
        return on ? "It flies." : "It is with you again.";
      },
    });
    command("walls", {
      use: "[on | off]",
      say: "red dots on the ground where nobody can stand",
      run: ([v]) => {
        walls = flag(v, walls);
        grid.clear();
        return walls ? "Red is where nobody can stand." : "Gone.";
      },
    });
  };
  const words = h => {
    const m = Math.round(h * 60) % 1440;
    return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  };
  const pace = v => {
    rate = v;
    A.st.rate = v === 1 ? undefined : v;
    A.st.steps = 0;
  };

  // ---- the page
  const el = (...a) => H.el(...a);
  let told = null;
  const run = async line => {
    const { ok, text } = await DEV.run(line);
    if (told) {
      told.textContent = text.split("\n").length > 3 ? text.split("\n").slice(0, 3).join(", ") + " ..." : text;
      told.classList.toggle("failed", !ok);
    }
    paint();
  };
  const chip = (label, line, on) => {
    const b = el("button", "chip", label);
    b.onclick = () => run(typeof line === "function" ? line() : line);
    if (on) b.lit = on;
    return b;
  };
  const chips = (...L) => el("div", "chips", ...L);
  // a switch: line is said with on or off after it
  const turn = (label, about1, line, on) => {
    const i = el("input", ""),
      l = el("label", "onoff", i, el("span", "", el("b", "", label), el("small", "", about1)));
    i.type = "checkbox";
    i.role = "switch";
    i.onchange = () => run(line + (i.checked ? " on" : " off"));
    l.lit = on;
    return l;
  };
  const choose = (label, L) => {
    const s = el("select", "");
    s.setAttribute("aria-label", label);
    for (const [k, t] of L) s.append(new Option(t, k));
    return s;
  };
  const field = (label, v, more = {}) => {
    const i = el("input", "");
    i.setAttribute("aria-label", label);
    Object.assign(i, { value: v, placeholder: label, inputMode: "decimal" }, more);
    return i;
  };
  // each: [what it is called, its rows, and what is put right while it is looked at]
  const CARDS = [
    [
      "You",
      () => [
        turn("Through everything", "walls, trees and cliffs are no hindrance", "ghost", () => me().ghost),
        chips(chip("Unstuck", "unstuck"), chip("+100 shells", "shells 100"), chip("+1000 shells", "shells 1000")),
      ],
    ],
    [
      "Go to",
      () => {
        const i = choose(
            "Island",
            H.isles.L.map(i => [i.id, i.name]),
          ),
          x = field("x", ""),
          z = field("z", "");
        return [
          el(
            "div",
            "go",
            i,
            chip("Go", () => "go " + i.value),
          ),
          el(
            "div",
            "go",
            x,
            z,
            chip("Go", () => "go " + (x.value || "?") + " " + (z.value || "?")),
          ),
          chips(
            chip("Keep spot 1", "spot keep 1"),
            chip("Back to 1", "spot back 1"),
            chip("Keep spot 2", "spot keep 2"),
            chip("Back to 2", "spot back 2"),
          ),
        ];
      },
    ],
    [
      "Time",
      () => {
        const h = el("input", ""),
          o = el("output", "");
        Object.assign(h, { type: "range", min: 0, max: 23.75, step: 0.25, value: HOURS.now || 12 });
        h.setAttribute("aria-label", "Hour");
        h.oninput = () => (o.textContent = words(+h.value));
        h.onchange = () => run("clock " + h.value);
        o.lit = () =>
          document.activeElement !== h && ((h.value = HOURS.now || 12), (o.textContent = words(HOURS.now || 12)));
        return [
          chips(
            chip(
              "Stop",
              () => (rate ? "time stop" : "time go"),
              () => rate === 0,
            ),
            chip("One picture", "time step 1"),
            chip("Ten", "time step 10"),
            chip("A second", "time step 60"),
          ),
          chips(...RATES.map(v => chip("× " + v, "time " + v, () => rate === v))),
          el("div", "go", h, o, chip("Real hour", "clock real")),
        ];
      },
    ],
    [
      "Weather",
      () => [
        chips(
          chip("Storm here", "storm here"),
          chip("Storm away", "storm away"),
          chip("As ever", "storm real"),
          chip("Lightning", "storm strike"),
        ),
        chips(chip("Vroku in the clouds", "loom vroku"), chip("Light it", "loom flash"), chip("As ever", "loom off")),
        chips(chip("Rain", "weather wet"), chip("Fair", "weather fair"), chip("As it comes", "weather real")),
      ],
    ],
    [
      "Who is about",
      () => {
        const u = el("ul", "about");
        let was = "";
        u.lit = () => {
          const L = about().slice(0, 10),
            key = L.map(q => q.name + Math.round(q.d / 5) + q.b.act).join();
          if (key === was || u.contains(document.activeElement)) return;
          was = key;
          u.replaceChildren(
            ...L.map(q =>
              el(
                "li",
                "",
                el(
                  "span",
                  "",
                  el("b", "", q.name),
                  el("small", "", Math.round(q.d) + " steps" + (q.b.act ? ", " + q.b.act : "")),
                ),
                chip("Go", 'visit "' + q.name + '"'),
                chip("Bring", 'bring "' + q.name + '"'),
              ),
            ),
          );
          if (!L.length) u.append(el("li", "", "Nobody just now."));
        };
        return [u];
      },
    ],
    [
      "Have",
      () => {
        const t = choose(
            "Thing",
            H.things().map(t => [t.id, t.name]),
          ),
          c = choose(
            "Critter",
            Object.entries(CRITTERS.KINDS).map(([k, q]) => [k, q.name]),
          ),
          n = field("Level", "5", { inputMode: "numeric" }),
          s = el("input", "");
        s.type = "checkbox";
        return [
          el(
            "div",
            "go",
            t,
            chip("Give", () => "give " + t.value),
            chip("All", "give all"),
          ),
          el(
            "div",
            "go",
            c,
            n,
            el("label", "tick", s, "shiny"),
            chip("Give", () => "critter " + c.value + " " + n.value + (s.checked ? " shiny" : "")),
          ),
        ];
      },
    ],
    [
      "The picture",
      () => [
        turn(
          "Flying camera",
          HANDS.phone ? "the stick moves it, the way it looks" : "walk to move it, E and Q go up and down",
          "lens",
          () => !!A.st.free,
        ),
        turn("Where nobody can stand", "red dots on the ground about you", "walls", () => walls),
        chips(...Object.entries(LAYERS).map(([k, t]) => chip("No " + t.toLowerCase(), "hide " + k, () => !!hidden[k]))),
        chips(chip("Show all of it", "hide nothing")),
      ],
    ],
    [
      "First times",
      () => {
        const u = el("div", "chips"),
          p = el(
            "p",
            "",
            "What has happened once and won't again. Press one, and it will be the first time once more.",
          );
        let was = null;
        u.lit = () => {
          const L = Object.keys(H.S.firsts).sort(),
            key = L.join();
          if (key === was) return;
          was = key;
          u.replaceChildren(...L.map(k => chip(k, "once " + k)));
          if (!L.length) u.append(el("small", "", "Nothing yet."));
        };
        return [p, u];
      },
    ],
  ];
  // what goes on, in a row at the top
  const LIVE = [
    ["Where", () => H.here()],
    ["At", () => Math.round(me().x) + ", " + Math.round(me().z)],
    ["Height", () => me().y.toFixed(1)],
    ["Hour", () => words(HOURS.now || 0)],
    ["Work", () => (A.beat().work * 1000).toFixed(1) + " ms"],
    [
      "Storm",
      () =>
        CLOUDS.gloom > 0.01
          ? Math.round(CLOUDS.gloom * 100) + "%"
          : Math.round(Math.hypot(CLOUDS.at.x - me().x, CLOUDS.at.z - me().z)) + " off",
    ],
    ["Bodies", () => drawn[0]],
    ["Sparks", () => drawn[1]],
    ["Time", () => (rate === 0 ? "stopped" : "× " + rate)],
  ];
  const drawn = [0, 0];
  const paint = () => {
    if (!root) return;
    root.live.forEach((e, i) => (e.textContent = LIVE[i][1]()));
    for (const e of root.querySelectorAll("*")) {
      if (!e.lit || !e.offsetParent) continue;
      const v = e.lit();
      if (e.tagName === "BUTTON") e.setAttribute("aria-pressed", !!v);
      else if (e.tagName === "LABEL") e.firstChild.checked = !!v;
    }
  };
  const page = () => {
    root = el("div", "devtools");
    // (on a phone there is room for one card: a row to push along says which, page.html does the rest)
    const strip = el("div", "strip"),
      cards = CARDS.map(([t, rows]) => {
        const d = el("details", ""),
          b = el("button", "chip", t);
        d.fill = () => d.children.length < 2 && d.append(...rows());
        d.append(el("summary", "", t));
        if ((d.open = open.has(t))) d.fill();
        d.ontoggle = () => {
          if (d.open) d.fill();
          open[d.open ? "add" : "delete"](t);
          paint();
        };
        b.onclick = () => pick(t);
        strip.append(b);
        return d;
      }),
      pick = t => {
        now = t;
        CARDS.forEach(([q], i) => {
          const on = q === t;
          cards[i].classList.toggle("now", on);
          strip.children[i].setAttribute("aria-pressed", on);
          if (on && small.matches) cards[i].open = true;
        });
        root.scrollTop = 0;
        const b = strip.children[CARDS.findIndex(c => c[0] === t)];
        strip.scrollLeft = b.offsetLeft - strip.offsetLeft - 40;
        paint();
      };
    strip.role = "group";
    strip.setAttribute("aria-label", "Tools");
    root.live = LIVE.map(() => el("dd", ""));
    told = el("p", "told");
    told.role = "status";
    root.append(
      el("dl", "live", ...LIVE.map(([t], i) => el("div", "", el("dt", "", t), root.live[i]))),
      told,
      strip,
      ...cards,
    );
    pick(now);
    return root;
  };
  const show = on => {
    clearInterval(looked);
    looked = 0;
    if (on) {
      looked = setInterval(paint, 300);
      paint();
    }
  };

  // ---- each picture
  const RED = [1, 0.18, 0.12],
    FLAT = { lie: 1, s: 1, add: 0 },
    P = [0, 0, 0];
  const dots = out => {
    // (a few are asked about for each picture: what stands there is much to ask)
    const m = me(),
      from = Object.assign({}, m, { x: 1e6, z: 1e6, y: undefined, ghost: false }),
      cx = Math.round(m.x / GAP),
      cz = Math.round(m.z / GAP),
      N = 2 * R + 1;
    for (let k = 0; k < 70; k++, at = (at + 1) % (N * N)) {
      const i = cx - R + (at % N),
        j = cz - R + Math.floor(at / N);
      grid.set(i + "," + j, A.blocked(from, i * GAP, j * GAP) ? A.high(i * GAP, j * GAP, m.y + 3) : null);
    }
    if (grid.size > 4000) grid.clear();
    for (let i = cx - R; i <= cx + R; i++)
      for (let j = cz - R; j <= cz + R; j++) {
        const y = grid.get(i + "," + j);
        if (y === null || y === undefined) continue;
        P[0] = i * GAP;
        P[1] = Math.max(y, H.isles.SEA) + 0.5;
        P[2] = j * GAP;
        out.dot(P, 0.55, RED, 0.9, FLAT);
      }
  };
  const scene = (s, out) => {
    // (somebody came over, or a game began, or it was switched off: time goes on and walls are walls)
    if ((rate !== 1 || me().ghost || A.st.free) && (!DEV.on || H.fair() || TOGETHER.people.size)) {
      if (rate !== 1) pace(1);
      if (!DEV.on || H.fair()) A.st.free = null;
      if (me().ghost && (!DEV.on || H.fair())) ((me().ghost = false), A.settleIn(me()));
    }
    if (hidden.sparks) out.n = 0;
    if (walls && !AWAY.on) dots(out);
    if (looked) ((drawn[0] = s.mons.length + (s.sprites || []).length), (drawn[1] = out.n));
    if (hidden.people) ((s.mons = []), (s.sprites = null));
    if (hidden.things) ((s.props = []), (s.bare = 1));
    if (hidden.clouds) s.clouds = null;
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      commands();
    },
    page,
    show,
    scene,
    // Developer mode is switched off: nothing stays turned
    undo: () => {
      pace(1);
      A.st.free = null;
      hidden = {};
      walls = false;
      for (const b of [me(), ...A.st.herd]) b.ghost = false;
      CLOUDS.park(null);
      H.clock(null);
    },
  };
})();
