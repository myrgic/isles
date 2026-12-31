// A reflex: somebody who reads instead of seeing (feet.js, seat.js) says beforehand what they wait for and what they do then. The game watches for it, does it in the same moment without asking anybody, and wakes them to tell how it went. So whoever needs seconds to think can still pull when a fish bites, in the same moment a hand has.
// The game holds the watch and the clock, never the one who asked: seconds are the game's own (`tick`), so that while the isles stand still the reflex does too, and whoever wakes is told how long it was. Each goes off once at most, ends by itself after its time (or by `stop`), and always says why it ended. One at a time for a body.
// It can do no more than its body can: `act` is the body's own way to act, with all it refuses, asked again when the moment comes.
//   REFLEX.of({act, knows, near, already, tell, wake})   for one body:
//     act(word, rest)      does it, at once as far as it can: {ok, text}, or a promise of that
//     knows(word, rest)    what is wrong with it, or ""
//     near(name)           {no: why not}, or {f: () => who or what is near just now}. name "" is any player
//     already(kind)        whether it is so at this moment
//     tell(text), wake(why)
//   gives {set({when, then, seconds}), felt(kind), tick(dt), stop(why), on, armed, now(), went(read)}. felt: it has just happened; true if the reflex took it, and then it does the waking
//   armed: whether it is worth staying awake for: on, and the isles have not stood still for long
//   went(): why it went off or ended, until that was read (went(true)), or "". For a wait that begins only after it: nobody is kept waiting for what is over already
// Author: Chaz's side.
"use strict";
const REFLEX = (() => {
  const WHEN = {
      bite: "something bites",
      catch: "you have caught something",
      speech: "a player speaks",
      wave: "somebody waves at you",
      near: "a player comes near",
    },
    WORDS = ["pull", "stop", "do", "go", "say"],
    MOST = 300,
    USUAL = 60,
    LONGEST = 120,
    cap = s => s.replace(/^./, c => c.toUpperCase()),
    q = s => JSON.stringify(String(s)),
    no = text => ({ ok: false, text });
  const of = ({ act, knows, near, already, tell, wake }) => {
    let on = null, // {kind, text, then: [word, rest] or null, words, t: how long it has been set, most, since: when that was, for `armed`, f, was: who was near already}
      ear = 0,
      gone = "";
    const rouse = why => {
      gone = why;
      wake(why);
    };
    const secs = s => (s < 1.5 ? "1 second" : Math.round(s) + " seconds");
    const stop = (why, short = "your reflex is off") => {
      if (!on) return;
      on = null;
      if (!why) return;
      tell("Your reflex is off: " + why);
      rouse(short);
    };
    const fire = () => {
      const r = on,
        after = r.t < 1 ? "" : ", after " + secs(r.t);
      on = null;
      if (!r.then) {
        tell(cap(r.text) + after + ", as you waited for.");
        return rouse(r.text);
      }
      const done = a => {
        tell(cap(r.text) + after + ", and at once you did " + q(r.words) + ": " + a.text);
        rouse(r.text);
      };
      let a;
      try {
        a = act(...r.then);
      } catch (e) {
        a = Promise.reject(e);
      }
      if (a && typeof a.then === "function") a.then(done, () => done(no("it went wrong.")));
      else done(a);
    };
    const set = ({ when, then = "", seconds = USUAL }) => {
      const w = String(when).trim(),
        kind = w.split(/\s+/)[0].toLowerCase(),
        name = w.slice(kind.length).trim();
      if (!Object.hasOwn(WHEN, kind) || (name && kind !== "near"))
        return no("when is one of: " + Object.keys(WHEN).join(", ") + ", or near with a name or a place from look.");
      const words = String(then).trim().replace(/\s+/g, " "),
        word = words.split(" ")[0].toLowerCase(),
        rest = words.slice(word.length).trim();
      if (words) {
        if (!WORDS.includes(word) || !rest === ["do", "go", "say"].includes(word))
          return no('then is pull, stop, or do, go or say with what comes after it, such as "do wave" or "go home".');
        if (rest.length > LONGEST) return no("then is too long: " + LONGEST + " letters at most.");
        const oops = knows(word, rest);
        if (oops) return no(oops);
      }
      const n = kind === "near" ? near(name) : null;
      if (n && n.no) return no(n.no);
      const was = n ? n.f() : [];
      if (name && was.length) return no("That is so already: " + q(name) + " is near you now.");
      const had = !!on,
        s = Math.max(1, Math.min(MOST, seconds)),
        text = name ? q(name) + " is near" : WHEN[kind];
      on = {
        kind,
        text,
        then: words ? [word, rest] : null,
        words,
        t: 0,
        most: s,
        since: performance.now(),
        f: n && n.f,
        was,
      };
      if (already(kind)) {
        fire();
        return { ok: true, text: "That is so already, so it goes off at once. Look says how it went." };
      }
      return {
        ok: true,
        text:
          (had ? "Set, in place of the one before" : "Set") +
          ": when " +
          text +
          (words ? ", you do " + q(words) + " at once" : ", you are woken") +
          ". It goes off once, within " +
          secs(s) +
          " of the game's time. Wait comes back when it does.",
      };
    };
    return {
      set,
      went: read => {
        const w = gone;
        if (read) gone = "";
        return w;
      },
      stop,
      get on() {
        return !!on;
      },
      felt: kind => {
        if (!on || on.kind !== kind) return false;
        fire();
        return true;
      },
      get armed() {
        return !!on && performance.now() - on.since < 2 * MOST * 1000;
      },
      tick: dt => {
        if (!on) return;
        if ((on.t += dt) > on.most)
          return stop(
            "its " + secs(on.most) + " are over, and it never came to it that " + on.text + ".",
            "the time of your reflex is over",
          );
        if (!on.f || (ear -= dt) > 0) return;
        ear = 0.2;
        const L = on.f();
        if (L.some(b => !on.was.includes(b))) return fire();
        on.was = L;
      },
      now: () =>
        on
          ? "Your reflex is set: when " +
            on.text +
            (on.words ? ", you do " + q(on.words) : ", you are woken") +
            ". It has " +
            secs(on.most - on.t) +
            " left."
          : "",
    };
  };
  return { of, WHEN, MOST, USUAL };
})();
