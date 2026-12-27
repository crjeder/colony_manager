import {
  lvl, sp, curGoal, tier, overdueWindow, rulesOf, blocked, box, rackOf, inBox, weaned, mature, adults, overfull, keeperOf, keeperWorks,
  label, flyCount, broodCount, sepiaCount, eligibleCount, flyPreview, cagePreview, geneText, knownG, expPlan, ruleCheck, lineStock,
  freeSlots, closing,
} from "./sim.js";
import { LOCI, PRICE, GENETICS_PAGES, RACKS_PER_ROOM, MAX_ROOMS } from "./data.js";
import { ART, COL } from "./art.js";
import { wrap } from "./screen.js";

// room: 0 Office, 1 Lab, 2+k Animal room k. px,py/tx,ty: where the avatar's feet are and go; then: run on arrival.
// seen: newest memo already shown as a dialog. dlg: the one on screen (main.js stops the clock meanwhile).
export const view = { title: true, dlg: null, seen: 0, note: "", npc: null, visitKey: null, tab: null, t: 0, level: -1 };
export const resetView = (s) => Object.assign(view, { room: s.level <= 1 ? 2 : 0, rack: [0, 0, 0], sel: null, slot: null, win: null, look: null, pf: 0, mailSel: null,
  moving: null, picked: new Set(), page: 0, px: s.level ? 82 : 268, tx: s.level ? 82 : 268, py: 192, ty: 192, tf: s.level ? 1 : -1, face: 1, back: false, then: null, level: s.level, seenClear: false,
  title: false, npc: null, seen: s.day ? Math.max(0, ...s.memos.map((m) => m.id)) : 0 });
// Things on the wall are used from behind (back = true); f 0 keeps the walking direction.
const walk = (x, f, then, y = 166, back = true) => Object.assign(view, { tx: x, ty: y, tf: f, then: then || null, back });
const open = (win, tab = null) => { view.win = win; view.tab = tab; view.page = 0; view.look = null; };
const look = (m) => () => (view.look = m);

const pct = (q) => (q * 100).toFixed(q < 0.1 && q > 0 ? 1 : 0) + "%";
const words = (q) => (q >= 0.95 ? "almost certain" : q >= 0.6 ? "likely" : q >= 0.4 ? "toss-up" : q >= 0.1 ? "unlikely" : "slim");
const oneIn = (q, what) => (q <= 0 ? `no ${what}` : q >= 0.99 ? `all ${what}` : `about 1 in ${Math.max(2, Math.round(1 / q))} ${what}`);
const hash = (n) => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
const money = (v) => (v < 0 ? "-$" : "$") + Math.floor(Math.abs(v));
const goalLoci = (s) => { const g = curGoal(s); return Object.keys({ ...(g?.pheno || {}), ...(g?.known || {}) }); };

function shortPheno(s, a) {
  const w = a.g.K === 2 ? "*" : "";
  if (sp(s).key === "mouse") return (a.g.C === 2 ? "albino" : "agouti") + w;
  return (a.g.H === 2 && a.g.D === 2 ? "hd doc" : a.g.H === 2 ? "hooded" : a.g.D === 2 ? "docile" : "self") + w;
}
function shortGenes(s, a, loci = sp(s).loci) {
  return loci.map((l) => {
    const k = knownG(a.know[l]);
    return k >= 0 ? [l + l, l + l.toLowerCase(), l.toLowerCase() + l.toLowerCase()][k] : `${l}?${Math.round(a.know[l][1] * 100)}`;
  }).join(" ");
}
function lookAnimal(s, a) {
  const age = s.day - a.born, genes = sp(s).loci.map((l) => {
    if (knownG(a.know[l]) >= 0) return `${l}: known ${shortGenes({ ...s }, { know: { [l]: a.know[l] } }, [l])}`;
    return `${l}: ${pct(a.know[l][1])} carrier of ${LOCI[l].rec} (${a.src === "house" ? "pedigree" : "records"})`;
  });
  const st = [a.preg && `pregnant, due day ${a.preg.due}`, a.reserve && "reserved", a.line && "line stock", a.busy > s.day && `in an experiment until day ${a.busy}`,
    a.testing > s.day && `gene test ready day ${a.testing}`].filter(Boolean);
  return `${label(s, a)}, ${a.sex === "m" ? "male" : "female"}, ${age >= 0 ? age + " days" : "adult"}${!weaned(s, a) ? " (unweaned)" : ""}. ` +
    `${phenoLong(s, a)}. ${s.level >= 2 ? genes.join("; ") + ". " : ""}Health ${a.health | 0}, stress ${a.stress | 0}. ${a.src === "catalog" ? "Bought from Edward Creek. " : a.src === "founder" ? "Founder. " : "Bred here. "}${st.join(", ")}`;
}
const phenoLong = (s, a) => { const t = sp(s).loci.filter((l) => a.g[l] === 2).map((l) => LOCI[l].rec); return t.length ? t.join(", ") : "wild type"; };

// ---------- moving things ----------
// Sprites are 64x168 native with the feet at y 164: (x, y) is where the feet stand.
const figure = (scr, img, x, y) => scr.img(img, x - 16, y - 82);
const gait = (t) => 1 + (Math.floor(t / 130) % 4);

function drawAvatar(scr, t) {
  const dt = Math.min(100, t - (view.t || t)), dx = view.tx - view.px, dy = view.ty - view.py, d = Math.hypot(dx, dy);
  view.t = t;
  if (d) {
    const k = Math.min(1, (dt * 0.1) / d);
    view.px += dx * k; view.py += dy * k;
    if (Math.abs(dx) > 1) view.face = Math.sign(dx);
    if (k === 1) { view.px = view.tx; view.py = view.ty; }
  } else {
    view.face = view.tf || view.face;
    if (view.then) { const f = view.then; view.then = null; f(); }
  }
  const walking = view.px !== view.tx || view.py !== view.ty;
  figure(scr, !walking && view.back ? ART.back : ART.folk.player[view.face][walking ? gait(t) : 0], view.px, view.py);
  scr.hot(view.px - 8, view.py - 78, 16, 78, null, look("You. Lab coat, ponytail, 10k personal best. The animals are unimpressed."));
}

// The hired keeper does rounds between the desk and the door side of the rack.
function drawKeeper(scr, s, k, t) {
  const kp = keeperOf(s, k);
  if (!kp || s.day < kp.sickUntil) return;
  const A = 74, B = 250, go = (B - A) / 0.055, stay = 9000, c = (t + k * 5000) % (2 * (go + stay)), y = 164;
  let x, f, w = true;
  if (!keeperWorks(s, kp)) [x, f, w] = [40, 1, false]; // paperwork at the desk
  else if (c < stay) [x, f, w] = [B, -1, false];
  else if (c < stay + go) [x, f] = [B - (c - stay) * 0.055, -1];
  else if (c < 2 * stay + go) [x, f, w] = [A, 1, false];
  else [x, f] = [A + (c - 2 * stay - go) * 0.055, 1];
  figure(scr, ART.folk.keeper[f][w ? gait(t) : 0], x, y);
  scr.hot(x - 7, y - 78, 14, 78, null, look(keeperWorks(s, kp) ? "Your keeper. Feeds, waters and cleans every cage in this room, and hums." : "Your keeper, filling in forms. Nobody is feeding anything."));
}

// Courier and Inspector walk in from the door, do their thing, and leave.
function drawVisitor(scr, s, t) {
  const v = s.visit, key = v && `${s.level}:${v.who}:${v.day}`;
  if (key && key !== view.visitKey && s.day - v.day <= 1) { view.visitKey = key; view.npc = { who: v.who, t0: t, to: v.who === "inspector" ? 120 : 238, stay: v.who === "inspector" ? 3500 : 1500 }; }
  const n = view.npc;
  if (!n) return;
  const e = t - n.t0, go = (284 - n.to) / 0.055, y = 176;
  if (e > 2 * go + n.stay) { view.npc = null; return; }
  const inn = e < go, out = e > go + n.stay;
  const x = inn ? 284 - e * 0.055 : out ? n.to + (e - go - n.stay) * 0.055 : n.to;
  figure(scr, ART.folk[n.who][out ? 1 : -1][inn || out ? gait(t) : 0], x, y);
  scr.hot(x - 8, y - 78, 16, 78, null, look(n.who === "courier" ? "The Courier. Takes what is eligible and shrugs. That is his one joke." : "The Inspector. The hat stays on. The red pen is already out."));
}

