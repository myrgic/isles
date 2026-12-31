// The bag: who is in your team, every kind there is, and what else you have found. A page for each of them says what it is like, what it can do and what it will be. Opened with the purse, or I. What a bug is and what its numbers come to is bugs.js (BUGS.book); here it is only shown, sorted, named and moved about. isles.js puts these pages into the book. Author: Cog.
"use strict";
const BAG = (() => {
  const TABS = {
      team: "Team",
      bugs: "Dex",
      items: "Items",
      kitchen: "Kitchen",
      garden: "Garden",
      hats: "Hats",
      league: "League",
    },
    SORTS = [
      ["new", "Newest"],
      ["lv", "Level"],
      ["t", "Nature"],
    ],
    STATS = [
      ["Health", "How much it can take"],
      ["Hits", "How hard it hits"],
      ["Guard", "How well it holds"],
      ["Quick", "Who goes first"],
    ],
    TURNS = 24,
    NAME = 14;
  let H = null,
    K = null, // BUGS.book
    back = null, // where a page of one of them leads back to: {tab, top}
    turned = new Map(),
    // the dex: which side of it is open, and which kinds are shown
    side = "kinds",
    show = { which: "all", at: "" };
  const el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k.flat(9).filter(v => v !== null && v !== undefined));
      return e;
    },
    press = (c, f, ...k) => {
      const b = el("button", c, ...k);
      b.onclick = f;
      return b;
    },
    bar = (v, c) => {
      const u = el("u"),
        i = el("i", "bar", u);
      u.style.width = Math.max(0, Math.min(1, v)) * 100 + "%";
      if (c) u.style.background = c;
      i.setAttribute("aria-hidden", "true");
      return i;
    },
    and = L => (L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L.at(-1) : L[0] || ""),
    hue = k => K.natures[K.bugs[k].t].c,
    mine = () => K.mine(),
    all = () => [...mine().team, ...mine().box],
    picture = (k, px, dark) => {
      const i = H.face(k, px);
      if (dark) i.classList.add("dark");
      return i;
    };

  // ---- from one page to another
  // what the page that was drawn last is of
  let shown;
  // what: {m: one of mine} or {k: a kind}
  const open = (tab, what) => {
    const p = document.getElementById("page");
    // (from one of them to the next, it still leads back to the list)
    if (!back) back = { tab, top: p.scrollTop };
    H.show(tab, what);
  };
  const leave = () => {
    const b = back;
    back = null;
    H.show(b.tab);
    document.getElementById("page").scrollTop = b.top;
  };

  // ---- one of them, to be turned about with a finger. Each side is drawn once
  const figure = (k, n = k) => {
    const im = new Image(),
      b = el("button", "figure", im),
      step = () => ((Math.round(yaw) % TURNS) + TURNS) % TURNS,
      draw = () => {
        due = 0;
        if (!b.isConnected) return;
        const s = step(),
          id = n + s;
        if (!turned.has(id)) {
          if (turned.size > 90) turned.clear();
          turned.set(id, H.portrait(n, 160, -0.5 + (s / TURNS) * Math.PI * 2));
        }
        im.src = turned.get(id);
      },
      soon = () => due || (due = setTimeout(draw, 16));
    let yaw = 0,
      due = 0,
      held = null,
      went = false;
    im.alt = "";
    im.draggable = false;
    b.style.setProperty("--hue", hue(k));
    b.setAttribute("aria-label", "Turn " + K.bugs[k].name + " round");
    b.onpointerdown = e => {
      held = { x: e.clientX, yaw };
      went = false;
      b.setPointerCapture(e.pointerId);
    };
    b.onpointermove = e => {
      if (!held) return;
      const d = e.clientX - held.x;
      if (Math.abs(d) > 6) went = true;
      if (!went) return;
      yaw = held.yaw + d / 14;
      soon();
    };
    b.onpointerup = b.onpointercancel = () => (held = null);
    b.onclick = () => {
      if (!went) {
        yaw = Math.round(yaw) + 3;
        soon();
      }
      went = false;
    };
    soon();
    return b;
  };

  // ---- the parts of a page
  // whom it is strong on, what it has about it, and the whole ring behind a touch
  const rings = k => {
    const t = K.bugs[k].t,
      q = WHEEL.against(t),
      kn = WHEEL.knack(k),
      more = el("details", "wheel", el("summary", "", "Who gets the better of whom"), WHEEL.ring(t));
    return el(
      "div",
      "nature",
      kn ? el("p", "knk", el("b", "", kn.name), " " + kn.say + ".") : null,
      el(
        "p",
        "versus",
        ...(q
          ? [el("span", "", "Strong on ", K.nature(q.beats)), el("span", "", "Wary of ", K.nature(q.fears))]
          : [el("span", "", "Strong on everybody, and wary of everybody")]),
      ),
      more,
    );
  };
  // its numbers, beside the most that any kind has at that level
  const numbers = (m, plain) => {
    const of = (q, i) => (i ? K.stat(q, i) : K.most(q)),
      top = i => Math.max(...Object.keys(K.bugs).map(k => of({ k, lv: m.lv }, i)));
    return el(
      "dl",
      "stats",
      STATS.map(([n, why], i) => {
        const t = el("dt", "", n);
        t.title = why;
        return [t, el("dd", "", bar(of(m, i) / top(i), hue(m.k)), plain ? null : el("b", "", "" + of(m, i)))];
      }),
    );
  };
  const move = (v, at) => {
    const q = K.moves[v];
    return el(
      "li",
      "move",
      el("b", "", q.name),
      K.nature(q.t),
      at ? el("span", "at", at) : null,
      el("small", "", q.say + "."),
      el(
        "small",
        "how",
        [q.p ? "Power " + q.p + (q.n ? ", up to " + q.n + " times" : "") : "", "lands " + q.a + " in 100"]
          .filter(Boolean)
          .join(" · "),
      ),
    );
  };
  // what it was and what it will be, as far as you have seen
  const line = k => {
    let a = k;
    for (let f; (f = Object.keys(K.bugs).find(o => K.bugs[o].grows && K.bugs[o].grows[0] === a));) a = f;
    const L = [];
    for (let q = a, at = 0; q; [q, at] = K.bugs[q].grows || []) L.push([q, at]);
    if (L.length < 2) return null;
    return [
      el("h3", "", "How it grows"),
      el(
        "div",
        "line",
        L.map(([q, at]) => {
          const known = mine().seen[q] || mine().got[q],
            e = el(
              "div",
              "stage" + (q === k ? " now" : ""),
              picture(q, 96, !known),
              el("b", "", known ? K.bugs[q].name : "?"),
              el("small", "", at ? "At level " + at : "To begin with"),
            );
          return e;
        }),
      ),
    ];
  };
  const where = k => {
    const q = K.bugs[k],
      from = Object.keys(K.bugs).find(o => K.bugs[o].grows && K.bugs[o].grows[0] === k),
      grown = from && mine().seen[from] ? "Grows from " + K.bugs[from].name : "";
    return (
      [
        q.where.length
          ? and(q.where.map(H.isleName)) + (q.hours ? (q.hours.includes("night") ? ", after dark" : ", by day") : "")
          : "",
        grown,
      ]
        .filter(Boolean)
        .join(". ") || "Nobody knows where"
    );
  };
  const head = (k, title, sub, ...more) => headed(k, k, title, sub, ...more);
  const headed = (k, n, title, sub, ...more) =>
    el("div", "critter", figure(k, n), el("div", "who1", title, el("p", "sub", K.nature(K.bugs[k].t), sub), ...more));
  const backTo = () => {
    const b = press("back", leave, "‹ " + TABS[back ? back.tab : "team"]);
    b.id = "bagback";
    b.dataset.back = "";
    return b;
  };

  // ---- looking after one, and sending it out (care.js)
  const HEART = 5,
    // what each place is good for
    FOR = {
      hearth: "close by",
      palm: "shells",
      pine: "learning",
      ember: "learning most",
      lantern: "presents",
      loose: "some of all",
    },
    out = q =>
      q.finds.n
        ? K.nm(q.m) +
          " has been out at " +
          H.isleName(q.w) +
          " for " +
          CARE.span(q.mins) +
          ". " +
          (CARE.told(q.finds) ? "It has " + CARE.told(q.finds) + "." : "Nothing yet.") +
          (q.finds.full ? " It can't carry any more." : "")
        : K.nm(q.m) + " is on its way to " + H.isleName(q.w) + ".",
    home = () => {
      const L = CARE.call();
      back = null;
      H.show("team");
      if (L.length) H.toast(L.join(" "), "Home again");
    };
  let said = null; // what one of them did about it: {m, t}
  const care = (m, again) => {
    const p = CARE.of(m),
      does = (a, t) =>
        press(
          "",
          () => {
            said = { m, t: CARE.does(m, a) };
            if (mine().team[0] === m) BUGS.gladden();
            const top = document.getElementById("page").scrollTop;
            again();
            document.getElementById("page").scrollTop = top;
            const b = [...document.querySelectorAll("#page .care button")].find(b => b.textContent === t);
            if (b) b.focus({ preventScroll: true });
          },
          t,
        ),
      word = el("p", "answer", said && said.m === m && !said.ate ? said.t : ""),
      hearts = el("span", "hearts", "♥".repeat(p.hearts) + "♡".repeat(HEART - p.hearts)),
      go = el("div", "goes");
    word.role = "status";
    hearts.role = "img";
    hearts.setAttribute("aria-label", p.hearts + " of " + HEART + " hearts");
    const alone = mine().team.length === 1 && mine().team[0] === m,
      busy = CARE.trip();
    if (busy) go.append(el("p", "dim", K.nm(busy.m) + " is out at " + H.isleName(busy.w) + ". One goes at a time."));
    else if (alone) go.append(el("p", "dim", "It's the only one with you, and stays."));
    else
      go.append(
        el("p", "dim", "It looks about by itself, also while you aren't here, for twelve hours at most."),
        el(
          "div",
          "places",
          CARE.PLACES.map(w =>
            press(
              "",
              () => {
                const S = mine(),
                  i = S.team.indexOf(m);
                if (!CARE.send(m, w)) return;
                if (i >= 0) S.box.push(...S.team.splice(i, 1));
                H.keep();
                back = null;
                H.show("team");
              },
              H.isleName(w),
              el("small", "", FOR[w]),
            ),
          ),
        ),
      );
    return el(
      "section",
      "care",
      el("h3", "", "How it is ", hearts),
      el(
        "dl",
        "stats",
        [
          ["Fed", p.food],
          ["Happy", p.joy],
        ].map(([n, v]) => {
          const d = el("dd", "", bar(v / PET.FULL, v < 40 ? "#c77a00" : "#0b7a66"));
          d.setAttribute("aria-label", v + " of " + PET.FULL);
          return [el("dt", "", n), d];
        }),
      ),
      el("div", "acts", does("pat", "Pat it"), does("feed", "Give it a leaf"), does("play", "Play")),
      word,
      el("h3", "", "Send it out"),
      go,
    );
  };
  // ---- out of the kitchen: to eat now, or to hold for a battle
  const snacks = (m, again) => {
    const L = SNACKS.got(),
      known = DEX.of(m.k).likes,
      ate = el("p", "answer", said && said.m === m && said.ate ? said.t : ""),
      then = f => () => {
        const t = f();
        said = t ? { m, t, ate: 1 } : null;
        H.keep();
        stay(again);
      };
    ate.role = "status";
    const top = el("h3", "", "Something from the kitchen");
    top.tabIndex = -1;
    return el(
      "section",
      "snacks",
      top,
      el(
        "p",
        "dim",
        "It can eat it now, or hold it: then it eats it by itself, when it is down to half its health in a battle (a lotus: when it has been put to sleep). " +
          (known
            ? "It likes " + SNACKS.name(SNACKS.BEST[K.bugs[m.k].t]) + " best, and gets more out of it."
            : "There is something it likes best."),
      ),
      ate,
      m.holds
        ? el(
            "p",
            "holds",
            H.face(m.holds),
            el("span", "", el("b", "", "It holds: " + SNACKS.name(m.holds)), el("small", "", SNACKS.does(m.holds))),
            press(
              "",
              then(() => SNACKS.hold(m) && ""),
              "Take it back",
            ),
          )
        : "",
      L.length
        ? el(
            "ul",
            "",
            L.map(([f, n]) => {
              const eat = press(
                  "",
                  then(() => {
                    const t = CARE.snack(m, f);
                    if (t && mine().team[0] === m) BUGS.gladden();
                    return t;
                  }),
                  "Feed",
                ),
                hold = press(
                  "",
                  then(() => SNACKS.hold(m, f) && ""),
                  "Hold",
                );
              eat.setAttribute("aria-label", "Feed it " + SNACKS.name(f));
              hold.setAttribute("aria-label", "Let it hold " + SNACKS.name(f));
              return el(
                "li",
                "",
                H.face(f),
                el("span", "", el("b", "", MORE.FOODS[f]), " " + n, el("small", "", SNACKS.does(f))),
                eat,
                hold,
              );
            }),
          )
        : el(
            "p",
            "",
            "There is nothing in your kitchen. Things to eat lie about on every island, and trees can be shaken.",
          ),
    );
  };
  // ---- one of mine
  const one = (p, m) => {
    const S = mine(),
      q = K.bugs[m.k],
      i = S.team.indexOf(m),
      most = 40,
      need = K.next(m),
      again = () => H.show(back ? back.tab : "team", { m }),
      done = f => () => {
        f();
        H.keep();
        again();
      },
      n = el("input", "naming"),
      next = q.learns.find(([lv, v]) => lv > m.lv && !m.m.includes(v));
    n.value = K.nm(m);
    n.maxLength = NAME;
    n.spellcheck = false;
    n.autocomplete = "off";
    n.setAttribute("aria-label", "Its name");
    // (only the words change, and the page stays as it is: laid out anew under a finger, what it was about to press would be gone)
    const sub = el("span", ""),
      called = () => {
        n.value = K.nm(m);
        sub.textContent = " " + (m.name ? q.name + ", " : "") + q.title;
      };
    called();
    n.onchange = () => {
      const t = n.value.trim().slice(0, NAME);
      if (t && t !== q.name) m.name = t;
      else delete m.name;
      called();
      H.keep();
    };
    n.onkeydown = e => {
      if (e.key === "Enter") n.blur();
    };
    const acts = el("div", "acts");
    if (i > 0)
      acts.append(
        press(
          "go",
          done(() => S.team.unshift(...S.team.splice(i, 1))),
          "Put it in front",
        ),
      );
    if (i === 0)
      acts.append(
        press(
          "go",
          done(() => (S.alone = S.alone ? 0 : 1)),
          S.alone ? "Let it walk with you" : "Keep it in the jar",
        ),
      );
    if (i >= 0 && S.team.length > 1)
      acts.append(
        press(
          "",
          done(() => S.box.unshift(...S.team.splice(i, 1))),
          "Leave it at home",
        ),
      );
    if (GIFT.near("").length && CRITTERS.all(S).length > 1)
      acts.append(press("", () => H.show("gift", { m }), "Give it away"));
    const away = CARE.away(m);
    if (away) {
      const q = CARE.trip();
      acts.append(el("p", "", out(q)), press("go", home, "Call it home"));
    }
    if (!away && i < 0 && S.team.length < K.TEAM)
      acts.append(
        press(
          "go",
          done(() => S.team.push(...S.box.splice(S.box.indexOf(m), 1))),
          "Take it along",
        ),
      );
    if (!away && i < 0 && S.team.length >= K.TEAM)
      acts.append(
        el("p", "dim", "Your " + K.TEAM + " are full. Take it along in place of:"),
        el(
          "div",
          "swap",
          S.team.map((o, j) => {
            const b = press(
              "",
              done(() => {
                S.box.splice(S.box.indexOf(m), 1, o);
                S.team[j] = m;
              }),
              picture(K.skin(o), 96),
              el("span", "", K.nm(o)),
            );
            b.setAttribute("aria-label", "In place of " + K.nm(o));
            return b;
          }),
        ),
      );
    p.append(
      backTo(),
      headed(
        m.k,
        K.skin(m),
        n,
        sub,
        m.s ? el("p", "shiny", "Shiny") : null,
        el("p", "lv", el("b", "", "Level " + m.lv), m.lv < most ? m.xp + " / " + need : "As far as it goes"),
        bar(m.lv < most ? m.xp / need : 1, "#c77a00"),
        el("p", "quote", q.say),
      ),
      acts,
      away ? "" : care(m, again),
      away ? "" : snacks(m, again),
      el(
        "div",
        "two",
        el("section", "", el("h3", "", "What it's made of"), numbers(m), rings(m.k)),
        el(
          "section",
          "",
          el("h3", "", "What it can do"),
          el(
            "ul",
            "moves",
            m.m.map(v => move(v)),
          ),
          next ? el("p", "dim", "Learns " + K.moves[next[1]].name + " at level " + next[0] + ".") : null,
        ),
      ),
      ...(line(m.k) || []),
      ...story(m),
      since(m)
        ? el(
            "p",
            "dim",
            "With you since " +
              new Date(m.from.on).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) +
              (typeof m.from.of === "string"
                ? ", from " + m.from.of
                : m.from.at
                  ? ", from " + H.isleName(m.from.at)
                  : "") +
              "." +
              (m.born && typeof m.born.at === "string" ? " First met on " + H.isleName(m.born.at) + "." : ""),
          )
        : "",
    );
  };
  // ---- what happened, a line each
  const when = t =>
      new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
    lines = L =>
      el(
        "ul",
        "log",
        L.map(e => el("li", "", el("time", "", [when(e.t), DEX.place(e)].filter(Boolean).join(" · ")), DEX.words(e))),
      ),
    // the last battles, to be watched again. (One may be from before the rules changed, or have somebody in it out of a pack that has gone: then it says so)
    HOW = {
      won: "You won against ",
      lost: "You lost to ",
      caught: "You caught ",
      gone: "It got away: ",
      left: "Broken off: ",
    },
    bouts = () => {
      const S = mine().bouts || [];
      if (!S.length) return [];
      return [
        el("h3", "", "Watch again"),
        el("p", "", "Your last battles, just as they went. Watching one changes nothing."),
        el(
          "div",
          "bouts",
          S.map(e => {
            const r = RECORD.open(e.r),
              foes = r.others || [],
              // (of one that can't be played nothing is known for certain, so only when it was)
              says = r.why
                ? "A battle, " + when(e.t)
                : (Object.hasOwn(HOW, e.how) ? HOW[e.how] : "Against ") +
                  (r.wild ? "a wild " + K.bugs[foes[0].k].name : r.name || (r.who ? H.called(r.who) : "somebody")),
              b = press(
                "bout",
                () => {
                  const why = H.still() || BUGS.again(e.r, { then: () => H.show("bugs") });
                  if (why) H.toast(why, "Not now");
                  else document.getElementById("book").close();
                },
                foes.length ? picture(K.skin(foes[0]), 56) : null,
                el("span", "", el("b", "", says), el("small", "", r.why || when(e.t))),
              );
            b.disabled = !!r.why;
            return b;
          }),
        ),
      ];
    },
    story = m => {
      const L = DEX.log(m);
      return L.length ? [el("h3", "", "Its story so far"), lines(L)] : [];
    },
    // the page is drawn again, or the next one like it: one stays where one was, on the same button (what it says may have changed, so by its place. Not in the kitchen, where the next one is another food, and to press once more would feed it away: there it is the same button, or the heading over them)
    stay = f => {
      const p = document.getElementById("page"),
        all = () => [...p.querySelectorAll(".seg button, .sift select, .turn button, .snacks button")],
        i = all().indexOf(document.activeElement),
        was = i >= 0 && document.activeElement.textContent.startsWith("‹"),
        top = p.scrollTop,
        says = b => b.getAttribute("aria-label") || b.textContent,
        food = i >= 0 && document.activeElement.closest(".snacks") && says(document.activeElement);
      f();
      p.scrollTop = top;
      if (food) {
        const to =
          [...p.querySelectorAll(".snacks button")].find(b => says(b) === food) || p.querySelector(".snacks h3");
        if (to) to.focus({ preventScroll: true });
        return;
      }
      const turn = [...p.querySelectorAll(".turn button")],
        to = turn.length
          ? turn.find(b => b.textContent.startsWith("‹") === was) || turn[0]
          : all()[Math.min(i, all().length - 1)];
      if (i >= 0 && to) to.focus({ preventScroll: true });
    },
    // a few to choose from, side by side
    choice = (label, L, is, f) => {
      const e = el(
        "div",
        "seg",
        L.map(([k, t]) => {
          const b = press("", () => f(k), t);
          b.setAttribute("aria-pressed", k === is);
          return b;
        }),
      );
      e.role = "group";
      e.setAttribute("aria-label", label);
      return e;
    };
  // ---- a kind of them
  const kind = (p, k) => {
    const q = K.bugs[k],
      got = mine().got[k],
      L = all().filter(m => m.k === k),
      D = DEX.of(k),
      day = t => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }),
      // (from one that has been seen to the next)
      N = Object.keys(K.bugs).filter(o => mine().seen[o]),
      i = N.indexOf(k),
      turn = [
        [N[i - 1], "‹ "],
        [N[i + 1], ""],
      ].map(([o, a]) =>
        i >= 0 && o ? press("", () => stay(() => open("bugs", { k: o })), a + K.bugs[o].name + (a ? "" : " ›")) : null,
      ),
      facts = [
        D.on ? ["First seen", day(D.on) + (D.at ? ", " + H.isleName(D.at) : "")] : null,
        D.first ? ["First yours", day(D.first) + (D.from ? ", " + H.isleName(D.from) : "")] : null,
        D.since ? ["With you since", day(D.since)] : null,
        D.met ? [D.late ? "Met since the dex began" : "Met", D.met === 1 ? "Once" : D.met + " times"] : null,
        D.likes ? ["Likes best", MORE.FOODS[SNACKS.BEST[q.t]]] : null,
        D.best ? ["Furthest along", "Level " + D.best] : null,
      ].filter(Boolean);
    p.append(
      backTo(),
      el("div", "acts turn", turn),
      head(
        k,
        el("h3", "named", q.name),
        el("span", "", number(k) + " · " + q.title),
        el("p", "quote", got ? q.say : "Seen, and not caught yet."),
        el("p", "", where(k) + "."),
      ),
      facts.length
        ? el(
            "dl",
            "facts",
            facts.map(([a, b]) => el("div", "", el("dt", "", a), el("dd", "", b))),
          )
        : "",
      ...(L.length
        ? [
            el("h3", "", "Yours"),
            el(
              "div",
              "grid",
              L.map(m => tile(m, back ? back.tab : "bugs")),
            ),
          ]
        : []),
      el(
        "div",
        "two",
        el("section", "", el("h3", "", "What it's made of"), numbers({ k, lv: 10 }, true), rings(k)),
        el(
          "section",
          "",
          el("h3", "", "What it learns"),
          got
            ? el(
                "ul",
                "moves",
                q.learns.map(([lv, v]) => move(v, lv > 1 ? "Level " + lv : "From the start")),
              )
            : el("p", "dim", "Catch one to find out."),
        ),
      ),
      ...(line(k) || []),
    );
  };

  const number = k => "No. " + String(DEX.no(k)).padStart(3, "0");
  // (out of a file it may be anything)
  const since = m => (m.from && Number.isFinite(m.from.on) && m.from.on) || 0;
  const tile = (m, tab) =>
    press(
      "it",
      () => open(tab, { m }),
      picture(K.skin(m), 96),
      el("b", m.s ? "shiny" : "", K.nm(m)),
      K.nature(K.bugs[m.k].t),
      el("span", "", "Level " + m.lv),
    );

  // ---- the three pages
  const PAGE = {
    team: p => {
      const S = mine();
      // (one that is put by, till a swap is settled)
      for (const t of [...TRADE.words(), ...GIFT.words()]) p.append(el("p", "dim", t));
      if (!S.team.length) {
        p.append(
          el(
            "p",
            "",
            "Nobody yet. Look for a sparkle near the ground, on any island: something is sitting there. Or go to the round table on Hearth Isle.",
          ),
        );
        return;
      }
      const q = CARE.trip();
      if (q)
        p.append(el("div", "abroad", picture(K.skin(q.m), 96), el("p", "", out(q)), press("go", home, "Call it home")));
      p.append(
        el(
          "p",
          "dim",
          S.alone
            ? "The first goes out first. It is in the jar for now."
            : "The first goes out first, and walks about with you.",
        ),
        el(
          "ol",
          "party",
          Array.from({ length: K.TEAM }, (_, i) => {
            const m = S.team[i];
            if (!m) {
              const e = el(
                "li",
                "",
                el("div", "slot", S.box.length ? "Room for one more. Pick one from home." : "Room for one more"),
              );
              return e;
            }
            const b = press(
              "member",
              () => open("team", { m }),
              picture(K.skin(m), 96),
              el(
                "span",
                "what",
                el(
                  "span",
                  "top",
                  el("b", m.s ? "shiny" : "", K.nm(m)),
                  K.nature(K.bugs[m.k].t),
                  i ? null : el("em", "", "First"),
                ),
                el("span", "lv", "Level " + m.lv, bar(m.lv < 40 ? m.xp / K.next(m) : 1, "#c77a00")),
                el("small", "", m.m.map(v => K.moves[v].name).join(" · ")),
              ),
            );
            b.style.setProperty("--hue", hue(m.k));
            return el("li", "", b);
          }),
        ),
      );
      if (!S.box.length) return;
      const by = S.sort || "new",
        ring = Object.keys(K.natures),
        // (the last one caught lies at the end, and whoever was sent home at the front)
        L = S.box.map((m, i) => [m, since(m) || i]);
      L.sort(
        by === "lv"
          ? (a, b) => b[0].lv - a[0].lv || b[1] - a[1]
          : by === "t"
            ? (a, b) => ring.indexOf(K.bugs[a[0].k].t) - ring.indexOf(K.bugs[b[0].k].t) || b[0].lv - a[0].lv
            : (a, b) => b[1] - a[1],
      );
      const seg = el(
        "div",
        "seg",
        SORTS.map(([k, t]) => {
          const b = press(
            "",
            () => {
              const top = p.scrollTop;
              S.sort = k;
              H.keep();
              H.show("team");
              p.scrollTop = top;
            },
            t,
          );
          b.setAttribute("aria-pressed", k === by);
          return b;
        }),
      );
      seg.role = "group";
      seg.setAttribute("aria-label", "In what order");
      p.append(
        el("h3", "", "At home: " + S.box.length),
        ...(S.box.length > 2 ? [seg] : []),
        el(
          "div",
          "grid",
          L.map(([m]) => tile(m, "team")),
        ),
      );
    },
    bugs: p => {
      const S = mine(),
        N = Object.keys(K.bugs),
        many = k => all().filter(m => m.k === k).length,
        again = f => k => {
          f(k);
          stay(() => H.show("bugs"));
        };
      p.append(
        choice(
          "Kinds, or what happened",
          [
            ["kinds", "Kinds"],
            ["log", "Log"],
          ],
          side,
          again(k => (side = k)),
        ),
      );
      if (side === "log") {
        const L = DEX.log();
        p.append(
          ...bouts(),
          ...(mine().bouts ? [el("h3", "", "What happened")] : []),
          L.length
            ? lines(L)
            : el("p", "", "Nothing yet. Whatever happens to your critters from now on is written down here."),
        );
        return;
      }
      const here = [...new Set(N.flatMap(k => K.bugs[k].where))].map(w => [w, H.isleName(w)]),
        // (a pack may have gone since, and its places with it)
        at = here.some(([w]) => w === show.at) ? show.at : "",
        pick = el(
          "select",
          "",
          [["", "Anywhere"], ...here.sort((a, b) => a[1].localeCompare(b[1]))].map(([w, t]) => {
            const o = el("option", "", t);
            o.value = w;
            return o;
          }),
        ),
        L = N.filter(
          k => (show.which === "all" || !!S.got[k] === (show.which === "got")) && (!at || K.bugs[k].where.includes(at)),
        );
      pick.value = at;
      pick.setAttribute("aria-label", "Where");
      pick.onchange = () => {
        show.at = pick.value;
        stay(() => H.show("bugs"));
      };
      p.append(
        el(
          "div",
          "threefold",
          H.found(N.filter(k => S.seen[k]).length, N.length, "seen"),
          H.found(N.filter(k => S.got[k]).length, N.length, "caught"),
          H.found(N.filter(k => (S.gold || {})[k]).length, N.length, "shiny"),
        ),
        el(
          "p",
          "dim",
          "One in some hundreds is shiny. Meet the same kind again and again, and it is more likely" +
            (S.run && S.run.n > 1 ? ": " + S.run.n + " " + K.bugs[S.run.k].name + " in a row so far." : "."),
        ),
        el(
          "div",
          "sift",
          choice(
            "Which ones",
            [
              ["all", "All"],
              ["got", "Caught"],
              ["not", "Missing"],
            ],
            show.which,
            again(k => (show.which = k)),
          ),
          pick,
        ),
        L.length ? "" : el("p", "", show.which === "got" ? "None of those yet." : "You have had all of them."),
        el(
          "div",
          "grid",
          L.map(k => {
            const q = K.bugs[k],
              n = many(k),
              in1 = [
                picture(K.skin({ k, s: (S.gold || {})[k] }), 96, !S.seen[k]),
                el("small", "no", number(k)),
                el("b", (S.gold || {})[k] ? "shiny" : "", S.seen[k] ? q.name : "Not seen yet"),
                S.seen[k] ? K.nature(q.t) : null,
                el(
                  "small",
                  "",
                  S.got[k] ? (n > 1 ? "You have " + n : n ? "You have one" : "None with you now") : where(k),
                ),
              ];
            return S.seen[k]
              ? press("it" + (S.got[k] ? "" : " seen"), () => open("bugs", { k }), ...in1)
              : el("div", "it no", ...in1);
          }),
        ),
        el("h3", "", "Who gets the better of whom"),
        el(
          "ul",
          "log",
          Object.keys(K.natures)
            .filter(t => !K.natures[t].loose)
            .map((t, i, R) =>
              el("li", "", K.nature(t), " " + K.natures[t].why + ": good against ", K.nature(R[(i + 1) % R.length])),
            ),
          el(
            "li",
            "",
            K.nature("odd"),
            " " + K.natures.odd.why + ": good against all of them, and all of them against it",
          ),
        ),
      );
    },
    items: p => {
      const things = H.things(),
        no = H.cant(),
        finds = H.finds(),
        n = H.shells();
      p.append(
        el(
          "p",
          "",
          "You have ",
          el("b", "", n + (n === 1 ? " shell" : " shells")),
          ". They lie on every beach, and are played for at the card table.",
        ),
        el("h3", "", "In your pocket"),
        el(
          "div",
          "grid",
          press(
            "it",
            () => H.spy(),
            el("span", "pic", UI.drawing("Spyglass")),
            el("b", "", "Spyglass"),
            el("small", "", "Look a long way off. V"),
          ),
        ),
        el("h3", "", "To put out: " + things.length),
        el("p", "dim", no || "Pick one, carry it where you like, and put it down."),
        el(
          "div",
          "grid",
          things.map(t => {
            const b = press(
              "it",
              () => H.take(t),
              H.pic(H.sight(t.id)),
              el("b", "", t.name),
              el("small", "", LURES.says(t.id)),
            );
            b.disabled = !!no;
            return b;
          }),
        ),
        el("h3", "", "From the sea floor: " + finds.length),
        finds.length
          ? el(
              "div",
              "grid",
              finds.map(q =>
                el(
                  "div",
                  "it",
                  H.pic(q.pic),
                  el("b", "", q.name + (q.n > 1 ? " × " + q.n : "")),
                  el("small", "", q.say),
                ),
              ),
            )
          : el("p", "dim", "Nothing yet. Swim out to where gold comes up from the deep, and dive for the chest."),
      );
    },
  };

  return {
    TABS,
    start: h => {
      H = h;
      K = BUGS.book;
      // (Escape, and B on a controller, go back to the list first)
      const d = document.getElementById("book");
      d.addEventListener("cancel", e => {
        if (!back) return;
        e.preventDefault();
        leave();
        SOUND.ui("shut");
      });
      d.addEventListener("close", () => (back = null));
    },
    page: (t, p, what) => {
      shown = what;
      if (what && what.m && all().includes(what.m)) return one(p, what.m);
      if (what && what.k) return kind(p, what.k);
      back = null;
      if (t === "kitchen") MARKET.kitchen(p);
      else if (t === "garden") GREEN.page(p);
      else if (t === "hats") MORE.hats(p);
      else if (t === "league") LEAGUE.page(p);
      else PAGE[t](p);
    },
    // critters of mine have come or gone while a page was open: each of its buttons is for one of them, or for a place in the team, as it was. The page of one that has gone leads back to the list
    changed: () => {
      const p = document.getElementById("page"),
        t = p.dataset.tab,
        top = p.scrollTop;
      if (!document.getElementById("book").open || !["team", "bugs"].includes(t)) return;
      if (shown && shown.m && !all().includes(shown.m)) return back ? leave() : H.show(t);
      H.show(t, shown);
      p.scrollTop = top;
    },
    // is one of them open, and not a list?
    get deep() {
      return !!back;
    },
  };
})();
