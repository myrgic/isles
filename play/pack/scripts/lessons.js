// The rules of Greenhorn Isle: how the old online games were played. One clicks where one wants to go and walks there from tile to tile; whatever can be used has a first thing to do with it, on the left button, and all the others in a list, on the right (on a phone a tap, and a long press). Things happen in beats of TICK seconds. A bag of 20, skills with levels, a chat, a little map, and the steps of the nine lessons. What a character has learnt there is a profile of their own (PROFILE below), plain data in S.greenhorn.who, checked whenever it is read. The words, the things and the steps are in greenhorntext.js, what they look like in greenhornthings.js, the land in greenhorn.js. No numbers, names or pictures of anybody else's game are in here. Author: Cog.
"use strict";
const LESSONS = (() => {
  const TICK = 0.6,
    ROOM = 20,
    TOP = 50, // the highest level
    N = GRID.N,
    { ITEMS, CALMS, STEPS, GIVES } = GREENHORN_SAYS,
    { to, from, wallAt, open, flagAt, h } = GREENHORN.land,
    $ = id => document.getElementById(id),
    mid = a => to(a + 0.5),
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k);
      return e;
    };

  // ---- the skills: name, colour. need(n): what level n asks for in all
  const SKILLS = {
    wood: ["Woodcutting", "#7cc454"],
    fire: ["Firemaking", "#f08a3c"],
    fish: ["Fishing", "#4aa8dc"],
    cook: ["Cooking", "#c878b8"],
    mine: ["Mining", "#9aa4b4"],
    smith: ["Smithing", "#8a7a70"],
    attack: ["Attack", "#d8584a"],
    strength: ["Strength", "#4fa56a"],
    defence: ["Defence", "#6a8ad8"],
    bow: ["Archery", "#8ab04a"],
    health: ["Health", "#e8506a"],
    calm: ["Calm", "#d8c878"],
    magic: ["Magic", "#8a6ae0"],
  };
  const need = n => Math.round(30 * Math.pow(n - 1, 1.75)),
    level = xp => {
      let n = 1;
      while (n < TOP && xp >= need(n + 1)) n++;
      return n;
    };

  // ---- the pictures of the things
  const drawn = new Map(),
    picture = id => {
      if (!drawn.has(id)) {
        const c = el("canvas"),
          i = ITEMS[id],
          g = c.getContext("2d"),
          R = GREENHORN_SAYS.ART[i.art].split("/");
        c.width = c.height = 12;
        const dots = (dx, dy, of) =>
          R.forEach((r, y) =>
            [...r].forEach((q, x) => {
              if (q === ".") return;
              g.fillStyle = of(q);
              g.fillRect(x + 1 + dx, y + 1 + dy, 1, 1);
            }),
          );
        for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dots(x, y, () => "#2a1c18"); // prettier-ignore
        dots(0, 0, q => i.ink[q.charCodeAt(0) - 97] || "#fff");
        drawn.set(id, c.toDataURL());
      }
      return drawn.get(id);
    };

  // ---- a profile: {v: 1, xp: {skill: points}, bag: [thing], chest: [thing], many: {thing: how many, of what lies in one heap}, hand, off: what he holds, self: who one is here, if that has been settled at the way in (engram.js), way: which skill a blade teaches, step, run}. It holds nothing but itself, so it can go along with whoever it belongs to. PROFILE takes anything and gives a sound one: what it doesn't know is left out
  const count = (n, most) => (Number.isFinite(n) ? Math.max(0, Math.min(most, Math.floor(n))) : 0),
    WAYS = { attack: "To hit more often", strength: "To hit harder", defence: "To be hit less" };
  const PROFILE = p => {
    const o = v => (v && typeof v === "object" ? v : {}),
      q = o(p),
      many = {},
      heaps = new Set();
    for (const k in ITEMS) if (ITEMS[k].many) many[k] = count(o(q.many)[k], 9999);
    // (a heap lies in one place, and only as long as there is something in it)
    const known = L =>
      (Array.isArray(L) ? L : [])
        .filter(
          i =>
            typeof i === "string" &&
            Object.hasOwn(ITEMS, i) &&
            (!ITEMS[i].many || (many[i] && !heaps.has(i) && heaps.add(i))),
        ) // prettier-ignore
        .slice(0, ROOM);
    const out = { v: 1, xp: {}, bag: known(q.bag), chest: known(q.chest), many, hand: "", off: "", way: Object.hasOwn(WAYS, q.way) ? q.way : "attack", step: count(q.step, STEPS.length), run: q.run === true }; // prettier-ignore
    for (const k in SKILLS) out.xp[k] = count(o(q.xp)[k], need(TOP));
    for (const k of ["hand", "off"]) if (known([q[k]]).length && ITEMS[q[k]][k]) out[k] = q[k];
    const self = ENGRAM.sound(q.self, GREENHORN);
    if (self) out.self = self;
    return out;
  };

  let H = null,
    A = null,
    on = false,
    P = null, // the profile of whoever is there
    whose = "",
    T = 0,
    beat = 0,
    path = [], // tiles still to be walked to
    stuck = 0,
    doing = null, // {q: with what, go: what is done there, each beat; near: whether he is there yet}
    held = null, // which place in the bag is waiting to be used with something
    cam = null,
    mark = null, // where one has clicked: [x, z, how long ago, whether on something]
    tab = "",
    tool = null,
    fires = [],
    asked = 0,
    meshes = null,
    // (how one is just now, and not kept: health, calm, which of the CALMS one holds, whether a click is a spell, what is in the air)
    hp = 10,
    calm = 10,
    still = "",
    spell = false,
    shots = [];
  const me = () => A.st.me,
    who = () => {
      const n = ENGRAM.real(me().name);
      if (n !== whose) {
        const S = GREENHORN.mine(),
          L = S.who || (S.who = {});
        whose = n;
        P = L[n] = PROFILE(Object.hasOwn(L, n) ? L[n] : null);
        stop();
        held = null;
        panel();
      }
      return P;
    };

  // ---- the chat
  const chat = (t, c = "") => {
    const L = $("ghchat");
    L.append(el("p", c, t));
    while (L.children.length > 40) L.firstChild.remove();
    L.scrollTop = 1e6;
  };

  // ---- what there is to use. {id, name, x, z, r, tall, opts(): [[what, how it is done]]}. The first of them is for the left button
  const TREES = [],
    SPOTS = [];
  for (const [k, a, b, s] of GREENHORN_MAP.things) {
    if (k !== "tree" || Math.hypot(a - 17, b - 48) > 9.5) continue;
    TREES.push({
      kind: "tree",
      id: "tree" + TREES.length,
      name: "Tree",
      x: to(a),
      z: to(b),
      s,
      r: 4,
      tall: 17,
      down: 0,
    });
  }
  const tree = q => {
    q.opts = () => (q.down > 0 ? [] : [["Chop down", () => work(q, "axe", chop)]]);
    q.say = "It has been here longer than you, and it wasn't asked either.";
  };
  TREES.forEach(tree);
  // (where there is fish: in the pond, two tiles from the way)
  for (const [a, b] of [[15, 41], [14, 44], [11, 41]]) // prettier-ignore
    SPOTS.push({ kind: "spot", id: "spot" + a, name: "Fishing spot", x: mid(a), z: mid(b), r: 4, tall: 2, wet: true, say: "Something is going round in circles down there. You know the feeling.", opts: () => [["Net", () => work(SPOTS.find(q => q.id === "spot" + a), "net", cast)]] }); // prettier-ignore
  const folk = () =>
    AWAY.folk.map(b => ({
      kind: "folk",
      id: b.name,
      name: GREENHORN.FOLK[b.name].name,
      x: b.x,
      z: b.z,
      y: b.y,
      r: b.r + 2,
      tall: b.size,
      b,
      say: GREENHORN.FOLK[b.name].about,
      opts: () => [["Talk to", () => speak(b)]],
    }));
  const flames = () =>
    fires.map(f => ({
      kind: "fire",
      id: "fire" + f.n,
      name: "Fire",
      x: f.x,
      z: f.z,
      r: 3,
      tall: 6,
      f,
      say: "Warm on one side, exactly as cold as before on the other.",
      opts: () => (P.bag.includes("sprat") ? [["Cook at", () => work(f.q, "", roast)]] : []),
    }));
  const FIXED = GREENHORN_SAYS.FIXED.map(([kind, a, b, name, say, tall], i) => ({ kind, id: kind + i, name, say, tall, x: mid(a), z: mid(b), r: 3.6, hp: 8, down: 0 })); // prettier-ignore
  const USES = {
    stove: q => [["Bake at", () => work(q, "", bake)]],
    shelf: () => [["Read", () => chat("You read about shelves. You feel supported.")]],
    copper: q => [["Mine", () => work(q, "pick", dig)]],
    tin: q => [["Mine", () => work(q, "pick", dig)]],
    furnace: q => [["Smelt at", () => work(q, "", smelt)]],
    anvil: q => [["Work at", () => work(q, "hammer", forge)]],
    straw: q => [["Attack", () => fight(q)]],
    duck: q => [["Attack", () => fight(q)]],
    table: () => [["Look at", () => H.show("figures")]],
    chest: () => [["Open", () => turn("chest", true)]],
    bell: () => [["Listen to", listen]],
  };
  for (const q of FIXED) q.opts = () => USES[q.kind](q);
  const boats = [
    { kind: "boat", id: "boat", name: "Raft", x: 14, z: 236, r: 6, tall: 12, wet: true, say: "It knows the way back.", opts: () => [["Sail home on", () => AWAY.up()]] }, // prettier-ignore
  ];
  const signs = () =>
    GREENHORN.LESSONS.map(L => ({
      kind: "sign",
      id: "sign" + L.i,
      name: "Sign",
      x: L.sx,
      z: L.sz,
      r: 3,
      tall: 11,
      say: "A board that has something to say.",
      opts: () => [["Read", () => chat(L.name + ": " + L.say, "sign")]],
    }));
  const all = () => {
    const F = flames();
    F.forEach(q => (q.f.q = q));
    return [
      ...folk(),
      ...F,
      ...TREES.filter(q => q.down <= 0),
      ...SPOTS,
      ...FIXED.filter(q => q.down <= 0),
      ...signs(),
      ...boats,
    ];
  };

  // ---- walking: over the tiles the map has free, eight ways, and past nothing cornerwise
  const full = new Set();
  // (what is wide, or stands at the edge of its tile, is in the way on the tiles beside it as well)
  const bar = (x, z, r) => {
    for (let a = from(x) - 1; a <= from(x) + 1; a++)
      for (let b = from(z) - 1; b <= from(z) + 1; b++)
        if (Math.hypot(mid(a) - x, mid(b) - z) < r + 2) full.add(a + "," + b);
    full.add(from(x) + "," + from(z));
  };
  for (const [k, a, b, s] of GREENHORN_MAP.things) {
    if (k === "tree") bar(to(a), to(b), 0);
    if (k === "rock" && s > 0.4) bar(to(a), to(b), 4.4 * s);
  }
  for (const q of FIXED) for (const u of q.kind === "table" ? [-6, 0, 6] : [0]) bar(q.x + u, q.z, 2.6);
  for (const L of GREENHORN.LESSONS) bar(L.sx, L.sz, 1.2);
  const free = (a, b) =>
      a >= 0 && b >= 0 && a < N && b < N && !full.has(a + "," + b) && !fires.some(f => f.a === a && f.b === b) && (b > 56 ? Math.abs(mid(a)) < 8 && mid(b) < 246 : GREENHORN.dry(mid(a), mid(b))), // prettier-ignore
    // from a tile to the next one beside it: is there a wall between?
    shut = (a, b, u, v) =>
      wallAt(a, b) & (v < 0 ? 1 : u > 0 ? 2 : v > 0 ? 4 : 8) && !open(u ? a + (u > 0 ? 1 : 0) : a + 0.5, u ? b + 0.5 : b + (v > 0 ? 1 : 0), !!u), // prettier-ignore
    step = (a, b, u, v) =>
      free(a + u, b + v) &&
      (u && v
        ? free(a + u, b) && free(a, b + v) && !shut(a, b, u, 0) && !shut(a, b, 0, v) && !shut(a + u, b, 0, v) && !shut(a, b + v, u, 0) // prettier-ignore
        : !shut(a, b, u, v));
  const NEXT = [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]], // prettier-ignore
    here = () => [from(me().x), from(me().z)];
  // the way to the first tile that will do. Where none will, to the one that comes nearest to [x, z]; null if one is there already
  const way = (fits, x, z) => {
    const start = here(),
      was = new Map([[start + "", null]]),
      L = [start];
    let end = null,
      best = start,
      least = Infinity;
    for (let i = 0; i < L.length && !end; i++) {
      const [a, b] = L[i],
        d = Math.hypot(mid(a) - x, mid(b) - z);
      if (d < least) [best, least] = [L[i], d];
      if (fits(a, b)) end = L[i];
      else
        for (const [u, v] of NEXT) {
          const k = a + u + "," + (b + v);
          if (was.has(k) || !step(a, b, u, v)) continue;
          was.set(k, L[i]);
          L.push([a + u, b + v]);
        }
    }
    const W = [];
    for (let q = end || best; q && q !== start; q = was.get(q + "")) W.unshift(q);
    return { W, there: !!end };
  };
  // no wall on the straight way from tile to tile
  const clear = (a, b, p, r) => {
    const n = Math.ceil(Math.hypot(p - a, r - b) * 4);
    for (let i = 1, x = a, y = b; i <= n; i++) {
      const u = Math.round(a + ((p - a) * i) / n),
        v = Math.round(b + ((r - b) * i) / n);
      if ((u !== x && shut(x, y, u - x, 0)) || (v !== y && shut(u, y, 0, v - y))) return false;
      [x, y] = [u, v];
    }
    return true;
  };
  // with a bow or a spell one needn't go up to it
  const afar = q => /^(straw|duck)$/.test(q.kind) && (spell || (P.hand && ITEMS[P.hand].hand === "bow"));
  // beside something, with no wall between
  const beside = q => (a, b) => {
    const p = from(q.x),
      r = from(q.z),
      u = p - a,
      v = r - b;
    if (q.kind === "boat") return Math.hypot(mid(a) - q.x, mid(b) - q.z) < 17;
    if (q.kind === "sign") return Math.hypot(mid(a) - q.x, mid(b) - q.z) < 11;
    if (afar(q)) return Math.hypot(u, v) < 6.5 && clear(a, b, p, r);
    if (q.wet) return Math.max(Math.abs(u), Math.abs(v)) <= 2;
    return Math.abs(u) + Math.abs(v) === 1 && !shut(a, b, u, v);
  };
  const stop = () => {
      path = [];
      doing = null;
      tool = null;
      stuck = 0;
    },
    walk = (x, z) => {
      stop();
      path = way((a, b) => a === from(x) && b === from(z), x, z).W;
    },
    // up to it, and then go()
    reach = (q, go) => {
      stop();
      const r = way(beside(q), q.x, q.z);
      if (!r.there) return chat("You can't get there from here.");
      path = r.W;
      doing = { q, go, near: false };
    };
  const a = n => (/^[aeiou]/i.test(n) ? "an " : "a ") + n.toLowerCase();
  const face = q => {
    me().look = Math.atan2(q.x - me().x, q.z - me().z);
  };
  // with a tool, a beat at a time, till f says that it is over
  const work = (q, t, f) => {
    if (t && !P.bag.includes(t)) {
      stop();
      return chat("You need " + a(ITEMS[t].name) + " for that. Somebody here has one to spare.");
    }
    tool = t && { t, at: T };
    doing.each = f;
    if (f.begin) chat(f.begin);
  };

  // ---- what one has, and what one learns
  const give = (i, n = 1) => {
      if (ITEMS[i].many && P.bag.includes(i)) {
        P.many[i] = Math.min(9999, P.many[i] + n);
        return (panel(), true);
      }
      if (P.bag.length >= ROOM) return (chat("Your bag is full."), false);
      if (ITEMS[i].many) P.many[i] = n;
      P.bag.push(i);
      panel();
      return true;
    },
    take = (i, at = P.bag.indexOf(i)) => {
      if (at < 0) return false;
      P.bag.splice(at, 1);
      held = null;
      panel();
      return true;
    },
    learn = (k, points, quiet) => {
      const n = Math.round(points * (1 + ENGRAM.more("curious") * 0.05));
      const was = level(P.xp[k]);
      P.xp[k] = Math.min(need(TOP), P.xp[k] + n);
      if (!quiet) H.float("+" + n + " " + SKILLS[k][0], me().x, me().y + 22, me().z);
      if (level(P.xp[k]) > was) {
        chat("Your " + SKILLS[k][0] + " is level " + level(P.xp[k]) + " now.", "up");
        SOUND.chime();
        A.strike(me(), "cheer");
      }
      panel();
    };
  const luck = k => 0.42 + level(P.xp[k]) * 0.01 + ENGRAM.more("handy") * 0.03;
  const chop = q => {
    if (q.down > 0) return true;
    SOUND.thud(0.5);
    if (Math.random() > luck("wood") || !give("logs")) return P.bag.length >= ROOM;
    chat("You get some logs.");
    learn("wood", 25);
    q.down = 9;
    did("logs");
    return true;
  };
  chop.begin = "You swing your axe at the tree.";
  const cast = () => {
    SOUND.plop(me().x, me().z);
    if (Math.random() > luck("fish")) return false;
    if (!give("sprat")) return true;
    chat("You catch a sprat.");
    learn("fish", 20);
    did("sprat");
    return true;
  };
  cast.begin = "You let your net down into the water.";
  const roast = q => {
    if (!fires.includes(q.f)) return true;
    const at = P.bag.indexOf("sprat");
    if (at < 0) return true;
    // (everybody's first one is burnt)
    const burnt = !P.xp.cook || Math.random() < 0.35 - level(P.xp.cook) * 0.02;
    P.bag[at] = burnt ? "sprat0" : "sprat2";
    chat(burnt ? "You burn the sprat. Everybody does. Have another go." : "The sprat is done, and looks like food.");
    learn("cook", burnt ? 5 : 30);
    did(burnt ? "burnt" : "cooked");
    return true;
  };
  const light = () => {
    const [a, b] = here();
    if (GREENHORN.houseAt(me().x, me().z) >= 0)
      return chat("Not in here. Sir Trimley has only just polished the floor.");
    if (b > 56) return chat("Not on the landing stage. It's the only one there is.");
    if (fires.some(f => f.a === a && f.b === b)) return chat("Something is burning here already.");
    const aside = NEXT.slice(0, 4).find(([u, v]) => step(a, b, u, v));
    if (!aside) return chat("There's no room for a fire here.");
    stop();
    take("logs");
    fires.push({ a, b, x: mid(a), z: mid(b), n: ++asked, t: 75 });
    chat("The fire catches, and the logs begin to burn.");
    learn("fire", 35);
    SOUND.pop();
    path = [[a + aside[0], b + aside[1]]];
    did("fire");
  };
  // dough into bread, two ores into a bar, a bar into a dagger: at what it wants, a beat for each
  const bake = () => {
    if (!take("dough")) return (chat("There's nothing to bake. Flour and water make dough."), true);
    P.bag.push("bread");
    chat("The dough becomes bread. You feel clever, and hungry.");
    learn("cook", 40);
    did("bread");
    return true;
  };
  const dig = q => {
    SOUND.thud(0.6);
    q.shake = T;
    if (Math.random() > luck("mine")) return false;
    if (!give(q.kind)) return true;
    chat("You get some " + ITEMS[q.kind].name.toLowerCase() + ".");
    learn("mine", 18);
    did(q.kind);
    return true;
  };
  dig.begin = "You swing your pickaxe at the rock.";
  const smelt = () => {
    if (!P.bag.includes("copper") || !P.bag.includes("tin"))
      return (chat("The furnace wants one copper ore and one tin ore."), true);
    take("copper");
    take("tin");
    give("bronze");
    chat("The two run together, and come out as a bar of bronze.");
    learn("smith", 20);
    did("bronze");
    return true;
  };
  const forge = () => {
    if (!take("bronze")) return (chat("You need a bar of bronze to work on."), true);
    SOUND.thud(0.9);
    give("dagger");
    chat("You hammer it into a dagger. Nearly straight, too.");
    learn("smith", 30);
    did("dagger");
    return true;
  };

  // ---- what he holds, and fighting with it
  // from the bag into the hand or onto the arm; what was there goes into the bag. A bow takes both
  const wear = k => {
    const i = P.bag[k],
      slot = ITEMS[i].hand ? "hand" : "off",
      other = slot === "hand" ? "off" : "hand",
      both = q => q && ITEMS[q].hand === "bow",
      out = [P[slot], both(i) || both(P[other]) ? P[other] : ""].filter(Boolean);
    if (P.bag.length - 1 + out.length > ROOM) return chat("Your bag is full.");
    P.bag.splice(k, 1, ...out);
    if (both(i) || both(P[other])) P[other] = "";
    P[slot] = i;
    stop();
    SOUND.pop();
    panel();
    did("wear:" + i);
  };
  const doff = slot => {
    if (P[slot] && give(P[slot])) P[slot] = "";
    stop();
    panel();
  };
  const spend = i => {
    if (!P.bag.includes(i)) return (chat("You have no " + ITEMS[i].name.toLowerCase() + ". Whoever gave you some has more."), false); // prettier-ignore
    if (!--P.many[i]) take(i);
    panel();
    return true;
  };
  const fit = () => 9 + level(P.xp.health) + ENGRAM.more("sturdy");
  // a blow every third beat. What one learns depends on what one fights with, and with a blade on the way one has chosen
  const fight = q => {
    const by = spell ? "magic" : P.hand && ITEMS[P.hand].hand === "bow" ? "bow" : "blade";
    let n = 2;
    doing.by = by;
    doing.each = () => {
      if (++n % 3) return false;
      if (by !== "blade" && !spend(by === "bow" ? "arrow" : "glyph")) return true;
      const skill = by === "blade" ? "attack" : by,
        might = 1 + (P.hand ? ITEMS[P.hand].might : 0) + Math.floor(level(P.xp.strength) / 8) + (still === "arm" ? 1 : 0), // prettier-ignore
        most = by === "magic" ? 3 + Math.floor(level(P.xp.magic) / 8) : might,
        hit = Math.random() < 0.6 + level(P.xp[skill]) * 0.007 ? 1 + Math.floor(Math.random() * most) : 0;
      face(q);
      doing.at = T;
      if (by === "blade") SOUND.thud(0.4);
      else {
        shots.push({ from: [me().x, me().y + 10, me().z], to: [q.x, h(q.x, q.z) + q.tall * 0.6, q.z], u: 0, by });
        SOUND.pop();
      }
      q.shake = T;
      q.hp -= hit;
      H.float(hit ? String(hit) : "Miss", q.x, h(q.x, q.z) + q.tall + 2, q.z);
      if (hit) {
        learn(by === "blade" ? P.way : by, hit * 5, true);
        learn("health", hit * 2, true);
      }
      if (q.hp <= 0) {
        chat("The " + q.name.toLowerCase() + " falls over, and will be up again.");
        q.down = 6;
        did("felled:" + q.kind);
      }
      if (by === "magic") did("gust");
      if (by === "bow") did("shot");
      if (q.hp <= 0) return true;
      // (he swings round, and what he holds out swings with him)
      const guard = (P.off ? ITEMS[P.off].guard : 0) * 0.5 + level(P.xp.defence) * 0.004;
      return q.kind === "straw" && by === "blade" && Math.random() < 0.45 - guard && struck();
    };
  };
  // true: that was too much
  const struck = () => {
    if (still === "skin") return (chat("He swings round and hits you, and you don't mind."), false);
    hp--;
    H.float("-1", me().x, me().y + 20, me().z);
    const over = hp <= 0;
    if (over) {
      hp = fit();
      chat("You sit down hard, and somebody carries you to the bell. No harm done.");
      me().x = mid(48);
      me().z = mid(41);
      A.settleIn(me());
    }
    panel();
    return over;
  };
  const listen = () => {
    calm = 10;
    hp = fit();
    SOUND.chime();
    chat("You listen until there's nothing to hear. You are calm, and quite well again.");
    learn("calm", 20);
    did("bell");
  };
  const eat = at => {
    hp = Math.min(fit(), hp + ITEMS[P.bag[at]].eat);
    chat(
      "You eat the " + ITEMS[P.bag[at]].name.toLowerCase() + ". " + (P.bag[at] === "sprat2" ? "Not bad at all." : ""),
    );
    take(P.bag[at], at);
    SOUND.pop();
    did("eat");
  };
  // one thing out of the bag with another, or with something out there
  const use = (i, j) => {
    const has = (a, b) => (i === a && j === b) || (i === b && j === a);
    held = null;
    panel();
    if (has("tinder", "logs")) return light();
    if (has("flour", "water")) {
      take("flour");
      take("water");
      give("dough");
      chat("You knead the two together. Now it's dough, and so are your sleeves.");
      return did("dough");
    }
    chat("Nothing comes of that.");
  };
  const useOn = (i, q) => {
    held = null;
    panel();
    if (q.kind === "fire" && i === "sprat") return reach(q, () => work(q, "", roast));
    if (q.kind === "tree" && i === "axe") return reach(q, () => work(q, "axe", chop));
    if (q.kind === "spot" && i === "net") return reach(q, () => work(q, "net", cast));
    if (q.kind === "stove" && i === "dough") return reach(q, () => work(q, "", bake));
    if (q.kind === "furnace" && /^(copper|tin)$/.test(i)) return reach(q, () => work(q, "", smelt));
    if (q.kind === "anvil" && i === "bronze") return reach(q, () => work(q, "hammer", forge));
    chat("Nothing comes of that.");
  };

  // ---- the lessons
  const DONE =
    "All nine lessons are done, and what you've learnt stays yours: it's all in your figure, on the table in the gatehouse. Sail home whenever you like.";
  // what a step asks for may be so already
  const already = s => {
    const [k, i] = s.on.split(":");
    if (k === "tab") return tab === i;
    if (k === "wear") return P.hand === i || P.off === i;
    if (k === "run") return P.run;
    if (k === "still") return !!still;
    return Object.hasOwn(ITEMS, k) && /^(copper|tin|bronze|dagger|dough|bread)$/.test(k) && (P.bag.includes(k) || P.hand === k); // prettier-ignore
  };
  const did = what => {
    if (STEPS[P.step]?.on !== what) return;
    const l = STEPS[P.step].l;
    do P.step++;
    while (P.step < STEPS.length && already(STEPS[P.step]));
    SOUND.chime();
    if (STEPS[P.step]?.l !== l) chat("Lesson " + (l + 1) + ", " + GREENHORN.LESSONS[l].name + ": done!", "up");
    if (P.step === STEPS.length) {
      chat(DONE, "up");
      A.strike(me(), "cheer");
    }
    H.keep();
    told();
  };
  const told = () => {
    const s = STEPS[P.step];
    $("ghtask").replaceChildren(el("b", "", s ? "Lesson " + (s.l + 1) + ": " + GREENHORN.LESSONS[s.l].name : "You're no greenhorn any more"), el("span", "", s ? s.text : DONE)); // prettier-ignore
    $("ghtask").style.setProperty("--done", P.step / STEPS.length);
    panel();
  };
  const speak = b => {
    const n = b.name,
      F = GREENHORN.FOLK[n];
    did("talk:" + n);
    // (what one needs and has lost is to be had again)
    const has = i => P.hand === i || P.off === i || P.chest.includes(i) || (P.bag.includes(i) && !(P.many[i] < 5));
    for (const [end, ...L] of GIVES[n] || []) {
      if (P.step < STEPS.findIndex(s => s.on === end)) continue;
      for (const i of L) {
        if (has(i) || (/^(flour|water)$/.test(i) && (has("dough") || has("bread")))) continue;
        if (give(i, 20)) chat("You are given: " + ITEMS[i].name.toLowerCase() + (ITEMS[i].many ? ", twenty of them." : ".")); // prettier-ignore
      }
    }
    const s = STEPS[P.step],
      line = s && s.by === n && s.say ? s.say : !s && n === "frog" ? "You did it! Nine lessons, one duck. Now sail home and be dangerous. Mildly." : H.fresh(F.say); // prettier-ignore
    AWAY.greet(b);
    AWAY.tell(b, line);
    chat(F.name + ": " + line, "talk");
  };

  // ---- the glass: the bag, the skills, the task, the chat, the map
  const TABS = {
    bag: ["Bag", "M7 8V6.5a5 5 0 0 1 10 0V8M5 8h14l1 12H4z"],
    skills: ["Skills", "M5 20v-7M12 20V4M19 20v-11"],
    fight: ["How you fight", "M4 4l13 13M20 4L7 17M4 16l4 4M20 16l-4 4"],
    calm: ["Calm", "M12 4c4 4 4 8 0 16c-4-8-4-12 0-16M4 12c4 0 7 3 8 8M20 12c-4 0-7 3-8 8"],
    magic: ["Spells", "M4 20L15 9M17 3v5M14.5 5.5h5M19 11v4M17 13h4"],
    book: ["Lesson book", "M5 4h10a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3zM9 9h6M9 13h6"],
  };
  // what a panel shows: a line that can be pressed, and a thing
  const line = (id, name, about, is, go) => {
    const b = el("button", "row", el("b", "", name), el("span", "", about));
    b.dataset.do = id;
    b.setAttribute("aria-pressed", !!is);
    b.onclick = go;
    return b;
  };
  const thing = (i, go) => {
    const b = el("button"),
      m = el("img");
    m.src = picture(i);
    m.alt = "";
    b.append(m);
    if (ITEMS[i].many) b.append(el("small", "", String(P.many[i])));
    b.title = b.ariaLabel = ITEMS[i].name;
    b.dataset.item = i;
    b.onclick = go;
    return b;
  };
  // from the bag to the chest or back. (what lies in a heap goes as one)
  const move = (a, b, k, what) => {
    if (b.length >= ROOM) return chat("There's no room for it.");
    b.push(...a.splice(k, 1));
    SOUND.pop();
    panel();
    did(what);
  };
  const row = (L, id, go) => {
    const g = el("div", "grid", ...L.map((i, k) => thing(i, () => go(k))));
    if (L.length) g.firstChild.dataset.do = id;
    else g.append(el("p", "", "Nothing"));
    return g;
  };
  const PANELS = {
    bag: () =>
      Array.from({ length: ROOM }, (_, k) => {
        if (!P.bag[k]) return el("i");
        let lists = false; // (letting go after the list has come is no press)
        const b = thing(P.bag[k], () => (lists ? (lists = false) : bagOpts(k)[0][2]()));
        b.setAttribute("aria-pressed", held === k);
        b.oncontextmenu = e => {
          e.preventDefault();
          menu(e.clientX, e.clientY, bagOpts(k));
        };
        // (a finger that stays: an iPhone has no contextmenu of its own)
        let long = 0;
        b.onpointerdown = e => {
          if (e.pointerType === "mouse") return;
          clearTimeout(long);
          lists = false;
          long = setTimeout(() => {
            lists = true;
            menu(e.clientX, e.clientY, bagOpts(k));
          }, 480);
        };
        b.onpointerup = b.onpointercancel = b.onpointerleave = () => clearTimeout(long);
        return b;
      }),
    skills: () => [
      ...Object.entries(SKILLS).map(([k, [name, c]]) => {
        const n = level(P.xp[k]),
          d = el("div", "", el("span", "", name), el("b", "", String(n)), el("u"));
        d.style.setProperty("--c", c);
        d.style.setProperty("--k", n < TOP ? (P.xp[k] - need(n)) / (need(n + 1) - need(n)) : 1);
        d.title = P.xp[k] + " points" + (n < TOP ? ", " + (need(n + 1) - P.xp[k]) + " to the next level" : "");
        return d;
      }),
      el("p", "", "In all: " + Object.values(P.xp).reduce((a, x) => a + level(x), 0)),
      // (who one is here, engram.js)
      ...(ENGRAM.on ? [el("p", "own", ENGRAM.line(P.self, GREENHORN) || "")] : []),
      ...(P.step ? [line("figure", "Your figure", "Holds all of this", false, () => H.show("figures"))] : []),
    ],
    fight: () => [
      el("p", "", "Health " + hp + " of " + fit()),
      ...["hand", "off"].map(
        k =>
        line(k, k === "hand" ? "In hand" : "On your arm", P[k] ? ITEMS[P[k]].name + ", take off" : "Nothing", false, () => doff(k)), // prettier-ignore
      ),
      el("p", "", "With a blade, learn"),
      ...Object.keys(WAYS).map(k =>
        line(k, SKILLS[k][0], WAYS[k], P.way === k, () => {
          P.way = k;
          panel();
        }),
      ),
    ],
    calm: () => [
      el("p", "", "Calm " + Math.ceil(calm) + " of 10"),
      ...Object.entries(CALMS).map(([k, [name, about]]) =>
        line(k, name, about, still === k, () => {
          if (still !== k && calm <= 0) return chat("You are not calm enough. Listen to the bell.");
          still = still === k ? "" : k;
          if (still) {
            SOUND.chime();
            learn("calm", 5);
            did("still");
          }
          panel();
        }),
      ),
    ],
    magic: () => [
      el("p", "", "Wind glyphs: " + (P.bag.includes("glyph") ? P.many.glyph : 0)),
      line("gust", "Gust", spell ? "Now click on whom it's for" : "One glyph. It pushes.", spell, () => {
        spell = !spell;
        stop();
        panel();
      }),
    ],
    book: () =>
      GREENHORN.LESSONS.map(L => {
        const at = STEPS[P.step] ? STEPS[P.step].l : 9;
        return el("p", L.i < at ? "done" : L.i === at ? "now" : "", (L.i < at ? "✓ " : "") + (L.i + 1) + ". " + L.name); // prettier-ignore
      }),
    chest: () => [
      el("p", "", "In the chest"),
      row(P.chest, "take", k => move(P.chest, P.bag, k, "fetched")),
      el("p", "", "In your bag"),
      row(P.bag, "put", k => move(P.bag, P.chest, k, "stored")),
    ],
  };
  // what of a step is on the glass, and is to flash: a tab as long as it isn't open, then what is on it
  const wanted = () => {
    const s = STEPS[P.step];
    if (!s || s.at.some(q => q === "bag:" + P.hand)) return [];
    const t = s.at.includes("do:gust") ? "magic" : s.at.includes("do:skin") ? "calm" : s.at[0].startsWith("tab:") && s.at[0].slice(4); // prettier-ignore
    if (t && tab !== t) return ["tab:" + t];
    return spell ? s.at.filter(q => q !== "do:gust") : s.at;
  };
  const panel = () => {
    if (!on || !P) return;
    const W = wanted();
    for (const b of $("ghtabs").children) {
      b.setAttribute("aria-pressed", b.dataset.tab === tab);
      b.classList.toggle("look", tab !== b.dataset.tab && W.includes("tab:" + b.dataset.tab));
    }
    $("ghrun").setAttribute("aria-pressed", P.run);
    $("ghrun").classList.toggle("look", W.includes("do:run"));
    const p = $("ghpanel");
    p.hidden = !tab;
    if (!tab) return;
    const again = p.contains(document.activeElement) ? [...p.querySelectorAll("button")].indexOf(document.activeElement) : -1; // prettier-ignore
    p.className = tab;
    p.replaceChildren(...PANELS[tab]());
    for (const b of p.querySelectorAll("button"))
      b.classList.toggle("look", W.includes("do:" + b.dataset.do) || (tab === "bag" && W.includes("bag:" + b.dataset.item))); // prettier-ignore
    if (again >= 0) (p.querySelectorAll("button")[again] || p.querySelector("button"))?.focus();
  };
  const bagOpts = k => {
    const i = P.bag[k],
      it = ITEMS[i],
      name = it.name;
    const hold = ["Use", name, () => {
        if (held !== null && held !== k) return use(P.bag[held], i);
        held = held === k ? null : k;
        panel();
      }]; // prettier-ignore
    const first = it.eat ? ["Eat", name, () => eat(k)] : it.hand || it.off ? ["Wear", name, () => wear(k)] : null,
      O = first && held === null ? [first, hold] : [hold];
    O.push(["Drop", name, () => (take(i, k), chat("You put down the " + name.toLowerCase() + ", and it is gone."))]);
    O.push(["Examine", name, () => chat(it.say)]);
    return O;
  };
  const turn = (t, stay) => {
    tab = tab === t && !stay ? "" : t;
    held = null;
    if (tab !== "magic") spell = false;
    panel();
    if (tab) did("tab:" + tab);
  };
  // the list of all one could do. O: [[what, with what, go]]
  const menu = (x, y, O) => {
    const m = $("ghmenu");
    m.replaceChildren(
      el("b", "", "What would you like to do?"),
      ...[...O, ["Never mind", "", () => {}]].map(([v, n, f]) => {
        const b = el("button", "", v + " ", el("em", "", n));
        b.onclick = () => {
          m.hidden = true;
          f();
        };
        return b;
      }),
    );
    m.hidden = false;
    m.style.left = Math.max(6, Math.min(innerWidth - m.offsetWidth - 6, x - 30)) + "px";
    m.style.top = Math.max(6, Math.min(innerHeight - m.offsetHeight - 6, y - 8)) + "px";
    m.querySelector("button").focus({ preventScroll: true });
  };

  // ---- a controller: its cross goes into the panel and from button to button, A presses, X lists all there is to do with a thing, B or the stick goes back to walking. (area.js hands its buttons on as keys that nobody has typed)
  let inside = false,
    told2 = false;
  const CROSS = { Digit1: [-1, 0], Digit4: [1, 0], Digit2: [0, -1], Digit3: [0, 1] },
    near = () => ($("ghmenu").hidden ? $("gh") : $("ghmenu")),
    leave = () => {
      inside = false;
      $("ghmenu").hidden = true;
      if ($("gh").contains(document.activeElement)) document.activeElement.blur();
    },
    to2 = e => {
      if (!e) return;
      e.focus({ focusVisible: true });
      e.scrollIntoView({ block: "nearest" });
    },
    // the button that lies nearest that way; the first time, the one that flashes
    across = ([u, v]) => {
      const L = [...near().querySelectorAll("button")].filter(e => e.offsetParent || e.offsetWidth),
        at = document.activeElement;
      if (!inside || !L.includes(at)) {
        inside = true;
        return to2(L.find(e => e.classList.contains("look")) || L.find(e => e.ariaPressed === "true") || L[0]);
      }
      const mid2 = e => {
          const r = e.getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        },
        [x, y] = mid2(at),
        way = e => {
          const [a, b] = mid2(e),
            on = (a - x) * u + (b - y) * v;
          return on < 5 ? Infinity : on + 2 * Math.abs((a - x) * v + (b - y) * u);
        },
        // (what lies together first: down from the end of a full row in the bag is the row below it, and not the tabs)
        home = at.parentElement,
        to = L.map(e => [way(e), e.parentElement !== home, e])
          .filter(q => q[0] < Infinity)
          .sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
      if (to) to2(to[2]);
    },
    padded = e => {
      if (!on || e.isTrusted || busy() || $("gh").hidden) return;
      const at = document.activeElement,
        mine = inside && near().contains(at);
      if (CROSS[e.code]) across(CROSS[e.code]);
      else if (e.code === "Space" && (inside || !$("ghmenu").hidden)) leave();
      else if (e.code === "KeyE" && mine) {
        const t = at.dataset.tab;
        at.click();
        // (a tab that has been opened: on to what flashes in it, if anything does)
        if (t) to2($("ghpanel").querySelector(".look") || at);
      } else if (e.code === "KeyF" && mine) {
        const r = at.getBoundingClientRect();
        at.oncontextmenu?.({ preventDefault() {}, clientX: r.x, clientY: r.y });
      } else return;
      e.stopImmediatePropagation();
      e.preventDefault();
    };

  // ---- what is under the pointer
  const lens = () => {
    const V = A.b3,
      f = V.norm(V.sub(cam.to, cam.eye)),
      r = V.norm(V.cross(f, [0, 1, 0]));
    return { f, r, u: V.cross(r, f), k: innerHeight / 2 / Math.tan(cam.fov / 2) };
  };
  // (the picture may be shifted in its frame: cam.side and cam.up)
  const shift = () => [((cam.side || 0) * innerWidth) / 2, ((cam.up || 0) * innerHeight) / 2];
  const on2 = (p, L = lens()) => {
    const V = A.b3,
      d = V.sub(p, cam.eye),
      far = V.dot(d, L.f),
      [sx, sy] = shift();
    return far < 1 ? null : [innerWidth / 2 + (V.dot(d, L.r) * L.k) / far - sx, innerHeight / 2 - (V.dot(d, L.u) * L.k) / far - sy, L.k / far, far]; // prettier-ignore
  };
  // all there is there, and first whatever one has been told to look for, then what the pointer is nearest to the middle of
  const under = (x, y) => {
    const L = lens(),
      want = arrow(),
      F = [];
    for (const q of all()) {
      const y0 = q.y === undefined ? Math.max(h(q.x, q.z), -1.4) : q.y,
        a = on2([q.x, y0, q.z], L),
        b = on2([q.x, y0 + q.tall, q.z], L);
      if (!a || !b) continue;
      const w = Math.max(13, q.r * a[2]),
        dx = Math.abs(x - (a[0] + b[0]) / 2) / w,
        lo = a[1] + w * 0.5,
        hi = b[1] - 4;
      if (dx >= 1 || y > lo || y < hi) continue;
      const wanted = want && want.id === q.id && want.kind === q.kind;
      F.push([wanted ? -1 : Math.hypot(dx, Math.abs(y - (lo + hi) / 2) / ((lo - hi) / 2)), q]);
    }
    return F.sort((a, b) => a[0] - b[0]).map(f => f[1]);
  };
  const ground = (x, y) => {
    const V = A.b3,
      L = lens(),
      [sx, sy] = shift(),
      d = V.norm(V.add(L.f, V.add(V.mul(L.r, (x + sx - innerWidth / 2) / L.k), V.mul(L.u, (innerHeight / 2 - y - sy) / L.k)))); // prettier-ignore
    for (let t = 4; t < 900; t += 1.5) {
      const p = V.add(cam.eye, V.mul(d, t));
      if (p[1] <= Math.max(h(p[0], p[2]), -1)) return [p[0], p[2]];
    }
    return null;
  };
  const optsOf = q => q.opts().map(([v, f]) => [v, q.name, () => reach(q, () => (face(q), f()))]);
  const can = () => on && P && cam && !busy();
  const busy = () => $("book").open || BUGS.on || PHOTO.on || document.body.classList.contains("titled");
  const click = (x, y) => {
    if (!can()) return;
    $("ghmenu").hidden = true;
    const q = under(x, y)[0],
      O = q && optsOf(q);
    if (q && held !== null) return ((mark = [q.x, q.z, 0, true]), useOn(P.bag[held], q));
    held = null;
    if (O && O.length) {
      mark = [q.x, q.z, 0, true];
      return O[0][2]();
    }
    const p = ground(x, y);
    if (!p) return;
    mark = [...p, 0, false];
    walk(...p);
    panel();
  };
  const choices = (x, y) => {
    if (!can()) return;
    const Q = under(x, y).slice(0, 4),
      p = ground(x, y);
    menu(x, y, [
      ...Q.flatMap(optsOf),
      ...(p ? [["Walk here", "", () => ((mark = [...p, 0, false]), walk(...p))]] : []),
      ...Q.map(q => ["Examine", q.name, () => chat(q.say || "It's " + q.name + ".")]),
    ]);
  };
  const hover = (x, y) => {
    const e = $("ghover"),
      q = can() && under(x, y)[0],
      O = q && optsOf(q);
    A.cv.classList.toggle("over", !!(O && O.length));
    e.textContent = q && held !== null ? "Use " + ITEMS[P.bag[held]].name + " with " + q.name : O && O.length ? O[0][0] + " " + q.name + (O.length ? ", or right-click for more" : "") : ""; // prettier-ignore
  };

  // ---- the little map: north is up. A click on it walks there
  let chart = null;
  const MAPK = 2,
    drawMap = () => {
      const c = $("ghmap"),
        g = c.getContext("2d");
      if (!chart) {
        chart = el("canvas");
        chart.width = chart.height = N * MAPK;
        const q = chart.getContext("2d");
        for (let b = 0; b < N; b++)
          for (let a = 0; a < N; a++) {
            const x = mid(a),
              z = mid(b),
              wet = flagAt(a, b) & 2 || h(x, z) < -1.6;
            q.fillStyle = wet ? "#3f9fc8" : GREENHORN.houseAt(x, z) >= 0 ? "#c8a878" : h(x, z) < 0.4 ? "#ecd8a0" : "#7cb85a"; // prettier-ignore
            q.fillRect(a * MAPK, b * MAPK, MAPK, MAPK);
            q.fillStyle = "#6b4a34";
            if (wallAt(a, b) & 1 && !open(a + 0.5, b, false)) q.fillRect(a * MAPK, b * MAPK, MAPK, 1);
            if (wallAt(a, b) & 8 && !open(a, b + 0.5, true)) q.fillRect(a * MAPK, b * MAPK, 1, MAPK);
          }
      }
      const dot = (x, z, k, s = 3) => {
        g.fillStyle = k;
        g.fillRect(((x / GREENHORN_MAP.tile + N / 2) * MAPK - s / 2) | 0, ((z / GREENHORN_MAP.tile + N / 2) * MAPK - s / 2) | 0, s, s); // prettier-ignore
      };
      g.drawImage(chart, 0, 0);
      TREES.forEach(q => q.down <= 0 && dot(q.x, q.z, "#2f7d3a"));
      fires.forEach(f => dot(f.x, f.z, "#ff7a2a"));
      AWAY.folk.forEach(b => dot(b.x, b.z, "#ffe14d", 4));
      const w = arrow();
      if (w && T % 1 < 0.6) dot(w.x, w.z, "#ff3a5a", 6);
      dot(me().x, me().z, "#fff", 5);
      dot(me().x, me().z, "#222", 3);
    };
  // what the arrow stands over
  const arrow = () => {
    const s = STEPS[P.step];
    if (!s) return null;
    // (without a fire: whatever makes one; without a fish: where it swims; without ore: where it is)
    const lacks = i => !P.bag.includes(i),
      last = s.at.filter(q => !q.includes(":")).pop(),
      kind = s.on === "burnt" && lacks("sprat") ? "spot" : s.on === "cooked" && !lacks("sprat") ? "fire" : s.on === "bronze" && lacks("copper") ? "copper" : s.on === "bronze" && lacks("tin") ? "tin" : last, // prettier-ignore
      L = all().filter(q => (q.kind === "folk" ? q.id : q.kind) === kind),
      near = L.length ? L : kind === "fire" ? TREES.filter(q => q.down <= 0) : [];
    return near.sort((a, b) => Math.hypot(a.x - me().x, a.z - me().z) - Math.hypot(b.x - me().x, b.z - me().z))[0];
  };

  // ---- the clock
  const tick = dt => {
    if (!on) return;
    who();
    T += dt;
    if (mark && (mark[2] += dt) > 0.5) mark = null;
    if (!told2 && document.body.classList.contains("padded")) {
      told2 = true;
      chat(
        `With a controller: walk up to things and press ${AREA.padName("a")}. The cross reaches the buttons down here, ${AREA.padName("w")} lists what can be done with a thing in your bag, and ${AREA.padName("b")} goes back.`,
      );
    }
    for (const q of TREES)
      if (q.down > 0 && (q.down -= dt) <= 0) {
        // (it doesn't grow up through anybody)
        if (Math.hypot(q.x - me().x, q.z - me().z) < 8) q.down = 1;
      }
    for (const q of FIXED) if (q.down > 0 && (q.down -= dt) <= 0) q.hp = 8;
    if (still) {
      const was = Math.ceil(calm);
      if ((calm -= dt * 0.35) <= 0) {
        calm = 0;
        still = "";
        chat("Your calm has run out.");
      }
      if (Math.ceil(calm) !== was) panel();
    }
    for (const q of shots) q.u += dt * 3;
    shots = shots.filter(q => q.u < 1);
    // (a chest is open for as long as one stands by it)
    if (tab === "chest" && !FIXED.some(q => q.kind === "chest" && Math.hypot(q.x - me().x, q.z - me().z) < 16)) {
      tab = innerWidth > 700 ? "bag" : "";
      panel();
    }
    for (const f of fires) f.t -= dt;
    fires = fires.filter(f => f.t > 0);
    if (path.length || !doing) beat = 0;
    else if ((beat += dt) >= TICK) {
      beat -= TICK;
      if (doing.each && doing.each(doing.q)) stop();
    }
    if (doing && !path.length && !doing.near) {
      const q = doing;
      q.near = true;
      q.go();
      if (doing === q && !q.each) stop();
    }
    if ((asked2 -= dt) < 0) {
      asked2 = 0.2;
      drawMap();
    }
  };
  let asked2 = 0;
  // true: he has been moved here, or stands and works
  const drive = (dx, dz, run, dt) => {
    if (!on || !P) return false;
    if (Math.hypot(dx, dz) > 0.12) {
      if (inside) leave();
      if (path.length || doing) stop();
      return false;
    }
    if (!path.length) return false;
    const m = me(),
      [a, b] = path[0],
      x = mid(a) - m.x,
      z = mid(b) - m.z,
      d = Math.hypot(x, z);
    m.look = undefined;
    m.crouch = 0;
    if (d < 1.6) {
      path.shift();
      stuck = 0;
      if (path.length) return drive(0, 0, run, 0);
    }
    if ((stuck += dt) > 2.5) {
      stop();
      return false;
    }
    A.settle(m, dt);
    if (dt) A.go(m, x, z, P.run || still === "foot" || run, dt);
    A.leaping(m, dt);
    return true;
  };

  // ---- the picture: trees and stumps, fires, the arrow, the tool at work
  const make = () => {
    meshes = GREENHORN_THINGS.models(f => {
      const M = new B3Mesh();
      f(M);
      return A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
    });
  };
  const scene = (s, out) => {
    cam = s.cam;
    if (!on) return;
    if (!meshes) make();
    const V = A.b3,
      m = me();
    for (const [i, q] of TREES.entries()) {
      const y = h(q.x, q.z);
      if (q.down > 0) s.world.push({ m: meshes.stump, M: V.trs([q.x, y, q.z], i, [q.s, q.s, q.s]) });
      else {
        // (it shakes when it is struck)
        const hit = doing && doing.each && doing.q === q && doing.near ? Math.max(0, 1 - beat * 5) : 0;
        s.world.push({ m: meshes.tree[i % 2], M: V.trs([q.x + Math.sin(T * 60) * hit * 0.3, y, q.z], i * 1.7, [q.s, q.s, q.s]) }); // prettier-ignore
      }
    }
    for (const f of fires) {
      const y = h(f.x, f.z) + 0.05,
        k = Math.min(1, f.t / 8);
      s.world.push({ m: meshes.logs, M: V.trs([f.x, y, f.z], f.n, [1, 1, 1]) });
      for (let i = 0; i < 16; i++) {
        const u = (T * 0.9 + i * 0.137) % 1,
          a = i * 2.4 + T;
        out.dot([f.x + Math.sin(a) * (1 - u) * 1.8, y + 1 + u * 8 * k, f.z + Math.cos(a) * (1 - u) * 1.8], (2.6 - u * 2) * k, u < 0.4 ? [1, 0.82, 0.3] : [1, 0.42, 0.14], 0.9 - u * 0.7, { s: 0, add: 0.6 }); // prettier-ignore
      }
      out.lamp([f.x, y + 5, f.z], 34 * k, [1, 0.6, 0.25], 0.7);
    }
    for (const q of SPOTS)
      for (let i = 0; i < 5; i++) {
        const u = (T * 0.5 + i / 5) % 1,
          a = i * 2.6 + T * 0.7;
        out.dot([q.x + Math.sin(a) * (1 + u * 2), -1.3 + Math.sin(u * 3.1) * 0.7, q.z + Math.cos(a) * (1 + u * 2)], 0.9 - u * 0.5, [0.94, 0.98, 1], 1 - u, { s: 0 }); // prettier-ignore
      }
    // (the straw men sway when they are struck, and lie down when they have had enough)
    for (const q of FIXED) {
      if (q.kind !== "straw" && q.kind !== "duck") continue;
      const u = Math.max(0, 1 - (T - (q.shake || -9)) * 2.5),
        flat = q.down > 0 ? Math.min(1, (6 - q.down) * 4, q.down * 2) : 0;
      s.world.push({ m: meshes[q.kind], M: V.trs([q.x, h(q.x, q.z), q.z], 0.3, [1, 1, 1], Math.sin(T * 26) * u * 0.16 + flat * 1.35) }); // prettier-ignore
    }
    for (const q of shots) {
      const p = [0, 1, 2].map(i => q.from[i] + (q.to[i] - q.from[i]) * q.u);
      p[1] += Math.sin(q.u * Math.PI) * 3;
      if (q.by === "bow") out.line(p, V.sub(p, V.mul(V.norm(V.sub(q.to, q.from)), 5)), 0.35, [0.62, 0.4, 0.22], 1, 0);
      else
        for (let i = 0; i < 7; i++)
          out.dot([p[0] + Math.sin(T * 20 + i * 0.9) * 2, p[1] + Math.cos(T * 20 + i * 0.9) * 2, p[2]], 1.3, [0.75, 0.92, 1], 0.8, { s: 0, add: 0.4 }); // prettier-ignore
    }
    for (const q of FIXED)
      if (/^(stove|furnace)$/.test(q.kind))
        out.lamp([q.x, h(q.x, q.z) + 4, q.z + 5], 20, [1, 0.55, 0.2], 0.5 + Math.sin(T * 9) * 0.06);
    if (still)
      for (let i = 0; i < 6; i++)
        out.dot([m.x + Math.sin(T * 2 + i * 1.05) * 6, m.y + 3 + i * 2, m.z + Math.cos(T * 2 + i * 1.05) * 6], 0.8, [1, 0.94, 0.6], 0.8, { s: 0, add: 0.5 }); // prettier-ignore
    const sin = Math.sin(m.yaw),
      cos = Math.cos(m.yaw),
      // a thing before him: how far ahead, how far to the side, how high, how it is turned
      before = (mesh, fwd, side, up, turn, tip, k) => s.world.push({ m: mesh, M: V.trs([m.x + sin * fwd + cos * side, m.y + up, m.z + cos * fwd - sin * side], m.yaw + turn, [k, k, k], tip) }); // prettier-ignore
    if (tool && doing && doing.near) {
      const w = Math.sin(((beat / TICK) * 2 + 0.5) * Math.PI);
      if (tool.t === "net") before(meshes.net, 6, 1.5, 4 + w, 0, 0, 0.9);
      else before(meshes[tool.t], 5, 1.5, 5.5 + w, -Math.PI / 2, -0.5 - w * 0.7, 0.9);
    } else {
      const u = doing && doing.at ? Math.max(0, 1 - (T - doing.at) * 3) : 0;
      // (on whoever it is: a hand is about a sixth of him to the side and a third of him up)
      const z = m.size || 16;
      if (P.hand) before(meshes[ITEMS[P.hand].hand], z * 0.1 + u * 3, -z * 0.17, z * 0.3, 0, 0.25 + u * 0.7, z / 22);
      if (P.off) before(meshes.shield, z * 0.14, z * 0.2, z * 0.22, 0.35, 0, z / 26);
    }
    for (const q of FIXED)
      if (q.kind === "table" && Math.hypot(q.x - m.x, q.z - m.z) < 90)
        for (const at of FIGURE.scene(s, [q.x, h(q.x, q.z) + 0.16 + 5.35, q.z])) s.world.push({ m: meshes.base, M: V.trs(at, 0, [1, 1, 1]) }); // prettier-ignore
    const q = arrow();
    if (q) {
      const y = (q.y === undefined ? Math.max(h(q.x, q.z), -1.4) : q.y) + q.tall + 5 + Math.sin(T * 5) * 1.2;
      out.solid("cone", V.trs([q.x, y, q.z], T * 2, [1.7, -3.4, 1.7]), [1, 0.82, 0.2, 1], [1, 0.6, 0.1, 1]);
      out.dot([q.x, y + 1.4, q.z], 1.6, [1, 0.86, 0.3], 1, { s: 0 });
    }
    if (mark) {
      const [x, z, t, thing] = mark,
        y = Math.max(h(x, z), -1.4) + 0.5,
        r = 3.4 * (1 - t * 1.4),
        c = thing ? [1, 0.25, 0.2] : [1, 0.9, 0.25];
      for (const a of [Math.PI / 4, -Math.PI / 4])
        out.line([x - Math.sin(a) * r, y, z - Math.cos(a) * r], [x + Math.sin(a) * r, y, z + Math.cos(a) * r], 0.45, c, 1, 0); // prettier-ignore
    }
  };

  const begin = () => {
    on = true;
    whose = "";
    fires = [];
    TREES.forEach(q => (q.down = 0));
    document.body.classList.add("lessons");
    $("gh").hidden = false;
    $("ghchat").replaceChildren();
    tab = innerWidth > 700 ? "bag" : "";
    who();
    chat("Welcome to Greenhorn Isle.");
    hp = fit();
    calm = 10;
    still = "";
    spell = false;
    shots = [];
    FIXED.forEach(q => Object.assign(q, { hp: 8, down: 0 }));
    told();
  };
  const end = () => {
    stop();
    leave();
    on = told2 = false;
    held = null;
    document.body.classList.remove("lessons");
    $("gh").hidden = $("ghmenu").hidden = true;
    A.cv.classList.remove("over");
  };
  const start = h => {
    H = h;
    A = h.api;
    for (const k in TABS) {
      const b = el("button");
      b.dataset.tab = k;
      b.title = b.ariaLabel = TABS[k][0];
      b.innerHTML = '<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d="' + TABS[k][1] + '"/></svg>';
      b.onclick = () => turn(k);
      $("ghtabs").append(b);
    }
    $("ghrun").onclick = () => {
      P.run = !P.run;
      panel();
      if (P.run) did("run");
    };
    $("ghrun").dataset.do = "run";
    const c = $("ghmap");
    c.width = c.height = N * MAPK;
    c.onclick = e => {
      const r = c.getBoundingClientRect();
      if (can()) walk(mid(Math.floor(((e.clientX - r.left) / r.width) * N)), mid(Math.floor(((e.clientY - r.top) / r.height) * N))); // prettier-ignore
    };
    // the pointer: what is pressed and let go in one place is a click; what moves turns the camera (area.js)
    let down = null,
      long = 0;
    const cv = A.cv;
    cv.addEventListener("pointerdown", e => {
      clearTimeout(long);
      $("ghmenu").hidden = true;
      down = on && e.isPrimary ? [e.clientX, e.clientY, e.button, false] : null;
      if (down && e.pointerType !== "mouse")
        long = setTimeout(() => {
          if (!down) return;
          down[3] = true;
          choices(down[0], down[1]);
        }, 480);
    });
    cv.addEventListener("pointermove", e => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9) {
        down = null;
        clearTimeout(long);
      }
      if (on && e.pointerType === "mouse" && !e.buttons) hover(e.clientX, e.clientY);
    });
    cv.addEventListener("pointerup", e => {
      clearTimeout(long);
      const d = down;
      down = null;
      if (!d || d[3]) return;
      if (e.pointerType !== "mouse") me().crouch = 0;
      if (d[2] === 2) choices(e.clientX, e.clientY);
      else if (d[2] === 0) click(e.clientX, e.clientY);
    });
    cv.addEventListener("pointercancel", () => {
      clearTimeout(long);
      down = null;
    });
    addEventListener("keydown", padded, true);
    addEventListener("pointerdown", () => (inside = false), true);
    addEventListener(
      "keydown",
      e => {
        if (e.key !== "Escape" || $("ghmenu").hidden) return;
        $("ghmenu").hidden = true;
        e.stopImmediatePropagation();
        e.preventDefault();
        cv.focus();
      },
      true,
    );
  };
  // (with the keys or a controller: what one has been told to look for, or else what is nearest, by the button)
  const offer = () => {
    if (!P || path.length || doing) return null;
    const want = arrow(),
      far = q => (want && want.id === q.id ? 0 : Math.hypot(q.x - me().x, q.z - me().z)),
      q = all()
        .filter(q => q.kind !== "sign" && Math.hypot(q.x - me().x, q.z - me().z) < 13 + q.r && q.opts().length)
        .sort((a, b) => far(a) - far(b))[0];
    if (!q) return null;
    const [v, n, f] = optsOf(q)[0];
    return [v + " " + n, f];
  };
  return {
    build: (M, solid) =>
      GREENHORN_THINGS.build(M, solid, FIXED, (x, z) => h(x, z) + (GREENHORN.houseAt(x, z) >= 0 ? 0.16 : 0)),
    start,
    begin,
    end,
    tick,
    drive,
    scene,
    offer,
    // for the tests, and for whatever wants to know of somebody's profile
    PROFILE,
    SKILLS,
    ITEMS,
    STEPS,
    level,
    need,
    walk,
    on2: p => on2(p),
    all,
    use,
    turn,
    TREES,
    // somebody's profile isn't what it was: look again
    anew: () => {
      whose = "";
      if (!on) return;
      who();
      told();
    },
    get mine() {
      return P;
    },
    get busy() {
      return !!(path.length || doing);
    },
  };
})();
