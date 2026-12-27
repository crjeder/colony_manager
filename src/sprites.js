// People, animals, containers, portraits and icons. All native resolution, light from the top left.
import { paint, sprite, flip, box, ell, poly, line, round, vgrad, hgrad, rgrad, panel, sign, mask, rnd } from "./paint.js";

const mul = (hex, f) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");
const SKIN = "#e8a878", SKIN_D = "#b46c48", SKIN_L = "#fcd4b0";

// ---------- people: side view facing right, 64x168, feet at y 164, centre x 32 ----------
export const FOLK = {
  player: { hair: "#1c1828", style: "pony", coat: "#f0f4f8", hem: 118, pants: "#2c4078", shoe: "#d8dce8", under: "#2ca098" },
  keeper: { hair: "#8c5424", style: "short", coat: "#5c9c84", hem: 98, pants: "#4c8870", shoe: "#e8e8e8", hat: "#3c7460" },
  courier: { hair: "#3c2414", style: "short", coat: "#a0642c", hem: 94, pants: "#5c3c20", shoe: "#2c2018", hat: "#7c4818", prop: "crate" },
  inspector: { hair: "#5c5c64", style: "short", coat: "#4c4c64", hem: 112, pants: "#383848", shoe: "#1c1c24", hat: "#383848", brim: true, prop: "clip" },
};
const rad = (d) => (d * Math.PI) / 180;
const limb = (x, y, l1, l2, a, k) => {
  const e = [x + l1 * Math.sin(rad(a)), y + l1 * Math.cos(rad(a))];
  return [[x, y], e, [e[0] + l2 * Math.sin(rad(a - k)), e[1] + l2 * Math.cos(rad(a - k))]];
};
// [near thigh, near knee, far thigh, far knee, near arm, far arm, drop]
const GAIT = [[2, 0, -4, 0, 3, -2, 0], [24, 4, -19, 14, -22, 24, 3], [3, 3, 16, 50, -4, 6, 0], [-19, 14, 24, 4, 24, -22, 3], [16, 50, 3, 3, 6, -4, 0]];

