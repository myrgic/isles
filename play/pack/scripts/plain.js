// The Isles in words: a page of text and buttons in place of the picture, for whoever reads instead of seeing. An agent that clicks in a browser, somebody with a screen reader, a computer without a graphics card. With ?words in the address the page (page.html) sets ISLES_UNSEEN before the engine is there, so nothing is drawn, WebGL isn't asked for, and the land is the lighter one (area/area.js). The game is the same.
//   PLAIN.start(h)        bot.js, with what it has itself. Does nothing on a page that draws
//   PLAIN.typed(line)     one line as somebody types it ("go dock", "Fish", "say hello"): a promise of {text, isError}. IslesBot.type is this, and isles-words.js passes on what is typed there
//   PLAIN.began(r)       bot.js: start went well, and this is what it said
//   PLAIN.HELP            what can be typed
// Everything here goes through IslesBot.call, so what an agent may do is decided there (bot.js) and nowhere else.
"use strict";
const PLAIN = (() => {
  const HELP = `look                 where you are, who is near, where you can go, what you can do
go dock              walk to a place, somebody, an island, a way such as 30 north, or x,z. run dock is faster, follow Cog stays with them
say hello            aloud, 120 letters at most
wave, Fish ...       whatever look says you can do, in its words
reflex bite pull     say beforehand what you do when something happens: when it bites, pull. Fish, this, then wait
wait 20              let time go by until somebody speaks or something bites
see                  what is before your eyes, in words. see north turns your head
cards, critters      by themselves they say how things stand; "cards bet 4", "critters catch"
stop                 stand still
start Dot as cog     begin, with a name and a character
A tool of IslesBot with more than one thing to say: go {"to": "dock", "run": true}`;
  const $ = i => document.getElementById(i),
    WAYS = ["north", "east", "south", "west"],
    PULL = "Pull as soon as something bites",
    LINES = 40; // (so much of what went before is kept on the page)
  const drawn = new Map(); // (what each part of the page was made of)
  let H = null,
    ours = 0, // when a button here was last pressed
    asking = false,
    running = 0;

  // ---- a line, as a tool and its arguments
  const parse = line => {
    const s = String(line).trim(),
      tools = new Map(IslesBot.tools.map(t => [t.name, t.inputSchema])),
      first = s.split(/\s+/)[0] || "look",
      word = first.toLowerCase(),
      rest = s.slice(first.length).trim();
    if ((word === "follow" || word === "run") && rest && !rest.startsWith("{"))
      return { name: "go", args: { to: rest, [word]: true } };
    if (word === "reflex" && rest && !rest.startsWith("{")) {
      const [when, ...then] = rest.split(/\s+/);
      return { name: word, args: { when, ...(then.length ? { then: then.join(" ") } : {}) } };
    }
    if (word === "start" && rest && !rest.startsWith("{")) {
      const m = /^(.*?)(?:(?:^|\s+)as\s+(\S+))?$/i.exec(rest);
      return { name: "start", args: { ...(m[1] ? { name: m[1] } : {}), ...(m[2] ? { as: m[2].toLowerCase() } : {}) } };
    }
    // (what one can do there may begin with a word that is a tool's as well, and it is the longer one that is meant)
    const offer = FEET.made && FEET.made.choices().do.find(t => t.toLowerCase() === s.toLowerCase());
    if (offer) return { name: "do", args: { what: offer } };
    // (anything else is something to do, and what can be done is for the game to say)
    if (!tools.has(word)) return { name: "do", args: { what: s } };
    const { properties: P, required } = tools.get(word);
    if (rest.startsWith("{")) {
      try {
        return { name: word, args: JSON.parse(rest) };
      } catch (e) {
        throw new Error("What stands in { } has to be JSON.");
      }
    }
    const main = required.find(k => k !== "who") || (P.at ? "at" : P.seconds ? "seconds" : "");
    if (!rest) {
      if (required.includes("what") && word !== "do") {
        const e = P.what.enum;
        return { name: word, args: { what: e && !e.includes("look") ? "list" : "look" } };
      }
      if (required.length) throw new Error(word + " what? help says more.");
      return { name: word, args: {} };
    }
    if (!main) throw new Error(word + " takes nothing like that. help says more.");
    if (P[main].type === "number") {
      if (!/^\d+(\.\d+)?$/.test(rest)) throw new Error(word + " takes a number.");
      return { name: word, args: { [main]: +rest } };
    }
    const n = /^(\S+)\s+(\S+)$/.exec(rest);
    if (n && P.shells && /^\d+$/.test(n[2])) return { name: word, args: { [main]: n[1], shells: +n[2] } };
    if (n && word === "isles" && /^\d+$/.test(n[2])) return { name: word, args: { what: n[1], id: +n[2] } };
    if (n && word === "eidolon") return { name: word, args: { what: n[1], who: n[2] } };
    return { name: word, args: { [main]: rest } };
  };
  const typed = async line => {
    if (/^\s*(help|\?)\s*$/i.test(line)) return { text: HELP, isError: false };
    let p;
    try {
      p = parse(line);
    } catch (e) {
      return { text: e.message, isError: true };
    }
    return IslesBot.call(p.name, p.args);
  };

  // ---- the page
  const log = () => $("plainlog"),
    now = () => $("plainnow"),
    does = () => $("plaindo"),
    goes = () => $("plaingo"),
    state = () => $("plainstate");
  const el = (...a) => H.el(...a),
    button = (t, f) => {
      const b = el("button", "", t);
      b.type = "button";
      b.onclick = f;
      return b;
    };
  // idle: nothing was pressed. Then where one can go stays as it is, for those buttons change places with every step somebody takes, under the hand of whoever is about to press one
  const choices = idle => {
    if (H.settling() || !FEET.made) return;
    const c = FEET.made.choices();
    // (what is the same stays: somebody may be about to press it)
    const fill = (e, L, f) => {
      const key = JSON.stringify(L);
      if (drawn.get(e) === key) return;
      drawn.set(e, key);
      e.replaceChildren(...L.map(f));
    };
    const place = ([to, where]) => button(to + (where ? ", " + where : ""), () => take("go " + to));
    fill($("plainhints"), c.hints, t => el("p", "", t));
    // (a bite is over before anybody has read of it and pressed)
    fill(
      does(),
      [...(c.fishing ? [PULL] : []), ...c.do],
      t =>
      button(t, () => take(t, t === PULL ? { name: "reflex", args: { when: "bite", then: "pull" } } : { name: "do", args: { what: t } })), // prettier-ignore
    );
    if (idle) return;
    fill($("plainisles"), c.isles, place);
    fill(goes(), [...c.go, ...WAYS.map(w => ["30 " + w])], place);
  };
  // what was there goes into the list of what went before: what came of it, and what was heard and happened
  const show = (asked, r) => {
    const T = r.text.split("\n"),
      at = T.findIndex(l => l.startsWith("You are ")),
      news = T.filter((l, i) => l && (at < 0 || i < at || l.startsWith("- ")));
    // (beside the buttons, for that is where whoever presses them looks)
    $("plainnews").replaceChildren(...news.map(t => el("p", "", t)));
    if (asked) news.unshift("> " + asked);
    log().append(...news.map(t => el("li", "", t)));
    while (log().children.length > LINES) log().firstChild.remove();
    log().scrollTop = 1e9;
    now().textContent = at < 0 ? now().textContent || r.text : T.slice(at).join("\n");
    choices(!asked && drawn.size > 0);
  };
  const take = async (line, p) => {
    ours = Date.now();
    running++;
    state().textContent = "Doing: " + line + " …";
    // (only for what is pressed here: a script in the same page is an agent all the same)
    BOT.person(human);
    let r;
    try {
      r = p ? await IslesBot.call(p.name, p.args) : await typed(line);
    } finally {
      if (running < 2) BOT.person(false);
    }
    running--;
    show(line, r);
    $("plainnews").scrollIntoView({ block: "nearest" });
    if (!running) state().textContent = (r.isError ? "That didn't work: " : "Done: ") + line;
    listen();
    return r;
  };
  // While somebody plays by these buttons, what is said to them comes by itself. Not for a script that asks by IslesBot: it would find that everything has been told already
  const listen = async () => {
    if (asking) return;
    asking = true;
    let bit = false;
    try {
      while (Date.now() - ours < 300000) {
        const why = await FEET.get().wait(2);
        // (as long as something bites the answer to that comes at once, each time: without a pause nothing else on the page would get its turn again)
        await new Promise(ok => setTimeout(ok, 500));
        const still = bit && why === "a bite";
        bit = why === "a bite";
        if (running || !BOT.allowed) continue;
        const quiet = why === "nothing new" || still;
        if (quiet && !FEET.get().news) {
          choices(true);
          continue;
        }
        show("", { text: FEET.get().look() });
        state().textContent = quiet ? "Something is new." : why.replace(/^./, c => c.toUpperCase()) + ".";
      }
    } finally {
      asking = false;
    }
  };
  let pressed = false,
    human = false; // whoever presses here says they are a person
  const playing = r => {
    $("plainbegin").hidden = true;
    $("plainplay").hidden = false;
    show("", r);
    state().textContent = "You are on the isles. Press what you want to do, or type it.";
    // (a script that began by IslesBot does its own looking)
    if (!pressed) return;
    $("plainnews").focus();
    ours = Date.now();
    listen();
  };
  // Whose isles these are is asked each time the page opens: a browser may have those of the person it belongs to, and an agent that was only given a link is to have its own
  const begin = () => {
    const box = $("plainbegin"),
      who = el("fieldset", ""),
      kinds = [
        ["agent", "An agent. Others see (agent) after the name"],
        ["person", "A person"],
      ].map(([v, t]) => {
        const i = el("input", "");
        Object.assign(i, { type: "radio", name: "plainwho", value: v, checked: v === "agent" });
        const l = el("label", "");
        l.append(i, " " + t);
        return l;
      });
    who.append(el("legend", "", "Who plays?"), ...kinds);
    const go = async args => {
      human = box.querySelector("input[value=person]").checked;
      BOT.person(human);
      pressed = true;
      const r = await IslesBot.call("start", args);
      pressed = false;
      BOT.person(false);
      if (r.isError) state().textContent = r.text;
    };
    if (H.settling()) {
      const f = el("form", ""),
        name = el("input", ""),
        as = el("select", ""),
        ok = el("button", "", "Begin"),
        a = el("label", "", "Your name "),
        b = el("label", "", "Whose body you play ");
      Object.assign(name, { maxLength: 16, required: true, autocomplete: "off", id: "plainname" });
      Object.assign(as, { id: "plainas", required: true });
      as.append(
        Object.assign(el("option", "", "Choose one"), { value: "" }),
        ...H.people().map(k => Object.assign(el("option", "", H.nameOf(k)), { value: k })),
      );
      a.append(name);
      b.append(as);
      f.append(a, b, who, ok);
      f.onsubmit = e => {
        e.preventDefault();
        go({ name: name.value, as: as.value });
      };
      box.replaceChildren(el("h2", "", "Begin"), el("p", "", "These isles are new, and will be yours. They are kept in this browser."), f, el("p", "dim", "By script it goes as well: IslesBot.help() says how.")); // prettier-ignore
      return;
    }
    const mine = SLOTS.list().find(q => q.on) || {},
      more = SLOTS.list().filter(q => !q.on && !q.broken),
      isles = async args => {
        const r = await IslesBot.call("isles", args);
        state().textContent = r.text;
      };
    box.replaceChildren(
      el("h2", "", "Whose isles?"),
      el("p", "", "Somebody has played in this browser before. Go on with these isles only if they are yours. New ones lie beside them and change nothing there."), // prettier-ignore
      who,
      button("Begin new isles of my own", () => isles({ what: "new" })),
      button("Go on as " + (mine.name || H.nameOf(mine.me || H.S.me)), () => go({})),
      ...more.map(q => button("Open the isles of " + (q.name || H.nameOf(q.me) || "nobody yet") + ", number " + q.id, () => isles({ what: "open", id: q.id }))), // prettier-ignore
    );
  };
  return {
    HELP,
    typed,
    // the isles are begun, by whatever way
    began: r => PLAIN.on && $("plainplay").hidden && playing(r),
    get on() {
      return document.documentElement.classList.contains("words");
    },
    start: h => {
      H = h;
      // (a page that draws has no use for it, and whoever goes through that page by script would take it for a way to type)
      if (!PLAIN.on) return $("plain").remove();
      // (the picture's keys and strokes aren't wanted here: they would keep the page from scrolling, and Space from pressing a button)
      for (const k of ["keydown", "keyup", "wheel"])
        addEventListener(k, e => (e.target === document.body || $("plain").contains(e.target)) && e.stopPropagation(), true); // prettier-ignore
      // (once everything else has started)
      setTimeout(() => {
        if (!BOT.allowed) {
          state().textContent = "Agents may not play in this browser: its owner has said so, under Connect, Agents, in the game itself."; // prettier-ignore
          return;
        }
        $("plainform").onsubmit = e => {
          e.preventDefault();
          const i = $("plainline"),
            t = i.value;
          i.value = "";
          take(t || "look");
        };
        for (const b of document.querySelectorAll("#plainmore button"))
          b.onclick = () =>
            b.dataset.page ? document.querySelector('#bar [data-tab="' + b.dataset.page + '"]').click() : take(b.value);
        state().textContent = "The isles are ready.";
        begin();
      }, 0);
    },
  };
})();
