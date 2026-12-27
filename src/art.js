// Backdrops. Each is 640x376 native = logical y 12..200, so local native y = (logical y - 12) * 2. Floor line at y 278.
import { near, rnd, paint, layer, box, ell, poly, line, round, vgrad, hgrad, rgrad, panel, wood, sign } from "./paint.js";
import { makeSprites, logo } from "./sprites.js";

const mottle = (g, x, y, w, h, n) => { for (let i = 0; i < n; i++) { const r = 8 + rnd() * 34; ell(g, x + rnd() * w, y + rnd() * h, r, r * 0.6, rnd() < 0.5 ? "rgba(255,255,240,0.05)" : "rgba(30,20,40,0.05)"); } };

// ---------- shared shell: plaster, dado, floor, ceiling lamp ----------
function shell(g, th) {
  box(g, 0, 0, 640, 160, vgrad(g, 0, 160, ...th.wall)); mottle(g, 0, 0, 640, 156, 160);
  if (th.panels) {
    wood(g, 0, 160, 640, 110, "#a86c38", "#5c3214", true);
    for (let x = -14; x < 640; x += 58) { box(g, x, 160, 3, 108, "rgba(30,10,0,0.55)"); box(g, x + 3, 160, 1, 108, "rgba(255,220,160,0.35)"); panel(g, x + 11, 174, 40, 82, "rgba(60,24,6,0.22)", "rgba(30,10,0,0.5)", "rgba(255,214,150,0.35)"); }
  } else {
    box(g, 0, 160, 640, 108, th.grout);
    for (let y = 161, r = 0; y < 266; y += 15, r++) for (let x = r % 2 ? -14 : 0; x < 640; x += 28) {
      const q = rnd(); box(g, x, y, 27, 14, q < 0.12 ? th.tile[2] : q < 0.5 ? th.tile[1] : th.tile[0]);
      box(g, x, y, 27, 1, "rgba(255,255,255,0.75)"); box(g, x, y, 1, 14, "rgba(255,255,255,0.5)"); box(g, x, y + 13, 27, 1, "rgba(20,40,40,0.28)"); box(g, x + 4, y + 3, 7, 1, "rgba(255,255,255,0.6)");
    }
  }
  box(g, 0, 160, 640, 108, vgrad(g, 160, 268, "rgba(16,10,40,0)", "rgba(16,10,40,0.3)"));
  box(g, 0, 152, 640, 9, vgrad(g, 152, 161, ...th.rail)); box(g, 0, 161, 640, 4, "rgba(16,10,30,0.35)");
  box(g, 0, 264, 640, 14, vgrad(g, 264, 278, ...th.skirt)); box(g, 0, 264, 640, 1, "rgba(255,255,255,0.4)");
  // floor tiles in perspective
  const vx = 320, vy = -420, F = 376, B = 278, X = (xf, y) => vx + ((xf - vx) * (y - vy)) / (F - vy);
  const rows = 6, i0 = 1 / (B - vy), i1 = 1 / (F - vy), Y = (k) => vy + 1 / (i0 + ((i1 - i0) * k) / rows);
  box(g, 0, B, 640, 98, th.floor[0]);
  for (let k = 0; k < rows; k++) for (let j = -4; j < 15; j++) {
    const a = -64 + j * 64, y0 = Y(k), y1 = Y(k + 1), q = [[X(a, y0), y0], [X(a + 64, y0), y0], [X(a + 64, y1), y1], [X(a, y1), y1]];
    poly(g, q, th.floor[(j + k) & 1]); poly(g, q, `rgba(${rnd() < 0.5 ? "255,255,230" : "20,10,40"},${rnd() * 0.1})`);
    line(g, [q[3], q[0], q[1]], 1, "rgba(16,10,30,0.22)");
  }
  box(g, 0, B, 640, 26, vgrad(g, B, B + 26, "rgba(16,10,30,0.5)", "rgba(16,10,30,0)"));
  g.save(); g.translate(320, 334); g.scale(1, 0.22); g.fillStyle = rgrad(g, 0, 0, 250, "rgba(255,255,230,0.4)", "rgba(255,255,230,0)"); g.fillRect(-320, -200, 640, 400); g.restore();
  // ceiling lamp
  box(g, 0, 0, 640, 20, vgrad(g, 0, 20, "rgba(16,10,30,0.4)", "rgba(16,10,30,0)"));
  layer(g, (q) => { poly(q, [[206, 0], [434, 0], [444, 11], [196, 11]], vgrad(q, 0, 11, "#646c84", "#b4b8c4")); box(q, 204, 7, 232, 5, "#fcfce8"); }, 4, 0.3);
}
// One light for every room: a warm pool under the lamp, corners falling into cool shadow.
function light(g, glow) {
  g.save();
  g.globalCompositeOperation = "soft-light";
  g.fillStyle = rgrad(g, 320, 0, 400, glow, "rgba(255,255,230,0)"); g.fillRect(0, 0, 640, 376);
  g.globalCompositeOperation = "multiply";
  g.fillStyle = rgrad(g, 320, 170, 420, "#ffffff", "#ffffff", "#dcd4e4", "#8c84ac"); g.fillRect(0, 0, 640, 376);
  g.restore();
}
const contact = (g, x, w, y = 286) => ell(g, x + w / 2, y, w / 2 + 8, 7, "rgba(16,10,30,0.42)");