function person(g, o, pose) {
  const [n1, n2, f1, f2, na, fa, d] = GAIT[pose], hold = !!o.prop;
  const leg = (a, k, c) => {
    const p = limb(32, 92 + d, 33, 32, a, k), [fx, fy] = p[2];
    line(g, [p[0], p[1]], 12, c); line(g, [p[1], p[2]], 9, c);
    line(g, [[p[0][0] - 3, p[0][1]], [p[1][0] - 3, p[1][1]], [fx - 2, fy]], 2, mul(c === o.pants ? o.pants : c, 1.3));
    poly(g, [[fx - 6, fy + 6], [fx - 5, fy - 2], [fx + 4, fy - 2], [fx + 11, fy + 3], [fx + 11, fy + 6]], c === o.pants ? o.shoe : mul(o.shoe, 0.7));
    box(g, fx - 6, fy + 5, 17, 2, "#484450");
  };
  const arm = (a, bend, c, near) => {
    const p = limb(30, 48 + d, 21, 19, a, -bend);
    if (near) line(g, p, 12, mul(o.coat, 0.55));
    line(g, p, 9, c); line(g, [[p[0][0] - 2, p[0][1]], [p[1][0] - 2, p[1][1]]], 2, near ? mul(o.coat, 1.25) : c);
    ell(g, p[2][0], p[2][1] + 2, 4, 4.5, near ? SKIN : SKIN_D);
    return p[2];
  };
  leg(f1, f2, mul(o.pants, 0.62));
  const far = arm(hold ? 24 : fa, hold ? 58 : 14, mul(o.coat, 0.62), false);
  if (o.prop === "crate") { panel(g, 40, 62 + d, 20, 22, "#cca468"); line(g, [[50, 63 + d], [50, 83 + d]], 2, "#8c6434"); }
  leg(n1, n2, o.pants);
  // torso and coat
  const sw = Math.abs(n1 - f1) > 30 ? 5 : 0, H = o.hem + d, Y = d;
  poly(g, [[27, 39 + Y], [36, 39 + Y], [42, 52 + Y], [40, 76 + Y], [44 + sw, H], [20 - sw, H], [23, 76 + Y], [21, 52 + Y]], hgrad(g, 19, 45, mul(o.coat, 1.1), o.coat, mul(o.coat, 0.66)));
  if (o.under) { poly(g, [[35, 39 + Y], [42, 52 + Y], [40, 72 + Y], [37, 56 + Y]], o.under); line(g, [[34, 40 + Y], [38, 58 + Y], [40, H - 2]], 1, mul(o.coat, 0.55)); }
  line(g, [[23, 82 + Y], [32, 83 + Y]], 1.5, mul(o.coat, 0.6));
  if (o.under) box(g, 24, 58 + Y, 1, 1, o.coat);
  if (!o.under) line(g, [[21, 77 + Y], [41, 78 + Y]], 3, mul(o.coat, 0.5));
  // head
  poly(g, [[28, 30 + Y], [37, 32 + Y], [36, 42 + Y], [27, 42 + Y]], SKIN_D);
  ell(g, 33, 21 + Y, 10, 12, hgrad(g, 23, 44, SKIN_D, SKIN, SKIN_L));
  poly(g, [[42, 18 + Y], [47, 25 + Y], [42, 27 + Y]], SKIN); poly(g, [[34, 32 + Y], [41, 28 + Y], [40, 33 + Y], [36, 34 + Y]], SKIN);
  box(g, 38, 19 + Y, 3, 3, "#fcf8e8"); box(g, 39, 19 + Y, 2, 3, "#1c1820"); line(g, [[37, 16 + Y], [41, 16 + Y]], 1.5, mul(o.hair, 0.8));
  line(g, [[39, 29 + Y], [42, 29 + Y]], 1.5, "#a03c3c"); ell(g, 30, 23 + Y, 2.5, 3.5, SKIN_D);
  if (o.style === "pony") {
    const t = [0, 6, 2, 6, 2][pose];
    poly(g, [[23, 11 + Y], [16 - t, 16 + Y], [11 - t, 30 + Y], [13 - t, 46 + Y - t], [18 - t, 38 + Y], [20, 24 + Y], [25, 19 + Y]], o.hair);
    line(g, [[20, 15 + Y], [15 - t, 24 + Y], [14 - t, 36 + Y]], 1.5, "#4c4468");
    box(g, 20, 12 + Y, 4, 6, "#2ca098");
  }
  poly(g, [[22, 24 + Y], [21, 14 + Y], [26, 7 + Y], [36, 6 + Y], [43, 12 + Y], [43, 16 + Y], [36, 13 + Y], [32, 15 + Y], [29, 21 + Y], [27, 27 + Y]], o.hair);
  line(g, [[25, 11 + Y], [31, 8 + Y], [37, 9 + Y]], 1.5, mul(o.hair, o.style === "pony" ? 2.6 : 1.4));
  if (o.hat) {
    poly(g, [[21, 14 + Y], [23, 5 + Y], [32, 2 + Y], [41, 5 + Y], [43, 13 + Y]], vgrad(g, 2 + Y, 14 + Y, mul(o.hat, 1.4), o.hat));
    poly(g, o.brim ? [[14, 15 + Y], [17, 12 + Y], [48, 11 + Y], [52, 14 + Y]] : [[36, 14 + Y], [41, 10 + Y], [52, 13 + Y], [52, 15 + Y]], mul(o.hat, 0.7));
  }
  const near = arm(hold ? 16 : na, hold ? 62 : na > 0 ? 18 : 8, o.coat, true);
  if (o.prop === "clip") { poly(g, [[near[0] - 2, near[1] - 12], [near[0] + 9, near[1] - 16], [near[0] + 14, near[1] + 2], [near[0] + 3, near[1] + 5]], "#a0642c"); poly(g, [[near[0], near[1] - 10], [near[0] + 8, near[1] - 13], [near[0] + 12, near[1]], [near[0] + 4, near[1] + 2]], "#fcf8e8"); }
  return far;
}
// Player from behind, for using things on the wall side.
function personBack(g, o) {
  for (const s of [-1, 1]) {
    line(g, [[32 + s * 5, 96], [32 + s * 6, 154]], 10, s < 0 ? o.pants : mul(o.pants, 0.7));
    round(g, 32 + s * 6 - 6, 155, 12, 8, 3, o.shoe); box(g, 32 + s * 6 - 6, 161, 12, 2, "#484450");
    line(g, [[32 + s * 12, 48], [32 + s * 17, 66], [32 + s * 13, 80]], 9, s < 0 ? o.coat : mul(o.coat, 0.72));
  }
  poly(g, [[25, 39], [39, 39], [46, 47], [44, 76], [48, o.hem], [16, o.hem], [20, 76], [18, 47]], hgrad(g, 16, 48, mul(o.coat, 1.1), o.coat, mul(o.coat, 0.66)));
  line(g, [[32, 82], [32, o.hem]], 1.5, mul(o.coat, 0.55)); line(g, [[23, 78], [41, 78]], 2, mul(o.coat, 0.65));
  box(g, 28, 30, 8, 11, SKIN_D);
  ell(g, 32, 20, 11, 13, o.hair); ell(g, 21.5, 22, 2, 3, SKIN); ell(g, 42.5, 22, 2, 3, SKIN_D);
  line(g, [[25, 13], [31, 9], [37, 11]], 1.5, "#4c4468");
  poly(g, [[28, 17], [36, 17], [38, 34], [33, 52], [29, 40], [27, 30]], mul(o.hair, 0.8)); line(g, [[31, 20], [31, 40]], 1.5, "#4c4468");
  box(g, 28, 15, 8, 4, "#2ca098");
}
const walker = (o) => { const f = [0, 1, 2, 3, 4].map((p) => sprite(64, 168, (g) => person(g, o, p))); return { 1: f, [-1]: f.map(flip) }; };

