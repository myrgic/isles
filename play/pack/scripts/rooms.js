// Rooms on the isles: a territory on the map is a channel of the shared IRC, and whoever stands in it is in that channel. Leave it and you have left. What is typed there is said there, and what others say there, from wherever they are, shows on the page.
// This is a face for the Stage connector's irc_ tools and keeps no conversation of its own. It needs a line to them, which area/line.js gives (it serves this page and holds the link; the page never sees it). Without one nothing here shows, and talk stays between the browsers as before.
// With friends over the host's territories hold for all. A friend with a line of their own speaks as themselves; for one without, the host's page passes words on, as "<Ben> hello".
// Territories: {name, room: "#channel", and one of isle: an island's id | at: [x, z], r | pts: [[x, z], ...]}. The smallest one around you counts. The usual ones are in words.js, one's own in what is kept (S.rooms). Author: Cog.
"use strict";
const ROOMS = (() => {
  const LINE = typeof STAGE_LINE === "string" ? STAGE_LINE : "",
    FAR = B3_ISLES.FAR,
    DWELL = 0.8,
    MOST = 40,
    KEY = "isles.joined",
    $ = i => document.getElementById(i);
  let H = null,
    A = null,
    N = null,
    me = "",
    trouble = "",
    theirs = null,
    here = null,
    next = null,
    nextT = 0,
    clock = 0,
    drawing = null,
    lined = [],
    asked = "",
    wasL = null,
    wasFrom = null,
    list = null;
  const rooms = new Map(),
    before = new Set(),
    pass = [];

  // ---- the line: one call, one tool
  const call = async (tool, args = {}, o = {}) => {
    let r, q;
    try {
      r = await fetch(
        "/stage",
        Object.assign(
          {
            method: "POST",
            headers: { "content-type": "application/json", "x-stage-line": LINE },
            body: JSON.stringify({ tool, args }),
          },
          o,
        ),
      );
      q = await r.json();
    } catch (e) {
      const x = new Error("The line is down. Is area/line.js still running?");
      x.down = true;
      throw x;
    }
    if (q.error) {
      const x = new Error(q.error);
      x.down = r.status !== 409;
      throw x;
    }
    return q.ok;
  };
  const nap = ms => new Promise(ok => setTimeout(ok, ms)),
    newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, "0")).join("");
  const cut = (s, n) => {
    const e = new TextEncoder();
    while (e.encode(s).length > n) s = [...s].slice(0, -1).join("");
    return s;
  };

  // ---- territories
  const num = (v, lo, hi) => typeof v === "number" && v >= lo && v <= hi,
    spot = q => Array.isArray(q) && q.length === 2 && num(q[0], -FAR, FAR) && num(q[1], -FAR, FAR);
  // (another's list may only name channels of the isles: nobody is led to talk into any other)
  const clean = (L, strange) =>
    Array.isArray(L)
      ? L.slice(0, MOST)
          .map(t => {
            if (
              !t ||
              typeof t !== "object" ||
              typeof t.room !== "string" ||
              !(strange ? /^#isles-[a-z0-9-]{1,40}$/i : /^#[a-z0-9_-]{1,48}$/i).test(t.room)
            )
              return null;
            const o = { name: N.clean(t.name, 32) || t.room, room: t.room.toLowerCase() };
            if (H.isles.L.some(i => i.id === t.isle)) o.isle = t.isle;
            else if (Array.isArray(t.pts) && t.pts.length > 2 && t.pts.length <= 64 && t.pts.every(spot))
              o.pts = t.pts.map(q => [q[0], q[1]]);
            else if (spot(t.at) && num(t.r, 3, FAR)) {
              o.at = [t.at[0], t.at[1]];
              o.r = t.r;
            } else return null;
            return o;
          })
          .filter(Boolean)
      : [];
  const own = () => {
    const L = H.kept();
    return L ? clean(L) : clean(H.words.rooms);
  };
  const all = () => {
    const from = N.visiting() ? theirs : H.kept();
    if (!list || wasL !== from || wasFrom !== N.visiting()) {
      wasL = from;
      wasFrom = N.visiting();
      list = N.visiting() ? theirs || [] : own();
    }
    return list;
  };
  const edit = L => {
    H.keepRooms(L);
    list = null;
    next = null;
    redraw();
  };
  const size = t => {
    if (t.isle) return Math.PI * (H.isles.L.find(i => i.id === t.isle) || { r: 0 }).r ** 2 * 1.8;
    if (t.at) return Math.PI * t.r * t.r;
    let a = 0;
    t.pts.forEach((p, i) => {
      const q = t.pts[(i + 1) % t.pts.length];
      a += p[0] * q[1] - q[0] * p[1];
    });
    return Math.abs(a) / 2;
  };
  const inside = (t, x, z) => {
    if (t.isle) {
      const i = H.isles.at(x, z, 1.4);
      return !!i && i.id === t.isle;
    }
    if (t.at) return Math.hypot(x - t.at[0], z - t.at[1]) < t.r;
    let c = false;
    for (let i = 0, j = t.pts.length - 1; i < t.pts.length; j = i++) {
      const [a, b] = t.pts[i],
        [d, e] = t.pts[j];
      if (b > z !== e > z && x < ((d - a) * (z - b)) / (e - b) + a) c = !c;
    }
    return c;
  };
  const at = (x, z) => {
    let best = null;
    for (const t of all()) if (inside(t, x, z) && (!best || size(t) < size(best))) best = t;
    return best;
  };

  // ---- a channel somebody of ours stands in: joined, read as it goes on, and left. A seat has only a few reads that may wait for news, for all its pages together: the room I stand in takes one, and a guest's is asked every three seconds
  class Room {
    constructor(name) {
      this.name = name;
      this.L = [];
      this.seen = new Set();
      this.over = false;
      this.in = false;
      this.older = "";
      this.heard = new AbortController();
      this.done = this.run();
    }
    async run() {
      let wait = 2;
      for (;;) {
        if (this.over) return;
        try {
          if (!this.in) {
            await call("irc_join", { channel: this.name, create: true });
            this.in = true;
            ours(this.name, true);
            if (this.over) return;
          }
          let cursor = "";
          trouble = "";
          for (;;) {
            const mine = here && here.room === this.name,
              r = await call(
                "irc_sync",
                cursor ? { channel: this.name, cursor, wait_s: mine ? 25 : 0 } : { channel: this.name },
                { signal: this.heard.signal },
              );
            if (this.over) return;
            if (r.account) me = r.account;
            if (!cursor && !this.older) this.older = r.before || "";
            this.add(r.messages || []);
            wait = 2;
            if (trouble) {
              trouble = "";
              redraw();
            }
            if (r.gap && cursor) {
              cursor = "";
              continue;
            }
            const c = r.cursor || cursor;
            if (!c || (!mine && cursor && !r.more)) await nap(3000);
            cursor = c;
          }
        } catch (e) {
          if (this.over) return;
          trouble = e.message;
          if (!e.down) this.in = false;
          redraw();
          await nap(wait * 1000);
          wait = Math.min(30, wait * 2);
        }
      }
    }
    add(M, front) {
      const L = [];
      for (const m of M) {
        if (!m || typeof m.id !== "string" || this.seen.has(m.id)) continue;
        this.seen.add(m.id);
        const nick = N.clean(m.nick, 24) || "somebody",
          x = N.clean(m.text, 400),
          p = /^<([^<>]{1,16})> (.+)$/.exec(x);
        if (x)
          L.push({
            w: p ? p[1] : nick,
            by: p ? nick : "",
            x: p ? p[2] : x,
            a: !!m.action,
            t: Date.parse(m.time) || Date.now(),
          });
      }
      if (!L.length) return;
      if (front) this.L = L.concat(this.L);
      else {
        this.L = this.L.concat(L).slice(-300);
        for (const p of N.people.values()) if (p.room && p.room.room === this.name && !p.line) tell(p, L);
      }
      redraw();
    }
    async back() {
      if (!this.older) return;
      const r = await call("irc_sync", { channel: this.name, before: this.older });
      this.older = r.before || "";
      this.add(r.messages || [], true);
      redraw();
    }
    // (whoever was in a channel before the isles put them there stays in it)
    async leave() {
      this.over = true;
      this.heard.abort();
      await this.done;
      if (this.in && !before.has(this.name) && !rooms.has(this.name))
        try {
          await call("irc_part", { channel: this.name });
          if (!rooms.has(this.name)) ours(this.name, false);
          else {
            rooms.get(this.name).in = false;
          }
        } catch (e) {}
    }
  }
  // what the isles have joined, for a page that was shut in the middle of it
  const joined = () => {
      try {
        const L = JSON.parse(localStorage.getItem(KEY) || "[]");
        return Array.isArray(L) ? L.filter(c => typeof c === "string") : [];
      } catch (e) {
        return [];
      }
    },
    ours = (c, on) => {
      try {
        localStorage.setItem(
          KEY,
          JSON.stringify([
            ...new Set(
              joined()
                .filter(k => k !== c)
                .concat(on && !before.has(c) ? [c] : []),
            ),
          ]),
        );
      } catch (e) {}
    };
  const begin = async () => {
    for (let wait = 2; ; wait = Math.min(30, wait * 2))
      try {
        const st = await call("irc_status"),
          L = (await call("irc_channels")).channels || [],
          left = joined();
        for (const c of L) if (c.joined && !left.includes(c.name.toLowerCase())) before.add(c.name.toLowerCase());
        me = st.account || st.nick || "";
        trouble = "";
        asked = "ready";
        for (const c of left)
          if (!rooms.has(c) && L.some(q => q.joined && q.name.toLowerCase() === c))
            call("irc_part", { channel: c })
              .then(() => {
                if (!rooms.has(c)) ours(c, false);
              })
              .catch(() => {});
        redraw();
        return;
      } catch (e) {
        trouble = e.message;
        redraw();
        await nap(wait * 1000);
      }
  };

  // ---- saying something: one after the other, and the same word never twice
  let saying = Promise.resolve();
  const say = (room, x) => {
    const id = newId(),
      args = { channel: room, request_id: id, text: cut(x, 320) };
    saying = saying.then(async () => {
      for (let k = 0; ; k++)
        try {
          const r = await call("irc_send", args);
          if (r.state === "refused") H.toast(r.reason || "The room wouldn't have it.", "Not said in " + room);
          else if (r.state === "outcome_unknown") H.toast("It may not have got through.", room);
          return;
        } catch (e) {
          if (!e.down || k === 2) {
            H.toast(e.message, "Not said in " + room);
            return;
          }
          await nap(1500);
        }
    });
    return saying;
  };
  const active = () => !!LINE && asked === "ready" && H.open() && (!N.visiting() || !!theirs);
  const as = (who, x) =>
    who.toLowerCase() === me.toLowerCase() ? x : "<" + (who.replace(/[<>]/g, "").trim() || "A friend") + "> " + x;
  // what I typed; and what a friend without a line did
  const said = x => {
    if (active() && here && rooms.has(here.room)) say(here.room, as(N.myName, x));
  };
  const passOn = (p, x) => {
    if (!active() || N.visiting() || p.line || !p.room) return;
    const t = clock;
    while (pass.length && t - pass[0] > 10) pass.shift();
    if (pass.length >= 12) return;
    pass.push(t);
    say(p.room.room, "<" + (p.who.replace(/[<>]/g, "").trim() || "A friend") + "> " + x);
  };
  const tell = (p, L, fresh) =>
    N.tell(p.id, {
      t: "irc",
      r: p.room ? p.room.room : "",
      f: fresh ? 1 : 0,
      L: L.slice(-12).map(m => [m.w, m.by, m.x, m.a ? 1 : 0, m.t]),
    });

  // ---- from the host: their territories (null: they have no line, or it is shut), and what is said where I stand when I have no line
  const told = m => {
    if (m.t === "rooms") {
      const had = !!theirs;
      theirs = m.L === null ? null : clean(m.L, true);
      list = null;
      if (theirs && !had)
        H.toast(
          "What you type is said in the room you stand in too, on their shared IRC. The room is named at the top left.",
          "There are rooms here",
        );
      if (!theirs) lined = [];
      redraw();
    } else if (m.t === "irc" && Array.isArray(m.L) && !LINE) {
      const r = typeof m.r === "string" ? m.r.slice(0, 49) : "";
      if (m.f) lined = lined.filter(q => q.r !== r);
      for (const q of m.L.slice(-12))
        if (Array.isArray(q) && typeof q[2] === "string")
          lined.push({
            r,
            w: N.clean(q[0], 24) || "somebody",
            by: N.clean(q[1], 24),
            x: N.clean(q[2], 400),
            a: !!q[3],
            t: num(q[4], 0, 9e15) ? q[4] : Date.now(),
          });
      lined = lined.slice(-60);
      redraw();
    }
  };
  const hosts = () => (active() && !N.visiting() ? all() : null),
    reset = () => {
      theirs = null;
      list = null;
      lined = [];
      here = next = null;
      redraw();
    };

  // ---- a moment: who stands where. A step over the edge and back again changes nothing
  const tick = dt => {
    clock += dt;
    if (!H) return;
    const m = A.st.me,
      vis = N.visiting(),
      on = vis ? !!theirs : active(),
      t = on ? at(m.x, m.z) : null;
    if (drawing) {
      const P = drawing.pts,
        l = P[P.length - 1];
      if (Math.hypot(m.x - l[0], m.z - l[1]) > drawing.step) {
        P.push([Math.round(m.x * 10) / 10, Math.round(m.z * 10) / 10]);
        if (P.length >= 64) {
          drawing.pts = P.filter((_, i) => !(i % 2));
          drawing.step *= 2;
        }
        redraw();
      }
    }
    if ((t && t.room) !== (here && here.room)) {
      if (next !== t) {
        next = t;
        nextT = 0;
      } else if ((nextT += dt) > DWELL || !on) {
        here = t;
        next = null;
        redraw();
      }
    } else {
      next = null;
      here = t;
    }
    const want = new Set();
    if (active()) {
      if (here) want.add(here.room);
      if (!vis)
        for (const p of N.people.values()) {
          if (p.line || !p.b) {
            p.room = null;
            continue;
          }
          const r = at(p.b.x, p.b.z);
          if ((r && r.room) !== (p.room && p.room.room)) {
            if ((p.roomT = (p.roomT || 0) + dt) > DWELL) {
              p.room = r;
              p.roomT = 0;
              const k = r && rooms.get(r.room);
              tell(p, k ? k.L : [], true);
            }
          } else p.roomT = 0;
          if (p.room) want.add(p.room.room);
        }
    }
    for (const c of want) if (!rooms.has(c)) rooms.set(c, new Room(c));
    for (const [c, r] of rooms)
      if (!want.has(c)) {
        rooms.delete(c);
        r.leave();
      }
    if (clock - shownAt > 1) feed();
  };
  // the edges of the rooms, on the ground; an island's own edge is the sea
  const scene = (out, land) => {
    if (!H || !(drawing || (N.visiting() ? theirs : active()))) return;
    const m = A.st.me,
      dots = (P, shut, c, a) => {
        let n = 0;
        for (let i = 0; i < P.length - (shut ? 0 : 1); i++) {
          const p = P[i],
            q = P[(i + 1) % P.length],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]),
            k = Math.max(1, Math.round(l / 2.6));
          for (let j = 0; j < k && n < 160; j++, n++) {
            const x = p[0] + ((q[0] - p[0]) * j) / k,
              z = p[1] + ((q[1] - p[1]) * j) / k;
            if (Math.hypot(x - m.x, z - m.z) < 110) out.dot([x, land(x, z) + 0.3, z], 0.6, c, a, { lie: 1, s: 1 });
          }
        }
      };
    for (const t of all())
      if (!t.isle) {
        const P =
          t.pts ||
          Array.from({ length: 40 }, (_, i) => [
            t.at[0] + Math.sin((i / 20) * Math.PI) * t.r,
            t.at[1] + Math.cos((i / 20) * Math.PI) * t.r,
          ]);
        dots(P, true, [1, 0.96, 0.8], here && here.room === t.room ? 0.8 : 0.38);
      }
    if (drawing) dots(drawing.pts.concat([[m.x, m.z]]), false, [1, 0.62, 0.2], 1);
  };

  // ---- on the page: the room's name, and the last that was said in it
  let shownAt = -9;
  const mine = () =>
    LINE
      ? here && rooms.has(here.room)
        ? rooms.get(here.room).L
        : []
      : here
        ? lined.filter(m => m.r === here.room)
        : [];
  const row = (m, time) => {
    const e = H.el("div", "msg"),
      w = H.el("b", "", m.w);
    e.append(
      ...(time
        ? [H.el("time", "", new Date(m.t).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }))]
        : []),
      w,
      ...(m.by ? [H.el("span", "dim", " through " + m.by)] : []),
      m.a ? " " + m.x : ": " + m.x,
    );
    return e;
  };
  const feed = () => {
    shownAt = clock;
    const b = $("room"),
      f = $("feed"),
      on = drawing || LINE || theirs;
    b.hidden = !on;
    if (!on) {
      f.replaceChildren();
      return;
    }
    const t = drawing
      ? "Walk round the edge, then press here"
      : trouble && LINE
        ? "No line to the rooms"
        : !LINE || active()
          ? here
            ? here.name + " " + here.room
            : "No room here"
          : asked !== "ready"
            ? "Looking for the rooms…"
            : !H.open()
              ? "Rooms are shut"
              : "No rooms here";
    if (b.textContent !== t) b.textContent = t;
    b.classList.toggle("now", !!drawing);
    const L = drawing
        ? []
        : mine()
            .filter(m => Date.now() - m.t < 45000)
            .slice(-4),
      k = L.map(m => m.t + m.w + m.x).join("\n");
    if (f.dataset.k !== k) {
      f.dataset.k = k;
      f.replaceChildren(...L.map(m => row(m)));
    }
  };
  const redraw = () => {
    if (!H) return;
    feed();
    if ($("book").open && $("page").dataset.tab === "rooms") {
      const a = document.activeElement;
      if (a && /^(INPUT|SELECT)$/.test(a.tagName) && $("page").contains(a)) {
        const o = $("said");
        if (o) {
          o.replaceChildren(...talk());
          o.scrollTop = 1e6;
        }
      } else H.show("rooms");
    }
  };
  const talk = () => {
    const L = mine();
    return L.length ? L.slice(-120).map(m => row(m, true)) : [H.el("p", "dim", "Nothing has been said here yet.")];
  };
  const slug = s =>
    "#isles-" +
    (s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "room");

  // ---- drawing one: a circle about where I stand, or its edge walked
  const finish = () => {
    const d = drawing;
    drawing = null;
    const t = { name: d.name, room: d.room, pts: d.pts };
    if (d.pts.length < 3 || size(t) < 30) {
      H.toast("That was too small for anybody to stand in.", "No new room");
      redraw();
      return;
    }
    add(t);
  };
  const add = t => {
    const L = clean([t]);
    if (!L.length) return;
    edit(
      own()
        .filter(q => q.name !== t.name)
        .concat(L)
        .slice(-MOST),
    );
    H.toast("Whoever stands in it is in " + L[0].room + ".", L[0].name);
  };
  const page = p => {
    const el = H.el,
      b = (t, f) => {
        const e = el("button", "", t);
        e.onclick = f;
        return e;
      },
      oops = t => {
        const e = el("p", "oops", t);
        e.setAttribute("role", "alert");
        return e;
      };
    if (!LINE && !theirs) {
      p.append(
        el(
          "p",
          "",
          "A territory on the map can be a room of the shared IRC. That takes a line to the Stage, which area/line.js gives this page.",
        ),
      );
      return;
    }
    if (trouble && LINE) p.append(oops(trouble));
    if (here) {
      const who = el("p", "dim", "");
      p.append(
        el("p", "", el("b", "", here.name), " is ", el("b", "", here.room), ". Leave it and you leave the room."),
        who,
      );
      if (LINE && rooms.has(here.room) && rooms.get(here.room).in) {
        const c = here.room;
        call("irc_members", { channel: c })
          .then(r => {
            const L = (r.members || []).map(m => N.clean(m.nick, 24) + (m.away ? " (away)" : ""));
            who.textContent = "In it: " + L.join(", ") + ".";
          })
          .catch(() => {});
      }
      const o = el("div", "said", ...talk());
      o.id = "said";
      p.append(o);
      queueMicrotask(() => {
        o.scrollTop = 1e6;
      });
      const r = rooms.get(here.room);
      if (r && r.older)
        p.append(
          el(
            "div",
            "row",
            b("Earlier", () => r.back().catch(e => H.toast(e.message))),
          ),
        );
    } else
      p.append(
        el(
          "p",
          "",
          active() || theirs
            ? "You aren't standing in a room. Walk into one of these."
            : H.open()
              ? "Looking for the rooms…"
              : "The rooms are shut: nothing you type leaves the isles.",
        ),
      );
    const mineToo = !N.visiting();
    p.append(
      el("h3", "", "On the map"),
      ...all().map(t => {
        const e = el(
          "div",
          "pair",
          el(
            "span",
            "",
            t.name,
            " ",
            el("span", "dim", t.room + (t.pts ? ", walked" : t.at ? ", a circle" : ", all of it")),
          ),
        );
        if (mineToo) {
          const x = b("Remove", () => edit(own().filter(q => q.name !== t.name || q.room !== t.room)));
          x.setAttribute("aria-label", "Remove " + t.name);
          e.append(x);
        }
        return e;
      }),
    );
    if (!mineToo) {
      p.append(el("p", "dim", "These are your host's."));
      return;
    }
    const f = (l, id, ph) => {
        const i = el("input", ""),
          q = el("label", "", l);
        i.id = q.htmlFor = id;
        i.placeholder = ph;
        i.autocomplete = "off";
        return [q, i];
      },
      [l1, i1] = f("Its name", "roomname", "The lookout"),
      [l2, i2] = f("Its channel", "roomchan", "#isles-the-lookout");
    i1.maxLength = 32;
    i2.maxLength = 49;
    i1.oninput = () => {
      i2.placeholder = slug(i1.value || "The lookout");
    };
    const s = el(
        "select",
        "",
        ...[
          ["8", "Small"],
          ["18", "Middling"],
          ["40", "Large"],
        ].map(([v, t]) => {
          const o = el("option", "", t);
          o.value = v;
          return o;
        }),
      ),
      sl = el("label", "", "A circle's size");
    s.id = sl.htmlFor = "roomsize";
    s.value = "18";
    const bad = oops("");
    bad.hidden = true;
    const take = () => {
        const n = N.clean(i1.value, 32),
          c = (i2.value.trim() || slug(n)).toLowerCase();
        const e = !n
          ? "Give it a name first."
          : !/^#[a-z0-9_-]{1,48}$/.test(c)
            ? "A channel begins with # and has only letters, digits, - and _."
            : "";
        bad.textContent = e;
        bad.hidden = !e;
        return e ? null : { name: n, room: c };
      },
      m = A.st.me;
    p.append(
      el("h3", "", "Make a room"),
      bad,
      el("div", "set", l1, i1, l2, i2, sl, s),
      el(
        "div",
        "row",
        b("A circle round me", () => {
          const t = take();
          if (t) {
            document.activeElement.blur();
            add(Object.assign(t, { at: [Math.round(m.x), Math.round(m.z)], r: +s.value }));
          }
        }),
        b("Walk its edge", () => {
          const t = take();
          if (!t) return;
          drawing = Object.assign(t, { pts: [[m.x, m.z]], step: 3 });
          $("book").close();
          redraw();
        }),
      ),
      el(
        "div",
        "row",
        b(H.open() ? "Shut the rooms" : "Open the rooms", () => {
          H.setOpen(!H.open());
          redraw();
        }),
        ...(H.kept() ? [b("The usual rooms again", () => edit(null))] : []),
      ),
      el(
        "p",
        "dim",
        "With friends over they use your rooms. For a friend without a line of their own, this page says their words there with their name in front, and shows them what is said in the room they stand in, the last few lines from before they came too.",
      ),
    );
  };
  const start = h => {
    H = h;
    A = h.api;
    N = TOGETHER;
    $("room").onclick = () => {
      if (drawing) finish();
      else H.show("rooms");
      if (!$("book").open) A.cv.focus();
    };
    if (LINE) {
      begin();
      addEventListener("pagehide", () => {
        for (const r of rooms.values())
          if (r.in && !before.has(r.name)) call("irc_part", { channel: r.name }, { keepalive: true }).catch(() => {});
      });
    }
    redraw();
  };
  return {
    start,
    tick,
    scene,
    page,
    said,
    passOn,
    told,
    hosts,
    reset,
    at,
    line: !!LINE,
    active,
    add,
    edit,
    get here() {
      return here;
    },
    get rooms() {
      return rooms;
    },
    get lines() {
      return mine();
    },
    get me() {
      return me;
    },
    get trouble() {
      return trouble;
    },
    get drawing() {
      return drawing;
    },
    get all() {
      return all();
    },
  };
})();
