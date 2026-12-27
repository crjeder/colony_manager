// Shared painting kit: the fixed 256-colour VGA palette, the bitmap font, and helpers that paint at native 640x480
// resolution and snap to the palette. Every pixel in the game goes through here, so all art shares one look.

// ---------- palette: 16 UI colours, then 15 material ramps of 16 shades, quantised to the VGA DAC's 6 bits per channel ----------
const UI = ["#08080c", "#202c50", "#2c7c3c", "#2c8c94", "#a82420", "#8c3c88", "#a0642c", "#b4b8c4",
  "#646c84", "#3c64a4", "#7cd06c", "#8cd8e0", "#f88068", "#f09cc8", "#f8dc78", "#fcf8e8"];
const RAMPS = [
  ["#08080c", "#64646c", "#fcfcfc"], // grey
  ["#0c1420", "#4c6478", "#a4b8c8", "#f0f8fc"], // steel
  ["#2c241c", "#8c7c64", "#d0c0a0", "#fcf4dc"], // plaster
  ["#1c0c04", "#6c3c18", "#b0743c", "#e8bc7c"], // wood
  ["#2c1c0c", "#8c6434", "#cca468", "#f4dca8"], // tan
  ["#3c1810", "#a85c3c", "#e8a878", "#fce0c0"], // skin
  ["#200408", "#8c1418", "#d83c2c", "#fca088"], // red
  ["#301c00", "#a86808", "#f0b428", "#fcf0a0"], // gold
  ["#081810", "#2c5840", "#78a080", "#dcecd0"], // institution green
  ["#0c1c04", "#3c6c14", "#8cbc34", "#e0f48c"], // leaf
  ["#041c20", "#0c6068", "#3cb0a8", "#c0f4e4"], // teal
  ["#04082c", "#1c3c8c", "#4c84d8", "#bcdcfc"], // blue
  ["#080414", "#281c4c", "#5c4c8c", "#b0a0d0"], // night
  ["#280818", "#8c2c54", "#e07894", "#fcd0d4"], // pink
  ["#040408", "#1c1c28", "#383844", "#585c68"], // shadow
];
const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dac = (v) => Math.round((Math.round((v * 63) / 255) * 255) / 63);
const ramp = (keys) => Array.from({ length: 16 }, (_, i) => {
  const p = (i / 15) * (keys.length - 1), k = Math.min(keys.length - 2, p | 0), a = parse(keys[k]), b = parse(keys[k + 1]);
  return a.map((v, c) => v + (b[c] - v) * (p - k));
});
const RGB = [...UI.map(parse), ...RAMPS.flatMap(ramp)].map((c) => c.map(dac));
export const PAL = RGB.map((c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""));

const cache = new Int16Array(32768).fill(-1);
export function near(r, g, b) {
  [r, g, b] = [r, g, b].map((v) => Math.max(0, Math.min(255, v | 0)));
  const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
  if (cache[key] >= 0) return cache[key];
  let best = 0, bd = Infinity;
  for (let i = 0; i < 256; i++) {
    const [R, G, B] = RGB[i], d = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return (cache[key] = best);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
export function vga(c, amp) {
  const x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 128) { p[i + 3] = 0; continue; }
    const px = (i >> 2) % c.width, py = ((i >> 2) / c.width) | 0, o = amp * BAYER[((py & 3) << 2) | (px & 3)];
    const [r, g, b] = RGB[near(p[i] + o, p[i + 1] + o, p[i + 2] + o)];
    p[i] = r; p[i + 1] = g; p[i + 2] = b; p[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}

// ---------- canvases ----------
let seed = 7;
export const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
export function canvas(w, h, fn) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  fn(g);
  return c;
}
export const paint = (w, h, fn, amp = 0) => { seed = 7; return vga(canvas(w, h, fn), amp); };
// Sprites get one dark outline, so people, animals and containers read the same against any backdrop.
export function sprite(w, h, fn, ink = "#1c1820") {
  const c = paint(w, h, fn), sil = canvas(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = ink; g.fillRect(0, 0, w, h); });
  return paint(w, h, (g) => { for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(sil, x, y); g.drawImage(c, 0, 0); });
}
export const flip = (src) => canvas(src.width, src.height, (g) => { g.scale(-1, 1); g.drawImage(src, -src.width, 0); });
// Paint an object on its own layer, then drop it into the scene with one soft shadow (light comes from top left).
export function layer(g, fn, d = 7, a = 0.45) {
  const c = canvas(g.canvas.width, g.canvas.height, fn);
  g.save();
  g.shadowColor = `rgba(16,10,30,${a})`; g.shadowOffsetX = d; g.shadowOffsetY = d * 0.8; g.shadowBlur = d;
  g.drawImage(c, 0, 0);
  g.restore();
}

