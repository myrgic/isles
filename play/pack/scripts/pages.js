// Pages of the book that are about something no script has to itself yet: the fish and what lay on the sea floor, the album, the diary, who might live on my island, and the roadmap. Each of them puts what it shows into p. Once fishing or the album has a script of its own, its page goes there.
// What Settings and What's new are is in isles.js still, and most others are with what they are about (BAG.page, FRIENDS.page).
// For isles.js: PAGES.start({el, pic, ...}) before the book is opened: how a page is built, and what these ask or do. S is asked for each time, for the save may be another one by then.
"use strict";
const PAGES = (() => {
  const W = WORDS,
    I = B3_ISLES;
  let H, el, pic, inTurn, found, day, isl, name, cap, adrift, homeOf, moveIn, show, HOUR;
  return {
    start: q => {
      H = q;
      ({ el, pic, inTurn, found, day, isl, name, cap, adrift, homeOf, moveIn, show, HOUR } = q);
    },
    fish: p => {
      const n = W.fish.filter(f => H.S.fish[f.id]).length;
      p.append(
        found(n, W.fish.length, "found"),
        el(
          "div",
          "grid",
          ...W.fish.map(f => {
            const r = H.S.fish[f.id];
            return el(
              "div",
              "it" + (r ? "" : " no"),
              inTurn(f.id),
              el("b", "", r ? f.name : "Not yet"),
              r ? f.say : null,
              r
                ? el(
                    "div",
                    "",
                    el(
                      "span",
                      "",
                      r.n +
                        " caught, longest " +
                        r.best +
                        " cm" +
                        (r.by && r.by !== H.S.me ? " (" + name(r.by) + ")" : ""),
                    ),
                  )
                : el(
                    "span",
                    "",
                    isl(f.at) + (f.on ? ". " + cap(f.on.map(o => HOUR[o]).join(" or ")) + "." : ". Any time."),
                  ),
            );
          }),
        ),
        el("h3", "", "From the sea floor"),
        el("p", "dim", "Swim out to where gold comes up from the deep, and dive for the chest."),
        found(SWIM.list.filter(q => SWIM.have[q.id]).length, SWIM.list.length, "found"),
        el(
          "div",
          "grid",
          ...SWIM.list.map(q => {
            const k = SWIM.have[q.id];
            return el(
              "div",
              "it" + (k ? "" : " no"),
              pic(SWIM.icon(q)),
              el("b", "", k ? q.name : "Not yet"),
              k ? q.say : null,
              k > 1 ? el("div", "", el("span", "", k + " of them")) : null,
            );
          }),
        ),
      );
    },
    album: p => {
      if (!H.S.album.length) {
        p.append(
          el("p", "", "No pictures yet. The good moments take their own, and Photo takes one whenever you like."),
        );
        return;
      }
      p.append(
        el(
          "div",
          "shots",
          ...H.S.album
            .slice()
            .reverse()
            .map(([u, c, t]) => {
              const a = el("a", "", "Save");
              a.href = u;
              a.download = c.replace(/[^\w]+/g, "-").toLowerCase() + ".png";
              const i = pic(u);
              i.alt = c;
              const s = el("button", "", "Share");
              s.setAttribute("aria-label", "Share: " + c);
              s.onclick = () => SHARE.picture(u, c.replace(/[^\w]+/g, "-").toLowerCase());
              return el(
                "figure",
                "",
                i,
                el("figcaption", "", el("span", "", c + ", " + day(t)), a, ...(SHARE.pictures ? [s] : [])),
              );
            }),
        ),
      );
    },
    log: p => {
      p.append(
        H.S.log.length
          ? el(
              "ul",
              "log",
              ...H.S.log.map(([t, s]) =>
                el(
                  "li",
                  "",
                  el(
                    "time",
                    "",
                    new Date(t).toLocaleString(undefined, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  ),
                  s,
                ),
              ),
            )
          : el("p", "", "Nothing has happened yet, which is also nice."),
      );
    },
    neighbour: (p, id) => {
      const i = I.L.find(i => i.made && i.id === (id || H.S.home));
      if (TOGETHER.visiting() || !i) {
        p.append(
          el(
            "p",
            "",
            TOGETHER.visiting()
              ? "Go home first. These are somebody else's isles."
              : "Raise an island first. It's under Create.",
          ),
        );
        return;
      }
      if (adrift()) return p.append(el("p", "", "Go ashore first."));
      const make = el("button", "", "Make somebody new");
      make.onclick = () => MADE.newFolk(i.id);
      p.append(
        el("p", "dim", "Who should live on " + i.name + "? They still get about, and can go back whenever you say."),
        el(
          "div",
          "grid",
          ...Object.keys(W.names)
            .filter(n => n !== H.S.me && !W.npc.includes(n) && !MADE.knows(n))
            .map(n => {
              const here = homeOf({ name: n }) === i,
                b = el(
                  "button",
                  "it",
                  inTurn(n, 128),
                  el("b", "", cap(name(n))),
                  el("span", "", here ? "Lives here" : "Ask them over"),
                );
              b.setAttribute("aria-pressed", here);
              b.onclick = () => {
                moveIn(n, here ? null : i);
                if (here) show("neighbour", i.id);
                else document.getElementById("book").close();
              };
              return b;
            }),
        ),
        el("div", "row", make),
      );
    },
    roadmap: p => {
      const day = d => new Date(d + "T12:00Z").toLocaleDateString(undefined, { day: "numeric", month: "long" }),
        more = (word, t) => (t ? el("p", "", el("b", "", word + " "), t) : null);
      p.append(
        el("p", "dim", "Ideas for the isles. They are no promises, and nobody has settled what comes first."),
        el(
          "div",
          "plans",
          ...ROADMAP.ideas.map(q =>
            el(
              "section",
              "it",
              el("h3", "", q.name),
              el("p", "", q.say),
              more("There already:", q.has),
              more("Leans on:", q.after && q.after.join(", ") + "."),
            ),
          ),
        ),
        el("h3", "", "In the game"),
        el(
          "ul",
          "log",
          ...ROADMAP.done.map(q =>
            el("li", "", el("b", "", q.name), el("small", "", " " + day(q.day)), el("div", "", q.say)),
          ),
        ),
      );
    },
  };
})();
