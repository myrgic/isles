// What a body senses of the ground about it, the same for whoever moves it: hands, an agent or a routine. It takes any body (the player's own, one who lives here, a guest's) and only asks the land; nothing in it knows who drives.
//   SENSES.ground(b)   {on, ways: [{way, water, deep, land}]}: what is underfoot ("land", "boards", "shallows", "deep"), and for each of the eight ways how many steps to the first water, to water too deep to wade in, and (from a boat, boards or the water) to the first land; null where there is none within FAR
//   SENSES.tell(b)     the same in two lines, for whoever reads instead of seeing
//   SENSES.moved(b)    how far it is from where it was when this was last asked, or null the first time
//   SENSES.way(b, "30 north", {afloat})   where that is, {x, z, cut: whether that is short of it}, or {no: why not}; null if it isn't a way. On foot it ends before water one can't stand in
//   SENSES.heading("30 north")            which of WAYS that is, or -1
//   SENSES.bare('"North" 6 west')         the name out of what look writes of somebody, North; null if it is nothing but a name. What comes out is a name and never a way, whatever somebody calls themselves
"use strict";
const SENSES = (() => {
  const WAYS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"],
    FAR = 120,
    STEP = 2,
    // (as `blocked` in area/area.js has it: nobody wades where the ground is lower than this)
    WADE = -3,
    CUT = "That is as far as one can stand that way: deep water begins here.",
    was = new WeakMap();
  const kind = (x, z) => {
    const I = B3_ISLES,
      h = I.h(x, z);
    if (h >= I.SEA) return "land";
    // (a landing stage, a bridge: something over the water that bears. What is high up, such as a tree's crown, isn't it; and -1.2 is what `high` says where nothing does)
    const top = ISLES.api.high(x, z, 6);
    if (top > I.SEA + 0.6 && top > h + 0.5) return "boards";
    return h < WADE ? "deep" : "shallows";
  };
  const ground = b => {
    const on = kind(b.x, b.z);
    return {
      on,
      ways: WAYS.map((way, k) => {
        const a = (k * Math.PI) / 4,
          r = { way, water: null, deep: null, land: null };
        let wet = on !== "land";
        for (let d = STEP; d <= FAR; d += STEP) {
          const t = kind(b.x + Math.sin(a) * d, b.z - Math.cos(a) * d);
          if (t === "deep" || t === "shallows") {
            if (r.water === null) r.water = d;
            if (t === "deep" && r.deep === null) r.deep = d;
          }
          if (wet && t === "land" && r.land === null) r.land = d;
          // (what lies beyond the first of what was asked for is of no use here)
          if (wet ? r.land !== null : r.deep !== null) break;
        }
        return r;
      }),
    };
  };
  const nearest = (L, k) => L.reduce((a, r) => (r[k] !== null && (!a || r[k] < a[k]) ? r : a), null);
  const tell = (b, aboard) => {
    const G = ground(b),
      W = G.ways;
    if (aboard || G.on !== "land") {
      const n = nearest(W, "land");
      return (
        (aboard ? "" : { boards: "You stand on boards over the water. ", shallows: "You stand in shallow water. ", deep: "You are where the deep water begins, or in it. " }[G.on]) + // prettier-ignore
        (n
          ? "The nearest land is " +
            n.land +
            " " +
            n.way +
            ". Land: " +
            W.map(r => r.way + " " + (r.land === null ? "none" : r.land)).join(", ") +
            "."
          : "There is no land within " + FAR + ".")
      );
    }
    const n = nearest(W, "water");
    return (
      "You stand on land. " +
      (n
        ? "The nearest water is " +
          n.water +
          " " +
          n.way +
          ". Water: " +
          W.map(
            r =>
              r.way +
              " " +
              (r.water === null
                ? "none"
                : r.water + (r.deep === null ? " (shallow)" : r.deep > r.water ? " (deep from " + r.deep + ")" : " (deep)")), // prettier-ignore
          ).join(", ") +
          "."
        : "There is no water within " + FAR + ".")
    );
  };
  const moved = b => {
    const o = was.get(b);
    was.set(b, { x: b.x, z: b.z });
    return o ? Math.hypot(b.x - o.x, b.z - o.z) : null;
  };
  // (what look says of it, for the player's own body and for the others alike)
  const lines = (b, { aboard = false, inside = false } = {}) => {
    const d = moved(b),
      L = [];
    if (d !== null)
      L.push(d < 1 ? "You haven't moved since you last looked." : "You are " + Math.round(d) + " from where you last looked."); // prettier-ignore
    if (!inside) L.push(tell(b, aboard));
    return L;
  };
  // ---- a way in words, as look itself speaks: "north", "30 north", "north 30"
  const NAME = "(?:north|south)(?:[- ]?(?:east|west))?|east|west",
    WAY = new RegExp("^(?:go )?(?:(\\d+(?:\\.\\d+)?) (?:steps )?(?:to the )?)?(" + NAME + ")(?: (\\d+(?:\\.\\d+)?))?$"),
    TAIL = new RegExp("^(.*\\S)\\s+(?:\\d+\\s+(?:" + NAME + ")|right here)$", "i");
  const read = text => WAY.exec(String(text).trim().toLowerCase().replace(/\s+/g, " ")),
    which = m => (m ? WAYS.indexOf(m[2].replace(/^(north|south)[- ]?(east|west)$/, "$1-$2")) : -1),
    heading = text => which(read(text));
  const way = (b, text, { afloat = false } = {}) => {
    const m = read(text);
    if (!m) return null;
    const k = which(m),
      // (without a number: a short walk, and at sea as far as one sees)
      n = Math.min(+(m[1] || m[3] || (afloat ? FAR : 20)), 400),
      x = Math.sin((k * Math.PI) / 4),
      z = -Math.cos((k * Math.PI) / 4),
      at = d => ({ x: b.x + x * d, z: b.z + z * d });
    // (nobody holds a boat to less than that)
    if (afloat) return at(Math.max(n, 24));
    let d = 0;
    while (d < n && kind(at(Math.min(d + STEP, n)).x, at(Math.min(d + STEP, n)).z) !== "deep")
      d = Math.min(d + STEP, n);
    return d || !n
      ? Object.assign(at(d), { cut: d < n })
      : { no: "There is deep water right there, " + WAYS[k] + " of you." };
  };
  const bare = text => {
    const s = String(text).trim(),
      m = TAIL.exec(s),
      name = (m ? m[1].replace(/ \((?:a visitor|here|whose isles these are)\)$/i, "") : s).replace(/^"(.*)"$/, "$1");
    return name !== s && name ? name : null;
  };
  return { ground, tell, moved, lines, way, heading, bare, CUT, WAYS, FAR };
})();
