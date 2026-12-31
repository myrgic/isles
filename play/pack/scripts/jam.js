// A jam: somebody loads a tune (ABC: abc.js), picks one of its parts and an instrument, and plays; whoever is about takes another part and plays along, friends in other browsers as well as those who live here. Everybody is in the same bar.
// No note is ever sent. One page leads: it says which tune, when it began by its own clock, how fast it goes and who plays what. The others ask that clock what time it has there (ping, and by the quickest answer), get the tune once if they haven't got it, and then every page plays all of it by itself, on time, and moves everybody's hands to the same notes (instruments.js). If whoever leads goes, the next one does.
// JAM.offer: what the buttons say. JAM.tick, JAM.scene, JAM.eye: isles.js. JAM.heard(i, m): what the others say (together.js). JAM.page: the page Music. Author: wingnut.
"use strict";
const JAM = (() => {
  const TAU = Math.PI * 2,
    { add, sub, mul, mix, len } = b3,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    rnd = (a, b) => a + Math.random() * (b - a),
    one = L => L[Math.floor(Math.random() * L.length)],
    AHEAD = 0.32, // (so long before it is heard a note is written down)
    REACH = 62, // how near one has to be to join in
    EAR = 190, // and to hear anything
    BEAT = 2, // seconds between two words from whoever leads
    CREW = 8,
    CHUNK = 16000, // (letters to a message, which holds 64 KB: each may be three bytes)
    SPEEDS = [["Slow", 0.8], ["As written", 1], ["Fast", 1.2]], // prettier-ignore
    MOST = { songs: 30, letters: 600000 };
  let H = null,
    A = null,
    T = 0,
    clock = () => performance.now() / 1000;
  const JAMS = new Map(), // every jam there is, by its own number
    BOOK = new Map(), // tunes that are known, by what is in them: {text, songs}
    DUDS = new Set(), // what came over and is no tune: not asked for again
    CLOCKS = new Map(); // how far the others' clocks are from mine
  const $ = id => document.getElementById(id),
    el = (t, c, ...k) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      e.append(...k.filter(q => q !== null && q !== undefined && q !== false));
      return e;
    },
    num = (v, a, b) => (typeof v === "number" && v >= a && v <= b ? v : null),
    whole = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null),
    me = () => TOGETHER.id || 0,
    turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  const sum = t => {
    let a = 0x811c9dc5,
      b = 5381;
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      a = Math.imul(a ^ c, 16777619);
      b = (Math.imul(b, 33) + c) | 0;
    }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36);
  };
  // a tune by its text: read once
  const know = text => {
    const h = sum(text);
    if (!BOOK.has(h)) {
      if (DUDS.has(h)) return null;
      const songs = ABC.read(text);
      if (!songs.length) return (DUDS.add(h), null);
      BOOK.set(h, { h, text, songs });
    }
    return BOOK.get(h);
  };

  // ---- the tunes one has brought along oneself
  const KEY = "isles.songs";
  let mine = null;
  const shelf = () => {
    if (mine) return mine;
    mine = [];
    try {
      const L = JSON.parse(localStorage.getItem(SLOTS.at(KEY)) || "[]");
      if (Array.isArray(L)) mine = L.filter(q => q && typeof q.t === "string" && typeof q.n === "string").slice(0, MOST.songs); // prettier-ignore
    } catch (e) {} // (nothing to be read: then there are none)
    return mine;
  };
  const shelve = () => {
    try {
      SLOTS.put(KEY, JSON.stringify(mine));
      return true;
    } catch (e) {
      return false;
    }
  };
  const bring = (text, name) => {
    text = String(text).slice(0, ABC.MOST.letters);
    const b = know(text);
    if (!b) {
      H.toast("I looked for notes in it and found none. It has to be a tune in ABC, up to 25 minutes long.", "That isn't a tune I can read"); // prettier-ignore
      return false;
    }
    shelf();
    mine = mine.filter(q => sum(q.t) !== b.h);
    mine.unshift({ n: b.songs.length > 1 ? name || b.songs[0].title : b.songs[0].title, t: text });
    let kept = mine.length <= MOST.songs && mine.reduce((a, q) => a + q.t.length, 0) <= MOST.letters;
    if (kept) kept = shelve();
    if (!kept) H.toast("You can play it now, but there's no room left to keep it. Take another one out of the list first.", "The song book is full"); // prettier-ignore
    pick = { h: b.h, w: 0, p: 0 };
    return true;
  };
  // what is chosen on the page before anything is played
  let pick = null;
  const first = () => know(TUNES[0]);
  const chosen = () => {
    if (!pick || !BOOK.has(pick.h)) {
      const s = H.S.jam || {},
        all = [...TUNES, ...shelf().map(q => q.t)],
        t = all.find(t => sum(t) === s.h),
        b = (t && know(t)) || first();
      pick = { h: b.h, w: clamp(s.w | 0, 0, b.songs.length - 1), p: 0, on: INSTR.has(s.on) ? s.on : "" };
    }
    const b = BOOK.get(pick.h);
    pick.w = clamp(pick.w, 0, b.songs.length - 1);
    return b.songs[pick.w];
  };

  // ---- time
  const lag = i => (i === me() ? 0 : CLOCKS.has(i) ? CLOCKS.get(i).off : null);
  // where in the tune it is, in seconds of it as it is written; less than nothing while it is counted in
  const posAt = (J, t) => (t - J.t0) * J.speed;
  const pos = J => posAt(J, clock());
  const inSong = (J, p) => (p < 0 || !J.song ? p : p % J.song.secs);
  const beatAt = (J, p) => {
    if (!J.song) return p * 2;
    const S = J.song,
      B = S.beats,
      n = p < 0 ? 0 : Math.floor(p / S.secs),
      q = p < 0 ? p : p - n * S.secs,
      gap = B.length > 1 ? B[1][0] - B[0][0] : 0.5;
    if (q < B[0][0]) return n * B.length + (q - B[0][0]) / gap;
    let a = 0,
      b = B.length - 1;
    while (a < b) {
      const c = (a + b + 1) >> 1;
      if (B[c][0] <= q) a = c;
      else b = c - 1;
    }
    const e = a + 1 < B.length ? B[a + 1][0] : S.secs;
    // (a last beat that is cut short doesn't hurry anybody)
    return n * B.length + a + (q - B[a][0]) / Math.max(e - B[a][0], gap * 0.5);
  };
  const barFrom = (J, p) => {
    const S = J.song;
    if (!S || p < 0) return 0;
    const n = Math.floor(p / S.secs),
      q = p - n * S.secs,
      b = S.beats.find(b => b[1] && b[0] > q);
    return n * S.secs + (b ? b[0] : S.secs);
  };

  // ---- who plays. A member: {id: a number for a person, a name for whoever lives here, part, on, from: where in the tune they come in}
  const folk = id => {
    if (typeof id === "string") return A.st.herd.find(b => b.name === id && !b.guest) || LOCALS.bodies.get(id) || null;
    if (id === me()) return A.st.me;
    const p = TOGETHER.people.get(id);
    return p && TOGETHER.here(p) ? p.b : null;
  };
  const called = id => (typeof id === "string" ? H.cap(H.name(id)) : id === me() ? "You" : (TOGETHER.people.get(id) || {}).who || "A friend"); // prettier-ignore
  const mineIn = () => {
    for (const J of JAMS.values()) {
      const c = J.crew.get(me());
      if (c) return { J, c };
    }
    return null;
  };
  // (somebody who lives here: one of the friends, or an islander)
  const known = k => typeof k === "string" && (Object.hasOwn(H.words.names, k) || Object.hasOwn(LOCALS.L, k)),
    islander = k => typeof k === "string" && Object.hasOwn(LOCALS.L, k);
  const leads = J => J.by === me();
  const near = () => {
    const m = A.st.me;
    let best = null,
      d = REACH;
    for (const J of JAMS.values()) {
      if (!J.song) continue;
      for (const id of J.crew.keys()) {
        const b = folk(id);
        if (!b || b === m) continue;
        const q = Math.hypot(b.x - m.x, b.z - m.z);
        if (q < d) ((best = J), (d = q));
      }
    }
    return best;
  };
  const free = J => J.song.parts.map((_, i) => i).filter(i => ![...J.crew.values()].some(c => c.part === i));
  const tracks = new Map();
  const trackOf = (J, c) => {
    const k = J.h + ":" + J.w + ":" + c.part + ":" + c.on;
    let t = tracks.get(k);
    if (!t) {
      if (tracks.size > 60) tracks.clear();
      tracks.set(k, (t = INSTR.track(J.song.parts[c.part], c.on, J.song)));
    }
    // (each who plays it has a finger of their own on the line)
    if (!c.tr || c.tr.of !== t) c.tr = Object.assign(Object.create(t), { of: t, i: 0, h: 0, l: 0 });
    return c.tr;
  };
  const member = (J, id, part, on, from) => {
    const c = J.crew.get(id) || { id, k: 0, seat: null, next: null, flair: null, loud: 0 };
    if (c.part !== part || c.on !== on) {
      if (c.on !== on) c.k = 0;
      c.next = null;
      c.tr = null;
      mute(c);
    }
    Object.assign(c, { part, on, from });
    J.crew.set(id, c);
    return c;
  };
  const mute = c => {
    if (c.seat) c.seat.cut();
    c.seat = null;
  };
  const leave = (J, id, body = folk(id)) => {
    const c = J.crew.get(id);
    if (!c) return;
    mute(c);
    J.crew.delete(id);
    const b = body;
    if (b) {
      if (b.act === "jam" && (id === me() || typeof id === "string")) b.stop = true;
      if (b.jamWays) ((b.ways = undefined), (b.jamWays = false));
      b.pose_ = null;
    }
    if (typeof id === "string") {
      WALK.delete(id);
      if (b) TREK.forget(b);
    }
  };
  // A held resident's admission ends when the local page hands the lead away.
  // Remember at most the departing crew until the new leader has confirmed a
  // roster without them, so an old snapshot can't put an instrument back.
  const retireSeat = (J, id, b) => {
    if (!J.seatGone) J.seatGone = new Map();
    J.seatGone.set(id, false);
    leave(J, id, b);
    if (WALK.get(id)?.seat === b) {
      WALK.delete(id);
      TREK.forget(b);
    }
  };
  const retireSeats = J => {
    let any = false;
    for (const [id, w] of WALK)
      if (w.J === J && w.seat && J.crew.has(id)) {
        retireSeat(J, id, w.seat);
        any = true;
      }
    return any;
  };
  const over = J => {
    for (const id of [...J.crew.keys()]) leave(J, id);
    if (J.clicks) J.clicks.cut();
    JAMS.delete(J.id);
    fresh();
  };

  // ---- what is said to the others
  const send = m => TOGETHER.on() && TOGETHER.send(Object.assign({ t: "jam" }, m)),
    tell = (i, m, fast) => TOGETHER.on() && TOGETHER.to(i, Object.assign({ t: "jam" }, m), fast),
    say = J => {
      J.told = T;
      const t = clock();
      send({
        a: "on",
        id: J.id,
        n: J.n,
        h: J.h,
        w: J.w,
        x: Math.round((t - J.t0) * 1e4) / 1e4,
        c: Math.round(t * 1e4) / 1e4,
        v: J.speed,
        l: J.loop ? 1 : 0,
        s: J.soft ? 1 : 0,
        o: [Math.round(J.at[0]), Math.round(J.at[1])],
        // (an islander is walked over by each page for itself, so all are told where to)
        k: [...J.crew.values()].map(c => [c.id, c.part, c.on, Math.round(c.from * 100) / 100, ...(islander(c.id) && WALK.has(c.id) ? [WALK.get(c.id).to.map(Math.round)] : [])]), // prettier-ignore
      });
    };
  const changed = J => {
    J.n++;
    say(J);
    fresh();
  };
  // which of the tunes somebody plays: known, or to be asked for
  const seek = J => {
    let b = BOOK.get(J.h);
    if (!b) {
      const t = [...TUNES, ...shelf().map(q => q.t)].find(t => sum(t) === J.h);
      if (t) b = know(t);
    }
    if (b) {
      J.song = b.songs[J.w] || null;
      J.got = null;
      if (J.song) for (const c of J.crew.values()) if (!J.song.parts[c.part]) c.part = 0;
      fresh();
    } else if (!DUDS.has(J.h) && (!J.asked || T - J.asked > 6)) {
      J.asked = T;
      J.got = [];
      tell(J.by, { a: "want", h: J.h });
    }
  };
  // what time it is over there: asked often at first, then now and then. The quickest answer is the truest
  const ask = i => {
    const c = CLOCKS.get(i) || { off: null, L: [], n: 0, t: -9 };
    CLOCKS.set(i, c);
    if (T - c.t < (c.n < 8 ? 0.35 : 4)) return;
    c.t = T;
    c.n++;
    tell(i, { a: "ping", x: Math.round(clock() * 1e4) / 1e4 }, true);
  };
  const crewIn = (J, L) => {
    if (!Array.isArray(L)) return;
    const seen = new Set(),
      retired = J.seatGone ? new Set() : null;
    for (const q of L.slice(0, CREW)) {
      if (!Array.isArray(q)) continue;
      const id = typeof q[0] === "string" ? (known(q[0]) ? q[0] : null) : whole(q[0], 0, 64),
        part = whole(q[1], 0, ABC.MOST.parts - 1),
        from = num(q[3], -1e4, 1e7);
      if (id === null || part === null || !INSTR.has(q[2]) || from === null) continue;
      if (J.song && !J.song.parts[part]) continue;
      if (retired && J.seatGone.has(id)) {
        retired.add(id);
        if (!J.seatGone.get(id) && !leads(J)) {
          J.seatGone.set(id, true);
          tell(J.by, { a: "join", id: J.id, w: id, p: -1 });
        }
        continue;
      }
      seen.add(id);
      // (what I have only just chosen is on its way there: it isn't taken back by what was said before)
      const c = J.crew.get(id);
      if (id === me() && c && c.wish > T) continue;
      member(J, id, part, q[2], from);
      if (islander(id) && !WALK.has(id) && Array.isArray(q[4]) && num(q[4][0], -1e5, 1e5) !== null && num(q[4][1], -1e5, 1e5) !== null) WALK.set(id, { J, n: 9, part, on: q[2], to: [q[4][0], q[4][1]], t: 0, there: false }); // prettier-ignore
    }
    for (const id of [...J.crew.keys()]) if (!seen.has(id) && !(id === me() && J.crew.get(id).wish > T)) leave(J, id);
    if (J.lately > T) J.crew.delete(me());
    if (retired) {
      for (const id of J.seatGone.keys()) if (!retired.has(id)) J.seatGone.delete(id);
      if (!J.seatGone.size) J.seatGone = null;
    }
  };
  const heard = (i, m) => {
    if (!H || i === me()) return;
    const id = typeof m.id === "string" && /^[a-z0-9]{4,16}$/.test(m.id) ? m.id : null;
    if (m.a === "ping") {
      if (num(m.x, 0, 1e12) !== null) tell(i, { a: "pong", x: m.x, y: Math.round(clock() * 1e4) / 1e4 }, true);
      return;
    }
    if (m.a === "pong") {
      const c = CLOCKS.get(i),
        now = clock(),
        x = num(m.x, 0, 1e12),
        y = num(m.y, 0, 1e12);
      if (!c || x === null || y === null || now - x < 0 || now - x > 3) return;
      c.L.push([now - x, y + (now - x) / 2 - now]);
      if (c.L.length > 12) c.L.shift();
      const best = c.L.slice().sort((a, b) => a[0] - b[0])[0][1];
      // (a hair at a time: nobody hears the tune being put right)
      c.off = c.off === null || c.n < 6 || Math.abs(best - c.off) > 0.08 ? best : c.off + (best - c.off) * 0.25;
      return;
    }
    if (m.a === "want") {
      const b = typeof m.h === "string" && BOOK.get(m.h);
      if (!b || ![...JAMS.values()].some(J => J.h === m.h)) return;
      const n = Math.ceil(b.text.length / CHUNK);
      for (let k = 0; k < n; k++) tell(i, { a: "song", h: b.h, k, n, x: b.text.slice(k * CHUNK, (k + 1) * CHUNK) });
      return;
    }
    if (m.a === "song") {
      const J = [...JAMS.values()].find(J => J.h === m.h && !J.song && J.got && J.by === i),
        n = whole(m.n, 1, 1 + Math.ceil(ABC.MOST.letters / CHUNK)),
        k = whole(m.k, 0, 64);
      if (!J || n === null || k === null || k >= n || typeof m.x !== "string" || m.x.length > CHUNK) return;
      J.got[k] = m.x;
      if (J.got.filter(q => q !== undefined).length < n) return;
      const text = J.got.join("");
      J.got = null;
      if (sum(text) === m.h && know(text)) for (const q of JAMS.values()) if (q.h === m.h) seek(q);
      return;
    }
    if (!id) return;
    let J = JAMS.get(id);
    if (m.a === "on") {
      const x = num(m.x, -60, 1e7),
        c = num(m.c, 0, 1e12),
        v = num(m.v, 0.5, 2),
        w = whole(m.w, 0, ABC.MOST.songs),
        n = whole(m.n, 0, 1e9);
      if (x === null || c === null || v === null || w === null || n === null || typeof m.h !== "string" || m.h.length > 40) return; // prettier-ignore
      // (only who leads it says how it goes; or who leads it now, because the other one is gone)
      if (J && J.by !== i && TOGETHER.people.has(J.by) && J.pass !== i) return;
      if (J && J.by === me() && J.pass !== i) return;
      if (J && J.by === i && n < J.n) return;
      if (!J) {
        if (JAMS.size > 7) return;
        J = { id, crew: new Map(), by: i, n: -1, h: "", w: 0, song: null, t0: 0, speed: 1, loop: true, at: [0, 0] };
        JAMS.set(id, J);
      }
      if (leads(J)) retireSeats(J);
      if (J.by !== i && J.seatGone) for (const id of J.seatGone.keys()) J.seatGone.set(id, false);
      J.by = i;
      J.pass = null;
      J.n = n;
      J.last = T;
      J.soft = m.s === 1;
      J.loop = m.l === 1;
      if (Array.isArray(m.o) && num(m.o[0], -1e5, 1e5) !== null && num(m.o[1], -1e5, 1e5) !== null) J.at = [m.o[0], m.o[1]]; // prettier-ignore
      if (J.h !== m.h || J.w !== w) {
        for (const q of J.crew.values()) ((q.next = null), (q.tr = null), mute(q));
        J.h = m.h;
        J.w = w;
        J.song = null;
        J.asked = 0;
      }
      // when it began by their clock. By mine: as soon as I know how far apart the two are
      J.their = c - x;
      if (v !== J.speed) for (const q of J.crew.values()) q.next = null;
      J.speed = v;
      retime(J);
      if (!J.song) seek(J);
      crewIn(J, m.k);
      fresh();
      return;
    }
    if (!J) return;
    if (m.a === "off") {
      if (J.by === i) over(J);
    } else if (m.a === "join" && leads(J)) {
      // (somebody who lives here is brought by the page they live on)
      const who = typeof m.w === "string" ? (Object.hasOwn(H.words.names, m.w) && (i === 0 || m.p === -1) ? m.w : null) : i, // prettier-ignore
        part = whole(m.p, -1, ABC.MOST.parts - 1);
      if (who === null || part === null) return;
      if (part < 0) leave(J, who);
      else if (J.song && J.song.parts[part] && INSTR.has(m.o)) takes(J, who, part, m.o);
      settled(J);
    } else if (m.a === "pass" && J.by === i && whole(m.w, 0, 64) !== null) {
      J.pass = m.w;
      if (m.w === me()) lead(J);
    } else if (m.a === "flair") {
      const c = J.crew.get(typeof m.w === "string" ? m.w : i),
        p = num(m.p, 0, 1e7);
      if (c && p !== null && (typeof m.w !== "string" || J.by === i || i === 0)) c.flair = { from: p, secs: num(m.s, 0.3, 4) || 1, told: false }; // prettier-ignore
    } else if (m.a === "do" && leads(J) && J.crew.has(i)) {
      // (whoever plays along may ask for another tempo as well: they are friends)
      if (num(m.v, 0.5, 2) !== null) tempo(J, m.v);
      if (m.l === 0 || m.l === 1) ((J.loop = !!m.l), changed(J));
    }
  };
  const retime = J => {
    if (leads(J) || J.their === undefined) return;
    const off = lag(J.by);
    if (off === null) return;
    const t0 = J.their - off;
    J.ready = true;
    if (Math.abs(t0 - J.t0) > 0.12) for (const c of J.crew.values()) c.next = null;
    J.t0 = t0;
  };
  // it is mine to lead from now on
  const lead = J => {
    if (!J.song || (!J.ready && !leads(J))) return over(J);
    J.by = me();
    // This page now owns the roster again; its retired members have already
    // been taken out locally. A foreign acknowledgement is no longer needed.
    J.seatGone = null;
    J.pass = null;
    J.ready = true;
    J.n++;
    changed(J);
  };
  // the part somebody wants; whoever lives here makes room for a player
  const takes = (J, id, part, on) => {
    const was = [...J.crew.values()].find(c => c.part === part && c.id !== id);
    if (was) {
      if (typeof was.id !== "string") {
        const L = free(J);
        // (two of one mind: the second gets the nearest that is free, or both play it)
        if (L.length) part = L.sort((a, b) => Math.abs(a - part) - Math.abs(b - part))[0];
      } else {
        const L = free(J).filter(i => i !== part);
        if (L.length) member(J, was.id, L[0], J.song.parts[L[0]].on, barFrom(J, pos(J)));
        else leave(J, was.id);
      }
    }
    if (!J.crew.has(id) && J.crew.size >= CREW) {
      const n = [...J.crew.values()].find(c => typeof c.id === "string");
      if (!n || typeof id === "string") return;
      leave(J, n.id);
    }
    const c = J.crew.get(id);
    member(J, id, part, on, c && c.part === part ? c.from : barFrom(J, pos(J) + 0.15 * J.speed));
  };
  // nobody plays any more: then it is over. (Whoever lives here doesn't go on alone, but for of an evening)
  const settled = J => {
    if (!J.soft && ![...J.crew.keys()].some(id => typeof id === "number")) {
      send({ a: "off", id: J.id });
      over(J);
    } else changed(J);
  };

  // ---- what I do
  const can = () => H.can();
  const remember = on => {
    const s = H.S.jam && typeof H.S.jam === "object" ? H.S.jam : (H.S.jam = {});
    Object.assign(s, { h: pick ? pick.h : s.h, w: pick ? pick.w : s.w, on });
    H.keep();
  };
  const begin = () => {
    const song = chosen(),
      m = A.st.me;
    if (!can()) return H.toast("Get both feet on the ground, or on a deck, and your hands free first.", "Not just now");
    quit();
    const on = pick.on || song.parts[pick.p].on,
      fire = !m.deck && H.byFire(),
      yaw = fire ? Math.atan2(-m.x, -m.z) : m.yaw,
      gap = song.beats.length > 1 ? song.beats[1][0] - song.beats[0][0] : 0.5,
      speed = pick.v || 1,
      J = {
        id: Math.random().toString(36).slice(2, 10) + "jam",
        by: me(),
        n: 1,
        h: pick.h,
        w: pick.w,
        song,
        speed,
        loop: pick.l !== false,
        ready: true,
        soft: false,
        crew: new Map(),
        at: fire ? [0, 0] : [m.x + Math.sin(yaw) * 14, m.z + Math.cos(yaw) * 14],
        fire,
        // (four to count it in, and as many before that as it takes to pick the thing up)
        t0: clock() + (Math.max(4, Math.ceil(1.5 / gap)) * gap) / speed,
        clicked: -99,
        rounds: 0,
        call: 2.2,
      };
    JAMS.set(J.id, J);
    member(J, me(), pick.p, on, 0);
    remember(on);
    if (!m.deck) m.look = yaw;
    changed(J);
    H.shut();
    H.mine();
    return J;
  };
  const join = (J, part, on) => {
    if (!J.song || !can()) return H.toast("Get both feet on the ground, or on a deck, and your hands free first.", "Not just now"); // prettier-ignore
    const q = mineIn();
    if (q && q.J !== J) quit();
    if (part === undefined) {
      const L = free(J),
        // (what somebody plays who lives here can be had as well)
        N = [...J.crew.values()].filter(c => typeof c.id === "string").map(c => c.part);
      part = L.length ? L[0] : N.length ? N[0] : 0;
    }
    const s = H.S.jam || {};
    on = on || (J.song.parts[part].on === "drums" ? "drums" : INSTR.has(s.on) && s.on !== "drums" ? s.on : J.song.parts[part].on); // prettier-ignore
    if (leads(J)) {
      takes(J, me(), part, on);
      changed(J);
    } else {
      const c = J.crew.get(me());
      member(J, me(), part, on, c && c.part === part ? c.from : barFrom(J, pos(J) + 0.2 * J.speed)).wish = T + 1.6;
      J.lately = 0;
      tell(J.by, { a: "join", id: J.id, p: part, o: on });
    }
    remember(on);
    H.mine();
    const m = A.st.me;
    if (!m.deck && !m.act && !J.crew.get(me()).turned) {
      J.crew.get(me()).turned = true;
      m.look = Math.atan2(J.at[0] - m.x, J.at[1] - m.z);
    }
    fresh();
  };
  const quit = () => {
    const q = mineIn();
    if (!q) return;
    const { J } = q;
    leave(J, me());
    if (leads(J)) {
      const L = [...J.crew.keys()].filter(id => typeof id === "number").sort((a, b) => a - b);
      if (L.length) {
        if (retireSeats(J)) J.n++;
        J.pass = L[0];
        J.crew.delete(me());
        say(J);
        send({ a: "pass", id: J.id, w: L[0] });
        // (from here on they say how it goes)
        J.their = undefined;
        J.by = L[0];
      } else settled(J);
    } else {
      J.lately = T + 1.5;
      tell(J.by, { a: "join", id: J.id, p: -1 });
    }
    H.mine();
    fresh();
  };
  const tempo = (J, v) => {
    if (!leads(J)) return void tell(J.by, { a: "do", id: J.id, v });
    // (what is written down already is played: it changes just after that)
    const t = clock() + AHEAD,
      p = posAt(J, t);
    J.t0 = t - p / v;
    J.speed = v;
    for (const c of J.crew.values()) c.next = null;
    changed(J);
  };
  const flair = () => {
    const q = mineIn();
    if (!q || !q.J.song || q.c.flair) return;
    const { J, c } = q,
      p = pos(J);
    if (p < 0) return;
    trick(J, c);
    send({ a: "flair", id: J.id, p: c.flair.from, s: c.flair.secs });
    SAVE.first("flair");
  };
  // it begins with the next beat, and takes two or three
  const trick = (J, c) => {
    const S = J.song,
      p = pos(J) + 0.06,
      n = Math.floor(p / S.secs),
      q = p - n * S.secs,
      i = S.beats.findIndex(b => b[0] > q),
      a = i < 0 ? S.secs : S.beats[i][0],
      gap = S.beats.length > 1 ? S.beats[1][0] - S.beats[0][0] : 0.5;
    c.flair = { from: Math.round((n * S.secs + a) * 1000) / 1000, secs: Math.round(clamp(gap * (gap < 0.45 ? 3 : 2), 0.85, 1.7) * 1000) / 1000 }; // prettier-ignore
  };
  // how far through it, 0 to 1, or nothing
  const flairOf = (c, p) => {
    if (!c.flair) return 0;
    const f = (p - c.flair.from) / c.flair.secs;
    if (f > 1.02) c.flair = null;
    return f > 0 && f < 1 ? f : 0;
  };

  // ---- those who live here: they come over and play along. Only on the page they live on
  const WALK = new Map(); // by name: {J, x, z, there, t}
  const LIKES = { bobobson: "drums", rince: "lute", vroku: "gurdy", duke: "fiddle", storm: "horn", bill: "squeezebox", hern: "fiddle", tico: "banjo", mort: "gurdy", sol: "whistle", pip: "chimes", tyto: "horn", bjorn: "drums", juniper: "lute", fennel: "chimes", ...RESIDENTS.each("plays") }; // prettier-ignore
  const place = (J, n) => {
    // round the fire, or in a line to both sides of who began
    const m = folk([...J.crew.keys()].find(id => typeof id === "number")) || A.st.me,
      side = [1, -1, 2, -2, 3][n] || 0;
    if (J.at[0] === 0 && J.at[1] === 0) {
      const r = clamp(Math.hypot(m.x, m.z), 10.5, 15),
        a = Math.atan2(m.x, m.z) + side * 0.66;
      return [Math.sin(a) * r, Math.cos(a) * r];
    }
    const a = Math.atan2(J.at[0] - m.x, J.at[1] - m.z),
      u = side * 7.4,
      v = Math.abs(side) * 1.8;
    return [m.x + Math.cos(a) * u + Math.sin(a) * v, m.z - Math.sin(a) * u + Math.cos(a) * v];
  };
  const invite = J => {
    if (!J.song || J.soft || H.indoors()) return;
    const m = folk([...J.crew.keys()].find(id => typeof id === "number"));
    if (!m || m.deck) return;
    const L = free(J),
      own =
        [...J.crew.keys()].filter(id => typeof id === "string").length +
        [...WALK.values()].filter(w => w.J === J && !w.there).length;
    // (one part is left for whoever comes by)
    if (own >= 3 || L.length < (own ? 2 : 1)) return;
    const far = b => Math.hypot(b.x - m.x, b.z - m.z),
      can = b => b.K.acts && b.K.legs !== false && b.name !== A.st.me.name && !b.up && !b.fly && !b.deck && !J.crew.has(b.name) && !WALK.has(b.name), // prettier-ignore
      // the friends are the host's, wherever the music is; islanders come for whoever leads
      L1 = TOGETHER.visiting() ? [] : A.st.herd.filter(b => !b.guest && Object.hasOwn(H.words.names, b.name) && can(b) && !b.held && !b.talk && !b.fishing && !b.rider && !b.inn && b.act !== "sleep" && !USES.holds(b) && !TAG.holds(b) && far(b) < (J.fire ? 150 : 120)), // prettier-ignore
      L2 = leads(J) ? [...LOCALS.bodies.values()].filter(b => can(b) && far(b) < 130 && !(LOCALS.state && LOCALS.state.b === b)) : [], // prettier-ignore
      b = [...L1, ...L2].sort((a, c) => far(a) - far(c))[0];
    if (!b) return;
    const n = [0, 1, 2, 3, 4].find(
      n => ![...WALK.values()].some(w => w.J === J && w.n === n) && H.fits(...place(J, n)),
    );
    // (no room beside whoever plays)
    if (n === undefined) return;
    const // (the part that goes with what they like to play, or the one that is missed most: bass, drums, chords)
      like = LIKES[b.name],
      want = L.slice().sort((x, y) => {
        const v = i => (J.song.parts[i].on === like ? 0 : { bass: 1, drums: 2, lute: 3 }[J.song.parts[i].on] || 4);
        return v(x) - v(y);
      })[0],
      on = J.song.parts[want].on;
    b.path = b.then = b.job = null;
    b.stop = true;
    WALK.set(b.name, { J, n, part: want, on: /^(bass|drums)$/.test(on) ? on : like && !/^(bass|drums)$/.test(like) ? like : on, t: 0, there: false }); // prettier-ignore
  };
  // A held resident may ask to join a nearby jam on the page that leads it.
  // Use the same roster and performance as the other musicians, not just a pose.
  // The host's player choices, body and save are not used for the resident.
  const seatTarget = b => {
    // A floating character who is settled in place can play too; instruments.js
    // also supports bodies without hands. The automatic invitation's leg test
    // is for walking over, not for a seat that is already there.
    if (
      !b ||
      !b.held ||
      b.guest ||
      !known(b.name) ||
      folk(b.name) !== b ||
      !b.K.acts ||
      b.deck ||
      b.fly ||
      b.up ||
      b.air > 0.1 ||
      b.inn ||
      b.rider ||
      H.indoors() ||
      TOGETHER.visiting()
    )
      return null;
    // Somebody already in another roster (including one led by a guest) cannot
    // take a second instrument. Nor can somebody walking to a pending part.
    if (WALK.has(b.name) || [...JAMS.values()].some(J => J.crew.has(b.name) || J.seatGone?.has(b.name))) return null;
    let best = null,
      d = REACH;
    for (const J of JAMS.values()) {
      if (!leads(J) || !J.ready || !J.song || J.soft || J.crew.has(b.name) || J.crew.size >= CREW) continue;
      const part = free(J)[0];
      if (part === undefined) continue;
      for (const id of J.crew.keys()) {
        const o = folk(id);
        if (!o || o === b || o.deck || o.fly) continue;
        const r = Math.hypot(o.x - b.x, o.z - b.z);
        if (r < d) ((best = { J, part }), (d = r));
      }
    }
    return best;
  };
  const seatPlaying = b => {
    const w = b && WALK.get(b.name);
    return !!(w && w.seat === b && leads(w.J) && JAMS.get(w.J.id) === w.J && w.J.crew.has(b.name));
  };
  // Called at every end of the seat's action, including permission revocation
  // and body replacement. A pending automatic walk on this host is stopped too.
  const seatLeave = b => {
    if (!b || b.guest) return false;
    const w = WALK.get(b.name),
      own = folk(b.name) === b;
    let done = false;
    for (const J of JAMS.values()) {
      if (!leads(J) || !(own || (w && w.J === J && w.seat === b))) continue;
      if (J.crew.has(b.name)) {
        leave(J, b.name, b);
        changed(J);
        done = true;
      }
    }
    if (w && leads(w.J) && (own || w.seat === b)) {
      WALK.delete(b.name);
      TREK.forget(b);
    } else if (w && w.seat === b && !leads(w.J)) {
      // Defensive cleanup if leadership changed while this seat had a part.
      // Remove our local copy and ask the leader to retire that one resident;
      // never publish a foreign roster as its leader.
      retireSeat(w.J, b.name, b);
      w.J.seatGone.set(b.name, true);
      tell(w.J.by, { a: "join", id: w.J.id, w: b.name, p: -1 });
    }
    return done;
  };
  const seatJoin = (b, prepare) => {
    if (seatPlaying(b)) return true;
    const q = seatTarget(b);
    if (!q) return false;
    const { J, part } = q,
      on = J.song.parts[part].on;
    prepare();
    // The part is free, so takes cannot move or oust another musician.
    takes(J, b.name, part, on);
    WALK.set(b.name, { J, there: true, t: 0, part, on, seat: b });
    changed(J);
    return seatPlaying(b);
  };
  const holds = b => !b.guest && WALK.has(b.name) && folk(b.name) === b;
  const live = (b, dt) => {
    const w = WALK.get(b.name);
    w.t += dt;
    A.leaping(b, dt);
    A.settle(b, dt);
    if (!JAMS.has(w.J.id) || (w.there && !w.J.crew.has(b.name) && w.t > 3)) {
      WALK.delete(b.name);
      TREK.forget(b);
      b.stop = true;
      return;
    }
    if (!w.there) {
      if (!w.to) w.to = place(w.J, w.n);
      const [x, z] = w.to,
        off = Math.hypot(x - b.x, z - b.z);
      if (off > 1.4 && w.t < 45 && !(TREK.there(b) && off < 6)) {
        const q = TREK.next(b, x, z, 1.3, dt);
        if (q) A.go(b, q[0] - b.x, q[1] - b.z, off > 16, dt);
        else A.go(b, 0, 0, false, dt);
        return;
      }
      TREK.forget(b);
      w.there = true;
      w.t = 0;
      const J = w.J;
      if (J.crew.has(b.name)) return; // (somebody else's page has asked for him)
      if (!J.song || Math.hypot(x - b.x, z - b.z) > 30) return void WALK.delete(b.name);
      if (leads(J)) {
        takes(J, b.name, w.part, w.on);
        changed(J);
      } else tell(J.by, { a: "join", id: J.id, w: b.name, p: w.part, o: w.on });
      if (H.speak && Math.random() < 0.7) H.speak(b, H.pick(H.words.fireside.hello));
    }
    b.want = Math.atan2(w.J.at[0] - b.x, w.J.at[1] - b.z);
    b.yaw += A.turn(b.want - b.yaw) * (1 - Math.exp(-dt * 6));
    A.go(b, 0, 0, false, dt);
    if (!b.act) A.strike(b, "jam");
  };
  // of an evening, when nobody asks them to: whoever sits by the fire plays a little, not loud, and not fast. Anybody can join in
  let still = 6;
  const evening = dt => {
    const J = [...JAMS.values()].find(J => J.soft),
      sat = () => A.st.herd.filter(b => !b.guest && b.act === "sit" && b.actK > 0.9 && !b.inn && !b.held && !b.talk && Math.hypot(b.x, b.z) < 15 && Object.hasOwn(H.words.names, b.name)); // prettier-ignore
    if (TOGETHER.visiting()) return;
    const m = A.st.me,
      ok = H.quiet() && Math.hypot(m.x, m.z) < 120;
    if (J && leads(J)) {
      const people = [...J.crew.keys()].filter(id => typeof id === "number"),
        L = sat().map(b => b.name);
      for (const id of J.crew.keys()) if (typeof id === "string" && !L.includes(id) && !WALK.has(id)) (leave(J, id), (J.n++)); // prettier-ignore
      if (people.length) {
        // (now it is somebody's own)
        J.soft = false;
        J.fire = true;
        J.at = [0, 0];
        J.loop = true;
        J.call = 3;
        for (const id of J.crew.keys()) if (typeof id === "string") WALK.set(id, { J, n: WALK.size, there: true, sit: true, t: 0, part: 0, on: "" }); // prettier-ignore
        changed(J);
      } else if (!ok || !J.crew.size) {
        send({ a: "off", id: J.id });
        over(J);
        still = rnd(15, 40);
      }
      return;
    }
    if (J || !ok || JAMS.size) return;
    if ((still -= dt) > 0) return;
    still = 4;
    const L = sat().slice(0, 3);
    if (!L.length) return;
    const b = know(one(TUNES)),
      song = b.songs[0],
      Q = { id: Math.random().toString(36).slice(2, 10) + "eve", by: me(), n: 1, h: b.h, w: 0, song, speed: 0.72, loop: false, ready: true, soft: true, crew: new Map(), at: [0, 0], fire: true, t0: clock() + 1.5, clicked: 99, rounds: 0, call: 1e9 }; // prettier-ignore
    JAMS.set(Q.id, Q);
    const small = { bass: "lute", drums: "chimes", horn: "whistle", gurdy: "squeezebox" };
    L.forEach((b, i) => {
      const p = [0, song.parts.findIndex(q => q.name === "Chords"), song.parts.findIndex(q => q.on === "fiddle")][i],
        like = LIKES[b.name] || "lute";
      if (p >= 0) member(Q, b.name, p, small[like] || like, i ? barFrom(Q, 4 * i) : 0);
    });
    changed(Q);
  };

  // ---- the sound of it
  let heardOf = 0;
  const pan = b => {
    const m = A.st.me,
      a = Math.atan2(b.x - m.x, b.z - m.z) - A.st.yaw,
      d = Math.hypot(b.x - m.x, b.z - m.z);
    return b === m ? 0 : clamp(-Math.sin(a - Math.PI) * Math.min(1, d / 14) * 0.7, -0.7, 0.7);
  };
  const sound = (J, now) => {
    const S = J.song,
      p0 = pos(J),
      ends = J.loop ? 1e9 : (Math.max(0, Math.floor(p0 / S.secs)) + 1) * S.secs;
    const when = p => BAND.at(J.t0 + p / J.speed, now);
    let loudest = 0;
    for (const c of J.crew.values()) {
      const b = folk(c.id);
      if (!b) {
        mute(c);
        continue;
      }
      const m = A.st.me,
        d = Math.hypot(b.x - m.x, b.z - m.z),
        v = d > EAR ? 0 : ((J.soft ? 0.42 : 0.86) * (b === m ? 1.1 : 1)) / (1 + (d / 46) ** 2.4),
        many = 1 / Math.sqrt(Math.max(1, J.crew.size * 0.55));
      loudest = Math.max(loudest, v);
      if (!BAND.ready || v < 0.004) {
        mute(c);
        c.next = null;
        continue;
      }
      if (!c.seat || c.seat.gone) {
        c.seat = BAND.seat();
        c.next = null;
      }
      c.seat.set(v * many, pan(b));
      const N = S.parts[c.part].notes;
      // (from here on: nothing that is past already)
      if (!c.next) {
        const p = Math.max(p0 + 0.03, c.from),
          n = Math.max(0, Math.floor(p / S.secs)),
          i = N.findIndex(q => q[0] + n * S.secs >= p - 0.004);
        c.next = i < 0 ? { i: 0, n: n + 1 } : { i, n };
        c.drone = -1;
      }
      const till = posAt(J, now + AHEAD);
      for (let g = 0; g < 400; g++) {
        const q = N[c.next.i],
          p = q[0] + c.next.n * S.secs;
        if (p > till || p >= ends) break;
        if (++c.next.i >= N.length) c.next = { i: 0, n: c.next.n + 1 };
        // (in the middle of a trick the run is played instead)
        if (c.flair && p >= c.flair.from - 0.005 && p < c.flair.from + c.flair.secs * 0.9) continue;
        if (p < p0 - 0.05) continue;
        const long = q[1] / J.speed;
        if (q.g) BAND.play(c.seat, c.on, q.g, when(p) - 0.05, 0.05, q[3] * 0.6);
        BAND.play(c.seat, c.on, q[2], when(p), c.on === "drums" ? 0.1 : long * 0.94, q[3]);
      }
      // the hurdy-gurdy hums on what the tune comes home to
      if (c.on === "gurdy") {
        const bar = barFrom(J, Math.max(p0, c.from) + 0.02);
        if (bar <= till && bar > c.drone && bar < ends) {
          const next = barFrom(J, bar + 0.02),
            l = (next - bar) / J.speed;
          BAND.play(c.seat, "gurdy", 48 + S.key[0], when(bar), l * 1.02, 0.42, { drone: true });
          BAND.play(c.seat, "gurdy", 55 + S.key[0], when(bar), l * 1.02, 0.28, { drone: true });
          c.drone = bar;
        }
      }
      if (c.flair && !c.flair.told && c.flair.from < till) {
        c.flair.told = true;
        run(J, c, when);
      }
    }
    // it is counted in
    if (p0 < 0 && !J.soft && BAND.ready) {
      const gap = S.beats.length > 1 ? S.beats[1][0] - S.beats[0][0] : 0.5,
        b = folk(J.by);
      if (b) {
        if (!J.clicks || J.clicks.gone) J.clicks = BAND.seat();
        const d = Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z);
        J.clicks.set(0.5 / (1 + (d / 46) ** 2), pan(b));
        for (let k = 4; k > 0; k--) {
          const p = S.beats[0][0] - k * gap;
          if (p > (J.clicked === undefined ? -99 : J.clicked) && p <= posAt(J, now + AHEAD) && p > p0 - 0.05) {
            J.clicked = p;
            BAND.play(J.clicks, "chimes", k === 4 ? 91 : 84, when(p), 0.05, 0.5);
            BAND.play(J.clicks, "drums", 42, when(p), 0.05, 0.9);
          }
        }
      }
    }
    return loudest;
  };
  // the run in the middle of a trick: up through whatever the others play just then, and a chord at the top of it. The drums have a roll of their own
  const run = (J, c, when) => {
    const S = J.song,
      f = c.flair,
      a = inSong(J, f.from),
      W = new Array(12).fill(0);
    for (const p of S.parts)
      if (p.on !== "drums")
        for (const q of p.notes) {
          if (q[0] > a + f.secs) break;
          if (q[0] + q[1] > a) W[((q[2] % 12) + 12) % 12] += Math.min(q[1], 1) * (p.name === "Chords" ? 2 : 1);
        }
    let L = W.map((v, i) => [v, i]).filter(q => q[0] > 0).sort((x, y) => y[0] - x[0]).slice(0, 4).map(q => q[1]); // prettier-ignore
    if (L.length < 3) L = (S.key[1] ? [0, 3, 7] : [0, 4, 7]).map(k => (k + S.key[0]) % 12);
    L.sort((x, y) => x - y);
    const n = Math.round(clamp((f.secs / J.speed) * 7.5, 6, 12)),
      step = (f.secs * 0.8) / n;
    if (c.on === "drums") {
      for (let i = 0; i < n; i++) BAND.play(c.seat, "drums", [38, 38, 45, 45, 41, 36][Math.floor((i / n) * 6)], when(f.from + i * step), 0.1, 0.5 + (0.45 * i) / n); // prettier-ignore
      BAND.play(c.seat, "drums", 49, when(f.from + f.secs * 0.86), 1, 1);
      BAND.play(c.seat, "drums", 36, when(f.from + f.secs * 0.86), 1, 1);
      return;
    }
    const low = { bass: 31, horn: 55, whistle: 72, chimes: 72, lute: 48 }[c.on] || 57,
      note = i => {
        const k = L.length;
        let p = low + ((L[0] - low + 1200) % 12) + 12 * Math.floor(i / k) + ((L[((i % k) + k) % k] - L[0] + 12) % 12);
        return p;
      };
    // (up; the chimes go down again as well)
    for (let i = 0; i < n; i++) BAND.play(c.seat, c.on, note(c.on === "chimes" && i > n / 2 ? n - i : Math.floor((i * 8) / n)), when(f.from + i * step), step * 1.1, 0.55 + (0.35 * i) / n); // prettier-ignore
    const top = note(8);
    for (const p of /^(lute|banjo|squeezebox|fiddle|gurdy)$/.test(c.on) ? [note(3), note(5), top] : [top]) BAND.play(c.seat, c.on, p, when(f.from + f.secs * 0.86), 0.5, 0.95); // prettier-ignore
  };

  // ---- every picture
  let calm = 0, // how long I have stood still at it
    wayed = [],
    bits = [],
    flares = { v: 0, c: [1, 0.7, 0.3] },
    pageT = 0;
  const bodies = () => [
    A.st.me,
    ...A.st.herd,
    ...LOCALS.bodies.values(),
    ...[...TOGETHER.people.values()].map(p => p.b).filter(Boolean),
  ];
  const tick = (dt, moved) => {
    T += dt;
    const now = clock();
    // (a place is given to somebody else once its friend has gone, and their clock is another)
    for (const i of CLOCKS.keys()) if (!TOGETHER.on() || !TOGETHER.people.has(i)) CLOCKS.delete(i);
    if (!TOGETHER.on() && me() === 0) for (const J of [...JAMS.values()]) if (!leads(J)) over(J);
    evening(dt);
    const q = mineIn(),
      m = A.st.me;
    if (q && !can()) quit();
    let loud = 0;
    for (const J of [...JAMS.values()]) {
      if (!leads(J)) {
        ask(J.by);
        retime(J);
        if (!J.song) seek(J);
        // whoever led is gone: the lowest of those who are left goes on; the others wait to hear from them
        if (!TOGETHER.people.has(J.by)) {
          for (const id of [...J.crew.keys()]) if (typeof id === "number" && id !== me() && !TOGETHER.people.has(id)) leave(J, id); // prettier-ignore
          const L = [...J.crew.keys()].filter(id => typeof id === "number").sort((a, b) => a - b);
          if (L[0] === me()) lead(J);
          else if (!L.length || T - (J.last || 0) > 9) over(J);
        } else if (J.pass === me()) lead(J);
        else if (T - (J.last || 0) > 12) over(J);
        if (!JAMS.has(J.id)) continue;
      } else {
        for (const id of [...J.crew.keys()]) if (typeof id === "number" && id !== me() && !TOGETHER.people.has(id)) ((J.n++), leave(J, id)); // prettier-ignore
        if (T - (J.told || -9) > BEAT) say(J);
      }
      if (!J.song || !J.ready) continue;
      if (!leads(J) ? !TOGETHER.visiting() : true) if ((J.call = (J.call === undefined ? 2.5 : J.call) - dt) < 0) ((J.call = rnd(1.2, 2.6)), invite(J)); // prettier-ignore
      const p = pos(J);
      loud = Math.max(loud, sound(J, now));
      // once through
      const n = p < 0 ? 0 : Math.floor(p / J.song.secs);
      if (n > (J.rounds || 0)) {
        J.rounds = n;
        if (J.crew.has(me())) {
          const L = [...J.crew.keys()].filter(id => typeof id === "string");
          H.played(L, n, J.crew.size);
        }
        if (!J.loop && leads(J)) {
          ending(J);
          continue;
        }
      }
    }
    heardOf += ((loud > 0.02 ? Math.min(1, loud * 1.6) : 0) - heardOf) * (1 - Math.exp(-dt * 2));
    SOUND.band(heardOf);
    // hands, feet and heads
    calm = q && !moved ? calm + dt : 0;
    const was = wayed;
    wayed = [];
    const P = [...JAMS.values()].filter(J => J.song && J.ready);
    for (const J of P) {
      const p = pos(J),
        beat = beatAt(J, p);
      for (const c of J.crew.values()) {
        const b = folk(c.id);
        if (!b) continue;
        c.k = Math.min(1, c.k + dt * 2.6);
        const f = flairOf(c, p),
          mineB = c.id === me();
        if (mineB && !b.act && !b.deck && calm > 0.2 && b.amp < 0.25) A.strike(b, "jam");
        if (b.act === "jam" || (b.act === "" && !b.deck)) ways(b, beat, f);
        const at = p < c.from - 0.4 ? -9 : inSong(J, p);
        INSTR.hold(b, c.on, trackOf(J, c), (c.now = { pos: at, beat, k: c.k, flair: f }));
        // (now and then they do a trick by themselves)
        if (typeof c.id === "string" && leads(J) && !J.soft && !c.flair && p > 4 && Math.random() < dt * 0.045) {
          trick(J, c);
          send({ a: "flair", id: J.id, w: c.id, p: c.flair.from, s: c.flair.secs });
        }
      }
    }
    // whoever dances does it in time with what is played there
    let floor = false;
    for (const b of bodies()) {
      if (b.act !== "bop") continue;
      let J = null,
        d = 90;
      for (const Q of P)
        for (const id of Q.crew.keys()) {
          const o = folk(id),
            r = o ? Math.hypot(o.x - b.x, o.z - b.z) : 99;
          if (r < d) ((d = r), (J = Q));
        }
      if (J) ways(b, beatAt(J, pos(J)), 0);
      else if (
        b === m ||
        (!b.guest && ((!TOGETHER.visiting() && A.st.herd.includes(b)) || LOCALS.bodies.get(b.name) === b))
      )
        b.stop = true;
      if (b === m) floor = true;
    }
    for (const b of was)
      if (!wayed.includes(b)) {
        b.jamWays = false;
        if (b.act !== "jam" && b.act !== "bop") b.ways = undefined;
      }
    // those with nothing to do nearby get up and dance, one after the other
    if (!TOGETHER.visiting() && (idle -= dt) < 0) {
      idle = rnd(3, 8);
      const J = P.find(J => !J.soft && J.crew.size && pos(J) > 3);
      if (J) {
        const o = folk([...J.crew.keys()][0]),
          L = o ? A.st.herd.filter(b => !b.guest && !b.held && !b.talk && !b.act && !b.fishing && !b.rider && !b.inn && !b.fly && !b.up && !b.deck && !WALK.has(b.name) && !J.crew.has(b.name) && b.K.acts && b.amp < 0.2 && Math.hypot(b.x - o.x, b.z - o.z) < 45) : []; // prettier-ignore
        if (L.length) {
          const b = one(L);
          b.look = Math.atan2(J.at[0] - b.x, J.at[1] - b.z);
          A.strike(b, "bop");
          b.t = Math.max(b.t || 0, 9);
          setTimeout(() => b.act === "bop" && (b.stop = true), rnd(9000, 20000));
        }
      }
    }
    flares.v = Math.max(0, flares.v - dt * 2.2);
    for (const b of bits) {
      b.t += dt;
      b.p = add(b.p, mul(b.v, dt));
      b.v[1] += dt * 1.2;
      b.v[0] += Math.sin(b.t * 5 + b.w) * dt * 6;
    }
    bits = bits.filter(b => b.t < b.l);
    hud(q);
    if (pageT && (pageT -= dt) <= 0) {
      pageT = 0;
      if (H.pageOpen()) H.show();
    }
    if (floor && moved) m.stop = true;
  };
  let idle = 4;
  // (bare: a cane is put away as long as he plays)
  const ways = (b, beat, f) => {
    b.ways = { reach: 0, glad: 0, low: 0, look: 0, lean: 0, bare: 1, clock: beat, flare: f };
    b.jamWays = true;
    wayed.push(b);
  };
  const ending = J => {
    const L = [...J.crew.keys()].map(folk).filter(Boolean),
      had = J.crew.has(me()),
      soft = J.soft;
    send({ a: "off", id: J.id });
    over(J);
    if (soft) return void (still = rnd(12, 34));
    for (const b of L) if (b === A.st.me || !b.guest) ((b.act = ""), (b.actK = 0), b.deck || A.strike(b, "cheer"), setTimeout(() => b.act === "cheer" && (b.stop = true), 2600)); // prettier-ignore
    SOUND.chime();
    if (had) H.mine();
  };
  // everything goes quiet: one is somewhere else
  const hush = () => {
    if (mineIn()) quit();
    for (const J of [...JAMS.values()]) {
      if (leads(J)) (send({ a: "off", id: J.id }), over(J));
      else for (const c of J.crew.values()) (mute(c), (c.next = null));
    }
    if (heardOf > 0) SOUND.band((heardOf = 0));
    hud(null);
  };

  const scene = (s, out) => {
    const few = H.few();
    let own = null; // (what stands in the world is handed on from picture to picture: it is added to in a copy)
    for (const J of JAMS.values()) {
      if (!J.song || !J.ready) continue;
      const p = pos(J),
        beat = beatAt(J, p),
        thump = Math.exp(-(beat - Math.floor(beat)) * 5);
      let glow = null;
      for (const c of J.crew.values()) {
        const b = folk(c.id);
        if (!b || !c.now) continue;
        const m = s.mons.find(q => q.who === b.id && q.name === b.name);
        if (!m || !m.pose || !m.pose.L) continue;
        const d = s.cam ? len(sub(s.cam.eye, [b.x, b.y, b.z])) : 0;
        if (d > 230) continue;
        if (!own) s.world = own = s.world.slice();
        const r = INSTR.draw(b, m, c.on, trackOf(J, c), c.now, (mesh, M) => s.world.push({ m: mesh, M }), out, d < (few ? 45 : 85)); // prettier-ignore
        const col = INSTR.hue(r.q.g.p);
        // a note rises from it for each that is played, in the colour it has
        const key = r.q.i + ":" + Math.floor(p / J.song.secs);
        if (r.q.on && c.shown !== key && r.q.age < 0.12) {
          c.shown = key;
          if (bits.length < (few ? 22 : 60) && (c.on !== "drums" || r.q.i % 2 === 0)) bits.push({ p: r.tip.slice(), v: [rnd(-2, 2), rnd(5, 8), rnd(-2, 2)], c: col, t: 0, l: rnd(0.9, 1.5), w: rnd(0, 6), r: 0.75 + 0.75 * r.q.g.v }); // prettier-ignore
          if (J.at[0] === 0 && J.at[1] === 0 && c.part === 0) ((flares.v = Math.max(flares.v, 0.5 + 0.5 * r.q.g.v)), (flares.c = col)); // prettier-ignore
        }
        if (c.now.flair && !few) for (let i = 0; i < 2; i++) if (Math.random() < 0.5) bits.push({ p: add(r.tip, [rnd(-2, 2), rnd(-1, 2), rnd(-2, 2)]), v: [rnd(-7, 7), rnd(3, 11), rnd(-7, 7)], c: INSTR.hue(Math.floor(rnd(0, 12))), t: 0, l: rnd(0.4, 0.9), w: 0, r: 0.9, star: 1 }); // prettier-ignore
        // (a round of light under their feet, on the beat)
        if (!b.deck) out.dot([b.x, b.y + 0.5, b.z], 5 + 1.6 * thump, col, 0.1 + 0.16 * thump * r.hot, { s: 0, add: 1 });
        if (c.id === me() || !glow) glow = { p: r.tip, c: col, k: r.flash };
      }
      if (glow && d2(glow.p) < 120)
        out.lamp(add(glow.p, [0, 2, 0]), 22, mix(glow.c, [1, 0.8, 0.5], 0.5), 0.25 + 0.5 * glow.k);
    }
    for (const b of bits) {
      const k = b.t / b.l;
      // (through one's own eyes a note right before them would be as large as a house)
      if (VIEW.on && len(sub(b.p, VIEW.head().at)) < 10) continue;
      out.dot(b.p, b.r * (0.5 + Math.min(1, b.t * 5) * 0.7), b.c, Math.min(1, (1 - k) * 2), { s: b.star ? 2 : 11, add: b.star ? 1 : 0.15, r: b.star ? b.t * 6 : 0.22 * Math.sin(b.t * 6 + b.w) }); // prettier-ignore
    }
    // the fire takes part
    if (flares.v > 0.02 && !H.indoors() && Math.hypot(A.st.me.x, A.st.me.z) < 130) {
      const y = A.high(0, 0);
      for (let k = 0; k < (few ? 4 : 9); k++) {
        const q = (T * 1.4 + k * 0.37) % 1;
        out.dot([Math.sin(k * 2.4) * 1.1, y + 1.4 + q * (3 + flares.v * 5), Math.cos(k * 2.4) * 1.1], (1.5 + flares.v) * (1 - q * 0.7), mix([1, 0.62, 0.2], flares.c, 0.45), 0.85 * flares.v * (1 - q), { s: 3, add: 0.8 }); // prettier-ignore
      }
      out.lamp([0, y + 6, 0], 40, mix([1.3, 0.75, 0.3], flares.c, 0.35), 0.45 * flares.v);
    }
  };
  const d2 = p => Math.hypot(p[0] - A.st.me.x, p[2] - A.st.me.z);

  // ---- the camera: it comes round to the front of who plays, and goes slowly from side to side. A hand on it has it back
  const eye = () => {
    const q = mineIn(),
      m = A.st.me;
    if (!q || calm < 2.2 || m.deck || !q.J.song || H.pageOpen() || H.now() - A.touch() < 7) return null;
    const L = [...q.J.crew.keys()].map(folk).filter(b => b && Math.hypot(b.x - m.x, b.z - m.z) < 32),
      a = A.cv.width / A.cv.height || 1,
      wide = Math.max(0, ...L.map(b => Math.hypot(b.x - m.x, b.z - m.z))),
      mid = L.reduce((s, b) => [s[0] + b.x / L.length, s[1] + b.z / L.length], [0, 0]),
      c = [m.x * 0.4 + mid[0] * 0.6, m.z * 0.4 + mid[1] * 0.6],
      far = (30 + wide * 0.8) * Math.max(1, Math.min(1.75, (1.25 / a) ** 0.62)),
      w = m.yaw + 0.52 * Math.sin((calm - 2.2) * 0.17) + 0.18,
      y = Math.max(m.y, A.high(c[0] + Math.sin(w) * far, c[1] + Math.cos(w) * far) - 3),
      to = [c[0], m.y + m.size * 0.5 + (a < 1 ? -1.5 : 1), c[1]];
    return { eye: [c[0] + Math.sin(w) * far, y + 8 + far * 0.13 + 1.6 * Math.sin(calm * 0.13), c[1] + Math.cos(w) * far], to, fov: 0.62, focus: far }; // prettier-ignore
  };

  // ---- what the buttons say. While I play they are mine: a trick, another part, and putting it away
  const offer = () => {
    const q = mineIn();
    if (!q) return null;
    // (one button; the others fold out of it, as everywhere on foot)
    return { act: ["Show off", flair], fish: null, deck: null, rest: [["Change part", () => H.page()], ["Put it away", quit]] }; // prettier-ignore
  };
  const others = () => {
    if (mineIn()) return [];
    const J = near();
    if (!J) return [];
    const L = [];
    if (can()) L.push(["Join in: " + J.song.title.slice(0, 26), () => join(J)]);
    if (can() && !A.st.me.deck && A.st.me.act !== "bop") L.push(["Dance", () => A.strike(A.st.me, "bop")]);
    return L;
  };

  // ---- the line over the picture: my own part goes by, each note a block, and what is at the mark is played now
  let strip = null,
    g2 = null,
    head = null,
    said = "";
  const hud = q => {
    if (!strip) return;
    const on = !!q && !!q.J.song && !H.pageOpen();
    if (strip.hidden === on) {
      strip.hidden = !on;
      document.body.classList.toggle("jamming", on);
    }
    if (!on) return;
    const { J, c } = q,
      S = J.song,
      p = pos(J),
      s = p < 0 ? p : p % S.secs,
      W = 220,
      Hh = 30,
      X = 44,
      wide = 26, // pixels to a second,
      // (what it is called, only while it begins)
      t = p < 4 ? S.title : "";
    if (t !== said) {
      head.textContent = said = t;
      head.hidden = !t;
    }
    g2.clearRect(0, 0, W, Hh);
    const row = (n, part, mineToo) => {
      const N = part.notes,
        tr = trackOf(J, mineToo ? c : { part: n, on: part.on });
      const lo = tr.lo,
        k = Math.max(5, tr.hi - lo);
      for (const from of p >= S.secs || s > 2 ? [s, s - S.secs] : [s]) {
        let a = 0,
          b = N.length;
        const t0 = from - X / wide - 2;
        while (a < b) {
          const m = (a + b) >> 1;
          if (N[m][0] < t0) a = m + 1;
          else b = m;
        }
        for (; a < N.length; a++) {
          const x = X + (N[a][0] - from) * wide;
          if (x > W) break;
          const l = Math.max(2, Math.round(N[a][1] * wide) - 1),
            y = Math.round(Hh - 5 - ((N[a][2] - lo) / k) * (Hh - 9)),
            now = x <= X && x + l >= X - 1;
          if (mineToo) {
            const h = INSTR.hue(N[a][2]);
            g2.globalAlpha = x + l < X ? 0.35 : 1;
            g2.fillStyle = now ? "#fff" : "rgb(" + h.map(v => (v * 255) | 0).join() + ")";
            g2.fillRect(Math.round(x), y - (now ? 1 : 0), l, now ? 4 : 3);
          } else {
            g2.globalAlpha = 0.16;
            g2.fillStyle = "#fff";
            g2.fillRect(Math.round(x), y, l, 1);
          }
        }
      }
    };
    for (const [n, part] of S.parts.entries()) if (n !== c.part && part.on !== "drums" && [...J.crew.values()].some(q => q.part === n)) row(n, part, false); // prettier-ignore
    row(c.part, S.parts[c.part], true);
    g2.globalAlpha = 0.9;
    g2.fillStyle = "#ffc62e";
    g2.fillRect(X, 0, 1, Hh);
    // how far through it
    g2.globalAlpha = 0.25;
    g2.fillStyle = "#fff";
    g2.fillRect(0, Hh - 1, W, 1);
    g2.globalAlpha = 1;
    g2.fillStyle = "#ffc62e";
    g2.fillRect(0, Hh - 1, Math.round(W * clamp(s / S.secs)), 1);
    if (p < 0) {
      const gap = S.beats.length > 1 ? S.beats[1][0] - S.beats[0][0] : 0.5,
        n = Math.ceil((S.beats[0][0] - p) / gap - 0.001);
      g2.fillStyle = "#fff";
      for (let i = 0; i < Math.min(4, n); i++) g2.fillRect(6 + i * 8, 12, 5, 5);
    }
  };

  // ---- the page
  const fresh = () => (pageT = pageT || 0.12);
  const roll = part => {
    // (a part in small: all of its notes at once)
    const c = document.createElement("canvas"),
      W = (c.width = 120),
      h = (c.height = 18),
      g = c.getContext("2d"),
      N = part.notes,
      lo = Math.min(...N.map(n => n[2])),
      hi = Math.max(lo + 6, ...N.map(n => n[2])),
      secs = Math.min(24, Math.max(4, ...N.slice(-1).map(n => n[0] + n[1])));
    for (const n of N) {
      if (n[0] > secs) break;
      const q = INSTR.hue(n[2]).map(v => (v * 215) | 0);
      g.fillStyle = "rgb(" + q.join() + ")";
      g.fillRect(
        (n[0] / secs) * W,
        h - 3 - ((n[2] - lo) / (hi - lo)) * (h - 4),
        Math.max(1.5, (n[1] / secs) * W - 1),
        2,
      );
    }
    c.className = "roll";
    c.setAttribute("aria-hidden", "true");
    return c;
  };
  const btn = (c, k, f, ...L) => {
    const b = el("button", c, ...L);
    b.type = "button";
    b.dataset.k = k;
    b.onclick = () => (SOUND.pop(), f());
    return b;
  };
  const seg = (name, L, at, f) => {
    const d = el("div", "seg");
    d.setAttribute("role", "group");
    d.setAttribute("aria-label", name);
    for (const [t, v] of L) {
      const b = btn("", name + t, () => f(v), t);
      b.setAttribute("aria-pressed", v === at);
      d.append(b);
    }
    return d;
  };
  let pasting = false,
    asking = "";
  const again = () => H.show();
  const page = p => {
    const was = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : "";
    const q = mineIn(),
      J = q ? q.J : near();
    p.classList.add("tunes");
    if (J && J.song) playing(p, J, q && q.c);
    else {
      if (J) p.append(el("p", "", "Somebody is playing. Their tune is still on its way to you."));
      choosing(p);
    }
    if (was) for (const e of p.querySelectorAll("[data-k]")) if (e.dataset.k === was) setTimeout(() => e.isConnected && e.focus({ preventScroll: true })); // prettier-ignore
  };
  const parts = (S, at, who, f) =>
    el(
      "div",
      "grid parts",
      ...S.parts.map((t, i) => {
        const w = who(i),
          b = btn("it", "part" + i, () => f(i), el("b", "", t.name), roll(t), el("span", "", w || INSTR.NAME[t.on]));
        b.setAttribute("aria-pressed", i === at);
        b.classList.toggle("on", i === at);
        b.classList.toggle("taken", !!w && i !== at);
        return b;
      }),
    );
  const tools = (at, f) =>
    el(
      "div",
      "grid gear",
      ...INSTR.KINDS.map(k => {
        const b = btn("it", "on" + k.id, () => f(k.id), INSTR.icon(k.id), el("b", "", k.name));
        b.title = k.text;
        b.setAttribute("aria-pressed", k.id === at);
        b.classList.toggle("on", k.id === at);
        return b;
      }),
    );
  const playing = (p, J, c) => {
    const S = J.song;
    p.append(
      el("div", "nowon", el("b", "", S.title), el("span", "", (S.by ? S.by + " · " : "") + [...J.crew.values()].map(q => called(q.id) + " (" + INSTR.NAME[q.on].toLowerCase() + ")").join(", "))), // prettier-ignore
      el("h3", "", c ? "Your part" : "Pick a part"),
      parts(S, c ? c.part : -1, i => [...J.crew.values()].filter(q => q.part === i && q !== c).map(q => called(q.id)).join(", "), i => join(J, i, c ? (S.parts[i].on === "drums" || c.on === "drums" ? S.parts[i].on : c.on) : undefined)), // prettier-ignore
    );
    if (!c) return p.append(el("p", "", "You come in with the next bar."));
    p.append(
      el("h3", "", "Your instrument"),
      tools(c.on, on => join(J, c.part, on)),
      el("h3", "", "The tune"),
      seg("Speed", SPEEDS, J.speed, v => tempo(J, v)),
      seg("At the end", [["Play it again", true], ["Stop", false]], J.loop, v => {
        if (leads(J)) ((J.loop = v), changed(J));
        else tell(J.by, { a: "do", id: J.id, l: v ? 1 : 0 });
        // (the next time round is never cut off in the middle: it stops where this one ends)
        J.loop = v;
      }), // prettier-ignore
      el("div", "row", btn("", "other", () => (quit(), again()), "Pick another tune"), btn("", "away", () => (quit(), H.shut()), "Put it away")), // prettier-ignore
    );
  };
  const choosing = p => {
    const S = chosen(),
      b = BOOK.get(pick.h),
      on = pick.on || S.parts[pick.p] && S.parts[pick.p].on || "lute"; // prettier-ignore
    if (!S.parts[pick.p]) pick.p = 0;
    const line = (t, name, own) => {
      const h = sum(t),
        q = btn("tune", "t" + h, () => ((pick = { h: know(t).h, w: 0, p: 0, on: pick.on, v: pick.v, l: pick.l }), (asking = ""), again()), el("b", "", name)); // prettier-ignore
      q.setAttribute("aria-pressed", h === pick.h);
      q.classList.toggle("on", h === pick.h);
      if (!own) return q;
      const x = btn("bin", "x" + h, () => {
        if (asking !== h) return ((asking = h), again());
        asking = "";
        mine = mine.filter(o => sum(o.t) !== h);
        shelve();
        if (pick.h === h) pick = null;
        again();
      }, asking === h ? "Sure?" : "Remove"); // prettier-ignore
      x.setAttribute("aria-label", "Remove " + name);
      return el("div", "own", q, x);
    };
    const file = el("input");
    file.type = "file";
    file.accept = ".abc,.txt,text/plain,text/vnd.abc";
    file.hidden = true;
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      if (f.size > ABC.MOST.letters * 2) return H.toast("That's more than a book of tunes. Up to 400 KB, please.", "Too big"); // prettier-ignore
      try {
        if (bring(await f.text(), f.name.replace(/\.[^.]*$/, "").slice(0, 60))) again();
      } catch (e) {
        H.toast("Your browser wouldn't hand it over. Copy what's in it, and paste it here.", "It wouldn't open");
      }
    };
    const start = () => btn("go", "go" + (start.n = (start.n || 0) + 1), begin, "Start playing");
    p.append(
      el(
        "p",
        "",
        "Pick a tune and play one part of it. Friends and neighbours take the others, and you're all in time.",
      ),
      el(
        "div",
        "tunelist",
        ...TUNES.map(t => line(t, know(t).songs[0].title)),
        ...shelf().map(q => line(q.t, q.n, true)),
      ),
      el("div", "row", btn("", "load", () => file.click(), "Load an ABC file"), btn("", "paste", () => ((pasting = !pasting), again()), "Paste ABC"), file), // prettier-ignore
    );
    if (pasting) {
      const t = el("textarea", "code");
      t.rows = 7;
      t.placeholder = "X:1\nT:My tune\nK:G\nGABc d2d2 | …";
      t.setAttribute("aria-label", "A tune in ABC");
      t.spellcheck = false;
      p.append(t, el("div", "row", btn("go", "use", () => { if (bring(t.value)) ((pasting = false), again()); }, "Use this"))); // prettier-ignore
      setTimeout(() => t.isConnected && t.focus());
    }
    if (b.songs.length > 1) {
      const s = el("select");
      s.setAttribute("aria-label", "Which tune in the file");
      b.songs.forEach((q, i) =>
        s.append(Object.assign(el("option", "", q.title), { value: i, selected: i === pick.w })),
      );
      s.onchange = () => ((pick.w = +s.value), (pick.p = 0), again());
      p.append(el("label", "set", el("span", "", "There are " + b.songs.length + " tunes in it"), s));
    }
    p.append(
      start(),
      el("h3", "", "Your part"),
      parts(S, pick.p, () => "", i => ((pick.p = i), (pick.on = S.parts[i].on === "drums" ? "drums" : pick.on === "drums" ? "" : pick.on), again())), // prettier-ignore
      el("h3", "", "Your instrument"),
      tools(on, k => ((pick.on = k), again())),
      el("h3", "", "How it goes"),
      seg("Speed", SPEEDS, pick.v || 1, v => ((pick.v = v), again())),
      seg("At the end", [["Play it again", true], ["Stop", false]], pick.l !== false, v => ((pick.l = v), again())), // prettier-ignore
      start(),
    );
  };

  return {
    start: h => {
      H = h;
      A = h.api;
      INSTR.start(h);
      strip = $("jam");
      if (strip) {
        head = strip.querySelector("span");
        g2 = strip.querySelector("canvas").getContext("2d");
      }
    },
    tick,
    scene,
    eye,
    offer,
    others,
    page,
    heard,
    hush,
    quit,
    flair,
    begin,
    join,
    byFire: () => H.byFire(),
    bring,
    holds,
    live,
    near,
    seatPlaying,
    seatCanJoin: b => !!seatTarget(b),
    seatJoin,
    seatLeave,
    // do I play?
    get on() {
      return !!mineIn();
    },
    // is there anything of it to be heard here?
    get loud() {
      return heardOf > 0.05;
    },
    // for a film and for a look at it: another clock, and what is going on
    clock: f => (clock = f),
    get all() {
      return JAMS;
    },
    pos,
    beatAt,
    mineIn,
    LIKES,
    walk: WALK,
  };
})();
