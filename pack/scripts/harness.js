// Letting an agent in to think for somebody of one's own (eidolons.js): Claude, or any other that speaks MCP. The game makes up a code and waits on a line with it; the player tells the agent the code, and whoever says it to the other end of that line (agent.js, which lies beside the game) can call the tools of that one seat, as far as the player allows.
// Two places to wait: `here`, a program the agent has started on this computer, and `web`, one that runs behind an address of its own, for Claude on the web or a phone. WEB is that address, and where it is empty that way isn't offered. The game holds no key to anything, and no line is opened before somebody presses the button.
// The body wakes at the agent's first call and rests again when nothing has been asked for a while; the line stays until the player shuts it, goes away or loads the page anew. For a script: HARNESS.open(id, way), .shut(). eidolons.js calls start, part. Author: Cog.
"use strict";
const HARNESS = (() => {
  const WEB = location.origin === "https://myrgic.com" ? "wss://isles-relay.myrgic.com/game" : "", // (it takes games from there alone)
    HERE = [47611, 47612, 47613, 47614, 47615].map(p => "ws://127.0.0.1:" + p + "/game"),
    LETTERS = "abcdefghijkmnpqrstuvwxyz23456789",
    IDLE = 180000;
  let unfolded = false,
    H = null,
    X = null; // the one line there is: {id, way, code, ws, live, seat, t}
  const make = () => {
    const s = [...crypto.getRandomValues(new Uint8Array(12))].map(v => LETTERS[v & 31]).join("");
    return s.replace(/(.{4})(.{4})/, "$1-$2-");
  };
  const title = id => H.cap(H.name(id));
  const shut = () => {
    const x = X;
    if (!x) return;
    X = null;
    clearTimeout(x.t);
    for (const w of x.ws) w.close();
    if (x.seat) H.rest(x.id);
    H.changed(x.id);
  };
  const driver = x => ({
    name: "an agent you let in",
    line: true,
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
    if (!x.seat) {
      H.wake(x.id, driver(x));
      LOG.write("agent", "An agent thinks for " + title(x.id) + " now.");
      H.toast("Your agent thinks for " + title(x.id) + " now.", title(x.id) + " is awake");
    }
    clearTimeout(x.t);
    x.t = setTimeout(() => x.seat && x.busy === 0 && H.rest(x.id), IDLE);
    return x.seat;
  };
  const answer = async (x, name, args) => {
    let seat;
    try {
      seat = awake(x);
    } catch (e) {
      return { text: String(e.message || e), isError: true };
    }
    const r = await seat.call(name === "join" ? "look" : name, args);
    if (name === "join" && !r.isError)
      r.text = seat.about() + "\n\nYou may: " + seat.tools.map(t => t.name).join(", ") + ".\n\n" + r.text;
    if (document.hidden)
      r.text +=
        "\n\n(The player has something else in front of the game just now, and the isles stand still until they look again.)";
    return r;
  };
  const hear = async (x, w, m) => {
    if (X !== x || !m || typeof m !== "object") return;
    if (m.t === "call") x.used = w;
    if (m.t === "ok") {
      x.live.add(w);
      H.changed(x.id);
    } else if (m.t === "call" && Number.isInteger(m.n) && typeof m.name === "string") {
      let r;
      x.busy++;
      try {
        r = await answer(x, m.name, m.args);
      } catch (e) {
        r = { text: "That went wrong in the game.", isError: true };
      }
      x.busy--;
      if (w.readyState === 1) w.send(JSON.stringify({ t: "did", n: m.n, text: r.text, err: r.isError ? 1 : 0 }));
    }
  };
  // the code, once somebody waits with it at the other end; or it says why not
  const open = (id, way) => {
    shut();
    const x = (X = { id, way, code: make(), ws: [], live: new Set(), seat: null, t: 0, busy: 0 }),
      at = way === "web" ? [WEB] : HERE;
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
              way === "web"
                ? "Nobody answers there just now. Try again in a while."
                : "No agent on this computer answers. Has its program been started with agent.js, and did you allow the browser to reach it? Not every browser does: Chrome and Edge ask you first.",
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

  // ---- its part of somebody's page
  const part = id => {
    const { el, button } = H,
      open1 = way => button(way === "web" ? "From Claude on the web" : "From this computer", () => open(id, way));
    if (X && X.id === id && X.live.size) {
      const words =
        "Join me on the Isles" + (X.way === "web" ? "" : " with your isles tools") + ". The code is " + X.code + ".";
      return [
        el("h3", "", "Let an agent in"),
        el("p", "", "Say this to your agent:"),
        el("p", "words", words),
        el(
          "div",
          "row",
          button("Copy it", async () => {
            await navigator.clipboard.writeText(words);
            H.toast("Give it to your agent, and to nobody else.", "Copied");
          }),
          button("Shut it again", shut),
        ),
        el(
          "p",
          "dim",
          "Whoever has the code can think for " +
            title(id) +
            " until you shut this or leave the page. Keep the game in front: behind another window the isles stand still.",
        ),
      ];
    }
    const a = el("a", "", "agent.js");
    a.href = "https://myrgic.com/isles/agent.js";
    a.download = "agent.js";
    const L = [
      el("h3", "", "Let an agent in"),
      el("p", "dim", "Claude, or another that has tools, thinks for " + title(id) + ". You get a code to give to it."),
      el("div", "row", ...(WEB ? [open1("web")] : []), open1("here")),
      el(
        "details",
        "first",
        ...(WEB
          ? [
              el("p", "", "On the web: in Claude, Settings, Connectors, add a custom connector with this address:"),
              el("p", "words", WEB.replace(/^ws/, "http").replace(/\/game$/, "/mcp")),
            ]
          : []),
        el("p", "", "On this computer, with Claude Code and Node: save ", a, " and say once, in a terminal:"),
        el("p", "words", "claude mcp add isles -- node /where/you/saved/it/agent.js"),
        el("p", "dim", "Any other agent that speaks MCP starts it the same way: node, and where the file is."),
      ),
    ];
    // (the page is drawn anew now and then: what was unfolded stays so)
    const d = L[3];
    d.open = unfolded;
    d.prepend(el("summary", "", "The first time"));
    d.ontoggle = () => (unfolded = d.open);
    return L;
  };
  return {
    start: h => (H = h),
    open,
    shut,
    part,
    get code() {
      return X && X.live.size ? X.code : "";
    },
    // somebody has gone, or has another id now
    gone: id => X && X.id === id && shut(),
    // (whoever plays has become them)
    tick: me => X && X.id === me && shut(),
  };
})();
