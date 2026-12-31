// What the isles sound like. Every sound is worked out here as it is needed: noise through filters, and a few plucked notes. There are no recordings. Nothing sounds before the first touch or key (browsers see to that), nor while the page is out of sight (but for the sea that keeps a phone from stopping it: ajar.js). isles.js calls start, tick and the ones that name what happened. Author: wingnut.
"use strict";
const SOUND = (() => {
  const TAU = Math.PI * 2,
    rnd = (a, b = 0) => b + Math.random() * (a - b),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let H = null,
    A = null,
    C = null, // the audio context
    N = null, // what is in it
    T = 0,
    level = 1,
    tune = 1,
    // how loud each kind of sound is: the sea and the weather, steps and things, voices, buttons. even: loud and quiet closer together; back: goes on when another window is in front
    mix = { air: 1, fx: 1, say: 1, ui: 1, even: 0, back: 1 },
    on = "near", // (which of them what is played now belongs to)
    behind = false;
  // ---- the pieces
  const noise = (c, secs, soft) => {
    const n = Math.floor(c.sampleRate * secs),
      b = c.createBuffer(1, n, c.sampleRate),
      d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      v += (w - v) * soft;
      d[i] = v;
    }
    // (its end runs into its beginning, so that it can go round without a click)
    const f = Math.floor(c.sampleRate * 0.4);
    for (let i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[n - f + i] * (1 - i / f);
    let top = 0;
    for (let i = 0; i < n - f; i++) top = Math.max(top, Math.abs(d[i]));
    for (let i = 0; i < n; i++) d[i] /= top || 1;
    b.till = secs - 0.4;
    return b;
  };
  const gain = (c, v, to) => {
    const g = c.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  };
  const filter = (c, type, hz, q, to) => {
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.connect(to);
    return f;
  };
  let band1 = 0, // (somebody plays, so loud: the sea makes room. jam.js)
    calm = false, // (a film with a sound of its own is on: reel.js)
    deep = false; // (his head is under water)
  const loud = () => (calm || (behind && !mix.back) ? 0 : 0.95 * level),
    evened = n => {
      n.press.threshold.value = mix.even ? -34 : -14;
      n.press.ratio.value = mix.even ? 9 : 5;
    };
  const build = c => {
    const n = { rough: noise(c, 4, 1), soft: noise(c, 6.4, 0.08) };
    const press = c.createDynamicsCompressor();
    n.press = press;
    press.connect(c.destination);
    // (all of it goes through this: with one's head under water only what is low gets by)
    n.wet = filter(c, "lowpass", deep ? 620 : 20000, 0.5, press);
    n.all = gain(c, loud(), n.wet);
    n.near = gain(c, mix.fx, n.all);
    n.air = gain(c, mix.air * (1 - 0.55 * band1), n.all);
    n.say = gain(c, mix.say, n.all);
    n.ui = gain(c, mix.ui, n.all);
    evened(n);
    // a little room for the notes to ring in
    n.music = gain(c, 0.5 * tune, n.all);
    const d = c.createDelay(1),
      back = gain(c, 0.34, d);
    d.delayTime.value = 0.41;
    const dull = filter(c, "lowpass", 1500, 0.3, back);
    d.connect(dull);
    d.connect(n.music);
    n.echo = d;
    SCORE.build(c, n.music);
    BAND.build(c, n.near);
    const run = (buf, type, hz, q) => {
      const s = c.createBufferSource(),
        g = gain(c, 0, n.air),
        f = filter(c, type, hz, q, g);
      s.buffer = buf;
      s.loop = true;
      s.loopEnd = buf.till;
      s.playbackRate.value = rnd(1.06, 0.94);
      s.connect(f);
      s.start(0, rnd(buf.till));
      return { g: g.gain, f: f.frequency };
    };
    n.swell = run(n.soft, "lowpass", 420, 0.4);
    n.wash = run(n.rough, "bandpass", 1300, 0.45);
    n.wash2 = run(n.rough, "bandpass", 1900, 0.5);
    n.wind = run(n.rough, "bandpass", 520, 0.9);
    n.fire = run(n.soft, "bandpass", 260, 0.8);
    n.rumble = run(n.soft, "lowpass", 90, 0.7);
    n.rain = run(n.rough, "highpass", 2400, 0.3);
    n.rain2 = run(n.rough, "bandpass", 700, 0.4);
    return n;
  };
  // ---- one sound
  // to: where it goes, or a number: the pitch it has come to by its end
  const puff = (hz, q, secs, vol, type = "bandpass", to, at = 0) => {
    if (!C || document.hidden || vol < 0.002) return; // (hidden, its clock stands still, and all of it would sound at once later)
    const t = C.currentTime + at,
      s = C.createBufferSource(),
      ends = typeof to === "number" ? to : 0,
      g = gain(C, 0, (!ends && to) || N[on]),
      f = filter(C, type, hz, q, g);
    if (ends) (f.frequency.setValueAtTime(hz, t), f.frequency.exponentialRampToValueAtTime(ends, t + secs));
    s.buffer = N.rough;
    s.connect(f);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, secs * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t + secs);
    s.start(t, rnd(3), secs + 0.05);
    return f;
  };
  const note = (hz, secs, vol, { type = "sine", to, at = 0, bend = 0, soft = 0.006 } = {}) => {
    if (!C || document.hidden || vol < 0.002) return;
    const t = C.currentTime + at,
      o = C.createOscillator(),
      g = gain(C, 0, to || N[on]);
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    if (bend) o.frequency.exponentialRampToValueAtTime(Math.max(30, hz * bend), t + secs);
    o.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + soft);
    g.gain.exponentialRampToValueAtTime(0.0006, t + secs);
    o.start(t);
    o.stop(t + secs + 0.03);
  };
  // a plucked tine: a clear note, one far above it that is gone at once
  const pluck = (hz, vol, at = 0) => {
    for (const to of [N.music, N.echo]) {
      const v = to === N.echo ? vol * 0.5 : vol;
      note(hz, 1.9, v, { to, at });
      note(hz * 2, 0.9, v * 0.22, { to, at, type: "triangle" });
      note(hz * 5.4, 0.09, v * 0.16, { to, at });
    }
  };
  const far = (x, z, reach) => {
    const m = A.st.me;
    return clamp(1 - Math.hypot(x - m.x, z - m.z) / reach) ** 1.6;
  };
  // ---- what happened
  const pop = () => note(520, 0.09, 0.09, { bend: 1.5 });
  // the menus (ui.js): short, soft, and in the one key, for they are heard a hundred times
  const ui = k => {
    const L = {
      over: [[1320, 0, 0.03, 0.018]],
      press: [
        [660, 0, 0.07, 0.07],
        [990, 0.035, 0.09, 0.05],
      ],
      tab: [
        [784, 0, 0.06, 0.06],
        [1175, 0.03, 0.08, 0.045],
      ],
      open: [
        [523, 0, 0.1, 0.07],
        [784, 0.06, 0.1, 0.07],
        [1047, 0.12, 0.2, 0.06],
      ],
      shut: [
        [784, 0, 0.09, 0.06],
        [523, 0.06, 0.14, 0.06],
      ],
      coin: [[1568 + Math.random() * 60, 0, 0.05, 0.03]],
      land: [
        [392, 0, 0.3, 0.06],
        [587, 0.1, 0.3, 0.06],
        [784, 0.2, 0.5, 0.06],
        [1175, 0.32, 0.7, 0.045],
      ],
      title: [
        [523, 0, 0.18, 0.1],
        [659, 0.08, 0.18, 0.1],
        [784, 0.16, 0.18, 0.1],
        [1047, 0.24, 0.6, 0.1],
        [1319, 0.36, 0.8, 0.06],
      ],
    }[k];
    if (L) for (const [hz, at, secs, vol] of L) note(hz, secs, vol, { at, type: "triangle" });
  };
  const plop = (x, z, big = 1) => {
    const v = far(x, z, 110) * big;
    note(rnd(420, 330), 0.14, 0.16 * v, { bend: 0.45 });
    puff(1500, 0.7, 0.16 + 0.1 * big, 0.13 * v);
  };
  const bite = () => {
    note(300, 0.16, 0.2, { bend: 0.4 });
    note(880, 0.12, 0.09, { at: 0.12, type: "triangle" });
    note(1175, 0.16, 0.09, { at: 0.22, type: "triangle" });
  };
  const prize = () => [523, 659, 784, 1047].forEach((f, i) => N && pluck(f, 0.2, i * 0.09));
  const door = () => {
    note(150, 0.2, 0.05, {
      type: "sawtooth",
      bend: 1.5,
      soft: 0.05,
      to: N && (N.wood || (N.wood = filter(C, "bandpass", 420, 3, N.near))),
    });
    note(92, 0.16, 0.16, { bend: 0.6, at: 0.2 });
    puff(700, 0.8, 0.09, 0.08, "bandpass", null, 0.2);
  };
  const chime = () => [784, 988, 1175, 1568].forEach((f, k) => note(f, 1.4, 0.07, { type: "triangle", at: k * 0.11 }));
  // a blow on the table, a jar set down on it, and wings (up: something good)
  const thud = (big = 1) => {
    note(150 * (1.2 - big * 0.2), 0.2, 0.3, { bend: 0.35 });
    puff(900, 0.8, 0.1, 0.2 * big);
    if (big > 1) note(620, 0.12, 0.08, { bend: 0.5, type: "triangle" });
  };
  const clink = (v = 1) =>
    [2210, 3120, 4650].forEach((f, k) => note(f, 0.5 - k * 0.1, (0.07 - k * 0.018) * v, { at: k * 0.004 }));
  const buzz = up => note(up ? 330 : 420, 0.4, 0.06, { type: "triangle", bend: up ? 1.9 : 0.55, soft: 0.04 });
  // cards: one laid down, the pack run through, a finger on the felt; shells pushed about; and a hand gone wrong
  const card = () => (puff(3400, 0.9, 0.05, 0.16), puff(1300, 1.2, 0.04, 0.12));
  const shuffle = () => {
    for (let i = 0; i < 15; i++) puff(2600 + i * 90, 1.6, 0.03, 0.09, "bandpass", null, i * 0.028 + (i > 9 ? 0.05 : 0));
  };
  const whoosh = () => puff(900, 0.6, 0.22, 0.1, "bandpass");
  // a note on something: strings, a skin, a pipe, little bells
  const tone = (hz, on = "uke", v = 1) => {
    if (on === "drum") {
      note(hz * 0.5, 0.22, 0.22 * v, { bend: 0.6 });
      puff(1500, 0.8, 0.05, 0.12 * v);
      note(hz, 0.5, 0.05 * v, { type: "triangle" });
    } else if (on === "flute") {
      note(hz * 2, 0.55, 0.075 * v, { soft: 0.06 });
      note(hz * 4, 0.4, 0.012 * v, { soft: 0.08 });
      puff(hz * 6, 3, 0.4, 0.03 * v);
    } else if (on === "chimes")
      [1, 2.76, 5.4].forEach((k, i) =>
        note(hz * 2 * k, 1.6 - i * 0.5, (0.085 - i * 0.03) * v, { type: i ? "sine" : "triangle" }),
      );
    else {
      note(hz, 0.95, 0.15 * v, { type: "triangle" });
      note(hz * 2, 0.5, 0.05 * v);
      note(hz * 3, 0.16, 0.025 * v, { type: "sawtooth" });
    }
  };
  const thump = v => note(96, 0.16, 0.2 * v, { bend: 0.5 });
  const tap = () => note(190, 0.09, 0.16, { bend: 0.6 });
  // two palms
  const clap = () => {
    puff(1900, 0.9, 0.05, 0.42, "bandpass");
    puff(900, 0.7, 0.09, 0.2);
    note(240, 0.05, 0.1, { bend: 0.6 });
  };
  const rattle = n => {
    for (let i = 0; i < Math.min(7, n); i++)
      note(rnd(1500, 900), 0.06, 0.05, { at: i * 0.032, type: "triangle", bend: 0.8 });
  };
  const sad = () => [392, 330, 262].forEach((f, i) => note(f, 0.34, 0.08, { type: "triangle", at: i * 0.15 }));
  const whistle = (x, z) => {
    const v = 0.05 * (0.25 + far(x, z, 420));
    note(620, 1.35, v, { bend: 2.6, soft: 0.2 });
    puff(2600, 1.5, 0.9, v * 0.8);
  };
  const boom = (x, z) => {
    const v = 0.25 + far(x, z, 420);
    note(95, 0.8, 0.34 * v, { bend: 0.45 });
    puff(300, 0.5, 0.9, 0.3 * v, "lowpass");
    for (let k = 0; k < 9; k++) puff(rnd(4200, 2200), 2, 0.035, 0.07 * v, "bandpass", null, 0.45 + rnd(1.1));
  };
  // far off a long low roll, near by a crack before it
  // a wave against a rock: the weight of it, and then what it throws up coming down again. v: how near and how large, 0 to 1.5
  const slap = v => {
    puff(rnd(170, 110), 0.7, 0.9, 0.2 * v, "lowpass", 60);
    puff(rnd(900, 600), 0.6, 0.5, 0.07 * v, "bandpass", 380, 0.03);
    puff(rnd(3400, 2500), 0.7, 1.3, 0.035 * v, "bandpass", 1500, 0.28);
  };
  // a sail: full all at once (v 1), or beating about because it has no wind (less)
  const canvas = v => {
    puff(rnd(260, 170), 0.8, 0.22 + 0.2 * v, 0.13 * v, "lowpass", 70);
    puff(rnd(1500, 900), 0.7, 0.09, 0.05 * v, "bandpass", 500);
  };
  // something of wood that runs into the rail
  const knock = v => {
    note(rnd(150, 110), 0.09, 0.1 * v, { type: "triangle", bend: 0.6 });
    puff(rnd(700, 420), 1.6, 0.05, 0.09 * v, "bandpass");
  };
  // the timbers of a wreck, as she works in the swell: longer and lower than those of a boat that is whole
  const groan = v => {
    const h = rnd(92, 58);
    note(h, 1.5, 0.075 * v, { type: "sawtooth", bend: rnd(1.5, 0.7), soft: 0.5, to: N.beam || (N.beam = filter(C, "bandpass", 420, 3, N.air)) }); // prettier-ignore
    if (Math.random() < 0.5) puff(rnd(700, 380), 6, 0.16, 0.05 * v, "bandpass", undefined, rnd(1.2, 0.5));
  };
  const thunder = v => {
    if (v > 0.75) puff(1900, 0.6, 0.22, 0.26 * v, "bandpass");
    for (let k = 0; k < 5; k++)
      puff(rnd(170, 80), 0.7, 0.9 + rnd(0.8), (0.34 - k * 0.05) * v, "lowpass", null, 0.05 + k * 0.34 + rnd(0.2));
  };
  // four breaths, each on another note, from a very long way down
  const fathom = v => {
    [329.6, 293.7, 261.6, 261.6].forEach((f, i) => {
      const at = i * 2.1;
      for (const [m, w, d] of [[0.125, 1, 0], [0.25, 0.34, 0.7], [0.1875, 0.2, -0.4]]) note(f * m + d, 2.7, 0.2 * w * v, { at, soft: 0.9, bend: 0.93 }); // prettier-ignore
      puff(120, 0.8, 2.4, 0.09 * v, "lowpass", null, at + 0.2);
    });
  };
  // and what comes after them, when it opens
  const maw = v => {
    for (const [f, w, at] of [[43, 1, 0], [45.4, 0.8, 0.1], [64.7, 0.5, 0.3], [87, 0.25, 0.5]]) note(f, 4.2, 0.17 * w * v, { type: "sawtooth", at, soft: 1.2, bend: 0.62 }); // prettier-ignore
    puff(210, 0.9, 4.4, 0.2 * v, "lowpass", null, 0.1);
    for (let k = 0; k < 16; k++)
      puff(520 + (k % 5) * 130, 5, 0.05, 0.1 * v, "bandpass", null, 0.5 + k * 0.17 + (k % 3) * 0.03);
  };
  // very much water, going somewhere at once
  const surge = v => {
    puff(170, 0.6, 3.2, 0.3 * v, "lowpass");
    puff(900, 0.5, 2.2, 0.16 * v, "bandpass", null, 0.12);
    puff(3200, 0.5, 2.8, 0.07 * v, "highpass", null, 0.3);
    note(46, 1.6, 0.2 * v, { bend: 0.6, soft: 0.08 });
    for (let k = 0; k < 9; k++)
      puff(1300 + k * 170, 0.8, 0.18, 0.05 * v, "bandpass", null, 0.7 + k * 0.19 + Math.random() * 0.1);
  };
  // off the ground: breath and cloth
  const hop = () => {
    puff(900, 0.6, 0.12, 0.05, "bandpass");
    note(150, 0.09, 0.045, { bend: 1.7 });
  };
  const fire = () => {
    for (const [hz, q, v] of [
      [240, 0.5, 0.42],
      [620, 0.4, 0.3],
      [1500, 0.5, 0.12],
    ]) {
      const f = puff(hz, q, 1.5, v);
      if (f) f.frequency.exponentialRampToValueAtTime(hz * 0.45, C.currentTime + 1.4);
    }
    note(74, 0.9, 0.3, {
      type: "sawtooth",
      bend: 0.6,
      soft: 0.05,
      to: N.wood || (N.wood = filter(C, "bandpass", 420, 3, N.near)),
    });
  };
  // one more picked up: each a step higher than the last
  const find = n => N && pluck(523 * 2 ** ([0, 2, 4, 7, 9, 12][n % 6] / 12), 0.2);
  const shutter = () => {
    puff(3200, 1.2, 0.035, 0.22);
    puff(2100, 1.2, 0.05, 0.18, "bandpass", null, 0.09);
  };
  // somebody says something: a run of small sounds, as high as they are small
  const talk = (b, text) => {
    if (!C || !b) return;
    const v = b === A.st.me ? 0.8 : far(b.x, b.z, 95),
      n = Math.min(13, Math.ceil(text.length / 4.2)),
      base = clamp(620 - b.size * 17, 130, 520) * (1 + ((b.name.charCodeAt(0) * 7) % 9) / 40);
    // (what is between stars is done, not said)
    if (/^\*/.test(text)) return;
    let h = 7;
    for (let i = 0; i < n; i++) {
      h = (h * 31 + text.charCodeAt((i * 4) % text.length)) % 997;
      const f = base * [1, 1.12, 1.26, 0.94, 1.5][h % 5] * (i === n - 1 && /\?$/.test(text) ? 1.35 : 1);
      note(f, 0.075, 0.075 * v, {
        type: b.size > 22 ? "triangle" : "square",
        at: i * 0.082,
        bend: 1.08,
        to: N.voice || (N.voice = filter(C, "lowpass", 1500, 0.6, N.say)),
      });
    }
  };
  // a foot: what it stands on, how hard it comes down (a stroll .5, a run 1.3, a jump 2), how loud that is from here, how big whoever it is. At a walk the heel is heard before the toes
  let foot = 0;
  const step = (kind, hard = 0.7, vol = 1, big = 1) => {
    const v = vol * (0.45 + 0.6 * hard),
      // (never twice the same, and one foot a little lower than the other)
      q = (rnd(1.09, 0.93) * ((foot ^= 1) ? 1 : 0.95)) / Math.sqrt(big),
      two = hard < 0.95 ? 0.055 : 0;
    if (kind === "water") {
      puff(rnd(1500, 900) * q, 0.6, 0.13 + 0.09 * hard, 0.12 * v);
      puff(3600 * q, 0.7, 0.2, 0.035 * v, "highpass", null, 0.05);
      note(rnd(420, 300) * q, 0.09, 0.05 * v, { bend: 0.6 });
      if (hard > 0.9) note(rnd(620, 480) * q, 0.07, 0.03 * v, { bend: 0.5, at: 0.09 });
    } else if (kind === "wood") {
      note(rnd(150, 118) * q, 0.08, 0.14 * v, { bend: 0.7 });
      note(262 * q, 0.04, 0.035 * v, { bend: 0.8, type: "triangle" });
      puff(900 * q, 1.1, 0.045, 0.05 * v);
      if (two)
        (puff(1500 * q, 1.3, 0.03, 0.03 * v, "bandpass", null, two),
          note(176 * q, 0.05, 0.05 * v, { bend: 0.7, at: two }));
      // (now and then a board has something to say)
      if (Math.random() < 0.05) note(rnd(330, 250), 0.16, 0.018 * v, { type: "sawtooth", bend: 1.25, soft: 0.05 });
    } else if (kind === "rock" || kind === "stone") {
      puff(1900 * q, 1.4, 0.05, 0.065 * v);
      note(95 * q, 0.05, 0.06 * v, { bend: 0.7 });
      if (two) puff(2700 * q, 1.6, 0.035, 0.035 * v, "bandpass", null, two);
    } else if (kind === "snow") {
      // (it creaks as it is pressed together)
      for (let i = 0; i < 4; i++) puff((2300 + i * 260) * q, 3, 0.035, 0.05 * v, "bandpass", null, i * 0.026);
      puff(520 * q, 0.8, 0.1, 0.06 * v);
    } else if (kind === "grass") {
      puff(2600 * q, 0.6, 0.08, 0.042 * v);
      puff(4600 * q, 0.9, 0.06, 0.018 * v, "bandpass", null, 0.03);
      note(84 * q, 0.05, 0.045 * v, { bend: 0.7 });
    } else if (kind === "shore") {
      puff(640 * q, 0.9, 0.09, 0.085 * v);
      note(rnd(260, 210) * q, 0.07, 0.03 * v, { bend: 0.55, at: 0.02 });
    } else {
      puff(1100 * q, 0.5, 0.11, 0.06 * v);
      if (two) puff(1700 * q, 0.6, 0.07, 0.03 * v, "bandpass", null, two);
    }
    if (hard > 1.6) note(62, 0.13, 0.16 * v, { bend: 0.6 });
  };
  // ---- all the while
  const ease = (p, v, dt, k = 2.5) => (p.value += (v - p.value) * (1 - Math.exp(-dt * k)));
  let phase = "",
    gullT = 3,
    cricket = 0,
    crack = 0,
    flap = 0,
    creak = 5,
    bar = 0,
    beat = 0;
  const CHORDS = [
    [0, 4, 7, 11],
    [-3, 0, 4, 7],
    [5, 9, 12, 16],
    [-5, 2, 7, 11],
    [0, 4, 9, 12],
    [-7, 0, 5, 9],
  ];
  const music = dt => {
    if (tune <= 0) return;
    if ((beat -= dt) > 0) return;
    const tod = H.g.tod,
      slow = tod === "night" ? 1.5 : tod === "dusk" ? 1.25 : 1;
    beat += 0.52 * slow;
    const n = bar++,
      key = { day: 262, eve: 247, dusk: 220, night: 196 }[tod] || 262,
      // eight bars of it, then sixteen of only the sea
      on = n % 384 < 128,
      ch = CHORDS[Math.floor(n / 8) % CHORDS.length];
    if (!on) return;
    const hz = s => key * 2 ** (s / 12);
    if (n % 8 === 0) {
      pluck(hz(ch[0] - 12), 0.17);
      pluck(hz(ch[2] - 12), 0.1, 0.03);
    }
    if (Math.random() < (n % 2 ? 0.3 : 0.62))
      pluck(hz(ch[(Math.random() * 4) | 0] + (Math.random() < 0.35 ? 12 : 0)), rnd(0.13, 0.07), rnd(0.02));
  };
  // in Rince City: rain on a tin roof, and a tune at a hundred and forty that has more in it the more there is going on. It goes by the same count as the fights
  let was16 = -1;
  const city = dt => {
    for (const k of ["swell", "wash", "wash2", "fire"]) ease(N[k].g, 0, dt);
    ease(N.rain.g, 0.035, dt);
    ease(N.rain2.g, 0.02, dt);
    ease(N.rumble.g, 0.06, dt);
    ease(N.wind.g, 0.01, dt);
    if (tune <= 0) return;
    const step = Math.floor(MMO.beat * 4);
    if (step === was16) return;
    was16 = step;
    const hot = MMO.heat,
      n = step % 16,
      part = Math.floor(step / 64) % 4,
      v = 0.5 * tune * (hot ? 1 : 0.62),
      root = [55, 55, 65.4, 49][Math.floor(step / 32) % 4],
      kick = hot === 2 ? n % 4 === 0 : n === 0 || n === 10 || (hot && n === 6);
    if (kick) {
      note(150, 0.16, 0.24 * v, { bend: 0.28 });
      note(52, 0.22, 0.26 * v);
    }
    if (n === 4 || n === 12) {
      puff(1900, 0.7, 0.14, 0.24 * v);
      note(190, 0.09, 0.09 * v, { bend: 0.6, type: "triangle" });
    }
    if (n % 2 === 0 || (hot && n % 4 === 3))
      puff(8200, 1.2, n % 4 === 2 ? 0.07 : 0.03, (n % 4 === 2 ? 0.1 : 0.06) * v, "highpass");
    // the bass: he talks with it when one of the big ones is awake
    const B = hot === 2 ? "x.xx.x.xx.xx.x.x" : hot ? "x..x..x.x..x..x." : "x.....x...x.....";
    if (B[n] === "x")
      note(root * (n % 8 === 6 ? 1.5 : 1), hot === 2 ? 0.15 : 0.24, (hot === 2 ? 0.085 : 0.075) * v, {
        type: "sawtooth",
        bend: hot === 2 && n % 4 === 2 ? 0.5 : 1.01,
        to: N.dub || (N.dub = filter(C, "lowpass", 420, 7, N.air)),
      });
    if (N.dub)
      N.dub.frequency.setTargetAtTime(
        hot === 2 ? 300 + 900 * (0.5 + 0.5 * Math.sin(step * (part % 2 ? 1.57 : 0.785))) : 380,
        C.currentTime,
        0.03,
      );
    // and over it a few notes that go up and never quite arrive
    const A1 = [0, 3, 7, 10, 12, 10, 7, 3];
    if (part !== 3 && n % 2 === (part === 2 ? 1 : 0))
      note(root * 4 * 2 ** (A1[(step >> 1) % 8] / 12), 0.12, 0.02 * v, { type: "square", soft: 0.004 });
    if (n === 0 && Math.floor(step / 16) % 2 === 0)
      for (const k of [0, 3, 7])
        note(root * 4 * 2 ** (k / 12), 2.6, 0.012 * v, {
          type: "sawtooth",
          soft: 0.5,
          to: N.pad2 || (N.pad2 = filter(C, "lowpass", 1100, 1, N.air)),
        });
  };
  const hit = (k = 1) => {
      puff(rnd(1500, 900), 1, 0.07, 0.12 * k);
      note(rnd(240, 170), 0.08, 0.07 * k, { bend: 0.5, type: "square" });
    },
    dropped = () => {
      note(320, 0.7, 0.2, { bend: 0.1 });
      note(60, 0.9, 0.26, { bend: 0.6 });
      puff(700, 0.6, 0.5, 0.2, "lowpass");
    };
  // up in the Overhead: nothing at all, very high up, a choir that never takes a breath, something that counts. When the Eye is awake there is a heart as well, and the nearer it looks the quicker
  let hold = 0,
    beep = 3,
    heart = 0;
  const above = dt => {
    for (const k of ["swell", "wash", "wash2", "fire", "rain", "rain2"]) ease(N[k].g, 0, dt);
    const k = ABOVE.close,
      run = !!ABOVE.run;
    ease(N.rumble.g, run ? 0.1 + 0.3 * k : 0.05, dt, 5);
    ease(N.wind.g, 0.012 + 0.09 * k * k, dt, 6);
    ease(N.wind.f, 900 + 1500 * k, dt, 6);
    if ((hold -= dt) < 0) {
      hold = 5.4;
      // (in the hymn one of them is a little flat)
      const L = [
        [261.6, 392, 523.3, 659.3],
        [220, 329.6, 523.3, 587.3],
        [174.6, 349.2, 440, 659.3],
        [196, 293.7, 493.9, 587.3],
      ][Math.floor(T / 5.4) % 4];
      L.forEach((hz, i) => {
        note(hz * (run && i === 2 ? 0.972 : 1), 7.4, 0.022, { soft: 2.4, type: "triangle", at: i * 0.12 });
        note(hz * 2.004, 7, 0.006, { soft: 3 });
      });
    }
    if ((beep -= dt) < 0) {
      beep = 7;
      for (let i = 0; i < 3; i++) note(1568, 0.07, 0.012, { at: i * 0.21 });
    }
    if (run && (heart -= dt) < 0) {
      heart = 1.15 - 0.72 * k;
      note(52, 0.2, 0.16 + 0.12 * k, { bend: 0.7 });
      note(48, 0.22, 0.1 + 0.1 * k, { bend: 0.7, at: 0.17 });
    }
  };
  const toll = () => {
      for (const [q, v] of [
        [1, 0.13],
        [2.02, 0.06],
        [2.97, 0.05],
        [4.1, 0.025],
        [5.4, 0.015],
      ])
        note(98 * q, 5.5, v, {});
    },
    chimes = () => [784, 659.3, 523.3].forEach((hz, i) => note(hz, 1.4, 0.035, { at: i * 0.34 })),
    // each of the seven is one note higher, and those before it sound with it
    voice = n => {
      const L = [261.6, 293.7, 329.6, 392, 440, 523.3, 659.3];
      for (let i = 0; i < n; i++) {
        note(L[i], 1.8, i === n - 1 ? 0.09 : 0.03, { soft: 0.05, type: "triangle", at: i === n - 1 ? 0 : 0.08 * i });
        note(L[i] * 2, 1.2, i === n - 1 ? 0.03 : 0.01, { soft: 0.08 });
      }
    },
    hiss = () => {
      for (let i = 0; i < 9; i++)
        puff(rnd(5200, 1800), 0.8, rnd(0.3, 0.06), rnd(0.07, 0.02), "bandpass", undefined, i * 0.13);
    };
  // down in the Underneath: no sea and no gulls. The fire, somebody very large breathing, a drip, and now and then a word one didn't quite catch
  let drone = 0,
    word = 6;
  const below = (dt, g) => {
    for (const k of ["swell", "wash", "wash2", "fire", "rain", "rain2"]) ease(N[k].g, k === "fire" ? 0.05 : 0, dt);
    ease(N.rumble.g, 0.2 + 0.24 * Math.max(0, Math.sin(T * 0.5)) ** 2, dt);
    ease(N.wind.g, 0.03 + 0.02 * Math.sin(T * 0.5), dt);
    ease(N.wind.f, 230 + 60 * Math.sin(T * 0.23), dt);
    if ((drone -= dt) < 0) {
      drone = rnd(7, 4);
      const hz = [55, 58.3, 65.4, 77.8][Math.floor(Math.random() * 4)];
      note(hz, 6, 0.09, { soft: 1.6 });
      note(hz * 1.498, 6, 0.045, { soft: 2, bend: 1.01 });
      if (Math.random() < 0.4) note(hz * 4.24, 3.4, 0.018, { soft: 1, at: 1.4, type: "triangle" });
    }
    if ((word -= dt) < 0) {
      word = rnd(17, 6);
      for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++)
        puff(rnd(2600, 900), 5, rnd(0.2, 0.07), rnd(0.05, 0.015), "bandpass", undefined, i * 0.16);
    }
  };
  // a small island by day, all of it near the water
  const strand = dt => {
    const wave = (w, p) => Math.max(0, Math.sin(T * w + p)) ** 2,
      k = clamp((Math.hypot(A.st.me.x, A.st.me.z) - 90) / 130);
    for (const n of ["fire", "rain", "rain2", "rumble"]) ease(N[n].g, 0, dt);
    ease(N.swell.g, 0.1 + 0.12 * k, dt);
    ease(N.wash.g, 0.17 * k * (0.12 + wave(0.83, 0)), dt, 4);
    ease(N.wash2.g, 0.12 * k * (0.1 + wave(0.61, 2)), dt, 4);
    ease(N.wind.g, 0.015, dt);
    ease(N.wind.f, 420 + 90 * Math.sin(T * 0.9), dt);
  };
  const tick = dt => {
    T += dt;
    if (!C || !N || (C.state === "suspended" && !C.startRendering)) return;
    const st = A.st,
      m = st.me,
      I = H.isles,
      g = H.g,
      o = g.aboard ? H.ship() : null;
    // (what is composed, at sea and on coming home; the few plucked notes are for whenever there is none of it)
    const played = SCORE.tick(dt);
    if (AWAY.on)
      return AWAY.id === "above"
        ? above(dt)
        : AWAY.id === "city"
          ? city(dt)
          : AWAY.id === "greenhorn"
            ? strand(dt)
            : below(dt, g);
    // how near the water: 1 at its edge, less inland, and out at sea more of the swell than of the wash
    let shore = 1e9;
    for (const i of I.L) shore = Math.min(shore, Math.abs(I.out(i, m.x, m.z) - 1) * i.r);
    const high = clamp((m.y - 12) / 45),
      beach = clamp(1 - shore / 62),
      wave = (w, p) => Math.max(0, Math.sin(T * w + p)) ** 2;
    // (in a house the sea and the wind are outside, and there is a stove)
    const room = INDOORS.inside,
      out = room ? 0.28 : 1;
    ease(N.swell.g, (0.2 + 0.1 * Math.sin(T * 0.7)) * (1 - high * 0.6) * out, dt);
    ease(N.wash.g, 0.17 * beach * (0.12 + wave(0.83, 0)) * (1 - high) * out, dt, 4);
    ease(N.wash2.g, 0.12 * beach * (0.1 + wave(0.61, 2)) * (1 - high) * out, dt, 4);
    const speed = WYRM.up ? 0.5 + 0.5 * high : o ? clamp(o.v / 60) * 0.55 : 0;
    const howl =
      Math.max(CLOUDS.gloom, LURK.dread * 0.8) * Math.max(0.3, 0.7 + 0.3 * Math.sin(T * 0.9) + 0.2 * Math.sin(T * 2.3)); // (the storm's wind, in gusts)
    ease(N.wind.g, 0.015 + 0.11 * speed + 0.05 * high + 0.13 * howl * out, dt);
    ease(N.wind.f, 420 + 420 * speed + 90 * Math.sin(T * 0.9) + 420 * howl, dt);
    // the fire, and the mountain
    const f = room ? 0.5 : far(0, 0, 60) * (o ? 0 : 1);
    ease(N.fire.g, 0.13 * f, dt);
    if (f > 0.02 && (crack -= dt) < 0) {
      crack = rnd(0.32, 0.03);
      puff(rnd(3800, 1400), 2.5, rnd(0.03, 0.01), 0.14 * f * Math.random());
    }
    const e = I.L.find(i => i.id === "ember");
    ease(N.rumble.g, 0.5 * far(e.x, e.z, 150), dt);
    ease(N.rain.g, 0.075 * WEATHER.wet * (WINTER.on() ? 0 : 1) * out, dt);
    ease(N.rain2.g, 0.05 * WEATHER.wet * (WINTER.on() ? 0 : room ? 1.4 : 1), dt);
    // the line: a bite, and what comes up
    const p = g.line ? g.line.phase : "";
    if (p !== phase) {
      if (p === "bite") bite();
      if (p === "show") prize();
      phase = p;
    }
    // by day a gull now and then, by night the crickets
    if (room || (WINTER.on() && g.tod !== "day" && g.tod !== "eve")) {
      // (nothing: snow is quiet, and so is a room)
    } else if (g.tod === "night" || g.tod === "dusk") {
      const v = clamp(1 - shore / 40) < 1 && I.at(m.x, m.z, 0.95) && !o ? 0.03 : 0;
      if (v && (cricket -= dt) < 0) {
        cricket = rnd(1.6, 0.55);
        for (let k = 0; k < 3; k++) note(rnd(4300, 4100), 0.045, v, { at: k * 0.062, type: "triangle" });
      }
    } else if (WEATHER.wet < 0.3 && (gullT -= dt) < 0) {
      // (the nearer they are and the more of them, the louder and the more often)
      let some = 0;
      for (const b of WILD.birds()) some += Math.max(0, 1 - Math.hypot(b[0] - m.x, b[2] - m.z) / 210);
      gullT = rnd(24, 7) / (1 + some * 0.7);
      const v = rnd(0.055, 0.02) * Math.min(1.25, 0.2 + some * 0.4),
        h = rnd(1250, 980);
      for (let k = 0, n = 2 + ((Math.random() * 3) | 0); k < n; k++)
        note(h * (1 - k * 0.04), 0.26, v * (1 - k * 0.14), {
          at: k * 0.3,
          bend: 0.72,
          type: "sawtooth",
          soft: 0.05,
          to: N.cry || (N.cry = filter(C, "bandpass", 1500, 1.6, N.air)),
        });
    }
    // timbers, and wings
    if (o && H.ships[o.kind].room && (creak -= dt) < 0) {
      creak = rnd(9, 3.5);
      const h = rnd(170, 105);
      note(h, 0.5, 0.05, {
        type: "sawtooth",
        bend: rnd(1.35, 0.8),
        soft: 0.12,
        to: N.beam || (N.beam = filter(C, "bandpass", 420, 3, N.air)),
      });
    }
    if (WYRM.up && (flap -= dt) < 0) {
      flap = rnd(1.1, 0.8);
      const w = puff(260, 0.8, 0.42, 0.2, "bandpass");
      if (w) w.frequency.exponentialRampToValueAtTime(130, C.currentTime + 0.4);
    }
    if (!played && !JAM.loud) music(dt);
  };
  const wake = () => {
    if (C) {
      if (C.state === "suspended" && !document.hidden && level > 0) C.resume();
      return;
    }
    if (level <= 0) return;
    const K = window.AudioContext || window.webkitAudioContext;
    if (!K) return;
    try {
      C = new K();
      N = build(C);
    } catch (e) {
      C = N = null;
    }
  };
  const start = h => {
    H = h;
    A = h.api;
    SCORE.start(h);
    if (start.done) return;
    start.done = true;
    for (const k of ["pointerdown", "keydown", "touchend"]) addEventListener(k, wake, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (C) document.hidden ? C.suspend() : level > 0 && C.resume();
    });
    for (const [k, v] of [["blur", true], ["focus", false]]) addEventListener(k, e => { if (e.target !== window) return; behind = v; if (N) N.all.gain.setTargetAtTime(loud(), C.currentTime, 0.2); }); // prettier-ignore
  };
  const set = (l, t, m) => {
    const v = (q, d = 1) => (typeof q === "number" && isFinite(q) ? clamp(q) : d);
    level = v(l);
    tune = v(t);
    if (m) mix = { air: v(m.air), fx: v(m.fx), say: v(m.say), ui: v(m.ui), even: v(m.even, 0), back: v(m.back) };
    SCORE.set(level > 0 ? tune : 0);
    if (!C) return;
    const to = (g, q) => g.gain.setTargetAtTime(q, C.currentTime, 0.05);
    to(N.all, loud());
    to(N.music, 0.5 * tune);
    to(N.near, mix.fx);
    to(N.air, mix.air * (1 - 0.55 * band1));
    to(N.say, mix.say);
    to(N.ui, mix.ui);
    evened(N);
    if (level > 0) C.resume();
  };
  // nothing of the game is heard as long as this holds
  const hush = v => {
    calm = v;
    if (N) N.all.gain.setTargetAtTime(loud(), C.currentTime, v ? 0.05 : 0.3);
  };
  const band = v => {
    if (Math.abs(v - band1) < 0.01 && (v || !band1)) return;
    band1 = v;
    if (N) N.air.gain.setTargetAtTime(mix.air * (1 - 0.55 * v), C.currentTime, 0.3);
  };
  const safe =
    (f, bus = "near") =>
    (...a) => {
      if (!(C && N && level > 0)) return;
      const was = on;
      on = bus;
      try {
        f(...a);
      } finally {
        on = was;
      }
    };
  // (also with the sound off: it may be on again before he comes up)
  const under = v => {
    deep = v;
    if (N) N.wet.frequency.setTargetAtTime(v ? 620 : 20000, C.currentTime, 0.12);
  };
  return {
    start,
    // (what the sea, the wind and the beasts do of themselves)
    tick: dt => {
      on = "air";
      try {
        tick(dt);
      } finally {
        on = "near";
      }
    },
    set,
    talk: safe(talk, "say"),
    pop: safe(pop, "ui"),
    toll: safe(toll, "air"),
    chimes: safe(chimes, "air"),
    voice: safe(voice, "say"),
    hit: safe(hit),
    drop: safe(dropped),
    static: safe(hiss),
    ui: safe(ui, "ui"),
    plop: safe(plop),
    shutter: safe(shutter),
    prize: safe(prize),
    find: safe(find),
    fire: safe(fire),
    whistle: safe(whistle),
    chime: safe(chime),
    thud: safe(thud),
    slap: safe(slap, "air"),
    canvas: safe(canvas, "air"),
    knock: safe(knock, "air"),
    groan: safe(groan, "air"),
    card: safe(card),
    shuffle: safe(shuffle),
    tap: safe(tap),
    clap: safe(clap),
    tone: safe(tone),
    thump: safe(thump),
    whoosh: safe(whoosh),
    rattle: safe(rattle),
    sad: safe(sad),
    clink: safe(clink),
    buzz: safe(buzz),
    door: safe(door),
    boom: safe(boom),
    thunder: safe(thunder, "air"),
    fathom: safe(fathom),
    maw: safe(maw),
    surge: safe(surge),
    hop: safe(hop),
    under,
    hush,
    band,
    step: safe(step),
    // for a script: play into any context, and see what comes out
    into: c => {
      C = c;
      N = build(c);
      return N;
    },
  };
})();