// Lazy Co-Worker asleep against the rack: 96x88, front view.
function coworker(g) {
  const SH = "#3c64a4", HR = "#6c3c18";
  for (const [hx, fx] of [[36, 18], [60, 78]]) {
    line(g, [[hx, 70], [fx, 80]], 12, hx < 48 ? "#a88858" : "#8c6434");
    ell(g, fx, 81, 7, 5, "#fcf8e8"); box(g, fx - 7, 84, 14, 3, "#a82420");
  }
  line(g, [[26, 42], [17, 56], [24, 68], [40, 66]], 10, SKIN); line(g, [[70, 42], [79, 56], [72, 70], [54, 70]], 10, SKIN_D);
  ell(g, 48, 52, 28, 24, rgrad(g, 38, 40, 42, "#8cb4f0", SH, "#1c3c7c"));
  line(g, [[27, 40], [20, 51]], 13, "#5c88cc"); line(g, [[69, 40], [76, 51]], 13, "#2c4c8c");
  ell(g, 48, 72, 20, 5, SKIN);
  poly(g, [[51, 42], [42, 54], [48, 54], [43, 65], [57, 50], [50, 50], [55, 42]], "#f8dc78");
  g.save(); g.translate(53, 21); g.rotate(0.32);
  ell(g, 0, -3, 15, 15, HR); ell(g, -12, 8, 4, 12, HR); ell(g, 12, 8, 4, 12, mul(HR, 0.7));
  ell(g, 0, 1, 12, 14, rgrad(g, -5, -6, 22, SKIN_L, SKIN, SKIN_D));
  ell(g, 0, 10, 11, 8, HR); ell(g, 0, 8, 3.5, 2.5, "#50141c"); ell(g, 0, 3, 2.5, 2.2, SKIN_D);
  for (const s of [-1, 1]) { line(g, [[s * 9, -1], [s * 2.5, -1]], 2, "#2c1810"); line(g, [[s * 8, -6], [s * 3, -7]], 2, HR); }
  poly(g, [[-13, -7], [-9, -16], [9, -16], [13, -7]], "#a82420"); poly(g, [[-15, -6], [-13, -9], [13, -9], [17, -4]], "#701418");
  g.restore();
}

// The Mad Scientist behind his desk: 72x116, front view. Frame 1 tips the flask and blinks.
function scientist(g, f) {
  poly(g, [[16, 50], [30, 44], [42, 44], [56, 50], [62, 116], [10, 116]], hgrad(g, 10, 62, "#fcfcfc", "#dce4ec", "#8c98ac"));
  poly(g, [[30, 44], [42, 44], [36, 62]], "#2c8c94"); poly(g, [[34, 46], [38, 46], [40, 70], [36, 76], [32, 70]], "#c03028");
  line(g, [[30, 44], [34, 78], [34, 116]], 1.5, "#8c98ac"); line(g, [[42, 44], [38, 78]], 1.5, "#646c84");
  ell(g, 20, 90, 5, 4, "#a0642c"); ell(g, 51, 74, 4, 3, "#8cbc34"); ell(g, 48, 100, 5, 3, "#48405c"); box(g, 46, 60, 9, 1, "#646c84"); box(g, 48, 55, 2, 6, "#c03028"); box(g, 51, 55, 2, 6, "#2c50a0");
  line(g, [[17, 54], [8, 76], [22, 92]], 10, "#c8d0dc"); ell(g, 25, 92, 5, 5, "#e8a878");
  const a = f ? 60 : 64;
  line(g, [[56, 54], [64, 72], [58, a]], 10, "#98a4b8"); ell(g, 57, a - 6, 5, 5, "#2c8c94");
  poly(g, [[54, a - 32], [59, a - 32], [59, a - 22], [66, a - 8], [47, a - 8], [54, a - 22]], "#d8f0f0"); poly(g, [[52, a - 17 + f * 2], [61, a - 17 - f * 2], [66, a - 8], [47, a - 8]], "#8cbc34");
  for (const [x, y] of f ? [[56, a - 37], [60, a - 43]] : [[57, a - 35], [54, a - 41]]) ell(g, x, y, 2, 2, "#c0e060");
  box(g, 31, 36, 10, 11, SKIN_D);
  for (let i = 0; i < 13; i++) { const q = rad(-200 + i * 18.5), r = 24 + ((i * 7) % 5) - f; line(g, [[36 + 9 * Math.cos(q), 22 + 9 * Math.sin(q)], [36 + r * Math.cos(q), 22 + r * 0.9 * Math.sin(q)]], 5, i % 2 ? "#fcfcfc" : "#c4ccdc"); }
  ell(g, 36, 17, 18, 16, "#e4e8f0");
  ell(g, 36, 26, 11, 14, rgrad(g, 31, 20, 22, "#fce0c0", SKIN, SKIN_D));
  box(g, 23, 20, 26, 3, "#383844");
  for (const s of [-1, 1]) { ell(g, 36 + s * 6, 22, 6, 5.5, "#646c84"); ell(g, 36 + s * 6, 22, 4.5, 4, "#8cd8e0"); if (f) box(g, 34 + s * 6, 21, 4, 2, "#1c1820"); else ell(g, 36 + s * 5, 22, 1.5, 2, "#1c1820"); box(g, 33 + s * 6, 19, 2, 1, "#fcfcfc"); }
  ell(g, 36, 29, 2.5, 3, "#f0987c"); poly(g, [[29, 33], [43, 32], [40, 37], [32, 37]], "#701418"); box(g, 31, 33, 11, 1, "#fcf8e8");
}

