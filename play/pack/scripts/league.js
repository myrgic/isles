// The Table League: eight cups at the round table on Hearth Isle, each of three games against whoever has come for it, one after another. A cup won is kept, and comes with something to wear or to put out; the next is for whoever has the one before. Whoever wins the last may meet Her Majesty. Kept in S.cups: {id: how often}. Author: wingnut.
"use strict";
const LEAGUE = (() => {
  // [id, what it is called, how many shells for it, what else, who one meets: [who, team, what they say before and after]]
  // where each of them is held, one after another
  const GROUNDS = ["stump", "book", "felt", "bench", "desk"];
  const CUPS = [
    [
      "acorn",
      "Acorn Cup",
      30,
      "h_beanie",
      [
        [
          "mallard",
          "the Mallard",
          [
            ["dotty", 5],
            ["puddler", 6],
          ],
          ["Quack.", "Quack. (Fairly.)"],
        ],
        [
          "hedgehog",
          "the Hedgehog",
          [
            ["grubble", 6],
            ["conebug", 7],
          ],
          ["Snff. SNFF.", "*becomes a ball about it*"],
        ],
        [
          "bobobson",
          "Bobobson",
          [
            ["clobber", 7],
            ["rollo", 7],
            ["snootle", 8],
          ],
          ["BOBOBSON TRAINED.", "BOBOBSON TRAIN MORE."],
        ],
      ],
    ],
    [
      "puddle",
      "Puddle Cup",
      45,
      "w_lilypond",
      [
        [
          "frog",
          "the Tree Frog",
          [
            ["puddler", 11],
            ["nymphling", 11],
          ],
          ["Rrribbit?", "...ribbit."],
        ],
        [
          "flamingo",
          "the Flamingo",
          [
            ["paddybug", 12],
            ["mosskito", 12],
          ],
          ["*changes legs. It's on*", "*changes back*"],
        ],
        [
          "capybara",
          "the Capybara",
          [
            ["bogwig", 13],
            ["paddybug", 13],
            ["slowcoach", 14],
          ],
          ["*nothing. Menacingly*", "*nothing. Graciously*"],
        ],
      ],
    ],
    [
      "pine",
      "Pine Cup",
      60,
      "h_flowers",
      [
        [
          "owl",
          "the Owl",
          [
            ["lampsy", 16],
            ["wick", 16],
          ],
          ["Who dares? No, really, who?", "Oh. You. Well done, you."],
        ],
        [
          "panda",
          "the Red Panda",
          [
            ["stickler", 17],
            ["conebug", 17],
            ["thwip", 18],
          ],
          ["*ROAR*", "*smaller roar*"],
        ],
        [
          "mossy",
          "Mossy",
          [
            ["roach", 18],
            ["stonefly", 18],
            ["highhopper", 19],
          ],
          ["We came over by accident.", "Beautiful. Was I playing?"],
        ],
      ],
    ],
    [
      "bolt",
      "Bolt Cup",
      80,
      "h_propeller",
      [
        [
          "slowbrow",
          "Slow",
          [
            ["snoozle", 20],
            ["hermite", 21],
          ],
          ["Is it my turn? Is it ever not.", "Good game. Was it long? Felt long."],
        ],
        [
          "cog",
          "Cog",
          [
            ["boltweevil", 21],
            ["zipper", 21],
            ["cicadoodle", 22],
          ],
          ["I have simulated this 4,000 times.", "That was number 4,001."],
        ],
        [
          "wingnut",
          "Wingnut",
          [
            ["boltweevil", 23],
            ["cocobeetle", 23],
            ["baronet", 23],
          ],
          ["Hand-raised. Hand-tightened.", "Back to the workshop, everybody."],
        ],
      ],
    ],
    [
      "ember",
      "Ember Cup",
      100,
      "h_viking",
      [
        [
          "velociraptor",
          "the Velociraptor",
          [
            ["cinderbug", 24],
            ["peep", 25],
          ],
          ["*clicks one claw*", "*un-clicks it*"],
        ],
        [
          "trex",
          "the T. rex",
          [
            ["magmite", 26],
            ["clobber", 26],
          ],
          ["*can't reach the table. Manages*", "*tries to shake hands*"],
        ],
        [
          "rince",
          "Rince",
          [
            ["cinderbug", 27],
            ["boing", 27],
            ["magmite", 28],
          ],
          ["Mine are FAST and also ON FIRE.", "That was the best one yet!"],
        ],
      ],
    ],
    [
      "frost",
      "Frost Cup",
      130,
      "w_snowglobe",
      [
        [
          "penguin",
          "the Penguin",
          [
            ["chillipede", 28],
            ["mothball", 28],
          ],
          ["*bows. Puts scarf over shoulder*", "*gives you the good pebble*"],
        ],
        [
          "tortoise",
          "the old Tortoise",
          [
            ["conebug", 29],
            ["rollo", 30],
            ["slowcoach", 30],
          ],
          ["I made my first move on Tuesday.", "Ah. You were quicker."],
        ],
        [
          "yeti",
          "the Yeti",
          [
            ["icicada", 30],
            ["mothball", 30],
            ["abominabug", 31],
          ],
          ["I've brought my best ones! They're all my best ones.", "Lovely. LOVELY. Tea?"],
        ],
      ],
    ],
    [
      "star",
      "Star Cup",
      170,
      "h_wizard",
      [
        ["duke", "the Duke", [["majestic", 0]], ["One has hired a coach.", "One has fired a coach."]],
        [
          "horror",
          "Something",
          [
            ["psst", 33],
            ["eyesopod", 33],
            ["tentapede", 34],
          ],
          ["", "“"],
        ],
        [
          "vroku",
          "Vroku",
          [
            ["nyarlathomoth", 34],
            ["drakefly", 35],
            ["seraphly", 35],
          ],
          ["These came to me in a dream. They were a bit rude.", "Heh. Told them you'd be good."],
        ],
      ],
    ],
    [
      "crown",
      "Her Majesty's Cup",
      260,
      "h_crown",
      [
        [
          "angel",
          "BE NOT AFRAID",
          [
            ["ophanibble", 36],
            ["cherubug", 36],
            ["amantis", 37],
          ],
          ["PLACE YOUR BUG UPON THE TABLE.", "IT IS WRITTEN. IN PENCIL."],
        ],
        [
          "cyrince",
          "Rince_Prime",
          [
            ["voxelpede", 37],
            ["bassquito", 38],
            ["boombeetle", 38],
          ],
          ["Shard seven sends its regards, choom.", "GG. No lag. Can't even blame lag."],
        ],
        [
          "dragon",
          "the Dragon",
          [
            ["drakefly", 39],
            ["abominabug", 39],
            ["magmite", 40],
            ["cinderbug", 40],
          ],
          ["*sets one down, very gently, with two claws*", "*breathes out. Your hair is different now*"],
        ],
      ],
    ],
  ];
  // (the Duke's own, dearly bought)
  CUPS[6][4][0][2] = [
    ["flutterby", 32],
    ["baronet", 33],
    ["lampsy", 33],
  ];
  CUPS[6][4][1][3] = ["*it has been sitting there for some time*", "*it was never sitting there*"];
  let H = null,
    A = null;
  const mine = () => H.S.cups || (H.S.cups = {}),
    next = () => CUPS.find(c => !mine()[c[0]]),
    // the next one not won yet; or, when there is none, one after another again
    now = () => {
      const c = next();
      if (c) return c;
      const n = Object.values(mine()).reduce((a, b) => a + b, 0);
      return CUPS[n % CUPS.length];
    },
    level = c => c[4][2][2].at(-1)[1];
  const enter = c => {
    if (!H.S.bugs || !H.S.bugs.team || !H.S.bugs.team.length) return BUGS.choose();
    const [id, name, pay, thing, L] = c;
    let i = 0;
    const round = () => {
      const [who, called, team, say] = L[i];
      H.toast(["First game", "Second game", "The final"][i] + ": " + called + ".", name);
      BUGS.against({
        who,
        name: called,
        team,
        say,
        cup: 1,
        on: GROUNDS[CUPS.indexOf(c) % GROUNDS.length],
        then: r => {
          if (r !== "won")
            return H.toast(
              "Out in the " + ["first game", "second game", "final"][i] + ". The table isn't going anywhere.",
              name,
            );
          i++;
          if (i < L.length) return setTimeout(() => !H.away() && round(), 500);
          won(c);
        },
      });
    };
    round();
  };
  const won = ([id, name, pay, thing]) => {
    const S = mine(),
      first = !S[id];
    S[id] = (S[id] || 0) + 1;
    SOUND.prize();
    H.earn(first ? pay : Math.round(pay / 3), A.st.me);
    A.strike(A.st.me, "cheer");
    H.g.waved = 2.4;
    if (first) {
      H.wish(name);
      H.log("Won the " + name + "!");
      const M = MORE.mine();
      if (thing.startsWith("h_")) {
        if (!M.hats.includes(thing)) M.hats.push(thing);
      } else H.S.have[thing] = 1;
      const t = (H.words.hats.find(h => h.id === thing) || H.words.things.find(t => t.id === thing)).name;
      H.toast(
        H.cap(H.a(t)) + " and " + pay + " shells. The cup stands in your bag, under League.",
        "You won the " + name + "!",
      );
    } else H.toast("Again! " + Math.round(pay / 3) + " shells.", name);
    H.keep();
    // she comes to see who it was
    if (id === "crown" && (first || Math.random() < 0.35)) setTimeout(() => !H.away() && !BUGS.on && queen(), 2600);
  };
  const queen = () =>
    BUGS.face1(
      {
        k: "majesty",
        lv: 38,
        tough: 1.3,
        say: "The lamps go quiet. Something with a crown on has come to see who won. HER MAJESTY!",
      },
      r =>
        H.toast(
          r === "caught"
            ? "She has consented to the jar. She'd like it dusted."
            : "She has seen enough, and seems pleased. She may come again.",
          "Her Majesty",
        ),
    );
  const offer = () => {
    const c = now(),
      n = mine()[c[0]];
    return [(n ? "Play for the " : "Enter the ") + c[1] + ", to level " + level(c), () => enter(c)];
  };
  const page = p => {
    const el = H.el,
      S = mine(),
      n = CUPS.filter(c => S[c[0]]).length,
      up = next();
    p.append(
      H.found(n, CUPS.length, "won"),
      el("p", "dim", "Three games in a row for each, at the round table on Hearth Isle."),
      el(
        "div",
        "grid",
        ...CUPS.map(c => {
          const w = S[c[0]],
            open = w || c === up,
            it = H.words.hats.find(h => h.id === c[3]) || H.words.things.find(t => t.id === c[3]);
          return el(
            "div",
            "it" + (w ? "" : " no"),
            H.face(w ? "i_cup" : c[3]),
            el("b", "", c[1]),
            open
              ? "To level " + level(c) + ". " + c[4].map(q => H.cap(q[1])).join(", ") + "."
              : "After the " + CUPS[CUPS.indexOf(c) - 1][1] + ".",
            el(
              "span",
              "",
              w
                ? "Won" + (w > 1 ? " " + w + " times" : "")
                : "For it: " + it.name.toLowerCase() + ", " + c[2] + " shells",
            ),
          );
        }),
      ),
    );
  };
  return {
    CUPS,
    start: q => {
      H = q;
      A = q.api;
    },
    offer,
    page,
    enter,
    won,
    queen,
    now,
  };
})();
