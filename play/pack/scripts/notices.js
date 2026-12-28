// Notices: what is told to whoever plays without a new version of the game. They lie beside the game on the public site, in ../news/notices.json, and are read each time a release starts; what they are and how one gets there: notices/README.md. Everything that comes with a version is NEWS, and stays as it is. Without a net, or with anything wrong in the file, there are none, and nobody is bothered about it.
// The films of a release may come later than the release, as they are made: ../films/films.json says which it has by now and in what order, and they take their place in its entry (tools/live-films.js; news/README.md, Films that come later). Author: Cog.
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
  // the films of a release as they are by now: a list for the whole of its entry. One that came with the version is named by the path it has there, and stays as it came. Anything wrong, and the entry stays as it is: better the films it came with than half of the later ones
  const film = (m, own) => {
      if (!m) return null;
      const had = own.find(o => o.src === m.src);
      if (had) return had;
      const at = p => typeof p === "string" && /^films\/\d+-\d+-\d+\/[a-z0-9-]+\.(webp|mp4)$/.test(p);
      if (!at(m.src) || !/\.mp4$/.test(m.src) || !at(m.poster) || !/\.webp$/.test(m.poster)) return null;
      if (!line(m.alt, 400) || !line(m.title, 120) || (m.text && !line(m.text, 1200))) return null;
      if (!(m.seconds > 0 && m.seconds < 600) || !Array.isArray(m.captions)) return null;
      if (!m.captions.every(c => Array.isArray(c) && c[0] >= 0 && c[1] > c[0] && c[1] < 600 && line(c[2], 200)))
        return null;
      return {
        kind: "video",
        src: AT + m.src,
        poster: AT + m.poster,
        alt: m.alt,
        title: m.title,
        text: m.text || "",
        seconds: +m.seconds,
        captions: m.captions.map(c => [+c[0], +c[1], c[2], ...(c[3] === "top" ? ["top"] : [])]),
      };
    },
    later = J => {
      if (!J || J.apiVersion !== "films.isles/v0" || !Array.isArray(J.data)) return;
      for (const n of NEWS) {
        const r = n.release && J.data.find(r => r && r.release === n.release);
        if (!r || !Array.isArray(r.media) || !r.media.length || r.media.length > 30) continue;
        const M = r.media.map(m => film(m, n.media));
        if (M.every(Boolean)) n.media = M;
      }
    },
    get = async f => {
      const r = await fetch(AT + f, { cache: "no-cache", signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw r.status;
      return r.json();
    };
  let L = [],
    here = false, // (they have come, or won't)
    filmed = false, // (the same for the films, which nothing else waits for)
    just = null; // (the isles of somebody who began before that)
  const told = S => (Array.isArray(S.told) ? S.told : []);
  return {
    get list() {
      return L;
    },
    get filmed() {
      return filmed;
    },
    // (tools/live-films.js asks this, too, before it sends a list)
    later,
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
    media: src => (src.startsWith(AT) ? src : ENGINE.media(src)),
    // for a release alone: nothing lies beside any other build
    async fetch() {
      if (!(ENGINE.pack.build || {}).release || !/^https?:$/.test(location.protocol)) return false;
      get("films/films.json")
        .then(later)
        .catch(() => {})
        .then(() => (filmed = true));
      try {
        const J = await get("news/notices.json");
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
