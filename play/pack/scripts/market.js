// Madam Tuppence and her stall on Hearth Isle: other goods every day, each on its crate with its price, and she buys what one has caught. The kitchen, by the fire: what can be made of what, and what it does. And what the friends would like today. Kept in S.more (more.js): {creel, bought, made, errands: {day, L, n}}. Author: wingnut.
"use strict";
const MARKET = (() => {
  const AT = PLAN.hearth.STALL, // the stall, on Hearth Isle
    FACE = 0.85,
    // [what it is called, what it takes (fish: any), what it does, for how many minutes, what one says]
    DISHES = {
      d_grill: ["Grilled whatever-it-was", { fish: 1 }, "line", 6, "Crispy at one end. You don't ask which."],
      d_pie: ["Apple pie", { i_apple: 3 }, "feet", 8, "Still too hot. You eat it anyway. Everybody does."],
      d_ice: ["Snow cone", { i_berry: 2, i_apple: 1 }, "bugs", 8, "Three flavours: blue, pink, and brave."],
      d_soup: ["Mushroom soup", { i_shroom: 3 }, "heart", 8, "Tastes like a wood sat down next to you."],
      d_omelette: ["Omelette", { i_egg: 2, i_shroom: 1 }, "feet", 10, "Folded. It was meant to be folded."],
      d_cones: ["Toasted cones", { i_cone: 2, i_honey: 1 }, "line", 10, "Don't swallow the middle."],
      d_chowder: ["Chowder", { fish: 2, i_coconut: 1 }, "line", 14, "There's a fin in it. For looks."],
      d_sushi: ["Sushi", { fish: 2, i_berry: 1 }, "bugs", 12, "Cut very neatly by somebody who isn't you. It was you."],
      d_curry: [
        "Ember curry",
        { fish: 1, i_pepper: 1, i_coconut: 1 },
        "feet",
        15,
        "You run, but it's not entirely up to you.",
      ],
      d_jelly: ["Glow jelly", { i_glow: 3 }, "bugs", 14, "It wobbles. You wobble. Something in the dark wobbles back."],
      d_tea: ["Lotus tea", { i_lotus: 2, i_honey: 1 }, "heart", 14, "Quiet in a cup."],
      d_cake: [
        "Honey cake",
        { i_honey: 2, i_egg: 1, i_apple: 1 },
        "heart",
        20,
        "Nobody has ever been cross while holding one.",
      ],
      d_brownie: [
        "Space brownies",
        { i_trim: 2, i_egg: 1, i_honey: 1 },
        "heart",
        18,
        "Nothing. Nothing. Nothing. Oh, hello.",
      ],
    },
    // (what only High Tide has is not asked for: not everybody has been)
    ODD = ["i_trim", "d_brownie"],
    SAYS = [
      "Everything's a bargain if you squint, dearie.",
      "That? That's an antique. That's from this morning.",
      "I travel light. It's the selling that's heavy.",
      "I don't do refunds. I do regrets, two for one.",
      "New things tomorrow. Old things too, but dusted.",
      "The cart's not for sale. Go on, make me an offer. No.",
      "A shell's a shell. Except the ones that are somebody.",
      "Fish? I'll take fish. I know a gull.",
    ];
  let H = null,
    A = null,
    T = 0,
    her = null,
    goods = [],
    day = -1,
    B = null; // (the stall's own place)
  const mine = () => {
    const S = MORE.mine();
    if (!S.creel || typeof S.creel !== "object") S.creel = {};
    if (!S.made || typeof S.made !== "object") S.made = {};
    return S;
  };
  const spot = (u, v) => [
    AT[0] + Math.cos(FACE) * u + Math.sin(FACE) * v,
    AT[1] - Math.sin(FACE) * u + Math.cos(FACE) * v,
  ];
  const things = () => H.words.things.filter(t => t.buy),
    owned = id => (id.startsWith("h_") ? mine().hats.includes(id) : !!H.S.have[id]);
  // ---- what is out today: four to put out and two to put on, what one hasn't got first
  const stock = () => {
    if (day === MORE.today() && goods.length) return;
    day = MORE.today();
    const some = (L, n, k) => {
      const Q = L.map((t, i) => [MORE.dice(day % 9973, i * 3.1 + k) + (owned(t.id) ? 1 : 0), t]).sort(
        (a, b) => a[0] - b[0],
      );
      return Q.slice(0, n).map(q => q[1]);
    };
    const L = [
      ...some(things(), 4, 0),
      ...some(
        H.words.hats.filter(h => h.buy),
        2,
        77,
      ),
    ];
    goods = L.map((t, i) => {
      const p = COUNTER.lay(L.length, spot(0, 33), FACE + Math.PI, { gap: 0.52, r: 30 })[i];
      return { t, x: p.x, z: p.z, yaw: p.yaw, hat: t.id.startsWith("h_") };
    });
  };
  const near = (x, z, r) => Math.hypot(A.st.me.x - x, A.st.me.z - z) < r;
  const here = () => !AWAY.on && !INDOORS.inside && !SWIM.under;
  const worth = (f, cm) =>
    Math.round(
      (f.w < 2 ? 90 : f.w <= 3 ? 34 : f.w < 8 ? 16 : f.w < 13 ? 9 : f.w < 18 ? 5 : 3) *
        (0.7 + (0.7 * (cm - f.cm[0])) / Math.max(1, f.cm[1] - f.cm[0])),
    );
  // (isles.js, landed: I got one out)
  const caught = (f, cm) => {
    if (f.id === "f_bottle") return;
    const q = mine().creel[f.id] || (mine().creel[f.id] = { n: 0, v: 0 });
    q.n++;
    q.v += Math.max(1, worth(f, cm));
  };
  const catches = () => Object.values(mine().creel).reduce((a, q) => [a[0] + q.n, a[1] + q.v], [0, 0]);
  const speak = t => {
    H.say(her, t);
    A.strike(her, "wave");
  };
  const buy = q => {
    const S = mine(),
      p = q.t.buy;
    if (H.shells() < p)
      return speak(
        "That's " + p + " shells, dearie. You've got " + H.shells() + ". I can count, it's most of the job.",
      );
    H.pay(p);
    if (q.hat) {
      S.hats.push(q.t.id);
      MORE.wear(H.S.me, q.t.id);
      A.strike(A.st.me, "cheer");
      H.g.waved = 1.4;
    } else H.S.have[q.t.id] = 1;
    S.bought = (S.bought || 0) + 1;
    SOUND.prize();
    H.log("Bought " + H.a(q.t.name) + " from Madam Tuppence.");
    H.toast(
      q.hat ? "On it goes. You'll find it in your bag, under Hats." : "It's under Create, to put out where you like.",
      q.t.name,
    );
    speak(
      H.fresh([
        "Pleasure doing business.",
        "Lovely choice. I'd have gone for the other one.",
        "Mind how you carry it.",
        "Sold! I'll miss it. I won't.",
      ]),
    );
    if (q.t.id === "w_dragon") H.wish("Statue of Somebody");
    H.keep();
  };
  // how it is put to somebody who is buying (counter.js)
  const size = q => (q.hat ? 0.62 : Math.min(0.7, 8.4 / Math.max(1, A.kindOf(q.t.id).hi)));
  const shop = () => ({
    who: her,
    name: "Madam Tuppence",
    hue: "#8a4a5c",
    at: spot(0, 33),
    face: FACE + Math.PI,
    hello: H.fresh([
      "Have a look round, dearie. Take your time. I've got all day and so has it.",
      "New every morning. Go along the crates and I'll tell you about them. Some of it's true.",
      "Back again! It's the prices, isn't it. It's never the prices.",
    ]),
    bye: () => H.fresh(["Mind how you go.", "Tell your friends. The ones with shells.", "Until tomorrow, dearie."]),
    asks: () => {
      const [n, v] = catches();
      return [...(n ? [["Sell the catch, " + v, sell]] : []), ["Anything new?", () => speak(H.fresh(SAYS))]];
    },
    goods: () =>
      goods.map(q => ({
        x: q.x,
        z: q.z,
        high: A.kindOf(q.t.id).hi * size(q),
        id: q.t.id,
        name: q.t.name,
        price: q.t.buy + " shells",
        about: q.t.about,
        own: owned(q.t.id),
        short: "That's " + q.t.buy + ", dearie, and you've got " + H.shells() + ". I can count, it's most of the job.",
        can: () => H.shells() >= q.t.buy,
        buy: () => (buy(q), "Sold! I'll miss it. I won't. Anything else?"),
      })),
  });
  const sell = () => {
    const [n, v] = catches();
    mine().creel = {};
    H.earn(v, her);
    SOUND.clink();
    speak(
      n > 5
        ? "All of it? Bless you. Bless your arms."
        : H.fresh([
            "Fresh as you like. " + v + " shells.",
            "I'll take it. Don't tell it where it's going.",
            "A good one, that. " + v + ".",
          ]),
    );
    H.keep();
  };

  // ---- the kitchen
  const fishes = () => catches()[0],
    can = d => Object.entries(DISHES[d][1]).every(([k, n]) => (k === "fish" ? fishes() : mine().pantry[k] || 0) >= n),
    byFire = () => near(0, 0, 21) || A.st.props.some(p => p.name === "w_oven" && near(p.x, p.z, 16)),
    cook = d => {
      const S = mine();
      for (const [k, n] of Object.entries(DISHES[d][1])) {
        if (k !== "fish") {
          MORE.add(k, -n);
          continue;
        }
        // (the least of the catch goes in the pan)
        for (let i = 0; i < n; i++) {
          const id = Object.keys(S.creel).sort((a, b) => S.creel[a].v / S.creel[a].n - S.creel[b].v / S.creel[b].n)[0],
            q = S.creel[id];
          q.v -= Math.round(q.v / q.n);
          if (!--q.n) delete S.creel[id];
        }
      }
      MORE.add(d, 1);
      const was = S.made[d];
      S.made[d] = (was || 0) + 1;
      SOUND.fire();
      SOUND.chimes();
      if (!was) {
        H.log("Made " + H.a(DISHES[d][0]) + " for the first time.");
        if (Object.keys(S.made).length === Object.keys(DISHES).length) H.wish("Every dish there is");
      }
      H.toast(DISHES[d][4], DISHES[d][0]);
      H.keep();
    },
    eat = d => {
      MORE.add(d, -1);
      A.strike(A.st.me, "cheer");
      H.g.waved = 1;
      MORE.eat(DISHES[d][2], DISHES[d][3], DISHES[d][0]);
      if (d === "d_brownie") GREEN.trip(4);
    };
  const kitchen = p => {
    const S = mine(),
      el = H.el,
      b = MORE.buff(),
      at = byFire() && here(),
      name = k => (k === "fish" ? "any fish" : MORE.FOODS[k].toLowerCase()),
      [n, v] = catches();
    if (b)
      p.append(
        el(
          "p",
          "",
          el("b", "", MORE.BUFFS[b.k][0] + ". "),
          MORE.BUFFS[b.k][1] + ", for " + Math.max(1, Math.ceil((b.until - Date.now()) / 6e4)) + " more minutes.",
        ),
      );
    p.append(
      el("h3", "", "What you've got"),
      el(
        "div",
        "larder",
        ...Object.keys(MORE.FOODS)
          .filter(k => S.pantry[k])
          .map(k => el("span", "", H.face(k), el("b", "", MORE.FOODS[k]), " " + S.pantry[k])),
        ...(n
          ? [el("span", "", H.face(Object.keys(S.creel)[0]), el("b", "", "Fish"), " " + n + ", worth " + v + " shells")]
          : []),
      ),
    );
    if (!n && !Object.keys(MORE.FOODS).some(k => S.pantry[k]))
      p.append(el("p", "dim", "Nothing yet. Things lie about on every island, and trees can be shaken."));
    p.append(
      el("h3", "", "What can be made of it"),
      el(
        "p",
        "dim",
        at
          ? "The fire's hot. A dish does you good for a while, and friends ask for them."
          : "Come to the fire on Hearth Isle to cook, or to a pizza oven of your own.",
      ),
    );
    p.append(
      el(
        "div",
        "grid",
        ...Object.keys(DISHES).map(d => {
          const D = DISHES[d],
            have = S.pantry[d] || 0,
            q = el(
              "div",
              "it" + (S.made[d] || can(d) ? "" : " no"),
              H.face(d),
              el("b", "", D[0]),
              el(
                "span",
                "",
                Object.entries(D[1])
                  .map(([k, n]) => n + " " + name(k))
                  .join(", "),
              ),
              el("span", "", MORE.BUFFS[D[2]][0] + ", " + D[3] + " min" + (have ? ". You have " + have : "")),
            ),
            row = el("div", "acts");
          if (at) {
            const c = el("button", "", "Cook");
            c.disabled = !can(d);
            c.onclick = () => {
              cook(d);
              H.show("kitchen");
            };
            row.append(c);
          }
          if (have) {
            const c = el("button", "", "Eat");
            c.onclick = () => {
              H.shut();
              eat(d);
            };
            row.append(c);
          }
          if (row.children.length) q.append(row);
          return q;
        }),
      ),
    );
  };

  // ---- what the friends would like. Three of them a day
  const ASKS = {
    fish: [
      "I dreamt about %. A real one. Could you?",
      "I'd like to look at %. Just look at it. And then we'll see.",
      "If you happen to catch %, I'll happen to be here.",
    ],
    food: [
      "I need %. Don't ask. It's a project.",
      "Could you find me %? I'd go myself, but then I'd have to go.",
      "I've run out of %. It's an emergency, a small one.",
    ],
    dish: [
      "I can't stop thinking about %. I've tried. I had a nap about it.",
      "Somebody said the word “%” and now look at me.",
      "You know what this day is missing? %.",
    ],
    bug: [
      "I'd love to see %. I'll only look. I'll hardly touch.",
      "Is it true there's %? Show me. Show me show me.",
      "I'm drawing one of everything. I'm up to %.",
    ],
  };
  const errands = () => {
    const S = mine();
    if (!S.errands || !Array.isArray(S.errands.L)) S.errands = { day: -1, L: [], n: (S.errands && S.errands.n) || 0 };
    const E = S.errands;
    if (E.day === MORE.today() && E.L.every(q => Object.hasOwn(H.words.names, q.who))) return E;
    const d = MORE.today(),
      r = k => MORE.dice(d % 9973, k * 5.7 + 200),
      who = Object.keys(H.words.names)
        .filter(n => n !== H.S.me && A.kindOf(n) && H.words.quirk[n])
        .sort(
          (a, b) => MORE.dice(d % 9973, a.charCodeAt(0) + a.length) - MORE.dice(d % 9973, b.charCodeAt(0) + b.length),
        )
        .slice(0, 3);
    const one = (L, k) => L[Math.floor(r(k) * L.length)],
      kinds = ["food", one(["fish", "dish"], 1), one(["bug", "fish", "dish"], 2)];
    E.day = d;
    E.L = who.map((w, i) => {
      const q = { who: w, kind: kinds[i], n: 1, done: 0 };
      if (q.kind === "food") {
        q.id = one(
          Object.keys(MORE.FOODS).filter(k => !ODD.includes(k)),
          10 + i,
        );
        q.n = 2 + Math.floor(r(20 + i) * 2);
      } else if (q.kind === "fish")
        q.id = one(
          // (none out of a pack: it may be off tomorrow)
          H.words.fish.filter(f => !f.id.includes(":") && f.w >= 7 && f.id !== "f_bottle" && !f.wet),
          10 + i,
        ).id;
      else if (q.kind === "dish")
        q.id = one(
          Object.keys(DISHES).filter(k => !ODD.includes(k)),
          10 + i,
        );
      else
        q.id = one(
          Object.keys(BUGDATA.bugs).filter(
            k =>
              BUGDATA.bugs[k].often >= 1.8 &&
              !BUGDATA.bugs[k].pack && // (which may be gone by tomorrow)
              BUGDATA.wild[BUGDATA.bugs[k].where[0]] &&
              BUGDATA.wild[BUGDATA.bugs[k].where[0]][0] < 15,
          ),
          10 + i,
        );
      q.say = Math.floor(r(30 + i) * 3);
      q.pay = { food: 14, fish: 22, dish: 28, bug: 24 }[q.kind] + Math.floor(r(40 + i) * 12);
      return q;
    });
    H.keep();
    return E;
  };
  const what = q => {
      const n =
        q.kind === "fish"
          ? H.words.fish.find(f => f.id === q.id).name
          : q.kind === "food"
            ? MORE.FOODS[q.id]
            : q.kind === "dish"
              ? DISHES[q.id][0]
              : BUGDATA.bugs[q.id].name;
      return q.n > 1
        ? q.n + " " + n.toLowerCase().replace(/y$/, "ie") + (n === "Honey" ? "" : "s")
        : q.kind === "bug"
          ? H.a(n, 1)
          : H.a(n);
    },
    got = q => {
      const S = mine();
      if (q.kind === "fish") return !!S.creel[q.id];
      if (q.kind === "bug")
        return !!H.S.bugs && [...(H.S.bugs.team || []), ...(H.S.bugs.box || [])].some(m => m.k === q.id);
      return (S.pantry[q.id] || 0) >= q.n;
    },
    give = (q, b) => {
      const S = mine(),
        E = errands();
      if (q.kind === "fish") {
        const c = S.creel[q.id];
        c.v -= Math.round(c.v / c.n);
        if (!--c.n) delete S.creel[q.id];
      } else if (q.kind !== "bug") MORE.add(q.id, -q.n);
      q.done = 1;
      E.n++;
      A.strike(b, "cheer");
      SOUND.prize();
      H.bond(A.st.me, b, 4);
      const pay = Math.round(q.pay * (MORE.has("heart") ? 1.5 : 1));
      H.earn(pay, b);
      H.say(
        b,
        H.fresh(
          {
            fish: ["Look at it! LOOK at it.", "It's got your eyes. Its own eyes. You know what I mean."],
            food: [
              "You're a treasure. I'm keeping one for later. For now. For now-later.",
              "Exactly the right number. How did you know? I told you. Right.",
            ],
            dish: [
              "*closes both eyes*",
              "I'm going to need a minute. And a spoon.",
              "This is the best thing that has happened today and I found a really good stick.",
            ],
            bug: ["Oh, it LOOKED at me.", "Hello! Hello you! ...It's shy. I'm shy too. We're having a moment."],
          }[q.kind],
        ),
      );
      H.log("Brought " + H.name(b.name) + " " + what(q) + ".");
      // (and every seventh time there is something wrapped up)
      if (E.n % 7 === 0) {
        const L = H.words.hats.filter(h => !S.hats.includes(h.id) && h.buy && h.buy < 130);
        if (L.length) {
          const h = L[Math.floor(Math.random() * L.length)];
          S.hats.push(h.id);
          H.toast("From all of them, for " + E.n + " kindnesses. It's in your bag, under Hats.", h.name);
          H.log("The friends gave you " + H.a(h.name) + ".");
        }
      } else if (E.L.every(q => q.done)) H.toast("That's everybody seen to, till tomorrow.", "Three out of three");
      H.keep();
    },
    asks = b => errands().L.find(q => q.who === b.name && !q.done);
  // over the friend's own button: what they would like, or here it is
  const wants = f => {
    if (!f || f.guest || f.held || H.visiting()) return null;
    const q = asks(f);
    if (!q) return null;
    if (got(q))
      return [
        (q.kind === "bug" ? "Show " + H.name(f.name) + " " : "Give " + H.name(f.name) + " ") + what(q),
        () => give(q, f),
      ];
    if (q.told) return null;
    return [
      "What does " + H.name(f.name) + " want?",
      () => {
        q.told = 1;
        A.strike(f, "think");
        H.hello(f, ASKS[q.kind][q.say].replace("%", what(q)));
        H.keep();
      },
    ];
  };
  const page = p => {
    const el = H.el,
      E = errands();
    p.append(
      el(
        "p",
        "dim",
        "What somebody would like today. " +
          (E.n
            ? E.n + " done so far; every seventh time they club together for something."
            : "Bring it to them, and see what they say."),
      ),
      el(
        "div",
        "grid",
        ...E.L.map(q => {
          const known = q.told || got(q) || q.done;
          return el(
            "div",
            "it" + (q.done ? " no" : ""),
            H.face(q.who),
            el("b", "", H.cap(H.name(q.who))),
            known ? H.cap(what(q)) + "." : "Has something on their mind. Go and ask.",
            el(
              "span",
              "",
              q.done ? "Done, thank you" : known ? (got(q) ? "You have it!" : hint(q)) + " " + q.pay + " shells" : "",
            ),
          );
        }),
      ),
    );
  };
  const hint = q => {
    if (q.kind === "dish") return "By the fire.";
    const L =
      q.kind === "fish" ? H.words.fish.find(f => f.id === q.id).at : q.kind === "bug" ? BUGDATA.bugs[q.id].where : null;
    return L ? H.isleNames(L) + "." : "Lies about, or falls out of trees.";
  };

  // ---- a moment
  const tick = dt => {
    T += dt;
    stock();
    if (!her) {
      const [x, z] = spot(-2, 6.5);
      her = A.being("raccoon", x, z, 14.5);
      her.y = A.high(x, z);
      her.yaw = her.want = FACE;
      her.live = {};
    }
    if (!here()) return;
    A.settle(her, dt);
    const m = A.st.me,
      l = Math.hypot(m.x - her.x, m.z - her.z);
    A.go(her, 0, 0, false, dt);
    her.want = l < 40 ? Math.atan2(m.x - her.x, m.z - her.z) : FACE + Math.sin(T * 0.2) * 0.5;
    her.yaw += A.turn(her.want - her.yaw) * Math.min(1, dt * 4);
    if (her.act && her.actK >= 1 && Math.random() < dt * 0.7) her.stop = true;
    if (l < 26 && !her.hi) {
      her.hi = 1;
      if (!H.S.firsts.market) {
        H.S.firsts.market = 1;
        speak(
          "Tuppence. Madam, to you. Things to put out, things to put on, and I'll take your fish off you. Have a look round!",
        );
        H.log("Madam Tuppence has set up her stall on Hearth Isle.");
      } else speak(H.fresh(SAYS));
    } else if (l > 80) her.hi = 0;
  };
  const scene = (s, out) => {
    if (!here() || !her) return;
    const V = A.b3,
      eye = s.cam.eye,
      d = Math.hypot(eye[0] - AT[0], eye[2] - AT[1]);
    // (a sign over whoever would like something)
    if (!H.g.aboard)
      for (const b of A.st.herd) {
        const q =
          !b.guest &&
          !b.held &&
          Object.hasOwn(H.words.names, b.name) &&
          b.act !== "sleep" &&
          Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < 90 &&
          asks(b);
        if (q && (!q.told || got(q)))
          s.mons.push(
            H.thing(
              "bang" + b.id,
              "i_bang",
              V.trs(
                [b.x, b.y + b.size + 2.6 + (MORE.hatOf(b.name) ? 5 : 0) + Math.abs(Math.sin(T * 3 + b.id)) * 0.7, b.z],
                T * 1.6,
                got(q) ? [0.62, 0.62, 0.62] : [0.46, 0.46, 0.46],
              ),
            ),
          );
      }
    if (d > 260) return;
    const y = A.high(...AT);
    s.mons.push(H.thing("stall", "stall", V.trs([AT[0], y, AT[1]], FACE, [0.95, 0.95, 0.95])));
    s.mons.push(A.bodyOf(her));
    if (H.dark())
      for (const u of [-9, 9]) {
        const [x, z] = spot(u, 5);
        out.lamp([x, y + 12, z], 24, [1.5, 1.05, 0.45], 1);
      }
    if (d > 150) return;
    for (const q of goods) {
      const g = A.high(q.x, q.z),
        k = size(q),
        own = owned(q.t.id),
        [up, turn, more] = COUNTER.lift(q.t);
      s.mons.push(H.thing("crate" + q.t.id, "i_crate", V.trs([q.x, g - 0.1, q.z], q.yaw, [0.9, 0.9, 0.9])));
      if (!own)
        s.mons.push(
          H.thing(
            "good" + q.t.id,
            q.t.id,
            V.trs([q.x, g + 3.1 + (q.hat ? 1.1 : 0) + up, q.z], q.yaw + turn, [k * more, k * more, k * more]),
          ),
        );
    }
  };
  // names and prices over the crates
  let plates = [];
  const tags = () => {
    if (!her || !here() || BUGS.on || COUNTER.on || H.g.aboard || !near(...AT, 60)) {
      for (const p of plates) p.el.remove();
      return (plates = []);
    }
    if (plates.day !== day) {
      for (const p of plates) p.el.remove();
      plates = goods.map(q => {
        const el = H.el("div", "tag price");
        document.getElementById("says").append(el);
        return { q, el, b: { x: q.x, y: A.high(q.x, q.z) + 9.4, z: q.z, up: 0 }, far: 60, i: 1 };
      });
      plates.day = day;
    }
    for (const p of plates) {
      const own = owned(p.q.t.id),
        t = own ? "Sold" : String(p.q.t.buy);
      if (p.t !== t) p.el.textContent = p.t = t;
      p.el.classList.toggle("sold", own);
    }
    return plates;
  };
  const offer = o => {
    if (!here() || H.g.aboard || H.g.line || !her) return;
    // (one goes to her for all of it: she shows what there is, counter.js)
    if (near(her.x, her.z, 24) || goods.some(q => near(q.x, q.z, 7))) {
      o.act = Object.assign(["Shop at Madam Tuppence's", () => COUNTER.open(shop())], { on: her });
      if (near(her.x, her.z, 17))
        o.also = Object.assign(
          ["Talk to Madam Tuppence", () => H.chat(her, () => ASIDE.of("raccoon") || H.fresh(SAYS))],
          { on: her },
        );
    }
    if (near(...AT, 24)) {
      const [n, v] = catches();
      if (n) o.fish = [innerWidth < 700 ? "Sell fish, " + v : "Sell the catch, " + v + " shells", sell];
    }
  };
  return {
    AT,
    DISHES,
    start: q => {
      H = q;
      A = q.api;
      day = -1;
      goods = [];
    },
    tick,
    scene,
    tags,
    offer,
    caught,
    wants,
    kitchen,
    page,
    errands,
    byFire,
    cook,
    can,
    eat,
    give,
    got,
    buy,
    shop,
    sell,
    what,
    get goods() {
      return goods;
    },
    get her() {
      return her;
    },
  };
})();
