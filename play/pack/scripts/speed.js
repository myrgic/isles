// How fast people get about on foot, in units a second: the same for everybody, however long the legs. Without this each goes by its own stride (`speed` in area/area.js), and Rince was over three times as fast as Slowbrow. Animals, mobs and the dragon still go by theirs.
//   SPEED.by          how much faster whoever plays is than that, on foot and on deck: 1 unless somebody has set it, and always 1 on a visit and in a game with others
//   SPEED.set(1.5)    sets it, from SPEED.least to SPEED.most, and gives back what it is now; anything but a number changes nothing
// It is for trying things out: it isn't kept, and it stands beside A.st.haste, which hats, the hoverboard and High Tide use. Friends only see where somebody is, so they need to know nothing of it. Author: Cog.
const SPEED = {
  walk: 20,
  // how high all of them jump, and how tall the camera takes them to be (so that it is as far off for each)
  hop: 4.1,
  high: 17,
  run: 47,
  own: 1,
  // (on somebody else's isles, and in a game with others, everybody goes at the speed of the game; after it one has one's own back)
  fair: () => false,
  get by() {
    return this.fair() ? 1 : this.own;
  },
  least: 0.25,
  most: 3,
  set(v) {
    if (Number.isFinite(v)) this.own = Math.min(this.most, Math.max(this.least, v));
    return this.by;
  },
  // whom it is for: people, those a player has made too, and whoever plays in the form they have in another world (engram.js)
  evens: b => !b.K.flies && Object.hasOwn(WORDS.names, ENGRAM.real(b.name)),
};
