// The rules of a bug battle: what the numbers are, what a move does, who is quicker, how well a jar holds, what is learnt from it. No page, no picture and no clock, and chance is handed in, so that the table (bugs.js), two pages that roll the same dice, and an agent who only reads and writes (keepers.js) all play by the very same. The bugs and their moves are bugdata.js, what one of them is critters.js, what they hold snacks.js. Author: Cog, out of wingnut's bugs.js.
//
//   somebody who fights   {mon: a critter, most, hp, st: {hit, guard, quick, aim}, sleep}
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
  const hurt = (s, o, m, crit, roll) => {
    const v = MV[m],
      base =
        ((((2 * s.mon.lv) / 5 + 2) * v.p * (stat(s.mon, 1) * bent(s.st.hit))) /
          (stat(o.mon, 2) * bent(o.st.guard)) /
          24 +
          2) *
        (v.t && v.t === D[s.mon.k].t ? 1.25 : 1);
    return Math.max(1, Math.round(base * odds(v.t, D[o.mon.k].t) * (crit ? 1.5 : 1) * (0.88 + 0.12 * roll())));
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
    if (v.how !== "self" && roll() * 100 > v.a * bent(s.st.aim)) return void (yield { a: "missed", s, o });
    const times = v.n ? (roll() < 0.5 ? 2 : v.n) : 1,
      crit = !!v.p && roll() < 0.07;
    let done = 0;
    for (let i = 0; i < times && o.hp > 0; i++) {
      let open = true;
      const land = () => {
        if (!open || !v.p) return;
        open = false;
        const h = Math.min(o.hp, hurt(s, o, m, crit, roll));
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
    }
    const w = v.more;
    if (!w) return;
    if (w.drink) s.hp = Math.min(s.most, s.hp + Math.ceil(done * w.drink));
    if (w.heal) {
      s.hp = Math.min(s.most, s.hp + Math.ceil(s.most * w.heal));
      yield { a: "better", s };
    }
    if (w.sleep && o.hp > 0) {
      if (o.sleep) yield { a: "already" };
      else {
        o.sleep = 2 + Math.floor(roll() * 2);
        yield { a: "sleeps", s: o };
      }
    }
    const who = w.me ? s : o,
      k = w.me || w.foe;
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
    };
  // what somebody nobody plays would do: what would hurt most, mostly
  const picks = (s, o, roll) => {
    const L = s.mon.m.map(m => [
      m,
      MV[m].p
        ? MV[m].p * (MV[m].n ? 2.4 : 1) * odds(MV[m].t, D[o.mon.k].t) * (MV[m].t === D[s.mon.k].t ? 1.25 : 1)
        : MV[m].more.sleep
          ? o.sleep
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
  const bout = ({ team, wild, foes, who = "The other side", roll = Math.random }) => {
    const mine = team.slice(0, TEAM),
      L = wild ? [wild] : foes.slice(0, TEAM),
      hp = new Map(mine.map(m => [m, most(m)])),
      used = new Set([mine[0]]);
    let me = fighter(mine[0]),
      foe = fighter(L[0]),
      at = 0,
      jars = 0,
      over = "";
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
            (MV[m].p ? [", weak here", "", ", strong here"][Math.sign(odds(MV[m].t, D[foe.mon.k].t) - 1) + 1] : ""),
        })),
        ...swap,
        ...(wild ? [{ do: "jar", say: "try to catch it" }] : []),
        { do: "leave", say: wild ? "tiptoe off" : "call it a day" },
      ];
    };
    const act = todo => {
      if (!can().some(q => q.do === todo)) return null;
      const out = [],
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
        keep();
        const m = mine.find(m => m.id === w);
        me = fighter(m, hp.get(m));
        used.add(m);
        out.push("Off you go, " + nm(m) + "!");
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
        first = speed(me, roll) >= speed(foe, roll),
        order = [...(a === "move" ? [[me, foe, w]] : []), [foe, me, his]];
      if (!first) order.reverse();
      for (const [s, o, m] of order) if (s.hp > 0 && o.hp > 0) turn(s, o, m);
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
        foe = fighter(L[at]);
        out.push(who + " tips out " + nm(foe.mon) + ", level " + foe.mon.lv + ".");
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
  return {
    TEAM,
    nm,
    a1,
    stat,
    most,
    odds,
    fighter,
    speed,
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
