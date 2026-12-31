// The parts of the save that no script has to itself, and the mending of all the others. A save is one object (S in isles.js); each part of it, a name right under S, is written by one script or a few that belong together, and systems/structure.json says which ("save"). Others ask that script. What everybody adds to is written here:
//   SAVE.first(k)      true the first time ever, and false from then on: if (SAVE.first("swum")) H.log("Went for a swim.");
//   SAVE.had(k)        whether that was, or how often it was counted
//   SAVE.count(k)      once more: how often now
//   SAVE.give(id)      a thing is mine from now on, to be put out under Create
//   SAVE.part(k, f)    what a script does with its part of a save that was just read: f(what is there, if anything) gives back what it is to be. Without anything it is taken out
//   SAVE.part(k, f, g)  and g(what is there): what lies by who it is, {id: ...}. Somebody who gets another id takes that along (SAVE.swap(was, id))
// For isles.js: SAVE.start(() => the save), and SAVE.mend() once the packs are in.
"use strict";
const SAVE = (() => {
  let S = null;
  const parts = new Map(),
    had = k => S().firsts[k] || 0,
    count = k => (S().firsts[k] = had(k) + 1);
  return {
    start: f => void (S = f),
    part: (k, f, g) => void parts.set(k, [f, g]),
    mend: () => {
      const q = S();
      for (const [k, [f]] of parts) {
        const v = f(q[k]);
        if (v === undefined) delete q[k];
        else q[k] = v;
      }
    },
    swap: (was, id) => {
      for (const [k, [, g]] of parts) {
        const q = g && S()[k] && g(S()[k]);
        if (!q || !Object.hasOwn(q, was)) continue;
        q[id] = q[was];
        delete q[was];
      }
    },
    had,
    count,
    first: k => !had(k) && !!count(k),
    give: id => void (S().have[id] = 1),
  };
})();
