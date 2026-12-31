// Packs of data that anybody can write, for the Isles: characters, islands, fish and visitors in one small file, with nothing to build and no code in it. (packs/README.md speaks of another sort: this whole game is a pack to the engine. In here a pack is what a player loads into it.)
//   {"isles": "pack/1", "id": "tidepool", "name", "version", "by", "about", "share": false if the file isn't to be handed on in the game,
//    "characters": [as Create saves them, and "lives": an island], "islands": [as in made.js], "fish": [...], "visitors": [...]}
// GUIDE says all of it. check is the only way in, from a file, from what is kept and from a friend's page: it gives the pack back as it is kept, or says in words what is wrong and where. Whatever comes out of a pack is called by the pack's id, a colon and its own, or by a sum of the two, so that no pack can take the place of something of ours or of another's.
// The packs are the device's (localStorage, "isles1packs"), and which of them are on is the save's (S.packs: their ids). So a save opens without its packs as well: what it says of them waits there until they are back. What is on is put in place as the game begins, so a change wants the page loaded again.
// "seal" is its author's: {key: the author's, open to all, n: a number that goes up, sig}. isles-pack.js puts it there, courier.js reads it. What is sealed is kept and handed on letter for letter as its author wrote it (raw), or the seal would be good for nothing at the next friend; what the game plays with is what check makes of it, here as everywhere.
// Packs that come with the game are in builtin and residents, with how to write one: builtin/README.md.
// made.js calls load, isles.js the page. Author: Cog.
"use strict";
const PACKS = (() => {
  const KIND = "pack/1",
    KEPT = "isles1packs",
    // (for all packs that are on together: characters and islands, since each of them costs every friend who is over as well)
    MOST = {
      packs: 24,
      bytes: 400000,
      all: 1500000,
      characters: 8,
      islands: 3,
      fish: 40,
      visitors: 20,
      critters: 450,
      moves: 400,
      says: 12,
      parts: 24, // (for the studio: pieces.js)
      theirs: 6, // (the residents' islands, which come with the game: residents.js)
      // (a file with ready-made shapes in it: they are kept elsewhere, meshes.js)
      file: 24000000,
    },
    HOURS = ["day", "eve", "dusk", "night"];
  let H = null,
    W = null,
    I = null,
    ours = null, // what there is without any pack: {isles, fish, visitors}, by name
    have = [], // {sum, pack}
    seen = new Set(), // (what of the kept ones this page knows of: another tab may have brought more since)
    was = "", // (which were on when the page was loaded)
    shut = new Set(), // (characters of packs that aren't to be handed on: friends see a stand-in, and not the model)
    shapes = new Map(), // (the ready-made shapes of the packs that are here, by the pack's id: meshes.js)
    lost = new Set(), // (packs whose shapes should be here and aren't)
    odd = []; // (kept, but not to be read by this version: {why, raw}. They stay, for another version may read them)
  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k),
    sort = v => (Array.isArray(v) ? "a list" : v === null ? "nothing" : typeof v),
    list = L => L.map(v => '"' + v + '"').join(", ");
  // twelve letters that follow from a text: the same on everybody's page
  const short = t => {
    let a = 0xdeadbeef,
      b = 0x41c6ce57;
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return [a, b].map(v => ((v >>> 0) % 36 ** 6).toString(36).padStart(6, "0")).join("");
  };
  const sumOf = async t =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))]
      .map(v => v.toString(16).padStart(2, "0"))
      .join("");

  // what of a kind and of a move is written in a pack as critters.js has it
  const KIND_OF = [
      "name",
      "title",
      "t",
      "is",
      "learns",
      "grows",
      "where",
      "hours",
      "often",
      "knack",
      "big",
      "say",
      "turn",
      "deep",
    ],
    MOVE_OF = ["name", "t", "p", "a", "how", "n", "c", "more", "say"];
  // the pack's critters as the book that CRITTERS takes; own: {an island's id in the pack: its id in the game}
  const bookOf = (p, own) => {
    const at = k => (has(own, k) ? own[k] : k),
      by = L => Object.fromEntries((L || []).map(({ id, like, colours, model, shape, ...q }) => [id, q])),
      kinds = by(p.critters);
    for (const q of Object.values(kinds)) if (Array.isArray(q.where)) q.where = q.where.map(at);
    return {
      book: {
        kinds,
        moves: by(p.moves),
        wild: Object.fromEntries(Object.entries(p.wild || {}).map(([k, v]) => [at(k), v])),
      },
    };
  };
  const ELSEWHERE = /^[a-z][a-z0-9-]{1,23}:[a-z0-9][a-z0-9_-]{0,15}$/;
  const isId = v => typeof v === "string" && /^[a-z][a-z0-9-]{1,23}$/.test(v);

  // ---- the check
  // mine: it is one that is kept, or comes from a file of the player's own (or from a friend, between dev versions: lend.js). Only such a one may have ready-made shapes: in a file they are all there, and of one that is kept only their names are, for the shapes are in the database
  const check = (raw, mine) => {
    const P = [],
      no = (at, t) => (P.push((at ? at + ": " : "") + t), undefined);
    let o = raw;
    if (typeof raw === "string") {
      const n = mine ? MOST.file : MOST.bytes;
      if (raw.length > n)
        return { problems: ["That is " + raw.length + " letters long, and " + n + " fit in a pack."] };
      try {
        o = JSON.parse(raw);
      } catch (e) {
        return { problems: ["That is no JSON: " + e.message] };
      }
    }
    if (!o || typeof o !== "object" || Array.isArray(o) || !has(o, "isles"))
      return { problems: ['That is no pack: one begins with {"isles": "' + KIND + '"'] };
    if (o.isles !== KIND)
      return {
        problems: [
          typeof o.isles !== "string"
            ? 'That is no pack: "isles" has to be "' + KIND + '".'
            : /^pack\/\d+$/.test(o.isles)
              ? "That pack is for a newer version of the game."
              : /^character\//.test(o.isles)
                ? "That is a character. Load it under Create, Characters."
                : 'That is no pack: "isles" has to be "' + KIND + '".',
        ],
      };
    const fields = (q, at, names) => {
      for (const k of Object.keys(q))
        if (!names.includes(k)) no(at, 'there is nothing called "' + k.slice(0, 30) + '"');
    };
    const words = (q, k, at, n, need) => {
      if (!has(q, k) || q[k] === undefined) return need ? no(at + k, "is missing") : "";
      if (typeof q[k] !== "string") return no(at + k, "has to be text, and is " + sort(q[k]));
      const t = TOGETHER.clean(q[k], n + 1);
      if (t.length > n) return no(at + k, "is too long: " + n + " letters fit");
      return t || (need ? no(at + k, "is empty") : "");
    };
    const number = (q, k, at, lo, hi, or) => {
      if (!has(q, k) && or !== undefined) return or;
      return typeof q[k] === "number" && q[k] >= lo && q[k] <= hi
        ? q[k]
        : no(at + k, "has to be a number from " + lo + " to " + hi);
    };
    // one or more out of these
    const some = (q, k, at, from, need) => {
      if (!has(q, k)) return need ? no(at + k, "is missing: one or more of " + list(from)) : undefined;
      const L = q[k];
      if (!Array.isArray(L) || !L.length || L.length > from.length || L.some(v => !from.includes(v)))
        return no(at + k, "has to be a list with one or more of " + list(from));
      return [...new Set(L)];
    };
    const many = (k, n, f) => {
      if (!has(o, k)) return [];
      if (!Array.isArray(o[k])) return (no(k, "has to be a list"), []);
      if (o[k].length > n) return (no(k, "is " + o[k].length + " long, and " + n + " fit in a pack"), []);
      const seen = new Set();
      return o[k].map((q, i) => {
        const at = k + "[" + i + "].";
        if (!q || typeof q !== "object" || Array.isArray(q)) return no(k + "[" + i + "]", "has to be in { }");
        const id = q.id;
        if (typeof id !== "string" || !/^[a-z0-9][a-z0-9_-]{0,15}$/.test(id))
          return no(at + "id", "is wanted: up to 16 small letters, digits, - and _");
        if (seen.has(id)) return no(at + "id", 'there are two called "' + id + '"');
        seen.add(id);
        return f(q, at, id);
      });
    };
    // what it looks like: one of ours, in other colours if you like, or a shape of its own (shape.js)
    const looks = (q, at, from) => {
      if (has(q, "model")) {
        if (has(q, "like") || has(q, "colours")) no(at + "model", 'goes without "like" and "colours"');
        const r = SHAPES.check(q.model);
        if (r.problems) for (const t of r.problems.slice(0, 8)) no(at + "model", t);
        return { model: r.model };
      }
      if (!from.includes(q.like)) return (no(at + "like", "has to be one of " + list(from)), {});
      const c = q.colours;
      if (c === undefined) return { like: q.like };
      if (!Array.isArray(c) || c.length > 12 || c.some(v => typeof v !== "string" || !/^(#[0-9a-f]{6})?$/i.test(v)))
        return (no(at + "colours", 'has to be a list of up to 12 like "#2f6f74", or "" to leave one as it is'), {});
      return { like: q.like, colours: c.map(v => v.toLowerCase()) };
    };

    fields(o, "", [
      "isles",
      "id",
      "name",
      "version",
      "by",
      "about",
      "share",
      "characters",
      "islands",
      "fish",
      "visitors",
      "critters",
      "moves",
      "wild",
      "shapes",
      "parts",
      "seal",
    ]);
    if (has(o, "seal")) {
      if (!COURIER.isSeal(o.seal)) no("seal", "isn't one. Leave it out, and let isles-pack.js put it there");
      if (has(o, "shapes")) no("seal", "goes on no pack with ready-made shapes");
    }
    if (!isId(o.id)) no("id", "is wanted: 2 to 24 small letters, digits and -, a letter first");
    const pack = {
      isles: KIND,
      id: o.id,
      name: words(o, "name", "", 32, true),
      version: words(o, "version", "", 16) || "1",
      by: words(o, "by", "", 32),
      about: words(o, "about", "", 300),
      share: has(o, "share") ? o.share : true,
    };
    if (typeof pack.share !== "boolean") no("share", "has to be true or false");
    let made = [];
    if (has(o, "shapes")) {
      const S = o.shapes;
      made = Array.isArray(S) ? S : S && typeof S === "object" ? Object.keys(S) : [];
      if (!mine) no("shapes", "ready-made shapes don't go from one player to another");
      else if (
        !made.length ||
        made.length > MOST.critters ||
        !made.every(k => typeof k === "string" && /^[a-z0-9][a-z0-9_-]{0,15}$/.test(k))
      )
        no(
          "shapes",
          "has to be {word: shape}, " + MOST.critters + " at most, each word up to 16 small letters, digits, - and _",
        );
      // (they are nobody's to pass on by accident: whoever has the file has them)
      if (pack.share !== false) no("share", "has to be false in a pack with ready-made shapes");
    }
    pack.islands = many("islands", MOST.islands, (q, at, id) => {
      // (numbers on the chart are for the players' own: a pack says where its islands lie)
      const { ground, ...rest } = q,
        G = has(q, "ground") ? LANDS.check(ground) : null;
      let w;
      if (G && G.problems) {
        // (said with its place in the ground. The island counts as one all the same, or whoever lives on it would be complained of too)
        for (const t of G.problems)
          no(...((w = /^([\w.[\]]+): (.*)$/s.exec(t)) ? [at + "ground." + w[1], w[2]] : [at + "ground", t]));
        return { id };
      }
      // (a land of its own, written as data: lands.js. By its name only the game itself knows it)
      if (G) rest.lay = LANDS.put(G);
      else if (LANDS.isName(rest.lay)) delete rest.lay;
      const c = MADE.cleanIsle(Object.assign(rest, { id: "i_" + short(id), n: undefined }));
      if (!c)
        return no(
          at.slice(0, -1),
          "wants a look (" + list(Object.keys(MADE.LOOKS)) + "), and x and z from " + -I.edge + " to " + I.edge,
        );
      if (G) {
        delete c.lay;
        c.ground = G.ground;
      }
      return Object.assign(c, { id });
    });
    const isles = pack.islands.filter(Boolean).map(i => i.id);
    pack.characters = many("characters", MOST.characters, (q, at, id) => {
      const lives = has(q, "lives") ? q.lives : "hearth";
      // (or one of another pack, which may be there or not: "its id:the island's")
      if (!isles.includes(lives) && !ours.isles.includes(lives) && !ELSEWHERE.test(lives))
        no(at + "lives", "has to be an island: " + list([...ours.isles, ...isles, "another-pack:its-island"]));
      if (q.model) {
        const r = SHAPES.check(q.model);
        if (r.problems) for (const t of r.problems.slice(0, 8)) no(at + "model", t);
      }
      const usual = MADE.bodies()[0];
      for (const [k, L] of [
        ["body", MADE.bodies()],
        ["head", MADE.heads()],
      ])
        if (q[k] === undefined ? !q.model : !L.includes(q[k])) no(at + k, "has to be one of " + list(L));
      words(q, "name", at, 16, true);
      const c = MADE.cleanFolk(
        Object.assign({ body: usual, head: usual }, q, { id: "c_" + short(id), isle: "hearth" }),
      );
      if (!c) return undefined;
      delete c.isle;
      return Object.assign(c, { id, lives });
    });
    // (a pack with the id of a resident's takes the place of theirs, so it has to have them in it: residents.js)
    const whose = typeof o.id === "string" && RESIDENTS.whose(o.id);
    if (whose && !(Array.isArray(o.characters) && o.characters.some(q => q && q.id === whose)))
      no(
        "characters",
        'has to have somebody with the id "' +
          whose +
          '" in it, for this is their pack. Or give the pack an id of its own',
      );
    const says = (q, at) => {
      const L = q.say;
      if (!Array.isArray(L) || !L.length || L.length > MOST.says || L.some(t => typeof t !== "string"))
        return no(at + "say", "has to be a list of one to " + MOST.says + " lines");
      return L.map((t, i) => words(L, String(i), at + "say.", 120, true));
    };
    pack.fish = many("fish", MOST.fish, (q, at, id) => {
      fields(q, at.slice(0, -1), ["id", "name", "like", "colours", "model", "at", "on", "w", "cm", "say"]);
      const [lo, hi] = Array.isArray(q.cm) ? q.cm : [];
      if (![lo, hi].every(v => typeof v === "number" && v >= 1 && v <= 500) || lo > hi || q.cm.length !== 2)
        no(at + "cm", "has to be [shortest, longest], from 1 to 500");
      return {
        id,
        name: words(q, "name", at, 28, true),
        ...looks(q, at, ours.fish),
        at: some(q, "at", at, [...ours.isles, "sea"]),
        on: some(q, "on", at, HOURS),
        w: number(q, "w", at, 0.5, 30, 10),
        cm: [lo, hi],
        say: words(q, "say", at, 160, true),
      };
    });
    pack.visitors = many("visitors", MOST.visitors, (q, at, id) => {
      fields(q, at.slice(0, -1), ["id", "name", "like", "colours", "model", "tall", "at", "on", "need", "say"]);
      return {
        id,
        name: words(q, "name", at, 28, true),
        ...looks(q, at, ours.visitors),
        tall: number(q, "tall", at, 3, 40, 12),
        at: some(q, "at", at, ours.isles, true),
        on: some(q, "on", at, HOURS),
        need: number(q, "need", at, 0, 20, 0),
        say: says(q, at),
      };
    });
    // critters: what one is and what is right for one is critters.js's to say. Here its look is seen to, and where it lives: our places, and the pack's own islands
    const places = [...Object.keys(BUGDATA.wild), ...isles],
      // (text as all the rest of the text: no letters that can't be seen)
      tidy = (q, L, at) =>
        Object.assign(
          {},
          q,
          ...L.filter(k => typeof q[k] === "string").map(k => ({ [k]: words(q, k, at, 160, true) })),
        ),
      rest = (q, L) => Object.fromEntries(L.filter(k => has(q, k) && q[k] !== undefined).map(k => [k, q[k]]));
    pack.critters = many("critters", MOST.critters, (q, at, id) => {
      fields(q, at.slice(0, -1), ["id", "like", "colours", "model", "shape", ...KIND_OF]);
      if (has(q, "shape") && !made.includes(q.shape)) no(at + "shape", "has to be one of the pack's shapes");
      q = tidy(q, ["name", "title", "say"], at);
      if (Array.isArray(q.where) && q.where.some(k => !places.includes(k)))
        no(at + "where", "has to be a list out of " + list(places));
      return Object.assign(
        { id },
        // (with a ready-made shape, "like" is what is seen where that shape can't be found)
        looks(has(q, "shape") && !has(q, "like") ? { ...q, like: ours.critters[0] } : q, at, ours.critters),
        has(q, "shape") && { shape: q.shape },
        rest(q, KIND_OF),
        q.hours && { hours: some(q, "hours", at, HOURS) },
      );
    });
    pack.moves = many("moves", MOST.moves, (q, at, id) => {
      fields(q, at.slice(0, -1), ["id", ...MOVE_OF]);
      q = tidy(q, ["name", "say"], at);
      return Object.assign({ id }, rest(q, MOVE_OF));
    });
    pack.wild = {};
    if (has(o, "wild")) {
      if (!o.wild || typeof o.wild !== "object" || Array.isArray(o.wild))
        no("wild", "has to be {place: [level, level]}");
      else
        for (const k of Object.keys(o.wild))
          if (isles.includes(k)) pack.wild[k] = o.wild[k];
          else
            no("wild", "is for the pack's own islands, for ours have their levels: " + (list(isles) || "it has none"));
    }
    if (!P.length && (pack.critters.length || pack.moves.length)) {
      const { book } = bookOf(pack, {});
      for (const t of CRITTERS.check(pack.id, book, Object.keys(book.kinds)).slice(0, 12)) no("critters", t);
    }
    // parts for the studio
    pack.parts = many("parts", MOST.parts, (q, at, id) => {
      const bad = PIECES.wrong(q);
      if (bad) return no(at + bad[0], bad[1]);
      const cant = PIECES.tried(q);
      if (cant) return no(at.slice(0, -1), "nobody can be made with it: " + cant);
      return { id, name: words(q, "name", at, 20, true), part: q.part, ...PIECES.of(q) };
    });
    // (a pack without any is the same text it was before there were any)
    if (!has(o, "wild")) delete pack.wild;
    for (const k of ["critters", "moves", "parts"]) if (!pack[k].length) delete pack[k];
    if (
      !P.length &&
      !["characters", "islands", "fish", "visitors", "critters", "parts"].some(k => pack[k] && pack[k].length)
    )
      no("", "There is nothing in it.");
    if (P.length) return { problems: P };
    if (made.length) pack.shapes = made.slice();
    // (through JSON, so that what isn't there is not there, and the same pack is the same text everywhere)
    const own = JSON.stringify(pack),
      text = has(o, "seal") ? JSON.stringify(o) : own;
    if (Math.max(own.length, text.length) > MOST.bytes)
      return { problems: ["That is too much for one pack: " + MOST.bytes + " letters fit."] };
    if (has(o, "seal"))
      return { pack: { ...JSON.parse(own), seal: { ...o.seal } }, raw: JSON.parse(text), text, shapes: null };
    return { pack: JSON.parse(text), text, shapes: made.length && !Array.isArray(o.shapes) ? o.shapes : null };
  };

  // ---- what is kept
  const kept = () => {
      try {
        const L = JSON.parse(localStorage.getItem(KEPT));
        return Array.isArray(L) ? L : [];
      } catch (e) {
        return []; // (nothing there, or nothing that can be read)
      }
    },
    idOf = q => (q && q.pack && typeof q.pack.id === "string" ? q.pack.id : ""),
    // a pack as it is kept, and as it goes to anybody else
    rawOf = q => q.raw || q.pack,
    textOf = q => JSON.stringify(rawOf(q)),
    store = () => {
      try {
        // (what another tab has put there since stays, and so does a newer one that its author sealed)
        const there = kept(),
          L = [
            ...have.map(q => {
              const o = there.find(o => idOf(o) === q.pack.id);
              return o && COURIER.newer(o.pack, q.pack)
                ? o
                : {
                    sum: q.sum,
                    pack: rawOf(q),
                    ...(q.by && { by: q.by }),
                    // (turned on in another tab meanwhile: it stays so)
                    ...(q.new && (!o || o.new) && { new: 1 }),
                  };
            }),
            ...odd.map(q => q.raw),
          ],
          mine = new Set(L.map(idOf)),
          all = L.concat(there.filter(q => idOf(q) && !seen.has(idOf(q)) && !mine.has(idOf(q))));
        localStorage.setItem(KEPT, JSON.stringify(all));
        mine.forEach(k => seen.add(k));
        return true;
      } catch (e) {
        return false;
      }
    },
    isOn = q => H.S.packs.includes(q.pack.id),
    on = () => have.filter(isOn),
    state = () =>
      on()
        .map(q => q.pack.id + " " + q.sum)
        .sort()
        .join(),
    changed = () => state() !== was || COURIER.waiting.length > 0;
  // would there be room for these together? What is in the way, in words
  const room = L => {
    for (const k of ["characters", "islands"]) {
      const n = L.reduce((s, q) => s + q.pack[k].length, 0);
      if (n > MOST[k])
        return (
          n +
          " " +
          k +
          " from packs are more than fit: " +
          MOST[k] +
          " can be there at once. Turn another pack off first."
        );
    }
    return "";
  };
  // (an id whose pack isn't here stays as it was: the pack may come back)
  const turn = (id, v) => {
    const q = have.find(q => q.pack.id === id);
    if (!q || isOn(q) === v) return "";
    const full = v ? room([...on(), q]) : "";
    if (full) return full;
    if (v && q.new) {
      delete q.new;
      store();
    }
    H.S.packs = v ? [...H.S.packs, id] : H.S.packs.filter(k => k !== id);
    H.keep();
    return "";
  };
  // what a pack adds up to, its shapes and all: r is what check gave
  const sumAll = r => sumOf(r.text + (r.shapes ? JSON.stringify(r.shapes) : ""));
  // {pack, more: what else there is to say} or {problems}. One of the same id takes the place of the older
  const weight = L => L.reduce((n, q) => n + textOf(q).length + 80, 0);
  const add = async raw => {
    const r = check(raw, true);
    if (r.problems) return r;
    if (r.pack.shapes) {
      if (!r.shapes) return { problems: ["shapes: has to be {word: shape}"] };
      const bad = await MESHES.check(r.shapes);
      if (bad.length) return { problems: bad };
    }
    // (a copy of a resident's with nothing changed would only hide what becomes of theirs later)
    if (RESIDENTS.packs().some(p => p.id === r.pack.id && check(p, true).text === r.text))
      return { problems: ["That one comes with the game, and is on already. Change something in it first."] };
    const forged = await COURIER.wrong(r.raw);
    if (forged) return { problems: [forged] };
    const q = { sum: await sumAll(r), pack: r.pack, raw: r.raw },
      old = have,
      k = old.findIndex(o => o.pack.id === q.pack.id),
      L = old.slice(),
      // (a sealed one gives way only to its own author's. One that can't be read counts as well)
      there = k >= 0 ? old[k].pack : (odd.find(o => idOf(o.raw) === q.pack.id) || { raw: {} }).raw.pack;
    if (COURIER.newer(there, q.pack)) return { problems: ["You have a newer version of it already."] };
    if (there && COURIER.isSeal(there.seal) && !COURIER.same(there, q.pack))
      return {
        problems: [
          "You have a pack of that id already, sealed by its author, and this one isn't by them. Remove that one first, or give this one an id of its own.",
        ],
      };
    if (k < 0 && old.length + odd.filter(o => idOf(o.raw) !== q.pack.id).length >= MOST.packs)
      return { problems: [MOST.packs + " packs are as many as fit. Remove one first."] };
    if (k >= 0) L[k] = q;
    else L.push(q);
    if (weight(L) > MOST.all) return { problems: ["There is no room for it beside the others. Remove one first."] };
    const older = odd,
      back = why => {
        have = old;
        odd = older;
        store();
        return { problems: [why] };
      };
    have = L;
    odd = odd.filter(o => o.raw.pack.id !== q.pack.id);
    if (!store()) return back("This browser has no room for it.");
    // (the shapes after the pack: if the page is closed in between, its critters are there in borrowed looks and the page says so)
    if (r.shapes)
      try {
        await MESHES.keep(q.pack.id, q.sum, r.shapes);
      } catch (e) {
        return back(
          "This browser couldn't keep its shapes: there is no room, or it keeps nothing in a private window.",
        );
      }
    else if (k >= 0 && old[k].pack.shapes) MESHES.forget(q.pack.id).catch(() => {});
    lost.delete(q.pack.id);
    if (r.shapes) shapes.set(q.pack.id, r.shapes);
    else shapes.delete(q.pack.id);
    // (off and on again, for a new version may bring more than the old one did)
    COURIER.wanted(q.pack);
    turn(q.pack.id, false);
    const full = turn(q.pack.id, true);
    LOG.write("pack", "Loaded the pack " + q.pack.name + ", version " + q.pack.version + ".", { id: q.pack.id });
    return { pack: q.pack, more: full && "It is here, but off. " + full };
  };
  const remove = id => {
    turn(id, false);
    COURIER.dropped(have.find(q => q.pack.id === id));
    if (have.some(q => q.pack.id === id && q.pack.shapes)) MESHES.forget(id).catch(() => {});
    shapes.delete(id);
    have = have.filter(q => q.pack.id !== id);
    store();
  };

  // ---- before the game begins (area.js waits for it): the ready-made shapes, which come out of a database and so can't be had at once. Nothing to wait for if no pack has any
  const before = () => {
    const L = kept().filter(q => idOf(q) && Array.isArray(q.pack.shapes) && typeof q.sum === "string");
    if (!L.length) return null;
    const all = Promise.all(
      L.map(q =>
        MESHES.read(idOf(q), q.sum).then(
          m => m && shapes.set(idOf(q), m),
          () => {},
        ),
      ),
    );
    // (a database that never answers must not keep anybody out)
    return Promise.race([all, new Promise(ok => setTimeout(ok, 8000))]);
  };

  // who somebody out of a pack is now, if that pack is a resident's by now and it is them: before, they went by an id made from the pack's. Anybody else stays as they are
  const known = id => {
    const p = RESIDENTS.packs().find(p => id === "c_" + short(p.id + ":" + RESIDENTS.whose(p.id)));
    return p ? RESIDENTS.whose(p.id) : id;
  };

  // where the islands lie that come with these packs, by their ids: for a save that is put right before anything is loaded (isles.js)
  // ours: it came with the game, with a resident (one of those that is loaded as well comes out of what is loaded)
  const places = ids => {
    const all = kept().filter(q => Array.isArray(ids) && ids.includes(idOf(q)) && Array.isArray(q.pack.islands));
    return [
      ...all,
      ...RESIDENTS.packs()
        .filter(p => !all.some(q => idOf(q) === p.id) && Array.isArray(p.islands))
        .map(pack => ({ pack, ours: true })),
    ]
      .flatMap(q => q.pack.islands.map(i => ({ ...i, id: "i_" + short(idOf(q) + ":" + (i && i.id)), ours: !!q.ours })))
      .filter(i => [i.x, i.z, i.r].every(Number.isFinite))
      .map(({ id, x, z, r, lay, ours }) => ({ id, x, z, r, lay, ours }));
  };

  // ---- as the game begins, before what the save has of islands and characters is laid out: fish and visitors go with ours, and what made.js is to put with its own is given back. {isles, folk}
  const load = h => {
    H = h;
    W = h.words;
    I = h.isles;
    ours = {
      isles: I.L.map(i => i.id),
      fish: W.fish.map(f => f.id).filter(n => HD_MONS[n]),
      visitors: W.guests.filter(g => !g.lives && HD_MONS[g.id]).map(g => g.id),
      critters: Object.keys(BUGDATA.bugs).filter(k => HD_MONS[k]),
    };
    // (what came of others' since the last time is put in place now, and never under anybody's feet)
    const { L, moved } = COURIER.settle(kept(), MOST);
    try {
      if (moved) localStorage.setItem(KEPT, JSON.stringify(L));
      if (COURIER.waiting.length) COURIER.settled();
    } catch (e) {} // (no room: they are played with all the same, and tried again the next time)
    seen = new Set(L.map(idOf));
    have = [];
    odd = [];
    const ids = (Array.isArray(h.S.packs) ? h.S.packs : []).filter(k => typeof k === "string" && k.length < 25);
    // (a new one of the fleet's is off till its player says otherwise, in whichever isles)
    const fresh = L.filter(q => q && q.new).map(idOf);
    h.S.packs = [...new Set(ids)].filter(k => !fresh.includes(k)).slice(0, MOST.packs);
    for (const q of L) {
      if (!q || typeof q !== "object") continue;
      const r = check(q.pack, true);
      if (r.problems) {
        if (q.pack && typeof q.pack.id === "string" && JSON.stringify(q).length < MOST.bytes * 2)
          odd.push({ why: r.problems[0], raw: q });
        continue;
      }
      if (have.length >= MOST.packs || have.some(o => o.pack.id === r.pack.id)) continue;
      const o = {
        sum: typeof q.sum === "string" ? q.sum.slice(0, 64) : "",
        pack: r.pack,
        raw: r.raw,
        ...(q.new && { new: 1 }),
        by: typeof q.by === "string" ? TOGETHER.clean(q.by, 24) : "",
      };
      if (isOn(o) && room([...on(), o])) h.S.packs = h.S.packs.filter(k => k !== r.pack.id);
      have.push(o);
    }
    was = state();
    for (const q of on()) LOG.write("pack", q.pack.name + " is on, version " + q.pack.version + ".", { id: q.pack.id });
    const isles = [],
      folk = [],
      theirs = []; // (the residents' islands, which came with the game: residents.js)
    const ships = RESIDENTS.packs()
      .filter(p => !on().some(q => q.pack.id === p.id))
      .map(p => ({ r: check(p, true), id: p.id }))
      .filter(q => !q.r.problems || void LOG.write("pack", "Left out: " + q.r.problems[0], { id: q.id }))
      .map(q => ({ pack: q.r.pack, ours: true }));
    const all = [...on(), ...ships],
      ownOf = p => Object.fromEntries(p.islands.map(i => [i.id, "i_" + short(p.id + ":" + i.id)])),
      // (every island there is out of a pack, by its pack's id and its own. If the one somebody lives on isn't here they are on Hearth Isle for now)
      every = new Map(all.flatMap(({ pack: p }) => Object.entries(ownOf(p)).map(([k, id]) => [p.id + ":" + k, id]))),
      at = (own, lives) => (has(own, lives) ? own[lives] : lives.includes(":") ? every.get(lives) || "hearth" : lives);
    // (whoever has a folder of their own comes before everybody else, for others may be made out of their looks)
    for (const { pack: p } of all)
      for (const { lives, ...c } of p.characters)
        if (c.id === RESIDENTS.whose(p.id)) MADE.reside(Object.assign({}, c, { isle: at(ownOf(p), lives) }));
    // (and who lives on the island of another resident goes where that one lives, whichever pack it comes from)
    for (const id of Object.keys(RESIDENTS.each("beside"))) W.homes[id] = W.homes[RESIDENTS.beside(id)];
    for (const { pack: p } of all) PIECES.put(p);
    for (const { pack: p, ours: ship } of all) {
      const own = ownOf(p);
      for (const { ground, ...i } of p.islands)
        (ship ? theirs : isles).push(Object.assign(i, { id: own[i.id] }, ground && { lay: LANDS.nameOf(ground) }));
      for (const { lives, ...c } of p.characters) {
        const isle = at(own, lives);
        if (c.id !== RESIDENTS.whose(p.id))
          folk.push(Object.assign({}, c, { id: "c_" + short(p.id + ":" + c.id), isle }));
      }
      if (!p.share) p.characters.forEach(c => shut.add("c_" + short(p.id + ":" + c.id)));
      pour(p, own); // (isles.js sees to the critters in the save once all packs are in)
    }
    return { isles, folk, theirs };
  };
  // its fish, visitors and critters go with ours. What has been put there: [[list, what]]
  const pour = (p, own, bugs, made = shapes.get(p.id)) => {
    const L = [];
    for (const [k, to] of [
      ["fish", W.fish],
      ["visitors", W.guests],
    ])
      for (const { like, colours, model, tall, ...q } of p[k]) {
        q.id = p.id + ":" + q.id;
        if (to.some(o => o.id === q.id) || !MADE.guise(q.id, { like, colours, model, tall })) continue;
        to.push(q);
        L.push([to, q]);
      }
    if ((p.critters || p.moves) && !Object.values(BUGDATA.bugs).some(q => q.pack === p.id)) {
      const S = made || {};
      if (p.shapes && !made) {
        lost.add(p.id);
        LOG.write("pack", "The shapes of " + p.name + " aren't here.", { id: p.id });
      }
      for (const { id, like, colours, model, shape } of p.critters || [])
        if (shape && has(S, shape) && !has(HD_MONS, p.id + ":" + id)) MESHES.put(p.id + ":" + id, S[shape]);
        else MADE.guise(p.id + ":" + id, { like, colours, model });
      const bad = CRITTERS.add(p.id, bookOf(p, own).book, bugs);
      if (bad.length) LOG.write("pack", "The critters of " + p.name + " stay out: " + bad[0], { id: p.id });
      else L.push([null, p.id]);
    }
    return L;
  };
  // a friend's, for as long as I am over there (lend.js). Their islands and characters come by themselves, as the host's do (made.js). What is in the way, in words
  let lent = [],
    guests = [];
  // (made: its ready-made shapes, if they came along. Mine of that name may have others, and keep them)
  const borrow = (p, made) => {
    const why = room([...guests, { pack: p }]);
    if (why) return why;
    guests.push({ pack: p });
    const own = Object.fromEntries(p.islands.map(i => [i.id, "i_" + short(p.id + ":" + i.id)]));
    lent.push(...pour(p, own, H.S.bugs, made || undefined));
    return "";
  };
  // a friend's critters go once no battle needs them any more. Those I caught over there wait in my save for the pack (CRITTERS.heal)
  const goodbye = id => {
    if (guests.some(q => q.pack.id === id)) return; // (over there again meanwhile)
    if (BUGS.on) return void setTimeout(goodbye, 500, id);
    CRITTERS.remove(id, H.S.bugs);
  };
  const giveBack = () => {
    guests = [];
    for (const [L, q] of lent)
      if (!L) goodbye(q);
      else if (L.includes(q)) L.splice(L.indexOf(q), 1);
    lent = [];
  };

  // ---- the page
  const page = p => {
    const { el } = H,
      box = el("div", ""),
      say = el("div", "oops"),
      again = el("div", ""),
      shelf = el("div", "");
    say.setAttribute("role", "status");
    if (TOGETHER.on() || TOGETHER.visiting()) {
      p.append(el("p", "", "Packs can be changed when nobody is over and you're home."));
      return;
    }
    const act = (t, f, c = "") => {
      const b = el("button", c, t);
      b.onclick = f;
      return b;
    };
    const what = q =>
      [
        ["characters", "character"],
        ["islands", "island"],
        ["fish", "fish"],
        ["visitors", "visitor"],
        ["critters", "critter"],
        ["parts", "part"],
      ]
        .filter(([k]) => q[k] && q[k].length)
        .map(([k, n]) => q[k].length + " " + n + (q[k].length > 1 && k !== "fish" ? "s" : ""))
        .join(", ");
    // what came with the game: to be tried, and to make one's own from. One that is tried is loaded like any other from then on, so that nothing else has to know of these
    const came = [
      { pack: EXAMPLE, about: "An example with one of everything in it, to try and to copy." },
      {
        pack: WHALEBONE_PACK,
        about: "An example of an island with land and buildings of its own, and who lives there.",
      },
      ...RESIDENTS.packs().map(q => ({
        pack: q,
        always: true,
        about: "Always on. Load a changed copy, and yours is played with instead.",
      })),
    ];
    const save = q => {
      const a = el("a", "");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(q, null, 2) + "\n"], { type: "application/json" }));
      a.download = q.id + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    };
    // (there is one of that id already: read or not, or brought by another tab since. Nothing of a player's makes way for these)
    const taken = id => [...have, ...odd.map(q => q.raw), ...kept()].some(q => idOf(q) === id);
    // (a pack that says it isn't to be handed on has no such button)
    // (text: as its author wrote it, or its seal would be broken)
    const send = (v, text = JSON.stringify(v, null, 2)) => {
      const b = act("Share", () => SHARE.file(v.id, text + "\n", v.name));
      b.setAttribute("aria-label", "Share: " + v.name);
      return b;
    };
    const shipped = () =>
      came.map(({ pack: v, always, about }) => {
        const copy = act("Save as a file", () => save(v)),
          s = el(
            "section",
            "pack",
            el("h3", "", v.name),
            el(
              "p",
              "",
              always && on().some(q => q.pack.id === v.id)
                ? "Your own copy is played with instead of this one."
                : about,
            ),
            el("p", "dim", what(v)),
          );
        copy.setAttribute("aria-label", "Save as a file: " + v.name);
        const row = el("div", "row");
        if (!always && !taken(v.id)) {
          const go = act("Try it", async () => {
            go.disabled = true;
            told(
              taken(v.id)
                ? { problems: ["You have a pack of that id already. Load the page again to see it."] }
                : await add(v),
            );
            draw(v.id);
          });
          go.setAttribute("aria-label", "Try it: " + v.name);
          row.append(go);
        }
        row.append(copy, send(v));
        s.append(row);
        return s;
      });
    // asked twice before it goes
    const away = (name, f) => {
      const b = act("Remove", () => {
        if (b.dataset.sure) {
          f();
          say.replaceChildren();
          draw("");
          return;
        }
        b.dataset.sure = 1;
        b.textContent = "Sure?";
        b.setAttribute("aria-label", "Sure? Remove " + name);
      });
      b.setAttribute("aria-label", "Remove: " + name);
      return b;
    };
    // to: the pack whose button is to be gone on from ("": none is left to go on from)
    const draw = to => {
      again.replaceChildren(
        ...(changed()
          ? [
              el("p", "", "The isles have to be loaded again for that."),
              el(
                "div",
                "row",
                act(
                  "Load the isles again",
                  () => {
                    H.keep();
                    location.reload();
                  },
                  "go",
                ),
              ),
            ]
          : []),
      );
      box.replaceChildren(
        ...have.map(q => {
          const v = q.pack,
            s = el("section", "pack", el("h3", "", v.name)),
            go = act(isOn(q) ? "Turn off" : "Turn on", () => {
              const t = turn(v.id, !isOn(q));
              say.replaceChildren(...(t ? [el("p", "", t)] : []));
              draw(v.id);
            }),
            gone = away(v.name, () => remove(v.id));
          s.append(
            el(
              "p",
              "dim",
              ["Version " + v.version, v.by && "by " + v.by, isOn(q) ? "on" : "off"].filter(Boolean).join(", "),
            ),
            ...(v.about ? [el("p", "", v.about)] : []),
            el("p", "dim", what(v)),
            ...(v.shapes && lost.has(v.id)
              ? [el("p", "", "Its shapes aren't on this device any more, so ours stand in. Load the file again.")]
              : []),
            ...COURIER.about(q),
            ...(isOn(q) || (v.seal && v.share && FLEET.fleet) ? [LEND.choice(v)] : []),
            el("div", "row", go, ...(v.share === false ? [] : [send(v, textOf(q))]), gone),
          );
          go.setAttribute("aria-label", go.textContent + ": " + v.name);
          go.dataset.of = v.id;
          return s;
        }),
        ...odd.map(q => {
          const n = TOGETHER.clean(q.raw.pack.name, 32) || "A pack";
          return el(
            "section",
            "pack",
            el("h3", "", n),
            el("p", "", "This version of the game can't read it, so it is off: " + q.why),
            el(
              "div",
              "row",
              away(n, () => {
                odd = odd.filter(o => o !== q);
                store();
              }),
            ),
          );
        }),
      );
      shelf.replaceChildren(el("h3", "", "These come with the game"), ...shipped());
      // (the keyboard and the controller go on from where they were)
      const at = to && [...box.querySelectorAll("[data-of]")].find(b => b.dataset.of === to);
      if (to !== undefined) (at || f).focus();
    };
    const f = el("input", ""),
      file = el("label", "file", "Load a pack", f);
    f.type = "file";
    f.accept = ".json,.txt,application/json,text/plain"; // (.txt: as share.js hands one on where it can't as .json)
    f.onchange = async () => {
      const it = f.files[0];
      f.value = "";
      if (!it) return;
      told(it.size > MOST.file ? { problems: ["That file is far too large for a pack."] } : await add(await it.text()));
      draw();
    };
    const told = r =>
      say.replaceChildren(
        ...(r.problems
          ? [
              el("p", "", "That didn't work yet:"),
              el("ul", "", ...r.problems.slice(0, 8).map(t => el("li", "", t))),
              ...(r.problems.length > 8 ? [el("p", "", "And " + (r.problems.length - 8) + " more.")] : []),
            ]
          : [el("p", "", r.more || r.pack.name + " is here.")]),
      );
    const guide = act("Copy the guide", async () => {
      try {
        await navigator.clipboard.writeText(GUIDE());
        guide.textContent = "Copied";
      } catch (e) {
        const t = el("textarea", "");
        t.rows = 8;
        t.readOnly = true;
        t.value = GUIDE();
        guide.replaceWith(t);
        t.select();
      }
    });
    draw();
    p.append(
      el(
        "p",
        "",
        "A pack brings characters, islands, fish and visitors that somebody else has made, or you. It is one file, and holds no code.",
      ),
      el("div", "row", file),
      say,
      again,
      box,
      ...COURIER.page(told, draw),
      shelf,
      el("p", "dim", "An agent can write one for you. Give it the guide and say what you have in mind."),
      el("div", "row last", guide),
    );
  };

  // ---- how one is written
  // (it is a pack that comes with the game as well: builtin/tidepool)
  const EXAMPLE = TIDEPOOL_PACK;
  const GUIDE = () => `A PACK FOR THE ISLES
One JSON file, UTF-8, ${MOST.bytes} letters at most. It holds data and no code. Settings, Packs, Load a pack: what is wrong with it is said there.

{"isles": "${KIND}", "id": small letters, digits and - (it stays the same when the pack is changed), "name", "version": text, "by", "about": up to 300 letters, "share": false if the file isn't to be handed on in the game (friends who are over see its islands even so, and stand-ins for characters with a model of their own),
 "islands": up to ${MOST.islands}, "characters": up to ${MOST.characters}, "fish": up to ${MOST.fish}, "visitors": up to ${MOST.visitors}, "critters": up to ${MOST.critters}, "moves": up to ${MOST.moves}, "parts": up to ${MOST.parts}}
Everything in a list has an "id" of its own there: keep that as well, for saves know things by it.
Our islands: ${ours.isles.join(", ")}. Hours: ${HOURS.join(", ")}.

AN ISLAND  {"id", "name", "x", "z": from ${-I.edge} to ${I.edge} (Hearth Isle is at 0, 0; one that lies in the way drifts to open water), "r": 30 to ${MADE.WIDEST}, "look": ${Object.keys(MADE.LOOKS).join(", ")}, "hill": flat, low, high, peak (or "ground": a land of its own, below), "sand", "land": "#rrggbb", "grow": {${Object.keys(MADE.GROWS).join(", ")}: 1 or 2}, "raft": 1 for the raft to Greenhorn Isle at its landing stage}
  "grow" with "cabin": 1, 2 or 3 (a cabin, a cottage, a hut) puts a house on it, and "room" furnishes that: {"look": {${Object.keys(DECOR.PARTS).join(", ")}: "#rrggbb"}, "things": [[kind, x, z, size, turn, "#rrggbb", "#rrggbb"], ...]}, x and z from the middle of the room with the door at +z, turn 0, 1.5708, 3.1416 or 4.7124. The easy way: furnish a house in the game and press Copy this room. Kinds: ${Object.keys(DECOR.KINDS).join(", ")}.
${LANDS.guide()}

A CHARACTER  {"id", "name", "lives": an island of ours or of the pack, or "another-pack:its-island" (while that one isn't there they are on Hearth Isle), "tall": 8 to 26, "quirk": ${Object.keys(W.likes).join(", ")}, "says": up to 6 lines, and "body" and "head": ${MADE.bodies().join(", ")} (a head may be a visitor's too), "pal": {"b0": "#rrggbb"} (b: a colour of the body's, h: of the head's), or "model": a shape of its own}

A FISH  {"id", "name", "at": islands or "sea" (nothing: anywhere), "on": hours (nothing: any), "w": how common, 0.5 to 30, "cm": [shortest, longest], "say": the journal's word on it, and how it looks}
A VISITOR  {"id", "name", "at": islands, "on": hours, "need": how much has to be put out there before it comes, "tall": 3 to 40, "say": 1 to ${MOST.says} lines, and how it looks}
A CRITTER (they are met, caught, looked after, and battle)  {"id": a letter first, "name", "title": two or three words on what it is, "t": its nature, "knack" if you like: ${Object.keys(BUGDATA.knacks).join(", ")}, "is": [health, hit, guard, quick] (ours have 30 to 120), "learns": [[level, move], ...] (one at level 1 at least; moves of the pack's and ours), "grows": [another of the pack's or ours, level], "where": places it is met, or [] for none, "hours", "often": 0 to 10 (ours are mostly 1 to 4), "big": 0.3 to 3, "say": the journal's word on it, and how it looks}
  Natures: ${Object.keys(BUGDATA.natures).join(", ")}. Places: ${Object.keys(BUGDATA.wild).join(", ")}, and the pack's islands.
  "wild": {an island of the pack's: [from level, to level]} says how strong they are there.
A MOVE OF ITS OWN  {"id", "name", "t": a nature or "", "p": how hard, 0 to 200, "a": how often it lands, 1 to 100, "how": self, ram, drop, toss, spin, lob, bite, wind, leaf, beam or flash, "say", and if you like "n": 2 to 5 times, "c": ["#rrggbb", "#rrggbb"], "more": {"foe" or "me": hit, guard, quick or aim, "by": -3 to 3}, {"sleep": 1}, {"heal": 0.05 to 1} or {"drink": 0.05 to 1}}
  Ours: ${Object.keys(BUGDATA.moves)
    .filter(k => !BUGDATA.moves[k].pack)
    .join(", ")}
${PIECES.GUIDE}
HOW IT LOOKS  "like": one of ours, and "colours": ["#rrggbb", ...] for its colours, the one that covers most first, "" to leave one alone. Or "model": a shape of its own, written as the guide under Create, Characters, Load one says.
  fish: ${ours.fish.join(", ")}
  visitors: ${ours.visitors.join(", ")}
  critters: ${ours.critters.join(", ")}
  A critter may have "shape" instead: a word out of "shapes": {word: a ready-made mesh}, as tools/blender/ in the game's repository writes them. Such a pack has to say "share": false, may be ${MOST.file / 1e6} MB, and is only sent to a friend between dev versions of the game.

AN EXAMPLE
${JSON.stringify(EXAMPLE)}`;

  return {
    MOST,
    EXAMPLE,
    guide: GUIDE,
    check,
    add,
    before,
    known,
    turn,
    remove,
    load,
    places,
    page,
    borrow,
    giveBack,
    sum: sumOf,
    sumOf: sumAll,
    // the file that one with ready-made shapes came from, as far as anybody can tell. "" if they aren't here
    whole: q => (shapes.has(q.pack.id) ? JSON.stringify({ ...q.pack, shapes: shapes.get(q.pack.id) }) : ""),
    shapes: q => (q.pack.shapes && shapes.get(q.pack.id)) || null,
    isId,
    textOf,
    weight,
    shut: id => shut.has(id),
    get list() {
      return have;
    },
    on,
    changed,
  };
})();
