// What one needs for a set of one's own, to be put out like a bench: a screen, decks and a speaker (WORDS.things, r_…). They are built here, as boxes and rounds of a few plain colours, and handed to whatever draws the other things that stand about (A.stock, area/area.js). What plays on every screen there is, and comes out of every speaker, is one thing: screen.js.
// W, TALL, UP: how large the picture of a screen of size 1 is, and how high its middle is. Author: wingnut.
"use strict";
const HIFI = (() => {
  const W = 24,
    TALL = 13.5,
    UP = 13,
    COLS = [
      "#241f33",
      "#4a3c5c",
      "#201c30",
      "#c9d3dc",
      "#8a5a36",
      "#3c8884",
      "#e8a03c",
      "#4ce0ff",
      "#ff5c8a",
      "#1c1c28",
    ];
  const build = f => {
    const P = [],
      I = [];
    // q: four corners, from outside against the clock; c: which colour; lit: it shines at night
    const quad = (q, c, lit) => {
      const n = b3.norm(b3.cross(b3.sub(q[1], q[0]), b3.sub(q[2], q[0]))),
        k = P.length;
      for (const p of q) P.push([p, n, c, lit]);
      I.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const box = (x, y, z, w, h, d, c, lit) => {
      const p = (a, b, e) => [x + (a * w) / 2, y + (b * h) / 2, z + (e * d) / 2];
      for (const [a, b, g, h1] of [
        [p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)],
        [p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)],
        [p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)],
        [p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)],
        [p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)],
        [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)],
      ])
        quad([a, b, g, h1], c, lit);
    };
    // a flat round, its face along `up`: "y" lies (a record), "z" stands (a cone)
    const disc = (x, y, z, r, h, up, c, lit) => {
      const N = 14,
        at = (a, e) => (up === "y" ? [x + Math.sin(a) * r, y + e * h, z + Math.cos(a) * r] : [x + Math.cos(a) * r, y + Math.sin(a) * r, z + e * h]); // prettier-ignore
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2,
          b = ((k + 1) / N) * Math.PI * 2,
          m = up === "y" ? [x, y + h, z] : [x, y, z + h];
        quad([m, at(a, 1), at(b, 1), m], c, lit);
        quad([at(a, 0), at(b, 0), at(b, 1), at(a, 1)], c, lit);
      }
    };
    f(box, disc);
    return { P, I };
  };
  const THINGS = {
    r_screen: () =>
      build(box => {
        box(0, UP, -0.6, W + 1.6, TALL + 1.6, 1, 0);
        for (const s of [-1, 1]) {
          box(s * (W / 2 - 2.4), UP / 2 - 1.4, -1.2, 1, UP + 1, 1, 1);
          box(s * (W / 2 - 2.4), 0.3, 0, 1.4, 0.6, 6, 1);
        }
        box(0, UP - TALL / 2 - 0.45, 0, 1.2, 0.3, 0.3, 7, true);
      }),
    r_decks: () =>
      build((box, disc) => {
        for (const s of [-1, 1]) box(s * 6.4, 3.2, 0, 1.8, 6.4, 3.6, 4);
        box(0, 6.8, 0, 16.4, 0.8, 6, 5);
        for (const s of [-1, 1]) {
          box(s * 4.9, 7.6, 0, 5.2, 0.8, 5, 0);
          disc(s * 4.9, 8, 0.2, 2.1, 0.18, "y", 9);
          disc(s * 4.9, 8.18, 0.2, 0.7, 0.05, "y", s < 0 ? 6 : 8);
          box(s * 4.9 + 2, 8.3, -0.6, 0.25, 0.25, 2.6, 3);
        }
        box(0, 7.7, 0, 4.2, 1, 4.6, 2);
        for (let k = -1; k < 2; k++) {
          box(k * 1.1, 8.3, 0.9, 0.25, 0.2, 1.8, 3);
          box(k * 1.1, 8.35, -1.1, 0.5, 0.3, 0.5, [6, 7, 8][k + 1], true);
        }
        box(0, 5, 3, 13, 2.6, 0.3, 1);
      }),
    r_speaker: () =>
      build((box, disc) => {
        box(0, 7, 0, 6.6, 14, 5.6, 1);
        for (const [y, r] of [[4.3, 2.5], [10.4, 1.6]]) { disc(0, y, 2.8, r, 0.3, "z", 2); disc(0, y, 3.1, r * 0.4, 0.25, "z", 3); } // prettier-ignore
        box(0, 13, 2.85, 1.2, 0.35, 0.15, 7, true);
      }),
  };
  const start = A => {
    const w = COLS.length * 4,
      pix = new Uint8Array(w * 8 * 4);
    for (let i = 0; i < w * 8; i++) {
      const c = parseInt(COLS[(i % w) >> 2].slice(1), 16);
      pix.set([c >> 16, (c >> 8) & 255, c & 255, 255], i * 4);
    }
    for (const n in THINGS) {
      const { P, I } = THINGS[n](),
        V = new DataView(new ArrayBuffer(P.length * 16));
      P.forEach(([p, m, c, lit], k) => {
        for (let r = 0; r < 3; r++) (V.setInt16(k * 16 + r * 2, Math.round(p[r] * 32), true), V.setInt8(k * 16 + 6 + r, Math.round(m[r] * 127))); // prettier-ignore
        V.setUint8(k * 16 + 9, 255);
        V.setInt16(k * 16 + 10, c * 64 + 32, true);
        V.setInt16(k * 16 + 12, 64, true);
        V.setUint8(k * 16 + 14, 2 + c + (lit ? 64 : 0));
      });
      A.stock(n, { q: { n: P.length, t: I.length / 3, V, I: Uint16Array.from(I) }, art: { w, h: 8, pix }, sway: 0 });
    }
  };
  return { start, W, TALL, UP, is: n => Object.hasOwn(THINGS, n) };
})();
