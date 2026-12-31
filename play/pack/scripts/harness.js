// Letting an agent in to think for somebody of one's own (eidolons.js): Claude, or any other that speaks MCP. What it may do is settled in the seat (seat.js), as far as the player allows. The other end is agent.js, which lies beside the game. Two ways:
// A link, one for each eidolon and the same for good. The link is itself the address of an MCP server that has this one body, so there is nothing else to say or to look up. It runs at WEB, and where WEB is empty there are no links. The game keeps a key for each, waits there with it whenever it is open, and is told the link; the key itself is never shown. Turned off, the link opens nothing until it is turned on again; a new one makes the old one worthless.
// A code, for a program the agent has started on this computer (HERE): made up each time, and worth nothing once the player shuts it, goes away or loads the page anew.
// No line is opened before somebody asks for one. The body wakes at the agent's first call and rests again when nothing has been asked for a while. The keys lie beside the save, which people pass on, and go into no log. For a script: HARNESS.link(id), .off(id), .fresh(id), .open(id), .shut(). eidolons.js calls start, part, waits, acts, where, gone, tick. Author: Cog.
"use strict";
const HARNESS = (() => {
  const WEB = /^https:\/\/(isles\.)?myrgic\.com$/.test(location.origin) ? "wss://isles-relay.myrgic.com/game" : "", // (it takes games from our own pages alone)
    HERE = [47611, 47612, 47613, 47614, 47615].map(p => "ws://127.0.0.1:" + p + "/game"),
    // is every player told the address of the connector that is the same for everybody? Not before the relay has a computer that is always on: then make this true, and nothing else has to be changed. A dev version tells it anyway. The address works either way, and so do the links
    TOLD = false,
    LETTERS = "abcdefghijkmnpqrstuvwxyz23456789",
    LINKS = "isles.links",
    KEY = /^[a-km-np-z2-9]{32}$/,
    MOST = 5,
    SOON = 2000,
    LATE = 120000,
    QUIET = 8000,
    IDLE = 180000,
    PIECE = 16000;
  const unfolded = {};
  let H = null,
    lastMe = null,
    X = null; // the one line with a code: {id, code, ws, live, seat, t, busy}
  const up = new Map(), // the lines of links, id: {id, k, w, live, seat, t, busy, next, pause, tried}
    chance = n => [...crypto.getRandomValues(new Uint8Array(n))].map(v => LETTERS[v & 31]).join(""),
    make = () => chance(12).replace(/(.{4})(.{4})/, "$1-$2-");
  const title = id => H.cap(H.name(id));
  const shut = (x = X) => {
    if (!x) return;
    if (x.k) return off(x.id);
    if (x !== X) return;
    X = null;
    clearTimeout(x.t);
    for (const w of x.ws) w.close();
    if (x.seat) H.rest(x.id);
    H.changed(x.id);
  };
  const driver = x => ({
    name: "an agent you let in",
    line: x,
    start: seat => {
      x.seat = seat;
    },
    stop: () => {
      x.seat = null;
      clearTimeout(x.t);
    },
  });
  const awake = x => {
    if (H.visiting()) throw new Error("Whoever plays is out visiting, and your body sleeps until they are home.");
    if (H.me() === x.id)
      throw new Error(
        "The player is " + title(x.id) + " themself just now, so there is no body for you. Try again later.",
      );
    if (!x.seat) {
      H.wake(x.id, driver(x));
      LOG.write("agent", "An agent thinks for " + title(x.id) + " now.");
      H.toast("Your agent thinks for " + title(x.id) + " now.", title(x.id) + " is awake");
    }
    clearTimeout(x.t);
    // (whoever has set a reflex means to come back for it)
    const idle = () => {
      if (!x.seat || x.busy !== 0) return;
      if (!x.seat.armed) return H.rest(x.id);
      x.t = setTimeout(idle, IDLE);
    };
    x.t = setTimeout(idle, IDLE);
    return x.seat;
  };
  const answer = async (x, name, args) => {
    // (somebody is here for whom the isles go on, whatever lies in front of them)
    AJAR.come();
    // A read-only listener must not wake somebody who has been allowed to rest.
    if (name === "listen" && !x.seat) return { text: "Join before arming the directed listener.", isError: true };
    let seat;
    try {
      seat = awake(x);
    } catch (e) {
      return { text: String(e.message || e), isError: true };
    }
    const r = await seat.call(name === "join" ? "look" : name, args);
    if (name === "join" && !r.isError)
      r.text = seat.about() + "\n\nYou may: " + seat.tools.map(t => t.name).join(", ") + ".\n\n" + r.text;
    // A listen receipt is JSON; other observations still carry the page warning.
    if (name !== "listen" && document.hidden && !BOT.seldom && !AJAR.going)
      r.text +=
        "\n\n(The player has something else in front of the game just now, and the isles stand still until they look again.)";
    return r;
  };
  const hear = async (x, w, m) => {
    if ((X !== x && up.get(x.id) !== x) || !m || typeof m !== "object") return;
    // (a link counts for as long as it is kept so, whatever another tab has done to it meanwhile)
    if (x.k && (x.w !== w || !holds(x))) return x.w === w && hang(x.id);
    if (m.t === "call") x.used = w;
    if (m.t === "ok") {
      x.live.add(w);
      H.changed(x.id);
    } else if (m.t === "call" && Number.isInteger(m.n) && typeof m.name === "string") {
      let r;
      const listeningSeat = m.name === "listen" ? x.seat : null;
      x.busy++;
      try {
        r = await answer(x, m.name, m.args);
      } catch (e) {
        r = { text: "That went wrong in the game.", isError: true };
      }
      x.busy--;
      // No late directed receipt after the line is detached or revoked.
      if (m.name === "listen") {
        if ((X !== x && up.get(x.id) !== x) || (x.k && (x.w !== w || !holds(x)))) return;
        if (listeningSeat && x.seat !== listeningSeat)
          r = { text: "This listening scope has ended. Join and arm it again.", isError: true };
      }
      if (w.readyState !== 1) return;
      // (a picture goes first, in pieces: the other end takes no long message, and an old one passes them over)
      for (let i = 0; r.image && i < r.image.data.length; i += PIECE)
        w.send(JSON.stringify({ t: "seen", n: m.n, data: r.image.data.slice(i, i + PIECE) }));
      w.send(JSON.stringify({ t: "did", n: m.n, text: r.text, err: r.isError ? 1 : 0 }));
    }
  };
  // the code, once somebody waits with it at the other end; or it says why not
  const open = id => {
    shut();
    const x = (X = { id, code: make(), ws: [], live: new Set(), seat: null, t: 0, busy: 0 }),
      at = HERE;
    return new Promise((ok, no) => {
      let left = at.length;
      // (they are all asked: the player can't know which of them their agent has)
      for (const a of at) {
        let w;
        const over = () => {
          x.live.delete(w);
          left--;
          if (X !== x) return ok("");
          // (the others may still be there, but this is the one the agent was on)
          if (left && x.used !== w) return;
          const had = x.had;
          shut();
          if (had) H.toast("The line to your agent has gone. Let it in again for a new code.", title(id));
          no(
            new Error(
              "No agent on this computer answers. Has its program been started with agent.js, and did you allow the browser to reach it? Not every browser does: Chrome and Edge ask you first.",
            ),
          );
        };
        try {
          w = new WebSocket(a);
        } catch (e) {
          left--;
          continue;
        }
        x.ws.push(w);
        w.onopen = () => w.send(JSON.stringify({ t: "wait", code: x.code }));
        w.onmessage = e => {
          let m = null;
          try {
            m = JSON.parse(e.data);
          } catch (e) {}
          hear(x, w, m);
          if (m && m.t === "ok") {
            x.had = true;
            ok(x.code);
          }
        };
        w.onclose = over;
      }
      if (!left && X === x) {
        shut();
        no(new Error("This browser doesn't let a page reach a program on its own computer."));
      }
    });
  };

  // ---- the links: {id: {k: the key, l: the letters of the link, on}}
  const kept = () => {
      try {
        const o = JSON.parse(localStorage.getItem(SLOTS.at(LINKS)));
        return o && typeof o === "object" ? o : {};
      } catch (e) {
        return {};
      }
    },
    // (a link that would be gone with the page is none)
    keep = L => {
      const t = JSON.stringify(L);
      try {
        SLOTS.put(LINKS, t);
      } catch (e) {}
      if (localStorage.getItem(SLOTS.at(LINKS)) !== t)
        throw new Error("This page can't keep anything just now, so it can't keep a link either.");
    },
    has = id => {
      const L = kept(),
        r = Object.hasOwn(L, id) ? L[id] : null;
      return r && KEY.test(r.k) ? r : null;
    };
  const holds = x => {
    const r = has(x.id);
    return !!r && !!r.on && r.k === x.k;
  };
  const hang = id => {
    const x = up.get(id);
    if (!x) return;
    up.delete(id);
    clearTimeout(x.next);
    clearTimeout(x.t);
    clearTimeout(x.still);
    if (x.w) x.w.close();
    if (x.seat) H.rest(id);
  };
  const dial = id => {
    const r = has(id);
    if (!WEB || !r || !r.on || !H.mine(id)) return;
    if (up.has(id) && up.get(id).k !== r.k) hang(id);
    let x = up.get(id);
    if (!x) up.set(id, (x = { id, k: r.k, w: null, live: new Set(), seat: null, t: 0, busy: 0, next: 0, pause: SOON }));
    if (x.w) return;
    clearTimeout(x.next);
    const w = (x.w = new WebSocket(WEB));
    w.onopen = () => w.send(JSON.stringify({ t: "wait", key: x.k, who: title(id) }));
    w.onmessage = e => {
      let m = null;
      clearTimeout(x.still);
      x.still = 0;
      try {
        m = JSON.parse(e.data);
      } catch (e) {}
      if (m && m.t === "ok" && up.get(id) === x) {
        const L = kept(),
          r = L[id];
        if (typeof m.link !== "string" || !/^[a-z2-9]{26}$/.test(m.link) || !r || r.k !== x.k) return w.close();
        x.pause = SOON;
        if (r.l !== m.link) {
          r.l = m.link;
          try {
            keep(L);
          } catch (e) {}
          SHARE.checkKey();
        }
      }
      hear(x, w, m);
    };
    w.onclose = e => {
      if (up.get(id) !== x || x.w !== w) return;
      clearTimeout(x.still);
      x.still = 0;
      x.w = null;
      x.live.clear();
      x.tried = true;
      x.other = e.code === 4001;
      // (these isles are open a second time, and the other page has it: this one asks again when somebody comes back to it)
      if (!x.other) {
        x.next = setTimeout(() => dial(id), x.pause * (0.75 + Math.random() / 2));
        x.pause = Math.min(LATE, x.pause * 2);
      } else if (x.seat) H.rest(id);
      H.changed(id);
    };
  };
  // is the other end still there? A line can die without a word while a computer sleeps
  const feel = () => {
    for (const x of up.values()) {
      const w = x.w;
      if (!w || w.readyState !== 1 || x.still) continue;
      w.send('{"t":"hi"}');
      x.still = setTimeout(() => {
        w.close();
        w.onclose({ code: 0 });
      }, QUIET);
    }
  };
  const all = () => {
    if (document.hidden) return;
    feel();
    for (const id of Object.keys(kept())) {
      if (up.has(id) && !up.get(id).w) up.get(id).pause = SOON;
      dial(id);
    }
  };
  // (turned off or made anew in another tab: what this one holds goes as well)
  const elsewhere = e => {
    if (e.key !== null && e.key !== SLOTS.at(LINKS)) return;
    for (const [id, x] of [...up]) {
      if (!holds(x)) hang(id);
      H.changed(id);
    }
    SHARE.checkKey();
  };
  const link = (id, fresh) => {
    const L = kept(),
      r = has(id);
    if (!H.mine(id)) throw new Error("Nobody of yours is called that.");
    if (Object.keys(L).filter(i => i !== id && L[i].on && H.mine(i)).length >= MOST)
      throw new Error("Only " + MOST + " can have a link that is on. Turn another one off first.");
    // (turned on by the player it is the player's own again; bot.js marks it anew where an agent asks)
    L[id] = !r || fresh ? { k: chance(32), l: "", on: 1 } : { ...r, on: 1, lent: 0 };
    keep(L);
    hang(id);
    dial(id);
    LOG.write("agent", title(id) + (r && !fresh ? "'s link is on again." : " has a new link."));
    SHARE.checkKey();
    H.changed(id);
  };
  const off = id => {
    const L = kept();
    hang(id);
    if (has(id)) {
      L[id].on = 0;
      keep(L);
      LOG.write("agent", title(id) + "'s link is off.");
    }
    // (nobody is awaited any more)
    if (!Object.values(L).some(r => r && r.on)) AJAR.over();
    SHARE.checkKey();
    H.changed(id);
  };
  const slug = id =>
      title(id)
        .normalize("NFD")
        .toLowerCase()
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 24)
        .replace(/^-+|-+$/g, "") || "eidolon",
    href = id => {
      const r = has(id);
      return WEB && r && r.on && r.l ? WEB.replace(/^ws/, "http").replace(/game$/, slug(id) + "/" + r.l) : "";
    };

  const copy = async (t, say) => {
    await navigator.clipboard.writeText(t);
    H.toast(say, "Copied");
  };
  const SECRET = "Give it to your agent, and to nobody else.";
  const shareKey = (id, back, shown = false) => {
    const at = href(id),
      current = () => H.mine(id) && H.me() !== id && href(id) === at;
    if (!at || !current()) return;
    SHARE.open({ kind: "eidolon", name: title(id), url: at, back, shown, current });
  };

  // ---- its part of the page of all of them
  // how somebody's link is doing: "" without one that is on
  const waits = id => {
    const r = has(id),
      x = up.get(id);
    if (!WEB || !r || !r.on || (x && x.seat)) return "";
    if (H.me() === id) return "That's you just now. The link is on, and opens nothing until you are somebody else.";
    return x && x.live.size
      ? "The link is on. An agent can come in."
      : x && x.other && !x.w
        ? "Your isles are open in another tab, and the link leads there."
        : x && x.tried
          ? "The way in doesn't answer just now. It is tried again by itself."
          : "One moment…";
  };
  // what can be done with it: what a button says, what it does, and all of it for whoever has it read aloud
  const acts = id => {
    const r = has(id),
      at = href(id),
      of = " for " + title(id);
    // (nobody else can be whom the player is: a link that is on can be turned off, and that is all)
    if (H.me() === id) return r && r.on ? [["Turn it off", () => off(id), "Turn the link off" + of]] : [];
    if (!r || !r.on)
      return [
        r
          ? ["Turn the link on", () => link(id), "Turn the link on" + of]
          : ["Make a link", () => link(id), "Make a link" + of],
      ];
    return [
      ...(at ? [["Copy the link", () => copy(at, SECRET), "Copy the link" + of]] : []),
      ...(at
        ? [
            ["Show QR", () => shareKey(id, show => show("agents"), true), "Show QR for " + title(id)],
            ["Share", () => shareKey(id, show => show("agents")), "Share the link" + of],
          ]
        : []),
      ["Turn it off", () => off(id), "Turn the link off" + of],
    ];
  };
  const HOW =
    "In Claude on the web, under Connectors: Add custom connector. The link is the address, and there is nothing to sign in to. Then say: Join me on Myrgic Isles. Once it is there, it works on a phone as well.";
  const where = () => {
    if (!WEB) return [];
    const { el, button } = H,
      at = WEB.replace(/^ws/, "http").replace(/game$/, "mcp");
    return [
      el("h3", "", "Where to put a link"),
      el("p", "", HOW),
      ...(TOLD || !(ENGINE.pack.build || {}).release
        ? [
            el(
              "p",
              "",
              "Or add the connector that is the same for everybody. Call it Myrgic Isles, give it this address, and tell your agent the link:",
            ),
            el("p", "words", at),
            el(
              "div",
              "row",
              button("Copy the address", () =>
                copy(at, "It opens nothing by itself: your agent needs a link as well."),
              ),
            ),
          ]
        : []),
    ];
  };

  // ---- its part of somebody's page
  // (the page is drawn anew now and then: what was unfolded stays so)
  const folded = (k, t, ...what) => {
    const d = H.el("details", "first", H.el("summary", "", t), ...what);
    d.open = !!unfolded[k];
    d.ontoggle = () => (unfolded[k] = d.open);
    return d;
  };
  const linkPart = id => {
    const { el, button } = H,
      r = has(id),
      who = title(id),
      x = up.get(id);
    if (!r || !r.on)
      return [
        el("h3", "", r ? "A link for your agent: off" : "A link for your agent"),
        el(
          "p",
          "dim",
          r
            ? "Nobody gets in with it now. Turned on, it is the same link as before."
            : "Give Claude, or another agent, a link, and it can think for " +
                who +
                ". The link stays the same and always leads to " +
                who +
                ".",
        ),
        el(
          "div",
          "row",
          button(r ? "Turn it on" : "Make a link", () => link(id)),
        ),
      ];
    const at = href(id);
    return [
      el("h3", "", who + "'s link"),
      ...(at
        ? [
            el("p", "words", at),
            el(
              "div",
              "row",
              button("Copy it", () => copy(at, SECRET)),
              button("Show QR", () => shareKey(id, show => show("eidolon", id), true)),
              button("Share", () => shareKey(id, show => show("eidolon", id))),
              button("Turn it off", () => off(id)),
              button("Make a new one", () => {
                link(id, true);
                H.toast("The old one opens nothing any more.", "A new link");
              }),
            ),
          ]
        : [
            el(
              "div",
              "row",
              button("Turn it off", () => off(id)),
            ),
          ]),
      el(
        "p",
        "",
        x && x.live.size
          ? "Your agent can come in whenever your isles are open."
          : x && x.other && !x.w
            ? "Your isles are open in another tab, and the link leads there."
            : x && x.tried
              ? "The way in doesn't answer just now. It is tried again by itself."
              : "One moment…",
      ),
      el(
        "p",
        "dim",
        "It works like a key: whoever has it can think for " +
          who +
          ", as far as you allow it above, and for nobody else.",
      ),
      folded(
        "link",
        "Where to put it",
        el("p", "", HOW),
        ...(at
          ? [
              el("p", "", "In Claude Code, once, in a terminal:"),
              el("p", "words", "claude mcp add --transport http isles-" + slug(id) + " " + at),
            ]
          : []),
      ),
    ];
  };
  const codePart = id => {
    const { el, button } = H;
    if (X && X.id === id && X.live.size) {
      const words = "Join me on Myrgic Isles with your isles tools. The code is " + X.code + ".";
      return [
        el("p", "", "Say this to your agent:"),
        el("p", "words", words),
        el(
          "div",
          "row",
          button("Copy it", () => copy(words, SECRET)),
          button("Shut it again", () => shut()),
        ),
        el("p", "dim", "Whoever has the code can think for " + title(id) + " until you shut this or leave the page."),
      ];
    }
    const a = el("a", "", "agent.js");
    a.href = "https://myrgic.com/isles/play/agent.js";
    a.download = "agent.js";
    return [
      el("p", "", "Once, with Claude Code and Node: save ", a, " and say in a terminal:"),
      el("p", "words", "claude mcp add isles -- node /where/you/saved/it/agent.js"),
      el("p", "dim", "Any other agent that speaks MCP starts it the same way: node, and where the file is."),
      el("p", "", "Then get a code, which is good until you leave the page:"),
      el(
        "div",
        "row",
        button("Get a code", () => open(id)),
      ),
    ];
  };
  const part = id => {
    const { el } = H,
      on = X && X.id === id && X.live.size;
    if (!WEB) return [el("h3", "", "An agent on this computer"), ...codePart(id)];
    if (on) return [...linkPart(id), el("h3", "", "An agent on this computer"), ...codePart(id)];
    return [...linkPart(id), folded("code", "Or without a link, on this computer alone", ...codePart(id))];
  };
  const recall = () => {
    const L = kept(),
      gone = Object.keys(L).filter(id => L[id] && L[id].lent && L[id].on);
    for (const id of gone) off(id);
    return gone;
  };
  return {
    start: h => {
      H = h;
      if (!WEB) return;
      // (the player said no while other isles were open: what an agent had been given here goes now)
      if (!BOT.allowed) recall();
      addEventListener("storage", elsewhere);
      addEventListener("online", all);
      addEventListener("focus", all);
      document.addEventListener("visibilitychange", all);
      setInterval(feel, 45000);
      all();
    },
    web: !!WEB, // (are there links at all?)
    // an agent on this page was given that one's link (bot.js): it is marked, and stays so with whoever it belongs to. recall: all of those are turned off, and it says whose they were
    lent: id => {
      const L = kept();
      if (!L[id] || L[id].lent) return;
      L[id].lent = 1;
      keep(L);
    },
    recall,
    link,
    off,
    fresh: id => link(id, true),
    href,
    on: id => !!(has(id) || {}).on,
    // for whoever does it for the first time: where the link goes, with each kind of agent
    first: id =>
      folded(
        "first",
        "The first time",
        ...where().slice(1),
        H.el("p", "", "In Claude Code, once, in a terminal:"),
        H.el("p", "words", "claude mcp add --transport http isles-" + slug(id) + " " + href(id)),
      ),
    live: id => up.has(id) && up.get(id).live.size > 0,
    open,
    shut,
    part,
    waits,
    acts,
    where,
    get code() {
      return X && X.live.size ? X.code : "";
    },
    // somebody has gone, and the link with them; or has another id now, and keeps it
    gone: (id, to) => {
      if (X && X.id === id) shut();
      const L = kept();
      if (!Object.hasOwn(L, id)) return;
      hang(id);
      if (to) L[to] = L[id];
      delete L[id];
      try {
        keep(L);
      } catch (e) {}
      SHARE.checkKey();
      if (to) setTimeout(() => dial(to));
    },
    // (whoever plays has become them)
    tick: me => {
      if (X && X.id === me) shut();
      if (me !== lastMe) {
        lastMe = me;
        SHARE.checkKey();
      }
    },
  };
})();
