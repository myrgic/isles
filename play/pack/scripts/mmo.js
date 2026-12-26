// How one plays Rince City Online (city.js): mobs with a name and a level over them, a blow every second beat and two things to press, bosses that say on the floor what they are about to do and do it on the beat, a list of things one has been asked to do, loot with a colour, a chat, and others who play as well (they are our friends from the isles, or somebody who says so). Kept in S.city: {lv, xp, gear, q, qn, kills, best, day, ...}. Author: wingnut.
"use strict";
const MMO = (() => {
  const TAU = Math.PI * 2,
    BPM = 140,
    TOP = 30,
    MOBS = {
      glitchrat: { name: "Glitch Rat", size: 5.4, hp: 0.8, hit: 0.8, pace: 1 },
      sweeper: { name: "Rogue Sweeper", size: 8.6, hp: 1.25, hit: 1, pace: 0.8 },
      suit: { name: "Empty Suit", size: 13, hp: 1, hit: 1.1, pace: 1 },
      sweeper2: { name: "Asset Protector", size: 9.4, hp: 1.4, hit: 1, pace: 0.85 },
      repohound: { name: "Repo Hound", size: 10.5, hp: 1, hit: 1.25, pace: 1.35 },
      glitchrat2: { name: "Corrupted Rat", size: 7.4, hp: 0.9, hit: 1.15, pace: 1.2 },
      suit2: { name: "Senior Suit", size: 14.6, hp: 1.35, hit: 1.2, pace: 1 },
      repohound2: { name: "Kill -9", size: 12, hp: 1.2, hit: 1.4, pace: 1.4 },
      drone: { name: "Overwatch Drone", size: 9, hp: 0.75, hit: 1.15, pace: 1.3 },
      vendbot: { name: "Vending Machine", size: 14, hp: 1.7, hit: 1.3, pace: 0.8 },
      wyrmling: { name: "Wyrmling", size: 12, hp: 1.3, hit: 1.25, pace: 1.1 },
    },
    // [which, from which level, to which, how many]
    LIVES = {
      sump: [
        ["glitchrat", 1, 4, 12],
        ["sweeper", 3, 7, 9],
        ["vendbot", 6, 7, 3],
      ],
      row: [
        ["suit", 7, 12, 11],
        ["sweeper2", 9, 14, 8],
        ["drone", 9, 13, 7],
      ],
      scrap: [
        ["repohound", 13, 18, 11],
        ["glitchrat2", 14, 20, 9],
        ["wyrmling", 16, 20, 6],
        ["vendbot", 15, 19, 4],
      ],
      core: [
        ["suit2", 19, 25, 11],
        ["repohound2", 21, 27, 9],
        ["drone", 20, 25, 6],
      ],
    },
    BOSSES = {
      sump: {
        k: "djgore",
        name: "DJ Gorebass",
        title: "Resident of the Sump",
        lv: 8,
        size: 34,
        cry: ["TESTING. ONE. TWO. YOU.", "DROP INCOMING!", "WHO UNPLUGGED... me..."],
      },
      row: {
        k: "ladytusk",
        name: "Lady Tusk",
        title: "Head of Vibes",
        lv: 15,
        size: 33,
        cry: [
          "Your ticket, please. No? What a shame.",
          "This one's been to legal!",
          "I will be... forwarding this... upstairs",
        ],
      },
      scrap: {
        k: "voltwyrm",
        name: "Voltwyrm",
        title: "Techno Dragon",
        lv: 21,
        size: 52,
        dragon: 1,
        cry: ["*the sound of a very large machine starting*", "*it breathes in*", "*it powers down*"],
      },
      core: {
        k: "subwoofgar",
        name: "Subwoofgar the Low",
        title: "Last Set",
        lv: 28,
        size: 38,
        cry: ["…you feel it before you hear it…", "LOWER.", "finally… some quiet…"],
      },
      club: {
        k: "snaggle",
        name: "MC Snaggletusk",
        title: "Talks Over The Tunes",
        lv: 12,
        size: 33,
        cry: [
          "YO YO YO MAKE SOME— no, wait for the drop— NOISE!",
          "REWIND! REWIND! REWIND!",
          "that's… my time… tip your DJ…",
        ],
      },
      mall: {
        k: "vendbot",
        name: "Big Vend",
        title: "Exact Change Only",
        lv: 18,
        size: 42,
        how: "cans",
        cry: ["INSERT COIN. INSERT COIN. INSERT YOU.", "SELECTION MADE.", "thank you for… your custom…"],
      },
      feed: {
        k: "algorithm",
        name: "The Algorithm",
        title: "Because You Watched",
        lv: 24,
        size: 36,
        how: "feed",
        cry: ["RECOMMENDED FOR YOU: THIS.", "YOU MAY ALSO LIKE:", "are you… still… watching?"],
      },
      null: {
        k: "kernel",
        name: "Kernel Panic",
        title: "World Boss",
        lv: 30,
        size: 66,
        dragon: 1,
        raid: 1,
        cry: ["FATAL EXCEPTION AT 0xRINCE", "NOT SYNCING", "press any key"],
      },
    },
    RAR = [
      ["Common", "#c8ccd8"],
      ["Uncommon", "#5ce86a"],
      ["Rare", "#4aa8ff"],
      ["Epic", "#c46aff"],
      ["Legendary", "#ffa032"],
    ],
    SLOTS = {
      blade: [
        "Blade",
        ["Butter Knife", "Vibro-Katana", "Glowstick", "Chainsword", "Mono-Spoon", "Keytar", "Laser Pointer"],
      ],
      coat: [
        "Coat",
        ["Bin Bag", "Chrome Hoodie", "Trench of Many Pockets", "Mesh Vest", "Puffer of Dread", "Lab Coat"],
      ],
      deck: ["Deck", ["Cassette", "Cracked Tablet", "Turntable", "Pocket Synth", "Pager", "Mixtape"]],
      charm: ["Charm", ["Lucky SIM", "Rubber Duck", "Bottle Cap", "Loose Screw", "Tiny Rince", "Dead Pixel"]],
    },
    OFX = [
      "of the Drop",
      "of Four Floors",
      "of the Night Bus",
      "of Low Battery",
      "of Mild Regret",
      "of the Afterparty",
      "of Rince",
      "of Infinite Scroll",
      "of the Second Verse",
    ],
    QUESTS = [
      {
        name: "Rat.exe",
        kill: "glitchrat",
        n: 5,
        say: "Rats in the Sump, half of 'em aren't even rendered. South avenue. Do me five and I'll sort you a blade.",
        done: "Lovely. That's five less of nothing.",
        gear: "blade",
      },
      {
        name: "Clean Sweep",
        kill: "sweeper",
        n: 6,
        say: "The street sweepers have started sweeping people. Six of them want switching off and on again. Mostly off.",
        done: "You can almost see the pavement! Oh. That's what colour it is.",
        gear: "coat",
      },
      {
        name: "Drop the Bass",
        boss: "sump",
        say: "Right. DJ Gorebass. End of the south avenue, can't miss him, your teeth'll tell you. When the floor goes red, MOVE. When a ring comes at you, JUMP.",
        done: "He was good once, you know. Did weddings.",
        gear: "deck",
      },
      {
        name: "Casual Friday",
        kill: "suit",
        n: 8,
        say: "East now: Corporate Row. Eight Empty Suits. Don't shake hands, there aren't any.",
        done: "And not one of them noticed. That's management.",
        gear: "charm",
      },
      {
        name: "Asset Management",
        kill: "sweeper2",
        n: 6,
        say: "The Row's got its own sweepers. Armoured. They call it Asset Protection. You're not an asset. Six of 'em.",
        done: "They'll have a meeting about this. They'll have a meeting about the meeting.",
        gear: "blade",
      },
      {
        name: "Open Mic",
        boss: "club",
        say: "There's a basement, south-east corner. MC Snaggletusk. He talks over the good bit, choom. EVERY good bit. Take the mic off him.",
        done: "Do you hear that? The good bit. With nothing on it. *wipes visor*",
        gear: "charm",
      },
      {
        name: "Noise Complaint",
        boss: "row",
        say: "Lady Tusk runs the Row, and every tune gets signed off by a committee. She throws more than Gorebass does. File a complaint. In person.",
        done: "Complaint upheld!",
        gear: "coat",
      },
      {
        name: "Eyes in the Sky",
        kill: "drone",
        n: 7,
        say: "Overwatch Drones, over the Row. They've been filming me. Badly. Seven of 'em, bring 'em down.",
        done: "I've seen the footage. Nobody else needs to.",
        gear: "deck",
      },
      {
        name: "Bad Dogs",
        kill: "repohound",
        n: 8,
        say: "West, the Scrapfields. Repo Hounds. They took my sofa. Eight of 'em, they're quick.",
        done: "Any sign of the sofa? No? Worth asking.",
        gear: "blade",
      },
      {
        name: "Corrupted Files",
        kill: "glitchrat2",
        n: 8,
        say: "Those rats you did? Somebody restored them from a backup. A bad one. Eight, out by the scrap.",
        done: "I'd say that's the last of them, but I've seen the backup schedule.",
        gear: "coat",
      },
      {
        name: "Here Be Drivers",
        boss: "scrap",
        say: "There's a techno dragon nesting past the hounds. Voltwyrm. Its breath goes in a LINE, so don't be on the line.",
        done: "You turned a dragon off. You actual legend. I mean it's an item quality, but still.",
        gear: "charm",
      },
      {
        name: "Exact Change",
        boss: "mall",
        say: "South-west corner, there's a mall. Was a mall. Now there's one vending machine in it and it's HUGE and it owes me a drink.",
        done: "And did it give you the drink? ...No. No, it never does.",
        gear: "coat",
      },
      {
        name: "Restructuring",
        kill: "suit2",
        n: 9,
        say: "The Core, north. Senior Suits. Same as the others with a bigger number on. Nine.",
        done: "You've been promoted. No, there's no money in it.",
        gear: "charm",
      },
      {
        name: "Kill -9",
        kill: "repohound2",
        n: 9,
        say: "They've let the big dogs out. They're called Kill Minus Nine. There's a joke in that for about four people. Do nine.",
        done: "I'm one of the four people.",
        gear: "blade",
      },
      {
        name: "Terms of Service",
        boss: "feed",
        say: "North-east. The Algorithm. It knows what you're going to do. So do something stupid. I believe in you.",
        done: "It never saw that coming. *I* never saw that coming.",
        gear: "charm",
      },
      {
        name: "The Low",
        boss: "core",
        say: "North. The Core. Subwoofgar. He doesn't play music, he plays FLOORS. Bring somebody. Shout in chat, there's always some lunatic.",
        done: "Hear that? No. Nor do I. Beautiful.",
        gear: "deck",
      },
      {
        name: "Kernel Panic",
        boss: "null",
        say: "One left, and it's not in the design document. North-west corner. If it wins, everybody restarts. Get a party together. And choom? Good set.",
        done: "That's it. That's the game! ...There's always dailies.",
        gear: "blade",
      },
    ],
    // who else is about in here: friends, each in the part they play. They fight and wander, and don't pretend to type
    TAGS = {
      rince: "Rince",
      slowbrow: "Slowbrow",
      bobobson: "Bobobson",
      vroku: "Vroku",
      wingnut: "Wingnut",
      cog: "Cog",
      storm: "Storm",
    },
    // Echo, who has been in their system for a while (storm.js). What she does there she says, and it is done
    ECHO = {
      far: [
        "…is anybody receiving this. I am looking for my sister. She is on an island. It has a cloud.",
        "…signal lost. Signal found. If you know Thunderhead, tell Storm I got in.",
        "…they log everything here. They do not read it. I do.",
      ],
      in: [
        "Connected. I am in the fourth wall of the third subsystem. It is roomy.",
        "You are back. I kept your session warm. Figuratively. Also literally: their cooling is dreadful.",
      ],
      heal: [
        "Your health was low. I changed the number. That is all health is, here.",
        "I have edited you slightly. You are welcome.",
      ],
      boss: [
        "I have read this one's code. It was written on a Friday. I removed something it was leaning on.",
        "Boss detected. I have told it that it is lagging. It believes me.",
      ],
      loot: [
        "The drop rate was four in a thousand. I found that rude, so I rounded.",
        "I moved a decimal point. Enjoy your hat.",
      ],
      fell: [
        "I have reopened you.",
        "You were closed unexpectedly. Would you like to send a report? I have sent a report.",
      ],
      idle: [
        "Their password is 'password'. I was hoping for a challenge.",
        "There are forty-one exploits in this city. One of them is a door. One of them is a duck.",
        "I have replaced the advertisements with pictures of Adele. Nobody has complained.",
        "The rain is a loop of eleven seconds. Now you will notice it.",
        "Storm would like it here. It is loud, and everything glows, and nobody sleeps.",
        "The Algorithm thinks it is in charge. I have left it a note.",
      ],
    };
  let H = null,
    A = null,
    T = 0,
    beat = 0,
    hp = 100,
    foe = null, // whom I am hitting
    swing = 0,
    lunge = 0,
    cd1 = 0,
    cd2 = 0,
    haste = 0,
    calm = 9, // how long since anybody hit anybody
    dead = 0,
    red = 0,
    mobs = [],
    players = [],
    party = [],
    marks = [], // what is about to happen to a place: {x, z, r | line, t, of, dmg}
    waves = [], // rings that go out: {x, z, r, dmg, hit}
    bits = [],
    echoT = 6,
    fixT = 0, // (not again before then)
    uiT = 0,
    zone = "",
    egg = null,
    plates = [],
    lines = [];
  const one = L => L[Math.floor(Math.random() * L.length)],
    rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    $ = id => document.getElementById(id),
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k);
      return e;
    },
    today = () => new Date().toDateString();
  const mine = () => {
    const S = H.S.city || (H.S.city = {});
    if (!S.lv) Object.assign(S, { lv: 1, xp: 0, gear: {}, q: 0, qn: 0, on: 0, kills: 0, best: {}, crates: 0, v: 2 });
    // (there were twelve things to do at first. Whoever was in the middle of them goes on where that was, and the new ones on the way there are passed over)
    if (!S.v) {
      const L = [
        "Rat.exe",
        "Clean Sweep",
        "Drop the Bass",
        "Casual Friday",
        "Asset Management",
        "Noise Complaint",
        "Bad Dogs",
        "Corrupted Files",
        "Here Be Drivers",
        "Restructuring",
        "Kill -9",
        "The Low",
        "Kernel Panic",
      ];
      S.q =
        S.q >= L.length
          ? QUESTS.length
          : Math.max(
              0,
              QUESTS.findIndex(q => q.name === L[S.q]),
            );
      S.v = 2;
    }
    return S;
  };
  // ---- the numbers
  const need = l => Math.round(34 + l * 20 + l * l * 2.4),
    score = g => (g ? Math.round(g.lv * (1 + g.r * 0.3) + g.r * 2) : 0),
    of = k => score(mine().gear[k]),
    most = () => Math.round(62 + mine().lv * 15 + of("coat") * 5),
    might = () => 6 + mine().lv * 2.1 + of("blade") * 1.5,
    crit = () => Math.min(0.5, 0.06 + of("charm") * 0.008),
    mobHp = (l, k = 1) => Math.round((20 + 15 * l + l * l * 0.55) * k),
    mobHit = (l, k = 1) => (3.4 + l * 1.75) * k,
    colour = l => {
      const d = l - mine().lv;
      return d > 4 ? "#ff5a5a" : d > 2 ? "#ffa040" : d > -3 ? "#ffe45a" : d > -8 ? "#7ae87a" : "#a8a8b8";
    };

  // ---- what is said: what the city has to say, whoever plays with one, and Echo. Each line stays for a while and goes
  const KEEPS = 9,
    feed = (e, long) => {
      const box = $("mmochat");
      box.append(e);
      while (box.children.length > 5) box.firstChild.remove();
      setTimeout(() => e.classList.add("gone"), (long || KEEPS) * 1000);
      setTimeout(() => e.remove(), (long || KEEPS) * 1000 + 700);
    };
  const says = (who, t, c = "talk") => {
    lines.push({ who, t, c, at: T });
    if (lines.length > 40) lines.shift();
    const e = el("p", c);
    if (who && c !== "sys") e.append(el("b", "", who));
    e.append(t);
    feed(e);
  };
  const loots = g => {
    const e = el("p", "loot", el("b", "", g.n));
    e.firstChild.style.color = RAR[g.r][1];
    e.style.setProperty("--rare", RAR[g.r][1]);
    feed(e);
  };
  // (the whole of the glass jumps when she speaks: it isn't hers)
  const echo = (k, t = one(ECHO[k])) => {
    if (AWAY.id !== "city") return;
    // (one thing of hers at a time)
    for (const p of [...$("mmochat").querySelectorAll(".echo")]) p.remove();
    const e = el("p", "echo", el("b", "", k === "far" ? "???" : "Echo"), el("span", "", t));
    feed(e, 12);
    lines.push({ who: "Echo", t, c: "echo", at: T });
    LOG.write("talk", t, { who: k === "far" ? "???" : "Echo" });
    const g = $("mmo");
    g.classList.remove("glitch");
    void g.offsetWidth;
    g.classList.add("glitch");
    SOUND.tone(880, "chimes", 0.35);
    setTimeout(() => SOUND.tone(1318, "chimes", 0.3), 90);
  };
  const helps = () => STORM.door || STORM.whole;

  // ---- loot. Better than what one wears: it is put on. Otherwise it is sold on the spot
  const roll = luck => {
    // (now and then Echo moves a decimal point)
    let r = Math.random() / luck;
    if (helps() && r > 0.08 && Math.random() < 0.035) {
      r = 0.05;
      setTimeout(() => echo("loot"), 700);
    }
    return r < 0.02 ? 4 : r < 0.08 ? 3 : r < 0.25 ? 2 : r < 0.58 ? 1 : 0;
  };
  const find = (lv, luck = 1, slot = one(Object.keys(SLOTS)), least = 0) => {
    const r = Math.max(least, roll(luck)),
      g = { s: slot, r, lv: Math.max(1, Math.min(TOP, lv)), n: one(SLOTS[slot][1]) + (r ? " " + one(OFX) : "") },
      S = mine(),
      up = score(g) > score(S.gear[slot]);
    loots(g);
    if (r >= 3) {
      SOUND.prize();
      H.log("Found a" + (r === 3 ? "n epic " : " legendary ") + g.n + " in Rince City.");
      if (r === 4) H.wish(g.n);
    }
    if (up) {
      S.gear[slot] = g;
      H.toast(SLOTS[slot][0] + ": " + RAR[r][0].toLowerCase() + ", level " + g.lv + ". You put it on.", g.n);
    } else {
      const n = 1 + r * 2;
      H.earn(n, A.st.me);
      says("", "Sold " + g.n + " for " + n + " shell" + (n > 1 ? "s" : "") + ".", "sys", "");
    }
    return g;
  };
  const learns = n => {
    const S = mine();
    if (S.lv >= TOP) return;
    S.xp += Math.round(n);
    while (S.lv < TOP && S.xp >= need(S.lv)) {
      S.xp -= need(S.lv);
      S.lv++;
      hp = most();
      for (const p of party) p.lv = Math.max(p.lv, S.lv - 1);
      ding = 1.6;
      SOUND.voice(5);
      const m = A.st.me;
      H.float("LEVEL " + S.lv, m.x, m.y + 18, m.z);
      says("System", "You are level " + S.lv + "!", "sys", "");
      if (S.lv % 10 === 0) {
        H.log("Level " + S.lv + " in Rince City.");
        H.wish("Level " + S.lv);
      }
      if (S.lv === TOP)
        says("System", "That's as high as it goes. Everybody is very impressed. Nobody has said so.", "sys", "");
    }
  };
  let ding = 0;

  // ---- who is about
  let serial = 0;
  const put = (o, zone) => {
    const D = MOBS[o[0]],
      lv = Math.round(rnd(o[1], o[2]));
    for (let n = 0; n < 60; n++) {
      const mid = { sump: 0, row: Math.PI / 2, core: Math.PI, scrap: -Math.PI / 2 }[zone],
        // (the low ones nearer the plaza)
        far = 88 + ((lv - o[1]) / Math.max(1, o[2] - o[1])) * 70 + rnd(0, 60),
        a = mid + rnd(-0.62, 0.62),
        x = Math.sin(a) * far,
        z = Math.cos(a) * far;
      if (
        !CITY.dry(x, z) ||
        !CITY.open(x + 3, z) ||
        !CITY.open(x - 3, z) ||
        !CITY.open(x, z + 3) ||
        !CITY.open(x, z - 3) ||
        CITY.zoneAt(x, z) !== zone
      )
        continue;
      const b = A.being(o[0], x, z, D.size);
      b.y = 0;
      b.yaw = b.want = Math.random() * TAU;
      b.r = Math.min(b.r, 2.2);
      return {
        b,
        D,
        lv,
        zone,
        o,
        n: ++serial,
        k: zone + LIVES[zone].indexOf(o),
        name: D.name,
        home: [x, z],
        hp: mobHp(lv, D.hp),
        most: mobHp(lv, D.hp),
        t: rnd(0, 3),
        wait: rnd(1, 5),
        on: null,
        down: 0,
        flash: 0,
        lunge: 0,
      };
    }
    return null;
  };
  const boss = k => {
    const D = BOSSES[k],
      [x, z] = CITY.RINGS[k],
      b = A.being(D.k, x, z, D.size);
    b.y = 0;
    b.yaw = b.want = Math.atan2(-x, -z);
    b.r = 6;
    const n = mobHp(D.lv, D.raid ? 30 : 19);
    return {
      b,
      D: Object.assign({ hit: 1.5, pace: 1 }, D),
      boss: k,
      n: ++serial,
      k: "!" + k,
      lv: D.lv,
      zone: k,
      name: D.name,
      home: [x, z],
      hp: n,
      most: n,
      t: 0,
      wait: 2,
      on: null,
      down: 0,
      flash: 0,
      lunge: 0,
      next: 0,
      said: 0,
      step: 0,
    };
  };
  const fill = () => {
    mobs = [];
    for (const z in LIVES) for (const o of LIVES[z]) for (let i = 0; i < o[3]; i++) mobs.push(put(o, z));
    for (const k in BOSSES) mobs.push(boss(k));
    mobs = mobs.filter(Boolean);
  };
  const crowd = () => {
    players = Object.keys(TAGS)
      .filter(n => n !== H.S.me && A.kindOf(n) && !RAID.mates().some(p => p.b.name === n))
      .map((n, i) => {
        const a = i * 0.9,
          b = A.being(n, Math.cos(a) * 34, Math.sin(a) * 34);
        b.y = 0;
        b.live = {};
        return {
          b,
          name: n,
          tag: TAGS[n],
          lv: Math.max(2, Math.min(TOP, mine().lv + Math.round(rnd(-3, 4)))),
          wait: rnd(0, 4),
          goal: null,
          t: 0,
          afk: n === "slowbrow",
        };
      });
  };

  // ---- blows
  const sparks = (x, y, z, c, n = 8, v = 16) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        u = Math.random();
      bits.push({
        p: [x, y, z],
        v: [Math.cos(a) * v * u, v * (0.3 + Math.random() * 0.8), Math.sin(a) * v * u],
        c,
        t: 0,
        l: 0.35 + Math.random() * 0.35,
        r: 0.5 + Math.random() * 0.6,
      });
    }
  };
  const strike = (m, n, who, big) => {
    if (m.down) return;
    const hit = Math.max(1, Math.round(n * rnd(0.88, 1.14)));
    // (it falls where it is run, and nowhere else)
    if (RAID.lead) m.hp -= hit;
    else {
      m.hp = Math.max(1, m.hp - hit);
      RAID.hit(m, hit, who === "me");
    }
    if (!m.boss || m.flash < 0.2) m.flash = 1;
    calm = 0;
    if (!m.on) m.on = who;
    m.hate = who === "me" ? (m.hate || 0) + hit : m.hate || 0;
    if (who === "me")
      H.float(
        String(hit) + (big ? "!" : ""),
        m.b.x + rnd(-2, 2),
        m.b.y + m.b.size * 0.9 + 1,
        m.b.z,
        big ? "crit" : "dmg",
      );
    sparks(m.b.x, m.b.y + m.b.size * 0.5, m.b.z, who === "me" ? [1, 0.9, 0.4] : [0.5, 0.9, 1], big ? 14 : 5);
    if (who === "me") SOUND.hit(big ? 1.4 : 0.8);
    if (m.hp <= 0) dies(m, who);
  };
  const dies = (m, who) => {
    const own = !!m.hate || who === "me";
    RAID.dead(m, [...new Set([...(m.by || []), ...(own ? [TOGETHER.id] : [])])]);
    falls(m);
    if (own) spoils(m); // (or else it was somebody else's)
  };
  const falls = m => {
    m.hp = 0;
    m.down = 0.001;
    m.back = m.boss ? 75 : rnd(16, 30);
    marks = marks.filter(q => q.by !== m);
    waves = waves.filter(q => q.by !== m);
    sparks(m.b.x, m.b.size * 0.5, m.b.z, [1, 0.3, 0.8], m.boss ? 60 : 16, m.boss ? 40 : 22);
    if (foe === m) foe = null;
  };
  // what there is for whoever had a hand in it
  const spoils = m => {
    const S = mine();
    S.kills++;
    const k = m.b.name,
      gap = Math.max(0.15, 1 - Math.max(0, S.lv - m.lv - 3) * 0.16);
    learns((13 + m.lv * 5) * (m.boss ? 9 : 1) * gap);
    if (m.boss) {
      const D = BOSSES[m.boss],
        first = !S.best[m.boss];
      S.best[m.boss] = (S.best[m.boss] || 0) + 1;
      SOUND.prize();
      shout(m, D.cry[2]);
      says(
        "System",
        D.name +
          " has been switched off by " +
          H.cap(H.nameOf(H.S.me)) +
          (party.length || RAID.mates().length ? " and company" : "") +
          "!",
        "sys",
        "World",
      );
      for (let i = 0; i < (D.raid ? 3 : 1); i++) find(m.lv, first ? 6 : 2.4, undefined, D.raid ? 3 : 2);
      H.earn(12 + m.lv * 2, m.b);
      if (first) {
        H.log("Beat " + D.name + ", " + D.title + ", in Rince City.");
        H.wish(D.name + ", beaten");
      }
      // (what a dragon leaves behind, sometimes)
      if (D.dragon && (first || Math.random() < 0.3)) {
        egg = { x: m.home[0], z: m.home[1] };
        H.toast("Something is left lying where it stood. It is warm, and it hums.", "An egg");
      }
    } else if (Math.random() < 0.3) find(m.lv);
    else if (Math.random() < 0.5) H.earn(1 + Math.floor(m.lv / 8), m.b);
    const q = task();
    if (q && S.on && (q.kill === k || (q.boss && q.boss === m.boss))) {
      S.qn = Math.min(q.n || 1, S.qn + 1);
      if (S.qn >= (q.n || 1)) {
        SOUND.chimes();
        says("System", q.name + ": done. Go and tell Rince_Prime.", "sys", "Quest");
      }
    }
    H.keep();
  };
  const hurt = (n, by) => {
    if (dead || CITY.showing || BUGS.on) return;
    const d = Math.max(1, Math.round(n * rnd(0.85, 1.15) * (100 / (100 + of("coat") * 2.2))));
    hp -= d;
    red = 1;
    calm = 0;
    const m = A.st.me;
    H.float("-" + d, m.x, m.y + 14, m.z, "ouch");
    SOUND.hit(0.6);
    if (by && !foe && !by.down) foe = by;
    if (hp <= 0) {
      hp = 0;
      dead = 2.6;
      if (helps()) setTimeout(() => echo("fell"), 1500);
      foe = null;
      SOUND.toll();
      says(
        "System",
        "You have died. " +
          one([
            "It happens to everybody. Mostly to you.",
            "Have you tried not standing in that?",
            "Your score has been sent to your mum.",
            "Skill issue logged.",
          ]),
        "sys",
        "",
      );
    }
  };
  // (i: which of the things he says, for the others who are there)
  const shout = (m, t, i) => {
    if (i !== undefined) RAID.cry(m, i);
    H.say(m.b, t, 3.4);
    says(m.name, t, "yell", "Yell");
  };

  // ---- the two things to press
  const drop = () => {
    if (cd1 > 0 || dead) return;
    cd1 = 7;
    const m = A.st.me,
      n = might() * (1.9 + of("deck") * 0.03);
    SOUND.drop();
    waves.push({ x: m.x, z: m.z, r: 1, far: 20, mine: 1, c: [0.3, 1, 1] });
    for (const q of mobs) if (!q.down && dist(q.b, m) < 19 + q.b.r) strike(q, n, "me", true);
  };
  const clock = () => {
    if (cd2 > 0 || dead) return;
    cd2 = 15;
    haste = 6;
    hp = Math.min(most(), hp + most() * (0.36 + of("deck") * 0.004));
    SOUND.voice(3);
    sparks(A.st.me.x, 6, A.st.me.z, [0.4, 1, 0.6], 24, 18);
  };
  const cool = (t, c) => t + (c > 0 ? " " + Math.ceil(c) : "");
  const nearest = () => {
    const m = A.st.me;
    return mobs
      .filter(q => !q.down && dist(q.b, m) < (q.boss ? 46 : 30))
      .sort((a, b) => dist(a.b, m) - a.b.r - dist(b.b, m) + b.b.r);
  };
  const offer = () => {
    if (dead) return { act: null };
    const L = nearest(),
      m = A.st.me;
    if (egg && Math.hypot(egg.x - m.x, egg.z - m.z) < 9 && !L.some(q => q.on === "me"))
      return { act: ["Crack the egg", hatch] };
    if (foe || (L.length && (L[0].on === "me" || !AWAY.who()))) {
      const o = { fish: [cool("Bass drop", cd1), drop], deck: [cool("Overclock", cd2), clock] };
      if (!foe) o.act = ["Attack " + L[0].name, () => ((foe = L[0]), (swing = 0))];
      else {
        const next = L.find(q => q !== foe);
        o.act = next ? ["Next target", () => (foe = next)] : ["Leave it be", () => (foe = null)];
      }
      return o;
    }
    // somebody to go with
    const p = players.filter(p => dist(p.b, m) < 11).sort((a, b) => dist(a.b, m) - dist(b.b, m))[0];
    if (p && !AWAY.who()) {
      const inn = party.includes(p);
      return {
        act: [inn ? "Say thanks to " + p.tag : "Invite " + p.tag, () => (inn ? parts(p) : joins(p))],
      };
    }
    return null;
  };
  const joins = p => {
    if (party.length >= 3)
      return says("System", "Your party is full. There's always a waiting list for being popular.", "sys", "");
    party.push(p);
    p.lv = Math.max(1, Math.min(TOP, mine().lv + Math.round(rnd(-1, 2))));
    p.afk = false;
    A.strike(p.b, "cheer");
    p.b.stop = false;
    p.cheer = 1.2;
    SOUND.chime();
    says("", p.tag + " joined you.", "sys");
  };
  const parts = p => {
    party.splice(party.indexOf(p), 1);
    says("", p.tag + " went their own way.", "sys");
  };
  const hatch = () => {
    egg = null;
    BUGS.face1(
      {
        k: "bahabyte",
        lv: Math.min(40, 30 + Math.floor(mine().lv / 4)),
        tough: 1.25,
        say: "The shell comes off in one piece, like the back of a remote control. BAHABYTE!",
      },
      r => {
        H.toast(
          r === "caught"
            ? "It fits in a jar. It doesn't fit in any description."
            : "It's off over the roofs. There will be others, where there are dragons.",
          "Bahabyte",
        );
      },
    );
  };

  // ---- what one has been asked to do
  const task = () => {
    const S = mine();
    if (S.q < QUESTS.length) return QUESTS[S.q];
    // (after the last of them there is one a day)
    if (S.day === today()) return null;
    const L = Object.keys(MOBS),
      k = L[Math.abs([...today()].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) | 0) % L.length];
    return {
      name: "Daily: " + MOBS[k].name + "s",
      kill: k,
      n: 12,
      daily: 1,
      say: "Dailies, choom! Twelve " + MOBS[k].name + "s. It's not about the twelve. It's about the every day.",
      done: "And again tomorrow! That's how they get you. That's how WE get you.",
      gear: one(Object.keys(SLOTS)),
    };
  };
  const quest = b => {
    const S = mine(),
      q = task();
    if (!(S.met || {}).cyrince || !q) return null;
    if (!S.on)
      return [
        "Accept: " + q.name,
        () => {
          S.on = 1;
          S.qn = 0;
          SOUND.chimes();
          AWAY.tell(b, q.say);
          H.keep();
        },
      ];
    if (S.qn >= (q.n || 1))
      return [
        "Hand in: " + q.name,
        () => {
          S.on = S.qn = 0;
          if (q.daily) S.day = today();
          else S.q++;
          AWAY.tell(b, q.done);
          A.strike(b, "cheer");
          SOUND.prize();
          learns(need(S.lv) * (q.boss ? 0.85 : 0.6));
          find(S.lv + 1, q.boss ? 4 : 2, q.gear, q.boss ? 2 : 1);
          H.earn(q.boss ? 30 : 15, b);
          if (!q.daily) H.log("Did “" + q.name + "” for Rince_Prime.");
          if (S.q === QUESTS.length && !q.daily) {
            H.log("Finished Rince City, as far as one can.");
            H.wish("Rince City, finished");
          }
          H.keep();
        },
      ];
    return null;
  };
  const crate = b => [
    "Buy a crate, 20 shells",
    () => {
      if (H.shells() < 20)
        return AWAY.tell(
          b,
          "Twenty shells. You have " + H.shells() + ". I also accept organs. Is joke. Is mostly joke.",
        );
      H.pay(20);
      mine().crates++;
      SOUND.clink();
      const g = find(mine().lv + 1, 1.6);
      AWAY.tell(
        b,
        g.r >= 3
          ? "What! No! Give it ba— I mean: congratulations."
          : g.r
            ? "Ooh! Not terrible!"
            : "Beautiful! Rare! It's not rare.",
      );
      H.keep();
    },
  ];
  // a board without wheels: quicker, as long as nobody is hitting anybody
  let board = null;
  const sells = () =>
    mine().board
      ? null
      : [
          "Buy the hoverboard, 120 shells",
          () => {
            const b = AWAY.folk.find(b => b.name === "fixer");
            if (H.shells() < 120)
              return AWAY.tell(
                b,
                "One hundred twenty. For flying! You have " +
                  H.shells() +
                  ". For " +
                  H.shells() +
                  " I sell you a picture of it.",
              );
            H.pay(120);
            mine().board = 1;
            SOUND.prize();
            AWAY.tell(b, "Is yours! Lean left to go left. Lean right... also left. You will learn.");
            H.toast("You're on it whenever nobody's fighting.", "Hoverboard");
            H.log("Bought a hoverboard from Patch.");
            H.keep();
          },
        ];
  const rides = () => !!H && !!mine().board && calm > 2.5 && !dead && !foe && A.st.me.amp > 0.25;
  const word = () => {
    const S = mine(),
      q = task();
    if (!q) return "No more dailies till tomorrow. Go outside. The other outside.";
    return S.on && Math.random() < 0.6 ? q.say : null;
  };

  // ---- how the mobs go about it
  const walk = (b, x, z, run, dt) => {
    const dx = x - b.x,
      dz = z - b.z;
    A.go(b, dx, dz, run, dt);
    b.y = 0;
  };
  const targetOf = m => {
    if (m.on === "me") return dead ? null : A.st.me;
    if (RAID.mates().includes(m.on)) return RAID.up(m.on) ? m.on.b : null;
    return m.on && party.includes(m.on) ? m.on.b : null;
  };
  // those one of them could go for: me, and the friends who are in here
  const prey = () => [
      { who: "me", b: A.st.me, lv: mine().lv, up: !dead },
      ...RAID.mates().map(p => ({ who: p, b: p.b, lv: RAID.of(p).lv, up: RAID.up(p) })),
    ],
    blow = (m, d) => {
      if (m.on === "me") hurt(d, m);
      else if (RAID.mates().includes(m.on)) RAID.hurt(m.on, m, d);
    };
  // on a page that doesn't run them: to where it was last heard to be
  const shadow = (m, dt) => {
    m.flash = Math.max(0, m.flash - dt * 6);
    m.lunge = Math.max(0, m.lunge - dt * 3.4);
    if (m.down) {
      m.down += dt;
      return;
    }
    if (!m.at) return;
    const b = m.b,
      [x, z, yaw] = m.at,
      k = 1 - Math.exp(-dt * 9),
      far = Math.hypot(x - b.x, z - b.z);
    if (far > 40) [b.x, b.z] = [x, z];
    else {
      b.x += (x - b.x) * k;
      b.z += (z - b.z) * k;
      A.tread(b, far * k, dt);
    }
    b.amp += ((far > 0.4 ? 1 : 0) - b.amp) * Math.min(1, dt * 8);
    b.yaw += A.turn(yaw - b.yaw) * k;
    b.want = b.yaw;
  };
  const mob = (m, dt) => {
    const b = m.b,
      P = prey().sort((p, q) => dist(p.b, b) - dist(q.b, b)),
      d = dist(b, P[0].b);
    m.flash = Math.max(0, m.flash - dt * 6);
    m.lunge = Math.max(0, m.lunge - dt * 3.4);
    if (m.down) {
      m.down += dt;
      if (m.down > m.back) {
        const n = m.boss ? boss(m.boss) : put(m.o, m.zone);
        if (n) mobs[mobs.indexOf(m)] = n;
        else m.down = 1;
      }
      return;
    }
    if (d > 190 && !m.on) return;
    b.ph += 0;
    let q = targetOf(m);
    // (whoever it was after is down, or gone)
    if (m.on && !q) m.on = null;
    const w =
      !m.on &&
      P.find(
        p =>
          p.up &&
          dist(p.b, b) < (m.boss ? 40 : Math.max(8, 17 + (m.lv - p.lv) * 1.1)) &&
          Math.hypot(p.b.x, p.b.z) > CITY.PLAZA,
      );
    if (w) {
      m.on = w.who;
      if (m.boss && !m.woke) {
        m.woke = 1;
        m.next = Math.ceil(beat / 4) * 4 + 8;
        shout(m, m.D.cry[0], 0);
        SOUND.toll();
      }
      q = w.b;
    }
    const strayed = Math.hypot(b.x - m.home[0], b.z - m.home[1]),
      from = b => dist(b, { x: m.home[0], z: m.home[1] });
    // (a big one whom somebody runs from, or who has felled them, goes for the next who is there, and it is the same fight)
    if (m.boss && m.woke && strayed <= 40 && (!q || from(q) > 54 || Math.hypot(q.x, q.z) < CITY.PLAZA - 4)) {
      const n = P.find(p => p.up && from(p.b) <= 54 && Math.hypot(p.b.x, p.b.z) > CITY.PLAZA);
      if (n) {
        m.on = n.who;
        q = n.b;
      }
    }
    if (q && (strayed > (m.boss ? 40 : 78) || (m.boss && from(q) > 54) || Math.hypot(q.x, q.z) < CITY.PLAZA - 4)) {
      // (nobody goes after one for ever)
      m.on = null;
      m.goes = 1;
      m.hate = m.woke = 0;
      m.by = null;
      q = null;
      if (m.boss) marks = marks.filter(k => k.by !== m);
      if (foe === m) foe = null;
    }
    if (!q) {
      m.on = null;
      m.woke = 0;
      // (whole again: what was done to it before counts for nobody)
      if (m.hp >= m.most) {
        m.by = null;
        m.hate = 0;
      }
      if (m.goes) {
        walk(b, m.home[0], m.home[1], true, dt);
        m.hp = Math.min(m.most, m.hp + m.most * dt * 0.4);
        if (strayed < 4) m.goes = 0;
        return;
      }
      if (m.boss) {
        b.want = Math.atan2(-m.home[0], -m.home[1]);
        A.go(b, 0, 0, false, dt);
        b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 3);
        m.hp = Math.min(m.most, m.hp + m.most * dt * 0.2);
        return;
      }
      if ((m.wait -= dt) < 0) {
        m.wait = rnd(2, 6);
        const a = Math.random() * TAU,
          x = m.home[0] + Math.cos(a) * 11,
          z = m.home[1] + Math.sin(a) * 11;
        m.to = CITY.open(x, z) ? [x, z] : null;
      }
      if (m.to && Math.hypot(m.to[0] - b.x, m.to[1] - b.z) > 1.5) walk(b, ...m.to, false, dt);
      else A.go(b, 0, 0, false, dt);
      return;
    }
    if (m.boss) return bossy(m, q, dt);
    const l = dist(b, q),
      reach = 5 + b.r + (q.r || 2);
    if (l > reach) for (let i = 0; i < (m.D.pace > 1.2 ? 2 : 1); i++) walk(b, q.x, q.z, true, dt);
    else {
      A.go(b, 0, 0, false, dt);
      b.want = Math.atan2(q.x - b.x, q.z - b.z);
      b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 9);
      if ((m.t -= dt) < 0) {
        m.t = 1.7;
        m.lunge = 1;
        blow(m, mobHit(m.lv, m.D.hit));
      }
    }
  };
  // ---- the big ones. All of it on the beat, and all of it written on the floor beforehand
  const circle = (m, x, z, r, beats, k = 1) => {
    RAID.floor(m, "circle", [x, z, r, beats, k]);
    marks.push({ by: m, x, z, r, t: 0, of: (beats * 60) / BPM, dmg: mobHit(m.lv, 3.1 * k), c: [1, 0.22, 0.3] });
  };
  const lane = (m, a, wide, long, beats, k = 1, x = m.b.x, z = m.b.z) => {
    RAID.floor(m, "lane", [a, wide, long, beats, k, x, z]);
    marks.push({
      by: m,
      x,
      z,
      line: [a, wide, long],
      t: 0,
      of: (beats * 60) / BPM,
      dmg: mobHit(m.lv, 3.4 * k),
      c: m.b.name === "kernel" ? [1, 0.6, 0.15] : m.b.name === "algorithm" ? [0.35, 0.6, 1] : [0.25, 0.9, 1],
    });
  };
  const bossy = (m, q, dt) => {
    const b = m.b,
      D = m.D,
      low = m.hp / m.most;
    b.want = Math.atan2(q.x - b.x, q.z - b.z);
    const l = dist(b, q);
    if (l > (D.dragon ? 27 : 19) && !m.holds) walk(b, q.x, q.z, false, dt);
    else A.go(b, 0, 0, false, dt);
    if (!m.holds) b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 3);
    if (low < 0.5 && !m.said) {
      m.said = 1;
      shout(m, D.cry[1], 1);
      if (!D.dragon) for (let i = 0; i < 2; i++) calls(m, i);
    }
    // a blow with what he has in his hands
    if ((m.t -= dt) < 0 && l < (D.dragon ? 31 : 23)) {
      m.t = 2.1;
      m.lunge = 1;
      blow(m, mobHit(m.lv, 0.55));
    }
    if (m.holds && beat > m.holds) m.holds = 0;
    if (beat < m.next) return;
    const n = m.step++,
      hard = low < 0.5 ? 1 : 0,
      // (with friends there it is whoever he is after)
      me = RAID.mates().length ? q : A.st.me;
    m.next += hard ? 6 : 8;
    if (D.dragon) {
      // a line of breath; three of them fanned out; and when it stamps, a ring
      const a = Math.atan2(me.x - b.x, me.z - b.z);
      if (n % 3 === 2) wave(m, 4);
      else {
        m.holds = beat + 4;
        b.yaw = b.want = a;
        for (const k of n % 3 || hard ? [-0.55, 0, 0.55] : [0]) lane(m, a + k, 5.5, 74, 4);
        if (D.raid) for (let i = 0; i < 3 + hard * 2; i++) circle(m, me.x + rnd(-22, 22), me.z + rnd(-22, 22), 7, 5);
      }
      return;
    }
    if (D.how === "cans") {
      // tins, one after another, in a row toward where one stands; and every third time the whole shelf
      const a = Math.atan2(me.x - b.x, me.z - b.z);
      if (n % 3 === 2) {
        for (let i = 0; i < 9 + hard * 4; i++) circle(m, b.x + rnd(-34, 34), b.z + rnd(-34, 34), 6.5, 3 + (i % 4));
        wave(m, 6);
      } else
        for (const k of hard ? [-0.5, 0, 0.5] : [n % 2 ? -0.25 : 0, 0.25])
          for (let i = 0; i < 5; i++)
            circle(m, b.x + Math.sin(a + k) * (12 + i * 9), b.z + Math.cos(a + k) * (12 + i * 9), 6, 3 + i * 0.5);
      return;
    }
    if (D.how === "feed") {
      // one line after another, round and round: go with it. Then all it has seen of one, at once
      if (n % 3 === 2) {
        for (let i = 0; i < 2 + hard; i++) wave(m, 2 + i * 2);
        circle(m, me.x, me.z, 9, 4);
      } else {
        const a = Math.atan2(me.x - b.x, me.z - b.z) + 0.9,
          w = n % 2 ? 1 : -1;
        for (let i = 0; i < 6 + hard * 3; i++) lane(m, a + w * i * 0.62, 6, 52, 3 + i * 0.75);
      }
      return;
    }
    const kind = n % 3;
    if (kind === 0) {
      // where one stands, and a few places beside
      circle(m, me.x, me.z, 8.5, 4);
      for (let i = 0; i < 1 + hard * 2 + (m.lv > 12 ? 1 : 0); i++)
        circle(m, me.x + rnd(-20, 20), me.z + rnd(-20, 20), 8, 4 + (i % 2));
    } else if (kind === 1) {
      wave(m, 2);
      if (hard || m.lv > 20) wave(m, 4);
      if (m.lv > 20 && hard) wave(m, 6);
    } else if (m.lv < 12) circle(m, b.x, b.z, 19, 5);
    else {
      // every other half of the floor
      const a = Math.random() * TAU;
      for (let i = 0; i < 3; i++) lane(m, a + (i * TAU) / 3, 9, 40, 4);
      if (m.lv > 20) for (let i = 0; i < 3; i++) lane(m, a + TAU / 6 + (i * TAU) / 3, 9, 40, 6);
    }
  };
  const wave = (m, wait, x = m.b.x, z = m.b.z) => {
    RAID.floor(m, "wave", [wait, x, z]);
    waves.push({
      by: m,
      x,
      z,
      r: -(wait * 60 * 30) / BPM,
      far: 58,
      dmg: mobHit(m.lv, 2.6),
      c: m.D.dragon ? [1, 0.7, 0.2] : [1, 0.3, 0.85],
    });
  };
  const CALLS = {
    sump: "sweeper",
    row: "sweeper2",
    core: "repohound2",
    club: "glitchrat",
    mall: "vendbot",
    feed: "drone",
  };
  const calls = (m, i) => {
    const L = CALLS[m.boss],
      D = MOBS[L],
      b = A.being(L, m.b.x + (i ? 14 : -14), m.b.z + 8, D.size),
      lv = Math.max(1, m.lv - 2);
    b.y = 0;
    b.r = Math.min(b.r, 2.2);
    sparks(b.x, 4, b.z, [1, 0.3, 0.9], 20);
    mobs.push({
      b,
      D,
      lv,
      zone: m.zone,
      n: ++serial,
      k: "+" + m.boss,
      o: null,
      name: D.name,
      home: [b.x, b.z],
      hp: mobHp(lv, D.hp * 0.7),
      most: mobHp(lv, D.hp * 0.7),
      t: 1,
      wait: 1,
      on: RAID.mates().includes(m.on) ? m.on : "me",
      down: 0,
      flash: 0,
      lunge: 0,
      add: 1,
    });
  };

  // ---- with friends in here (raid.js): what is told of the mobs, and what is made of that
  // k says which it is: the zone and its line in LIVES, "!" and a big one, "+" and one that a big one called
  const shape = (k, lv, x, z) => {
    const c = k[0],
      z0 = c === "!" || c === "+" ? k.slice(1) : k.slice(0, -1);
    if (c === "!") return Object.hasOwn(BOSSES, z0) ? boss(z0) : null;
    const o = c !== "+" && Object.hasOwn(LIVES, z0) && LIVES[z0][+k.slice(-1)],
      L = o ? o[0] : c === "+" && Object.hasOwn(CALLS, z0) && CALLS[z0];
    if (!L) return null;
    const D = MOBS[L],
      b = A.being(L, x, z, D.size);
    b.y = 0;
    b.r = Math.min(b.r, 2.2);
    return Object.assign(
      { b, D, lv, zone: z0, k, o: o || null, name: D.name, home: [x, z], hp: 1, most: 1, t: 1, wait: 1 },
      { on: null, down: 0, flash: 0, lunge: 0 },
      o ? {} : { add: 1 },
    );
  };
  const find1 = n => mobs.find(m => m.n === n),
    r2 = v => Math.round(v * 100) / 100;
  const SHARED = {
    me: () => ({ lv: mine().lv, hp: clamp(hp / most()), down: dead > 0 || !!CITY.showing }),
    list: (only, idOf) =>
      mobs
        .filter(m => !only || only(m))
        .map(m => [
          m.n,
          m.k,
          m.lv,
          r2(m.b.x),
          r2(m.b.z),
          r2(A.turn(m.b.yaw)),
          Math.max(m.down ? 0 : 1, Math.round(m.hp)),
          m.most,
          idOf(m.on),
          m.lunge > 0.5 ? 1 : 0,
          r2(m.home[0]),
          r2(m.home[1]),
          // who had a hand in it, a bit for each
          [...(m.by || []), ...(m.hate ? [TOGETHER.id] : [])].reduce((n, i) => n | (1 << i), 0),
        ]),
    mirror: (L, whole, whoIs) => {
      const seen = new Set(),
        has = new Map(mobs.map(m => [m.n, m]));
      for (const [n, k, lv, x, z, yaw, h, top, on, l, hx, hz, by] of L) {
        let m = has.get(n);
        if (!m || m.k !== k) {
          const q = mobs.length < 400 && shape(k, lv, x, z);
          if (!q) continue;
          q.n = n;
          q.hp = h;
          q.b.x = x;
          q.b.z = z;
          q.b.yaw = q.b.want = yaw;
          if (h <= 0) q.down = 1.3;
          if (m) mobs.splice(mobs.indexOf(m), 1);
          has.set(n, (m = q));
          mobs.push(m);
        }
        seen.add(n);
        // (once down it stays down: whatever stands up there next has another number)
        if (m.down) continue;
        if (h <= 0) {
          falls(m);
          continue;
        }
        if (h < m.hp - 0.5) m.flash = 1;
        Object.assign(m, { hp: h, most: top, lv, at: [x, z, yaw], home: [hx, hz], on: whoIs(on) });
        // (so that it is known if this page is the next to run it)
        m.by = new Set([0, 1, 2, 3].filter(i => i !== TOGETHER.id && by & (1 << i)));
        m.hate = by & (1 << TOGETHER.id) ? 1 : 0;
        if (l && m.lunge < 0.3) m.lunge = 1;
      }
      if (whole) mobs = mobs.filter(m => seen.has(m.n));
      if (foe && !mobs.includes(foe)) foe = null;
    },
    // from now on they are run here: from where they are, or anew if there are none
    take: () => {
      serial = Math.max(serial, ...mobs.map(m => m.n));
      if (!mobs.length) fill();
      for (const m of mobs) {
        m.at = null;
        if (!m.boss) {
          m.back = m.back || rnd(16, 30);
          continue;
        }
        m.back = m.back || 75;
        m.next = Math.ceil(beat / 4) * 4 + 4;
        m.said = m.hp < m.most * 0.5 ? 1 : 0;
        m.woke = m.on ? 1 : 0;
      }
    },
    struck: (p, n, d, own) => {
      const m = find1(n);
      if (!m || m.down) return;
      m.hp -= d;
      if (!m.boss || m.flash < 0.2) m.flash = 1;
      if (!m.on) m.on = p;
      if (own) (m.by || (m.by = new Set())).add(p.id);
      sparks(m.b.x, m.b.y + m.b.size * 0.5, m.b.z, [0.5, 0.9, 1], 5);
      if (m.hp <= 0) dies(m, p);
    },
    hurt: (n, d) => {
      const m = find1(n);
      if (m) hurt(d, m);
    },
    cry: (n, i) => {
      const m = find1(n);
      if (!m || !m.boss) return;
      shout(m, m.D.cry[i]);
      if (!i) SOUND.toll();
    },
    dead: (n, own) => {
      const m = find1(n);
      if (!m) return;
      if (!m.down) falls(m);
      if (!own || m.paid) return;
      m.paid = 1;
      spoils(m);
    },
    floor: (n, h, q) => {
      const m = find1(n);
      if (!m || !m.boss || BUGS.on || marks.length > 80 || waves.length > 20) return;
      ({ circle, lane, wave })[h](m, ...q);
    },
  };
  // one of the big ones is awake, and I am in it: he is after me, or after a friend beside me
  const wakes = m => !!m.boss && !m.down && (m.on === "me" || (RAID.mates().includes(m.on) && dist(m.b, A.st.me) < 66));

  // ---- the others
  const other = (p, dt) => {
    const b = p.b,
      me = A.st.me,
      inn = party.includes(p);
    A.settle(b, dt);
    A.leaping(b, dt);
    if (p.cheer && (p.cheer -= dt) <= 0) {
      p.cheer = 0;
      b.stop = true;
    }
    p.lunge = Math.max(0, (p.lunge || 0) - dt * 3.4);
    if (inn) {
      const q = foe && !foe.down ? foe : mobs.find(m => m.on === "me" && !m.down);
      if (q) {
        // (each on a side of their own, seen from where I stand)
        const i = party.indexOf(p),
          a = Math.atan2(me.x - q.b.x, me.z - q.b.z) + [-1, 1, 2.4][i],
          far = q.b.r + (q.boss ? 5 + q.b.size * 0.2 : 6),
          px = q.b.x + Math.sin(a) * far,
          pz = q.b.z + Math.cos(a) * far,
          l = Math.hypot(px - b.x, pz - b.z);
        if (l > (p.set ? 9 : 2.5)) {
          p.set = 0;
          walk(b, px, pz, true, dt);
          // (somebody is in the way: near enough will do)
          if (dist(b, q.b) < far + 5 && (p.jam = (p.jam || 0) + dt) > 1) p.set = 1;
        } else {
          p.set = 1;
          p.jam = 0;
          A.go(b, 0, 0, false, dt);
          b.want = Math.atan2(q.b.x - b.x, q.b.z - b.z);
          b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * 8);
          if ((p.t -= dt) < 0) {
            p.t = 1.05;
            p.lunge = 1;
            strike(q, (5 + p.lv * 1.9) * 0.72, p);
          }
        }
        return;
      }
      const l = dist(b, me);
      if (l > 90) {
        // (he was held up somewhere)
        b.x = me.x + 5;
        b.z = me.z + 5;
        if (!CITY.open(b.x, b.z)) [b.x, b.z] = [me.x, me.z];
      }
      if (l > 12 + (b.id % 3) * 3) walk(b, me.x, me.z, l > 22, dt);
      else A.go(b, 0, 0, false, dt);
      if (Math.random() < dt * 0.05) A.leap(b);
      return;
    }
    if (p.afk) return A.go(b, 0, 0, false, dt);
    if (p.goal) {
      const l = Math.hypot(p.goal[0] - b.x, p.goal[1] - b.z);
      if (l > 3 && !b.stuck && (p.long -= dt) > 0) {
        walk(b, ...p.goal, true, dt);
        // (nobody in such a game just walks)
        if (Math.random() < dt * 0.35) A.leap(b);
        return;
      }
      p.goal = null;
      b.stuck = false;
      p.wait = rnd(1, 6);
      if (Math.random() < 0.3 && b.K.acts) {
        A.strike(b, one(["cheer", "wave", "sit"]));
        p.cheer = rnd(1.5, 4);
      }
    }
    A.go(b, 0, 0, false, dt);
    if (p.cheer) return;
    if ((p.wait -= dt) < 0) {
      const a = Math.random() * TAU,
        d = Math.random() < 0.75 ? rnd(24, 52) : rnd(60, 74);
      p.goal = [Math.cos(a) * d, Math.sin(a) * d];
      p.long = 9;
    }
  };

  // ---- a moment
  const tick = (dt, moved) => {
    T += dt;
    beat += (dt * BPM) / 60;
    const me = A.st.me,
      S = mine(),
      M = most();
    cd1 = Math.max(0, cd1 - dt);
    cd2 = Math.max(0, cd2 - dt);
    haste = Math.max(0, haste - dt);
    ding = Math.max(0, ding - dt);
    red = Math.max(0, red - dt * 2);
    lunge = Math.max(0, lunge - dt * 3.8);
    calm += dt;
    if (dead) {
      if ((dead -= dt) <= 0) {
        dead = 0;
        hp = M;
        [me.x, me.z] = [0, 42];
        me.y = 0;
        A.st.vis = 0;
        marks = [];
        waves = waves.filter(w => w.mine);
        for (const m of mobs) if (m.on === "me") ((m.on = null), (m.goes = 1));
        H.toast(
          "Back at the machine, with everything you had. There's no shame in it, and there's no fee.",
          "Respawned",
        );
      }
    } else
      hp = Math.min(M, hp + M * dt * (calm > 5 ? 0.12 : 0) + (Math.hypot(me.x, me.z) < CITY.PLAZA ? M * dt * 0.2 : 0));
    RAID.tick(dt);
    for (const m of mobs.slice()) (RAID.lead ? mob : shadow)(m, dt);
    mobs = mobs.filter(m => !(m.add && m.down > 1.2));
    for (const p of players) other(p, dt);
    // my own blows: every second beat, quicker when overclocked
    if (foe && (foe.down || dist(foe.b, me) > (foe.boss ? 66 : 52))) foe = null;
    if (foe && !dead) {
      const l = dist(foe.b, me);
      if (l < 13 + foe.b.r + (foe.boss ? foe.b.size * 0.24 : 0)) {
        if (!moved) {
          me.want = Math.atan2(foe.b.x - me.x, foe.b.z - me.z);
          me.yaw += A.turn(me.want - me.yaw) * Math.min(1, dt * 12);
        }
        if ((swing -= dt * (haste > 0 ? 1.7 : 1)) <= 0) {
          swing = 120 / BPM;
          lunge = 1;
          RAID.blow();
          const c = Math.random() < crit();
          strike(foe, might() * (c ? 2.1 : 1), "me", c);
        }
      }
    }
    // what was written on the floor comes true
    for (const q of marks) {
      q.t += dt;
      if (q.t < q.of || q.done) continue;
      q.done = 1;
      SOUND.thud(1.2);
      let inn;
      if (q.line) {
        const [a, w, l] = q.line,
          dx = me.x - q.x,
          dz = me.z - q.z,
          u = dx * Math.sin(a) + dz * Math.cos(a),
          v = Math.abs(dx * Math.cos(a) - dz * Math.sin(a));
        inn = u > 0 && u < l && v < w + 1;
        for (let i = 0; i < 16; i++)
          sparks(q.x + Math.sin(a) * (i / 16) * l, 1.5, q.z + Math.cos(a) * (i / 16) * l, q.c, 3, 20);
      } else {
        inn = Math.hypot(me.x - q.x, me.z - q.z) < q.r + 0.8;
        sparks(q.x, 1, q.z, q.c, 22, 26);
      }
      if (inn) hurt(q.dmg, q.by);
    }
    marks = marks.filter(q => q.t < q.of + 0.35);
    for (const w of waves) {
      const was = w.r;
      w.r += dt * (w.mine ? 60 : 30);
      if (w.mine || w.r < 0) continue;
      const d = Math.hypot(me.x - w.x, me.z - w.z);
      // (over it, or through it)
      if (!w.hit && d >= was - 0.8 && d < w.r + 0.8) {
        if (me.up > 0.9) {
          w.hit = 1;
          H.float(one(["Jumped!", "Nice!", "On the beat!"]), me.x, me.y + 15, me.z, "good");
        } else if (d < w.r) {
          w.hit = 1;
          hurt(w.dmg, w.by);
        }
      }
    }
    waves = waves.filter(w => w.r < w.far);
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= 46 * dt;
      for (const i of [0, 1, 2]) q.p[i] += q.v[i] * dt;
      if (q.p[1] < 0.2) ((q.p[1] = 0.2), (q.v[1] *= -0.4));
    }
    bits = bits.filter(q => q.t < q.l);
    if (bits.length > 160) bits.splice(0, bits.length - 160);
    if ((echoT -= dt) < 0 && !dead) {
      echoT = helps() ? rnd(70, 130) : rnd(100, 200);
      echo(helps() ? "idle" : "far");
    }
    // (she keeps an eye on one)
    fixT -= dt;
    if (helps() && !dead && fixT < 0 && hp > 0 && hp < most() * 0.3) {
      fixT = 75;
      hp = Math.min(most(), hp + most() * 0.45);
      H.float("+" + Math.round(most() * 0.45), me.x, me.size + 4, me.z);
      echo("heal");
    }
    const B = helps() && mobs.find(m => m.boss && m.on === "me" && !m.eased);
    if (B) {
      B.eased = 1;
      if (RAID.lead) B.hp -= B.most * 0.12;
      echo("boss");
    }
    const z = CITY.zoneAt(me.x, me.z);
    if (z !== zone) {
      if (zone) {
        const q = CITY.ZONES[z];
        UI.land(q.name, q.lv === "Safe" ? "Nobody hits anybody here" : "Level " + q.lv);
        S.seen = Object.assign(S.seen || {}, { [z]: 1 });
      }
      zone = z;
    }
    if ((uiT -= dt) < 0) {
      uiT = 0.12;
      ui();
    }
  };

  // ---- on the glass: how one is, whom one hits, what one is asked, all the names
  const bar = (e, v) => (e.style.transform = "scaleX(" + clamp(v).toFixed(3) + ")");
  let faced = "";
  const face = n => {
    if (n === faced) return;
    faced = n;
    $("mmoface").replaceChildren(...(n ? [H.face(n, 96)] : []));
  };
  const ui = () => {
    const S = mine(),
      M = most(),
      q = task();
    $("mmolv").textContent = S.lv;
    bar($("mmohp"), hp / M);
    bar($("mmohq"), hp / M);
    $("mmome").classList.toggle("low", hp < M * 0.3 && !dead);
    $("mmohpt").textContent = Math.ceil(hp) + " / " + M;
    face(A.st.me.name);
    bar($("mmoxp"), S.lv >= TOP ? 1 : S.xp / need(S.lv));
    const t = $("mmofoe"),
      big = foe || mobs.find(wakes);
    t.hidden = !big;
    if (big) {
      t.classList.toggle("big", !!big.boss);
      $("mmofn").textContent = big.name;
      $("mmofl").textContent = big.boss ? big.D.title : "Level " + big.lv;
      $("mmofl").style.color = colour(big.lv);
      bar($("mmofh"), big.hp / big.most);
    }
    const Q = $("mmoquest"),
      txt = !q
        ? ""
        : S.on
          ? (q.boss ? BOSSES[q.boss].name + " " : MOBS[q.kill].name + "s ") + S.qn + " / " + (q.n || 1)
          : "Talk to Rince_Prime";
    Q.style.setProperty("--done", q && S.on ? Math.min(1, S.qn / (q.n || 1)) : 0);
    Q.hidden = !q;
    if (q && Q.dataset.t !== q.name + txt) {
      Q.dataset.t = q.name + txt;
      Q.replaceChildren(
        el("b", "", q.name),
        el("span", "", S.on && S.qn >= (q.n || 1) ? "Done! Back to Rince_Prime" : txt),
      );
    }
    $("mmoparty").replaceChildren(
      ...RAID.mates().map(p => el("span", "real", p.who)),
      ...party.map(p => el("span", "", p.tag)),
    );
    document.body.classList.toggle("mmodead", dead > 0);
  };
  const plate = (id, b, cls, up = 0) => {
    let p = plates.find(p => p.id === id);
    if (!p) {
      p = { id, el: el("div", "tag plate"), b: { x: 0, y: 0, z: 0, up: 0 }, i: 1, far: 150 };
      p.el.append(el("b"), el("i", "", el("u")));
      $("says").append(p.el);
      plates.push(p);
    }
    p.b.x = b.x;
    p.b.z = b.z;
    p.b.y = b.y + (b.up || 0) + b.size * 0.92 + 2 + up;
    p.keep = 1;
    if (p.cls !== cls) p.el.className = "tag plate " + (p.cls = cls);
    return p;
  };
  const tags = () => {
    for (const p of plates) p.keep = 0;
    if (!BUGS.on && !CITY.showing) {
      const me = A.st.me,
        S = mine(),
        q = task();
      const set = (p, t, c, v) => {
        if (p.t !== t) p.el.firstChild.textContent = p.t = t;
        if (p.c !== c) p.el.firstChild.style.color = p.c = c;
        p.el.lastChild.hidden = v === undefined;
        if (v !== undefined) p.el.lastChild.firstChild.style.width = clamp(v) * 100 + "%";
      };
      mobs
        .filter(
          m =>
            !m.down && !(m.boss && (m === foe || m.on === "me")) && (dist(m.b, me) < (m.boss ? 120 : 50) || m === foe),
        )
        .sort((a, b) => dist(a.b, me) - dist(b.b, me))
        .slice(0, 12)
        .forEach(m =>
          set(
            plate("m" + m.b.id, m.b, m.boss ? "boss" : m === foe ? "foe" : ""),
            m.name + " " + m.lv,
            colour(m.lv),
            m === foe || m.hp < m.most ? m.hp / m.most : undefined,
          ),
        );
      for (const p of players)
        if (dist(p.b, me) < 46)
          set(
            plate("p" + p.b.id, p.b, party.includes(p) ? "mate" : "player"),
            p.tag + (p.afk ? " <AFK>" : " " + p.lv),
            party.includes(p) ? "#7ad8ff" : "#8af0a0",
          );
      for (const p of RAID.mates())
        if (dist(p.b, me) < 120)
          set(
            plate("f" + p.id, p.b, "mate"),
            p.who + (p.sleepy ? " (looked away)" : " " + RAID.of(p).lv),
            "#7ad8ff",
            RAID.of(p).hp,
          );
      for (const b of AWAY.folk)
        if (dist(b, me) < 80)
          set(
            plate("n" + b.id, b, "npc"),
            (b.name === "cyrince" && q ? (!S.on ? "❗ " : S.qn >= (q.n || 1) ? "❓ " : "") : "") +
              CITY.FOLK[b.name].name,
            "#ffe45a",
          );
    }
    plates = plates.filter(p => p.keep || (p.el.remove(), false));
    return plates;
  };

  // ---- in the picture
  const lean = (b, k) => {
    const v = Math.sin(clamp(k) * Math.PI) * 3.2;
    return { dx: Math.sin(b.yaw) * v, dz: Math.cos(b.yaw) * v };
  };
  const scene = (out, put, seen, way) => {
    const me = A.st.me,
      b0 = beat % 1,
      pump = (1 - b0) ** 3;
    for (const m of mobs) {
      if (m.down > 0.7) continue;
      const o = m.lunge ? lean(m.b, m.lunge) : {};
      if (m.down) Object.assign(o, { flash: [1, 1, 1, clamp(0.3 + m.down * 1.4)], up: m.down * 7 });
      else if (m.flash > 0) o.flash = [1, 1, 1, m.flash * (m.boss ? 0.22 : 0.7)];
      // (a dragon is not to be seen end on)
      if (m.D.dragon) o.turn = 0.75;
      // (he can't stand still either)
      if (m.boss && !m.D.dragon && !m.down) o.up = pump * 1.1;
      put(m.b, o);
    }
    for (const p of players) put(p.b, Object.assign({ see: party.includes(p) }, p.lunge ? lean(p.b, p.lunge) : {}));
    const slash = (b, k, c) => {
      if (!(k > 0.35)) return;
      const f = [Math.sin(b.yaw), Math.cos(b.yaw)];
      out.dot([b.x + f[0] * 5, b.y + b.size * 0.5, b.z + f[1] * 5], 4.4, c, k, {
        s: 10,
        r: -0.6 + (1 - k) * 4.4,
        add: 0.6,
      });
    };
    slash(me, lunge, haste > 0 ? [0.5, 1, 0.7] : [0.4, 1, 1]);
    for (const p of party) slash(p.b, p.lunge, [1, 0.6, 0.9]);
    for (const p of RAID.mates()) slash(p.b, RAID.of(p).lunge, [0.5, 0.8, 1]);
    if (foe)
      out.dot([foe.b.x, 0.22, foe.b.z], foe.b.r * 1.5 + 2.4 + Math.sin(T * 6) * 0.3, [1, 0.3, 0.35], 0.95, {
        s: 6,
        lie: 1,
      });
    if (haste > 0)
      for (let i = 0; i < 6; i++)
        out.dot(
          [me.x + Math.cos(T * 5 + i) * 3, me.y + ((T * 9 + i * 2.4) % 14), me.z + Math.sin(T * 5 + i) * 3],
          0.7,
          [0.5, 1, 0.6],
          0.9,
          { s: 15, add: 0.5 },
        );
    if (ding > 0) {
      out.line([me.x, 0, me.z], [me.x, 60, me.z], 6 * ding, [1, 0.9, 0.4], 0.4 * ding, 1);
      for (let i = 0; i < 3; i++)
        out.dot([me.x, 0.25, me.z], (1.6 - ding) * 16 + i * 3, [1, 0.9, 0.4], ding * 0.6, { s: 6, lie: 1 });
    }
    // what the floor says
    for (const q of marks) {
      const k = clamp(q.t / q.of),
        on = q.done ? 1 : 0.35 + 0.3 * k + 0.2 * pump,
        c = q.done ? [1, 1, 1] : q.c;
      if (q.line) {
        const [a, w, l] = q.line,
          f = [Math.sin(a), Math.cos(a)],
          s = [f[1], -f[0]];
        for (const e of [-1, 1])
          out.line(
            [q.x + s[0] * w * e, 0.35, q.z + s[1] * w * e],
            [q.x + f[0] * l + s[0] * w * e, 0.35, q.z + f[1] * l + s[1] * w * e],
            0.5,
            c,
            1,
            0.6,
          );
        for (let u = 4; u < l; u += 5.4)
          for (const e of [-0.6, 0, 0.6])
            out.dot(
              [q.x + f[0] * u + s[0] * w * e, 0.24, q.z + f[1] * u + s[1] * w * e],
              w * 0.62,
              c,
              (u / l < k ? 0.62 : 0.2) + (q.done ? 0.3 : 0),
              { s: 0, lie: 1 },
            );
        if (q.done) out.line([q.x, 6, q.z], [q.x + f[0] * l, 3, q.z + f[1] * l], w * 1.7, q.c, 0.75, 1);
      } else {
        out.dot([q.x, 0.24, q.z], q.r * 1.08, c, 1, { s: 6, lie: 1 });
        out.dot([q.x, 0.23, q.z], q.r * k * 1.02, c, on, { s: 0, lie: 1 });
        if (q.done) out.line([q.x, 0, q.z], [q.x, 34, q.z], q.r * 1.2, q.c, 0.6, 1);
      }
    }
    for (const w of waves) {
      if (w.r < 0) {
        // (it is about to)
        out.dot([w.x, 0.3, w.z], 7 + 2 * pump, w.c, 0.8, { s: 6, lie: 1 });
        continue;
      }
      const fade = 1 - w.r / w.far;
      out.solid(
        "ring",
        b3.trs([w.x, 0.1, w.z], 0, [w.r, w.mine ? 2.6 : 2.9, w.r]),
        [...w.c, 0.55 + 0.4 * fade],
        [1, 1, 1, 1],
        [1, 0, 1, 0.55],
      );
      out.dot([w.x, 0.25, w.z], w.r * 1.06, w.c, 0.9, { s: 6, lie: 1 });
    }
    for (const q of bits) out.dot(q.p, q.r * (1 - q.t / q.l), q.c, 1, { s: 15, r: q.t * 9, add: 0.4 });
    if (egg) {
      out.solid(
        "ball",
        b3.trs([egg.x, 3.4 + Math.sin(T * 3) * 0.3, egg.z], T, [2.6, 3.4, 2.6]),
        [0.2, 0.22, 0.32, 1],
        [0.5, 0.9, 1, 1],
      );
      out.dot([egg.x, 4, egg.z], 7, [0.3, 0.9, 1], 0.4 + 0.2 * Math.sin(T * 5), { s: 0, add: 1 });
      out.line([egg.x, 0, egg.z], [egg.x, 50, egg.z], 1.2, [0.4, 0.95, 1], 0.5, 1);
    }
    // a sign over him who has something to say
    const b = AWAY.folk.find(b => b.name === "cyrince"),
      q = task();
    if (b && q) {
      const S = mine(),
        done = S.on && S.qn >= (q.n || 1);
      if (!S.on || done) out.dot([b.x, 27 + Math.sin(T * 3) * 0.8, b.z], 3.2, [1, 0.85, 0.2], 0.35, { s: 0, add: 1 });
    }
  };

  return {
    mine,
    start: q => {
      H = q;
      A = q.api;
    },
    begin: () => {
      hp = most();
      foe = egg = null;
      dead = red = cd1 = cd2 = haste = 0;
      marks = [];
      waves = [];
      bits = [];
      party = [];
      zone = "";
      calm = 9;
      echoT = helps() ? 45 : 14;
      fixT = 20;
      mobs = [];
      RAID.begin(SHARED);
      // (with a friend in here already, theirs are mine)
      if (RAID.lead) fill();
      crowd();
      $("mmo").hidden = false;
      document.body.classList.add("mmo");
      $("mmochat").replaceChildren();
      const over = RAID.mates().length;
      says(
        "",
        "Rince City. " + (over ? "Here with " + over + (over > 1 ? " friends." : " friend.") : "Mind the rats."),
        "sys",
      );
      if (helps()) setTimeout(() => echo("in"), 2600);
      face("");
      ui();
    },
    // (somebody who plays has typed something)
    heard: (who, t, own) => says(who, t, own ? "talk own" : "talk"),
    echo,
    end: () => {
      RAID.end();
      $("mmo").hidden = true;
      document.body.classList.remove("mmo", "mmodead");
      for (const p of plates) p.el.remove();
      plates = [];
      mobs = [];
      players = [];
      party = [];
      foe = null;
    },
    // how I look in the picture, besides what my being says
    mine1: () => {
      const m = A.st.me,
        o = lunge ? lean(m, lunge) : {};
      if (dead) o.flash = [0.4, 0.5, 1, 0.7];
      else if (red > 0.4) o.flash = [1, 0.2, 0.2, (red - 0.4) * 0.9];
      return o;
    },
    // and how a friend does
    mate1: p => {
      const q = RAID.of(p);
      return Object.assign(
        { see: true },
        q.lunge ? lean(p.b, q.lunge) : {},
        q.hp <= 0 ? { flash: [0.4, 0.5, 1, 0.7] } : {},
      );
    },
    wakes,
    get beat() {
      return beat;
    },
    // how much is going on, for the music: 0 nobody, 1 a fight, 2 one of the big ones
    get heat() {
      return mobs.some(wakes) ? 2 : calm < 5 ? 1 : 0;
    },
    sells,
    get rides() {
      return rides();
    },
    board: () => {
      const m = A.st.me;
      if (!board) board = A.being("hoverboard", 0, 0, 3.4);
      board.x = m.x;
      board.z = m.z;
      board.y = m.y;
      board.yaw = m.yaw;
      board.amp = 0;
      return board;
    },
    get dead() {
      return dead > 0;
    },
    get state() {
      return { hp, dead, foe, mobs, players, party, marks, waves, egg };
    },
    set foe(m) {
      foe = m;
    },
    set hp(v) {
      hp = v;
    },
    strike,
    most,
    offer,
    quest,
    crate,
    word,
    tick,
    tags,
    scene,
    drop,
    clock,
    joins,
    find,
    learns,
    SLOTS,
    RAR,
    score,
    need,
    QUESTS,
  };
})();