// ---------- animals, facing right ----------
const FUR = {
  agouti: { c: "#8c6434", l: "#cca468", d: "#543818" }, albino: { c: "#e8e8ec", l: "#fcfcfc", d: "#a8a8b4", eye: "#d83c50" },
  self: { c: "#5c5048", l: "#8c7c64", d: "#38302c" }, hooded: { c: "#e8e8ec", l: "#fcfcfc", d: "#a8a8b4", hood: "#2c2830" },
};
function rodent(g, o, big, f) {
  g.save(); if (big) g.scale(1.45, 1.35);
  line(g, [[6, 10], [3, 11 - f], [1, 8 + f]], 1.3, "#f0a0a0");
  for (const x of f ? [8, 13, 17] : [9, 12, 16]) line(g, [[x, 11], [x + (f ? 1 : -0.5), 13]], 1.5, "#e08890");
  ell(g, 11, 8.5, 7, 4.3, vgrad(g, 4, 13, o.l, o.c, o.d)); ell(g, 8.5, 8.8, 4.2, 4, vgrad(g, 5, 13, o.l, o.c, o.d));
  const h = o.hood || o.c;
  if (o.hood) { ell(g, 15.5, 8, 3.6, 3.6, h); line(g, [[7, 5.2], [14, 4.8]], 1.6, h); }
  ell(g, 18, 8.3, 4, 3.3, o.hood ? h : vgrad(g, 5, 12, o.l, o.c, o.d)); poly(g, [[19, 6], [23, 9.2], [19, 11.3]], h);
  ell(g, 16.2, 4.8, 2.1, 2.2, o.hood ? h : o.d); ell(g, 16.4, 5, 1.2, 1.3, "#f0a0a0");
  g.restore();
  const k = big ? 1.45 : 1;
  box(g, Math.round(19 * k), Math.round(7 * (big ? 1.35 : 1)), big ? 2 : 2, 2, o.eye || (o.hood ? "#fcf8e8" : "#0c0c14"));
  box(g, Math.round(22 * k), Math.round(8.7 * (big ? 1.35 : 1)), 2, 1, "#f07888");
}
function pup(g, o) { ell(g, 5, 4, 4, 2.6, o.pup); ell(g, 8.5, 3.6, 2, 2, o.pup); box(g, 9, 3, 1, 1, "#50242c"); line(g, [[1, 4], [0, 3]], 1, "#d87880"); }
const beast = (o, big) => { const f = [0, 1].map((i) => sprite(big ? 36 : 25, big ? 19 : 15, (g) => rodent(g, o, big, i), "#2c1c18")); return { 1: f, [-1]: f.map(flip) }; };
const kid = (c) => { const f = sprite(12, 8, (g) => pup(g, { pup: c }), "#6c3438"); return { 1: [f, f], [-1]: [flip(f), flip(f)] }; };

