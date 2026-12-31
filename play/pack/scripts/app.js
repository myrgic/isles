// What makes a page feel like something that lives on the phone: the picture it starts with, the back button, a book one can push down and leaf through with a thumb, a screen that stays on, the whole of the screen, a place among the other apps, and a new version when there is one. isles.js calls start and row. Kept in S.buzz. Author: wingnut.
"use strict";
const APP = (() => {
  const $ = id => document.getElementById(id),
    touch = HANDS.phone,
    alone = matchMedia("(display-mode:standalone),(display-mode:fullscreen)").matches || navigator.standalone === true,
    framed = (() => {
      try {
        return top !== self;
      } catch (e) {
        return true;
      }
    })(),
    // (only the site has this: a file by itself can't be put among the apps)
    site = () => !framed && !!document.querySelector("link[rel=manifest]");
  let H = null,
    offer = self.OFFER || null, // what the browser hands over when the page may be installed: mostly before this is here (writeApp in area/pack.js)
    fresh = null; // a newer version that waits
  addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    offer = e;
  });
  addEventListener("appinstalled", () => (offer = null));
  const buzz = ms => H && H.S.buzz !== 0 && navigator.vibrate && navigator.vibrate(ms);

  // ---- back: what lies on top goes first, then the seat one is in, and only a second time soon after it leaves the page
  const back = () => {
    if (framed || !touch) return;
    let set = false,
      left = 0;
    const guard = () => {
      if (set || Date.now() < left) return;
      set = true;
      history.pushState({ isles: 1 }, "");
    };
    addEventListener("pointerup", guard, true);
    addEventListener("popstate", e => {
      if (e.state && e.state.isles) return;
      if (!set) return;
      set = false;
      const c = document.body.classList;
      if ($("book").open) {
        // (from the page of one critter back to the list first, bag.js)
        if ($("page").dataset.tab !== "first" && $("book").dispatchEvent(new Event("cancel", { cancelable: true })))
          $("book").close();
      } else if (PANEL.on) PANEL.shut();
      else if (["attable", "atfire", "shooting"].some(k => c.contains(k))) $("getup").click();
      else if (c.contains("arriving")) $("skip").click();
      else if (!c.contains("bugs")) {
        left = Date.now() + 2500;
        H.toast("Back once more to leave.");
        return;
      }
      guard();
    });
  };

  // ---- the book under a thumb: pushed down by its band it goes, a stroke across a page turns to the next
  const book = () => {
    const b = $("book"),
      head = b.querySelector("header"),
      page = $("page");
    let d = null;
    head.addEventListener("pointerdown", e => {
      if (e.pointerType === "touch" && innerWidth <= 560)
        d = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, on: false, by: 0 };
    });
    head.addEventListener("pointermove", e => {
      if (!d || e.pointerId !== d.id) return;
      const x = e.clientX - d.x,
        y = e.clientY - d.y;
      if (!d.on) {
        if (Math.abs(x) > 12 && Math.abs(x) > y) return (d = null);
        if (y < 9) return;
        d.on = true;
        head.setPointerCapture(e.pointerId);
      }
      d.by = Math.max(0, y);
      b.style.transition = "none";
      b.style.translate = "0 " + d.by + "px";
    });
    const up = e => {
      if (!d || e.pointerId !== d.id) return;
      const { on, by, t } = d,
        quick = by / (e.timeStamp - t) > 0.6;
      d = null;
      if (!on) return;
      b.style.transition = "translate .2s ease-out";
      const goes = e.type === "pointerup" && page.dataset.tab !== "first" && (by > 130 || (quick && by > 40));
      b.style.translate = goes ? "0 100%" : "0 0";
      setTimeout(() => {
        if (goes) b.close();
        b.style.transition = b.style.translate = "";
      }, 200);
    };
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
    let s = null;
    page.addEventListener(
      "touchstart",
      e => {
        const t = e.touches[0];
        s =
          e.touches.length === 1 &&
          $("tabs").children.length > 1 &&
          !e.target.closest("input,textarea,select,.plan,.chart,.figure,.tools,.code,video")
            ? [t.clientX, t.clientY, e.timeStamp]
            : null;
      },
      { passive: true },
    );
    page.addEventListener(
      "touchend",
      e => {
        if (!s) return;
        const t = e.changedTouches[0],
          x = t.clientX - s[0],
          y = t.clientY - s[1];
        if (Math.abs(x) < 64 || Math.abs(x) < Math.abs(y) * 2 || e.timeStamp - s[2] > 700) return;
        const L = [...$("tabs").children],
          to = L[L.findIndex(q => q.ariaSelected === "true") + (x < 0 ? 1 : -1)];
        if (!to) return;
        page.style.setProperty("--from", x < 0 ? "40px" : "-40px");
        to.click();
        page.classList.remove("turned");
        void page.offsetWidth;
        page.classList.add("turned");
      },
      { passive: true },
    );
  };

  // ---- the screen stays on while somebody plays, and goes off as it always does when nobody has touched it for some minutes
  const awake = () => {
    if (!touch || !navigator.wakeLock) return;
    let lock = null,
      asking = false,
      till = 0;
    const want = async () => {
      till = Date.now() + 240e3;
      if (lock || asking || document.hidden) return;
      asking = true;
      try {
        lock = await navigator.wakeLock.request("screen");
        lock.addEventListener("release", () => (lock = null));
      } catch (e) {}
      asking = false;
    };
    addEventListener("pointerdown", want, true);
    setInterval(() => lock && Date.now() > till && lock.release(), 30e3);
  };

  // ---- on the site: it is kept on the phone, to be there without a net as well (sw.js, area/pack.js). A new version is fetched beside the old one, and takes its place when it is told to
  const keeps = () => {
    if (!site() || !navigator.serviceWorker || (!alone && navigator.connection && navigator.connection.saveData))
      return;
    // (an app's saves are not to be cleared away when the device runs short of room)
    if (alone && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    setTimeout(async () => {
      try {
        const r = await navigator.serviceWorker.register("sw.js");
        const has = w => {
          // (the first one is no newer than what is on, whoever else answers for this page)
          if (!w || !r.active || !navigator.serviceWorker.controller) return;
          fresh = w;
          const e = $("renew");
          e.hidden = false;
          e.onclick = () => {
            H.keep();
            navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
            w.postMessage("go");
          };
        };
        has(r.waiting);
        r.addEventListener("updatefound", () => {
          const w = r.installing;
          w.addEventListener("statechange", () => w.state === "installed" && has(w));
        });
        // (a page that is only loaded again asks for nothing by itself, nor does an app that is never shut: so it is asked at once, when it is taken up again, and now and then while it is played)
        let last = 0;
        const asks = every => {
          if (document.hidden || Date.now() - last < every) return;
          last = Date.now();
          r.update().catch(() => {});
        };
        asks(0);
        document.addEventListener("visibilitychange", () => asks(6e5));
        setInterval(() => asks(18e5), 6e4);
      } catch (e) {}
    }, 6000);
  };

  // ---- a link to a friend's isles, and what share.js answers to, opens in the app if it is there, and in the window that is open already (launch_handler, area/pack.js). together.js hears of it as of any other. What the page itself was opened with comes here as well, and is seen to by then
  const launched = () => {
    if (!site() || !self.launchQueue) return;
    let first = true;
    launchQueue.setConsumer(l => {
      const own = first && performance.getEntriesByType("navigation")[0];
      first = false;
      if (!l.targetURL || (own && own.name === l.targetURL)) return;
      const u = new URL(l.targetURL),
        // (shared with the app, and not taken to #shared by sw.js)
        hash = /\/shared$/.test(u.pathname) ? "#shared" : u.hash;
      if (!SHARE.HASH.test(hash)) return;
      if (!ENVIRONMENT.launchAllowed(u)) return H.toast(ENVIRONMENT.mismatch);
      // (set by hand, for a change of location.hash would look like the back button to a phone)
      history.replaceState(history.state, "", hash);
      dispatchEvent(new HashChangeEvent("hashchange"));
    });
  };

  const root = document.documentElement,
    can = root.requestFullscreen || root.webkitRequestFullscreen,
    full = () => document.fullscreenElement || document.webkitFullscreenElement;
  return {
    touch,
    alone,
    buzz,
    start: h => {
      H = h;
      back();
      book();
      awake();
      keeps();
      launched();
      // (a phone would make a word blue or the page larger, where somebody only presses hard)
      if (touch) {
        document.addEventListener(
          "contextmenu",
          e => e.target.closest("input,textarea,.code,.said") || e.preventDefault(),
        );
        document.addEventListener("gesturestart", e => e.preventDefault());
        document.addEventListener(
          "click",
          e => {
            const b = e.target.closest && e.target.closest("button");
            if (b) buzz(b.closest("#do") ? 12 : 6);
          },
          true,
        );
      }
      // the picture it started with (page.html, #boot): it goes, and its logo turns out to be the title's
      setTimeout(() => {
        const e = $("boot");
        if (!e) return;
        e.classList.add("gone");
        // (what it says for agents goes with it: a browser that doesn't know :has would show it for good. Without WebGL there is no game to be in the way of)
        if ($("ways") && $("sorry").hidden) $("ways").remove();
        setTimeout(() => e.remove(), 800);
      }, 80);
    },
    // what Settings has about it: [a word, a button or a choice]. pick, el: as they are there
    rows: (el, pick, keep) => {
      const L = [];
      if (offer) {
        const word = el("span", "", "As an app"),
          b = el(
            "button",
            "go",
            ENVIRONMENT.here && ENVIRONMENT.here.id !== "release" ? "Install the dev build" : "Install Myrgic Isles",
          );
        b.onclick = async () => {
          const o = offer;
          offer = null;
          // (none any more: installed by the browser's own button, while this one stood there)
          if (o) {
            o.prompt();
            await o.userChoice.catch(() => {});
          }
          word.remove();
          b.remove();
        };
        L.push([word, b]);
      } else if (site() && touch && !alone && /iPhone|iPad|Macintosh/.test(navigator.userAgent))
        L.push([el("span", "", "As an app"), el("span", "dim", "In Safari: Share, then “Add to Home Screen”.")]);
      if (can && !alone) {
        const b = el("button", "", full() ? "Leave full screen" : "Fill the screen");
        b.onclick = async () => {
          try {
            if (full()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
            else await can.call(root, { navigationUI: "hide" });
          } catch (e) {}
          b.textContent = full() ? "Leave full screen" : "Fill the screen";
        };
        L.push([el("span", "", "Full screen"), b]);
      }
      if (touch && navigator.vibrate)
        L.push(
          pick(
            "Vibration",
            [
              ["1", "On"],
              ["0", "Off"],
            ],
            String(H.S.buzz === 0 ? 0 : 1),
            v => {
              H.S.buzz = +v;
              keep();
              buzz(20);
            },
          ),
        );
      return L;
    },
  };
})();