// ---------- shared props ----------
// Goal board: logical x 6..69, y 20..74. The UI writes on the paper (logical x 9..56).
function board(g) {
  layer(g, (q) => {
    wood(q, 12, 16, 128, 110, "#b0743c", "#6c3c18"); panel(q, 12, 16, 128, 110, "rgba(0,0,0,0)");
    box(q, 18, 22, 116, 98, "#c08c50"); for (let i = 0; i < 700; i++) box(q, 18 + rnd() * 114, 22 + rnd() * 97, 2, 1, rnd() < 0.5 ? "#9c6c38" : "#d8ac70");
    box(q, 18, 22, 116, 3, "rgba(30,10,0,0.4)"); box(q, 18, 22, 3, 98, "rgba(30,10,0,0.4)");
  });
  layer(g, (q) => { poly(q, [[19, 27], [112, 25], [113, 116], [20, 118]], "#fcf8e8"); poly(q, [[100, 117], [113, 104], [113, 116]], "#c8bca4"); for (let y = 50; y < 114; y += 20) line(q, [[23, y], [109, y - 1]], 1, "#d8dce8"); }, 3);
  layer(g, (q) => { poly(q, [[117, 30], [132, 32], [130, 48], [115, 46]], "#f8dc78"); poly(q, [[116, 60], [131, 58], [133, 80], [118, 82]], "#8cd8e0"); poly(q, [[116, 92], [130, 94], [128, 108], [114, 106]], "#f09cc8"); }, 2);
  for (const y of [36, 40, 65, 70, 98]) line(g, [[119, y], [127, y + 1]], 1, "#5c4c40");
  for (const [x, y, c] of [[66, 28, "#d83c2c"], [124, 34, "#4c84d8"], [125, 62, "#d83c2c"], [122, 95, "#78a080"]]) { ell(g, x + 1, y + 2, 3, 2, "rgba(0,0,0,0.4)"); ell(g, x, y, 3, 3, c); box(g, x - 1, y - 2, 1, 1, "#fcfcfc"); }
}
function door(g, x, name, left) {
  layer(g, (q) => { panel(q, x, 70, 88, 208, hgrad(q, x, x + 88, "#78848c", "#58646c", "#444c58")); box(q, x + 7, 77, 74, 201, "#1c1820"); });
  box(g, x + 9, 79, 70, 197, hgrad(g, x + 9, x + 79, "#90b098", "#6c9478", "#4c7058"));
  panel(g, x + 9, 79, 70, 197, "rgba(0,0,0,0)", "rgba(230,255,230,0.5)", "rgba(10,30,20,0.5)");
  panel(g, x + 17, 188, 54, 48, "rgba(20,50,30,0.18)", "rgba(10,30,20,0.45)", "rgba(230,255,230,0.35)");
  // wired glass
  panel(g, x + 23, 90, 42, 56, "#38404c", "rgba(0,0,0,0.5)", "rgba(255,255,255,0.4)");
  box(g, x + 26, 93, 36, 50, vgrad(g, 93, 143, "#4c84d8", "#28509c", "#142850"));
  for (let i = -3; i < 8; i++) { line(g, [[x + 26 + Math.max(0, i * 9), 93 + Math.max(0, -i * 9)], [x + 26 + Math.min(36, i * 9 + 50), 93 + Math.min(50, 36 - i * 9)]], 1, "rgba(190,220,250,0.25)"); }
  poly(g, [[x + 30, 143], [x + 48, 93], [x + 56, 93], [x + 38, 143]], "rgba(220,240,255,0.32)");
  layer(g, (q) => { panel(q, x + 13, 153, 62, 17, "#fcf8e8", "#fcfcfc", "#b0a890", 1); }, 2);
  if (name) sign(g, name, x + 44, 158, "#202c50");
  const hx = left ? x + 64 : x + 14;
  layer(g, (q) => { round(q, hx, 176, 10, 20, 2, hgrad(q, hx, hx + 10, "#e8f0f4", "#8c98a4")); round(q, left ? hx - 10 : hx + 3, 183, 18, 5, 2, vgrad(q, 183, 188, "#fcfcfc", "#646c84")); }, 3);
  panel(g, x + 11, 246, 66, 28, vgrad(g, 246, 274, "#c4ccd4", "#78848c"), "rgba(255,255,255,0.7)", "rgba(0,0,0,0.4)", 1);
  box(g, x + 9, 276, 70, 3, "#f8dc78"); ell(g, x + 44, 285, 46, 6, "rgba(248,220,120,0.22)");
}
const poster = (g, x, y, w, h, bg, fn) => { layer(g, (q) => { box(q, x, y, w, h, bg); fn(q); for (const px of [x - 3, x + w - 7]) { box(q, px, y - 3, 10, 6, "#e0d494"); } }, 3, 0.35); };
function desk(g, x, y, w, foot, shade = true) { // wooden desk with a visible top
  if (shade) contact(g, x, w, foot);
  layer(g, (q) => {
    wood(q, x + 6, y + 8, 8, foot - y - 8, "#8c5424", "#4c2810", true); wood(q, x + w - 14, y + 8, 8, foot - y - 8, "#6c3c18", "#3c1c08", true);
    poly(q, [[x + 8, y - 6], [x + w - 8, y - 6], [x + w, y + 3], [x, y + 3]], hgrad(q, x, x + w, "#e0ac68", "#b0743c", "#8c5424"));
    wood(q, x, y + 3, w, 9, "#a06830", "#5c3214"); box(q, x, y + 3, w, 1, "#f4dca8"); box(q, x + 4, y + 12, w - 8, 3, "rgba(20,6,0,0.5)");
  });
}
const paper = (g, x, y, n) => { for (let i = 0; i < n; i++) { const o = ((i * 5) % 7) - 3; poly(g, [[x + o, y - i * 2], [x + 30 + o, y - i * 2], [x + 36 + o, y + 5 - i * 2], [x + 3 + o, y + 5 - i * 2]], i % 2 ? "#e8e0cc" : "#fcf8e8"); } };

