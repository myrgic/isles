#!/usr/bin/env node
// Makes a pack for Myrgic Isles out of a folder, in a repository of your own if you like, and seals it. One file with nothing to install, for Node 18 or later. It lies beside the game (myrgic.com/isles/play/isles-pack.js) and is not a part of it.
//   node isles-pack.js new FOLDER              a folder to begin from
//   node isles-pack.js build FOLDER [--out F]  one file, FOLDER/build/ID.json. That is the pack: load it, send it, put it on a page
//   node isles-pack.js serve FOLDER            the same, again with every change, at an address on this computer. Give that to the game (Settings, Packs, Follow an address), and it keeps up while you work. --port N
//   node isles-pack.js send FOLDER             the same, and puts it into your constellation. Its link comes from ISLES_CONSTELLATION, so that it stays out of the history of your shell
//   node isles-pack.js unsend FOLDER           takes it out of there again
//   node isles-pack.js key                     your seal: its mark, and where its secret half lies
// The folder: pack.json has the id, the name and so on ("share": false if nobody is to hand it on), and any lists you like. The lists may lie in folders as well, islands/, characters/, fish/, visitors/, critters/, moves/ and parts/, a file for each thing ({...}, whose id is the file's name if it has none) or for several ([...]). "with": ["../other-folder", "a-pack.json"] in pack.json takes in what others hold, so that one repository can make several packs, and several can make one. What may be in each is in the guide the game copies for you, under Settings, Packs; the game checks all of it, and this only the outline.
// The seal: whoever has your pack gets the next version from whoever has that, a friend or a constellation, and their game takes it only if your key sealed it. So the secret half (pack-key.json) stays with you, out of every repository, and you keep a copy: without it nobody can bring your packs up to date. ISLES_KEY_FILE says where else it is, and ISLES_PACK_KEY holds what is in it, for a machine that builds.
// A sealed file says who made it only by that key. Nothing of the repository, its address or its history goes in. Author: Cog.
"use strict";
const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  { createHash, webcrypto } = require("crypto");
const { subtle } = webcrypto,
  KIND = "pack/1",
  PORT = 47630,
  MOST = 400000, // (letters, as in packs.js)
  LISTS = ["islands", "characters", "fish", "visitors", "critters", "moves", "parts"],
  HEAD = ["id", "name", "version", "by", "about", "share"],
  HOW = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" },
  ID = /^[a-z][a-z0-9-]{1,23}$/,
  thing = q => !!q && typeof q === "object" && !Array.isArray(q);

// ---- the key
const keyFile = () => process.env.ISLES_KEY_FILE || path.join(os.homedir(), ".config", "myrgic-isles", "pack-key.json"),
  mark = key => key.slice(2, 14).replace(/(.{4})(?=.)/g, "$1 ");
// is that file in somebody's repository?
const inRepository = f => {
  for (let d = path.dirname(path.resolve(f)); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, ".git"))) return true;
    if (d === path.dirname(d)) return false;
  }
};
const keys = async () => {
  const f = keyFile();
  let t = process.env.ISLES_PACK_KEY,
    made = false;
  if (!t && fs.existsSync(f)) t = fs.readFileSync(f, "utf8");
  if (!t) {
    if (process.env.CI)
      throw new Error(
        "There is no key on this machine. Put what is in your pack-key.json into its secret ISLES_PACK_KEY.",
      );
    if (inRepository(f)) throw new Error("The key would lie in a repository there: " + f);
    const pair = await subtle.generateKey(HOW, true, ["sign", "verify"]);
    t = JSON.stringify(await subtle.exportKey("jwk", pair.privateKey));
    fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
    // (never over one that is there)
    fs.writeFileSync(f, t + "\n", { mode: 0o600, flag: "wx" });
    made = true;
  }
  let jwk;
  try {
    jwk = JSON.parse(t);
    const secret = await subtle.importKey("jwk", jwk, HOW, false, ["sign"]),
      open = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
    if (open.length !== 65) throw new Error();
    const from = t =>
      createHash("sha256")
        .update(t + " " + jwk.d)
        .digest("hex")
        .slice(0, 20);
    return {
      secret,
      key: open.toString("base64url"),
      // (one is told to a constellation and the other to nobody, so neither says anything of the other)
      word: from("address"),
      name: from("name").slice(0, 16),
      made,
      file: f,
    };
  } catch (e) {
    throw new Error("The key can't be read" + (process.env.ISLES_PACK_KEY ? "" : ": " + f));
  }
};

