// Engrams: who a character is in one world. An eidolon stays the same everywhere; a world of its own (a place of away.js with a `style`) writes an engram for them the first time they come: how they look there, laid over how they look anyway, and the values that count there. At the way in the engram goes into the portal, and whoever comes out on the other side is made from it. Back on the isles everybody is as they were.
// It is one record for each character in each world, the world's own: mine().who[who], with whatever they learnt and got there (on Greenhorn Isle the profile of lessons.js, whose figure it is). `self` in it is who they are there, and that is what is written here: {v: 1, ask: what is laid over them, a choice as choice.js takes it, or null for their own clothes, by: "place" | "agent" | "self", values: {name: 1 to MOST}, threw: whether the second throw is used up}. Plain data, made sound whenever it is read (`sound`). Everybody has as many points in all, in every world.
// A place's style: {prompt: what it is like there, for whoever dresses somebody for it, values: {name: what it is good for}, like: {quirk: a share for each value}, cut: its own clothes, for whoever has no agent, hat: for those who aren't made of the studio's parts}. Only clothes are touched: a face, a build and what somebody is stay theirs. Author: Cog.
"use strict";
const ENGRAM = (() => {
  const EACH = 4, // points for each value there is
    MOST = 8, // and as many of them in one as may be
    PART = ["top", "print", "pattern", "jacket", "legs", "shoes", "gloves", "hat", "glasses", "neck", "back2", "glow"],
    COLOUR = ["top", "trim", "jacket", "legs", "shoes", "soles", "hat", "metal"],
    // (these are what somebody is, and no clothes)
    BARE = ["paws", "hooves", "webbed", "claws", "wings", "flippers"];
  let H = null,
    A = null,
    now = null, // where I am as my engram: {p: the place, who, q, was: the body I have on the isles, id: of the one I have there}
    at = null, // what the page shows: {p, go, who, q, was: is it an old one, say}
    pics = new Map();
  const plain = o => !!o && typeof o === "object" && !Array.isArray(o),
    own = (o, k) => plain(o) && Object.hasOwn(o, k),
    names = p => Object.keys(p.style.values),
    nice = k => k[0].toUpperCase() + k.slice(1);

  // ---- the values
  // shares, whatever they are, as whole points: EACH for every value in all, 1 to MOST in each
  const share = (L, v) => {
    const all = L.length * EACH,
      w = L.map(n => (own(v, n) && Number.isFinite(v[n]) ? Math.max(0.5, Math.min(99, v[n])) : 1)),
      sum = w.reduce((a, b) => a + b, 0),
      want = w.map(x => (x / sum) * all),
      out = want.map(x => Math.max(1, Math.min(MOST, Math.floor(x))));
    for (;;) {
      const left = all - out.reduce((a, b) => a + b, 0),
        by = Math.sign(left);
      if (!by) break;
      // (to whoever is furthest from their share, and has room)
      const i = L.map((_, i) => i)
        .filter(i => (by > 0 ? out[i] < MOST : out[i] > 1))
        .sort((a, b) => by * (want[b] - out[b] - want[a] + out[a]))[0];
      out[i] += by;
    }
    return Object.fromEntries(L.map((n, i) => [n, out[i]]));
  };
  // who they are says where the points lean, and the dice have a word in it
  const throwFor = (p, quirk, die = CHANCE.of("engram").roll) => {
    const L = names(p),
      like = own(p.style.like, quirk) ? p.style.like[quirk] : {};
    return share(L, Object.fromEntries(L.map(n => [n, (like[n] || EACH) + Math.floor(die() * 5) - 2])));
  };

  // ---- the clothes
  // what somebody wants to lay over them: {ask} with nothing but clothes in it, and `held`, what was left out; or {problems}
  const clothes = raw => {
    if (!plain(raw)) return { problems: ['That has to be an object like {"part": {"hat": "straw"}}.'] };
    const { part, colour, ...rest } = raw,
      r = CHOICE.read({ ...(part === undefined ? null : { part }), ...(colour === undefined ? null : { colour }) });
    if (r.problems) return r;
    const ask = { part: {}, colour: {} },
      held = Object.keys(rest).map(k => k.slice(0, 20));
    for (const [g, L] of [
      ["part", PART],
      ["colour", COLOUR],
    ])
      // prettier-ignore
      for (const [k, v] of Object.entries(raw[g] || {})) L.includes(k) ? (ask[g][k] = v) : held.push(k);
    return { ask, held };
  };
  const lay = (look, ask) => {
    const o = FORMS.clean(look);
    for (const [k, v] of Object.entries(ask.part))
      if (!((k === "shoes" || k === "gloves") && BARE.includes(o.part[k]))) o.part[k] = v;
    Object.assign(o.colour, ask.colour);
    return FORMS.clean(o);
  };
  // an engram out of anything, or null if there is none in it
  const sound = (raw, p) => {
    if (!p.style || !plain(raw) || raw.v !== 1 || !plain(raw.values)) return null;
    const r = raw.ask ? clothes(raw.ask) : { ask: null },
      by = r.problems || raw.by === "place" ? "place" : !r.ask ? "self" : raw.by === "agent" ? "agent" : "place";
    return {
      v: 1,
      ask: by === "place" ? p.style.cut : r.ask,
      by,
      values: share(names(p), raw.values),
      threw: raw.threw === true,
    };
  };

  // ---- whose there are
  const all = p => {
      const S = p.mine();
      return plain(S.who) ? S.who : (S.who = {});
    },
    of = (n, p) => (p.style && own(all(p), n) && plain(all(p)[n]) ? sound(all(p)[n].self, p) : null),
    put = (n, p, q) => {
      const L = all(p);
      if (!own(L, n) || !plain(L[n])) L[n] = {};
      L[n].self = q;
      H.keep();
    },
    // the studio's parts somebody is made of. None: one of ours, or a shape of their own, or a part of theirs isn't here
    lookOf = n => {
      const c = MADE.of(n);
      return c && c.look && !PIECES.missing(c.look).length ? c.look : null;
    };
  // somebody as their engram there has them, as a character of their own, so that a friend who is there too sees them so. The same one each time, for the same look
  const form = (n, p, q) => {
    const own = RESIDENTS.there(n, p.id),
      look = q.ask && lookOf(n);
    if (!look && !(q.ask && own && own.model)) return null;
    const c = MADE.of(n) || {
        name: H.cap(H.nameOf(n)),
        body: "wingnut",
        head: "wingnut",
        tall: own.tall,
        quirk: WORDS.quirk[n],
      },
      o = look && lay(look, q.ask),
      t = [n, p.id, c.name, c.tall, JSON.stringify(o || own.model)].join("|");
    let a = 7,
      b = 11;
    for (const x of t) {
      a = (a * 31 + x.charCodeAt(0)) % 2176782336;
      b = (b * 37 + x.charCodeAt(0)) % 2176782336;
    }
    const id = "c_" + [a, b].map(v => v.toString(36).padStart(6, "0")).join("");
    return Object.assign({}, c, { id, look: o || undefined, model: o ? MADE.modelOf(o) : own.model, pal: {}, says: [], stood: undefined }); // prettier-ignore
  };

  // ---- in, and out again (away.js)
  const into = p => {
    now = null;
    const who = A.st.me.name,
      q = of(who, p);
    if (!q) return;
    now = { p, who, q, was: null, id: "" };
    // (whatever is wrong with their form there, they get in: as they are)
    try {
      const c = form(who, p, q),
        m = A.st.me;
      if (!c || !MADE.wear(c)) return;
      const b = A.being(c.id, m.x, m.z);
      if (!b) return MADE.shed(c.id);
      b.yaw = b.want = m.yaw;
      now.was = m;
      now.id = c.id;
      A.st.me = b;
    } catch (e) {
      LOG.write("warn", "No form for " + p.NAME + ": " + String(e).slice(0, 120));
    }
  };
  const out = () => {
    const w = now;
    now = null;
    if (!w || !w.was) return;
    // (whoever was changed or said goodbye to while there has another body by now, and the old one is gone)
    if (A.st.me.name === w.id) A.st.me = w.was;
    MADE.shed(w.id);
  };
  // whoever I am there, by the name they have on the isles
  const real = n => (now && now.id && n === now.id ? now.who : n);
  // what a value is there, counted from the middle: 0 for whoever has no engram
  const more = k => (now && own(now.q.values, k) ? now.q.values[k] - EACH : 0);
  // those who aren't made of parts wear the place's hat, and that is all that is laid over them
  const scene = s => {
    if (now && !now.was && now.q.ask && now.p.style.hat) MORE.hatted(s, A.st.me, now.p.style.hat);
  };

  // ---- the way in. go: what takes me there. The first time the page comes before it
  const gate = (p, go) => {
    const who = A.st.me.name;
    if (!p.style || of(who, p)) return go();
    // (an agent that plays by words has no page to press: it goes in the place's clothes, and they can be changed later)
    if (BOT.mine) {
      put(who, p, draft(p, who));
      return go();
    }
    open(p, go);
  };
  const draft = (p, who) => ({ v: 1, ask: p.style.cut, by: "place", values: throwFor(p, WORDS.quirk[who]), threw: false }); // prettier-ignore
  const open = (p, go = null, who = A.st.me.name) => {
    const q = of(who, p),
      // (closed half way: it lies there as it was left, and the dice too)
      left = !q && at && at.p === p && at.who === who ? at.q : null;
    at = { p, go, who, was: !!q, q: q || left || draft(p, who) };
    H.show("engram");
  };

  // ---- pictures
  const pic = (n, p, q, px, yaw = -0.4) => {
    const c = q && form(n, p, q),
      key = (c ? c.id : n) + px + yaw;
    let u = pics.get(key);
    if (!u) {
      if (c) {
        const d = MADE.draft(c),
          // (a moment when they aren't blinking)
          t = [0, 40, 80, 120, 160].find(t => !A.monPose(d.name, { ph: 0, amp: 0, run: 0, t, id: 0, yaw: 0, fine: 1 }).shut); // prettier-ignore
        u = H.portrait(d.name, px, yaw, d, t);
      } else u = H.portrait(n, px, yaw);
      if (pics.size > 40) pics.clear();
      pics.set(key, u);
    }
    return u;
  };

  // ---- what an agent is told, and what it answers
  const guide = (p, n) => {
    const look = lookOf(n);
    return `${H.cap(H.nameOf(n))} is about to go into a world called ${p.NAME}, and there they wear what fits it. Dress them for it.

What it is like there: ${p.style.prompt}

What they wear now: ${CHOICE.brief(look)}

Answer with one JSON object and nothing else, for instance {"part": {"top": "shirt", "hat": "straw"}, "colour": {"top": "#f0e4c8"}}. Leave out what is to stay. They have to be known again: keep something of theirs, a colour or a thing they never take off.

"part", a word for each:
${PART.map(k => "  " + k + ": " + Object.keys(FORMS.PARTS[k]).join(", ")).join("\n")}

"colour", each "#rrggbb": ${COLOUR.map(k => k + " (" + FORMS.COLOURS[k][0] + ")").join(", ")}.
`;
  };
  // "" or why not
  const answer = text => {
    const [t] = /\{[^]*\}/.exec(String(text).slice(0, 9000)) || [];
    if (!t) return 'There is no answer in that. It looks like {"part": {"hat": "straw"}}.';
    let o = null;
    try {
      o = JSON.parse(t);
    } catch (e) {
      return "That isn't whole: " + e.message;
    }
    const r = clothes(plain(o) && plain(o.look) ? o.look : o);
    if (r.problems) return r.problems.slice(0, 3).join(" ");
    if (!Object.keys(r.ask.part).length && !Object.keys(r.ask.colour).length) return "There are no clothes in that.";
    at.q = { ...at.q, ask: r.ask, by: "agent" };
    at.say = r.held.length ? "Dressed. Left as it was, for it is no clothes: " + r.held.slice(0, 6).join(", ") + "." : "Dressed."; // prettier-ignore
    return "";
  };

  // ---- the page
  const bars = (p, q) =>
    H.el(
      "div",
      "values",
      ...names(p).map(k => {
        const d = H.el("div", "", H.el("b", "", nice(k)), H.el("i", ""), H.el("span", "", String(q.values[k])), H.el("small", "", p.style.values[k])); // prettier-ignore
        d.style.setProperty("--k", q.values[k] / MOST);
        return d;
      }),
    );
  const page = box => {
    const { el } = H;
    if (!at) {
      box.append(el("p", "", "There is no engram open. A world of its own asks for one at the way in."));
      return;
    }
    const { p, who, q } = at,
      name = H.cap(H.nameOf(who)),
      parts = !!lookOf(who),
      shaped = !parts && !!RESIDENTS.there(who, p.id),
      again = () => {
        box.replaceChildren();
        page(box);
      },
      b = (t, go, c = "") => {
        const e = el("button", c, t);
        e.onclick = go;
        return e;
      },
      fig = (src, t) => {
        const i = el("img");
        i.src = src;
        i.alt = "";
        return el("figure", "", i, el("figcaption", "", t));
      },
      word = el("p", "dim", at.say || "");
    word.setAttribute("role", "status");
    const there = fig(pic(who, p, q, 176), "There");
    if (!parts && !shaped && q.ask && p.style.hat) {
      const i = el("img", "hat");
      i.src = pic(p.style.hat, p, null, 64);
      i.alt = "With a hat on";
      there.append(i);
    }
    at.say = "";
    box.append(
      el("p", "", at.was ? "Who " + name + " is on " + p.NAME + "." : p.NAME + " is a world of its own, and has written an engram for " + name + ": who they are there. The portal takes it, and makes you from it on the other side. Back on the isles you are as you were."), // prettier-ignore
      el(
        "div",
        "engram",
        fig(pic(who, p, null, 176), "On the isles"),
        there,
        el("div", "counts", el("h3", "", "What counts there"), bars(p, q)),
      ),
    );
    const dress = (ask, by) => () => {
      at.q = { ...q, ask, by };
      again();
    };
    const row = [
      [p.NAME + "'s clothes", "place", p.style.cut],
      [RESIDENTS.there(who, p.id) ? "As they are" : "Their own", "self", null],
    ].map(([t, by, ask]) => {
      const e = b(t, dress(ask, by));
      e.setAttribute("aria-pressed", q.by === by);
      return e;
    });
    box.append(el("div", "row", ...row));
    if (parts) {
      const d = el("details", "", el("summary", "", q.by === "agent" ? "Dressed by your agent" : "Let your agent dress them")), // prettier-ignore
        t = el("textarea"),
        l = el("label", "ask", "What it answered"),
        copy = b("Copy what to ask", async () => {
          const g = guide(p, who);
          try {
            await navigator.clipboard.writeText(g);
            copy.textContent = "Copied";
          } catch (e) {
            t.value = g;
            t.select();
            copy.textContent = "It's in the box: copy it";
          }
        });
      t.id = "engramsay";
      t.rows = 3;
      t.spellcheck = false;
      l.htmlFor = t.id;
      d.append(
        el("p", "dim", "Claude, or whoever you talk to, knows what it is like there once you give them this. Then put in here what they answer."), // prettier-ignore
        el("div", "row", copy),
        l,
        t,
        el(
          "div",
          "row",
          b("Dress them so", () => {
            const no = answer(t.value);
            if (no) return (word.textContent = no);
            again();
          }),
        ),
      );
      box.append(d);
    } else if (q.ask && !shaped) box.append(el("p", "dim", name + " isn't made of the studio's parts, so a hat is all there is to put on them. Whoever you make under Create, Characters can be dressed from head to foot.")); // prettier-ignore
    box.append(word);
    if (!at.was) {
      const dice = b(q.threw ? "Thrown again" : "Throw again, once", () => {
        at.q = { ...q, values: throwFor(p, WORDS.quirk[who]), threw: true };
        at.say = "Those are the ones, then.";
        again();
      });
      dice.disabled = q.threw;
      box.append(
        el("p", "dim", names(p).length * EACH + " points for everybody. Who they are says where they lean, and the dice have a word in it."), // prettier-ignore
        el("div", "row", dice),
      );
    } else box.append(el("p", "dim", "What they wear there can be changed. What counts there stays."));
    box.append(
      el(
        "div",
        "row last",
        b(
          at.go ? "Put it in, and go" : "Keep it so",
          () => {
            const { go, q } = at;
            put(who, p, q);
            at = null;
            if (go) go();
            else H.show("figures");
          },
          "go",
        ),
      ),
    );
  };
  // somebody small, on a table, as this engram has them: what to draw them by. The name they have on the isles, if they look the same there
  const small = (n, p, q) => {
    const c = q && form(n, p, q);
    return c && MADE.guise(c.id, { like: "wingnut", model: c.model, tall: c.tall }) ? c.id : n;
  };
  // on the page of figures: a line of what counts there
  const line = (q, p) => {
    return q && names(p).map(k => nice(k) + " " + q.values[k]).join(", "); // prettier-ignore
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    EACH,
    MOST,
    share,
    throwFor,
    clothes,
    lay,
    sound,
    of,
    gate,
    open,
    into,
    out,
    real,
    more,
    scene,
    page,
    pic,
    line,
    small,
    get on() {
      return now;
    },
    get at() {
      return at;
    },
  };
})();
