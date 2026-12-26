// Ready-made shapes that a pack brings: meshes as tools/blender/ writes them (src/hd2dbugs.js has some), with the colours they are to have. They are many times as large as all the rest of a pack, so they are in the browser's database and not with the packs, and are read before the game begins (area.js waits for PACKS.before). A pack with any goes to a friend only between dev versions of the game (lend.js); a release neither sends nor takes one.
//   {n: corners, t: triangles, rig: [[name, parent, x, y, z, role, side, share, 0]], st: stamps, ln: lines, mats: [[4 colours]], A the first in the stamps, ink: [2 colours], gait, z: all the corners, deflated, in base 64; pal: ["#rrggbb"], shiny: the same for a shiny one, face: whose drawn face it has (hd2dmon.js)}
// check is the way in, for it looks at every number: what gets by it can be drawn without harm. packs.js calls all of this. Author: Cog.
"use strict";
const MESHES = (() => {
  const MOST = {
      corners: 40000,
      triangles: 50000,
      z: 240000,
      parts: 32,
      stamps: 40,
      lines: 60,
      mats: 24,
      pal: 64,
      cells: 1000,
      stamping: 16e6,
      lining: 7e6,
      same: 3e6,
    },
    ROLES = ["", "head", "leg", "foot", "ear", "tail", "arm", "elbow", "jaw", "spine", "wing", "fin", "tip"],
    PLANS = ["quad", "biped", "flyer"],
    has = (o, k) => typeof k === "string" && Object.hasOwn(o, k),
    obj = v => !!v && typeof v === "object" && !Array.isArray(v),
    whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
    real = (v, a, b) => Number.isFinite(v) && v >= a && v <= b,
    list = (v, n, f) => Array.isArray(v) && v.length <= n && v.every(f),
    hue = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);

  // ---- what is wrong with one, in words; "" if nothing is
  const FIELDS = {
    n: v => whole(v, 3, MOST.corners),
    t: v => whole(v, 1, MOST.triangles),
    pal: v => list(v, MOST.pal, hue) && v.length > 1,
    rig: v =>
      list(
        v,
        MOST.parts,
        (r, i) =>
          Array.isArray(r) &&
          r.length === 9 &&
          typeof r[0] === "string" &&
          r[0].length <= 16 &&
          // (a part hangs on one before it, so that none hangs on itself)
          whole(r[1], i ? 0 : -1, i - 1) &&
          r.slice(2, 5).every(x => real(x, -200, 200)) &&
          ROLES.includes(r[5]) &&
          real(r[6], -4, 4) &&
          real(r[7], -10, 10) &&
          real(r[8], -10, 10),
      ) && v.length > 0,
    mats: (v, q) => {
      const n = Array.isArray(q.pal) ? q.pal.length - 1 : -1,
        one = e =>
          whole(e, 0, n) ||
          (Array.isArray(e) && e.length === 3 && whole(e[0], 0, n) && whole(e[1], 0, n) && real(e[2], 0, 1));
      return list(v, MOST.mats, r => Array.isArray(r) && r.length === 4 && r.every(one)) && v.length > 0;
    },
    // (a letter for each in the kit; nothing here reads it)
    mk: v => typeof v === "string" && v.length <= MOST.mats + 1 && /^[!-~]*$/.test(v),
    ink: (v, q) => Array.isArray(v) && v.length === 2 && v.every(e => whole(e, 0, q.pal.length - 1)),
    st: (v, q) =>
      list(
        v,
        MOST.stamps,
        s =>
          Array.isArray(s) &&
          s.length === 9 &&
          whole(s[0], 0, q.rig.length - 1) &&
          s.slice(1, 7).every(x => real(x, -200, 200)) &&
          art(s[7], q) &&
          (s[8] === 0 || art(s[8], q)),
      ),
    ln: (v, q) =>
      list(
        v,
        MOST.lines,
        l =>
          Array.isArray(l) &&
          l.length === 3 &&
          whole(l[0], 0, q.rig.length - 1) &&
          whole(l[1], 0, q.mats.length - 1) &&
          list(l[2], 300, x => real(x, -200, 200)) &&
          l[2].length % 3 === 0,
      ),
    gait: v =>
      obj(v) &&
      PLANS.includes(v.plan) &&
      Object.keys(v).every(
        k =>
          k === "plan" ||
          (["bob", "roll", "lean", "quick", "up"].includes(k) && real(v[k], k === "quick" ? 0.1 : -30, 30)),
      ),
    z: v => typeof v === "string" && v.length <= MOST.z && v.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(v),
  };
  // a stamp: rows of materials, A the first, and "." where there is nothing
  const art = (v, q) =>
    typeof v === "string" &&
    // (rows and width, and not only letters: a short row costs as much as the widest)
    v.length <= 400 &&
    v.split("/").length <= 16 &&
    v.split("/").every(r => r.length <= 24) &&
    [...v].every(c => c === "." || c === "/" || whole(c.charCodeAt(0) - 65, 0, q.mats.length - 1));
  // a drawn face may bring stamps of its own, on a part by its number: only a shape that has that part can wear it
  const wears = (q, face) =>
    !has(MON_FACE, face) ||
    MON_FACE[face].every(([who, , at]) => who !== "+" || whole(at && at[0], 0, q.rig.length - 1));
  const wrong = q => {
    if (!obj(q)) return "has to be in { }";
    for (const k of Object.keys(q))
      if (!has(FIELDS, k) && !["shiny", "face"].includes(k)) return 'there is nothing called "' + k.slice(0, 30) + '"';
    // (in this order: those further down speak of those further up)
    for (const k of ["n", "t", "pal", "rig", "mats", "mk", "ink", "st", "ln", "gait", "z"])
      if (!has(q, k) || !FIELDS[k](q[k], q)) return k + " isn't right";
    if (q.shiny !== undefined && !(FIELDS.pal(q.shiny) && q.shiny.length === q.pal.length)) return "shiny isn't right";
    if (q.face !== undefined && !(typeof q.face === "string" && /^[a-z0-9_]{1,24}$/.test(q.face)))
      return "face isn't right";
    if (q.face !== undefined && !wears(q, q.face)) return "face is for a shape with more parts";
    const area = v => (v ? v.split("/").length * Math.max(...v.split("/").map(r => r.length)) : 0),
      cells = q.st.reduce((s, v) => s + area(v[7]) + area(v[8]), 0);
    // (the engine sets each dot of a stamp against each triangle, and each point of a line against each corner, as one is first seen: so there is an end to that as well. The largest of ours come to less than half)
    if (cells > MOST.cells || cells * q.t > MOST.stamping) return "st is too much for so many triangles";
    if (q.ln.reduce((s, v) => s + v[2].length / 3, 0) * q.n > MOST.lining) return "ln is too much for so many corners";
    return "";
  };
  // the corners themselves, unpacked by the browser, which stops at what was said and never runs on
  const inside = async q => {
    const size = q.n * 11 + q.t * 6,
      o = new Uint8Array(size);
    let at = 0;
    try {
      const r = new Blob([Uint8Array.from(atob(q.z), c => c.charCodeAt(0))])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"))
        .getReader();
      for (;;) {
        const { done, value } = await r.read();
        if (done) break;
        if (at + value.length > size) {
          r.cancel().catch(() => {});
          return "z holds more than it says";
        }
        o.set(value, at);
        at += value.length;
      }
    } catch (e) {
      return "z can't be unpacked";
    }
    if (at !== size) return "z holds less than it says";
    const { n } = q,
      t = q.t * 3;
    for (let i = 0; i < n; i++) {
      if (o[n * 9 + i] >= q.mats.length) return "z speaks of a material that isn't there";
      if (o[n * 10 + i] >= q.rig.length) return "z speaks of a part that isn't there";
    }
    // (corners at one point are smoothed each with each)
    const pos = [0, 1, 2].map(a => {
        let v = 0;
        return Int16Array.from(
          { length: n },
          (_, i) => (v = (v + (o[a * 2 * n + i] | (o[(a * 2 + 1) * n + i] << 8))) & 65535),
        );
      }),
      spots = new Map();
    for (let i = 0; i < n; i++) {
      const k = pos.map(L => Math.round(L[i] / 2)).join();
      spots.set(k, (spots.get(k) || 0) + 1);
    }
    let same = 0;
    for (const v of spots.values()) same += v * v;
    if (same > MOST.same) return "z has too many corners at one point";
    let top = 0;
    for (let i = 0; i < t; i++) {
      const v = top - (o[n * 11 + i] | (o[n * 11 + t + i] << 8));
      if (v < 0 || v >= n) return "z speaks of a corner that isn't there";
      if (v === top) top++;
    }
    return "";
  };
  // L: {word: shape}. All that is wrong, a dozen at most
  const check = async L => {
    if (!obj(L)) return ["shapes: has to be {word: shape}"];
    const bad = [];
    for (const [k, q] of Object.entries(L)) {
      const w = wrong(q) || (await inside(q));
      if (w) bad.push("shapes." + k.slice(0, 32) + ": " + w);
      if (bad.length > 11) break;
    }
    return bad;
  };

  // ---- where they are kept: beside the album, in the browser's database, a pack at a time
  const KEY = "pack:",
    base = () =>
      new Promise((ok, no) => {
        const q = indexedDB.open("isles", 1);
        q.onupgradeneeded = () => q.result.createObjectStore("kept");
        q.onerror = q.onblocked = () => no(new Error("no database"));
        q.onsuccess = () => ok(q.result);
        // (and one that never answers is none)
        setTimeout(no, 8000, new Error("no database"));
      }),
    ask = async (how, f) => {
      const db = await base();
      try {
        return await new Promise((ok, no) => {
          const t = db.transaction("kept", how),
            q = f(t.objectStore("kept"));
          t.oncomplete = () => ok(q.result);
          t.onerror = t.onabort = () => no(new Error("not kept"));
        });
      } finally {
        db.close();
      }
    };
  // sum: of the pack they belong to, so that shapes of another version are never taken for these
  const keep = (id, sum, shapes) => ask("readwrite", o => o.put({ sum, shapes }, KEY + id)),
    forget = id => ask("readwrite", o => o.delete(KEY + id)),
    read = async (id, sum) => {
      const q = await ask("readonly", o => o.get(KEY + id));
      return obj(q) && q.sum === sum && obj(q.shapes) ? q.shapes : null;
    };

  // ---- from now on there is something of that name with that shape
  const put = (k, { face, shiny, ...D }) => {
    HD_MONS[k] = Object.assign(D, { odd: shiny });
    if (!face || !wears(D, face)) return;
    for (const T of [MON_FACE, MON_STANCE, MON_EYE, MON_LOOK, MON_DOT, MON_SMALL])
      for (const n of [k, k + "_shiny"]) if (has(T, face)) T[n] = T[face];
  };
  return { check, keep, forget, read, put };
})();