// ---------- animal room ----------
// Steel rack: every y is the line the containers stand on. Posts at logical x 92 and 226.
function rack(g, ys) {
  ell(g, 322, 290, 156, 8, "rgba(16,10,30,0.5)");
  layer(g, (q) => { for (const x of [200, 436]) box(q, x, 34, 5, 240, hgrad(q, x, x + 5, "#8c98a4", "#48505c")); for (const [a, b] of [[[204, 60], [438, 250]], [[438, 60], [204, 250]]]) line(q, [a, b], 2, "#78848c"); }, 9, 0.35);
  for (const y of ys) layer(g, (q) => {
    poly(q, [[196, y - 8], [446, y - 8], [456, y + 3], [184, y + 3]], vgrad(q, y - 8, y + 3, "#68747f", "#a8b4c0"));
    for (let x = -13; x <= 13; x++) line(q, [[321 + x * 9.4, y - 8], [321 + x * 10.3, y + 2]], 1, "#d8e4ec");
    box(q, 184, y + 3, 274, 8, vgrad(q, y + 3, y + 11, "#f0f8fc", "#a4b8c8", "#5c6c7c")); box(q, 184, y + 10, 274, 1, "#28343c");
  }, 6, 0.5);
  layer(g, (q) => { for (const x of [182, 452]) { box(q, x, 30, 8, 258, hgrad(q, x, x + 8, "#fcfcfc", "#a4b8c8", "#4c6478")); for (let y = 38; y < 280; y += 9) box(q, x + 3, y, 2, 4, "#28343c"); round(q, x - 2, 284, 12, 7, 2, "#1c1820"); } }, 6);
}
function carton(g, x, y, w, h, c, d, text, tc) {
  poly(g, [[x, y], [x + 5, y - 6], [x + w + 3, y - 6], [x + w, y]], c); box(g, x, y, w, h, hgrad(g, x, x + w, c, d));
  box(g, x + w / 2 - 4, y - 6, 8, h / 3 + 6, "rgba(255,240,200,0.4)"); panel(g, x, y, w, h, "rgba(0,0,0,0)", "rgba(255,255,255,0.35)", "rgba(0,0,0,0.35)", 1);
  if (text) { box(g, x + 4, y + h / 2 - 6, w - 8, 12, "#fcf8e8"); sign(g, text, x + w / 2, y + h / 2 - 3, tc); }
}
const jar = (g, x, y, h, c) => { round(g, x, y - h, 12, h, 3, hgrad(g, x, x + 12, "#e4f4f4", "#a4c4cc")); if (c) round(g, x + 1, y - h * 0.6, 10, h * 0.6 - 1, 2, c); box(g, x + 2, y - h + 3, 2, h - 7, "#fcfcfc"); round(g, x + 1, y - h - 4, 10, 6, 2, "#a82420"); };

