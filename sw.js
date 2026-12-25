const NAME="isles-",VERSION="800b3c20de77f0e0",FILES=["./","manifest.webmanifest?dc37f9ae02fe","icon-192.png?003d3979f309","engine/engine.js?e8162d13e076","pack/pack.json?37fe96a1b516","pack/models/above.json?2a21e035c453","pack/models/animals.json?ecd79c5730cd","pack/models/below.json?d8a9668b9f0c","pack/models/bugs.json?fcfff2656566","pack/models/buildings.json?1333062231ee","pack/models/trees.json?3c4b0e8bd767","pack/scripts/above.js?c23f5e7b4353","pack/scripts/app.js?a2584aec6190","pack/scripts/away.js?464063a30eed","pack/scripts/bag.js?1af1cbfbad49","pack/scripts/below.js?beaa074ce157","pack/scripts/board.js?f28666c65003","pack/scripts/bugs.js?db03fa49cce5","pack/scripts/cards.js?2e157343adae","pack/scripts/cardtable.js?c1a38328f211","pack/scripts/carry.js?6a744fc1803c","pack/scripts/deck.js?1a69adcecf1e","pack/scripts/dragon.js?3df734c498ef","pack/scripts/fireside.js?660fd410ef27","pack/scripts/font.js?c0d56af81bf8","pack/scripts/indoors.js?592f187919cb","pack/scripts/isles.js?da03a264a522","pack/scripts/land.js?0fb9d0862d18","pack/scripts/light.js?a0c5dbb6d519","pack/scripts/made.js?f1301e780b6d","pack/scripts/map.js?29b35e7d0552","pack/scripts/mapper.js?96fc5de6f02e","pack/scripts/moments.js?40ca34aa791e","pack/scripts/photo.js?ed8fe4e1e178","pack/scripts/regatta.js?45109ae58d28","pack/scripts/rings.js?2a57a07b3d92","pack/scripts/rooms.js?43d17d5d153f","pack/scripts/seek.js?8c8dbd2c63cd","pack/scripts/shells.js?17d781725127","pack/scripts/sound.js?d9c9277c662c","pack/scripts/swim.js?1d5925dac317","pack/scripts/tabletop.js?add264ace5f8","pack/scripts/together.js?86db6e2d4499","pack/scripts/touch.js?995cd08e1acb","pack/scripts/tour.js?00e0bfd72b26","pack/scripts/toys.js?6bf0052d216b","pack/scripts/ui.js?e043e68e853a","pack/scripts/weather.js?2f04f1e4eb34","pack/scripts/wild.js?32393b2b3fb7","pack/scripts/winter.js?0230028414f3","pack/text/bugs.json?79c2dbbc456f","pack/text/news.json?8edd28d34f37","pack/text/roadmap.json?3a4c610050ed","pack/text/words.json?deaff37117b6"];
// The game kept on the device, so that it is there without a net and starts at once. area/pack.js (writeApp) puts the version and the list of files before this and writes it beside index.html, for the public site only. All of one version is fetched together and served together: never a new page with old scripts. The next version is fetched beside it and waits until the page says "go", or until nobody has the game open. If one file is missing or of another version, none of it is taken, and it is tried again later. Pictures and videos of What's new are not fetched ahead, but kept once they have been seen. Author: wingnut.
"use strict";
const HERE = NAME + VERSION;
// is it what this version is made of? Just after a release a server may still hand out some of the last one. What has a sum behind its "?" is held against it, and the page has the version in it
const right = async (f, r) => {
  if (f === "./") return (await r.text()).includes(VERSION);
  const sum = f.split("?")[1];
  if (!sum) return true;
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer()));
  return [...d].map(b => b.toString(16).padStart(2, "0")).join("").startsWith(sum);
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
