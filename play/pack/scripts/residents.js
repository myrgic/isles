// Residents: whoever lives on the isles with a folder of their own, residents/NAME, instead of a line in each of the game's lists. Whoever looks after one changes that folder and nothing else.
//   who.js     data: {id, name, of: whose eidolon they are, persona: what an agent who thinks for them is told, quirk, home: an island of ours to live on if there is no room for their own, beside: the id of the resident on whose island they live, if they have none of their own (that one comes before them in ALL here), and what they are like at things, each of which may be left out:
//              hue: the colour their name stands on, plays: their instrument by the fire, cards: how they play (cards.js), rows: how they row (regatta.js), city: what they are called in Rince City, leaves: what they aren't asked to, "seek" (hide and seek) or "row",
//              battle: {on: what they play on, team: their critters and how far each has come, say: before and after}, at the table (bugs.js), cup: the same without on, and in: which cup of the league they come for (league.js),
//              court: which card of the pack has their picture (cardtable.js), hat: how it sits on them, [up, back, how large] (more.js), floats: they leave no footprints (stride.js), statue: [which place in the ring under the sea, how they stand there] (deep.js), idle: they only stand about in Rince City (mmo.js), asides: lines in which they let on what they are (WORDS.asides),
//              says, between: what they say of their own accord, for those without a pack, and what they have with one other (WORDS.between)}
//   pack.json  a pack like any that a player loads (packs.js; packs/isles/README.md, "Packs of data"): their island, critters, fish. The character in it with the resident's own id is the resident: its looks, height, lines and island are theirs
//   there.json who they are in a world of its own (engram.js), by its id, such as greenhorn: {tall, model: a shape as shape.js has them}. It may be left out: then they go as they are, in the place's hat
// A new one: their folder, two lines in pack.json and one in ALL here (one and no pack.json if they look like a model of ours and live on an island of ours), and out of the lists they were in. The pack is there without being loaded, and isn't in a save. Whoever has loaded a pack with the same id plays with that one instead: so a new version can be tried in the game as it is, before it goes in here.
// It comes before all that asks for it.
"use strict";
const RESIDENTS = (() => {
  const ALL = [
      // (these two live on an island of ours, and look as their models do: they have no pack)
      { who: WINGNUT },
      { who: ROOK },
      { who: COG, pack: COG_PACK, there: COG_THERE },
      { who: SLOW, pack: SLOW_PACK },
    ],
    has = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    of = id => (ALL.find(r => r.who.id === id) || { who: {} }).who;
  for (const { who } of ALL) {
    WORDS.names[who.id] = who.name;
    WORDS.quirk[who.id] = who.quirk;
    WORDS.homes[who.id] = who.home;
    if (who.between) WORDS.between.push(...who.between);
    if (who.asides) WORDS.asides.says[who.id] = who.asides;
    if (who.battle) {
      // (easiest first)
      const T = BUGDATA.table,
        n = T.findIndex(f => f.team[0][1] > who.battle.team[0][1]);
      T.splice(n < 0 ? T.length : n, 0, { who: who.id, ...who.battle });
    }
    if (who.of) WORDS.eidolons[who.id] = { of: who.of, persona: who.persona };
  }
  return {
    // {id: what who.js says of that}, for a list of one's own
    each: k => Object.fromEntries(ALL.filter(r => has(r.who, k)).map(r => [r.who.id, r.who[k]])),
    leaves: (id, what) => (of(id).leaves || []).includes(what),
    floats: id => !!of(id).floats,
    idle: id => !!of(id).idle,
    home: id => of(id).home,
    // on whose island they live, or ""
    beside: id => of(id).beside || "",
    // the form they have in a world of its own, or null
    there: (id, place) => {
      const r = ALL.find(r => r.who.id === id);
      return r && r.there && has(r.there, place) ? r.there[place] : null;
    },
    // (and an island of ours that nobody lives on)
    packs: () => [...ALL.filter(r => r.pack).map(r => r.pack), HANDHOLD_PACK],
    // what they say of their own accord, where that isn't in a pack
    says: id => of(id).says || [],
    // whose pack that is: the resident's id, or ""
    whose: id => (ALL.find(r => r.pack && r.pack.id === id) || { who: { id: "" } }).who.id,
  };
})();
