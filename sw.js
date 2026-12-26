const NAME="isles-",VERSION="4d4d13a8d183ce95",FILES=["./","manifest.webmanifest?effd3eebb849","icon-192.png?003d3979f309","engine/engine.js?b382d5aba0a5","pack/pack.json?d6233c7480a8","pack/models/above.json?2a21e035c453","pack/models/animals.json?73ca41a3d605","pack/models/below.json?d8a9668b9f0c","pack/models/bugs.json?fcfff2656566","pack/models/buildings.json?1333062231ee","pack/models/city.json?b6c309d87539","pack/models/green.json?8b85e18035a6","pack/models/life.json?1abfea2321c0","pack/models/realms.json?ea41910b274d","pack/models/trees.json?3c4b0e8bd767","pack/models/wares.json?fb81520ae318","pack/scripts/above.js?bbedf77f8406","pack/scripts/app.js?2047aaa34dd4","pack/scripts/away.js?4c9a7deb9138","pack/scripts/bag.js?42b4b70b6eda","pack/scripts/below.js?4351c8c793bf","pack/scripts/board.js?131bbc2beb8b","pack/scripts/bugs.js?3b3076a843f3","pack/scripts/cards.js?368f1a4904d3","pack/scripts/cardtable.js?d65f133ccd2d","pack/scripts/care.js?4fc352cb0eaf","pack/scripts/carry.js?6a744fc1803c","pack/scripts/city.js?418ddffeed54","pack/scripts/deck.js?1a69adcecf1e","pack/scripts/dragon.js?47ebb6b51dd0","pack/scripts/eidolons.js?d878bfb7c687","pack/scripts/fireside.js?6558519d569b","pack/scripts/font.js?c0d56af81bf8","pack/scripts/green.js?81ed3f7a0f75","pack/scripts/indoors.js?ee3752b0cee1","pack/scripts/isles.js?121c881aba28","pack/scripts/land.js?f00a6739cc60","pack/scripts/land2.js?ea35c918f6df","pack/scripts/league.js?456d9c44cdc6","pack/scripts/light.js?a0c5dbb6d519","pack/scripts/made.js?ed7cb6db2910","pack/scripts/map.js?78918ae6914f","pack/scripts/mapper.js?96fc5de6f02e","pack/scripts/market.js?ef5ae4ad1d24","pack/scripts/mmo.js?439955980883","pack/scripts/moments.js?b5d8a18fbd90","pack/scripts/more.js?0cdb192e0ed2","pack/scripts/pet.js?ea2569268360","pack/scripts/photo.js?dbb86454ba0b","pack/scripts/regatta.js?9c1340d1b3ea","pack/scripts/rings.js?a262a668708d","pack/scripts/rooms.js?37bf4a5de15b","pack/scripts/seat.js?d7462c114af8","pack/scripts/seek.js?8c8dbd2c63cd","pack/scripts/shape.js?77698b9a178f","pack/scripts/shells.js?17d781725127","pack/scripts/sound.js?fcfc792a1610","pack/scripts/sprites.js?855706ebd266","pack/scripts/swim.js?1d5925dac317","pack/scripts/tabletop.js?4bf7cdb8eddd","pack/scripts/together.js?00a251924d26","pack/scripts/touch.js?995cd08e1acb","pack/scripts/tour.js?00e0bfd72b26","pack/scripts/toys.js?fd2b9a1f44c3","pack/scripts/ui.js?f205334bc065","pack/scripts/weather.js?2f04f1e4eb34","pack/scripts/wild.js?3e90dbe45ef7","pack/scripts/winter.js?2273801ed21f","pack/text/bugs.json?7dac30a2920c","pack/text/news.json?e5cb42965964","pack/text/roadmap.json?e2516156e170","pack/text/words.json?c8391f22f6fa"];
// The game kept on the device, so that it is there without a net and starts at once. area/pack.js (writeApp) puts the version and the list of files before this and writes it beside index.html, for the public site only. All of one version is fetched together and served together: never a new page with old scripts. The next version is fetched beside it and waits until the page says "go", or until nobody has the game open. If one file is missing or of another version, none of it is taken, and it is tried again later. Pictures and videos of What's new are not fetched ahead, but kept once they have been seen. Author: wingnut.
"use strict";
const HERE = NAME + VERSION;
// is it what this version is made of? Just after a release a server may still hand out some of the last one. What has a sum behind its "?" is held against it, and the page has the version in it
const right = async (f, r) => {
  if (f === "./") return (await r.text()).includes(VERSION);
  const sum = f.split("?")[1];
  if (!sum) return true;
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer()));
  return [...d]
    .map(b => b.toString(16).padStart(2, "0"))
    .join("")
    .startsWith(sum);
};
addEventListener("install", e =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(HERE);
      for (const f of FILES) {
        let r = await fetch(f, f.includes("?") ? {} : { cache: "no-cache" });
        if (r.ok && !(await right(f, r.clone()))) {
          r = await fetch(f, { cache: "reload" });
          if (r.ok && !(await right(f, r.clone()))) throw new Error(f + " is of another version");
        }
        if (!r.ok) throw new Error(f + ": " + r.status);
        await c.put(f, r);
      }
    })(),
  ),
);
addEventListener("activate", e =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith(NAME) && k !== HERE) await caches.delete(k);
      await clients.claim();
    })(),
  ),
);
addEventListener("message", e => {
  if (e.data === "go") skipWaiting();
});
addEventListener("fetch", e => {
  const q = e.request,
    u = new URL(q.url);
  if (q.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  e.respondWith(
    (async () => {
      const c = await caches.open(HERE),
        had = q.mode === "navigate" ? await c.match("./") : await c.match(q, { ignoreSearch: true, ignoreVary: true });
      if (had) {
        // (a video is asked for piece by piece)
        const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.get("range") || "");
        if (!m) return had;
        const b = await had.blob(),
          to = m[2] ? +m[2] + 1 : b.size;
        return new Response(b.slice(+m[1], to), {
          status: 206,
          headers: {
            "content-type": b.type,
            "content-range": "bytes " + m[1] + "-" + (to - 1) + "/" + b.size,
            "accept-ranges": "bytes",
          },
        });
      }
      const r = await fetch(q);
      if (r.status === 200 && /^(image|video)\//.test(r.headers.get("content-type") || ""))
        e.waitUntil(c.put(q.url, r.clone()).catch(() => {}));
      return r;
    })(),
  );
});