// ---------- animal room ----------
const STAND = [[84, 1], [236, -1]];
function layout(s) {
  const S = sp(s);
  if (S.cohort) return { cols: 4, rows: 1, w: 30, h: 51, gap: 4, x0: 94, y0: [58] };
  return S.key === "mouse" ? { cols: 4, rows: 2, w: 31, h: 36, gap: 2.5, x0: 95, y0: [40, 82] } : { cols: 3, rows: 2, w: 42, h: 36, gap: 2.5, x0: 95, y0: [40, 82] };
}
const slotXY = (L, k) => [L.x0 + (k % L.cols) * (L.w + L.gap), L.y0[Math.floor(k / L.cols)]];
function brackets(scr, x, y, w, h, c) {
  for (const [q, o] of [[0, 0.5], [c, 0]]) for (const [cx, sx] of [[x, 1], [x + w, -1]]) for (const [cy, sy] of [[y, 1], [y + h, -1]]) {
    scr.rect(Math.min(cx, cx + sx * 6) + o, cy - (sy < 0 ? 1 : 0) + o, 6, 1, q);
    scr.rect(cx - (sx < 0 ? 1 : 0) + o, Math.min(cy, cy + sy * 6) + o, 1, 6, q);
  }
}
function describe(s, b) {
  if (sp(s).cohort) {
    const n = flyCount(b), sep = sepiaCount(b), p = flyPreview(s, b), brood = broodCount(b);
    return [
      `Bottle ${b.id}: ${n} flies (${sep} sepia), ${brood ? brood + " coming, " : ""}medium ${b.food}d${b.reserve ? ", sepia kept" : ""}`,
      p ? `Day ${p.day}: ~${p.n} new flies, ${oneIn(p.q, "sepia")}${n >= 150 ? " (full: lost)" : p.stop ? " (stopped)" : ""}` : n ? "No breeding pair in this bottle." : "Empty bottle.",
    ];
  }
  const an = inBox(s, b.id), pups = an.filter((a) => !weaned(s, a)).length, pv = cagePreview(s, b);
  const l1 = `Cage ${b.id}: ${adults(s, b.id)}/${sp(s).cap} adults${pups ? `, ${pups} pups` : ""}, food ${Math.max(0, b.food)}d, clean ${b.clean}${b.sick ? ", SICK" : ""}${b.enrich ? ", kit" : ""}`;
  let l2 = pv.why || "";
  if (!pv.why && pv.rows.length) {
    const ph = Object.keys(curGoal(s)?.pheno || {}), loci = ph.length ? ph : sp(s).loci.includes("K") ? ["K"] : [];
    const exp = pv.rows.map((r) => loci.reduce((p, l) => p * r.pr[l], 1)).reduce((x, y) => x + y, 0) * pv.mean;
    l2 = `${pv.rows.length} female(s), ~${pv.mean.toFixed(1)} pups each` + (loci.length ? `, ~${exp.toFixed(1)} ${loci.map((l) => LOCI[l].rec).join(" ")}/round` : "");
  }
  return [l1, l2];
}

function drawBottle(scr, s, b, t, x, y, L) {
  const w = L.w, h = L.h, B = ART.bottle;
  scr.img(B.back, x, y - 6);
  const mh = b.food > 0 ? 14 + b.food * 4 : 10, top = y + h - 1 - mh / 2;
  scr.img(b.food > 0 ? B.fresh : B.dry, x + 1, top, mh);
  scr.rect(x + 1, top, w - 2, 0.5, b.food > 0 ? 15 : 6);
  for (let i = 0; i < Math.min(24, Math.ceil(broodCount(b) / 5)); i++) scr.rect(x + 3 + ((i * 7) % (w - 6)), top + 1 + ((i * 5) % 7) / 2, 1, 1.5, COL.pupa);
  const sep = sepiaCount(b), wild = flyCount(b) - sep;
  let k = 0;
  for (const [n, body, wing] of [[Math.ceil(wild / 4), COL.fly, COL.wing], [Math.ceil(sep / 4), COL.sepia, COL.sepiaWing]])
    for (let i = 0; i < n; i++, k++) { // most sit on the glass, every fourth one flies
      const hh = hash(b.id * 997 + k), r = k % 4 ? 0.6 : 4, v = k % 4 ? 900 : 260;
      const fx = Math.round((x + 6 + (hh % (w - 13)) + r * Math.sin(t / v + k)) * 2) / 2, fy = Math.round((y + 13 + ((hh >>> 8) % (h - 21)) + r * Math.cos(t / (v * 1.2) + k * 1.7)) * 2) / 2;
      scr.rect(fx, fy, 1.5, 1, body); scr.rect(fx, fy - 0.5, 1, 0.5, wing);
    }
  scr.img(B.front, x, y - 6);
  if (view.sel === b.id) brackets(scr, x - 2, y - 8, w + 4, h + 11, 14);
  const tag = String(flyCount(b));
  scr.panel(x + 2, y + h + 2, w - 4, 11, COL.paper);
  scr.text(tag, x + (w - tag.length * 6) / 2 + 0.5, y + h + 4, COL.ink);
  if (b.reserve) scr.shadowText("KEPT", x + 3, y + h + 15, 14);
}

// Where an animal is: it trots to a new spot, then sits for a while. Returns [offset 0..range, direction, moving].
function wander(id, t, range) {
  const P = 2600 + (hash(id) % 3400), n = t / P + (hash(id + 7) % 100), k = Math.floor(n), q = Math.min(1, (n - k) / 0.35);
  const a = hash(id * 31 + k) % (range + 1), b = hash(id * 31 + k + 1) % (range + 1);
  return [a + (b - a) * q, b >= a ? 1 : -1, q < 1 && a !== b];
}
function drawCage(scr, s, b, t, x, y, L) {
  const w = L.w, S = sp(s), C = ART.cage[S.key], h = L.h;
  scr.img(b.clean < 30 ? C.dirty : C.clean, x, y);
  if (b.enrich) scr.img(ART.house, x + w - 15, y + h - 17);
  if (rackOf(s, b).wetUntil > s.day) { scr.rect(x + 1, y + h - 9, w - 2, 7.5, COL.water); scr.rect(x + 1, y + h - 9, w - 2, 0.5, COL.wash); }
  const an = inBox(s, b.id), aw = S.key === "rat" ? 18 : 12.5, ah = S.key === "rat" ? 9.5 : 7.5;
  an.slice(0, 24).map((a) => {
    const pup = !weaned(s, a), hh = hash(a.id), pale = S.key === "mouse" ? a.g.C === 2 : a.g.H === 2;
    const set = pup ? ART.beast.pup[pale ? "pale" : "dark"] : S.key === "mouse" ? ART.beast.mouse[pale ? "albino" : "agouti"] : ART.beast.rat[pale ? "hooded" : "self"];
    const [o, dir, mv] = pup ? [hh % Math.floor(w * 0.55), hh & 1 ? 1 : -1, false] : wander(a.id, t, Math.floor(w - aw - 3));
    const wob = a.g.K === 2 ? Math.round(2 * Math.sin(t / 150 + a.id)) / 2 : 0;
    return { img: set[dir][mv ? Math.floor(t / 110) % 2 : 0], x: x + 1.5 + o + wob, y: y + h - 2 - (pup ? 4 : ah) - ((hh >>> 9) % (pup ? 4 : 8)) };
  }).sort((p, q) => p.y + p.img.height / 2 - q.y - q.img.height / 2).forEach((p) => scr.img(p.img, p.x, p.y));
  scr.img(b.food > 0 ? C.full : C.empty, x, y);
  const n = `${adults(s, b.id)}/${S.cap}`, over = overfull(s, b);
  scr.rect(x + 2, y + 6.5, 20, 9.5, 0); scr.rect(x + 2.5, y + 7, 19, 8.5, over ? 4 : COL.paper);
  scr.text(n, x + 3.5, y + 7.5, over ? 15 : COL.ink);
  if (b.sick) { scr.rect(x + 23, y + 7, 7, 7, 15); scr.rect(x + 25.5, y + 8, 2, 5, 4); scr.rect(x + 24, y + 9.5, 5, 2, 4); }
  if (b.isolate > s.day) { for (let i = 0; i < w - 2; i += 4) scr.rect(x + 1 + i, y + 18, 2, 2, 0); for (let i = 2; i < w - 2; i += 4) scr.rect(x + 1 + i, y + 18, 2, 2, 14); }
  if (view.sel === b.id) brackets(scr, x - 1, y - 1, w + 2, h + 2, 14);
}

