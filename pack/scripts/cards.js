// Cards on the isles: a table of blackjack on Hearth Isle, for shells, alone or with friends over (together.js). The Duke deals, or whoever is about when he isn't. Nobody can go broke: who has no shells left is lent some.
// The rules: two packs, shuffled for every round; the dealer draws to 17 and stands on it; twenty-one with the first two cards pays three for two; double on the first two; no splitting. The host's page holds the table, and what a visitor sees of it never has the dealer's covered card in it.
// What is seen of it, the cards and the shells and whoever sits there, is cardtable.js: this file only knows how things stand.
// CARDS.Table is the game alone, without a page (tests/isles-cards.js). For a script: CARDS.act(what, n), CARDS.view. Author: Cog.
"use strict";
const CARDS = (() => {
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
    SUITS = ["♠", "♥", "♦", "♣"],
    STAKES = [2, 4, 10],
    START = 20,
    LOAN = 10,
    SWAP = 40;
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
    natural = H => H.length === 2 && count(H).n === 21;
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
      if (!s.state) s.state = "stand";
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
      const B = this.seats.filter(s => s.bet);
      if (B.length && (force || B.length === this.seats.length)) this.deal();
    }
    clear() {
      this.seats = this.seats.filter(s => !s.gone);
      for (const s of this.seats) Object.assign(s, { bet: 0, hand: [], state: "", net: 0 });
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
      for (const s of this.seats) if (!s.bet) s.state = "out";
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
      const i = this.seats.findIndex(s => s.bet && !s.state);
      if (i >= 0) {
        this.turn = i;
        return;
      }
      this.turn = -1;
      if (this.seats.some(s => s.state === "stand")) this.phase = "dealer";
      else this.settle();
    }
    hit(id) {
      const s = this.at;
      if (!s || s.id !== id) return false;
      this.t = 0;
      s.hand.push(this.P.pop());
      const n = count(s.hand).n;
      if (n > 21) s.state = "bust";
      else if (n === 21) s.state = "stand";
      if (s.state) this.next();
      return true;
    }
    stand(id) {
      const s = this.at;
      if (!s || s.id !== id) return false;
      s.state = "stand";
      this.next();
      return true;
    }
    double(id) {
      const s = this.at;
      if (!s || s.id !== id || s.hand.length !== 2) return false;
      s.bet *= 2;
      s.hand.push(this.P.pop());
      s.state = count(s.hand).n > 21 ? "bust" : "stand";
      this.next();
      return true;
    }
    settle() {
      const d = count(this.dealer).n,
        nat = natural(this.dealer);
      for (const s of this.seats) {
        if (!s.bet) continue;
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
      const more = this.seats.filter(s => !s.npc).length > 1; // (one alone with the friends who live here has all the time there is)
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
    wordAt = "";
  const S = () => H.S,
    shells = () => (Number.isFinite(S().shells) && S().shells >= 0 ? Math.floor(S().shells) : START),
    me = () => (N.on() ? N.id : 0);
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
    const seats = [];
    for (const s of v.seats) {
      if (
        !s ||
        !int(s.id, 0, 3) ||
        !int(s.bet, 0, 20) ||
        !STATES.includes(s.state) ||
        !hand(s.hand) ||
        typeof s.net !== "number" ||
        !int(s.net, -20, 20)
      )
        return null;
      seats.push({
        id: s.id,
        name: H.clean(s.name, 16) || "A friend",
        as: s.id === me() ? H.me() : H.has(s.as) ? s.as : "bear",
        npc: s.npc === 1 ? 1 : 0,
        bet: s.bet,
        hand: s.hand,
        state: s.state,
        net: s.net,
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
            : s.net > 0
              ? s.state === "blackjack"
                ? "natural"
                : v.word === "bust"
                  ? "bust"
                  : "lose"
              : s.net < 0
                ? "win"
                : "push";
      line = H.pick(W[k]);
    }
    if (v.phase === "done" && s && s.bet && paid !== v.round) {
      paid = v.round;
      let n = shells() + s.net;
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
      n = s && s.hand.length ? count(s.hand).n : 0;
    if (e)
      e.textContent = [
        v.dealer.length ? "The dealer shows " + v.dealer.map(said).join(", ") + "." : "",
        n ? "You have " + s.hand.map(said).join(", ") + ": " + n + "." : "",
        v.turn === me() ? "Your turn." : "",
        v.phase === "done" && s && s.bet
          ? s.net > 0
            ? "You won " + s.net + "."
            : s.net < 0
              ? "You lost " + -s.net + "."
              : "Evens."
          : "",
      ]
        .filter(Boolean)
        .join(" ");
  };
  const share = () => {
    const v = T.view(dealer ? dealer.name : "duke");
    show(v);
    if (N.role === "host") N.send({ t: "table", T: v });
  };
  const host = (i, a, n, name) => {
    if (!T) T = new Table();
    if (a === "sit") {
      // (a friend who lives here makes room for one who has come over)
      const s = T.seat(i);
      if (s && s.npc) T.up(i);
      else if (!s && T.seats.filter(q => !q.gone).length >= 4) {
        const q = T.seats.find(q => q.npc && !q.gone);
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
    else return;
    share();
  };
  const act = (a, n) => {
    const s = mine();
    if ((a === "bet" && n > shells()) || (a === "double" && s && s.bet * 2 > shells())) return;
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
    if (!people()) {
      // (nobody left to play with: the others get up as well)
      T = null;
      dealer = null;
      return;
    }
    // what has happened is seen to happen before anything more does
    if (!CARDTABLE.busy) {
      const was = T.phase + T.round;
      if (T.tick(dt) || plays() || company()) share();
      if (was !== T.phase + T.round) T.t = 0;
    }
    const was = dealer && dealer.name;
    if (!dealer || !H.here(dealer)) dealer = H.fetch();
    if (dealer) {
      H.call(dealer);
      if (was !== dealer.name) share();
    }
  };
  // ---- the friends in the other chairs. They sit down when somebody does, make room for whoever comes over, and each plays as they are: stop: what they stand on (nobody waits for them, and they wait for the cards to land)
  const WAYS = {
      rince: { stop: 18, stake: [10, 10, 4], slow: 0.5, double: 1 },
      vroku: { stop: 17, stake: [4, 10], slow: 1, double: 1 },
      slowbrow: { stop: 15, stake: [2, 2, 4], slow: 2.2 },
      bobobson: { stop: 16, stake: [10, 2], slow: 0.7 },
      furry: { stop: 17, stake: [4, 4, 10], slow: 0.6, double: 1 },
      duke: { stop: 17, stake: [4], slow: 1.4 },
      wingnut: { stop: 17, stake: [2, 4], slow: 1.1, double: 1 },
      cog: { stop: 17, stake: [4], slow: 0.8, double: 1 },
    },
    CHAIRS = 3,
    any1 = L => L[any(L.length)];
  const people = () => T.seats.filter(s => !s.npc && !s.gone).length;
  const company = () => {
    if (!people()) return;
    const here = T.seats.filter(s => !s.gone);
    if (here.length >= CHAIRS || (T.phase !== "bets" && T.phase !== "done")) return;
    const id = [3, 2, 1, 0].find(i => i !== me() && !T.seat(i) && !(N.on() && H.over(i))),
      who = H.company().find(n => !(dealer && dealer.name === n) && !here.some(s => s.as === n));
    if (id === undefined || !who) return;
    T.sit(id, H.cap(H.name(who)));
    Object.assign(T.seat(id), { npc: 1, as: who });
    return true;
  };
  const plays = () => {
    const s = T.at;
    if (T.phase === "bets" && T.t > 0.3 && T.seats.some(q => !q.npc && q.bet)) {
      const q = T.seats.find(q => q.npc && !q.bet);
      if (q) return T.bet(q.id, any1((WAYS[q.as] || WAYS.duke).stake));
    }
    if (!s || !s.npc) return;
    const w = WAYS[s.as] || WAYS.duke,
      q = count(s.hand),
      up = count([T.dealer[0]]).n;
    if (T.t < 0.35 + w.slow * 0.45) return;
    // (against a poor card of the dealer's one stops sooner, but for those who never do)
    const stop = q.soft ? 18 : up >= 4 && up <= 6 && w.stop < 18 ? 13 : w.stop;
    if (w.double && s.hand.length === 2 && (q.n === 11 || q.n === 10) && up < 10) return T.double(s.id);
    return q.n < stop ? T.hit(s.id) : T.stand(s.id);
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
  return {
    // so many more in the purse
    earn: n => (S().shells = shells() + n),
    purse: shells,
    Table,
    count,
    natural,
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
