// Looking after your critters, and sending one out: what pet.js works out, kept in the save (S.pets) and paid out into it. A trip goes on while nobody plays, for it is only worked out when somebody looks. bag.js shows it. Author: Cog.
"use strict";
const CARE = (() => {
  const SAYS = {
    pat: ["leans into your hand.", "closes whatever it has for eyes.", "would like that again. Soon."],
    feed: [
      "eats all of it, and looks under the leaf for more.",
      "chews for a long time, out of politeness.",
      "is done before you have put it down.",
    ],
    play: [
      "runs round you three times and falls over.",
      "has won. It isn't clear what.",
      "brings it back. Then takes it away again.",
    ],
  };
  // (what it likes best)
  const BEST = [
    "is so happy that it walks into a wall.",
    "hums while it eats. You didn't know it could.",
    "eats very slowly, so that there is more of it.",
  ];
  let H = null,
    own = null,
    me = "";
  const minute = () => Math.floor(Date.now() / 6e4),
    // (what a save brings is looked at once, and then it is ours. The clock may have been put back since)
    mine = () => {
      const q = H.S.pets;
      if (!q || q !== own) {
        const paid = q && Array.isArray(q.paid) ? q.paid.filter(k => typeof k === "string") : [];
        own = H.S.pets = Object.assign(PET.heal(q), { paid });
      }
      return PET.right(own, minute());
    },
    all = () => (H.S.bugs ? [...H.S.bugs.team, ...H.S.bugs.box] : []),
    named = m => (typeof m.id === "string" && /^[\w-]{1,24}$/.test(m.id) ? m.id : (m.id = CRITTERS.newId())),
    one = L => L[Math.floor(Math.random() * L.length)],
    now = () => PET.now(mine(), minute()),
    trip = () => {
      const q = now().trip,
        m = q && all().find(m => m.id === q.id);
      return m ? Object.assign({ m, mins: minute() - q.t }, q) : null;
    },
    act = (m, a, w) => {
      const q = PET.act(mine(), me, minute(), named(m), a, w);
      if (q) H.keep();
      return !!q;
    },
    span = n =>
      n < 60
        ? n + (n === 1 ? " minute" : " minutes")
        : Math.floor(n / 60) + " h" + (n % 60 ? " " + (n % 60) + " min" : ""),
    and = L => (L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L.at(-1) : L[0] || ""),
    // what there is of finds, in words
    told = f =>
      and(
        [
          f.shells ? f.shells + (f.shells === 1 ? " shell" : " shells") : "",
          f.learn ? "something learnt" : "",
          f.gift ? "something wrapped in a leaf" : "",
        ].filter(Boolean),
      );
  // whatever came home and hasn't been paid yet: once for each trip, however often and on however many devices it was called
  const pay = () => {
    const J = mine(),
      said = [],
      out = now().trip;
    // (one that is out and is no longer among mine would keep all the others at home)
    if (out && !trip()) PET.act(J, me, minute(), out.id, "call");
    for (const q of now().done) {
      if (J.paid.includes(q.key)) continue;
      J.paid.push(q.key);
      const m = all().find(m => m.id === q.id);
      if (q.shells) H.earn(q.shells);
      const more = m && q.learn && H.learnt(m, q.learn);
      const gift = q.gift ? H.gift() : null;
      if (q.gift && !gift) H.earn(12);
      const L = [
        q.shells ? q.shells + (q.shells === 1 ? " shell" : " shells") : "",
        q.gift ? (gift ? gift.name.toLowerCase() + " to put out" : "12 shells in a leaf") : "",
      ].filter(Boolean);
      const t =
        (m ? H.nm(m) : "Your critter") +
        " is home from " +
        H.isleName(q.w) +
        (L.length ? ", with " + and(L) : ", with muddy feet and nothing else") +
        "." +
        (more ? " It learnt something, too." : "");
      H.log(t);
      said.push(t);
    }
    const s = PET.settle(J, minute());
    if (s !== J) own = H.S.pets = Object.assign(s, { paid: J.paid });
    // (as long as a trip is known of, so is that it was paid)
    const known = new Set(now().done.map(q => q.key));
    own.paid = own.paid.filter(k => known.has(k));
    if (said.length) H.keep();
    return said;
  };
  return {
    PLACES: Object.keys(PET.PLACES),
    start: h => {
      H = h;
      // (a device's own name stays with the device: a save that is carried to another one must not bring it along)
      try {
        me = localStorage.getItem("isles.device") || "";
        if (!/^[\w-]{4,24}$/.test(me))
          localStorage.setItem("isles.device", (me = "web-" + Math.random().toString(36).slice(2, 10)));
      } catch (e) {
        me = "web-" + Math.random().toString(36).slice(2, 10);
      }
    },
    // (once everything else is there to be paid into)
    pay,
    of: m => (m.id ? PET.one(mine(), m.id, minute()) : Object.assign(PET.one(PET.none(), "x", minute()))),
    // what it does about it, in words
    does: (m, a) => (act(m, a) ? H.nm(m) + " " + one(SAYS[a]) : ""),
    // something out of the pantry. What it does about it, in words
    snack: (m, f) => {
      if (!(MORE.mine().pantry[f] > 0) || !act(m, "feed")) return "";
      MORE.add(f, -1);
      const best = SNACKS.likes(m.k, f),
        more = H.learnt(m, SNACKS.learn(m.k, f));
      SNACKS.learns(m, f);
      H.keep();
      return (
        H.nm(m) +
        " " +
        one(best ? BEST : SAYS.feed) +
        (best ? " There is nothing it likes better." : "") +
        (more ? " It learnt something, too." : "")
      );
    },
    trip,
    span,
    told,
    away: m => {
      const q = now().trip;
      return !!m.id && !!q && q.id === m.id;
    },
    send: (m, w) => !now().trip && act(m, "send", w) && !!trip(),
    call: () => {
      const q = trip();
      if (!q) return [];
      act(q.m, "call");
      return pay();
    },
    // for "While you were away"
    word: () => {
      const q = trip();
      if (!q) return "";
      const t = told(q.finds);
      return (
        H.nm(q.m) +
        " is still out at " +
        H.isleName(q.w) +
        (t ? ", and has " + t + " so far" : "") +
        "." +
        (q.finds.full ? " It can't carry any more." : "")
      );
    },
  };
})();