// The current goal on the pinned paper; the same board hangs in the Office and in every animal room.
function drawGoals(scr, s, game, joke) {
  const g = curGoal(s);
  scr.text("GOALS", 14, 29, 4);
  if (g) { scr.text(g.id, 14, 39, COL.ink); scr.text(`${s.goal.got}/${g.count}`, 12, 49, 9); scr.text(`by ${s.goal.start + g.window}`, 14, 59, s.day > s.goal.start + g.window ? 4 : COL.ink); }
  else scr.text(s.cleared !== null ? "DONE" : "none", 14, 39, 2);
  scr.hot(6, 20, 64, 56, () => walk(40, -1, () => { open("goals"); game.act({ type: "tut", key: "goals" }); }), look(joke));
}
const floor = (scr) => scr.hot(0, 152, 320, 48, (x, y) => walk(Math.max(10, Math.min(310, x)), 0, null, Math.max(164, Math.min(197, y)), false), null, true);

function drawAnimalRoom(scr, s, t, game) {
  const k = view.room - 2, S = sp(s), L = layout(s);
  scr.img(ART.room[S.cohort ? "fly" : "mammal"], 0, 12);
  floor(scr);
  drawGoals(scr, s, game, "A copy of the goal board. The original is in the Office.");
  const racks = s.racks.filter((r) => r.room === k);
  view.rack[k] = Math.min(view.rack[k], Math.max(0, racks.length - 1));
  const rack = racks[view.rack[k]];
  scr.hot(91, 30, 138, 126, null, look(`A rack with ${S.perRack} ${S.boxName} slots. Facilities promised more. Facilities promise a lot.`));
  const sign = k === 0 ? "LAB" : `ROOM ${k}`;
  scr.small(sign, 287.5 - sign.length * 1.5, 91, COL.ink);
  // rack tabs
  let tx = 94;
  racks.forEach((r, i) => { tx += scr.button(`R${i + 1}`, tx, 13, () => { view.rack[k] = i; view.sel = null; view.slot = null; }, look(`Rack ${i + 1} of Animal room ${k + 1}.`), i === view.rack[k]) + 1; });
  if (racks.length < RACKS_PER_ROOM) scr.button("+", tx, 13, () => game.act({ type: "buyRack", room: k }), look(`Buy another rack for this room: $${S.rack}, ${S.perRack} slots.`));
  if (rack) for (let slot = 0; slot < S.perRack; slot++) {
    const [x, y] = slotXY(L, slot), b = s.boxes.find((q) => q.rack === rack.id && q.slot === slot);
    const stand = STAND[(slot % L.cols) < L.cols / 2 ? 0 : 1];
    if (b) {
      (S.cohort ? drawBottle : drawCage)(scr, s, b, t, x, y, L);
      const pick = () => {
        if (view.moving) { game.act({ type: "move", ids: view.moving, to: b.id }); view.moving = null; view.sel = b.id; return; }
        view.sel = b.id; view.slot = null; view.look = null; walk(...stand, null, 168, false);
      };
      const dbl = () => { const again = view.lastClick === b.id && t - view.clickT < 400; pick(); if (!S.cohort && again) openCage(b.id); view.lastClick = b.id; view.clickT = t; };
      scr.hot(x - 1, y - 6, L.w + 2, L.h + 8, dbl, () => { view.sel = b.id; view.look = lookBox(s, b); if (s.level === 0) game.act({ type: "tut", key: "look" }); });
    } else {
      const on = view.slot?.rack === rack.id && view.slot.slot === slot;
      brackets(scr, x + 2, y + 2, L.w - 4, L.h - 4, on ? 14 : 8);
      scr.shadowText("+", x + L.w / 2 - 2.5, y + L.h / 2 - 4, on ? 14 : 7);
      scr.hot(x, y, L.w, L.h, () => { view.sel = null; view.slot = { rack: rack.id, slot }; view.look = null; },
        look(`An empty slot. A new ${S.boxName} costs $${S.box}.`));
    }
  }
  scr.hot(6, 94, 66, 56, null, look(S.cohort ? "Your desk. Laptop, mug, and one drawer that has never opened." : "The keeper's desk. A mug that says WORLD'S OKAYEST KEEPER."));
  scr.hot(233, 27, 30, 48, null, look(S.cohort ? "FLY LIKE A FLY. The flies have not commented." : "PAWS FOR THOUGHT. Someone was paid for this."));
  scr.hot(278, 21, 19, 19, null, look("A clock. One day takes four seconds. It feels longer."));
  scr.hot(310, 116, 9, 28, null, look("A fire extinguisher. Last inspected by someone called 'Gary', who is a mouse."));
  const toRoom = k === 0 ? 1 : view.room - 1;
  scr.hot(266, 47, 42, 104, () => walk(287, 1, () => go(toRoom, k === 0 ? 287 : 24, k === 0 ? -1 : 1)), look(k === 0 ? "Door to the Lab." : `Door to Animal room ${k}.`));
  if (k + 1 < s.rooms) scr.button("<", 1, 118, () => walk(14, -1, () => go(view.room + 1, 280, -1)), look(`To Animal room ${k + 2}.`));
  drawKeeper(scr, s, k, t);
  if (rack && blocked(s, rack.id)) {
    scr.img(ART.coworker, 136, 153);
    scr.shadowText("zZz".slice(0, 1 + (Math.floor(t / 500) % 3)), 178, 146, 15);
    scr.hot(136, 153, 48, 44, null, look(`The Lazy Co-Worker. Asleep against the rack. Coffee ($${PRICE.coffee}) works.`));
  }
  if (k === 0) drawVisitor(scr, s, t);
  const kp = keeperOf(s, k), note = s.level < 2 ? "" : !kp ? "No keeper: hire in the Office" : s.day < kp.sickUntil ? "Keeper: off sick" : keeperWorks(s, kp) ? "" : "Keeper: doing paperwork";
  if (note) { scr.panel(2, 186, note.length * 6 + 7, 12, COL.paper); scr.text(note, 6, 189, 4); }
}

function lookBox(s, b) {
  if (sp(s).cohort) {
    const p = flyPreview(s, b), sep = sepiaCount(b);
    return `Bottle ${b.id}: ${flyCount(b) - sep} wild-type, ${sep} sepia. Health ${b.health}, stress ${b.stress}. ` +
      (p ? `Next batch day ${p.day}: sepia chance ${pct(p.q)} per fly, about ${p.sepia} of ${p.n}.` : "Nobody to mate with.");
  }
  const an = inBox(s, b.id);
  return `Cage ${b.id}: ${an.length} animals. Double-click or Open for the cage card. ${b.isolate > s.day ? `Isolated until day ${b.isolate}.` : ""}`;
}

function go(room, x, f) { Object.assign(view, { room, px: x, tx: x, py: 166, ty: 166, tf: f, face: f, back: false, slot: null }); }
const openCage = (id) => { view.sel = id; view.picked = new Set(); open("cage"); };

// ---------- office and lab ----------
function drawOffice(scr, s, game, t) {
  scr.img(ART.office, 0, 12);
  floor(scr);
  drawGoals(scr, s, game, "The goal board. The Funder updates it from home, in pen.");
  const mail = s.mail.some((m) => !m.answered);
  if (mail && Math.floor(t / 500) % 2) scr.img(ART.icon.mail, 111, 88);
  scr.hot(98, 78, 40, 40, () => walk(118, 1, () => open("pc", "mail")), look(mail ? "The desktop PC. There is mail. It is not important. It will be, if you ignore it." : "The desktop PC. Mail, the animal db, and the save disks."));
  if (s.memos.some((m) => !m.done)) scr.shadowText("!", 151, 94 + (Math.floor(t / 300) % 2), 14);
  scr.hot(141, 102, 27, 16, () => walk(152, 1, () => open("memos")), look("The memo tray. Memos carry everything that matters."));
  scr.hot(177, 32, 54, 120, null, look("A bookshelf. Mostly binders labelled MISC."));
  scr.hot(183, 62, 9, 22, () => walk(200, 1, () => { open("welfare"); game.act({ type: "tut", key: "welfare" }); }), look("The Welfare Handbook. Red, like the inspector's pen."));
  scr.hot(193, 62, 9, 22, () => walk(200, 1, () => { open("genetics"); game.act({ type: "tut", key: "genetics" }); }), look("The Geneticist's Handbook. Blue. One page per level."));
  scr.hot(232, 65, 30, 88, () => walk(246, 1, () => open("shop", "catalog")), look("The Edward Creek kiosk: catalog, upgrades, building, staff."));
  scr.hot(96, 30, 59, 34, null, look("BREED BOLDLY. The Funder had it framed."));
  scr.hot(13, 105, 37, 49, null, look("A filing cabinet. The drawers are labelled MISC and MISC 2."));
  scr.hot(14, 78, 34, 27, null, look("A plant. The only employee with a window seat, and there is no window."));
  scr.hot(265, 47, 44, 104, () => walk(287, 1, () => go(1, 34, 1)), look("Door to the Lab."));
}