function room(g, flies) {
  shell(g, { wall: ["#8cb084", "#c4e0b0", "#a0c498"], tile: ["#d0ecc8", "#c0e0b8", "#acd0a8"], grout: "#648868", rail: ["#78a080", "#2c5840"], skirt: ["#4c6450", "#1c2c20"], floor: ["#b8a878", "#8c7c54"] });
  board(g);
  // desk with laptop, lamp and mug
  desk(g, 8, 206, 138, 291);
  layer(g, (q) => {
    panel(q, 96, 221, 40, 50, "#8c5424", "rgba(255,214,150,0.5)", "rgba(20,6,0,0.5)"); for (const y of [232, 256]) { round(q, 109, y, 14, 4, 2, "#e8c060"); } box(q, 97, 245, 38, 1, "#38180c");
    poly(q, [[36, 199], [94, 199], [98, 209], [32, 209]], vgrad(q, 199, 209, "#8c98a4", "#c4ccd4")); for (let y = 201; y < 206; y += 2) line(q, [[41, y], [90, y]], 1, "#383844");
    round(q, 38, 160, 54, 40, 3, "#48505c"); box(q, 41, 163, 48, 33, vgrad(q, 163, 196, "#1c3c8c", "#04082c"));
    for (let i = 0; i < 6; i++) box(q, 45, 167 + i * 5, 10 + ((i * 7) % 26), 2, i ? "#8cd8e0" : "#f8dc78"); poly(q, [[72, 163], [84, 163], [66, 196], [54, 196]], "rgba(255,255,255,0.13)");
  }, 5);
  layer(g, (q) => { round(q, 110, 192, 15, 16, 3, hgrad(q, 110, 125, "#fcfcfc", "#d8d0c0", "#9c9484")); ell(q, 117.5, 193, 6.5, 2, "#4c2810"); q.strokeStyle = "#d8d0c0"; q.lineWidth = 2.5; q.beginPath(); q.arc(126, 200, 4, -1.5, 1.6); q.stroke(); box(q, 114, 198, 6, 5, "#d83c2c"); }, 3);
  // clock, extinguisher, poster
  layer(g, (q) => { ell(q, 574, 38, 19, 19, "#38404c"); ell(q, 573, 37, 18, 18, "#8c98a4"); ell(q, 574, 38, 15, 15, "#fcf8e8"); }, 4);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; box(g, Math.round(573.5 + 12 * Math.sin(a)), Math.round(37.5 - 12 * Math.cos(a)), i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#1c1820"); }
  line(g, [[574, 38], [574, 29]], 2, "#1c1820"); line(g, [[574, 38], [581, 42]], 2, "#1c1820"); line(g, [[574, 38], [567, 46]], 1, "#d83c2c");
  poster(g, 466, 30, 60, 96, flies ? "#ecd8a8" : "#a4c4cc", (q) => {
    if (flies) {
      box(q, 469, 33, 54, 58, vgrad(q, 33, 91, "#4c84d8", "#f8dc78"));
      ell(q, 485, 58, 13, 6, "#d8ecfc", 0.4); ell(q, 507, 58, 13, 6, "#d8ecfc", -0.4); ell(q, 496, 68, 6, 13, "#383848"); for (const y of [64, 70, 76]) box(q, 491, y, 10, 1, "#f0b428"); ell(q, 496, 53, 7, 6, "#1c1820"); ell(q, 492, 51, 3, 3.5, "#d83c2c"); ell(q, 500, 51, 3, 3.5, "#d83c2c");
      sign(q, "FLY LIKE", 496, 98, "#202c50"); sign(q, "A FLY", 496, 110, "#a82420");
    } else {
      box(q, 469, 33, 54, 58, vgrad(q, 33, 91, "#2c8c94", "#c0f4e4")); ell(q, 496, 78, 17, 12, "#8c98a4"); ell(q, 496, 60, 12, 11, "#a4b0bc"); for (const s of [-1, 1]) { ell(q, 496 + s * 11, 50, 7, 7, "#8c98a4"); ell(q, 496 + s * 11, 50, 4, 4, "#f0a0a0"); ell(q, 496 + s * 4, 58, 1.8, 2, "#0c0c14"); line(q, [[496 + s * 4, 65], [496 + s * 16, 63]], 1, "#fcfcfc"); } ell(q, 496, 65, 2.2, 1.6, "#d85c70");
      sign(q, "PAWS FOR", 496, 98, "#202c50"); sign(q, "THOUGHT", 496, 110, "#a82420");
    }
  });
  door(g, 530, null); // the UI writes where it leads
  layer(g, (q) => { round(q, 622, 216, 13, 46, 5, hgrad(q, 622, 635, "#f88068", "#d83c2c", "#701018")); box(q, 624, 232, 9, 12, "#fcf8e8"); round(q, 625, 208, 7, 9, 2, "#38404c"); line(q, [[631, 212], [637, 218], [637, 236]], 2, "#1c1820"); }, 4);
  // rack and its stock
  rack(g, flies ? [40, 196, 266] : [40, 128, 212, 266]);
  layer(g, (q) => {
    carton(q, 206, 18, 54, 21, "#d8b478", "#a88048", "PLUGS", "#6c3c18");
    for (let i = 0; i < 5; i++) jar(q, 276 + i * 15, 39, 20, i % 2 ? "#d8a860" : null);
    carton(q, 372, 22, 62, 17, "#fcf8e8", "#c8bca4", "GLOVES", "#2c5c9c");
    carton(q, 204, 236, 62, 29, "#ecd8a8", "#b89460", flies ? "FLY FOOD" : "PELLETS", "#a82420");
    if (flies) for (let i = 0; i < 6; i++) jar(q, 288 + i * 14, 265, 22);
    else { round(q, 290, 238, 60, 27, 8, vgrad(q, 238, 265, "#f4dca8", "#a88048")); sign(q, "BEDDING", 320, 249, "#5c3c20"); }
    panel(q, 380, 244, 56, 21, vgrad(q, 244, 265, "#4c84d8", "#1c3c8c")); for (let i = 0; i < 4; i++) round(q, 384 + i * 13, 234, 9, 12, 2, "#c4e0e4"); box(q, 398, 251, 20, 4, "#142850");
  }, 4);
  light(g, "rgba(255,250,210,0.75)");
}

// ---------- office ----------
function office(g) {
  shell(g, { panels: true, wall: ["#b89c74", "#e4d0a0", "#ccb07c"], rail: ["#e0ac68", "#5c3214"], skirt: ["#6c3c18", "#281004"], floor: ["#a85c40", "#7c3c2c"] });
  // runner in front of the desk
  poly(g, [[150, 300], [508, 300], [536, 352], [112, 352]], "#1c3c5c"); poly(g, [[158, 304], [500, 304], [524, 347], [126, 347]], "#2c6c84"); poly(g, [[164, 307], [494, 307], [516, 343], [136, 343]], "#1c4c6c");
  for (let i = 0; i < 14; i++) { const x = 172 + i * 24; poly(g, [[x, 325], [x + 9, 318], [x + 18, 325], [x + 9, 332]], i % 2 ? "#c89838" : "#a83c30"); }
  board(g);
  // filing cabinet with a plant
  contact(g, 26, 74);
  layer(g, (q) => { panel(q, 26, 186, 74, 98, hgrad(q, 26, 100, "#a4b0a0", "#78887c", "#4c5c50")); for (const y of [192, 238]) { panel(q, 32, y, 62, 40, "rgba(0,0,0,0)", "rgba(255,255,255,0.4)", "rgba(0,0,0,0.4)", 1); round(q, 52, y + 22, 22, 5, 2, "#d8e0e8"); box(q, 43, y + 7, 40, 11, "#fcf8e8"); } sign(q, "MISC", 63, 201, "#38404c"); sign(q, "MISC 2", 63, 247, "#38404c"); }, 8);
  layer(g, (q) => { for (let i = 0; i < 15; i++) { const a = -2.9 + i * 0.19, r = 26 + ((i * 7) % 14), x = 62 + r * Math.cos(a), y = 170 + r * Math.sin(a); line(q, [[62, 172], [62 + (x - 62) * 0.6, 170 + (y - 170) * 0.9], [x, y + 5]], 5, ["#3c6c14", "#5c8c28", "#8cbc34"][i % 3]); } poly(q, [[48, 168], [78, 168], [74, 187], [52, 187]], hgrad(q, 48, 78, "#e08858", "#a84c28", "#6c2810")); box(q, 46, 166, 34, 5, "#d87848"); }, 6);
  // framed slogan
  layer(g, (q) => { panel(q, 192, 36, 118, 68, vgrad(q, 36, 104, "#f0c858", "#a86808")); box(q, 198, 42, 106, 56, "#1c0c04"); box(q, 200, 44, 102, 52, vgrad(q, 44, 96, "#1c3c8c", "#8c2c54", "#f0b428")); poly(q, [[200, 96], [232, 66], [250, 80], [272, 60], [302, 92], [302, 96]], "#14102c"); });
  sign(g, "BREED", 252, 48, "#fcf0a0", 1); sign(g, "BOLDLY", 252, 76, "#fcf8e8", 1);
  // desk, PC, memo tray
  desk(g, 166, 206, 176, 291);
  layer(g, (q) => {
    round(q, 200, 192, 62, 12, 2, vgrad(q, 192, 204, "#e4dcc4", "#a49878")); box(q, 238, 197, 18, 2, "#383844"); box(q, 206, 197, 4, 3, "#7cd06c");
    round(q, 198, 134, 66, 58, 5, hgrad(q, 198, 264, "#f0e8d0", "#d0c4a4", "#988c6c")); round(q, 204, 140, 54, 44, 4, "#38342c"); round(q, 207, 143, 48, 38, 5, rgrad(q, 226, 156, 36, "#3c7cc8", "#1c3c8c", "#0c1440"));
    poly(q, [[196, 205], [262, 205], [266, 211], [192, 211]], "#e4dcc4"); for (const y of [206, 208]) line(q, [[200, y], [258, y]], 1, "#8c8064"); round(q, 270, 204, 9, 6, 3, "#e4dcc4");
  }, 6);
  layer(g, (q) => { paper(q, 290, 197, 6); poly(q, [[286, 194], [330, 194], [334, 209], [282, 209]], "rgba(20,24,32,0.85)"); poly(q, [[290, 196], [326, 196], [328, 202], [288, 202]], "#fcf8e8"); box(q, 294, 204, 28, 3, "#d8b45c"); }, 4);
  // bookshelf
  contact(g, 354, 104);
  layer(g, (q) => {
    wood(q, 354, 44, 104, 236, "#8c5424", "#4c2810", true); box(q, 362, 53, 88, 220, "#1c0c08"); wood(q, 350, 40, 112, 8, "#b0743c", "#6c3c18");
    let i = 0;
    for (const y of [94, 144, 194, 244]) for (let x = y === 144 ? 408 : 364; x < 444;) {
      const w = 5 + ((i * 3) % 4), h = 28 + ((i * 7) % 11), c = ["#a82420", "#2c5c9c", "#4c7c5c", "#c08828", "#6c4888", "#8c7c64", "#2c8c94"][(i * 5) % 7];
      if (i % 9 === 7) { x += 6; i++; continue; }
      box(q, x, y - h, w, h, c); box(q, x, y - h, 1, h, "rgba(255,255,255,0.35)"); box(q, x + w - 1, y - h, 1, h, "rgba(0,0,0,0.4)"); box(q, x + 1, y - h + 5, w - 2, 2, "rgba(255,230,150,0.7)"); x += w; i++;
    }
    for (const [x, a, b, t] of [[366, "#d83c2c", "#701018", "W"], [386, "#4c84d8", "#1c2c6c", "G"]]) { box(q, x, 102, 17, 42, hgrad(q, x, x + 17, a, b)); box(q, x + 2, 108, 13, 13, "#fcf0a0"); sign(q, t, x + 9, 111, "#1c0c04"); box(q, x + 2, 134, 13, 2, "#f0b428"); }
    for (const y of [94, 144, 194, 244]) { wood(q, 362, y, 88, 7, "#b0743c", "#6c3c18"); box(q, 362, y + 7, 88, 4, "rgba(0,0,0,0.5)"); }
    ell(q, 380, 262, 10, 9, "#4c84d8"); poly(q, [[374, 258], [380, 254], [384, 260], [378, 265]], "#5c8c28"); box(q, 377, 270, 7, 3, "#c08828"); box(q, 402, 258, 42, 14, "#8c6434"); sign(q, "LOST", 423, 262, "#f4dca8");
  }, 9);
  // Edward Creek kiosk
  contact(g, 464, 58);
  layer(g, (q) => {
    panel(q, 464, 106, 58, 176, hgrad(q, 464, 522, "#e8a040", "#b06818", "#6c3808")); panel(q, 469, 112, 48, 20, "#8c1418"); sign(q, "EDWARD", 493, 114, "#fcf0a0"); sign(q, "CREEK", 493, 123, "#fcf0a0");
    panel(q, 469, 136, 48, 42, "#28282c"); round(q, 472, 139, 42, 36, 4, rgrad(q, 490, 152, 34, "#1c5c34", "#0c2c18")); for (let i = 0; i < 5; i++) box(q, 476, 145 + i * 5, 10 + ((i * 11) % 24), 2, "#7cd06c");
    panel(q, 469, 184, 48, 22, "#d0c4a4"); for (let i = 0; i < 12; i++) box(q, 473 + (i % 6) * 7, 188 + (i > 5) * 8, 5, 5, i === 11 ? "#d83c2c" : "#58544c");
    box(q, 472, 214, 42, 6, "#1c0c04"); box(q, 480, 216, 26, 16, "#fcf8e8"); for (const y of [220, 224, 228]) box(q, 483, y, 18, 1, "#8c8c94"); box(q, 464, 270, 58, 12, "#48240c");
  }, 7);
  door(g, 530, "LAB");
  light(g, "rgba(255,236,180,0.8)");
}

// ---------- lab ----------
function lab(g) {
  shell(g, { wall: ["#7c98ac", "#b8ccd4", "#90a8b8"], tile: ["#c4d8dc", "#b0c8d0", "#98b4c0"], grout: "#64808c", rail: ["#3cb0a8", "#0c4c54"], skirt: ["#3c5464", "#141c28"], floor: ["#90a4b0", "#64788c"] });
  // pipes
  for (const [y, c] of [[16, ["#e0b070", "#8c5424"]], [25, ["#d8e4ec", "#5c7080"]]]) { layer(g, (q) => { box(q, 0, y, 640, 6, vgrad(q, y, y + 6, ...c)); for (let x = 128; x < 640; x += 150) panel(q, x, y - 2, 8, 10, "#78848c", undefined, undefined, 1); }, 5, 0.4); }
  door(g, 22, "OFFICE", true);
  poster(g, 146, 38, 124, 68, "#fcf8e8", (q) => {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 11; c++) if (r > 1 || c < 1 + r || c > 10 - r * 3) { box(q, 150 + c * 10.6, 43 + r * 11.5, 9, 10, ["#f88068", "#8cb4f0", "#a8c880", "#f8dc78", "#c8a0d8"][(c * 3 + (r > 2 ? 1 : 0)) % 5]); box(q, 152 + c * 10.6, 46 + r * 11.5, 3, 4, "#383844"); }
    box(q, 176, 44, 42, 10, "#a82420"); sign(q, "119 Sy", 197, 46, "#fcf8e8");
  });
  // specimen shelf and warning sign
  layer(g, (q) => { for (const [x, h, c] of [[284, 26, "#a8c050"], [300, 32, "#c86c8c"], [316, 24, "#d8a860"], [332, 30, "#6cb0c0"], [348, 22, "#a8c050"]]) { jar(q, x, 92, h, c); ell(q, x + 6, 84, 3, 4, "rgba(60,30,30,0.6)"); } wood(q, 278, 92, 90, 7, "#b0743c", "#6c3c18"); box(q, 286, 99, 4, 10, "#48505c"); box(q, 356, 99, 4, 10, "#48505c"); }, 7);
  layer(g, (q) => { poly(q, [[444, 44], [468, 86], [420, 86]], "#1c1820"); poly(q, [[444, 50], [463, 83], [425, 83]], "#f0b428"); }, 3); sign(g, "!", 445, 62, "#1c1820", 1);
  // bench
  contact(g, 130, 204);
  layer(g, (q) => {
    panel(q, 136, 212, 192, 66, "#6c8494"); for (let i = 0; i < 4; i++) { const x = 140 + i * 47; panel(q, x, 217, 43, 54, vgrad(q, 217, 271, "#b8ccd4", "#7c94a4")); round(q, x + (i % 2 ? 6 : 31), 236, 5, 16, 2, "#38404c"); }
    poly(q, [[132, 199], [328, 199], [334, 206], [126, 206]], vgrad(q, 199, 206, "#4c5868", "#78889c")); box(q, 126, 206, 208, 8, vgrad(q, 206, 214, "#48505c", "#1c2028")); box(q, 126, 206, 208, 1, "#b4c4d0");
  }, 8);
  const flask = (q, x, c, d) => { poly(q, [[x - 4, 168], [x + 4, 168], [x + 4, 181], [x + 13, 203], [x - 13, 203], [x - 4, 181]], "#e0f0f4"); poly(q, [[x - 7, 189], [x + 7, 189], [x + 12, 202], [x - 12, 202]], vgrad(q, 189, 202, c, d)); box(q, x - 6, 166, 12, 3, "#fcfcfc"); line(q, [[x - 2, 172], [x - 2, 182], [x - 8, 198]], 1, "#fcfcfc"); line(q, [[x + 4, 170], [x + 4, 181], [x + 13, 203]], 1, "#5c7480"); };
  layer(g, (q) => { flask(q, 150, "#f07894", "#8c2c54"); flask(q, 180, "#8cd8e0", "#1c6c94"); flask(q, 210, "#c8e060", "#4c8c1c"); box(q, 226, 186, 34, 5, "#a06830"); for (let i = 0; i < 5; i++) { round(q, 228 + i * 6.4, 176, 5, 25, 2, "#e0f0f4"); round(q, 229 + i * 6.4, 187 - (i % 3) * 2, 3, 13, 1, ["#d83c2c", "#f0b428", "#5c8c28", "#4c84d8", "#8c4c9c"][i]); } wood(q, 225, 198, 36, 5, "#b0743c", "#6c3c18"); }, 4);
  layer(g, (q) => { round(q, 264, 148, 64, 55, 4, hgrad(q, 264, 328, "#f4ecd8", "#d0c8b0", "#948c78")); panel(q, 268, 155, 38, 17, "#0c2c18", "rgba(0,0,0,0.5)", "rgba(255,255,255,0.4)"); sign(q, "GENES", 287, 160, "#7cd06c"); box(q, 310, 156, 13, 4, "#383844"); for (let i = 0; i < 4; i++) box(q, 270, 180 + i * 4, 30, 2, "#847c68"); ell(q, 314, 184, 7, 7, "#383844"); ell(q, 314, 184, 5, 5, "#a82420"); }, 6);
  contact(g, 340, 132, 291);
  // freezer
  contact(g, 474, 50);
  layer(g, (q) => {
    round(q, 472, 98, 52, 182, 4, hgrad(q, 472, 524, "#fcfcfc", "#d8e4ec", "#8ca4b4")); box(q, 474, 182, 48, 2, "#5c7080"); box(q, 474, 184, 48, 1, "#fcfcfc");
    panel(q, 480, 106, 32, 18, "#142850"); sign(q, "-80 C", 496, 112, "#8cd8e0"); for (const y of [132, 194]) round(q, 512, y, 6, 42, 2, hgrad(q, 512, 518, "#e8f0f4", "#5c7080")); box(q, 474, 272, 48, 8, "#38404c");
    for (const [x, y, c] of [[482, 140, "#f8dc78"], [490, 158, "#f09cc8"]]) { box(q, x, y, 14, 13, c); line(q, [[x + 3, y + 4], [x + 10, y + 4]], 1, "#5c4c40"); line(q, [[x + 3, y + 8], [x + 8, y + 8]], 1, "#5c4c40"); }
  }, 8);
  door(g, 530, "ANIMALS");
  light(g, "rgba(230,250,255,0.75)");
}
// The scientist stands behind this; the UI draws it over his sprite.
function labDesk(g) {
  desk(g, 340, 212, 132, 291, false);
  layer(g, (q) => { paper(q, 356, 209, 7); round(q, 430, 196, 15, 16, 3, hgrad(q, 430, 445, "#fcfcfc", "#9ca4b4")); q.strokeStyle = "#c4ccd8"; q.lineWidth = 2.5; q.beginPath(); q.arc(446, 204, 4, -1.5, 1.6); q.stroke(); ell(q, 437, 197, 6, 2, "#5c8c28"); poly(q, [[398, 206], [420, 206], [424, 213], [396, 213]], "#a82420"); poly(q, [[400, 207], [418, 207], [421, 211], [399, 211]], "#fcf8e8"); }, 4);
}

