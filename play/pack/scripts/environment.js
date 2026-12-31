// The build picker is an allowlist, not a bookmark loader. A build is not a world or a save.
"use strict";
const ENVIRONMENT = (() => {
  const ORIGIN = "https://myrgic.com",
    entries = Object.freeze([
      Object.freeze({
        id: "release",
        name: "Release",
        path: "/isles/play/",
        protocolNamespace: "",
        storageNamespace: "",
        available: true,
      }),
      Object.freeze({
        id: "shared-dev",
        name: "Shared Dev",
        path: "/isles-dev/",
        protocolNamespace: "/shared-dev",
        storageNamespace: "isles-dev:",
        available: true,
      }),
      // Chaz's side's newest work, before it is gathered into dev (tools/dev-site, its own saves). Quiet: only the dev builds offer it, never the release.
      Object.freeze({
        id: "personal-dev",
        name: "Chaz's Dev",
        path: "/isles-chaz-dev/",
        protocolNamespace: "/personal-dev",
        storageNamespace: "isles-chaz-dev:",
        available: true,
        quiet: true,
      }),
    ]),
    pathAt = p => p.replace(/\/index\.html$/, "/").replace(/\/$/, "") + "/",
    known = u => {
      if (u.origin === ORIGIN) {
        const p = pathAt(u.pathname);
        if (p === "/isles/" || p === "/isles/play/shared/") return entries[0]; // old installed release and share target
        return entries.find(e => e.path === p) || null;
      }
      if (u.origin === "https://isles.myrgic.com" && ["/", "/play/", "/play/shared/"].includes(pathAt(u.pathname)))
        return entries[0]; // the existing release migration, not a new environment
      // Local build/tests still share their existing protocol, except the deliberately isolated dev routes.
      if (u.origin === location.origin)
        return entries.find(e => e.storageNamespace && e.path === pathAt(u.pathname)) || null;
      return null;
    },
    here = known(new URL(location.href)),
    space = e => (e ? e.protocolNamespace : ""),
    // The picker is offered only on the canonical same-origin hosted routes.
    canChoose = () => location.origin === ORIGIN && !!here,
    // what the picker shows
    offered = () => entries.filter(e => !e.quiet || (here && here.id !== "release")),
    destination = id => {
      const e = offered().find(e => e.id === id && e.available);
      return canChoose() && e && e !== here ? ORIGIN + e.path : null;
    },
    // May somebody go over by this link from here? Builds meet nobody of another build, so a link from another one is told apart by its address before any line is opened. A page that is none of ours (a copy at home, a host of one's own) speaks as the release does.
    // A code alone says nothing of where it is from: it is looked for among those of this build, and never of another.
    visitAllowed = raw => {
      const t = String(raw).trim().slice(-4096);
      if (/^(?:#visit=)?[a-z2-9]+$/i.test(t)) return true;
      // (the whole address, out of a message that was pasted as it came, right behind a word and a colon as well. One without https:// is read as if it had it)
      const m = /([^\s<>"']+)#visit=[a-z2-9]+$/i.exec(t);
      if (!m) return false;
      // (only what stands before the address is taken off, such as a word and a colon, stars or a quotation mark. Another address further in, as in ?next=, says nothing of where this one leads)
      const bare = /^[^/]*https?:\/\//i.test(m[1])
        ? m[1].slice(m[1].search(/https?:\/\//i))
        : m[1].replace(/^[^a-z0-9]+/i, "").replace(/^[^/:?#]+:(?!\d|\/\/)(?=[^/]+\/)[^a-z0-9]*/i, "");
      let u;
      try {
        u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(bare) ? bare : "https://" + bare);
      } catch (e) {
        return false;
      }
      if (!/^https?:$/.test(u.protocol)) return false;
      return space(known(u)) === space(here);
    },
    launchAllowed = u => {
      if (u.origin !== location.origin) return false;
      const there = known(u);
      if (here || there) return !!here && !!there && here.id === there.id;
      return true; // preserve local installed test pages
    };
  const switchTo = (id, { confirm, keep, close, navigate }) => {
    const url = destination(id);
    if (!url || !confirm()) return false;
    if (!keep()) return false;
    close();
    // Leaving a visit restores the local world, so keep again before navigating.
    if (!keep()) return false;
    navigate(url);
    return true;
  };
  return Object.freeze({
    entries,
    here,
    canChoose,
    offered,
    destination,
    visitAllowed,
    launchAllowed,
    switchTo,
    namespace: space(here),
    mismatch: "That invitation belongs to another build. Open that build first, then use its link.",
  });
})();