function drawLab(scr, s, t) {
  const f = Math.floor(t / 1600) % 4 === 0 ? 1 : 0;
  scr.img(ART.lab, 0, 12);
  floor(scr);
  scr.img(ART.scientist[f], 184, 62);
  scr.img(ART.labDesk, 0, 12);
  // bubbles in the flasks and the busy light of the gene test machine
  [[75, 14], [90, 11], [105, 10]].forEach(([x, c], i) => { for (let j = 0; j < 3; j++) { const q = ((t / 900 + j / 3 + i * 0.4) % 1); scr.rect(x - 2 + ((j * 5 + i) % 5), 112 - Math.round(q * 12) / 2, 1, 1, c); } });
  if (s.animals.some((a) => a.testing > s.day) && Math.floor(t / 250) % 2) scr.rect(155.5, 102.5, 3, 3, 10);
  if (s.running.length) { scr.panel(66, 137, 66, 12, 1); scr.text(`${s.running[0].id} d${s.running[0].until}`.slice(0, 10), 70, 140, 11); }
  scr.hot(11, 47, 44, 104, () => walk(34, -1, () => go(0, 287, -1)), look("Door to the Office."));
  scr.hot(65, 92, 66, 60, () => walk(98, 1, () => open("exps")), look("The experiment bench. Flasks of things."));
  scr.hot(131, 85, 34, 30, () => walk(148, 1, () => open("tests")), look(s.level >= 2 ? "The gene test machine. It hums in a judgemental key." : "The gene test machine. Flies are too small to bother."));
  scr.hot(170, 60, 64, 94, () => walk(178, 1, () => open("scientist")), look("The Mad Scientist. Hand-overs, contracts, surplus. Do not touch the mug."));
  scr.hot(236, 60, 27, 92, () => walk(249, 1, () => open("freezer")), look("The freezer. -80, like the Funder's heart."));
  scr.hot(73, 31, 62, 34, null, look("A periodic table. Someone has added element 119: Synergium."));
  scr.hot(139, 42, 46, 24, null, look("Specimen jars. One is labelled LUNCH."));
  scr.hot(210, 33, 25, 23, null, look("A warning sign. It does not say about what."));
  scr.hot(265, 47, 44, 104, () => walk(287, 1, () => go(2, 280, -1)), look("Door to the animal rooms."));
  if (Math.floor(t / 1600) % 12 === 4) scr.shadowText("hehe", 214, 66, 15);
}

// ---------- status bar and message box ----------
function drawStatus(scr, s, game) {
  scr.panel(0, 0, 320, 13, 1);
  scr.text(`L${s.level}`, 4, 3, 7);
  [["day", s.day, 20, "The day of this level."], ["coin", money(s.funds), 49, `Funds: ${money(s.funds)}. Ten days below zero lose the level.`], ["trust", s.trust, 105, `Trust ${s.trust}: tier T${tier(s.trust)}. Tiers at 25, 50 and 75 unlock experiments.`]].forEach(([k, v, x, l]) => {
    scr.img(ART.icon[k], x, 2);
    scr.text(String(v), x + 11, 3, k === "coin" && s.funds < 0 ? 12 : 15);
    scr.hot(x, 0, 28, 13, null, look(l));
  });
  [[0, "||"], [1, "1"], [2, "2"], [4, "4"]].forEach(([v, lab], i) =>
    scr.button(lab, 142 + i * 14 + (i ? 6 : 0), 1, () => { game.setSpeed(v); game.act({ type: "tut", key: v ? "fast" : "pause" }); },
      look(v ? `Speed ${v}. One day takes ${4 / v} seconds.` : "Pause. Everything can be done while paused."), game.speed === v));
  const memos = s.memos.filter((m) => !m.done).length, mail = s.mail.filter((m) => !m.answered).length, I = ART.icon;
  scr.icon(I.memo, memos ? String(memos) : "", 218, 0.5, () => open("memos"), look(memos ? `${memos} memo(s) waiting for a decision.` : "Memos."), memos > 0);
  scr.icon(I.mail, mail ? String(mail) : "", 247, 0.5, () => open("pc", "mail"), look(mail ? `${mail} unread mail. Mail is never important. Ignoring it is.` : "No new mail."), mail > 0);
  scr.icon(I.disk, "Disk", 280, 0.5, () => open("pc", "save"), look("Save and load. Manual slots, no autosave."));
}

// Newest message in full, older ones above it as far as they fit.
function logLines(s, n) {
  let out = [];
  for (let i = s.log.length - 1; i >= 0 && out.length < n; i--) {
    const w = wrap(s.log[i], 51).map((l) => [l, i === s.log.length - 1 ? 15 : 7]);
    if (out.length && out.length + w.length > n) break;
    out = [...w, ...out];
  }
  if (out.length > n) out[n - 1][0] = out[n - 1][0].slice(0, 48) + "...";
  return out.slice(0, n);
}

function drawMessage(scr, s, game) {
  scr.panel(0, 200, 320, 40, 1);
  const b = view.room >= 2 && view.sel ? box(s, view.sel) : null;
  if (view.moving) scr.text(`Moving ${view.moving.length}: click a cage in any rack.`, 5, 203, 14);
  else {
    const lines = b ? [...describe(s, b).map((l) => [l, 14]), ...logLines(s, 1)] : logLines(s, 3);
    lines.forEach(([l, c], i) => scr.text(l.slice(0, 52), 5, 203 + i * 8, c));
  }
  if (s.over) return;
  const by = 227.5, S = sp(s);
  let x = 5;
  const btn = (lab, go, lk, on) => { x += scr.button(lab, x, by, go, lk ? look(lk) : null, on) + 3; };
  if (view.moving) btn("Cancel", () => (view.moving = null));
  else if (b && S.cohort) {
    btn(`Feed $${PRICE.medium}`, () => { game.act({ type: "feed", box: b.id }); view.look = null; }, "Refill medium: lasts 10 days. An empty bottle loses 10% of its flies per day.");
    btn("Split", () => game.act({ type: "split", box: b.id }), `Moves half of the flies and eggs into an empty bottle, or a new one ($${S.box}) in a free slot.`);
    btn(b.reserve ? "Free sepia" : "Keep sepia", () => game.act({ type: "reserve", box: b.id }), "Kept sepia flies are skipped by the courier. ss x ss gives only sepia.");
    btn("Empty", () => game.act({ type: "empty", box: b.id }), "Releases every fly in this bottle. Free, no penalty for flies.");
  } else if (b) {
    btn("Open", () => openCage(b.id), "The cage card: every animal, genotypes, and actions.");
    btn("Feed", () => game.act({ type: "feed", box: b.id }), "Food and water by hand. Lasts 3 days.");
    btn("Clean", () => game.act({ type: "clean", box: b.id }), "Cleanliness back to 100. Below 30 costs health and fails R2.");
    btn("Pet", () => game.act({ type: "pet", box: b.id }), "Stress -5 for everyone, once per cage per day.");
    btn("Preview", () => { view.pf = 0; open("preview"); }, "Punnett preview for this cage.");
  } else if (view.room >= 2 && view.slot) {
    btn(`Buy ${S.boxName} $${S.box}`, () => { game.act({ type: "buyBox", rack: view.slot.rack, slot: view.slot.slot }); view.slot = null; });
  }
  if (blocked(s)) btn(`Coffee $${PRICE.coffee}`, () => game.act({ type: "coffee" }), "Coffee wakes the Lazy Co-Worker. He leaves.");
  if (s.cleared !== null) scr.button(s.level === 7 ? " New game " : "Next level", 320 - 72, by, () => game.next(), look("Close the level and move on. Trust carries over; nothing else does."), true);
  const g = curGoal(s);
  if (g && !g.line) scr.button("Courier", 320 - 54, by, () => game.act({ type: "courier" }),
    look(`Ships up to ${eligibleCount(s)} eligible now. He also comes by himself at open+2 or at the deadline.${g.any ? "" : " Bred here only."}`));
}

// ---------- windows ----------
function frame(scr, title, tabs = []) {
  scr.hot(0, 13, 320, 187, null, null);
  scr.panel(8, 14, 304, 185, 1);
  scr.img(ART.bar, 9, 15);
  scr.shadowText(title, 13, 17, 14);
  let x = 297;
  for (const [lab, key] of tabs.slice().reverse()) { x -= lab.length * 6 + 9; scr.button(lab, x, 15, () => { view.tab = key; view.page = 0; }, null, view.tab === key); }
  scr.button("X", 298, 15, () => { view.win = null; view.look = null; });
}
function pager(scr, n, per, x = 270, y = 184) {
  const pages = Math.max(1, Math.ceil(n / per));
  view.page = Math.min(view.page, pages - 1);
  if (pages < 2) return;
  scr.button("<", x, y, () => (view.page = Math.max(0, view.page - 1)));
  scr.text(`${view.page + 1}/${pages}`, x + 14, y + 2, 7);
  scr.button(">", x + 34, y, () => (view.page = Math.min(pages - 1, view.page + 1)));
}

