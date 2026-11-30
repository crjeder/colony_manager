// All art is painted at native 640x480 resolution with canvas primitives, then snapped to the fixed VGA palette.
import { PAL } from "./screen.js";

const RGB = PAL.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const cache = new Int16Array(32768).fill(-1);
export function near(r, g, b) {
  [r, g, b] = [r, g, b].map((v) => Math.max(0, Math.min(255, v | 0)));
  const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
  if (cache[key] >= 0) return cache[key];
  let best = 0, bd = Infinity;
  RGB.forEach(([R, G, B], i) => {
    const d = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2;
    if (d < bd) { bd = d; best = i; }
  });
  return (cache[key] = best);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
function vga(c, amp) {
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

function paint(w, h, fn, amp = 0) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  fn(c.getContext("2d"));
  return vga(c, amp);
}
function flip(src) {
  const c = document.createElement("canvas");
  c.width = src.width; c.height = src.height;
  const g = c.getContext("2d");
  g.scale(-1, 1);
  g.drawImage(src, -src.width, 0);
  return c;
}

const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const ell = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const poly = (g, pts, c, line) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = c; g.fill();
  if (line) { g.strokeStyle = line; g.lineWidth = 1.5; g.stroke(); }
};
const line = (g, pts, w, c) => {
  g.lineCap = g.lineJoin = "round"; g.lineWidth = w; g.strokeStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const label = (g, str, x, y, px, c) => { g.font = `bold ${px}px sans-serif`; g.fillStyle = c; g.textAlign = "center"; g.fillText(str, x, y); };
const vgrad = (g, y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };

let seed = 7;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);

