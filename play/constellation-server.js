#!/usr/bin/env node
// A constellation: friends' isles that share one chart and the packs they play with, kept in one place that is always there. This is that place: one file with nothing to install, for Node 18 or later, on any computer of one's own. constellation.js is the game's side. It lies beside the game (myrgic.com/isles/play/constellation-server.js) and is not a part of it.
//   node constellation-server.js --name HoloNet          listens on this computer alone, at 47620, and keeps everything in ./constellation
//     --port N   --dir FOLDER   --at https://where.it.is  (what is written in the link; a tunnel or a proxy brings the outside here)   --link new (once: another link, and the old one is good for nothing)   --host 0.0.0.0 (for all of one's own network; without a proxy nothing on the way is secret)
// What it does: it is one more member of a fleet (fleet.js), who never goes home. It says the same things as a friend with the same chart does (fleet, home, berth, berths), and its numbers hold. So a place has two halves, which constellation and which number: "HoloNet, place 7". The islands in the middle are the same in all of them, and are the ground they share.
// It keeps packs as well (packs.js), and says whose door is open. It is not in the way between two who play together, and sees nothing of that.
// Whoever has the link is in, and may read and add. An island or a pack is only changed by the page that brought it: each says a key of its own, which it tells to nobody else, friends included. All of it is data and never run, and every game checks what it gets once more. Author: Cog.
"use strict";
const http = require("http"),
  fs = require("fs"),
  path = require("path"),
  { createHash, randomBytes, timingSafeEqual, webcrypto } = require("crypto");
const PORT = 47620,
  // the rule by which a new chart is laid out, as chart.js has it. Each constellation keeps its own in its file, so that one can be raised by itself later: a game that lays out by another rule stays out
  FRAME = { chart: "hexagons/2", apart: 1200, places: 42, ground: "myrgic-isles" },
  // (24 friends' islands is what a game keeps, and its own)
  MOST = {
    isles: 25,
    packs: 24,
    // (the fullest map of the widest island with things put out is some 29000 letters)
    isle: 48000,
    sync: 1600000,
    pack: 400000,
    body: 1700000,
    put: 24,
    doors: 32,
    gone: 200,
  },
  // how large an island may be (made.js). Where the others lie hangs on every size, so one without is turned away and never guessed at
  SIZE = [30, 256],
  // up to how wide nobody has to move aside, and from how many wider ones on all places move apart alike (chart.js)
  HOLDS = 128,
  MANY = 5,
  KEY = /^[0-9a-z]{16}$/,
  SECRET = /^[a-km-np-z2-9]{26}$/,
  DOOR = /^[a-km-np-z2-9]{24}$/,
  ISLE = /^i_[a-z0-9]{4,12}$/,
  PACK = /^[a-z][a-z0-9-]{1,23}$/,
  AWAKE = 45000; // (a door that nobody has spoken of for that long is shut)
const letters = (abc, n) =>
    Array.from({ length: n }, () => abc[Math.floor((randomBytes(4).readUInt32BE() / 2 ** 32) * abc.length)]).join(""),
  secret = () => letters("abcdefghijkmnpqrstuvwxyz23456789", 26),
  sha = t => createHash("sha256").update(t).digest(),
  plain = (v, n) =>
    typeof v === "string"
      ? v
          .replace(/[\p{Cc}\p{Cf}]/gu, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, n)
      : "",
  whole = (n, most) => Number.isInteger(n) && n >= 1 && n <= most,
  sized = r => typeof r === "number" && r >= SIZE[0] && r <= SIZE[1],
  thing = q => !!q && typeof q === "object" && !Array.isArray(q);

