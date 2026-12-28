// Several isles in one browser, each a whole game of its own: its people, its book, its visit link. The first lies where the only one always lay ("isles1"), so an older page still finds it; the others have a number after the same names ("isles1.2", "isles.key.2"). Which of them opens is kept apart from them all, and read once: a page saves to its own for as long as it is open, whatever is opened in another tab. Each has a mark, made by chance, and a page whose isles no longer have the mark it found (they were deleted, or begun again) keeps nothing: it would write over whoever has that number now. For a new thing: put it in S (isles.js) and it is kept with the isles it belongs to; whatever must have a place of its own in localStorage goes under SLOTS.at(name), and in with SLOTS.put(name, text).
"use strict";
const SLOTS = (() => {
  const OPEN = "isles.open",
    KEY = "isles1",
    MOST = 12,
    MARK = "isles.mark",
    // (what lies beside a save and is its own. The door's key and the eidolons' keys and links aren't in the save, which people pass on)
    BESIDE = ["isles.name", "isles.key", "isles.minds", "isles.links", "isles.constellation", "isles.songs", MARK],
    IDS = Array.from({ length: MOST }, (_, i) => i + 1),
    at = (k, id = on) => (id > 1 ? k + "." + id : k),
    get = k => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    has = id => get(at(KEY, id)) !== null,
    read = id => {
      try {
        const q = JSON.parse(get(at(KEY, id)));
        return q && typeof q === "object" ? q : null;
      } catch (e) {
        return null;
      }
    },
    // (asked one by one and written down nowhere: a list could say something else than what is there)
    ids = () => IDS.filter(has),
    mark = id => {
      try {
        localStorage.setItem(at(MARK, id), Math.random().toString(36).slice(2, 12));
      } catch (e) {}
      return get(at(MARK, id));
    },
    // the ones there are, and what is to be said of each. One that can't be read is there all the same
    list = () =>
      ids().map(id => {
        const q = read(id) || {};
        return {
          id,
          on: id === on,
          mark: get(at(MARK, id)),
          me: typeof q.me === "string" ? q.me : "",
          name: (get(at("isles.name", id)) || "").slice(0, 16),
          last: Number.isFinite(q.last) ? q.last : 0,
          begun: q.setup !== 0,
          broken: !read(id),
        };
      }),
    // the one played last, but for this
    before = () =>
      list()
        .filter(q => !q.on && q.begun && !q.broken)
        .sort((a, b) => b.last - a.last)[0] || null,
    // (isles that never opened yet may be ones that can't, out of a file that is broken. "?": to be opened. "!": tried. Found like that, the page goes back to others, so that nobody is shut out)
    choose = id => localStorage.setItem(OPEN, id + "?"),
    opened = () => {
      if (/[?!]$/.test(get(OPEN) || "") && parseInt(get(OPEN)) === on)
        try {
          localStorage.setItem(OPEN, String(on));
        } catch (e) {}
    },
    // a place for new isles, taken at once so that nobody else takes it; null where there is none. It throws where the browser has no room
    add = text => {
      const id = IDS.find(i => !has(i));
      if (!id) return null;
      drop(id);
      try {
        localStorage.setItem(at(KEY, id), text);
        mark(id);
        const n = get(at("isles.name"));
        if (n) localStorage.setItem(at("isles.name", id), n);
      } catch (e) {
        drop(id);
        throw e;
      }
      return id;
    },
    drop = id => {
      for (const k of [KEY, ...BESIDE]) localStorage.removeItem(at(k, id));
    };
  let on = 1;
  const last = parseInt(get(OPEN));
  if (IDS.includes(last) && has(last)) on = last;
  else if (!has(1)) on = ids()[0] || 1;
  if (on === last && /!$/.test(get(OPEN))) {
    const q = before();
    if (q) {
      on = q.id;
      try {
        localStorage.setItem(OPEN, on + "!");
      } catch (e) {}
    }
  } else if (on === last && /\?$/.test(get(OPEN)))
    try {
      localStorage.setItem(OPEN, on + "!");
    } catch (e) {}
  let mine = get(at(MARK)) || mark(on);
  // are they still these?
  const same = () => get(at(MARK)) === mine,
    // whatever is kept beside the save goes in by here: from a page whose isles are gone it would be another's door, or name
    put = (k, v) => {
      if (same()) localStorage.setItem(at(k), v);
    },
    // isles nobody has begun, as they are kept now and not as they were when this page opened
    begun = () => (read(on) || {}).setup === 1,
    empty = () => same() && get(at("isles.key")) === null && !begun(),
    renew = () => (mine = mark(on));
  return {
    KEY,
    MOST,
    NEW: '{"setup":0,"wide":2}',
    on,
    at,
    list,
    before,
    choose,
    opened,
    add,
    drop,
    begun,
    empty,
    put,
    same,
    renew,
    mark: id => get(at(MARK, id)),
  };
})();
