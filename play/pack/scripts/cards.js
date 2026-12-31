// Cards on the isles: a table of blackjack on Hearth Isle, for shells, alone or with friends over (together.js). The Duke deals, or whoever is about when he isn't. Nobody can go broke: who has no shells left is lent some. What the Duke has to lose stands in a bowl (S.bank: {n: shells in it, lv: how often it was broken}): it goes down by what I win and up by what I lose, and whoever empties it has broken the bank.
// The rules: two packs, shuffled for every round; the dealer draws to 17 and stands on it; twenty-one with the first two cards pays three for two; double on the first two; two of the same worth may be split once, and each half is played as a hand of its own (twenty-one is then only twenty-one). The host's page holds the table, and what a visitor sees of it never has the dealer's covered card in it.
// What is seen of it, the cards and the shells and whoever sits there, is cardtable.js: this file only knows how things stand.
// CARDS.Table is the game alone, without a page (tests/isles-cards.js). For a script: CARDS.act(what, n), CARDS.view. Author: Cog.
"use strict";
const CARDS = (() => {
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
    SUITS = ["♠", "♥", "♦", "♣"],
    STAKES = [2, 4, 10],
    START = 20,
    LOAN = 10,
    SWAP = 40,
    BANKS = [40, 70, 100, 150, 200]; // (what he brings each time, once the last lot is gone)
  const RANK = { A: "Ace", J: "Jack", Q: "Queen", K: "King" },
    SUIT = { "♠": "spades", "♥": "hearts", "♦": "diamonds", "♣": "clubs" };
  // a card is its rank and its suit: "10♥"
  const rank = c => c.slice(0, -1),
    suit = c => c.slice(-1),
    count = H => {
      let n = 0,
        a = 0;
      for (const c of H) {
        const r = rank(c);
        if (r === "A") {
          a++;
          n += 1;
        } else n += /^\d+$/.test(r) ? +r : 10;
      }
      const soft = a > 0 && n <= 11;
      return { n: soft ? n + 10 : n, soft };
    },
    natural = H => H.length === 2 && count(H).n === 21,
    worth = c => count([c]).n,
    pair = H => H.length === 2 && worth(H[0]) === worth(H[1]),
    // the hands somebody has: one, or two once they have split. Each is {hand, state, bet, net}
    hands = s => (s.two ? [s, s.two] : [s]),
    stake = s => hands(s).reduce((n, h) => n + h.bet, 0),
    came = s => hands(s).reduce((n, h) => n + h.net, 0);
  const any = n => {
    const u = new Uint32Array(1),
      top = Math.floor(2 ** 32 / n) * n;
    do crypto.getRandomValues(u);
    while (u[0] >= top);
    return u[0] % n;
  };
  const pack = (pick = any) => {
    const P = [];
    for (let k = 0; k < 2; k++) for (const s of SUITS) for (const r of RANKS) P.push(r + s);
    for (let i = P.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [P[i], P[j]] = [P[j], P[i]];
    }
    return P;
  };

  // ---- the table: phase "bets", "play", "dealer" or "done"; seats {id, name, bet, hand, state, net}; state "" (to play), "stand", "bust", "blackjack", "out" (sits this one out)
  class Table {
    constructor(o = {}) {
      this.shuffle = o.shuffle || (() => pack());
      this.seats = [];
      this.dealer = [];
      this.phase = "bets";
      this.turn = -1;
      this.round = 0;
      this.t = 0;
      this.word = "";
    }
    seat(id) {
      return this.seats.find(s => s.id === id);
    }
    get at() {
      return this.phase === "play" ? this.seats[this.turn] || null : null;
    }
    // the hand that is being played
    get now() {
      const s = this.at;
      return s && (hands(s).find(h => !h.state) || s);
    }
    // (an id is given again to whoever comes next: the hand its last holder walked away from stays that one's, under no id, and the newcomer waits for the next round)
    sit(id, name) {
      const s = this.seat(id);
      if (s && !s.gone) {
        s.name = name;
        return;
      }
      if (s) s.id = null;
      if (this.seats.filter(s => !s.gone).length < 4)
        this.seats.push({ id, name, bet: 0, hand: [], state: this.phase === "bets" ? "" : "out", net: 0, gone: false });
    }
    // up from the table. A hand that is being played is finished for whoever leaves it
    up(id) {
      const s = this.seat(id);
      if (!s) return;
      const mine = this.at === s;
      if (this.phase === "bets" || this.phase === "done" || s.state === "out") {
        const i = this.seats.indexOf(s);
        this.seats.splice(i, 1);
        if (this.phase === "play" && i < this.turn) this.turn--;
        if (this.phase === "bets") this.ready();
        return;
      }
      s.gone = true;
      for (const h of hands(s)) if (!h.state) h.state = "stand";
      if (mine) this.next();
    }
    bet(id, n) {
      const s = this.seat(id);
      if (!s || !STAKES.includes(n)) return false;
      if (this.phase === "done") this.clear();
      if (this.phase !== "bets" || s.bet) return false;
      if (!this.seats.some(q => q.bet)) this.t = 0;
      s.bet = n;
      this.ready();
      return true;
    }
    ready(force) {
      if (this.phase !== "bets") return;
      const B = this.seats.filter(s => s.bet);
      if (B.length && (force || B.length === this.seats.length)) this.deal();
    }
    clear() {
      this.seats = this.seats.filter(s => !s.gone);
      for (const s of this.seats) Object.assign(s, { bet: 0, hand: [], state: "", net: 0, two: null });
      this.dealer = [];
      this.phase = "bets";
      this.turn = -1;
      this.t = 0;
      this.word = "";
    }
    deal() {
      this.P = this.shuffle();
      this.round++;
      this.phase = "play";
      this.turn = -1;
      this.word = "deal";
      for (const s of this.seats) if (!s.bet) ((s.state = "out"), (s.missed = (s.missed || 0) + 1));
      for (let k = 0; k < 2; k++) {
        for (const s of this.seats) if (s.bet) s.hand.push(this.P.pop());
        this.dealer.push(this.P.pop());
      }
      for (const s of this.seats) if (s.bet && natural(s.hand)) s.state = "blackjack";
      if (natural(this.dealer)) {
        this.settle();
        return;
      }
      this.next();
    }
    next() {
      this.t = 0;
      const i = this.seats.findIndex(s => s.bet && hands(s).some(h => !h.state));
      if (i >= 0) {
        this.turn = i;
        return;
      }
      this.turn = -1;
      if (this.seats.some(s => hands(s).some(h => h.state === "stand"))) this.phase = "dealer";
      else this.settle();
    }
    hit(id) {
      const s = this.at;
      if (!s || s.id !== id) return false;
      const h = this.now;
      this.t = 0;
      h.hand.push(this.P.pop());
      const n = count(h.hand).n;
      if (n > 21) h.state = "bust";
      else if (n === 21) h.state = "stand";
      if (h.state) this.next();
      return true;
    }
    stand(id) {
      const s = this.at;
      if (!s || s.id !== id) return false;
      this.now.state = "stand";
      this.next();
      return true;
    }
    double(id) {
      const s = this.at;
      const h = this.now;
      if (!s || s.id !== id || h.hand.length !== 2) return false;
      h.bet *= 2;
      h.hand.push(this.P.pop());
      h.state = count(h.hand).n > 21 ? "bust" : "stand";
      this.next();
      return true;
    }
    // two of the same worth: as much again is staked, and each gets a second card
    split(id) {
      const s = this.at;
      if (!s || s.id !== id || s.two || !pair(s.hand)) return false;
      s.two = { hand: [s.hand.pop()], state: "", bet: s.bet, net: 0 };
      for (const h of hands(s)) {
        h.hand.push(this.P.pop());
        if (count(h.hand).n === 21) h.state = "stand";
      }
      this.next();
      return true;
    }
    settle() {
      const d = count(this.dealer).n,
        nat = natural(this.dealer);
      for (const s of this.seats.filter(s => s.bet).flatMap(hands)) {
        const n = count(s.hand).n;
        s.net =
          s.state === "bust"
            ? -s.bet
            : s.state === "blackjack"
              ? nat
                ? 0
                : s.bet * 1.5
              : nat
                ? -s.bet
                : d > 21 || n > d
                  ? s.bet
                  : n === d
                    ? 0
                    : -s.bet;
      }
      this.phase = "done";
      this.turn = -1;
      this.t = 0;
      this.word = nat ? "natural" : d > 21 ? "bust" : "done";
    }
    // the time: the dealer draws a card at a time, and nobody keeps the others waiting for ever. True when something has changed
    tick(dt) {
      this.t += dt;
      if (this.phase === "dealer") {
        if (this.t < 0.8) return false;
        this.t = 0;
        if (count(this.dealer).n < 17) this.dealer.push(this.P.pop());
        else this.settle();
        return true;
      }
      const more = this.seats.filter(s => !s.npc && !s.mind).length > 1; // (one alone with the friends who live here, whoever thinks for them, has all the time there is)
      if (this.phase === "bets" && more && this.t > 15 && this.seats.some(s => s.bet)) {
        this.ready(true);
        return true;
      }
      if (this.phase === "play" && more && this.t > 30) {
        this.stand(this.at.id);
        return true;
      }
      return false;
    }
    // as anybody at the table may see it
    view(by) {
      const open = this.phase === "dealer" || this.phase === "done";
      return {
        by,
        phase: this.phase,
        round: this.round,
        turn: this.at ? this.at.id : -1,
        word: this.word,
        dealer: this.dealer.map((c, i) => (i === 1 && !open ? "?" : c)),
        seats: this.seats
          .filter(s => !s.gone)
          .map(s => ({
            id: s.id,
            name: s.name,
            as: s.as,
            npc: s.npc ? 1 : 0,
            bet: s.bet,
            hand: s.hand.slice(),
            state: s.state,
            net: s.net,
            two: s.two ? { bet: s.two.bet, hand: s.two.hand.slice(), state: s.two.state, net: s.two.net } : null,
          })),
      };
    }
  }

  // ---- on the isles
  let H = null,
    N = null,
    T = null,
    V = null,
    paid = 0,
    line = "",
    wordAt = "",
    run = 0, // (how many I have won one after the other)
    boast = null,
    broke = 0; // what breaking the bank brought in the last round
  const S = () => H.S,
    shells = () => (Number.isFinite(S().shells) && S().shells >= 0 ? Math.floor(S().shells) : START),
    me = () => (N.on() ? N.id : 0);
  // what is in the Duke's bowl: {n, top}
  const bank = () => {
    const q = S().bank && typeof S().bank === "object" ? S().bank : {},
      lv = int(q.lv, 0, 1e6) ? q.lv : 0,
      top = BANKS[Math.min(lv, BANKS.length - 1)],
      n = Number.isFinite(q.n) && q.n > 0 ? Math.min(q.n, top * 2) : top;
    S().bank = { lv, n };
    return { n, top };
  };
  const CARD = /^(A|[2-9]|10|J|Q|K)[♠♥♦♣]$/,
    int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
    PHASES = ["bets", "play", "dealer", "done"],
    STATES = ["", "stand", "bust", "blackjack", "out"];
  // a table that came from somebody else's page: all of it as it should be, or none
  const good = v => {
    const hand = (L, cover) =>
      Array.isArray(L) &&
      L.length <= 22 &&
      L.every(c => typeof c === "string" && (CARD.test(c) || (cover && c === "?")));
    if (
      !v ||
      typeof v !== "object" ||
      !PHASES.includes(v.phase) ||
      !int(v.round, 0, 1e9) ||
      !int(v.turn, -1, 3) ||
      !hand(v.dealer, true) ||
      !Array.isArray(v.seats) ||
      v.seats.length > 4
    )
      return null;
    const seats = [],
      held = h =>
        !!h &&
        typeof h === "object" &&
        int(h.bet, 0, 20) &&
        STATES.includes(h.state) &&
        hand(h.hand) &&
        int(h.net, -20, 20);
    for (const s of v.seats) {
      if (!held(s) || !int(s.id, 0, 3) || (s.two && !held(s.two))) return null;
      seats.push({
        id: s.id,
        name: H.clean(s.name, 16) || "A friend",
        as: s.id === me() ? H.me() : H.has(s.as) ? s.as : "bear",
        npc: s.npc === 1 ? 1 : 0,
        bet: s.bet,
        hand: s.hand,
        state: s.state,
        net: s.net,
        two: s.two ? { bet: s.two.bet, hand: s.two.hand, state: s.two.state, net: s.two.net } : null,
      });
    }
    return {
      by: Object.prototype.hasOwnProperty.call(H.words.names, v.by) ? v.by : "duke",
      phase: v.phase,
      round: v.round,
      turn: v.turn,
      word: ["deal", "natural", "bust", "done"].includes(v.word) ? v.word : "",
      dealer: v.dealer,
      seats,
    };
  };
  const said = c => (c === "?" ? "a covered card" : (RANK[rank(c)] || rank(c)) + " of " + SUIT[suit(c)]);
  const mine = () => (V && V.seats.find(s => s.id === me())) || null;
  // what a round came to goes into one's own purse, once
  const show = v => {
    V = v;
    // (a table where everybody had got up counts its rounds from the start again)
    if (v.round < paid) {
      paid = 0;
      wordAt = "";
    }
    const s = mine(),
      W = H.words.cards;
    if (v.word && wordAt !== v.round + v.word) {
      wordAt = v.round + v.word;
      const k =
        v.word === "deal"
          ? "deal"
          : !s || !s.bet
            ? "push"
            : came(s) > 0
              ? s.state === "blackjack"
                ? "natural"
                : v.word === "bust"
                  ? "bust"
                  : "lose"
              : came(s) < 0
                ? "win"
                : "push";
      line = H.pick(W[k]);
    }
    if (v.phase === "done" && s && s.bet && paid !== v.round) {
      paid = v.round;
      const net = came(s);
      let n = shells() + net;
      run = net > 0 ? run + 1 : net < 0 ? 0 : run;
      if (run > 2 && net > 0) line = H.pick(W.streak);
      // the bowl
      const b = bank();
      broke = 0;
      b.n = Math.min(b.top * 2, b.n - net);
      if (b.n <= 0) {
        broke = 20 + 10 * Math.min(8, S().bank.lv);
        n += broke;
        S().bank = { lv: S().bank.lv + 1 };
        const t = H.gifts() ? H.gift() : null;
        line = H.pick(W.broke);
        H.first("bank", "The bank, broken", "Broke the Duke's bank");
        H.log("Broke the bank at the card table.");
        // (said once it has been seen to happen: cardtable.js)
        boast = [
          broke +
            " shells on top" +
            (t ? ", and yours now: " + t.name.toLowerCase() + ". It's under Create." : ".") +
            " Next time he brings " +
            bank().top +
            ".",
          "You broke the bank!",
        ];
      } else S().bank.n = b.n;
      if (s.state === "blackjack" && s.net > 0)
        H.first("blackjack", "Twenty-one, with two cards", "Twenty-one, straight off");
      if (n < STAKES[0]) {
        n += LOAN;
        line = H.pick(W.loan);
      }
      S().shells = n;
      H.keep();
    }
    const e = document.getElementById("cardsay"),
      said1 = h => h.hand.map(said).join(", ") + ": " + count(h.hand).n;
    if (e)
      e.textContent = !s
        ? ""
        : [
            v.dealer.length ? "The dealer shows " + v.dealer.map(said).join(", ") + "." : "",
            s.hand.length ? "You have " + hands(s).map(said1).join("; and in your other hand ") + "." : "",
            v.turn === me() ? "Your turn." : "",
            v.phase === "done" && s && s.bet
              ? came(s) > 0
                ? "You won " + came(s) + "."
                : came(s) < 0
                  ? "You lost " + -came(s) + "."
                  : "Evens."
              : "",
            v.phase === "bets" || v.phase === "done" ? "There are " + bank().n + " shells in the Duke's bowl." : "",
          ]
            .filter(Boolean)
            .join(" ");
  };
  const share = () => {
    pay();
    const v = T.view(dealer ? dealer.name : "duke");
    show(v);
    if (N.role === "host") N.send({ t: "table", T: v });
  };
  const host = (i, a, n, name) => {
    if (!T) T = new Table();
    if (a === "sit") {
      // (a friend who lives here makes room for one who has come over)
      const s = T.seat(i);
      if (s && s.mind && !s.gone && chair() !== undefined) s.id = chair();
      else if (s && (s.npc || s.mind)) T.up(i);
      else if (!s && T.seats.filter(q => !q.gone).length >= 4) {
        const q = T.seats.find(q => q.npc && !q.gone) || T.seats.find(q => q.mind && !q.gone);
        if (q) T.up(q.id);
      }
      T.sit(i, name);
      const q = T.seat(i);
      if (q) q.as = i === me() ? H.me() : H.over(i) || "bear";
    } else if (a === "up") T.up(i);
    else if (a === "bet") T.bet(i, n);
    else if (a === "hit") T.hit(i);
    else if (a === "stand") T.stand(i);
    else if (a === "double") T.double(i);
    else if (a === "split") T.split(i);
    else return;
    share();
  };
  // whether I can double or split just now, and have the shells for it
  const more = a => {
    const s = mine();
    if (!s || V.phase !== "play" || V.turn !== me()) return false;
    const h = hands(s).find(h => !h.state) || s;
    return h.hand.length === 2 && stake(s) + h.bet <= shells() && (a === "double" || (!s.two && pair(s.hand)));
  };
  const act = (a, n) => {
    const s = mine();
    if ((a === "bet" && n > shells()) || (/^(double|split)$/.test(a) && !more(a))) return;
    if (N.visiting()) N.send({ t: "card", a, n });
    else host(me(), a, n, N.on() ? N.myName : "You");
  };
  // somebody else at the table, or the table itself, over the wire
  const heard = (i, m, name) => host(i, m.a, m.n, name),
    told = v => {
      const g = good(v);
      if (g) show(g);
    },
    left = i => {
      if (T && T.seat(i)) {
        T.up(i);
        share();
      }
    },
    reset = () => {
      T = V = null;
      paid = 0;
      run = broke = 0;
      wordAt = line = "";
      // (whoever sat at it as a visit began or ended would be left looking at no table, without a button)
      CARDTABLE.up();
    };
  // ---- who deals: he comes over, and stays while anybody sits there
  let dealer = null;
  const tick = dt => {
    if (N.visiting() || !T) return;
    if (!T.seats.length) {
      dealer = null;
      return;
    }
    // (a friend who comes over may be given the number an agent's chair has)
    for (const s of T.seats)
      if (s.mind && !s.gone && N.on() && H.over(s.id)) {
        const i = chair();
        if (i === undefined) T.up(s.id);
        else s.id = i;
        share();
      }
    if (!people()) {
      // (nobody left to play with: the others get up as well, once a hand an agent walked away from is over)
      finish();
      T = null;
      dealer = null;
      return;
    }
    // what has happened is seen to happen before anything more does
    if (!CARDTABLE.busy) {
      const was = T.phase + T.round;
      if (T.tick(dt) || plays() || slow() || company()) share();
      if (was !== T.phase + T.round) T.t = 0;
    }
    const was = dealer && dealer.name;
    if (!dealer || dealer.held || !H.here(dealer)) dealer = H.fetch();
    if (dealer) {
      H.call(dealer);
      if (was !== dealer.name) share();
    }
  };
  // ---- the friends in the other chairs. They sit down when somebody does, make room for whoever comes over, and each plays as they are: stop: what they stand on (nobody waits for them, and they wait for the cards to land)
  const WAYS = {
      rince: { stop: 18, stake: [10, 10, 4], slow: 0.5, double: 1 },
      vroku: { stop: 17, stake: [4, 10], slow: 1, double: 1 },
      bobobson: { stop: 16, stake: [10, 2], slow: 0.7 },
      duke: { stop: 17, stake: [4], slow: 1.4 },
      // (these rules run without the game too, in Node, where nobody lives)
      ...(typeof RESIDENTS === "undefined" ? {} : RESIDENTS.each("cards")),
      storm: { stop: 18, stake: [4, 10], slow: 0.6, double: 1 },
    },
    CHAIRS = 3,
    any1 = L => L[any(L.length)];
  const people = () => T.seats.filter(s => !s.npc && !s.gone).length;
  const company = () => {
    if (!people()) return;
    const here = T.seats.filter(s => !s.gone);
    if (here.length >= CHAIRS || (T.phase !== "bets" && T.phase !== "done")) return;
    const id = chair(),
      who = H.company().find(n => !(dealer && dealer.name === n) && !here.some(s => s.as === n));
    if (id === undefined || !who) return;
    T.sit(id, H.cap(H.name(who)));
    Object.assign(T.seat(id), { npc: 1, as: who });
    return true;
  };
  // a chair nobody has, nor any friend who is over could want
  const chair = () => [3, 2, 1, 0].find(i => i !== me() && !T.seat(i) && !(N.on() && H.over(i)));
  const plays = () => {
    const s = T.at;
    if (T.phase === "bets" && T.t > 0.3 && T.seats.some(q => !q.npc && q.bet)) {
      const q = T.seats.find(q => q.npc && !q.bet);
      if (q) return T.bet(q.id, any1((WAYS[q.as] || WAYS.duke).stake));
    }
    if (!s || !s.npc) return;
    const w = WAYS[s.as] || WAYS.duke,
      h = T.now,
      q = count(h.hand),
      up = count([T.dealer[0]]).n;
    if (T.t < 0.35 + w.slow * 0.45) return;
    // (against a poor card of the dealer's one stops sooner, but for those who never do)
    const stop = q.soft ? 18 : up >= 4 && up <= 6 && w.stop < 18 ? 13 : w.stop;
    if (!s.two && pair(s.hand) && /^(A|8)/.test(s.hand[0]) && w.double) return T.split(s.id);
    if (w.double && h.hand.length === 2 && (q.n === 11 || q.n === 10) && up < 10) return T.double(s.id);
    return q.n < stop ? T.hit(s.id) : T.stand(s.id);
  };
  // ---- those who live here and for whom an agent thinks (seat.js): each has a chair like anybody else, plays as the agent says, and has a purse of its own, kept with what else is known of them (S.eidolons)
  const LATE = { bets: 15, play: 30, rounds: 2 }, // (how long the others wait for one, and how many rounds it may miss in a row before it gives up its chair)
    chairOf = id => (T && T.seats.find(s => s.mind === id && !s.gone)) || null,
    kept = id => {
      const o = v => (v && typeof v === "object" && !Array.isArray(v) ? v : {}),
        L = (S().eidolons = o(S().eidolons));
      return (L[id] = o(L[id]));
    },
    purseOf = id => {
      const n = kept(id).shells;
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : START;
    },
    // what a round came to, once
    pay = () => {
      if (T.phase !== "done") return;
      for (const s of T.seats) {
        if (!s.mind || !s.bet || s.paid === T.round) continue;
        s.paid = T.round;
        const n = purseOf(s.mind) + came(s);
        s.lent = n < STAKES[0];
        kept(s.mind).shells = s.lent ? n + LOAN : n;
        H.keep();
      }
    },
    slow = () => {
      const away = T.seats.find(q => q.mind && !q.gone && !q.bet && q.missed >= LATE.rounds);
      if (away) {
        T.up(away.id);
        return true;
      }
      const s = T.at;
      if (s && s.mind && T.t > LATE.play) return T.stand(s.id);
      // (whoever hasn't staked by then sits this one out)
      if (T.phase !== "bets" || T.t < LATE.bets || !T.seats.some(q => q.bet)) return;
      if (T.seats.some(q => !q.bet && !q.mind)) return;
      T.ready(true);
      return true;
    },
    // what is staked is staked: a hand somebody left on the table is played to its end at once
    finish = () => {
      if (!T.seats.some(s => s.mind && s.bet && s.paid !== T.round) || T.phase === "bets") return;
      while (T.at) T.stand(T.at.id);
      while (T.phase === "dealer") T.tick(1);
      pay();
    };
  const minds = {
    sits: id => !!chairOf(id),
    // which chair it got, or null
    sit: id => {
      if (N.visiting()) return null;
      if (!T) T = new Table();
      const had = chairOf(id);
      if (had) return had.id;
      // (it may have sat there by itself until now, or somebody else who does makes room)
      const q =
        T.seats.find(s => s.npc && s.as === id && !s.gone) ||
        (T.seats.filter(s => !s.gone).length >= 4 || chair() === undefined
          ? T.seats.find(s => s.npc && !s.gone)
          : null);
      if (q) T.up(q.id);
      const i = q ? q.id : chair();
      if (i === undefined || i === null || T.seats.filter(s => !s.gone).length >= 4) return null;
      T.sit(i, H.cap(H.name(id)));
      Object.assign(T.seat(i), { mind: id, as: id });
      share();
      return i;
    },
    up: id => {
      const s = chairOf(id);
      if (!s) return;
      T.up(s.id);
      share();
    },
    // what it can do just now. Nothing while whoever plays here is still being shown what has happened
    can: id => {
      const s = chairOf(id),
        n = s ? purseOf(id) : 0;
      if (!s || CARDTABLE.busy) return [];
      if (T.phase === "done" || (T.phase === "bets" && !s.bet)) return STAKES.filter(k => k <= n).map(k => "bet " + k);
      if (T.at !== s) return [];
      const h = T.now,
        rich = h.hand.length === 2 && stake(s) + h.bet <= n;
      return ["hit", "stand", ...(rich ? ["double"] : []), ...(rich && !s.two && pair(s.hand) ? ["split"] : [])];
    },
    act: (id, what, n) => {
      const s = chairOf(id);
      if (!s || !minds.can(id).includes(what === "bet" ? "bet " + n : what)) return false;
      if (what === "bet") {
        s.missed = 0;
        T.bet(s.id, n);
      } else if (what === "hit") T.hit(s.id);
      else if (what === "stand") T.stand(s.id);
      else if (what === "split") T.split(s.id);
      else T.double(s.id);
      share();
      return true;
    },
    // how things stand, in words, and no more than anybody at the table can see
    tell: id => {
      const s = chairOf(id);
      if (!s) return "You don't sit at the card table.";
      const v = T.view("duke"),
        hand = L =>
          L.map(said).join(", ") + " (" + count(L.filter(c => c !== "?")).n + (L.includes("?") ? " showing" : "") + ")",
        ended = q => (came(q) > 0 ? "won " + came(q) : came(q) < 0 ? "lost " + -came(q) : "came out even"),
        // (a name is what somebody calls themselves)
        line = q =>
          (q.id === s.id ? "You" : JSON.stringify(q.name)) +
          ": " +
          (q.bet
            ? hands(q)
                .map(
                  h => h.bet + " staked" + (h.hand.length ? ", " + hand(h.hand) : "") + (h.state ? ", " + h.state : ""),
                )
                .join("; other hand: ")
            : v.phase === "bets" || v.phase === "done"
              ? "nothing staked"
              : "sits this one out") +
          (v.phase === "done" && q.bet ? ", " + ended(q) : "") +
          ".",
        can = minds.can(id);
      return [
        v.dealer.length ? "The dealer: " + hand(v.dealer) + "." : "No cards are dealt yet.",
        ...v.seats.map(line),
        "You have " +
          purseOf(id) +
          " shells" +
          (s.lent && v.phase === "done" ? ", " + LOAN + " of them lent to you, for you had none left" : "") +
          ".",
        can.length ? "You can now: " + can.join(", ") + ", or get up." : "It is not your turn.",
      ].join("\n");
    },
  };
  const start = h => {
    H = h;
    N = TOGETHER;
  };
  // sitting down and getting up again
  const sit = () => {
      line = H.pick(H.words.cards.hello);
      if (N.visiting()) V = null;
      CARDTABLE.sit(H.cam());
      act("sit");
    },
    up = () => {
      if (V) act("up");
      if (!N.on() || N.visiting()) V = null;
      CARDTABLE.up();
    },
    // forty shells for something to put out
    swaps = () => (shells() >= SWAP + STAKES[0] && H.gifts() ? SWAP : 0),
    swap = () => {
      const t = swaps() && H.gift();
      if (!t) return;
      S().shells = shells() - SWAP;
      H.log("Swapped " + SWAP + " shells at the card table for: " + t.name.toLowerCase() + ".");
      H.toast("It's under Create.", "Yours now: " + t.name.toLowerCase());
      H.keep();
    };
  // The player's own chair, not an agent's resident chair. Only the public
  // table view and the same actions the player can take are exposed.
  const playerBot = (what, n) => {
    const s = mine(),
      seated = CARDTABLE.on && s && !s.gone,
      no = text => ({ ok: false, text, status: "refused" }),
      legal =
        !seated || CARDTABLE.busy
          ? []
          : V.phase === "done" || (V.phase === "bets" && !s.bet)
            ? STAKES.filter(k => k <= shells()).map(k => "bet " + k)
            : V.phase === "play" && V.turn === me()
              ? ["hit", "stand", ...["double", "split"].filter(more)]
              : [];
    if (what === "look") {
      const lines = ["You have " + shells() + " shells."];
      if (!seated) lines.push(CARDTABLE.on ? "Waiting for your chair." : "You aren't sitting at the card table.");
      else {
        lines.push("Table: " + V.phase + ".");
        if (V.dealer.length) lines.push("Dealer: " + V.dealer.map(said).join(", ") + ".");
        for (const q of V.seats)
          lines.push(
            (q.id === me() ? "You" : JSON.stringify(q.name)) +
              ": " +
              hands(q)
                .map(h => h.bet + " staked; " + h.hand.map(said).join(", ") + (h.state ? "; " + h.state : ""))
                .join(" / ") +
              (V.phase === "done" ? "; net " + came(q) : ""),
          );
        lines.push(legal.length ? "You can: " + legal.join(", ") + "." : "No play available just now.");
      }
      if (CARDTABLE.on) lines.push("You can get up.");
      return { ok: true, text: lines.join("\n"), status: "observed" };
    }
    if (!CARDTABLE.on) return no("Go to the card table and sit first.");
    if (what === "up") up();
    else {
      if (!legal.includes(what === "bet" ? "bet " + n : what))
        return no("That play is not available. Call cards look.");
      act(what, n);
    }
    return { ok: true, text: "Card action submitted. Call cards look for its outcome.", status: "submitted" };
  };
  return {
    // so many more in the purse
    earn: n => (S().shells = shells() + n),
    purse: shells,
    playerBot,
    minds,
    Table,
    count,
    natural,
    hands,
    came,
    more,
    boast: () => {
      if (boast) H.toast(...boast);
      boast = null;
    },
    get bank() {
      return bank();
    },
    get run() {
      return run;
    },
    get broke() {
      return broke;
    },
    pack,
    STAKES,
    start,
    tick,
    me,
    swaps,
    swap,
    get line() {
      return line;
    },
    sit,
    up,
    act,
    heard,
    told,
    left,
    reset,
    good,
    get view() {
      return V;
    },
    get table() {
      return T;
    },
  };
})();
