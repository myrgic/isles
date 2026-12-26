// The page where the land of an island is shaped (Create, Islands, Shape the land): a map of it from above to paint on, with what the Oracles' map maker has for that: ground, levels, things, a brush, a box and filling, undo and redo, an island made up from a few wishes, and a walk over all of it that says where one can't get to. What it makes is a map (map.js) in the island that is being made (made.js). Author: Cog.
const MAPPER = (() => {
  const { N, C, ALL, WAYS, TOP, STORE, GROUND, THINGS, clean, spent, shape, join, make, middle, cellAt, beside, put } =
    MAPS;
  const HINT = {
      ".": "The island's own ground.",
      w: "Rivers and lakes. Paint out to the edge and they run into the sea.",
      b: "Over water, straight across from land to land.",
      r: "At the foot of a cliff one level high, with level ground before them.",
      "+": "Raises the land a level, up to two.",
      "-": "Lowers it a level.",
      x: "Takes away what stands there.",
      home: "Where the house stands. Its garden is level, and it looks to the landing stage.",
    },
    HUE = {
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
    },
    FILL = { s: "#f2deaa", p: "#cda874", v: "#b8b0aa", w: "#3fb4d4", b: "#a87c50", r: "#d8d0c4" };
  // (kept while the page is open: which tool, how wide, how one wishes the island to be)
  let tool = ".",
    how = "1",
    wish = null,
    done = [], // what it was before each change, the last at the end
    undone = [],
    whose = null,
    spot = (ALL - 1) / 2; // (where the keys are)

  // an island as it is, as a map to begin from
  const HILLS = { flat: 0, low: 0.25, high: 0.6, peak: 0.95 },
    begin = (q, out) => {
      wish = { seed: 1 + ((Math.random() * 1e6) | 0), hills: HILLS[q.hill] || 0, water: 0, woods: 0.5 };
      return make(q, out, wish);
    };

  // one stroke of a tool over some cells. S: the map as it was worked out; o.lift: which were raised in this stroke already. Gives back a map
  const stroke = (q, out, S, cells, t, lifted) => {
    let { g, u, t: T } = q.map,
      why = "";
    const V = S.see,
      keep = k => V.landing(k) || V.yard[k];
    if (t === "+" || t === "-") {
      const L = new Set(cells);
      // (a garden goes up and down as one)
      if (cells.some(k => V.yard[k])) for (let k = 0; k < ALL; k++) if (V.yard[k]) L.add(k);
      for (const k of L) {
        if (lifted.has(k)) continue;
        if (V.d[k] > 0.78 || V.landing(k)) {
          why = V.landing(k) ? "The way up from the landing stage stays level." : "The beach stays low.";
          continue;
        }
        if ("wb".includes(g[k])) continue;
        lifted.add(k);
        u = put(u, k, String(Math.max(0, Math.min(TOP, V.lev[k] + (t === "+" ? 1 : -1)))));
      }
    } else if (t === "x") for (const k of cells) T = put(T, k, ".");
    else if (Object.hasOwn(GROUND, t)) {
      for (const k of cells) {
        if (V.d[k] > 1.1) continue;
        if ("wbr".includes(t) && keep(k)) {
          why = V.yard[k]
            ? "Not in the garden: move the house first."
            : "The way up from the landing stage stays clear.";
          continue;
        }
        if (t === "b" && !"wb".includes(g[k])) {
          why = "A bridge goes over water. Paint that first.";
          continue;
        }
        if (t === "r") {
          // at the foot of a cliff, or cut into the edge of one
          let ok = false;
          for (const l of [V.lev[k], V.lev[k] - 1]) {
            if (l < 0 || ok) continue;
            const m = { ...q.map, g: put(g, k, "r"), u: put(u, k, String(l)), t: put(T, k, ".") };
            if (shape({ ...q, map: m }, out).see.up[k] >= 0) {
              ({ g, u, t: T } = m);
              ok = true;
            }
          }
          if (!ok) why = "Steps want a cliff one level high in front of them, and level ground behind.";
          continue;
        }
        g = put(g, k, t);
        if (t === "w") u = put(u, k, "0");
        if ("wb".includes(t)) T = put(T, k, ".");
      }
    } else if (Object.hasOwn(THINGS, t)) {
      let left = STORE - spent(T);
      for (const k of cells) {
        if (keep(k) || V.d[k] > 0.95 || "wbr".includes(g[k]) || T[k] === t) continue;
        // (with a wide brush what has a trunk isn't set side by side)
        if (cells.length > 1 && THINGS[t][2]) {
          let near = false;
          for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++) {
              const c = T[k + i + j * N];
              if (c && c !== "." && THINGS[c][2]) near = true;
            }
          if (near) continue;
        }
        const n = THINGS[t][1] - (T[k] === "." ? 0 : THINGS[T[k]][1]);
        if (n > left) {
          why = "That's as much as can grow here.";
          break;
        }
        left -= n;
        T = put(T, k, t);
      }
    }
    return { map: { ...q.map, g, u, t: T }, why };
  };
  // all that hangs together with a cell and is like it
  const alike = (V, k) => {
    const L = [k],
      S = new Set(L);
    for (let i = 0; i < L.length; i++)
      for (let w = 0; w < 4; w++) {
        const b = beside(L[i], w);
        if (b >= 0 && !S.has(b) && V.d[b] < 0.97 && V.g[b] === V.g[k] && V.lev[b] === V.lev[k] && V.t[b] === V.t[k]) {
          S.add(b);
          L.push(b);
        }
      }
    return L;
  };

  // H: maker in isles.js; q: the island; ends: buttons for the foot of the page; names: GROWS in made.js
  const page = (p, { H, q, out, ends, names, raise }) => {
    const { el } = H;
    if (whose !== q.id || !q.map) {
      whose = q.id;
      done = [];
      undone = [];
      if (!q.map) q.map = begin(q, out);
      else wish = { seed: 1, hills: 0.5, water: 0.5, woods: 0.5 };
    }
    let S = shape(q, out),
      from = null, // where a box began
      to = null;
    const cv = el("canvas", "plan"),
      say = el("p", "dim"),
      walk = el("p", "walk"),
      span = q.r * 1.24,
      px = 560;
    cv.width = cv.height = px;
    cv.tabIndex = 0;
    cv.setAttribute("role", "application");
    cv.setAttribute("aria-label", "The island from above. Arrow keys move, space paints.");
    walk.setAttribute("role", "status");
    const g = cv.getContext("2d"),
      k0 = px / 2 / span,
      at = v => px / 2 + v * k0;
    const draw = () => {
      const V = S.see,
        w = C * k0,
        box = (k, c, by = 0) => {
          const [x, z] = middle(k);
          g.fillStyle = c;
          g.fillRect(at(x) - w / 2 - by, at(z) - w / 2 - by, w + by * 2, w + by * 2);
        },
        rim = f => {
          g.beginPath();
          for (let a = 0; a < 72; a++) {
            const c = Math.cos((a / 72) * 6.2832),
              s = Math.sin((a / 72) * 6.2832),
              r = f / out({ x: 0, z: 0, r: q.r, p: q.p }, c, s);
            g.lineTo(at(c * r), at(s * r));
          }
          g.closePath();
        };
      g.fillStyle = "#3fb4d4";
      g.fillRect(0, 0, px, px);
      const i = raise(q);
      g.strokeStyle = "#8a6242";
      g.lineWidth = 8 * k0;
      g.beginPath();
      g.moveTo(at(i.dx * q.r * 0.84), at(i.dz * q.r * 0.84));
      g.lineTo(at(i.dx * i.end), at(i.dz * i.end));
      g.stroke();
      rim(1);
      g.fillStyle = q.sand;
      g.fill();
      rim(0.77);
      g.fillStyle = q.land;
      g.fill();
      for (let k = 0; k < ALL; k++) {
        if (V.d[k] > 1.05) continue;
        const [x, z] = middle(k),
          X = at(x),
          Z = at(z),
          c = V.g[k];
        if (V.lev[k] > 0) box(k, q.land, 0.5);
        if (V.lev[k] > 0) box(k, V.lev[k] > 1 ? "#ffffff70" : "#ffffff38");
        if (c !== "." && !(c === "w" && V.d[k] > 1)) box(k, FILL[c], 0.5);
        if (V.landing(k) && V.d[k] < 0.84 && c === ".") box(k, "#cda87480");
        g.lineWidth = 1.5;
        if (c === "b" || c === "r") {
          // (the boards, or the steps, lie across the way)
          const side = c === "r" ? V.up[k] % 2 === 0 : V.g[beside(k, 0)] !== "w";
          g.strokeStyle = "#0006";
          for (let j = 1; j < 5; j++) {
            const e = (j / 5 - 0.5) * w;
            g.beginPath();
            g.moveTo(side ? X - w / 2 : X + e, side ? Z + e : Z - w / 2);
            g.lineTo(side ? X + w / 2 : X + e, side ? Z + e : Z + w / 2);
            g.stroke();
          }
        }
        // the edge of a cliff, dark on the side below
        for (let s = 0; s < 4; s++) {
          const b = beside(k, s);
          if (b < 0 || V.lev[k] <= Math.max(0, V.lev[b])) continue;
          const [a, e] = WAYS[s];
          g.strokeStyle = "#5a4030";
          g.lineWidth = 2 + 1.5 * (V.lev[k] - Math.max(0, V.lev[b]));
          g.beginPath();
          g.moveTo(X + (a * w) / 2 - (e * w) / 2, Z + (e * w) / 2 - (a * w) / 2);
          g.lineTo(X + (a * w) / 2 + (e * w) / 2, Z + (e * w) / 2 + (a * w) / 2);
          g.stroke();
        }
      }
      if (S.yard) {
        const { x, z, w: a, h: b } = S.yard;
        g.save();
        g.translate(at(x), at(z));
        g.rotate(-q.dock);
        g.fillStyle = "#b4543c";
        g.fillRect(-a * k0, -b * k0, a * 2 * k0, b * 2 * k0);
        g.fillStyle = "#8c3c2c";
        g.fillRect(-a * k0, -b * k0, a * 2 * k0, b * k0);
        g.fillStyle = "#4a2c20";
        g.fillRect(-3 * k0, (b - 1.6) * k0, 6 * k0, 1.6 * k0);
        g.restore();
      }
      for (let k = 0; k < ALL; k++) {
        const c = V.t[k];
        if (c === ".") continue;
        const [x, z] = middle(k),
          X = at(x),
          Z = at(z),
          [name, , hard] = THINGS[c],
          tree = "TAC".includes(c),
          r = tree ? 0.62 : hard ? 0.4 : 0.17;
        g.fillStyle = HUE[name];
        g.strokeStyle = "#0005";
        g.lineWidth = 1.5;
        for (const [a, b] of hard || c === "B"
          ? [[0, 0]]
          : [
              [-0.22, -0.18],
              [0.24, -0.06],
              [-0.04, 0.24],
            ]) {
          g.beginPath();
          if ("PNK".includes(c)) {
            g.moveTo(X, Z - w * 0.6);
            g.lineTo(X + w * 0.45, Z + w * 0.42);
            g.lineTo(X - w * 0.45, Z + w * 0.42);
            g.closePath();
          } else g.arc(X + a * w, Z + b * w, w * (c === "B" ? 0.4 : c === "L" ? 0.24 : r), 0, 7);
          g.fill();
          g.stroke();
        }
      }
      g.strokeStyle = "#e01828";
      g.lineWidth = 2.5;
      for (const k of S.lost) {
        if (V.d[k] > 0.97) continue;
        const [x, z] = middle(k);
        g.beginPath();
        g.moveTo(at(x) - w * 0.3, at(z) + w * 0.3);
        g.lineTo(at(x) + w * 0.3, at(z) - w * 0.3);
        g.stroke();
      }
      g.strokeStyle = "#fff";
      g.lineWidth = 3;
      if (from !== null && to !== null) {
        const L = square(from, to).map(middle),
          x = L.map(v => v[0]),
          z = L.map(v => v[1]);
        g.strokeRect(
          at(Math.min(...x)) - w / 2,
          at(Math.min(...z)) - w / 2,
          Math.max(...x) * k0 - Math.min(...x) * k0 + w,
          Math.max(...z) * k0 - Math.min(...z) * k0 + w,
        );
      }
      if (document.activeElement === cv && keys) {
        const [x, z] = middle(spot);
        g.strokeRect(at(x) - w / 2, at(z) - w / 2, w, w);
      }
    };
    let keys = false;
    const square = (a, b) => {
      const L = [],
        [x0, x1] = [a % N, b % N].sort((a, b) => a - b),
        [z0, z1] = [Math.floor(a / N), Math.floor(b / N)].sort((a, b) => a - b);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) L.push(x + z * N);
      return L;
    };
    const back = el("button", "", "Undo"),
      forth = el("button", "", "Redo"),
      mend = el("button", "", "Make a way");
    const tell = t => {
      back.disabled = !done.length;
      forth.disabled = !undone.length;
      const L = S.lost.filter(k => S.see.d[k] < 0.97);
      mend.hidden = !L.length;
      walk.textContent = L.length
        ? "Struck red: " +
          L.length +
          (L.length > 1 ? " places" : " place") +
          " nobody can walk to from the landing stage."
        : "Everything here can be walked to.";
      if (t !== undefined) say.textContent = t || HINT[tool] || "";
      draw();
    };
    // (what is undone: the map, and whether there is a house)
    const now = () => ({ map: q.map, cabin: q.grow.cabin });
    const same = (a, b) => a.g === b.g && a.u === b.u && a.t === b.t && a.home === b.home;
    const lay = (map, t) => {
      q.map = map;
      S = shape(q, out);
      tell(t);
    };
    const keep = was => {
      if (same(was.map, q.map) && was.cabin === q.grow.cabin) return;
      done.push(was);
      if (done.length > 80) done.shift();
      undone = [];
    };
    const change = (map, t) => {
      const was = now();
      q.map = clean(map) || was.map;
      keep(was);
      lay(q.map, t);
    };
    const step = (a, b) => {
      if (!a.length) return;
      b.push(now());
      const { map, cabin } = a.pop();
      if (cabin) q.grow.cabin = cabin;
      else delete q.grow.cabin;
      lay(map, "");
    };
    back.onclick = () => step(done, undone);
    forth.onclick = () => step(undone, done);
    mend.onclick = () => {
      const was = S.lost.length;
      change(join(q, out), "");
      if (S.lost.length)
        tell(
          S.lost.length < was
            ? "What is left are nooks too small to bother with."
            : "There's no way to make one: it wants steps or a bridge, and there's no room for them.",
        );
    };
    // ---- with a finger, a mouse, or the keys
    let was = null,
      lifted = null,
      last = -1;
    const paint = cells => {
      if (tool === "home") {
        if (!q.grow.cabin) q.grow.cabin = 1;
        lay({ ...q.map, home: cells[0] }, "");
        if (S.home !== cells[0]) tell("It doesn't fit just there, so it stands as near as it can.");
        return;
      }
      const r = stroke(q, out, S, cells, tool, lifted);
      if (same(r.map, q.map)) tell(r.why);
      else lay(r.map, r.why);
    };
    const brush = k => {
      const n = +how || 1,
        a = k % N,
        b = Math.floor(k / N),
        o = (n - 1) >> 1,
        L = [];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = a + i - o,
            z = b + j - o;
          if (x >= 0 && z >= 0 && x < N && z < N) L.push(x + z * N);
        }
      return L;
    };
    const down = k => {
        was = now();
        lifted = new Set();
        last = k;
        if (tool === "home") paint([k]);
        else if (how === "box") {
          from = to = k;
          draw();
        } else paint(how === "fill" ? alike(S.see, k) : brush(k));
      },
      over = k => {
        if (!was || k === last || k < 0) return;
        // (a quick finger skips cells: those between are painted too)
        const a = [last % N, Math.floor(last / N)],
          b = [k % N, Math.floor(k / N)],
          n = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
        if (tool === "home") paint([k]);
        else if (how === "box") {
          to = k;
          draw();
        } else if (how !== "fill") {
          const L = new Set();
          for (let i = 1; i <= n; i++)
            brush(Math.round(a[0] + ((b[0] - a[0]) * i) / n) + Math.round(a[1] + ((b[1] - a[1]) * i) / n) * N).forEach(
              k => L.add(k),
            );
          paint([...L]);
        }
        last = k;
      },
      up = () => {
        if (!was) return;
        if (from !== null) {
          const L = square(from, to);
          from = to = null;
          paint(L);
        }
        keep(was);
        was = null;
        tell();
      };
    const cell = e => {
      const b = cv.getBoundingClientRect(),
        x = ((e.clientX - b.left) / b.width - 0.5) * 2 * span,
        z = ((e.clientY - b.top) / b.height - 0.5) * 2 * span;
      return cellAt(x, z);
    };
    cv.onpointerdown = e => {
      if (e.button || was) return;
      e.preventDefault();
      keys = false;
      cv.focus({ preventScroll: true });
      const k = cell(e);
      if (k < 0) return;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
      down(k);
    };
    cv.onpointermove = e => over(cell(e));
    cv.onpointerup = up;
    cv.onpointercancel = up;
    cv.onblur = () => draw();
    cv.onkeydown = e => {
      const w = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") (e.shiftKey ? forth : back).onclick();
      else if (w >= 0) {
        keys = true;
        const b = beside(spot, w);
        if (b >= 0) spot = b;
        if (was) over(spot);
        draw();
      } else if (e.key === " " || e.key === "Enter") {
        keys = true;
        // (a box is begun with one press and closed with the next)
        if (how === "box" && was) up();
        else {
          down(spot);
          if (how !== "box" || tool === "home") up();
        }
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
    // ---- what there is to choose from
    const choose = (name, label, L, v, f) =>
      el(
        "fieldset",
        "tools",
        el("legend", "ask", label),
        ...L.map(([k, t, c]) => {
          const i = el("input", ""),
            s = el("i", "");
          i.type = "radio";
          i.name = "map-" + name;
          i.value = k;
          i.checked = k === v;
          i.onchange = () => f(k);
          if (c) s.style.background = c;
          return el("label", "", i, ...(c ? [s] : []), t);
        }),
      );
    const use = k => {
      tool = k;
      tell("");
    };
    const slide = (label, k) => {
      const i = el("input", ""),
        l = el("label", "", label);
      i.type = "range";
      i.min = 0;
      i.max = 1;
      i.step = 0.05;
      i.value = wish[k];
      i.id = "map-" + k;
      l.htmlFor = i.id;
      i.onchange = () => {
        wish[k] = +i.value;
        change(make(q, out, wish), "Made up anew. Undo brings back what was here.");
      };
      return [l, i];
    };
    const roll = el("button", "", "Another one");
    roll.onclick = () => {
      wish.seed = 1 + ((Math.random() * 1e6) | 0);
      change(make(q, out, wish), "Made up anew. Undo brings back what was here.");
    };
    p.append(
      el(
        "div",
        "maker mapper",
        el("div", "look", cv, say, walk, el("div", "row", back, forth, mend)),
        el(
          "div",
          "",
          choose(
            "tool",
            "Ground",
            Object.entries(GROUND).map(([k, t]) => [k, t, FILL[k] || q.land]),
            tool,
            use,
          ),
          choose(
            "tool",
            "Height",
            [
              ["+", "Higher"],
              ["-", "Lower"],
            ],
            tool,
            use,
          ),
          choose(
            "tool",
            "Things",
            [
              ...Object.entries(THINGS).map(([k, [n]]) => [k, names[n], HUE[n]]),
              ["home", "The house", "#b4543c"],
              ["x", "Clear away"],
            ],
            tool,
            use,
          ),
          choose(
            "how",
            "With",
            [
              ["1", "Fine brush"],
              ["3", "Wide brush"],
              ["box", "A box"],
              ["fill", "Fill"],
            ],
            how,
            k => (how = k),
          ),
          el(
            "details",
            "",
            el("summary", "ask", "Make one up"),
            el("p", "dim", "A new island from a few wishes, to go on from."),
            el("div", "set", ...slide("Hills", "hills"), ...slide("Water", "water"), ...slide("Woods", "woods")),
            el("div", "row", roll),
          ),
        ),
      ),
      el("div", "row last", ...ends),
    );
    tell("");
  };
  return { page, begin, stroke };
})();