// ---------- containers ----------
const GLASS = "#7898a4";
function bottlePath(g, i = 0) {
  g.beginPath(); g.moveTo(17 + i, 12); g.lineTo(17 + i, 22); g.quadraticCurveTo(1 + i, 26, 1 + i, 40); g.lineTo(1 + i, 106 - i); g.quadraticCurveTo(1 + i, 113 - i, 8 + i, 113 - i);
  g.lineTo(52 - i, 113 - i); g.quadraticCurveTo(59 - i, 113 - i, 59 - i, 106 - i); g.lineTo(59 - i, 40); g.quadraticCurveTo(59 - i, 26, 43 - i, 22); g.lineTo(43 - i, 12); g.closePath();
}
const bottleBack = (g) => { bottlePath(g); g.fillStyle = hgrad(g, 0, 60, "#a4c4cc", "#d8ece8", "#c4dcdc", "#80a0ac"); g.fill(); };
function bottleFront(g) {
  bottlePath(g, 0.5); g.strokeStyle = "#2c4450"; g.lineWidth = 2; g.stroke();
  line(g, [[4, 42], [4, 104]], 1.5, "#fcfcfc"); line(g, [[56, 42], [56, 104]], 1.5, GLASS); line(g, [[8, 110], [52, 110]], 1.5, GLASS);
  line(g, [[9, 34], [9, 72]], 3, "#fcfcfc"); line(g, [[9, 80], [9, 88]], 3, "#fcfcfc"); line(g, [[50, 32], [53, 38]], 1.5, "#fcfcfc");
  round(g, 14, 9, 32, 6, 2, "#d8ece8"); line(g, [[15, 14], [45, 14]], 1, "#4c6478");
  round(g, 16, 0, 28, 12, 5, hgrad(g, 16, 44, "#fcfcfc", "#ece4d4", "#b4a890"));
  for (let i = 0; i < 14; i++) box(g, 18 + rnd() * 22, 2 + rnd() * 8, 2, 1, "#c8bca4");
}
function medium(g, a, b, c) { // 56x64, drawn bottom-aligned
  g.beginPath(); g.moveTo(0, 0); g.lineTo(56, 0); g.lineTo(56, 57); g.quadraticCurveTo(56, 63, 49, 63); g.lineTo(7, 63); g.quadraticCurveTo(0, 63, 0, 57); g.closePath();
  g.fillStyle = hgrad(g, 0, 56, a, b, c); g.fill(); g.save(); g.clip();
  for (let i = 0; i < 60; i++) box(g, rnd() * 56, rnd() * 64, 2, 1, rnd() < 0.5 ? a : c);
  g.restore();
}
function cageBack(g, w, h, dirty) {
  round(g, 1, 9, w - 2, h - 10, 6, vgrad(g, 9, h, "#5c7480", "#98b0b8", "#b8ccd0")); box(g, 5, 13, w - 10, 3, "#48606c");
  g.save(); g.beginPath(); g.roundRect(1, 9, w - 2, h - 10, 6); g.clip();
  const [a, b, c] = dirty ? ["#8c6434", "#5c3c20", "#38240c"] : ["#f4dca8", "#d8b478", "#a88048"];
  g.beginPath(); g.moveTo(0, h - 17); g.bezierCurveTo(w * 0.3, h - 22, w * 0.6, h - 13, w, h - 20); g.lineTo(w, h); g.lineTo(0, h); g.fillStyle = vgrad(g, h - 21, h, a, b, c); g.fill();
  for (let i = 0; i < w * 1.3; i++) { const x = rnd() * w, y = h - 15 + rnd() * 14; line(g, [[x, y], [x + 3, y + rnd() * 2 - 1]], 1, rnd() < 0.5 ? a : c); }
  if (dirty) for (let i = 0; i < 26; i++) box(g, 3 + rnd() * (w - 6), h - 15 + rnd() * 12, 2, 2, "#1c1008");
  g.restore();
}
function cageFront(g, w, h, full) {
  g.strokeStyle = "#2c3c48"; g.lineWidth = 2; g.beginPath(); g.roundRect(1, 9, w - 2, h - 10, 6); g.stroke();
  line(g, [[4, 18], [4, h - 9]], 1.5, "#f0f8fc"); line(g, [[w - 5, 18], [w - 5, h - 9]], 1.5, "#6c8894"); line(g, [[9, h - 4], [w - 9, h - 4]], 1, "#f0f8fc");
  // feed hopper hanging in from the wire lid
  const x0 = w - 21, x1 = w - 4;
  poly(g, [[x0, 9], [x1, 9], [x1 - 4, 30], [x0 + 4, 30]], "#38404c");
  if (full) for (let y = 11; y < 29; y += 4) for (let x = x0 + 3 + ((y >> 2) % 2) * 2; x < x1 - 4; x += 5) round(g, x, y, 4, 3, 1, (x + y) % 3 ? "#b0743c" : "#d89c58");
  for (let i = 0; i <= 4; i++) line(g, [[x0 + i * 4.25, 9], [x0 + 4 + i * 2.25, 30]], 1, "#d8e0e8");
  line(g, [[x0 + 4, 30], [x1 - 4, 30]], 1.5, "#d8e0e8");
  // lid rail and bars
  for (let x = 4; x < w - 2; x += 5) line(g, [[x, 3], [x, 9]], 1, "#a4b0bc");
  box(g, 1, 8, w - 2, 3, "#c4d0d8"); box(g, 1, 11, w - 2, 1, "#2c3c48"); box(g, 2, 2, w - 4, 2, "#e8f0f4");
  // water bottle lying on the lid
  round(g, 6, 0, 24, 8, 3, vgrad(g, 0, 8, "#bcdcfc", "#4c84d8")); box(g, 28, 1, 5, 6, "#d83c2c"); box(g, 9, 1, 14, 1, "#fcfcfc");
}
function house(g) {
  round(g, 1, 3, 24, 16, 6, vgrad(g, 3, 19, "#f88068", "#d83c2c", "#8c1418")); round(g, 7, 9, 11, 12, 5, "#1c1018");
  for (const x of [5, 13, 20]) box(g, x, 5, 2, 1, "#fcd0c0"); box(g, 0, 19, 26, 2, "#701018");
}

// ---------- portraits: 88x104, front view ----------
function face(g, o) {
  box(g, 0, 0, 88, 104, o.bg); g.fillStyle = rgrad(g, 26, 26, 90, "rgba(255,255,255,0.3)", "rgba(0,0,0,0.45)"); g.fillRect(0, 0, 88, 104);
  o.behind?.(g);
  poly(g, [[4, 104], [8, 88], [30, 78], [58, 78], [80, 88], [84, 104]], hgrad(g, 4, 84, mul(o.coat, 1.25), o.coat, mul(o.coat, 0.5)));
  poly(g, [[34, 66], [54, 66], [55, 82], [44, 90], [33, 82]], SKIN_D);
  poly(g, [[30, 78], [44, 92], [38, 100], [26, 82]], o.collar || mul(o.coat, 1.4)); poly(g, [[58, 78], [44, 92], [50, 100], [62, 82]], mul(o.collar || o.coat, 0.75));
  if (o.tie) poly(g, [[41, 90], [47, 90], [50, 104], [38, 104]], o.tie);
  const sk = o.skin || [SKIN_L, SKIN, SKIN_D];
  for (const s of [-1, 1]) ell(g, 44 + s * 20, 50, 4, 6, s < 0 ? sk[1] : sk[2]);
  g.beginPath(); g.moveTo(24, 40); g.bezierCurveTo(24, 16, 64, 16, 64, 40); g.bezierCurveTo(64, 60, 56, 75, 44, 75); g.bezierCurveTo(32, 75, 24, 60, 24, 40);
  g.fillStyle = rgrad(g, 36, 36, 42, ...sk, mul(sk[2], 0.7)); g.fill();
  ell(g, 33, 57, 5, 3, "rgba(220,90,70,0.3)"); ell(g, 55, 57, 5, 3, "rgba(200,70,60,0.3)");
  poly(g, [[43, 44], [48, 57], [40, 57]], sk[2]); poly(g, [[42, 44], [44, 55], [40, 56]], sk[0]); line(g, [[40, 58], [47, 58]], 1.5, mul(sk[2], 0.6));
  for (const s of [-1, 1]) {
    const x = 44 + s * 9;
    ell(g, x, 47, 5, o.squint ? 2 : 3.2, "#fcf8e8"); ell(g, x + 0.5, 47, 2.4, o.squint ? 2 : 2.8, o.eye || "#4c3418"); box(g, x, 46, 1, 1, "#fcfcfc");
    line(g, [[x - 5, 44.5], [x, 43], [x + 5, 44.5]], 1.5, "#50241c"); line(g, [[x - s * 5, 38 + (o.brow || 0)], [x + s * 5, 38]], 3, o.hair);
  }
  if (o.grin) { poly(g, [[34, 62], [54, 62], [50, 69], [38, 69]], "#701418"); box(g, 36, 62, 17, 3, "#fcfcfc"); }
  else line(g, [[37, 65], [44, 65 - (o.smile || 0)], [51, 65]].map(([x, y], i) => [x, i === 1 ? y + 2 * (o.smile || 0) : y]), 2, "#8c2c2c");
  o.front?.(g);
}
const hairCap = (c, y = 34) => (g) => { g.beginPath(); g.moveTo(22, 46); g.bezierCurveTo(16, 6, 72, 6, 66, 46); g.lineTo(62, y + 4); g.bezierCurveTo(56, y - 8, 40, y - 6, 34, y - 4); g.lineTo(26, y + 4); g.closePath(); g.fillStyle = vgrad(g, 12, 46, mul(c, 1.6), c, mul(c, 0.6)); g.fill(); };
const specs = (g, c, r) => { g.strokeStyle = c; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.arc(44 + s * 9.5, 47, r, 0, 7); g.stroke(); } line(g, [[42, 46], [46, 46]], 2, c); };

