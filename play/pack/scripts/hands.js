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
  const start = () => {
    go();
    let far = 0;
    addEventListener("pointerdown", e => !mine && e.pointerType !== "pen" && show(e.pointerType === "touch"), true);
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
