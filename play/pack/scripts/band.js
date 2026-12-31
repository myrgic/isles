// How the ten instruments of a jam sound (jam.js), worked out here like everything else that is heard: strings are a breath of noise going round and round, bows, reeds and pipes are overtones that lean on one another, skins and bells a few sines. Nothing is a recording.
// BAND.seat() is a place in the band, with how loud it is and from which side; BAND.play(seat, instrument, note, when, how long, how loud) writes one note into it. "When" is the sound card's own time: BAND.at(secs) says which that is for a moment of performance.now(), with what the way to the loudspeaker costs already taken off, so that two screens side by side are heard together and hands move when the note does. Author: wingnut.
"use strict";
const BAND = (() => {
  const TAU = Math.PI * 2,
    MOST = 84, // (voices at once; after that whoever is softest is left out)
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    rnd = (a, b) => a + Math.random() * (b - a),
    hz = m => 440 * 2 ** ((m - 69) / 12);
  let C = null,
    out = null,
    hall = null,
    vib = null,
    noise = null,
    waves = {},
    strings = new Map(),
    busy = 0,
    lag = null;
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
  const wave = (k, L) => waves[k] || (waves[k] = C.createPeriodicWave(new Float32Array(L.length + 1), new Float32Array([0, ...L]))); // prettier-ignore
  // what a string is made of: how bright it is struck, how long it rings, and where along it (that takes some overtones away)
  const GUT = {
    lute: { hard: 0.42, long: 2.4, keep: 0.5, at: 0.21 },
    banjo: { hard: 0.95, long: 1.1, keep: 0.72, at: 0.09 },
    bass: { hard: 0.16, long: 2.2, keep: 0.5, at: 0.3 },
  };
  const string = (kind, m) => {
    const at = Math.round(m / 2) * 2,
      id = kind + at;
    let q = strings.get(id);
    if (!q) {
      const K = GUT[kind],
        sr = C.sampleRate,
        f = hz(at),
        n = Math.max(3, Math.round(sr / f - (1 - K.keep))),
        long = Math.floor(sr * K.long),
        buf = C.createBuffer(1, long, sr),
        d = buf.getChannelData(0),
        lose = 10 ** (-3 / (f * K.long * 1.15)),
        a = K.keep * lose,
        b = (1 - K.keep) * lose,
        skip = Math.max(1, Math.floor(n * K.at)),
        e = new Float32Array(n);
      let v = 0,
        mid = 0,
        top = 0;
      for (let i = 0; i < n; i++) mid += e[i] = v += (Math.random() * 2 - 1 - v) * K.hard;
      for (let i = 0; i < n; i++) d[i] = e[i] - mid / n - (e[(i + skip) % n] - mid / n) * 0.8;
      for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]));
      for (let i = 0; i < n; i++) d[i] /= top || 1;
      for (let i = n; i < long; i++) d[i] = a * d[i - n] + b * (i > n ? d[i - n - 1] : d[n - 1]);
      for (let i = 0, k = Math.floor(sr * 0.15); i < k; i++) d[long - 1 - i] *= i / k;
      strings.set(id, (q = { buf, hz: sr / (n + 1 - K.keep) }));
    }
    return q;
  };
  const build = (c, to) => {
    C = c;
    waves = {};
    strings = new Map();
    busy = 0;
    lag = null;
    out = gain(1, to);
    const sr = c.sampleRate,
      n = Math.floor(sr * 1.5),
      b = c.createBuffer(2, n, sr);
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k);
      let v = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        v += (Math.random() * 2 - 1 - v) * (0.55 - 0.42 * t);
        d[i] = v * (1 - t) ** 3.4 * Math.min(1, i / 300);
      }
    }
    hall = c.createConvolver();
    hall.buffer = b;
    hall.connect(out);
    noise = c.createBuffer(1, sr * 2, sr);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // (one hand that sways for all who hold a note)
    const o = c.createOscillator();
    vib = gain(1);
    o.frequency.value = 5.6;
    o.connect(vib);
    o.start();
  };
  // ---- a place in the band
  const seat = () => {
    if (!C) return null;
    const all = gain(0, out),
      wet = gain(0.24, hall),
      pan = C.createStereoPanner ? C.createStereoPanner() : gain(1);
    pan.connect(all);
    all.connect(wet);
    // each instrument has a body that the sound goes through, made when it is first played
    const B = {},
      BODY = {
        lute: () => filter("peaking", 210, 1.1, filter("peaking", 1900, 0.8, filter("lowpass", 5200, 0.3, gain(0.85, pan)), 3), 5),
        banjo: () => filter("highpass", 260, 0.6, filter("peaking", 820, 1.4, filter("peaking", 3100, 1.2, gain(0.5, pan), 6), 7)),
        bass: () => filter("peaking", 95, 0.9, filter("peaking", 720, 1.1, filter("lowpass", 2200, 0.3, gain(1.35, pan)), 4), 5),
        fiddle: () => filter("highpass", 190, 0.5, filter("peaking", 480, 1.6, filter("peaking", 1150, 1.2, filter("peaking", 2900, 1, filter("lowpass", 5200, 0.4, gain(0.2, pan)), 5), 3), 4)),
        squeezebox: () => filter("peaking", 640, 0.9, filter("lowpass", 3300, 0.4, gain(0.23, pan)), 4),
        gurdy: () => filter("highpass", 150, 0.5, filter("peaking", 900, 1.6, filter("peaking", 2300, 1.4, filter("lowpass", 4600, 0.3, gain(0.15, pan)), 7), 5)),
        whistle: () => gain(0.34, pan),
        horn: () => filter("peaking", 1200, 0.9, gain(0.3, pan), 3),
        chimes: () => gain(0.34, pan),
        drums: () => gain(0.95, pan),
      }; // prettier-ignore
    let gone = false;
    return {
      get gone() {
        return gone;
      },
      body: k => B[k] || (B[k] = (BODY[k] || BODY.lute)()),
      set: (v, p = 0) => {
        if (gone) return;
        all.gain.setTargetAtTime(v, C.currentTime, 0.06);
        if (pan.pan) pan.pan.setTargetAtTime(clamp(p, -1, 1), C.currentTime, 0.06);
      },
      // whatever is still written into it isn't heard any more
      cut: (secs = 0.12) => {
        if (gone) return;
        gone = true;
        all.gain.cancelScheduledValues(C.currentTime);
        all.gain.setTargetAtTime(0, C.currentTime, secs / 3);
        setTimeout(() => (all.disconnect(), wet.disconnect(), pan.disconnect()), secs * 1000 + 400);
      },
    };
  };
  const count = (o, n = 1) => {
    busy += n;
    o.onended = () => (busy -= n);
  };
  // ---- the ways a note can be made
  const pluck = (to, kind, m, t, v, long, slide = 0) => {
    const q = string(kind, m),
      s = C.createBufferSource(),
      g = gain(0, to),
      f = hz(m) / q.hz;
    s.buffer = q.buf;
    s.playbackRate.value = f;
    if (slide) {
      s.playbackRate.setValueAtTime(f * 2 ** (slide / 12), t);
      s.playbackRate.setTargetAtTime(f, t + 0.03, 0.02);
    }
    g.gain.setValueAtTime(v, t);
    // (a hand laid on it when the note is over)
    const end = t + Math.max(long, 0.16) + (kind === "lute" ? 0.35 : 0.05);
    g.gain.setTargetAtTime(0, end, kind === "banjo" ? 0.09 : 0.12);
    s.connect(g);
    s.start(t);
    s.stop(end + 0.8);
    count(s);
  };
  const hiss = (to, t, long, v, type, f, q, up = 0.003) => {
    const s = C.createBufferSource(),
      g = gain(0, to);
    s.buffer = noise;
    s.loop = true;
    s.connect(filter(type, f, q, g));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + up);
    g.gain.exponentialRampToValueAtTime(0.0004, t + Math.max(long, up + 0.01));
    s.start(t, rnd(0, 1.5));
    s.stop(t + long + 0.05);
  };
  // of: a wave, or its overtones. two: cents between two that sing the same. bite: how far it opens as it begins
  const VOICES = {
    fiddle: { of: "sawtooth", two: 4, up: 0.045, down: 0.09, sway: 14, slow: 0.22 },
    squeezebox: {
      of: [1, 0.55, 0.42, 0.3, 0.26, 0.14, 0.16, 0.08, 0.09, 0.05],
      two: 9,
      up: 0.022,
      down: 0.05,
      sway: 0,
    },
    gurdy: { of: "sawtooth", two: 6, up: 0.018, down: 0.05, sway: 7, slow: 0.3 },
    drone: { of: "sawtooth", two: 3, up: 0.12, down: 0.16, sway: 0 },
    whistle: { of: [1, 0.24, 0.13, 0.03, 0.02], up: 0.026, down: 0.06, sway: 15, slow: 0.25 },
    horn: { of: [1, 0.9, 0.78, 0.6, 0.42, 0.28, 0.18, 0.1, 0.06, 0.03], up: 0.035, down: 0.09, sway: 6, slow: 0.35, bite: 1 }, // prettier-ignore
  };
  const sing = (to, who, m, t, long, v, slide = 0) => {
    const q = VOICES[who],
      f = hz(m),
      up = Math.min(q.up, long * 0.4),
      end = t + Math.max(long, 0.05);
    let dest = to;
    if (q.bite) {
      // (brass opens its mouth as it gets louder)
      const e = filter("lowpass", f * 1.5, 0.8, to);
      e.frequency.setValueAtTime(f * 1.4, t);
      e.frequency.linearRampToValueAtTime(Math.min(9000, f * (3 + 5.5 * v)), t + 0.06);
      e.frequency.setTargetAtTime(Math.min(8000, f * (2.4 + 3.2 * v)), t + 0.07, 0.16);
      dest = e;
    }
    const g = gain(0, dest);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + up);
    g.gain.setTargetAtTime(v * (who === "fiddle" ? 0.86 : 0.8), t + up, 0.18);
    g.gain.setTargetAtTime(0, end, q.down / 2.5);
    let bend = null;
    if (q.sway && long > q.slow) {
      bend = gain(0);
      bend.gain.setValueAtTime(0, t + q.slow * 0.7);
      bend.gain.linearRampToValueAtTime(q.sway, t + Math.min(0.7, q.slow + 0.25));
      vib.connect(bend);
    }
    const L = q.two ? [-q.two, q.two] : [0];
    L.forEach((d, i) => {
      const o = C.createOscillator();
      if (typeof q.of === "string") o.type = q.of;
      else o.setPeriodicWave(wave(who, q.of));
      o.frequency.value = f;
      o.detune.value = d;
      if (slide) {
        o.detune.setValueAtTime(d + slide * 100, t);
        o.detune.setTargetAtTime(d, t + 0.04, 0.012);
      }
      if (bend) bend.connect(o.detune);
      o.connect(g);
      o.start(t);
      o.stop(end + q.down * 2 + 0.05);
      count(o);
      if (!i && bend) {
        const was = o.onended;
        o.onended = () => {
          was();
          try {
            vib.disconnect(bend);
          } catch (e) {} // (already let go of)
        };
      }
    });
  };
  const sine = (to, f, t, long, v, bend = 0, type = "sine") => {
    const o = C.createOscillator(),
      g = gain(0, to);
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + Math.min(long, 0.14));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    o.connect(g);
    o.start(t);
    o.stop(t + long + 0.02);
    count(o);
  };
  // which of the drums a note is: "deep", "tom", "bright", "brass" or "crash". Files count as keyboards do, or simply from low to high
  const skin = p => {
    if (p >= 35 && p <= 59) {
      if (p < 37) return "deep";
      if (/^(37|38|39|40)$/.test(p)) return "bright";
      if (/^(42|44|46|51|53|54|56|59)$/.test(p)) return "brass";
      if (/^(49|52|55|57)$/.test(p)) return "crash";
      return "tom";
    }
    return p < 35 ? "deep" : p < 66 ? "tom" : p < 74 ? "bright" : "brass";
  };
  const drum = (to, p, t, v) => {
    const k = skin(p);
    if (k === "deep") {
      sine(to, 128, t, 0.36, 0.95 * v, 0.42);
      hiss(to, t, 0.04, 0.25 * v, "bandpass", 1500, 0.7);
    } else if (k === "tom") {
      const f = 90 * 2 ** (clamp((p - 41) / 24, 0, 1.2) * 1.1);
      sine(to, f * 1.5, t, 0.28, 0.75 * v, 0.62);
      hiss(to, t, 0.035, 0.2 * v, "bandpass", 1900, 0.8);
    } else if (k === "bright") {
      sine(to, 235, t, 0.13, 0.42 * v, 0.7, "triangle");
      hiss(to, t, 0.17, 0.42 * v, "bandpass", 2300, 0.5);
      hiss(to, t, 0.05, 0.2 * v, "highpass", 5200, 0.5);
    } else if (k === "brass") {
      hiss(to, t, 0.09, 0.2 * v, "highpass", 7600, 0.7);
      hiss(to, t, 0.05, 0.12 * v, "bandpass", 5200, 3);
    } else {
      hiss(to, t, 1.3, 0.3 * v, "highpass", 4600, 0.4);
      hiss(to, t, 0.5, 0.16 * v, "bandpass", 3100, 0.8);
    }
  };
  const chime = (to, m, t, v) => {
    const f = hz(m);
    sine(to, f, t, 1.7, 0.75 * v);
    sine(to, f * 2.76, t, 0.7, 0.24 * v);
    sine(to, f * 5.4, t, 0.22, 0.12 * v);
    hiss(to, t, 0.02, 0.12 * v, "bandpass", 3800, 1.2);
  };
  // the notes an instrument has, and by how many octaves what lies outside is moved
  const REACH = { lute: [40, 88], banjo: [48, 90], bass: [28, 55], fiddle: [55, 98], squeezebox: [41, 91], gurdy: [55, 88], whistle: [62, 98], horn: [46, 84], chimes: [60, 101] }; // prettier-ignore
  const fit = (on, m) => {
    const r = REACH[on];
    if (!r) return m;
    while (m < r[0]) m += 12;
    while (m > r[1]) m -= 12;
    return m;
  };
  const play = (S, on, m, t, long, v, { slide = 0, drone = false } = {}) => {
    if (document.hidden) return; // (the clock of the sound stands still then: ajar.js)
    if (!C || !S || S.gone) return;
    if (t < C.currentTime) t = C.currentTime + 0.002;
    if (busy > MOST && (v < 0.5 || busy > MOST * 1.5)) return;
    const to = S.body(on);
    if (on === "drums") return drum(to, m, t, v);
    if (drone) return sing(to, "drone", m, t, long, v);
    m = fit(on, m);
    if (on === "lute" || on === "banjo" || on === "bass") {
      pluck(to, on, m, t, v * (on === "bass" ? 0.95 : 0.8), long, slide);
      if (on === "banjo") hiss(to, t, 0.018, 0.22 * v, "bandpass", 2600, 1.2);
      if (on === "bass") hiss(to, t, 0.03, 0.1 * v, "bandpass", 900, 1);
    } else if (on === "chimes") chime(to, m, t, v);
    else {
      sing(to, on, m, t, long, v * 0.9, slide);
      if (on === "whistle") {
        // (breath: a little all along, and a tongue at the front of it)
        hiss(to, t, 0.05, 0.13 * v, "bandpass", hz(m) * 2, 2);
        hiss(to, t, Math.max(0.1, long), 0.035 * v, "bandpass", hz(m) * 3, 3, 0.03);
      } else if (on === "fiddle") hiss(to, t, 0.07, 0.16 * v, "bandpass", 3400, 0.8, 0.015);
      else if (on === "gurdy") hiss(to, t, 0.05, 0.3 * v, "bandpass", 2400, 2.2, 0.01);
      else if (on === "squeezebox") hiss(to, t, 0.025, 0.1 * v, "bandpass", 1200, 1);
    }
  };
  // ---- time: what the sound card has to be told for something to be heard at a moment of performance.now(), in seconds
  const measure = now => {
    if (C.startRendering) return C.currentTime - now;
    try {
      const q = C.getOutputTimestamp && C.getOutputTimestamp();
      if (q && q.contextTime > 0 && q.performanceTime > 0) {
        const d = q.contextTime - q.performanceTime / 1000,
          rough = C.currentTime - performance.now() / 1000;
        // (some give nonsense: more than half a second on the way is not believed)
        if (d <= rough + 0.03 && d > rough - 0.5) return d;
      }
    } catch (e) {} // (an old one hasn't got it)
    return C.currentTime - now - clamp(C.outputLatency || C.baseLatency || 0.02, 0, 0.4);
  };
  const at = (secs, now) => {
    if (!C) return 0;
    const d = measure(now);
    if (lag === null || Math.abs(d - lag) > 0.06) lag = d;
    else lag += (d - lag) * 0.04;
    return secs + lag;
  };
  return {
    build,
    seat,
    play,
    skin,
    fit,
    at,
    REACH,
    // is there anything to be heard with at all
    get ready() {
      return !!C && (C.state === "running" || !!C.startRendering);
    },
    get now() {
      return C ? C.currentTime : 0;
    },
    get busy() {
      return busy;
    },
  };
})();