function goalLine(s, i) {
  const g = lvl(s).goals[i], r = s.results[i];
  if (r) return [r.status === "done" ? `DONE day ${r.day}, +$${r.pay}` : `MISSED day ${r.day}, -$${-r.pay}`, r.status === "done" ? 10 : 12];
  if (i > s.goal.i) return [`waits for ${lvl(s).goals[i - 1].id}`, 7];
  const due = s.goal.start + g.window, late = s.day - due;
  const when = late > 0 ? `OVERDUE ${late}/${overdueWindow(g)}, pays $${Math.round(g.payout * (1 - late / overdueWindow(g)))}` : `due day ${due} (${due - s.day} left)`;
  return [`${s.goal.got}/${g.count} ${g.line ? "counted" : "shipped"}, ${when}`, late > 0 ? 12 : 15];
}
function winGoals(scr, s, game) {
  frame(scr, "GOAL BOARD");
  const G = lvl(s).goals;
  if (!G.length) scr.para("No goals today. The Funder says: get to know the flies. Then feed them.", 16, 32, 48);
  G.forEach((g, i) => {
    const y = 30 + i * 30, [l, c] = goalLine(s, i);
    scr.text(`${g.id} ${g.name}`.slice(0, 48), 16, y, 14);
    scr.text(`$${g.payout} trust +${g.trust}, ${g.window}d window, ${g.any ? "any source" : "bred here"}`, 16, y + 9, 7);
    scr.text(l, 16, y + 18, c);
  });
  const g = curGoal(s);
  if (g?.line) {
    const ls = lineStock(s, g);
    scr.para(`Line stock: ${ls.m.length} males, ${ls.f.length} females with known ${Object.keys(g.pheno).map((l) => l.toLowerCase() + l.toLowerCase()).join(" ")}.${g.line === "proven" ? ` Clean litters this round: ${Object.values(s.round).filter(Boolean).length}/${s.animals.filter((a) => a.line && a.sex === "f").length}.` : ""}`, 16, 160, 48, 11);
  } else if (g) {
    scr.text(`Eligible for the courier now: ${eligibleCount(s)}`, 16, 160, 11);
    scr.button("Call courier", 16, 172, () => game.act({ type: "courier" }));
  }
  scr.text(`Trust ${s.trust}: tier T${tier(s.trust)}`, 200, 174, 7);
}

function winMail(scr, s, game) {
  const mails = s.mail.slice().reverse(), per = 14;
  pager(scr, mails.length, per, 16, 184);
  mails.slice(view.page * per, view.page * per + per).forEach((m, i) => {
    const y = 30 + i * 11, on = view.mailSel === m.id;
    scr.rect(14, y - 1, 96, 10, on ? 9 : 1);
    scr.text(`${m.answered ? " " : "*"}d${m.day} ${m.text.slice(0, 9)}`, 16, y, m.answered ? 7 : 15);
    scr.hot(14, y - 1, 96, 10, () => (view.mailSel = m.id), null);
  });
  const m = s.mail.find((x) => x.id === view.mailSel) || mails[0];
  if (!m) return scr.text("No mail.", 120, 32, 7);
  view.mailSel = m.id;
  scr.text(`From: The Funder  Day ${m.day}`, 120, 30, 14);
  const y = scr.para(m.text, 120, 42, 31);
  if (m.answered) scr.text("Reply sent. Nothing changes.", 120, y + 8, 10);
  else ["Per my last email", "Circling back", "Noted, thanks!"].forEach((r, i) =>
    scr.button(r, 120, y + 8 + i * 14, () => game.act({ type: "reply", id: m.id }), look("All replies do the same thing. Unanswered mail older than 5 days invites trouble.")));
}

function winDb(scr, s, game) {
  if (sp(s).cohort) return scr.para("Flies are cohorts: one bottle, one row. The animal db is for mammals, but it also prints Bureaucrat paperwork.", 16, 32, 48);
  if (!s.up.db) return scr.para(`Without the animal db you page through the clipboard: open the cages one by one. The db ($${PRICE.db}) lists every animal and prints Bureaucrat paperwork. Buy it at the Edward Creek kiosk.`, 16, 32, 48);
  const an = s.animals.slice().sort((a, b) => a.box - b.box || a.born - b.born), per = 15;
  scr.text("Name       Cg S Pheno   Genes          H   S", 16, 30, 14);
  an.slice(view.page * per, view.page * per + per).forEach((a, i) => {
    const y = 40 + i * 9;
    scr.text(`${label(s, a).slice(0, 10).padEnd(10)} ${String(a.box).padStart(2)} ${a.sex.toUpperCase()} ${shortPheno(s, a).padEnd(7)} ${shortGenes(s, a).padEnd(12)} ${String(a.health | 0).padStart(3)} ${String(a.stress | 0).padStart(3)}`, 16, y, a.reserve || a.line ? 14 : 15);
    scr.hot(14, y - 1, 290, 9, () => { const b = box(s, a.box); view.room = 2 + rackOf(s, b).room; openCage(a.box); view.picked = new Set([a.id]); }, look(lookAnimal(s, a)));
  });
  pager(scr, an.length, per);
}

function winSave(scr, s, game) {
  const slots = game.slots();
  slots.forEach((m, i) => {
    const y = 36 + i * 30;
    scr.text(`Slot ${i + 1}: ${m ? `Level ${m.level}, day ${m.day}, ${money(m.funds)}` : "empty"}`, 16, y, m ? 15 : 7);
    scr.button("Save", 200, y - 2, () => game.save(i), look("Overwrites this slot."));
    if (m) scr.button("Load", 240, y - 2, () => { game.load(i); view.win = null; });
  });
  scr.para("Saves live in this browser only. Clear your site data and they are gone, like the Funder's promises.", 16, 140, 48, 7);
  scr.button("Quit to title", 16, 172, () => { view.title = true; }, look("Back to the title screen. Unsaved progress is lost."));
}

function winMemos(scr, s, game) {
  const ms = s.memos.slice().sort((a, b) => a.done - b.done || b.id - a.id), per = 4;
  frame(scr, "MEMOS");
  let y = 30;
  for (const m of ms.slice(view.page * per, view.page * per + per)) {
    scr.text(`${m.from}, day ${m.day}${m.done && m.choices.length ? ` - ${m.answer}` : ""}`, 16, y, m.done ? 7 : 14);
    y = scr.para(m.text, 16, y + 9, 48, m.done ? 7 : 15);
    if (!m.done) {
      let x = 16;
      m.choices.forEach((c, i) => { x += scr.button(c, x, y, () => game.act({ type: "memo", id: m.id, choice: i })) + 4; });
      if (m.until >= 0) scr.text(`by day ${m.until}`, x + 4, y + 2, 12);
      y += 14;
    }
    y += 3;
    if (y > 172) break;
  }
  pager(scr, ms.length, per);
}

