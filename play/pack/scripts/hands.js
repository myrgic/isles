// What one plays with: a mouse and keys, or fingers. Two questions, and they aren't the same. phone: is this a small thing held in the hand, with less to draw with? Asked once. And whether the buttons for thumbs are on the screen (the class touch), which goes by what is in use: a laptop whose screen can be touched is a laptop, and shows them only from when it is touched till the mouse stirs again. In Settings it can be said once and for all (kept beside the page and not with the isles, for it is about this machine). Author: wingnut.
"use strict";
const HANDS = (() => {
  const KEY = "isles.hands",
    is = q => matchMedia(q).matches,
    UA = navigator.userAgent,
    held = /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1),
    // (some phones say that they have a mouse, and some laptops that a finger is what they are mostly used with)
    phone = is("(pointer:coarse)") && (held || !is("(any-pointer:fine)"));
  let mine = "";
  try {
    mine = localStorage.getItem(KEY) || "";
  } catch (e) {}
  if (!/^(mouse|touch)$/.test(mine)) mine = "";
  const show = v => document.body.classList.toggle("touch", v),
    go = () => show(mine ? mine === "touch" : phone);
  // a finger just now, and the thumbs' buttons with it: then a controller's own signs go
  let down = false,
    owed = false,
    lately = -1e9;
  const hold = v => {
    show(v);
    if (v) document.body.classList.remove("padded");
  };
  // a controller is in use (area.js, at every picture). Says whether it is what one plays with now: not while a finger is on the glass, nor right after, or the buttons would jump about under it
  const pad = () => {
    if (down || performance.now() - lately < 1200) return false;
    if (!mine && document.body.classList.contains("touch")) show(false);
    return true;
  };
  const start = () => {
    go();
    let far = 0;
    addEventListener(
      "pointerdown",
      e => {
        const touch = e.pointerType === "touch";
        if (touch) ((down = true), (lately = performance.now()));
        if (mine || e.pointerType === "pen") return;
        // (what is pressed mustn't move away from under the finger: there the buttons come round only once it is up)
        if (
          touch &&
          !document.body.classList.contains("touch") &&
          e.target.closest &&
          e.target.closest("button,a,label,input,select,dialog")
        )
          owed = true;
        else hold(touch);
      },
      true,
    );
    for (const type of ["pointerup", "pointercancel"])
      addEventListener(
        type,
        e => {
          if (e.pointerType !== "touch") return;
          down = false;
          lately = performance.now();
          if (owed) setTimeout(() => !mine && hold(true), 80);
          owed = false;
        },
        true,
      );
    addEventListener(
      "pointermove",
      e => {
        if (mine || e.pointerType !== "mouse" || !document.body.classList.contains("touch")) return;
        // (a real one, and not a tremble)
        if ((far += Math.hypot(e.movementX, e.movementY)) > 12) ((far = 0), show(false));
      },
      true,
    );
    addEventListener(
      "keydown",
      e => {
        if (mine || !e.isTrusted || phone || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
        if (/^(Key[WASDEF]|Arrow\w+)$/.test(e.code)) show(false);
      },
      true,
    );
  };
  return {
    phone,
    start,
    pad,
    get mine() {
      return mine;
    },
    set: v => {
      mine = v;
      try {
        v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY);
      } catch (e) {}
      go();
    },
  };
})();
