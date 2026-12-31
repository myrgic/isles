// The eye of a body: where it is, which way it looks and how much it sees. There is one, and both ways to show a view go by it: the picture (gaze.js) and the words (sight.js). So whoever sits sees from lower down in both, and whoever leans to the side sees past what they lean round.
//   EYE.of(b, yaw)      where the eye of a body is, [x, y, z], if it looks that way (its own way, if none is said)
//   EYE.from(b)         the same for several ways at once: a function of yaw, for a body that doesn't move meanwhile
//   EYE.feet(b)         where it stands, on foot, in the air or on a deck. From there it is told how far off something is
//   EYE.way(yaw, tilt)  a way as a direction: yaw 0 is south and grows towards the east, tilt grows upwards
//   EYE.joint(b, m)     the joint of the head as the body is posed: {rig, i: which part, at: where on the isles, k: how large it is drawn, c, high}, or null
//   EYE.WIDE, SHAPE     how much is seen from top to bottom (a full angle), and how many times that a picture is wide
//   EYE.SIDE, HIGH      the same as angles from the middle to the edge
// It is asked and keeps nothing. The player's own first person (view.js) has an eye of its own still. Test: tests/isles-eye.js. Author: Chaz's side.
"use strict";
const EYE = (() => {
  const WIDE = 1.12,
    SHAPE = 4 / 3;
  const way = (yaw, tilt) => [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)];
  const feet = b => (b.deck ? [b.deck[12], b.deck[13], b.deck[14]] : [b.x, b.y + (b.up || 0), b.z]);
  const joint = (b, m) => {
    const rig = HD_MONS[b.name] && HD_MONS[b.name].rig,
      i = rig ? rig.findIndex(r => /^(p\d+)?head$/.test(r[0])) : -1;
    if (i < 0) return null;
    m = m || ISLES.api.bodyOf(b);
    if (!m.pose || !m.pose.L[i]) return null;
    const r = rig[i],
      { m: p, o } = m.pose.L[i],
      c = [0, 1, 2].map(j => p[j * 3] * r[2] + p[j * 3 + 1] * r[3] + p[j * 3 + 2] * r[4] + o[j]);
    return { rig, i, c, at: b3.at(m.M, c), k: Math.hypot(m.M[4], m.M[5], m.M[6]), high: r[3] };
  };
  const from = b => {
    const f = feet(b),
      s = b.size || 16,
      j = joint(b),
      // (the eyes are higher than the joint, as in view.js, and a little before the neck)
      at = j
        ? [j.at[0], j.at[1] + Math.max(s * 0.12, s * 0.84 - j.high * j.k), j.at[2]]
        : [f[0], f[1] + s * 0.84, f[2]];
    return yaw => [at[0] + Math.sin(yaw) * s * 0.13, at[1], at[2] + Math.cos(yaw) * s * 0.13];
  };
  return {
    WIDE,
    SHAPE,
    HIGH: WIDE / 2,
    SIDE: Math.atan(Math.tan(WIDE / 2) * SHAPE),
    way,
    feet,
    joint,
    from,
    of: (b, yaw = b.yaw) => from(b)(yaw),
  };
})();