function winShop(scr, s, game) {
  frame(scr, "EDWARD CREEK", [["Catalog", "catalog"], ["Upgrades", "up"], ["Build", "build"], ["Staff", "staff"]]);
  const S = sp(s), L = lvl(s);
  if (view.tab === "catalog") {
    if (!s.up.catalog) {
      scr.para(`The Edward Creek catalog lets you order ${S.plural}. Catalog animals are not bred in-house, but their offspring are.`, 16, 32, 48);
      return scr.button(`Buy catalog $${PRICE.catalog}`, 16, 70, () => game.act({ type: "buy", item: "catalog" }));
    }
    let y = 32;
    for (const c of L.catalog) {
      const off = s.disc[c.id];
      scr.text(`${c.name}${off ? " - DISCONTINUED" : ""}`, 16, y, off ? 8 : 14);
      if (S.cohort) {
        scr.text(`$${S.catalog} each + $${S.ship} shipping, ${S.shipDays} days. Into the selected bottle.`, 16, y + 9, 7);
        let x = 16;
        for (const n of [20, 50, 100]) x += scr.button(`${n} for $${Math.round(n * S.catalog + S.ship)}`, x, y + 19, () => game.act({ type: "order", item: c.id, n, box: view.sel ?? s.boxes[0]?.id })) + 4;
      } else {
        const g = Object.entries(c.g || {}).map(([l, v]) => (Array.isArray(v) ? `${l}? ${Math.round(v[1] * 100)}%` : [l + l, l + l.toLowerCase(), l.toLowerCase() + l.toLowerCase()][v])).join(" ");
        scr.text(`$${S.catalog} each, ${S.shipDays} days. Papers: ${g || "wild type"}`, 16, y + 9, 7);
        let x = 16;
        for (const [sex, n] of [["m", 1], ["f", 1], ["f", 2]]) x += scr.button(`${n} ${sex === "m" ? "male" : "female"}${n > 1 ? "s" : ""} $${n * S.catalog}`, x, y + 19, () => game.act({ type: "order", item: c.id, sex, n })) + 4;
      }
      y += 36;
    }
    if (s.orders.length) scr.text(`On the way: ${s.orders.map((o) => `${o.n} ${o.item} day ${o.arrive}`).join(", ")}`.slice(0, 48), 16, 170, 11);
  } else if (view.tab === "up") {
    const items = [
      ["catalog", "Edward Creek catalog: buy animals"], ["market", `Internal market: sell at $${S.sale}`], ["db", "Animal db: list view, prints paperwork"],
      ["tags", "Name tags: names, 25% less stress"], ["freezer", "Freezer: back up one line (2 breeders)"], ["sequencer", "Gene sequencer: tests half price, 1 day"],
    ];
    items.forEach(([k, d], i) => {
      const y = 32 + i * 18;
      scr.text(d, 16, y + 2, s.up[k] ? 7 : 15);
      if (s.up[k]) scr.text("owned", 260, y + 2, 10);
      else if (k === "sequencer" && s.level < 2) scr.text("from L2", 254, y + 2, 8);
      else scr.button(`$${PRICE[k]}`, 256, y, () => game.act({ type: "buy", item: k }));
    });
    scr.para(`Per ${S.boxName}: enrichment kit $${PRICE.enrich}${S.medicine ? `, medicine $${S.medicine} per animal` : ""} (cage card).`, 16, 146, 48, 7);
  } else if (view.tab === "build") {
    for (let r = 0; r < s.rooms; r++) {
      const n = s.racks.filter((q) => q.room === r).length, y = 32 + r * 18;
      scr.text(`Animal room ${r + 1}: ${n}/${RACKS_PER_ROOM} racks`, 16, y + 2, 15);
      if (n < RACKS_PER_ROOM) scr.button(`Rack $${S.rack}`, 220, y, () => game.act({ type: "buyRack", room: r }));
    }
    const y = 32 + s.rooms * 18 + 6;
    if (s.rooms < MAX_ROOMS) scr.button(`New animal room $${PRICE.room}`, 16, y, () => game.act({ type: "buyRoom" }), look("A room holds up to 6 racks and needs its own keeper."));
    scr.para(`A rack holds ${S.perRack} ${S.boxName}s. Click an empty rack slot to buy a ${S.boxName} ($${S.box}). Free slots: ${freeSlots(s).length}.`, 16, 130, 48, 7);
  } else {
    if (s.level < 2) return scr.para("You are the keeper. The feeding, the bottles, the flies: all you. Hiring starts with the promotion.", 16, 32, 48);
    for (let r = 0; r < s.rooms; r++) {
      const k = keeperOf(s, r), y = 32 + r * 18;
      scr.text(`Room ${r + 1}: ${k ? `keeper, $${k.wage}/day${s.day < k.sickUntil ? ", sick" : ""}` : "no keeper"}`, 16, y + 2, 15);
      if (k) scr.button("Let go", 240, y, () => game.act({ type: "fire", room: r }));
      else scr.button(`Hire $${PRICE.wage}/d`, 220, y, () => game.act({ type: "hire", room: r }));
    }
    scr.para("A keeper feeds, waters and cleans every cage in one animal room once a day. Keepers have a wage and sick days, nothing else.", 16, 130, 48, 7);
  }
}

function winWelfare(scr, s) {
  frame(scr, "WELFARE HANDBOOK");
  const rc = ruleCheck(s);
  if (!rc.length) scr.para("No rules yet. Keep the flies fed anyway: hunger kills, rule or not.", 16, 32, 48);
  let y = 30;
  for (const r of rc) {
    scr.text(`${r.id} ${r.name}`, 16, y, 14);
    scr.text(r.ok ? "ok now" : "FAILING", 250, y, r.ok ? 10 : 12);
    y = rc.length > 5 ? y + 11 : scr.para(r.text, 16, y + 9, 48, 7) + 1;
    scr.hot(14, y - 11, 290, 10, null, look(`${r.id}: ${r.text}`));
  }
  const I = s.insp.filter((i) => !i.done).map((i) => `${i.kind} day ${i.day}`).join(", ");
  scr.text(`Inspections: ${I || "none pending"}. Fails: ${s.inspFails}/2`.slice(0, 48), 16, 176, 11);
  if (!sp(s).cohort) scr.text(`Culls ${s.culls}/${sp(s).culls}, defect litters ${s.defects}/1`, 16, 186, 7);
}

function winGenetics(scr, s) {
  frame(scr, "GENETICIST'S HANDBOOK");
  const pages = GENETICS_PAGES.slice(0, Math.max(1, s.level));
  view.page = Math.min(view.page, pages.length - 1);
  scr.para(pages[view.page], 16, 34, 48);
  const loci = sp(s).loci.map((l) => `${l}/${l.toLowerCase()}: ${LOCI[l].dom} / ${LOCI[l].rec} (real: ${LOCI[l].real})`);
  let y = 110;
  for (const t of loci) { scr.text(t.slice(0, 48), 16, y, 7); y += 10; }
  pager(scr, pages.length, 1);
}

function winCage(scr, s, game) {
  const b = box(s, view.sel), S = sp(s);
  if (!b) { view.win = null; return; }
  frame(scr, `CAGE ${b.id}: ${adults(s, b.id)}/${S.cap} adults, food ${Math.max(0, b.food)}d, clean ${b.clean}${b.sick ? ", SICK" : ""}`);
  const an = inBox(s, b.id).sort((x, y) => weaned(s, y) - weaned(s, x) || x.born - y.born || x.id - y.id), per = 13;
  view.picked = new Set([...view.picked].filter((id) => an.some((a) => a.id === id)));
  scr.text("   Name       S Age Pheno   Genes        H  St F", 12, 29, 14);
  an.slice(view.page * per, view.page * per + per).forEach((a, i) => {
    const y = 39 + i * 9, on = view.picked.has(a.id);
    if (on) scr.rect(10, y - 1, 300, 9, 9);
    const age = !weaned(s, a) ? "pup" : mature(s, a) ? "ad" : "jv";
    const fl = (a.preg ? "P" : "") + (a.reserve ? "R" : "") + (a.line ? "L" : "") + (a.busy > s.day ? "X" : "") + (a.testing > s.day ? "T" : "");
    scr.text(`${on ? "x" : "-"}  ${label(s, a).slice(0, 10).padEnd(10)} ${a.sex.toUpperCase()} ${age.padEnd(3)} ${shortPheno(s, a).padEnd(7)} ${(s.level >= 2 ? shortGenes(s, a) : "").padEnd(12)} ${String(a.health | 0).padStart(3)} ${String(a.stress | 0).padStart(2)} ${fl}`, 12, y, a.health < 50 ? 12 : 15);
    scr.hot(10, y - 1, 300, 9, () => { if (on) view.picked.delete(a.id); else view.picked.add(a.id); }, look(lookAnimal(s, a)));
  });
  if (!an.length) scr.text("Empty cage.", 16, 40, 7);
  const ids = [...view.picked], n = ids.length;
  const price = s.up.sequencer ? S.test / 2 : S.test;
  let x = 12;
  const btn = (lab, f, lk, y = 160) => { x += scr.button(lab, x, y, f, lk ? look(lk) : null) + 1; };
  btn("All", () => { view.picked = n === an.length ? new Set() : new Set(an.map((a) => a.id)); });
  btn("Move", () => { if (n) { view.moving = ids; view.win = null; view.picked = new Set(); } }, "Pick animals, press Move, then click the target cage. Mothers take their unweaned pups along.");
  btn("Reserve", () => game.act({ type: "reserve", ids }), "Reserved animals are never shipped, handed over or used in experiments.");
  btn("Test", () => game.act({ type: "test", ids }), `Gene test: $${price} per animal, ${s.up.sequencer ? 1 : 3} days. From level 2.`);
  btn("Cull", () => { game.act({ type: "cull", ids }); view.picked = new Set(); }, `Instant and free, but cage mates get stress +15 and it counts toward R4 (max ${S.culls}).`);
  btn("Surplus", () => game.act({ type: "surplus", ids }), `Send to the Mad Scientist: +$${S.surplus} each. Penalty-free.`);
  btn("Sell", () => game.act({ type: "sell", ids }), s.up.market ? `Internal market: +$${S.sale} each.` : "Needs the internal market upgrade.");
  btn("Freeze", () => game.act({ type: "freeze", ids }), "Pick one male and one female: their embryos go in the freezer. Needs a freezer.");
  x = 12;
  btn("Feed", () => game.act({ type: "feed", box: b.id }), null, 174);
  btn("Clean", () => game.act({ type: "clean", box: b.id }), null, 174);
  btn("Pet", () => game.act({ type: "pet", box: b.id }), "Stress -5 for everyone, once per day.", 174);
  if (!b.enrich) btn(`Kit $${PRICE.enrich}`, () => game.act({ type: "enrich", box: b.id }), "Enrichment kit: stress decays 8 per day instead of 5. Required by R5.", 174);
  if (b.sick) btn(`Medicine $${S.medicine * an.length}`, () => game.act({ type: "medicine", box: b.id }), "Cures the disease in this cage.", 174);
  btn("Preview", () => { view.pf = 0; open("preview"); }, "Punnett preview.", 174);
  scr.text(`${n} picked`, x + 4, 176, 7);
  pager(scr, an.length, per, 252, 186);
}