// ---- what is kept: DIR/constellation.json, and DIR/packs/ID.json as each came
const open = (dir, name, link) => {
  const file = path.join(dir, "constellation.json"),
    packs = path.join(dir, "packs");
  fs.mkdirSync(packs, { recursive: true, mode: 0o700 });
  // (written beside and put in its place, so that there is always a whole one)
  const write = (f, t) => {
    const d = fs.openSync(f + ".new", "w", 0o600);
    try {
      fs.writeFileSync(d, t);
      fs.fsyncSync(d);
    } finally {
      fs.closeSync(d);
    }
    fs.renameSync(f + ".new", f);
  };
  let S = null;
  if (fs.existsSync(file)) {
    // (one that can't be read is somebody's all the same: nothing is written over it)
    S = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!thing(S) || !KEY.test(S.id) || !Array.isArray(S.isles) || !Array.isArray(S.packs))
      throw new Error(file + " is no constellation. Move it away to begin a new one.");
    if (link === "new") S.secret = secret();
    if (!SECRET.test(S.secret))
      throw new Error(file + " has no secret that will do. Start it with --link new for another.");
    const f = S.frame;
    // (the first rule was this one without islands wider than HOLDS, and it had none: all of them stay where they are)
    if (thing(f) && f.chart === "hexagons/1") f.chart = FRAME.chart;
    // (the numbers lay nearer together once. Where an island lies goes by its number alone, so they come along)
    if (thing(f) && (f.apart === 420 || f.apart === 630)) f.apart = FRAME.apart;
    if (!thing(f) || f.chart !== FRAME.chart || !whole(f.places, 1000) || !(f.apart > 0))
      throw new Error(file + " has a chart that this version can't lay out. Get a newer constellation-server.js.");
  } else
    S = {
      id: letters("0123456789abcdefghijklmnopqrstuvwxyz", 16),
      secret: secret(),
      name: "",
      frame: { ...FRAME },
      isles: [],
      packs: [],
    };
  S.gone = Array.isArray(S.gone) ? S.gone : [];
  S.name = plain(name, 24) || S.name || "The Night Herons";
  const keep = () => write(file, JSON.stringify(S));
  keep();
  return { S, keep, write, at: id => path.join(packs, id + ".json"), doors: new Map() };
};

