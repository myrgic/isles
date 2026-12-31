// The places that aren't on the isles (below.js, above.js): one goes there and comes back, and while one is away the isles stand still. Friends who are in the same place see each other there (together.js). What they have in common is here: how the land, the herd and what was put out are laid by and brought out again, how those who live there pass the time, the films, and what isles.js asks of whichever it is. A place is {id: also its arena and its hour, NAME, FOLK, spot, face, view, wide, edge, begin, end, tick, scene, offer, eye, dry, sub, luck, showing, style: what an engram for it is made after (engram.js)}. Author: wingnut.
"use strict";
const AWAY = (() => {
  const PLACES = [],
    one = L => L[Math.floor(Math.random() * L.length)];
  let H = null,
    A = null,
    here = null,
    kept = null, // the isles as they were left: {herd, props, at, isle, yaw, ...}
    folk = [];
  const far = b => Math.hypot(b.x - A.st.me.x, b.z - A.st.me.z);
  const go = p => {
    if (here) return;
    H.behind(() => {
      if (here) return;
      // (whoever is out in the boat is home first: over there nobody can fetch them)
      HELM.home("Whoever plays here has gone somewhere far away.");
      // (from here on I am as my engram for it has me, if there is one)
      ENGRAM.into(p);
      const st = A.st,
        m = st.me,
        S = p.mine(),
        first = !S.come;
      kept = {
        herd: st.herd,
        props: st.props,
        at: [m.x, m.z],
        isle: H.g.isle,
        yaw: st.yaw,
        pitch: st.pitch,
        zoom: st.zoom,
      };
      here = p;
      S.come = (S.come || 0) + 1;
      st.herd = [];
      st.props = [];
      // (friends who come in after one another don't stand inside each other)
      [m.x, m.z] = [p.spot[0] + [0, 6, -6, 11][H.berth()], p.spot[1]];
      m.act = "";
      m.actK = 0;
      A.enter(p.id, p.id, true); // (the isles stay as they are till one is back)
      A.replant();
      m.y = A.high(m.x, m.z, 6);
      m.yaw = m.want = p.face;
      m.look = undefined;
      m.live = {};
      [st.yaw, st.pitch, st.zoom] = p.view;
      H.g.isle = { id: p.id, name: p.NAME, x: 0, z: 0, r: 160, dock: 0, dx: 0, dz: 1, end: 1e4, spots: [] };
      folk = [];
      for (const n in p.FOLK) {
        const f = p.FOLK[n],
          b = A.being(n, f.at[0], f.at[1], f.tall);
        if (!b) continue;
        b.y = A.high(b.x, b.z, 8);
        b.home = f.at.slice();
        b.yaw = b.want = Math.atan2(f.to[0] - b.x, f.to[1] - b.z);
        b.rest = 2 + Math.random() * 5;
        b.r = Math.min(b.r, 3.4);
        folk.push(b);
      }
      st.herd = folk;
      p.begin(first);
      H.moved();
      SOUND.chime();
    });
  };
  // back again, at once. why: what is said about it
  const out = why => {
    if (!here) return;
    ENGRAM.out();
    const st = A.st,
      m = st.me,
      p = here;
    here = null;
    if (p.end) p.end();
    film(false);
    st.herd = kept.herd;
    st.props = kept.props;
    [m.x, m.z] = kept.at;
    m.act = "";
    m.actK = 0;
    m.look = undefined;
    m.live = {};
    H.back();
    A.replant();
    H.g.isle = kept.isle;
    m.y = A.high(m.x, m.z);
    [st.yaw, st.pitch, st.zoom] = [kept.yaw, kept.pitch, kept.zoom];
    kept = null;
    folk = [];
    if (p.home) p.home();
    H.moved();
    if (why) H.toast(why);
  };
  // (while something is shown, the buttons and the cards are out of the way)
  const film = v => document.body.classList.toggle("film", !!v && !BUGS.on);

  // ---- how they pass the time
  const live1 = (b, dt) => {
    const f = here.FOLK[b.name],
      m = A.st.me,
      d = far(b);
    if (here.own && here.own(b, dt, d)) return;
    A.settle(b, dt);
    b.rest -= dt;
    if (b.goal && d > 13) {
      const x = b.goal[0] - b.x,
        z = b.goal[1] - b.z;
      if (Math.hypot(x, z) > 1.2 && !b.stuck) return A.go(b, x, z, false, dt);
      b.goal = null;
      b.stuck = false;
      b.rest = 5 + Math.random() * 9;
      b.look = Math.atan2(f.to[0] - b.x, f.to[1] - b.z);
    }
    A.go(b, 0, 0, false, dt);
    if (d < 24) {
      b.look = Math.atan2(m.x - b.x, m.z - b.z);
      // (now and then one of them says something to nobody)
      if (!b.said && !here.showing && d > 12 && Math.random() < dt * 0.12) {
        b.said = 40;
        H.say(b, H.fresh(f.say));
      }
    }
    b.said = Math.max(0, (b.said || 0) - dt);
    if (b.look !== undefined) {
      const q = A.turn(b.look - b.yaw);
      b.yaw += q * (1 - Math.exp(-dt * 4));
      b.want = b.yaw;
    }
    if (b.act && b.rest < 6.5) b.stop = true;
    if (b.rest < 0) {
      if (Math.random() < 0.4 && b.K.acts) {
        A.strike(b, one(["think", "cheer", "wave", "think"]));
        b.rest = 9;
      } else {
        const a = Math.random() * Math.PI * 2,
          x = b.home[0] + Math.cos(a) * 5,
          z = b.home[1] + Math.sin(a) * 5;
        if (here.dry(x, z)) b.goal = [x, z];
        b.rest = 4;
      }
    }
  };
  // to one of them. False: it was the first time, and what is said then has been said
  const talk = b => {
    const f = here.FOLK[b.name],
      S = here.mine(),
      m = A.st.me,
      met = S.met || (S.met = {});
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    b.look = Math.atan2(m.x - b.x, m.z - b.z);
    b.rest = 9;
    b.goal = null;
    if (b.K.acts && b.act !== "sit") A.strike(b, "wave");
    if (met[b.name]) return true;
    met[b.name] = 1;
    H.log("Met " + f.name + ", in " + here.NAME.replace("The", "the") + ".");
    A.strike(m, "wave");
    H.waved();
    tell(b, f.meet);
    return false;
  };
  // turned to one another, and nothing said yet
  const greet = b => {
    const m = A.st.me,
      met = here.mine().met || (here.mine().met = {});
    m.look = Math.atan2(b.x - m.x, b.z - m.z);
    b.look = Math.atan2(m.x - b.x, m.z - b.z);
    b.rest = 9;
    b.goal = null;
    if (!met[b.name]) H.log("Met " + here.FOLK[b.name].name + ", in " + here.NAME.replace("The", "the") + ".");
    met[b.name] = 1;
  };
  const tell = (b, t) => {
    MOMENTS.talk(b);
    H.say(b, t);
  };
  return {
    start: h => {
      H = h;
      A = h.api;
      ENGRAM.start(h);
      for (const p of PLACES) {
        for (const n in p.FOLK) if (HD_MONS[n]) HD_MONS[n].tall = p.FOLK[n].tall;
        p.start(h);
      }
    },
    add: p => (PLACES.push(p), p),
    go,
    out,
    up: why => here && H.behind(() => out(why)),
    film,
    greet,
    talk,
    tell,
    // a team of theirs against mine. then(how it ended)
    play: (b, then) => {
      const f = here.FOLK[b.name];
      BUGS.against({ who: b.name, name: H.cap(f.name), team: f.team, say: f.play, then });
    },
    level: n => {
      const T = here.FOLK[n].team;
      return Math.min(40, Math.max(...T.map(t => t[1])) + ((H.S.bugs && H.S.bugs.won[n]) || 0) * 2);
    },
    // who is near enough to be talked to
    who: () => folk.filter(b => far(b) < 11 + b.r).sort((a, b) => far(a) - far(b))[0],
    get folk() {
      return folk;
    },
    get on() {
      return !!here;
    },
    get here() {
      return here;
    },
    get id() {
      return here ? here.id : "";
    },
    get kept() {
      return kept;
    },
    get shows() {
      return !!here && !!here.showing;
    },
    get name() {
      return here ? here.NAME : "";
    },
    sub: () => here.sub(),
    offer: () => here.offer(),
    tick: (dt, moved) => {
      if (!PHOTO.on && A.st.zoom < 0.34) A.st.zoom = 1;
      here.tick(dt, moved);
      if (here) for (const b of folk) live1(b, dt);
    },
    scene: (s, out) => {
      here.scene(s, out);
      ENGRAM.scene(s);
    },
    eye: () => (here ? here.eye() : null),
    // names and bars over people's heads, for a place that has such
    tags: () => (here && here.tags ? here.tags() : []),
    dry: (x, z) => here.dry(x, z),
    names: () => (here ? Object.keys(here.FOLK) : null),
    called: n => {
      const p = PLACES.find(p => Object.hasOwn(p.FOLK, n));
      return p && p.FOLK[n].name;
    },
    place: id => PLACES.find(p => p.id === id),
    // how much likelier the odd colours are for what has been done there
    luck: () => (H ? PLACES.reduce((k, p) => k * (p.luck ? p.luck() : 1), 1) : 1),
    // what stands on the isles because of them
    doors: (s, out, t) => {
      for (const p of PLACES) p.door(s, out, t);
    },
    // and which of those I stand at: what the button says, and does
    at: () => {
      for (const p of PLACES) {
        const q = p.at();
        if (q) return [q, p];
      }
      return null;
    },
  };
})();
