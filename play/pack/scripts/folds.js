// What one's hands find to do, on foot, without a screen full of buttons. One button has the likeliest thing there is to do here; how many more there are stands at its edge, and they fold up out of it (hold it, or tap the number). What one can do anywhere, the dragon among it, folds out of the round button with the face. The menu above folds away too. Small round marks over people and boats say what they would do with a tap. In a boat, in the water, at a game: there the buttons are its controls, and stay as they are. Author: wingnut.
"use strict";
const FOLDS = (() => {
  const $ = id => document.getElementById(id),
    el = (t, c, x) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      if (x !== undefined) e.textContent = x;
      return e;
    };
  let H = null,
    lots = null,
    sack = null,
    L = [], // all there is to do here, the likeliest first
    key = "",
    at = 0,
    from = null,
    held = 0,
    skip = false,
    slid = null;
  const marks = new Map();
  const letter = q => (q === H.now().fish ? "F" : q === H.now().deck ? "R" : "");
  const take = i => {
    const q = L[i];
    fold();
    if (q) H.take(q);
  };
  const point = i => {
    at = (i + L.length) % L.length;
    [...lots.children].forEach((e, n) => e.classList.toggle("at", n === at));
  };
  const draw = () => {
    lots.replaceChildren(
      ...L.map((q, i) => {
        const b = el("button", "");
        b.append(H.drawing(q[0]), el("span", "", q[0]), el("kbd", "", i ? letter(q) || String(i + 1) : "E"));
        b.setAttribute("role", "menuitem");
        b.onclick = () => take(i);
        return b;
      }),
    );
    point(Math.min(at, L.length - 1));
  };
  const open = () => {
    if (L.length < 2) return;
    shut();
    at = 0;
    lots.hidden = false;
    draw();
    from = H.where();
    $("more").setAttribute("aria-expanded", "true");
    document.body.classList.add("unfolded");
    H.sound("tab");
  };
  const fold = () => {
    if (!lots || lots.hidden) return;
    lots.hidden = true;
    slid = null;
    $("more").setAttribute("aria-expanded", "false");
    document.body.classList.remove("unfolded");
  };
  // what one can do anywhere: what there is of it just now, and nothing greyed out
  const pack = () => {
    const b = el("div", "tiles"),
      tile = (name, icon, go, k, c = "") => {
        const e = el("button", c);
        e.append(icon, el("span", "", name));
        if (k) e.append(el("kbd", "", k));
        e.onclick = () => {
          shut();
          go();
          H.back();
        };
        b.append(e);
      },
      own = e => e.querySelector("svg").cloneNode(true);
    if (!H.away()) {
      tile("Take a photo", own($("photo")), () => $("photo").onclick(), "P", "wide");
      // (alone or with whoever is about: they come over, as they do for a photo. jam.js)
      tile("Play music", H.drawing("Play music"), H.music, "9", "wide");
    }
    const calls = !$("call").hidden;
    if (calls) tile("Call the dragon", H.drawing("Call the dragon"), () => $("call").onclick(), "G", "wide");
    if (!H.away()) {
      if (GLASS.may) tile("Spyglass", H.drawing("Spyglass"), GLASS.open, "V", "wide");
      tile("Change the view", H.drawing("Change the view"), VIEW.next, "Q", "wide");
    }
    // (and out of wherever one is stuck)
    if (!H.away()) tile("Take me home", H.drawing("Take me home"), H.home, "", calls ? "wide" : "wide all");
    for (const m of document.querySelectorAll("#moods [data-mood]"))
      tile(
        m.childNodes[1].textContent,
        own(m),
        () => m.onclick(),
        m.querySelector("kbd") && m.querySelector("kbd").textContent,
      );
    sack.replaceChildren(el("h3", "", "You can always"), b);
  };
  const shut = () => {
    if (!sack || sack.hidden) return;
    sack.hidden = true;
    $("moody").setAttribute("aria-expanded", "false");
    document.body.classList.remove("unpacked");
  };
  const unpack = () => {
    fold();
    pack();
    sack.hidden = false;
    $("moody").setAttribute("aria-expanded", "true");
    document.body.classList.add("unpacked");
    H.sound("tab");
    if (document.body.classList.contains("padded"))
      setTimeout(() => !sack.hidden && items(sack)[0] && items(sack)[0].focus());
  };
  const bar = on => {
    $("bar").classList.toggle("open", on);
    $("unbar").setAttribute("aria-expanded", on);
  };
  const start = h => {
    H = h;
    lots = el("div");
    lots.id = "lots";
    lots.hidden = true;
    lots.setAttribute("role", "menu");
    lots.setAttribute("aria-label", "What there is to do here");
    sack = el("div");
    sack.id = "sack";
    sack.hidden = true;
    sack.setAttribute("role", "group");
    sack.setAttribute("aria-label", "What you can always do");
    $("do").after(lots, sack);
    $("moody").setAttribute("aria-label", "You: wave, sit, a photo, music, the dragon");
    $("moody").onclick = () => (sack.hidden ? unpack() : shut(), H.back());
    $("more").onclick = () => (lots.hidden ? open() : fold(), H.back());
    $("unbar").onclick = () => bar(!$("bar").classList.contains("open"));
    for (const b of $("bar").querySelectorAll("button:not(#unbar)")) b.addEventListener("click", () => bar(false));
    // held down, the button unfolds; and without letting go one can slide to what one wants
    const act = $("act");
    act.addEventListener("pointerdown", e => {
      skip = false;
      clearTimeout(held);
      if (!document.body.classList.contains("one") || L.length < 2 || !lots.hidden) return;
      held = setTimeout(() => {
        skip = true;
        open();
      }, 300);
      if (act.hasPointerCapture(e.pointerId)) act.releasePointerCapture(e.pointerId);
    });
    addEventListener("pointermove", e => {
      if (!skip || lots.hidden) return;
      const b = document.elementFromPoint(e.clientX, e.clientY),
        i = b ? [...lots.children].indexOf(b.closest("#lots button")) : -1;
      slid = i < 0 ? null : i;
      if (i >= 0) point(i);
    });
    for (const n of ["pointerup", "pointercancel"])
      addEventListener(n, () => {
        clearTimeout(held);
        if (skip && slid !== null && !lots.hidden) take(slid);
        // (the click that comes after it is not one)
        if (skip) setTimeout(() => (skip = false), 60);
      });
    act.addEventListener("contextmenu", e => e.preventDefault());
    act.addEventListener("click", e => skip && e.stopImmediatePropagation(), true);
    // anywhere else, and all of it folds up
    addEventListener(
      "pointerdown",
      e => {
        if (!e.target.closest) return;
        if (!e.target.closest("#lots,#act,#more")) fold();
        if (!e.target.closest("#sack,#moody")) shut();
        if (!e.target.closest("#bar")) bar(false);
      },
      true,
    );
  };
  // all: everything there is to do; on: is one on foot, with nothing else going on? What the one button is to have, or null for as it was
  const set = (all, on) => {
    document.body.classList.toggle("one", on);
    if (!on) {
      L = [];
      fold();
      $("more").hidden = true;
      return;
    }
    L = all;
    const k = L.map(q => q[0].replace(/\d+/g, "")).join("|");
    $("more").hidden = L.length < 2;
    $("more").querySelector("span").textContent = "+" + (L.length - 1);
    if (k !== key) {
      key = k;
      if (!lots.hidden) {
        if (L.length < 2) fold();
        else draw();
      }
    }
  };
  // the marks: over whom or what one could tap. mine: where a thing is on the screen, or null
  const tick = (show, mine) => {
    if (!H) return;
    if (from && !lots.hidden) {
      const w = H.where();
      if (Math.hypot(w.x - from.x, w.z - from.z) > 6) fold();
    }
    if (!sack.hidden && $("mood").hidden) shut();
    const seen = new Set();
    if (show)
      for (const q of L) {
        // (a bench, the fire: they can be looked at and pointed at, and have no sign over them)
        if (!q.on || q.on.spot || seen.has(q.on) || seen.size > 3) continue;
        const p = mine(q.on);
        if (!p) continue;
        seen.add(q.on);
        let e = marks.get(q.on);
        if (!e || e.word !== q[0]) {
          if (e) e.el.remove();
          e = { el: el("button", "mark"), word: q[0] };
          e.el.append(H.drawing(q[0]));
          e.el.setAttribute("aria-label", q[0]);
          e.el.tabIndex = -1;
          $("says").before(e.el);
          marks.set(q.on, e);
        }
        e.el.onclick = () => {
          fold();
          H.take(q);
          H.back();
        };
        e.el.classList.toggle("first", q === L[0]);
        e.el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
      }
    for (const [b, e] of marks)
      if (!seen.has(b)) {
        e.el.remove();
        marks.delete(b);
      }
  };
  // a controller: + unfolds the menu, and in it, or in what else is unfolded, the cross and the stick go about. True: that was for here
  const unfolded = () =>
    lots && !lots.hidden ? lots : sack && !sack.hidden ? sack : $("bar").classList.contains("open") ? $("bar") : null;
  const items = box => [...box.querySelectorAll("button:not(#unbar)")].filter(e => !e.disabled && e.offsetParent);
  const pad = k => {
    const box = unfolded(),
      way = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k];
    if (!box) {
      if (k !== "plus" || !$("unbar").offsetParent) return false;
      bar(true);
      const b = items($("bar"))[0];
      if (b) b.focus();
      H.sound("tab");
      return true;
    }
    if (/^(l|r|l3|r3)$/.test(k)) return false;
    if (box === lots) {
      if (way) point(at + way[0] + way[1]);
      else if (k === "a") take(at);
      else fold();
      return true;
    }
    const I = items(box),
      now = document.activeElement;
    if (way) {
      const i = I.indexOf(now),
        to = i < 0 ? I[0] : H.across(I, now, ...way) || (way[1] ? I[(i + way[1] + I.length) % I.length] : null);
      if (to) to.focus();
    } else if (k === "a") (I.includes(now) ? now : I[0]).click();
    else {
      shut();
      bar(false);
      H.back();
    }
    return true;
  };
  // the keys, while something is unfolded; true: that was for here
  const press = (k, again) => {
    // (in the water and on the dragon that key takes one down)
    if (k === "KeyC" && document.body.classList.contains("one")) {
      if (!again && !$("mood").hidden) $("moody").onclick();
      return true;
    }
    if (k === "KeyX" && !$("more").hidden && document.body.classList.contains("one")) {
      if (!again) lots.hidden ? open() : point(at + 1);
      return true;
    }
    if (!sack.hidden && k === "Escape") return (shut(), true);
    if (lots.hidden) return false;
    if (/^Arrow/.test(k)) return (point(at + (/Up|Left/.test(k) ? -1 : 1)), true);
    if (k === "Escape") return (fold(), true);
    if (k === "KeyE" || k === "Enter") return (again || take(at), true);
    if (/^Digit[1-9]$/.test(k) && L[k.slice(5) - 1]) return (again || take(k.slice(5) - 1), true);
    return false;
  };
  // what lies folded behind the button, for whoever goes by words and not by the screen (feet.js)
  const behind = () => L.slice(1).map(q => ({ t: q[0], e: { click: () => (fold(), H.take(q)) } }));
  return { start, set, tick, press, pad, unfolded, fold, shut, behind };
})();
