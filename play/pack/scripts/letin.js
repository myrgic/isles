// "Let an agent in", in one press: somebody of the player's is found for it (Claude moves in if there is nobody), their link is turned on, and here are the words to hand to the agent, whatever kind it is. Then the isles go on while the player is away handing them over (ajar.js). What each part does by itself is on the page Agents: eidolons.js and harness.js.
// The words hold the link, which is a key; so they go through the device's own share menu or are copied, and aren't shown until somebody asks. Author: Cog's side.
"use strict";
const LETIN = (() => {
  let H = null,
    who = "",
    shown = false,
    drawn = "";
  const $ = id => document.getElementById(id);
  // what the page says goes by this
  const how = () => [who, HARNESS.on(who), HARNESS.href(who), HARNESS.live(who), EIDOLONS.awake(who)].join();
  const title = id => H.cap(H.name(id));
  // whoever had a link already, or Claude, or whoever there is; else Claude moves in
  const pick = () => {
    const L = EIDOLONS.mine().filter(id => id !== H.S.me),
      owl = L.find(id => H.name(id) === H.words.claude.name);
    return (L.includes(who) && who) || L.find(HARNESS.href) || owl || EIDOLONS.moveIn();
  };
  const open = id => {
    who = id || pick();
    shown = false;
    if (!HARNESS.on(who)) HARNESS.link(who);
    AJAR.come();
    AJAR.ready();
    H.show("letin");
  };
  // for an agent that knows nothing: what the link is, and how it is used by each kind
  const words = at =>
    "Join me on Myrgic Isles, a small calm game that I have open. You are " +
    title(who) +
    " there, and this link is your way in:\n" +
    at +
    "\n\nIt is an MCP server (streamable HTTP, no sign-in) for that one body. " +
    "If you have the Myrgic Isles connector, call isles_join with the link as code. " +
    "If you can add an MCP server, add the link. " +
    "If you have a shell, POST JSON-RPC to it (content-type application/json): tools/list, then tools/call with isles_join, isles_look, isles_go, isles_do, isles_say and isles_wait. " +
    "The link is a key: keep it to yourself.";
  const page = p => {
    drawn = how();
    const { el } = H,
      button = (t, f, c = "") => {
        const b = el("button", c, t);
        b.type = "button";
        b.onclick = f;
        return b;
      },
      again = () => H.show("letin"),
      back = button("Back", () => H.show("agents"));
    if (H.visiting()) return p.append(el("p", "", "You are out visiting. Agents come to your own isles."), back);
    if (!who || !EIDOLONS.mine().includes(who) || who === H.S.me || !HARNESS.on(who))
      return p.append(
        el(
          "p",
          "",
          "An agent, such as Claude, can think for somebody on your isles, for as long as you have them open.",
        ),
        el(
          "div",
          "row",
          button("Let an agent in", () => tries(() => open()), "go"),
          back,
        ),
      );
    const at = HARNESS.href(who),
      awake = EIDOLONS.awake(who),
      said = el("p", "dim", ""),
      told = t => (said.textContent = t);
    said.setAttribute("role", "status");
    p.append(
      el(
        "div",
        "eidolon",
        H.face(who, 96),
        el(
          "div",
          "",
          el("h3", "", title(who)),
          el(
            "p",
            "",
            awake
              ? "Your agent is here."
              : at && HARNESS.live(who)
                ? "Ready, and waiting for your agent."
                : "One moment…",
          ),
        ),
      ),
    );
    if (at && !awake) {
      const text = words(at),
        gone = () => {
          AJAR.come();
          AJAR.ready();
        },
        c = button("Copy the words", async () => {
          gone();
          told(
            (await SHARE.copy(text, p.querySelector("#letin")))
              ? "Copied. Paste them to your agent."
              : "That didn't work. Show the words, and copy them by hand.",
          );
        });
      if (!navigator.share) c.className = "go";
      p.append(
        el("p", "", "Send your agent these words. They are for your own agent alone: the link in them is a key."),
        el(
          "div",
          "row",
          ...(navigator.share
            ? [
                button(
                  "Send them…",
                  async () => {
                    gone();
                    if (!(await SHARE.menu({ text }))) told("That didn't work. Copy the words instead.");
                  },
                  "go",
                ),
              ]
            : []),
          c,
          button(shown ? "Hide them" : "Show them", () => {
            shown = !shown;
            again();
          }),
        ),
        said,
      );
      if (shown) {
        const t = el("textarea", "");
        t.id = "letin";
        t.readOnly = true;
        t.rows = 9;
        t.value = text;
        t.setAttribute("aria-label", "The words for your agent");
        t.onfocus = () => t.select();
        p.append(t);
      }
    }
    p.append(
      ...AJAR.part(el),
      ...(at && !awake ? [HARNESS.first(who)] : []),
      el(
        "div",
        "row",
        back,
        button("What " + title(who) + " may do", () => H.show("eidolon", who)),
        button("Shut it again", () => {
          HARNESS.off(who);
          H.show("agents");
        }),
      ),
    );
  };
  const tries = f => {
    try {
      f();
    } catch (e) {
      H.toast(String(e.message || e));
    }
  };
  return {
    start: h => (H = h),
    open: id => tries(() => open(id)),
    page,
    words: () => words(HARNESS.href(who)),
    // (somebody came or went, or the link is there now. Drawn anew only then, and not under somebody's hands)
    changed: () => {
      if (!H || !$("book").open || $("page").dataset.tab !== "letin" || how() === drawn) return;
      const s = getSelection(),
        e = document.activeElement;
      if ((e && e.tagName === "TEXTAREA") || (s && !s.isCollapsed && $("page").contains(s.anchorNode))) return;
      H.show("letin");
    },
  };
})();
