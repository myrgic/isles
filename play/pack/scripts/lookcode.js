// Somebody out of the studio's parts (forms.js) in a few letters: short enough for a link, and for the QR code of it (share.js). Node can run it too.
//   LOOKCODE.write({name, tall, quirk, look})   about 150 letters: A to Z, a to z, 0 to 9, - and _
//   LOOKCODE.read(text)                         the same again, or {problem: in words}. Whoever reads it still puts it through the game's own check: anybody can write a code
//   LOOKCODE.find(text)                         the code in a link, or in a message with a link in it, or null
// A part is a number: its place in the lists here. So ADD ONLY AT THE END, and take nothing out: a code that somebody printed has to mean the same next year (tests/isles-share.js holds that). A part that isn't in the lists, one out of a pack or a new one of ours, goes by its name, which only makes the code longer. A size is how far it is from the number here, whatever is usual in the game by then.
"use strict";
const LOOKCODE = (() => {
  const VERSION = 1,
    HEAD = "look=",
    ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
    END = "z",
    BY_NAME = 255,
    SIZES = [
      ["heads", 3.5],
      ["legs", 1],
      ["arms", 1],
      ["shoulders", 1],
      ["chest", 1],
      ["waist", 1],
      ["belly", 0],
      ["hips", 1],
      ["limbs", 1],
      ["neck", 1],
      ["hands", 1],
      ["feet", 1],
      ["wide", 1],
      ["muzzle", 1],
      ["eyes", 1],
      ["apart", 1],
      ["low", 0],
      ["hair", 1],
      ["ears", 1],
      ["tail", 1],
    ],
    PARTS = {
      face: "soft round sharp square long",
      muzzle:
        "none cat dog fox bear bunny beak raven hook dagger toucan pelican pig dragon mouse cow deer koala monkey otter frog duck owl shark trunk",
      coat: "plain pale mask socks stripes patches bandit spots",
      eyes: "bright anime cool narrow sleepy saucer dot cat star heart swirl robot happy",
      pair: "same odd wink",
      brows: "none soft thick angry worried raised",
      mouth: "smile smirk flat cat frown grin open fang fangs tongue oh none",
      beard: "none moustache goatee full long tufts ruff",
      marks: "none tears blush freckles whiskers scar stripes star heart bolt plaster",
      fringe: "swept parted shaggy straight curtain side spiky wisps none",
      back: "short shaggy layered bob long wavy tail bunches buns bun spiky curls mohawk mane crest comb nape none",
      braid: "none left right both",
      ears: "plain elf cat fox bunny bear mouse dog fin leaf fluff flap pony none",
      horns: "none tall small curled antlers unicorn feelers",
      top: "tee tank high long hoodie shirt sweater sailor wrap armour none",
      print: "none star heart bolt skull paw moon leaf smile tri",
      pattern: "plain stripes half hem dip",
      jacket: "none open slid coat vest puffer cape",
      legs: "trousers shorts wide baggy skirt gown leggings overalls none",
      shoes: "trainers chunky boots tall sandals bare paws hooves webbed",
      gloves: "none gloves mitts half paws claws hooves wings flippers",
      hat: "none cap beanie witch straw topper beret crown halo bow flowers phones goggles hood",
      glasses: "none square round shades patch visor",
      neck: "none scarf choker tie bow bell chain bandana",
      tail: "none cat devil fox wolf bunny lizard dragon squirrel ringed lion horse curl deer bird beaver shark",
      wings: "none bat bird fairy",
      back2: "none pack sword guitar shell",
      glow: "none trim eyes hair all",
    },
    COLOURS = "skin fur hair tips eye eye2 horn top trim jacket legs shoes soles hat metal".split(" "),
    WALKS = "stroll bounce slouch strut stomp".split(" "),
    LISTS = Object.entries(PARTS).map(([k, t]) => [k, t.split(" ")]);

  // two bytes that say whether the rest came whole (CRC-16)
  const sum = b => {
    let c = 0xffff;
    for (const x of b) {
      c ^= x << 8;
      for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff;
    }
    return c;
  };
  const letters = b => {
    let t = "";
    for (let i = 0; i < b.length; i += 3) {
      const v = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
      for (let k = 0; k < Math.min(4, b.length - i + 1); k++) t += ABC[(v >> (18 - 6 * k)) & 63];
    }
    return t;
  };
  const bytes = t => {
    const b = [];
    let v = 0,
      n = 0;
    for (const c of t) {
      v = ((v << 6) | ABC.indexOf(c)) & 0xffff;
      n += 6;
      if (n >= 8) b.push((v >> (n -= 8)) & 255);
    }
    return b;
  };

  const write = ({ name = "", tall = 15, quirk = "", look }) => {
    const b = [VERSION],
      // (a small number either way is one byte, and any other two)
      step = n => (n > -64 && n < 64 ? b.push(n + 64) : b.push(128 | ((n + 16384) >> 8), (n + 16384) & 255)),
      text = t => {
        const e = new TextEncoder().encode(t);
        b.push(e.length, ...e);
      };
    text([...name].slice(0, 24).join(""));
    text(quirk);
    b.push(tall);
    // (how long the lists are, so that a later version of the game with longer ones still reads this)
    b.push(SIZES.length, LISTS.length, COLOURS.length);
    for (const [k, usual] of SIZES) step(Math.round((look.size[k] - usual) * 100));
    for (const [k, L] of LISTS) {
      const i = L.indexOf(look.part[k]);
      if (i >= 0) b.push(i);
      else {
        b.push(BY_NAME);
        text(look.part[k]);
      }
    }
    for (const k of COLOURS) for (const i of [1, 3, 5]) b.push(parseInt(look.colour[k].slice(i, i + 2), 16));
    const w = WALKS.indexOf(look.walk);
    b.push(w < 0 ? 0 : w);
    const c = sum(b);
    // (a letter last: a message that makes a link of it may leave out a - or _ at the end)
    return letters([...b, c >> 8, c & 255]) + END;
  };

  const read = t => {
    const b = /^[\w-]{40,2000}$/.test(t) ? bytes(t.slice(0, -1)) : [],
      whole = letters(b) + END === t,
      c = b.splice(-2);
    if (!whole || b.length < 20 || sum(b) !== c[0] * 256 + c[1]) return { problem: "Part of that character's code is missing or changed." }; // prettier-ignore
    if (b[0] !== VERSION) return { problem: "That character comes from a newer version of the game." };
    let i = 1;
    const next = () => (i < b.length ? b[i++] : 0),
      text = () => {
        const n = next(),
          s = new TextDecoder().decode(Uint8Array.from(b.slice(i, i + n)));
        i += n;
        return s;
      },
      step = () => {
        const v = next();
        return v < 128 ? v - 64 : ((v & 127) << 8) + next() - 16384;
      },
      name = text(),
      quirk = text(),
      tall = next(),
      [s, p, h] = [next(), next(), next()],
      look = { size: {}, part: {}, colour: {} };
    if (s > SIZES.length || p > LISTS.length || h > COLOURS.length)
      return { problem: "That character comes from a newer version of the game." };
    for (const [k, usual] of SIZES.slice(0, s)) look.size[k] = Math.round(usual * 100 + step()) / 100;
    for (const [k, L] of LISTS.slice(0, p)) {
      const n = next();
      if (n !== BY_NAME && n >= L.length) return { problem: "That character comes from a newer version of the game." };
      look.part[k] = n === BY_NAME ? text() : L[n];
    }
    for (const k of COLOURS.slice(0, h)) look.colour[k] = "#" + [next(), next(), next()].map(v => v.toString(16).padStart(2, "0")).join(""); // prettier-ignore
    const w = next();
    if (w >= WALKS.length) return { problem: "That character comes from a newer version of the game." };
    look.walk = WALKS[w];
    return { name, tall, quirk, look };
  };
  const find = t => {
    const m = /#look=([\w-]+)/.exec(String(t).slice(0, 2e4));
    return m && m[1];
  };
  return { HEAD, write, read, find, lists: { SIZES, PARTS: Object.fromEntries(LISTS), COLOURS, WALKS } };
})();