// Animal room, 640x376 native = logical y 12..200. Local native y = (logical y - 12) * 2.
function room(g) {
  g.fillStyle = vgrad(g, 0, 276, "#d4e2c8", "#a9bf9f"); g.fillRect(0, 0, 640, 276);
  const glow = g.createRadialGradient(320, 0, 20, 320, 0, 380);
  glow.addColorStop(0, "rgba(255,255,225,0.5)"); glow.addColorStop(1, "rgba(255,255,225,0)");
  g.fillStyle = glow; g.fillRect(0, 0, 640, 276);
  // wainscot tiles
  box(g, 0, 156, 640, 114, "#dfe7dc");
  for (let y = 160; y < 270; y += 22) box(g, 0, y, 640, 1, "#a9b5a6");
  for (let y = 160, r = 0; y < 270; y += 22, r++) for (let x = (r % 2) * 11; x < 640; x += 22) box(g, x, y, 1, 22, "#a9b5a6");
  box(g, 0, 152, 640, 6, "#6f8f74"); box(g, 0, 152, 640, 1, "#9fc0a4");
  box(g, 0, 266, 640, 12, "#3e4c3f"); box(g, 0, 266, 640, 2, "#5e6e5f");
  // floor: checker lino in perspective
  const vx = 320, vy = -520, F = 376, B = 278, X = (xf, y) => vx + ((xf - vx) * (y - vy)) / (F - vy);
  const rows = 6, inv0 = 1 / (B - vy), inv1 = 1 / (F - vy), Y = (k) => vy + 1 / (inv0 + ((inv1 - inv0) * k) / rows);
  for (let k = 0; k < rows; k++)
    for (let j = -8; j < 18; j++) {
      const a = -192 + j * 64, b = a + 64, y0 = Y(k), y1 = Y(k + 1);
      poly(g, [[X(a, y0), y0], [X(b, y0), y0], [X(b, y1), y1], [X(a, y1), y1]], (j + k) % 2 ? "#cccc99" : "#999966");
    }
  const sheen = g.createRadialGradient(320, 340, 10, 320, 340, 260);
  sheen.addColorStop(0, "rgba(255,255,240,0.28)"); sheen.addColorStop(1, "rgba(255,255,240,0)");
  g.fillStyle = sheen; g.fillRect(0, 278, 640, 98);
  ell(g, 320, 286, 150, 9, "rgba(40,40,30,0.35)");
  ell(g, 76, 294, 72, 7, "rgba(40,40,30,0.35)");
  // fluorescent lamp
  box(g, 196, 0, 248, 12, "#7d8288"); box(g, 200, 0, 240, 9, "#eeeeee");
  box(g, 206, 3, 228, 3, "#ffffe8");

  // goal board: logical x 6..68, y 20..74
  box(g, 12, 16, 126, 110, "#6e4220"); box(g, 14, 18, 122, 106, "#8a5a2e");
  box(g, 17, 21, 116, 100, "#b98a52");
  for (let i = 0; i < 500; i++) box(g, 17 + rnd() * 114, 21 + rnd() * 98, 2, 1, rnd() < 0.5 ? "#9c7040" : "#cfa068");
  box(g, 22, 25, 84, 96, "#7d6a52"); box(g, 20, 22, 84, 96, "#f6f4ea");
  box(g, 110, 30, 20, 20, "#f2e66a"); box(g, 112, 56, 18, 22, "#9ad0e8");
  line(g, [[114, 36], [126, 36]], 1, "#806020"); line(g, [[114, 41], [124, 41]], 1, "#806020");
  for (const [x, y] of [[62, 24], [120, 32], [121, 58]]) ell(g, x, y, 3, 3, "#d02020");

  // desk with laptop and mug: top at logical y 118
  box(g, 16, 222, 8, 72, "#5e4128"); box(g, 128, 222, 8, 72, "#5e4128");
  box(g, 92, 222, 44, 42, "#7a5636"); box(g, 92, 222, 44, 2, "#5e4128");
  box(g, 108, 240, 12, 3, "#c8c8c8");
  box(g, 10, 210, 132, 12, "#8f6c48"); box(g, 10, 210, 132, 3, "#b08a62"); box(g, 10, 220, 132, 2, "#5e4128");
  poly(g, [[36, 210], [94, 210], [90, 203], [40, 203]], "#9aa0a8", "#50545a");
  box(g, 42, 166, 46, 38, "#3a3e44"); box(g, 45, 169, 40, 31, "#1c3858");
  for (let i = 0; i < 6; i++) box(g, 48, 172 + i * 5, 10 + ((i * 7) % 22), 2, i ? "#58d8e0" : "#f0f070");
  ell(g, 112, 200, 7, 3, "#f0f0f0"); box(g, 105, 200, 14, 10, "#f0f0f0"); ell(g, 112, 210, 7, 2, "#c8c8c8");
  line(g, [[119, 202], [123, 203], [123, 207], [119, 208]], 2, "#d0d0d0");
  box(g, 108, 203, 3, 3, "#202020");

  // poster "FLY LIKE A FLY": logical x 232..262
  box(g, 466, 38, 62, 84, "#f4f0e4"); box(g, 466, 38, 62, 2, "#c8c0a8");
  ell(g, 488, 66, 11, 6, "#b8e0f8"); ell(g, 506, 66, 11, 6, "#b8e0f8");
  ell(g, 497, 74, 6, 12, "#3a3028"); ell(g, 497, 61, 6, 5, "#3a3028");
  ell(g, 493, 59, 2.5, 2.5, "#d02020"); ell(g, 501, 59, 2.5, 2.5, "#d02020");
  for (const s of [-1, 1]) line(g, [[497 + s * 5, 72], [497 + s * 13, 80], [497 + s * 15, 90]], 1.5, "#3a3028");
  label(g, "FLY LIKE", 497, 104, 10, "#1c3858"); label(g, "A FLY", 497, 116, 10, "#c02020");
  for (const x of [466, 520]) box(g, x, 36, 8, 5, "#e8e0a0");

  // clock and door to the Lab: logical x 266..308, y 50..151
  ell(g, 574, 40, 17, 17, "#30343a"); ell(g, 574, 40, 14, 14, "#f8f8f0");
  line(g, [[574, 40], [574, 30]], 2, "#202020"); line(g, [[574, 40], [581, 43]], 2, "#202020");
  box(g, 530, 74, 88, 204, "#4c5058"); box(g, 538, 82, 72, 196, "#c9c1a8");
  box(g, 538, 82, 4, 196, "#ddd6c0"); box(g, 606, 82, 4, 196, "#a39a82");
  box(g, 556, 98, 36, 50, "#5a5e64"); box(g, 558, 100, 32, 46, "#2c4058");
  for (let i = 1; i < 4; i++) { box(g, 558 + i * 8, 100, 1, 46, "#5a6c80"); box(g, 558, 100 + i * 11.5, 32, 1, "#5a6c80"); }
  poly(g, [[562, 140], [584, 104], [588, 104], [566, 140]], "#6a86a4");
  box(g, 562, 160, 24, 12, "#f8f8f8"); label(g, "LAB", 574, 170, 9, "#202020");
  box(g, 542, 176, 6, 10, "#8a8e94"); box(g, 542, 178, 16, 4, "#d8dce0");
  box(g, 538, 248, 72, 30, "#a8acb2"); box(g, 538, 248, 72, 2, "#e0e4e8");
  box(g, 622, 222, 10, 44, "#c01818"); box(g, 622, 222, 3, 44, "#e85050"); box(g, 624, 214, 6, 8, "#303030");

  // steel rack: posts logical x 92..228, shelves at logical y 36, 122, 145
  for (const x of [198, 440]) box(g, x, 36, 4, 236, "#7c8288");
  const shelf = (y) => {
    poly(g, [[184, y], [456, y], [444, y - 10], [196, y - 10]], "#9aa1a8");
    for (let x = 200; x < 444; x += 8) box(g, x, y - 9, 1, 9, "#bcc2c8");
    box(g, 184, y, 272, 6, "#c4c9ce"); box(g, 184, y, 272, 1, "#f4f6f8"); box(g, 184, y + 5, 272, 1, "#6c7278");
  };
  // top shelf stock
  box(g, 210, 14, 56, 30, "#d8c49a"); box(g, 210, 14, 56, 4, "#b8a47a"); label(g, "PLUGS", 238, 34, 10, "#5a3a1a");
  for (let i = 0; i < 5; i++) { box(g, 300 + i * 14, 18, 10, 26, "#d6eef0"); box(g, 302 + i * 14, 14, 6, 5, "#f2efe6"); }
  box(g, 386, 30, 50, 14, "#f6f4ea"); box(g, 388, 26, 46, 4, "#e6e4da");
  shelf(48); shelf(222); shelf(268);
  // bottom shelf stock
  box(g, 206, 232, 46, 36, "#e8e0c8"); box(g, 206, 232, 46, 4, "#c8bea0"); label(g, "FLY FOOD", 229, 254, 8, "#a02020");
  box(g, 382, 244, 58, 24, "#3060a0"); box(g, 382, 244, 58, 3, "#5080c0");
  for (let i = 0; i < 4; i++) box(g, 386 + i * 13, 234, 10, 12, "#d6eef0");
  for (const x of [184, 450]) { box(g, x, 40, 6, 248, "#b4bac0"); box(g, x, 40, 2, 248, "#eef2f4"); box(g, x + 5, 40, 1, 248, "#6c7278"); box(g, x - 1, 286, 8, 4, "#3a3e44"); }
}