// Punnett grid for the male and one female, at most two loci, most likely genotypes.
function winPreview(scr, s) {
  const b = box(s, view.sel), S = sp(s);
  if (!b) { view.win = null; return; }
  frame(scr, `PREVIEW: CAGE ${b.id}`);
  const pv = cagePreview(s, b);
  if (pv.why && !pv.rows.length) return scr.para(pv.why, 16, 32, 48, 12);
  scr.text(`Male ${label(s, pv.m)}${s.level >= 2 ? `  ${shortGenes(s, pv.m)}` : ""}`, 16, 30, 14);
  if (pv.why) scr.text(pv.why, 16, 39, 12);
  const gl = goalLoci(s).filter((l) => S.loci.includes(l));
  const loci = [...new Set([...gl, ...S.loci.filter((l) => pv.m.know[l][0] < 1 || pv.rows.some((r) => r.f.know[l][0] < 1))])].slice(0, 2);
  view.pf = Math.min(view.pf, pv.rows.length - 1);
  pv.rows.forEach((r, i) => {
    const y = 49 + i * 10, txt = loci.map((l) => `${pct(r.pr[l])} ${LOCI[l].rec}`).join(", ");
    if (i === view.pf) scr.rect(14, y - 1, 290, 9, 9);
    const q = gl.reduce((p, l) => p * r.pr[l], 1);
    scr.text(`${label(s, r.f).slice(0, 10).padEnd(10)} ${txt}${gl.length ? ` ~${(q * pv.mean).toFixed(1)}/litter` : ""}`.slice(0, 48), 16, y, 15);
    scr.hot(14, y - 1, 290, 9, () => (view.pf = i), look(`${label(s, r.f)}: ${loci.map((l) => `${LOCI[l].rec} ${pct(r.pr[l])} per pup (${words(1 - (1 - r.pr[l]) ** Math.round(pv.mean))} to get at least one per litter)`).join("; ")}.`));
  });
  const f = pv.rows[view.pf]?.f;
  if (!f || !loci.length) return;
  const geno = (a, l) => { const k = knownG(a.know[l]); return k >= 0 ? k : 1; }; // unknown dominant: show the carrier case
  const gam = (a) => loci.reduce((acc, l) => {
    const r = geno(a, l), al = r === 0 ? [l, l] : r === 1 ? [l, l.toLowerCase()] : [l.toLowerCase(), l.toLowerCase()];
    return acc.flatMap((p) => al.map((x) => p + x));
  }, [""]);
  const gm = gam(pv.m), gf = gam(f), cw = loci.length > 1 ? 30 : 40, x0 = 60, y0 = 104;
  const assume = [pv.m, f].some((a) => loci.some((l) => knownG(a.know[l]) < 0));
  scr.text(`${label(s, pv.m).slice(0, 10)} x ${label(s, f).slice(0, 10)}${assume ? " (if carriers)" : ""}`, 16, y0 - 10, 7);
  gf.forEach((g, i) => scr.text(g, x0 + i * cw + 4, y0, 14));
  gm.forEach((g, j) => {
    scr.text(g, 16, y0 + 10 + j * 12, 14);
    gf.forEach((h, i) => {
      const kid = loci.map((l, k) => [g[k], h[k]].sort().join("")).join("");
      const rec = loci.filter((l, k) => g[k] === l.toLowerCase() && h[k] === l.toLowerCase()).length;
      scr.box(x0 + i * cw, y0 + 9 + j * 12, cw - 1, 11, rec === loci.length ? 4 : rec ? 6 : 8, 0);
      scr.text(kid, x0 + i * cw + 3, y0 + 11 + j * 12, 15);
    });
  });
}

function winExps(scr, s, game) {
  frame(scr, "EXPERIMENT BENCH");
  const S = sp(s);
  let y = 30;
  for (const e of lvl(s).exps) {
    const p = expPlan(s, e), ph = expPlan(s, e, true), run = s.running.find((r) => r.id === e.id);
    scr.text(`${e.id} ${e.name}`.slice(0, 36), 16, y, p.locked ? 8 : 14);
    scr.text(`T${e.tier} ${e.risk} C${e.c}`, 236, y, p.locked ? 8 : 7);
    scr.text(`${e.n} ${S.plural}, ${e.days}d, ${e.mode === "all" ? `${p.quota} must succeed: ` : "scaled: max "}$${p.max.funds}, trust +${p.max.trust}`.slice(0, 48), 16, y + 9, 7);
    if (run) scr.text(`Running until day ${run.until}.`, 16, y + 19, 11);
    else if (p.done) scr.text("Done this level.", 16, y + 19, 10);
    else {
      let x = 16;
      if (p.locked) { scr.text(`Locked: needs T${e.tier} (trust ${[0, 25, 50, 75][e.tier]})`, x, y + 20, 12); x = 220; }
      else {
        const est = !p.enough ? `only ${p.have} available` : p.chance !== null ? `quota chance ${pct(p.chance)} (${words(p.chance)})` : `expected $${p.expected}`;
        x += scr.button("Run", x, y + 18, () => game.act({ type: "exp", id: e.id, file: true }), look(`Subjects stay, take ${e.risk}-risk effects and are busy ${e.days} days.${s.level >= 7 ? " Filing (R7) adds 1 day and $100." : ""}`)) + 4;
        scr.text(est, x, y + 20, 11);
        x = 220;
      }
      scr.button(`Hand $${ph.fee}`, x, y + 18, () => game.act({ type: "exp", id: e.id, hand: true }), look("Hand over: the subjects leave the colony. No risk, no trust."));
    }
    y += 34;
  }
  scr.text(`Trust ${s.trust}, tier T${tier(s.trust)}. Healthiest go first.`, 16, 186, 7);
}

function winScientist(scr, s, game) {
  frame(scr, "THE MAD SCIENTIST");
  const S = sp(s);
  scr.para('"Contracts! I need subjects. You need money. Nobody needs to know details."', 16, 30, 48, 14);
  scr.panel(260, 138, 46, 54, 0, true); scr.img(ART.face["Mad Scientist"], 261, 139);
  let y = 54;
  for (const c of lvl(s).contracts) {
    const done = s.contracts[c.id], shut = c.during && curGoal(s)?.id !== c.during;
    scr.text(`${c.id} ${c.name}: ${c.n}, fee $${c.fee}${c.during ? ` (during ${c.during})` : ""}`.slice(0, 44), 16, y, done || shut ? 8 : 15);
    if (done) scr.text("done", 270, y, 10);
    else if (!shut) scr.button("Deliver", 258, y - 2, () => game.act({ type: "contract", id: c.id }), look("Matching subjects leave the colony. Reserved and line stock are never taken."));
    y += 14;
  }
  scr.para(S.cohort ? "Surplus flies: just empty a bottle. Nobody counts." : `Surplus: pick animals in a cage card and press Surplus: $${S.surplus} each, no penalty. Culling is faster but counts toward R4.`, 16, y + 8, 48, 7);
}

function winTests(scr, s) {
  frame(scr, "GENE TEST MACHINE");
  const S = sp(s);
  if (S.cohort) return scr.para("No gene tests for flies in v1. Flies show what they are: sepia is ss. The rest is breeding.", 16, 32, 48);
  const price = s.up.sequencer ? S.test / 2 : S.test;
  scr.para(`A test reveals every locus of one animal: $${price}, ${s.up.sequencer ? "1 day" : "3 days"}${s.up.sequencer ? " (sequencer)" : ". The gene sequencer halves the price and takes 1 day"}. Pick animals in a cage card and press Test.`, 16, 32, 48);
  const pend = s.animals.filter((a) => a.testing > s.day);
  scr.text(`Pending: ${pend.length ? pend.map((a) => `${label(s, a)} d${a.testing}`).join(", ") : "none"}`.slice(0, 48), 16, 90, 11);
}

