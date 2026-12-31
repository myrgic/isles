// The big screen behind Rook's decks on Loose End: a stream or a film out of the net, for whoever stands before it. Somebody gives a link (their own, of VRCDN for one), and everybody who is over sees it. How VRChat does it, and what came of that: docs/SCREEN.md.
// Links of HOSTS play by themselves; any other is only opened once one has said so oneself, for whoever keeps that place learns where one is. The sound comes from the screen, or is everywhere, as each wants it (S.screen).
// isles.js: start, tick, scene, offer, page; together.js hands on {t: "screen"}. Streams (MPEG-TS, as VRCDN has them) are taken apart by area/vendor/mpegts.js. Author: wingnut.
"use strict";
const SCREEN = (() => {
  const { trs } = b3,
    HOSTS = /^stream\.vrcdn\.live$/,
    W = 52,
    TALL = 29.25,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let H = null,
    A = null,
    now = null, // {u: the link, by: whose name}
    ok = false, // may it be opened here?
    v = null, // the <video>
    pl = null, // what takes a stream apart
    C = null,
    N = null,
    says = "",
    n = 0,
    drawn = 0,
    late = 0,
    retry = 0,
    here = null, // {key, c, r, n: middle, right, out of it}
    M = null,
    idle = null,
    folk = 0,
    TS = null;
  const S = () => {
    const o = H.S.screen && typeof H.S.screen === "object" ? H.S.screen : (H.S.screen = {});
    if (typeof o.vol !== "number") o.vol = 0.8;
    if (o.how !== "all") o.how = "here";
    if (typeof o.mine !== "string") o.mine = "";
    return o;
  };
  // a link as somebody gives it, as a browser can have it; or "" for none. VRCDN's for a computer (rtspt) is no browser's, and the same stream has another
  const clean = t => {
    let q = String(t || "")
      .trim()
      .slice(0, 400);
    const m = /^rtspt?:\/\/stream\.vrcdn\.live\/live\/([\w-]{1,80})/.exec(q);
    if (m) q = "https://stream.vrcdn.live/live/" + m[1] + ".live.ts";
    try {
      const u = new URL(q);
      return u.protocol === "https:" || (u.protocol === "http:" && /^(localhost|127\.0\.0\.1)$/.test(u.hostname))
        ? u.href
        : "";
    } catch {
      return "";
    }
  };
  const known = u => HOSTS.test(new URL(u).hostname);
  const place = () => {
    const i = H.isles.L.find(q => q.id === "loose"),
      key = i && [i.x, i.z, i.dx].join();
    if (!i) return (here = null);
    if (here && here.key === key) return here;
    const P = H.decks,
      [x, z] = H.isles.from(i, [P[0] + 19, P[1]]),
      n = [-i.dx, 0, -i.dz];
    return (here = { key, c: [x, H.isles.h(x, z) + 14 + TALL / 2, z], n, r: b3.cross([0, 1, 0], n), at: H.isles.from(i, [P[0] - 24, P[1]]) }); // prettier-ignore
  };
  // every screen there is, the one on Loose End and those that anybody has put out: {c, n, r, w, tall}. And whatever sound comes out of: those, and the speakers
  const screens = () => {
    if (AWAY.on) return [];
    const L = [],
      q = place();
    if (q) L.push({ ...q, w: W, tall: TALL });
    for (const p of A.st.props)
      if (p.name === "r_screen") {
        const n = [Math.sin(p.yaw), 0, Math.cos(p.yaw)],
          y = H.isles.h(p.x, p.z);
        L.push({ c: [p.x, y + HIFI.UP * p.size, p.z], n, r: b3.cross([0, 1, 0], n), w: HIFI.W * p.size, tall: HIFI.TALL * p.size, mine: p }); // prettier-ignore
      }
    return L;
  };
  const away = c => Math.hypot(A.st.me.x - c[0], A.st.me.z - c[2]);
  const near = d => screens().some(q => away(q.c) < d);
  // (from the nearest of them, as in any hall)
  const mouth = () => {
    const L = screens().map(q => q.c);
    if (!AWAY.on) for (const p of A.st.props) if (p.name === "r_speaker") L.push([p.x, H.isles.h(p.x, p.z) + 9 * p.size, p.z]); // prettier-ignore
    return L.sort((a, b) => away(a) - away(b))[0] || null;
  };
  // the piece of a rig one stands by, to be made larger or smaller
  const piece = () => (AWAY.on ? null : A.st.props.filter(p => HIFI.is(p.name) && Math.hypot(p.x - A.st.me.x, p.z - A.st.me.z) < 26 + p.r).sort((a, b) => away([a.x, 0, a.z]) - away([b.x, 0, b.z]))[0] || null); // prettier-ignore
  // ---- playing
  const quit = () => {
    if (pl)
      try {
        pl.destroy();
      } catch {
        // (it was none any more)
      }
    pl = null;
    if (v) (v.pause(), v.removeAttribute("src"), v.load());
    if (N) for (const k in N) N[k].disconnect();
    v = N = null;
    drawn = 0;
  };
  const sound = () => {
    if (!N) return;
    const all = S().how === "all",
      t = C.currentTime;
    N.wide.gain.setTargetAtTime(all ? S().vol : 0, t, 0.05);
    N.gain.gain.setTargetAtTime(all ? 0 : S().vol, t, 0.05);
  };
  const play = () => {
    quit();
    if (!now || !ok) return;
    says = "Tuning in…";
    v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.playsInline = true;
    v.loop = true;
    const me = v,
      bad = t => {
        if (v !== me) return;
        quit();
        says = t || "Nothing is coming. It tries again by itself.";
        retry = 8;
      };
    v.addEventListener("error", () => bad());
    v.addEventListener("playing", () => (says = ""));
    const path = new URL(now.u).pathname;
    if (/\.(ts|flv)$/i.test(path)) {
      const mpegts = (TS = TS || MPEGTS());
      if (!mpegts || !mpegts.isSupported()) return bad("This browser can't show such a stream. Chrome and Edge on a computer can."); // prettier-ignore
      mpegts.LoggingControl.enableAll = false;
      pl = mpegts.createPlayer({ type: /\.flv$/i.test(path) ? "flv" : "mpegts", isLive: true, url: now.u, cors: true }, { enableWorker: false, liveBufferLatencyChasing: true, liveBufferLatencyMaxLatency: 4, liveBufferLatencyMinRemain: 1 }); // prettier-ignore
      pl.on(mpegts.Events.ERROR, () => bad());
      pl.attachMediaElement(v);
      pl.load();
    } else v.src = now.u;
    // (its sound goes by way of ours, or it couldn't come from somewhere)
    const K = window.AudioContext || window.webkitAudioContext;
    if (K) {
      C = C || new K();
      C.resume().catch(() => {});
      N = { src: C.createMediaElementSource(v), gain: C.createGain(), wide: C.createGain(), pan: C.createPanner() };
      Object.assign(N.pan, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 45, rolloffFactor: 1.6 });
      N.gain.gain.value = N.wide.gain.value = 0;
      N.src.connect(N.gain);
      N.gain.connect(N.pan);
      N.pan.connect(C.destination);
      N.src.connect(N.wide);
      N.wide.connect(C.destination);
      sound();
    }
    // (some browsers give nothing back here)
    Promise.resolve(v.play()).catch(e => e && e.name === "NotAllowedError" && (says = "Press anywhere to begin.")); // prettier-ignore
  };
  // what is on, for everybody: said by whoever is at home; a guest asks them
  // (mine: I gave the link myself, on this page. Never told from a name, for names come from others)
  const put = (u, by, mine = false) => {
    now = u ? { u, by } : null;
    ok = !!u && (mine || known(u));
    says = "";
    retry = 0;
    quit();
    if (ok && near(900)) play();
  };
  const share = () => TOGETHER.on() && !TOGETHER.visiting() && TOGETHER.send({ t: "screen", u: now ? now.u : "", by: now ? now.by : "" }); // prettier-ignore
  const give = t => {
    const u = clean(t);
    if (t && !u)
      return H.toast("That isn't a link this can open. It begins with https, or is VRCDN's rtspt.", "The big screen");
    if (u) ((S().mine = String(t).trim().slice(0, 400)), H.keep());
    if (TOGETHER.visiting()) return (TOGETHER.send({ t: "screen", u }), H.toast(u ? "Sent to whoever is at home." : "Asked to turn it off.", "The big screen")); // prettier-ignore
    put(u, "", true);
    share();
  };
  const make = () => {
    const m = new B3Mesh(),
      hx = b3.hex,
      box = (x, y, z, w, h, d, c, k = 0) => {
        const P = (a, b, e) => [x + (a * w) / 2, y + (b * h) / 2, z + (e * d) / 2];
        for (const [a, b, c1, d1] of [[P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)]]) m.quad(a, b, c1, d1, c, { kind: k }); // prettier-ignore
      };
    m.seed = b3.rnd(3);
    box(0, 0, -1.4, W + 3, TALL + 3, 2, hx(0x241f33));
    for (const s of [-1, 1]) {
      box(s * (W / 2 - 4), -TALL / 2 - 10, -2.4, 2.2, 24, 2.2, hx(0x4a3c5c));
      box(s * (W / 2 + 3.6), -2, -0.8, 4.6, 20, 3.4, hx(0x4a3c5c));
      for (const y of [-7, 0, 7]) box(s * (W / 2 + 3.6), y - 2, 1, 3, 3, 0.5, hx(0x201c30));
    }
    M = A.R.mesh(Float32Array.from(m.v), new Float32Array((m.v.length / 11) * 3));
    idle = document.createElement("canvas");
    idle.width = 512;
    idle.height = 288;
  };
  const card = () => {
    const t = now ? (ok ? says || "" : "From " + (now.by || "a friend") + ": open its menu to watch") : "Give it a link, and it plays"; // prettier-ignore
    if (idle.dataset.t === t) return;
    idle.dataset.t = t;
    idle.v = (idle.v || 0) + 1;
    const g = idle.getContext("2d");
    g.fillStyle = "#12182c";
    g.fillRect(0, 0, 512, 288);
    ["#e8a03c", "#e85c4c", "#c23f7e", "#5c6cd8", "#3c9c9c"].forEach((c, i) => ((g.fillStyle = c), g.fillRect(56 + i * 80, 70, 80, 90))); // prettier-ignore
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.font = "700 22px sans-serif";
    g.fillText(t, 256, 215, 480);
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      addEventListener("pointerdown", () => (C && C.resume().catch(() => {}), v && v.paused && v.play().catch(() => {}))); // prettier-ignore
    },
    tick: dt => {
      // (somebody has just come over: they are told what is on)
      if (now && TOGETHER.people.size > folk) share();
      folk = TOGETHER.people.size;
      if (!now) return;
      // (whoever sails away hears no more of it, and fetches nothing; and comes back to it)
      if (v && !near(1100)) return quit();
      if (!v && ok && near(900) && (retry -= dt) <= 0) play();
      if (!N || (late -= dt) > 0) return;
      late = 0.05;
      sound();
      const q = mouth(),
        a = A.st.yaw,
        m = A.st.me,
        l = C.listener,
        t = C.currentTime,
        to = (o, k, p) => o[k + "X"] && ["X", "Y", "Z"].forEach((x, i) => o[k + x].setTargetAtTime(p[i], t, 0.05));
      if (!q) return;
      to(N.pan, "position", q);
      if (l.forwardX) (to(l, "position", [m.x, m.y + (m.up || 0) + 13, m.z]), to(l, "forward", [-Math.sin(a), 0, -Math.cos(a)])); // prettier-ignore
      else (l.setPosition(m.x, m.y + 13, m.z), l.setOrientation(-Math.sin(a), 0, -Math.cos(a), 0, 1, 0), N.pan.setPosition(...q)); // prettier-ignore
    },
    scene: s => {
      s.screens = null;
      const L = screens().filter(q => away(q.c) < 700);
      if (!L.length) return;
      if (!M) make();
      const q = place();
      if (q && away(q.c) < 700) s.world = s.world.concat({ m: M, M: trs(q.c, Math.atan2(q.n[0], q.n[2])) });
      let cv = idle;
      if (v && v.readyState >= 2 && v.videoWidth && !v.paused) {
        cv = v;
        // (a new picture on the card only when there is one: thirty a second at the most, and one for all the screens)
        const t = performance.now();
        if (t - drawn > 32) ((drawn = t), n++);
      } else card();
      s.screens = L.map(q => {
        // (as wide as the film is; the rest stays dark)
        const k = cv === v ? v.videoWidth / v.videoHeight : q.w / q.tall,
          w = Math.min(q.w, q.tall * k),
          c = b3.add(q.c, b3.mul(q.n, 0.15));
        return { cv, v: cv === v ? n : idle.v, deep: true, M: new Float32Array([...b3.mul(q.r, w), 0, 0, w / k, 0, 0, ...q.n, 0, ...c, 1]) }; // prettier-ignore
      });
    },
    offer: o => {
      const q = !AWAY.on && place(),
        m = A.st.me;
      if (piece() || (q && Math.hypot(m.x - q.at[0], m.z - q.at[1]) < 34))
        o.deck = ["The big screen", () => H.show("screen")];
    },
    // from friends: i is whoever is over and asks, null whoever is at home and says
    heard: (m, name) => {
      const u = m.u ? clean(m.u) : "";
      if (m.u && !u) return;
      if (name !== null) {
        put(u, u ? name : "");
        share();
        H.toast(
          u ? "They have put something on the big screen on Loose End." : "They have turned the big screen off.",
          name,
        );
      } else if (!now || now.u !== u)
        put(
          u,
          u
            ? (typeof m.by === "string" && m.by.trim().slice(0, 16)) || (TOGETHER.people.get(0) || {}).who || "a friend"
            : "",
        );
    },
    // (for somebody who has just come over)
    tell: share,
    page: p => {
      const { el } = H,
        o = S(),
        btn = (t, f, c = "") => {
          const b = el("button", c, t);
          b.type = "button";
          b.onclick = f;
          return b;
        },
        again = () => H.show("screen"),
        i = el("input");
      Object.assign(i, { type: "url", placeholder: "https://… or rtspt://…", value: o.mine, maxLength: 400, spellcheck: false }); // prettier-ignore
      i.setAttribute("aria-label", "Link");
      i.className = "link";
      p.append(el("p", "", now ? (now.by ? now.by + " has put something on." : "It is on.") + (says ? " " + says : "") : "Nothing is on. Give it the link of a stream or a film, and it plays on every screen there is, for whoever is over as well.")); // prettier-ignore
      if (now && !ok) p.append(el("p", "dim", "It comes from " + new URL(now.u).hostname + ". Whoever keeps that place can see your address on the net, as with any page you open."), btn("Watch it", () => ((ok = true), play(), again()), "go")); // prettier-ignore
      const row = el("div", "row");
      row.append(btn("Put it on", () => (give(i.value), again()), "go"));
      if (now) row.append(btn("Turn it off", () => (give(""), again())));
      p.append(i, row);
      // (what one stands by, as large as one likes. A visitor leaves that to whoever lives here)
      const x = !TOGETHER.visiting() && piece();
      if (x) {
        const name = { r_screen: "This screen", r_decks: "These decks", r_speaker: "This speaker" }[x.name],
          size = el("label", "loudness"),
          g = el("input"),
          say = el("output", "", Math.round(x.size * 100) + "%");
        Object.assign(g, { type: "range", min: 0.4, max: x.name === "r_decks" ? 2 : 4, step: 0.1, value: x.size });
        g.oninput = () => (say.textContent = Math.round(g.value * 100) + "%");
        g.onchange = () => {
          const k = clamp(+g.value, 0.4, 4),
            t = A.st.props.indexOf(x);
          if (t < 0) return;
          A.st.props.splice(t, 1);
          A.place(x.name, x.x, x.z, k, x.yaw);
          H.sizes();
          again();
        };
        size.append(el("span", "", "How large"), g, say);
        p.append(el("h3", "", name), size);
      }
      const l = el("label", "loudness"),
        r = el("input"),
        out = el("output", "", Math.round(o.vol * 100) + "%");
      Object.assign(r, { type: "range", min: 0, max: 1, step: 0.05, value: o.vol });
      r.oninput = () => ((o.vol = clamp(+r.value, 0, 1)), (out.textContent = Math.round(o.vol * 100) + "%"), H.keep(), sound()); // prettier-ignore
      l.append(el("span", "", "How loud"), r, out);
      const how = el("div", "row");
      for (const [k, t] of [
        ["here", "Sound from the screen"],
        ["all", "Sound everywhere"],
      ]) {
        const b = btn(t, () => ((o.how = k), H.keep(), sound(), again()));
        b.setAttribute("aria-pressed", o.how === k);
        if (o.how === k) b.className = "go";
        how.append(b);
      }
      p.append(el("h3", "", "For you alone"), l, how, el("p", "dim", "VRCDN: either of the links on your Live page. Others: a film (mp4, webm) or a stream (.ts, .flv) that lets other pages have it. Everywhere means wherever you are about these isles, as long as Loose End isn't far.")); // prettier-ignore
    },
    get state() {
      return { now, ok, says, playing: !!(v && !v.paused && v.readyState >= 2), size: v ? [v.videoWidth, v.videoHeight] : null, at: v && v.currentTime }; // prettier-ignore
    },
    clean,
  };
})();
