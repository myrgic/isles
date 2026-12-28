// The one door for chance, and the one for the clock: whatever decides what somebody gets asks here, so that what came by chance can be had again. Needs no page.
//   CHANCE.of(name)       the dice of that name, always the same ones: {roll(): 0 up to 1, whole(): 1 to 4294967295, one(list), likely(p): true that often}
//   CHANCE.seed           the number all of them follow from. A new one each time the game is opened, and it stands in the log
//   CHANCE.begin(seed)    all dice from the beginning again, by that seed (or a new one), and gives it back. In the console: chance SEED
//   CHANCE.dice(seed)     dice by themselves, for something with a seed of its own, such as a battle
//   CLOCK.now(), CLOCK.today()   the time as Date.now() has it, and as a Date
//   CLOCK.set(ms)         for tests only: it is that time now and goes on from there; without a time it is the real one again. (Whatever is saved meanwhile bears the wrong time)
//
// Each kind of thing has dice of its own (a fish on the line, a critter in the grass): so one more fish changes nothing about the next critter. Dice are thrown when something is decided, and never once a picture: how many pictures there are differs every time. What is only to be looked at or heard (sparks, gulls, who says what) needs none of this and stays with Math.random. Two friends' battle doesn't take its seed from here, since theirs is told to the other page, and ids come from crypto: nobody is to work out the next.
"use strict";
const CHANCE = (() => {
  const all = new Map();
  let seed = 0;
  // whole numbers all the way, so that they fall alike in every browser. Records of battles hang on these very dice (record.js): they stay as they are
  const dice = seed => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // a seed for each name (FNV-1a, begun from the one for all)
  const named = name => {
    let h = (2166136261 ^ seed) >>> 0;
    for (const c of name) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    return h;
  };
  const of = name => {
    let d = all.get(name);
    if (!d) {
      let r = dice(named(name));
      const roll = () => r();
      d = {
        roll,
        whole: () => 1 + Math.floor(roll() * 4294967295),
        one: L => L[Math.floor(roll() * L.length)],
        likely: p => roll() < p,
        again: () => void (r = dice(named(name))),
      };
      all.set(name, d);
    }
    return d;
  };
  const begin = (n = Math.floor(Math.random() * 4294967296)) => {
    if (!Number.isInteger(n) || n < 0 || n > 4294967295) throw new Error("A seed is a whole number, 0 to 4294967295.");
    seed = n;
    // (whoever holds dice already holds the right ones)
    for (const d of all.values()) d.again();
    return seed;
  };
  begin();
  return {
    of,
    begin,
    dice,
    get seed() {
      return seed;
    },
  };
})();
const CLOCK = (() => {
  let off = 0;
  const now = () => Date.now() + off;
  return {
    now,
    today: () => new Date(now()),
    set: ms => void (off = ms === undefined ? 0 : ms - Date.now()),
  };
})();
