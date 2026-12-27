// The games in the Journal, under To do: what there is to play, with whom, where, and one's best at it. A line for each in LIST; `best` reads it out of the save as the game itself keeps it. isles.js calls start and page. Author: wingnut.
"use strict";
const GAMES = (() => {
  let H = null;
  const num = v => (Number.isFinite(v) && v > 0 ? v : 0),
    of = (S, k, n = "best") => num(S[k] && typeof S[k] === "object" ? S[k][n] : 0),
    many = (n, word) => n + " " + word + (n === 1 ? "" : "s"),
    secs = v => (v ? v + " seconds" : "");
  // [its name, whose face, on which island, how it goes, one's best: S => words or nothing, where: a place from the middle of the island, plainly by x and z]
  const LIST = [
    ["Archery", "juniper", "pine", "Eight arrows, and the wind.", S => of(S, "archery") && of(S, "archery") + " points", () => FOLK_AT.pine[1]], // prettier-ignore
    ["Surfing", "w_surfboard", "palm", "One long wave, from the surfboard on the beach.", S => of(S, "surf") && of(S, "surf") + " points", () => board()], // prettier-ignore
    ["Stacking stones", "basalt", "ember", "As high as it will stand.", S => of(S, "stones") && many(of(S, "stones"), "stone"), () => FOLK_AT.ember[1]], // prettier-ignore
    ["Chess", "rook", "lantern", "Against Rook, or a friend who is over.", S => (of(S, "chess", "won") ? "Won " + of(S, "chess", "won") : ""), () => FOLK_AT.lantern[1]], // prettier-ignore
    ["Forge", "cinder", "ember", "Hit it while it's hot.", null, () => FOLK_AT.ember[0]],
    ["Three nuts", "coco", "palm", "Keep your eye on the shell.", null, () => FOLK_AT.palm[0]],
    ["A quiet game", "yuki", "frost", "Walk while she looks away.", null, () => FOLK_AT.frost[0]],
    ["Penguin bowling", "penguin", "frost", "Down the hill on the sledge. They like it.", S => of(S, "sled") && of(S, "sled") + " of 30", () => hill()], // prettier-ignore
    ["Twenty-one", "duke", "hearth", "At the Duke's table.", null, null],
    ["Bug battles", "duke", "hearth", "Your bugs against anybody's, on the round table.", null, null],
    ["Tag", "w_flag", "", "Play it at any flag.", S => (of(S, "tag", "won") ? "Won " + of(S, "tag", "won") : ""), null],
    ["Hide and seek", "wingnut", "", "Ask any friend you meet.", S => secs(of(S, "sought")), null],
    ["Rowing race", "rowboat", "hearth", "From the rowboat, at the first flags.", S => secs(of(S, "rowed")), null],
    ["Race under sail", "penguin", "hearth", "In any boat with a sail, from the two tall flags off the boatyard.", S => secs(Object.values((S.raced || {}).best || {}).sort((a, b) => a - b)[0]), null], // prettier-ignore
    ["Sky rings", "dragon", "", "On the dragon's back.", S => secs(of(S, "sky")), null],
    ["Keep it up", "frog", "", "Any ball will do.", S => num(S.kept) && many(num(S.kept), "touch").replace("touchs", "touches"), null], // prettier-ignore
  ];
  const hill = () => {
    const i = H.isles.L.find(q => q.id === "frost"),
      [x, z] = SLED.top();
    return [x - i.x, z - i.z];
  };
  const board = () => {
    const i = H.isles.L.find(q => q.id === "palm"),
      q = H.api.st.props.find(p => p.name === "w_surfboard" && Math.hypot(p.x - i.x, p.z - i.z) < i.r * 1.5);
    return q ? [q.x - i.x, q.z - i.z] : null;
  };
  // ---- how a round went, told to whoever is over: {t: "score", g: which, n: how many, w: whose, from the host}
  const TOLD = {
      archery: ["Archery", "point"],
      surf: ["Surfing", "point"],
      stones: ["Stacking stones", "stone"],
      sled: ["Penguin bowling", "penguin"],
    },
    theirs = new Map(), // {who: {name, best: {g: n}, at}}
    real = m => Object.hasOwn(TOLD, m.g) && Number.isInteger(m.n) && m.n >= 0 && m.n < 1e6;
  const tell = (g, n) => {
    if (TOGETHER.on()) TOGETHER.send(TOGETHER.visiting() ? { t: "score", g, n } : { t: "score", g, n, w: TOGETHER.id });
  };
  // (not oftener than one can play them)
  const note = (i, m) => {
    const p = TOGETHER.people.get(i),
      q = theirs.get(i) || { best: {}, at: 0 };
    if (!p || !real(m) || Date.now() - q.at < 1500) return false;
    q.at = Date.now();
    q.name = p.who;
    const mine = of(H.S, m.g);
    q.best[m.g] = Math.max(q.best[m.g] || 0, m.n);
    theirs.set(i, q);
    H.toast(
      TOLD[m.g][0] + ": " + many(m.n, TOLD[m.g][1]) + (mine && m.n > mine ? ". That's more than your best." : "."),
      p.who,
    );
    return true;
  };
  const heard = (i, m) => {
    if (note(i, m)) TOGETHER.send({ t: "score", g: m.g, n: m.n, w: i });
  };
  const told = m => {
    if (m.w !== TOGETHER.id) note(m.w, m);
  };
  const best1 = name => {
    const g = Object.keys(TOLD).find(k => TOLD[k][0] === name);
    return g ? [...theirs].filter(([i, q]) => q.best[g] && TOGETHER.people.has(i)).map(([, q]) => q.name + ": " + q.best[g]).join(", ") : ""; // prettier-ignore
  };
  const page = p => {
    const el = H.el,
      S = H.S,
      been = MORE.mine().been,
      why = H.stuck();
    p.append(
      el("p", "dim", why || "What there is to play, and where. You can go straight to any island you've been to."),
      el(
        "div",
        "grid games",
        ...LIST.map(([name, who, id, say, best, at]) => {
          const i = id && H.isles.L.find(q => q.id === id),
            b = best && best(S),
            c = el(
              "div",
              "it",
              H.face(who),
              el("b", "", name),
              el("div", "", say),
              el("span", "", b ? "Best: " + b : i ? "On " + i.name : ""),
            );
          if (i && at && been[id] && !why) {
            const go = el("button", "", "Go there");
            go.setAttribute("aria-label", "Go to " + name + " on " + i.name);
            go.onclick = () => {
              const q = at();
              H.shut();
              H.over(i, q && [i.x + q[0], i.z + q[1]]);
            };
            c.append(go);
          } else if (i && at && !been[id]) c.append(el("small", "", "You haven't been there yet. Captain Bill has."));
          if (best1(name)) c.append(el("small", "", best1(name)));
          return c;
        }),
      ),
    );
  };
  return { start: h => (H = h), page, LIST, tell, heard, told };
})();
