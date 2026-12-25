const NAME="isles-",VERSION="f01c1ff99f4ca11c",FILES=["./","manifest.webmanifest","icon-192.png","engine/engine.js?b1455fff9d8e","pack/pack.json","pack/models/animals.json?dd75b9f6dfc7","pack/models/bugs.json?fcfff2656566","pack/models/buildings.json?1333062231ee","pack/models/trees.json?3c4b0e8bd767","pack/scripts/app.js?c9df01605f4e","pack/scripts/bag.js?1b2030ecf984","pack/scripts/board.js?f28666c65003","pack/scripts/bugs.js?e332c827c977","pack/scripts/cards.js?2e157343adae","pack/scripts/cardtable.js?c1a38328f211","pack/scripts/carry.js?6a744fc1803c","pack/scripts/deck.js?1a69adcecf1e","pack/scripts/dragon.js?3df734c498ef","pack/scripts/fireside.js?660fd410ef27","pack/scripts/font.js?c0d56af81bf8","pack/scripts/indoors.js?7ab067d138d3","pack/scripts/isles.js?de0557c4f718","pack/scripts/land.js?0fb9d0862d18","pack/scripts/light.js?a0c5dbb6d519","pack/scripts/made.js?f1301e780b6d","pack/scripts/map.js?29b35e7d0552","pack/scripts/mapper.js?96fc5de6f02e","pack/scripts/moments.js?40ca34aa791e","pack/scripts/photo.js?ed8fe4e1e178","pack/scripts/regatta.js?45109ae58d28","pack/scripts/rings.js?2a57a07b3d92","pack/scripts/rooms.js?43d17d5d153f","pack/scripts/seek.js?8c8dbd2c63cd","pack/scripts/shells.js?17d781725127","pack/scripts/sound.js?2d1190f8b2f9","pack/scripts/swim.js?1d5925dac317","pack/scripts/tabletop.js?601a416e166b","pack/scripts/together.js?ea47bf888293","pack/scripts/touch.js?995cd08e1acb","pack/scripts/tour.js?00e0bfd72b26","pack/scripts/toys.js?6bf0052d216b","pack/scripts/ui.js?3561ce980661","pack/scripts/weather.js?2f04f1e4eb34","pack/scripts/wild.js?32393b2b3fb7","pack/scripts/winter.js?0230028414f3","pack/text/bugs.json?839f31bcc91b","pack/text/news.json?d3baed86de91","pack/text/roadmap.json?6adf0502ad5c","pack/text/words.json?deaff37117b6"];
// The game kept on the device, so that it is there without a net and starts at once. area/pack.js (writeApp) puts the version and the list of files before this and writes it beside index.html, for the public site only. All of one version is fetched together and served together: never a new page with old scripts. The next version is fetched beside it and waits until the page says "go". Pictures and videos of What's new are not fetched ahead, but kept once they have been seen. Author: wingnut.
"use strict";
const HERE = NAME + VERSION;
addEventListener("install", e =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(HERE);
      for (const f of FILES) {
        const r = await fetch(f, f.includes("?") ? {} : { cache: "no-cache" });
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
