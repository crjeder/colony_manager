// 640x480 VGA canvas addressed in logical 320x240 units (K = 2), mouse-only hotspots. Colours are palette indices.
import { PAL, mask, canvas } from "./paint.js";
import { pointer } from "./sprites.js";
export { PAL };
export const W = 320, H = 240, K = 2, CW = 6, CH = 8;

const glyphs = new Map();
function glyph(ch, color, n = 1) { // n: 1 = normal text, 0 = half size for signs in the scene
  const key = ch + color + ":" + n;
  if (!glyphs.has(key)) glyphs.set(key, canvas(CW << n, CH << n, (g) => {
    g.fillStyle = PAL[color];
    mask(ch, n).forEach((row, y) => row.forEach((on, x) => on && g.fillRect(x, y, 1, 1)));
  }));
  return glyphs.get(key);
}

export function wrap(str, cols) {
  const out = [];
  let l = "";
  for (const w of str.split(" ")) {
    if (l && (l + " " + w).length > cols) { out.push(l); l = w; } else l = l ? l + " " + w : w;
  }
  return [...out, l];
}

export function createScreen(el) {
  el.width = W * K; el.height = H * K;
  const ctx = el.getContext("2d");
  ctx.scale(K, K);
  ctx.imageSmoothingEnabled = false;
  let hits = [], cursors = {}, mouse = null, shown = "";

  // integer upscale in device pixels, so pixels stay square and sharp on scaled displays too
  const fit = () => {
    const d = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min((innerWidth * d) / (W * K), (innerHeight * d) / (H * K)))) / d;
    el.style.width = W * K * k + "px";
    el.style.height = H * K * k + "px";
    const c = Math.max(1, Math.round(k * 1.5));
    cursors = { arrow: pointer("arrow", c), hand: pointer("hand", c), eye: pointer("eye", c) };
    shown = "";
  };
  fit();
  addEventListener("resize", fit);

  const pos = (e) => {
    const r = el.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) * W) / r.width), Math.floor(((e.clientY - r.top) * H) / r.height)];
  };
  const at = (p) => p && hits.findLast((h) => p[0] >= h.x && p[0] < h.x + h.w && p[1] >= h.y && p[1] < h.y + h.h);
  el.addEventListener("click", (e) => { const p = pos(e); at(p)?.go?.(...p); });
  el.addEventListener("contextmenu", (e) => { e.preventDefault(); at(pos(e))?.look?.(); });
  el.addEventListener("mousemove", (e) => { mouse = pos(e); });
  el.addEventListener("mouseleave", () => { mouse = null; });

  const s = {
    begin() { hits = []; },
    // the pointer tells what a click does: hand = Do, eye = Look only; floor clicks keep the arrow
    end() { const h = at(mouse), c = h?.go && !h.quiet ? "hand" : h?.look ? "eye" : "arrow"; if (c !== shown) { shown = c; el.style.cursor = cursors[c]; } },
    over(x, y, w, h) { return !!mouse && mouse[0] >= x && mouse[0] < x + w && mouse[1] >= y && mouse[1] < y + h; },
    rect(x, y, w, h, c) { ctx.fillStyle = PAL[c]; ctx.fillRect(x, y, w, h); },
    box(x, y, w, h, fill, line) { s.rect(x, y, w, h, line); s.rect(x + 1, y + 1, w - 2, h - 2, fill); },
    // raised (or sunken) panel with a dark rim and one native pixel of bevel
    panel(x, y, w, h, fill, sunk = false) {
      s.rect(x, y, w, h, 0);
      s.rect(x + 0.5, y + 0.5, w - 1, h - 1, sunk ? 0 : 7);
      s.rect(x + 1, y + 1, w - 1.5, h - 1.5, sunk ? 8 : 0);
      s.rect(x + 1, y + 1, w - 2, h - 2, fill);
    },
    // bitmap at its native resolution, or its bottom h native rows only
    img(c, x, y, h = c.height) { ctx.drawImage(c, 0, c.height - h, c.width, h, Math.round(x * K) / K, Math.round(y * K) / K, c.width / K, h / K); },
    text(str, x, y, c = 15) { for (let i = 0; i < str.length; i++) if (str[i] !== " ") ctx.drawImage(glyph(str[i], c), x + i * CW, y, CW, CH); },
    shadowText(str, x, y, c = 15) { s.text(str, x + 0.5, y + 0.5, 0); s.text(str, x, y, c); },
    small(str, x, y, c = 15) { [...str].forEach((ch, i) => ctx.drawImage(glyph(ch, c, 0), x + (i * CW) / 2, y, CW / 2, CH / 2)); },
    hot(x, y, w, h, go, look, quiet = false) { hits.push({ x, y, w, h, go, look, quiet }); },
    button(label, x, y, go, look, on = false) {
      const w = label.length * CW + 7, hov = s.over(x, y, w, 11);
      s.panel(x, y, w, 11, on || hov ? 9 : 8);
      s.shadowText(label, x + 4, y + 2, on ? 14 : 15);
      s.hot(x, y, w, 11, go, look);
      return w;
    },
    icon(img, label, x, y, go, look, on = false) {
      const w = 14 + label.length * CW;
      s.panel(x, y, w, 12, on || s.over(x, y, w, 12) ? 9 : 8);
      s.img(img, x + 2, y + 1.5);
      s.shadowText(label, x + 12, y + 2, 14);
      s.hot(x, y, w, 12, go, look);
      return w;
    },
    // word-wrapped text, returns the next free y
    para(str, x, y, cols, c = 15) { for (const l of wrap(str, cols)) { s.text(l, x, y, c); y += CH + 1; } return y; },
    ctx,
  };
  return s;
}
