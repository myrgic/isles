// The field guide: everything that grows and everything that lives here, to be found with the camera (photo.js), and Fennel on Soggy Bottom, who catalogues it all and pays for the pictures (locals.js).
// Nothing is ticked off for having been pressed at: judge() looks where things really stand and asks of each how large it is in the frame, how near the middle, and whether a hill is before it. One star for being recognisable, one for being large enough, one for being well placed.
// What there is: PLANTS (trees, bushes and flowers, as land.js wrote them down when it planted them), ANIMALS (the visitors, gulls, dolphins) and the critters (critters.js). A new visitor or critter is in the guide by itself; a new plant is a line in PLANTS.
// Kept in S.guide: {id: {s: stars, sold: how many of those Fennel has paid for, t: when, at: on which island, u: a small picture}}, and S.guideDay: the day on which the wish of the day was brought. isles.js calls start; photo.js calls judge, keep; the page is PAGE.guide. Author: wingnut.
"use strict";
const GUIDE = (() => {
  const { sub, dot, norm, cross, len } = b3,
    near = (c, L) => L.map((q, i) => [Math.hypot(...q.map((v, k) => v - c[k])), i]).sort((a, b) => a[0] - b[0])[0][1],
    // the flowers go by their colour
    HUES = [
      ["moonpetal", [1, 1, 0.95]],
      ["blushcup", [1, 0.6, 0.72]],
      ["butterlamp", [1, 0.88, 0.42]],
      ["duskbell", [0.7, 0.62, 1]],
      ["reefglow", [0.6, 0.92, 0.88]],
      ["emberbloom", [1, 0.6, 0.35]],
    ],
    // id: [name, where it is said to grow, what is known of it, what a star of it is worth, how high]
    PLANTS = {
      oak: ["Hearth oak", "Hearth Isle", "Hums in the evening. That's the bees.", 6, 26],
      crookleaf: ["Crookleaf", "Loose End", "Has never once grown the way it said it would.", 7, 26],
      bogwillow: ["Bog willow", "Soggy Bottom", "Keeps its feet wet and won't hear a word against it.", 7, 26],
      gilded: ["Gilded elm", "Where the leaves are gold", "Autumn all year. Refuses to say why.", 7, 26],
      broadleaf: ["Broadleaf", "Here and there", "The tree other trees are compared to.", 5, 26],
      palm: ["Cay palm", "Warm shores", "Leans toward whoever is telling a story.", 5, 24],
      oldpine: ["Old pine", "Pinewood", "Older than the oldest joke about it.", 6, 34],
      snowpine: ["Snow pine", "Cold Comfort", "Under all that snow: more snow.", 7, 34],
      seapine: ["Sea pine", "Far islands", "Salted, and proud of it.", 8, 34],
      moonpetal: ["Moonpetal", "Meadows", "Opens when nobody's looking. So look.", 4, 2.6],
      blushcup: ["Blushcup", "Meadows", "Pinker if you compliment it.", 4, 2.6],
      butterlamp: ["Butterlamp", "Meadows", "Bees read by it.", 4, 2.6],
      duskbell: ["Duskbell", "Meadows", "Rings at sunset. Very, very quietly.", 4, 2.6],
      reefglow: ["Reefglow", "Lantern Reef", "Shines all night and is tired all day.", 6, 2.6],
      emberbloom: ["Emberbloom", "Far islands", "Warm to the touch. Don't.", 7, 2.6],
      boxbush: ["Boxbush", "Nearly everywhere", "Round. Nobody has ever cut one. They're just like that.", 4, 5],
      berrybush: ["Blossom bush", "Gardens and glades", "Half bush, half party.", 5, 5],
      winterberry: ["Winterberry", "Cold Comfort", "The only red thing for miles, and it knows it.", 6, 5],
    },
    OTHERS = {
      gull: ["Gull", "Any shore", "Has opinions about your lunch.", 8],
      dolphin: ["Dolphin", "Beside a ship with way on her", "Comes to look at you. Look back.", 20],
    },
    MILES = [
      [5, 40, "Five kinds in the guide"],
      [15, 90, "Fifteen kinds in the guide"],
      [30, 160, "Thirty kinds in the guide"],
      [60, 300, "Sixty kinds in the guide"],
      [100, 600, "A hundred kinds in the guide"],
    ];
  let H = null,
    A = null;
  const mine = () => (H.S.guide && typeof H.S.guide === "object" && !Array.isArray(H.S.guide) ? H.S.guide : (H.S.guide = {})); // prettier-ignore
  const guests = () => H.words.guests,
    guest = id => guests().find(g => g.id === id),
    bug = id => (Object.hasOwn(CRITTERS.KINDS, id) ? CRITTERS.KINDS[id] : null);
  // all of it: {id, kind: "plant" | "animal" | "critter", name, where, say, worth}
  const what = id => {
    // (only the first colon parts them: a kind out of a pack has one in its name, "slow-bro:akari")
    const k = id[0],
      n = id.slice(2);
    if (k === "p" && Object.hasOwn(PLANTS, n)) {
      const [name, where, say, worth] = PLANTS[n];
      return { id, kind: "plant", name, where, say, worth };
    }
    if (k === "a" && Object.hasOwn(OTHERS, n)) {
      const [name, where, say, worth] = OTHERS[n];
      return { id, kind: "animal", name, where, say, worth };
    }
    if (k === "a" && guest(n)) {
      const g = guest(n);
      return { id, kind: "animal", name: g.name, where: H.isleNames(g.at || []), say: g.need ? "Rarely seen. Worth the wait." : "", worth: 10 + Math.min(20, 2 * (g.need || 0)) }; // prettier-ignore
    }
    if (k === "c" && bug(n)) {
      const b = bug(n);
      return { id, kind: "critter", name: b.name, where: H.isleNames(b.where || []), say: b.say || "", worth: b.often && b.often < 1 ? 12 : 6 }; // prettier-ignore
    }
    return null;
  };
  const LISTS = () => ({
    plant: Object.keys(PLANTS).map(k => "p:" + k),
    animal: [...guests().map(g => "a:" + g.id), ...Object.keys(OTHERS).map(k => "a:" + k)],
    // (a critter that only another one grows into isn't out there to be found)
    critter: Object.keys(CRITTERS.KINDS)
      .filter(k => (CRITTERS.KINDS[k].where || []).length)
      .map(k => "c:" + k),
  });
  const isleAt = (x, z) => {
    let b = null,
      d = 1e9;
    for (const i of H.isles.L) {
      const q = Math.hypot(x - i.x, z - i.z) / i.r;
      if (q < d) [b, d] = [i, q];
    }
    return b;
  };
  const tree = (k, i) =>
    k === "palm"
      ? "palm"
      : k === "pine"
        ? { pine: "oldpine", frost: "snowpine" }[i] || "seapine"
        : { hearth: "oak", loose: "crookleaf", marsh: "bogwillow", gold: "gilded" }[i] || "broadleaf";
  // what stands about whoever holds the camera: [id, middle of it, how large]
  const about = eye => {
    const L = [],
      far = (x, z, d) => Math.hypot(x - eye[0], z - eye[2]) > d,
      // (the ground, and not what bears: that is the top of its crown)
      high = (x, z) => H.isles.h(x, z);
    for (const b of A.st.herd) {
      const g = b.guest && b.guest.id ? b.guest.id : guest(b.name) ? b.name : "";
      if (g && guest(g) && !far(b.x, b.z, 320))
        L.push(["a:" + g, [b.x, b.y + (b.up || 0) + b.size * 0.5, b.z], b.size]);
    }
    for (const w of BUGS.wild)
      if (w.b && !far(w.b.x, w.b.z, 120)) L.push(["c:" + w.k, [w.b.x, w.b.y + w.b.size * 0.5, w.b.z], w.b.size]);
    for (const p of WILD.birds()) if (!far(p[0], p[2], 240)) L.push(["a:gull", p, 5]);
    for (const p of WILD.dolphins()) if (!far(p[0], p[2], 300)) L.push(["a:dolphin", p, 11]);
    for (const [x, z, k] of H.isles.trees)
      if (!far(x, z, 170)) {
        const id = tree(k, isleAt(x, z).id),
          h = PLANTS[id][4];
        L.push(["p:" + id, [x, high(x, z) + h * 0.55, z], h]);
      }
    for (const [x, z, k, c, h] of H.isles.blooms)
      if (!far(x, z, 60)) {
        const green = c[1] > c[0] && c[1] > c[2],
          id =
            k === "bush"
              ? green
                ? "boxbush"
                : isleAt(x, z).id === "frost"
                  ? "winterberry"
                  : "berrybush"
              : HUES[near(c.map(v => v / Math.max(...c, 0.01)), HUES.map(q => q[1]))][0]; // prettier-ignore
        L.push(["p:" + id, [x, high(x, z) + h * 0.6, z], h]);
      }
    return L;
  };
  // what is in a picture. cam: {eye, to, fov}; W, Hh: the whole picture; cut: [x, y, w, h], the part of it that is in the frame. The best first: {id, s: stars, at: [x, y] in the picture, size, why: what there is still to do}
  const judge = (cam, W, Hh, cut) => {
    const f = norm(sub(cam.to, cam.eye)),
      r = norm(cross(f, [0, 1, 0])),
      u = cross(r, f),
      t = Math.tan(cam.fov / 2),
      best = new Map(),
      L = about(cam.eye)
        .map(([id, p, size]) => ({ id, p, size, d: dot(sub(p, cam.eye), f) }))
        .filter(q => q.d > 1)
        .sort((a, b) => a.d - b.d),
      // (what the lens is sharp on: whatever is large and in the middle, whether it is new or not)
      sharp = { w: -1e9, d: 0 },
      crowns = []; // the trees that are nearer than what is looked at just now: [x, y, half as wide, half as high]
    for (const { id, p, size, d } of L) {
      const v = sub(p, cam.eye);
      const y = Hh / 2 - (dot(v, u) / (d * t)) * (Hh / 2),
        x = W / 2 + (dot(v, r) / (d * t)) * (Hh / 2),
        h = (size / (d * t)) * (Hh / 2),
        nx = (x - cut[0] - cut[2] / 2) / (cut[2] / 2),
        ny = (y - cut[1] - cut[3] / 2) / (cut[3] / 2),
        part = h / Math.min(cut[2], cut[3]),
        behind = crowns.some(c => Math.abs(x - c[0]) < c[2] && Math.abs(y - c[1]) < c[3]);
      if (size > 20 && id[0] === "p") crowns.push([x, y, h * 0.34, h * 0.5]);
      // (by its edge and not its middle: a tree one stands before has that above the picture. The nearest of those that are in the middle)
      const m = -Math.hypot(
        Math.max(0, Math.abs(nx) - (h * 0.3) / (cut[2] / 2)),
        Math.max(0, Math.abs(ny) - (h * 0.55) / (cut[3] / 2)),
      );
      if (part > 0.11 && m > sharp.w + 0.02) Object.assign(sharp, { w: m, d });
      if (behind) continue;
      if (Math.abs(nx) > 0.94 || Math.abs(ny) > 0.94 || part < 0.05) continue;
      // (a hill in between)
      let seen = true;
      const l = len(v);
      for (let k = 1; k < 12 && seen; k++) {
        const q = k / 12;
        if (l * (1 - q) > size) seen = H.isles.h(cam.eye[0] + v[0] * q, cam.eye[2] + v[2] * q) < cam.eye[1] + v[1] * q + 0.5; // prettier-ignore
      }
      if (!seen) continue;
      const large = part > 0.27 && part < 1.5,
        placed = Math.abs(nx) < 0.42 && Math.abs(ny) < 0.46,
        s = part < 0.11 ? 0 : 1 + large + placed,
        // (among those of a kind, and of all: the one the picture is of)
        w = s * 10 + Math.min(part, 1) * 6 - Math.hypot(nx, ny) * 5 + (id[0] === "p" ? 0 : 7),
        o = best.get(id);
      if (!o || w > o.w)
        best.set(id, { id, s, w, d, at: [x, y], size: h, why: s === 3 ? "" : part >= 1.5 ? "Step back" : !large ? "Nearer" : "Into the middle" }); // prettier-ignore
    }
    return Object.assign(
      [...best.values()].sort((a, b) => b.w - a.w),
      { sharp: sharp.d },
    );
  };
  const known = id => {
    const e = Object.hasOwn(mine(), id) ? mine()[id] : null;
    return e && typeof e === "object" ? e : null;
  };
  // a picture has been taken: whatever in it is better than what there was goes in. It gives back what is worth saying: [{id, name, s, isNew}]
  const keep = (L, cv) => {
    const out = [];
    for (const q of L.slice(0, 4)) {
      const e = known(q.id),
        w = what(q.id);
      if (!q.s || !w) continue;
      if (H.today() !== H.S.guideDay && q.id === wish()) H.S.guideGot = H.today();
      if (e && e.s >= q.s) continue;
      const c = document.createElement("canvas"),
        a = Math.max(48, q.size * 1.5);
      c.width = c.height = 80;
      const g = c.getContext("2d");
      g.fillStyle = "#cfe6f2";
      g.fillRect(0, 0, 80, 80);
      g.drawImage(cv, q.at[0] - a / 2, q.at[1] - a / 2, a, a, 0, 0, 80, 80);
      mine()[q.id] = { s: q.s, sold: e ? Math.min(3, e.sold | 0) : 0, t: Date.now(), at: isleAt(A.st.me.x, A.st.me.z).name, u: c.toDataURL("image/jpeg", 0.72) }; // prettier-ignore
      out.push({ id: q.id, name: w.name, s: q.s, isNew: !e });
    }
    if (out.length) H.keep();
    return out;
  };
  const stars = n => "★".repeat(n) + "☆".repeat(3 - n);
  const count = () => Object.keys(mine()).filter(id => what(id)).length;
  // what Fennel would like today: the same all day
  const wish = () => {
    const L = [...LISTS().plant, ...LISTS().animal];
    let h = 7;
    for (const c of String(H.today())) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return L[h % L.length];
  };
  const owed = () =>
    Object.keys(mine()).reduce((a, id) => {
      const w = what(id),
        e = known(id);
      return w && e ? a + Math.max(0, e.s - (e.sold | 0)) * w.worth : a;
    }, 0);
  // the pictures are looked at, and paid for. b: Fennel. Gives back what is said
  const sell = b => {
    const n = Object.keys(mine()).filter(id => what(id) && known(id).s > (known(id).sold | 0)),
      pay = owed(),
      day = H.today();
    let more = 0,
      t = "";
    for (const id of n) known(id).sold = known(id).s;
    if (H.S.guideGot === day && H.S.guideDay !== day) {
      H.S.guideDay = day;
      more += 30;
      t = "And the " + what(wish()).name.toLowerCase() + ", the very thing I asked for! ";
    }
    const c = count();
    for (const [k, v, w] of MILES)
      if (c >= k && (H.S.guideMile | 0) < k) {
        H.S.guideMile = k;
        more += v;
        t += c + " kinds! I have to sit down. ";
        H.wish(w);
        H.log(w + ".");
      }
    if (pay + more) {
      H.earn(pay + more, b);
      SOUND.prize();
    }
    H.keep();
    if (!pay && !more) {
      const w = what(wish());
      return c
        ? "Nothing new? The islands are full of it. Today I'd give a lot for " +
            H.a(w.name) +
            ". Try " +
            (w.where || "anywhere") +
            "."
        : "I'm writing down everything that lives here. All of it. You have a camera, and I have a bad knee. Bring me pictures, and I'll pay for every one.";
    }
    const last = n.length ? what(n[n.length - 1]) : null;
    return (
      (n.length > 1 ? n.length + " of them! " : "") +
      t +
      (last
        ? H.fresh([
            "Look at that " + last.name.toLowerCase() + "! Look at it!",
            "The " + last.name.toLowerCase() + ". Splendid. I'll put it beside the others.",
            "Oh, that goes in at once. " + (last.say || "Magnificent."),
          ])
        : "")
    );
  };
  // ---- the page
  const page = p => {
    const el = H.el,
      L = LISTS(),
      w = wish() && what(wish()),
      due = owed(),
      all = L.plant.length + L.animal.length + L.critter.length;
    p.classList.add("guide");
    p.append(
      el("p", "", "Take a picture of anything that grows or lives here, large and near the middle. " + (LOCALS.met("fennel") ? "Fennel on Soggy Bottom pays for each star." : "Somebody on Soggy Bottom is said to pay for them.")), // prettier-ignore
      el("div", "sum", el("b", "", count() + " of " + all), el("span", "", due ? due + " shells to collect from Fennel" : "Nothing to collect just now")), // prettier-ignore
    );
    if (w && H.S.guideDay !== H.today()) p.append(el("p", "want", "Wanted today: " + w.name + ". " + (w.where || "")));
    for (const [k, t] of [
      ["plant", "What grows"],
      ["animal", "What walks, swims and flies"],
      ["critter", "Critters"],
    ]) {
      const have = L[k].filter(id => known(id));
      p.append(el("h3", "", t + ", " + have.length + " of " + L[k].length));
      p.append(
        el(
          "div",
          "grid finds",
          // (of the critters only those one has, or the page would be a wall of question marks)
          ...(k === "critter" ? have : L[k]).map(id => {
            const e = known(id),
              q = what(id),
              i = document.createElement("img");
            if (e && typeof e.u === "string" && /^data:image\/jpeg;base64,[\w+/=]+$/.test(e.u)) i.src = e.u;
            i.alt = "";
            const s = el("span", "stars", stars(e ? e.s : 0));
            s.setAttribute("role", "img");
            s.setAttribute("aria-label", (e ? e.s : 0) + " of 3 stars");
            return el("div", "it" + (e ? "" : " no"), e ? i : el("div", "blank", "?"), el("b", "", e ? q.name : "Not found yet"), s, el("span", "", e ? q.say || q.where : q.where)); // prettier-ignore
          }),
        ),
      );
      if (k === "critter" && !have.length) p.append(el("p", "dim", "They're in the grass. Go slowly."));
    }
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    judge,
    keep,
    known: id => !!known(id),
    what,
    stars,
    sell,
    owed,
    count,
    page,
    wish,
  };
})();
