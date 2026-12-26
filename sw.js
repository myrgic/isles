// What lies at https://myrgic.com/isles/sw.js, beside the homepage, since the game went to play/. Up to 0.9.0 the game itself was there, and its service worker answers everything under /isles/ from what it keeps: whoever has played would never see the homepage. This one takes its place, and only passes on what the net says. Without a net it leads to the game, which has a worker of its own in play/: an app that was installed from here opens this address, now and always. It waits as every version did, until the player presses "New version: start it" or nobody has the game open; whoever pressed it wants the game, and is taken there. Saves are the origin's and stay where they are. Leave this here for good, for people who come back after a year. Author: Cog.
"use strict";
let on = false;
// whoever has typed the game's address without the stroke at its end was given the old game there, whole, by the old worker: they are waiting for the new one, and it is fetched for them without a word
const lost = async () =>
  (await clients.matchAll({ type: "window", includeUncontrolled: true })).filter(
    c => c.url.split(/[?#]/)[0] === registration.scope + "play",
  );
addEventListener("install", e => e.waitUntil(lost().then(L => L.length && skipWaiting())));
addEventListener("message", e => {
  if (e.data !== "go") return;
  on = true;
  skipWaiting();
});
addEventListener("activate", e =>
  e.waitUntil(
    (async () => {
      // (what the old game kept of itself. The new one's has the folder in its name: area/sw.js)
      for (const k of await caches.keys()) if (/^isles-[0-9a-f]{16}$/.test(k)) await caches.delete(k);
      const L = await lost();
      await clients.claim();
      // (not waited for: the page they go to waits until this is done)
      for (const c of L) c.navigate(registration.scope + "play/" + new URL(c.url).hash).catch(() => {});
    })(),
  ),
);
addEventListener("fetch", e => {
  if (e.request.mode !== "navigate" || e.request.url.split(/[?#]/)[0] !== registration.scope) return;
  // (what comes after the # goes along by itself)
  const game = () => Response.redirect(registration.scope + "play/", 302);
  e.respondWith(on ? game() : fetch(e.request).catch(game));
  on = false;
});