// ---- the chart
const said = e => JSON.stringify([e.isle, e.put, e.who]);
// an island as somebody says it is; null: that is none. What else is in it is for the games to check, which know what an island is
const isleIn = m => {
  const i = m.isle;
  if (!thing(i) || typeof i.id !== "string" || !ISLE.test(i.id) || typeof i.look !== "string" || !sized(i.r))
    return null;
  const put = Array.isArray(m.put) ? m.put.slice(0, MOST.put) : [],
    e = { isle: i, put, who: plain(m.who, 16) || "A friend" };
  return said(e).length > MOST.isle ? null : e;
};
// it goes on the number that whoever it belongs to asks for, if that is free; or the one it has here; or the first that is free
const berth = (C, e) => {
  const old = C.S.isles.find(o => o.isle.id === e.isle.id),
    taken = new Set(C.S.isles.filter(o => o !== old).map(o => o.isle.n));
  const { places } = C.S.frame;
  let n = e.isle.n;
  if (old && (!e.key || taken.has(n) || !whole(n, places))) n = old.isle.n;
  if (!whole(n, places) || taken.has(n)) n = Array.from({ length: places }, (_, i) => i + 1).find(k => !taken.has(k));
  if (!n) return "There is no place left on this chart.";
  const { x, z, ...isle } = e.isle;
  isle.n = n;
  const now = { ...e, isle, key: e.key, at: e.at };
  if (old) {
    if (said(old) === said(now) && old.key === now.key) return "";
    Object.assign(old, now);
  } else {
    if (C.S.isles.length >= MOST.isles) return "This constellation holds " + MOST.isles + " islands, and has them.";
    C.S.isles.push(now);
  }
  C.changed = true;
  return "";
};
const take = (C, m, me) => {
  const e = isleIn(m),
    old = e && C.S.isles.find(o => o.isle.id === e.isle.id);
  if (!e) return "That is no island.";
  if (m.t === "home") {
    if (old && old.key && old.key !== me.key) return "";
    clear(C, me, e.isle.id);
    C.S.gone = C.S.gone.filter(g => g.id !== e.isle.id || g.key !== me.key);
    return berth(C, { ...e, who: me.who, key: me.key, at: Date.now() });
  }
  // (of somebody who hasn't been here themself: the newest that anybody has of it)
  const at = typeof m.at === "number" && m.at >= 0 ? Math.min(m.at, Date.now()) : 0;
  if (old ? old.key || old.at >= at : C.S.gone.some(g => g.id === e.isle.id)) return "";
  return berth(C, { ...e, key: "", at });
};
// everybody has one island here, the one they say is home now. Another of theirs goes: they moved house, share it no more, or have left. It doesn't come back by way of a friend who still has it
const clear = (C, me, home) => {
  const L = C.S.isles.filter(e => e.key === me.key && e.isle.id !== home);
  if (!L.length) return;
  C.S.isles = C.S.isles.filter(e => !L.includes(e));
  C.S.gone = [...C.S.gone, ...L.map(e => ({ id: e.isle.id, key: me.key }))].slice(-MOST.gone);
  C.changed = true;
};
const facts = C => C.S.packs.map(({ key, ...p }) => p);
const about = C => ({ isles: "constellation/1", id: C.S.id, name: C.S.name, frame: C.S.frame });
// where the islands of L ({n, r}) lie, one [x, z] for each: worked out from the whole list and kept nowhere. One that is too wide for its place pushes all others straight away from itself (`lay` in chart.js, which this follows step by step)
const spot = (n, apart) => {
  let k = 3,
    j = n - 1;
  while (j >= 6 * k) j -= 6 * k++;
  const t = (j % k) + 1,
    corner = s => [Math.cos((s * Math.PI) / 3), Math.sin((s * Math.PI) / 3)],
    [a, b] = [corner(Math.floor(j / k)), corner(Math.floor(j / k) + 1)];
  return [0, 1].map(i => Math.round((a[i] * (k - t) + b[i] * t) * apart));
};
const lay = (L, { apart }) => {
  const by = L.map(({ n, r }) => ({ n, r: r || 0, at: spot(n, apart) })).sort((a, b) => a.n - b.n),
    share = Math.max(HOLDS, by.map(q => q.r).sort((a, b) => b - a)[MANY] || 0),
    wide = 1 + (2 * (share - HOLDS)) / apart,
    go = p => {
      let [x, z] = p.map(v => v * wide);
      for (const q of by) {
        const u = p[0] - q.at[0],
          v = p[1] - q.at[1],
          d = Math.sqrt(u * u + v * v);
        if (q.r <= share || !d) continue;
        x += (u / d) * (q.r - share);
        z += (v / d) * (q.r - share);
      }
      return [x, z];
    },
    o = go([0, 0]);
  return L.map(({ n }) => go(spot(n, apart)).map((v, i) => Math.round(v - o[i])));
};
// the chart to be read, for whatever isn't a game: which place is whose, and how large. What is under `now` follows from the rest, and changes with it
const chart = C => {
  const L = C.S.isles.map(({ isle, who }) => ({
      n: isle.n,
      r: isle.r,
      name: plain(isle.name, 20) || "An island",
      who,
    })),
    at = lay(L, C.S.frame);
  return {
    ...about(C),
    places: L.map((p, i) => ({ ...p, now: { x: at[i][0], z: at[i][1] } })).sort((a, b) => a.n - b.n),
    packs: facts(C),
  };
};
// somebody says what they have, and hears what there is
const sync = (C, q) => {
  if (typeof q.key !== "string" || !KEY.test(q.key)) return { status: 400, v: { error: "Who is asking?" } };
  const me = { key: q.key, who: plain(q.who, 16) || "A friend" },
    now = Date.now(),
    f = C.S.id,
    why = new Set(),
    mine = me.key + plain(q.tab, 12);
  let off = false; // (they think it lies elsewhere than here)
  if (typeof q.home === "string") clear(C, me, q.home);
  for (const m of Array.isArray(q.m) ? q.m.slice(0, MOST.isles + 2) : [])
    if (thing(m) && (m.t === "home" || m.t === "berth") && m.f === f) {
      why.add(take(C, m, me));
      const e = m.t === "home" && C.S.isles.find(e => e.key === me.key);
      off = off || !!(e && e.isle.n !== m.isle.n);
    }
  if (C.changed) {
    C.keep();
    C.changed = false;
  }
  C.doors.delete(mine);
  for (const [k, d] of C.doors) if (now - d.t > AWAKE) C.doors.delete(k);
  if (typeof q.door === "string" && DOOR.test(q.door) && C.doors.size < MOST.doors)
    C.doors.set(mine, { key: me.key, who: me.who, door: q.door, t: now });
  why.delete("");
  const m = [
      { t: "fleet", id: f, name: C.S.name },
      ...C.S.isles
        .filter(e => e.key !== me.key)
        .map(e => ({ t: "berth", f, isle: { x: 0, z: 0, ...e.isle }, put: e.put, who: e.who, at: e.at })),
      // (every number and every size, always all of them together: nobody is to lay out half a chart)
      {
        t: "berths",
        f,
        n: Object.fromEntries(C.S.isles.map(e => [e.isle.id, e.isle.n])),
        r: Object.fromEntries(C.S.isles.map(e => [e.isle.id, e.isle.r])),
      },
    ],
    sum = sha(JSON.stringify(m)).toString("hex").slice(0, 16);
  return {
    status: 200,
    v: {
      ...about(C),
      sum,
      // (whoever has all of that already isn't told again)
      ...(q.have === sum && !off ? null : { m }),
      doors: [...C.doors.values()].filter(d => d.key !== me.key).map(d => ({ who: d.who, door: d.door })),
      packs: facts(C).map(p => ({ ...p, mine: C.S.packs.some(o => o.id === p.id && o.key === me.key) })),
      why: [...why],
    },
  };
};