// ---- the folder
const json = f => {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch (e) {
    throw new Error(f + ": " + e.message);
  }
};
// what is in one place, a folder or a finished pack: {head, lists, wild, files}. seen: the places on the way there, for "with" may go round in a ring
const gather = (at, seen = []) => {
  at = path.resolve(at);
  if (seen.includes(at)) throw new Error('"with" goes round in a ring: ' + [...seen, at].join(", "));
  if (!fs.existsSync(at)) throw new Error("There is nothing at " + at);
  const dir = fs.statSync(at).isDirectory(),
    f = dir ? path.join(at, "pack.json") : at;
  if (!fs.existsSync(f)) throw new Error("There is no pack.json in " + at);
  const { isles, with: more, wild, seal, ...rest } = json(f),
    files = [f],
    lists = Object.fromEntries(LISTS.map(k => [k, []])),
    head = {};
  if (isles !== undefined && isles !== KIND) throw new Error(f + ': "isles" has to be "' + KIND + '"');
  for (const k of Object.keys(rest))
    if (HEAD.includes(k)) head[k] = rest[k];
    else if (!LISTS.includes(k)) throw new Error(f + ': there is nothing called "' + k + '" in a pack that is sealed');
  const put = (k, q, from) => {
    if (!thing(q)) throw new Error(from + ": each of the " + k + " has to be in { }");
    if (lists[k].some(o => o.id === q.id)) throw new Error(from + ": there are two " + k + ' called "' + q.id + '"');
    lists[k].push(q);
  };
  const w = {},
    grow = (v, from) => {
      for (const [k, q] of Object.entries(v || {})) {
        if (Object.hasOwn(w, k)) throw new Error(from + ': "wild" has "' + k + '" twice');
        w[k] = q;
      }
    };
  for (const k of LISTS) {
    if (rest[k] !== undefined && !Array.isArray(rest[k])) throw new Error(f + ": " + k + " has to be a list");
    for (const q of rest[k] || []) put(k, q, f);
    const d = path.join(at, k);
    if (dir && fs.existsSync(d))
      for (const n of fs
        .readdirSync(d)
        .filter(n => n.endsWith(".json"))
        .sort()) {
        const g = path.join(d, n),
          v = json(g);
        files.push(g);
        for (const q of Array.isArray(v) ? v : [thing(v) ? { id: n.slice(0, -5), ...v } : v]) put(k, q, g);
      }
  }
  grow(wild, f);
  if (more !== undefined && !Array.isArray(more)) throw new Error(f + ': "with" has to be a list of folders and files');
  for (const m of more || []) {
    if (typeof m !== "string") throw new Error(f + ': "with" has to be a list of folders and files');
    const o = gather(path.resolve(path.dirname(f), m), [...seen, at]);
    // (whoever said that theirs isn't to be handed on isn't overruled by being taken in)
    if (o.head.share === false && head.share !== false)
      throw new Error(m + ' says "share": false, so ' + f + " has to say so as well");
    for (const k of LISTS) for (const q of o.lists[k]) put(k, q, m);
    grow(o.wild, m);
    files.push(...o.files);
  }
  return { head, lists, wild: w, files };
};
// every place that what is made there hangs on, broken or not there yet
const places = (at, seen = new Set()) => {
  at = path.resolve(at);
  if (seen.has(at)) return [];
  seen.add(at);
  const L = [at],
    f = path.join(at, "pack.json"),
    names = d => {
      try {
        return fs.readdirSync(d);
      } catch (e) {
        return [];
      }
    };
  if (at.endsWith(".json")) L.push(at);
  else {
    L.push(f);
    for (const k of LISTS)
      for (const n of names(path.join(at, k))) if (n.endsWith(".json")) L.push(path.join(at, k, n));
  }
  try {
    const q = JSON.parse(fs.readFileSync(at.endsWith(".json") ? at : f, "utf8"));
    for (const m of Array.isArray(q.with) ? q.with : [])
      if (typeof m === "string") L.push(...places(path.resolve(at.endsWith(".json") ? path.dirname(at) : at, m), seen));
  } catch (e) {}
  return L;
};
const whole = at => {
  const { head, lists, wild, files } = gather(at);
  if (!ID.test(head.id))
    throw new Error("pack.json: id is wanted, 2 to 24 small letters, digits and -, a letter first");
  if (typeof head.name !== "string" || !head.name) throw new Error("pack.json: name is wanted");
  const pack = { isles: KIND };
  for (const k of HEAD) if (head[k] !== undefined) pack[k] = head[k];
  for (const k of LISTS) if (lists[k].length) pack[k] = lists[k];
  if (Object.keys(wild).length) pack.wild = wild;
  return { pack, files };
};

