// The page of the log, for everybody, and for whoever has Developer mode on (Settings) the panel that lies beside the picture: how it runs, a few things to turn, and the console. What the log and a command are is in log.js.
//   PANEL.start(h), .tick()     isles.js
//   PANEL.key(e)                ` opens and shuts it
//   PANEL.log(p), .part(el)     the log's page in the book, and Developer mode's part of Settings
//   PANEL.host                  what isles.js gave it: tools.js, its third page, goes by the same
//   PANEL.lately()              the last that was said, over the box one types in
// The commands that come with it are at the end of `start`. Another part of the game brings its own (DEV.command), and what is to be turned with a finger as well (DEV.control). Author: Cog.
"use strict";
const PANEL = (() => {
  const $ = i => document.getElementById(i),
    SHOWN = 300, // so many lines at once; the rest is in the file
    KIND = {
      chat: "Chat",
      happened: "What happened",
      all: "Everything",
    },
    // (what one of those who live here said to another, and what the console answered, is only for whoever wants everything)
    ASIDE = ["talk", "dev", "fault", "game"];
  let H = null,
    box = null, // {root, out, line, facts, turns}
    seen = "all", // what the panel shows: "console" or "all"
    typed = [],
    at = 0,
    beats = 0,
    asking = 0, // (how many commands typed here have no answer yet)
    since = 0,
    sky = "real", // what the weather was told to be
    off = null;

  // ---- lines
  const two = v => String(v).padStart(2, "0"),
    clock = t => {
      const d = new Date(t);
      return two(d.getHours()) + ":" + two(d.getMinutes()) + ":" + two(d.getSeconds());
    },
    day = t => {
      const d = new Date(t);
      return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
    },
    who = e => (e.kind === "chat" || e.kind === "talk") && e.more && typeof e.more.who === "string" && e.more.who,
    words = e => (who(e) ? who(e) + ": " : "") + e.text;
  const entries = what =>
    LOG.list().filter(e => what === "all" || (what === "chat" ? e.kind === "chat" : !ASIDE.includes(e.kind)));
  const file = L => L.map(e => day(e.at) + " " + clock(e.at) + "  " + e.kind + "  " + words(e)).join("\n") + "\n";

  // ---- its page in the book
  let chosen = "chat";
  const log = p => {
    const el = H.el,
      list = el("ul", "past"),
      note = el("p", "dim"),
      tabs = el("div", "seg"),
      save = el("button", "", "Save to a file"),
      wipe = el("button", "wipe", "Empty the log");
    tabs.role = "group";
    tabs.setAttribute("aria-label", "What to show");
    const fill = () => {
      const L = entries(chosen);
      for (const b of tabs.children) b.setAttribute("aria-pressed", b.dataset.k === chosen);
      note.textContent = L.length > SHOWN ? "The last " + SHOWN + " of " + L.length + ". A file has them all." : "";
      let was = "";
      list.replaceChildren(
        ...L.slice(-SHOWN)
          .reverse()
          .flatMap(e => {
            const d = day(e.at),
              li = el("li", e.kind, el("time", "", clock(e.at).slice(0, 5)), " ");
            if (who(e)) li.append(el("b", "", who(e)), " ");
            li.append(e.text);
            if (chosen === "all") li.append(" ", el("small", "", e.kind));
            const out = d === was ? [li] : [el("li", "day", d === day(Date.now()) ? "Today" : d), li];
            was = d;
            return out;
          }),
      );
      if (!L.length)
        list.append(
          el(
            "li",
            "",
            chosen === "chat"
              ? "Nobody has said anything yet. What friends who are over type stands here."
              : "Nothing yet.",
          ),
        );
    };
    tabs.append(
      ...Object.entries(KIND).map(([k, t]) => {
        const b = el("button", "", t);
        b.dataset.k = k;
        b.onclick = () => {
          chosen = k;
          fill();
        };
        return b;
      }),
    );
    save.onclick = () => {
      const a = el("a", "");
      a.href = URL.createObjectURL(new Blob([file(entries(chosen))], { type: "text/plain" }));
      a.download = "isles-log.txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    wipe.onclick = async () => {
      if (!wipe.dataset.sure) {
        wipe.dataset.sure = 1;
        wipe.textContent = "Sure? All of it goes";
        return;
      }
      await LOG.clear();
      H.show("past");
    };
    fill();
    p.append(
      el(
        "p",
        "dim",
        "Kept in this browser and sent nowhere. The oldest goes when there is too much. Links and keys are left out.",
      ),
      tabs,
      note,
      list,
      el("div", "row", save, wipe),
    );
  };
  // the last few things said, while one types
  const lately = () => {
    const e = $("lately");
    if (!e) return;
    const L = LOG.list({ kind: "chat", last: 6 }).filter(q => Date.now() - q.at < 36e5);
    e.replaceChildren(...L.map(q => H.el("li", "", H.el("b", "", who(q) || "A friend"), " ", q.text)));
    e.hidden = !L.length;
  };

  // ---- the panel
  const facts = () => {
    const A = H.api,
      m = A.st.me,
      n = Math.round((beats * 1000) / Math.max(1, performance.now() - since));
    beats = 0;
    since = performance.now();
    return [
      [n, "pictures a second"],
      [Math.round(m.x) + ", " + Math.round(m.z), H.here()],
      [A.st.herd.length, "about"],
      [A.st.props.length, "things out"],
      [N0(), "friends over"],
    ];
  };
  const N0 = () => TOGETHER.people.size;
  const row = (e, own) => {
    const li = H.el("li", e.kind + (e.more && e.more.failed ? " failed" : ""));
    if (!own) li.append(H.el("time", "", clock(e.at)), " ", H.el("small", "", e.kind), " ");
    li.append(own ? e.text : words(e));
    return li;
  };
  const put = (li, stay) => {
    const o = box.out,
      low = stay || o.scrollHeight - o.scrollTop - o.clientHeight < 40;
    o.append(li);
    while (o.children.length > SHOWN) o.firstChild.remove();
    if (low) o.scrollTop = o.scrollHeight;
  };
  const answer = (ok, text) => {
    const li = H.el("li", "dev" + (ok ? "" : " failed"), text),
      o = box.out;
    put(li, true);
    // (a long one is read from its beginning)
    if (li.offsetHeight > o.clientHeight) o.scrollTop += li.getBoundingClientRect().top - o.getBoundingClientRect().top;
  };
  const fill = () => {
    if (!box) return;
    // (the tools take the room of the log, and of the line one types in)
    const tools = seen === "tools";
    box.root.classList.toggle("attools", tools);
    if (tools && !box.tools) box.out.after((box.tools = TOOLS.page()));
    TOOLS.show(tools);
    box.out.replaceChildren();
    for (const b of box.seg.children) b.setAttribute("aria-pressed", b.dataset.k === seen);
    for (const e of LOG.list(seen === "console" ? { kind: "dev", last: 80 } : { last: 120 }))
      box.out.append(row(e, seen === "console"));
    box.out.scrollTop = box.out.scrollHeight;
  };
  // why one of them can't be turned just now, or ""
  const why = c => (c.home && H.away() ? "On your own isles only" : (c.not && c.not()) || "");
  const how = () => DEV.controls.map(c => c.get() + why(c)).join("|");
  let stood = "";
  const turns = () => {
    stood = how();
    box.turns.replaceChildren(
      ...DEV.controls.map(c => {
        const no = why(c),
          v = String(c.get()),
          s = H.el("select", ""),
          l = H.el("label", "", c.label, s);
        for (const [k, t] of c.options) s.append(new Option(t, k));
        // (somebody typed another one into the console)
        if (!c.options.some(o => o[0] === v)) s.append(new Option(v, v));
        s.value = v;
        s.disabled = !!no;
        if (no) l.append(H.el("small", "", no));
        s.onchange = () => {
          DEV.turn(c.label, s.value);
          turns();
          // (it is another one now, and is to have the keys as the one before had)
          const now = box && box.turns.children[DEV.controls.indexOf(c)];
          if (now) now.lastChild.focus();
        };
        return l;
      }),
    );
  };
  const known = () =>
    box.known &&
    box.known.replaceChildren(...[...new Set([...typed].reverse().concat(DEV.names))].map(n => new Option("", n)));
  const send = async () => {
    const line = box.line.value.trim();
    if (!line) return;
    box.line.value = "";
    typed = typed
      .filter(t => t !== line)
      .concat(line)
      .slice(-50);
    at = typed.length;
    known();
    if (line === "clear") return box.out.replaceChildren();
    // (question and answer are put in by hand: the log has only the beginning of a long one, on one line)
    put(H.el("li", "dev", "> " + line), true);
    asking++;
    const { ok, text } = await DEV.run(line);
    asking--;
    if (!box) return;
    if (text) answer(ok, text);
    turns();
  };
  // Whatever is pressed in the panel is the panel's, and the game doesn't walk off with it. (A key let go is the game's too: it may have been held when the panel opened)
  const mine = e => {
    e.stopPropagation();
    if (e.code !== "Backquote" && e.key !== "Escape") return;
    e.preventDefault();
    if (!e.repeat) shut();
  };
  const keys = e => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      at = Math.max(0, Math.min(typed.length, at + (e.key === "ArrowUp" ? -1 : 1)));
      box.line.value = typed[at] || "";
    } else if (e.key === "Tab" && !e.shiftKey && /^\S+$/.test(box.line.value)) {
      const L = DEV.names.filter(n => n.startsWith(box.line.value));
      if (!L.length) return;
      e.preventDefault();
      if (L.length === 1) box.line.value = L[0] + " ";
      else answer(true, L.join("  "));
    }
  };
  const open = () => {
    if (box || !DEV.on) return;
    const el = H.el,
      root = el("aside", ""),
      x = el("button", "", "Close"),
      room = el("button", "", "Plotting room"),
      f = el("form", ""),
      seg = el("div", "seg"),
      go = el("button", "", "Run");
    root.id = "devpanel";
    root.setAttribute("aria-label", "Developer mode");
    root.onkeydown = mine;
    root.tabIndex = -1; // (a press on its bare parts leaves the keys with it too)
    x.onclick = shut;
    room.onclick = () => H.show("plotroom");
    box = {
      root,
      seg,
      facts: el("dl", "facts"),
      turns: el("div", "turns"),
      out: el("ul", "out"),
      line: el("input", ""),
    };
    box.out.role = "log";
    box.out.tabIndex = 0;
    box.out.setAttribute("aria-label", "Log");
    box.line.setAttribute("aria-label", "Command");
    box.line.placeholder = "help";
    for (const k of ["autocomplete", "autocapitalize", "autocorrect"]) box.line.setAttribute(k, "off");
    box.line.spellcheck = false;
    box.line.maxLength = 400;
    box.line.onkeydown = keys;
    seg.role = "group";
    seg.setAttribute("aria-label", "What to show");
    for (const [k, t] of [
      ["all", "Everything"],
      ["console", "Console"],
      ["tools", "Tools"],
    ]) {
      const b = el("button", "", t);
      b.dataset.k = k;
      b.onclick = () => {
        seen = k;
        fill();
      };
      seg.append(b);
    }
    f.onsubmit = e => {
      e.preventDefault();
      send();
    };
    f.append(box.line, go);
    // (a thumb has no Tab and no arrows: the names of the commands, and what was typed before, come up over its letters)
    if (HANDS.phone) {
      box.known = el("datalist", "");
      box.known.id = "devknown";
      box.line.setAttribute("list", "devknown");
      f.append(box.known);
      known();
    }
    root.append(el("header", "", el("b", "", H.version), room, x), box.facts, box.turns, seg, box.out, f);
    document.body.append(root);
    document.body.classList.add("deving");
    $("devopen").setAttribute("aria-expanded", "true");
    off = LOG.on(e => {
      if (!box) return;
      if (!e) return fill();
      if (e.kind === "dev" ? !asking : seen === "all") put(row(e, seen === "console"));
    });
    beats = 0;
    since = performance.now();
    fill();
    turns();
    show();
    if (!HANDS.phone) box.line.focus({ preventScroll: true });
  };
  const shut = () => {
    if (!box) return;
    off();
    TOOLS.show(false);
    box.root.remove();
    box = null;
    document.body.classList.remove("deving");
    $("devopen").setAttribute("aria-expanded", "false");
    H.api.cv.focus();
  };
  const show = () => {
    box.facts.replaceChildren(
      ...facts().map(([v, t]) => H.el("div", "", H.el("dd", "", String(v)), H.el("dt", "", t))),
    );
    // (a visit or a game of tag has begun or ended meanwhile. Not under somebody's finger, though)
    if (stood !== how() && !box.turns.contains(document.activeElement)) turns();
  };
  // each picture
  const tick = () => {
    if (!box) return;
    beats++;
    if (performance.now() - since > 1000) show();
  };
  const key = e => {
    if (e.code !== "Backquote" || !DEV.on) return false;
    e.preventDefault();
    if (!e.repeat) (box ? shut : open)();
    return true;
  };
  // (switched off, nothing stays turned that could then not be turned back)
  const undo = () => {
    H.hour(null);
    H.g.quick = 1;
    TOOLS.undo();
    WEATHER.force(null);
    SPEED.set(1);
    sky = "real";
  };
  const button = () => {
    $("devopen").hidden = !DEV.on;
    if (!DEV.on) shut();
  };
  // what Settings shows of it. pick: a row of things to choose from (isles.js)
  const part = pick => {
    const go = H.el("button", "", "Open the panel"),
      past = H.el("button", "", "See the log"),
      room = H.el("button", "", "Plotting room"),
      about = H.el("p", "dim");
    const say = () => {
      go.hidden = room.hidden = !DEV.on;
      about.textContent = DEV.on
        ? "Panel, in the menu, opens it, and so does the key left of 1. What you turn there lasts till the page is loaded again; shells and critters you give yourself stay in your save. It shows more and gives no say you hadn't before, over a friend's isles or over what goes into the game."
        : "Opens the controls: how the game runs, a few things to turn, a console for commands, and the plotting room.";
    };
    go.onclick = () => {
      $("book").close();
      open();
    };
    past.onclick = () => H.show("past");
    room.onclick = () => H.show("plotroom");
    say();
    return [
      about,
      H.el(
        "div",
        "set",
        ...pick(
          "Developer mode",
          [
            ["0", "Off"],
            ["1", "On"],
          ],
          DEV.on ? "1" : "0",
          v => {
            DEV.set(v === "1");
            say();
          },
        ),
      ),
      H.el("div", "row", go, room, past),
    ];
  };

  const start = h => {
    H = h;
    SPEED.fair = H.fair;
    $("devopen").onclick = () => (box ? shut() : open());
    button();
    const whole = (t, lo, hi, what) => {
      const n = Number(t);
      if (t === undefined || !Number.isInteger(n) || n < lo || n > hi)
        throw new Error(what + " is a whole number from " + lo + " to " + hi + ".");
      return n;
    };
    const { command, control } = DEV;
    command("clear", { say: "empties the console, and leaves the log as it is", run: () => "" });
    command("where", {
      say: "where you are",
      run: () => Math.round(H.api.st.me.x) + " " + Math.round(H.api.st.me.z) + ", " + H.here(),
    });
    command("go", {
      use: "ISLAND | X Z",
      say: "sets you down there. Without a name it says which islands there are",
      home: true,
      run: a => {
        const L = H.isles.L,
          n = a.join(" ").toLowerCase();
        if (!n) return L.map(i => i.id + ": " + i.name);
        if (H.busy()) throw new Error("Get off first: on foot, and on the isles.");
        if (a.length === 2 && a.every(v => Number.isFinite(Number(v)))) {
          H.stand(Number(a[0]), Number(a[1]));
          return "There you are.";
        }
        const i =
          L.find(i => i.id === n || i.name.toLowerCase() === n) || L.find(i => i.name.toLowerCase().startsWith(n));
        if (!i) throw new Error("There is no island " + n + ". There are: " + L.map(i => i.id).join(", "));
        H.go(i.id);
        return "To " + i.name + ".";
      },
    });
    command("be", {
      use: "[WHO]",
      say: "you are somebody else. Without a name it says who there is",
      run: a => {
        const L = Object.keys(H.names()),
          n = a.join(" ").toLowerCase();
        if (!n) return L.join(", ");
        const k = L.find(k => k === n) || L.find(k => H.names()[k].toLowerCase() === n);
        if (!k) throw new Error("There is nobody called " + n + " to be. There are: " + L.join(", "));
        if (H.busy()) throw new Error("Get off first: on foot, and on the isles.");
        H.be(k);
        return "You are " + H.names()[k] + ".";
      },
    });
    command("shells", {
      use: "HOW MANY",
      say: "so many more in your purse",
      home: true,
      run: ([n]) => "You have " + H.shells(whole(n, 1, 100000, "HOW MANY")) + " now.",
    });
    command("chance", {
      use: "[SEED]",
      say: "the number that the critters, fish and finds to come follow from. With a number, they come as they did by that one",
      home: true,
      run: ([n]) => {
        if (n !== undefined) CHANCE.begin(whole(n, 0, 4294967295, "SEED"));
        return "The seed is " + CHANCE.seed + ".";
      },
    });
    command("hour", {
      use: "day | eve | dusk | night | real",
      say: "makes it that time of day, till you say real or load the page again",
      home: true,
      run: ([t]) => {
        if (!["day", "eve", "dusk", "night", "real"].includes(t)) throw new Error("Say day, eve, dusk, night or real.");
        H.hour(t === "real" ? null : t);
        return t === "real" ? "As the clock has it." : "It is " + t + ".";
      },
    });
    command("weather", {
      use: "wet | fair | real",
      say: "rain (or snow), none, or as it comes. Friends who are over have their own",
      run: ([t]) => {
        if (!["wet", "fair", "real"].includes(t)) throw new Error("Say wet, fair or real.");
        sky = t;
        WEATHER.force(t === "real" ? null : t === "wet" ? 1 : 0);
        return t === "real" ? "As it comes." : "In a moment.";
      },
    });
    command("hurry", {
      use: "TIMES",
      say: "fish bite and visitors come so many times sooner, 1 to 50",
      home: true,
      run: ([n]) => {
        H.g.quick = whole(n, 1, 50, "TIMES");
        return H.g.quick === 1 ? "In their own time." : n + " times sooner.";
      },
    });
    command("speed", {
      use: "[TIMES]",
      say: "how fast you go on foot, 1 being as fast as everybody. Till the page is loaded again",
      home: true,
      run: ([n]) => {
        const v = Number(n);
        if (n !== undefined && !(v >= SPEED.least && v <= SPEED.most))
          throw new Error("TIMES is a number from " + SPEED.least + " to " + SPEED.most + ".");
        return "Your speed is " + (n === undefined ? SPEED.by : SPEED.set(v)) + ".";
      },
    });
    control("Speed", {
      home: true,
      not: () => H.fair() && "Not in a game",
      options: [
        ["0.5", "× 0.5"],
        ["1", "Usual"],
        ["1.5", "× 1.5"],
        ["2", "× 2"],
        ["3", "× 3"],
      ],
      get: () => SPEED.by,
      set: v => DEV.run("speed " + v),
    });
    control("Hour", {
      home: true,
      options: [
        ["real", "Usual"],
        ["day", "Day"],
        ["eve", "Evening"],
        ["dusk", "Dusk"],
        ["night", "Night"],
      ],
      get: () => H.g.hour || "real",
      set: v => DEV.run("hour " + v),
    });
    control("Weather", {
      options: [
        ["real", "Usual"],
        ["wet", "Wet"],
        ["fair", "Fair"],
      ],
      get: () => sky,
      set: v => DEV.run("weather " + v),
    });
    control("Fish, guests", {
      home: true,
      options: [
        ["1", "Usual"],
        ["5", "× 5"],
        ["20", "× 20"],
      ],
      get: () => H.g.quick,
      set: v => DEV.run("hurry " + v),
    });
  };
  return {
    start,
    tick,
    key,
    log,
    part,
    lately,
    button,
    undo,
    open,
    shut,
    get on() {
      return !!box;
    },
    get host() {
      return H;
    },
  };
})();
