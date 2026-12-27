// Who really sails with a fleet (fleet.js has its islands, courier.js its packs). A fleet's id is told to every friend who comes over, so knowing it proves nothing. A fleet has a leader, whoever started it, and the leader says yes to each of the others once, while the two play together. Only then do packs pass by the fleet. Its islands and numbers go by the id alone, as they always did.
// Each player has a key of their own (P-256): S.chart.me = {k: the open half, d: the secret half}. d goes nowhere but where the whole save goes. S.chart.fleet has, beside id and name: own, the open key of its leader as I know it; roll, {n, L: [open keys], sig}, those the leader said yes to, sealed by the leader, the highest n holds; and for the leader names, {open key: who that was}.
// Between two who play together: {t: "fleet", id, name, own, q}, q a number made by chance for this one connection. Whoever sails with the same fleet answers {t: "proof", f, k, sig, roll}: sig is over that number and the certificates at both ends of the connection, so it can't be kept or passed on by somebody in between. {t: "roll", f, roll} is a new roll. So a yes gets round by itself, and so does a no.
// A fleet from before there were leaders has no own: whoever started it says so, and the others are asked once whether that is so. A constellation's has none either (sky: 1, for somebody who sails with it and isn't in it): whoever has its link gets its packs from there.
// fleet.js calls load, header, met, heard, joined and the pages, courier.js trusts by way of FLEET.with. Author: Cog.
"use strict";
const CREW = (() => {
  const EC = { name: "ECDSA", namedCurve: "P-256" },
    SIGN = { name: "ECDSA", hash: "SHA-256" },
    MOST = 48, // (on a roll)
    ASKS = 60, // (proofs and rolls looked at from one friend in one visit)
    isKey = k => typeof k === "string" && /^B[A-Za-z0-9_-]{86}$/.test(k),
    isSig = t => typeof t === "string" && /^[A-Za-z0-9_-]{86}$/.test(t),
    to64 = b =>
      btoa(String.fromCharCode(...new Uint8Array(b)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, ""),
    from64 = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)),
    words = L => new TextEncoder().encode("isles crew/1\n" + JSON.stringify(L));
  let H = null;
  const chart = () => H.S.chart,
    fleet = () => chart().fleet,
    me = () => (chart().me ? chart().me.k : ""),
    leads = () => !!fleet() && !!me() && fleet().own === me(),
    // (one of a constellation is nobody's to lead)
    sky = () => !!fleet() && (!!fleet().sky || fleet().id === CONSTELLATION.id),
    free = () => !!fleet() && !sky();

  // ---- what is kept
  const cleanRoll = r =>
    r &&
    typeof r === "object" &&
    Number.isInteger(r.n) &&
    r.n > 0 &&
    r.n < 1e11 &&
    isSig(r.sig) &&
    Array.isArray(r.L) &&
    r.L.length <= MOST &&
    r.L.every(isKey)
      ? { n: r.n, L: r.L.slice(), sig: r.sig }
      : null;
  // what a fleet has beside its id and its name
  const clean = q => {
    if (q.sky) return { sky: 1 };
    if (!isKey(q.own)) return {};
    const roll = cleanRoll(q.roll),
      names = q.names && typeof q.names === "object" ? Object.entries(q.names) : [];
    return {
      own: q.own,
      ...(roll && { roll }),
      names: Object.fromEntries(
        names
          .filter(([k]) => isKey(k))
          .slice(0, MOST)
          .map(([k, w]) => [k, TOGETHER.clean(w, 16) || "A friend"]),
      ),
    };
  };
  const cleanMe = q => (q && isKey(q.k) && /^[A-Za-z0-9_-]{43}$/.test(q.d) ? { k: q.k, d: q.d } : null);
  let ready = Promise.resolve();
  const load = h => {
    H = h;
    const c = chart();
    if (c.me) return;
    ready = (async () => {
      const two = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]),
        k = to64(await crypto.subtle.exportKey("raw", two.publicKey)),
        { d } = await crypto.subtle.exportKey("jwk", two.privateKey);
      c.me = { k, d };
      H.later();
    })().catch(() => {}); // (a page that isn't on https has no keys to give: no packs by the fleet there)
  };

  // ---- signing, and looking at what others signed
  const sign = async L => {
    await ready;
    const { k, d } = chart().me,
      b = from64(k),
      jwk = { kty: "EC", crv: "P-256", x: to64(b.slice(1, 33)), y: to64(b.slice(33)), d };
    return to64(
      await crypto.subtle.sign(SIGN, await crypto.subtle.importKey("jwk", jwk, EC, false, ["sign"]), words(L)),
    );
  };
  const good = async (k, sig, L) => {
    try {
      return await crypto.subtle.verify(
        SIGN,
        await crypto.subtle.importKey("raw", from64(k), EC, false, ["verify"]),
        from64(sig),
        words(L),
      );
    } catch (e) {
      return false;
    }
  };

  // ---- the others who are here. {q: the number I gave them, f, k: what they have proved: that they hold the key k, in the fleet f; own: whom they say leads; asked, no: I was told that they ask, and said not now}
  const lines = new Map(),
    line = l => lines.get(l) || lines.set(l, { q: H.fresh(), left: ASKS, f: "", k: "", own: "", theirs: "" }).get(l),
    known = l => {
      const s = lines.get(l);
      return !!s && !!fleet() && s.f === fleet().id && FLEET.says(l) === s.f;
    },
    listed = k => !!fleet() && !!fleet().own && (k === fleet().own || !!(fleet().roll && fleet().roll.L.includes(k))),
    // may packs pass between them and me by the fleet? Only with the leader's yes to both
    trusts = l => free() && known(l) && listed(lines.get(l).k) && listed(me());
  const header = l => ({ ...(sky() ? { sky: 1 } : fleet() && fleet().own && { own: fleet().own }), q: line(l).q });
  const prove = async l => {
    const s = line(l),
      ends = l.ends;
    if (!free() || !s.theirs || !ends || FLEET.says(l) !== fleet().id) return;
    const f = fleet().id;
    await ready;
    if (!me()) return;
    const k = me(),
      sig = await sign(["proof", f, s.theirs, ends, k]);
    if (fleet() && fleet().id === f) l.send({ t: "proof", f, k, sig, roll: fleet().roll });
  };
  // something about who is of the fleet has changed: what is offered changes with it, and the page
  const changed = () => {
    for (const l of lines.keys()) COURIER.again(l);
    H.news();
  };
  const spread = () => {
    if (free() && fleet().roll)
      for (const l of lines.keys())
        if (FLEET.says(l) === fleet().id) l.send({ t: "roll", f: fleet().id, roll: fleet().roll });
  };
  // a roll that somebody has: mine from now on, if my leader made it and it is newer
  const take = async r => {
    r = cleanRoll(r);
    const f = fleet(),
      older = () => fleet() !== f || (f.roll && f.roll.n >= r.n);
    if (!r || !f || !f.own || older()) return;
    const { own } = f;
    if (!(await good(own, r.sig, ["roll", f.id, own, r.n, r.L])) || older() || f.own !== own) return;
    const was = listed(me());
    f.roll = r;
    H.later();
    if (!was && listed(me())) H.toast("The leader has said yes. New packs of the fleet come to you now.", f.name);
    spread();
    changed();
  };
  // the leader is told that somebody asks, once
  const asks = (l, who) => {
    const s = lines.get(l);
    if (!leads() || !free() || !known(l) || listed(s.k) || s.asked || s.own === s.k) return;
    s.asked = true;
    H.toast(who + " asks to be of your fleet. Your answer goes under Friends.", fleet().name);
  };
  // they said what fleet they sail with. (Their proof may have come before that)
  const met = (l, m, who) => {
    if (l.keeper) {
      H.news();
      return;
    }
    const s = line(l);
    if (--s.left < 0) return;
    s.theirs = typeof m.q === "string" && /^[0-9a-z]{16}$/.test(m.q) ? m.q : "";
    s.own = isKey(m.own) ? m.own : "";
    prove(l).catch(() => {});
    asks(l, who);
    changed();
  };
  const heard = (m, who, l) => {
    if (m.t !== "proof" && m.t !== "roll") return false;
    const s = line(l);
    if (l.keeper || !free() || m.f !== fleet().id || --s.left < 0) return true;
    (async () => {
      const { ends } = l,
        f = m.f;
      // (their roll first: it may say that one of us is out. And mine come back to me proves nothing)
      await take(m.roll);
      if (
        m.t === "proof" &&
        ends &&
        isKey(m.k) &&
        isSig(m.sig) &&
        m.k !== me() &&
        (await good(m.k, m.sig, ["proof", f, s.q, ends, m.k])) &&
        lines.get(l) === s
      ) {
        s.f = f;
        s.k = m.k;
      }
      asks(l, who);
      changed();
    })().catch(() => {});
    return true;
  };

  // ---- the leader's word: a yes, or a no to somebody who had one
  const write = async (k, who) => {
    const f = fleet(),
      L = ((f.roll && f.roll.L) || []).filter(o => o !== k);
    if (who) L.push(k);
    if (L.length > MOST) {
      H.toast("A fleet has room for " + MOST + ".", f.name);
      return;
    }
    const n = Math.max(Math.floor(Date.now() / 1000), f.roll ? f.roll.n + 1 : 1),
      roll = { n, L, sig: await sign(["roll", f.id, f.own, n, L]) };
    if (fleet() !== f || !leads()) return;
    f.roll = roll;
    f.names = f.names || {};
    if (who) f.names[k] = who;
    else delete f.names[k];
    H.keep();
    spread();
    changed();
  };
  // one word after another, for each is written on top of the last
  let last = Promise.resolve();
  const say = (k, who) => (last = last.then(() => leads() && write(k, who)).catch(() => {}));
  // whom I go by from now on
  const follow = async own => {
    await ready;
    if (!free() || !isKey(own) || fleet().own === own) return;
    fleet().own = own;
    delete fleet().roll;
    fleet().names = {};
    H.keep();
    // (the others hear of it, and answer with the roll they have)
    H.header();
    for (const l of lines.keys()) prove(l).catch(() => {});
    changed();
  };
  // I have joined another fleet, or none
  const joined = () => {
    for (const l of lines.keys()) prove(l).catch(() => {});
    changed();
  };

  // ---- the pages. Under Friends: somebody of my fleet who is here
  const act = (t, f, label) => {
    const b = H.el("button", "", t);
    if (label) b.setAttribute("aria-label", label);
    b.onclick = f;
    return b;
  };
  // (the page is drawn anew after an answer, and the next one's button may lie where this one's was: a second press at once is for nobody)
  let answered = 0;
  const once = f => () => {
    if (Date.now() - answered < 800) return;
    answered = Date.now();
    f();
  };
  const friend = (l, who) => {
    const { el } = H,
      s = lines.get(l);
    if (!free() || !s || !known(l)) return [];
    const { k } = s;
    const { own } = fleet();
    if (own !== k && s.own === k) {
      // (a leader who says so gives up the lead, and with it everybody they have said yes to)
      const go = once(() => follow(k)),
        yes = act("Yes, " + who + " leads it", () => {
          if (!leads() || yes.dataset.sure) return go();
          yes.dataset.sure = 1;
          yes.textContent = "Sure? You lead it no more, and your list goes";
        });
      return [
        el(
          "p",
          "",
          who +
            " says that they lead " +
            fleet().name +
            (leads()
              ? ", and so do you. One of you has to go by the other."
              : own
                ? ", and you go by somebody else."
                : ".") +
            " The leader says who gets the packs of the fleet. Is it " +
            who +
            "?",
        ),
        el("div", "row", yes),
      ];
    }
    if (!leads()) return [];
    if (listed(k)) return [el("p", "dim", who + " has your yes, and gets the packs of the fleet.")];
    if (s.no) return [];
    return [
      el(
        "p",
        "",
        who +
          " asks to be of your fleet. With your yes they get the packs that go round in it, and the others get theirs. Say it only to somebody you know.",
      ),
      el(
        "div",
        "row",
        act(
          "Yes, let " + who + " in",
          once(() => say(k, who)),
        ),
        act(
          "Not now",
          once(() => {
            s.no = true;
            H.news();
          }),
        ),
      ),
    ];
  };
  // and in Create, Islands: who leads it, and for the leader who has a yes
  const mine = () => {
    const { el } = H,
      f = fleet();
    if (f && f.sky)
      return [
        el(
          "p",
          "dim",
          "It belongs to a constellation. Its packs come to whoever has the constellation's link: ask your friend for it.",
        ),
      ];
    if (!free()) return [];
    if (!f.own)
      return [
        el(
          "p",
          "",
          "Nobody leads it yet, and until somebody does no new packs come by the fleet. If you started it, say so. Then you say yes to each of the others once, when you next play together.",
        ),
        el(
          "div",
          "row",
          act("I lead it", async () => {
            await follow((await ready, me()));
            if (!me()) H.toast("This page can't make a key. Open the isles from an address that begins with https.");
            H.show("lands");
          }),
        ),
      ];
    if (!leads())
      return [
        el(
          "p",
          "dim",
          listed(me())
            ? "Its leader has said yes to you: new packs of the fleet come to you."
            : "Its leader hasn't said yes to you yet. They can when you next play together. Until then no new packs come by the fleet.",
        ),
      ];
    const L = (f.roll && f.roll.L) || [];
    return [
      el(
        "p",
        "dim",
        "You lead it, and say who gets its packs. " +
          (L.length ? "These have your yes:" : "Whoever joins asks you, when you next play together."),
      ),
      ...L.map(k => {
        const who = (f.names || {})[k] || "A friend",
          b = act(
            "Take out",
            () => {
              if (b.dataset.sure) say(k, "").then(() => H.show("lands"));
              else {
                b.dataset.sure = 1;
                b.textContent = "Sure? They keep the packs they have";
              }
            },
            "Take out: " + who,
          );
        return el("div", "pair", who, el("div", "row", b));
      }),
    ];
  };
  return {
    clean,
    cleanMe,
    load,
    header,
    met,
    heard,
    joined,
    trusts,
    friend,
    mine,
    // the leader of a new fleet, "" as long as I have no key
    get me() {
      return me();
    },
    alone: l => (l ? lines.delete(l) : lines.clear()),
  };
})();
