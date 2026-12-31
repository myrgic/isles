// The rules of a bug battle: what the numbers are, what a move does, who is quicker, how well a jar holds, what is learnt from it. No page, no picture and no clock, and chance is handed in, so that the table (bugs.js), two pages that roll the same dice, and an agent who only reads and writes (keepers.js) all play by the very same. The bugs and their moves are bugdata.js, what one of them is critters.js, what they hold snacks.js. Author: Cog, out of wingnut's bugs.js.
//
//   somebody who fights   {mon: a critter, most, hp, st: {hit, guard, quick, aim}, sleep, land: the nature that counts for more here, last: whether it goes second this turn}
// Every kind has a knack (BUGDATA.knacks), which works by itself: `greets` as it turns up, `strike` and `mult` in a blow, `rounds` after a turn, `leaves` when it is taken back, `before` for who goes first.
"use strict";
const DUEL = (() => {
  const { bugs: D, moves: MV, natures: NT } = BUGDATA,
    RING = Object.keys(NT).filter(t => !NT[t].loose),
    TEAM = 4,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    // (its own name, where it has been given one)
    a1 = n => (/^[AEIOU]/.test(n) ? "an " : "a ") + n,
    nm = m => (typeof m.name === "string" && m.name.slice(0, 14)) || D[m.k].name;
  const stat = (m, i) => Math.floor((D[m.k].is[i] * (m.lv + 4)) / 28) + 5,
    most = m => Math.floor((D[m.k].is[0] * (m.lv + 6)) / 26) + 12,
    odds = (t, on) => {
      if (NT[t] && (NT[t].loose || NT[on].loose)) return 1.3;
      const a = RING.indexOf(t),
        b = RING.indexOf(on);
      return a < 0 ? 1 : (a + 1) % 6 === b ? 1.6 : (b + 1) % 6 === a ? 0.65 : 1;
    },
    bent = v => (v >= 0 ? 1 + v * 0.4 : 1 / (1 - v * 0.4)),
    bend = (s, k, by) => {
      const was = s.st[k];
      s.st[k] = clamp(was + by, -3, 3);
      return s.st[k] !== was;
    },
    fighter = (mon, hp = most(mon)) => ({
      mon,
      most: most(mon),
      hp,
      st: { hit: 0, guard: 0, quick: 0, aim: 0 },
      sleep: 0,
    }),
    speed = (s, roll) => stat(s.mon, 3) * bent(s.st.quick) * (0.95 + 0.1 * roll());
  // ---- knacks
  const KN = BUGDATA.knacks,
    knack = s => (KN[D[s.mon.k].knack] ? D[s.mon.k].knack : ""),
    has = (s, k) => knack(s) === k,
    // what does it good (twice: then it has had enough, and it is a move like any other)
    EATS = { nectar: "leaf", sunny: "glow", updraft: "wing", anvil: "horn" },
    TOUCH = ["ram", "toss", "spin", "drop", "bite"],
    touches = m => MV[m].p > 0 && TOUCH.includes(MV[m].how),
    eats = (o, m) => !!MV[m].t && MV[m].how !== "self" && EATS[knack(o)] === MV[m].t && (o.drunk || 0) < 2,
    // all that a move is multiplied by, but for the soft spot and luck
    mult = (s, o, m) => {
      const v = MV[m],
        own = v.t && v.t === D[s.mon.k].t;
      if (eats(o, m)) return 0;
      let k = odds(v.t, D[o.mon.k].t);
      if (k > 1 && has(o, "crust")) k *= 0.75;
      if (own) k *= (has(s, "purist") ? 1.5 : 1.25) * (has(s, "corner") && s.hp < s.most / 3 ? 1.5 : 1);
      if (has(o, "downy") && touches(m)) k *= 0.67;
      if (v.t && v.t === s.land) k *= 1.2;
      if (s.last && has(s, "heavy")) k *= 1.3;
      return k;
    },
    base = (s, o, m) =>
      (((2 * s.mon.lv) / 5 + 2) * MV[m].p * (stat(s.mon, 1) * bent(s.st.hit))) /
        (stat(o.mon, 2) * bent(o.st.guard)) /
        24 +
      2,
    hurt = (s, o, m, crit, roll) =>
      Math.max(1, Math.round(base(s, o, m) * mult(s, o, m) * (crit ? 1.5 : 1) * (0.88 + 0.12 * roll()))),
    lands = (s, o, m) =>
      MV[m].how === "self" || has(s, "eye")
        ? 100
        : Math.min(100, MV[m].a * bent(s.st.aim) * (has(o, "lucky") ? 0.88 : 1)),
    // what one may expect of a move, for whoever chooses: {lo, hi: how much of all its strength that takes, as parts of one, x: how well it goes with who is there (0: does it good), aim: out of a hundred}
    guess = (s, o, m) => {
      const v = MV[m],
        x = v.p ? odds(v.t, D[o.mon.k].t) : 1;
      if (eats(o, m)) return { lo: 0, hi: 0, x: 0, aim: 100 };
      if (!v.p) return { lo: 0, hi: 0, x: 1, aim: Math.round(lands(s, o, m)) };
      const one = base(s, o, m) * mult(s, o, m),
        n = v.n ? (has(s, "family") ? [v.n, v.n] : [2, v.n]) : [1, 1];
      return {
        lo: (Math.round(one * 0.88) * n[0]) / o.most,
        hi: (Math.round(one) * n[1]) / o.most,
        x,
        aim: Math.round(lands(s, o, m)),
      };
    };
  // as s turns up, with o there already or turning up as well
  function* greets(s, o) {
    if (has(s, "loom") && o && o.hp > 0) {
      yield { a: "knack", s };
      if (has(o, "calm")) yield { a: "calm", s: o };
      else if (bend(o, "hit", -1)) yield { a: "bent", s: o, k: "hit", by: -1 };
    }
    if (has(s, "early") && bend(s, "quick", 1)) {
      yield { a: "knack", s };
      yield { a: "bent", s, k: "quick", by: 1 };
    }
  }
  // when both have had their turn
  function* rounds(s) {
    if (s.hp <= 0) return;
    if (has(s, "sap") && s.hp < s.most) {
      yield { a: "knack", s };
      s.hp = Math.min(s.most, s.hp + Math.ceil(s.most / 14));
      yield { a: "better", s };
    }
    if (has(s, "wound") && s.st.quick < 3) {
      bend(s, "quick", 1);
      yield { a: "knack", s };
      yield { a: "bent", s, k: "quick", by: 1 };
    }
  }
  // what is left of its strength when it is taken back
  const leaves = s => (s.hp > 0 && has(s, "catnap") ? Math.min(s.most, s.hp + Math.ceil(s.most / 3)) : s.hp),
    // whether a is quicker than b. The dice fall for a first
    before = (a, am, b, bm, roll) => {
      const trick = (s, m) => (m && !MV[m].p && has(s, "cheeky") ? 1 : 0),
        qa = speed(a, roll),
        qb = speed(b, roll),
        by = trick(a, am) - trick(b, bm),
        first = by ? by > 0 : qa >= qb;
      a.last = !first;
      b.last = first;
      return first;
    };

  // ---- one move of s against o, step by step: what is given out has just happened, but for a blow, which lands when whoever shows it calls land(), or else when the next step is asked for. The dice fall in the order of the steps, on every page alike
  function* strike(s, o, m, roll) {
    const v = MV[m];
    if (s.sleep) {
      s.sleep--;
      if (s.sleep > 0) return void (yield { a: "asleep", s });
      yield { a: "woke", s };
    }
    yield { a: "goes", s, m };
    if (v.how !== "self" && roll() * 100 > lands(s, o, m)) return void (yield { a: "missed", s, o });
    if (eats(o, m)) {
      yield { a: "knack", s: o };
      o.drunk = (o.drunk || 0) + 1;
      o.hp = Math.min(o.most, o.hp + Math.ceil(o.most / 4));
      return void (yield { a: "drinks", s: o, m });
    }
    const times = v.n ? (roll() < 0.5 && !has(s, "family") ? 2 : v.n) : 1,
      crit = !!v.p && roll() < (has(s, "eye") ? 0.2 : 0.07);
    let done = 0,
      held = false;
    for (let i = 0; i < times && o.hp > 0; i++) {
      let open = true;
      const land = () => {
        if (!open || !v.p) return;
        open = false;
        let h = Math.min(o.hp, hurt(s, o, m, crit, roll));
        if (h >= o.hp && o.hp === o.most && o.most > 1 && has(o, "grit")) {
          h = o.hp - 1;
          held = true;
        }
        o.hp -= h;
        done += h;
      };
      yield { a: "blow", s, o, m, crit, land };
      land();
    }
    if (v.p) {
      if (times > 1) yield { a: "times", n: times };
      if (crit) yield { a: "crit" };
      const e = odds(v.t, D[o.mon.k].t);
      if (e !== 1) yield { a: e > 1 ? "strong" : "weak", m, o };
      if (held) {
        yield { a: "knack", s: o };
        yield { a: "holds", s: o };
      }
      if (touches(m) && o.hp > 0) {
        if (has(o, "prick") && s.hp > 1) {
          yield { a: "knack", s: o };
          s.hp = Math.max(1, s.hp - Math.ceil(s.most / 10));
          yield { a: "ouch", s };
        }
        if (has(o, "dust") && !s.sleep && roll() < 0.25) {
          yield { a: "knack", s: o };
          if (has(s, "wake")) {
            yield { a: "knack", s };
            yield { a: "awake", s };
          } else {
            s.sleep = 2;
            yield { a: "sleeps", s };
          }
        }
      }
      if (o.hp <= 0 && has(s, "glee") && bend(s, "hit", 1)) {
        yield { a: "knack", s };
        yield { a: "bent", s, k: "hit", by: 1 };
      }
    }
    const w = v.more;
    if (!w) return;
    // (a trick on somebody who gives it back)
    if (!v.p && (w.foe || w.sleep) && has(o, "mirror")) {
      yield { a: "knack", s: o };
      o = s;
    }
    if (w.drink) s.hp = Math.min(s.most, s.hp + Math.ceil(done * w.drink));
    if (w.heal) {
      s.hp = Math.min(s.most, s.hp + Math.ceil(s.most * w.heal));
      yield { a: "better", s };
    }
    if (w.sleep && o.hp > 0) {
      if (o.sleep) yield { a: "already" };
      else if (has(o, "wake")) {
        yield { a: "knack", s: o };
        yield { a: "awake", s: o };
      } else {
        o.sleep = 2 + Math.floor(roll() * 2);
        yield { a: "sleeps", s: o };
      }
    }
    const who = w.me ? s : o,
      k = w.me || w.foe;
    if (w.foe && w.by < 0 && who !== s && has(who, "calm") && (o.hp > 0 || !v.p)) {
      yield { a: "knack", s: who };
      return void (yield { a: "calm", s: who });
    }
    if (k) yield bend(who, k, w.by) ? { a: "bent", s: who, k, by: w.by } : { a: "stuck", s: who };
  }
  const NOUN = { hit: "hits harder", guard: "is better guarded", quick: "is quicker", aim: "sees better" },
    LESS = { hit: "hits softer", guard: "is less guarded", quick: "is slower", aim: "can't see straight" },
    SAYS = {
      asleep: q => nm(q.s.mon) + " is fast asleep.",
      woke: q => nm(q.s.mon) + " woke up!",
      goes: q => nm(q.s.mon) + ": " + MV[q.m].name + "!",
      missed: q => "Missed! " + nm(q.o.mon) + " wasn't there any more.",
      blow: () => "",
      times: q => q.n + " times!",
      crit: () => "Right on the soft spot!",
      strong: q =>
        (NT[D[q.o.mon.k].t].loose ? "" : NT[MV[q.m].t].name + " " + NT[MV[q.m].t].why + ". ") + "That really hurt!",
      weak: () => "It hardly noticed.",
      better: q => nm(q.s.mon) + " feels better.",
      already: () => "It is asleep already.",
      sleeps: q => nm(q.s.mon) + " fell asleep.",
      bent: q => nm(q.s.mon) + " " + (q.by > 0 ? NOUN : LESS)[q.k] + " now.",
      stuck: q => nm(q.s.mon) + " can't go further that way.",
      knack: q => nm(q.s.mon) + ": " + KN[knack(q.s)].name + "!",
      drinks: q => nm(q.s.mon) + " likes that, and feels better for it.",
      holds: q => nm(q.s.mon) + " is still standing. Just.",
      ouch: q => nm(q.s.mon) + " got pricked.",
      awake: q => nm(q.s.mon) + " isn't tired in the least.",
      calm: q => nm(q.s.mon) + " doesn't mind at all.",
    };
  // what somebody nobody plays would do: what would hurt most, mostly
  const picks = (s, o, roll) => {
    const L = s.mon.m.map(m => [
      m,
      MV[m].p
        ? MV[m].p * (MV[m].n ? 2.4 : 1) * Math.max(0.02, mult(s, o, m))
        : eats(o, m) ||
            ((MV[m].more.foe || MV[m].more.sleep) && (has(o, "mirror") || (MV[m].more.foe && has(o, "calm"))))
          ? 1
          : MV[m].more.sleep
            ? o.sleep || has(o, "wake")
              ? 2
              : 45
            : MV[m].more.heal
              ? s.hp < s.most * 0.5
                ? 70
                : 1
              : 26,
    ]);
    let r = roll() * L.reduce((a, q) => a + q[1] ** 1.5, 0);
    for (const [m, w] of L) if ((r -= w ** 1.5) <= 0) return m;
    return L[0][0];
  };
  // what it holds, if it is time for that: eaten, and what comes of it as soon as swallow() is called. {food, swallow, says}; or null
  const bite = s => {
    const f = s.mon.holds;
    if (!f || s.hp <= 0) return null;
    const q = SNACKS.effect(s.mon.k, f);
    if (q.wake ? !s.sleep : s.hp > s.most / 2) return null;
    delete s.mon.holds;
    return {
      food: f,
      swallow: () => {
        if (q.wake) s.sleep = 0;
        if (q.heal) s.hp = Math.min(s.most, s.hp + Math.ceil(s.most * q.heal));
        if (q.up) bend(s, q.up, q.by);
      },
      says: nm(s.mon) + (q.wake ? " is wide awake." : q.up ? " " + NOUN[q.up] + " now." : " feels better."),
    };
  };
  // how likely a jar holds o. lead: of whoever stands before it; well: how well it was put down, 0.8 crooked, 1.15 nicely, 1.5 perfectly
  const holds = (o, lead, well) =>
      clamp(
        (0.98 - 0.72 * (o.hp / o.most)) *
          well *
          (o.sleep ? 1.4 : 1) *
          (o.fed || 1) *
          clamp(1 + (lead - o.mon.lv) * 0.05, 0.5, 1.4) *
          clamp(0.62 + D[o.mon.k].often * 0.14, 0.66, 1.1),
        0.06,
        0.97,
      ),
    // what one learns from having got the better of a critter of that level
    worth = (lv, wild, out, share = 1, more = 1) =>
      Math.round((14 + lv * 9) * (wild ? 1 : 1.35) * (out ? 1 : 0.5) * share * more);

  // ---- learnt, with nobody there to ask: a fifth move takes the place of the oldest. What came of it, in words
  const raise = (m, n) => {
    const out = [];
    m.xp += n;
    while (m.lv < CRITTERS.TOP && m.xp >= CRITTERS.next(m)) {
      m.xp -= CRITTERS.next(m);
      m.lv++;
      out.push(nm(m) + " is level " + m.lv + "!");
      const learn = L => {
        for (const v of L)
          if (!m.m.includes(v)) {
            m.m = [...m.m, v].slice(-CRITTERS.MOVE);
            out.push(nm(m) + " learnt " + MV[v].name + ".");
          }
      };
      learn(D[m.k].learns.filter(q => q[0] === m.lv).map(q => q[1]));
      const g = D[m.k].grows;
      if (g && m.lv >= g[1]) {
        const was = nm(m);
        m.k = g[0];
        out.push(was + " grew into " + a1(D[m.k].name) + ".");
        learn(
          CRITTERS.can(m.k, m.lv)
            .filter(v => !m.m.includes(v))
            .slice(0, CRITTERS.MOVE - m.m.length),
        );
        learn(D[m.k].learns.filter(q => q[0] === m.lv).map(q => q[1]));
      }
    }
    return out;
  };

  // ---- a whole battle in words. team: whoever's it is; wild: one critter, or foes: a team that plays by itself, and who they are.
  // {can(): what may be done now, each {do, say}; act(do): what came of it, line by line, or null if that can't be done; view(): how things stand; over: "" | won | lost | left | caught | gone}
  const bout = ({ team, wild, foes, who = "The other side", on = "", roll = CHANCE.of("battle").roll }) => {
    const mine = team.slice(0, TEAM),
      L = wild ? [wild] : foes.slice(0, TEAM),
      hp = new Map(mine.map(m => [m, most(m)])),
      used = new Set([mine[0]]);
    const land = (BUGDATA.grounds[on] || {}).t || "",
      stands = (m, h) => Object.assign(fighter(m, h), { land }),
      told = (out, G) => {
        for (const q of G) if (SAYS[q.a](q)) out.push(SAYS[q.a](q));
      },
      pre = []; // (what their knacks did as they turned up: said with the first answer)
    let me = stands(mine[0]),
      foe = stands(L[0]),
      at = 0,
      jars = 0,
      over = "";
    told(pre, greets(me, foe));
    told(pre, greets(foe, me));
    const ready = m => m !== me.mon && hp.get(m) > 0;
    const can = () => {
      if (over) return [];
      const swap = mine
        .filter(ready)
        .map(m => ({ do: "swap " + m.id, say: nm(m) + ", level " + m.lv + ", goes instead" }));
      // (whoever has no more strength has to be followed by another)
      if (me.hp <= 0) return swap;
      return [
        ...me.mon.m.map(m => ({
          do: "move " + m,
          say:
            MV[m].name +
            ": " +
            MV[m].say +
            (eats(foe, m)
              ? ", does the other good"
              : MV[m].p
                ? [", weak here", "", ", strong here"][Math.sign(odds(MV[m].t, D[foe.mon.k].t) - 1) + 1] +
                  ", takes about " +
                  Math.round(guess(me, foe, m).hi * 100) +
                  "%"
                : ""),
        })),
        ...swap,
        ...(wild ? [{ do: "jar", say: "try to catch it" }] : []),
        { do: "leave", say: wild ? "tiptoe off" : "call it a day" },
      ];
    };
    const act = todo => {
      if (!can().some(q => q.do === todo)) return null;
      const out = pre.splice(0),
        [a, w] = todo.split(" "),
        turn = (s, o, m) => {
          for (const q of strike(s, o, m, roll)) if (SAYS[q.a](q)) out.push(SAYS[q.a](q));
        },
        learns = share => {
          for (const m of mine) out.push(...raise(m, worth(foe.mon.lv, !!wild, used.has(m), share)));
        },
        // (its strength is what it was, and no more if it has grown)
        keep = () => hp.set(me.mon, me.hp),
        ends = (how, t) => {
          over = how;
          out.push(t);
          return out;
        };
      if (a === "leave") return ends("left", wild ? "You tiptoe off." : "You call it a day. No hard feelings.");
      if (a === "swap") {
        const must = me.hp <= 0;
        me.hp = leaves(me);
        keep();
        const m = mine.find(m => m.id === w);
        me = stands(m, hp.get(m));
        used.add(m);
        out.push("Off you go, " + nm(m) + "!");
        told(out, greets(me, foe));
        if (must) return out;
      }
      if (a === "jar") {
        jars++;
        if (roll() < holds(foe, me.mon.lv, 1.15)) {
          learns(0.7);
          return ends("caught", "Got it! " + nm(foe.mon) + ", level " + foe.mon.lv + ".");
        }
        out.push("The jar didn't hold. Out again!");
        if (jars > 1 && roll() < 0.14) return ends("gone", nm(foe.mon) + " has had enough of jars, and is off.");
      }
      const his = picks(foe, me, roll),
        first = before(me, a === "move" ? w : "", foe, his, roll),
        order = [...(a === "move" ? [[me, foe, w]] : []), [foe, me, his]];
      if (!first) order.reverse();
      for (const [s, o, m] of order) if (s.hp > 0 && o.hp > 0) turn(s, o, m);
      if (me.hp > 0 && foe.hp > 0) for (const s of [me, foe]) told(out, rounds(s));
      if (foe.hp > 0) {
        const f = me.mon.holds && bite(me);
        if (f) {
          f.swallow();
          out.push(nm(me.mon) + " eats the " + SNACKS.name(f.food) + " it was holding.", f.says);
        }
      }
      keep();
      if (foe.hp <= 0) {
        out.push(nm(foe.mon) + " has had enough.");
        const was = me.most;
        learns(1);
        me.most = most(me.mon);
        me.hp = Math.min(me.most, me.hp + Math.max(0, me.most - was));
        keep();
        if (++at >= L.length) return ends("won", "You won, you and " + nm(me.mon) + "!");
        foe = stands(L[at]);
        out.push(who + " tips out " + nm(foe.mon) + ", level " + foe.mon.lv + ".");
        if (me.hp > 0) told(out, greets(foe, me));
      }
      if (me.hp <= 0) {
        out.push(nm(me.mon) + " needs a rest.");
        if (!mine.some(ready))
          return ends("lost", "All of yours are resting. " + (wild ? "It got away." : who + " won this one."));
      }
      return out;
    };
    const line = s =>
      nm(s.mon) +
      ", level " +
      s.mon.lv +
      ", " +
      D[s.mon.k].t +
      (knack(s) ? ", knack " + KN[knack(s)].name + " (" + KN[knack(s)].say.toLowerCase() + ")" : "") +
      ", health " +
      s.hp +
      " of " +
      s.most +
      (s.sleep ? ", asleep" : "");
    return {
      can,
      act,
      // (whose pack may be taken out in the middle of it: then it can't go on)
      sound: () => [...mine, ...L].every(m => Object.hasOwn(D, m.k) && m.m.every(v => Object.hasOwn(MV, v))),
      view: () => "Yours: " + line(me) + ". Against: " + line(foe) + ".",
      get over() {
        return over;
      },
    };
  };
  // ---- a battle between two teams that is looked at on another page: worked out here as bugs.js does it there (`bout`, with a peer), out of what both have chosen and the same dice in the same order. team: whoever's page that is; foes: the others; first: whether the dice are thrown for `team` first.
  // {state: {team, foes, hp, fhp, me, foe}, says(mine, a, n, w): what one of them has chosen, "do" or "next", counted as there; over: "" | won | lost | left | gone | cut, for `team`}
  const match = ({ team, foes, dice, first }) => {
    const roll = () => {
        dice = (Math.imul(dice ^ (dice >>> 15), 2246822519) + 1013904223) >>> 0;
        return ((dice ^ (dice >>> 13)) >>> 0) / 4294967296;
      },
      land = (BUGDATA.grounds.table || {}).t || "",
      stands = (m, h) => Object.assign(fighter(m, h), { land }),
      run = G => {
        for (const q of G) if (q.land) q.land();
      },
      box = new Map(),
      S = {
        team,
        foes,
        hp: new Map(team.map(m => [m, most(m)])),
        fhp: new Map(foes.map(m => [m, most(m)])),
        me: stands(team[0]),
        foe: stands(foes[0]),
      },
      key = (mine, a, n) => (mine ? "me " : "foe ") + a + n,
      // one of them goes in, and whoever was there is taken back
      goesIn = (mine, i) => {
        const [k, L, hp] = mine ? ["me", team, S.hp] : ["foe", foes, S.fhp],
          m = L[i];
        if (!m || m === S[k].mon || !(hp.get(m) > 0)) return false;
        if (S[k].hp > 0) hp.set(S[k].mon, leaves(S[k]));
        S[k] = stands(m, hp.get(m));
        run(greets(S[k], S[mine ? "foe" : "me"]));
        return true;
      };
    let over = "",
      turn = 0,
      falln = 0;
    for (const [a, b] of first ? [[S.me, S.foe], [S.foe, S.me]] : [[S.foe, S.me], [S.me, S.foe]]) run(greets(a, b)); // prettier-ignore
    // as far as it goes with what has been chosen
    const goes = () => {
      while (!over) {
        // (whoever has fallen is followed by another first)
        const down = S.foe.hp <= 0 ? "foe" : S.me.hp <= 0 ? "me" : "";
        if (down) {
          const k = key(down === "me", "next", falln);
          if (!box.has(k)) return;
          falln++;
          if (!goesIn(down === "me", box.get(k)[0])) over = "cut";
          continue;
        }
        const mine = box.get(key(true, "do", turn)),
          its = box.get(key(false, "do", turn));
        if (mine && mine[0] === "go") return void (over = "left");
        if (!mine || !its) return;
        if (its[0] === "go") return void (over = "won");
        if ([[mine, S.me], [its, S.foe]].some(([w, s]) => w[0] === "move" && !s.mon.m.includes(w[1]))) return void (over = "cut"); // prettier-ignore
        turn++;
        S.hp.set(S.me.mon, S.me.hp);
        S.fhp.set(S.foe.mon, S.foe.hp);
        for (const q of first ? [true, false] : [false, true]) {
          const w = q ? mine : its;
          if (w[0] === "swap" && !goesIn(q, w[1])) return void (over = "cut");
        }
        const mv = mine[0] === "move" && mine[1],
          fm = its[0] === "move" && its[1],
          meFirst = first ? before(S.me, mv, S.foe, fm, roll) : !before(S.foe, fm, S.me, mv, roll),
          order = [
            [S.me, S.foe, mv],
            [S.foe, S.me, fm],
          ].filter(q => q[2]);
        if (!meFirst) order.reverse();
        for (const [s, o, m] of order) if (s.hp > 0 && o.hp > 0) run(strike(s, o, m, roll));
        if (S.me.hp > 0 && S.foe.hp > 0) for (const s of first ? [S.me, S.foe] : [S.foe, S.me]) run(rounds(s));
        S.hp.set(S.me.mon, S.me.hp);
        S.fhp.set(S.foe.mon, S.foe.hp);
        if (!foes.some(m => S.fhp.get(m) > 0)) over = "won";
        else if (!team.some(m => S.hp.get(m) > 0)) over = "lost";
      }
    };
    return {
      state: S,
      says: (mine, a, n, w) => {
        // (whoever plays there may leave while they wait, and says so with a number they have used)
        if (mine && w[0] === "go" && !over) over = "left";
        const k = key(mine, a, n);
        if (!box.has(k)) box.set(k, w);
        goes();
      },
      gone: () => (over = over || "gone"),
      get over() {
        return over;
      },
    };
  };
  return {
    TEAM,
    nm,
    a1,
    match,
    stat,
    most,
    odds,
    fighter,
    speed,
    knack,
    eats,
    guess,
    greets,
    rounds,
    leaves,
    before,
    strike,
    says: q => SAYS[q.a](q),
    picks,
    bite,
    holds,
    worth,
    raise,
    bout,
  };
})();
