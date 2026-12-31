// The page where a house is furnished: the room from above on its tiles, what there is to put in it, and the room itself beside the page, where every change is seen at once. It works on a room as it is kept (decor.js) and hands each change to MADE.furnish; indoors.js then builds the room anew. isles.js opens it when somebody is indoors; Create, Islands has a button for every house (list).
const DECORATOR = (() => {
  const { T, Q, KINDS, GROUPS, PARTS, near } = DECOR,
    PX = 560;
  let H = null,
    X = null; // what the page is open on: {k: the house by name, q: the room, done, undone, at: which thing is chosen, kind: what is to be put down next, spot: where the keys are}
  let group = "rest";
  const start = h => {
    H = h;
  };
  const titled = h =>
    h.key === "home"
      ? "The big cabin"
      : h.key === "cottage"
        ? "The cottage"
        : h.of
          ? "The house on " + h.of.name
          : "This house";
  // can the house somebody is in be furnished by them, now?
  const may = h => !!h && !!DECOR.key(h) && MADE.mayFurnish(DECOR.key(h));
  const now = h => DECOR.clean(MADE.roomOf(DECOR.key(h)) || (h.of && h.of.made.room) || DECOR.start(h));
  // as the page works on it: what is to be seen, each on its tiles, and apart from that what finds no room here. That is kept too, for the house may be a larger one again
  const taken = h => {
    const q = now(h),
      [things, rest] = DECOR.split(DECOR.room(h), q.things);
    return { look: q.look, things, rest };
  };
  const whole = q => ({ look: q.look, things: q.things.concat(q.rest) });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // something new where somebody points: with its back to a wall that is close by
  const fresh = (R, kind, x, z) => {
    const K = KINDS[kind],
      far = [z + R.z, x + R.x, R.z - z, R.x - x],
      w = far.indexOf(Math.min(...far));
    return DECOR.snap(R, [kind, x, z, 1, !K.on && far[w] < K.d * T + 2 ? w * Q : 0]);
  };

  const page = (p, what) => {
    const { el } = H,
      h = what && what.k ? INDOORS.called(what.k) : INDOORS.inside ? INDOORS.at : X && INDOORS.called(X.k);
    if (!may(h)) {
      X = null;
      p.append(el("p", "", "Go into a house that is yours to furnish, and open this again."));
      return;
    }
    const k = DECOR.key(h),
      R = DECOR.room(h);
    if (!X || X.k !== k || !same(X.q, taken(h))) {
      X = {
        k,
        q: taken(h),
        done: (what && what.done) || [],
        undone: [],
        at: -1,
        kind: "",
        spot: [1, 1],
      };
    }
    const S = PX / (2 * (Math.max(R.x, R.z) + 3.4)),
      ax = v => PX / 2 + v * S,
      cv = el("canvas", "plan"),
      say = el("p", "tells"),
      g = cv.getContext("2d");
    cv.width = PX;
    cv.height = Math.round(2 * (R.z + 3.4) * S);
    cv.style.aspectRatio = PX + " / " + cv.height;
    const az = v => cv.height / 2 + v * S;
    cv.tabIndex = 0;
    cv.setAttribute("role", "application");
    cv.dataset.first = "";
    cv.setAttribute(
      "aria-label",
      "The room from above, the door at the bottom. N goes from one thing to the next, arrow keys move it, R turns it, Delete puts it away. With nothing chosen the arrow keys move a mark, and space puts down what you picked.",
    );
    say.setAttribute("role", "status");
    let keys = false,
      held = null; // (a thing that is being moved: {i, was: the room before, t, from, ok})

    const things = () => X.q.things;
    const name = t => KINDS[t[0]].name;
    // a change that holds: seen in the room, kept, and to be undone
    const lay = (was, t = "") => {
      if (!same(was, X.q)) {
        X.done.push(was);
        if (X.done.length > 100) X.done.shift();
        X.undone = [];
        MADE.furnish(k, whole(X.q));
        X.q = taken(h);
      }
      side();
      tell(t);
    };
    const copy = () => structuredClone(X.q);
    const step = (a, b) => {
      if (!a.length) return;
      b.push(copy());
      X.q = a.pop();
      X.at = -1;
      MADE.furnish(k, whole(X.q));
      X.q = taken(h);
      side();
      tell("");
    };
    const swap = (i, t, words) => {
      const was = copy();
      things()[i] = t;
      lay(was, words);
    };
    const turn = () => {
      const t = things()[X.at];
      if (!t) return;
      const L = things().filter(o => o !== t),
        w = (DECOR.way(t) + 1) % 4,
        // (what hangs goes on to the next wall, to the middle of it)
        q = KINDS[t[0]].on === "wall" ? [0, 0] : [t[1], t[2]],
        to = near(R, L, DECOR.snap(R, [t[0], ...q, t[3], w * Q, ...t.slice(5)], true));
      if (to) swap(X.at, to);
      else tell("There's no room to turn it.");
    };
    const grow = by => {
      const t = things()[X.at];
      if (!t) return;
      const L = things().filter(o => o !== t),
        n = t[3] + by,
        to = n > 0 && n <= KINDS[t[0]].sizes && near(R, L, DECOR.snap(R, [...t.slice(0, 3), n, ...t.slice(4)], true));
      if (to) swap(X.at, to);
      else tell("There's no room for a larger one.");
    };
    const away = () => {
      const t = things()[X.at];
      if (!t) return;
      const was = copy();
      X.q.things = things().filter(o => o !== t);
      X.at = -1;
      lay(was, name(t) + ": put away.");
    };
    const put = (x, z) => {
      if (things().length + X.q.rest.length >= DECOR.MOST)
        return tell("The room holds " + DECOR.MOST + " things, and it is full.");
      const t = fresh(R, X.kind, x, z),
        no = DECOR.why(R, things(), t),
        to = near(R, things(), t, 6.1);
      if (!to) return tell(no);
      const was = copy();
      things().push(to);
      X.at = things().length - 1;
      X.kind = "";
      lay(was);
    };
    const move = (dx, dz) => {
      const t = things()[X.at],
        L = things().filter(o => o !== t),
        q = DECOR.snap(R, [t[0], t[1] + dx, t[2] + dz, ...t.slice(3)], true);
      // (over whatever stands there, to the next place that is free)
      for (let i = 1; i < 30; i++) {
        const o = DECOR.snap(R, [t[0], t[1] + dx * i, t[2] + dz * i, ...t.slice(3)], true);
        if (!DECOR.why(R, L, o) && !same(o, t)) return swap(X.at, o);
      }
      tell(DECOR.why(R, L, q) || "That's as far as it goes.");
    };

    // ---- the picture
    const ink = (t, i = 0) => t[5 + i] || (KINDS[t[0]].ink[i] || ["", "#8a8a96"])[1];
    // (what hangs on a wall is drawn on the wall, outside the tiles, so that both can be seen and taken hold of)
    const rect = t => {
      const [x0, z0, x1, z1] = DECOR.foot(t);
      if (KINDS[t[0]].on !== "wall") return [x0, z0, x1, z1];
      return [
        [x0, -R.z - 2.7, x1, -R.z - 0.5],
        [-R.x - 2.7, z0, -R.x - 0.5, z1],
        [x0, R.z + 0.5, x1, R.z + 2.7],
        [R.x + 0.5, z0, R.x + 2.7, z1],
      ][DECOR.way(t)];
    };
    const draw = () => {
      const { look } = X.q,
        c = p => look[p] || DECOR.start(h).look[p],
        fill = (x0, z0, x1, z1, col) => {
          g.fillStyle = col;
          g.fillRect(ax(x0), az(z0), (x1 - x0) * S, (z1 - z0) * S);
        };
      g.clearRect(0, 0, PX, cv.height);
      fill(-R.x - 3.1, -R.z - 3.1, R.x + 3.1, R.z + 3.1, c("low"));
      fill(-R.x - 2.7, -R.z - 2.7, R.x + 2.7, R.z + 2.7, c("wall"));
      fill(-R.x, -R.z, R.x, R.z, c("floor"));
      for (let z = -R.z; z < R.z; z += T * 2) fill(-R.x, z, R.x, z + T, "#ffffff14");
      // windows, and the door
      R.shut.forEach((L, w) =>
        L.forEach(([a, b], i) => {
          const door = w === 2 && i === 1,
            col = door ? c("floor") : "#8fd4f4",
            [d0, d1] = door ? [0, 3.1] : [1.1, 2.1];
          if (w === 0) fill(a, -R.z - d1, b, -R.z - d0, col);
          if (w === 1) fill(-R.x - d1, a, -R.x - d0, b, col);
          if (w === 2) fill(a, R.z + d0, b, R.z + d1, col);
          if (w === 3) fill(R.x + d0, a, R.x + d1, b, col);
        }),
      );
      g.strokeStyle = "#00000016";
      g.lineWidth = 1;
      g.beginPath();
      for (let x = -R.x; x <= R.x; x += T) (g.moveTo(ax(x), az(-R.z)), g.lineTo(ax(x), az(R.z)));
      for (let z = -R.z; z <= R.z; z += T) (g.moveTo(ax(-R.x), az(z)), g.lineTo(ax(R.x), az(z)));
      g.stroke();
      const one = (t, i) => {
        const K = KINDS[t[0]],
          [x0, z0, x1, z1] = rect(t),
          bad = held && held.i === i && !held.ok,
          w = DECOR.way(t),
          b = K.on === "rug" ? 0.15 : 0.12;
        g.beginPath();
        if (t[0] === "round") g.arc(ax(t[1]), az(t[2]), (x1 - x0) * S * 0.5, 0, 7);
        else g.roundRect(ax(x0 + b), az(z0 + b), (x1 - x0 - 2 * b) * S, (z1 - z0 - 2 * b) * S, 5);
        g.fillStyle = ink(t);
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = "#0007";
        g.stroke();
        if (K.on === "rug") {
          g.lineWidth = 3;
          g.strokeStyle = ink(t, 1);
          g.stroke();
        }
        // (its front: a light edge)
        if (!K.on) {
          const e = 0.55;
          g.fillStyle = "#ffffffa0";
          const f = [
            [x0 + 0.5, z1 - e, x1 - 0.5, z1 - 0.2],
            [x1 - e, z0 + 0.5, x1 - 0.2, z1 - 0.5],
            [x0 + 0.5, z0 + 0.2, x1 - 0.5, z0 + e],
            [x0 + 0.2, z0 + 0.5, x0 + e, z1 - 0.5],
          ][w];
          g.fillRect(ax(f[0]), az(f[1]), (f[2] - f[0]) * S, (f[3] - f[1]) * S);
        }
        // its name, where it has room for it
        const long = Math.max(x1 - x0, z1 - z0) * S,
          tall = z1 - z0 > (x1 - x0) * 1.3;
        if (K.on !== "rug" && long > 38) {
          g.save();
          g.translate(ax((x0 + x1) / 2), az((z0 + z1) / 2));
          if (tall) g.rotate(-Math.PI / 2);
          g.font = "700 13px system-ui, sans-serif";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.lineWidth = 3;
          g.strokeStyle = "#fffc";
          g.fillStyle = "#1c2430";
          const m = long - 6,
            word = [K.name, K.name.split(" ").pop()].find(v => g.measureText(v).width < m);
          if (word) (g.strokeText(word, 0, 0), g.fillText(word, 0, 0));
          g.restore();
        }
        if (X.at === i || bad) {
          g.lineWidth = 4;
          g.strokeStyle = bad ? "#e01828" : "#ffc62e";
          g.strokeRect(ax(x0), az(z0), (x1 - x0) * S, (z1 - z0) * S);
        }
      };
      const L = things().map((t, i) => [held && held.i === i ? held.t : t, i]);
      for (const on of ["rug", "", "wall"]) for (const [t, i] of L) if (KINDS[t[0]].on === on) one(t, i);
      // the way in
      g.setLineDash([6, 5]);
      g.lineWidth = 2;
      g.strokeStyle = "#ffffffb0";
      g.strokeRect(ax(R.door[0]), az(R.z - R.clear), (R.door[1] - R.door[0]) * S, R.clear * S);
      g.setLineDash([]);
      if (keys && document.activeElement === cv && X.at < 0) {
        g.lineWidth = 3;
        g.strokeStyle = "#fff";
        g.strokeRect(ax(X.spot[0] - 1), az(X.spot[1] - 1), 2 * S, 2 * S);
      }
    };

    // ---- a finger, a mouse, the keys
    const place = e => {
        const b = cv.getBoundingClientRect();
        return [
          (((e.clientX - b.left) / b.width) * PX - PX / 2) / S,
          (((e.clientY - b.top) / b.height) * cv.height - cv.height / 2) / S,
        ];
      },
      hit = (x, z) => {
        // (the topmost: what hangs, what stands, and a rug last)
        for (const on of ["wall", "", "rug"])
          for (let i = things().length - 1; i >= 0; i--) {
            const [x0, z0, x1, z1] = rect(things()[i]);
            if (KINDS[things()[i][0]].on === on && x >= x0 && x <= x1 && z >= z0 && z <= z1) return i;
          }
        return -1;
      };
    cv.onpointerdown = e => {
      if (e.button || held) return;
      e.preventDefault();
      keys = false;
      cv.focus({ preventScroll: true });
      const [x, z] = place(e);
      if (X.kind) return put(x, z);
      X.at = hit(x, z);
      if (X.at >= 0) {
        const t = things()[X.at];
        held = { i: X.at, t, from: [x - t[1], z - t[2]], ok: true, moved: false };
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (x) {}
      }
      side();
      tell("");
    };
    cv.onpointermove = e => {
      if (!held) {
        cv.style.cursor = X.kind ? "copy" : hit(...place(e)) >= 0 ? "grab" : "default";
        return;
      }
      const [x, z] = place(e),
        t = things()[held.i],
        wall = KINDS[t[0]].on === "wall",
        at = wall ? [x, z] : [x - held.from[0], z - held.from[1]],
        q = DECOR.snap(R, [t[0], ...at, ...t.slice(3)]);
      if (same(q, held.t)) return;
      held.moved = true;
      held.t = q;
      const no = DECOR.why(
        R,
        things().filter(o => o !== t),
        q,
      );
      held.ok = !no;
      say.textContent = no;
      draw();
    };
    const drop = () => {
      if (!held) return;
      const q = held;
      held = null;
      if (q.moved && q.ok) swap(q.i, q.t);
      else tell(q.ok ? "" : "It's back where it was.");
    };
    cv.onpointerup = drop;
    cv.onpointercancel = () => ((held = null), draw());
    const padded = () => document.body.classList.contains("padded");
    cv.onfocus = cv.onblur = () => {
      if (padded()) keys = true;
      tell("");
    };
    // nothing in hand any more, and the mark is where it stands
    const letGo = () => {
      const t = things()[X.at];
      if (t) {
        const [x0, z0, x1, z1] = rect(t);
        X.spot = spotIn(Math.floor((x0 + x1) / 4) * T + 1, Math.floor((z0 + z1) / 4) * T + 1);
      }
      X.at = -1;
      X.kind = "";
      side();
      tell("");
    };
    // (as far as the walls, for what hangs there)
    const spotIn = (x, z) => [Math.max(-1 - R.x, Math.min(R.x + 1, x)), Math.max(-1 - R.z, Math.min(R.z + 1, z))];
    cv.onkeydown = e => {
      // (one thing after the other: it is in somebody's hand)
      if (held) return e.preventDefault();
      const w = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key),
        [dx, dz] = [[0, -T], [T, 0], [0, T], [-T, 0]][w] || [0, 0]; // prettier-ignore
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z")
        step(...(e.shiftKey ? [X.undone, X.done] : [X.done, X.undone]));
      else if (e.ctrlKey || e.metaKey || e.altKey) return;
      else if (w >= 0) {
        keys = true;
        if (X.at >= 0) move(dx, dz);
        else {
          const to = spotIn(X.spot[0] + dx, X.spot[1] + dz);
          // (over the edge a controller goes on to the buttons: area.js, inBook)
          if (padded() && same(to, X.spot)) return;
          X.spot = to;
          const i = hit(...X.spot);
          tell(i < 0 ? "Free" : name(things()[i]) + (padded() ? ": " + AREA.padName("a") + " picks it up" : ""));
        }
      } else if (e.key === " " || e.key === "Enter") {
        keys = true;
        if (X.kind) put(...X.spot);
        else if (X.at >= 0) letGo();
        else {
          X.at = hit(...X.spot);
          side();
          tell("");
        }
      } else if (e.key === "Escape" && (X.at >= 0 || X.kind)) {
        letGo();
      } else if (e.key.toLowerCase() === "n" && things().length) {
        keys = true;
        X.kind = "";
        X.at = (X.at + (e.shiftKey ? things().length - (X.at < 0 ? 0 : 1) : 1)) % things().length;
        side();
        tell(name(things()[X.at]));
      } else if (e.key.toLowerCase() === "r") turn();
      else if (e.key === "Delete" || e.key === "Backspace") away();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };

    // ---- beside the picture: what is chosen, what there is, the walls
    const act = (t, f, c = "") => {
      const b = el("button", c, t);
      b.onclick = f;
      return b;
    };
    const back = act("Undo", () => step(X.done, X.undone)),
      forth = act("Redo", () => step(X.undone, X.done)),
      chosen = el("div", "chosen"),
      shelf = el("div", "");
    const pads = L => L.map(([k, w]) => AREA.padName(k) + " " + w).join(" · ");
    const tell = t => {
      if (!t && padded() && document.activeElement === cv)
        t = X.kind
          ? pads([["a", "puts it down here"], ["b", "never mind"]]) // prettier-ignore
          : X.at >= 0
            ? name(things()[X.at]) + ": " + pads([["a", "leaves it here"], ["w", "turns it"], ["n", "puts it away"], ["r", "the next"]]) // prettier-ignore
            : pads([["a", "picks it up"], ["r", "goes to the next thing"], ["b", "back"]]); // prettier-ignore
      back.disabled = !X.done.length;
      forth.disabled = !X.undone.length;
      say.textContent =
        t ||
        (X.kind
          ? "Tap the plan where you'd like it: " + KINDS[X.kind].name.toLowerCase() + "."
          : X.at >= 0
            ? "Drag it, or use the buttons."
            : (X.q.rest.length
                ? (X.q.rest.length > 1 ? X.q.rest.length + " things find" : "One thing finds") +
                  " no room in this house, and will be there in a larger one. "
                : "") + "Tap something on the plan to change it, or pick something new below.");
      draw();
    };
    // colours. While one is being picked the room shows each of them, and it is one change in the end
    let dye = null;
    const colour = (label, v, f) => {
      const i = el("input", ""),
        l = el("label", "swatch", i, el("span", "", label));
      i.type = "color";
      i.value = v;
      i.oninput = () => {
        if (!dye) dye = copy();
        f(i.value);
        MADE.furnish(k, whole(X.q));
        draw();
      };
      i.onchange = () => {
        const was = dye;
        dye = null;
        if (was) lay(was);
      };
      return l;
    };
    const side = () => {
      const t = things()[X.at];
      if (!t) X.at = -1;
      // (whoever is on one of these buttons with the keyboard stays on it)
      const on = chosen.contains(document.activeElement) ? document.activeElement.textContent : "";
      chosen.replaceChildren(
        ...(t
          ? [
              el("b", "", name(t)),
              el(
                "div",
                "row",
                act(KINDS[t[0]].on === "wall" ? "Next wall" : "Turn", turn),
                ...(KINDS[t[0]].sizes > 1
                  ? [act("Smaller", () => grow(-1)), act("Larger", () => grow(1))].map((b, i) => {
                      b.disabled = i ? t[3] >= KINDS[t[0]].sizes : t[3] <= 1;
                      return b;
                    })
                  : []),
                act("Put away", away),
              ),
              el(
                "div",
                "swatches",
                ...KINDS[t[0]].ink.map(([n], i) =>
                  colour(n, ink(t, i), v => {
                    const q = things()[X.at];
                    while (q.length < 5 + i) q.push("");
                    q[5 + i] = v;
                  }),
                ),
              ),
            ]
          : []),
      );
      const b = on && [...chosen.querySelectorAll("button")].find(b => b.textContent === on);
      if (b) b.focus({ preventScroll: true });
      for (const i of shelf.querySelectorAll("input")) if (i.name === "decor-kind") i.checked = i.value === X.kind;
    };
    const choose = (n, L, v, f, label) =>
      el(
        "fieldset",
        "tools",
        el("legend", "ask", label),
        ...L.map(([k, t, c]) => {
          const i = el("input", ""),
            s = el("i", "");
          i.type = "radio";
          i.name = "decor-" + n;
          i.value = k;
          i.checked = k === v;
          i.onchange = () => f(k);
          // (pressed again, it is not to be put down after all)
          i.onclick = () => {
            if (n !== "kind" || X.kind !== k) return;
            i.checked = false;
            f("");
          };
          if (c) s.style.background = c;
          return el("label", "", i, ...(c ? [s] : []), t);
        }),
      );
    const fillShelf = () => {
      const was = document.activeElement && document.activeElement.name === "decor-group";
      shelf.replaceChildren(
        choose(
          "group",
          Object.entries(GROUPS).map(([k, G]) => [k, G.name]),
          group,
          k => {
            group = k;
            X.kind = "";
            fillShelf();
            tell("");
          },
          "What there is",
        ),
        choose(
          "kind",
          Object.entries(GROUPS[group].has).map(([k, K]) => [k, K.name, K.ink.length ? K.ink[0][1] : ""]),
          X.kind,
          k => {
            X.kind = k;
            X.at = -1;
            side();
            tell("");
            // (with a controller straight to the plan, to say where)
            if (k && padded()) (cv.focus({ preventScroll: true }), tell(""));
          },
          GROUPS[group].name,
        ),
      );
      if (was) shelf.querySelector("input:checked").focus({ preventScroll: true });
    };
    const looks = el(
      "div",
      "swatches",
      ...Object.entries(PARTS).map(([p, n]) =>
        colour(n, X.q.look[p] || DECOR.start(h).look[p], v => {
          X.q.look[p] = v;
        }),
      ),
    );
    const plain = act("Put it back as it was", () => {
      if (!plain.classList.contains("sure")) {
        plain.classList.add("sure");
        plain.textContent = "Sure? Everything as it was";
        return;
      }
      const was = X.done.concat([copy()]);
      MADE.furnish(k, null);
      X = null;
      H.show("decor", { k, done: was });
      H.toast("It is as it was. Undo brings yours back.");
    });
    const text = act("Copy this room", () => {
      const s = JSON.stringify({ room: { look: X.q.look, things: X.q.things } });
      const ok = () => H.toast("Copied. In a pack it goes into an island, beside its map.");
      if (navigator.clipboard) navigator.clipboard.writeText(s).then(ok, () => H.toast("This browser won't let me."));
      else H.toast("This browser won't let me.");
    });
    p.append(
      el(
        "div",
        "decor",
        el("b", "", titled(h)),
        el("div", "top", cv, say),
        el("div", "row", back, forth),
        chosen,
        shelf,
        el("p", "ask", "Walls and floor"),
        looks,
        el("div", "row", plain, text),
      ),
    );
    fillShelf();
    side();
    tell("");
  };

  // in Create, Islands: every house that can be furnished
  const list = p => {
    const { el } = H,
      L = INDOORS.HOUSES(H.isles).filter(may);
    if (!L.length) return;
    p.append(
      el("h3", "", "Inside the houses"),
      el(
        "p",
        "dim",
        "Move the furniture, bring more in, paint the walls. When you are in a house, the button Decorate opens the same page with the room beside it.",
      ),
      ...L.map(h => {
        const b = el("button", "", "Decorate");
        b.onclick = () => H.show("decor", { k: DECOR.key(h) });
        return el("div", "pair", el("b", "", titled(h)), el("div", "row", b));
      }),
    );
  };
  // for whoever is indoors: the button
  const offer = () =>
    INDOORS.inside && may(INDOORS.at) && !H.api.st.me.act && !document.getElementById("book").open
      ? ["Decorate", () => H.show("decor")]
      : null;
  // while the page is open in the house itself: the whole room from over its door, in the part of the window that the page leaves free
  const eye = () => {
    const b = document.getElementById("book"),
      h = INDOORS.inside && INDOORS.at;
    if (!X || !h || DECOR.key(h) !== X.k || !b.open || b.dataset.tab !== "decor") return null;
    const r = b.getBoundingClientRect(),
      low = r.width > innerWidth * 0.8,
      w = low ? innerWidth : r.left,
      tall = low ? r.top : innerHeight,
      fov = 0.5,
      half = Math.tan(fov / 2),
      asp = innerWidth / innerHeight,
      p = 0.98,
      R = DECOR.room(h),
      // (how much of the world has to fit: the walls, and how high they stand)
      d = Math.max(
        (R.z * 2 * Math.sin(p) + h.E * Math.cos(p) + 5) / (2 * half * (tall / innerHeight)),
        (R.x * 2 + 13) / (2 * half * asp * (w / innerWidth)),
      ),
      [ox, oz] = h.at(0, 0),
      [fx, fz] = h.at(0, 1),
      f = [(fx - ox) * Math.cos(p), Math.sin(p), (fz - oz) * Math.cos(p)],
      side = [fz - oz, 0, -(fx - ox)],
      up = [-(fx - ox) * Math.sin(p), Math.cos(p), -(fz - oz) * Math.sin(p)],
      // (the middle of the free part, seen from the middle of the window)
      a = (1 - w / innerWidth) * half * asp * d,
      c = (1 - tall / innerHeight) * half * d,
      to = [ox, h.y + h.E * 0.4, oz].map((q, i) => q + side[i] * a - up[i] * c);
    return { eye: to.map((q, i) => q + f[i] * d), to, fov, focus: d, see: true }; // (see: the roof goes, as it does when one walks in)
  };
  return { start, page, list, offer, eye, near, fresh, titled };
})();
