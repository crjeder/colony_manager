// 640x480 VGA canvas addressed in logical 320x240 units (K = 2), fixed 256-colour palette, mouse-only hotspots.
export const W = 320, H = 240, K = 2, CW = 6, CH = 8;
const hex = (...v) => "#" + v.map((x) => x.toString(16).padStart(2, "0")).join("");
// Like the VGA BIOS palette: the 16 EGA colours first (UI indices 0-15), then a 6x6x6 colour cube and 24 greys.
export const PAL = ["#000000", "#0000AA", "#00AA00", "#00AAAA", "#AA0000", "#AA00AA", "#AA5500", "#AAAAAA",
  "#555555", "#5555FF", "#55FF55", "#55FFFF", "#FF5555", "#FF55FF", "#FFFF55", "#FFFFFF",
  ...Array.from({ length: 216 }, (_, i) => hex(((i / 36) | 0) * 51, (((i / 6) | 0) % 6) * 51, (i % 6) * 51)),
  ...Array.from({ length: 24 }, (_, i) => hex(8 + i * 10, 8 + i * 10, 8 + i * 10))];

// No font data in the repo: glyphs are rasterised once from the system monospace font at native size and thresholded to 1-bit.
const glyphs = new Map();
function glyph(ch, color) {
  const key = ch + color;
  let g = glyphs.get(key);
  if (g) return g;
  g = document.createElement("canvas");
  g.width = CW * K; g.height = CH * K;
  const c = g.getContext("2d", { willReadFrequently: true });
  c.font = "bold 15px monospace";
  c.textBaseline = "alphabetic";
  c.fillStyle = "#fff";
  const t = ch === "0" ? "O" : ch; // slashed zero reads as B/D at this size
  c.fillText(t, Math.round((g.width - c.measureText(t).width) / 2), 13);
  const d = c.getImageData(0, 0, g.width, g.height);
  const [r, gg, b] = [1, 3, 5].map((i) => parseInt(PAL[color].slice(i, i + 2), 16));
  for (let i = 0; i < d.data.length; i += 4) {
    const on = d.data[i + 3] > 110;
    d.data[i] = r; d.data[i + 1] = gg; d.data[i + 2] = b; d.data[i + 3] = on ? 255 : 0;
  }
  c.putImageData(d, 0, 0);
  glyphs.set(key, g);
  return g;
}

export function createScreen(canvas) {
  canvas.width = W * K; canvas.height = H * K;
  const ctx = canvas.getContext("2d");
  ctx.scale(K, K);
  ctx.imageSmoothingEnabled = false;
  let hits = [];

  const fit = () => {
    const k = Math.max(1, Math.floor(Math.min(innerWidth / (W * K), innerHeight / (H * K))));
    canvas.style.width = W * K * k + "px";
    canvas.style.height = H * K * k + "px";
  };
  fit();
  addEventListener("resize", fit);

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) * W) / r.width), y = Math.floor(((e.clientY - r.top) * H) / r.height);
    return [...hits].reverse().find((h) => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h);
  };
  canvas.addEventListener("click", (e) => at(e)?.go?.());
  canvas.addEventListener("contextmenu", (e) => { e.preventDefault(); at(e)?.look?.(); });

  const s = {
    begin() { hits = []; },
    rect(x, y, w, h, c) { ctx.fillStyle = PAL[c]; ctx.fillRect(x, y, w, h); },
    box(x, y, w, h, fill, line) { s.rect(x, y, w, h, line); s.rect(x + 1, y + 1, w - 2, h - 2, fill); },
    // native-resolution bitmap at logical position
    img(c, x, y) { ctx.drawImage(c, Math.round(x * K) / K, Math.round(y * K) / K, c.width / K, c.height / K); },
    imgS(c, x, y, w, h) { ctx.drawImage(c, x, y, w, h); },
    text(str, x, y, c = 15) {
      for (let i = 0; i < str.length; i++) if (str[i] !== " ") ctx.drawImage(glyph(str[i], c), x + i * CW, y, CW, CH);
    },
    hot(x, y, w, h, go, look) { hits.push({ x, y, w, h, go, look }); },
    button(label, x, y, go, look, on = false) {
      const w = label.length * CW + 6;
      s.box(x, y, w, 11, on ? 9 : 8, 15);
      s.text(label, x + 3, y + 2);
      s.hot(x, y, w, 11, go, look);
      return w;
    },
    // word-wrapped text, returns the next free y
    para(str, x, y, cols, c = 15) {
      let line = "";
      for (const w of str.split(" ")) {
        if ((line + " " + w).trim().length > cols) { s.text(line, x, y, c); y += CH + 1; line = w; }
        else line = (line + " " + w).trim();
      }
      s.text(line, x, y, c);
      return y + CH + 1;
    },
    ctx,
  };
  return s;
}