// ---- the seal, as courier.js reads it
const sealed = async (pack, n, k) => {
  const { seal, ...rest } = pack,
    said = "isles pack/1\n" + JSON.stringify({ ...rest, seal: { key: k.key, n } }),
    sig = Buffer.from(await subtle.sign(HOW, k.secret, Buffer.from(said))).toString("base64url");
  return { ...rest, seal: { key: k.key, n, sig } };
};
// {text, pack, out, same: nothing has changed since the last time}. The number goes by the clock, and up in any case
const build = async (at, out, k) => {
  const { pack, files } = whole(at);
  out = path.resolve(out || path.join(at, "build", pack.id + ".json"));
  if (files.includes(out)) throw new Error("--out would write over " + out);
  let was = null;
  try {
    was = JSON.parse(fs.readFileSync(out, "utf8"));
  } catch (e) {}
  if (was && was.seal && was.seal.key === k.key && was.id === pack.id) {
    const { seal, ...rest } = was;
    if (JSON.stringify(rest) === JSON.stringify(pack))
      return { text: JSON.stringify(was), pack: was, out, same: true, files };
  } else was = null;
  const now = await sealed(pack, Math.max(Math.floor(Date.now() / 1000), was ? was.seal.n + 1 : 1), k),
    text = JSON.stringify(now);
  if (text.length > MOST) throw new Error("That is " + text.length + " letters, and " + MOST + " fit in a pack.");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out + ".new", text + "\n");
  fs.renameSync(out + ".new", out);
  return { text, pack: now, out, same: false, files };
};

// ---- the commands
const say = (...t) => console.log(...t),
  tell = r => {
    const n = LISTS.filter(k => r.pack[k]).map(k => r.pack[k].length + " " + k);
    say(
      (r.same ? "Nothing has changed: " : "Made ") +
        r.out +
        ", " +
        (n.join(", ") || "nothing in it yet") +
        ", " +
        r.text.length +
        " letters.",
    );
  },
  hello = k => {
    if (k.made)
      say(
        "Made your key: " +
          k.file +
          "\nIt is what lets you bring your packs up to date, and nobody else. Keep a copy of it somewhere safe, and never put it in a repository.",
      );
  };
