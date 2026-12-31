// The isles go on while something else lies in front of them, for an agent that thinks for somebody here and for friends who are over. Without this the page stands still the moment it is out of sight, and whoever hosts on a phone has to leave it to hand their agent the link.
// How: a browser makes no pictures for a page that isn't seen, so the time goes by here, in even steps (A.step), and nothing is drawn. The clock ticks in a worker, for a page's own is held back. A phone goes further and stops a hidden page altogether, after a minute on Android and at once on an iPhone, but for one that plays something: so there the sea is played softly while the page is hidden, as a recording that shows up where the phone has its music, and pausing it there lets the isles stand still again.
// When: only if the player left it ticked (kept on this device, isles.ajar), and only for as long as there is somebody to go on for: friends over, or an agent within the last quarter of an hour, or a link that was handed out in it. Never while the player is out visiting or away from the isles, nor once the same isles were kept from another tab: what this one knows is old then, and would be written over the newer. Author: Cog's side.
"use strict";
const AJAR = (() => {
  const KEY = "isles.ajar",
    SOON = 15 * 60 * 1000,
    STEP = 1 / 20,
    BEAT = 100,
    SAVE = 60000;
  let H = null,
    A = null,
    due = 0, // until when it is worth going on
    old = false, // these isles were kept from another tab meanwhile
    halted = false, // the player paused it where the phone has its music: until they are back
    clock = null, // the worker that ticks while the page is hidden
    was = 0,
    owed = 0,
    kept = 0,
    sea = null, // the <audio> of a phone
    playing = false;
  const ticked = () => {
    try {
      return localStorage.getItem(KEY) !== "0";
    } catch (e) {
      return true;
    }
  };
  const wanted = () =>
    !!H &&
    ticked() &&
    !halted &&
    !old &&
    !H.settling() &&
    !H.visiting() &&
    !H.away() &&
    (Date.now() < due || H.guests());
  // is time going by though nobody sees it?
  const going = () => !!clock && document.hidden;

  // ---- the clock
  const beat = () => {
    if (!document.hidden || !wanted()) return stop();
    const now = performance.now();
    // (a phone that stopped the page for a while isn't owed all of it)
    owed = Math.min(2, owed + (now - was) / 1000);
    was = now;
    // (where pictures are made only now and then the time goes by there: bot.js)
    if (BOT.seldom) return (owed = 0);
    while (owed >= STEP) {
      owed -= STEP;
      A.step(STEP);
    }
    if (now - kept > SAVE) {
      kept = now;
      H.keep();
    }
  };
  const stop = () => {
    if (clock) clock.stop();
    clock = null;
    hush();
  };
  const run = () => {
    if (clock || !document.hidden || !wanted()) return;
    play();
    was = kept = performance.now();
    owed = 0;
    let end;
    try {
      const at = URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0)," + BEAT + ")"])),
        w = new Worker(at);
      URL.revokeObjectURL(at);
      w.onmessage = beat;
      end = () => w.terminate();
    } catch (e) {
      const t = setInterval(beat, BEAT);
      end = () => clearInterval(t);
    }
    clock = { stop: end };
  };

  // ---- the sea, for a phone
  // (eight seconds that end as they begin: waves that come and go twice)
  const waves = () => {
    const rate = 8000,
      n = rate * 8,
      d = new DataView(new ArrayBuffer(44 + n * 2)),
      put = (at, t) => [...t].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0)));
    put(0, "RIFF");
    d.setUint32(4, 36 + n * 2, true);
    put(8, "WAVEfmt ");
    d.setUint32(16, 16, true);
    d.setUint16(20, 1, true);
    d.setUint16(22, 1, true);
    d.setUint32(24, rate, true);
    d.setUint32(28, rate * 2, true);
    d.setUint16(32, 2, true);
    d.setUint16(34, 16, true);
    put(36, "data");
    d.setUint32(40, n * 2, true);
    let low = 0;
    for (let i = 0; i < n; i++) {
      low += (Math.random() * 2 - 1 - low) * 0.12;
      const swell = 0.35 + 0.65 * Math.pow(Math.sin((i / n) * Math.PI * 2), 2);
      d.setInt16(44 + i * 2, low * swell * 5200, true);
    }
    return URL.createObjectURL(new Blob([d.buffer], { type: "audio/wav" }));
  };
  // (only while the page is hidden: in front, the game has its own sounds, and the player perhaps their own music)
  const hush = () => {
    playing = false;
    if (sea) sea.pause();
    if (navigator.mediaSession) navigator.mediaSession.playbackState = "none";
  };
  const halt = () => {
    halted = true;
    stop();
  };
  const again = () => {
    halted = false;
    run();
  };
  // a browser lets a page play by itself only what a press has played before: so it is played for a moment, without a sound
  const ready = () => {
    if (sea || !H.phone || !wanted()) return;
    sea = new Audio(waves());
    sea.loop = true;
    // (the phone, a call or another player stopped it)
    sea.addEventListener("pause", () => playing && document.hidden && halt());
    sea.muted = true;
    const s = sea;
    Promise.resolve(s.play()).then(
      () => {
        if (!playing) s.pause();
        s.muted = false;
      },
      // (that was no press in the browser's eyes: the next one tries again)
      () => !playing && sea === s && (sea = null),
    );
  };
  const play = () => {
    if (playing || !sea) return;
    playing = true;
    sea.muted = false;
    sea.volume = 0.35;
    const s = navigator.mediaSession;
    if (s) {
      if (window.MediaMetadata)
        s.metadata = new MediaMetadata({ title: "Your isles are open", artist: "Myrgic Isles" });
      s.playbackState = "playing";
      for (const [k, f] of [["pause", halt], ["stop", halt], ["play", again]]) try { s.setActionHandler(k, f); } catch (e) {} // prettier-ignore
    }
    Promise.resolve(sea.play()).catch(() => (playing = false));
  };

  // somebody is here to go on for, or soon will be
  const come = () => {
    due = Date.now() + SOON;
    run();
  };
  return {
    // h: keep(), settling(), visiting(), away(): on no isle at all; guests(): is anybody over; door(): is it open; phone; api
    start: h => {
      H = h;
      A = h.api;
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) return run();
        halted = old = false;
        stop();
      });
      addEventListener("storage", e => {
        if (!document.hidden || (e.key !== null && e.key !== SLOTS.at("isles1"))) return;
        old = true;
        stop();
      });
      for (const k of ["pointerup", "keydown"]) addEventListener(k, ready, { passive: true });
      // (a friend may come in while nobody looks)
      setInterval(run, 5000);
    },
    come,
    ready,
    ticked,
    tick: on => {
      try {
        localStorage.setItem(KEY, on ? "1" : "0");
      } catch (e) {}
      if (on) ready();
      else stop();
    },
    // nobody is awaited any more: the last link was turned off
    over: () => {
      if (!H.door()) due = 0;
      if (!wanted()) stop();
    },
    // the tick, for the pages that lead to somebody coming
    part: el => {
      const k = el("input", "");
      k.type = "checkbox";
      k.id = "ajar";
      k.checked = ticked();
      k.onchange = () => AJAR.tick(k.checked);
      return [
        el("label", "tick", k, " Go on while I'm in another app"),
        el(
          "p",
          "dim",
          (H.phone
            ? "You hear the sea softly meanwhile, whatever the game's sound is set to: a phone stops a page that is silent. Pause it where your phone has its music, and the isles stand still. "
            : "") + "It lasts while friends are over, and a quarter of an hour after your agent was last here.",
        ),
      ];
    },
    get going() {
      return going();
    },
    get playing() {
      return playing;
    },
  };
})();
