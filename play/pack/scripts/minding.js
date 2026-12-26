// A battle between whoever plays and one who lives here and for whom an agent thinks (seat.js), and all an agent does with critters put together in words. What it has, catches and plays with others is keepers.js.
// The battle is the one friends have from two pages (bugs.js, `meets`), only that nobody is on the other page: BUGS is told that somebody is over, `people`, and what it would send them comes here, `tell`. So the player's page works out the battle, and the agent only ever says which move, or who goes in.
// MINDING.tells(id, body) says how things stand and what can be done, one "- line" each; .act(id, body, line) does one of those, {ok, text}. isles.js calls start, seat.js the rest. Author: Cog.
"use strict";
const MINDING = (() => {
  const ME = "mind:",
    FAR = 90, // (how near the player, for a battle, and how far it sees wild ones)
    LATE = 30000, // (how long a player waits for a move before one is made for it)
    AGAIN = 60000, // (and how long it leaves a player alone who said no)
    { bugs: D, moves: MV, natures: NT } = BUGDATA,
    { nm, TEAM } = DUEL,
    at = new Map(), // id: how it is with the player {asked, waits, on, B, dice, said, told, falls, since, left, end}
    nap = ms => new Promise(ok => setTimeout(ok, ms));
  let H = null,
    A = null,
    going = null;
  const nature = t => (NT[t] ? NT[t].name : "no nature"),
    line = m => nm(m) + ", " + nature(D[m.k].t) + ", level " + m.lv;

  // ---- a battle with whoever plays
  const X = id => {
      if (!at.has(id)) at.set(id, { said: 0, told: 0, end: "" });
      return at.get(id);
    },
    carry = id =>
      KEEPERS.book(id)
        .team.slice(0, TEAM)
        .map(m => ({ k: m.k, lv: Math.min(m.lv, CRITTERS.TOP), m: m.m.slice(0, 4), ...(m.s ? { s: 1 } : null) })),
    say = (id, m) => BUGS.heard(ME + id, m),
    begins = (id, dice) =>
      Object.assign(X(id), {
        asked: false,
        waits: false,
        on: true,
        B: null,
        dice,
        said: 0,
        told: 0,
        falls: 0,
        fell: null,
        since: 0,
        late: 0,
        left: false,
        end: "",
      }),
    // what BUGS would have sent to somebody's page
    tell = (to, m) => {
      const id = to.slice(ME.length),
        x = X(id);
      if (m.a === "ask") {
        // (BUGS is still busy asking, so the answer comes a moment later)
        if (x.on || KEEPERS.busy(id)) return void setTimeout(() => say(id, { a: "no", why: "busy" }));
        x.asked = true;
        x.till = performance.now() + 45000;
        H.hint(id, "asks you to battle, critters against critters. Answer with critters: yes or no.");
      } else if (m.a === "yes") begins(id, m.dice);
      else if (m.a === "no") {
        if (x.waits) {
          x.again = performance.now() + AGAIN;
          x.end =
            m.why === "none"
              ? "They have no critters yet."
              : m.why === "busy"
                ? "They are in the middle of something."
                : "They don't want to just now.";
        }
        x.asked = x.waits = false;
      } else if (m.a === "do") x.told = m.n + 1;
      // (whoever falls, on either side, is counted together, as BUGS does)
      else if (m.a === "next") x.falls = m.n + 1;
    },
    people = () =>
      [
        ...H.held().filter(
          b =>
            b !== going &&
            (Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < FAR || (at.has(b.name) && at.get(b.name).on)),
        ),
        ...(going ? [going] : []),
      ].map(b => ({ id: ME + b.name, name: H.title(b.name), as: b.name })),
    alive = (L, hp) => L.filter(m => hp.get(m) > 0),
    // what it has to say now: "do", "next", or nothing
    due = x => {
      const B = x.B;
      if (!x.on || !B || BUGS.state !== B || !B.asking || !B.ui || !B.foe || !B.me) return "";
      if (B.foe.hp <= 0) return x.fell !== B.foe && alive(B.foes, B.fhp).length ? "next" : "";
      return !x.left && B.me.hp > 0 && x.said <= x.told ? "do" : "";
    },
    acts = (id, x, w) => {
      if (due(x) === "next") {
        x.fell = x.B.foe;
        say(id, { a: "next", n: x.falls++, w: [w[1]] });
      } else say(id, { a: "do", n: x.said++, w });
      x.since = 0;
    },
    first = x => x.B.foes.findIndex(m => x.B.fhp.get(m) > 0),
    // it has had enough. What it has said already still holds, and one that has fallen is still followed by another: only then do they ask for its next word, which is this one. (Said again and again, for before the table is laid nobody hears it)
    leaves = (id, x) => {
      if (due(x) === "next") acts(id, x, ["swap", first(x)]);
      say(id, { a: "do", n: x.said, w: ["go"] });
    },
    over = (id, x) => {
      const B = x.B;
      x.on = false;
      x.B = null;
      if (!B || !B.foes || !B.fhp) return void (x.end = "The battle was called off.");
      const lost = !alive(B.foes, B.fhp).length,
        won = !lost && !alive(B.team, B.hp).length;
      if (!lost && !won) return void (x.end = "The battle was broken off. No hard feelings.");
      const lv = B.team[0].lv,
        L = KEEPERS.book(id)
          .team.slice(0, TEAM)
          .flatMap(m => DUEL.raise(m, Math.round((14 + Math.min(lv, m.lv) * 9) * (won ? 1.6 : 0.9))));
      H.keep();
      x.end = [won ? "You won!" : "You lost this one.", "Yours have learnt something from it.", ...L].join(" ");
    };
  const tick = () => {
    for (const [id, x] of at) {
      const now = performance.now();
      if (x.asked && now > x.till) {
        x.asked = false;
        say(id, { a: "no", why: "late" });
      }
      if (x.waits && now > x.till) {
        x.waits = false;
        x.again = now + AGAIN;
        x.end = "They didn't answer.";
        say(id, { a: "no", why: "late" });
      }
      if (!x.on) continue;
      if (!x.B) {
        // (the table is laid while the picture is shut)
        // (another battle, with a friend who was quicker, has other dice)
        if (BUGS.state && BUGS.state.foes && BUGS.state.dice === x.dice) x.B = BUGS.state;
        else if (!x.since) x.since = now;
        else if (now - x.since > 20000) over(id, x);
        if (x.B) x.since = 0;
        continue;
      }
      if (BUGS.state !== x.B) {
        over(id, x);
        continue;
      }
      if (x.left) {
        leaves(id, x);
        continue;
      }
      const d = due(x);
      if (!d) x.since = 0;
      else if (!x.since) x.since = now;
      else if (now - x.since > LATE) {
        // (nobody is kept waiting for ever, and after three times it is over)
        if (++x.late > 3) x.left = true;
        else acts(id, x, d === "next" ? ["swap", first(x)] : ["move", x.B.foe.mon.m[0]]);
      }
    }
  };

  // ---- in words
  const part = s => "health " + Math.max(1, Math.round((100 * s.hp) / s.most)) + "%" + (s.sleep ? ", asleep" : ""),
    can = x => {
      const B = x.B,
        d = due(x);
      if (x.left) return [];
      if (!d) return [["leave", "call it a day"]];
      return [
        ...(d === "do"
          ? B.foe.mon.m.map(m => [
              "move " + m,
              MV[m].name + ": " + MV[m].say + (MV[m].t ? " " + nature(MV[m].t) + "." : ""),
              ["move", m],
            ])
          : []),
        ...B.foes
          .map((m, i) => [m, i])
          .filter(([m]) => m !== B.foe.mon && B.fhp.get(m) > 0)
          .map(([m, i]) => ["swap " + (i + 1), line(m) + ", goes instead", ["swap", i]]),
        ["leave", "call it a day"],
      ];
    },
    // what it can do about the player, out of a battle
    asks = (id, x) =>
      x.asked
        ? [
            ["yes", "battle whoever plays here, who has asked you"],
            ["no", "not now"],
          ]
        : x.waits || KEEPERS.busy(id) || BUGS.asked() || !people().some(p => p.id === ME + id)
          ? []
          : [["battle", "ask whoever plays here to a battle"]],
    list = L => L.map(([a, b]) => "- " + a + " (" + b + ")"),
    battle = x => {
      const B = x.B,
        o = ["You are in a battle with whoever plays here."];
      if (x.left) return "You have called it a day. The battle ends as soon as they see that.";
      if (B && B.me && B.me.hp > 0)
        o.push("Theirs: " + nm({ k: B.me.mon.k }) + ", " + nature(D[B.me.mon.k].t) + ", " + part(B.me) + ".");
      if (B && B.foe && B.foe.hp > 0) o.push("Yours: " + line(B.foe.mon) + ", " + part(B.foe) + ".");
      o.push(
        due(x) === "next" ? "Yours is down. Who goes in?" : due(x) ? "It is your turn." : "It is not your turn yet.",
      );
      return [...o, "You can:", ...list(can(x))].join("\n");
    },
    tells = (id, b) => {
      const x = X(id);
      if (x.on) return battle(x);
      const o = x.end ? [x.end] : [];
      x.end = "";
      if (x.asked) o.push("Whoever plays here asks you to battle: yes or no?");
      if (x.waits) o.push("You have asked them to battle, and they haven't answered yet.");
      if (!KEEPERS.busy(id)) {
        const L = BUGS.wild
          .filter(w => Math.hypot(w.b.x - b.x, w.b.z - b.z) < FAR)
          .slice(0, 5)
          .map(w => D[w.k].name + " at " + Math.round(w.b.x) + "," + Math.round(w.b.z));
        o.push(
          L.length
            ? "Wild ones about: " + L.join("; ") + "."
            : "No wild ones about. They turn up round whoever plays here.",
        );
      }
      return [...o, KEEPERS.look(id, b), ...list(asks(id, x))].join("\n");
    };
  // until there is something for it to decide, or nothing more to wait for
  const turn = async (id, s) => {
    const x = X(id),
      till = performance.now() + s * 1000;
    while (performance.now() < till && H.sits(id) && (x.waits || (x.on && !x.left && !due(x)))) await nap(150);
  };
  const act = async (id, b, what) => {
    const x = X(id),
      no = text => ({ ok: false, text: text + "\n\n" + tells(id, b) }),
      yes = () => ({ ok: true, text: tells(id, b) });
    if (what === "look") return yes();
    if (x.on) {
      // (a turn may be a moment away)
      if (what !== "leave") await turn(id, 20);
      const c = x.on && can(x).find(c => c[0] === what);
      if (!c) return no("That can't be done now.");
      if (what === "leave") x.left = true;
      else {
        acts(id, x, c[2]);
        await turn(id, 40);
      }
      return yes();
    }
    if (!["battle", "yes", "no"].includes(what))
      return x.waits ? no("You have asked them to battle.") : KEEPERS.does(id, b, what);
    if (!asks(id, x).some(a => a[0] === what)) return no("That can't be done now.");
    if (what === "battle") {
      if (performance.now() < x.again) return no("You have only just asked them. Leave them be for a minute.");
      x.waits = true;
      x.till = performance.now() + 45000;
      say(id, { a: "ask", team: carry(id) });
    } else {
      x.asked = false;
      if (what === "no") {
        say(id, { a: "no", why: "late" });
        return { ok: true, text: "You say no, thank you." };
      }
      const dice = 1 + Math.floor(Math.random() * 4e9);
      begins(id, dice);
      say(id, { a: "yes", team: carry(id), dice });
    }
    await turn(id, 45);
    return yes();
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    tick,
    people,
    // a message BUGS sends: true if it was for one of these
    tell: (to, m) => typeof to === "string" && to.startsWith(ME) && (tell(to, m), true),
    tells,
    act,
    // in the middle of a battle: its body should stay where it is
    busy: id => (at.has(id) && !!(at.get(id).on || at.get(id).waits)) || KEEPERS.busy(id),
    // it rests, somebody else is in its body, or it may not any more. b: the body it had
    gone: (id, b) => {
      const x = at.get(id);
      if (b && KEEPERS.busy(id)) KEEPERS.does(id, b, "leave");
      if (!x) return;
      // (it still counts as here for this one word)
      going = b;
      if (x.asked || x.waits) say(id, { a: "no", why: "busy" });
      going = null;
      if (x.on) x.left = true;
      else at.delete(id);
    },
  };
})();
