// What the isles sound like. Every sound is worked out here as it is needed: noise through filters, and a few plucked notes. There are no recordings. Nothing sounds before the first touch or key (browsers see to that), nor while the page is out of sight. isles.js calls start, tick and the ones that name what happened. Author: wingnut.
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
    tune = 1;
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
  const build = c => {
    const n = { rough: noise(c, 4, 1), soft: noise(c, 6.4, 0.08) };
    const press = c.createDynamicsCompressor();
    press.threshold.value = -14;
    press.ratio.value = 5;
    press.connect(c.destination);
    n.all = gain(c, 0.95 * level, press);
    n.near = gain(c, 1, n.all);
    // a little room for the notes to ring in
    n.music = gain(c, 0.5 * tune, n.all);
    const d = c.createDelay(1),
      back = gain(c, 0.34, d);
    d.delayTime.value = 0.41;
    const dull = filter(c, "lowpass", 1500, 0.3, back);
    d.connect(dull);
    d.connect(n.music);
    n.echo = d;
    const run = (buf, type, hz, q) => {
      const s = c.createBufferSource(),
        g = gain(c, 0, n.near),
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
  const puff = (hz, q, secs, vol, type = "bandpass", to, at = 0) => {
    if (!C || vol < 0.002) return;
    const t = C.currentTime + at,
      s = C.createBufferSource(),
      g = gain(C, 0, to || N.near),
      f = filter(C, type, hz, q, g);
    s.buffer = N.rough;
    s.connect(f);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, secs * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t + secs);
    s.start(t, rnd(3), secs + 0.05);
    return f;
  };
  const note = (hz, secs, vol, { type = "sine", to, at = 0, bend = 0, soft = 0.006 } = {}) => {
    if (!C || vol < 0.002) return;
    const t = C.currentTime + at,
      o = C.createOscillator(),
      g = gain(C, 0, to || N.near);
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
        to: N.voice || (N.voice = filter(C, "lowpass", 1500, 0.6, N.near)),
      });
    }
  };
  const step = (kind, run) => {
    const v = run ? 1.25 : 0.85;
    if (kind === "water") {
      puff(rnd(1500, 900), 0.6, 0.16, 0.11 * v);
      note(rnd(420, 300), 0.09, 0.05 * v, { bend: 0.6 });
    } else if (kind === "wood") {
      note(rnd(150, 118), 0.07, 0.13 * v, { bend: 0.7 });
      puff(900, 1.1, 0.045, 0.05 * v);
    } else if (kind === "rock") puff(1900, 1.4, 0.05, 0.06 * v);
    else if (kind === "grass") puff(2600, 0.6, 0.075, 0.04 * v);
    else puff(1100, 0.5, 0.1, 0.055 * v);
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
  const tick = dt => {
    T += dt;
    if (!C || !N || (C.state === "suspended" && !C.startRendering)) return;
    const st = A.st,
      m = st.me,
      I = H.isles,
      g = H.g,
      o = g.aboard ? H.ship() : null;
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
    ease(N.wind.g, 0.015 + 0.11 * speed + 0.05 * high, dt);
    ease(N.wind.f, 420 + 420 * speed + 90 * Math.sin(T * 0.9), dt);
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
      gullT = rnd(24, 7);
      const v = rnd(0.055, 0.02),
        h = rnd(1250, 980);
      for (let k = 0, n = 2 + ((Math.random() * 3) | 0); k < n; k++)
        note(h * (1 - k * 0.04), 0.26, v * (1 - k * 0.14), {
          at: k * 0.3,
          bend: 0.72,
          type: "sawtooth",
          soft: 0.05,
          to: N.cry || (N.cry = filter(C, "bandpass", 1500, 1.6, N.near)),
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
        to: N.wood || (N.wood = filter(C, "bandpass", 420, 3, N.near)),
      });
    }
    if (WYRM.up && (flap -= dt) < 0) {
      flap = rnd(1.1, 0.8);
      const w = puff(260, 0.8, 0.42, 0.2, "bandpass");
      if (w) w.frequency.exponentialRampToValueAtTime(130, C.currentTime + 0.4);
    }
    music(dt);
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
    if (start.done) return;
    start.done = true;
    for (const k of ["pointerdown", "keydown", "touchend"]) addEventListener(k, wake, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (C) document.hidden ? C.suspend() : level > 0 && C.resume();
    });
  };
  const set = (l, t) => {
    level = l;
    tune = t;
    if (!C) return;
    N.all.gain.setTargetAtTime(0.95 * level, C.currentTime, 0.1);
    N.music.gain.setTargetAtTime(0.5 * tune, C.currentTime, 0.1);
    if (level > 0) C.resume();
  };
  const safe =
    f =>
    (...a) => {
      if (C && N && level > 0) f(...a);
    };
  return {
    start,
    tick,
    set,
    talk: safe(talk),
    pop: safe(pop),
    plop: safe(plop),
    shutter: safe(shutter),
    prize: safe(prize),
    find: safe(find),
    fire: safe(fire),
    whistle: safe(whistle),
    chime: safe(chime),
    door: safe(door),
    boom: safe(boom),
    step: safe(step),
    // for a script: play into any context, and see what comes out
    into: c => {
      C = c;
      N = build(c);
      return N;
    },
  };
})();
