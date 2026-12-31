// A finger that comes as a mouse. In a Steam Deck's Gaming Mode the screen gives the page no touches: Steam sets the mouse down where the finger is and presses its left button, for the first finger only. Here that is told from a mouse and handed on as the finger it is, so that everything made for a finger works: the stick, looking round, a tap to jump, holding a button. What a browser does by itself for a real finger is done here as well: a page is scrolled by dragging it, and no pointer is shown.
// How it is told: a mouse travels to where it presses, a finger is there all at once, its one long step and its press in the same moment. And from then on for as long as nothing travels. Only on a Steam Deck, by its controller or, as a browser hides that until a button is pressed, by its screen. Where Steam's layout has Touchscreen Native Support the browser gets real touches, and nothing here has anything to do. It has to be loaded before area.js, whose listeners come after these (area/area.js, echo). tests/isles-deck.js.
"use strict";
const FINGERS = (() => {
  const FAR = 40, // (dots in one step: no hand moves a mouse so far in the moment of its press)
    SAME = 12, // ms between that step and the press
    SLIP = 8,
    screen1 = () =>
      /Linux x86_64/.test(navigator.userAgent) &&
      Math.max(screen.width, screen.height) === 1280 &&
      Math.min(screen.width, screen.height) === 800,
    deck = () =>
      screen1() ||
      (navigator.getGamepads ? [...navigator.getGamepads()].some(g => g && /28de|valve/i.test(g.id)) : false);
  let on = false, // was the last press a finger's?
    at = null, // where the mouse was last
    step = null, // its last step with nothing pressed: {t, far}
    steps = 0, // how many of those since the last press
    held = null, // the finger that is down: {x, y, e: what it is on, box: what it would scroll, drag, ...}
    dead = false, // is its click to be dropped?
    glide = 0;
  const set = v => {
    on = v;
    document.body.classList.toggle("fingers", v);
  };
  const hush = e => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const tell = (type, e, to = e.target) =>
    to.dispatchEvent(
      new PointerEvent(type, {
        pointerId: e.pointerId,
        pointerType: "touch",
        isPrimary: true,
        bubbles: true,
        cancelable: type !== "pointercancel",
        composed: true,
        view: window,
        clientX: e.clientX,
        clientY: e.clientY,
        screenX: e.screenX,
        screenY: e.screenY,
        movementX: e.movementX,
        movementY: e.movementY,
        button: type === "pointermove" ? -1 : 0,
        buttons: /up$|cancel$/.test(type) ? 0 : 1,
        width: 20,
        height: 20,
        pressure: /up$|cancel$/.test(type) ? 0 : 0.5,
      }),
    );
  // what a finger on this would scroll, each way; nothing where the page has said that it sees to its fingers itself
  const boxOf = e => {
    const box = {};
    if (!(e instanceof Element) || e.closest("input[type=range],textarea,select,video")) return box;
    let x = true,
      y = true;
    for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n),
        t = s.touchAction;
      if (t === "none") x = y = false;
      else if (/pan/.test(t)) ((x = x && /pan-x/.test(t)), (y = y && /pan-y/.test(t)));
      if (x && !box.x && /auto|scroll/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1) box.x = n;
      if (y && !box.y && /auto|scroll/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) box.y = n;
    }
    return box;
  };
  const slide = (box, dx, dy) => {
    if (box.x) box.x.scrollLeft -= dx;
    if (box.y) box.y.scrollTop -= dy;
  };
  const listen = (type, f) => addEventListener(type, e => e.isTrusted && f(e), { capture: true, passive: false });

  listen("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const was = at;
    at = [e.clientX, e.clientY];
    if (held) {
      hush(e);
      const dx = e.clientX - held.x,
        dy = e.clientY - held.y;
      if (held.drag) {
        slide(held.box, dx - held.dx, dy - held.dy);
        const dt = Math.max(1, e.timeStamp - held.t);
        held.v = [(dx - held.dx) / dt, (dy - held.dy) / dt];
        Object.assign(held, { dx, dy, t: e.timeStamp });
        return;
      }
      if (Math.hypot(dx, dy) > SLIP) dead = dead || held.scrolls;
      if (Math.hypot(dx, dy) > SLIP && (Math.abs(dx) > Math.abs(dy) ? held.box.x : held.box.y)) {
        // (from here on it is the page's: whoever had the finger is told, as a browser does)
        held.drag = dead = true;
        Object.assign(held, { dx, dy, t: e.timeStamp });
        tell("pointercancel", e);
        return;
      }
      tell("pointermove", e);
      return;
    }
    // (one that the browser makes up itself, because something under the mouse has changed)
    if (was && was[0] === at[0] && was[1] === at[1]) return on && hush(e);
    // (several in one: it travelled, while the page was busy)
    const many = e.getCoalescedEvents ? e.getCoalescedEvents().length > 1 : false;
    step = { t: e.timeStamp, far: many ? 0 : was ? Math.hypot(at[0] - was[0], at[1] - was[1]) : 1e9 };
    steps++;
    if (!on) return;
    // the first step after a finger is most likely the next finger's. The second is a mouse's
    if (steps > 1 || many) set(false);
    else hush(e);
  });
  listen("pointerdown", e => {
    if (e.pointerType !== "mouse") {
      // (real ones: nothing to do here)
      if (on) set(false);
      return;
    }
    if (held) return hush(e);
    dead = false;
    cancelAnimationFrame(glide);
    const quick = step && e.timeStamp - step.t <= SAME,
      yes =
        e.button === 0 &&
        deck() &&
        ((quick && step.far > FAR && !!steps) || (on && (!steps || (steps === 1 && quick))));
    steps = 0;
    if (yes !== on) set(yes);
    if (!yes) return;
    e.stopImmediatePropagation();
    held = { x: e.clientX, y: e.clientY, box: {}, drag: false, dx: 0, dy: 0, t: e.timeStamp, v: [0, 0] };
    // (what is told of it may say no, and then the browser is not to do anything of its own either)
    if (tell("pointerdown", e)) held.box = boxOf(e.target);
    else e.preventDefault();
    held.scrolls = !!(held.box.x || held.box.y);
  });
  for (const type of ["pointerup", "pointercancel"])
    listen(type, e => {
      if (!held || e.pointerType !== "mouse") return;
      const q = held;
      held = null;
      steps = 0;
      e.stopImmediatePropagation();
      if (!q.drag) return tell(type, e);
      // it runs on a little, unless the finger had come to rest
      let [x, y] = e.timeStamp - q.t < 60 ? q.v : [0, 0],
        last = performance.now();
      const on1 = t => {
        const dt = Math.min(40, Math.max(0, t - last));
        last = t;
        slide(q.box, x * dt, y * dt);
        const k = Math.exp(-dt / 220);
        x *= k;
        y *= k;
        if (Math.hypot(x, y) > 0.02) glide = requestAnimationFrame(on1);
      };
      if (Math.hypot(x, y) > 0.1) glide = requestAnimationFrame(on1);
    });
  // (a press that became a drag is no click, and pictures and links aren't carried off)
  listen("click", e => {
    if (!dead || !e.detail) return;
    dead = false;
    hush(e);
  });
  listen("dragstart", e => on && hush(e));
  addEventListener("blur", () => {
    if (held) document.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, pointerType: "touch", bubbles: true })); // prettier-ignore
    held = null;
  });
  return {
    get on() {
      return on;
    },
  };
})();