const START = {
  "pack.json": id =>
    JSON.stringify(
      { id, name: "My pack", version: "1", by: "", about: "What is in it, in a sentence or two.", share: true },
      null,
      2,
    ),
  "islands/first-isle.json": () =>
    JSON.stringify({ name: "First Isle", x: -620, z: 700, r: 46, look: "meadow", hill: "low" }, null, 2),
  ".gitignore": () => "build/\npack-key.json",
  "README.md": id =>
    "# " +
    id +
    "\n\nA pack for [Myrgic Isles](https://myrgic.com/isles/). `node isles-pack.js build .` makes `build/" +
    id +
    ".json`, which is the pack. `node isles-pack.js serve .` lets your own game follow it while you work. How it is written is in the guide the game copies for you: Settings, Packs, Copy the guide.",
};
const fresh = at => {
  if (fs.existsSync(at) && fs.readdirSync(at).some(n => n !== ".git"))
    throw new Error("There is something in " + at + " already.");
  const id =
    path
      .basename(path.resolve(at))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^[^a-z]+|-+$/g, "")
      .slice(0, 24)
      .replace(/-+$/, "") || "";
  for (const [n, f] of Object.entries(START)) {
    fs.mkdirSync(path.dirname(path.join(at, n)), { recursive: true });
    fs.writeFileSync(path.join(at, n), f(ID.test(id) ? id : "my-pack") + "\n");
  }
  say("A pack to begin from is in " + path.resolve(at) + ". Next: node isles-pack.js serve " + at);
};
const serve = async (at, out, port, k) => {
  let now = await build(at, out, k),
    stamp = "",
    why = "";
  // (whatever lies there counts, and not only what the last good one was made of: a file may be broken to begin with)
  const look = () =>
    places(at)
      .map(f => {
        try {
          return f + fs.statSync(f).mtimeMs + " " + fs.statSync(f).size;
        } catch (e) {
          return f;
        }
      })
      .join();
  tell(now);
  stamp = look();
  const h = require("http").createServer((q, r) => {
    const head = {
      "access-control-allow-origin": "*",
      "access-control-allow-private-network": "true",
      "cache-control": "no-cache",
      "x-content-type-options": "nosniff",
    };
    if (q.method === "OPTIONS") return (r.writeHead(204, head), r.end());
    // (any page may ask, so the address has a word in it that no page can guess)
    if (q.method !== "GET" || q.url !== "/" + k.word + "/" + now.pack.id + ".json")
      return (r.writeHead(404, head), r.end());
    r.writeHead(200, { ...head, "content-type": "application/json; charset=utf-8" });
    r.end(now.text);
  });
  await new Promise((ok, no) => h.once("error", no).listen(port, "127.0.0.1", ok));
  say(
    "\nIn the game: Settings, Packs, Follow an address:\n  http://localhost:" +
      h.address().port +
      "/" +
      k.word +
      "/" +
      now.pack.id +
      ".json\n\nIt keeps up with every change here, for as long as this runs. (Safari doesn't let a page look there. Load the file by hand in that one.)",
  );
  let at1 = false;
  const t = setInterval(async () => {
    const s = look();
    if (at1 || s === stamp) return;
    at1 = true;
    stamp = s;
    try {
      const r = await build(at, out, k);
      if (!r.same || why) tell(r);
      now = r;
      why = "";
      stamp = look();
    } catch (e) {
      // (half a file, just being saved: the last good one stays)
      if (e.message !== why) console.error("Not yet: " + (why = e.message));
    }
    at1 = false;
  }, 400);
  return {
    close: () => (clearInterval(t), h.close(), h.closeAllConnections()),
    port: h.address().port,
    url: "http://localhost:" + h.address().port + "/" + k.word + "/" + now.pack.id + ".json",
  };
};
const send = async (r, link, k, away) => {
  const m = /^(https?:\/\/[^\s/#?@]+)\/#constellation=([a-km-np-z2-9]{26})$/.exec(String(link || "").trim());
  if (!m) throw new Error("Put your constellation's link into ISLES_CONSTELLATION, all of it.");
  if (r.pack.share === false && !away) throw new Error('It says "share": false, so it goes nowhere.');
  const a = await fetch(m[1] + "/v1/packs/" + r.pack.id, {
      ...(away ? { method: "DELETE" } : { method: "PUT", body: r.text }),
      redirect: "error",
      // (a name for this tool there, which stays the same: 16 small letters and digits)
      headers: { authorization: "Bearer " + m[2], "x-isles-key": k.name },
    }),
    v = await a.json().catch(() => ({}));
  if (!a.ok) throw new Error("It wasn't taken: " + String(v.error || a.status).slice(0, 200));
  if (away) return say("It isn't in your constellation any more. Whoever has it already keeps it.");
  say("It is in your constellation. Whoever has it from there or from a friend gets this version by itself.");
};

const main = async L => {
  const [what, ...rest] = L,
    o = { out: "", port: String(PORT) },
    at = [];
  while (rest.length) {
    const t = rest.shift();
    if (!t.startsWith("--")) at.push(t);
    else if (Object.hasOwn(o, t.slice(2)) && rest.length) o[t.slice(2)] = rest.shift();
    else throw new Error("What is " + t + "? See the head of isles-pack.js");
  }
  if (!["new", "build", "serve", "send", "unsend", "key"].includes(what) || at.length !== (what === "key" ? 0 : 1))
    throw new Error(
      "node isles-pack.js new FOLDER | build FOLDER [--out FILE] | serve FOLDER [--port N] | send FOLDER | unsend FOLDER | key",
    );
  if (what === "new") return fresh(at[0]);
  if (!/^\d{1,5}$/.test(o.port) || +o.port > 65535) throw new Error("--port wants a number");
  const k = await keys();
  hello(k);
  if (what === "key")
    return say(
      "Your seal: " + mark(k.key) + "\nIts secret half: " + (process.env.ISLES_PACK_KEY ? "ISLES_PACK_KEY" : k.file),
    );
  if (what === "serve") return void (await serve(at[0], o.out, +o.port, k));
  if (what === "unsend") return send(whole(at[0]), process.env.ISLES_CONSTELLATION, k, true);
  const r = await build(at[0], o.out, k);
  tell(r);
  if (r.pack.share !== false) say("Whoever gets it may hand it on, and its newer versions as well.");
  if (what === "send") await send(r, process.env.ISLES_CONSTELLATION, k);
};
module.exports = { keys, build, sealed, serve, send, fresh, mark };
if (require.main === module)
  main(process.argv.slice(2)).catch(e => {
    console.error(e.message);
    process.exit(1);
  });