// Fly bottle overlay: 80x152 native (logical 40x76). Plug on top, glass edges; interior is drawn by the UI.
function bottle(g) {
  box(g, 20, 0, 40, 20, "#f2efe6"); box(g, 20, 0, 40, 3, "#ffffff"); box(g, 56, 0, 4, 20, "#cfcabe");
  for (let i = 0; i < 18; i++) box(g, 22 + rnd() * 34, 3 + rnd() * 15, 2, 1, "#d8d2c4");
  box(g, 0, 16, 80, 3, "#7a9aa8"); box(g, 2, 16, 76, 1, "#e8f8ff");
  box(g, 0, 16, 2, 136, "#7a9aa8"); box(g, 2, 16, 2, 136, "#e8f8ff");
  box(g, 78, 16, 2, 136, "#7a9aa8"); box(g, 76, 16, 2, 136, "#b8d4dc");
  box(g, 0, 148, 80, 4, "#7a9aa8"); box(g, 2, 147, 76, 1, "#e8f8ff");
  box(g, 8, 26, 3, 60, "#ffffff"); box(g, 8, 92, 3, 14, "#ffffff"); box(g, 13, 26, 1, 40, "#ffffff");
}

const SKIN = "#f0c8a0", SKIN2 = "#d4a07c", HAIR = "#121216", HAIR2 = "#3a3c4c";
// Player: sporty keeper, lab coat, black ponytail. Side view facing right, 48x160 native. pose 0 stand, 1 and 2 walk.
function keeper(g, pose) {
  const legs = [
    [[23, 124], [22, 152], [26, 124], [27, 152]],
    [[19, 124], [11, 150], [31, 122], [37, 152]],
    [[30, 122], [35, 150], [20, 124], [14, 152]],
  ][pose];
  const shoe = (x, y) => { ell(g, x + 3, y + 2, 7, 3.5, "#f6f6f6"); box(g, x - 4, y + 4, 14, 2, "#707070"); box(g, x + 1, y, 5, 2, "#e03030"); };
  line(g, [[23, 92], legs[0], legs[1]], 7, "#1c2236"); shoe(...legs[1]);
  line(g, [[25, 92], legs[2], legs[3]], 7, "#2e3858"); shoe(...legs[3]);
  const arm = [[[26, 62], [27, 82]], [[20, 60], [15, 78]], [[31, 60], [37, 76]]][pose];
  const back = [[[24, 62], [24, 80]], [[30, 60], [35, 76]], [[19, 60], [14, 78]]][pose];
  line(g, [[23, 38], ...back], 7, "#aeb4ba"); ell(g, ...back[1], 3, 3, SKIN2);
  poly(g, [[17, 34], [31, 33], [34, 40], [35, 70], [38, 104], [13, 104], [15, 70], [16, 44]], "#f4f4f4", "#848c96");
  poly(g, [[16, 40], [21, 36], [20, 103], [14, 103], [15, 70]], "#cfd4d8");
  poly(g, [[30, 36], [34, 41], [34, 66], [31, 68]], "#18a8a8");
  line(g, [[31, 40], [35, 103]], 1, "#848c96");
  line(g, [[18, 82], [26, 82]], 1, "#848c96");
  poly(g, [[27, 33], [33, 37], [29, 46]], "#ffffff", "#848c96");
  box(g, 24, 25, 6, 10, SKIN2);
  ell(g, 27, 18, 8, 10, SKIN);
  poly(g, [[34, 15], [38, 21], [34, 22]], SKIN);
  box(g, 31, 16, 2, 2, "#202028"); box(g, 30, 13, 4, 1, HAIR);
  box(g, 32, 25, 3, 1, "#b05050");
  ell(g, 24, 19, 2, 3, SKIN2);
  const tip = [9, 5, 11][pose];
  poly(g, [[19, 10], [12, 13], [tip - 2, 24], [tip, 38], [tip + 4, 30], [15, 20], [19, 17]], HAIR);
  ell(g, 25, 13, 9, 6, HAIR); poly(g, [[16, 12], [19, 24], [22, 22], [22, 9]], HAIR);
  line(g, [[21, 9], [29, 8]], 1, HAIR2);
  box(g, 17, 12, 3, 4, "#18a8a8");
  line(g, [[23, 38], ...arm], 9, "#848c96"); line(g, [[23, 38], ...arm], 7, "#f4f4f4"); ell(g, ...arm[1], 3, 3, SKIN);
}

