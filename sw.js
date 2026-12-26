const NAME="isles-",VERSION="665bb12c993fe446",FILES=["./","manifest.webmanifest?effd3eebb849","icon-192.png?003d3979f309","engine/engine.js?04c3cb7f6bc0","pack/pack.json?b214829aa24c","pack/models/above.json?2a21e035c453","pack/models/animals.json?73ca41a3d605","pack/models/below.json?d8a9668b9f0c","pack/models/bugs.json?fcfff2656566","pack/models/buildings.json?1333062231ee","pack/models/city.json?b6c309d87539","pack/models/green.json?8b85e18035a6","pack/models/life.json?1abfea2321c0","pack/models/realms.json?ea41910b274d","pack/models/trees.json?3c4b0e8bd767","pack/models/wares.json?fb81520ae318","pack/scripts/above.js?9739724128dc","pack/scripts/app.js?1c1f7189ffdd","pack/scripts/arrival.js?b711361023d4","pack/scripts/away.js?518d5ea16e8d","pack/scripts/bag.js?086b54297057","pack/scripts/below.js?460bd3f3041a","pack/scripts/board.js?131bbc2beb8b","pack/scripts/bugs.js?c8896ccdd558","pack/scripts/cards.js?c2b1d1c06ec4","pack/scripts/cardtable.js?d65f133ccd2d","pack/scripts/care.js?ab994387642e","pack/scripts/carry.js?cbb3360a7cec","pack/scripts/chart.js?3500c24139b1","pack/scripts/city.js?38f92da5a33a","pack/scripts/critters.js?920438205d60","pack/scripts/deck.js?af73a5919a60","pack/scripts/dex.js?dc21b0ec18c5","pack/scripts/dragon.js?101b4a8ea56a","pack/scripts/duel.js?91396431a291","pack/scripts/eidolons.js?7e3ec596014d","pack/scripts/evening.js?bbafda74bfa8","pack/scripts/fireside.js?6558519d569b","pack/scripts/fleet.js?44dc6cdec50a","pack/scripts/font.js?c0d56af81bf8","pack/scripts/friends.js?0b906a4025e9","pack/scripts/green.js?81ed3f7a0f75","pack/scripts/harness.js?18891ed2d2b4","pack/scripts/indoors.js?ee3752b0cee1","pack/scripts/isles.js?2fc26fddd111","pack/scripts/keepers.js?3dab6303d97e","pack/scripts/land.js?676b3ce9c630","pack/scripts/land2.js?25b194edb10e","pack/scripts/league.js?456d9c44cdc6","pack/scripts/lend.js?a37d85b24bac","pack/scripts/light.js?a0c5dbb6d519","pack/scripts/log.js?6620299eb7a3","pack/scripts/lures.js?4b1eb0cd174b","pack/scripts/made.js?4991bf798b18","pack/scripts/map.js?78918ae6914f","pack/scripts/mapper.js?96fc5de6f02e","pack/scripts/market.js?e7c7fa766773","pack/scripts/meshes.js?749ec0fe7d78","pack/scripts/minding.js?5e5c58690673","pack/scripts/mmo.js?62f19bfdd186","pack/scripts/moments.js?b5d8a18fbd90","pack/scripts/more.js?e0ec083f9e28","pack/scripts/packs.js?7ed6d44f7027","pack/scripts/panel.js?43ff42561683","pack/scripts/pet.js?ea2569268360","pack/scripts/photo.js?dbb86454ba0b","pack/scripts/plot.js?061c94908412","pack/scripts/raid.js?17805f2ec696","pack/scripts/reel.js?c273ea225c4e","pack/scripts/regatta.js?9c1340d1b3ea","pack/scripts/rings.js?a262a668708d","pack/scripts/rooms.js?c8f79f84d36f","pack/scripts/score.js?c18756d93a73","pack/scripts/seat.js?ae4adfc66afd","pack/scripts/seek.js?8c8dbd2c63cd","pack/scripts/shape.js?77698b9a178f","pack/scripts/shells.js?17d781725127","pack/scripts/slots.js?3b2687732844","pack/scripts/snacks.js?bdd4848f5a97","pack/scripts/sound.js?dd313c3fb514","pack/scripts/speed.js?198555489a68","pack/scripts/sprites.js?855706ebd266","pack/scripts/swim.js?1d5925dac317","pack/scripts/tabletop.js?4bf7cdb8eddd","pack/scripts/together.js?f19bee2ce21e","pack/scripts/touch.js?995cd08e1acb","pack/scripts/tour.js?00e0bfd72b26","pack/scripts/toys.js?fd2b9a1f44c3","pack/scripts/trade.js?7cc8ae8e8551","pack/scripts/ui.js?2a158ecf05b0","pack/scripts/weather.js?2f04f1e4eb34","pack/scripts/wild.js?3e90dbe45ef7","pack/scripts/winter.js?900775d79fb6","pack/text/bugs.json?7dac30a2920c","pack/text/news.json?a59903c22635","pack/text/roadmap.json?62f9435222bb","pack/text/words.json?08939cd94a19"];
// The game kept on the device, so that it is there without a net and starts at once. area/pack.js (writeApp) puts the version and the list of files before this and writes it beside index.html, for the public site only. All of one version is fetched together and served together: never a new page with old scripts. The next version is fetched beside it and waits until the page says "go", or until nobody has the game open. If one file is missing or of another version, none of it is taken, and it is tried again later. Pictures of What's new are not fetched ahead, but kept once they have been seen. Videos are never kept: they are large, and are fetched when somebody plays them. Author: wingnut.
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
      if (r.status === 200 && /^image\//.test(r.headers.get("content-type") || ""))
        e.waitUntil(c.put(q.url, r.clone()).catch(() => {}));
      return r;
    })(),
  );
});
