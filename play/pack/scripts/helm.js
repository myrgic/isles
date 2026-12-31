// The helm of the boat somebody sails belongs to a body, not to whoever plays. As a rule that is the player's own; but somebody aboard with them, for whom an agent thinks, may have it too once their owner has ticked it (Connect, Agents, More: "Steer your boat"), and finds the way as an agent does who plays (feet.js).
//   HELM.take(b, {to, run, may, end})   b takes the helm and sails there, for as long as may() says so; end({ok, text}) is called once, when that is over. -> {ok, text}
//   HELM.leave(b, why)             b lets go of it, if they have it
//   HELM.steer(hands)              [dx, dz, fast] for this moment, or null: then the player steers. hands: the player steers with their own. Theirs always come first
//   HELM.mine()                    the player takes the wheel themselves
//   HELM.b                         who has it, or null for the player
// And whoever may steer may take the player's own boat out alone while it lies there empty. It is only lent: it is back at its mooring, and they are home, once the player calls it back, takes the tick away, goes to see somebody or through a portal, or has a friend come over; and a save never knows it anywhere else
//   HELM.borrow(b, {may, tell})    b gets into the empty boat, for as long as may() says so. tell(text): it was called back. -> {ok, text}
//   HELM.home(why)                 the boat is back where it was taken, and whoever took it too
//   HELM.out                       who is out in it alone, or null
//   HELM.lent                      {x, z, yaw}: where it was taken from, as long as it isn't back, or null
// isles.js calls start, tick and steer. Author: Chaz's side.
"use strict";
const HELM = (() => {
  const TAKEN = "Whoever plays here has taken the helm.",
    CALLED = "Whoever plays here has called the boat back.";
  let H = null,
    b = null,
    way = null,
    may = null,
    end = null,
    lone = null; // {b: who has it now, x, z, yaw, isle: the id of where that is, may, who: everybody who took it since, and how each is told}
  const outside = () => !!lone && !H.g.aboard && H.g.crew.includes(lone.b);
  const over = r => {
      const f = end;
      end = way = null;
      if (f) f(r);
    },
    drop = why => {
      b = may = null;
      over({ ok: false, text: why });
    },
    // why nobody but the player can have it now
    shut = o =>
      !(H.captain() || (outside() && lone.b === o)) || !H.g.crew.includes(o)
        ? "You are not aboard a boat that whoever plays here sails."
        : H.busy()
          ? "Not just now: " + H.busy() + "."
          : H.up(o)
            ? "You are up in the crow's nest, and the wheel is down on deck."
            : "";
  return {
    start: h => (H = h),
    get b() {
      return b;
    },
    get out() {
      return outside() ? lone.b : null;
    },
    get lent() {
      return lone;
    },
    // why it can't be taken out alone, or ""
    shut: o => H.lend(o),
    borrow: (o, { may: ok, tell }) => {
      const why = H.lend(o);
      if (why) return { ok: false, text: why };
      const { x, z, yaw } = lone || H.boat;
      lone = { b: o, x, z, yaw, isle: (lone || { isle: o.isle.id }).isle, may: ok, who: new Map(lone ? lone.who : []) };
      lone.who.set(o, tell);
      H.embark(o);
      return { ok: true, text: "You are in the boat, alone. Go to an island, and leave boat at a shore." };
    },
    home: why => {
      if (!lone) return;
      const l = lone,
        on = outside();
      if (b === l.b) drop(why || CALLED);
      lone = null;
      for (const o of H.bring(l, on)) l.who.get(o)(why || CALLED);
    },
    take: (o, { to, run, may: ok = () => true, end: f }) => {
      const no = text => ({ ok: false, text }),
        why = shut(o);
      if (why) return no(why);
      if (b && b !== o) return no("Somebody else has the helm.");
      if (H.hands()) return no("Whoever plays here is steering just now. Ask, or wait until they let go.");
      over({ ok: false, text: "You went somewhere else instead." });
      const w = FEET.get().pilot(
        to,
        !!run,
        r => {
          // (once there she lies still, and who brought her there still has the helm)
          if (way === w) over(r);
        },
        // (alone in it: whether there is a shore to step onto, for no button of the player's says so)
        () => (outside() && lone.b === o ? { shore: H.shore(o) } : null),
      );
      if (w.no) return no(w.no);
      const first = b !== o;
      b = o;
      way = w;
      end = f;
      may = ok;
      if (first && !outside()) H.taken(o);
      return { ok: true, text: "You have the helm." };
    },
    leave: (o, why) => {
      if (b === o && b) drop(why);
    },
    // every moment, wherever one is: whoever is no longer aboard has let go of it
    tick: () => {
      // (whoever thought for them may have been sent away, or lost the permission: she stops with that)
      const why = b && (may() ? shut(b) : "You are not allowed to steer any more.");
      if (why) drop(why);
      if (!lone) return;
      // (the player got in as well: then they are aboard together, as ever)
      if (H.g.aboard) return void (lone = null);
      const no = H.stays() || (lone.may() ? "" : "You are not allowed to steer any more.");
      if (no) HELM.home(no);
    },
    mine: () => {
      if (b) drop(TAKEN);
      H.took();
    },
    steer: hands => {
      if (!b) return null;
      const why = shut(b);
      if (why || hands) {
        drop(why || TAKEN);
        return null;
      }
      return way ? way.steer() : [0, 0, false];
    },
  };
})();
