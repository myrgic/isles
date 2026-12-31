// The isles come in two goes, so that nobody waits for all of them. The page itself lays out only the sea and the islands about whoever plays (`near`), and the others as rough shapes (`rough` in land.js). Meanwhile a worker, which runs the same scripts beside the page, lays out all of it, or takes it from the drawer where it put it last time; isles.js puts that in place of the first when nobody is in the middle of anything (`arrived`). It is handed over so that nothing of it is felt: a slice of it goes to the card with each picture (`tick`), and all that has to be worked out is worked out over there. Author: wingnut.
// What is in the drawer (a database of its own, "isles.land" and where the page lies) is used only if all of this holds, and else it is laid out anew and put there again:
//   - it was made by these very scripts: `key` is a sum over all of them, so a new version finds nothing it could take for its own
//   - and of these isles: the islands players raised, what they changed on ours, and whether it is winter are in the key
//   - it is what was put there: a sum over every number of it (`sum`), taken when it was fresh, is the same when it comes out
// Whoever has no worker, or one that fails, gets it all from the page, as before there was this file. So does a robot (tests, tools/isles-page.js, films), which wants the land to be there when it says go: `?stream=1` in the address has it streamed there too.
"use strict";
const STREAM = (() => {
  // the scripts land is made of, in their order
  const NEEDS = "chance residents slots relief map shores lands land2 grid oldland decor land changes chart made furniture indoors winter stream lost loose boats".split(" "), // prettier-ignore
    // (and the data they read. The shapes of the boats are asked for by one of them, but land has none in it)
    DATA = "HEARTH_GRID WORDS BUGDATA WINGNUT ROOK COG COG_PACK COG_THERE SLOW SLOW_PACK TIDEPOOL_PACK HANDHOLD_PACK".split(" "); // prettier-ignore
  // (what the making of land leaves behind besides the land: lists that other scripts read. A new one gets a line here and nothing else; tools/isles-land.js says when one is missing)
  const LEAVES = () => [
    [B3_ISLES, "trees"], // what fruit may come down of
    [B3_ISLES, "blooms"], // the flowers and bushes one can take a picture of
    [B3_ISLES, "bells", "new"], // the crystals that ring (toys.js goes by its being another list)
    [B3_MORE, "POSTS"], // the lamps
    [OLDLAND, "FOOT"], // where water falls to
  ];
  let W = null,
    only = null, // (the ids of those that are laid out already; null: all of them are)
    here = null, // (what has come)
    state = "whole", // (first, building, saved, built, kept, failed ...: for the console and whoever wonders)
    t0 = 0;
  const took = {};

  // ---- this runs in the worker. Nothing of the page is there, and it may use only what is in NEEDS
  const beside = () => {
    const sum = a => {
      const u = new Uint32Array(a.buffer, a.byteOffset, a.length),
        n = u.length;
      let h = 2166136261;
      for (let i = 0; i < n; i++) h = Math.imul(h ^ u[i], 16777619);
      return (h >>> 0).toString(16) + "." + n;
    };
    const drawer = name =>
      new Promise((ok, no) => {
        const q = indexedDB.open(name, 1);
        q.onupgradeneeded = () => q.result.createObjectStore("land");
        q.onsuccess = () => ok(q.result);
        q.onerror = q.onblocked = () => no(q.error || new Error("blocked"));
      });
    const ask = (db, how, f) =>
      new Promise((ok, no) => {
        const t = db.transaction("land", how),
          r = f(t.objectStore("land"));
        t.oncomplete = () => ok(r && r.result);
        t.onerror = t.onabort = () => no(t.error || new Error("no room"));
      });
    const squeeze = a => new Response(new Blob([a]).stream().pipeThrough(new CompressionStream("gzip"))).blob(),
      open = async b => new Float32Array(await new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); // prettier-ignore
    const say = (what, more, give = []) => postMessage({ what, ...more }, give);
    // all of it as it was kept, or null
    const kept = async q => {
      let db = null;
      try {
        db = await drawer(q.name);
        const o = await ask(db, "readonly", s => s.get("isles"));
        if (!o) return null;
        if (o.key !== q.key)
          return (say("note", { text: "What was kept is of another version, or of other isles." }), null);
        const [v, mid] = await Promise.all([open(o.v), open(o.mid)]);
        if (sum(v) !== o.sums[0] || sum(mid) !== o.sums[1] || JSON.stringify(o.more).length !== o.sums[2]) {
          // (it is no longer what was put there: away with it)
          await ask(db, "readwrite", s => s.delete("isles")).catch(() => {});
          say("note", { text: "What was kept is damaged, so it is laid out anew." });
          return null;
        }
        return { v, mid, more: o.more };
      } catch (e) {
        return null;
      } finally {
        if (db) db.close();
      }
    };
    const build = q => {
      MADE.stage(B3_ISLES, q.state);
      const L = b3Arena("isles", { tod: q.tod }),
        { v, mid, name, land, ground, ...more } = L;
      more.left = STREAM.LEAVES().map(([o, k]) => o[k] || []);
      return { v, mid, more: JSON.parse(JSON.stringify(more)) };
    };
    onmessage = async e => {
      const q = e.data;
      let given = false;
      try {
        if (q.what === "land") {
          let o = await kept(q);
          const from = o ? "saved" : "built";
          if (!o) {
            o = build(q);
            o.sums = [sum(o.v), sum(o.mid), JSON.stringify(o.more).length];
          }
          // (all that the page would have to work out of it is worked out here: sorted as the card wants it, what bears somebody, what stands on it and where grass grows. The numbers themselves stay here, for the page has no use for them)
          const { v, mid, more } = o,
            cut = b3Cells(v, mid, q.keep),
            bear = b3Bear({ v, sky: more.sky, room: more.room, cam: more.cam, ...STREAM.measure(B3_ISLES) });
          cut.things = b3Things(cut.d, cut.mid, 8);
          cut.G = q.keep ? b3Green(v) : null;
          if (cut.G) for (const [k, L] of cut.G) cut.G.set(k, Float32Array.from(L));
          say("here", { from, more, cut, bear, sums: o.sums }, [
            cut.d.buffer,
            cut.mid.buffer,
            ...Object.values(bear).map(a => a.buffer),
            ...(cut.G ? [...cut.G.values()].map(a => a.buffer) : []),
          ]);
          given = true;
          if (from === "saved") return say("done", {});
          const put = { key: q.key, more, sums: o.sums, v: await squeeze(v) };
          o.v = null;
          put.mid = await squeeze(mid);
          const db = await drawer(q.name);
          await ask(db, "readwrite", s => s.put(put, "isles"));
          db.close();
          say("done", { size: put.v.size + put.mid.size });
        }
      } catch (x) {
        // (after the page has it, all that can go wrong is keeping it)
        say(given ? "done" : "failed", { text: String((x && x.message) || x) });
      }
    };
  };

  const scripts = () => {
    const all = [...document.scripts],
      find = n => all.find(s => (s.dataset.path || s.src || "").split("?")[0].endsWith("scripts/" + n + ".js"));
    return [B3_SELF, ...NEEDS.map(find)];
  };
  const hash = t => {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16) + "." + t.length;
  };
  const failed = why => {
    state = "failed: " + why;
    if (typeof LOG !== "undefined") LOG.write("game", "The land isn't made beside the page", { why }, 1);
    if (W) W.terminate();
    W = null;
    here = here || "page"; // (then the page does it)
  };
  const robot = () => {
    const q = new URLSearchParams(location.search).get("stream");
    return q === "0" || (navigator.webdriver && q !== "1");
  };
  // before the first land is made. L: the islands to begin with
  const start = L => {
    only = null;
    here = null;
    if (robot() || typeof Worker === "undefined" || typeof B3_SELF === "undefined" || !B3_SELF) return;
    only = new Set(L.map(i => i.id));
    state = "first";
    t0 = performance.now();
    go("flow");
  };
  // (before the page begins with its part, so that both are at it at once)
  const go = tod => {
    try {
      const S = scripts();
      if (S.some(s => !s)) return failed("not all of the scripts were found");
      const isles = MADE.state(),
        data = Object.fromEntries(DATA.map(n => [n, (0, eval)("typeof " + n + '==="undefined"?undefined:' + n)])),
        winter = typeof WINTER !== "undefined" && WINTER.on() ? 1 : -1,
        // (as they lie: a script from a server is called by its name, and its name says what is in it)
        text = S.map(s => (s.src ? "importScripts(" + JSON.stringify(s.src) + ");" : s.textContent)),
        head = "Object.assign(self," + JSON.stringify(data) + ");self.HD_BOATS={};self.localStorage={getItem:()=>" + JSON.stringify(JSON.stringify({ winter })) + "};", // prettier-ignore
        key = hash([head, tod, JSON.stringify(isles), ...text, String(beside)].join("\n"));
      W = new Worker(URL.createObjectURL(new Blob([[head, ...text, "(" + beside + ")()"].join("\n;\n")], { type: "text/javascript" }))); // prettier-ignore
      W.onerror = e => {
        if (e.preventDefault) e.preventDefault();
        failed(e.message || "it doesn't start");
      };
      W.onmessage = e => {
        const q = e.data;
        if (q.what === "here") {
          if (!only) return;
          took.here = Math.round(performance.now() - t0);
          state = q.from;
          took.sums = q.sums; // (for tools/isles-land.js)
          here = q;
        } else if (q.what === "note") {
          if (typeof LOG !== "undefined") LOG.write("game", q.text);
        } else if (q.what === "failed") failed(q.text);
        else if (q.what === "done") {
          if (q.size) took.kept = q.size;
          if (q.text && typeof LOG !== "undefined") LOG.write("game", "The land isn't kept", { why: q.text });
          else if (state === "built") state = "kept";
          if (W) W.terminate();
          W = null;
        }
      };
      state = "building";
      W.postMessage({
        what: "land",
        name: "isles.land:" + new URL("./", location.href).pathname,
        key,
        tod,
        state: isles,
        keep: !HANDS.phone,
      });
    } catch (e) {
      failed(e.message);
    }
  };
  // somebody else lays the sea out meanwhile (a friend's, an island that was raised): then all of it is made at once, and what was on its way isn't wanted
  const stop = R => {
    if (here && here.cut) R.unlay(here.cut);
    only = null;
    here = null;
    if (W) W.terminate();
    W = null;
    if (state !== "kept" && state !== "saved") state = "whole";
  };
  // the land that has come, as b3Arena gives one, for once. null: the page has to make it. After it all islands are there
  const take = () => {
    const q = here;
    only = null;
    here = null;
    took.taken = Math.round(performance.now() - t0);
    if (!q || q === "page") return null;
    const { left, ...more } = q.more;
    // (into the list that is there, if there is one: its own script may know it by another name)
    LEAVES().forEach(([o, k, anew], n) => {
      if (!o[k] || anew) o[k] = [];
      o[k].length = 0;
      for (const x of left[n]) o[k].push(x);
    });
    return {
      name: "",
      ground: null,
      land: B3_ISLES.h,
      ...more,
      v: new Float32Array(0),
      mid: null,
      cut: q.cut,
      bear: q.bear,
    };
  };
  // for each picture: a slice of what has come goes to the card, while the land that is there is still drawn. SLICE: bytes for a sixtieth of a second, so that a slow machine is done as soon as a fast one. More would be felt, less takes longer. Then the houses, a picture of their own
  const SLICE = 5e6;
  const tick = R => {
    if (!here || here === "page" || here.laid) return;
    const now = performance.now(),
      dt = (now - (here.last || now)) / 1000;
    here.last = now;
    if (!here.up) return void (here.up = R.lay(here.cut, SLICE * Math.max(1, Math.min(16, dt * 60))));
    // (what stands in the houses is a mesh of the page's own)
    if (typeof INDOORS !== "undefined") here.more.stands = INDOORS.about(B3_ISLES, here.more.stands);
    here.laid = true;
    took.laid = Math.round(performance.now() - t0);
  };
  return {
    start,
    stop,
    take,
    tick,
    LEAVES,
    // how far the land goes, in cells of 1.5, and as far as there may be an island: past it nothing bears, and whoever is there stands in the sea. tall: higher than any land there is, and the stones on it
    measure: I => ({ wide: Math.ceil(I.edge / 1.5), tall: 170, edge: I.edge }),
    // is this one laid out by the land that is being made now?
    near: i => !only || only.has(i.id),
    get arrived() {
      return !!only && !!here && (here === "page" || !!here.laid);
    },
    get part() {
      return !!only;
    },
    get state() {
      return { state, ...took };
    },
  };
})();
