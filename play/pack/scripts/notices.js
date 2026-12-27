// Notices: what is told to whoever plays without a new version of the game. They lie beside the game on the public site, in ../news/notices.json, and are read each time a release starts; what they are and how one gets there: notices/README.md. Everything that comes with a version is NEWS, and stays as it is. Without a net, or with anything wrong in the file, there are none, and nobody is bothered about it. Author: Cog.
"use strict";
const NOTICES = (() => {
  const AT = "../",
    MOST = 30,
    line = (t, n) => typeof t === "string" && !!t && t.length <= n,
    // (they come over the net after the game was made, so nothing in them is taken on trust: words are only ever shown as words, and pictures come out of that folder alone)
    file = p => typeof p === "string" && /^news\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|png|jpg|mp4|webm)$/.test(p),
    clean = n => {
      if (!n || !line(n.id, 80) || !line(n.title, 120) || !["wingnut", "cog"].includes(n.by)) return null;
      if (!/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(n.date) || isNaN(Date.parse(n.date))) return null;
      if (!Array.isArray(n.text) || !n.text.length || n.text.length > 8 || !n.text.every(t => line(t, 1200)))
        return null;
      const media = (Array.isArray(n.media) ? n.media : [])
        .slice(0, 6)
        .filter(m => m && file(m.src) && line(m.alt, 400) && (!m.poster || file(m.poster)))
        .map(m => ({
          kind: /\.(mp4|webm)$/.test(m.src) ? "video" : "image",
          src: AT + m.src,
          alt: m.alt,
          ...(m.poster && { poster: AT + m.poster }),
        }));
      return { notice: true, id: n.id, title: n.title, by: n.by, date: n.date, prs: [], text: [...n.text], media };
    };
  let L = [],
    here = false, // (they have come, or won't)
    just = null; // (the isles of somebody who began before that)
  const told = S => (Array.isArray(S.told) ? S.told : []);
  return {
    get list() {
      return L;
    },
    // have they come, or is it known that there are none?
    get here() {
      return here;
    },
    // news and notices, the newest first
    all: () => [...L, ...NEWS].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    // S.told: the ids of those that were seen, apart from S.news. A date would not do: a notice waits for its yes, and may come out after a later one; and a version may bring entries that were written before a notice
    // (for a day in December entries bore dates that were still to come. Whoever has looked at those had seen all until the morning of the 27th)
    mend: S => {
      if (S.news > new Date(Date.now() + 36e5).toISOString()) S.news = "2026-12-27T01:11Z";
    },
    isNew: (n, S) => (n.notice ? !told(S).includes(n.id) : !(S.news !== undefined && S.news >= n.date)),
    seen(S) {
      if (NEWS.length) S.news = NEWS[0].date;
      if (L.length) S.told = L.map(n => n.id); // (one that is gone needn't be kept)
    },
    // whoever is new has missed nothing, and that goes for notices that aren't here yet
    begun(S) {
      if (NEWS.length) S.news = NEWS[0].date;
      S.told = L.map(n => n.id);
      if (!here) just = S;
    },
    media: src => (src.startsWith(AT + "news/") ? src : ENGINE.media(src)),
    // for a release alone: nothing lies beside any other build
    async fetch() {
      if (!(ENGINE.pack.build || {}).release || !/^https?:$/.test(location.protocol)) return false;
      try {
        const r = await fetch(AT + "news/notices.json", { cache: "no-cache", signal: AbortSignal.timeout(15000) });
        if (!r.ok) return false;
        const J = await r.json();
        if (J.apiVersion !== "notices.isles/v0" || !Array.isArray(J.data)) return false;
        L = J.data.slice(0, MOST).map(clean).filter(Boolean);
        return L.length > 0;
      } catch (e) {
        return false;
      } finally {
        here = true;
        if (just) just.told = L.map(n => n.id);
      }
    },
  };
})();