const FACES = {
  "Funder"(g) { // never seen: a chair, a window, a city
    box(g, 0, 0, 88, 104, vgrad(g, 0, 90, "#281c4c", "#8c2c54", "#f0b428"));
    ell(g, 66, 22, 8, 8, "#fcf0a0");
    for (let x = 0, i = 0; x < 88; x += 11, i++) { const h = 26 + ((i * 17) % 30); box(g, x, 92 - h, 10, h, i % 2 ? "#1c1838" : "#141028"); for (let y = 96 - h; y < 88; y += 6) for (const q of [2, 6]) if ((x * y + q) % 5 < 2) box(g, x + q, y, 2, 3, "#f8dc78"); }
    for (const x of [28, 59]) box(g, x, 0, 3, 92, "#383844"); box(g, 0, 90, 88, 14, "#2c180c"); box(g, 0, 90, 88, 2, "#8c5424");
    round(g, 18, 28, 52, 84, 16, hgrad(g, 18, 70, "#8c1418", "#500c14", "#1c0408"));
    for (const [x, y] of [[32, 46], [44, 42], [56, 46], [38, 60], [50, 60], [32, 74], [44, 76], [56, 74]]) { ell(g, x, y, 2, 2, "#f0b428"); line(g, [[x, y], [x + 5, y + 7]], 1, "#280408"); }
    line(g, [[70, 92], [78, 80]], 8, "#383848"); ell(g, 79, 76, 5, 5, SKIN); box(g, 76, 64, 9, 11, "#fcf8e8"); box(g, 84, 66, 3, 5, "#fcf8e8"); line(g, [[78, 60], [80, 56], [78, 52]], 1.5, "#d0c0a0");
  },
  "Mad Scientist": (g) => face(g, { bg: "#0c6068", coat: "#dce4ec", collar: "#fcfcfc", tie: "#c03028", hair: "#e8ecf4", grin: true,
    behind: (q) => { ell(q, 44, 36, 32, 30, "#d4dae6"); for (let i = 0; i < 19; i++) { const a = rad(-205 + i * 12.8), r = 38 + ((i * 11) % 9); line(q, [[44, 40], [44 + r * Math.cos(a), 40 + r * Math.sin(a)]], 8, i % 2 ? "#fcfcfc" : "#b4bccc"); } },
    front: (q) => { box(q, 20, 44, 48, 5, "#383844"); for (const s of [-1, 1]) { ell(q, 44 + s * 10, 47, 11, 9, "#646c84"); ell(q, 44 + s * 10, 47, 8.5, 7, rgrad(q, 42 + s * 10, 44, 12, "#e0fcfc", "#8cd8e0", "#2c8c94")); ell(q, 44 + s * 8, 48, s < 0 ? 3 : 1.5, s < 0 ? 3 : 1.5, "#0c0c14"); } line(q, [[29, 26], [36, 23], [44, 25], [53, 22]], 1.5, SKIN_D); } }),
  "Bureaucrat": (g) => face(g, { bg: "#50503c", coat: "#6c6c74", collar: "#e8e4d4", tie: "#5c6c44", hair: "#5c5448", squint: true, skin: ["#ece0c8", "#ccb898", "#8c7c64"],
    front: (q) => { hairCap("#5c5448", 28)(q); specs(q, "#1c1820", 8); round(q, 62, 78, 20, 7, 2, "#8c1418"); box(q, 69, 66, 6, 13, "#a0642c"); ell(q, 72, 65, 5, 4, "#b0743c"); } }),
  "Inspector": (g) => face(g, { bg: "#384860", coat: "#4c4c64", collar: "#e8e8ec", tie: "#a82420", hair: "#484850", brow: 5, squint: true, smile: -1,
    front: (q) => { poly(q, [[4, 34], [12, 28], [76, 28], [84, 34], [70, 37], [18, 37]], "#20202c"); poly(q, [[22, 29], [25, 8], [38, 4], [44, 8], [52, 4], [63, 9], [66, 29]], vgrad(q, 4, 30, "#646478", "#383848")); box(q, 22, 23, 44, 6, "#a82420"); poly(q, [[33, 61], [44, 58], [55, 61], [50, 63], [38, 63]], "#484850"); line(q, [[70, 100], [78, 74]], 4, "#d83c2c"); poly(q, [[76, 75], [80, 76], [80, 68]], "#1c1820"); } }),
  "Edward Creek": (g) => face(g, { bg: "#a86808", coat: "#2c5c9c", collar: "#fcf8e8", hair: "#1c1410", grin: true, brow: -3,
    front: (q) => { hairCap("#241810", 30)(q); line(q, [[34, 18], [46, 15], [56, 20]], 2, "#6c5c54"); line(q, [[37, 60], [43, 59]], 2, "#241810"); line(q, [[45, 59], [51, 60]], 2, "#241810"); poly(q, [[44, 92], [32, 86], [32, 98]], "#d83c2c"); poly(q, [[44, 92], [56, 86], [56, 98]], "#a82420"); box(q, 52, 65, 2, 2, "#f0b428"); } }),
  "Facilities": (g) => face(g, { bg: "#48606c", coat: "#e07818", collar: "#f8dc78", hair: "#543018", eye: "#2c5c9c",
    front: (q) => { poly(q, [[18, 34], [22, 14], [44, 6], [66, 14], [70, 34]], vgrad(q, 6, 34, "#fcf0a0", "#f0b428", "#a86808")); round(q, 14, 31, 60, 6, 3, "#c88810"); box(q, 41, 7, 6, 24, "#fcf0a0"); poly(q, [[28, 66], [34, 58], [44, 60], [54, 58], [60, 66], [50, 65], [44, 63], [38, 65]], "#6c3c18"); } }),
  "Keeper": (g) => face(g, { bg: "#2c5840", coat: "#f0f4f8", collar: "#fcfcfc", hair: "#1c1828", smile: 1.5, eye: "#2c6c44",
    behind: (q) => { poly(q, [[52, 14], [70, 18], [80, 32], [80, 58], [73, 76], [68, 52], [60, 40]], "#1c1828"); line(q, [[70, 28], [75, 40], [75, 60]], 2, "#4c4468"); },
    front: (q) => { hairCap("#1c1828", 32)(q); poly(q, [[59, 19], [66, 17], [69, 27], [63, 29]], "#2ca098"); poly(q, [[14, 86], [26, 80], [72, 104], [48, 104]], "#f0b428"); line(q, [[16, 88], [50, 104]], 1.5, "#fcf0a0"); line(q, [[26, 82], [70, 104]], 1.5, "#a86808"); } }),
  "PA"(g) {
    box(g, 0, 0, 88, 104, vgrad(g, 0, 104, "#a4b8a0", "#4c6c54"));
    for (let y = 60; y < 104; y += 14) for (let x = (y % 4) * 6 - 12; x < 88; x += 24) panel(g, x, y, 23, 13, "#c8d8c4", "#ecf4e4", "#78947c", 1);
    ell(g, 50, 62, 30, 26, "rgba(16,24,16,0.4)");
    line(g, [[66, 50], [80, 50], [80, 104]], 5, "#38404c"); panel(g, 60, 38, 18, 24, "#8c98a4");
    poly(g, [[62, 42], [62, 58], [22, 80], [22, 20]], vgrad(g, 20, 80, "#f0f8fc", "#a4b8c8", "#4c6478"));
    ell(g, 22, 50, 9, 30, "#4c6478"); ell(g, 23, 50, 7, 26, "#1c2834"); ell(g, 27, 50, 4, 9, "#a4b8c8");
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(24, 50, 16 + i * 6, 2.5, 3.8); g.strokeStyle = "#f8dc78"; g.lineWidth = 2; g.stroke(); }
  },
};

