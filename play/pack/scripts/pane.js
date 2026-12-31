// The game's own pages, painted onto a canvas so that they can hang in the air (headset.js). The browser has laid them out already: here one only goes through what is on a page, asks where each thing is and what colour, and draws that: grounds with their corners and edges, words one by one, drawings, pictures, sliders and ticks. Not everything a style can say, but every page there is or will be, without knowing any of them.
// PANE.paint(root, canvas, scale) draws the element root; PANE.press(root, x, y) does what a click there does, PANE.over what a pointer does, PANE.roll scrolls. x, y: 0 to 1 across root. Author: wingnut.
"use strict";
const PANE = (() => {
  const SVG = new Map(),
    clear = c => !c || c === "transparent" || /,\s*0\)$/.test(c),
    num = v => parseFloat(v) || 0;
  // a drawing, in the colour it has there: ready the next time, if not now
  const drawn = (e, ink) => {
    const k = ink + e.outerHTML;
    let i = SVG.get(k);
    if (!i) {
      if (SVG.size > 300) SVG.clear();
      const q = e.cloneNode(true),
        r = e.getBoundingClientRect(),
        s = getComputedStyle(e);
      q.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      q.setAttribute("width", r.width * 2);
      q.setAttribute("height", r.height * 2);
      q.style.cssText = "color:" + ink + ";fill:" + s.fill + ";stroke:" + s.stroke + ";stroke-width:" + s.strokeWidth + ";stroke-linecap:" + s.strokeLinecap + ";stroke-linejoin:" + s.strokeLinejoin; // prettier-ignore
      i = new Image();
      i.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(q));
      SVG.set(k, i);
    }
    return i;
  };
  const cut = (a, b) => {
    const x = Math.max(a[0], b[0]),
      y = Math.max(a[1], b[1]);
    return [x, y, Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  };
  // (a card has its name on a plate over its edge, and the like: so a little more than itself, but for the book)
  const frame = root => {
    const r = root.getBoundingClientRect(),
      m = root.tagName === "DIALOG" ? 0 : 26;
    return { left: r.left - m, top: r.top - m, right: r.right + m, bottom: r.bottom + m, width: r.width + 2 * m, height: r.height + 2 * m }; // prettier-ignore
  };
  const paint = (root, cv, k = 1.5, mark = null) => {
    const R = frame(root),
      w = Math.max(1, Math.round(R.width * k)),
      h = Math.max(1, Math.round(R.height * k));
    if (cv.width !== w || cv.height !== h) ((cv.width = w), (cv.height = h));
    const g = cv.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.setTransform(k, 0, 0, k, -R.left * k, -R.top * k);
    const range = document.createRange();
    const words = (n, s, box, a) => {
      const t = n.data;
      if (!/\S/.test(t)) return;
      g.font = s.fontStyle + " " + s.fontWeight + " " + s.fontSize + " " + s.fontFamily;
      g.fillStyle = s.color;
      g.globalAlpha = a;
      g.textBaseline = "alphabetic";
      const M = g.measureText("x"),
        up = M.fontBoundingBoxAscent || num(s.fontSize) * 0.9,
        down = M.fontBoundingBoxDescent || num(s.fontSize) * 0.25,
        big = s.textTransform === "uppercase",
        re = /\S+/g;
      for (let m; (m = re.exec(t));) {
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        if (!r.width || r.bottom < box[1] || r.top > box[3]) continue;
        g.fillText(big ? m[0].toUpperCase() : m[0], r.left, (r.top + r.bottom + up - down) / 2, r.width + 1);
      }
    };
    const go = (e, box, a) => {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden") return;
      a *= num(s.opacity);
      if (a < 0.02) return;
      const r = e.getBoundingClientRect(),
        flat = s.display === "contents";
      if (!flat && s.overflow === "visible" && !e.children.length && (r.bottom < box[1] || r.top > box[3])) return;
      g.save();
      g.beginPath();
      g.rect(box[0], box[1], Math.max(0, box[2] - box[0]), Math.max(0, box[3] - box[1]));
      g.clip();
      g.globalAlpha = a;
      if (!flat && r.width && r.height) {
        const round = Math.min(num(s.borderTopLeftRadius) * (/%/.test(s.borderTopLeftRadius) ? r.width / 100 : 1), r.width / 2, r.height / 2); // prettier-ignore
        g.beginPath();
        g.roundRect(r.left, r.top, r.width, r.height, round);
        const first = /gradient/.test(s.backgroundImage) && s.backgroundImage.match(/rgba?\([^)]*\)/);
        if (!clear(s.backgroundColor)) ((g.fillStyle = s.backgroundColor), g.fill());
        else if (first && !clear(first[0])) ((g.fillStyle = first[0]), g.fill());
        const b = num(s.borderTopWidth);
        if (b && !clear(s.borderTopColor)) ((g.strokeStyle = s.borderTopColor), (g.lineWidth = b), g.stroke());
        const t = e.tagName;
        if (e === mark) ((g.strokeStyle = "#ffc62e"), (g.lineWidth = 4), g.stroke());
        if (t === "IMG" || t === "CANVAS" || t === "VIDEO") {
          try {
            g.imageSmoothingEnabled = s.imageRendering !== "pixelated";
            g.drawImage(e, r.left, r.top, r.width, r.height);
          } catch {
            // (not loaded yet)
          }
        } else if (t === "svg" || t === "SVG") {
          const i = drawn(e, s.color);
          if (i.complete && i.naturalWidth) g.drawImage(i, r.left, r.top, r.width, r.height);
          g.restore();
          return;
        } else if (t === "INPUT" && e.type === "range") {
          const u = (e.value - e.min) / (e.max - e.min || 1),
            y = r.top + r.height / 2;
          g.fillStyle = "#c4d6e0";
          g.fillRect(r.left, y - 3, r.width, 6);
          g.fillStyle = "#12324a";
          g.fillRect(r.left, y - 3, r.width * u, 6);
          g.beginPath();
          g.arc(r.left + 9 + (r.width - 18) * u, y, 10, 0, 7);
          g.fill();
        } else if (t === "INPUT" && /checkbox|radio/.test(e.type)) {
          g.strokeStyle = "#12324a";
          g.lineWidth = 2;
          g.strokeRect(r.left + 1, r.top + 1, r.width - 2, r.height - 2);
          g.fillStyle = "#12324a";
          if (e.checked) g.fillRect(r.left + 4, r.top + 4, r.width - 8, r.height - 8);
        } else if (/^(INPUT|TEXTAREA|SELECT)$/.test(t)) {
          g.font = s.fontWeight + " " + s.fontSize + " " + s.fontFamily;
          g.fillStyle = s.color;
          g.textBaseline = "middle";
          const v = t === "SELECT" ? (e.selectedOptions[0] || {}).text : e.value || e.placeholder;
          g.fillText(v || "", r.left + num(s.paddingLeft) + 4, r.top + (t === "TEXTAREA" ? 18 : r.height / 2), r.width - 12); // prettier-ignore
          g.restore();
          return;
        }
      }
      g.restore();
      const inner = !flat && s.overflow !== "visible" ? cut(box, [r.left, r.top, r.right, r.bottom]) : box;
      if (inner[2] <= inner[0] || inner[3] <= inner[1]) return;
      for (const n of e.childNodes)
        if (n.nodeType === 1) go(n, inner, a);
        else if (n.nodeType === 3) {
          g.save();
          g.beginPath();
          g.rect(inner[0], inner[1], inner[2] - inner[0], inner[3] - inner[1]);
          g.clip();
          words(n, s, inner, a);
          g.restore();
        }
    };
    go(root, [R.left, R.top, R.right, R.bottom], 1);
    return cv;
  };
  const spot = (root, x, y) => {
    const r = frame(root),
      p = [r.left + x * r.width, r.top + y * r.height],
      // (whatever else lies over it on the page is nothing to a hand that points at the panel)
      e = document.elementsFromPoint(...p).find(e => root.contains(e));
    return [e || null, ...p];
  };
  const LIVE =
    "button,a[href],input,select,textarea,summary,label,[role=tab],[role=button],[tabindex]:not([tabindex='-1'])";
  const over = (root, x, y) => {
    const e = spot(root, x, y)[0];
    return e && e.closest(LIVE);
  };
  const press = (root, x, y) => {
    const [e, px, py] = spot(root, x, y);
    if (!e) return false;
    const q = e.closest(LIVE) || e;
    if (q.tagName === "INPUT" && q.type === "range") {
      const r = q.getBoundingClientRect(),
        u = Math.max(0, Math.min(1, (px - r.left - 9) / (r.width - 18)));
      q.value = +q.min + u * (q.max - q.min);
    } else if (q.tagName === "SELECT") q.selectedIndex = (q.selectedIndex + 1) % q.options.length;
    else {
      // (some listen for the pointer and not for the click)
      const o = { bubbles: true, cancelable: true, clientX: px, clientY: py, button: 0, pointerId: 77, pointerType: "touch" }; // prettier-ignore
      e.dispatchEvent(new PointerEvent("pointerdown", o));
      e.dispatchEvent(new PointerEvent("pointerup", o));
      if (/^(INPUT|TEXTAREA)$/.test(q.tagName)) q.focus();
      e.dispatchEvent(new MouseEvent("click", o));
      return true;
    }
    for (const t of ["input", "change"]) q.dispatchEvent(new Event(t, { bubbles: true }));
    return true;
  };
  const roll = (root, x, y, by) => {
    for (let e = spot(root, x, y)[0] || root; e && root.contains(e); e = e.parentElement)
      if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return (e.scrollTop += by), true; // prettier-ignore
    return false;
  };
  return { paint, press, over, roll };
})();
