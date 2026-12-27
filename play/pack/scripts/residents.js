// Residents: whoever lives on the isles with a folder of their own, residents/NAME, instead of a line in each of the game's lists. Whoever looks after one changes that folder and nothing else.
//   who.js     data: {id, name, of: whose eidolon they are, persona: what an agent who thinks for them is told, quirk, home: an island of ours to live on if there is no room for their own, and what they are like at things, each of which may be left out:
//              hue: the colour their name stands on, plays: their instrument by the fire, cards: how they play (cards.js), rows: how they row (regatta.js), city: what they are called in Rince City, leaves: what they aren't asked to, "seek" (hide and seek) or "row"}
//   pack.json  a pack like any that a player loads (packs.js; packs/isles/README.md, "Packs of data"): their island, critters, fish. The character in it with the resident's own id is the resident: its looks, height, lines and island are theirs
// A new one: their folder, two lines in pack.json and one in ALL here, and out of the lists they were in. The pack is there without being loaded, and isn't in a save. Whoever has loaded a pack with the same id plays with that one instead: so a new version can be tried in the game as it is, before it goes in here.
// It comes before all that asks for it.
"use strict";
const RESIDENTS = (() => {
  const ALL = [
      { who: COG, pack: COG_PACK },
      { who: SLOW, pack: SLOW_PACK },
    ],
    has = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    of = id => (ALL.find(r => r.who.id === id) || { who: {} }).who;
  for (const { who } of ALL) {
    WORDS.names[who.id] = who.name;
    WORDS.quirk[who.id] = who.quirk;
    WORDS.homes[who.id] = who.home;
    if (who.of) WORDS.eidolons[who.id] = { of: who.of, persona: who.persona };
  }
  return {
    // {id: what who.js says of that}, for a list of one's own
    each: k => Object.fromEntries(ALL.filter(r => has(r.who, k)).map(r => [r.who.id, r.who[k]])),
    leaves: (id, what) => (of(id).leaves || []).includes(what),
    home: id => of(id).home,
    packs: () => ALL.map(r => r.pack),
    // whose pack that is: the resident's id, or ""
    whose: id => (ALL.find(r => r.pack.id === id) || { who: { id: "" } }).who.id,
  };
})();
