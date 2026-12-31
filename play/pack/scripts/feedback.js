// Feedback: what a player has to say to those who make the game, sent to our inbox (tools/feedback/). The page shows everything that goes along before it goes; nothing of a save, the chat or the log is in it, but for the last faults, and those only for whoever says so.
//   FEEDBACK.start(h), .page(p), .open     isles.js
// open: is there an inbox for this page? Only for the game at an address of ours. A copy at home or somebody's own version has none, and no button either: what is written there isn't about our game.
// What is sent is put by in this browser first and taken out once the inbox has it: a page that is shut in the middle, or a line that is down, loses nothing. Each has a number of its own that it keeps however often it is tried, by which the inbox knows it again. Author: Cog.
"use strict";
const FEEDBACK = (() => {
  const AT = "https://isles-feedback.myrgic.com/feedback",
    NAME = "isles.feedback", // (of the browser and not of one of its isles: starting again loses nobody's words)
    WAIT = 5, // so many wait at most
    LONG = 2000,
    KIND = [
      ["wrong", "Broken"],
      ["idea", "Idea"],
      ["nice", "Praise"],
    ],
    open = location.protocol === "https:" && ["myrgic.com", "isles.myrgic.com"].includes(location.hostname);
  let H = null,
    going = null,
    soon = 0,
    unkept = null; // (what couldn't be put by, and may have arrived all the same)
  // (shut the book by accident, and it is all still there)
  const fresh = () => ({ kind: "wrong", text: "", answer: "", more: false });
  let draft = fresh();

  const waiting = () => {
      try {
        const L = JSON.parse(localStorage.getItem(NAME));
        return Array.isArray(L) ? L.filter(m => m && typeof m.id === "string") : [];
      } catch (e) {
        return [];
      }
    },
    // false: this browser keeps nothing
    keep = L => {
      try {
        L.length ? localStorage.setItem(NAME, JSON.stringify(L)) : localStorage.removeItem(NAME);
        return true;
      } catch (e) {
        return false;
      }
    };
  // what the game knows of itself, for whoever looks for a fault: [[key, what it is called, what it says]]
  const facts = () => {
    const faults = LOG.list({ kind: "fault", last: 3 }).map(e => e.text.slice(0, 250));
    return [
      ["place", "Where you are", H.place()],
      ["hands", "Played with", H.hands()],
      ["window", "Window", innerWidth + " x " + innerHeight + ", " + devicePixelRatio + " dots to one"],
      ["device", "Browser and device", navigator.userAgent.slice(0, 400)],
      ["faults", "The last faults", faults.join("\n") || "None"],
    ];
  };
  const version = () => H.version + (ENVIRONMENT.here ? ", " + ENVIRONMENT.here.name : "");

  // "sent", "later" (no net, or the inbox is shut, full or not where it should be) or "no" (these words it won't have, now or ever)
  const post = async m => {
    // (by hand, and not AbortSignal.timeout, which older Safaris lack)
    const end = new AbortController(),
      late = setTimeout(() => end.abort(), 15000);
    try {
      const r = await fetch(AT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(m),
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: end.signal,
      });
      return r.ok ? "sent" : [400, 413].includes(r.status) ? "no" : "later";
    } catch (e) {
      return "later";
    } finally {
      clearTimeout(late);
    }
  };
  // whatever waits, one after the other, and what is put there meanwhile. It goes out of the list by its number: another tab may have put something in. What the inbox won't have goes back to where it can be written anew.
  // Gives what became of each: Map(number => as post says it)
  const flush = () =>
    (going ||= (async () => {
      const was = new Map();
      for (let m; (m = waiting().find(q => !was.has(q.id)));) {
        const how = await post(m);
        was.set(m.id, how);
        if (how === "later") break;
        keep(waiting().filter(q => q.id !== m.id));
        if (how === "no" && !draft.text) draft = { kind: m.kind, text: m.text, answer: m.answer || "", more: !!m.more };
      }
      return was;
    })().finally(() => {
      going = null;
      clearTimeout(soon);
      if (waiting().length) soon = setTimeout(flush, 5 * 6e4);
    }));

  const page = (p, why = "") => {
    const el = H.el,
      text = el("textarea", ""),
      answer = el("input", ""),
      list = el("dl", "along"),
      say = el("p", "dim"),
      send = el("button", "", "Send it"),
      label = (e, id, t) => {
        const l = el("label", "", t);
        e.id = l.htmlFor = id;
        return l;
      };
    let along = [];
    say.setAttribute("role", "status");
    say.textContent = why;
    text.maxLength = LONG;
    text.rows = 6;
    text.value = draft.text;
    answer.maxLength = 120;
    answer.autocomplete = "off";
    answer.placeholder = "Leave it empty if not";
    answer.value = draft.answer;
    const show = () => {
      along = draft.more ? facts() : [];
      list.replaceChildren(
        ...[["version", "Version", version()], ...along].flatMap(([, t, v]) => [el("dt", "", t), el("dd", "", v)]),
      );
    };
    text.oninput = () => (draft.text = text.value);
    answer.oninput = () => (draft.answer = answer.value);
    show();
    if (waiting().length) {
      say.textContent = "What you wrote before is on its way.";
      flush().then(was => {
        if (!say.isConnected || send.disabled) return;
        const no = [...was.values()].includes("no");
        // (its words, its kind, how to reach them: all of it is seen again before it goes again)
        if (no && !text.value && draft.text) {
          p.replaceChildren();
          return page(p, "The inbox didn't take what you wrote before. Here it is again.");
        }
        say.textContent = waiting().length
          ? "What you wrote before still waits here. It goes by itself once the inbox can be reached."
          : no
            ? "The inbox didn't take what you wrote before."
            : "What you wrote before has been sent.";
      });
    }
    send.onclick = async () => {
      const words = draft.text.trim();
      if (!words) {
        say.textContent = "Write something first.";
        text.focus();
        return;
      }
      const m = {
        id: [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join(""),
        kind: draft.kind,
        text: words,
        version: version(),
        ...(draft.answer.trim() && { answer: draft.answer.trim() }),
        // (what was shown, and not what it would be by now)
        ...(along.length && { more: Object.fromEntries(along.map(([k, , v]) => [k, v])) }),
      };
      // (pressed again: it is still the same)
      if (unkept && JSON.stringify({ ...unkept, id: "" }) === JSON.stringify({ ...m, id: "" })) m.id = unkept.id;
      send.disabled = text.readOnly = answer.readOnly = true;
      say.textContent = "Sending…";
      const L = waiting(),
        kept = L.length < WAIT && keep([...L, m]);
      let how;
      if (kept) {
        draft = fresh();
        how = (await flush()).get(m.id) || "later";
      } else {
        unkept = m;
        how = await post(m);
        if (how === "sent") {
          unkept = null;
          // (unless something else was begun meanwhile)
          if (draft.text.trim() === words) draft = fresh();
        }
      }
      send.disabled = text.readOnly = answer.readOnly = false;
      if (how === "no" || (how === "later" && !kept)) {
        say.textContent =
          how === "no"
            ? "The inbox didn't take it. Your words are still here."
            : "The inbox can't be reached just now. Your words stay here while the game is open.";
        return;
      }
      if (!text.isConnected) return;
      const again = el("button", "", "Write something else");
      again.onclick = () => H.show("feedback");
      p.replaceChildren(
        el("h3", "", how === "sent" ? "Thank you!" : "Thank you, it will go later"),
        el(
          "p",
          "",
          how === "sent"
            ? "It's in our inbox."
            : "The inbox can't be reached just now. What you wrote is kept in this browser, and goes by itself while you play, now or the next time.",
        ),
        el("div", "row", again),
      );
      again.focus({ preventScroll: true });
    };
    p.append(
      el(
        "p",
        "",
        "Something broken, an idea, something you like? It goes to the people who make Myrgic Isles, and friends who are over don't see it.",
      ),
      el("div", "set", ...H.oneOf("What it is", KIND, draft.kind, v => (draft.kind = v))),
      label(text, "fbtext", "Your words"),
      text,
      label(answer, "fbanswer", "Want an answer? Say how to reach you"),
      answer,
      el(
        "div",
        "set",
        ...H.oneOf(
          "Details that help to find a fault",
          [
            [false, "Leave out"],
            [true, "Send along"],
          ],
          draft.more,
          v => {
            draft.more = v;
            show();
          },
        ),
      ),
      el("h3", "", "This goes along"),
      list,
      el(
        "p",
        "dim",
        "Your words, what you put in above, and nothing else from your game: not your save, and not the chat.",
      ),
      el("div", "row", send),
      say,
    );
  };
  return {
    open,
    page,
    start: h => {
      H = h;
      if (!open) return document.querySelector('#bar [data-tab="feedback"]').remove();
      // (not while everything is still loading)
      if (waiting().length) setTimeout(flush, 20000);
    },
  };
})();
