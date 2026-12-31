// What lies over the picture: the letters, the title, the name of an island as you come to it, the clock and the purse, the box somebody talks in, and the small sounds of the menus. How it looks is in page.html (the second style). isles.js calls start, tick, land, box, type, pop. Author: wingnut.
"use strict";
const UI = (() => {
  const $ = id => document.getElementById(id),
    still = matchMedia("(prefers-reduced-motion:reduce)"),
    // whose name stands on what colour, dark enough for white letters
    HUES = {
      vroku: "#0b6fc4",
      rince: "#b34d17",
      bobobson: "#33333d",
      duke: "#13734c",
      ...RESIDENTS.each("hue"),
      storm: "#c2407c",
      echo: "#2c62b0",
    };
  let H = null,
    shown = null, // how many shells the purse says now: it counts up to what there is
    named = "",
    turned = "",
    at = 0,
    T = 0,
    bannerT = 0,
    titled = false,
    begun = null,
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
    logo.replaceChildren(...[document.querySelector("#boot .wordmark")].filter(Boolean).map(m => m.cloneNode(true)));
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
    begun = go;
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
        /^spyglass/i,
        "M3 14.500l3.500-1.500 1.300 3-3.500 1.500zM6.500 13l6-2.800 1.800 4.200-6.500 1.600zM12.500 10.200l7-3.700 2.500 5.800-7.700 2.100z",
      ],
      [/^take me home/i, "M4 11.500L12 4.500l8 7M6.500 10v9.500h11V10M10 19.500v-5h4v5"],
      [
        /music|change part|^join in: /i,
        "M9 17.500V5.500l10-2v12M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z",
      ],
      [/^show off/i, "M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6-4.400-4.200 6-.8z"],
      [
        /^fight$/i,
        "M4 4l9 9M4 4v4l7 7M20 4l-9 9M20 4v4l-7 7M4 4h4l7 7M20 4h-4l-7 7M5.500 14.500l4 4M18.500 14.500l-4 4M7 17l-3 3M17 17l3 3",
      ],
      [/^look$/i, "M10.500 4a6.500 6.500 0 1 0 .1 0M15.500 15.500L21 21M8 10.500h5M10.500 8v5"],
      [/^leave$/i, "M10 4H5v16h5M9 12h11M16 7.500l4.500 4.500-4.500 4.500"],
      [
        /^snack$/i,
        "M12 8c-3-2.500-7-1-7 4 0 4.500 3 8.500 5 8.500 1 0 1.200-.5 2-.5s1 .5 2 .5c2 0 5-4 5-8.500 0-5-4-6.500-7-4zM12 8c0-2 .8-3.800 3-4.500",
      ],
      [
        /^bugs$/i,
        "M12 8c-3 0-5 2.500-5 6s2 6.500 5 6.500 5-3 5-6.500-2-6-5-6zM12 8v12.500M9 8.500a3 3 0 0 1 6 0M9.500 5.500L8 3.500M14.500 5.500L16 3.500M7 12l-3.500-1.500M7 15H3.500M8 18l-3 2M17 12l3.500-1.500M17 15h3.500M16 18l3 2",
      ],
      // (the first that fits is taken: what is particular stands before what is general)
      [
        /wheel$/i,
        "M12 6a6 6 0 1 0 .1 0M12 10.500a1.500 1.500 0 1 0 .1 0M12 2.500v8M12 13.500v8M2.500 12h8M13.500 12h8M5.300 5.300l5.600 5.600M13.100 13.100l5.600 5.600M18.700 5.300l-5.600 5.600M10.900 13.100l-5.600 5.600",
      ],
      [
        /ashore|^land$/i,
        "M2.500 18.500c3-3 5.500-4 9.500-4s6.500 1 9.500 4M12 14.500c0-4 .6-6.500 2-9M14 5.500c-2-1.800-5-1.600-6.500.5M14 5.500c1.800-1.500 4.500-1 5.500 1.500M14 5.500c-1.600.6-3 2.400-3 4.500M14 5.500c1.600.8 2.600 2.300 2.400 4.300",
      ],
      [/aboard/i, "M3 15h18l-2.500 5h-13zM12 15V3.500L19 12h-7M12 6L6 12h6"],
      [
        /^hang it/i,
        "M4 4h16M12 4v5M12 9c-4.500 0-6 4-6 7.500 2-1 4-1 6-.2 2-.8 4-.8 6 .2 0-3.500-1.500-7.500-6-7.500zM12 16v4",
      ],
      [
        /^jar/i,
        "M7.500 3.500h9v3h-9zM8 6.500c-2 1.500-2.500 3-2.500 5V18a2.500 2.500 0 0 0 2.500 2.500h8a2.500 2.500 0 0 0 2.500-2.500v-6.500c0-2-.5-3.500-2.500-5M5.500 13h13",
      ],
      [
        /puff$|has it$|smoke circle|^another$|have one/i,
        "M3 17h13v3H3zM16 17h4v3h-4M18 14c0-2.500-3-2-3-4.500S18 7.500 18 5M14 14c0-1.500-2-1.500-2-3",
      ],
      [/^pass it/i, "M4 13c2-7 12-8 16-1M20 6v6h-6M5 17.500a1.500 1.500 0 1 0 .1 0M19 17.500a1.500 1.500 0 1 0 .1 0"],
      [
        /^plant/i,
        "M12 21v-9M12 12c0-4-3-6-7.500-6 0 4.500 3 6.500 7.500 6zM12 10c0-3.500 2.500-5.500 7-5.500 0 4-2.500 6-7 5.500M7 21h10",
      ],
      [
        /^pick (it$|the row)|^harvest/i,
        "M5 11h14l-1.500 9h-11zM8.500 11c0-8 7-8 7 0M9.500 14.500v2.500M14.500 14.500v2.500",
      ],
      [/^swap|^5 /i, "M4 8.500h14M14 4.500l4 4-4 4M20 15.500H6M10 11.500l-4 4 4 4"],
      [/^other seeds/i, "M12 4c4 4 5 7 5 10a5 5 0 0 1-10 0c0-3 1-6 5-10zM12 9v7"],
      [/^wind up|^turn it/i, "M19.500 12a7.500 7.500 0 1 1-2.500-5.600M17.500 2.500v4.200h-4.200M12 8v4l2.500 1.500"],
      [/^sit down with/i, "M4 14c0-6 16-6 16 0M4 14h16M7 14v5M17 14v5M12 4v3"],
      [/^sit down for/i, "M5 7l8-3 5 13-8 3zM10.500 10.500l2.500 2.700"],
      [/^sit/i, "M7 3.500v10h10M7 13.500V20.500M17 13.500V20.500M7 8.500h7"],
      [/^get up/i, "M12 5a2 2 0 1 0 .1 0M12 9.500v6M8.500 21l3.500-5.500 3.500 5.500M7 12.500l5-2 5 2"],
      [/^lie down/i, "M3 19V7M3 16h18v3M21 16v-2.500a3 3 0 0 0-3-3h-8V16M6.500 11.200a1.700 1.700 0 1 0 .1 0"],
      [/record/i, "M12 3a9 9 0 1 0 .1 0M12 9.500a2.500 2.500 0 1 0 .1 0M6.500 9.500a6.500 6.500 0 0 1 3-3"],
      [
        /tree$/i,
        "M12 21v-7M12 14c-5 .5-7.500-1.500-7.500-4.500 0-2 1.300-3.300 3-3.500C8 3.800 9.800 3 12 3s4 .8 4.500 3c1.700.2 3 1.500 3 3.500 0 3-2.500 5-7.500 4.500zM9 21h6",
      ],
      [
        /^water/i,
        "M12 3.500c3.500 4.300 5.500 7.200 5.500 10.300a5.500 5.500 0 0 1-11 0C6.500 10.700 8.500 7.800 12 3.500zM9.500 14.500a2.700 2.700 0 0 0 2.200 2.500",
      ],
      [
        /snip|^top it|^cut/i,
        "M7 5.500a2.500 2.500 0 1 0 .1 0M7 13.500a2.500 2.500 0 1 0 .1 0M9 9.500l11 7M9 14.500l11-7",
      ],
      [
        /cook|kettle/i,
        "M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM8.500 7.500c-1-1 1-2 0-3.500M12.500 7.500c-1-1 1-2 0-3.500M16.500 7.500c-1-1 1-2 0-3.500",
      ],
      [
        /^meet /i,
        "M8 11a3.500 3.500 0 1 0-.1 0M2 20c0-4 2.500-6 6-6 1.500 0 2.800.4 3.800 1.100M17 12a3 3 0 1 0-.1 0M12 21c0-3.500 2-5.500 5-5.500s5 2 5 5.500",
      ],
      [/^buy/i, "M4 7h16l-2 9H7L5 3H2M9 20.500h.1M17 20.500h.1"],
      [/^sell/i, "M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM7.500 11h.1"],
      [/^cook/i, "M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM2 10h20M9 3v3M13 2v4M17 3v3"],
      [/shake/i, "M12 21v-8M12 13a5 5 0 1 0-4-8 4 4 0 0 0-1 8zM12 13a5 5 0 1 0 4-8M3 18l2-2M21 18l-2-2"],
      [/ cup,/i, "M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 4 1 5 3 5M17 5h3c0 4-1 5-3 5M12 14v4M8 21h8"],
      [
        /^give (?!up)|^show/i,
        "M4 9h16v4H4zM6 13h12v8H6zM12 9v12M12 9c-6-1-5-6-2-5 2 .500 2 5 2 5s0-4.500 2-5c3-1 4 4-2 5",
      ],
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
  // the pictures of the book's tabs, each under its page's name
  const SIGNS = {
    map: '<path d="M4 6.5l5-2.5 6 2.5 5-2.5v13.5l-5 2.5-6-2.5-5 2.5zM9 4v13.5M15 6.5V20"/>',
    errands: '<path d="M6 4h12v16l-3-2-3 2-3-2-3 2zM9 9h6M9 13h4"/>',
    fish: '<path d="M3 12c3-5 9-6 13-2l4-3v10l-4-3c-4 4-10 3-13-2z"/><path d="M8 11.5h.1"/>',
    guests: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.5-4.5 3-6.5 7-6.5s6.5 2 7 6.5"/>',
    friends: '<path d="M12 20C5 15.5 3.5 12 3.5 9a4.2 4.2 0 0 1 8.5-1.3A4.2 4.2 0 0 1 20.5 9c0 3-1.5 6.5-8.5 11z"/>',
    guide:
      '<path d="M12 20.500V11M12 13c-1-4.500-4-6.500-8-6.500 0 4.500 3 7 8 6.500zM12 11c.5-4 3-6.500 8-7 .2 5-2.500 7.800-8 7M5 20.500h14"/>',
    album:
      '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 3.5 2.5L16 12l4.5 4"/>',
    log: '<path d="M6 3.5h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6zM6 3.5v17M10 8.5h5M10 12.5h5"/>',
    team: '<path d="M12 7c3 0 5 2.3 5 6s-2 6.5-5 6.5S7 16.7 7 13s2-6 5-6zM12 7v12.5M9.5 7.5L8 4M14.5 7.5L16 4M7 11L3.5 9.5M7 15l-3.5 2M17 11l3.5-1.5M17 15l3.5 2"/>',
    bugs: '<path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5zM12 6v14"/>',
    items: '<path d="M7 9V7.5a5 5 0 0 1 10 0V9M5 9h14l1 11H4zM9.5 13.5h5"/>',
    kitchen:
      '<path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM8.5 7.5c-1-1 1-2 0-3.5M12.5 7.5c-1-1 1-2 0-3.5M16.5 7.5c-1-1 1-2 0-3.5"/>',
    garden: '<path d="M12 20v-9M12 14c-5 0-7-2.5-7-7 5 0 7 2.5 7 7zM12 11c0-4 2-6.5 7-6.5 0 4.5-2 6.5-7 6.5z"/>',
    hats: '<path d="M3 17.5c2 1.5 16 1.5 18 0M6.5 17V9c0-3 11-3 11 0v8M6.5 13.5c3 1.2 8 1.2 11 0"/>',
    league:
      '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.5H4.5c0 3 1.5 4.5 3.8 4.8M16 5.5h3.5c0 3-1.5 4.5-3.8 4.8M12 13v4M8.5 20h7M9.5 17h5"/>',
    together:
      '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 19.5c.4-3.8 2.8-5.8 6.2-5.8s5.8 2 6.2 5.8M15.5 4.9a3.3 3.3 0 0 1 0 6.2M17.6 14.2c2.1.7 3.3 2.5 3.6 5.3"/>',
    agents:
      '<rect x="4.5" y="8" width="15" height="11.5" rx="4"/><path d="M12 8V4.5M9 13v1M15 13v1M2.5 12.5v3M21.5 12.5v3"/><circle cx="12" cy="3.7" r=".9"/>',
    things: '<path d="M12 3.5l8 4.2v8.6l-8 4.2-8-4.2V7.7zM4 7.7l8 4.3 8-4.3M12 12v8.5"/>',
    folk: '<circle cx="12" cy="12" r="8.5"/><path d="M9 10v.6M15 10v.6M8.5 14q3.5 3.2 7 0"/>',
    lands:
      '<path d="M3 18.5c3-2.5 5-2.5 9 0s6 2 9 0M8 16c.5-5 2-7.5 4-9M12 7c-1.5-2-4-2.5-6-1M12 7c0-2.5 2-4 4.5-3.5M12 7c2-.8 4.5 0 5.5 2.5"/>',
  };
  const sign = k => {
    const t = document.createElement("template");
    if (Object.hasOwn(SIGNS, k))
      t.innerHTML = '<svg class="line" viewBox="0 0 24 24" aria-hidden="true">' + SIGNS[k] + "</svg>";
    return t.content;
  };
  // where on the picture there are buttons just now: looked up again now and then, for asking the page costs time
  let spots = [],
    asked = -1e9;
  const taken = () => {
    const now = performance.now();
    if (now - asked > 400) {
      asked = now;
      spots = [
        ...document.querySelectorAll(
          "#bar button,#purse,#moody,#moods:not([hidden]) button,#do button:not([hidden]),#pad,#newly",
        ),
      ]
        .filter(e => e.offsetParent)
        .map(e => e.getBoundingClientRect())
        .filter(r => r.width > 4);
    }
    return spots;
  };
  return {
    sign,
    taken,
    told,
    start,
    drawing,
    title,
    land,
    box,
    type,
    pop,
    hue: n => HUES[n],
    // the title goes, as with a key (bot.js)
    begin: () => begun && begun(),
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
