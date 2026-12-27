// What Settings has to turn and to push for the picture and the sound: one thing to a slider. Each part of the picture that costs a card something can be set by itself (S.gfx, src/b3dgl.js: knobs); what isn't goes by the word chosen above it, from Less to Everything. And a line in the corner that says what a picture costs, so that one needn't guess. The sound has a slider for each kind (S.mix, sound.js). Author: wingnut.
"use strict";
const KNOBS = (() => {
  let H = null,
    A = null,
    line = null,
    lineT = 0;
  const el = (t, c, x) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      if (x !== undefined) e.textContent = x;
      return e;
    },
    G = () => H.S.gfx || (H.S.gfx = {}),
    M = () => H.S.mix || (H.S.mix = {});
  // a slider: [the word, the slider and what it says]. f is told all the time it moves, done when it is let go
  const slide = (label, { min = 0, max = 100, step = 5, v, says = q => q + "%", f, done }) => {
    const q = el("span", "", label),
      i = el("input", ""),
      o = el("output", "", says(v)),
      g = el("div", "slide");
    g.append(i, o);
    Object.assign(i, { type: "range", min, max, step, value: v });
    q.id = "set-" + label.replace(/\W+/g, "-");
    i.setAttribute("aria-labelledby", q.id);
    i.oninput = () => {
      o.textContent = says(+i.value);
      i.setAttribute("aria-valuetext", o.textContent);
      f(+i.value);
    };
    i.onchange = () => (done || H.keep)();
    return [q, g];
  };
  const put = () => {
    A.knobs(G());
    A.cap(G().cap || 60);
  };
  // the picture. pick: the row of words that Settings has everywhere
  const picture = (el2, pick, rows) => {
    const box = el("div", ""),
      set = (k, v) => {
        G()[k] = v;
        put();
      },
      is = () => A.knobs(),
      word = (label, k, L, now) =>
        pick(label, L, String(now), v => {
          set(k, +v);
          H.keep();
        }),
      draw = () => {
        const n = is(),
          touch = H.touch,
          L = [
            ...pick("Overall", [["", "By itself"], ["0", "Less"], ["1", "More"], ["2", "Most"], ["3", "Everything"]], H.S.detail || "", v => {
              // (a word for all of it: what was set by hand goes by it again)
              H.S.detail = v;
              const { cap, meter } = G();
              H.S.gfx = Object.assign({}, cap && { cap }, meter && { meter });
              A.detail(v);
              put();
              H.keep();
              draw();
              box.querySelector('[aria-labelledby="set-Overall"] [aria-pressed=true]').focus();
            }), // prettier-ignore
          ];
        if (!touch)
          L.push(
            ...slide("Grass, how far", { max: 300, step: 10, v: n.grass, says: v => (v ? v + " steps" : "Off"), f: v => set("grass", v) }),
            ...slide("Grass, how thick", { min: 10, max: 100, v: Math.round((n.thick / 1.5) * 100), f: v => set("thick", (v / 100) * 1.5) }),
          ); // prettier-ignore
        L.push(
          ...slide("Small things, how far", { max: 3, step: 1, v: n.far, says: v => ["Near", "Further", "Far", "All the way"][v], f: v => set("far", v) }),
          ...word("Shadows", "shade", [["-1", "Off"], ["0", "Near"], ["1", "Further"], ["2", "Fine"], ["3", "Finest"]], n.shade),
        ); // prettier-ignore
        if (!touch)
          L.push(
            ...word("Shadows far off", "wide", [["0", "Off"], ["1", "On"]], +n.wide),
            ...pick("Reflections", [["0", "Off"], ["1", "Simple"], ["2", "Mirror"]], String(!LIGHT.mine.sea ? 0 : n.mirror ? 2 : 1), v => { LIGHT.one("sea", +v ? 1 : 0); set("mirror", v === "2" ? 1 : 0); H.keep(); }),
            ...word("Fine shading", "fine", [["0", "Half"], ["1", "Full"]], +n.fine),
          ); // prettier-ignore
        L.push(
          ...word("Smooth edges", "ms", [["0", "Off"], ["2", "Some"], ["4", "Full"]], n.ms),
          ...word("Clouds", "clouds", [["0", "Off"], ["1", "On"]], G().clouds === 0 ? 0 : 1),
          ...word("Blur far off", "blur", [["0", "Off"], ["1", "On"]], G().blur === 0 ? 0 : 1),
          ...word("Pictures a second", "cap", [["30", "30"], ["45", "45"], ["60", "60"]], G().cap || 60),
          ...word("Show what it costs", "meter", [["0", "Off"], ["1", "On"]], G().meter ? 1 : 0),
        ); // prettier-ignore
        box.replaceChildren(rows(...L));
      };
    draw();
    return [
      el("p", "dim", "Choose a word for all of it, then set what you like by itself. If your computer runs hot, turn on what it costs, and see which one brings it down."),
      box,
    ]; // prettier-ignore
  };
  // ---- the sound
  const heard = () => SOUND.set(H.S.sound, H.S.tune, M());
  const sound = (pick, rows) => {
    const one = (label, k, try1) =>
      slide(label, {
        v: Math.round((M()[k] === undefined ? 1 : M()[k]) * 100),
        says: v => (v ? v + "%" : "Off"),
        f: v => ((M()[k] = v / 100), heard()),
        // (let go, it is heard: how loud is that now?)
        done: () => (H.keep(), try1 && try1()),
      });
    return rows(
      slide("Everything", { v: Math.round(H.S.sound * 100), says: v => (v ? v + "%" : "Off"), f: v => ((H.S.sound = v / 100), heard()), done: () => (H.keep(), SOUND.chime()) }),
      slide("Music", { v: Math.round(H.S.tune * 100), says: v => (v ? v + "%" : "Off"), f: v => ((H.S.tune = v / 100), heard()) }),
      one("Sea and weather", "air"),
      one("Steps and things", "fx", () => SOUND.thud()),
      one("Voices", "say", () => SOUND.talk(A.st.me, "Is this about right?")),
      one("Buttons", "ui", () => SOUND.pop()),
      pick("Loud and quiet", [["0", "As it is"], ["1", "Evened out"]], M().even ? "1" : "0", v => ((M().even = +v), heard(), H.keep())),
      pick("In another window", [["1", "Goes on"], ["0", "Falls silent"]], M().back === 0 ? "0" : "1", v => ((M().back = +v), heard(), H.keep())),
    ); // prettier-ignore
  };
  // ---- what a picture costs: said once in half a second
  const tick = dt => {
    const on = !!G().meter;
    A.clocked(on);
    if (!on) {
      if (line) line.hidden = true;
      return;
    }
    if (!line) {
      line = el("div", "");
      line.id = "meter";
      document.body.append(line);
    }
    line.hidden = false;
    if ((lineT -= dt) > 0) return;
    lineT = 0.5;
    const b = A.beat(),
      ms = v => (v * 1000).toFixed(1) + " ms";
    line.textContent =
      Math.round(1 / Math.max(b.pace, 0.001)) + " a second · card " + (b.card === null ? "can't be asked in this browser" : ms(b.card)) + " · page " + ms(b.work); // prettier-ignore
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      put();
      heard();
    },
    picture,
    sound,
    slide,
    tick,
    clouds: () => G().clouds !== 0,
    blur: () => G().blur !== 0,
  };
})();