// ---------- title: the facility at night, 640x480 ----------
function title(g) {
  box(g, 0, 0, 640, 480, vgrad(g, 0, 400, "#080414", "#1c1c4c", "#5c3c7c", "#c85c5c", "#f0b060"));
  for (let i = 0; i < 130; i++) { const y = rnd() * 190; box(g, rnd() * 640, y, rnd() < 0.15 ? 2 : 1, 1, y < 110 ? "#fcfcfc" : "#b0a0d0"); }
  g.fillStyle = rgrad(g, 530, 78, 110, "rgba(240,150,170,0.45)", "rgba(200,100,160,0)"); g.fillRect(400, 0, 240, 200);
  ell(g, 530, 78, 34, 34, rgrad(g, 518, 66, 56, "#fcfce8", "#f4dca8", "#c89860")); for (const [x, y, r] of [[518, 70, 6], [540, 88, 8], [536, 64, 4], [520, 92, 4]]) ell(g, x, y, r, r * 0.8, "rgba(160,110,70,0.35)");
  for (const [y, a] of [[208, 0.35], [236, 0.45], [262, 0.5]]) for (let i = 0; i < 9; i++) ell(g, (i * 83 + y * 3) % 700 - 20, y + ((i * 13) % 14), 60 + ((i * 17) % 40), 5, `rgba(252,150,150,${a * 0.6})`);
  poly(g, [[0, 330], [70, 286], [150, 312], [240, 270], [330, 306], [440, 262], [540, 300], [640, 268], [640, 400], [0, 400]], "#38244c"); poly(g, [[0, 360], [120, 326], [260, 350], [420, 316], [560, 346], [640, 322], [640, 420], [0, 420]], "#241834");
  // building
  layer(g, (q) => {
    box(q, 150, 262, 340, 142, vgrad(q, 262, 404, "#4c4468", "#2c2440")); box(q, 144, 254, 352, 10, "#645c80"); box(q, 144, 263, 352, 2, "#14102c");
    box(q, 262, 226, 116, 178, vgrad(q, 226, 404, "#5c5478", "#34284c")); box(q, 256, 218, 128, 10, "#78708c");
    for (const x of [178, 214, 402, 438]) for (const y of [280, 326]) { panel(q, x, y, 26, 32, "#14102c", "#14102c", "#645c80"); const on = (x * 3 + y) % 4 !== 1; box(q, x + 3, y + 3, 20, 26, on ? vgrad(q, y, y + 30, "#fcf0a0", "#f0a028") : "#1c2848"); box(q, x + 12, y + 3, 2, 26, "#241834"); box(q, x + 3, y + 15, 20, 2, "#241834"); }
    round(q, 282, 238, 76, 46, 4, "#14102c"); box(q, 286, 242, 68, 38, vgrad(q, 242, 280, "#e0fcd0", "#7cd06c", "#2c7c3c"));
    // the resident, watching
    ell(q, 322, 276, 19, 16, "#141420"); ell(q, 322, 260, 12, 10, "#141420"); ell(q, 311, 251, 6, 6, "#141420"); ell(q, 333, 251, 6, 6, "#141420"); box(q, 316, 258, 3, 2, "#f88068"); box(q, 325, 258, 3, 2, "#f88068");
    box(q, 318, 242, 2, 38, "#14102c"); box(q, 286, 260, 68, 1, "#14102c");
    panel(q, 292, 300, 56, 104, "#14102c", "#78708c", "#14102c"); box(q, 296, 316, 23, 88, vgrad(q, 316, 404, "#f0b428", "#a86808")); box(q, 321, 316, 23, 88, vgrad(q, 316, 404, "#f0b428", "#a86808")); box(q, 296, 304, 48, 9, "#8c1418"); sign(q, "STAFF", 320, 305, "#fcf0a0");
    for (const [x, h] of [[166, 34], [462, 50]]) { box(q, x, 254 - h, 14, h, "#443c60"); box(q, x - 2, 252 - h, 18, 4, "#645c80"); }
  }, 0, 0);
  for (let i = 0; i < 9; i++) ell(g, 474 + i * 9, 192 - i * 9, 8 + i * 2.4, 6 + i * 1.6, `rgba(170,150,190,${0.4 - i * 0.035})`);
  // ground, path, fence
  box(g, 0, 400, 640, 80, vgrad(g, 400, 480, "#2c2038", "#0c0814")); poly(g, [[294, 402], [346, 402], [440, 480], [200, 480]], vgrad(g, 402, 480, "#c88840", "#48304c", "#241834"));
  for (let x = 6; x < 640; x += 16) if (x < 196 || x > 440) { box(g, x, 384, 3, 64, "#0c0814"); poly(g, [[x - 2, 386], [x + 1.5, 378], [x + 5, 386]], "#0c0814"); }
  for (const y of [394, 432]) { box(g, 0, y, 196, 4, "#0c0814"); box(g, 442, y, 198, 4, "#0c0814"); }
  for (const x of [196, 436]) { box(g, x, 372, 14, 84, hgrad(g, x, x + 14, "#50486c", "#1c142c")); box(g, x - 3, 368, 20, 6, "#645c80"); ell(g, x + 7, 360, 7, 8, "#fcf0a0"); g.fillStyle = rgrad(g, x + 7, 360, 46, "rgba(255,230,140,0.45)", "rgba(255,230,140,0)"); g.fillRect(x - 40, 312, 96, 96); }
  logo(g, "COLONY", 320, 42, 3, ["#fcfce8", "#f8dc78", "#f0a028", "#d85028"]);
  logo(g, "MANAGER", 320, 112, 3, ["#fcfce8", "#f8dc78", "#f0a028", "#d85028"]);
}

const S = makeSprites();
export const ART = {
  ...S,
  office: paint(640, 376, office, 11),
  lab: paint(640, 376, lab, 11),
  labDesk: paint(640, 376, labDesk),
  room: { fly: paint(640, 376, (g) => room(g, true), 11), mammal: paint(640, 376, (g) => room(g, false), 11) },
  title: paint(640, 480, title, 12),
  bar: paint(604, 22, (g) => box(g, 0, 0, 604, 22, hgrad(g, 0, 604, "#4c84d8", "#3c64a4", "#202c50")), 14),
};
export const COL = {
  fly: near(28, 24, 32), wing: near(188, 208, 220), sepia: near(212, 60, 30), sepiaWing: near(250, 214, 150), pupa: near(168, 108, 56),
  water: near(76, 132, 216), wash: near(188, 220, 252), paper: near(252, 248, 232), ink: near(32, 44, 80),
};
