// Figures: whoever has been to Greenhorn Isle has a small one of themselves. It is their engram of that world, all of it: who they are there (engram.js) and what they have learnt and got there, in one profile (lessons.js). They stand on the table in the gatehouse, and on a page in the book. One can be sent along as a code, a line of letters with the profile in it: whoever is given it can stand the figure on their own table, or let a character of theirs learn what is in it. A code is data from outside and is made sound before anything is done with it (read). S.greenhorn.shelf: the figures of others, [{n: who, p: profile}]. Author: Cog.
"use strict";
const FIGURE = (() => {
  const MOST = 6, // of others, that are kept
    HEAD = "GREENHORN-";
  let H = null,
    A = null;
  const el = (...a) => H.el(...a),
    sum = P => Object.values(P.xp).reduce((n, x) => n + LESSONS.level(x), 0),
    begun = P => P.step > 0,
    been = P => begun(P) || !!P.self,
    done = P => (LESSONS.STEPS[P.step] ? LESSONS.STEPS[P.step].l : GREENHORN.LESSONS.length);

  // ---- a code: HEAD, the profile as JSON in base64 without the signs that links and chats trip over, and four letters to tell a slip by
  const check = t => {
    let n = 7;
    for (const c of t) n = (n * 31 + c.charCodeAt(0)) % 1679616;
    return n.toString(36).padStart(4, "0");
  };
  const code = q => {
    // (the place's own clothes needn't be told: every game has them)
    const { self, ...p } = q.p;
    if (self) p.self = self.by === "place" ? { ...self, ask: null } : self;
    const t = btoa(JSON.stringify([1, q.n, p]))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    return HEAD + t + "." + check(t);
  };
  // {n, p}, or in words why not
  const read = text => {
    // (a real one is far shorter than this)
    const [, t, sign] =
      /GREENHORN-([\w-]{8,6000})\.([a-z0-9]{4})/.exec(String(text).slice(0, 9000).replace(/\s+/g, "")) || [];
    if (!t) return "That isn't a figure's code. It begins with " + HEAD + ".";
    if (check(t) !== sign) return "Part of that code is missing or changed. Copy all of it.";
    let q = null;
    try {
      q = JSON.parse(atob(t.replace(/-/g, "+").replace(/_/g, "/")));
    } catch (e) {}
    if (!Array.isArray(q) || q[0] !== 1 || typeof q[1] !== "string") return "That code is of a kind these isles don't know."; // prettier-ignore
    if (!known(q[1])) return "Whoever that figure is of isn't on these isles.";
    return { n: q[1], p: LESSONS.PROFILE(q[2]) };
  };
  const known = n => {
    try {
      return Object.hasOwn(HD_MONS, n) && !!A.kindOf(n);
    } catch (e) {
      return false;
    }
  };

  // ---- whose there are
  const mine = () => {
      const L = GREENHORN.mine().who || {};
      return Object.keys(L)
        .filter(known)
        .map(n => ({ n, p: LESSONS.PROFILE(L[n]) }))
        .filter(q => been(q.p))
        .sort((a, b) => sum(b.p) - sum(a.p));
    },
    shelf = () => (Array.isArray(GREENHORN.mine().shelf) ? GREENHORN.mine().shelf : []),
    // (at: which of the shelf. Whoever isn't known just now, for want of the pack they came in, isn't shown, and stays on it)
    others = () =>
      shelf()
        .map((q, at) => ({ q, at }))
        .filter(({ q }) => q && typeof q === "object" && known(q.n))
        .slice(0, MOST)
        .map(({ q, at }) => ({ n: q.n, p: LESSONS.PROFILE(q.p), other: true, at }));

  // ---- the page
  const card = (q, again) => {
    const name = H.cap(H.nameOf(q.n)),
      pic = el("img"),
      tip = el("small", "", ""),
      turned = el("button", "stand", pic),
      best = Object.entries(q.p.xp)
        .sort((a, b) => b[1] - a[1])
        .filter(([, x]) => x)
        .slice(0, 3)
        .map(([k, x]) => LESSONS.SKILLS[k][0] + " " + LESSONS.level(x));
    let yaw = -0.4;
    const paint = () => (pic.src = ENGRAM.pic(q.n, GREENHORN, q.p.self, 150, yaw));
    pic.alt = "";
    turned.setAttribute("aria-label", "Turn " + name + " round");
    turned.onclick = () => ((yaw += Math.PI / 4), paint());
    paint();
    const pips = el("i", "pips", ...GREENHORN.LESSONS.map(L => el("u", L.i < done(q.p) ? "on" : "")));
    const c = el(
      "div",
      "fig",
      turned,
      el("b", "", name),
      el("span", "", "Level " + sum(q.p) + " in all"),
      pips,
      ...(q.p.self ? [el("small", "", ENGRAM.line(q.p.self, GREENHORN))] : []),
      el("small", "", done(q.p) + " of 9 lessons" + (best.length ? ". " + best.join(", ") : "")),
    );
    const b = (t, go) => {
      const e = el("button", "", t);
      e.onclick = () => go(e);
      return e;
    };
    c.append(
      b("Copy its code", async e => {
        const t = code(q);
        try {
          await navigator.clipboard.writeText(t);
          e.textContent = "Copied";
        } catch (x) {
          // (no leave to: then here it is, to be copied by hand)
          const a = el("textarea");
          a.readOnly = true;
          a.value = t;
          a.setAttribute("aria-label", "The code of this figure");
          e.replaceWith(a);
          a.focus();
          a.select();
        }
      }),
    );
    c.append(
      b("Share it", () =>
        SHARE.open({
          kind: "figure",
          name,
          url: SHARE.at() + "#figure=" + code(q),
          back: show => show("figures"),
        }),
      ),
    );
    if (!q.other && q.p.self && !AWAY.on) c.append(b("Change their clothes", () => ENGRAM.open(GREENHORN, null, q.n)));
    if (q.other) {
      const me = ENGRAM.real(A.st.me.name),
        S = GREENHORN.mine();
      let sure = false;
      c.append(
        b("Teach " + H.cap(H.nameOf(me)) + " all this", e => {
          if (!sure && S.who && S.who[me] && begun(LESSONS.PROFILE(S.who[me]))) {
            sure = true;
            e.textContent = "Press again to swap";
            tip.textContent = "What " + H.cap(H.nameOf(me)) + " has learnt till now would be gone.";
            return;
          }
          // (what is learnt goes over. Who one is there stays; only whoever is nobody there yet takes it from a figure of the same character, as on a new device)
          const L = S.who || (S.who = {}),
            old = L[me] && L[me].self,
            p = LESSONS.PROFILE(q.p);
          if (old) p.self = old;
          else if (q.n !== me) delete p.self;
          L[me] = p;
          LESSONS.anew();
          H.keep();
          again(H.cap(H.nameOf(me)) + " has learnt all of it.");
        }),
        b("Take it away", () => {
          S.shelf = shelf().filter((_, j) => j !== q.at);
          H.keep();
          again();
        }),
        tip,
      );
    }
    return c;
  };
  // one that `read` has read comes onto the table. "" or why not
  const add = q => {
    if (others().length >= MOST) return "The table is full. Take one off first.";
    GREENHORN.mine().shelf = [...shelf(), q];
    H.keep();
    return "";
  };
  const page = (p, said = "") => {
    const again = t => {
        p.replaceChildren();
        page(p, t);
      },
      L = mine(),
      O = others(),
      word = el("p", "dim", said),
      t = el("textarea"),
      l = el("label", "ask", "A friend's code"),
      go = el("button", "go", "Stand it on the table");
    word.setAttribute("role", "status");
    p.append(
      el("p", "dim", "A figure is the engram of somebody on Greenhorn Isle: who they are there, and what they have learnt. Press it to turn it. Its code takes it to a friend, or to another device of yours. (Not yet for somebody you made yourself.)"), // prettier-ignore
      L.length ? el("div", "figs", ...L.map(q => card(q, again))) : el("p", "", "Nobody of yours has been there yet. Sir Trimley's raft goes there, from the landing stage of " + GREENHORN.ports()[0].name + "."), // prettier-ignore
    );
    if (O.length) p.append(el("h3", "", "From friends"), el("div", "figs", ...O.map(q => card(q, again))));
    t.id = "figurecode";
    t.rows = 2;
    t.spellcheck = false;
    t.placeholder = HEAD + "…";
    l.htmlFor = t.id;
    go.onclick = () => {
      const q = read(t.value);
      if (typeof q === "string") return (word.textContent = q);
      const no = add(q);
      if (no) return (word.textContent = no);
      again(H.cap(H.nameOf(q.n)) + " stands on the table now.");
    };
    go.style.marginTop = "10px";
    p.append(el("h3", "", "Bring one in"), l, t, go, word);
  };

  // ---- on the table: own ones first, as many as there is room for. [x, y, z]: its middle. What comes back is where they stand
  let shown = [],
    next = 0;
  const scene = (s, [x, y, z]) => {
    // (whose there are is asked now and then, and not for every picture)
    if (--next < 0) {
      shown = [...mine(), ...others()].slice(0, 5).map(q => ENGRAM.small(q.n, GREENHORN, q.p.self));
      next = 40;
    }
    const L = shown;
    return L.map((n, i) => {
      const K = A.kindOf(n),
        k = 5.2 / Math.max(K.hi + K.up, (K.fr - K.bk) * 0.9, 1),
        at = [x + (i - (L.length - 1) / 2) * 3.4, y, z];
      s.mons.push(H.thing("figure" + i, n, A.b3.trs([at[0], y + 0.55, z], 0, [k, k, k])));
      return at;
    });
  };
  return {
    start: h => {
      H = h;
      A = h.api;
    },
    page,
    scene,
    code,
    read,
    add,
    mine,
    others,
  };
})();