// Lazy Co-Worker asleep against the rack: 96x88 native, front view.
function coworker(g) {
  const SK = SKIN, SK2 = SKIN2, HR = "#5a3a22", SH = "#3a6ea8", SH2 = "#2a5284";
  for (const [hx, fx] of [[36, 20], [60, 76]]) {
    line(g, [[hx, 72], [fx, 82]], 9, SK2);
    ell(g, fx, 83, 6, 3.5, "#f4f4f4"); box(g, fx - 6, 85, 12, 2, "#6a4020");
  }
  line(g, [[24, 40], [18, 54], [14, 74]], 10, SK); line(g, [[72, 40], [78, 54], [82, 74]], 10, SK);
  ell(g, 14, 76, 5, 4, SK2); ell(g, 82, 76, 5, 4, SK2);
  ell(g, 48, 52, 29, 23, SH); ell(g, 56, 58, 18, 15, SH2); ell(g, 48, 50, 26, 19, SH);
  line(g, [[24, 40], [19, 50]], 11, SH); line(g, [[72, 40], [77, 50]], 11, SH);
  ell(g, 48, 70, 15, 5, SK);
  poly(g, [[50, 40], [42, 52], [48, 52], [44, 62], [56, 48], [49, 48], [54, 40]], "#f0d040");
  ell(g, 48, 76, 27, 8, "#a8946a"); line(g, [[48, 70], [48, 82]], 1, "#7c6a48");
  g.save(); g.translate(52, 22); g.rotate(0.3);
  line(g, [[-11, 2], [-15, 22], [-13, 30]], 4, HR);
  ell(g, -11, 1, 4, 8, HR); ell(g, 11, 1, 4, 8, HR);
  ell(g, 0, 0, 12, 14, SK); ell(g, -3, -9, 5, 3, "#f8d4b8");
  ell(g, 0, 9, 12, 8.5, HR); ell(g, 0, 8, 3, 2.2, "#401818");
  ell(g, 0, 2.5, 2.2, 2, SK2);
  g.lineWidth = 1.5; g.strokeStyle = "#1a1a1a"; g.strokeRect(-9.5, -4, 7.5, 5); g.strokeRect(2, -4, 7.5, 5);
  line(g, [[-2, -2], [2, -2]], 1, "#1a1a1a");
  line(g, [[-8, -1], [-4, -1]], 1, "#3a2020"); line(g, [[4, -1], [8, -1]], 1, "#3a2020");
  g.restore();
}

const stand = paint(48, 160, (g) => keeper(g, 0)), walk1 = paint(48, 160, (g) => keeper(g, 1)), walk2 = paint(48, 160, (g) => keeper(g, 2));
export const ART = {
  room: paint(640, 376, room, 24),
  bottle: paint(80, 152, bottle),
  coworker: paint(96, 88, coworker),
  keeper: { 1: [stand, walk1, walk2], [-1]: [stand, walk1, walk2].map(flip) },
};
export const COL = { glass: near(196, 226, 222), medium: near(214, 170, 82), dried: near(112, 76, 40) };
