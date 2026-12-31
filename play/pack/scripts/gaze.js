// What somebody an agent thinks for sees with their own eyes: a small picture from where their head is, whichever way it is turned. It is the first person of view.js for a body that isn't the player's, and the head is apart from the body here as well: it turns by itself, the body comes round only when it has to, and everybody can see where somebody is looking.
// The picture is made between two of the player's own, as large as those are and in the same colours, and theirs is put back before the browser shows anything. So it costs them two pictures, and the shadows laid anew if whoever looks is far off; three times that when somebody in it is met for the first time. No more often than PAUSE. Nothing of the page is in it, only the isles: no names, no menus, nothing anybody has written.
// From where, which way and how wide: the eye of the body, eye.js, as for the words (sight.js).
// Not while the player wears a headset (it would stutter), is away from the isles, or has the whole picture for something else.
// seat.js calls look (for the tool `see`) and turn; isles.js start and scene, and asks `on`; area/area.js draws it (glance). Author: Cog.
"use strict";
const GAZE = (() => {
  const { WIDE, SHAPE, way, joint } = EYE,
    LARGEST = 640,
    MOST = 60000, // letters of base64: what goes through the relay with room to spare (MOST.picture in agent.js)
    PAUSE = 2500,
    FAR = 120, // further off than this from the player, the isles are set out about whoever looks
    NONE = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let A = null,
    who = null, // whose eyes, while their picture is made
    stand = null, // who stands in for the player over there
    last = -1e9;
  // one picture into a canvas of its own; true if somebody in it wasn't made yet
  const paint = (b, yaw, tilt, c) => {
    const st = A.st,
      { cv, b3 } = A,
      me = st.me,
      herd = st.herd,
      eye = EYE.of(b, yaw),
      to = b3.add(eye, b3.mul(way(yaw, tilt), 40)),
      far = Math.hypot(me.x - b.x, me.z - b.z) > FAR;
    let s;
    who = b;
    try {
      // (nearly all there is, is set out by how far it is from the player. So somebody in their place stands high over whoever looks, and the player is one of the others)
      if (far) {
        stand = Object.assign({}, me, { x: b.x, y: b.y + 400, z: b.z, id: "eyes", deck: null, rider: null, act: "", touch: null, live: {}, body: {}, head: null, seen: null }); // prettier-ignore
        st.me = stand;
        st.herd = [...herd, me];
      }
      const [w, h] = A.size(),
        // (out of the middle of a picture as large as the player's: a card keeps what it draws into, and would have to make all of it anew for another size)
        cut = Math.min(h, w / SHAPE),
        wide = cut * SHAPE;
      s = A.glance({ eye, to, fov: 2 * Math.atan((Math.tan(WIDE / 2) * h) / cut), focus: 200, at: [b.x, 0, b.z] });
      c.width = Math.round(Math.min(LARGEST, wide));
      c.height = Math.round(c.width / SHAPE);
      c.getContext("2d").drawImage(cv, (w - wide) / 2, (h - cut) / 2, wide, cut, 0, 0, c.width, c.height);
    } finally {
      who = stand = null;
      st.me = me;
      st.herd = herd;
      // (whatever else has the clock stopped, as while few pictures are made: bot.js)
      A.mine();
    }
    return s.mons.some(m => m.pose && !m.mesh && !m.g && Math.hypot(m.M[12] - eye[0], m.M[14] - eye[2]) < 220);
  };
  // (what it costs the player, where somebody looks for that: area/runtime-trace.js)
  const trace = globalThis.__ISLES_RUNTIME_TRACE__,
    timed = trace ? f => trace.apart("agentPicture", f) : f => f();
  // why there is nothing to be seen just now, or ""
  const trouble = b =>
    globalThis.ISLES_UNSEEN === true
      ? "These isles are kept open by a computer that draws nothing, so there is no picture. look tells you what is about."
      : A.st.eyes3
        ? "Whoever plays wears a headset just now, and it would stutter for a picture. look tells you what is about."
        : STUDIO.on || SWIM.under || A.R.gl.isContextLost()
          ? "There is no picture to be had just now. look tells you what is about."
          : b.act === "sleep" && !b.stop
            ? "Your eyes are shut: you are asleep. Do something else first."
            : "";
  // -> {image} (JPEG, base64) or {no: why not}
  const look = async (b, yaw, tilt, still) => {
    const rest = last + PAUSE - performance.now();
    if (rest > 0) {
      last += PAUSE;
      await new Promise(ok => setTimeout(ok, rest));
    } else last = performance.now();
    const c = document.createElement("canvas");
    for (let n = 0; ; n++) {
      const no = still() ? trouble(b) : "gone";
      if (no) return { no };
      if (!timed(() => paint(b, yaw, tilt, c)) || n > 1) break;
      // (a model that is met for the first time is made beside the page)
      await new Promise(ok => setTimeout(ok, 250));
    }
    for (const q of [0.8, 0.65, 0.5, 0.35, 0.2]) {
      const t = timed(() => c.toDataURL("image/jpeg", q)).split(",")[1] || "";
      if (t && t.length <= MOST) return { image: { data: t, mimeType: "image/jpeg" } };
    }
    return { no: "The picture came out too large." };
  };
  return {
    start: h => {
      A = h.api;
    },
    get on() {
      return !!who;
    },
    way,
    head: EYE.of,
    look,
    // the last word on the scene while it is somebody's own eyes that see it: they have no head for themselves, but a shadow and an image in the water with one
    scene: s => {
      s.cut = s.lens = s.hole = null;
      if (stand) {
        const { x, y, z } = stand;
        s.lawn = null;
        s.mons = s.mons.filter(q => !(q.M[13] > y - 200 && Math.hypot(q.M[12] - x, q.M[14] - z) < 60));
      }
      s.mons = s.mons.filter(q => q.who !== "hat" + who.id);
      const m = s.mons.find(q => q.who === who.id && q.name === who.name),
        j = m && joint(who, m);
      if (!j) return;
      const on = n => {
        for (let q = n, k = 0; q >= 0 && k < 12; q = j.rig[q][1], k++) if (q === j.i) return true;
        return false;
      };
      m.bare = Object.assign({}, m.pose, {
        L: m.pose.L.map((q, n) => (on(n) ? Object.assign({}, q, { m: NONE, o: j.c }) : q)),
      });
    },
  };
})();