// ---- the packs
// one that its author sealed (courier.js, isles-pack.js) may be brought up to date by anybody who has a newer one, for only its author can have made it
const seals = async p => {
  const s = p.seal;
  if (!thing(s) || !/^[\w-]{87}$/.test(s.key) || !/^[\w-]{86}$/.test(s.sig) || !whole(s.n, 1e11)) return false;
  const { seal, ...rest } = p,
    how = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" },
    said = "isles pack/1\n" + JSON.stringify({ ...rest, seal: { key: s.key, n: s.n } });
  try {
    const key = await webcrypto.subtle.importKey("raw", Buffer.from(s.key, "base64url"), how, false, ["verify"]);
    return await webcrypto.subtle.verify(how, key, Buffer.from(s.sig, "base64url"), Buffer.from(said));
  } catch (e) {
    return false;
  }
};
const putPack = async (C, id, text, me) => {
  const no = (status, error) => ({ status, v: { error } });
  if (!KEY.test(me)) return no(400, "Who is asking?");
  if (text.length > MOST.pack) return no(413, "That pack is too large.");
  let p;
  try {
    p = JSON.parse(text);
  } catch (e) {
    return no(400, "That is no pack.");
  }
  if (!thing(p) || p.isles !== "pack/1" || p.id !== id) return no(400, "That is no pack.");
  if (p.share === false || p.shapes !== undefined) return no(403, "That pack isn't to be handed on.");
  const sealed = p.seal !== undefined;
  if (sealed && !(await seals(p))) return no(400, "Its seal is broken: somebody has changed that pack.");
  // (looked up only now: another may have come while the seal was read)
  const old = C.S.packs.find(o => o.id === id);
  if (old && old.seal) {
    if (!sealed || p.seal.key !== old.seal) return no(403, "The pack of that id here is another author's.");
    if (p.seal.n <= old.n)
      return p.seal.n === old.n ? { status: 200, v: { ok: true } } : no(409, "There is a newer one here.");
  } else if (old && old.key !== me) return no(403, "Somebody else brought that pack, and only they can change it.");
  if (!old && C.S.packs.length >= MOST.packs) return no(409, MOST.packs + " packs are as many as fit.");
  C.write(C.at(id), text);
  const now = {
    id,
    name: plain(p.name, 32) || id,
    version: plain(p.version, 12),
    size: text.length,
    sum: sha(text).toString("hex"),
    key: old ? old.key : me,
    ...(sealed ? { seal: p.seal.key, n: p.seal.n } : null),
  };
  if (old) Object.assign(old, now);
  else C.S.packs.push(now);
  C.keep();
  return { status: 200, v: { ok: true } };
};
const dropPack = (C, id, me) => {
  const old = C.S.packs.find(o => o.id === id);
  if (!old || old.key !== me) return { status: 403, v: { error: "Only whoever brought it can take it away." } };
  C.S.packs = C.S.packs.filter(o => o !== old);
  C.keep();
  fs.rmSync(C.at(id), { force: true });
  return { status: 200, v: { ok: true } };
};

