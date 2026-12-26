// What lies over the picture: the letters, the title, the name of an island as you come to it, the clock and the purse, the box somebody talks in, and the small sounds of the menus. How it looks is in page.html (the second style). isles.js calls start, tick, land, box, type, pop. Author: wingnut.
"use strict";
const UI = (() => {
  const $ = id => document.getElementById(id),
    still = matchMedia("(prefers-reduced-motion:reduce)"),
    // whose name stands on what colour, dark enough for white letters
    HUES = {
      vroku: "#0b6fc4",
      rince: "#b34d17",
      slowbrow: "#6b3fc4",
      bobobson: "#33333d",
      duke: "#13734c",
      wingnut: "#8f5a0c",
      cog: "#b13c77",
    };
  let H = null,
    shown = null, // how many shells the purse says now: it counts up to what there is
    named = "",
    turned = "",
    at = 0,
    T = 0,
    bannerT = 0,
    titled = false,
    typing = [];
  for (const w of Object.keys(FONT)) {
    const f = new FontFace(
      "Isles",
      Uint8Array.from(atob(FONT[w]), c => c.charCodeAt(0)),
      { weight: w === "500" ? "100 600" : "700 900" },
    );
    document.fonts.add(f);
    f.load().catch(() => {});
  }
  // something that comes in with a bounce, again if it is there already
  const pop = e => {
    e.classList.remove("in");
    void e.offsetWidth;
    e.classList.add("in");
  };
  // letter by letter. All of it is there from the start, only not to be seen yet: nothing moves when a line gets longer, and whoever has it read aloud hears it whole
  const type = (e, text, rate = 42) => {
    const a = document.createElement("span"),
      b = document.createElement("span");
    b.className = "yet";
    e.append(a, b);
    if (still.matches) {
      a.textContent = text;
      return;
    }
    b.textContent = text;
    typing.push({ e, a, b, text, n: 0, rate });
  };
  // all of it at once, for whoever has read ahead. False: it was all there
  const told = el => {
    const L = typing.filter(q => el.contains(q.e));
    for (const q of L) {
      q.a.textContent = q.text;
      q.b.textContent = "";
      typing.splice(typing.indexOf(q), 1);
    }
    return L.length > 0;
  };
  const start = h => {
    H = h;
    // the sounds of the menus: whatever is touched answers, and what the mouse goes over ticks
    let over = null;
    document.addEventListener("pointerover", e => {
      const b =
        e.pointerType === "mouse" &&
        e.target.closest &&
        e.target.closest("#purse,#bar button,#book button,#book .it:has(input),#do button,#moods button");
      if (b && b !== over && !b.disabled) SOUND.ui("over");
      over = b;
    });
    $("book").addEventListener("click", e => {
      const b = e.target.closest("button,label.it");
      if (b && b.id !== "shut") SOUND.ui(b.role === "tab" ? "tab" : "press");
    });
    $("book").addEventListener("close", () => SOUND.ui("shut"));
    // (a touch beside the book shuts it)
    $("book").addEventListener("pointerdown", e => {
      if (e.target !== $("book") || $("page").dataset.tab === "first") return;
      const r = $("book").getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $("book").close();
    });
  };
  // ---- the title: over the isles as they are. The first key or touch of any kind takes it away, and does what it does as well
  const title = then => {
    if (titled) return;
    titled = true;
    const box = $("titled"),
      logo = $("logo");
    // (the same letters have been there while it loaded: they stay where they are)
    logo.classList.toggle("same", !!$("boot"));
    logo.replaceChildren(
      ...["The", "Isles"].map((w, j) => {
        const s = document.createElement("span");
        s.append(
          ...[...w].map((c, i) => {
            const q = document.createElement("i");
            q.textContent = c;
            q.style.setProperty("--i", j * 3 + i);
            return q;
          }),
        );
        return s;
      }),
    );
    $("anykey").textContent = document.body.classList.contains("touch") ? "Touch to start" : "Press any key";
    box.hidden = false;
    document.body.classList.add("titled");
    const go = () => {
      if (!titled) return;
      titled = false;
      for (const k of ["pointerdown", "keydown"]) removeEventListener(k, go, true);
      SOUND.ui("title");
      box.classList.add("gone");
      document.body.classList.remove("titled");
      setTimeout(() => (box.hidden = true), 700);
      named = "";
      H.landed();
      // (what has happened meanwhile comes when the name has been read)
      if (then) setTimeout(then, 1500);
    };
    for (const k of ["pointerdown", "keydown"]) addEventListener(k, go, true);
  };
  // ---- the name of an island, large, as one comes to it
  const land = (name, small) => {
    if (titled || name === named || (T - at < 3 && named)) return;
    named = name;
    at = T;
    const e = $("arrive");
    $("arrived").textContent = name;
    $("arrivedAt").textContent = small;
    e.hidden = false;
    pop(e);
    bannerT = 3.4;
    SOUND.ui("land");
  };
  // ---- somebody talks to you, close by: a box with their name on it, at the foot of the picture
  const box = (who, name, text) => {
    const e = document.createElement("div"),
      n = document.createElement("b"),
      p = document.createElement("p");
    e.className = "speech";
    e.style.setProperty("--who", HUES[who] || "#7a3b52");
    n.textContent = name;
    type(p, text, 36);
    e.append(n, p);
    return e;
  };
  // ---- a little drawing for a thing that can be done, found by the word for it: the first that fits
  const DRAWN = [
      [
        /^meet /i,
        "M8 11a3.500 3.500 0 1 0-.1 0M2 20c0-4 2.500-6 6-6 1.500 0 2.800.4 3.800 1.100M17 12a3 3 0 1 0-.1 0M12 21c0-3.500 2-5.500 5-5.500s5 2 5 5.500",
      ],
      [/^buy/i, "M4 7h16l-2 9H7L5 3H2M9 20.500h.1M17 20.500h.1"],
      [/^sell/i, "M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM7.500 11h.1"],
      [/^cook/i, "M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM2 10h20M9 3v3M13 2v4M17 3v3"],
      [/shake/i, "M12 21v-8M12 13a5 5 0 1 0-4-8 4 4 0 0 0-1 8zM12 13a5 5 0 1 0 4-8M3 18l2-2M21 18l-2-2"],
      [/ cup,/i, "M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 4 1 5 3 5M17 5h3c0 4-1 5-3 5M12 14v4M8 21h8"],
      [/^give|^show/i, "M4 9h16v4H4zM6 13h12v8H6zM12 9v12M12 9c-6-1-5-6-2-5 2 .500 2 5 2 5s0-4.500 2-5c3-1 4 4-2 5"],
      [/ want\?/i, "M12 3v11M12 18.500h.1"],
      [/your hat/i, "M3 17h18M6 17c0-9 12-9 12 0M6 13h12"],
      [/warm spring/i, "M4 15h16a8 5 0 0 1-16 0zM8 11c-2-2 2-3 0-6M12 11c-2-2 2-3 0-6M16 11c-2-2 2-3 0-6"],
      [/battery/i, "M3 8h15v8H3zM21 11v2M8 9.500L6.500 12h4L9 14.500"],
      [/^attack|next target/i, "M4 4l9 9M4 4v4M4 4h4M20 4l-9 9M20 4v4M20 4h-4M6 14l4 4M18 14l-4 4M7 21l3-3M17 21l-3-3"],
      [/bass drop/i, "M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0M12 11.500a.5.5 0 1 0 .1 0"],
      [/overclock/i, "M13 2L5 13h6l-1 9 9-12h-6z"],
      [/^accept|^hand in/i, "M12 3v11M12 18.500h.1M5 3h14v18H5z"],
      [/fast line/i, "M4 12h12M12 7l5 5-5 5M20 5v14"],
      [/log out|insert a shell/i, "M7 3h10v18H7zM9 6h6v5H9zM10 14.500h.1M14 14.500h.1M10 18h4"],
      [/crate/i, "M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"],
      [/invite|say thanks/i, "M9 11a3.500 3.500 0 1 0-.1 0M3 20c0-4 2.500-6 6-6s6 2 6 6M18 8v6M15 11h6"],
      [/egg/i, "M12 3c4 0 6.500 6 6.500 10.500S16 21 12 21s-6.500-3-6.500-7.500S8 3 12 3zM8 12l3 2-1 3 4 1"],
      [
        /hymn|sing/i,
        "M9 18V5.500l10-2V16M9 18a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 9 18zM19 16a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 19 16z",
      ],
      [/halo/i, "M12 5c4 0 6.500 1 6.500 2.500S16 10 12 10 5.500 9 5.500 7.500 8 5 12 5zM8 20c0-4 1.500-6 4-6s4 2 4 6"],
      [/light$|down to the isles/i, "M9 3L6 20h12L15 3M12 6v10M9.500 13.500L12 16l2.500-2.500"],
      [/radio/i, "M4 10h16v10H4zM7 10l9-6M8 15a1.800 1.800 0 1 0 .1 0M13 14h4M13 17h4"],
      [/ask one/i, "M9 9a3 3 0 1 1 4 2.800c-.8.400-1 1-1 2.200M12 17.500h.1M12 3a9 9 0 1 0 .1 0"],
      [
        /dream|look at him/i,
        "M2.500 12c3-5 6-7 9.500-7s6.500 2 9.500 7c-3 5-6 7-9.500 7s-6.500-2-9.500-7zM12 7.500c2 3 2 6 0 9-2-3-2-6 0-9z",
      ],
      [/stair/i, "M4 6h5v4h4v4h4v4h4M4 6v0M9 20l-4-4M5 20v-4h4"],
      [
        /ring$|back to the isles/i,
        "M12 3.500a8.500 8.500 0 1 0 .1 0M12 7.500a4.500 4.500 0 1 1-4.500 4.500c0-1.800 1.300-2.800 2.800-2.800s2.200 1 2.200 2",
      ],
      [
        /seal|play again/i,
        "M12 3l2.500 2 3.200-.2.600 3.100 2.400 2-1.500 2.800.6 3.200-3 .9-1.700 2.700L12 18.200 8.900 19.500l-1.700-2.700-3-.9.6-3.200L3.300 9.900l2.400-2 .6-3.100L9.500 5zM9 11.500l2.200 2.200L15.200 9.500",
      ],
      [
        /bell/i,
        "M6 17c1.500-1.500 1.500-4 1.500-6.500a4.500 4.500 0 0 1 9 0c0 2.500 0 5 1.500 6.500zM10.500 20h3M12 6V3.500",
      ],
      [
        /tea\b/i,
        "M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.500h2a2 2 0 0 1 0 5h-2.200M8.500 6c-1-1 1-1.500 0-3M12.500 6c-1-1 1-1.500 0-3",
      ],
      [/tower/i, "M7 21V9h10v12M5 21h14M6 9V5h2.500v2h2V5h3v2h2V5H18v4M10.500 21v-4.500h3V21"],
      [
        /swim|dive|paddle/i,
        "M2.500 17c2-1.700 4-1.700 6 0s4 1.700 6 0 4-1.700 7 0M2.500 21c2-1.700 4-1.700 6 0s4 1.700 6 0 4-1.700 7 0M6 13l5-4 4 4M11 9L8 6.500M17.500 6.500a2 2 0 1 0 .1 0",
      ],
      [/chest|treasure/i, "M4 11h16v8.500H4zM4 11c0-4 1.500-6 4-6h8c2.500 0 4 2 4 6M12 10v4"],
      [/^pull|reel|fish/i, "M3 12c3-5 9-6 13-1l5-4v10l-5-4c-4 5-10 4-13-1zM7.500 11h.1"],
      [/race/i, "M5 21V4M5 4.500h13l-3 4 3 4H5"],
      [/rings/i, "M12 4.500a7.500 7.500 0 1 0 .1 0M12 9a3 3 0 1 0 .1 0"],
      [
        /fire/i,
        "M12 21c-4 0-6-2.600-6-5.800 0-4 4-5.700 4.500-11.200 4 2 7.500 6.500 7.500 11.200 0 3.200-2 5.800-6 5.800zM12 21c-1.700-1-2-3.500 0-5.500 2 2 1.700 4.500 0 5.500",
      ],
      [
        /dragon/i,
        "M2 8.500c3.500-2 7-1.500 9 2l1-1.500 1 1.500c2-3.500 5.500-4 9-2-1.500 2-2 4-1.800 6.500-1.700-1.200-3.200-1-4.200.5-1-.8-2-.5-2.500.5L12 19.500 10.500 16c-.5-1-1.500-1.300-2.500-.5-1-1.500-2.500-1.700-4.200-.5.200-2.500-.3-4.500-1.800-6.500zM10.500 7.500L9.800 5M13.500 7.500l.7-2.500",
      ],
      [/ashore|leave|give up|get up|stop|^land$|down/i, "M12 4v11M7 11l5 5 5-5M5 20h14"],
      [/sail|\brow|wheel|boat|get in|board the/i, "M3 15h18l-2.500 5h-13zM12 15V3.500L19 12h-7M12 6L6 12h6"],
      [
        /talk|hello|say|visit/i,
        "M4 5.500h16v10.500h-8.500L7 20.500V16H4zM8.500 10.700h.1M12 10.700h.1M15.500 10.700h.1",
      ],
      [/card/i, "M5 7l8-3 5 13-8 3zM10.500 10.500l2.500 2.700"],
      [
        /bug/i,
        "M12 8c3 0 4.500 2.500 4.500 6S15 20.500 12 20.500 7.500 17.500 7.500 14 9 8 12 8zM12 8v12M9.500 8L7.500 4.500M14.500 8l2-3.500M7.500 12L4 10.500M7.500 16L4 18M16.500 12l3.500-1.500M16.500 16l3.500 2",
      ],
      [
        /music|play/i,
        "M9 18V5.500l10-2V16M9 18a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 9 18zM19 16a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 19 16z",
      ],
      [/seek/i, "M2.500 12c3-5 6-7 9.500-7s6.500 2 9.500 7c-3 5-6 7-9.500 7s-6.500-2-9.500-7zM12 9a3 3 0 1 0 .1 0"],
      [/snow/i, "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"],
      [/sleep|nap/i, "M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z"],
      [
        /read|book|letter|board/i,
        "M12 6.200C10 4.800 7 4.300 3.500 4.500v13.800c3.500-.2 6.500.3 8.500 1.700 2-1.400 5-1.900 8.500-1.700V4.500C17 4.300 14 4.800 12 6.200zM12 6.200V20",
      ],
      [/take it|photo/i, "M3.500 8.200h4L9 5.500h6l1.500 2.700h4v11h-17zM12 10a3.300 3.300 0 1 0 .1 0"],
      [/pose/i, "M12 4a2.500 2.500 0 1 0 .1 0M5 8.500l7 2.500 7-2.500M12 11v4.500L8 21M12 15.500l4 5.500"],
      [/dig/i, "M14 4l6 6M17 7l-8 8M4.500 14.500l5 5c-2.500 1.500-5 1-6-.5s-.5-3 1-4.500z"],
      [
        /present|open/i,
        "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C9 7 7.500 5.500 8.500 4s3 0 3.500 3c.5-3 2.500-4.500 3.500-3S15 7 12 7z",
      ],
      [/climb|mast/i, "M12 20V5M7 10l5-5 5 5"],
      [/pick|put|carry|away/i, "M4 12l8-4 8 4-8 4zM4 12v5l8 4 8-4v-5M12 3v5M9.500 5.500L12 3l2.500 2.500"],
    ],
    drawing = t => {
      const d = (DRAWN.find(q => q[0].test(t)) || [
          0,
          "M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6-4.400-4.200 6-.8z",
        ])[1],
        e = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
        p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      e.setAttribute("viewBox", "0 0 24 24");
      e.setAttribute("class", "line");
      e.setAttribute("aria-hidden", "true");
      p.setAttribute("d", d);
      e.append(p);
      return e;
    };
  return {
    told,
    start,
    drawing,
    title,
    land,
    box,
    type,
    pop,
    hue: n => HUES[n],
    get titled() {
      return titled;
    },
    tick: d => {
      T += d;
      if (bannerT > 0 && (bannerT -= d) <= 0) $("arrive").hidden = true;
      typing = typing.filter(q => {
        if (!q.e.isConnected && q.n > 0) return false;
        // (a breath at the end of a sentence)
        const last = q.text[Math.floor(q.n) - 1];
        q.n += d * (/[.!?,]/.test(last || "") && q.text[Math.floor(q.n)] === " " ? q.rate * 0.16 : q.rate);
        const n = Math.min(q.text.length, Math.floor(q.n));
        q.a.textContent = q.text.slice(0, n);
        q.b.textContent = q.text.slice(n);
        return n < q.text.length;
      });
      const have = H.shells(),
        e = $("purse");
      if (shown === null) shown = have;
      if (shown !== have) {
        const by = have - shown,
          now = Math.abs(by) < 1 ? have : shown + by * Math.min(1, d * 7) + Math.sign(by) * d * 4;
        const next = by > 0 ? Math.min(have, now) : Math.max(have, now);
        if (Math.round(next) !== Math.round(shown) && by > 0) SOUND.ui("coin");
        if (!e.classList.contains("up")) {
          e.classList.add("up");
          setTimeout(() => e.classList.remove("up"), 900);
        }
        shown = next;
      }
      const t = "" + Math.round(shown);
      if ($("many").textContent !== t) {
        $("many").textContent = t;
        e.setAttribute("aria-label", "Bag, " + t + (t === "1" ? " shell" : " shells"));
      }
      // the sky turns with the hour: the sun at the top at noon, the moon at midnight
      const h = H.hour();
      const way = Math.round(((h - 12) / 24) * 360) + "deg";
      if (way !== turned) $("sky").style.rotate = turned = way;
    },
  };
})();
