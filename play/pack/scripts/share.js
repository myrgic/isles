// Handing something on, and being handed something: the one page for it in the book, whatever it is. A link comes with a QR code, a button to copy it, the device's own share menu and a few places to send it to; a file goes to the device's share menu, or is saved where there is none.
//   SHARE.open({kind, url, name, back})    the page. kind: "visit" (the link to one's own isles), "game", "figure" (name: whose), "character" (the same; `character` makes the link) or "eidolon" (name: whose). back: what its Back button does with show (show => show("together")), or nothing
//   SHARE.button(text, o)                  a button that opens it
//   SHARE.character(q)                    the link to somebody made of the studio's parts, with all of them in it (lookcode.js)
//   SHARE.file(name, text, title)          a pack or a character, as a file; name without its ending
//   SHARE.picture(url, name)               one out of the album, with SHARE.pictures: can this device?
//   SHARE.take({text, file})               what has come: a link is followed, anything else is shown first, and only a press lets it in
// What comes in: an app that is installed is in the device's share menu (share_target, area/pack.js). area/sw.js keeps what was shared, opens #shared, and it is fetched here. #invite and #friend are what the app's icon offers when it is held (shortcuts). Anybody can make a link to any of the three, so none of them does anything by itself.
// A link to one's isles or to an eidolon is a key. So nothing is asked of any other server for this page: the code is worked out here (qr.js), a place to send it to hears of it when its button is pressed and not before, and an eidolon's is not shown before a press, and never offered to any of those places. isles.js calls start.
"use strict";
const SHARE = (() => {
  const GAME = "https://myrgic.com/isles/",
    MOST = 8e6, // (letters in a file that comes: as in packs.js)
    touch = HANDS.phone,
    $ = i => document.getElementById(i),
    enc = encodeURIComponent;
  let H = null,
    now = null, // what the page is about
    due = null; // what has come and waits until somebody can look at it

  // where this game is: a link from here leads back to it
  const at = () => (/^https?:$/.test(location.protocol) ? location.origin + location.pathname : GAME + "play/");

  // ---- where to. only: "game" for places where everybody reads along, where a key has no business
  const TO = {
    whatsapp: ["WhatsApp", (t, u) => "https://wa.me/?text=" + enc(t + " " + u)],
    telegram: ["Telegram", (t, u) => "https://t.me/share/url?url=" + enc(u) + "&text=" + enc(t)],
    // (&: iPhones want it there, the others don't mind)
    sms: ["Messages", (t, u) => "sms:?&body=" + enc(t + " " + u), "touch"],
    mail: ["Email", (t, u, s) => "mailto:?subject=" + enc(s) + "&body=" + enc(t + "\n\n" + u)],
    discord: ["Discord", () => "https://discord.com/channels/@me", "copy"],
    reddit: ["Reddit", (t, u, s) => "https://www.reddit.com/submit?url=" + enc(u) + "&title=" + enc(s), "game"],
    bluesky: ["Bluesky", (t, u) => "https://bsky.app/intent/compose?text=" + enc(t + " " + u), "game"],
    x: ["X", (t, u) => "https://x.com/intent/post?text=" + enc(t) + "&url=" + enc(u), "game"],
    facebook: ["Facebook", (t, u) => "https://www.facebook.com/sharer/sharer.php?u=" + enc(u), "game"],
  };
  const KINDS = {
    visit: {
      title: "Have friends over",
      says: "My door is open on Myrgic Isles. Come over:",
      about: "Whoever opens it lands on your isles while your door is open. Leave this page open.",
      scan: "Point a phone's camera at it",
    },
    game: {
      title: "Share Myrgic Isles",
      says: "Myrgic Isles: a sea full of islands, and room for yours.",
      about: "To the game itself, and not to your isles.",
      scan: "Point a phone's camera at it",
    },
    figure: {
      title: "Share a figure",
      says: "A figure for your table on Greenhorn Isle, in Myrgic Isles:",
      about: "Whoever opens this link can stand the figure on their own table.",
      scan: "Point a phone's camera at it",
    },
    character: {
      title: "Share a character",
      says: "Somebody for your isles, on Myrgic Isles:",
      about:
        "Whoever scans the code or opens the link has a look at them first, and can change them before they move in. What they say stays here: a file takes that along.",
      scan: "Point a phone's camera at it",
    },
    eidolon: {
      title: "An agent's link",
      says: "",
      about: "",
      scan: "For another device of yours",
    },
  };

  const button = (t, f, c = "") => {
    const b = H.el("button", c, t);
    b.onclick = f;
    return b;
  };
  const copy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      if (!field) return false;
      field.focus();
      field.select();
      return document.execCommand("copy");
    }
  };
  // the device's own menu. true: it was handed on, or whoever it is thought better of it
  const menu = async what => {
    try {
      await navigator.share(what);
      return true;
    } catch (e) {
      return e.name === "AbortError";
    }
  };
  const could = what => {
    try {
      return !!navigator.share && !!navigator.canShare && navigator.canShare(what);
    } catch (e) {
      return false;
    }
  };

  // ---- the page
  const open = o => {
    now = o;
    H.show("share");
  };
  const targets = (o, K, said) => {
    const { el, S } = H,
      last = S.sent,
      L = Object.entries(TO).filter(([, [, , only]]) => (only !== "game" || o.kind === "game") && (only !== "touch" || touch)); // prettier-ignore
    // (what was used last comes first)
    L.sort((a, b) => (b[0] === last) - (a[0] === last));
    return el(
      "div",
      "sendto",
      ...L.map(([k, [name, to, only]]) => {
        const a = el("a", "", name);
        a.href = to(K.says, o.url, K.title === "Have friends over" ? "Come over to my isles" : "Myrgic Isles");
        if (/^https/.test(a.href)) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        a.addEventListener("click", () => {
          S.sent = k;
          H.keep();
          // (it takes nothing along by itself)
          if (only === "copy")
            copy(o.url).then(ok => (said.textContent = ok ? "Copied. Paste it in " + name + "." : "Copy the link first, then paste it in " + name + ".")); // prettier-ignore
        });
        return a;
      }),
    );
  };
  const page = p => {
    const { el } = H,
      o = now;
    if (!o) return p.append(el("p", "", "There is nothing to share here."));
    if (o.came) return arrived(p, o);
    if (o.kind === "invite") return invite(p);
    const K = KINDS[o.kind],
      said = el("p", "dim", ""),
      back = o.back ? [button(o.kind === "eidolon" && o.shown ? "Hide QR" : "Back", () => o.back(H.show))] : [];
    if (o.kind === "eidolon" && o.current && !o.current()) {
      now = null;
      return p.append(el("p", "", "That link is no longer available."), ...back);
    }
    said.setAttribute("role", "status");
    if (o.kind === "eidolon" && !o.shown) {
      p.append(
        el("h3", "", "This link is a key"),
        el(
          "p",
          "",
          "Whoever has it can think for " +
            o.name +
            " on your isles: walk about, talk to your friends, and do whatever you have allowed. It stays good until you turn it off.",
        ),
        el("p", "", "Give it to your own agent, and to nobody else. Don't post it where others read along."),
        el(
          "div",
          "row",
          button("Show it", () => open({ ...o, shown: true }), "go"),
          ...back,
        ),
      );
      return;
    }
    const f = el("input", "code"),
      code = QR.svg(o.url, "A QR code of the link"),
      c = button("Copy the link", async () => {
        c.textContent = (await copy(o.url, f)) ? "Copied" : "Copy the link";
      });
    f.id = "sharelink";
    f.setAttribute("aria-label", "The link");
    f.readOnly = true;
    f.value = o.url;
    f.onfocus = () => f.select();
    const what = { title: "Myrgic Isles", text: K.says || undefined, url: o.url },
      own = navigator.share
        ? [button("Share…", async () => (await menu(what)) || (said.textContent = "That didn't work. Copy the link instead."), "go")] // prettier-ignore
        : [];
    if (!own.length) c.className = "go";
    p.append(
      el(
        "div",
        "sharing",
        ...(code ? [el("figure", "", code, el("figcaption", "", K.scan))] : []),
        el(
          "div",
          "",
          el(
            "p",
            "",
            o.kind === "eidolon"
              ? o.name +
                  "'s link is a key. Scan it on your own phone, or copy it for your own agent. Don't post it where others read along."
              : (o.name ? o.name + ". " : "") + K.about,
          ),
          f,
          el("div", "row", ...own, c, ...(o.kind === "eidolon" ? back : [])),
          ...(o.kind === "eidolon" ? [] : [targets(o, K, said)]),
          said,
          ...(o.kind === "eidolon" ? [] : back),
        ),
      ),
    );
  };
  // from the app's icon: the door is opened by a press, and the link is there to be sent at once
  const invite = p => {
    const { el } = H,
      no = el("p", "oops", "");
    no.setAttribute("role", "alert");
    const go = button(
      "Open my door",
      async () => {
        go.disabled = true;
        try {
          await TOGETHER.open();
          if (!TOGETHER.door) throw new Error("The door didn't open. Try it again.");
          if ($("book").open && now && now.kind === "invite") visit();
        } catch (e) {
          no.textContent = String((e && e.message) || e);
          go.disabled = false;
        }
      },
      "go",
    );
    p.append(
      el("p", "", "Open your door, and you get a link and a code for up to three friends."),
      el("div", "row", go),
      no,
      el(
        "p",
        "dim",
        "Your browsers connect directly, and can see each other's network address. Only do this with people you know.",
      ),
    );
  };
  const visit = () => open({ kind: "visit", url: TOGETHER.linkTo(TOGETHER.door), back: show => show("together") });

  // ---- files
  // (as .txt and not as .json: Chrome's share menu refuses that one, and its canShare doesn't say so. Packs and characters are read from either)
  const fileOf = (name, text) => {
    const f = new File([text], name + ".isles.txt", { type: "text/plain" });
    return could({ files: [f] }) ? f : null;
  };
  // under the button that was pressed: what is said over the picture lies behind an open book
  const tell = t => {
    const at = document.activeElement,
      row = $("book").open && at && at.closest("#page .row, #page figcaption");
    if (!row) return H.toast(t);
    if (!row.nextElementSibling || !row.nextElementSibling.matches(".told")) row.after(H.el("p", "dim told", ""));
    row.nextElementSibling.setAttribute("role", "status");
    row.nextElementSibling.textContent = t;
  };
  const save = (blob, name) => {
    const a = H.el("a", "");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  };
  const file = async (name, text, title) => {
    const f = fileOf(name, text);
    if (f && (await menu({ files: [f], title }))) return;
    save(new Blob([text], { type: "application/json" }), name + ".json");
    if (f) tell("It couldn't be handed on, so it is saved as a file.");
  };
  const shot = new File([new Uint8Array(1)], "a.png", { type: "image/png" });
  const picture = async (url, name) => {
    // (read here, and not fetched: the page's own pictures are in their address)
    const [head, data] = url.split(","),
      type = (/^data:(image\/\w+)/.exec(head) || [])[1] || "image/png",
      f = new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], name + "." + type.slice(6), { type });
    if (!(await menu({ files: [f], title: name }))) tell("That didn't work. Save it instead.");
  };

  // ---- what comes in
  const character = ({ name, tall, quirk, look }) =>
    at() + "#" + LOOKCODE.HEAD + LOOKCODE.write({ name, tall, quirk, look: FORMS.clean(look) });
  const take = ({ text = "", file: body = "" }) => {
    const t = String(text).slice(0, 2e4),
      l = LOOKCODE.find(t),
      v = /([^\s<>"']*)#visit=([a-z2-9]+)/.exec(t),
      g = /GREENHORN-[\w-]+\.[a-z0-9]{4}/.exec(t);
    if (body) due = { came: true, body: String(body).slice(0, MOST + 1) };
    else if (v) {
      if (!ENVIRONMENT.visitAllowed(v[0])) return H.toast(ENVIRONMENT.mismatch, "Another build");
      return follow("#visit=" + v[2]);
    } else if (g) due = { came: true, figure: g[0] };
    else if (l) due = { came: true, look: l };
    else if (/isles-relay\.|#constellation=/.test(t)) due = { came: true, key: true };
    // (a character or a pack that was sent as plain words)
    else if (/^\s*\{/.test(text)) due = { came: true, body: String(text).slice(0, MOST + 1) };
    else due = { came: true };
    look();
  };
  // (the way every link to a friend goes: together.js asks before anything happens)
  const follow = hash => {
    history.replaceState(history.state, "", hash);
    dispatchEvent(new HashChangeEvent("hashchange"));
  };
  // shown as soon as whoever plays has said who they are, and has been flown over the isles
  const look = () => {
    if (!due) return;
    if (H.settling() || ARRIVAL.on) return void setTimeout(look, 1000);
    const o = due;
    due = null;
    open(o);
  };
  // a character: named here, and looked at in the studio before they move in
  const someone = (p, no, row, wrong, called, what) =>
    p.append(
      H.el("p", "", "Somebody would like to move in: " + (clean(called) || "a character without a name") + "."),
      row(
        button(
          "Have a look at them",
          e => {
            const b = e.currentTarget,
              left = MADE.unfinished;
            if (left && !b.dataset.sure) {
              b.dataset.sure = 1;
              b.textContent = "Leave that, and look";
              return wrong([left + " isn't kept yet, and would be gone. Close this to finish first."]);
            }
            const L = MADE.take(what);
            if (L) wrong(L);
          },
          "go",
        ),
      ),
      no,
    );
  const clean = v => TOGETHER.clean(typeof v === "string" ? v : "", 32);
  const arrived = (p, o) => {
    const { el } = H,
      no = el("div", "oops"),
      leave = button("Never mind", () => $("book").close()),
      row = (...k) => el("div", "row", ...k, leave),
      wrong = L => no.replaceChildren(...L.slice(0, 8).map(t => el("p", "", t)));
    no.setAttribute("role", "alert");
    if (o.key)
      return p.append(
        el("p", "", "That link is a key for an agent or a constellation, and not a way to somebody's isles."),
        el("p", "dim", "An agent's goes into the agent. A constellation's is put in under Create, Islands."),
        row(),
      );
    if (o.figure) {
      const q = FIGURE.read(o.figure);
      if (typeof q === "string") return p.append(el("p", "", q), row());
      return p.append(
        el("p", "", "A friend has sent you a figure: " + H.cap(H.nameOf(q.n)) + "."),
        row(
          button(
            "Stand it on my table",
            () => {
              const t = FIGURE.add(q);
              if (t) return wrong([t]);
              H.show("figures");
            },
            "go",
          ),
        ),
        no,
      );
    }
    if (o.look) {
      const q = LOOKCODE.read(o.look);
      return q.problem ? p.append(el("p", "", q.problem), row()) : someone(p, no, row, wrong, q.name, q);
    }
    // a browser on a computer only says to a game that is open that something was shared, and not what (github.com/WICG/web-app-launch/issues/62)
    if (o.late)
      return p.append(
        el("p", "", "Something was shared with the game, but it was open already, and this browser doesn't pass it on then."), // prettier-ignore
        el("p", "", "A friend's link can be pasted under Connect, and a file loaded under Packs or Create."),
        row(
          button("Connect", () => H.show("together"), "go"),
          button("Packs", () => H.show("packs")),
        ),
      );
    let q = null;
    if (o.body && o.body.length <= MOST)
      try {
        q = JSON.parse(o.body);
      } catch (e) {}
    const kind = q && typeof q === "object" && typeof q.isles === "string" && q.isles,
      name = clean;
    if (kind && /^pack\//.test(kind)) {
      const busy = TOGETHER.on() || TOGETHER.visiting(),
        go = button(
          "Load it",
          async () => {
            go.disabled = true;
            const r = await PACKS.add(o.body);
            go.disabled = false;
            if (r.problems) return wrong(r.problems);
            H.show("packs");
          },
          "go",
        );
      return p.append(
        el("p", "", "A pack has come: " + (name(q.name) || "without a name") + (name(q.by) ? ", by " + name(q.by) : "") + "."), // prettier-ignore
        el(
          "p",
          "dim",
          busy
            ? "Packs can be loaded when nobody is over and you're home. Open the file again then."
            : "It is data and holds no code. One of the same id that you have already is replaced.",
        ),
        busy ? row() : row(go),
        no,
      );
    }
    if (kind && /^character\//.test(kind)) return someone(p, no, row, wrong, q.name, o.body);
    p.append(
      el("p", "", "There was nothing in that for the isles."),
      el(
        "p",
        "dim",
        "A friend's link, a pack, a character's link or file and a figure's code can be shared with the game.",
      ),
      row(),
    );
  };

  // what area/sw.js has kept, once
  const fetched = async () => {
    const got = {};
    try {
      const at = "shared " + new URL("./", location.href).pathname,
        c = await caches.open(at);
      for (const k of ["text", "file"]) {
        const r = await c.match(k);
        if (r) got[k] = await r.text();
      }
      await caches.delete(at);
    } catch (e) {}
    if (got.text || got.file) return take(got);
    // (told of twice: what came is still to be shown, or is what is being looked at: an offer, or a friend's invitation)
    const seen = $("book").open && $("page").dataset.tab;
    if (due || (seen === "share" && now && now.came) || (seen === "together" && TOGETHER.asked && !TOGETHER.visiting()))
      return;
    due = { came: true, late: true };
    look();
  };
  const called = () => {
    const h = location.hash;
    if (/^#(figure|look)=/.test(h)) {
      clear();
      return take({ text: h });
    }
    if (!/^#(shared|invite|friend)$/.test(h)) return;
    clear();
    if (h === "#shared") return void fetched();
    if (h === "#friend" || TOGETHER.on() || TOGETHER.visiting()) return after(() => H.show("together"));
    after(() => (TOGETHER.door ? visit() : open({ kind: "invite" })));
  };
  const clear = () => {
      try {
        history.replaceState(history.state, "", location.pathname + location.search);
      } catch (e) {}
    },
    after = f => (H.settling() ? void setTimeout(after, 1000, f) : f());

  // An invitation is a bearer. A change of page, close, or revoked/rotated
  // link discards the rendered code and the private page model.
  const closeKey = () => {
    if (!now || now.kind !== "eidolon") return;
    now = null;
    const p = $("page");
    if (p.dataset.tab === "share") p.replaceChildren();
  };
  const checkKey = () => {
    if (now && now.kind === "eidolon" && now.current && !now.current()) {
      const back = now.back;
      closeKey();
      if ($("book").open && $("page").dataset.tab === "share" && back) back(H.show);
    }
  };
  return {
    closeKey,
    checkKey,
    HASH: /^#(visit=|figure=|look=|shared$|invite$|friend$)/,
    menu,
    copy,
    start: h => {
      H = h;
      addEventListener("hashchange", called);
      setTimeout(called, 0);
    },
    title: () =>
      !now ? "Share" : now.came ? "Something for you" : now.kind === "invite" ? "Have friends over" : KINDS[now.kind].title, // prettier-ignore
    page,
    open,
    visit,
    button: (t, o, c) => button(t, () => open(typeof o === "function" ? o() : o), c),
    about: back => ({ kind: "game", url: GAME, back }),
    at,
    character,
    file,
    picture,
    get pictures() {
      return could({ files: [shot] });
    },
    take,
  };
})();