// ---------- status bar icons, 18x18 ----------
const ICONS = {
  day(g) { panel(g, 1, 2, 16, 15, "#fcf8e8", "#fcfcfc", "#8c8c94", 1); box(g, 1, 2, 16, 5, "#d83c2c"); for (const x of [4, 12]) box(g, x, 0, 2, 4, "#646c84"); for (let i = 0; i < 6; i++) box(g, 4 + (i % 3) * 4, 9 + (i > 2) * 4, 2, 2, "#383844"); },
  coin(g) { ell(g, 9, 9, 8, 8, "#a86808"); ell(g, 8.5, 8.5, 7, 7, rgrad(g, 6, 5, 12, "#fcf0a0", "#f0b428", "#a86808")); sign(g, "$", 9.5, 5, "#6c3c04"); },
  trust(g) { poly(g, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const r = i % 2 ? 4 : 9, a = -Math.PI / 2 + (i * Math.PI) / 5; return [9 + r * Math.cos(a), 9 + r * Math.sin(a)]; }), vgrad(g, 0, 18, "#fcf0a0", "#f0b428")); },
  mail(g) { panel(g, 1, 4, 16, 11, "#fcf8e8", "#fcfcfc", "#a4a4ac", 1); line(g, [[2, 5], [9, 11], [16, 5]], 1.5, "#646c84"); },
  memo(g) { poly(g, [[3, 1], [12, 1], [16, 5], [16, 17], [3, 17]], "#f8dc78"); poly(g, [[12, 1], [16, 5], [12, 5]], "#a86808"); for (const y of [7, 10, 13]) box(g, 5, y, 9, 1, "#6c3c18"); },
  disk(g) { panel(g, 1, 1, 16, 16, "#3c64a4", "#8cb4f0", "#1c2c58", 1); box(g, 5, 2, 8, 5, "#d8e0e8"); box(g, 10, 3, 2, 3, "#383844"); box(g, 4, 9, 10, 7, "#fcf8e8"); box(g, 6, 11, 6, 1, "#a4a4ac"); },
};
const all = (t, w, h, amp) => Object.fromEntries(Object.entries(t).map(([k, f]) => [k, paint(w, h, f, amp)]));