// ---------- shapes ----------
export const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const ell = (g, x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
export const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
export const poly = (g, pts, c) => { path(g, pts); g.closePath(); g.fillStyle = c; g.fill(); };
export const line = (g, pts, w, c) => { g.lineCap = g.lineJoin = "round"; g.lineWidth = w; g.strokeStyle = c; path(g, pts); g.stroke(); };
export const round = (g, x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); };
const stops = (gr, cs) => { cs.forEach((c, i) => gr.addColorStop(i / (cs.length - 1), c)); return gr; };
export const vgrad = (g, y0, y1, ...cs) => stops(g.createLinearGradient(0, y0, 0, y1), cs);
export const hgrad = (g, x0, x1, ...cs) => stops(g.createLinearGradient(x0, 0, x1, 0), cs);
export const rgrad = (g, x, y, r, ...cs) => stops(g.createRadialGradient(x, y, 0, x, y, r), cs);
// Raised panel: lit top left edge, shaded bottom right edge.
export function panel(g, x, y, w, h, fill, hi = "rgba(255,255,255,0.45)", lo = "rgba(0,0,0,0.4)", t = 2) {
  box(g, x, y, w, h, fill);
  box(g, x, y, w, t, hi); box(g, x, y, t, h, hi);
  box(g, x, y + h - t, w, t, lo); box(g, x + w - t, y, t, h, lo);
}
export function wood(g, x, y, w, h, a = "#b0743c", b = "#6c3c18", vert = false) {
  box(g, x, y, w, h, vert ? hgrad(g, x, x + w, a, b) : vgrad(g, y, y + h, a, b));
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const n = (vert ? w : h) / 2.5;
  for (let i = 0; i < n; i++) {
    const c = rnd() < 0.6 ? "rgba(40,16,4,0.28)" : "rgba(255,214,150,0.2)", o = rnd() * (vert ? w : h), q = rnd() * 3;
    line(g, vert ? [[x + o, y], [x + o + q, y + h / 2], [x + o, y + h]] : [[x, y + o], [x + w / 2, y + o + q], [x + w, y + o]], 1, c);
  }
  g.restore();
}

// ---------- font: public-domain style 5x7 ASCII, one byte per column, bit 0 on top, bit 7 = descender ----------
const GLYPHS = (
  "000000000000005f00000007000700147f147f14242a7f2a12231308646236495620500000070000001c2241000041221c002a1c7f1c2a08083e08080080600000" +
  "0808080808000060600020100804023e41413e0000427f4000625149494622414949361814127f1027454545393c4a49493001710905033649494936064949291e" +
  "0000363600008076360008142241001414141414004122140802015909063e415d551e7e0909097e7f494949363e414141227f4141413e7f494949417f09090901" +
  "3e4149497a7f0808087f00417f41002040413f017f081422417f404040407f0204027f7f0408107f3e4141413e7f090909063e4151215e7f091929462649494932" +
  "01017f01013f4040403f1f2040201f3f4038403f631408146307087008076151494543007f41410002040810200041417f00040201020440404040400001020400" +
  "20545454787f484444383844444420384444487f3854545418087e09010218a4a4a47c7f0804047800447d40004080847d007f1028440000417f40007c04180478" +
  "7c080404783844444438fc2424241818242418fc7c080404084854545420043f4440203c4040207c1c2040201c3c4030403c44281028441ca0a0a07c4464544c44" +
  "000836410000007f000000413608000201020402"
).match(/../g).map((h) => parseInt(h, 16));

// Scale2x: doubles a 1-bit shape and rounds its diagonals, so one small font serves signs (1x), text (2x) and logos (8x).
function scale2x(m) {
  const h = m.length, w = m[0].length, at = (y, x) => (y >= 0 && y < h && x >= 0 && x < w ? m[y][x] : 0);
  const out = Array.from({ length: h * 2 }, () => new Array(w * 2).fill(0));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = m[y][x], a = at(y - 1, x), b = at(y, x + 1), c = at(y, x - 1), d = at(y + 1, x);
    out[2 * y][2 * x] = c === a && c !== d && a !== b ? a : p;
    out[2 * y][2 * x + 1] = a === b && a !== c && b !== d ? b : p;
    out[2 * y + 1][2 * x] = d === c && d !== b && c !== a ? c : p;
    out[2 * y + 1][2 * x + 1] = b === d && b !== a && d !== c ? d : p;
  }
  return out;
}
const masks = new Map();
export function mask(ch, n) { // n doublings of the 6x8 cell
  const key = ch + n;
  if (!masks.has(key)) {
    const k = (ch.charCodeAt(0) - 32) * 5;
    const m = n ? scale2x(mask(ch, n - 1)) : Array.from({ length: 8 }, (_, y) => [0, 1, 2, 3, 4, 5].map((x) => (x < 5 ? (GLYPHS[k + x] >> y) & 1 : 0)));
    // Scale2x rounds every corner; stems of these letters stay square (D is not O, 5 is not S)
    if (n && "BDEFPR5".includes(ch)) m[0][0] = m[0][1] = m[1][0] = 1;
    if (n && "BDEL".includes(ch)) { const y = 7 * (1 << n) - 1; m[y][0] = m[y][1] = m[y - 1][0] = 1; }
    masks.set(key, m);
  }
  return masks.get(key);
}
// Text inside artwork: x is the centre, n the number of doublings.
export function sign(g, str, x, y, c, n = 0) {
  const u = 6 << n, x0 = Math.round(x - (str.length * u - (1 << n)) / 2);
  g.fillStyle = c;
  [...str].forEach((ch, i) => mask(ch, n).forEach((row, j) => row.forEach((on, k) => on && g.fillRect(x0 + i * u + k, y + j, 1, 1))));
}
