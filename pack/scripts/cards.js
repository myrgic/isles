// Cards on the isles: a table of blackjack on Hearth Isle, for shells, alone or with friends over (together.js). The Duke deals, or whoever is about when he isn't. Nobody can go broke: who has no shells left is lent some.
// The rules: two packs, shuffled for every round; the dealer draws to 17 and stands on it; twenty-one with the first two cards pays three for two; double on the first two; no splitting. The host's page holds the table, and what a visitor sees of it never has the dealer's covered card in it.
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
      const more = this.seats.length > 1;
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
          .map(s => ({ id: s.id, name: s.name, bet: s.bet, hand: s.hand.slice(), state: s.state, net: s.net })),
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
  const mine = () => (V && V.seats.find(s => s.id === me())) || null;
  // what a round came to goes into one's own purse, once
  const show = v => {
    V = v;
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
    redraw();
  };
  const share = () => {
    const v = T.view(dealer ? dealer.name : "duke");
    show(v);
    if (N.role === "host") N.send({ t: "table", T: v });
  };
  const host = (i, a, n, name) => {
    if (!T) T = new Table();
    if (a === "sit") T.sit(i, name);
    else if (a === "up") T.up(i);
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
      redraw();
    };
  // ---- who deals: he comes over, and stays while anybody sits there
  let dealer = null;
  const tick = dt => {
    if (N.visiting() || !T) return;
    if (!T.seats.length) {
      dealer = null;
      return;
    }
    if (T.tick(dt)) share();
    if (T.phase === "done" && T.seats.every(s => s.gone)) {
      T.clear();
      return;
    }
    const was = dealer && dealer.name;
    if (!dealer || !H.here(dealer)) dealer = H.fetch();
    if (dealer) {
      H.call(dealer);
      if (was !== dealer.name) share();
    }
  };
  // ---- the page
  const said = c => (c === "?" ? "a covered card" : (RANK[rank(c)] || rank(c)) + " of " + SUIT[suit(c)]);
  // (drawn anew, it keeps the keyboard where the buttons are)
  const redraw = () => {
    if (!H || !H.showing("cards")) return;
    const p = document.getElementById("page"),
      had = p.contains(document.activeElement);
    H.show("cards");
    if (had) {
      const b = p.querySelector(".row button:not(:disabled)");
      if (b) b.focus();
    }
  };
  const page = p => {
    const el = H.el,
      b = (t, f, off) => {
        const e = el("button", "", t);
        e.onclick = f;
        e.disabled = !!off;
        return e;
      },
      hand = (L, n) => {
        const e = el(
          "div",
          "hand",
          ...L.map(c => {
            const q = el(
              "span",
              "card" + (c === "?" ? " back" : /[♥♦]/.test(c) ? " red" : ""),
              ...(c === "?" ? [] : [el("b", "", rank(c)), suit(c)]),
            );
            return q;
          }),
        );
        e.setAttribute("role", "img");
        e.setAttribute("aria-label", L.length ? L.map(said).join(", ") + (n ? ". " + n : "") : "No cards yet");
        return e;
      };
    const s = mine();
    if (!V || !s) {
      p.append(el("p", "dim", N.visiting() ? "Asking for a chair…" : "Pulling up a chair…"));
      return;
    }
    const n = shells(),
      sum = L => {
        const q = count(L.filter(c => c !== "?"));
        return L.length ? (q.soft && q.n < 21 ? "soft " : "") + q.n : "";
      },
      name = H.cap(H.name(V.by));
    const end = { blackjack: "Twenty-one!", bust: "Bust", stand: "Stands", out: "Next round" },
      how = q =>
        V.phase === "done" && q.bet
          ? q.net > 0
            ? "Won " + q.net
            : q.net < 0
              ? "Lost " + -q.net
              : "Evens"
          : V.turn === q.id
            ? q.id === me()
              ? "Your turn"
              : "Thinking"
            : q.state
              ? end[q.state]
              : q.bet
                ? "In"
                : "Choosing";
    const row = (who, L, note, k) => {
      const t = sum(L),
        e = el(
          "div",
          "player" + (k || ""),
          el("div", "", el("b", "", who), el("span", "dim", [t, note].filter(Boolean).join(" · "))),
          hand(L, t),
        );
      return e;
    };
    p.append(
      row(name + ", dealing", V.dealer, V.phase === "dealer" ? "Draws to 17" : ""),
      el("p", "banter", line ? "“" + line + "”" : ""),
      ...V.seats.map(q =>
        row(
          q.id === me() ? "You" : q.name,
          q.hand,
          (q.bet ? q.bet + " shells · " : "") + how(q),
          V.turn === q.id ? " now" : "",
        ),
      ),
    );
    const say = el("p", "purse", "You have " + n + " shell" + (n === 1 ? "" : "s") + ".");
    let acts = [];
    if (V.phase === "play" && V.turn === me())
      acts = [
        b("Hit", () => act("hit")),
        b("Stand", () => act("stand")),
        ...(s.hand.length === 2 ? [b("Double", () => act("double"), s.bet * 2 > n)] : []),
      ];
    else if (V.phase === "done" || (V.phase === "bets" && !s.bet))
      acts = STAKES.map(k => b("Bet " + k, () => act("bet", k), k > n));
    else
      acts = [
        el(
          "span",
          "dim",
          V.phase === "dealer"
            ? name + " draws…"
            : V.phase === "bets"
              ? "Waiting for the others…"
              : s.state === "out"
                ? "You're in from the next round."
                : "Waiting for the others…",
        ),
      ];
    p.append(el("div", "row", ...acts), say);
    if (n >= SWAP + STAKES[0] && H.gifts() && (V.phase === "done" || V.phase === "bets"))
      p.append(
        el(
          "div",
          "row",
          b("Swap " + SWAP + " shells for something to put out", () => {
            const t = H.gift();
            if (!t) return;
            S().shells = shells() - SWAP;
            line = H.pick(H.words.cards.swap);
            H.log("Swapped " + SWAP + " shells at the card table for: " + t.name.toLowerCase() + ".");
            H.toast("It's under Put things out.", "Yours now: " + t.name.toLowerCase());
            H.keep();
            redraw();
          }),
        ),
      );
    const live = el(
      "p",
      "hear",
      [line, s.hand.length ? "You: " + sum(s.hand) + ", " + how(s) : ""].filter(Boolean).join(" "),
    );
    live.setAttribute("role", "status");
    p.append(live);
  };
  const start = h => {
    H = h;
    N = TOGETHER;
  };
  // sitting down and getting up again
  const sit = () => {
      line = line || H.pick(H.words.cards.hello);
      act("sit");
      H.show("cards");
    },
    up = () => {
      if (V) act("up");
      if (!N.on() || N.visiting()) V = null;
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
    page,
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
