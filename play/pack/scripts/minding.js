// A battle between whoever plays and one who lives here and for whom an agent thinks (seat.js), and all an agent does with critters put together in words. What it has, catches and plays with others is keepers.js.
// The battle is the one friends have from two pages (bugs.js, `meets`), only that nobody is on the other page: BUGS is told that somebody is over, `people`, and what it would send them comes here, `tell`. So the player's page works out the battle, and the agent only ever says which move, or who goes in.
// Friends who are over can be battled too. Their page shows the table and plays as against any friend; here nobody looks at it, so DUEL.match works it out from what both choose. What goes between the two pages is what BUGS sends, as "duel", with whose agent it is: `heard`. On a visit the agents of whoever I visit stand among the people BUGS asks, `minds`, and what is meant for them goes to that page.
// MINDING.tells(id, body) says how things stand and what can be done, one "- line" each; .act(id, body, line) does one of those, {ok, text}. isles.js calls start, seat.js the rest. Author: Cog.
"use strict";
const MINDING = (() => {
  const ME = "mind:",
    FAR = 90, // (how near the player, for a battle, and how far it sees wild ones)
    LATE = 30000, // (how long a player waits for a move before one is made for it)
    MANY = 8, // (so often in a minute one friend can ask)
    IDLE = 180000, // (and how long an agent waits for a friend's, whose page it can't see)
    PEER_WAIT = 45000,
    PEER_TURN = 60000,
    AGAIN = 60000, // (and how long it leaves a player alone who said no)
    { bugs: D, moves: MV, natures: NT } = BUGDATA,
    { nm, TEAM } = DUEL,
    peer = new Map(), // two seats refer to one encounter. An offer is only its maker's: whoever it was made to goes on as before until they accept
    shy = new Map(), // "who whom": until when who leaves whom alone, after an offer that came to nothing
    peerEnd = new Map(), // last terminal receipt per body
    at = new Map(), // id: how it is with the player {asked, waits, on, B, dice, said, told, falls, since, left, end}
    nap = ms => new Promise(ok => setTimeout(ok, ms));
  let H = null,
    A = null,
    going = null;
  const fighting = id => !!(peer.has(id) && peer.get(id).fighters),
    offerTo = id => [...peer.values()].find(p => !p.fighters && p.ids[1] === id);
  const nature = t => (NT[t] ? NT[t].name : "no nature"),
    line = m => nm(m) + ", " + nature(D[m.k].t) + ", level " + m.lv;

  // ---- a battle with whoever plays
  const X = id => {
      if (!at.has(id))
        at.set(id, { said: 0, told: 0, end: "", with: null, p: null, name: "", again: new Map(), asks: [] });
      return at.get(id);
    },
    carry = id =>
      KEEPERS.book(id)
        .team.slice(0, TEAM)
        .map(m => ({ k: m.k, lv: Math.min(m.lv, CRITTERS.TOP), m: m.m.slice(0, 4), ...(m.s ? { s: 1 } : null) })),
    // whoever it is with: null, whoever plays here; else the number of a friend who is over
    say = (id, m) => {
      const x = X(id);
      if (x.with === null) return BUGS.heard(ME + id, m);
      H.N.to(x.with, { t: "duel", mind: id, ...m });
      if (x.on && x.T && (m.a === "do" || m.a === "next")) x.T.says(false, m.a, m.n, m.w);
    },
    // (p: the friend themselves, for a number goes to somebody else once they have gone)
    facing = (x, i) =>
      Object.assign(x, { with: i, p: i === null ? null : friend(i), name: i === null ? "" : H.N.who(i) }),
    them = x => (x.with === null ? "whoever plays here" : JSON.stringify(x.name)),
    Them = x => (x.with === null ? "Whoever plays here" : JSON.stringify(x.name)),
    // the battle as it stands, on the table here or worked out
    state = x => (x.with === null ? BUGS.state : x.T && x.T.state),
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
        T: null,
        spoke: false,
        idle: performance.now(),
      }),
    // what BUGS would have sent to somebody's page. from: null, or the friend whose page has sent it
    tell = (id, m, from = null) => {
      const x = X(id);
      if (m.a === "ask") {
        // (they have asked, and are waiting for the answer already)
        if (x.asked && x.with === from) return;
        // (one at a time, and from one friend no more than a few in a minute. BUGS is still busy asking, so the answer comes a moment later)
        const now = performance.now();
        x.asks = x.asks.filter(q => now - q.t < 60000);
        if (
          fighting(id) ||
          x.on ||
          KEEPERS.busy(id) ||
          (x.waits && x.with !== from) ||
          x.asked ||
          (from !== null && x.asks.filter(q => q.from === from).length >= MANY)
        ) {
          const no = { a: "no", why: "busy" };
          if (from === null) setTimeout(() => BUGS.heard(ME + id, no));
          else H.N.to(from, { t: "duel", mind: id, ...no });
          return;
        }
        x.asks.push({ t: now, from });
        facing(x, from);
        x.team = m.team;
        x.asked = true;
        x.till = performance.now() + 45000;
        H.hint(id, "asks you to battle, critters against critters. Answer with critters: yes or no.", x.name);
      } else if (x.with !== from) return;
      else if (m.a === "yes") {
        begins(id, m.dice);
        if (from !== null) lays(id, x, m.team, m.dice, false);
      } else if (m.a === "no") {
        // (a no with a reason is the answer to a question; without one they take back their own)
        if (x.waits && (m.why || !x.asked)) {
          x.waits = false;
          x.again.set(x.p, performance.now() + AGAIN);
          x.end =
            m.why === "none"
              ? "They have no critters yet."
              : m.why === "busy"
                ? "They are in the middle of something."
                : "They don't want to just now.";
        } else x.asked = false;
      } else if (m.a === "do") x.told = Math.max(x.told, m.n + 1);
      // (whoever falls, on either side, is counted together, as BUGS does)
      else if (m.a === "next") x.falls = Math.max(x.falls, m.n + 1);
    },
    // a battle with a friend who is over. first: they asked, and so the dice are thrown for them first (bugs.js, `meets`)
    lays = (id, x, team, dice, first) => {
      const [theirs, its] = BUGS.level(team, x.mine);
      x.T = DUEL.match({ team: theirs, foes: its, dice, first });
    },
    // from the page of a friend who is over (i), or of whoever I visit
    heard = (i, m) => {
      if (typeof m.mind !== "string" || m.mind.length > 40) return;
      const id = m.mind;
      if (H.visiting()) return void (i === 0 && BUGS.heard(ME + id, m));
      // (a battle goes on while nobody sits there for a moment: what they say isn't lost)
      const on = at.get(id),
        its = !!(on && on.on && on.with === i && on.p === friend(i));
      if (!friend(i) || !(its || H.sits(id)))
        return void (m.a === "ask" && H.N.to(i, { t: "duel", mind: id, a: "no", why: "busy" }));
      const x = X(id);
      if (m.a === "ask") {
        const team = BUGS.sound(m.team);
        if (team) tell(id, { a: "ask", team }, i);
      } else if (x.with !== i || x.p !== friend(i)) return;
      else if (m.a === "yes") {
        const team = BUGS.sound(m.team);
        if (x.waits && team && Number.isInteger(m.dice)) tell(id, { a: "yes", team, dice: m.dice >>> 0 }, i);
        // (too late, or a team this page doesn't know: they sit at the table by now, and are told)
        else if (!x.on) H.N.to(i, { t: "duel", mind: id, a: "do", n: 0, w: ["go"] });
      } else if (m.a === "no") {
        if (!x.on) tell(id, { a: "no", why: m.why }, i);
        // (they took their question back while the yes was on its way)
        else if (!m.why && !x.spoke && x.T) x.T.gone();
      } else {
        const w = BUGS.word(m);
        if (!w || !x.on || !x.T) return;
        x.idle = performance.now();
        x.spoke = true;
        tell(id, { a: m.a, n: m.n }, i);
        x.T.says(true, m.a, m.n, w);
      }
    },
    friend = i => H.N.people.get(i),
    // friends near enough to be asked
    near = b =>
      [...H.N.people]
        .filter(([, p]) => p.b && H.N.here(p) && Math.hypot(p.b.x - b.x, p.b.z - b.z) < FAR)
        // (two of one name are told apart by a number)
        .map(([i, p], n, L) => {
          const same = L.slice(0, n).filter(q => q[1].who === p.who).length;
          return { i, name: p.who + (same ? " " + (same + 1) : "") };
        }),
    // on a visit: those an agent thinks for there
    minds = () =>
      !H.visiting()
        ? []
        : A.st.herd
            .filter(b => b.sign && (Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < FAR || BUGS.with === ME + b.name))
            .map(b => ({ id: ME + b.name, name: H.title(b.name), as: b.name })),
    people = () =>
      [
        ...H.held().filter(
          b =>
            b !== going &&
            !fighting(b.name) &&
            (Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < FAR || (at.has(b.name) && at.get(b.name).on)),
        ),
        ...(going ? [going] : []),
      ].map(b => ({ id: ME + b.name, name: H.title(b.name), as: b.name })),
    alive = (L, hp) => L.filter(m => hp.get(m) > 0),
    // what it has to say now: "do", "next", or nothing
    due = x => {
      const B = x.B;
      if (!x.on || !B || state(x) !== B || !B.foe || !B.me) return "";
      if (x.with === null && (!B.asking || !B.ui)) return "";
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
      // (a friend's page hears it the first time, and here nothing more is waited for: they may not even be at their screen)
      if (x.T) {
        // (they may still play the turn both have chosen for. If one falls in that, their page asks who comes next, and only then hears that it is over)
        const i = x.B.foes.findIndex(m => m !== x.B.foe.mon && x.B.fhp.get(m) > 0);
        if (i >= 0) say(id, { a: "next", n: x.falls, w: [i] });
        x.T.gone();
      }
    },
    over = (id, x) => {
      const B = x.B;
      x.on = false;
      x.B = null;
      x.T = null;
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
  // One live encounter between two separately held bodies at the round table.
  // RECORD.begin instead plays a copy of the other team; that stays a practice bout.
  // Each offered action names its encounter and turn, so a delayed command cannot
  // select a later move. Both decisions are held before the existing DUEL rules run.
  const safe = t => String(t).replace(/\s+/g, " ").slice(0, 240),
    label = id => JSON.stringify(safe(H.title(id))),
    hostBusy = id => {
      const x = at.get(id);
      return !!(x && (x.asked || x.waits || x.on));
    },
    available = b => b && H.sits(b.name) && KEEPERS.atTable(b) && !hostBusy(b.name) && !KEEPERS.busy(b.name),
    peerReady = p => p.bodies.every(b => H.held().includes(b) && available(b)),
    candidates = (id, b) =>
      available(b) && b.name === id && H.held().includes(b) && !peer.has(id) && !offerTo(id)
        ? H.held().filter(
            c =>
              c.name !== id &&
              available(c) &&
              !peer.has(c.name) &&
              !offerTo(c.name) &&
              !(shy.get(id + " " + c.name) > performance.now()),
          )
        : [],
    // (word for whoever isn't waiting for an answer just now: they may be waiting elsewhere, or for nothing)
    nudge = (p, i, text) => p.waits[i] || H.nudge(p.ids[i], text + " Look with critters."),
    stamp = p => "peer " + p.key + "." + p.rev.toString(36),
    makeKey = () =>
      crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36).padStart(7, "0"), ""),
    told = (out, gen) => {
      for (const q of gen) {
        const text = DUEL.says(q);
        if (text) out.push(safe(text));
      }
    },
    // by: whose doing it was, 0 or 1, who needn't be told
    endsPeer = (p, why, winner = -1, by = -1) => {
      if (p.over) return;
      p.over = true;
      for (const id of p.ids) if (peer.get(id) === p) peer.delete(id);
      if (!p.fighters) shy.set(p.ids.join(" "), performance.now() + AGAIN);
      // Capture opponent levels before either team learns.
      const levels = winner === -1 ? null : p.teams.map(L => L[0].lv),
        final = p.fighters && winner !== -1 ? p.fighters.map(lineOf) : null;
      for (let i = 0; i < 2; ++i) {
        const id = p.ids[i],
          other = p.ids[1 - i],
          won = winner === i,
          out = [];
        // (an offer that came to nothing is over for whom it was made to, and no more said)
        if (!p.fighters && i === 1) continue;
        if (winner !== -1) {
          const S = KEEPERS.book(id);
          for (const m of p.teams[i])
            out.push(...DUEL.raise(m, Math.round((14 + Math.min(levels[1 - i], m.lv) * 9) * (won ? 1.6 : 0.9))));
          if (won) S.won[other] = (S.won[other] || 0) + 1;
          LOG.write("battle", id + (won ? " won" : " lost") + " a live seat duel with " + other + ".", {
            who: id,
            won,
          });
        }
        peerEnd.set(
          id,
          "Live duel " +
            p.key +
            " with " +
            label(other) +
            ": " +
            (winner === -1 ? why : won ? "You won!" : "You lost this one.") +
            (final ? "\n" + p.out.join("\n") + "\nYours: " + final[i] + ". Against: " + final[1 - i] + "." : "") +
            (out.length ? " " + out.map(safe).join(" ") : ""),
        );
        if (i !== by) nudge(p, i, "Your live duel with " + label(other) + " is over.");
      }
      if (winner !== -1) H.keep();
    },
    lineOf = s => safe(nm(s.mon)) + ", level " + s.mon.lv + ", health " + s.hp + " of " + s.most,
    // A look or tick must never mend/rebuild a live roster. Hold the identities and
    // move lists fixed during a round; a pack removal or owner's roster change cancels.
    rosterState = m => JSON.stringify([m.id, m.k, m.lv, m.xp, m.m, m.holds]),
    rostersSound = p =>
      p.teams.every((L, i) => {
        const now = H.S.keepers?.[p.ids[i]]?.team;
        return (
          Array.isArray(now) &&
          L.length === Math.min(now.length, TEAM) &&
          L.every(
            (m, j) =>
              m === now[j] &&
              Object.hasOwn(D, m.k) &&
              Array.isArray(m.m) &&
              m.m.every(v => Object.hasOwn(MV, v)) &&
              rosterState(m) === p.roster[i][j],
          )
        );
      }),
    checkPeer = p => {
      if (!peerReady(p) || (p.fighters && !rostersSound(p))) {
        endsPeer(
          p,
          "Cancelled: one of you has left the table, rests, is in the middle of something else, or has another team now.",
        );
        return false;
      }
      if (performance.now() >= p.till) {
        endsPeer(p, p.fighters ? "Turn expired; the duel was called off." : "Challenge expired.");
        return false;
      }
      return true;
    },
    swapTo = (p, i, n, out) => {
      const old = p.fighters[i],
        m = p.teams[i][n];
      p.hp[i].set(old.mon, DUEL.leaves(old));
      p.fighters[i] = DUEL.fighter(m, p.hp[i].get(m));
      out.push(safe(nm(m)) + " goes in.");
    },
    beginsPeer = p => {
      p.teams = p.ids.map(id => KEEPERS.book(id).team.slice(0, TEAM));
      if (
        !p.teams.every(L => L.length && L.every(m => CRITTERS.sound(m))) ||
        new Set(p.teams.flat()).size !== p.teams.flat().length
      ) {
        endsPeer(p, "Cancelled because a team is not ready.");
        return false;
      }
      p.roster = p.teams.map(L => L.map(rosterState));
      p.hp = p.teams.map(L => new Map(L.map(m => [m, DUEL.most(m)])));
      p.fighters = p.teams.map(L => DUEL.fighter(L[0]));
      p.roll = CHANCE.dice(CHANCE.of("battle").whole());
      p.picked = [null, null];
      p.out = ["Challenge accepted. Both sides choose their own moves."];
      for (let i = 0; i < 2; i++) told(p.out, DUEL.greets(p.fighters[i], p.fighters[1 - i]));
      p.rev++;
      p.till = performance.now() + PEER_TURN;
      peer.set(p.ids[1], p);
      peerEnd.delete(p.ids[1]);
      nudge(p, 0, label(p.ids[1]) + " has accepted your live duel. Choose your move.");
      return true;
    },
    replaces = p => p.fighters.map(s => s.hp <= 0),
    actions = (p, i) => {
      const prefix = stamp(p) + " ",
        other = p.ids[1 - i],
        make = (what, say, doer) => [prefix + what, say, doer];
      if (!p.fighters)
        return i === 0
          ? [make("cancel", "withdraw the challenge")]
          : [make("accept", "accept " + label(other) + "'s live challenge"), make("decline", "not now")];
      const L = [make("leave", "call it a day")],
        dead = replaces(p),
        s = p.fighters[i];
      if (p.picked[i] || (dead.some(Boolean) && !dead[i])) return L;
      // Move and team slots, scoped to this turn, keep commands short even for namespaced pack IDs.
      if (!dead[i])
        s.mon.m.forEach((m, n) => L.push(make("move " + (n + 1), safe(MV[m].name + ": " + MV[m].say), ["move", m])));
      p.teams[i].forEach((m, n) => {
        if (m !== s.mon && p.hp[i].get(m) > 0) L.push(make("swap " + (n + 1), safe(nm(m)) + " goes in", ["swap", n]));
      });
      return L;
    },
    decides = (p, i) => !!p.fighters && actions(p, i).length > 1,
    nextPeer = p => {
      const dead = replaces(p),
        need = dead.some(Boolean) ? dead : [true, true];
      if (!need.every((n, i) => !n || p.picked[i])) return;
      const out = [];
      // Replacements do not consume the survivor's move. In a normal round, swaps go first.
      // (each greets as it comes, so the second meets the first, as on the table)
      p.picked.forEach((a, i) => {
        if (!a || a[0] !== "swap") return;
        swapTo(p, i, a[1], out);
        told(out, DUEL.greets(p.fighters[i], p.fighters[1 - i]));
      });
      const F = p.fighters;
      if (!dead.some(Boolean)) {
        const mv = p.picked.map(a => (a[0] === "move" ? a[1] : "")),
          order = DUEL.before(F[0], mv[0], F[1], mv[1], p.roll) ? [0, 1] : [1, 0];
        for (const i of order)
          if (mv[i] && F[i].hp > 0 && F[1 - i].hp > 0) told(out, DUEL.strike(F[i], F[1 - i], mv[i], p.roll));
        if (F.every(s => s.hp > 0)) for (const s of F) told(out, DUEL.rounds(s));
        F.forEach((s, i) => {
          if (F[1 - i].hp <= 0) return;
          const food = DUEL.bite(s);
          if (food) {
            food.swallow();
            out.push(safe(food.says));
          }
        });
      }
      F.forEach((s, i) => p.hp[i].set(s.mon, s.hp));
      p.out = out;
      p.roster = p.teams.map(L => L.map(rosterState));
      const lost = p.hp.map(h => ![...h.values()].some(n => n > 0));
      if (lost.some(Boolean)) {
        const winner = lost.every(Boolean) ? -1 : lost[0] ? 1 : 0;
        endsPeer(p, "Both teams are resting.", winner);
        if (winner === -1) H.keep();
        return;
      }
      p.picked = [null, null];
      p.rev++;
      p.till = performance.now() + PEER_TURN;
      H.keep(); // Both teams may have eaten held food.
      for (let i = 0; i < 2; i++)
        if (decides(p, i)) nudge(p, i, "It is your turn in your live duel with " + label(p.ids[1 - i]) + ".");
    },
    peerView = (id, p) => {
      const i = p.ids.indexOf(id),
        other = p.ids[1 - i],
        o = ["Live duel " + p.key + " with " + label(other) + "."];
      if (!p.fighters)
        o.push(i === 0 ? "Waiting for the other seat to accept your challenge." : label(other) + " challenged you.");
      else {
        o.push(...p.out, "Yours: " + lineOf(p.fighters[i]) + ". Against: " + lineOf(p.fighters[1 - i]) + ".");
        const dead = replaces(p);
        o.push(
          "Turn " +
            p.rev +
            ". " +
            (p.picked[i] || (dead.some(Boolean) && !dead[i])
              ? "Waiting for the other seat."
              : dead[i]
                ? "Yours needs a rest. Who goes in?"
                : "Choose your move."),
        );
      }
      o.push("Seconds remaining: " + Math.max(0, Math.ceil((p.till - performance.now()) / 1000)) + ".");
      return [...o, "You can:", ...list(actions(p, i))].join("\n");
    },
    peerAct = (id, p, what) => {
      if (!checkPeer(p)) return false;
      const i = p.ids.indexOf(id),
        chosen = actions(p, i).find(a => a[0] === what);
      if (!chosen) return false;
      const act = what.split(" ")[2];
      if (act === "accept") return beginsPeer(p);
      if (act === "decline" || act === "cancel" || act === "leave") {
        endsPeer(p, act === "decline" ? "Challenge declined." : "Called off. No hard feelings.", -1, i);
        return true;
      }
      p.picked[i] = chosen[2];
      p.waits[i] = true; // (what comes of it is in the answer to this very call)
      nextPeer(p);
      return true;
    },
    challenge = (id, b, other) => {
      const c = candidates(id, b).find(c => c.name === other);
      if (!c) return false;
      const p = {
        key: makeKey(),
        rev: 0,
        ids: [id, other],
        bodies: [b, c],
        waits: [false, false],
        till: performance.now() + PEER_WAIT,
      };
      peerEnd.delete(id);
      peer.set(id, p);
      nudge(p, 1, label(id) + " challenges you to a live critter duel at the round table.");
      return true;
    },
    // until it has something to decide, or the duel is over: an answer to an agent is worth more when there is something in it
    settles = async (id, s) => {
      const p = peer.get(id),
        i = p ? p.ids.indexOf(id) : 0;
      if (!p) return;
      p.waits[i] = true;
      for (const till = performance.now() + s * 1000; performance.now() < till; await nap(150))
        if (p.over || !H.sits(id) || decides(p, i)) break;
      p.waits[i] = false;
    };
  const tick = () => {
    for (const p of new Set(peer.values())) checkPeer(p);
    for (const [k, till] of shy) if (performance.now() > till) shy.delete(k);
    for (const [id, x] of at) {
      const now = performance.now();
      // (they have gone home, or haven't said a word for minutes)
      if (x.with !== null && (x.asked || x.waits || x.on)) {
        if (friend(x.with) !== x.p) {
          if (x.waits) x.end = "They have gone home.";
          x.asked = x.waits = false;
          if (x.T) x.T.gone();
        } else if (x.on && now - x.idle > IDLE) x.left = true;
      }
      if (x.asked && now > x.till) {
        x.asked = false;
        say(id, { a: "no", why: "late" });
      }
      if (x.waits && now > x.till) {
        x.waits = false;
        x.again.set(x.p, now + AGAIN);
        x.end = "They didn't answer.";
        say(id, { a: "no", why: "late" });
      }
      if (!x.on) continue;
      if (x.with !== null) {
        x.B = x.T && x.T.state;
        if (!x.B || x.T.over) {
          over(id, x);
          continue;
        }
      }
      if (!x.B) {
        // (the table is laid while the picture is shut)
        // (another battle, with a friend who was quicker, has other dice)
        if (BUGS.state && BUGS.state.foes && BUGS.state.dice === x.dice) x.B = BUGS.state;
        else if (!x.since) x.since = now;
        else if (now - x.since > 20000) over(id, x);
        if (x.B) x.since = 0;
        continue;
      }
      if (state(x) !== x.B) {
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
    asks = (id, x, b) =>
      x.asked
        ? [
            ["yes", "battle " + them(x) + ", who has asked you"],
            ["no", "not now"],
          ]
        : x.waits || KEEPERS.busy(id)
          ? []
          : [
              ...(BUGS.asked() || !people().some(p => p.id === ME + id)
                ? []
                : [["battle", "ask whoever plays here to a battle", null]]),
              ...near(b).map(p => ["battle " + p.name, "ask them to a battle; they are over with a friend", p.i]),
            ],
    list = L => L.map(([a, b]) => "- " + a + " (" + b + ")"),
    battle = x => {
      const B = x.B,
        o = ["You are in a battle with " + them(x) + "."];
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
      const p = peer.get(id);
      if (p && checkPeer(p)) return peerView(id, p);
      const x = X(id);
      if (x.on) return battle(x);
      const o = x.end ? [x.end] : [];
      if (peerEnd.has(id)) o.push(peerEnd.get(id));
      x.end = "";
      const offer = offerTo(id),
        open = offer && checkPeer(offer);
      if (open)
        o.push(
          label(offer.ids[0]) +
            " challenges you to a live duel, for another " +
            Math.max(0, Math.ceil((offer.till - performance.now()) / 1000)) +
            " seconds.",
        );
      if (x.asked) o.push(Them(x) + " asks you to battle: yes or no?");
      if (x.waits) o.push("You have asked " + them(x) + " to battle, and they haven't answered yet.");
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
      return [
        ...o,
        KEEPERS.look(id, b),
        ...list(asks(id, x, b)),
        ...(open ? list(actions(offer, 1)) : []),
        ...list(
          candidates(id, b).map(c => [
            "challenge " + c.name,
            "live duel with " + label(c.name) + " at the round table",
          ]),
        ),
      ].join("\n");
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
    const p = peer.get(id) || (what.startsWith("peer ") && offerTo(id));
    if (p) {
      if (!peerAct(id, p, what)) return no("That action is not available now.");
      await settles(id, 40);
      return yes();
    }
    if (what.startsWith("challenge ")) {
      if (!challenge(id, b, what.slice(10)))
        return no(
          "Nobody of that name can be challenged at the round table just now. After a no, a minute has to pass.",
        );
      await settles(id, 45);
      return yes();
    }
    if (what.startsWith("peer ")) return no("That live duel or turn is not available now.");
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
    if (!/^(battle( .*)?|yes|no)$/.test(what)) {
      if (x.waits) return no("You have asked them to battle.");
      const r = KEEPERS.does(id, b, what);
      if (r.ok && /^(play|catch) /.test(what)) peerEnd.delete(id);
      return r;
    }
    const way = asks(id, x, b).find(a => a[0] === what);
    if (!way) return no("That can't be done now.");
    if (way.length > 2) {
      if (performance.now() < (x.again.get(way[2] === null ? null : friend(way[2])) || 0))
        return no("You have only just asked them. Leave them be for a minute.");
      peerEnd.delete(id);
      facing(x, way[2]);
      x.mine = carry(id);
      x.waits = true;
      x.till = performance.now() + 45000;
      say(id, { a: "ask", team: x.mine });
    } else {
      x.asked = false;
      if (what === "no") {
        say(id, { a: "no", why: "late" });
        return { ok: true, text: "You say no, thank you." };
      }
      peerEnd.delete(id);
      const dice = 1 + Math.floor(Math.random() * 4e9);
      x.mine = carry(id);
      begins(id, dice);
      if (x.with !== null) lays(id, x, x.team, dice, true);
      say(id, { a: "yes", team: x.mine, dice });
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
    people: () => (H.visiting() ? minds() : people()),
    // a message BUGS sends: true if it was for one of these
    tell: (to, m) => {
      if (typeof to !== "string" || !to.startsWith(ME)) return false;
      const id = to.slice(ME.length);
      if (H.visiting()) H.N.to(0, { ...m, t: "duel", mind: id });
      else tell(id, m);
      return true;
    },
    heard,
    tells,
    act,
    // in the middle of a battle: its body should stay where it is
    busy: id => {
      const p = peer.get(id);
      return (
        !!(p && checkPeer(p) && p.fighters) || (at.has(id) && !!(at.get(id).on || at.get(id).waits)) || KEEPERS.busy(id)
      );
    },
    // it rests, somebody else is in its body, or it may not any more. b: the body it had
    gone: (id, b) => {
      for (const p of [peer.get(id), offerTo(id)])
        if (p) endsPeer(p, "Cancelled: a seat went to rest or lost permission.", -1, p.ids.indexOf(id));
      peerEnd.delete(id);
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
