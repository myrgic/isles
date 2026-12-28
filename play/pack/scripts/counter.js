// A shop. One talks to whoever keeps it, and then goes along what is out, thing by thing: the picture goes up to each, the shopkeeper says what it is and what it costs, and one is asked before anything is paid. Madam Tuppence (market.js), Mossy (green.js) and Nettle (patch.js) each hand it a SHOP. isles.js calls start, tick, drive, eye. Author: wingnut.
//   shop: {who: the shopkeeper, name, at: [x, z] where one stands, face: the way to the counter from there, goods() -> [{x, z, high, id, name, price, about, own, short (what is said to whoever can't pay), can(), buy()}], hello, asks() -> [[word, what it does]] what else there is to be said, bye}
"use strict";
const COUNTER = (() => {
  const { add, mix } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    $ = id => document.getElementById(id);
  // what is said of a thing that says nothing about itself elsewhere
  const ABOUT = {
    w_picnic: "A cloth, a basket, and room for four. The ants come separately.",
    w_bench: "Sit on it. That's the whole secret. Room for a friend at the other end.",
    w_flag: "Put it up and whoever's near will want a game of tag. I don't make the rules.",
    w_castle: "Never been knocked down. Never been to the sea, mind.",
    w_deckchair: "Lies back further than you'd think. Further than I'd like.",
    w_gnome: "He's been watching you since you came in. He does that. It's free.",
    w_mushroom: "Very large. Not for eating. I've been asked to say that.",
    w_beanbag: "Easy to get into, dearie. I'll not lie to you about the other part.",
    w_lamp: "Comes on by itself when it gets dark. Braver than most of us.",
    w_scarecrow: "The crow's included. They're friends. It's a whole thing.",
    w_surfboard: "Stand it by the water and wait for the big one. Then stop waiting.",
    w_beehive: "A pot of honey a day, if you ask nicely. They know if you don't.",
    w_swing: "Lean back, legs out. Let go at the top if you've no plans for the afternoon.",
    w_hammock: "I sat in it once and lost a Tuesday.",
    w_tent: "Keeps the rain off. Keeps the snoring in.",
    w_lilypond: "A pond, dearie. All of it. Don't ask how it folds.",
    w_drums: "Loud. I'm selling it because of that. You're buying it because of that.",
    w_oven: "Cook anywhere you like with one of these. Mind the hat.",
    w_gramophone: "Four records, and everybody's feet know all of them.",
    w_well: "Drop a shell in and make a wish. I've had complaints, but only from the shells.",
    w_aquarium: "Three fish. They came with names, and they won't tell me.",
    w_snowglobe: "Shake it and it snows. Out here as well, sometimes. Coincidence.",
    w_clock: "It's right twice a day, and very proud of it.",
    w_knight: "From a much bigger game. Nobody's come for it. Nobody I'd argue with.",
    w_telescope: "You can see what they're having for tea three islands over.",
    w_piano: "In tune. Nearly. The nearly is where the feeling is.",
    w_tub: "Hot. Bubbles. Bring people you like, or people you'd like to.",
    w_jukebox: "Press a button and see who comes dancing. Press it again if it was him.",
    w_fountain: "Water goes up, water comes down. People will watch it for hours. I have.",
    w_arcade: "One of Rince's old ones. It still says his name on the top score. He asked me to mention it.",
    w_dragon: "Statue of Somebody. She knows it's here. She says it makes her wings look small.",
    w_potleaf: "It's a pot plant, friend. It likes being talked to. It's a good listener.",
    w_lavalamp: "Never does the same thing twice. Never does very much. Beautiful.",
    w_beanleaf: "Like a bean bag, but it knows what it's about.",
    w_leafrug: "Really ties the island together.",
    w_neonleaf: "Hums a bit. So do I.",
    w_snacks: "For later. There's always a later.",
    h_cone: "A road will be missing this. Suits you better than it did the road.",
    h_party: "It's always somebody's birthday, dearie. Might as well look ready.",
    h_beanie: "Warm. The bobble's structural.",
    h_straw: "For looking like you own a boat.",
    h_frog: "It doesn't bite. It judges.",
    h_flowers: "Picked this morning. Will be picked this morning for ever, I think. I don't ask.",
    h_chef: "You'll cook no better in it. You'll be believed more.",
    h_cowboy: "There's a horse somewhere that's very disappointed.",
    h_propeller: "It won't lift you. I tried with a small one.",
    h_top: "The Duke has eleven. This isn't one of them. If he asks.",
    h_viking: "Horns on the outside. That's how you know it's fancy.",
    h_pirate: "Fell off somebody. They'd finished with it.",
    h_phones: "For not hearing people. Works a treat even when there's nothing on.",
    h_fish: "It's a hat that's a fish. I've sold four. All to the same person.",
    h_wizard: "The stars on it move when you're not looking. So I'm told. I was looking.",
    h_crown: "Real gold, or very sure of itself. Nobody's come asking. Yet.",
    h_leaf: "For royalty with nowhere to be.",
    h_bucket: "No two the same. This one's the best one. I say that about all of them.",
    h_shades: "Everything's lovely through those. It was before, too. Now you'll notice.",
    h_pot: "It's a pot. You wear it. Something might grow. Something might not.",
  };
  let H = null,
    A = null,
    T = 0,
    X = null; // {shop, L: what is out, i: which one (-1: the shopkeeper), ask: whether it is being asked, eye, to, t}
  // where the goods stand, for so many of them: on an arc about whoever is looking, with the shopkeeper in the gap in the middle
  const lay = (n, [x, z], face, { r = 29, step = 0.43, gap = 0.36, skip = 0 } = {}) =>
    Array.from({ length: n }, (_, k) => {
      const left = Math.ceil(n / 2),
        a = k < left ? -(gap + (left - 1 - k + skip) * step) : gap + (k - left + skip) * step,
        w = face - a; // (from the left of whoever looks to the right)
      return { x: x + Math.sin(w) * r, z: z + Math.cos(w) * r, yaw: w + Math.PI };
    });
  const el = (t, c, ...k) => H.el(t, c, ...k);
  const button = (word, f, cls = "") => {
    const b = el("button", cls, word);
    b.type = "button";
    b.onclick = e => (e.stopPropagation(), f());
    return b;
  };
  // ---- the card at the foot of the picture
  const show = () => {
    const card = $("counter"),
      { shop } = X,
      q = X.L[X.i];
    card.style.setProperty("--who", shop.hue || "#7a3b52");
    const say = el("p", ""),
      row = el("div", "row"),
      head = el("b", "", q ? q.name : shop.name);
    let text;
    if (!q) {
      text = X.said || shop.hello;
      const L = X.L.length ? [["Let me see what you've got", () => go(0), "go"]] : [];
      X.keys = [...L, ...shop.asks().map(([w, f]) => [w, () => (f(), X && ((X.said = ""), fresh(true)))]), ["Goodbye", close]]; // prettier-ignore
    } else if (q.own) {
      text = "That one's yours already.";
      X.keys = [["On to the next", () => step(1), "go"]];
    } else if (X.ask) {
      text = X.said || q.name + ", for " + q.price + ". You're sure?";
      X.keys = q.can() ? [["Yes, " + q.price, buy, "go"], ["Not today", () => ((X.ask = false), fresh())]] : [["Oh. Another time, then", () => ((X.ask = false), (X.said = ""), fresh()), "go"]]; // prettier-ignore
    } else {
      text = X.said || q.about || ABOUT[q.id] || "I couldn't tell you what it is. I could tell you what it costs.";
      X.keys = [["I'll have it", ask, "go"]];
    }
    UI.type(say, text, 42);
    for (const [w, f, c] of X.keys) row.append(button(w, f, c));
    if (q && !X.ask) row.append(button("Back", () => go(-1), "dim"));
    if (q && !q.own) head.append(el("i", q.can() ? "" : "no", q.price));
    const arrows =
      X.L.length && !X.ask ? [button("‹", () => step(-1), "arrow l"), button("›", () => step(1), "arrow r")] : [];
    if (arrows.length) (arrows[0].setAttribute("aria-label", "The one before"), arrows[1].setAttribute("aria-label", "The next one")); // prettier-ignore
    card.replaceChildren(head, ...arrows, say, row);
    if (q) card.append(el("span", "dots", ...X.L.map((_, k) => el("i", k === X.i ? "on" : X.L[k].own ? "own" : ""))));
    card.hidden = false;
  };
  const fresh = keep => {
    if (!X) return;
    if (!keep) X.said = "";
    X.L = X.shop.goods();
    if (X.i >= X.L.length) X.i = X.L.length - 1;
    show();
  };
  const go = i => {
    X.i = i;
    X.ask = false;
    X.said = "";
    X.turned = T;
    SOUND.ui("over");
    show();
  };
  // round and round, the shopkeeper among them
  const step = d => {
    if (!X || X.ask) return;
    const n = X.L.length + 1;
    go(((X.i + 1 + d + n) % n) - 1);
  };
  const ask = () => {
    const q = X.L[X.i];
    X.ask = true;
    X.said = q.can() ? "" : q.short;
    SOUND.pop();
    A.strike(X.shop.who, "talk");
    show();
  };
  const buy = () => {
    const q = X.L[X.i],
      s = X.shop;
    if (!q || q.own || !q.can()) return;
    X.ask = false;
    X.said = q.buy() || "";
    A.strike(s.who, "cheer");
    X.sold = T;
    X.L = s.goods();
    X.i = -1;
    show();
  };
  const open = shop => {
    if (X || !shop) return;
    const m = A.st.me;
    X = { shop, L: shop.goods(), i: -1, ask: false, said: "", t: 0, from: [m.x, m.z], held: 9 };
    m.path = null;
    m.act = "";
    m.actK = 0;
    document.body.classList.add("counter");
    A.strike(shop.who, "wave");
    SOUND.pop();
    show();
  };
  const close = () => {
    if (!X) return;
    const s = X.shop;
    X = null;
    $("counter").hidden = true;
    document.body.classList.remove("counter");
    A.st.yaw = s.face + Math.PI;
    if (s.bye) H.say(s.who, s.bye());
    A.strike(s.who, "wave");
  };
  const tick = dt => {
    T += dt;
    if (!X) return;
    X.t += dt;
    if (AWAY.on || INDOORS.inside || BUGS.on || H.g.aboard || SWIM.on) return close();
  };
  // he walks up to the counter by himself and stands there; the stick goes along the shelf
  const drive = (dx, dz, dt) => {
    if (!X) return false;
    const m = A.st.me,
      { at, face } = X.shop,
      d = [at[0] - m.x, at[1] - m.z],
      l = Math.hypot(...d);
    if (l > 1.2 && X.t < 2.5) A.go(m, d[0] / l, d[1] / l, false, dt);
    else {
      const q = X.L[X.i],
        w = q ? Math.atan2(q.x - m.x, q.z - m.z) : face;
      A.go(m, 0, 0, false, dt);
      m.yaw += A.turn(w - m.yaw) * (1 - Math.exp(-dt * 7));
      m.want = m.yaw;
      if (l > 1.2) [m.x, m.z] = at;
    }
    // (from left to right as it is seen, one for each push)
    const side = X.eye ? dx * Math.cos(X.way) - dz * Math.sin(X.way) : 0;
    if (Math.abs(side) < 0.35) X.pushed = 0;
    else if (X.t > 0.3 && (!X.pushed || T - X.pushed > 0.55)) {
      X.pushed = T;
      step(side > 0 ? 1 : -1);
    }
    return true;
  };
  const eye = () => {
    if (!X) return null;
    const { at, face, who } = X.shop,
      q = X.L[X.i],
      tall = innerWidth < innerHeight,
      y = A.high(...at),
      dt = Math.min(0.1, Math.max(0, T - (X.ct === undefined ? T : X.ct)));
    X.ct = T;
    // (the card has the foot of the picture: what is looked at stands in the middle of what is left over it)
    const card = $("counter").offsetHeight / innerHeight,
      fov = tall ? 0.82 : 0.62,
      lower = r => Math.tan(fov / 2) * r * clamp(card + 0.03, 0.2, 0.55);
    let want, look;
    if (q && q.view) [want, look] = q.view(tall, card);
    else if (q) {
      const g = A.high(q.x, q.z),
        d = Math.atan2(at[0] - q.x, at[1] - q.z),
        r = Math.max(tall ? 21 : 19, (q.high * 0.62 + 3) / Math.tan(fov / 2) / (1 - card)),
        c = [q.x, g + 2.6 + q.high * 0.45, q.z];
      want = [q.x + Math.sin(d) * r, c[1] + r * 0.16, q.z + Math.cos(d) * r];
      look = [c[0], c[1] - lower(r), c[2]];
    } else {
      // (from before his own face, or he would be in the way)
      const s = [Math.sin(face), Math.cos(face)],
        l = Math.hypot(who.x - at[0], who.z - at[1]) - 6;
      want = [at[0] + s[0] * 6, y + 12.5, at[1] + s[1] * 6];
      look = [who.x, who.y + who.size * 0.62 - lower(l), who.z];
    }
    const floor = A.high(want[0], want[2]) + 3;
    if (want[1] < floor) want[1] = floor;
    const k = 1 - Math.exp(-dt * 5.5);
    X.eye = X.eye ? mix(X.eye, want, k) : want;
    X.to = X.to ? mix(X.to, look, k * 1.15 > 1 ? 1 : k * 1.15) : look;
    X.way = Math.atan2(X.eye[0] - X.to[0], X.eye[2] - X.to[2]);
    return { eye: X.eye, to: X.to, fov, focus: Math.hypot(...[0, 1, 2].map(i => X.eye[i] - X.to[i])), see: 1 }; // prettier-ignore
  };
  // nobody stands before what is being looked at: not whoever is looking, nor anybody who has strayed between
  const scene = s => {
    if (!X || !X.eye || X.t < 0.35) return;
    const m = A.st.me,
      d = [X.to[0] - X.eye[0], X.to[2] - X.eye[2]],
      l = Math.hypot(...d) || 1,
      out = b => {
        if (b === m) return true;
        if (b === X.shop.who) return X.i >= 0 && Math.hypot(b.x - X.eye[0], b.z - X.eye[2]) < 9;
        const u = [b.x - X.eye[0], b.z - X.eye[2]],
          t = (u[0] * d[0] + u[1] * d[1]) / l;
        return Math.hypot(...u) < 9 || (t > 0 && t < l + 3 && Math.abs(u[0] * d[1] - u[1] * d[0]) / l < 7);
      },
      no = new Set([m, X.shop.who, ...A.st.herd].filter(out).flatMap(b => [b.id, b.id + "r"]));
    s.mons = s.mons.filter(q => !no.has(q.who));
  };
  // how a thing that is out stands: [how far up, how far round, how much larger]. The one that is looked at comes up off its crate and turns
  const lift = q => {
    const on = X && X.L[X.i] && X.L[X.i].id === q.id && X.L[X.i].name === q.name;
    if (!on) return [0, 0, 1];
    const u = clamp((T - (X.turned || 0)) / 0.35),
      e = u * u * (3 - 2 * u);
    return [e * (0.9 + 0.18 * Math.sin(T * 2.4)), e * (T - X.turned) * 0.9, 1 + 0.08 * e];
  };
  const keys = e => {
    if (!X || e.repeat) return;
    const k = e.code;
    if (/^(ArrowLeft|KeyA|ArrowRight|KeyD)$/.test(k)) return; // (those are the stick: drive)
    if (/^(KeyE|Enter|Space|NumpadEnter)$/.test(k)) X.keys[0][1]();
    else if (/^(KeyF|KeyR|Escape|KeyQ|Backspace)$/.test(k)) {
      if (X.ask) ((X.ask = false), fresh());
      else if (X.i >= 0) go(-1);
      else close();
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  // a finger on the picture: along with it, or on what lies to that side
  let down = null;
  const start = h => {
    H = h;
    A = h.api;
    if (start.done) return;
    start.done = true;
    addEventListener("keydown", keys, true);
    addEventListener("pointerdown", e => (down = X && !e.target.closest("#counter") ? [e.clientX, e.clientY] : null), true); // prettier-ignore
    addEventListener("pointercancel", () => (down = null), true);
    addEventListener(
      "pointerup",
      e => {
        if (!X || !down) return;
        const d = e.clientX - down[0],
          x = e.clientX / innerWidth;
        down = null;
        if (Math.abs(d) > 36) step(d < 0 ? 1 : -1);
        else if (x < 0.32) step(-1);
        else if (x > 0.68) step(1);
        else if (X.i < 0 && X.L.length) go(0);
      },
      true,
    );
  };
  return {
    start,
    lay,
    open,
    close,
    tick,
    drive,
    eye,
    scene,
    lift,
    ABOUT,
    get on() {
      return !!X;
    },
    get state() {
      return X;
    },
  };
})();
