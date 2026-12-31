// What is said over somebody's head or in the box at the foot of the picture, which of their lines it is, and the notes at the top. What there is to say stands in words.js.
//   SPEECH.say(b, text, secs, bang, who)   b says it, for so many seconds. bang: a cry and no sentence
//   SPEECH.lineOf(b, ctx)     something b would say, by who they are, the hour and the weather. ctx: a list of W.lines that fits just now
//   SPEECH.fresh1(L)          one of L, and not one of the last seventy while there is another. told: those
//   SPEECH.toast(t, img, b)   a note: b is its heading. SPEECH.tick(dt) takes it away again
// For isles.js: SPEECH.start({g, ...}) before the first of them. g.says is what is being said, and is kept there.
"use strict";
const SPEECH = (() => {
  const W = WORDS;
  let g, rnd, one, cap, name, dark;
  const told = [];
  const fresh1 = L => {
    const F = L.filter(t => !told.includes(t)),
      t = one(F.length ? F : L);
    told.push(t);
    if (told.length > 70) told.shift();
    return t;
  };
  // who: the friend who typed it. That is for me wherever they are (lay), and stays long enough to be read by whoever is steering
  const say = (b, text, secs, bang, who) => {
    if (secs === undefined) secs = who ? Math.min(11, 5 + text.length * 0.06) : Math.min(7, 2.2 + text.length * 0.055);
    // prettier-ignore
    g.says = g.says.filter(s => {
      if (s.b !== b) return true;
      s.el.remove();
      return false;
    });
    // (whoever you have stopped to talk to has a box at the foot of the picture; the rest say it over their heads)
    const near = !bang && MOMENTS.with(b),
      el = near ? UI.box(b.name, cap(name(b.name)), text) : document.createElement("div");
    if (near) {
      for (const s of g.says) if (s.box) s.t = 0;
      secs = Math.max(secs, 3.4);
      MOMENTS.hold(secs);
    } else {
      el.className = "say" + (bang ? " bang" : "");
      if (bang) el.textContent = text;
      else UI.type(el, text);
    }
    document.getElementById("says").append(el);
    if (who) el.dataset.from = who;
    g.says.push({ b, el, t: secs, box: near, text, who });
    TOGETHER.said(b, text, bang);
    SOUND.talk(b, text);
  };
  const lineOf = (b, ctx) => {
    const q = W.quirk[b.name],
      L = [
        [W.lines.any, 3],
        [W.lines[q] || W.lines.any, 4],
      ];
    const own = [...MADE.says(b.name), ...RESIDENTS.says(b.name)];
    if (own.length) L.push([own, 1 + own.length * 1.5]);
    if (ctx && W.lines[ctx]) L.push([W.lines[ctx], 5]);
    if (dark() && ctx !== "boat") L.push([W.lines.night, 1.5]);
    if (WEATHER.wet > 0.4) L.push([WINTER.on() ? W.lines.snow : W.lines.rain, 9]);
    else if (WINTER.on()) L.push([W.lines.snow, 2.5]);
    let r = rnd(L.reduce((s, l) => s + l[1], 0));
    for (const [l, w] of L) if ((r -= w) <= 0) return fresh1(l);
    return fresh1(W.lines.any);
  };
  let toastT = 0;
  const toast = (t, img, b) => {
    LOG.write("notice", b ? b + ": " + t : t);
    const e = document.getElementById("toast");
    e.replaceChildren();
    if (img) {
      const i = new Image();
      i.src = img;
      i.alt = "";
      e.append(i);
    }
    const d = document.createElement("div");
    if (b) {
      const h = document.createElement("b");
      h.textContent = b;
      d.append(h);
    }
    d.append(t);
    e.append(d);
    e.hidden = false;
    UI.pop(e);
    toastT = img ? 6 : 4.5;
  };
  const tick = dt => {
    if (toastT > 0 && (toastT -= dt) <= 0) document.getElementById("toast").hidden = true;
  };
  return {
    start: q => void ({ g, rnd, one, cap, name, dark } = q),
    tick,
    told,
    fresh1,
    say,
    lineOf,
    toast,
  };
})();
