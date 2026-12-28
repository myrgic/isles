// Who lives on the islands (tools/blender/locals.py): one or two to an island, where they stand, what they say, what they like to be given, and the one thing one can do with them there. They are friends like the others: bonds are kept as for anybody (isles.js, bond), and Mossy, Nettle and Madam Tuppence are counted among them. To add one: a model, a line in L, and if it is something new to do, an entry in DO. Kept in S.locals: {who: {met, day, gave, won, h}}.
"use strict";
const LOCALS = (() => {
  Object.assign(HD_MONS, HD_LOCALS);
  for (const n in HD_LOCALS) {
    MON_FACE[n] = HD_LOCALS[n].face;
    MON_STANCE[n] = HD_LOCALS[n].stance;
  }
  const TAU = Math.PI * 2,
    // isle, at: from its middle; size; likes: what is in one's bag; do: in DO
    L = {
      chips: {
        name: "Chips",
        isle: "hearth",
        at: BOATS.WHO,
        size: 14,
        likes: ["i_apple", "w_crate", "d_pie"],
        do: "yard",
        first:
          "Mind the wet paint. Mind the dry paint, it was wet a minute ago. I'm Chips. I build them, you sink them, that's the arrangement. The rowboat's yours, no charge. The rest you'll want to save up for.",
        says: [
          "A boat's just a tree that got ideas.",
          "I don't measure twice. I measure once and I chew the rest off.",
          "People ask what's the best boat. It's the one you're in. Think about it.",
          "That one with the ribs showing? Been at it two years. She's shy.",
          "You can tell a lot about somebody by their figurehead. Mostly you can tell what they spent.",
        ],
      },
      mudge: {
        name: "Mudge",
        isle: "marsh",
        at: FOLK_AT.marsh[0],
        size: 13.5,
        likes: ["i_shroom", "i_lotus", "d_soup"],
        do: "dash",
        first:
          "Oh good, you're wet already. I'm Mudge. See the pads? Bet you can't do them all before I count to thirty.",
        says: [
          "It rained sideways yesterday. Best day of the week.",
          "This coat isn't to keep the wet out. It's to keep it in.",
          "If you stand still long enough, a frog will sit on you. That's an honour.",
          "I had legs before I had arms. Took ages to get into the boots.",
          "Puddles are just ponds that haven't decided.",
        ],
      },
      yuki: {
        name: "Yuki",
        isle: "frost",
        at: FOLK_AT.frost[0],
        size: 15.5,
        likes: ["i_berry", "d_ice", "d_tea"],
        do: "statues",
        first:
          "Welcome to the shrine. It's an igloo, but one makes do. I am Yuki. Would you like to play a very quiet game?",
        says: [
          "One bows to the snowman. The snowman remembers.",
          "I have three tails. One for each time I was right.",
          "The bell is for good luck. The other bell is for lunch.",
          "Snow is only sky that wanted to sit down.",
          "The mask? I wear it when I have to say no to somebody.",
        ],
      },
      bjorn: {
        name: "Bjorn",
        isle: "frost",
        at: FOLK_AT.frost[1],
        size: 19,
        likes: ["fish", "d_chowder", "d_grill"],
        do: "fish",
        first: "Mm? Oh. Hello. Bjorn. I came here for a week. What year is it? No, don't tell me. Do you fish?",
        says: [
          "My doctor said to take the waters. I've taken most of them.",
          "The secret is the towel. On the head. Warm outside, warm inside.",
          "I'll get out when it's summer. It won't be summer.",
          "These teeth? For opening tins.",
          "You can hear the fish from here, if you put your head under. Don't tell them.",
        ],
      },
      cinder: {
        name: "Cinder",
        isle: "ember",
        at: FOLK_AT.ember[0],
        size: 12.5,
        likes: ["i_pepper", "i_cone", "d_curry"],
        do: "forge",
        first:
          "Mind the sparks! Mind the other sparks! I'm Cinder, I make things. Want a go? You hit it when it's hot. It's always hot.",
        says: [
          "The mountain's not angry. It's just warm-hearted.",
          "I made a spoon once. It was meant to be a sword.",
          "If my tail goes blue, run. Kidding. Walk quickly.",
          "Everything's a tool if you hold it like you mean it.",
          "I don't sleep near paper.",
        ],
      },
      lumi: {
        name: "Lumi",
        isle: "lantern",
        at: FOLK_AT.lantern[0],
        size: 15,
        likes: ["i_glow", "d_jelly", "i_coconut"],
        do: "lights",
        first:
          "You came over all that dark. That was brave. I'm Lumi. I've let my lights out again. Would you help me bring them in?",
        says: [
          "Everything down here has a light. Yours is just very small. It's all right.",
          "I hum so the reef knows where it is.",
          "The moon is a jellyfish. Nobody believes me.",
          "I was in the sea for a hundred years and nobody told me about toast.",
          "When I'm happy it gets brighter. It's quite embarrassing.",
        ],
      },
      coco: {
        name: "Coco",
        isle: "palm",
        at: FOLK_AT.palm[0],
        size: 12,
        likes: ["i_coconut", "i_apple", "d_pie"],
        do: "nuts",
        first:
          "Step right up, step right up! Three nuts, one shell, no tricks! There's a trick. I'm Coco. Five shells to play!",
        says: [
          "I live in a nut. You live in a box. Who's laughing?",
          "The left claw's for business. The right claw's for business as well.",
          "I've moved house eleven times. Each one had a better view of the inside of a nut.",
          "Never play cards with a crab. That's free, that one.",
          "Palm trees: nature's lampposts.",
        ],
      },
      thistle: {
        name: "Thistle",
        isle: "pine",
        at: FOLK_AT.pine[0],
        size: 14,
        likes: ["i_berry", "i_honey", "i_shroom"],
        do: "bugs",
        first:
          "Stop. You nearly trod on a grubble. Thistle, ranger. I keep the list. Ask me what you're missing and I'll tell you where it goes at night.",
        says: [
          "I've counted every tree. There's one more than yesterday.",
          "Walk softly. Everything here heard you ten minutes ago.",
          "Whoever says bugs are small has not been small.",
          "I can turn my head all the way round. I don't, at parties.",
          "The net's for show. I only ever ask them nicely.",
        ],
      },
      basalt: {
        name: "Basalt",
        isle: "ember",
        at: FOLK_AT.ember[1],
        size: 21,
        likes: ["i_shroom", "i_cone", "i_honey"],
        do: "stones",
        first:
          "Hm. You are quick. Everybody is quick. I am Basalt. I was some of this hill. Would you care to put one stone on another stone?",
        says: [
          "The little tree on my shoulder is new. Forty years.",
          "Cinder hits things until they are other things. I wait. It is the same.",
          "I sat down once. It was a whole ice age. I was very comfortable.",
          "A pile is a promise. It is not a long promise.",
          "Birds stop on me. I keep still for them. I am good at that.",
        ],
      },
      juniper: {
        name: "Juniper",
        isle: "pine",
        at: FOLK_AT.pine[1],
        size: 17,
        likes: ["i_apple", "i_berry", "d_pie"],
        do: "arrows",
        first:
          "Oh! Didn't hear you. That's embarrassing, for a deer. Juniper. I shoot. Not at anybody. D'you want a go?",
        says: [
          "The plaster? I walked into a target. It was dark. It was a small target.",
          "Thistle counts the trees. I count the ones with arrows in.",
          "Things grow on my antlers in spring. I've stopped asking.",
          "Being good at something quiet is still being good at something.",
          "Aim where it'll be, not where it is. Works for buses as well, I've heard. What's a bus?",
        ],
      },
      // (he jokes about what people did all day in old online worlds. The words are ours: no names, places or lines out of any game. His model is in tools/blender/animals.py)
      knight: {
        name: "Sir Trimley",
        // (he goes where his raft lies: greenhorn.js.)
        get isle() {
          return GREENHORN.ports()[0].id;
        },
        get at() {
          const i = GREENHORN.ports()[0],
            [x, z] = GREENHORN.berth(i).man;
          return [x - i.x, z - i.z];
        },
        ferry: () => GREENHORN,
        size: 20,
        likes: ["fish", "d_pie", "d_cake"],
        do: "trim",
        first:
          "Halt! Free armour trimming! Black, with gold round the edges, did it myself. Just hand yours over and look the other way. …Why does everybody walk off? Fine. That's my raft, then. It goes to Greenhorn Isle, where one learns things.",
        says: [
          "The raft's mine. It goes to Greenhorn Isle and back. I've asked it to go elsewhere. It's a raft of habit.",
          "I've been chopping the same tree for nine years. I'm level 92. That's halfway to 99. I've done the sums. I cried.",
          "A stranger asked me to follow him north and bring everything I own. Lovely chap. I own a bucket now.",
          "I walk one square at a time. You just sort of… slide about, don't you? Disgusting.",
          "I've caught forty thousand lobsters. I don't like lobster. It's the cape I'm after.",
          "I hit a goblin for zero. He hit me for zero. It went on until lunch. I'm godfather to his children.",
          "I sold a paper hat for a sandwich once. Please don't tell me what it's worth now.",
          "I bury every bone I find. It makes me holier. Nobody's ever explained how, and the dog's furious.",
          "One man wanted an egg, some milk and some flour. I gave him all three. That was the greatest quest of my life.",
          "I went to fetch a drink in the middle of a dragon. There's a gravestone. It's quite tasteful.",
          "I can't come tonight. I'm watching a bar fill up.",
          "I burnt the fish. I burnt the next fish. The ninth fish was perfect, and I'd eaten nothing for a week.",
          "My bank's got four hundred things in it and I'm using a stick.",
        ],
      },
      echo: {
        name: "Echo",
        isle: "gold",
        at: FOLK_AT.gold[0],
        size: 15.5,
        likes: ["i_glow", "i_honey", "d_tea"],
        do: "listen",
        first:
          "Visitor detected. Harmless. Welcome to Thunderhead. I am Echo, Storm's sister, the younger one. I run the diagnostics. She runs everything else.",
        get says() {
          return STORM.COLD;
        },
      },
      rook: {
        name: "Rook",
        isle: "lantern",
        at: FOLK_AT.lantern[1],
        size: 17,
        likes: ["i_glow", "i_apple", "d_cake"],
        do: "chess",
        first: "Oh! Hello. I'm Rook. Yes, like the bird. Yes, like the tower. And a bit like a toaster. Do you play?",
        says: [
          "I polish the bishops on Tuesdays. They never say thank you. They just look at you diagonally.",
          "The lamp on my head? It blinks when I've had an idea. It's a very quiet lamp.",
          "Knights are easy. Two along, one across, and pretend you meant it.",
          "Everybody wants to be the queen. I'm happy in a corner.",
          "I keep whatever shines. It's not stealing if it's filed.",
        ],
      },
      wisp: {
        name: "Wisp",
        isle: "loose",
        at: FOLK_AT.loose[0],
        size: 15,
        likes: ["d_tea", "i_honey", "d_cake"],
        do: "fortune",
        first:
          "I knew you would come. I say that to everybody. I'm Wisp. One fortune a day, and I won't be asked twice.",
        says: [
          "I see water. A great deal of water. You live on an island.",
          "The stars say hello. One of them says it's a plane.",
          "I've been dead for ages. It's very relaxing.",
          "The hat came with the job.",
          "Tomorrow you will ask me what I said today.",
        ],
      },
      hern: {
        name: "Hern",
        isle: "marsh",
        at: FOLK_AT.marsh[1],
        size: 20.5,
        likes: ["fish", "i_lotus", "d_tea"],
        do: "tide",
        first:
          "Shh. …There. It turned. I'm Hern. I keep the tide tables. I've read them all, and I shan't spoil the ending.",
        says: [
          "It comes in. It goes out. People will tell you there's more to it. There isn't, and it's wonderful.",
          "I stood on one leg from Tuesday to Thursday. One does lose track of the other.",
          "The coat was my uncle's. So was the disapproval.",
          "I need the spectacles for reading. I need the bill for everything else.",
          "Low water at four. High water at ten. Tea at any time.",
        ],
      },
      tico: {
        name: "Tico",
        isle: "palm",
        at: FOLK_AT.palm[1],
        size: 14,
        likes: ["i_coconut", "i_berry", "d_ice"],
        do: "shake",
        first:
          "Heyyy, you made it! I don't know you, but you made it! I'm Tico. It's five o'clock somewhere, and I've stopped checking where.",
        says: [
          "This bill? Mostly air. So am I. We get along.",
          "I've got nine shirts and they're all this shirt.",
          "Coco owes me forty shells. Coco says it's under the left one.",
          "If you can hear the music, you're at the party. If you can't, hum.",
          "People ask what's in the drink. Fruit. And a tiny umbrella. The umbrella's the good part.",
        ],
      },
      mort: {
        name: "Mort",
        isle: "loose",
        at: FOLK_AT.loose[2],
        size: 19,
        likes: ["i_shroom", "d_soup", "d_cake"],
        do: "stone",
        first:
          "My deepest sympathies. Whatever it was. I am Mort. I do funerals, mostly for umbrellas. It's windy here.",
        says: [
          "Somebody sat on the hat. It was a very moving service otherwise.",
          "I'm told I hunch. I'm told by people looking down at me, so there we are.",
          "Wisp and I are old friends. Well. Wisp is old. I'm patient.",
          "Everything ends. Except the washing up.",
          "I buried a sandwich last week. It was a lovely sandwich. I dug it up again.",
        ],
      },
      sol: {
        name: "Sol",
        isle: "pine",
        at: FOLK_AT.pine[2],
        size: 18,
        likes: ["i_pepper", "i_apple", "d_pie"],
        do: "pose",
        first:
          "Halt! …Good. You halted beautifully. I am Sol. I wake the sun. We've an arrangement: I shout, it comes.",
        says: [
          "It has never once been late. I've never once been thanked.",
          "These breeches are the height of fashion. I've seen the fashion. I've stood on it.",
          "The snooze button is a coward's invention.",
          "Estoc stands on one leg. I respect it. I couldn't, in these boots.",
          "Chin up. Higher. There. Now you've got a neck.",
        ],
      },
      pip: {
        name: "Pip",
        isle: "high",
        at: FOLK_AT.high[0],
        size: 9.5,
        likes: ["fish", "i_honey", "d_jelly"],
        do: "post",
        first: "Post! Post post post! Are you the lighthouse? No? You're very tall for not a lighthouse. I'm Pip!",
        says: [
          "Neither rain nor sleet nor, I forget the rest, I was already gone.",
          "I only dropped ONE letter in the sea and it was a bill. Get it? A bill!",
          "Captain Bill's boat is quite fast. For a boat.",
          "Goggles are for flying. They're up because I'm not. They're down when I am. It's a system!",
          "This one's addressed to 'the moon'. Not enough stamps.",
        ],
      },
      tyto: {
        name: "Tyto",
        isle: "lantern",
        at: FOLK_AT.lantern[2],
        size: 15,
        likes: ["d_tea", "i_shroom", "d_cake"],
        do: "tale",
        first:
          "Oh, do come in. It's all outside, but do. I'm Tyto. This is the night library. The books are asleep, so I'll have to tell you them.",
        says: [
          "You may borrow a story for as long as you like. They come back by themselves.",
          "I can hear a page turn from the other side of the island. I know who folds the corners.",
          "My face is this shape for listening. People think it's for being looked at. It's all right. It does both.",
          "Rook borrowed the one about the tower four times. I haven't said anything.",
          "The dark is only the day with its cover closed.",
        ],
      },
      fennel: {
        name: "Fennel",
        isle: "marsh",
        at: FOLK_AT.marsh[2],
        size: 15,
        likes: ["i_shroom", "i_lotus", "d_tea"],
        do: "guide",
        first:
          "Don't move! …Ah. You're a person. I had you down as a shrub. Fennel. I'm cataloguing everything that lives here. Is that a camera? Oh, we're going to get on.",
        says: [
          "One eye for the paper, one for the marsh. You'd be surprised what gets done.",
          "Two thousand and six kinds of moss so far. Two thousand and five. That one was my lunch.",
          "Large, and in the middle. A dot in a corner could be anything. It usually turns out to be Bjorn.",
          "People ask if I change colour. Only when somebody bends the pages.",
          "The trick with animals is to be more boring than they expect.",
          "Everything here has a name. Some of them just haven't been told yet.",
        ],
      },
    },
    // (fennel: the guide.js of this folder)
    OLD = { mossy: "Mossy", nettle: "Nettle", raccoon: "Madam Tuppence", bill: "Captain Bill" };
  let H = null,
    A = null,
    T = 0,
    X = null, // what is going on with one of them: {who, kind, t, …}
    bits = [];
  const B = new Map(), // who: the body
    rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    one = L => L[Math.floor(Math.random() * L.length)],
    ground = (x, z) => H.isles.h(x, z),
    isleOf = (k, id = L[k].isle) => H.isles.L.find(i => i.id === id);
  const of = k => {
    const all =
        H.S.locals && typeof H.S.locals === "object" && !Array.isArray(H.S.locals) ? H.S.locals : (H.S.locals = {}),
      q = Object.hasOwn(all, k) && all[k] && typeof all[k] === "object" ? all[k] : {},
      n = v => (Number.isFinite(v) && v >= 0 && v < 1e9 ? Math.floor(v) : 0);
    return (all[k] = { met: q.met ? 1 : 0, day: n(q.day), gave: n(q.gave), won: n(q.won), h: Math.min(5, n(q.h)) });
  };
  const hearts = k => H.hearts(k),
    say = (b, t) => (H.say(b, t), b.act || A.strike(b, "wave"));
  // it grows by talking (once a day), by presents and by what one does together; every heart is worth something
  const closer = (k, b, n) => {
    H.bond(A.st.me, b, n);
    const q = of(k),
      h = hearts(k);
    if (h <= q.h) return;
    q.h = h;
    const w = H.words.things.find(t => (t.buy || t.green) && !H.S.have[t.id]),
      who = nameOf(k);
    if (h % 2 === 0 && w) {
      H.S.have[w.id] = 1;
      H.toast(w.name + ". It's under Create, to put out where you like.", who + " gave you something");
    } else {
      H.earn(20 * h, b);
      H.toast(20 * h + " shells, wrapped in a leaf.", who + " gave you something");
    }
    SOUND.prize();
    H.log(who + " and you: " + h + (h > 1 ? " hearts." : " heart."));
    if (h === 5) H.wish("Best of friends with " + who);
    H.keep();
  };
  const nameOf = k => (L[k] ? L[k].name : OLD[k] || k);

  // ---- what one does with them
  const free1 = (x, z) => H.free(x, z);
  const spots = (i, n, r0, r1) => {
    const o = [];
    for (let k = 0; k < 400 && o.length < n; k++) {
      const a = rnd(0, TAU),
        d = rnd(r0, r1),
        x = i.x + Math.sin(a) * d,
        z = i.z + Math.cos(a) * d;
      if (free1(x, z) && o.every(q => Math.hypot(q[0] - x, q[1] - z) > 16)) o.push([x, z]);
    }
    return o;
  };
  const won = (k, b, n, words) => {
    const q = of(k),
      first = q.won !== MORE.today();
    q.won = MORE.today();
    X = null;
    H.earn(first ? n : Math.ceil(n / 4), b);
    A.strike(A.st.me, "cheer");
    A.strike(b, "cheer");
    SOUND.prize();
    H.say(b, words);
    if (first) closer(k, b, 3);
    H.keep();
  };
  const lost = (b, words) => {
    X = null;
    SOUND.ui("off");
    H.say(b, words);
  };
  // a course: to each of so many places before the time is up
  const course = (k, b, L1, secs, how) => {
    X = Object.assign({ who: k, b, kind: "course", t: 0, secs, L: L1, n: 0 }, how);
    H.toast(how.go, nameOf(k));
    SOUND.chime();
  };
  const DO = {
    yard: { word: "Boats and paint", go: () => COUNTER.open(BOATS.shop()) },
    stones: { word: "Stack stones", go: (k, b) => (STONES.go(b), daily(k, b)) },
    arrows: { word: "Shoot some arrows", go: (k, b) => (ARCHERY.go(b), daily(k, b)) },
    chess: { word: "Play chess", go: (k, b) => (CHESS.come(), daily(k, b)) },
    trim: {
      word: "Get your armour trimmed",
      go: (k, b) => {
        say(
          b,
          H.fresh([
            "Right, hand it over. …You're not wearing any. Fastest trim I've ever done. No charge.",
            "Done! It's a very subtle trim. You can only see it if you've paid. You haven't paid.",
            "Hold still. Hold still. …That was your elbow. The elbow's trimmed.",
            "I could double your shells instead? No? Smart. That's how I lost the horse.",
            "Trade accepted! Wait. You were meant to put something in the other side.",
          ]),
        );
        SOUND.clink();
        for (let n = 0; n < 18; n++) spark(A.st.me.x + rnd(-4, 4), A.st.me.y + rnd(2, 14), A.st.me.z + rnd(-4, 4), [1, 0.8, 0.3], rnd(3, 8)); // prettier-ignore
        daily(k, b);
      },
    },
    // the birds: a word a day, a dance, a pose
    tide: {
      word: "Ask about the tide",
      go: (k, b) => {
        const F = H.words.fish.filter(f => f.at && f.at.includes("marsh")),
          f = F.length ? one(F) : null;
        say(b, H.fresh(["It is on its way out. It said to say goodbye.", "Turning. You can tell by the frogs. They all look left.", "High at the full moon, and a little smug about it.", ...(f ? ["The water's right for a " + f.name.toLowerCase() + ". " + when(f.tod || f.when) + " You didn't hear it from me."] : [])])); // prettier-ignore
        daily(k, b);
      },
    },
    shake: {
      word: "Dance",
      go: (k, b) => {
        A.strike(b, "dance");
        A.strike(A.st.me, "dance");
        H.say(b, H.fresh(["That's it! From the hips! Do you have hips? Use what you've got!", "Left wing! Other left wing!", "You're terrible! It's great! Keep going!"])); // prettier-ignore
        daily(k, b);
      },
    },
    stone: {
      word: "Hear your epitaph",
      go: (k, b) => {
        say(b, H.fresh(["\u201cWent to see what the noise was.\u201d It's a classic.", "\u201cStill owes Tico for the umbrella.\u201d Short. People like short.", "\u201cSaid it was only a small dragon.\u201d I do three of those a year.", "\u201cHere lies nobody. They're at the pond.\u201d I'd be glad to use that one for a good while yet.", "\u201cPressed the button.\u201d No further questions."])); // prettier-ignore
        daily(k, b);
      },
    },
    pose: {
      word: "Strike a pose",
      go: (k, b) => {
        A.strike(b, "flex");
        A.strike(A.st.me, "flex");
        H.say(b, H.fresh(["YES. Hold it. Hold it! The sun's looking!", "Magnificent! A little less elbow. No! More! MORE elbow!", "Behold! …Nobody's beholding. No matter. WE behold."])); // prettier-ignore
        daily(k, b);
      },
    },
    post: {
      word: "Help with the post",
      go: (k, b) => {
        course(k, b, spots({ x: b.x, z: b.z }, 7, 20, 92), 46, { c: [0.55, 0.85, 1], go: "Seven letters, seven doorsteps, no doors. Run!", yes: "ALL of them?! With LEGS?! You're hired! There's no money in it!", no: "It's fine! It's fine. They're only birthday cards. For yesterday." }); // prettier-ignore
      },
    },
    tale: {
      word: "Borrow a story",
      go: (k, b) => {
        say(b, H.fresh(["There was a lighthouse that was afraid of the dark. So it kept a light on. So nobody else had to be.", "A moth fell in love with the moon, and went the long way round, and that is why there is a tide.", "Two islands had not spoken for years. Then somebody rowed across for a cup of sugar. The end. It's my favourite.", "Once there was a tower that wanted to see the sea. It took one step a year. Go and ask Rook how it ends.", "A child planted a shell and watered it. Everybody laughed. Listen, though. Put your ear to the ground."])); // prettier-ignore
        daily(k, b);
      },
    },
    guide: {
      word: "Show your pictures",
      go: (k, b) => (say(b, GUIDE.sell(b)), daily(k, b)),
    },
    listen: { word: "Ask about Storm", go: (k, b) => (STORM.listen(k, b), daily(k, b)) },
    dash: {
      word: "Race the pads",
      go: (k, b) => {
        const i = isleOf(k),
          P = B3_MORE.PADS.map(p => [i.x + p[0], i.z + p[1], p[2]]);
        // (from the pad that is nearest, always on to the next)
        const o = [];
        let at = [A.st.me.x, A.st.me.z];
        while (o.length < 9 && P.length) {
          P.sort((p, q) => Math.hypot(p[0] - at[0], p[1] - at[1]) - Math.hypot(q[0] - at[0], q[1] - at[1]));
          o.push((at = P.shift()));
        }
        course(k, b, o, 36, { one: 1, c: [1, 0.85, 0.3], go: "Nine pads, one after the other. Go!", yes: "All nine! You've got frog in you. I mean that kindly.", no: "Thirty! …Thirty-ish. You'll get them next time." }); // prettier-ignore
      },
    },
    lights: {
      word: "Catch her lights",
      go: (k, b) => {
        const i = isleOf(k),
          o = spots({ x: b.x, z: b.z }, 9, 14, 58);
        course(k, b, o, 40, { drift: 1, c: [0.65, 1, 0.94], go: "Nine lights got out. Run through them before they fade.", yes: "They're all home. Look how bright it's got. Oh no, look how bright I've got.", no: "It's all right. They come back when they're tired." }); // prettier-ignore
      },
    },
    // one goes to her while she looks away, and stands like a post when she turns round
    statues: {
      word: "A quiet game",
      go: (k, b) => {
        const m = A.st.me;
        let best = null;
        for (let n = 0; n < 24 && !best; n++) {
          const a = b.home + n * 0.27 * (n % 2 ? 1 : -1),
            x = b.x + Math.sin(a) * 52,
            z = b.z + Math.cos(a) * 52;
          if ([0.3, 0.5, 0.75, 1].every(u => free1(b.x + (x - b.x) * u, b.z + (z - b.z) * u))) best = [x, z];
        }
        if (!best) best = [m.x, m.z];
        [m.x, m.z] = best;
        m.want = m.yaw = Math.atan2(b.x - m.x, b.z - m.z);
        A.st.yaw = m.yaw + Math.PI;
        A.settleIn(m);
        X = { who: k, b, kind: "statues", t: 0, look: 0, next: 1.6, from: best, back: Math.atan2(b.x - m.x, b.z - m.z), hits: 0 }; // prettier-ignore
        H.toast("Come and touch her while she looks away. When she turns round, don't move.", "Yuki");
      },
    },
    forge: {
      word: "Hit it while it's hot",
      go: (k, b) => {
        X = { who: k, b, kind: "forge", t: 0, n: 0, hits: 0 };
        A.st.me.want = Math.atan2(b.x + b.work[0] - A.st.me.x, b.z + b.work[1] - A.st.me.z);
        H.toast("Strike as the ring closes on the iron. Five times.", "Cinder");
      },
    },
    // three nuts and a shell. It is all there to be seen: they are moved, and it is under the one it is under
    nuts: {
      word: "Three nuts, 5 shells",
      go: (k, b) => {
        if (H.shells() < 5) return say(b, "Five shells to play, friend! I don't take buttons.");
        H.pay(5);
        X = {
          who: k,
          b,
          kind: "nuts",
          t: 0,
          ph: "show",
          at: [0, 1, 2],
          win: Math.floor(rnd(0, 3)),
          left: 7 + Math.min(4, of(k).h),
        };
        SOUND.clink();
      },
    },
    fish: {
      word: "Ask about fish",
      go: (k, b) => {
        const F = H.words.fish.filter(f => !H.S.fish || !H.S.fish[f.id]),
          f = one(F);
        say(b, f ? "The " + f.name.toLowerCase() + "? " + where(f.at) + ". " + when(f.tod || f.when) + " You haven't had that one yet." : "You've had them all. You've had more fish than I have, and I am a walrus."); // prettier-ignore
        daily(k, b);
      },
    },
    bugs: {
      word: "Ask about bugs",
      go: (k, b) => {
        const G = (H.S.bugs && H.S.bugs.got) || {},
          N = Object.keys(BUGDATA.bugs).filter(n => {
            const q = BUGDATA.bugs[n];
            return !G[n] && q.where && q.where.some(w => H.isles.L.some(i => i.id === w));
          }),
          n = one(N);
        say(b, n ? BUGDATA.bugs[n].name + ". Seen on " + where(BUGDATA.bugs[n].where).replace(/^On /, "") + ". Go quietly." : "That's the list done. All of it. I'll have to invent some."); // prettier-ignore
        daily(k, b);
      },
    },
    fortune: {
      word: "Have your fortune told",
      go: (k, b) => {
        const q = of(k);
        if (q.won === MORE.today()) return say(b, "I said one a day. I also said you'd ask again.");
        const F = [
            ["line", "I see a line, and something heavy on it. The sea is with you today."],
            ["feet", "I see your feet. They are ahead of you. Everything will feel shorter."],
            ["bugs", "Small things will come to you today. Be kind. Bring a jar."],
            ["heart", "Somebody likes you. Several people. It's getting a bit much, honestly."],
          ],
          [w, t] = F[Math.floor(MORE.dice(MORE.today() % 9973, 57) * F.length)];
        say(b, t);
        A.strike(b, "think");
        MORE.eat(w, 15, "A good fortune");
        SOUND.chimes();
        q.won = MORE.today();
        for (let n = 0; n < 26; n++) spark(b.x + rnd(-6, 6), b.y + rnd(2, 16), b.z + rnd(-6, 6), one([[1, 0.9, 0.5], [0.6, 1, 0.9]]), rnd(3, 9)); // prettier-ignore
        closer(k, b, 2);
        H.keep();
      },
    },
  };
  // (being asked something a day is good company as well)
  const daily = (k, b) => {
    const q = of(k);
    if (q.won === MORE.today()) return;
    q.won = MORE.today();
    closer(k, b, 2);
    H.keep();
  };
  const where = at => (!at ? "Anywhere at all" : "On " + at.map(a => (a === "sea" ? "the open sea" : (H.isles.L.find(i => i.id === a) || { name: a }).name)).slice(0, 3).join(", or ")), // prettier-ignore
    when = t => (Array.isArray(t) && t.length && t.length < 4 ? "By " + t.map(q => ({ day: "day", eve: "evening", dusk: "dusk", night: "night" })[q] || q).join(" or ") + "." : ""); // prettier-ignore
  const spark = (x, y, z, c, up = 6) =>
    bits.push({ p: [x, y, z], v: [rnd(-3, 3), up, rnd(-3, 3)], t: 0, l: rnd(0.6, 1.3), c });

  // ---- presents: one a day, of what they like
  const gift = k => {
    const P = MORE.mine().pantry || {},
      C = MORE.mine().creel || {};
    for (const id of (L[k] || {}).likes || []) {
      if (id === "fish") {
        const f = Object.keys(C).find(f => C[f] > 0);
        if (f) return ["a fish", () => --C[f] || delete C[f]];
      } else if (P[id] > 0) return [H.item(id), () => MORE.add(id, -1)];
    }
    return null;
  };
  const near1 = () => {
    const m = A.st.me;
    let best = null,
      d = 16;
    for (const [k, b] of B) {
      const l = Math.hypot(b.x - m.x, b.z - m.z);
      if (l < d) ((d = l), (best = k));
    }
    return best;
  };
  const talk = (k, b) => {
    const q = of(k),
      day = MORE.today();
    let t = null;
    if (!q.met) {
      q.met = 1;
      t = L[k].first;
      H.log("Met " + L[k].name + ", on " + isleOf(k).name + ".");
    }
    H.chat(b, () => t || ASIDE.of(k) || H.fresh(L[k].says));
    if (q.day !== day) {
      q.day = day;
      closer(k, b, 3);
    }
    H.keep();
  };
  const offer = o => {
    if (X) {
      if (X.kind === "forge") o.act = ["Hit it!", strike];
      else if (X.kind === "nuts" && X.ph === "pick") {
        o.act = ["The middle one", () => pick(1)];
        o.fish = ["The left one", () => pick(0)];
        o.deck = ["The right one", () => pick(2)];
      } else if (X.kind !== "nuts") o.deck = ["Give up", () => lost(X.b, "Another time, then.")];
      return;
    }
    const k = near1();
    if (!k) return;
    const b = B.get(k),
      q = of(k),
      g = q.gave !== MORE.today() && q.met && gift(k);
    o.act = Object.assign(["Talk to " + L[k].name, () => talk(k, b)], { on: b });
    if (q.met) o.fish = [DO[L[k].do].word, () => DO[L[k].do].go(k, b)];
    // (whoever keeps a shop is come to for the shop)
    if (q.met && k === "chips") [o.act, o.fish] = [Object.assign(o.fish, { on: b }), o.act];
    // (who has a boat offers to take one over first of all, and what else there is to do with them comes after it)
    if (L[k].ferry) {
      if (o.fish) o.also = Object.assign(o.fish, { on: b });
      o.fish = [L[k].ferry().WAY, () => H.through(L[k].ferry())];
    }
    if (g)
      o.deck = [
        "Give " + L[k].name + " " + g[0],
        () => {
          g[1]();
          q.gave = MORE.today();
          SOUND.clink();
          say(
            b,
            H.fresh([
              "For me? Really? For me.",
              "Oh, that's my favourite. How did you know?",
              "I'm not crying. It's the weather.",
            ]),
          );
          closer(k, b, 4);
          H.keep();
        },
      ];
  };
  const strike = () => {
    if (!X || X.kind !== "forge") return;
    const off = Math.abs(X.t - 1),
      hit = off < 0.1 ? 2 : off < 0.24 ? 1 : 0,
      p = [X.b.x + X.b.work[0], X.b.y + 5, X.b.z + X.b.work[1]];
    X.hits += hit;
    X.n++;
    X.t = -0.1;
    H.float(["Clonk.", "Clang!", "CLANG!"][hit], p[0], p[1] + 9, p[2]);
    for (let n = 0; n < 6 + hit * 12; n++)
      spark(p[0], p[1], p[2], [1, 0.6 + Math.random() * 0.3, 0.2], rnd(6, 16 + hit * 6));
    SOUND.tone(hit ? 520 + X.n * 70 : 180, "chimes", hit ? 0.9 : 0.4);
    SOUND.thump(1);
    A.strike(X.b, "cheer");
    if (X.n > 4) {
      if (X.hits > 5)
        won(X.who, X.b, 8 + X.hits * 2, X.hits > 9 ? "Perfect! That's a… what is it? Whatever it is, it's perfect." : "That'll hold! Probably! Here, sell it to somebody quick."); // prettier-ignore
      else lost(X.b, "It's a bit bent. I like bent. Have another go, it's still hot.");
    }
  };
  const pick = n => {
    if (!X || X.ph !== "pick") return;
    X.ph = "tell";
    X.t = 0;
    X.pick = X.at.indexOf(n);
    SOUND.card();
  };

  // ---- a step
  const tick = dt => {
    T += dt;
    const m = A.st.me;
    for (const q of bits) {
      q.t += dt;
      q.v[1] -= 12 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
    }
    bits = bits.filter(q => q.t < q.l);
    if (AWAY.on) {
      X = null;
      return;
    }
    for (const k in L) {
      const i = isleOf(k);
      if (!i || Math.hypot(m.x - i.x, m.z - i.z) > i.r + 260) {
        B.delete(k);
        continue;
      }
      let b = B.get(k);
      // (one who has moved to another island since: his raft is there now)
      if (b && b.lives !== i.id) b = null;
      if (!b) {
        // (as near to their place as there is room)
        let at = [i.x + L[k].at[0], i.z + L[k].at[1]];
        for (let n = 0; n < 90; n++) {
          const r = n * 0.55,
            x = i.x + L[k].at[0] + Math.sin(n * 2.4) * r,
            z = i.z + L[k].at[1] + Math.cos(n * 2.4) * r;
          if (free1(x, z) && free1(x + 5, z) && free1(x - 5, z) && free1(x, z + 5)) {
            at = [x, z];
            break;
          }
        }
        b = A.being(k, at[0], at[1], L[k].size);
        b.y = A.high(b.x, b.z);
        b.home = Math.atan2(i.x + i.dx * i.r - b.x, i.z + i.dz * i.r - b.z);
        b.yaw = b.want = b.home;
        b.work = [Math.sin(b.home) * 8, Math.cos(b.home) * 8];
        b.live = {};
        b.lives = i.id;
        b.stand = [b.x, b.z];
        B.set(k, b);
      }
      const l = Math.hypot(m.x - b.x, m.z - b.z);
      if (l > A.afar(420) + 20) continue;
      // (off to play along with somebody, jam.js; and home again when that is over)
      if (JAM.holds(b)) {
        JAM.live(b, dt);
        b.strays = true;
        continue;
      }
      A.settle(b, dt);
      if (b.strays) {
        const [x, z] = b.stand,
          q = Math.hypot(x - b.x, z - b.z) > 1.5 && !TREK.there(b) && TREK.next(b, x, z, 1.2, dt);
        b.home1 = (b.home1 || 0) + dt;
        // (nobody sees him: then he is there. Or he can't find the way)
        if (l > 200 || b.home1 > 40) [b.x, b.z] = b.stand;
        else if (q) {
          A.go(b, q[0] - b.x, q[1] - b.z, false, dt);
          continue;
        }
        TREK.forget(b);
        b.strays = b.home1 = 0;
      }
      A.go(b, 0, 0, false, dt);
      b.want = X && X.b === b && X.kind === "statues" ? (X.look ? Math.atan2(m.x - b.x, m.z - b.z) : X.back) : l < 30 ? Math.atan2(m.x - b.x, m.z - b.z) : b.home + Math.sin(T * 0.17 + b.x) * 0.7; // prettier-ignore
      b.yaw += A.turn(b.want - b.yaw) * Math.min(1, dt * (X && X.b === b ? 11 : 3));
      if (b.act && b.actK >= 1 && Math.random() < dt * 0.6) b.stop = true;
      if (!b.act && l < 90 && Math.random() < dt * 0.05) A.strike(b, one(["think", "wave", "think", "flex"]));
      if (l < 26 && !b.hi && !X) {
        b.hi = 1;
        if (!of(k).met) H.say(b, "!");
      } else if (l > 80) b.hi = 0;
    }
    if (!X) return;
    X.t += dt * (X.kind === "forge" ? 1.05 : 1);
    const b = X.b,
      l = Math.hypot(m.x - b.x, m.z - b.z);
    if (l > 130 || H.g.aboard || SWIM.on || INDOORS.inside) return void (X = null);
    if (X.kind === "course") {
      X.L.forEach((q, i) => {
        if (q.got || (X.one && i !== X.n)) return;
        const p = X.drift ? [q[0] + Math.sin(T * 0.8 + i * 2) * 5, q[1] + Math.cos(T * 0.7 + i * 3) * 5] : q;
        q.p = p;
        if (Math.hypot(m.x - p[0], m.z - p[1]) < (X.drift ? 6 : Math.max(4, q[2] + 1.4))) {
          q.got = 1;
          X.n++;
          SOUND.tone(440 * 2 ** (X.n / 9), "chimes", 0.8);
          for (let n = 0; n < 12; n++) spark(p[0], m.y + 6, p[1], X.c, rnd(3, 11));
          H.float(X.n + " of " + X.L.length, m.x, m.y + m.size + 4, m.z);
        }
      });
      if (X.n >= X.L.length) won(X.who, b, 18, X.yes);
      else if (X.t > X.secs) lost(b, X.no);
    } else if (X.kind === "statues") {
      if ((X.next -= dt) < 0) {
        X.look = X.look ? 0 : 1;
        X.next = X.look ? rnd(1.1, 2) : rnd(1.1, 2.9);
        X.seen = 0;
        SOUND.tone(X.look ? 880 : 587, "chimes", 0.5);
        H.float(X.look ? "!" : "…", b.x, b.y + b.size + 4, b.z);
      }
      X.seen += dt;
      // (she needs a moment to turn round, and one is let slide to a stop)
      if (X.look && X.seen > 0.5 && m.amp > 0.35 && l > 9) {
        X.hits++;
        SOUND.ui("off");
        if (X.hits > 3) lost(b, "I saw you four times. You are a very loud person. I like it.");
        else {
          H.say(b, H.fresh(["I saw that.", "Your left foot. Back you go.", "Statues don't have elbows that do that."]));
          [m.x, m.z] = X.from;
          A.settleIn(m);
          X.look = 0;
          X.next = 2;
        }
      } else if (l < 9)
        won(X.who, b, 16, "Oh! …Nobody has ever got that close. Congratulations. Please step back a little.");
    } else if (X.kind === "forge") {
      if (l > 22) lost(b, "It's gone cold. That's all right. Nothing stays cold here.");
      else if (X.t > 1.45) {
        X.n++;
        X.t = -0.1;
        if (X.n > 4) lost(b, "You've got to hit it. That's the main bit.");
      }
    } else if (X.kind === "nuts") {
      if (X.ph === "show" && X.t > 1.6) ((X.ph = "swap"), (X.t = 0));
      else if (X.ph === "swap") {
        const pace = 0.46 - 0.02 * of(X.who).h;
        if (!X.sw) {
          const a = Math.floor(rnd(0, 3));
          X.sw = [a, (a + 1 + Math.floor(rnd(0, 2))) % 3];
          SOUND.card();
        }
        if (X.t > pace) {
          // (at[n]: where nut n stands)
          X.at = X.at.map(p => (p === X.sw[0] ? X.sw[1] : p === X.sw[1] ? X.sw[0] : p));
          X.sw = null;
          X.t = 0;
          if (--X.left <= 0) X.ph = "pick";
        }
      } else if (X.ph === "tell" && X.t > 1.5) {
        if (X.pick === X.win) won(X.who, b, 20, "Would you look at that! Eyes like a gull! Again? Go on. Again.");
        else lost(b, "Ooh, so close. It's always the other one. Again?");
      }
      if (l > 22) X = null;
    }
  };

  // ---- into the picture
  let anvil = null;
  const mesh = f => {
    const M = new B3Mesh();
    M.seed = b3.rnd(5);
    f(M);
    return A.R.mesh(Float32Array.from(M.v), new Float32Array((M.v.length / 11) * 3));
  };
  const scene = (s, out) => {
    for (const q of bits) out.dot(q.p, 0.75, q.c, 1 - q.t / q.l, { s: 2, add: 0.8 });
    if (AWAY.on || SWIM.under || INDOORS.inside) return;
    const eye = s.cam.eye,
      V = A.b3;
    for (const [k, b] of B) {
      const far = A.afar(420);
      if (Math.hypot(eye[0] - b.x, eye[2] - b.z) > far) continue;
      s.mons.push(Object.assign(A.bodyOf(b), { far }));
      const at = (u, v) => [
        b.x + Math.cos(b.home) * u + Math.sin(b.home) * v,
        b.z - Math.sin(b.home) * u + Math.cos(b.home) * v,
      ];
      if (k === "cinder") {
        anvil =
          anvil ||
          mesh(M => {
            const I = b3.hex(0x4c5462);
            M.lathe(0, 0, [[2.6, 0], [2.4, 2.6]], 9, b3.hex(0x7a5638), { flat: true }); // prettier-ignore
            M.box(0, 2.6, 0, 3.4, 0.7, 2.4, I, 5, -1);
            M.box(0, 3.3, 0, 1.8, 0.9, 1.6, I, 5, -1);
            M.box(0, 4.1, 0, 5.4, 1, 2.6, b3.mul(I, 1.3), 5, -1);
            M.box(0, 5.1, 0, 3, 0.4, 0.8, [2.2, 0.9, 0.25], 1);
          });
        const [x, z] = at(0, 8),
          y = ground(x, z);
        s.world = s.world.concat([{ m: anvil, M: V.trs([x, y - 0.1, z], b.home + 0.3, [1, 1, 1]) }]);
        out.lamp([x, y + 7, z], 18, [1.6, 0.7, 0.25], 0.8 + 0.2 * Math.sin(T * 7));
        if (X && X.kind === "forge" && X.t > 0) {
          const ok = Math.abs(X.t - 1) < 0.24;
          out.dot([x, y + 5.7, z], Math.max(0.5, 8.6 - X.t * 6.6), ok ? [0.6, 1, 0.5] : [1, 1, 1], 0.95, {
            s: 6,
            lie: 1,
          });
          out.dot([x, y + 5.7, z], 2, [1, 0.8, 0.3], 0.8, { s: 6, lie: 1 });
        }
      }
      if (k === "coco") {
        const [x, z] = at(0, 7.5),
          y = ground(x, z);
        for (const u of [-3.4, 0, 3.4]) {
          const p = at(u, 7.5);
          s.mons.push(H.thing("nutc" + u, "i_crate", V.trs([p[0], y - 0.2, p[1]], b.home, [0.72, 0.9, 0.8])));
        }
        const G = X && X.kind === "nuts" ? X : { ph: "", at: [0, 1, 2], win: 1, t: 0 },
          pace = 0.46;
        for (let n = 0; n < 3; n++) {
          let p = G.at[n],
            v = 7.5,
            up = 0;
          if (G.sw && G.sw.includes(p)) {
            const to = G.sw[0] === p ? G.sw[1] : G.sw[0],
              q = b3.smooth(0, 1, Math.min(1, G.t / pace));
            v += Math.sin(q * Math.PI) * (G.sw[0] === p ? 2 : -2);
            p += (to - p) * q;
          }
          if (G.ph === "show" && n === G.win) up = 4 * Math.sin(Math.min(1, G.t / 1.6) * Math.PI);
          if (G.ph === "tell" && (n === G.pick || (G.t > 0.7 && n === G.win)))
            up = 4 * Math.min(1, (n === G.pick ? G.t : G.t - 0.7) * 3);
          const w = at((p - 1) * 4.2, v);
          s.mons.push(H.thing("nut" + n, "i_coconut", V.trs([w[0], y + 2.6 + up, w[1]], b.home + n, [0.9, 0.9, 0.9])));
          if (n === G.win && up > 0.4)
            s.mons.push(H.thing("nutw", "shell", V.trs([w[0], y + 2.6, w[1]], T, [0.8, 0.8, 0.8])));
        }
      }
      if (H.dark() && (k === "lumi" || k === "wisp" || k === "cinder"))
        out.lamp(
          [b.x, b.y + 12, b.z],
          26,
          k === "lumi" ? [0.9, 0.8, 1.6] : k === "wisp" ? [0.6, 1.2, 1.1] : [1.5, 0.8, 0.3],
          1,
        );
    }
    if (X && X.kind === "course")
      X.L.forEach((q, i) => {
        if (q.got) return;
        const p = q.p || q,
          y = A.high(p[0], p[1]),
          now = !X.one || i === X.n;
        if (X.drift) {
          out.dot([p[0], y + 7 + Math.sin(T * 2 + i) * 1.6, p[1]], 2.1 + 0.3 * Math.sin(T * 5 + i), X.c, 1, { s: 0, add: 0.8 });
          out.lamp([p[0], y + 7, p[1]], 13, X.c, 0.9);
        } else if (now || i === X.n + 1)
          for (let n = 0; n < (now ? 3 : 1); n++)
            out.dot([p[0], y + 0.5 + n * 2.4 + (now ? Math.sin(T * 4 + n) * 0.4 : 0), p[1]], (q[2] || 3) * (1.1 - n * 0.2), X.c, now ? 0.95 - n * 0.25 : 0.35, { s: 6, lie: 1 }); // prettier-ignore
      });
  };
  // under Friends: those one has met on the islands, and how close one is
  const page = p => {
    const M = [...Object.keys(L).filter(k => of(k).met), ...Object.keys(OLD).filter(k => (H.S.bonds || {})[H.pair(k)])],
      el = H.el;
    p.append(el("h3", "", "On the islands"));
    if (!M.length)
      return void p.append(
        el("p", "dim", "Somebody lives on every island. Captain Bill, at the landing stage, takes you there."),
      );
    p.append(
      el(
        "div",
        "grid",
        ...M.map(k => {
          const h = hearts(k),
            e = el("span", "hearts", "♥".repeat(h) + "♡".repeat(5 - h)),
            i = L[k] && isleOf(k);
          e.role = "img";
          e.setAttribute("aria-label", h + " of 5 hearts");
          return el("div", "it", H.face(k, 96), el("b", "", nameOf(k)), e, i ? el("div", "at", i.name) : null);
        }),
      ),
    );
    const n = Object.keys(L).length - Object.keys(L).filter(k => of(k).met).length;
    if (n) p.append(el("p", "dim", n + (n > 1 ? " more live" : " more lives") + " out there."));
  };
  return {
    L,
    start: h => {
      H = h;
      A = h.api;
      B.clear();
      X = null;
    },
    tick,
    scene,
    offer,
    page,
    closer,
    called: k => (L[k] || {}).name || (OLD[k] ? OLD[k] : ""),
    on: i => Object.keys(L).filter(k => L[k].isle === i),
    met: k => !!of(k).met,
    bodies: B,
    who: k => B.get(k),
    get state() {
      return X;
    },
    get busy() {
      return !!X;
    },
  };
})();
