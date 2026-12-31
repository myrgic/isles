// The isles together: up to four friends on the same six islands. One is at home and has the others to visit: the friends who live there, the visitors, the hour and what is put out are the host's, and everybody sees the same. Each brings their own journal, their own boat and their own line, and finds their own isles as they left them.
// Everybody has a link of their own to give away. While their door is open, whoever opens it lands on their isles. The browsers talk to each other directly (WebRTC), and there is no server of ours: free public relays (Nostr) introduce them, by way of Trystero (vendor/trystero.js), and public STUN servers help them through home routers. The relays see neither the link nor what is said. Behind some strict routers it doesn't get through. Nothing goes over the network before somebody opens their door or goes visiting.
// Whatever comes in is somebody else's word: every number is held to a range, every name is looked up in our own lists, text is cut short and only ever put in as text.
// For a script: TOGETHER.open() (the link), .visit(link), .end(). isles.js calls start, tick, scene, said; what this needs of it comes in start. Author: Cog.
"use strict";
const TOGETHER = (() => {
  const V = 18, // (since 18 a land out of a pack goes over for the visit: lands.js. Since 17 the host grants the seats in their boat. 16 brought somebody new, who is in the dev builds only)
    APP = "myrgic.com/isles/" + V + ENVIRONMENT.namespace,
    HOMEPAGE = "https://myrgic.com/isles/play/",
    MOST = 3,
    PATIENCE = 45000,
    EVERY = 0.1,
    DOZES = 4,
    // how long nothing is heard of somebody before they count as gone; and how long while the connection itself holds, for then it is only their page that is busy: going into Rince City can hold up a slow one longer than that
    DEAD = 9000,
    BUSY = 40000;
  // who introduces friends to each other: [] is eight of the public relays Trystero knows; the wss:// addresses of Nostr relays put here are used in their place, and nothing else has to change
  const RELAYS = [],
    runtimeTrace = globalThis.__ISLES_RUNTIME_TRACE__;
  let traceReliablePending = 0,
    traceFastPending = 0;
  let H = null,
    A = null,
    role = "",
    myId = 0,
    links = new Map(),
    people = new Map(),
    herd = new Map(),
    hour = "",
    hourAt = null,
    sendT = 0,
    putT = 0,
    putWas = "",
    roomWas = "",
    madeWas = "",
    madeT = -9,
    made = null,
    parts = null,
    coats = {}, // (what the host has changed on the islands of the game, till the message that it goes with is here)
    rooms = {}, // (and how they have furnished their houses)
    homeWas = "",
    cardWas = "",
    typed = false,
    clock = 0,
    hearing = false,
    trouble = "",
    room = null,
    door = "",
    going = null,
    asked = "",
    leaving = Promise.resolve(),
    // what goes between two of them, whoever is host: "bug" a battle, "duel" one with somebody an agent thinks for (minding.js), "row" a race, "trade" a swap, "gift" a critter given away, "city" a fight side by side in Rince City, "jam" what is asked of whoever leads the music (and what they say to everybody goes round without a `to`)
    PAIRS = {
      __proto__: null,
      bug: () => BUGS,
      duel: () => MINDING,
      row: () => REGATTA,
      trade: () => TRADE,
      gift: () => GIFT,
      city: () => RAID,
      jam: () => JAM,
    },
    boardSeq = 0,
    hostBoardEpoch = 0,
    pendingBoard = null,
    guestBoardToken = null,
    think = null; // (this page only thinks for somebody on their isles: {e, k, on(m), over()})
  const $ = i => document.getElementById(i),
    on = () => role !== "",
    visiting = () => role === "visitor";

  // ---- what comes in is checked
  const num = (v, lo, hi) => (typeof v === "number" && v >= lo && v <= hi ? v : null),
    FAR = B3_ISLES.FAR,
    PART = 4, // (the most islands in one message)
    FULL = 45000; // (and the most letters of them, for 64 KB get through: a map with something on every tile is 9.5 KB, and one of a huge island up to 30)
  // a list of islands as so many lists, each short enough for a message. used: letters of the first that are taken already
  const inParts = (L, used = 0) => {
    const out = [[]];
    let n = used;
    for (const i of L) {
      const k = JSON.stringify(i).length;
      // (the first may be left without any, if whoever lives there fills it)
      if (n && (out.at(-1).length >= PART || n + k > FULL)) {
        out.push([]);
        n = 0;
      }
      out.at(-1).push(i);
      n += k;
    }
    return out;
  };
  const whole = (v, lo, hi) => (Number.isInteger(v) ? num(v, lo, hi) : null);
  const text = (v, n) =>
    typeof v === "string"
      ? v
          .replace(/[\p{Cc}\p{Cf}]/gu, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, n)
      : "";
  // (somebody who lives here, or whom a player made)
  const somebody = n => known(H.words.names, n) || MADE.knows(n);
  const known = (L, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(L, k);
  // somebody's place: [x, z, y, yaw, amp, run, up, act]
  const placeIn = q => {
    if (!Array.isArray(q)) return null;
    const [x, z, y, w, a, r, u] = [
      num(q[0], -FAR, FAR),
      num(q[1], -FAR, FAR),
      num(q[2], -30, 130), // (as high as a dragon goes for a ring, and who is on her: LIM in dragon.js)
      num(q[3], -1e4, 1e4),
      num(q[4], 0, 1.2),
      num(q[5], 0, 1.2),
      num(q[6], 0, 40),
    ];
    return [x, z, y, w, a, r, u].includes(null) ? null : { x, z, y, w, a, r, u, k: known(ACTS, q[7]) ? q[7] : "" };
  };
  const r2 = v => Math.round(v * 100) / 100,
    placeOut = b => [
      r2(b.x),
      r2(b.z),
      // (how deep a swimmer is stands in `w`: a page that doesn't know of it takes nothing below -30)
      r2(Math.max(-29, b.y)),
      r2(b.yaw),
      r2(Math.min(1, b.amp)),
      r2(Math.min(1, b.run)),
      r2(b.up),
      b.stop ? "" : b.act || "",
    ];
  // a line in the water: [phase, x, z, fish, cm]
  const PHASES = ["cast", "wait", "bite", "reel", "show"],
    lineOut = L => (L ? [L.phase, r2(L.at[0]), r2(L.at[1]), L.f ? L.f.id : "", L.cm || 0] : 0);
  const lineIn = (b, q) => {
    if (!Array.isArray(q) || !PHASES.includes(q[0])) {
      b.fishing = null;
      return;
    }
    const x = num(q[1], -FAR, FAR),
      z = num(q[2], -FAR, FAR),
      f = H.words.fish.find(f => f.id === q[3]) || null;
    if (x === null || z === null || ((q[0] === "reel" || q[0] === "show") && !f)) {
      b.fishing = null;
      return;
    }
    const L = b.fishing || (b.fishing = { b, phase: "", t: 0, at: [x, z], live: {} });
    if (L.phase !== q[0]) {
      L.phase = q[0];
      L.t = 0;
    }
    L.at = [x, z];
    L.f = f;
    L.cm = num(q[4], 0, 500) || 20;
  };

  // ---- the way from one browser to another. A door is a room of Trystero's, named by the code in the link. Everybody in it is connected to everybody, and anybody with the link can be in it, so whoever says they are the host has to show it:
  // the code is the fingerprint of a key that only the host's browser holds. Whoever comes in knocks with a random number; the host answers ("in", or "full") and signs that number together with the certificates of both ends of the connection, so an answer can't be made up, kept, or passed on by somebody in between. The guest checks it and says "here", and all else goes through a Link, over that one connection
  const CODE = /^[a-km-np-z2-9]{24}$/,
    LETTERS = "abcdefghijkmnpqrstuvwxyz23456789",
    EC = { name: "ECDSA", namedCurve: "P-256" },
    SIGN = { name: "ECDSA", hash: "SHA-256" },
    hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, "0")).join(""),
    unhex = t => Uint8Array.from(t.match(/../g), h => parseInt(h, 16)),
    isHex = (t, n) => typeof t === "string" && t.length === 2 * n && /^[0-9a-f]+$/.test(t);
  const codeOf = async pub =>
      [...new Uint8Array(await crypto.subtle.digest("SHA-256", pub))]
        .slice(0, 24)
        .map(v => LETTERS[v & 31])
        .join(""),
    words = (...a) =>
      new TextEncoder().encode(["isles", V, ...(ENVIRONMENT.namespace ? [ENVIRONMENT.namespace] : []), ...a].join("|"));
  const linkTo = c =>
      (/^https?:$/.test(location.protocol) ? location.origin + location.pathname : HOMEPAGE) + "#visit=" + c,
    codeIn = t => {
      const m = /(?:^|#visit=)([a-z2-9]+)$/.exec(String(t).trim());
      if (!m || !CODE.test(m[1]))
        throw new Error(
          m && /#visit=[a-z2-9]{16}$/.test(t)
            ? "That link is from before the isles were made safer. Ask your friend for their new one."
            : "That isn't a link to somebody's isles. Copy all of it.",
        );
      if (!ENVIRONMENT.visitAllowed(t)) throw new Error(ENVIRONMENT.mismatch);
      return m[1];
    };
  // the connection to somebody and the certificates at its ends, ours and theirs. More than one at an end, and it can't be told which one holds: then none
  const ends = peer => {
    const i = room && room.r.getPeers()[peer],
      c = i && i.direct && i.connection;
    if (!c) return null;
    const f = d => {
        const L = new Set(
          [...((d && d.sdp) || "").matchAll(/^a=fingerprint:(.+?)\s*$/gim)].map(m => m[1].toUpperCase()),
        );
        return L.size === 1 ? [...L][0] : "";
      },
      ours = f(c.localDescription),
      theirs = f(c.remoteDescription);
    return ours && theirs ? { c, ours, theirs } : null;
  };
  // The trace wraps only app-level dispatch; no payload or peer identity goes into it.
  const sent = runtimeTrace
    ? (way, m, peer) => {
        runtimeTrace.count("sent");
        return way.send(m, { target: peer });
      }
    : (way, m, peer) => way.send(m, { target: peer });
  const sendFailed = () => {
    runtimeTrace?.count("sendFailed");
  };
  class Link {
    constructor(peer, visit, c) {
      this.peer = peer;
      this.visit = visit;
      this.c = c;
      this.id = 0;
      this.open = this.over = false;
      this.busy = new Set();
      this.heard = performance.now();
      this.last = Promise.resolve();
    }
    // (still the connection that was checked, and not another that took its name)
    same() {
      const i = room && room.r.getPeers()[this.peer];
      return !!i && i.connection === this.c;
    }
    // the certificates at both ends, the same for the two of us and for nobody in between (crew.js). "" if they can't be told
    get ends() {
      const e = this.same() && ends(this.peer);
      return e ? [e.ours, e.theirs].sort().join(" ") : "";
    }
    // fast: places, of which only the newest is worth anything, so none waits behind an older one of its kind; the rest arrives, and in order
    send(m, fast) {
      if (this.over || !room || !this.same()) return;
      const r = room;
      if (fast) {
        const k = [m.t, m.i, m.a, m.to, m.from].join();
        if (this.busy.has(k)) {
          runtimeTrace?.count("fastCoalesced");
          return;
        }
        this.busy.add(k);
        const traced = !!runtimeTrace?.active;
        if (traced) runtimeTrace.gauge("fastPending", ++traceFastPending);
        sent(r.way, m, this.peer)
          .catch(sendFailed)
          .finally(() => {
            this.busy.delete(k);
            if (traced) runtimeTrace.gauge("fastPending", --traceFastPending);
          });
        return;
      }
      const traced = !!runtimeTrace?.active,
        queuedAt = runtimeTrace?.now();
      if (traced) runtimeTrace.gauge("reliablePending", ++traceReliablePending);
      this.last = this.last
        .then(() => {
          if (!this.same()) return false;
          runtimeTrace?.measure("reliableQueue", queuedAt);
          return sent(r.way, m, this.peer);
        })
        .catch(sendFailed);
      if (traced) this.last = this.last.finally(() => runtimeTrace.gauge("reliablePending", --traceReliablePending));
    }
    begin() {
      this.open = true;
      let was = performance.now();
      this.timer = setInterval(() => {
        const now = performance.now();
        // (while this page was held up nothing could be heard: what came in is still waiting behind this)
        this.heard = Math.min(now, this.heard + Math.max(0, now - was - 2000));
        was = now;
        if (now - this.heard > (this.c.connectionState === "connected" ? BUSY : DEAD) || !this.same()) this.close();
        else this.send({ t: "still" });
      }, 2000);
      opened(this);
    }
    close() {
      if (this.over) return;
      this.over = true;
      clearInterval(this.timer);
      const was = this.open;
      this.open = false;
      closed(this, was);
    }
  }
  // for voices (voice.js): the room, and whose each connection is. The host knows; a guest knows the host's, and is told the others by them
  let vouched = [],
    vouches = "";
  const wire = () => {
    if (!room || !links.size || role === "mind") return null;
    const ids = new Map();
    if (role === "host") {
      for (const [i, l] of links) if (l.peer && !l.mind && !l.wait) ids.set(l.peer, i);
      const L = [...ids].map(([p, i]) => [i, p]),
        k = JSON.stringify(L);
      if (k !== vouches) ((vouches = k), all({ t: "voices", L }));
    } else {
      for (const [i, p] of vouched) if (i !== myId && p !== TRYSTERO.selfId) ids.set(p, i);
      const l = links.get(0);
      if (l && l.peer) ids.set(l.peer, 0);
    }
    return { r: room.r, ids };
  };
  const byPeer = p => [...links.values()].find(l => l.peer === p);
  const enter = (code, own) => {
    const r = TRYSTERO.joinRoom(
        {
          appId: APP,
          identity: "none",
          maxReceiveBytes: 65536,
          relayConfig: { ...(RELAYS.length ? { urls: RELAYS } : { redundancy: 8 }), warnOnRelayFailure: false },
        },
        code,
      ),
      way = r.makeAction("isles"),
      knocked = new Map(),
      due = new Map();
    room = { r, way, code };
    const mine = () => room && room.r === r,
      tell = (m, peer) => sent(way, m, peer).catch(sendFailed);
    // the host: somebody knocks. A seat is kept for them for a while, until they say they are here
    const answer = async (peer, n) => {
      const e = ends(peer);
      if (!e) return;
      const again = due.get(peer) === e.c,
        t = !again && links.size + due.size >= MOST ? "full" : "in";
      if (t === "in" && !again) {
        due.set(peer, e.c);
        setTimeout(() => {
          if (due.get(peer) === e.c) due.delete(peer);
        }, 15000);
      }
      const s = await crypto.subtle.sign(SIGN, own.key, words(t, code, n, e.ours, e.theirs));
      if (mine()) tell({ t, k: own.pub, s: hex(s) }, peer);
    };
    // the guest: is it the host who says so?
    const check = async (peer, m) => {
      const n = knocked.get(peer),
        e = ends(peer);
      if (!n || !e || !isHex(m.k, 65) || !isHex(m.s, 64) || (await codeOf(unhex(m.k))) !== code) return;
      const key = await crypto.subtle.importKey("raw", unhex(m.k), EC, false, ["verify"]);
      if (
        !(await crypto.subtle.verify(SIGN, key, unhex(m.s), words(m.t, code, n, e.theirs, e.ours))) ||
        !mine() ||
        !going
      )
        return;
      if (m.t === "full") {
        leave();
        sorry("There are three guests already. Try again when somebody has gone home.");
        return;
      }
      clearTimeout(going);
      going = null;
      const l = new Link(peer, true, e.c);
      l.last = tell({ t: "here" }, peer);
      l.begin();
    };
    const receive = (m, { peerId }) => {
      if (!mine() || !m || typeof m !== "object" || Array.isArray(m)) return;
      const l = byPeer(peerId);
      if (l) {
        if (!l.same()) return;
        l.heard = performance.now();
        if (!l.over)
          try {
            heard(l, m);
          } catch (e) {
            console.warn("isles together: a message was dropped", e);
          }
        return;
      }
      if (own) {
        if (m.t === "knock" && isHex(m.n, 16)) answer(peerId, m.n).catch(() => {});
        else if (m.t === "here" && due.has(peerId)) {
          const c = due.get(peerId),
            e = ends(peerId);
          due.delete(peerId);
          if (e && e.c === c) new Link(peerId, false, c).begin();
        }
      } else if (going && (m.t === "in" || m.t === "full")) check(peerId, m).catch(() => {});
    };
    way.onMessage(
      runtimeTrace
        ? (m, meta) => {
            runtimeTrace.heard();
            const at = runtimeTrace.now();
            try {
              return receive(m, meta);
            } finally {
              runtimeTrace.measure("receive", at);
            }
          }
        : receive,
    );
    // (a knock may come before the host can tell whose connection it is, and is then not answered: so knock again)
    const knock = peer => {
      let n = knocked.get(peer);
      if (!n) knocked.set(peer, (n = hex(crypto.getRandomValues(new Uint8Array(16)))));
      tell({ t: "knock", n }, peer);
    };
    if (!own) {
      const t = setInterval(() => {
        if (!mine() || !going) {
          clearInterval(t);
          return;
        }
        for (const [peer, i] of Object.entries(r.getPeers())) if (i.direct) knock(peer);
      }, 2500);
    }
    r.onPeerJoin(
      ({ peerId }) => {
        if (mine() && going) knock(peerId);
      },
      { replay: true },
    );
    r.onPeerLeave(({ peerId }) => {
      knocked.delete(peerId);
      due.delete(peerId);
      const l = mine() && byPeer(peerId);
      if (l) l.close();
    });
    r.onError(e => {
      if (!mine()) return;
      if (e.code === "peer-connect-failed" && !links.size) {
        trouble =
          "Found each other, but your routers won't let the two of you connect. A phone's hotspot on one side often helps.";
        redraw();
      } else if (e.code === "relay-failed" && !links.size) {
        trouble = "The public servers that introduce you can't be reached just now. Try again in a moment.";
        redraw();
      }
    });
  };
  // (a last word is given a moment to get away)
  const leave = () => {
      if (going) clearTimeout(going);
      going = null;
      door = "";
      const r = room;
      room = null;
      if (r) leaving = new Promise(ok => setTimeout(ok, 200)).then(() => r.r.leave()).catch(() => {});
      redraw();
    },
    sorry = t => {
      trouble = t;
      redraw();
    };
  const all = (m, fast, but) => {
    for (const l of links.values()) if (l !== but && !l.mind && !l.wait) l.send(m, fast);
  };

  // ---- who is here
  const KEY = SLOTS.at("isles.name");
  let who = "",
    script = false; // is it a script that speaks, and nobody's hands?
  try {
    who = text(localStorage.getItem(KEY) || "", 16);
  } catch (e) {}
  const myName = () => BOT.badge(who || H.cap(H.name(A.st.me.name))),
    named = v => {
      who = text(v, 16);
      try {
        SLOTS.put("isles.name", who);
      } catch (e) {}
      if (on()) all(hi());
    };
  // who I am, and what I look like if I am somebody I made
  const hi = () => ({ t: "hi", i: myId, n: myName(), l: ROOMS.line ? 1 : 0, c: MADE.of((cardWas = A.st.me.name)) });
  const person = (i, n) => {
    let p = people.get(i);
    if (!p) {
      LOG.write("friend", (n || "A friend") + " is here.");
      const el = document.createElement("div");
      el.className = "tag";
      el.style.visibility = "hidden";
      $("says").append(el);
      people.set(
        i,
        (p = {
          id: i,
          who: n || "A friend",
          b: null,
          q: null,
          line: false,
          room: null,
          place: "",
          told1: "",
          went: -9,
          ship: { kind: "rowboat", x: 0, z: 0, yaw: 0, v: 0, tr: 0, live: {}, to: null },
          on: -1,
          mate: null,
          el,
          at: clock,
          told: -9,
        }),
      );
    }
    if (n) p.who = n;
    p.el.textContent = p.who;
    return p;
  };
  const gone = (i, quiet) => {
    const p = people.get(i);
    if (!p) return;
    people.delete(i);
    LOG.write("friend", p.who + " is gone.");
    GUESTS.gone(i);
    CHESS.gone(i);
    TAG.gone(i);
    p.el.remove();
    if (role === "host") CARDS.left(i);
    H.hush(p.b);
    H.hush(p.mate);
    if (!quiet) H.toast("Their boat is a dot on the water already.", p.who + " went home");
  };
  const opened = l => {
    trouble = "";
    if (l.visit && think) {
      role = "mind";
      links.set(0, l);
      l.send({ t: "mind", e: think.e, k: think.k });
    } else if (l.visit) {
      away();
      links.set(0, l);
      l.send(hi());
    } else {
      role = "host";
      myId = 0;
      let i = 1;
      while (links.has(i)) i++;
      l.id = i;
      links.set(i, l);
      // (whoever lacks a pack that is needed here waits for it at the door: lend.js)
      l.wait = LEND.greet(l);
      if (!l.wait) welcome(l);
    }
    redraw();
  };
  const welcome = l => {
    l.send({
      t: "welcome",
      id: l.id,
      n: myName(),
      with: [...people.values()].map(p => [p.id, p.who, MADE.light(p.c)]),
    });
    for (const p of people.values()) if (p.c && p.c.model) l.send({ t: "who", c: p.c });
    l.send(GUESTS.crop());
    // (what is made comes first: what is put out, the rooms and who lives there may be on it)
    madeWas = putWas = roomWas = homeWas = "";
    putT = 0;
  };
  const closed = (l, was) => {
    if (!was || links.get(l.id) !== l) return;
    links.delete(l.id);
    if (role === "mind") {
      role = "";
      end();
      return;
    }
    if (l.mind) EIDOLONS.left(l);
    if (visiting()) {
      const c = asked;
      home("The connection went, and you're on your own isles again. Knocking at their door once more…");
      back(c);
      return;
    }
    FLEET.alone(l);
    gone(l.id);
    all({ t: "bye", i: l.id });
    if (!links.size) {
      role = "";
      H.only(new Set());
      MADE.home(true);
    }
    redraw();
  };
  // a visit that ended with nobody saying goodbye (a phone was put away for a moment, a train went into a tunnel) is taken up again, if their door is still open: three times in five minutes at the most, and never while the page is out of sight
  let tries = [];
  const back = c => {
    tries = tries.filter(t => clock - t < 300);
    if (!c || tries.length > 2) return;
    tries.push(clock);
    const knockAgain = async () => {
      if (document.hidden) {
        document.addEventListener("visibilitychange", knockAgain, { once: true });
        return;
      }
      if (on() || going || room || asked !== c) return;
      trouble = "";
      const t = (going = setTimeout(() => {
        if (on() || going !== t) return;
        leave();
        H.toast("Nobody answered. If their door is open, press Connect to try again.", null, "Home");
      }, PATIENCE));
      redraw();
      await leaving;
      if (going === t && !room) enter(c);
    };
    setTimeout(knockAgain, 1500);
  };
  // a visitor's own isles are put by while away, and brought out again after
  const away = () => {
      H.leaveHome();
      role = "visitor";
      CARDS.reset();
      ROOMS.reset();
    },
    home = why => {
      if (!on()) return;
      const was = visiting();
      // (before the land changes back: one comes out of wherever one is)
      if (was) AWAY.out();
      GUESTS.home();
      CHESS.reset();
      TAG.reset();
      laid = null;
      role = "";
      pendingBoard = null;
      guestBoardToken = null;
      for (const i of [...people.keys()]) gone(i, true);
      for (const l of [...links.values()]) l.over || (links.delete(l.id), l.close());
      links.clear();
      for (const b of herd.values()) unsign(b);
      herd.clear();
      hour = "";
      made = null;
      FLEET.alone();
      LEND.over();
      LANDS.over();
      MADE.home(!was);
      if (was) {
        H.comeHome();
        CARDS.reset();
        ROOMS.reset();
        leave();
      } else H.only(new Set());
      if (why) H.toast(why, "Home");
      redraw();
    };
  // (not let in: there is a pack I haven't got, and can't)
  const turned = why => {
    all({ t: "bye", i: myId });
    home();
    H.toast(why, "Home");
    sorry(why);
  };
  const end = () => {
    trouble = "";
    if (think) {
      const l = links.get(0),
        t = think;
      think = null;
      if (l) l.send({ t: "bye" });
      t.over();
    }
    if (links.size) {
      for (const l of links.values()) if (l.mind) EIDOLONS.left(l);
      all({ t: "bye", i: myId });
      const L = [...links.values()],
        v = visiting();
      links.clear();
      for (const l of L) {
        l.over = true;
        clearInterval(l.timer);
      }
      home(v ? "Everything is where you left it." : "");
    }
    leave();
  };

  // ---- what is said between them
  const heard = (l, m) => {
    if (role === "mind") {
      if (m.t === "bye") l.close();
      else if (think) think.on(m);
    } else if (role === "host") {
      const i = l.id;
      // (an agent that comes to think for somebody who lives here is no guest: it has no body of its own, and is told nothing but what its seat tells it)
      if (m.t === "mind" && !people.has(i)) {
        l.mind = true;
        l.wait = false;
      }
      if (l.mind) {
        if (m.t === "bye") l.close();
        else EIDOLONS.mind(l, m);
      } else if (LEND.asked(l, m)) {
        if (l.wait && l.ready) {
          l.wait = false;
          welcome(l);
          if (l.hi) heard(l, l.hi);
        }
      } else if (l.wait) {
        if (m.t === "hi") l.hi = m;
        else if (m.t === "bye") l.close();
      } else if (LANDS.asked(l, m, m.t === "land" ? MADE.ours().isles : [])) return;
      else if (m.t === "hi") {
        const n = text(m.n, 16) || "A friend",
          is = people.has(i),
          p = person(i, n);
        p.line = m.l === 1;
        p.c = MADE.meet(m.c);
        all({ t: "hi", i, n, c: p.c }, false, l);
        if (!is) H.toast("Walking up the dock now.", n + " is here");
        news();
      } else if (m.t === "board_host" && people.has(i)) {
        const p = people.get(i),
          n = whole(m.n, 1, 1e9);
        if (n !== null) {
          const ok = grantHost(p, n);
          l.send({ t: "board_result", n, ok: ok ? 1 : 0, vessel: ok ? p.boardVessel : null });
        }
      } else if (m.t === "board_cancel" && people.has(i)) {
        const p = people.get(i);
        if (p.on !== 0 && m.n === p.boardNonce) {
          p.boardUntil = 0;
          p.boardNonce = null;
        }
      } else if (m.t === "p" && people.has(i)) {
        const p = people.get(i),
          wasAboard = p.on === 0;
        // A guest cannot claim a place on the host’s boat just by saying they are aboard.
        if (Number.isFinite(m.c) && m.c < (p.boardClock ?? -Infinity)) m.o = p.on;
        else {
          if (Number.isFinite(m.c)) p.boardClock = m.c;
          if (
            m.o === 0 &&
            (!hostCaptains() || m.bn !== p.boardNonce || p.boardNonce == null || !(p.on === 0 || consumeHost(p, m)))
          ) {
            m.o = -1;
            if (m.bn === p.boardNonce) clearBoard(p);
            l.send({ t: "board_result", n: 0, token: m.bn, ok: 0 });
          }
          if (p.on === 0 && m.o !== 0) {
            p.boardUntil = 0;
            p.boardNonce = null;
          }
        }
        m.i = i;
        hears(m);
        if (!wasAboard && p.on === 0) l.send({ t: "board_confirm", n: p.boardNonce });
        all(
          {
            t: "p",
            i,
            q: m.q,
            n: m.n,
            o: m.o,
            s: m.s,
            l: m.l,
            d: m.d,
            e: m.e,
            w: m.w,
            a: m.a,
            g: m.g,
            r: m.r,
            h: m.h,
            c: m.c,
            u: m.u,
          },
          true,
          l,
        );
      } else if (m.t === "say" && people.has(i)) {
        const p = people.get(i);
        if (clock - p.told < 0.35) return;
        p.told = clock;
        const x = text(m.x, 120);
        if (!x) return;
        speaks(p.b, x, !!m.b, m.c === 1 && p.who, p);
        if (m.c === 1) ROOMS.passOn(p, x);
        all({ t: "say", i, x, b: m.b ? 1 : 0, c: m.c === 1 ? 1 : 0 }, false, l);
      } else if (m.t === "card" && people.has(i)) CARDS.heard(i, m, people.get(i).who);
      else if (m.t === "jam" && m.to === undefined && people.has(i)) {
        JAM.heard(i, m);
        all(Object.assign({}, m, { i, from: undefined }), false, l); // (from: only what is for one person has it, and only we say it)
      } else if (PAIRS[m.t] && people.has(i)) {
        // (to me, or to somebody else who is over: passed on, with the name of whoever it is from)
        const to = whole(m.to, 0, MOST);
        if (to === 0) PAIRS[m.t]().heard(i, m);
        else if (to !== null && to !== i && people.has(to) && links.has(to))
          links
            .get(to)
            .send(
              Object.assign({}, m, { from: i }),
              (m.t === "city" && (m.a === "me" || m.a === "mobs")) ||
                (m.t === "jam" && (m.a === "ping" || m.a === "pong")),
            );
      } else if (m.t === "hello") {
        const b = A.st.herd.find(b => b.id === m.h),
          p = people.get(i);
        // (while I am somewhere else my isles stand still)
        if (b && !AWAY.on && !p.place && p && p.b && Math.hypot(b.x - p.b.x, b.z - p.b.z) < 60) H.greet(b, p.b);
      } else if (m.t === "do" && people.has(i)) GUESTS.asked(i, m);
      else if (m.t === "chess" && people.has(i)) CHESS.heard(i, m);
      else if (m.t === "tag" && people.has(i)) TAG.heard(i, m);
      else if (m.t === "score" && people.has(i)) GAMES.heard(i, m);
      else if (m.t === "boats" && people.has(i)) TRAFFIC.heard(m);
      else if (m.t === "sail" && people.has(i)) {
        SAILRACE.heard(i, m);
        all(Object.assign({}, m, { i }), false, l);
      } else if ((m.t === "smoke" || m.t === "wild") && people.has(i)) {
        // (round the fire, and what is out there to catch: for everybody)
        if (m.t === "wild") BUGS.shared(i, m);
        else GREEN.smoked(i, m);
        all(Object.assign({}, m, { i }), false, l);
      } else if (m.t === "screen" && people.has(i)) {
        if (GUESTS.may) SCREEN.heard(m, people.get(i).who);
      } else if (m.t === "hush" && people.has(i)) {
        if (LURK.heard(m)) all(m, false, l);
      } else if (COURIER.heard(m, (people.get(i) || {}).who || "A friend", l, false)) return;
      else if (m.t === "home") FLEET.take(m, (people.get(i) || {}).who, l);
      else if (FLEET.heard(m, (people.get(i) || {}).who || "A friend", l)) return;
      else if (m.t === "bye") l.close();
    } else if (visiting()) {
      if (LEND.heard(m, { send: q => l.send(q), home: turned }) || LANDS.heard(m, q => l.send(q))) return;
      if (m.t === "welcome") {
        myId = whole(m.id, 1, MOST) || 1;
        const n = text(m.n, 16) || "A friend";
        person(0, n);
        if (Array.isArray(m.with))
          for (const q of m.with.slice(0, MOST))
            if (Array.isArray(q) && whole(q[0], 1, MOST) !== null && q[0] !== myId) {
              person(q[0], text(q[1], 16));
              MADE.meet(q[2]);
            }
        H.toast("Everything here is theirs, and you're welcome to all of it.", "On " + n + "'s isles");
        for (const q of FLEET.hello(l)) l.send(q);
        redraw();
      } else if (m.t === "hi" && whole(m.i, 0, MOST) !== null && m.i !== myId) {
        person(m.i, text(m.n, 16) || "A friend");
        MADE.meet(m.c);
        news();
      } else if (m.t === "board_confirm") {
        if (m.n === guestBoardToken) H.confirmGuestBoard();
      } else if (m.t === "board_result") {
        if (m.n === 0 && m.ok === 0 && m.token === guestBoardToken) {
          guestBoardToken = null;
          H.rejectGuestBoard();
        } else if (pendingBoard && m.n === pendingBoard.n) {
          const p = people.get(0),
            time = pendingBoard.until;
          pendingBoard = null;
          if (
            m.ok !== 1 ||
            time < clock ||
            !m.vessel ||
            !Number.isFinite(m.vessel.x) ||
            !Number.isFinite(m.vessel.z) ||
            !H.boardGuest(p, m.vessel)
          ) {
            l.send({ t: "board_cancel", n: m.n });
            H.toast("The captain has no seat for you now.", "Boat");
          } else guestBoardToken = m.n;
        }
      } else if (m.t === "p") hears(m);
      else if (m.t === "h") lives(m);
      else if (m.t === "who") MADE.meet(m.c);
      else if (m.t === "coat") {
        if (Object.keys(coats).length < 12) coats[text(m.i, 12)] = m.q;
      } else if (m.t === "decor") {
        if (Object.keys(rooms).length < 40) rooms[text(m.i, 16)] = m.q;
      } else if (m.t === "made") {
        // (it comes in parts, for a message has a most)
        if (m.part > 0 && parts) parts.isles.push(...(Array.isArray(m.isles) ? m.isles.slice(0, PART) : []));
        else parts = Object.assign({}, m, { isles: Array.isArray(m.isles) ? m.isles.slice(0, PART) : [] });
        if (m.more === 1 && parts.isles.length < 64) return;
        made = Object.assign(parts, { ours: coats, rooms });
        parts = null;
        coats = {};
        rooms = {};
        settle();
      } else if (m.t === "trust" || m.t === "crop") GUESTS.told(m);
      else if (m.t === "chess") CHESS.told(m);
      else if (m.t === "voices")
        vouched = Array.isArray(m.L) ? m.L.filter(q => Array.isArray(q) && whole(q[0], 1, MOST) !== null && typeof q[1] === "string" && q[1].length < 80).slice(0, MOST) : []; // prettier-ignore
      else if (m.t === "tag") TAG.told(m);
      else if (m.t === "score") GAMES.told(m);
      else if (m.t === "smoke") GREEN.smoked(whole(m.i, 0, MOST) || 0, m);
      else if (m.t === "wild") BUGS.shared(whole(m.i, 0, MOST) || 0, m);
      else if (m.t === "sail") SAILRACE.heard(whole(m.i, 0, MOST) || 0, m);
      else if (m.t === "boats") TRAFFIC.heard(m);
      else if (m.t === "screen") SCREEN.heard(m, null);
      else if (m.t === "hush") LURK.heard(m);
      else if (COURIER.heard(m, (people.get(0) || {}).who || "A friend", l, true)) return;
      else if (m.t === "home") FLEET.take(m, (people.get(0) || {}).who, l);
      else if (FLEET.heard(m, (people.get(0) || {}).who || "A friend", l, true)) return;
      else if (m.t === "rooms" || m.t === "irc") ROOMS.told(m);
      else if (m.t === "table") CARDS.told(m.T);
      else if (m.t === "jam" && m.from === undefined) JAM.heard(whole(m.i, 0, MOST) || 0, m);
      else if (PAIRS[m.t]) {
        const i = whole(m.from, 0, MOST);
        if (i !== null && i !== myId) PAIRS[m.t]().heard(i, m);
      } else if (m.t === "put") {
        laid = Array.isArray(m.L)
          ? m.L.slice(0, 80 + FLEET.MOST.laid * FLEET.MOST.put).filter(
              p =>
                Array.isArray(p) &&
                H.words.things.some(t => t.id === p[0]) &&
                num(p[1], -FAR, FAR) !== null &&
                num(p[2], -FAR, FAR) !== null &&
                num(p[3], 0.1, 4) !== null &&
                num(p[4], -1e4, 1e4) !== null,
            )
          : [];
        lays();
      } else if (m.t === "say") {
        const x = text(m.x, 200),
          p = people.get(m.i),
          b = m.h !== undefined ? herd.get(m.h) : p ? (m.m ? p.mate : p.b) : null;
        if (x && b) speaks(b, x, !!m.b, m.c === 1 && p && p.who, p);
      } else if (m.t === "bye") {
        if (m.i === 0) home("They have gone in for the night.");
        else {
          gone(m.i);
          news();
        }
      }
    }
  };
  // the host's islands and characters. Land takes a moment to lay out, so not more often than every few seconds, whatever is sent
  const lays = () => {
    if (!laid || AWAY.on) return;
    H.lay(laid);
    laid = null;
  };
  const settle = (dt = 0) => {
    if (AWAY.on || !made || clock - madeT < 4) return;
    // (a land of theirs that I haven't got comes over first)
    const l = links.get(0);
    if (l && !LANDS.ready(made.isles, q => l.send(q), dt)) return;
    madeT = clock;
    const m = made;
    made = null;
    MADE.visit(m);
  };
  // who: whoever typed it, if somebody did
  const speaks = (b, x, bang, who, p) => {
    if (!b) return;
    // (from somewhere else than where I am: what somebody typed is still for me, and the rest is not heard)
    if (p ? !here(p) : AWAY.on) {
      if (!who) return;
      note(b, x, who);
      H.toast(x, who + ", " + whereabouts(p));
      return;
    }
    note(b, x, who);
    if (who && AWAY.id === "city") MMO.heard(who, x);
    hearing = true;
    try {
      H.say(b, x, undefined, bang, who);
    } finally {
      hearing = false;
    }
  };
  // for the log: what people typed, and agents had to say, is one kind, and the chatter of those who live here another
  const note = (b, x, who) => {
    const mind = !!b.sign || (!!b.held && !!SEAT.get(b.name));
    LOG.write(who || mind ? "chat" : "talk", x, { who: who || H.cap(H.name(b.name)) + (mind ? " (agent)" : "") });
  };
  const said = (b, x, bang) => {
    if (hearing) return;
    note(b, x, typed && myName());
    if (!on()) return;
    const m = { t: "say", x, b: bang ? 1 : 0 };
    if (typed) m.c = 1;
    if (b === A.st.me) m.i = myId;
    else if (AWAY.on) return;
    else if (visiting()) return;
    else m.h = b.id;
    all(m);
  };
  // the places one goes to from the isles (away.js): each of us is on the isles or in one of them, and sees those who are in the same one. "" is the isles
  const here = p => (p.place || "") === AWAY.id,
    whereabouts = p => (p.place ? "in " + AWAY.place(p.place).NAME.replace("The", "the") : "on the isles"),
    // who lives on these isles, also while I am somewhere else and they are laid by
    home1 = () => (AWAY.on ? AWAY.kept.herd : A.st.herd);
  let laid = null; // (what the host put out while I was in there: laid down when I am back)
  const goes = (p, id) => {
    p.place = id;
    if (p.b) {
      H.hush(p.b);
      p.b.live = {};
      [p.b.x, p.b.y, p.b.z] = [p.q.x, p.q.y, p.q.z];
    }
    news();
  };
  // (once in a while and not each time, for somebody who goes in and out all the time; but where they are in the end is said)
  const tells = p => {
    if (p.told1 === p.place || clock - p.went < 5) return;
    p.went = clock;
    p.told1 = p.place;
    LOG.write("friend", p.who + " is " + whereabouts(p) + ".");
    if (!here(p))
      H.toast(p.place ? "Under Connect you can go there too." : "Back again.", p.who + " is " + whereabouts(p));
  };
  // where a friend is: {q: place, n: who they walk as, o: whose boat they are in (-1: none), s: their boat, l: their line, a: the place away from the isles they are in}
  const hears = m => {
    const p = people.get(m.i),
      q = placeIn(m.q);
    if (!p || !q || m.i === myId || !somebody(m.n)) return;
    p.at = clock;
    if (!p.b || p.b.name !== m.n) {
      const b = A.being(m.n, q.x, q.z);
      if (!b) return;
      if (p.b) H.hush(p.b);
      b.live = {};
      b.y = q.y;
      b.yaw = q.w;
      p.b = b;
      news();
    }
    p.q = q;
    if (p.b) noted(p.b, q, m.i, m.c);
    ABYSS.heard(m.u);
    const place = AWAY.place(m.a) ? m.a : "";
    if (place !== p.place) goes(p, place);
    p.on = whole(m.o, -1, MOST) === null ? -1 : m.o;
    lineIn(p.b, m.l);
    WYRM.seen(p, m.d);
    p.spot = DECK.seen(m.e);
    p.swim = SWIM.seen(m.w);
    p.pet = BUGS.theirs(m.g);
    p.ferry = FERRY.seen(m.r);
    p.vr = HEADSET.seen(m.h);
    if (Array.isArray(m.s)) {
      const s = [
        num(m.s[0], -FAR, FAR),
        num(m.s[1], -FAR, FAR),
        num(m.s[2], -1e4, 1e4),
        num(m.s[3], -3, 3),
        num(m.s[4], -200, 200),
      ];
      if (!s.includes(null)) {
        const first = !p.ship.to;
        p.ship.to = s;
        const k = known(H.ships, m.s[6]) ? m.s[6] : "rowboat";
        if (k !== p.ship.kind) {
          p.ship.kind = k;
          p.ship.live = {};
        }
        if (m.s[7] !== p.ship.looks) ((p.ship.looks = m.s[7]), (p.ship.look = BOATS.read(m.s[7])));
        BOATS.heard(p.ship, m.s[8]);
        if (first) [p.ship.x, p.ship.z, p.ship.yaw] = s;
      }
      const n = m.s[5];
      if (!somebody(n)) {
        if (p.mate) {
          H.hush(p.mate);
          p.mate = null;
        }
      } else if (!p.mate || p.mate.name !== n) {
        H.hush(p.mate);
        p.mate = A.being(n, q.x, q.z);
        p.mate.live = {};
      }
    }
  };
  const unsign = b => {
    if (b.sign) b.sign.remove();
    b.sign = null;
  };
  // the host's friends and visitors, for those who are visiting
  const lives = m => {
    hour = ["day", "eve", "dusk", "night"].includes(m.d) ? m.d : "";
    // (the hour itself, from whoever says it: the light here goes with the light there)
    hourAt = Number.isFinite(m.h) && m.h >= 0 && m.h < 24 ? m.h : null;
    if (!Array.isArray(m.L)) return;
    const seen = new Set();
    for (const e of m.L.slice(0, 24)) {
      if (!Array.isArray(e) || whole(e[0], 0, 1e9) === null) continue;
      const q = placeIn(e[3]),
        guest = e[2] ? H.words.guests.find(g => g.id === e[1]) : null;
      if (!q || !(guest || somebody(e[1]))) continue;
      let b = herd.get(e[0]);
      if (b && b.name !== e[1]) {
        H.drop(b);
        b = null;
      }
      if (!b) {
        b = A.being(e[1], q.x, q.z);
        if (!b) continue;
        b.live = {};
        b.y = q.y;
        b.yaw = q.w;
        if (guest) {
          b.guest = guest;
          b.r = Math.min(b.r, 4);
        } else b.r = 1.8;
        herd.set(e[0], b);
        home1().push(b);
      }
      b.q = q;
      b.hostBerth = whole(e[6], 0, 23);
      if (b.hostBerth === null) b.deck = null;
      noted(b, q, -1, m.c);
      b.isle = H.isles.at(q.x, q.z, 1.8) || H.isles.L[0];
      lineIn(b, e[4]);
      // (an agent thinks for this one, and everybody can see that)
      if (e[5] === 1 && !b.sign) {
        b.sign = H.el("div", "tag", H.cap(H.name(b.name)) + " (agent)");
        b.sign.style.visibility = "hidden";
        $("says").append(b.sign);
      } else if (e[5] !== 1) unsign(b);
      seen.add(e[0]);
    }
    for (const [i, b] of herd)
      if (!seen.has(i)) {
        unsign(b);
        H.drop(b);
        herd.delete(i);
      }
  };

  // ---- a moment. Whoever is somewhere else is moved smoothly to where they were last heard to be, and his feet go as far as he does
  // What is heard comes in steps, and not at even times: going after the last of it he would run on and hold back ten times a second. So he is shown a moment later than he is, between two places he has truly been, and goes at the pace he went. Each step says when it was, by the clock of whoever sent it; how far that is from mine is learnt little by little
  const LATE = 0.2,
    apart = new Map(),
    noted = (b, q, i, c) => {
      const L = (b.steps = b.steps || []),
        o = L[L.length - 1];
      let t = clock;
      if (Number.isFinite(c)) {
        const d = clock - c,
          was = apart.get(i);
        apart.set(i, was === undefined || Math.abs(d - was) > 0.6 ? d : was + (d - was) * 0.06);
        t = c + apart.get(i);
      }
      if (o && (t <= o.t || t - o.t > 1.5)) L.length = 0;
      L.push({ t, q });
      if (L.length > 8) L.shift();
    };
  const between = (b, q) => {
    const L = b.steps,
      t = clock - LATE;
    if (!L || L.length < 2 || t < L[0].t) return q;
    let i = L.length - 1;
    while (i > 0 && L[i].t > t) i--;
    const a = L[i].q;
    if (i === L.length - 1) {
      // (nothing new yet: on as he went, for a moment)
      const o = L[i - 1],
        k = Math.min(0.15, t - L[i].t) / Math.max(0.03, L[i].t - o.t);
      if (t - L[i].t > 0.4 || Math.hypot(a.x - o.q.x, a.z - o.q.z) > 25) return q;
      return Object.assign({}, a, { x: a.x + (a.x - o.q.x) * k, z: a.z + (a.z - o.q.z) * k });
    }
    const c = L[i + 1].q,
      k = (t - L[i].t) / (L[i + 1].t - L[i].t);
    if (Math.hypot(c.x - a.x, c.z - a.z) > 40) return c;
    return Object.assign({}, c, { x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k, z: a.z + (c.z - a.z) * k, w: a.w + A.turn(c.w - a.w) * k }); // prettier-ignore
  };
  const follow = (b, last, dt) => {
    const q = between(b, last),
      k = 1 - Math.exp(-dt * 24),
      far = Math.hypot(q.x - b.x, q.z - b.z);
    if (far > 40) {
      b.x = q.x;
      b.z = q.z;
      b.y = q.y;
      b.yaw = q.w;
      b.live = {};
    } else {
      b.x += (q.x - b.x) * k;
      b.z += (q.z - b.z) * k;
      b.y += (q.y - b.y) * k;
      A.tread(b, far * k, dt);
    }
    stand(b, q, dt);
  };
  const stand = (b, q, dt) => {
    const k = 1 - Math.exp(-dt * 9);
    b.yaw += A.turn(q.w - b.yaw) * k;
    b.want = b.yaw;
    b.amp += (q.a - b.amp) * k;
    b.run += (q.r - b.run) * k;
    b.up += (q.u - b.up) * Math.min(1, k * 2);
    if (b.up < 0.05) b.up = 0;
    if (q.k && (b.act !== q.k || b.stop)) {
      b.act = q.k;
      b.stop = false;
    } else if (!q.k && b.act) b.stop = true;
    b.actK = A.clamp(b.actK + (b.act && !b.stop ? dt * 2.6 : -dt * 4.5), 0, 1);
    if (b.actK === 0 && b.stop) {
      b.act = "";
      b.stop = false;
    }
  };
  const boat = i => {
    if (i === myId) return H.boat;
    const p = people.get(i);
    return p && p.ship.to ? p.ship : null;
  };
  const tick1 = dt => {
    clock += dt;
    if (!on() || role === "mind") return;
    if (visiting() && pendingBoard && pendingBoard.until < clock) {
      const n = pendingBoard.n;
      pendingBoard = null;
      const l = links.get(0);
      if (l) l.send({ t: "board_cancel", n });
      H.toast("The captain did not answer.", "Boat");
    }
    if (role === "host") {
      for (const p of people.values()) {
        if (!hostCaptains() || (p.on !== 0 && p.boardUntil > clock && !vesselStill(p))) clearBoard(p);
      }
      placeCrew();
    }
    if (visiting()) {
      settle(dt);
      lays();
    } else
      for (const l of [...links.values()])
        if (l.wait && (l.since += dt) > LEND.WAIT) {
          l.send({ t: "bye", i: 0 });
          l.close();
        }
    if (A.st.me.name !== cardWas) all(hi());
    for (const p of people.values()) {
      tells(p);
      const s = p.ship;
      if (s.to) {
        const k = 1 - Math.exp(-dt * 7),
          [x, z, w, tr, v] = s.to;
        if (Math.hypot(x - s.x, z - s.z) > 60) {
          s.x = x;
          s.z = z;
          s.yaw = w;
        }
        s.x += (x - s.x) * k;
        s.z += (z - s.z) * k;
        s.yaw += A.turn(w - s.yaw) * k;
        s.tr = tr;
        s.v = v;
      }
      WYRM.follow(p, dt);
      const b = p.b;
      if (!b) continue;
      const o = p.on >= 0 && !p.place ? boat(p.on) : null;
      if (b.fishing) b.fishing.t += dt;
      if (o) {
        H.sit(b, o, p.on === p.id ? 0 : 1 + berth(p.id, p.on), !!b.fishing && !p.spot, p.spot);
        stand(b, Object.assign({}, p.q, { w: b.yaw, u: 0 }), dt);
      } else {
        b.deck = null;
        follow(b, p.q, dt);
        SWIM.show(p, dt);
        if (here(p)) BUGS.trail(p, dt);
      }
      if (p.mate) {
        H.sit(p.mate, s, 1, false);
        stand(p.mate, { w: p.mate.yaw, a: 0, r: 0, u: 0, k: H.ships[s.kind].seats[0][3] }, dt);
      }
      const sleepy = clock - p.at > DOZES;
      if (p.sleepy !== sleepy) {
        p.sleepy = sleepy;
        p.el.textContent = p.who + (sleepy ? " (looked away)" : "");
      }
    }
    if (visiting())
      for (const b of herd.values()) {
        if (b.fishing) b.fishing.t += dt;
        const ship = boat(0);
        if (ship && b.hostBerth !== null && b.hostBerth < H.ships[ship.kind].seats.length) {
          H.sit(b, ship, 1 + b.hostBerth, false);
          stand(b, Object.assign({}, b.q, { w: b.yaw, u: 0 }), dt);
        } else {
          b.deck = null;
          follow(b, b.q, dt);
        }
        if (b.guest && !AWAY.on && !H.g.aboard && !SWIM.on && Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z) < 40)
          H.met(b);
      }
    else H.only(new Set([...people.values()].map(p => p.b && p.b.name)));
    if ((sendT -= dt) < 0) {
      sendT = EVERY;
      const g = H.g,
        m = A.st.me,
        s = H.boat;
      all(
        {
          t: "p",
          i: myId,
          q: placeOut(m),
          n: m.name,
          // (in the cabin of a ship one is aboard her still: or whoever came along would be put off)
          o: g.aboard || CABIN.aboard ? (g.riding === null ? myId : g.riding) : -1,
          bn: visiting() && g.riding === 0 ? guestBoardToken : null,
          s: [
            r2(s.x),
            r2(s.z),
            r2(s.yaw),
            r2(s.tr),
            r2(s.v),
            role !== "host" && g.mate ? g.mate.name : 0,
            s.kind,
            BOATS.code(s),
            s.fired || 0,
          ],
          l: lineOut(g.line),
          d: WYRM.place(),
          e: DECK.place(),
          w: SWIM.place(),
          a: AWAY.id || undefined,
          // (who walks beside me, and the captain's boat, if I am in it)
          g: BUGS.beside(),
          r: FERRY.place(),
          // (the turtle I hold on to)
          u: ABYSS.place(),
          // (my head and my hands, with a headset on)
          h: HEADSET.place(),
          // (when that was, by my clock)
          c: r2(clock),
        },
        true,
      );
      if (role === "host")
        all(
          {
            t: "h",
            c: r2(clock),
            d: AWAY.on ? H.tod() : g.tod,
            h: HOURS.now === null ? undefined : r2(HOURS.now),
            // (while I am somewhere else they stand where they are, but for those a friend who came meanwhile walks as)
            L: [...H.g.crew, ...home1()]
              .filter(b => !AWAY.on || b.guest || b.held || ![...people.values()].some(p => p.b && p.b.name === b.name))
              .map(b => [
                b.id,
                b.name,
                b.guest ? 1 : 0,
                placeOut(AWAY.on ? Object.assign({}, b, { amp: 0, run: 0 }) : b),
                lineOut(b.fishing),
                b.held ? 1 : 0,
                H.g.crew.includes(b) ? b.berth : null,
              ]),
          },
          true,
        );
    }
    if (role === "host" && (putT -= dt) < 0) {
      putT = 0.5;
      const M = MADE.ours(),
        k = JSON.stringify(M);
      if (k !== madeWas) {
        madeWas = k;
        // (what is too long for one message arrives nowhere, so whoever has a model of their own goes in one by themselves)
        for (const c of M.folk) if (c.model) all({ t: "who", c });
        // (and so does each island of the game that is other than it was)
        for (const i in M.ours) all({ t: "coat", i, q: M.ours[i] });
        for (const i in M.rooms) all({ t: "decor", i, q: M.rooms[i] });
        const folk = M.folk.map(MADE.light);
        inParts(M.isles, JSON.stringify(folk).length).forEach((isles, part, L) =>
          all({
            t: "made",
            isles,
            folk: part ? undefined : folk,
            home: M.home,
            part,
            more: part < L.length - 1 ? 1 : 0,
          }),
        );
      }
      // (my home, for them to take along)
      const Q = FLEET.mine(),
        h = JSON.stringify(Q);
      if (h !== homeWas) {
        homeWas = h;
        if (Q) all(Q);
      }
      for (const l of links.values())
        if (!l.mind && !l.wait) for (const m of [...FLEET.news(l), ...COURIER.news(l)]) l.send(m);
      const L = [...(AWAY.on ? H.S.put : H.put()), ...FLEET.things()],
        s = JSON.stringify(L);
      if (s !== putWas) {
        putWas = s;
        all({ t: "put", L });
      }
      const R = ROOMS.hosts(),
        q = JSON.stringify(R);
      if (q !== roomWas && (R || roomWas)) {
        roomWas = q;
        all({ t: "rooms", L: R });
      }
    }
  };
  const tick = runtimeTrace
    ? dt => {
        const at = runtimeTrace.now();
        try {
          return tick1(dt);
        } finally {
          runtimeTrace.measure("togetherTick", at);
        }
      }
    : tick1;
  if (runtimeTrace)
    runtimeTrace.network(() => ({
      role,
      reliablePending: traceReliablePending,
      fastPending: traceFastPending,
      peers: [...links.values()].filter(l => l.open && !l.over).map(l => l.c),
    }));
  // whoever has a headset on: their head turns and their hands go where they are over there (before GRIP.tick, which gives them to the body)
  const limbs = () => {
    for (const p of people.values()) if (p.b) HEADSET.pose(p.b, here(p) ? p.vr : null);
  };
  // what there is to draw of them: bodies, boats, and the lines they fish with
  const scene = (s, out) => {
    const m = A.st.me,
      near = (x, z) => Math.hypot(x - m.x, z - m.z) < 280,
      lines = [];
    for (const p of people.values()) {
      const far = A.afar(H.ships[p.ship.kind].room ? 2200 : 800);
      if (!AWAY.on && p.ship.to && Math.hypot(p.ship.x - m.x, p.ship.z - m.z) < far) {
        const t = Object.assign(H.vessel("boat" + p.id, p.ship), { far });
        s.mons.push(t);
        BOATS.gear(s, out, t, p.ship);
      }
      if (!p.b || !here(p) || !near(p.b.x, p.b.z)) continue;
      if (!WYRM.theirs(s, p)) {
        const m = A.bodyOf(p.b);
        if (p.vr) HEADSET.stand(m, p.b, p.vr);
        s.mons.push(m);
      }
      if (p.mate && p.ship.to) s.mons.push(A.bodyOf(p.mate));
      if (p.ferry) FERRY.theirs(s, p);
      if (p.pal && p.on < 0 && !p.ferry && !p.swim) s.mons.push(A.bodyOf(p.pal.b));
      if (p.b.fishing) lines.push(p.b.fishing);
    }
    return lines;
  };
  const tags = () => {
    const L = [
      ...[...people.values()]
        .filter(p => p.b)
        .map(p => ({ b: p.b, el: p.el, tag: true, in: here(p) && AWAY.id !== "city" })),
      ...[...herd.values()].filter(b => b.sign).map(b => ({ b, el: b.sign, tag: true, in: !AWAY.on })),
    ];
    for (const t of L) if (!t.in) t.el.style.visibility = "hidden";
    return L.filter(t => t.in);
  };
  // Only the world host admits passengers aboard their own boat. Keep pending human
  // reservations in the same capacity budget as both occupied human and resident seats.
  const hostCaptains = () => (H.g.aboard || CABIN.aboard) && H.g.riding === null;
  const hostSeats = () => H.g.crew.length + [...people.values()].filter(p => p.on === 0 || p.boardUntil > clock).length;
  // friends have the first seats (berth), and those one is kept for as well; my own company the others. Whoever sits well stays there, and the crow's nest is taken last
  const placeCrew = () => {
    const S = H.ships[H.boat.kind].seats,
      high = i => S[i][4] > 40,
      free = S.map((s, i) => i)
        .slice(hostSeats() - H.g.crew.length)
        .sort((a, b) => high(a) - high(b) || b - a),
      lost = H.g.crew.filter(b => {
        const i = free.indexOf(b.berth);
        if (i >= 0) free.splice(i, 1);
        return i < 0;
      });
    for (const b of lost) b.berth = free.length ? free.shift() : S.length - 1;
  };
  const clearBoard = p => {
    p.boardUntil = 0;
    p.boardNonce = null;
    p.boardVessel = null;
  };
  const invalidateHostBoard = () => {
    if (role !== "host") return;
    hostBoardEpoch++;
    for (const p of people.values()) if (p.on !== 0) clearBoard(p);
  };
  const vesselStill = p => {
    const v = p.boardVessel;
    return (
      !!v &&
      v.e === hostBoardEpoch &&
      v.k === H.boat.kind &&
      hostCaptains() &&
      (!AWAY.on || CABIN.aboard) &&
      Math.abs(H.boat.v) < 12 &&
      Math.hypot(v.x - H.boat.x, v.z - H.boat.z) < 12
    );
  };
  const guestNear = p =>
    p &&
    p.q &&
    !p.place &&
    !p.ferry &&
    !p.wyrm?.q?.[8] &&
    clock - p.at <= DOZES &&
    Math.hypot(p.q.x - H.boat.x, p.q.z - H.boat.z) < 24 + H.ships[H.boat.kind].long;
  const consumeHost = (p, m) => {
    const q = placeIn(m.q);
    return (
      Number.isFinite(m.c) &&
      p.boardUntil > clock &&
      vesselStill(p) &&
      guestNear(p) &&
      !m.a &&
      !m.r &&
      !m.d?.[8] &&
      !m.w &&
      somebody(m.n) &&
      !!q &&
      Math.hypot(q.x - H.boat.x, q.z - H.boat.z) < 24 + H.ships[H.boat.kind].long
    );
  };
  const grantHost = (p, n) => {
    if (!hostCaptains() || (AWAY.on && !CABIN.aboard) || !guestNear(p) || p.on >= 0 || Math.abs(H.boat.v) >= 12)
      return false;
    if (p.boardUntil > clock && vesselStill(p)) return p.boardNonce === n;
    clearBoard(p);
    while (hostSeats() >= H.ships[H.boat.kind].seats.length) if (!H.room()) return false;
    p.boardUntil = clock + 15;
    p.boardNonce = n;
    p.boardVessel = { e: hostBoardEpoch, k: H.boat.kind, x: H.boat.x, z: H.boat.z };
    return true;
  };
  const askSeat = p => {
    const l = visiting() && links.get(0);
    if (!l || pendingBoard || p.id !== 0 || H.g.aboard) return;
    pendingBoard = { n: ++boardSeq, until: clock + 8 };
    l.send({ t: "board_host", n: pendingBoard.n });
  };
  // the free seat in a friend's boat, near enough to step into
  const seat = () => {
    if (!on() || AWAY.on) return null;
    const m = A.st.me;
    for (const p of people.values())
      if (
        p.on === p.id &&
        !p.mate &&
        p.ship.to &&
        Math.hypot(p.ship.x - m.x, p.ship.z - m.z) < 24 + H.ships[p.ship.kind].long &&
        Math.abs(p.ship.v) < 12 &&
        [...people.values()].filter(o => o !== p && o.on === p.id).length +
          (p.id === 0 && visiting() ? [...herd.values()].filter(b => b.hostBerth !== null && b.sign).length : 0) <
          H.ships[p.ship.kind].seats.length
      )
        return p;
    return null;
  };
  // which seat in the boat of `on` is whose: by their numbers, so that every page says the same
  const berth = (id, on) => {
    const L = [...people.values()].filter(p => p.on === on && p.id !== on).map(p => p.id);
    if (H.g.riding === on) L.push(myId);
    return Math.max(0, Math.min(H.ships[(boat(on) || H.boat).kind].seats.length - 1, L.filter(i => i < id).length));
  };
  const aboard = i => [...people.values()].some(p => p.id !== i && p.on === i);

  // ---- asking them over, and going. One's own key is kept in this browser, so that the link stays the same from one evening to the next
  const DOOR = SLOTS.at("isles.key"),
    able = () =>
      typeof RTCPeerConnection === "function" && typeof TRYSTERO === "object" && !!(globalThis.crypto && crypto.subtle);
  let ownKey = null;
  const mine = async fresh => {
    if (ownKey && !fresh) return ownKey;
    let J = null,
      key = null;
    if (!fresh)
      try {
        J = JSON.parse(localStorage.getItem(DOOR));
        key = await crypto.subtle.importKey("jwk", J, EC, true, ["sign"]);
      } catch (e) {
        key = null;
      }
    if (!key) {
      key = (await crypto.subtle.generateKey(EC, true, ["sign", "verify"])).privateKey;
      J = await crypto.subtle.exportKey("jwk", key);
      try {
        SLOTS.put("isles.key", JSON.stringify(J));
      } catch (e) {}
    }
    const pub = await crypto.subtle.exportKey(
      "raw",
      await crypto.subtle.importKey("jwk", { kty: J.kty, crv: J.crv, x: J.x, y: J.y }, EC, true, ["verify"]),
    );
    return (ownKey = { key, pub: hex(pub), code: await codeOf(pub) });
  };
  const open = async fresh => {
    const out = () => {
      if (visiting() || going) throw new Error("You're out visiting.");
      if (fresh && links.size) throw new Error("Say goodnight to everybody first.");
    };
    out();
    if (door && !fresh) return linkTo(door);
    const o = await mine(fresh);
    out();
    if (door === o.code) return linkTo(door);
    trouble = "";
    if (room) leave();
    door = o.code;
    // (whoever hosts goes off to send the link: ajar.js)
    AJAR.come();
    AJAR.ready();
    redraw();
    await leaving;
    if (door === o.code && !room) enter(door, o);
    return linkTo(o.code);
  };
  const visit = async (link, mind = null) => {
    const c = codeIn(link),
      own = (await mine()).code;
    if (on()) throw new Error("You're already with somebody.");
    if (c === own) throw new Error("That is your own link. Send it to a friend.");
    leave();
    think = mind;
    trouble = "";
    asked = c;
    const t = (going = setTimeout(
      () =>
        sorry(
          "Nobody has answered yet. Is their door open, and the page in front? If it has been open for long, ask them to reload it: an old version can't meet a new one. This goes on knocking.",
        ),
      PATIENCE,
    ));
    redraw();
    await leaving;
    if (going === t && !room) enter(c);
  };
  const redraw = () => {
    if (H && $("book").open && $("page").dataset.tab === "together") H.show("together");
    const t = $("talk");
    const o = links.size || ROOMS.line || SEAT.any();
    if (t) t.hidden = !o;
    if (!o) $("chat").hidden = true;
  };
  // (who is here changed: shown, but never over what somebody is typing or pasting)
  const news = () => {
    if (!/^(myname|codeIn)$/.test((document.activeElement || {}).id || "")) redraw();
  };
  // a page opened by somebody's link asks first, for from then on their browsers know of each other
  const called = () => {
    if (!/^#visit=/.test(location.hash)) return;
    let c = "";
    try {
      c = codeIn(location.hash);
    } catch (e) {
      trouble = e.message;
    }
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {}
    if (on()) return c && H.toast("You're already with somebody.");
    asked = c;
    if (!H.settling()) H.show("together");
  };

  // ---- its page in the book
  // what becomes of everybody when this page is out of sight
  const ajar = () =>
    AJAR.ticked()
      ? "They go on while you're in another app, for as long as " +
        (HANDS.phone ? "you hear the sea." : "this page stays open.")
      : "Keep this page in front: when it's out of sight, everybody here stands still.";
  const page = p => {
    const el = H.el,
      b = (t, f, c = "") => {
        const e = el("button", c, t);
        e.onclick = f;
        return e;
      },
      fail = e => {
        trouble = String((e && e.message) || e);
        redraw();
      },
      err = () => {
        if (!trouble) return [];
        const e = el("p", "oops", trouble);
        e.setAttribute("role", "alert");
        return [e];
      };
    if (!able()) {
      p.append(
        el(
          "p",
          "",
          "This browser can't connect to another one directly, so nobody can come over. A current Chrome, Edge, Firefox or Safari can.",
        ),
      );
      return;
    }
    const n = el("input", "");
    n.id = "myname";
    n.maxLength = 16;
    n.value = who;
    n.placeholder = H.cap(H.name(A.st.me.name));
    n.autocomplete = "nickname";
    n.onchange = () => named(n.value);
    const nl = el("label", "", "Your name");
    nl.htmlFor = "myname";
    const name = el("div", "set", nl, n);
    const field = (id, label) => {
      const t = el("input", "code"),
        l = el("label", "", label);
      t.id = l.htmlFor = id;
      t.spellcheck = false;
      t.autocomplete = "off";
      return [l, t];
    };
    const share = () => {
      const [l, t] = field(
        "codeOut",
        "Your link. Whoever opens it lands on your isles, for as long as your door is open.",
      );
      t.readOnly = true;
      t.value = linkTo(door);
      t.onfocus = () => t.select();
      const c = b("Copy the link", async () => {
        try {
          await navigator.clipboard.writeText(t.value);
        } catch (e) {
          t.focus();
          t.select();
          document.execCommand("copy");
        }
        c.textContent = "Copied";
      });
      return [
        l,
        t,
        el(
          "div",
          "row",
          b("Share", () => SHARE.visit(), "go"),
          c,
          ...(!links.size
            ? [
                b("Shut the door", () => {
                  trouble = "";
                  leave();
                }),
                b("Make a new link", () => open(true).catch(fail)),
              ]
            : []),
        ),
      ];
    };
    const known = el(
      "p",
      "dim",
      "Your browsers connect directly. Whoever opens the link, even if there is no room for them, can see the network address of everybody who is there, and theirs can be seen too. Public servers introduce you. Only do this with people you know.",
    );
    if (going) {
      p.append(
        ...err(),
        el("p", "", trouble ? "" : "Knocking at their door… It can take a few seconds."),
        name,
        el(
          "div",
          "row",
          b("Never mind", () => {
            asked = "";
            trouble = "";
            leave();
          }),
        ),
      );
      return;
    }
    // (only whoever's isles they are says who is trusted there)
    const trust = o => {
      if (role !== "host") return [];
      const is = GUESTS.trusts(o.id),
        e = b(is ? "Trusted" : "Trust", () => GUESTS.trust(o.id, !is), is ? "go" : "");
      e.setAttribute("aria-pressed", is);
      return [e];
    };
    if (links.size) {
      p.append(
        ...err(),
        el(
          "p",
          "",
          visiting()
            ? "You're visiting. What you catch and who you meet goes in your own journal."
            : [...links.values()].every(l => l.mind)
              ? "Your door is open, and an agent of yours is thinking for somebody here. " + ajar()
              : "They're on your isles. " + ajar(),
        ),
        el(
          "div",
          "",
          el("div", "pair", myName(), el("span", "dim", "you")),
          ...[...people.values()].map(o =>
            el(
              "div",
              "pair",
              o.who,
              el("span", "dim", o.b ? H.cap(H.name(o.b.name)) + (here(o) ? "" : ", " + whereabouts(o)) : "on the way"),
              ...(!o.b
                ? []
                : here(o)
                  ? [b("Choose", () => FRIENDS.choose(o.id)), ...trust(o)]
                  : o.place && !AWAY.on
                    ? [b("Go there too", () => H.follow(o.place))]
                    : []),
            ),
          ),
        ),
        ...(visiting() ? LEND.page() : []),
      );
      FLEET.fleetPage(p);
      p.append(
        el(
          "p",
          "dim",
          visiting()
            ? GUESTS.trusted
              ? "They trust you: put things out, move them, and work in both gardens, as if it were yours."
              : "You can work in the patch by the house. If they trust you, everything else out here as well."
            : "Guests can work in the patch. Whoever you trust can do all you can out there: put things out, take them in, and work in Mossy's garden.",
        ),
        name,
        ...(!visiting() && links.size < MOST ? share() : []),
        ...(visiting() ? [] : AJAR.part(el)),
        el("div", "row", b(visiting() ? "Go home" : "Say goodnight to everybody", end)),
        el(
          "div",
          "row",
          b("Chat log", () => H.show("past")),
        ),
        el("p", "keys dim", "T says something to everybody. What is said is in the log of everybody who is here."),
      );
      return;
    }
    if (door) {
      p.append(
        ...err(),
        el("p", "", "Your door is open. Send your link to up to three friends, and leave this page open."),
        ...share(),
        ...AJAR.part(el),
        name,
        known,
      );
      return;
    }
    if (asked) {
      p.append(
        ...err(),
        el("p", "", "A friend has asked you over to their isles. What do they call you?"),
        name,
        el(
          "div",
          "row",
          b("Go over", () => visit(asked).catch(fail), "go"),
          b("Stay here", () => {
            asked = "";
            trouble = "";
            redraw();
          }),
        ),
        known,
      );
      return;
    }
    const [cl, ci] = field("codeIn", "A friend's link");
    p.append(
      el(
        "p",
        "",
        "Have friends over, up to three at once, or go and see theirs. You walk, fish and talk on the same isles, and there is a seat in the boat.",
      ),
      ...err(),
      name,
      el(
        "div",
        "row",
        b("Have a friend over", () => open().catch(fail), "go"),
        ...(HARNESS.web ? [b("Let an agent in", () => LETIN.open())] : []),
      ),
      cl,
      ci,
      el(
        "div",
        "row",
        b("Visit them", () => {
          trouble = "";
          visit(ci.value).catch(fail);
        }),
        // (Firefox and a page that isn't served safely have no such thing)
        ...(navigator.clipboard && navigator.clipboard.readText
          ? [
              b("Paste it", async () => {
                try {
                  ci.value = (await navigator.clipboard.readText()).trim().slice(0, 300);
                } catch (e) {}
                ci.focus();
              }),
            ]
          : []),
      ),
      known,
    );
  };
  // saying something
  const talk = () => {
    if (!links.size && !ROOMS.line && !SEAT.any()) return;
    const f = $("chat"),
      i = $("words");
    f.hidden = false;
    i.value = "";
    PANEL.lately();
    i.focus();
  };
  const start = h => {
    H = h;
    A = h.api;
    const f = $("chat"),
      i = $("words"),
      shut = () => {
        f.hidden = true;
        A.cv.focus();
      };
    f.onsubmit = e => {
      e.preventDefault();
      const x = text(i.value, 120);
      if (!script) BOT.hands();
      shut();
      if (x) {
        typed = true;
        try {
          H.say(A.st.me, x);
        } finally {
          typed = false;
        }
        ROOMS.said(x);
        if (AWAY.id === "city") MMO.heard(myName(), x, 1);
      }
    };
    i.onkeydown = e => {
      e.stopPropagation();
      if (e.key === "Escape") shut();
    };
    $("talk").onclick = talk;
    redraw();
    addEventListener("pagehide", () => {
      if (links.size) all({ t: "bye", i: myId });
    });
    addEventListener("hashchange", called);
    setTimeout(called, 0);
  };
  return {
    PART,
    inParts,
    berth: () => berth(myId, H.g.riding),
    start,
    limbs,
    wire,
    tick,
    scene,
    tags,
    said,
    // (an agent that thinks for somebody here is no company)
    on: () => visiting() || [...links.values()].some(l => !l.mind),
    visiting,
    here,
    boat,
    seat,
    aboard,
    askSeat,
    invalidateHostBoard,
    hostSeats,
    placeCrew,
    talk,
    page,
    open,
    visit: link => visit(link),
    // to think for somebody who lives on their isles, and not to go there: e, who, and k, the key to that seat
    asMind: (link, t) => visit(link, t),
    // (false: there is no line to ask on)
    ask: m => {
      const l = role === "mind" && links.get(0);
      if (l) l.send(m);
      return !!l;
    },
    redraw: () => redraw(),
    news,
    linkTo,
    // (to the host I visit)
    toHost: f => {
      const l = visiting() && links.get(0);
      if (l) for (const m of f(l)) l.send(m);
    },
    end,
    callMe: named,
    // (an agent plays now, or no more: friends hear the name anew)
    again: () => on() && all(hi()),
    // what a script says aloud, as if it had been typed
    speak: x => {
      script = true;
      try {
        $("words").value = x;
        $("chat").requestSubmit();
      } finally {
        script = false;
      }
    },
    get called() {
      return who;
    },
    get asked() {
      return asked;
    },
    get due() {
      return asked || trouble;
    },
    hour: () => (visiting() ? hour : ""),
    clock: () => (visiting() ? hourAt : null),
    hello: b => {
      for (const [i, o] of herd) if (o === b) all({ t: "hello", h: i });
    },
    // whoever lives here and has that number on the host's page
    living: i => (visiting() ? herd.get(i) : A.st.herd.find(b => b.id === i)),
    // whose isles I am on: what their link says
    get at() {
      return visiting() ? asked : "";
    },
    // the character they are walking about as
    looks: i => {
      const p = people.get(i);
      return (p && p.b && p.b.name) || null;
    },
    who: i => {
      const p = people.get(i);
      return p ? p.who : "A friend";
    },
    near: (x, z, d) => [...people.values()].some(p => p.b && !p.place && Math.hypot(p.b.x - x, p.b.z - z) < d),
    // (for the test: a message as it stands)
    raw: m => all(m),
    send: m => all(m),
    // to one of those who are here, whichever page holds the isles
    to: (i, m, fast) => {
      if (role === "host") {
        const l = links.get(i);
        if (l) l.send(Object.assign({}, m, { from: 0 }), fast);
      } else if (visiting()) all(Object.assign({}, m, { to: i }), fast);
    },
    tell: (i, m) => {
      const l = links.get(i);
      if (l) l.send(m);
    },
    clean: text,
    get myName() {
      return myName();
    },
    get people() {
      return people;
    },
    get role() {
      return role;
    },
    get id() {
      return myId;
    },
    get door() {
      return door;
    },
  };
})();