function winFreezer(scr, s, game) {
  frame(scr, "FREEZER");
  if (sp(s).cohort) return scr.para("Fly embryos do not freeze well. Neither does the Mad Scientist's lunch.", 16, 32, 48);
  if (!s.up.freezer) {
    scr.para("The freezer stores one line: 2 breeders' worth of embryos. Thawing takes 5 days. Protects against losses and discontinued lines.", 16, 32, 48);
    return scr.button(`Buy freezer $${PRICE.freezer}`, 16, 80, () => game.act({ type: "buy", item: "freezer" }));
  }
  if (s.thaw) return scr.text(`Thawing: ready day ${s.thaw.day}.`, 16, 34, 11);
  if (!s.freezer) return scr.para("Empty. Pick one male and one female in a cage card and press Freeze.", 16, 34, 48);
  scr.text(`Stored: ${s.freezer.map((a) => `${a.sex.toUpperCase()} ${shortGenes(s, a)}`).join(" + ")}`, 16, 34, 15);
  scr.button("Thaw (5 days)", 16, 50, () => game.act({ type: "thaw" }));
}

function winPc(scr, s, game) {
  frame(scr, "DESKTOP PC", [["Mail", "mail"], ["Animal db", "db"], ["Save", "save"]]);
  if (view.tab === "mail") winMail(scr, s, game);
  else if (view.tab === "db") winDb(scr, s, game);
  else winSave(scr, s, game);
}

const WINS = { goals: winGoals, memos: winMemos, shop: winShop, welfare: winWelfare, genetics: winGenetics, cage: winCage, preview: winPreview,
  exps: winExps, scientist: winScientist, tests: winTests, freezer: winFreezer, pc: winPc };

// ---------- first day note, look box, dialogs, end screens, title ----------
function drawTutorial(scr, s) {
  const t = s.tut, tasks = [["goals", "Goal board"], ["look", "R-click fly bottle"], ["mail", "Reply to mail"],
    ["books", "Two handbooks"], ["speed", "Speed and pause"], ["feed", "Feed fly bottle"]];
  const done = { ...t, books: t.welfare && t.genetics, speed: t.fast && t.pause };
  scr.panel(3, 156, 236, 42, COL.paper);
  scr.text("FIRST DAY. Feeding the bottle ends it.", 7, 159, 4);
  tasks.forEach(([k, l], i) => scr.text(`${done[k] ? "x" : "-"} ${l}`, 7 + (i % 2) * 108, 169 + (i >> 1) * 9, done[k] ? 2 : COL.ink));
}

// Sierra-style message window: any click closes it.
function drawLook(scr) {
  const l = wrap(view.look, 40), w = Math.max(...l.map((q) => q.length)) * 6 + 16, h = l.length * 9 + 13, x = Math.round((320 - w) / 2), y = Math.round(100 - h / 2);
  const shut = () => (view.look = null);
  scr.hot(0, 0, 320, 240, shut, shut, true);
  scr.panel(x, y, w, h, COL.paper); scr.panel(x + 2, y + 2, w - 4, h - 4, COL.paper, true);
  l.forEach((q, i) => scr.text(q, x + 8, y + 7 + i * 9, COL.ink));
}

// Talking-head window. buttons: [label, action, look].
function talk(scr, who, title, text, buttons, note = "") {
  const l = wrap(text, 35), nl = note ? wrap(note, 35) : [], rows = [[]];
  let used = 0;
  for (const b of buttons) {
    const w = b[0].length * 6 + 10;
    if (used && used + w > 214) { rows.push([]); used = 0; }
    rows.at(-1).push(b); used += w;
  }
  const h = Math.max(74, (l.length + nl.length) * 9 + 27 + rows.length * 14), y = Math.round(106 - h / 2);
  scr.hot(0, 0, 320, 240, null, null);
  scr.panel(22, y, 276, h, 1);
  scr.panel(28, y + 6, 46, 54, 0, true); scr.img(ART.face[who] || ART.face.PA, 29, y + 7);
  scr.text(title, 81, y + 7, 14); scr.rect(81, y + 16, 210, 0.5, 9);
  l.forEach((q, i) => scr.text(q, 81, y + 20 + i * 9));
  nl.forEach((q, i) => scr.text(q, 81, y + 22 + (l.length + i) * 9, 12));
  rows.forEach((row, i) => {
    let x = 81;
    for (const [lab, f, lk] of row) x += scr.button(lab, x, y + h - 1 - (rows.length - i) * 14, f, lk ? look(lk) : null) + 3;
  });
}
function drawDialog(scr, s, game) {
  const m = view.dlg;
  if (m.done) return talk(scr, m.from, `${m.from}, day ${m.day}`, m.text, [["OK", () => (view.seen = m.id)]]);
  talk(scr, m.from, `${m.from}, day ${m.day}`, m.text, [
    ...m.choices.map((c, i) => [c.length > 22 ? c.replace(/ \(.*\)/, "") : c, () => { const n = s.log.length; game.act({ type: "memo", id: m.id, choice: i }); if (game.state.memos.find((q) => q.id === m.id)?.done) view.seen = m.id; else view.note = game.state.log[Math.min(n, game.state.log.length - 1)]; }]),
    ["Later", () => (view.seen = m.id), `Leaves it in the memo tray${m.until >= 0 ? ` until day ${m.until}` : ""}.`],
  ], view.note || (m.until >= 0 ? `Decide by day ${m.until}.` : ""));
}

function drawOver(scr, s, game) {
  const won = s.level === 7 && s.cleared !== null;
  if (view.win === "pc") return;
  const next = won ? ["New game", () => game.newGame()] : ["Next level", () => game.next()];
  if (s.over === "lost") talk(scr, "Funder", "LEVEL LOST", `${s.log[s.log.length - 1]} Trust stays at ${s.trust}. Restarting resets funds, stock and upgrades.`,
    [["Restart level", () => game.restart()], ["Load", () => open("pc", "save")]]);
  else if (s.over === "closed") talk(scr, "PA", "CLOSING TIME", "The level's time is up. Please leave the building in an orderly and promoted fashion.", [next]);
  else if (s.cleared !== null && !view.seenClear) {
    const [who, title, text] = won ? ["Funder", "YOU WIN", "RX-7 is a Proven line. The audit is closed. Hypothetically: how do you feel about humans?"]
      : s.level === 1 ? ["Keeper", "PROMOTED: COLONY MANAGER", "The Funder presents a sash for a job well done. It is the wrong size. You wear it anyway."]
      : s.level === 0 ? ["PA", "FIRST DAY DONE", "The flies are fed and nobody died. Level 1 has real goals."]
      : ["Funder", `LEVEL ${s.level} CLEARED`, `Good. I expected results, and here they are. Trust ${s.trust}. Stay until day ${closing(s)} to finish experiments, or move on.`];
    talk(scr, who, title, text, [next, ["Stay", () => (view.seenClear = true)]]);
  }
}

function drawTitle(scr, game) {
  scr.img(ART.title, 0, 0);
  scr.shadowText("Small animals. Large funders.", 74, 94, 15);
  const bs = [["New game", () => game.newGame()], ...game.slots().flatMap((m, i) => (m ? [[`Load ${i + 1}: L${m.level} D${m.day}`, () => game.load(i)]] : [])),
    [document.fullscreenElement ? "Window" : "Full screen", () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())]];
  bs.forEach(([l, f], i) => scr.button(l, Math.round(160 - (l.length * 6 + 7) / 2), 226 - (bs.length - 1 - i) * 13, f));
}

export function draw(scr, game, t) {
  scr.begin();
  if (view.title) { drawTitle(scr, game); return scr.end(); }
  const s = game.state;
  if (view.level !== s.level || game.fresh) { resetView(s); game.fresh = false; }
  if (view.room === 0) drawOffice(scr, s, game, t);
  else if (view.room === 1) drawLab(scr, s, t);
  else drawAnimalRoom(scr, s, t, game);
  if (s.level === 0) drawTutorial(scr, s);
  drawAvatar(scr, t);
  drawStatus(scr, s, game);
  drawMessage(scr, s, game);
  if (view.win === "pc" && !view.tab) view.tab = "mail";
  if (view.win) WINS[view.win](scr, s, game);
  const m = s.over ? null : s.memos.filter((q) => q.id > view.seen).at(-1); // oldest unseen memo; time stands still while it is open
  if (view.dlg?.id !== m?.id) view.note = "";
  view.dlg = m || null;
  if (m) drawDialog(scr, s, game); else drawOver(scr, s, game);
  if (view.look) drawLook(scr);
  scr.end();
}
