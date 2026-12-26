// The score: what is played while one sails, comes in sight of an island, lands, comes home, and is flown over the isles for the first time. Written here as notes and chords, and played by instruments that are worked out in code as well; there are no recordings. All of it is in C, as every small sound of the game is, so that nothing one touches is out of tune with it. sound.js calls build, tick and set; CHART knows the call of each island and which one is new, ARRIVAL how far the flight has got. To write more: PIECES (a line is a bar: chords | melody | second voice), and who plays what in `mix`. Author: Cog.
"use strict";
const SCORE = (() => {
  // ---- the notes. A bar has six eighths. "G5 3" is a G for three of them, "r" a rest; two chords share a bar half and half
  const PIECES = {
    // the tune of the isles: up a fourth and a step, and then the bright F sharp that belongs to no harbour
    tune: [
      "C | G4 2 C5 1 D5 3 | E4 6",
      "Ds/C D/C | G5 3 F#5 2 D5 1 | A4 6",
      "Am7 | E5 3 C5 2 A4 1 | G4 6",
      "Em7 | B4 2 C5 1 G4 3 | D4 3 E4 3",
      "F | A4 2 C5 1 F5 3 | C4 6",
      "C/E | E5 2 D5 1 C5 3 | G4 6",
      "Dm7 | D5 3 A5 2 G5 1 | F4 3 C5 3",
      "Gs G | G5 5 r 1 | C5 3 B4 3",
      "C | G4 2 C5 1 D5 3 | E4 3 G4 3",
      "Ds/C D/C | G5 3 F#5 2 A5 1 | A4 6",
      "Em | B5 3 G5 2 E5 1 | G4 3 B4 3",
      "Am7 | A5 2 G5 1 E5 3 | C5 6",
      "F | F5 2 G5 1 A5 2 C6 1 | A4 3 C5 3",
      "G | B5 2 G5 1 D5 2 F5 1 | B4 6",
      "F C | E5 2 D5 1 C5 3 | A4 3 G4 3",
      "C9 | C5 4 r 2 | E4 6",
    ],
    // out where it is deep: broad notes, and for four bars a colder sky
    deep: [
      "F | C5 3 A4 2 C5 1 | F4 6",
      "G | D5 5 E5 1 | G4 6",
      "Em | G5 3 E5 2 B4 1 | B4 6",
      "Am | C5 6 | A4 3 E4 3",
      "F | C5 3 A4 2 C5 1 | F4 6",
      "G | D5 3 F5 2 E5 1 | B4 6",
      "C | E5 2 F5 1 G5 3 | C5 6",
      "C9 | G5 4 A5 1 B5 1 | E4 6",
      "Ab | C6 3 Ab5 2 Eb5 1 | Eb5 6",
      "Bb | F5 2 G5 1 F5 2 D5 1 | D5 6",
      "Eb | Eb5 2 F5 1 G5 3 | Bb4 6",
      "C | E5 6 | G4 6",
      "Dm7 | F5 2 E5 1 D5 2 A4 1 | A4 6",
      "F | C5 2 D5 1 F5 3 | A4 6",
      "Gs | G5 5 r 1 | C5 6",
      "G | D5 2 E5 1 D5 2 B4 1 | B4 6",
    ],
    // the first four bars of the tune at half its pace, with hardly anybody: a rest at sea, and the eye of a storm
    eye: [
      "C | G4 4 C5 2 | E4 6",
      "C | D5 6 | G4 6",
      "Ds/C | G5 6 | A4 6",
      "D/C | F#5 4 D5 2 | A4 6",
      "Am7 | E5 6 | C5 6",
      "F | C5 4 A4 2 | F4 6",
      "G | B4 4 C5 2 | D4 6",
      "G7 | G4 6 | F4 6",
    ],
    // rain. The second voice goes in three against the two of the drums, and comes in by itself
    line: ["Am | r 6 | A4 2 E5 2 C5 2", "Am | r 6 | A4 2 E5 2 D5 2"],
    // the tune of the isles gone dark: the same steps, and a D sharp for the F sharp
    storm: [
      "Am | E4 2 A4 1 B4 3 | A4 2 C5 2 E5 2",
      "Bs/A B/A | E5 3 D#5 2 B4 1 | B4 2 F#5 2 B4 2",
      "F | C5 3 A4 2 F4 1 | A4 2 F5 2 C5 2",
      "E | G#4 3 B4 3 | B4 2 E5 2 G#4 2",
      "Am | E4 2 A4 1 B4 3 | A4 2 C5 2 E5 2",
      "C | E5 3 G5 2 E5 1 | G4 2 E5 2 C5 2",
      "Dm | F5 2 E5 1 D5 2 A4 1 | A4 2 F5 2 D5 2",
      "E | E5 5 r 1 | B4 2 E5 2 G#4 2",
    ],
    // higher and higher, and then nothing but the cymbal
    climb: [
      "Am7 | E5 2 G5 1 A5 3 | A4 2 E5 2 C5 2",
      "Bm7 | F#5 2 A5 1 B5 3 | B4 2 F#5 2 D5 2",
      "C | G5 2 B5 1 C6 3 | C5 2 G5 2 E5 2",
      "Dm7 | A5 2 C6 1 D6 3 | D5 2 A5 2 F5 2",
      "F | C6 2 A5 1 C6 3 | C5 2 A5 2 F5 2",
      "E | B5 6 | B4 2 G#5 2 E5 2",
      "Am | r 6 | r 6",
      "Am | r 6 | r 6",
    ],
    // land ahead: it climbs, and waits for the landing to finish it
    sight: [
      "F | A5 2 G5 1 F5 2 C5 1 | A4 6",
      "G/F | D5 2 G5 1 B5 3 | B4 6",
      "Em7 | B5 2 A5 1 G5 2 E5 1 | G4 3 D5 3",
      "Am | A5 5 r 1 | C5 6",
      "F | A5 2 B5 1 C6 3 | A4 3 C5 3",
      "G | D6 3 B5 2 G5 1 | D5 6",
      "C/E | C6 3 G5 2 E5 1 | G4 6",
      "F G | A5 3 B5 3 | C5 3 D5 3",
    ],
    land: ["F G | F5 2 A5 1 G5 2 B4 1 | A4 3 B4 3", "C | E5 2 D5 1 C5 3 | G4 6", "C9 | r 6 | E4 6"],
    // the same tune as somebody hums it who has taken the boots off: three slow beats
    home: [
      "C | G4 2 C5 2 D5 2 | E4 6",
      "Em | G5 4 E5 2 | B4 6",
      "F | F5 2 E5 2 C5 2 | A4 6",
      "C/E | E5 4 C5 2 | G4 6",
      "F | A4 2 C5 2 F5 2 | C5 6",
      "C/E | E5 4 G4 2 | C5 6",
      "Dm7 | F5 2 E5 2 D5 2 | A4 6",
      "G | D5 5 r 1 | B4 6",
      "C | G4 2 C5 2 D5 2 | E4 6",
      "Em | G5 4 B5 2 | G4 6",
      "F | A5 2 G5 2 F5 2 | C5 6",
      "Fm | Ab5 4 F5 2 | C5 6",
      "C/G | G5 2 E5 2 C5 2 | E4 6",
      "G7 | D5 4 B4 2 | F4 6",
      "C | C5 6 | E4 6",
      "C9 | r 6 | G4 6",
    ],
    // the sail fills
    dawn: ["C | r 6 | G4 6", "D/C | r 6 | A4 6"],
    end: ["C9 | C6 6 | G5 6", "C | r 6 | E5 6"],
  };
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 },
    KIND = {
      "": [0, 4, 7],
      m: [0, 3, 7],
      m7: [0, 3, 7, 10],
      7: [0, 4, 7, 10],
      s: [0, 5, 7],
      9: [0, 4, 7, 14],
    },
    EIGHTH = 0.235, // seconds, by day
    AHEAD = 0.3; // so long before it begins a bar is written out
  const pitch = s => {
    const m = /^([A-G])([#b]?)(\d)$/.exec(s);
    return 12 * (+m[3] + 1) + LETTER[m[1]] + (m[2] === "#" ? 1 : m[2] ? -1 : 0);
  };
  // [note, from which eighth, how many]
  const line = s => {
    const L = [],
      w = s.trim().split(/\s+/);
    let at = 0;
    for (let i = 0; i < w.length; i += 2) {
      if (w[i] !== "r") L.push([pitch(w[i]), at, +w[i + 1]]);
      at += +w[i + 1];
    }
    return L;
  };
  const chord = s => {
    const m = /^([A-G])(b?)(m7|m|7|s|9)?(?:\/([A-G]))?$/.exec(s),
      root = LETTER[m[1]] - (m[2] ? 1 : 0);
    return { low: m[4] ? LETTER[m[4]] : (root + 12) % 12, L: KIND[m[3] || ""].map(k => (root + k + 12) % 12), root };
  };
  const BARS = Object.fromEntries(
    Object.entries(PIECES).map(([k, L]) => [
      k,
      L.map(s => {
        const [c, a, b] = s.split("|");
        return { chords: c.trim().split(/\s+/).map(chord), a: line(a), b: line(b) };
      }),
    ]),
  );
  // ---- the instruments
  let H = null,
    C = null,
    out = null,
    hall = null,
    tune = 1,
    waves = {},
    strings = new Map();
  const hz = m => 440 * 2 ** ((m - 69) / 12),
    rnd = (a, b = 0) => b + Math.random() * (a - b),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const gain = (v, ...to) => {
    const g = C.createGain();
    g.gain.value = v;
    for (const q of to) g.connect(q);
    return g;
  };
  const filter = (type, f, q, to, db = 0) => {
    const e = C.createBiquadFilter();
    e.type = type;
    e.frequency.value = f;
    e.Q.value = q;
    e.gain.value = db;
    e.connect(to);
    return e;
  };
  const wave = (k, L) =>
    waves[k] ||
    (waves[k] = C.createPeriodicWave(new Float32Array([0, ...L.map(() => 0)]), new Float32Array([0, ...L])));
  // a string that is plucked: a breath of noise going round and round, a little duller each time
  const string = m => {
    const at = Math.round(m / 3) * 3;
    let q = strings.get(at);
    if (!q) {
      const sr = C.sampleRate,
        n = Math.max(2, Math.round(sr / hz(at) - 0.5)),
        long = Math.floor(sr * (at < 50 ? 2.4 : 1.9)),
        buf = C.createBuffer(1, long, sr),
        d = buf.getChannelData(0),
        keep = 0.5 * 10 ** (-3 / (hz(at) * (at < 50 ? 3 : 2.6)));
      let v = 0,
        mid = 0;
      for (let i = 0; i < n; i++) mid += d[i] = v += (Math.random() * 2 - 1 - v) * (at < 50 ? 0.25 : 0.5);
      let top = 0;
      for (let i = 0; i < n; i++) top = Math.max(top, Math.abs((d[i] -= mid / n)));
      for (let i = 0; i < n; i++) d[i] /= top || 1;
      for (let i = n; i < long; i++) d[i] = keep * (d[i - n] + (i > n ? d[i - n - 1] : d[n - 1]));
      for (let i = 0, f = Math.floor(sr * 0.2); i < f; i++) d[long - 1 - i] *= i / f;
      strings.set(at, (q = { buf, hz: sr / (n + 0.5) }));
    }
    return q;
  };
  const build = (c, to) => {
    C = c;
    waves = {};
    strings = new Map();
    out = gain(1.5, to);
    // the room it is played in
    const n = Math.floor(c.sampleRate * 1.7),
      b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k);
      let v = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        v += (Math.random() * 2 - 1 - v) * (0.5 - 0.38 * t);
        d[i] = v * (1 - t) ** 3.2 * Math.min(1, i / 400);
      }
    }
    hall = c.createConvolver();
    hall.buffer = b;
    hall.connect(out);
    X = null;
    going = [];
    free = 0;
  };
  // everybody who plays, for as long as one piece goes on: so that all of it can fade at once
  const band = () => {
    const dry = gain(1, out),
      wet = gain(0.3, hall),
      all = gain(1, dry, wet),
      seat = (pan, v) => {
        const g = gain(v, all);
        if (!C.createStereoPanner) return g;
        const p = C.createStereoPanner();
        p.pan.value = pan;
        p.connect(all);
        g.disconnect();
        g.connect(p);
        return g;
      },
      sway = C.createOscillator(),
      vib = gain(1);
    sway.frequency.value = 5.4;
    sway.connect(vib);
    sway.start();
    return {
      all,
      vib,
      ends: () => (sway.stop(), all.disconnect(), dry.disconnect(), wet.disconnect()),
      harp: seat(-0.35, 0.75),
      bass: seat(0, 0.62),
      pad: filter("lowpass", 1500, 0.3, seat(0.1, 0.19)),
      reed: filter("lowpass", 2300, 0.4, seat(0.4, 0.24)),
      whistle: seat(0.12, 0.3),
      fiddle: filter(
        "highpass",
        230,
        0.4,
        filter("peaking", 1100, 1, filter("lowpass", 3600, 0.3, seat(-0.18, 0.22)), 4),
      ),
      horn: seat(0.28, 0.34),
      box: seat(-0.1, 0.28),
      skin: seat(0.05, 1.1),
    };
  };
  const swell = (g, t, long, v, up, down) => {
    const end = t + long;
    up = Math.min(up, long * 0.5);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(v, t + up);
    g.setTargetAtTime(v * 0.8, t + up, 0.3);
    g.setTargetAtTime(0, end, down / 3);
    return end + down * 2;
  };
  const pluck = (B, m, t, v, to = B.harp) => {
    const q = string(m),
      s = C.createBufferSource();
    s.buffer = q.buf;
    s.playbackRate.value = hz(m) / q.hz;
    s.connect(gain(v, to));
    s.start(t);
  };
  // how: [its wave, or its overtones; how far apart two of them are, in cents; how it comes and goes; how much it sways]
  const VOICES = {
    whistle: { of: [1, 0.3, 0.1, 0.04], up: 0.035, down: 0.12, sway: 16, slide: 1 },
    fiddle: { of: "sawtooth", two: 5, up: 0.07, down: 0.14, sway: 13 },
    horn: { of: [1, 0.75, 0.5, 0.3, 0.16, 0.08, 0.04], up: 0.07, down: 0.2, sway: 4 },
    pad: { of: "sawtooth", two: 9, up: 0.3, down: 0.45, sway: 5 },
    reed: { of: [1, 0.15, 0.5, 0.1, 0.28, 0.06, 0.12], two: 7, up: 0.02, down: 0.08, sway: 0 },
  };
  const sing = (B, who, m, t, long, v, tie = 0) => {
    const q = VOICES[who],
      g = gain(0, B[who]),
      end = swell(g.gain, t, long, v, q.up, q.down),
      bend = q.sway ? gain(0) : null;
    if (bend) {
      bend.gain.setValueAtTime(0, t);
      bend.gain.linearRampToValueAtTime(q.sway, t + Math.min(0.5, long));
      B.vib.connect(bend);
    }
    for (const d of q.two ? [-q.two, q.two] : [0]) {
      const o = C.createOscillator();
      if (typeof q.of === "string") o.type = q.of;
      else o.setPeriodicWave(wave(who, q.of));
      o.frequency.value = hz(m);
      o.detune.value = d;
      // (a finger lifted: the note from above, gone before one has heard it)
      if (q.slide && tie) {
        o.detune.setValueAtTime(tie * 100, t);
        o.detune.setTargetAtTime(0, t + 0.035, 0.008);
      }
      if (bend) bend.connect(o.detune);
      o.connect(g);
      o.start(t);
      o.stop(end);
      if (bend)
        o.onended = () => {
          bend.disconnect();
          // (else the one that sways them all would hold on to it for as long as the piece goes on)
          try {
            B.vib.disconnect(bend);
          } catch (e) {} // (two strings share one)
        };
    }
  };
  const ring = (B, m, t, v) => {
    for (const [k, w, long] of [
      [1, 1, 1.6],
      [3.9, 0.25, 0.4],
    ]) {
      const o = C.createOscillator(),
        g = gain(0, B.box);
      o.frequency.value = hz(m) * k;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v * w, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, t + long);
      o.connect(g);
      o.start(t);
      o.stop(t + long);
    }
  };
  let hush = null;
  const brush = (B, t, long, v, f, swells) => {
    if (!hush || hush.of !== C) {
      const b = C.createBuffer(1, C.sampleRate * 2, C.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      hush = { of: C, b };
    }
    const s = C.createBufferSource(),
      g = gain(0, B.skin);
    s.buffer = hush.b;
    s.loop = true;
    s.connect(filter("highpass", f, 0.4, g));
    g.gain.setValueAtTime(swells ? 0.0005 : v, t);
    if (swells) g.gain.exponentialRampToValueAtTime(v, t + long * swells);
    g.gain.exponentialRampToValueAtTime(0.0005, t + long);
    s.start(t, rnd(1));
    s.stop(t + long);
  };
  const beat = (B, t, v, low) => {
    const o = C.createOscillator(),
      g = gain(0, B.skin);
    o.frequency.setValueAtTime(low ? 118 : 190, t);
    o.frequency.exponentialRampToValueAtTime(low ? 62 : 130, t + 0.09);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, t + (low ? 0.34 : 0.13));
    o.connect(g);
    o.start(t);
    o.stop(t + 0.36);
    brush(B, t, 0.03, v * 0.16, 1800);
  };
  // ---- one bar of it. q: the bar; t: when; e: how long an eighth is; m: who plays, and how loud
  const LILT = [1, 0.45, 0.6, 0.85, 0.45, 0.65];
  const bar = (B, q, t, e, m) => {
    const half = q.chords.length > 1 ? 3 : 6,
      soon = () => rnd(0.012),
      near = (pc, low) => low + ((pc - low + 1200) % 12);
    q.chords.forEach((c, k) => {
      const from = k * 3,
        at = i => t + (from + i) * e;
      if (m.bass) {
        const low = near(c.low, 36);
        pluck(B, low, at(0), 0.9 * m.bass, B.bass);
        if (half === 6)
          pluck(B, m.waltz ? near(c.L[2], 43) : near(c.L[2], 38), at(m.waltz ? 4 : 3), 0.5 * m.bass, B.bass);
      }
      if (m.harp) {
        const f = near(c.root + 1200, 48),
          s = c.L.map(p => near(p, f)),
          L = [f, s[2], f + 12, near(c.L[c.L.length > 3 ? 3 : 1], f + 12), f + 12, s[2]];
        for (let i = 0; i < half; i++) pluck(B, L[i], at(i) + soon(), 0.5 * LILT[i] * m.harp);
        if (m.roll) L.slice(0, 4).forEach((p, i) => pluck(B, p + 12, at(0) + i * 0.07, 0.4 * m.harp));
      }
      if (m.pad) for (const p of c.L) sing(B, "pad", near(p, 55), at(0), half * e, 0.3 * m.pad);
      if (m.reed)
        for (const i of m.waltz ? [2, 4] : half === 6 ? [2, 5] : [2])
          for (const p of c.L.slice(0, 3)) sing(B, "reed", near(p, 60), at(i), e * 0.7, 0.3 * m.reed);
    });
    if (m.drum) {
      beat(B, t, 0.55 * m.drum, true);
      beat(B, t + 3 * e, 0.36 * m.drum, true);
      for (const i of [2, 5]) beat(B, t + i * e, 0.16 * m.drum * rnd(1.2, 0.8));
      if (m.drum > 0.8) beat(B, t + 4 * e, 0.12 * m.drum);
      for (let i = 0; i < 6; i++) brush(B, t + i * e, 0.05, 0.045 * LILT[i] * m.drum, 6500);
    }
    if (m.wash) brush(B, t, 6 * e, 0.1 * m.wash, 3800, m.wash > 1 ? 0.04 : 0.94);
    // (a phrase leans toward its long and high notes)
    const say = (who, L, v, up = 0) => {
      let was = 0;
      for (const [p, at, n] of L) {
        const w = v * (0.8 + 0.06 * Math.min(3, n)) * clamp(1 + (p - 72) * 0.012, 0.85, 1.12),
          when = t + at * e + soon();
        if (who === "box") ring(B, p + up, when, w);
        else if (who === "harp") pluck(B, p + up, when, w);
        else sing(B, who, p + up, when, n * e * 0.94, w, was === p || (n > 2 && at === 0) ? 2 : 0);
        was = p;
      }
    };
    for (const [who, v, up] of m.lead || []) say(who, m.call || q.a, v, up);
    for (const [who, v, up] of m.under || []) say(who, q.b, v, up);
  };
  // ---- who plays. k: the piece; n: which bar of it; s: {night, go: 0 to 1 how fast one sails, round: how often the tune has been round}
  const FRONT = [
    [
      ["whistle", 0.62, 0],
      ["harp", 0.3, 0],
    ],
    [["fiddle", 0.6, 0]],
    [
      ["fiddle", 0.45, 0],
      ["whistle", 0.4, 12],
    ],
  ];
  const STORMY = [
    ["harp", 0.8, 0],
    ["reed", 0.4, 0],
  ];
  const mix = (k, n, s) => {
    const day = !s.night;
    if (k === "home")
      return {
        waltz: 1,
        bass: 0.55,
        harp: 0.6,
        pad: n > 7 ? 0.5 : 0.25,
        reed: n > 7 && day ? 0.4 : 0,
        lead:
          n < 8
            ? [
                ["box", 1.1, 12],
                ["harp", 0.9, 0],
              ]
            : [
                ["whistle", 0.42, 0],
                ["box", 0.5, 12],
              ],
        under: n > 7 ? [["horn", 0.22, 0]] : [],
      };
    if (k === "land")
      return {
        bass: 0.8,
        harp: n < 2 ? 0.8 : 0,
        pad: 0.7,
        drum: n < 1 && day ? 0.7 : 0,
        roll: n === 1,
        lead: [["whistle", 0.55, 0], ...(s.first ? [["horn", 0.4, -12]] : [])],
        under: [["horn", 0.3, 0]],
        wash: s.first && n === 1 ? 1.4 : 0,
      };
    // the flight: everybody, a few more at a time
    if (k === "flight") {
      const p = s.part;
      return {
        bass: p === "dawn" ? 0.5 : 0.9,
        harp: 0.9,
        roll: p === "dawn" || p === "end",
        pad: p === "dawn" ? 0.7 : 0.9,
        reed: p === "tune" && n > 7 ? 0.5 : 0,
        drum: p === "dawn" || p === "end" ? 0 : p === "tune" && n < 8 ? 0.45 : 0.95,
        wash: (p === "dawn" && n === 1) || s.turn ? 0.8 : p === "end" && n === 0 ? 2 : 0,
        lead:
          p === "dawn"
            ? []
            : p === "tune"
              ? n < 8
                ? [
                    ["whistle", 0.6, 0],
                    ["harp", 0.3, 0],
                  ]
                : [
                    ["fiddle", 0.55, 0],
                    ["whistle", 0.42, 12],
                  ]
              : p === "deep"
                ? [
                    ["horn", 0.6, -12],
                    ["fiddle", 0.5, 0],
                  ]
                : [
                    ["fiddle", 0.5, 0],
                    ["horn", 0.4, -12],
                    ["box", 0.35, 12],
                  ],
        under: p === "tune" && n < 8 ? [["horn", 0.22, 0]] : [["horn", 0.38, 0]],
      };
    }
    if (k === "eye")
      return {
        harp: 0.35,
        pad: 0.45,
        bass: n % 2 ? 0 : 0.4,
        lead: [
          ["box", 0.8, 12],
          ["harp", 0.7, 0],
        ],
        under: [["horn", 0.16, 0]],
      };
    // a storm asks nobody how fast they sail
    if (k === "line") return { under: STORMY, wash: 0.5 };
    if (k === "climb" && n > 5) return n === 6 ? { bass: 0.8, wash: 2 } : {};
    if (k === "storm" || k === "climb")
      return {
        bass: 0.95,
        pad: 0.75,
        drum: day ? 1 : 0.7,
        wash: n === 0 ? 1.6 : k === "climb" && n === 5 ? 1 : 0,
        lead: [
          ["horn", 0.6, k === "climb" ? -12 : 0],
          ["fiddle", 0.45, k === "climb" ? 0 : 12],
        ],
        under: STORMY.map(([w, v, up]) => [w, v * 0.7, up]),
      };
    // at sea: the faster, the more of them
    const go = day ? s.go : s.go * 0.3,
      sight = k === "sight",
      m = {
        bass: 0.75,
        harp: day ? 0.75 : 0.9,
        pad: 0.45 + 0.35 * go,
        reed: day && !sight && go > 0.5 ? 0.45 : 0,
        drum: day && go > 0.25 ? 0.35 + 0.5 * go + (sight ? 0.1 : 0) : 0,
        lead: FRONT[s.round % FRONT.length],
        under: s.round || sight ? [["horn", 0.3, 0]] : [],
      };
    if (k === "deep")
      m.lead = [
        ["horn", 0.55, -12],
        [day ? "fiddle" : "whistle", 0.36, 0],
      ];
    if (sight)
      m.lead = [
        ["fiddle", day ? 0.45 : 0.25, 0],
        ["box", 0.32, 12],
      ];
    if (!day && k === "tune") m.lead = [["whistle", 0.48, 0]];
    return m;
  };
  // ---- what comes after what
  let X = null, // what is played: {k, n, at: when its next bar begins, B, ...}
    going = [], // pieces that are fading: {B, t}
    free = 0,
    spot = 0, // how far round the tune of the sea has got; the next time out it goes on from there
    round = 0,
    from = null, // the island one has cast off from, until it is far behind
    still = 0, // for how long she has hardly moved
    ahead = null, // the one that is in sight
    ashore = null, // {isle, first}: just landed
    homed = -1e9,
    T = 0;
  const plan = (...L) => L.flatMap(k => BARS[k].map((_, n) => [k, n])),
    SEA = plan("tune", "deep", "eye"),
    // (it comes, climbs, stops short; the eye; and it comes back)
    STORM = plan("line", "storm", "climb", "eye"),
    EYE = STORM.findIndex(([k]) => k === "eye");
  // what is played out at sea, and which bar of it: X.wild is how far into a storm, null in fair weather
  // (snow does as well as rain)
  const rain = () => WEATHER.wet;
  const begin = (k, more = {}, wait = 0.06) => {
    X = { k, n: 0, wild: null, at: Math.max(C.currentTime + wait, free), B: band(), ...more };
  };
  const sweep = () => {
    for (const q of going) if (C.currentTime > q.t) q.B.ends();
    going = going.filter(q => C.currentTime <= q.t);
  };
  // it goes, now or when it has rung out
  const stop = (secs = 1.2, rings = false) => {
    if (!X) return;
    const t = C.currentTime,
      g = X.B.all.gain;
    if (!rings) {
      g.setValueAtTime(1, t);
      g.linearRampToValueAtTime(0, t + secs);
    }
    going.push({ B: X.B, t: (rings ? X.at + 3 : t + secs) + 0.1 });
    free = rings ? 0 : t + secs * 0.6;
    X = null;
  };
  // the call of an island: four notes out of five, two to half a bar
  const CALL = [72, 74, 76, 79, 81];
  const called = (isle, up = 0) => {
    const L = isle && typeof CHART !== "undefined" && CHART.call ? CHART.call(isle) : null;
    return Array.isArray(L) && L.length === 4 && L.every(v => CALL[v])
      ? [
          [CALL[L[0]] + up, 0, 2],
          [CALL[L[1]] + up, 2, 1],
          [CALL[L[2]] + up, 3, 1],
          [CALL[L[3]] + up, 4, 2],
        ]
      : null;
  };
  // the island whose shore is nearest, and how far that is
  const nearest = o => {
    let isle = null,
      d = 1e9;
    for (const i of H.isles.L) {
      const k = (H.isles.out(i, o.x, o.z) - 1) * i.r;
      if (k < d) [isle, d] = [i, k];
    }
    return { isle, d };
  };
  const flying = () => typeof ARRIVAL !== "undefined" && ARRIVAL.on;
  // where one is, as far as music goes: "flight", "sea", "sight", "" (ashore), or null (elsewhere: nothing at all)
  const where = () => {
    if (flying()) return "flight";
    if (AWAY.on || REGATTA.on || CARDTABLE.on || BUGS.on || FIRESIDE.on || CHESS.on || SWIM.on) return null;
    const o = H.g.aboard ? H.ship() : WYRM.up ? H.api.st.me : null;
    if (!o) return "";
    const q = nearest(o),
      out = X && (X.k === "sea" || X.k === "sight");
    if (!out) from = q.isle;
    if (q.isle !== from || q.d > 260) from = null;
    // (still lying at the landing stage, or at anchor)
    if (!out && (q.d < 24 || go() < 0.25)) return "";
    ahead = q.isle;
    return !from && q.d < 190 ? "sight" : "sea";
  };
  const night = () => H.g.tod === "night" || H.g.tod === "dusk";
  // how fast one gets on, 0 to 1. The dragon has no speed to ask for: it is seen by where she was
  let hung = null;
  const go = () => {
    if (WYRM.up) return hung ? clamp(hung.v / 45) : 1;
    const o = H.g.aboard ? H.ship() : null;
    return o ? clamp(o.v / 45) : 0;
  };
  const watch = dt => {
    if (!WYRM.up) return (hung = null);
    const { x, z } = H.api.st.me;
    if (!hung) return (hung = { x, z, v: 45 });
    hung.v += (Math.hypot(x - hung.x, z - hung.z) / Math.max(dt, 0.001) - hung.v) * (1 - Math.exp(-dt * 2));
    hung.x = x;
    hung.z = z;
  };
  // how the flight is laid out, for as many bars as there is time: it ends when she lands
  const flight = secs => {
    const L = [["dawn", 0, 2]],
      room = secs / 1.42 - 2;
    L.push(["tune", 0, room > 13 ? 16 : 8]);
    if (room > 29) L.push(["deep", 8, 8]);
    if (room > 45) L.push(["deep", 0, 8]);
    if (room > 21) L.push(["sight", 0, 8]);
    if (room > 53) L.splice(3, 0, ["tune", 8, 8]);
    const out = [];
    for (const [k, a, n] of L) for (let i = 0; i < n; i++) out.push([k, a + i, i === n - 1 && k !== "dawn"]);
    return out;
  };
  // the next bar of whatever is played, written out
  const next = () => {
    const s = { night: night(), go: go(), round },
      slow = s.night ? 1.16 : 1;
    let { k, n } = X,
      e = EIGHTH * slow,
      q = null,
      m = null;
    if (k === "flight") {
      const L = X.plan,
        left = L.length - n;
      if (left > 0) {
        const [p, i, turn] = L[n],
          rest = (1 - ARRIVAL.at) * ARRIVAL.secs - (X.at - C.currentTime);
        e = clamp(rest / left / 6, 0.19, 0.3);
        q = BARS[p][i];
        m = mix("flight", i, { part: p, turn });
      } else {
        q = BARS.end[-left];
        m = mix("flight", -left, { part: "end" });
        e = 0.3;
      }
    } else if (k === "sea") {
      const wild = X.wild !== null,
        [p, i] = wild ? STORM[X.wild] : SEA[spot];
      q = BARS[p][i];
      m = mix(p, i, s);
      k = p;
      if (wild && p !== "eye") e *= 0.88;
      // (casting off: a run up the strings, and off)
      if (!n && !wild) m.roll = 1;
      if (wild) X.wild = (X.wild + 1) % STORM.length;
      else if (++spot === SEA.length) {
        spot = 0;
        round++;
      }
    } else if (k === "sight") {
      const i = n % 8;
      q = BARS.sight[i];
      m = mix(k, i, s);
      const c = n === 0 ? called(X.isle) : null;
      if (c)
        Object.assign(m, {
          call: c,
          lead: [
            ["horn", 0.6, 0],
            ["box", 0.4, 12],
          ],
        });
    } else {
      q = BARS[k][n];
      m = mix(k, n, { ...s, first: X.first });
      if (k === "home") e = 0.3 * (s.night ? 1.1 : 1);
      // (the last bars take their time, and the island answers)
      if (k === "land") {
        e *= [1.05, 1.2, 1.3][n];
        const c = n === 2 ? called(X.isle) : null;
        if (c)
          Object.assign(m, {
            call: c,
            lead: [
              ["box", 0.5, 12],
              ["harp", 0.4, 0],
            ],
          });
      }
    }
    bar(X.B, q, X.at, e, m);
    X.at += 6 * e;
    X.p = k;
    X.n++;
  };
  // the rain sets in, or it clears: with the next phrase, and out of a storm by way of its eye, so that it ends in the light
  const weather = () => {
    if (X.wild === null) {
      if (rain() > 0.5 && spot % 4 === 0) X.wild = 0;
    } else if (rain() < 0.3) {
      const [p, i] = STORM[X.wild];
      if (X.wild === 0) X.wild = null;
      else if (p !== "eye" && i % 4 === 0) X.wild = EYE;
    }
  };
  // which piece the next bar belongs to. False: it has ended
  const turn = w => {
    const k = X.k;
    if (k === "flight") return X.n < X.plan.length + 2;
    const same = (to, more) => Object.assign(X, { k: to, n: 0, isle: null, first: false, wild: null }, more);
    if (w === "sea" || w === "sight") {
      ashore = null;
      // (whoever fishes out here has heard enough; it begins again when she sails on)
      if (still > 45) return false;
      const isle = w === "sight" ? ahead : null;
      if (k !== "sea" && k !== "sight") {
        // (a new phrase each time)
        spot -= spot % 4;
        same("sea");
      } else if (
        k === "sea" &&
        w === "sight" &&
        X.n >= 2 &&
        (X.wild === null ? spot % 2 : STORM[X.wild][1] % 4) === 0 &&
        X.seen !== isle
      )
        same("sight", { isle, seen: isle });
      // (whoever lies off an island for long hears the rest again)
      else if (k === "sight" && X.n % 8 === 0 && (w === "sea" || X.n >= 16))
        same("sea", { seen: w === "sea" ? undefined : X.seen });
      else if (k === "sea" && w === "sea") X.seen = undefined;
      if (X.k === "sea") weather();
      return true;
    }
    if (k === "sea" || k === "sight") {
      const m = H.api.st.me,
        a = ashore || { isle: H.isles.at(m.x, m.z, 1.8) },
        home = a.isle && a.isle === H.home() && T - homed > 240;
      ashore = null;
      if (home) homed = T;
      same(home ? "home" : "land", a);
      return true;
    }
    return X.n < BARS[k].length;
  };
  // true: something is played, or has only just ended, and the quiet tune of the islands waits
  let rest = 0,
    heard = false;
  const tick = dt => {
    T += dt;
    if (!C || !out) return false;
    sweep();
    if (tune <= 0) {
      stop(0.3);
      return false;
    }
    if (!heard && typeof CHART !== "undefined") {
      heard = true;
      CHART.on((what, q) => {
        if (what === "landed") ashore = { isle: q.isle, first: !!q.first };
        if (what === "sea") ashore = null;
      });
    }
    watch(dt);
    const w = where(),
      t = C.currentTime;
    still = w && go() < 0.15 ? still + dt : 0;
    if (w === null) stop(1);
    else if (X && X.k === "flight" && w !== "flight" && X.n <= X.plan.length - 1) stop(0.5);
    else if (X && X.k !== "flight" && w === "flight") stop(0.5);
    if (!X) {
      if (w === "flight" && ARRIVAL.at < 0.5) begin("flight", { plan: flight((1 - ARRIVAL.at) * ARRIVAL.secs) });
      else if (w === "sea" || w === "sight") {
        spot -= spot % 4;
        begin("sea");
        weather();
      } else return w === null ? false : (rest -= dt) > 0;
    }
    // (the page stood still for longer than was written out)
    if (X.at < t) X.at = t + 0.05;
    if (X.at - t < AHEAD) {
      if (X.n && !turn(w)) {
        stop(0, true);
        rest = 12;
        return true;
      }
      next();
    }
    return true;
  };
  // should anything in here ever fail, the sea, the buttons and the saving go on without music
  let broken = false;
  const safe = dt => {
    if (broken) return false;
    try {
      return tick(dt);
    } catch (e) {
      broken = true;
      stop(0.3);
      console.error("score", e);
      return false;
    }
  };
  return {
    PIECES,
    BARS,
    build,
    tick: safe,
    start: h => (H = h),
    set: t => (tune = t),
    // for a script: what is played, and which bar of it, when the next begins, and which of PIECES the last one was from
    get now() {
      return X ? { k: X.k, n: X.n, at: X.at, p: X.p, storm: X.wild !== null } : null;
    },
  };
})();