// ---- the door
const PAGE = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>A constellation of isles</title>
<style>body{margin:0;background:#cfeaf4;color:#173349;font:17px/1.5 system-ui,sans-serif}main{max-width:560px;margin:0 auto;padding:40px 20px}h1{font-size:30px;line-height:1.2;margin:0 0 8px}a{color:#0b5f7a}</style>
<main><h1>A constellation of isles</h1><p>Friends here share one chart of islands, and the packs they play with.</p>
<p>If somebody gave you this link, copy all of it. In <a href="https://myrgic.com/isles/" rel="noreferrer">Myrgic Isles</a>, open Create, Islands, and put it in under "A constellation".</p></main></html>`;
const server = C => {
  const right = sha(C.S.secret);
  return http.createServer({ headersTimeout: 10000, requestTimeout: 30000 }, async (q, r) => {
    const head = {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      // (any page may ask: what counts is the secret, which no browser sends by itself)
      "access-control-allow-origin": "*",
    };
    const text = (n, t, type = "application/json") => {
        r.writeHead(n, { ...head, "content-type": type + "; charset=utf-8" });
        r.end(t);
      },
      say = ({ status, v }) => text(status, JSON.stringify(v)),
      at = q.url.split("?")[0];
    try {
      if (q.method === "OPTIONS") {
        r.writeHead(204, {
          ...head,
          "access-control-allow-methods": "GET, POST, PUT, DELETE",
          "access-control-allow-headers": "authorization, content-type, x-isles-key",
          "access-control-allow-private-network": "true",
          "access-control-max-age": "600",
        });
        return r.end();
      }
      if (q.method === "GET" && at === "/") return text(200, PAGE, "text/html");
      if (q.method === "GET" && at === "/health") return say({ status: 200, v: { ok: true } });
      const s = /^Bearer (\S+)$/.exec(q.headers.authorization || "");
      if (!s || !timingSafeEqual(sha(s[1]), right)) {
        r.shouldKeepAlive = false;
        return say({ status: 401, v: { error: "That link doesn't open this constellation." } });
      }
      const L = [];
      let n = 0;
      for await (const d of q) {
        if ((n += d.length) > MOST.body) {
          r.shouldKeepAlive = false;
          return say({ status: 413, v: { error: "Too long." } });
        }
        L.push(d);
      }
      const body = Buffer.concat(L).toString("utf8"),
        pack = /^\/v1\/packs\/([a-z0-9-]+)$/.exec(at),
        me = String(q.headers["x-isles-key"] || "");
      if (at === "/v1/chart" && q.method === "GET") return say({ status: 200, v: chart(C) });
      if (at === "/v1/sync" && q.method === "POST") {
        let m = null;
        try {
          m = JSON.parse(body);
        } catch (e) {}
        return say(thing(m) ? sync(C, m) : { status: 400, v: { error: "Not that." } });
      }
      if (pack && PACK.test(pack[1])) {
        if (q.method === "PUT") return say(await putPack(C, pack[1], body, me));
        if (q.method === "DELETE") return say(dropPack(C, pack[1], me));
        if (q.method === "GET" && C.S.packs.some(p => p.id === pack[1]))
          return text(200, fs.readFileSync(C.at(pack[1]), "utf8"));
      }
      say({ status: 404, v: { error: "There is nothing here." } });
    } catch (e) {
      // (a disk that is full, a line that broke: this one goes without, and the rest goes on)
      if (!q.destroyed) console.error("constellation: " + e.message);
      r.headersSent ? r.destroy() : say({ status: 500, v: { error: "That went wrong here." } });
    }
  });
};
const linkOf = (C, at) => at.replace(/\/+$/, "") + "/#constellation=" + C.S.secret;

const main = async L => {
  const o = { name: "", port: String(PORT), dir: "constellation", at: "", host: "127.0.0.1", link: "" };
  for (let i = 0; i < L.length; i += 2) {
    const k = L[i].replace(/^--/, "");
    if (!L[i].startsWith("--") || !Object.hasOwn(o, k) || L[i + 1] === undefined)
      throw new Error("What is " + L[i] + "? See the head of constellation-server.js");
    o[k] = L[i + 1];
  }
  if (!/^\d{1,5}$/.test(o.port) || +o.port > 65535) throw new Error("--port wants a number");
  if (o.at && !/^https?:\/\/[^\s/#?]+\/?$/.test(o.at))
    throw new Error("--at wants an address such as https://isles.example.org");
  if (o.link && o.link !== "new") throw new Error("--link takes only: new");
  const C = open(o.dir, o.name, o.link),
    h = server(C);
  await new Promise((ok, no) => h.once("error", no).listen(+o.port, o.host, ok));
  const { port } = h.address();
  console.log(
    C.S.name +
      " is here: " +
      C.S.isles.length +
      " islands, " +
      C.S.packs.length +
      " packs, kept in " +
      path.resolve(o.dir),
  );
  console.log("The link, for friends and for nobody else: " + linkOf(C, o.at || "http://localhost:" + port));
};
module.exports = { FRAME, lay, open, server, sync, linkOf };
if (require.main === module)
  main(process.argv.slice(2)).catch(e => {
    console.error(e.message);
    process.exit(1);
  });
