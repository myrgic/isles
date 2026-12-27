// Now and then somebody on the isles lets on that they know what they are: words in a file, on the other side of a pane of glass. The words are in words.js (`asides`); this says when. Rarely, or it is no longer a wink: one talk in nine, never twice in twenty minutes, to nobody who is new, never while friends are over or one is at theirs (what is said goes to their pages too), and nobody says the same again before the rest has been said. isles.js, locals.js and market.js ask `of` when somebody is talked to, and `between` when two of them begin to talk. Kept in S.aside: {at: when the last one was, said: [the lines]}. Author: Cog.
"use strict";
const ASIDE = (() => {
  const ODDS = 1 / 9,
    APART = 20 * 6e4,
    DAY = 864e5,
    SOON = 10 * 6e4; // (how long somebody who was away has just come back)
  let H = null,
    begun = 0,
    away = 0, // how long nobody had been here, as the game was opened; 0: they never had been
    due = false; // (asked for in the console: the next that can be said is said)
  // a line is its words, or [when, its words]: only while that is so
  const WHEN = {
    late: () => new Date().getHours() >= 1 && new Date().getHours() < 5,
    back: () => away > DAY && Date.now() - begun < SOON,
    dev: () => H.dev,
  };
  const mine = () => {
    const q = H.S.aside && typeof H.S.aside === "object" ? H.S.aside : {};
    return (H.S.aside = {
      at: Number.isFinite(q.at) && q.at <= Date.now() ? q.at : 0,
      said: Array.isArray(q.said) ? q.said.filter(t => typeof t === "string" && all().includes(t)) : [],
    });
  };
  const text = l => (Array.isArray(l) ? l[1] : l),
    pair = q => q[2][0],
    all = () => [...Object.values(H.words.says).flat().map(text), ...H.words.between.map(pair)],
    may = asked => asked || (away > 0 && !H.busy() && Date.now() - mine().at > APART && Math.random() < ODDS);
  // one of L that hasn't been said, those that are only true just now first; id: what is remembered of it
  const pick = (L, id, rare, asked) => {
    if (!L.length || H.company() || !may(asked)) return null;
    const q = mine();
    let N = L.filter(l => !q.said.includes(id(l)));
    if (!N.length) {
      q.said = q.said.filter(t => !L.some(l => id(l) === t));
      N = L;
    }
    const now = N.filter(rare),
      l = H.one(now.length ? now : N);
    q.said.push(id(l));
    q.at = Date.now();
    if (asked) due = false;
    H.keep();
    return l;
  };
  return {
    start: h => {
      H = h;
      begun = Date.now();
      away = H.S.last ? Math.max(1, begun - H.S.last) : 0;
      DEV.command("wink", {
        say: "has the next one who can say so let on that this is a game",
        run: () => ((due = true), "Talk to " + Object.keys(H.words.says).map(H.name).join(", ") + "."),
      });
    },
    // what who says to whoever plays, instead of what they were going to; null: nothing out of the ordinary
    of: who => {
      const L = Object.hasOwn(H.words.says, who) ? H.words.says[who] : [],
        l = pick(L.filter(l => !Array.isArray(l) || WHEN[l[0]]()), text, l => Array.isArray(l), due); // prettier-ignore
      return l && text(l);
    },
    // what these two say to each other, as in `between`; null as above
    between: (a, b) =>
      pick(H.words.between.filter(q => q.includes(a) && q.includes(b)), pair, () => false), // prettier-ignore
  };
})();