// Mouse pointers as CSS cursors: arrow, hand (Do) and eye (Look), like the SCI icon bar.
const POINTERS = {
  arrow: ["X", "XX", "XoX", "XooX", "XoooX", "XooooX", "XoooooX", "XooooooX", "XoooooooX", "XoooooXXXX", "XooXooX", "XoX XooX", "XX  XooX", "X    XooX", "     XooX", "      XX"],
  hand: ["    XX", "   XooX", "   XooX", "   XooX", "   XooXXX", "   XooXooXXX", "   XooXooXooXX", " XXXooXooXooXoX", "XooXooooooooXoX", "XoooXoooooooooX", " XooXoooooooooX", "  XoooooooooooX", "  XooooooooooX", "   XoooooooooX", "    XooooooooX", "    XXXXXXXXXX"],
  eye: ["", "", "", "     XXXXXX", "   XXooooooXX", "  XoooXXXXoooX", " XoooXXooXXoooX", "XooooXXoXXXooooX", " XoooXXXXXXoooX", "  XoooXXXXoooX", "   XXooooooXX", "     XXXXXX"],
};
export const pointer = (kind, k) => {
  const c = paint(16 * k, 16 * k, (g) => POINTERS[kind].forEach((r, y) => [...r].forEach((q, x) => q !== " " && box(g, x * k, y * k, k, k, q === "X" ? "#08080c" : "#fcf8e8"))));
  const [x, y] = { arrow: [0, 0], hand: [5, 0], eye: [8, 7] }[kind];
  return `url(${c.toDataURL()}) ${x * k} ${y * k}, pointer`;
};

// Title lettering: the game font scaled up, with a gradient face and a bevel.
export function logo(g, str, cx, y, n, cs) {
  const u = 1 << n, w = str.length * 6 * u, face_ = paint(w, 8 * u, (q) => { [...str].forEach((ch, i) => mask(ch, n).forEach((row, j) => row.forEach((on, k) => on && box(q, i * 6 * u + k, j, 1, 1, "#fff")))); });
  const tint = (c) => paint(w, 8 * u, (q) => { q.drawImage(face_, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = c(q); q.fillRect(0, 0, w, 8 * u); }, 10);
  const x = Math.round(cx - (w - u) / 2), dark = tint(() => "#1c0c14"), lit = tint(() => "#fcf8e8"), deep = tint(() => "#6c1c18"), top = tint((q) => vgrad(q, 0, 7 * u, ...cs));
  for (let i = 7; i > 0; i--) g.drawImage(i > 5 ? dark : deep, x + i, y + i);
  for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) g.drawImage(dark, x + a, y + b);
  g.drawImage(lit, x - 1, y - 1); g.drawImage(top, x, y);
}

export const makeSprites = () => ({
  folk: Object.fromEntries(Object.entries(FOLK).map(([k, o]) => [k, walker(o)])),
  back: sprite(64, 168, (g) => personBack(g, FOLK.player)),
  coworker: sprite(96, 88, coworker),
  scientist: [0, 1].map((f) => sprite(72, 116, (g) => scientist(g, f))),
  beast: {
    mouse: { agouti: beast(FUR.agouti), albino: beast(FUR.albino) },
    rat: { self: beast(FUR.self, true), hooded: beast(FUR.hooded, true) },
    pup: { dark: kid("#c08870"), pale: kid("#f8b8b8") },
  },
  bottle: { back: paint(60, 114, bottleBack), front: paint(60, 114, bottleFront), fresh: paint(56, 64, (g) => medium(g, "#f4dca8", "#d8a860", "#a87838")), dry: paint(56, 64, (g) => medium(g, "#8c6434", "#6c4824", "#38240c")) },
  cage: Object.fromEntries([["mouse", 62], ["rat", 84]].map(([k, w]) => [k, {
    clean: paint(w, 72, (g) => cageBack(g, w, 72, false), 8), dirty: paint(w, 72, (g) => cageBack(g, w, 72, true), 8),
    full: paint(w, 72, (g) => cageFront(g, w, 72, true)), empty: paint(w, 72, (g) => cageFront(g, w, 72, false)),
  }])),
  house: sprite(26, 22, house),
  face: all(FACES, 88, 104, 10),
  icon: all(ICONS, 18, 18, 0),
});
