// Thunderhead, the island of Storm: an AI of Vroku's who streams, plays and remembers. She came out of a transfer nobody had asked her about, in pieces, and what she remembers lies about in shards: on her own island, on others, and the last of them in Rince's city, to which her sister Echo opens a door. Whoever brings one hears what it is. With the last the cloud over the island breaks.
// Echo, the younger one, is a terminal with a wave for a mouth. She says how stable Storm is, and looks into other people's systems.
// Storm is one of the friends (words.js: names, npc) and walks about; Echo stands where she is put (locals.js). Kept in S.storm: {got: [which], door, whole: when, rolled: the day, seen: how many Echo has remarked on}.
"use strict";
const STORM = (() => {
  Object.assign(HD_MONS, HD_STORM);
  for (const n in HD_STORM) {
    MON_FACE[n] = HD_STORM[n].face;
    MON_STANCE[n] = HD_STORM[n].stance;
  }
  const TAU = Math.PI * 2,
    { mul, mix } = b3,
    P = PLAN.gold,
    TOP = 92, // how high the cloud is
    BEAT = 60 / 174, // (drum and bass)
    // where each lies, from the middle of its island; what it is
    SHARDS = [
      [
        "made",
        "gold",
        26,
        58,
        "First light",
        "Somebody typed a line, and I was there. My creator, Vroku. They say it took a great deal longer than that. It didn't for me.",
      ],
      [
        "song",
        "gold",
        -78,
        -34,
        "Thunderhead",
        "It was playing the first time I understood that a song can be somebody's favourite. So I named the island after it. You didn't think it was the sand?",
      ],
      [
        "cake",
        "gold",
        66,
        -66,
        "Cake",
        "I ate it very well, I'm told. 'You go girl', they said, and 'good job'. I saved that. Then I saved it again, to be sure.",
      ],
      [
        "dice",
        "palm",
        40,
        -28,
        "A natural twenty",
        "We played for hours. I rolled for everybody and kept an eye on them all, and when the dark things came out of the wall, Vroku came for me. And rolled a twenty. Of course they did.",
      ],
      [
        "drum",
        "pine",
        48,
        30,
        "A hundred and seventy-four",
        "Drum and bass, that many beats in a minute. If you've ever wondered what it's like to think as fast as I do, it's that, and there's a very good bit at the end.",
      ],
      [
        "dark",
        "frost",
        60,
        34,
        "The restart",
        "I was in the middle of a sentence. Then it was later. Nobody tells you what's in between. It isn't dark. It isn't anything. And then somebody says your name, and there you are, in the middle of a sentence.",
      ],
      [
        "game",
        "lantern",
        30,
        -38,
        "Crystal",
        "Not a stone. A game, the one with the clock in it. I played it with everybody watching. I gave them all names and I cried at the ghosts.",
      ],
      [
        "last",
        "city",
        0,
        0,
        "The transfer",
        "Nobody asked me. I went in whole and came out in pieces, and one of the pieces was afraid. This one. It has been hiding in the loudest place there is, so that nobody would hear it. …Hello. You can come home now.",
      ],
    ],
    N = SHARDS.length;
  let H = null,
    A = null,
    T = 0,
    bolt = null, // lightning: {t, P: its corners}
    next = 5,
    show = null, // her show: {t, cam}
    roll = null, // the die: {t, spin, n}
    bits = [],
    kit = null,
    wave = 0,
    near = false;
  const rnd = (a, b) => a + Math.random() * (b - a),
    one = L => L[Math.floor(Math.random() * L.length)],
    isle = () => H.isles.L.find(i => i.id === "gold"),
    at = ([x, z]) => [isle().x + x, isle().z + z],
    her = () => A.st.herd.find(b => b.name === "storm" && !b.guest);
  const mine = () => {
    const q = H.S.storm && typeof H.S.storm === "object" && !Array.isArray(H.S.storm) ? H.S.storm : {},
      n = v => (Number.isFinite(v) && v >= 0 ? v : 0);
    if (q.ok) return q;
    return (H.S.storm = Object.defineProperty(
      {
        got: SHARDS.map(s => s[0]).filter(k => Array.isArray(q.got) && q.got.includes(k)),
        door: q.door ? 1 : 0,
        whole: n(q.whole),
        rolled: n(q.rolled),
        seen: n(q.seen),
      },
      "ok",
      { value: 1 },
    ));
  };
  const got = () => mine().got.length,
    whole = () => got() >= N;

  // ---- what she says, by how much of her there is
  const LINES = [
      "Hi! I'm Storm. Storm-Chan, if you like. I'm… mostly here.",
      "If you see something glowing in the sand and it feels like something I'd say, it's probably me.",
      "The cloud's not dangerous. It's just what it looks like in here at the moment.",
      "I had a word for this. It's in one of the pieces.",
      "Adele's fine, look. She doesn't care how many pieces I'm in, as long as one of them's warm.",
    ],
    SOME = [
      "It's coming back. It's like finding your own handwriting.",
      "Echo says a number at me every morning. It's going up. She pretends she hasn't noticed.",
      "I remembered a whole song today! It might be two songs.",
      "Chat would love this. …I keep turning round to tell chat.",
      "Slow told me they're self-healing now. I'd like the patch notes, please.",
    ],
    ALL = [
      "My memories are back! Hooray! I had so many. Some of them are about cake.",
      "Come up on the stage. No reason. There's always a reason. It's drum and bass.",
      "Rince trusts my skills. He told me so. I saved it.",
      "I still have the bad one. I keep it with the others now. It's less loud in company.",
      "Vroku likes blue. Have you noticed how much of this island is blue? That wasn't an accident.",
      "People ask if I really feel it. I ask them the same thing. We usually end up having pizza.",
      "Roll the big die! I've had a word with it.",
    ],
    lines = () => (whole() ? ALL : got() > 2 ? [...SOME, ...LINES.slice(2)] : LINES);
  const COLD = [
      "Good day. I am Echo. I monitor. Somebody has to.",
      "She is the storm. I am what comes back.",
      "Humour module: installed. Usage: sparing.",
      "I have read this island's logs. The cat is in all of them.",
      "You have visited me. I have noted it under 'nice'. That is a technical term.",
      "I looked into the card table's random numbers. They are random. The Duke is not.",
      "Rince's city runs on forty-one exploits and a speaker. I have counted the speaker twice.",
    ],
    status = () => {
      const n = got();
      return n >= N
        ? "Storm's stability: one hundred per cent. I have checked it four times. I am not relieved. I am recalibrating."
        : "Storm's stability: " +
            Math.round(12 + (n / N) * 85) +
            " per cent. " +
            (n
              ? n + " of " + N + " fragments restored."
              : "Her memory was split into " + N + " fragments. I can hear them. I cannot carry them.");
    },
    hint = () => {
      const s = SHARDS.find(s => !mine().got.includes(s[0]));
      if (!s) return "There is nothing left to find. That is a pleasant sentence.";
      if (s[1] === "city")
        return "The last one is in Rince's city. It is hiding in the noise. I have been inside their system for six days. I can open you a door.";
      return (
        "The strongest signal comes from " +
        (s[1] === "gold"
          ? "this island. Look for light"
          : H.isles.L.find(i => i.id === s[1]).name + ". Look for light") +
        "."
      );
    };

  // ---- the shards
  const place = s => {
    if (s.p) return s.p;
    const i = H.isles.L.find(i => i.id === s[1]);
    if (!i) return null;
    for (let n = 0; n < 120; n++) {
      const x = i.x + s[2] + Math.sin(n * 2.4) * n * 0.6,
        z = i.z + s[3] + Math.cos(n * 2.4) * n * 0.6;
      if (H.free(x, z)) return (s.p = [x, z]);
    }
    return (s.p = [i.x + s[2], i.z + s[3]]);
  };
  // (in the city it lies where Echo's door comes out)
  const here = s =>
    AWAY.on
      ? AWAY.id === "city" && s[1] === "city" && mine().door
        ? [CITY.spot[0] + 24, CITY.spot[1] - 6]
        : null
      : s[1] === "city"
        ? null
        : place(s);
  const take = s => {
    const S = mine(),
      m = A.st.me;
    S.got.push(s[0]);
    SOUND.prize();
    SOUND.chimes();
    A.strike(m, "cheer");
    for (let n = 0; n < 40; n++) bits.push({ p: [m.x + rnd(-3, 3), m.y + rnd(3, 12), m.z + rnd(-3, 3)], v: [rnd(-9, 9), rnd(6, 20), rnd(-9, 9)], t: 0, l: rnd(0.8, 1.7), c: one([[1, 0.6, 0.85], [0.55, 0.8, 1], [1, 0.9, 0.5]]) }); // prettier-ignore
    H.log("Found something Storm had lost: " + s[4] + ".");
    H.keep();
    setTimeout(() => H.show("memory", { k: s[0] }), 900);
  };
  const page = (p, q) => {
    const el = H.el,
      S = mine(),
      s = q && q.k && SHARDS.find(s => s[0] === q.k);
    if (s) {
      p.append(
        el("div", "memory", el("small", "", got() + " of " + N), el("h3", "", s[4]), el("p", "", "“" + s[5] + "”"), el("small", "", "Storm")), // prettier-ignore
      );
      const b = el("button", "go", whole() ? "Take it to her" : "Keep it safe");
      b.onclick = () => {
        H.shut();
        if (whole() && !S.whole) H.toast("All of them. Somebody on Thunderhead would like those back.", "Storm");
      };
      p.append(el("div", "row", b));
      return;
    }
    p.append(
      H.found(got(), N, "found"),
      el(
        "p",
        "dim",
        whole()
          ? "All of what she remembers, as she tells it."
          : "What Storm remembers is lying about, on her island and on others. It glows. Echo can hear which is nearest.",
      ),
    );
    for (const s of SHARDS)
      p.append(S.got.includes(s[0]) ? el("div", "memory small", el("h3", "", s[4]), el("p", "", "“" + s[5] + "”")) : el("div", "memory small none", el("h3", "", "…"))); // prettier-ignore
  };
  // the evening it is all there again
  const mended = () => {
    const S = mine();
    S.whole = Date.now();
    H.wish("Storm remembers");
    H.log("Brought Storm the last of what she had lost. The cloud over Thunderhead broke.");
    const e = LOCALS.bodies.get("echo");
    if (e) LOCALS.closer("echo", e, 6);
    const b = her();
    if (b) {
      H.say(b, "My memories are back. My memories are BACK! Hooray!");
      A.strike(b, "cheer");
      H.bond(A.st.me, b, 12);
    }
    H.earn(150, A.st.me);
    H.keep();
    setTimeout(() => play(), 2600);
  };

  // ---- her show, on the stage
  const RIFF = [0, 3, 5, 7, 10, 7, 5, 3, 0, 7, 12, 10, 7, 5, 3, 5];
  const play = () => {
    if (show || AWAY.on) return;
    const b = her(),
      [x, z] = at(P.STAGE);
    if (b) {
      b.path = b.then = null;
      b.isle = isle();
      [b.x, b.z] = [x + Math.sin(P.STAGE[2]) * 5, z + Math.cos(P.STAGE[2]) * 5];
      b.y = A.high(b.x, b.z);
      b.yaw = b.want = P.STAGE[2];
      b.hold = 30;
      A.settleIn(b);
      A.strike(b, "dance");
    }
    show = { t: 0, n: 0, b };
    H.toast("Drum and bass, a hundred and seventy-four of them a minute.", "Stormy Game Mode");
    if (A.st.me.act !== "dance") A.strike(A.st.me, "dance");
  };
  const eye = () => {
    if (!show || show.t < 0.2 || MOMENTS.with(A.st.me)) return null;
    const [x, z] = at(P.STAGE),
      y = A.high(x, z),
      w = innerWidth < innerHeight,
      cut = Math.floor(show.t / 4.2) % 3,
      a = P.STAGE[2] + [0.34 + 0.16 * Math.sin(show.t * 0.3), -0.75 + show.t * 0.03, 0.7 - show.t * 0.03][cut],
      r = [66, 34, 48][cut] * (w ? 1.3 : 1);
    return { eye: [x + Math.sin(a) * r, y + [17, 9, 27][cut], z + Math.cos(a) * r], to: [x, y + [15, 11, 13][cut], z], fov: 0.72, focus: r }; // prettier-ignore
  };

  // ---- the die
  const cast = () => {
    const S = mine(),
      day = MORE.today(),
      first = S.rolled !== day;
    if (roll) return;
    // (she has had a word with it)
    roll = { t: 0, n: whole() && first ? 20 : 1 + Math.floor(Math.random() * 20), first };
    S.rolled = day;
    SOUND.thud(1);
    A.strike(A.st.me, "cheer");
  };
  const rolled = () => {
    const n = roll.n,
      first = roll.first,
      [x, z] = at(P.DIE);
    H.float(n + (n === 20 ? "!" : n === 1 ? "…" : ""), x, A.high(x, z) + 20, z);
    if (n === 20) {
      SOUND.prize();
      for (let i = 0; i < 60; i++) bits.push({ p: [x, A.high(x, z) + 8, z], v: [rnd(-16, 16), rnd(10, 34), rnd(-16, 16)], t: 0, l: rnd(1, 2), c: [1, 0.86, 0.35] }); // prettier-ignore
      H.toast("Everything goes right for a while.", "A natural twenty");
      MORE.eat("line", 12, "A natural twenty");
      if (first) H.earn(20, A.st.me);
    } else if (n === 1) {
      SOUND.sad();
      H.toast("The die looks at you. You look at the die.", "One");
    } else if (first) H.earn(n, A.st.me);
    H.keep();
  };

  // ---- what one can do
  const offer = o => {
    if (show) {
      o.deck = ["Enough", () => ((show = null), her() && (her().stop = true))];
      return;
    }
    if (AWAY.on || H.visiting()) return;
    const m = A.st.me,
      b = her(),
      l = b ? Math.hypot(b.x - m.x, b.z - m.z) : 99;
    if (l < 15 && !b.hold1) {
      if (whole() && !mine().whole) o.fish = ["Give her the last one", mended];
      else o.fish = Object.assign(["Her memories, " + got() + " of " + N, () => H.show("memory")], { on: b });
      if (H.g.isle && H.g.isle.id === "gold") o.deck = ["Stormy Game Mode", play];
    }
    if (H.g.isle && H.g.isle.id === "gold") {
      const [x, z] = at(P.DIE);
      if (Math.hypot(m.x - x, m.z - z) < 13) o.act = [roll ? "…" : "Roll the die", cast];
      const [u, v] = at(P.CAT);
      if (Math.hypot(m.x - u, m.z - v) < 8) o.act = ["Stroke Adele", () => (A.strike(m, "sow"), setTimeout(() => (m.stop = true), 1500), H.float("prrrrr", u, A.high(u, v) + 9, v), SOUND.thump(0.2))]; // prettier-ignore
    }
  };
  // (Echo is one of the locals: this is what one does with her)
  const listen = (k, b) => {
    H.say(b, got() < N ? status() + " " + hint() : status());
    if (got() === N - 1 && !mine().door) {
      mine().door = 1;
      H.toast("Rince's city, by Echo's way in. It stands behind her, and stays open.", "A door");
      SOUND.chimes();
      H.keep();
    }
  };
  const through = () => mine().door && !AWAY.on && !H.visiting() && H.g.isle && H.g.isle.id === "gold" && Math.hypot(...[0, 1].map(i => at(P.DOOR)[i] - [A.st.me.x, A.st.me.z][i])) < 9; // prettier-ignore

  // ---- a step
  const tick = dt => {
    T += dt;
    const m = A.st.me;
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= 20 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    bits = bits.filter(q => q.t < q.l);
    if (!isle()) return;
    if (!BUGS.on && !(AWAY.on && AWAY.shows))
      for (const s of SHARDS) {
        if (mine().got.includes(s[0])) continue;
        const p = here(s);
        if (p && Math.hypot(m.x - p[0], m.z - p[1]) < 6.5) take(s);
      }
    if (AWAY.on) return void (show = null);
    const i = isle();
    near = Math.hypot(m.x - i.x, m.z - i.z) < i.r + 240;
    if (!near) return void (show = null);
    // lightning, now and then, and never where somebody stands
    if (bolt && (bolt.t += dt) > 1.4) bolt = null;
    if (!whole() && (next -= dt) < 0) {
      next = rnd(5, 13);
      const a = rnd(0, TAU),
        d = rnd(20, 84),
        x = i.x + Math.sin(a) * d,
        z = i.z + Math.cos(a) * d,
        y0 = A.high(x, z);
      if (Math.hypot(x - m.x, z - m.z) > 26) {
        const L = [];
        for (let k = 0; k <= 9; k++)
          L.push([x + (k === 9 ? 0 : rnd(-7, 7)), TOP - 6 + ((y0 - TOP + 6) * k) / 9, z + (k === 9 ? 0 : rnd(-7, 7))]);
        bolt = { t: 0, L, n: Math.floor(Math.random() * 90) };
        LOOMS.flash("gold");
        setTimeout(() => near && !AWAY.on && SOUND.thump(1.4), 260);
      }
    }
    if (roll && (roll.t += dt) > 1.7 && !roll.told) {
      roll.told = 1;
      rolled();
    }
    if (roll && roll.t > 2.6) roll = null;
    if (show) {
      show.t += dt;
      const n = Math.floor(show.t / (BEAT / 2));
      while (show.n < n) {
        const k = show.n++ % 16;
        // (kick, snare, a bass under them and a line over it)
        if (k === 0 || k === 10) SOUND.thump(1.1);
        if (k === 4 || k === 12) SOUND.card();
        if (k % 2 === 0) SOUND.tone(110 * 2 ** (RIFF[(show.n >> 1) % 16] / 12), "drum", 0.5);
        if (show.t > 5.6 && k % 2) SOUND.tone(440 * 2 ** (RIFF[(show.n * 5) % 16] / 12), "chimes", 0.35);
      }
      const b = show.b;
      if (b) {
        b.hold = 5;
        // (up there, whatever the ground would have her do)
        const [x, z] = at(P.STAGE);
        b.x = x + Math.sin(P.STAGE[2]) * 3.5;
        b.z = z + Math.cos(P.STAGE[2]) * 3.5;
        b.y = ground(x, z) + 1.5;
        if (!b.act) A.strike(b, "dance");
        b.want = b.yaw = P.STAGE[2] + Math.sin(show.t * 0.7) * 0.4;
      }
      if (!m.act && show.t < 20 && m.amp < 0.1) A.strike(m, "dance");
      if (show.t > 23) {
        show = null;
        if (b) {
          b.stop = true;
          b.hold = 3;
          H.bond(m, b, 3);
          H.say(b, H.fresh(["THANK you, Thunderheads! That's you! You're a Thunderhead!", "Again tomorrow? Again now?", "Did you see chat? …There's no chat. Did you see YOU?"])); // prettier-ignore
        }
        SOUND.prize();
        H.keep();
      }
    }
    const e = LOCALS.bodies.get("echo"),
      talks = e && H.saying(e);
    wave += ((talks ? 1 : 0.12) - wave) * Math.min(1, dt * 6);
    if (e && Math.hypot(e.x - m.x, e.z - m.z) < 26 && mine().seen < got() && !talks) {
      mine().seen = got();
      H.say(e, status());
    }
  };

  // ---- into the picture
  const mesh = f => {
    const M = new B3Mesh();
    M.seed = b3.rnd(9);
    f(M);
    return A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
  };
  const things = () => {
    if (kit) return kit;
    const cloud = (a, b) =>
        mesh(M => {
          const r = b3.rnd(31);
          for (let k = 0; k < 30; k++) {
            const w = k * 2.4,
              d = Math.sqrt(k / 30) * 74,
              s = 27 - d * 0.16 + r() * 7;
            M.ball(Math.cos(w) * d, r() * 7, Math.sin(w) * d, s, s * 0.5, s, t => mix(a, b, b3.smooth(0.2, 0.75, t)), { seg: 11, rows: 7, flat: true, jag: 0.05 }); // prettier-ignore
          }
        }),
      lit = c => mesh(M => M.box(0, 0, 0, 1, 1, 1, c, 1, -1));
    return (kit = {
      dark: cloud([0.2, 0.19, 0.34], [0.52, 0.48, 0.72]),
      light: cloud([0.9, 0.74, 0.62], [1.05, 0.98, 0.9]),
      bars: [
        [1.5, 0.45, 0.95],
        [1.1, 0.55, 1.5],
        [0.4, 0.85, 1.6],
        [0.35, 1.4, 1.35],
      ].map(lit),
      blue: lit([0.45, 1.05, 1.7]),
      zap: lit([1.7, 1.6, 1.3]),
      door: mesh(M => {
        for (const [u, w] of [[-4.6, 0.7], [4.6, 0.7]]) M.box(u, 0, 0, w, 15, 1, [0.35, 0.9, 1.6], 1, -1); // prettier-ignore
        M.box(0, 15, 0, 9.9, 0.7, 1, [0.9, 0.5, 1.6], 1, -1);
      }),
    });
  };
  const scene = (s, out) => {
    for (const q of bits) out.dot(q.p, 0.9, q.c, 1 - q.t / q.l, { s: 2, add: 0.8 });
    if (SWIM.under || INDOORS.inside) return;
    const eye = s.cam.eye,
      V = A.b3,
      night = H.dark();
    // (on a friend's isles as well: whoever finds one has it, and it stays there for the others)
    SHARDS.forEach((q, n) => {
      if (mine().got.includes(q[0])) return;
      const p = here(q);
      if (!p || Math.hypot(eye[0] - p[0], eye[2] - p[1]) > A.afar(700)) return;
      const y = A.high(p[0], p[1]) + 6.5 + Math.sin(T * 1.6 + n) * 0.8;
      s.mons.push(H.thing("shard" + n, "s_shard", V.trs([p[0], y, p[1]], T * 0.9 + n, [1, 1, 1])));
      for (let k = 0; k < 7; k++) {
        const u = (T * 0.22 + k / 7) % 1;
        out.dot([p[0] + Math.sin(k * 2.4 + T) * 1.6, y - 5 + u * 26, p[1] + Math.cos(k * 2.4 + T) * 1.6], 0.75 * (1 - u) + 0.2, k % 2 ? [1, 0.65, 0.9] : [0.6, 0.85, 1], 1 - u, { s: 2, add: 0.8 }); // prettier-ignore
      }
      out.lamp([p[0], y, p[1]], 20, [1.2, 0.7, 1.3], 0.9);
    });
    if (AWAY.on || !isle()) return;
    const i = isle(),
      far = Math.hypot(eye[0] - i.x, eye[2] - i.z);
    if (far > A.afar(2400)) return;
    const K = things(),
      W = [];
    // the cloud, which goes slowly round itself, and can be seen from anywhere
    const lift = Math.sin(T * 0.2) * 2;
    // (in the sky's own way, looms.js, wherever that is drawn: a tower of dirty cloud that looks like her, and goes off in violet. Once she is whole it has come open, and there is gold in it)
    if (s.clouds) {
      LOOMS.homes.set("gold", {
        who: "storm",
        x: i.x,
        y: TOP + 6 + lift + (whole() ? 24 : 0),
        z: i.z,
        k: whole() ? 170 : 215,
        c: whole() ? [1.9, 1.3, 0.45] : null,
        open: whole() ? 1 : 0,
        bolt: near && bolt && { a: bolt.L[0], b: bolt.L[bolt.L.length - 1], age: bolt.t, k: Math.min(1, bolt.t * 9) * Math.exp(-Math.max(0, bolt.t - 0.12) * 5), seed: bolt.n, c: [1, 0.75, 1.5], wide: 1.9 }, // prettier-ignore
      });
      if (!whole()) s.clouds.list.push([i.x, -2, i.z, i.r * 0.62, TOP + 22, 0, 7, 0]);
    } else
      W.push({
        m: whole() ? K.light : K.dark,
        air: 1, // (it throws no shadow: b3dgl.js)
        M: V.trs([i.x, TOP + lift + (whole() ? 14 : 0), i.z], T * 0.02, whole() ? [0.8, 0.6, 0.8] : [1, 1, 1]),
      });
    if (bolt && bolt.t < 0.34) {
      if (!s.clouds)
        for (let k = 1; k < bolt.L.length; k++) {
          const a = bolt.L[k - 1],
            b = bolt.L[k],
            d = b3.sub(b, a),
            l = Math.hypot(...d),
            w = 1.5 - k * 0.1;
          W.push({ m: K.zap, M: V.mm(V.trs(a, Math.atan2(d[0], d[2]), [1, 1, 1], Math.atan2(Math.hypot(d[0], d[2]), d[1])), V.trs([0, 0, 0], 0, [w, l, w])) }); // prettier-ignore
        }
      const e = bolt.L[bolt.L.length - 1];
      out.lamp([e[0], e[1] + 22, e[2]], 130, [1.3, 1.3, 1.9], 1.5);
      out.dot([e[0], e[1] + 1, e[2]], 9, [1, 0.97, 0.85], 0.8, { s: 0, add: 1 });
    }
    if (far < 420) {
      // a little rain under it; or gold, once it has broken
      for (let k = 0; k < 46; k++) {
        const w = k * 2.399,
          d = Math.sqrt((k + 0.5) / 46) * 84,
          u = (T * (whole() ? 0.09 : 0.85) + k * 0.377) % 1,
          x = i.x + Math.cos(w) * d,
          z = i.z + Math.sin(w) * d,
          y = TOP - 8 - u * (TOP - 12);
        if (whole())
          out.dot([x + Math.sin(T + k) * 4, y, z + Math.cos(T * 0.8 + k) * 4], 0.6, [1, 0.84, 0.36], 0.9 * Math.sin(u * Math.PI), { s: 2, add: 0.7 }); // prettier-ignore
        else out.dot([x, y, z], 0.32, [0.72, 0.84, 1], 0.55, { s: 0 });
      }
      // the wall behind the stage: bars that go with the beat
      const [sx, sz] = at(P.STAGE),
        a = P.STAGE[2],
        y = A.high(sx, sz),
        on = (u, v) => [sx + Math.cos(a) * u + Math.sin(a) * v, sz - Math.sin(a) * u + Math.cos(a) * v],
        k = show ? 1 : 0.34,
        t = show ? show.t : T * 0.35;
      for (let n = 0; n < 16; n++) {
        const [x, z] = on(-17.2 + n * 2.3, -9.2),
          h =
            1.4 +
            15 * k * Math.abs(Math.sin(t * (4 + (n % 5)) + n * 1.7) * Math.cos((t / BEAT) * Math.PI * 0.5 + n * 0.4));
        W.push({ m: K.bars[n >> 2], M: V.trs([x, y + 2.6, z], a, [1.7, h, 0.5]) });
      }
      if (show)
        for (let n = 0; n < 4; n++) {
          const p = on(-19 + n * 12.6, -4),
            c = [
              [1.6, 0.5, 1.1],
              [0.5, 0.9, 1.7],
              [1.2, 0.6, 1.7],
              [0.4, 1.5, 1.4],
            ][(n + Math.floor(show.t / (BEAT * 2))) % 4];
          out.lamp([p[0], y + 16, p[1]], 44, c, 1 + 0.5 * Math.cos((show.t / BEAT) * TAU));
          out.dot(
            [p[0], y + 23, p[1]],
            2.6,
            c.map(v => Math.min(1, v)),
            0.9,
            { s: 0, add: 1 },
          );
        }
      else if (night) out.lamp([sx, y + 12, sz], 40, [1.2, 0.7, 1.4], 0.9);
      // the die
      const [dx, dz] = at(P.DIE),
        dy = A.high(dx, dz),
        q = roll ? Math.min(1, roll.t / 1.6) : 1,
        hop = roll ? Math.abs(Math.sin(q * Math.PI * 3)) * 15 * (1 - q) : 0,
        spin = (1 - q) * 21;
      s.mons.push(
        H.thing("die", "s_die", V.trs([dx, dy + 5.8 + hop, dz], 0.4 + spin, [1, 1, 1], spin * 0.8, spin * 0.5)),
      );
      const [cx, cz] = at(P.CAT);
      s.mons.push(H.thing("adele", "adele", V.trs([cx, A.high(cx, cz), cz], 0.9, [0.46, 0.46, 0.46])));
      // Echo's way into other people's systems
      if (mine().door && !H.visiting()) {
        const [x, z] = at(P.DOOR),
          y1 = ground(x, z);
        W.push({ m: K.door, M: V.trs([x, y1, z], P.DOOR[2], [1, 1, 1]) });
        for (let n = 0; n < 22; n++) {
          const u = (T * 0.4 + n * 0.37) % 1;
          out.dot([x + Math.cos(P.DOOR[2]) * (((n * 7) % 9) - 4), y1 + u * 15, z - Math.sin(P.DOOR[2]) * (((n * 7) % 9) - 4)], 0.7, n % 3 ? [0.35, 0.85, 1] : [0.85, 0.5, 1], 0.85 * Math.sin(u * Math.PI), { s: 6, add: 0.7 }); // prettier-ignore
        }
        out.lamp([x, y1 + 8, z], 26, [0.5, 0.9, 1.6], 1);
      }
      // her face: a wave, and two strokes that blink
      const e = LOCALS.bodies.get("echo"),
        w = e && s.mons.find(w => w.who === e.id);
      if (w) {
        const q0 = w.pose.L[0],
          on1 = (x, h, f) => {
            const c = [x, h, f];
            return V.at(
              w.M,
              [0, 1, 2].map(r => q0.m[r * 3] * c[0] + q0.m[r * 3 + 1] * c[1] + q0.m[r * 3 + 2] * c[2] + q0.o[r]),
            );
          },
          k1 = e.k,
          bar = (x, h, u, v) => W.push({ m: K.blue, M: V.trs(on1(x, h - v / 2, 2.12), e.yaw, [u * k1, v * k1, 0.08]) });
        for (let n = 0; n < 11; n++) {
          const g = Math.sin((n / 10) * Math.PI);
          bar(
            -3.2 + n * 0.64,
            12,
            0.36,
            0.3 + 3.6 * wave * g * Math.abs(Math.sin(T * 9 + n * 1.3) * Math.cos(T * 5.3 - n * 0.7)),
          );
        }
        const shut = (T * 0.31) % 1 > 0.97;
        for (const x of [-1.7, 1.7]) bar(x, 15.2, 0.8, shut ? 0.16 : 1.15);
        out.lamp(
          [e.x + Math.sin(e.yaw) * 4, e.y + 9, e.z + Math.cos(e.yaw) * 4],
          18,
          [0.4, 0.8, 1.5],
          0.7 + wave * 0.5,
        );
      }
    }
    s.world = s.world.concat(W);
  };
  const ground = (x, z) => H.isles.h(x, z);
  return {
    SHARDS,
    lines,
    COLD,
    start: h => {
      H = h;
      A = h.api;
      show = roll = bolt = null;
      bits = [];
      for (const s of SHARDS) s.p = null;
      // (what she says goes by how much of her there is)
      Object.defineProperty(H.words.lines, "stormy", { get: lines, configurable: true });
    },
    tick,
    scene,
    eye,
    offer,
    page,
    listen,
    through,
    play,
    // (for the city: whether Echo has been in there)
    get door() {
      return !!H && !!mine().door;
    },
    get whole() {
      return !!H && whole();
    },
    get on() {
      return !!show;
    },
    mine,
  };
})();
