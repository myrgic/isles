// Voices near one another: whoever is over can be heard, from where they stand and the louder the nearer. The plan and what isn't there yet: docs/VOICE.md.
// The sound goes straight from each to each, over the connections together.js has made (TOGETHER.wire says which is whose; what comes from any other is thrown away). The microphone is off until somebody turns it on here, and each friend gets a track of their own, which is shut while they are out of earshot or one isn't talking: so nothing is sent that nobody is meant to hear.
// isles.js calls start, tick, scene, key; friends.js asks for `menu`, headset.js for `row`. Kept: S.voice. Author: wingnut.
"use strict";
const VOICE = (() => {
  const NEAR = 20, // as far as this it is as loud as it gets
    FAR = 150, // and here it is gone
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    // ns: noise about me taken out ("", "on" or "strong"), echo: what comes out of my speakers taken out, even: quiet and loud brought together, from: how loud I have to be before a voice opens the microphone, device: which microphone
    PLAIN = { mode: "push", all: 1, mine: 1, each: {}, ns: "on", echo: 1, even: 1, from: 0.02, device: "" },
    HANG = 0.45; // so long it stays open after the last sound, or the ends of words would be gone
  let H = null,
    A = null,
    C = null, // the sound: not the game's own, which is silent while its tab is not looked at
    out = null,
    mic = null, // {stream, gain, meter}
    asking = false,
    held = false, // N, or a finger on the button
    room = null,
    peers = new Map(), // connection: {id, track, stream, sent, open}
    heard = new Map(), // connection: {stream, el, src, gain, pan, meter, level}
    late = 0,
    calm = 0.004, // how loud it is here when nobody says anything
    opened = 0, // for how long the voice keeps it open yet
    names = [], // the microphones there are
    level = 0,
    btn = null;
  const S = () => {
    const o = H.S.voice && typeof H.S.voice === "object" ? H.S.voice : (H.S.voice = {});
    for (const k in PLAIN) if (typeof o[k] !== typeof PLAIN[k] || o[k] === null) o[k] = k === "each" ? {} : PLAIN[k];
    if (!["", "on", "strong"].includes(o.ns)) o.ns = "on";
    o.from = clamp(o.from, 0.004, 0.15);
    if (!/^(push|open|voice)$/.test(o.mode)) o.mode = "push";
    return o;
  };
  const set = (k, v) => ((S()[k] = v), H.keep(), show());
  // how loud I want somebody, and whether at all: by the name they go by
  const taste = who => {
    const q = Object.hasOwn(S().each, who) ? S().each[who] : null;
    return { vol: q && typeof q.vol === "number" ? clamp(q.vol, 0, 2) : 1, mute: !!(q && q.mute) };
  };
  const wish = (who, o) => {
    S().each[who] = Object.assign(taste(who), o);
    H.keep();
  };
  const sound = () => {
    if (!C) {
      const K = window.AudioContext || window.webkitAudioContext;
      if (!K) return null;
      C = new K();
      out = C.createGain();
      out.connect(C.destination);
    }
    if (C.state === "suspended") C.resume().catch(() => {});
    return C;
  };
  const meter = () => {
    const m = C.createAnalyser();
    m.fftSize = 512;
    m.buf = new Float32Array(512);
    return m;
  };
  const loud = m => {
    m.getFloatTimeDomainData(m.buf);
    let s = 0;
    for (const v of m.buf) s += v * v;
    return Math.sqrt(s / m.buf.length);
  };
  // ---- my own voice
  // (in a headset there is no key to hold: there one's voice opens it, whoever would hold a key otherwise)
  const live = () => !!mic && (S().mode === "open" || held || ((S().mode === "voice" || HEADSET.on) && opened > 0));
  // does somebody speak, or is it only the room? It is measured against how loud it is here anyway, and that is learnt as one goes
  const ears = dt => {
    const v = loud(mic.meter);
    calm += (v - calm) * (v < calm ? 0.2 : 0.004);
    opened = v > Math.max(S().from, calm * 2.6) ? HANG : opened - dt;
    level = level * 0.5 + v * 0.5;
  };
  // (what is asked of a microphone can only be asked anew)
  const again = async () => {
    if (!mic) return;
    off();
    await on(true);
  };
  const off = () => {
    if (!mic) return;
    for (const [id, p] of peers) hangUp(id, p);
    for (const t of [...mic.raw.getTracks(), ...mic.stream.getTracks()]) t.stop();
    mic = null;
    held = false;
    show();
  };
  const on = async quiet => {
    if (mic || asking) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return H.toast("This browser gives no microphone here. It wants a page that begins with https.", "No microphone"); // prettier-ignore
    asking = true;
    show();
    let raw = null;
    try {
      raw = await navigator.mediaDevices.getUserMedia({ audio: Object.assign({ echoCancellation: !!S().echo, noiseSuppression: !!S().ns, autoGainControl: !!S().even, voiceIsolation: S().ns === "strong" }, S().device ? { deviceId: S().device } : null) }); // prettier-ignore
      names = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput" && d.deviceId).map((d, i) => [d.deviceId, d.label || "Microphone " + (i + 1)]); // prettier-ignore
      sound();
      const src = C.createMediaStreamSource(raw),
        gain = C.createGain(),
        m = meter(),
        to = C.createMediaStreamDestination();
      gain.gain.value = S().mine;
      // (the rumble of a desk and a fan is lower than any voice; and it goes out a moment late, so that the beginning of a word isn't lost while the microphone opens for it)
      const low = C.createBiquadFilter(),
        wait = C.createDelay(0.5);
      low.type = "highpass";
      low.frequency.value = S().ns ? 95 : 20;
      wait.delayTime.value = 0.12;
      src.connect(low);
      low.connect(gain);
      gain.connect(m);
      gain.connect(wait);
      wait.connect(to);
      opened = 0;
      calm = 0.004;
      mic = { raw, stream: to.stream, gain, meter: m };
      // (unplugged, or taken away by the browser)
      raw.getAudioTracks()[0].addEventListener("ended", off);
      if (!quiet) H.toast(HEADSET.on || S().mode !== "push" ? "Whoever is near hears you now. The button turns it off again." : "Hold N, or the button with the microphone, to talk. Whoever is near hears you.", "Microphone on"); // prettier-ignore
    } catch (e) {
      // (whatever went wrong after it was given: it doesn't stay open)
      if (raw && !mic) for (const t of raw.getTracks()) t.stop();
      H.toast(e && e.name === "NotAllowedError" ? "The browser was told not to let us have it. That can be changed beside the address of this page." : "There is none to be found.", "No microphone"); // prettier-ignore
    }
    asking = false;
    show();
  };
  const toggle = () => (mic ? off() : on());
  const talk = v => {
    if (held === v) return;
    held = v;
    shut();
    show();
  };
  // ---- theirs
  const hangUp = (id, p) => {
    if (p.stream && room)
      try {
        room.removeStream(p.stream, { target: id });
      } catch {
        // (they are gone already)
      }
    if (p.track) p.track.stop();
    p.track = p.stream = null;
    p.sent = p.open = false;
  };
  const silent = id => {
    const q = heard.get(id);
    if (!q) return;
    heard.delete(id);
    q.src.disconnect();
    q.gain.disconnect();
    q.pan.disconnect();
    q.el.srcObject = null;
  };
  const comes = (stream, meta) => {
    const id = meta && meta.peerId;
    if (!id || !stream.getAudioTracks().length || !sound()) return;
    silent(id);
    // (one browser gives a stream no sound unless something on the page plays it as well)
    const el = new Audio();
    el.muted = true;
    el.srcObject = stream;
    el.play().catch(() => {});
    const src = C.createMediaStreamSource(stream),
      gain = C.createGain(),
      pan = C.createPanner(),
      m = meter();
    pan.panningModel = "HRTF";
    pan.distanceModel = "linear";
    pan.refDistance = NEAR;
    pan.maxDistance = FAR;
    pan.rolloffFactor = 1;
    gain.gain.value = 0;
    src.connect(m);
    src.connect(gain);
    gain.connect(pan);
    pan.connect(out);
    heard.set(id, { stream, el, src, gain, pan, meter: m, level: 0 });
  };
  const person = i => {
    const p = TOGETHER.people.get(i);
    return p && p.b && TOGETHER.here(p) ? p : null;
  };
  const headOf = b => {
    const s = (b.size || 16) * 0.84;
    return b.deck ? [b.deck[12], b.deck[13] + s, b.deck[14]] : [b.x, b.y + (b.up || 0) + s, b.z];
  };
  // how far off they are to the ear. Aboard the same ship everybody is near
  const away = p => {
    const a = headOf(A.st.me),
      b = headOf(p.b),
      d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    return A.st.me.deck && p.b.deck && d < 90 ? Math.min(d, NEAR) : d;
  };
  // who may hear me just now
  const shut = () => {
    for (const p of peers.values()) {
      const q = person(p.id),
        // (let in a little nearer than they are let go of, or it would stutter at the edge)
        open = live() && !!q && away(q) < FAR + (p.open ? 12 : 0);
      if (p.track) p.track.enabled = open;
      p.open = open && !!p.track;
    }
  };
  const put = (n, p, v) => {
    const t = C.currentTime;
    if (n[p + "X"])
      for (const [k, i] of [["X", 0], ["Y", 1], ["Z", 2]]) n[p + k].setTargetAtTime(v[i], t, 0.04); // prettier-ignore
    else if (p === "position") n.setPosition(...v);
  };
  const tick = dt => {
    const W = TOGETHER.wire();
    if (!W) {
      if (room) {
        for (const [id, p] of peers) hangUp(id, p);
        for (const id of [...heard.keys()]) silent(id);
        peers.clear();
        room = null;
        held = false;
        off();
      }
      show();
      return;
    }
    if (room !== W.r) {
      for (const id of [...heard.keys()]) silent(id);
      peers.clear();
      room = W.r;
      room.onPeerStream((s, m) => room === W.r && comes(s, m));
    }
    for (const [id, p] of peers) if (W.ids.get(id) !== p.id) (hangUp(id, p), peers.delete(id), silent(id));
    for (const [id, i] of W.ids) if (!peers.has(id)) peers.set(id, { id: i, track: null, stream: null, sent: false, open: false }); // prettier-ignore
    if (mic)
      for (const [id, p] of peers)
        if (!p.sent) {
          p.sent = true;
          p.track = mic.stream.getAudioTracks()[0].clone();
          p.track.enabled = false;
          p.stream = new MediaStream([p.track]);
          Promise.resolve(room.addStream(p.stream, { target: id })).catch(() => (p.sent = false));
        }
    if ((late -= dt) > 0) return;
    late = 0.05;
    if (mic) ears(0.05);
    else level = 0;
    shut();
    if (C) {
      out.gain.setTargetAtTime(S().all, C.currentTime, 0.05);
      // my ears: in my character's head, turned as I look
      const a = A.st.yaw,
        l = C.listener;
      if (l.forwardX) {
        put(l, "position", headOf(A.st.me));
        put(l, "forward", [-Math.sin(a), 0, -Math.cos(a)]);
        put(l, "up", [0, 1, 0]);
      } else (l.setPosition(...headOf(A.st.me)), l.setOrientation(-Math.sin(a), 0, -Math.cos(a), 0, 1, 0));
    }
    for (const [id, q] of heard) {
      const p = peers.has(id) ? person(peers.get(id).id) : null,
        t = p && taste(p.who),
        d = p ? away(p) : 1e9;
      // (whoever isn't vouched for, is somewhere else or is muted: nothing)
      q.gain.gain.setTargetAtTime(p && !t.mute && d < FAR + 15 ? t.vol : 0, C.currentTime, 0.06);
      q.now = loud(q.meter);
      q.level = q.level * 0.6 + q.now * 0.4;
      q.talks = !!p && !t.mute && d < FAR && q.level > 0.006;
      if (!p) continue;
      const at = headOf(p.b),
        me = headOf(A.st.me),
        k = Math.hypot(...at.map((v, i) => v - me[i])) || 1;
      put(q.pan, "position", d < k ? at.map((v, i) => me[i] + ((v - me[i]) * d) / k) : at);
    }
    // (on the name over them: that I have muted them, or that they speak)
    for (const p of TOGETHER.people.values())
      if (p.el) (p.el.classList.toggle("muted", taste(p.who).mute), p.el.classList.toggle("speaks", talks(p.id)));
    show();
  };
  const talks = i => {
    for (const [id, p] of peers) if (p.id === i) return !!(heard.get(id) && heard.get(id).talks);
    return false;
  };
  const loudness = i => {
    for (const [id, p] of peers) if (p.id === i) return heard.has(id) ? heard.get(id).now || 0 : 0;
    return 0;
  };
  // ---- what is seen of it
  const says = () =>
    asking
      ? "Asking…"
      : !mic
        ? "Microphone off"
        : live()
          ? "On air"
          : S().mode === "push" && !HEADSET.on
            ? "Hold N to talk"
            : "Listening for your voice";
  const MIC = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/><path class="no" d="M4 4l16 16"/></svg>'; // prettier-ignore
  const show = () => {
    if (!btn) return;
    btn.hidden = !TOGETHER.wire();
    const s = !mic ? "off" : live() ? "live" : "ready";
    if (btn.dataset.s !== s) {
      btn.dataset.s = s;
      btn.setAttribute("aria-label", says() + ". Voices");
      btn.title = says();
    }
    btn.style.setProperty("--loud", s === "live" ? clamp(level * 9).toFixed(2) : 0);
  };
  const el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== undefined) e.textContent = x;
    return e;
  };
  const slider = (word, v, most, f) => {
    const l = el("label", "loudness"),
      r = el("input"),
      n = el("output", "", Math.round(v * 100) + "%");
    Object.assign(r, { type: "range", min: 0, max: most, step: 0.05, value: v });
    r.oninput = () => ((n.textContent = Math.round(r.value * 100) + "%"), f(+r.value));
    l.append(el("span", "", word), r, n);
    return l;
  };
  // how loud one has to be, with how loud one is just now beneath it: the bar turns green where the microphone would open
  const sense = () => {
    const box = slider("Opens from", S().from / 0.1, 1.5, v => set("from", clamp(v * 0.1, 0.004, 0.15))),
      bar = el("div", "hearing"),
      fill = el("i");
    bar.append(fill);
    const look = () => {
      if (!bar.isConnected) return;
      fill.style.width = clamp(level / 0.15) * 100 + "%";
      bar.classList.toggle("open", opened > 0);
      setTimeout(look, 60);
    };
    setTimeout(look, 60);
    const both = el("div", "");
    both.append(box, bar);
    return both;
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      btn = el("button");
      btn.id = "mic";
      btn.type = "button";
      btn.hidden = true;
      btn.innerHTML = MIC;
      // held to talk; a tap turns it on, or off again
      let down = 0;
      btn.addEventListener("pointerdown", () => ((down = performance.now()), mic && S().mode === "push" && talk(true)));
      for (const k of ["pointerup", "pointercancel", "pointerleave"]) btn.addEventListener(k, () => talk(false));
      btn.onclick = () => (!mic || performance.now() - down < 280 ? toggle() : 0);
      document.body.append(btn);
      addEventListener("keyup", e => e.code === "KeyN" && talk(false));
      // (whoever goes to another window with N held isn't talking to it)
      addEventListener("blur", () => talk(false));
      // (a browser lets nothing sound before somebody has touched the page)
      for (const k of ["pointerdown", "keydown"]) addEventListener(k, () => TOGETHER.wire() && sound(), { passive: true }); // prettier-ignore
    },
    tick,
    key: e => {
      if (e.code !== "KeyN" || !TOGETHER.wire()) return false;
      if (e.repeat) return true;
      if (!mic) on();
      else if (S().mode === "push") talk(true);
      else off();
      return true;
    },
    // over whoever speaks: three small rings that go up and down with it
    scene: (o, s) => {
      // mouths open as loud as one speaks at that moment, and the head goes with it: who has a beak or a grin for a mouth has only that
      const L = [...TOGETHER.people.values()].filter(p => p.b && talks(p.id)).map(p => [p.b, loudness(p.id)]);
      if (live() && level > 0.006) L.push([A.st.me, level]);
      for (const [b, v] of L) {
        const m = s.mons.find(q => q.who === b.id && q.name === b.name);
        if (!m || !m.pose || !HD_MONS[b.name]) continue;
        const I = b3Limbs(b.name),
          up = Math.min(0.55, v * 7);
        m.pose = Object.assign({}, m.pose, { look: v > 0.045 ? "talk" : v > 0.012 ? "mumble" : m.pose.look });
        if (I.head < 0) continue;
        m.pose.L = m.pose.L.slice();
        for (const j of [I.head, ...I.kids[I.head]]) m.pose.L[j] = Object.assign({}, m.pose.L[j], { o: [m.pose.L[j].o[0], m.pose.L[j].o[1] + up, m.pose.L[j].o[2]] }); // prettier-ignore
      }
      for (const p of TOGETHER.people.values()) {
        if (!p.b || !talks(p.id) || !TOGETHER.here(p)) continue;
        const h = headOf(p.b),
          s = p.b.size || 16;
        for (const k of [-1, 0, 1]) o.dot([h[0] + Math.cos(A.st.yaw) * k * 1.5, h[1] + s * 0.42 + Math.abs(Math.sin(performance.now() / 110 + k * 1.3)) * 0.9, h[2] - Math.sin(A.st.yaw) * k * 1.5], 0.55, [0.55, 1, 0.62], 1, { s: 4 }); // prettier-ignore
      }
    },
    // for one friend, on their page
    menu: p => {
      const t = taste(p.name),
        b = el("button", "", t.mute ? "Let me hear them again" : "Mute");
      b.type = "button";
      b.setAttribute("aria-pressed", t.mute);
      b.onclick = () => {
        const m = !taste(p.name).mute;
        wish(p.name, { mute: m });
        b.textContent = m ? "Let me hear them again" : "Mute";
        b.setAttribute("aria-pressed", m);
      };
      const box = el("section", "voicing");
      box.append(
        el("h3", "", "Their voice"),
        slider("How loud", t.vol, 2, v => wish(p.name, { vol: v })),
        b,
      );
      return box;
    },
    settings: (part, rows, pick) => {
      const b = el("button", "", mic ? "Turn my microphone off" : "Turn my microphone on");
      b.type = "button";
      b.onclick = async () => (
        await toggle(),
        (b.textContent = mic ? "Turn my microphone off" : "Turn my microphone on")
      );
      return part(
        "Voices",
        rows(
          pick("My microphone", [["push", "Hold N"], ["voice", "When I speak"], ["open", "Always open"]], S().mode, v => set("mode", v)), // prettier-ignore
          pick("Noise about me", [["", "Leave it"], ["on", "Take it out"], ["strong", "Only my voice"]], S().ns, v => (set("ns", v), again())), // prettier-ignore
          pick("Echo from speakers", [["1", "Take it out"], ["0", "Leave it"]], String(S().echo), v => (set("echo", +v), again())), // prettier-ignore
          pick("Quiet and loud", [["1", "Even them out"], ["0", "Leave them"]], String(S().even), v => (set("even", +v), again())), // prettier-ignore
          names.length > 1 ? pick("Which one", [["", "The usual"], ...names.slice(0, 5)], S().device, v => (set("device", v), again())) : [], // prettier-ignore
        ),
        sense(),
        slider("Everybody", S().all, 1.5, v => set("all", v)),
        slider("Me", S().mine, 2, v => (set("mine", v), mic && (mic.gain.gain.value = v))),
        b,
        el("p", "dim", "The browser takes out the noise, so how well depends on it. In a headset your voice opens the microphone, as there is no N to hold. Friends who are over hear you while they are near, and nobody else does. How loud each of them is, and whether at all, is on their own page under Friends."), // prettier-ignore
      );
    },
    // for the menu on a hand: what to say there, and what it does; or null
    row: () => (TOGETHER.wire() ? [mic ? "Microphone is on: turn off" : "Microphone is off: turn on", toggle] : null),
    talks,
    toggle,
    get state() {
      return { mic: !!mic, live: live(), level, calm, opened: opened > 0, peers: [...peers].map(([k, p]) => ({ k, id: p.id, sent: p.sent, open: p.open })), heard: [...heard].map(([k, q]) => ({ k, level: +q.level.toFixed(4), talks: !!q.talks, gain: +q.gain.gain.value.toFixed(2) })) }; // prettier-ignore
    },
  };
})();
