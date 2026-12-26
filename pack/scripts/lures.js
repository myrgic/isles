// What is put out on an island draws critters: a lamp those that glow, flowers whatever flies. bugs.js asks here who comes and where to, and what the one that walks along goes to have a look at; bag.js and the Create page say what draws whom. Author: Cog.
"use strict";
const LURES = (() => {
  // which nature likes to be near what (words.js, things)
  const DRAWS = {
      wing: ["flower", "w_beehive", "w_flag", "balloons", "w_gramophone"],
      leaf: ["shrub", "pot_palm", "bonsai", "parasol", "w_potleaf", "w_beanleaf", "w_leafrug", "w_scarecrow"],
      horn: ["log", "w_mushroom", "w_drums", "w_swing", "w_knight", "bicycle", "obj_ball"],
      shell: ["tub", "w_well", "w_lilypond", "w_castle", "w_tub", "w_fountain", "w_aquarium", "w_surfboard"],
      fang: ["w_picnic", "w_oven", "crafts", "fs_table", "w_snacks", "w_tent", "w_hammock"],
      glow: ["w_lamp", "w_lavalamp", "w_neonleaf", "lighthouse", "w_telescope", "w_jukebox", "w_snowglobe"],
      odd: ["w_clock", "w_arcade", "w_dragon", "w_gnome"],
    },
    OF = Object.fromEntries(Object.entries(DRAWS).flatMap(([t, L]) => L.map(n => [n, t]))),
    // how near one has to be to it for anybody to come, how much likelier they are, and how often they come right up to it
    FAR = 80,
    MORE_OF = 3,
    UP_TO = 0.7;
  const of = n => (Object.hasOwn(OF, n) ? OF[n] : ""),
    // (what was put out, by whoever lives here or, over at a friend's, by the friend: fixed 1 is what belongs to the land)
    put = p => p.fixed !== 1,
    near = (props, m) => props.filter(p => put(p) && of(p.name) && Math.hypot(p.x - m.x, p.z - m.z) < FAR);
  return {
    of,
    put,
    // {nature: the things about that draw it}
    about: (props, m) => {
      const L = {};
      for (const p of near(props, m)) (L[of(p.name)] || (L[of(p.name)] = [])).push(p);
      return L;
    },
    // how much likelier one of that nature is, with those about. (Ten lamps draw no more than one: it isn't who has most)
    times: (L, t) => (L[t] ? MORE_OF : 1),
    // where it turns up: by one of them, or null for anywhere
    spot: (L, t) => {
      if (!L[t] || Math.random() > UP_TO) return null;
      const p = L[t][Math.floor(Math.random() * L[t].length)],
        a = Math.random() * Math.PI * 2,
        r = p.r + 5 + Math.random() * 7;
      return [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r];
    },
    // in words, for whoever chooses what to put out
    says: n => (of(n) ? "Draws " + BUGDATA.natures[of(n)].name + " critters" : ""),
  };
})();
