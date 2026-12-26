// Critters and what there is to eat: what lies about on the isles (MORE.FOODS, kept in the pantry) can be fed to one of yours, given to it to hold for a battle, or put out for a wild one so that the jar holds better. What a food does, who likes what best, and the words; where it is pressed is bag.js and bugs.js. A critter that holds something has it as m.holds, the food's own word. Author: Cog.
"use strict";
const SNACKS = (() => {
  // what each does when one that holds it is down to half its health: heal: so much of all it has; or one of what a move can change; or wake.
  // (Trim is not for critters)
  const FOODS = {
      i_apple: { heal: 0.3 },
      i_egg: { heal: 0.3 },
      i_shroom: { heal: 0.25 },
      i_coconut: { heal: 0.4 },
      i_honey: { heal: 0.4 },
      i_cone: { up: "guard" },
      i_pepper: { up: "hit" },
      i_glow: { up: "aim" },
      i_berry: { up: "quick" },
      i_lotus: { wake: 1 },
    },
    // what each nature likes best. It does half as much again for those, or twice
    BEST = {
      horn: "i_pepper",
      shell: "i_lotus",
      fang: "i_egg",
      wing: "i_berry",
      leaf: "i_honey",
      glow: "i_glow",
      odd: "i_shroom",
    },
    UP = {
      hit: "Makes it hit harder",
      guard: "Makes it harder to hurt",
      aim: "Makes it see better",
      quick: "Makes it quicker",
    },
    // what is learnt from a meal, and how much better a jar holds. [any, the one it likes best]
    LEARN = [5, 15],
    JAR = [1.25, 1.6];
  const ok = f => typeof f === "string" && Object.hasOwn(FOODS, f),
    likes = (k, f) => BEST[CRITTERS.KINDS[k].t] === f,
    name = f => MORE.FOODS[f].toLowerCase(),
    // what there is of those a critter would eat: [[food, how many]]
    got = () => {
      const P = MORE.mine().pantry;
      return Object.keys(FOODS)
        .filter(f => P[f] > 0)
        .map(f => [f, P[f]]);
    },
    // it is found out what this kind likes best (m: whoever it was). True if that is news
    learns = (m, f) => likes(m.k, f) && DEX.likes(m, name(f));
  return {
    FOODS,
    BEST,
    ok,
    likes,
    name,
    got,
    learns,
    // how much better a jar holds after that
    jar: (k, f) => JAR[+likes(k, f)],
    learn: (k, f) => LEARN[+likes(k, f)],
    // what it is good for when it is held, in words
    does: f => {
      const q = FOODS[f];
      return q.heal ? "Gives back some health" : q.up ? UP[q.up] : "Wakes it up";
    },
    // {heal, up, by, wake}: what it does for one of that kind
    effect: (k, f) => {
      const q = FOODS[f],
        best = likes(k, f);
      return q.heal
        ? { heal: q.heal * (best ? 1.5 : 1) }
        : q.up
          ? { up: q.up, by: best ? 2 : 1 }
          : { wake: 1, heal: best ? 0.3 : 0.15 };
    },
    // to hold, out of the pantry; what it held goes back there. Nothing: only that
    hold: (m, f) => {
      if (f && !(ok(f) && MORE.mine().pantry[f] > 0)) return false;
      if (ok(m.holds)) MORE.add(m.holds);
      delete m.holds;
      if (f) {
        MORE.add(f, -1);
        m.holds = f;
      }
      return true;
    },
  };
})();
