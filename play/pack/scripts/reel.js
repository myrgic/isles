// A new release, shown and not only told of: a card that says it is here, and its films, one after the other, with their sound. The films are the pictures of the entry in news/ that has a `release` (news/README.md). Some may have come after the release (notices.js). They are fetched when somebody presses play and not before; the one page that holds all of the game leaves them out. isles.js calls start and tick, and the page What's new calls show. Author: Cog.
"use strict";
const REEL = (() => {
  const $ = i => document.getElementById(i),
    calm = matchMedia("(prefers-reduced-motion:reduce)");
  let H = null,
    on = null, // the entry the card is about
    wait = 2.5, // (so long after the title has gone)
    sign = "",
    begin = false; // the next time its page is drawn, it plays at once
  const loud = new Set(), // (the films that are heard just now)
    newest = () => NEWS.find(n => n.release) || null,
    // whoever has seen it, or said Later, isn't told of it again. Whoever is new has missed nothing (isles.js sets S.news)
    due = () => {
      const n = newest();
      return n && H.S.reel !== n.release && !(H.S.news !== undefined && H.S.news >= n.date) ? n : null;
    },
    seen = n => {
      if (H.S.reel === n.release) return;
      H.S.reel = n.release;
      H.keep();
    },
    films = n => n.media.filter(m => m.kind === "video"),
    long = s => Math.floor(s / 60) + ":" + String(Math.round(s) % 60).padStart(2, "0"),
    all = n => films(n).reduce((a, m) => a + Math.round(m.seconds), 0),
    play =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.200v13.600a1 1 0 0 0 1.520.850l11-6.800a1 1 0 0 0 0-1.700l-11-6.800A1 1 0 0 0 8 5.200z"/></svg>';
  const watch = n => {
    begin = true;
    seen(n);
    H.show();
  };
  const card = () => {
    const box = $("reel"),
      { el } = H,
      n = on;
    if (!n) return box.replaceChildren();
    const F = films(n),
      b = el("button", "poster", ""),
      i = new Image(),
      go = el("button", "go", F.length ? "Watch" : "Have a look"),
      no = el("button", "skip", "Later"),
      row = el("div", "row", go, no);
    if (F.length) {
      i.src = NOTICES.media(F[0].poster);
      i.alt = "";
      b.append(i);
      b.insertAdjacentHTML("beforeend", "<i>" + play + "</i>");
      b.append(el("span", "", long(all(n))));
      b.setAttribute("aria-label", "Watch what's new in " + n.release);
      b.onclick = () => watch(n);
    }
    go.onclick = () => watch(n);
    no.onclick = () => {
      seen(n);
      H.toast("It's under the megaphone whenever you like.");
    };
    box.replaceChildren(
      ...(F.length ? [b] : []),
      el(
        "div",
        "",
        el("span", "dim", "New: version " + n.release),
        el("b", "", n.title),
        ...(F.length
          ? [el("p", "", F.length + (F.length === 1 ? " short film" : " short films") + ", with sound.")]
          : []),
        row,
      ),
    );
  };
  // the films on the page What's new: one picture, and a button for each
  const show = n => {
    const { el } = H,
      F = films(n),
      v = document.createElement("video"),
      stage = el("div", "stage1"),
      big = el("button", "play", ""),
      word = el("p", "answer", ""),
      say = el("p", "tells", ""),
      list = el("div", "films"),
      // (words under the picture, by the browser's own means: they are there on a full screen too, and can be switched off)
      words = v.addTextTrack("captions", "English", "en");
    let k = 0,
      gone = false;
    // (the game is quiet for as long as any film is heard)
    const hush = q => {
      const was = loud.size > 0;
      if (q) loud.add(v);
      else loud.delete(v);
      if (loud.size > 0 !== was) SOUND.hush(!was);
    };
    v.playsInline = true;
    v.preload = "none";
    v.controls = false;
    // (whoever has the game's sound off or low has said so for this as well)
    v.muted = !H.S.sound;
    v.volume = Math.min(1, H.S.sound || 1);
    words.mode = "showing";
    big.innerHTML = play + "<b></b>";
    word.role = "status";
    word.hidden = true;
    const pick = (i, plays) => {
      const m = F[(k = i)],
        src = NOTICES.media(m.src);
      big.onclick = run;
      // (the button to go on with is beside it, and not on a screen that is full of it)
      if (!plays && document.fullscreenElement === v) document.exitFullscreen().catch(() => {});
      v.pause();
      gone = !src;
      word.hidden = !gone;
      word.textContent = gone
        ? "This page is the whole game in one file and leaves the films out. They play at myrgic.com/isles, once this version is there."
        : "";
      v.removeAttribute("src");
      v.controls = false;
      v.poster = NOTICES.media(m.poster);
      v.setAttribute("aria-label", m.alt);
      for (const c of [...(words.cues || [])]) words.removeCue(c);
      for (const [a, b, t, at] of m.captions)
        words.addCue(Object.assign(new VTTCue(a, b, t), at === "top" && { snapToLines: false, line: 5 }));
      [...list.children].forEach((b, j) => b.setAttribute("aria-current", j === i));
      say.textContent = m.text || "";
      big.hidden = gone;
      big.lastChild.textContent = (i ? "Play" : "Play all") + ", " + long(i ? m.seconds : all(n));
      if (src) {
        v.src = src;
        if (plays) run();
      }
    };
    const run = () => {
      if (gone) return;
      const had = document.activeElement === big;
      word.hidden = true;
      big.hidden = true;
      v.controls = true;
      if (had) v.focus({ preventScroll: true });
      v.play().catch(e => {
        // (the browser wants a press of its own first; or another film was chosen meanwhile)
        if (e.name === "NotAllowedError") {
          big.hidden = false;
          v.controls = false;
        }
      });
    };
    v.addEventListener("play", () => {
      // (two releases on the page: one film at a time)
      for (const o of document.querySelectorAll(".stage1 video")) if (o !== v) o.pause();
      hush(!v.muted);
    });
    v.addEventListener("volumechange", () => hush(!v.paused && !v.muted));
    v.addEventListener("pause", () => hush(false));
    v.addEventListener("ended", () => {
      hush(false);
      // (one after the other; whoever asked for less motion starts each)
      if (k + 1 < F.length) pick(k + 1, !calm.matches);
      else pick(0, false);
    });
    v.addEventListener("error", () => {
      if (!v.getAttribute("src")) return;
      hush(false);
      v.controls = false;
      big.hidden = false;
      word.hidden = false;
      word.textContent = navigator.onLine
        ? "That film didn't come through. Try again in a moment."
        : "The films need the net: they aren't kept on this device.";
      // (so that the next press asks for it anew)
      const s = v.src;
      v.removeAttribute("src");
      big.onclick = () => {
        v.src = s;
        big.onclick = run;
        run();
      };
    });
    // the book shut, another page of it, or the game out of sight: nothing goes on playing
    const book = $("book"),
      stop = () => {
        v.pause();
        hush(false);
        if (book.open && v.isConnected) return;
        v.removeAttribute("src");
        v.load();
        book.removeEventListener("close", stop);
        document.removeEventListener("visibilitychange", hides);
        gone1.disconnect();
      },
      hides = () => document.hidden && v.pause(),
      gone1 = new MutationObserver(() => v.isConnected || stop());
    book.addEventListener("close", stop);
    document.addEventListener("visibilitychange", hides);
    gone1.observe($("page"), { childList: true });
    list.append(
      ...F.map((m, i) => {
        const b = el("button", "", ""),
          p = new Image();
        p.src = NOTICES.media(m.poster);
        p.alt = "";
        b.append(p, el("span", "", el("b", "", m.title), el("small", "", long(m.seconds))));
        b.onclick = () => {
          pick(i, true);
          stage.scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
        };
        return b;
      }),
    );
    stage.append(v, big);
    if (F.length < 2) list.hidden = true;
    pick(0, false);
    if (begin) {
      begin = false;
      // (it was a press that led here, so it may sound; the page has to stand first)
      setTimeout(() => {
        stage.scrollIntoView({ block: "nearest" });
        run();
      });
    }
    if (n === newest()) seen(n);
    return [stage, word, say, list];
  };
  return {
    start: h => {
      H = h;
    },
    // is there anything to say, and is this the moment: not over a visit, a first evening or another place
    tick: dt => {
      if (!H || H.busy()) wait = Math.max(wait, 1);
      else wait -= dt;
      const n = wait <= 0 ? due() : on && due(),
        s = n ? n.release + " " + films(n).map(m => m.src) : ""; // (its films may come a moment after the card)
      $("reel").hidden = !n || H.busy();
      if (s === sign) return;
      sign = s;
      on = n;
      card();
    },
    show,
    films,
  };
})();
