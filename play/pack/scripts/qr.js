// A text as a QR code, worked out here: a link that lets somebody in is a key, and no other server is to see it only to draw it. QR.of(text) gives {n, at(x, y)}, squares from the upper left, or null if it is too long; QR.svg(text, label) a picture of it. Bytes, error correction M (a seventh of it may be hidden), up to version 20, which is 666 letters. The rules are ISO/IEC 18004's; tests/isles-share.js holds what comes out against sums of codes that another library made and a third read. share.js uses it.
"use strict";
const QR = (() => {
  const MOST = 20,
    // by version: check bytes for each block, and how many blocks
    CHECK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26],
    BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
  // how many bytes there are room for in all: every square, without the marks
  const room = v => {
    let r = (16 * v + 128) * v + 64;
    if (v > 1) {
      const a = Math.floor(v / 7) + 2;
      r -= (25 * a - 10) * a - 55;
      if (v > 6) r -= 36;
    }
    return r >> 3;
  };
  const times = (a, b) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) z = (z << 1) ^ ((z >> 7) * 0x11d) ^ (((b >> i) & 1) * a);
    return z & 255;
  };
  const checks = (data, n) => {
    const g = new Uint8Array(n),
      r = new Uint8Array(n);
    g[n - 1] = 1;
    for (let i = 0, a = 1; i < n; i++, a = times(a, 2))
      for (let j = 0; j < n; j++) g[j] = times(g[j], a) ^ (j + 1 < n ? g[j + 1] : 0);
    for (const b of data) {
      const f = b ^ r[0];
      r.copyWithin(0, 1);
      r[n - 1] = 0;
      for (let j = 0; j < n; j++) r[j] ^= times(g[j], f);
    }
    return r;
  };
  const MASKS = [
    (x, y) => (x + y) % 2,
    (x, y) => y % 2,
    x => x % 3,
    (x, y) => (x + y) % 3,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => ((x * y) % 2) + ((x * y) % 3),
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
  ];

  const of = text => {
    const bytes = new TextEncoder().encode(text);
    let v = 1;
    const wide = () => (v < 10 ? 8 : 16),
      holds = () => room(v) - CHECK[v] * BLOCKS[v];
    while (v <= MOST && 4 + wide() + bytes.length * 8 > holds() * 8) v++;
    if (v > MOST) return null;

    // ---- the bytes, in blocks, each with its check bytes, and taken from the blocks in turn
    const bits = [],
      put = (x, n) => {
        for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1);
      };
    put(4, 4);
    put(bytes.length, wide());
    for (const b of bytes) put(b, 8);
    put(0, Math.min(4, holds() * 8 - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (let p = 0xec; bits.length < holds() * 8; p ^= 0xec ^ 0x11) put(p, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    const k = BLOCKS[v],
      short = Math.floor(room(v) / k) - CHECK[v],
      few = k - (room(v) % k),
      D = [];
    for (let i = 0, at = 0; i < k; i++) {
      const n = short + (i < few ? 0 : 1);
      D.push(data.slice(at, at + n));
      at += n;
    }
    const E = D.map(d => checks(d, CHECK[v])),
      all = [];
    for (let i = 0; i <= short; i++) for (const d of D) if (i < d.length) all.push(d[i]);
    for (let i = 0; i < CHECK[v]; i++) for (const e of E) all.push(e[i]);

    // ---- the marks
    const n = 17 + 4 * v,
      M = new Uint8Array(n * n),
      fixed = new Uint8Array(n * n),
      set = (x, y, on) => {
        if (x < 0 || y < 0 || x >= n || y >= n) return;
        M[y * n + x] = on ? 1 : 0;
        fixed[y * n + x] = 1;
      };
    for (let i = 0; i < n; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [
      [3, 3],
      [n - 4, 3],
      [3, n - 4],
    ])
      for (let y = -4; y <= 4; y++)
        for (let x = -4; x <= 4; x++) {
          const d = Math.max(Math.abs(x), Math.abs(y));
          set(cx + x, cy + y, d !== 2 && d !== 4);
        }
    if (v > 1) {
      const c = Math.floor(v / 7) + 2,
        step = Math.ceil((n - 13) / (2 * c - 2)) * 2,
        at = [6];
      for (let i = c - 2; i >= 0; i--) at.push(n - 7 - i * step);
      at.forEach((cx, i) =>
        at.forEach((cy, j) => {
          if ((!i && !j) || (!i && j === c - 1) || (i === c - 1 && !j)) return;
          for (let y = -2; y <= 2; y++)
            for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
        }),
      );
    }
    if (v > 6) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) {
        const a = n - 11 + (i % 3),
          c = Math.floor(i / 3);
        set(a, c, (b >> i) & 1);
        set(c, a, (b >> i) & 1);
      }
    }
    // (which mask it is, and that it is M: twice)
    const format = m => {
      let r = m;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
      const b = ((m << 10) | r) ^ 0x5412,
        bit = i => (b >> i) & 1;
      for (let i = 0; i < 6; i++) set(8, i, bit(i));
      set(8, 7, bit(6));
      set(8, 8, bit(7));
      set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, 1);
    };
    format(0);

    // ---- the bytes go in, two squares wide, up and down from the right
    let i = 0;
    for (let right = n - 1; right > 0; right -= 2) {
      if (right === 6) right = 5;
      for (let q = 0; q < n; q++)
        for (let j = 0; j < 2; j++) {
          const x = right - j,
            y = (right + 1) & 2 ? q : n - 1 - q;
          if (fixed[y * n + x] || i >= all.length * 8) continue;
          M[y * n + x] = (all[i >> 3] >> (7 - (i & 7))) & 1;
          i++;
        }
    }
    const flip = m => {
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) if (!fixed[y * n + x] && !MASKS[m](x, y)) M[y * n + x] ^= 1;
    };
    // how hard it is to read: long runs, blocks of one colour, what looks like a corner mark, and far more of one than of the other
    const LIKE = [
      [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1],
    ];
    const hard = () => {
      let s = 0,
        dark = 0;
      for (const get of [(a, b) => M[a * n + b], (a, b) => M[b * n + a]])
        for (let a = 0; a < n; a++) {
          for (let b = 0, run = 0; b < n; b++) {
            run = b && get(a, b) === get(a, b - 1) ? run + 1 : 1;
            if (run === 5) s += 3;
            else if (run > 5) s++;
          }
          for (let b = 0; b + 11 <= n; b++) for (const L of LIKE) if (L.every((q, j) => get(a, b + j) === q)) s += 40;
        }
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const c = M[y * n + x];
          dark += c;
          if (x && y && c === M[y * n + x - 1] && c === M[(y - 1) * n + x] && c === M[(y - 1) * n + x - 1]) s += 3;
        }
      return s + 10 * Math.floor(Math.abs((dark * 20) / (n * n) - 10));
    };
    let best = 0,
      least = Infinity;
    for (let m = 0; m < 8; m++) {
      format(m);
      flip(m);
      const s = hard();
      if (s < least) [best, least] = [m, s];
      flip(m);
    }
    format(best);
    flip(best);
    return { n, at: (x, y) => M[y * n + x] === 1 };
  };

  // dark on white with the empty rim that a camera needs, whatever lies round it
  const svg = (text, label) => {
    const q = of(text);
    if (!q) return null;
    const S = "http://www.w3.org/2000/svg",
      e = document.createElementNS(S, "svg"),
      p = document.createElementNS(S, "path"),
      w = q.n + 8;
    let d = "";
    for (let y = 0; y < q.n; y++)
      for (let x = 0; x < q.n; x++) {
        let k = 0;
        while (x + k < q.n && q.at(x + k, y)) k++;
        if (k) d += "M" + (x + 4) + " " + (y + 4) + "h" + k + "v1h-" + k + "z";
        x += k;
      }
    p.setAttribute("d", d);
    e.setAttribute("viewBox", "0 0 " + w + " " + w);
    e.setAttribute("class", "qr");
    e.setAttribute("role", "img");
    e.setAttribute("aria-label", label);
    e.append(p);
    return e;
  };
  return { of, svg };
})();
