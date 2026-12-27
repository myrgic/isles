// The plotting table: an island put together out of pieces of maps (Create, Islands, The plotting table). A map (map.js) is cut into nine pieces, three by three: of 9 × 9 cells for a large island, and of 7 × 7 out of its middle for a smaller one, or the corners would be nothing but sea. A sheet is a whole map to take pieces from: one's own islands, those of friends on the chart (fleet.js), and as many as one likes made up from a seed. A piece goes to any of the nine places on the table and can be turned there. Where pieces don't meet, `join` in map.js puts in the steps and bridges that are missing, so whatever is laid can be walked. Author: Cog.
"use strict";
const PLOT = (() => {
  const { THINGS, clean } = MAPS,
    // (as wide as nine of them cover the island and a little of the sea; odd, so that there is a middle)
    size = q => (q.r > 100 ? 19 : q.r > 60 ? 13 : q.r > 50 ? 9 : 7),
    MID = 4; // (the piece in the middle: the house and its garden are there, so it stays a middle, the right way up)
  const HUE = { s: "#f2deaa", p: "#cda874", v: "#b8b0aa", w: "#3fb4d4", b: "#a87c50", r: "#e4ddd0" },
    DOT = {
      trees: "#3f9440",
      autumn: "#dc7c40",
      pines: "#2c6c48",
      snowy: "#dcecf2",
      palms: "#7cb848",
      bushes: "#58a84c",
      flowers: "#ff8ab0",
      grass: "#4c8c3c",
      mushrooms: "#c89cf4",
      crystals: "#6cd4ec",
      rocks: "#94908c",
      lamps: "#ffe07c",
    };
  // the cells of one of the nine, turned n quarters to the right, in the order they lie in where they go
  const cells = (P, slot, n = 0) => {
    const { N } = MAPS.of({ r: P > 9 ? 100 : 46 }),
      edge = (N - 3 * P) / 2,
      a = edge + (slot % 3) * P,
      b = edge + Math.floor(slot / 3) * P,
      L = [];
    for (let j = 0; j < P; j++)
      for (let i = 0; i < P; i++) {
        let [x, y] = [i, j];
        for (let k = 0; k < n; k++) [x, y] = [y, P - 1 - x];
        L.push(a + x + (b + y) * N);
      }
    return L;
  };
  // board: nine of {map, from: which piece of it, turn}. The map they make, as it can be walked. q: the island it is for
  const build = (q, board, out) => {
    const P = size(q),
      { cells: letters, join } = MAPS.of(q),
      base = letters(board[MID].map),
      // (what lies farther out than the pieces reach is sea, or beach, whoever's it is)
      m = { g: [...base.g], u: [...base.u], t: [...base.t] };
    board.forEach((s, slot) => {
      const from = cells(P, s.from, s.turn),
        map = letters(s.map);
      cells(P, slot).forEach((k, i) => {
        for (const c of ["g", "u", "t"]) m[c][k] = map[c][from[i]];
      });
    });
    const { home } = base,
      map = clean({
        g: m.g.join(""),
        u: m.u.join(""),
        t: m.t.join(""),
        home: cells(P, MID).includes(home) ? home : undefined,
      });
    return map && clean(join(Object.assign({}, q, { map }), out));
  };
  const whole = map => Array.from({ length: 9 }, (_, from) => ({ map, from, turn: 0 }));

  // ---- what is on the table, for as long as that island is being made
  let whose = "",
    board = null,
    sheets = [], // {name, map}
    own = null, // (the map of this island, as the board has it)
    made = [], // (those of them that were made up)
    sheet = 0,
    held = -1; // (which piece of the sheet is in hand)
  const invent = (q, out) =>
    MAPS.make(q, out, {
      seed: 1 + ((Math.random() * 1e6) | 0),
      hills: 0.2 + Math.random() * 0.7,
      water: 0.2 + Math.random() * 0.7,
      woods: 0.3 + Math.random() * 0.6,
    });
  // what the table is laid for: this island, and its land as it is now. Whatever was done to that elsewhere counts
  const same = (a, b) => a.map === b.map && a.from === b.from && a.turn === b.turn;
  const mark = q => q.id + q.r + JSON.stringify(MAPS.cells(q.map) || 0);
  const begin = (q, out, others) => {
    if (whose !== mark(q) || !board) {
      whose = mark(q);
      own = null;
      made = [1, 2, 3].map(n => ({ name: "Made up, " + n, map: invent(q, out) }));
      board = whole(q.map || (others[0] || made[0]).map);
      sheets = [];
      sheet = q.map ? 1 : 0;
      held = -1;
    }
    // (the same land can come as another object: Change works on a copy)
    board = board.map(s => (own && s.map === own ? Object.assign({}, s, { map: q.map }) : s));
    // (a friend may have brought another since)
    const was = sheets[sheet];
    sheets = [...(q.map ? [{ name: "This island", map: q.map }] : []), ...others, ...made];
    if (was)
      sheet = Math.max(
        0,
        sheets.findIndex(s => (was.map === own ? s.map === q.map : s.map === was.map || s.name === was.name)),
      );
    own = q.map;
  };
  // a piece as it is seen from above. L: its cells; at: where those lie on the island, to see what is sea
  const draw = (cv, q, out, sheet, L, at) => {
    const P = size(q),
      { cells: letters, middle } = MAPS.of(q),
      map = letters(sheet),
      g = cv.getContext("2d"),
      w = cv.width / P;
    L.forEach((k, i) => {
      const [x, z] = middle(at[i]),
        d = out({ x: 0, z: 0, r: q.r, p: q.p }, x, z),
        X = (i % P) * w,
        Z = Math.floor(i / P) * w,
        c = map.g[k];
      g.fillStyle = d > 1 ? "#3fb4d4" : HUE[c] || (d > 0.8 ? q.sand : q.land);
      g.fillRect(X, Z, w + 0.5, w + 0.5);
      if (d > 1) return;
      if (map.u[k] > "0") {
        g.fillStyle = map.u[k] > "1" ? "#ffffff80" : "#ffffff44";
        g.fillRect(X, Z, w + 0.5, w + 0.5);
      }
      if (THINGS[map.t[k]] && d < 0.95) {
        g.fillStyle = DOT[THINGS[map.t[k]][0]];
        g.beginPath();
        g.arc(X + w / 2, Z + w / 2, w * 0.42, 0, 7);
        g.fill();
      }
    });
  };
  const NAMES = ["Top left", "Top", "Top right", "Left", "Middle", "Right", "Bottom left", "Bottom", "Bottom right"];

  // q: the island that is being made; others: sheets from elsewhere; use(map): it is taken; back
  const page = (p, { H, q, out, others, use, back }) => {
    const { el } = H;
    begin(q, out, others);
    const P = size(q),
      act = (t, f, c = "") => {
        const b = el("button", c, t);
        b.onclick = f;
        return b;
      },
      table = el("div", "plot"),
      tray = el("div", "plot small"),
      note = el("p", "dim");
    note.setAttribute("role", "status");
    const tile = (map, L, at, name, on, f) => {
      const cv = el("canvas", ""),
        b = act("", f, on ? "on" : "");
      cv.width = cv.height = 108;
      draw(cv, q, out, map, L, at);
      b.append(cv);
      b.setAttribute("aria-label", name);
      if (on) b.setAttribute("aria-pressed", "true");
      return b;
    };
    // (the button that had the keys has them again, for a controller too)
    const show = (box, k) => {
      const say = (slot, i) => {
        const s = board[slot];
        return (
          NAMES[slot] + (s.turn ? ", turned " + s.turn : "") + (held >= 0 && slot !== MID ? ". Lay the piece here" : i)
        );
      };
      table.replaceChildren(
        ...board.map((s, slot) =>
          tile(
            s.map,
            cells(P, s.from, s.turn),
            cells(P, slot),
            say(slot, slot === MID ? "" : ". Turn it"),
            false,
            () => {
              if (held >= 0 && (held === MID) === (slot === MID)) {
                board[slot] = { map: sheets[sheet].map, from: held, turn: 0 };
                held = -1;
              } else if (held < 0 && slot !== MID) s.turn = (s.turn + 1) % 4;
              show("table", slot);
            },
          ),
        ),
      );
      tray.replaceChildren(
        ...NAMES.map((n, from) =>
          tile(
            sheets[sheet].map,
            cells(P, from),
            cells(P, from),
            n + " of " + sheets[sheet].name,
            held === from,
            () => {
              // (there is one place only for a middle)
              if (from === MID) board[MID] = { map: sheets[sheet].map, from, turn: 0 };
              else held = held === from ? -1 : from;
              show("tray", from);
            },
          ),
        ),
      );
      note.textContent =
        held >= 0
          ? "Now tap a place on the table for it."
          : "Tap a piece below to take it up. Tap one on the table to turn it. The middle stays a middle, for the house.";
      if (k !== undefined) (box === "table" ? table : tray).children[k].focus({ preventScroll: true });
    };
    const pick = el("select", ""),
      fill = () => {
        pick.replaceChildren(
          ...sheets.map((s, i) => {
            const o = el("option", "", s.name);
            o.value = i;
            return o;
          }),
        );
        pick.value = sheet;
      },
      label = el("label", "", "Pieces from");
    pick.id = label.htmlFor = "plot-sheet";
    pick.onchange = () => {
      sheet = +pick.value;
      held = -1;
      show();
    };
    fill();
    show();
    p.append(
      el("p", "", "Put an island together out of pieces of others."),
      el(
        "div",
        "maker",
        el(
          "div",
          "",
          table,
          el(
            "div",
            "row",
            act("Shuffle", () => {
              board = board.map((_, slot) => {
                const L = [0, 1, 2, 3, 5, 6, 7, 8],
                  { map } = sheets[(Math.random() * sheets.length) | 0];
                return slot === MID
                  ? { map, from: MID, turn: 0 }
                  : { map, from: L[(Math.random() * 8) | 0], turn: (Math.random() * 4) | 0 };
              });
              held = -1;
              show();
            }),
          ),
        ),
        el(
          "div",
          "",
          el("div", "set", label, pick),
          tray,
          note,
          el(
            "div",
            "row",
            act("Make up another", () => {
              made.push({ name: "Made up, " + (made.length + 1), map: invent(q, out) });
              sheets.push(made[made.length - 1]);
              sheet = sheets.length - 1;
              held = -1;
              fill();
              show();
            }),
          ),
        ),
      ),
      el(
        "div",
        "row last",
        act(
          "Use this island",
          () => {
            // (nothing was moved: it stays as it was shaped, to the last step)
            const map = q.map && whole(q.map).every((s, k) => same(s, board[k])) ? q.map : build(q, board, out);
            if (!map) return;
            whose = "";
            use(map);
          },
          "go",
        ),
        act("Back", back),
      ),
    );
  };
  return { page, build, whole, cells };
})();
