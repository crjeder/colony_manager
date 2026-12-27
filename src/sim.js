// v1 simulation. Pure: tick/act return a new state, no DOM, no storage. Data comes from data.js.
// Fly bottles hold cohorts of 6 counts: [mSS, mSs, mss, fSS, fSs, fss]; sepia = ss = index 2 and 5.
// Mammals are individuals: g = true recessive-allele count per locus, know = what the player knows, [pAA, pAa, paa].
import { SPECIES, LEVELS, LOCI, PRICE, RISK, RULES, NAMES, MAILS, MEDIUM_DAYS, FOOD_DAYS, RACKS_PER_ROOM, MAX_ROOMS } from "./data.js";

export const VERSION = 3;
export const FLY_LIFE = 40;

const sum = (a) => a.reduce((x, y) => x + y, 0);
const zero = () => [0, 0, 0, 0, 0, 0];
export const isSepia = (i) => i % 3 === 2;
const thin = (a, f) => a.map((c) => c - Math.ceil(c * f));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round2 = (v) => Math.round(v * 100) / 100;

// mulberry32; the seed lives in the state so the sim stays a pure function of state.
function mkRng(s) {
  return () => {
    s.rng = (s.rng + 0x6d2b79f5) >>> 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const lvl = (s) => LEVELS[s.level];
export const sp = (s) => SPECIES[lvl(s).species];
export const curGoal = (s) => lvl(s).goals[s.goal.i];
export const tier = (t) => (t >= 75 ? 3 : t >= 50 ? 2 : t >= 25 ? 1 : 0);
export const overdueWindow = (g) => Math.ceil(0.25 * g.window);
export const closing = (s) => lvl(s).goals.reduce((d, g) => d + g.window, 0); // last day of the level's total window
export const rulesOf = (s) => RULES.slice(0, s.level);

// ---------- genetics ----------
const T = [0, 0.5, 1]; // chance to pass the recessive allele, by recessive allele count
const child = (a, b) => { const p = T[a], q = T[b]; return [(1 - p) * (1 - q), p * (1 - q) + (1 - p) * q, p * q]; };
const exact = (g) => [0, 1, 2].map((i) => (i === g ? 1 : 0));
export const knownG = (d) => { const m = Math.max(...d); return m > 0.9999 ? d.indexOf(m) : -1; };
const snap = (d) => (knownG(d) >= 0 ? exact(knownG(d)) : d);
export const pRec = (a, b) => { let p = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) p += a[i] * b[j] * T[i] * T[j]; return p; };

// Bayes over both parents for one litter at one locus; returns updated parents and each pup's knowledge.
function litterUpdate(pm, pf, recs) {
  const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let tot = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const q = T[i] * T[j];
    let w = pm[i] * pf[j];
    for (const r of recs) w *= r ? q : 1 - q;
    J[i][j] = w; tot += w;
  }
  if (!tot) return null;
  const m = [0, 0, 0], f = [0, 0, 0], dom = [0, 0, 0];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const w = J[i][j] / tot, c = child(i, j);
    m[i] += w; f[j] += w; dom[0] += w * c[0]; dom[1] += w * c[1];
  }
  const d = dom[0] + dom[1];
  return { m: snap(m), f: snap(f), dom: d ? snap([dom[0] / d, dom[1] / d, 0]) : [1, 0, 0] };
}

// ---------- state ----------
function addBox(s, rack, slot, enrich = false) {
  const b = { id: s.nextId++, rack: rack.id, slot, food: sp(s).cohort ? MEDIUM_DAYS : FOOD_DAYS, clean: 100, enrich: !!enrich,
    sick: false, isolate: -1, pet: -1, empty: 0, maxEmpty: 0, rivalry: 0, reserve: false, health: 100, stress: 0,
    cohorts: [], brood: [], nextLay: s.day };
  s.boxes.push(b);
  return b;
}

function addAnimal(s, o) {
  const a = { id: s.nextAnimal++, name: null, sex: o.sex, born: o.born, box: o.box, nest: o.nest ?? null, mother: o.mother ?? null,
    g: o.g, know: o.know, health: 100, stress: 0, src: o.src, reserve: false, line: !!o.line, busy: -1, testing: -1,
    preg: null, nextMate: 0, lastBirth: -99, streak: 0, hi: 0, over70: 0 };
  if (s.up.tags) a.name = NAMES[(a.id * 7) % NAMES.length];
  s.animals.push(a);
  return a;
}

export function newLevel(level = 0, trust = 10, seed = 1) {
  const L = LEVELS[level], S = SPECIES[L.species];
  const s = {
    version: VERSION, level, day: 0, rng: seed >>> 0, seed: seed >>> 0, funds: L.funds, trust, startTrust: trust, negDays: 0,
    nextId: 1, nextAnimal: 4700, rooms: 1, racks: [], boxes: [], animals: [], keepers: [], up: {}, orders: [], parcels: [],
    freezer: null, thaw: null, goal: { i: 0, start: 0, got: 0 }, results: [], misses: 0, cleared: null, over: null,
    exps: {}, running: [], contracts: {}, culls: 0, defects: 0, unfiled: 0, paperwork: 0, flags: {}, insp: [], inspFails: 0,
    memos: [], mail: [], nextMemo: 1, lastPunish: -99, block: null, orderCount: 0, disc: {}, round: {}, once: {},
    log: [], tut: {},
  };
  const rnd = mkRng(s);
  for (const r of L.racks) {
    const rack = { id: s.racks.length + 1, room: 0, wetUntil: -1 };
    s.racks.push(rack);
    for (let k = 0; k < r.boxes; k++) addBox(s, rack, k, r.enrich);
  }
  if (L.keeper !== null) s.keepers.push({ room: 0, wage: L.keeper, sickUntil: -1, busyUntil: -1 });
  const carrierF = Math.floor(rnd() * 4);
  let fi = 0;
  for (const st of L.stock) {
    const box = s.boxes[st.box];
    if (S.cohort) { box.cohorts.push({ born: false, mature: 0, emerged: -2, fl: st.fl.slice() }); continue; }
    const g = {}, know = {};
    for (const l of S.loci) g[l] = st.g[l] ?? 0;
    if (st.carrier === "f?" && fi++ === carrierF) g.K = 1;
    for (const l of S.loci) know[l] = g[l] === 2 ? exact(2) : st.prior?.[l] ? st.prior[l].slice() : exact(g[l]);
    addAnimal(s, { sex: st.sex, g, know, box: box.id, born: -S.mature - 10, src: "founder", line: st.line });
  }
  const I = L.inspection;
  if (I) s.insp.push({ day: I.day ?? I.from + Math.floor(rnd() * (I.to - I.from + 1)), kind: I.kind || "normal", done: false });
  memo(s, "Funder", L.memo);
  if (level === 0) s.mail.push({ id: s.nextMemo++, day: 0, text: "Welcome to the facility! Your badge is in the post. The flies are in the bottle. Please confirm receipt of this email. F.", answered: false });
  if (L.goals[0]) memo(s, "Funder", goalMemo(L.goals[0]));
  if (level) say(s, `PA: Page ${level} of the Geneticist's Handbook is on the Office shelf.`);
  return s;
}
export const newGame = (seed) => newLevel(0, 10, seed);

const say = (s, m) => { s.log.push(m); if (s.log.length > 40) s.log.shift(); };
function memo(s, from, text, kind = "info", choices = [], until = -1, data = {}) {
  const m = { id: s.nextMemo++, day: s.day, from, text, kind, choices, until, data, done: choices.length === 0 };
  s.memos.unshift(m);
  if (s.memos.length > 30) s.memos.pop();
  say(s, `${from}: ${text}`);
  return m;
}
const goalMemo = (g) => `Goal ${g.id} active: ${g.name} within ${g.window} days. Payout $${g.payout}.`;

// ---------- queries ----------
export const box = (s, id) => s.boxes.find((b) => b.id === id);
export const rackOf = (s, b) => s.racks.find((r) => r.id === b.rack);
export const inBox = (s, id) => s.animals.filter((a) => a.box === id);
export const blocked = (s, rackId) => !!s.block && s.day < s.block.until && (rackId === undefined || s.block.rack === rackId);
export const weaned = (s, a) => s.day - a.born >= sp(s).wean;
export const mature = (s, a) => s.day - a.born >= sp(s).mature;
const busy = (s, a) => a.busy > s.day;
const countsAdult = (s, a) => weaned(s, a) && !(a.nest === a.box && s.day < a.born + sp(s).wean + 3);
export const adults = (s, id) => inBox(s, id).filter((a) => countsAdult(s, a)).length;
export const overfull = (s, b) => (sp(s).cohort ? false : adults(s, b.id) > sp(s).cap);
const matureMales = (s, id) => inBox(s, id).filter((a) => a.sex === "m" && mature(s, a));
export const ratio = (f) => (f <= 2 ? 1 : f === 3 ? 0.9 : 0.75);
export const keeperOf = (s, room) => s.keepers.find((k) => k.room === room);
export const keeperWorks = (s, k) => k && s.day >= k.sickUntil && s.day >= k.busyUntil;
export const label = (s, a) => a.name || `${sp(s).name[0].toUpperCase()}${sp(s).name.slice(1)} ${a.id}`;
export const subjects = (s) => (sp(s).cohort ? sum(s.boxes.map((b) => flyCount(b) + broodCount(b))) : s.animals.length);

export const flyCount = (b) => sum(b.cohorts.map((c) => sum(c.fl)));
export const broodCount = (b) => sum(b.brood.map((e) => sum(e.fl)));
export const sepiaCount = (b) => sum(b.cohorts.map((c) => c.fl[2] + c.fl[5]));
export const occupied = (s, b) => (sp(s).cohort ? flyCount(b) + broodCount(b) > 0 : inBox(s, b.id).length > 0);

// ---------- flies ----------
function matureGroup(b, day) {
  const g = zero();
  for (const c of b.cohorts) if (c.mature <= day) c.fl.forEach((n, i) => (g[i] += n));
  return g;
}
// Random mating: offspring allele frequencies are the product of the parents' allele frequencies.
function parents(g) {
  const M = g[0] + g[1] + g[2], F = g[3] + g[4] + g[5];
  if (!M || !F) return null;
  const r = F / M, k = r <= 2 ? 1 : r <= 3 ? 0.9 : 0.75;
  return { M, F, k, pm: (g[1] + 2 * g[2]) / (2 * M), pf: (g[4] + 2 * g[5]) / (2 * F) };
}
function lay(s, b, rnd) {
  b.nextLay = s.day + 10;
  const p = parents(matureGroup(b, s.day));
  if (!p) return;
  let n = 0;
  for (let i = 0; i < p.F; i++) n += 60 + Math.floor(rnd() * 41);
  n = Math.min(sp(s).cap, Math.round(n * p.k));
  const fl = zero();
  for (let i = 0; i < n; i++) fl[(rnd() < 0.5 ? 0 : 3) + (rnd() < p.pm) + (rnd() < p.pf)]++;
  b.brood.push({ emerge: s.day + 10 + Math.floor(rnd() * 3), fl });
}
// Next batch for the Handbook (L1: classes only, no letters).
export function flyPreview(s, b) {
  const day = Math.max(b.nextLay, s.day);
  const p = parents(matureGroup(b, day));
  if (!p) return null;
  const n = Math.min(sp(s).cap, Math.round(80 * p.F * p.k)), q = p.pm * p.pf;
  return { day, n, q, sepia: Math.round(n * q), stop: b.health < 50 || b.stress >= 50 || b.food <= 0 };
}
function pickFl(rnd, fl, n) {
  const take = zero(), rest = fl.slice();
  let tot = sum(rest);
  for (let k = 0; k < n && tot > 0; k++, tot--) {
    let r = Math.floor(rnd() * tot), i = 0;
    while (r >= rest[i]) r -= rest[i++];
    rest[i]--; take[i]++;
  }
  return [take, rest];
}
const flyMatch = (i, ph) => !ph || ph.S === undefined || (ph.S === 2 ? isSepia(i) : !isSepia(i));

function tickFlies(s, rnd) {
  for (const b of s.boxes) {
    const due = b.brood.filter((e) => e.emerge <= s.day);
    b.brood = b.brood.filter((e) => e.emerge > s.day);
    for (const e of due) {
      const free = Math.max(0, sp(s).cap - flyCount(b)); // hard cap: the rest are lost
      const [fl] = sum(e.fl) <= free ? [e.fl] : pickFl(rnd, e.fl, free);
      if (sum(fl)) b.cohorts.push({ born: true, mature: s.day + 2, emerged: s.day, fl });
    }
    const had = flyCount(b) + broodCount(b);
    if (b.food > 0) {
      b.food--;
      b.empty = 0;
      b.health = Math.min(100, b.health + 2);
      if (b.food === 2 && had && s.level <= 1) say(s, `PA: Bottle ${b.id} medium runs out in 2 days.`);
    } else if (had) {
      for (const c of b.cohorts) c.fl = thin(c.fl, 0.1);
      for (const e of b.brood) e.fl = thin(e.fl, 0.1);
      b.empty++; b.maxEmpty = Math.max(b.maxEmpty, b.empty);
      say(s, `Bottle ${b.id} is empty. The flies are not happy.`);
    }
    b.stress = Math.max(0, b.stress - 5);
    const old = b.cohorts.filter((c) => s.day >= c.emerged + FLY_LIFE && sum(c.fl));
    if (old.length) say(s, `Bottle ${b.id}: ${sum(old.map((c) => sum(c.fl)))} flies died of old age. 40 days is a good innings.`);
    b.cohorts = b.cohorts.filter((c) => s.day < c.emerged + FLY_LIFE && sum(c.fl));
  }
}

// ---------- mammals ----------
function addStress(s, a, v) {
  if (v > 0) v *= (a.g.D === 2 ? 0.5 : 1) * (s.up.tags ? 0.75 : 1);
  a.stress = clamp(a.stress + v, 0, 100);
}
function kill(s, a, why) {
  s.animals = s.animals.filter((x) => x !== a);
  for (const m of inBox(s, a.box)) addStress(s, m, 15);
  if (why) say(s, `${label(s, a)} ${why}.`);
}

function conceive(s) {
  const S = sp(s);
  for (const b of s.boxes) {
    if (b.isolate > s.day || overfull(s, b)) continue;
    const males = matureMales(s, b.id);
    if (males.length !== 1) continue;
    const m = males[0];
    if (m.health < 50 || m.stress >= 50 || busy(s, m)) continue;
    const fem = inBox(s, b.id).filter((a) => a.sex === "f" && mature(s, a));
    const k = ratio(fem.length);
    for (const f of fem) {
      if (f.preg || f.nextMate > s.day || f.health < 50 || f.stress >= 50 || busy(s, f)) continue;
      f.streak = f.lastBirth === s.day ? f.streak + 1 : 1;
      f.preg = { due: s.day + S.gest, sire: m.id, sg: { ...m.g }, sk: structuredClone(m.know), k };
    }
  }
}

function birth(s, rnd, f) {
  const S = sp(s), p = f.preg, sire = s.animals.find((a) => a.id === p.sire);
  f.preg = null; f.lastBirth = s.day; f.nextMate = s.day;
  const n = Math.round((S.litter[0] + Math.floor(rnd() * (S.litter[1] - S.litter[0] + 1))) * p.k);
  const pups = [];
  for (let i = 0; i < n; i++) {
    const g = {};
    for (const l of S.loci) g[l] = (rnd() < T[f.g[l]]) + (rnd() < T[p.sg[l]]);
    pups.push({ sex: rnd() < 0.5 ? "m" : "f", g });
  }
  const pk = pups.map(() => ({}));
  for (const l of S.loci) {
    const u = litterUpdate(f.know[l], p.sk[l], pups.map((q) => q.g[l] === 2));
    if (!u) { pups.forEach((q, i) => (pk[i][l] = q.g[l] === 2 ? exact(2) : [0.5, 0.5, 0])); continue; }
    f.know[l] = u.m;
    if (sire) sire.know[l] = u.f;
    pups.forEach((q, i) => (pk[i][l] = q.g[l] === 2 ? exact(2) : u.dom.slice()));
  }
  pups.forEach((q, i) => addAnimal(s, { sex: q.sex, g: q.g, know: pk[i], box: f.box, nest: f.box, mother: f.id, born: s.day, src: "house" }));
  const defect = pups.some((q) => q.g.K === 2);
  if (defect) s.defects++;
  if (f.streak >= 4) { f.health = Math.max(0, f.health - 20); say(s, `${label(s, f)} is worn out: 4th litter in a row.`); }
  say(s, `${label(s, f)} had ${n} pups${defect ? ", some of them wobbly" : ""}.`);
  const g = curGoal(s);
  if (g?.line === "proven" && f.line && s.round[f.id] === undefined) {
    s.roundDay = s.day;
    s.round[f.id] = pups.every((q) => match(q, g.pheno) && q.g.K !== 2);
  }
}

function tickMammals(s, rnd) {
  const S = sp(s);
  for (const f of s.animals.filter((a) => a.preg && a.preg.due <= s.day)) birth(s, rnd, f);
  for (const a of s.animals) if (a.testing === s.day) {
    for (const l of S.loci) a.know[l] = exact(a.g[l]);
    say(s, `Gene test ready: ${label(s, a)} is ${geneText(s, a)}.`);
  }
  for (const k of s.keepers) if (keeperWorks(s, k))
    for (const b of s.boxes) if (rackOf(s, b).room === k.room && !blocked(s, b.rack)) { b.food = FOOD_DAYS; b.clean = 100; }
  for (const b of s.boxes) {
    const an = inBox(s, b.id);
    b.hungry = b.food <= 0;
    if (b.hungry && an.length) { b.empty++; b.maxEmpty = Math.max(b.maxEmpty, b.empty); } else b.empty = 0;
    if (!b.hungry) b.food--;
    const over = overfull(s, b);
    b.clean = Math.max(0, b.clean - (an.length ? (over ? 20 : 10) : 0));
    if (rackOf(s, b).wetUntil > s.day) b.clean = 0;
    if (b.isolate === s.day) { b.sick = false; say(s, `Cage ${b.id} is out of isolation. Disease gone.`); }
    if (over && !b.over && s.level >= 3) say(s, `PA: Cage ${b.id} is above ${S.cap} adults. That is rule R3, in case anyone is counting.`);
    b.over = over;
    const rival = matureMales(s, b.id).length >= 2;
    b.rivalry = rival ? b.rivalry + 1 : 0;
    if (b.rivalry > 3) s.flags.r6 = true;
    for (const a of an) {
      let dh = 0;
      if (b.hungry) dh -= 10;
      if (b.clean < 30) dh -= 3;
      if (b.sick) dh -= 5;
      if (!dh) dh = 2;
      a.health = clamp(a.health + dh, 0, a.g.K === 2 ? 50 : 100);
      addStress(s, a, (over ? 5 : 0) + (rival && a.sex === "m" && mature(s, a) ? 10 : 0));
      a.stress = Math.max(0, a.stress - (b.enrich ? 8 : 5));
      a.hi = a.stress >= 90 ? a.hi + 1 : 0;
      if (a.hi === 3) say(s, `${label(s, a)} bit someone. It has had enough.`);
      a.over70 = a.stress > 70 ? a.over70 + 1 : 0;
      if (a.over70 > 3) s.flags.r5 = true;
      if (a.preg && ((a.health < 30 && rnd() < 0.1) || (a.stress >= 70 && rnd() < 0.05))) {
        a.preg = null;
        say(s, `${label(s, a)} lost her litter.`);
      }
    }
    for (const a of an) {
      if (a.health <= 0) kill(s, a, "died");
      else if (a.hi >= 3 && rnd() < 0.02) kill(s, a, "died of stress");
    }
  }
}

// ---------- matching, goals, courier ----------
function match(a, ph) {
  for (const l in ph || {}) if ((a.g[l] === 2) !== (ph[l] === 2)) return false;
  return true;
}
function matchKnown(a, kn) {
  for (const l in kn || {}) if (knownG(a.know[l]) !== kn[l]) return false;
  return true;
}
const usable = (s, a) => weaned(s, a) && !a.reserve && !a.line && !busy(s, a);

// Units the courier or the Mad Scientist can take: fly entries {b, c, i} or animals.
function units(s, spec) {
  if (sp(s).cohort) {
    const ent = [];
    for (const b of s.boxes)
      for (const c of b.cohorts)
        if (c.born || spec.any)
          c.fl.forEach((n, i) => { if (n > 0 && flyMatch(i, spec.pheno) && !(b.reserve && isSepia(i))) ent.push({ b, c, i }); });
    return ent;
  }
  return s.animals.filter((a) => usable(s, a) && (a.src === "house" || spec.any) && match(a, spec.pheno) && matchKnown(a, spec.known)
    && (a.g.K !== 2 || spec.wobbly) && (!spec.adult || mature(s, a)) && (!spec.pup || !mature(s, a)));
}
const unitCount = (s, u) => (sp(s).cohort ? sum(u.map((e) => e.c.fl[e.i])) : u.length);
export const eligibleCount = (s, g = curGoal(s)) => (g && !g.line ? unitCount(s, units(s, g)) : 0);

function take(s, rnd, spec, want) {
  const u = units(s, spec);
  let tot = unitCount(s, u);
  const n = Math.min(want, tot);
  if (!sp(s).cohort) {
    for (let k = 0; k < n; k++) { const x = u.splice(Math.floor(rnd() * u.length), 1)[0]; s.animals = s.animals.filter((a) => a !== x); }
    return n;
  }
  for (let k = 0; k < n; k++, tot--) {
    let r = Math.floor(rnd() * tot);
    for (const e of u) {
      if (r < e.c.fl[e.i]) { e.c.fl[e.i]--; break; }
      r -= e.c.fl[e.i];
    }
  }
  for (const b of s.boxes) b.cohorts = b.cohorts.filter((c) => sum(c.fl));
  return n;
}

function startGoal(s) {
  const g = curGoal(s);
  s.goal = { i: s.goal.i, start: s.day, got: 0 };
  memo(s, "Funder", goalMemo(g));
  if (g.ship) { s.parcels.push({ fl: g.ship.fl.slice(), name: g.ship.name }); say(s, `Funder: ${g.ship.name} is on its way. ${g.ship.text}`); }
  if (g.line === "proven") s.round = {};
}

function finishGoal(s, result) {
  s.results.push(result);
  const last = s.goal.i + 1 >= lvl(s).goals.length;
  if (result.status === "missed") s.misses++;
  if (result.status === "missed" && (last || s.misses >= 2)) return lose(s, last ? "The final goal was missed. Level lost." : "Second missed goal. Level lost.");
  if (last) { clear(s); return; }
  s.goal.i++;
  startGoal(s);
}
function clear(s) {
  s.cleared = s.day;
  s.goal.i = lvl(s).goals.length;
  say(s, s.level === 7 ? "Funder: The audit is closed. RX-7 is a success. The Funder would like a word about humans."
    : s.level === 0 ? "Intro done. The flies are fed. Promotion track starts now." : `Level ${s.level} cleared. Stay to finish experiments, or move on.`);
}
function lose(s, why) { s.over = "lost"; say(s, why); }

function pay(s, g) {
  const due = s.goal.start + g.window, late = Math.max(0, s.day - due);
  const amount = Math.round(g.payout * (1 - late / overdueWindow(g)));
  s.funds += amount;
  s.trust = Math.min(100, s.trust + g.trust);
  say(s, `${g.id} complete: +$${amount}, trust +${g.trust}.`);
  finishGoal(s, { status: "done", day: s.day, pay: amount });
}

// Verified: N weaned in-house breeders with known homozygous genotype, at least N/2 of each sex. Proven: plus one clean round.
export function lineStock(s, g) {
  const ok = s.animals.filter((a) => weaned(s, a) && !busy(s, a) && a.g.K !== 2 && (g.line === "proven" || a.src === "house") && Object.keys(g.pheno).every((l) => knownG(a.know[l]) === g.pheno[l]));
  return { m: ok.filter((a) => a.sex === "m"), f: ok.filter((a) => a.sex === "f") };
}
function checkLine(s, g) {
  if (g.line === "verified") {
    const { m, f } = lineStock(s, g), half = g.count / 2;
    s.goal.got = Math.min(half, m.length) + Math.min(half, f.length);
    if (m.length < half || f.length < half || m.length + f.length < g.count) return;
    for (const a of [...m.slice(0, half), ...f.slice(0, half)]) { a.line = true; a.reserve = false; }
    say(s, "Inspector: line RX-7 verified in place. The breeders stay, marked as line stock.");
    return pay(s, g);
  }
  const fem = s.animals.filter((a) => a.line && a.sex === "f");
  s.goal.got = fem.filter((a) => s.round[a.id] !== undefined).length;
  if (!fem.length || fem.some((a) => s.round[a.id] === undefined)) return;
  if (fem.every((a) => s.round[a.id])) {
    if (s.day < s.roundDay + sp(s).wean) return; // the Inspector looks at weaned litters
    say(s, "Inspector: one clean round. RX-7 is a Proven line.");
    return pay(s, g);
  }
  s.round = {};
  s.goal.got = 0;
  say(s, "Inspector: a litter did not breed true. The round is spoiled; the next round counts.");
}

// Courier: auto at open+2 eligible or at the deadline; manual call ships a partial batch.
function courier(s, rnd, manual) {
  const g = curGoal(s);
  if (!g || g.line) { if (manual) say(s, "Courier: line goals are inspected in place. He leaves."); return; }
  const open = g.count - s.goal.got, due = s.goal.start + g.window;
  if (!manual && eligibleCount(s, g) < open + 2 && s.day !== due) return;
  const n = take(s, rnd, g, open);
  if (!n) { if (manual) say(s, "Courier: nothing eligible. He shrugs, which is his one joke."); return; }
  s.goal.got += n;
  s.visit = { who: "courier", day: s.day };
  say(s, `Courier took ${n} ${sp(s).plural} for ${g.id}. ${g.count - s.goal.got} to go.`);
  if (s.goal.got >= g.count) pay(s, g);
}

function settle(s, rnd) {
  const g = curGoal(s);
  if (!g || s.cleared !== null) return;
  if (g.line) checkLine(s, g); else courier(s, rnd, false);
  if (s.over || curGoal(s) !== g) return;
  if (s.day >= s.goal.start + g.window + overdueWindow(g)) {
    const fine = Math.round(0.25 * g.payout);
    s.funds -= fine;
    s.trust = Math.max(0, s.trust - 10);
    say(s, `${g.id} missed: -$${fine}, trust -10.`);
    finishGoal(s, { status: "missed", day: s.day, pay: -fine });
  }
}

// ---------- experiments ----------
const expMax = (s, e) => ({ funds: sp(s).base * e.c * RISK[e.risk].rf, trust: Math.min(15, e.c * RISK[e.risk].rt) });
const quota = (e) => Math.ceil((RISK[e.risk].p - 0.1) * e.n - 1e-9);
const subjP = (e, h, st) => RISK[e.risk].p * Math.min(1, h / 100) * (1 - st / 200);

// Poisson-binomial: chance of at least q successes.
function atLeast(ps, q) {
  let d = [1];
  for (const p of ps) {
    const n = new Array(d.length + 1).fill(0);
    d.forEach((v, k) => { n[k] += v * (1 - p); n[k + 1] += v * p; });
    d = n;
  }
  return sum(d.slice(q));
}

function expCandidates(s, e, hand) {
  if (sp(s).cohort) {
    const out = [];
    for (const b of s.boxes) for (const c of b.cohorts) c.fl.forEach((n, i) => { if (n && !(b.reserve && isSepia(i))) out.push({ b, c, i, n }); });
    return out.sort((x, y) => flyCount(y.b) - flyCount(x.b));
  }
  const g = curGoal(s), goalish = (a) => (g && !g.line && units(s, g).includes(a) ? 1 : 0);
  const c = s.animals.filter((a) => usable(s, a));
  return hand ? c.sort((x, y) => goalish(x) - goalish(y)) : c.sort((x, y) => subjP(e, y.health, y.stress) - subjP(e, x.health, x.stress));
}

export function expPlan(s, e, hand = false) {
  const max = expMax(s, e), fee = Math.round(0.3 * sp(s).base * e.c), cand = expCandidates(s, e, hand);
  let ps = [];
  if (sp(s).cohort) {
    for (const x of cand) { const p = subjP(e, x.b.health, x.b.stress); for (let k = 0; k < x.n && ps.length < e.n; k++) ps.push(p); }
  } else ps = cand.slice(0, e.n).map((a) => subjP(e, a.health, a.stress));
  const enough = ps.length >= e.n, q = quota(e);
  return {
    max, fee, quota: q, enough, have: ps.length, done: !!s.exps[e.id], locked: tier(s.trust) < e.tier,
    chance: e.mode === "all" && enough ? atLeast(ps, q) : null,
    expected: e.mode === "scaled" && enough ? Math.round((max.funds * sum(ps)) / e.n) : null,
  };
}

function runExp(s, rnd, e, hand, file) {
  const plan = expPlan(s, e, hand), R = RISK[e.risk];
  if (plan.done) return say(s, `${e.id} was already done this level.`);
  if (!plan.enough) return say(s, `${e.id} needs ${e.n} ${sp(s).plural}; ${plan.have} available.`);
  if (!hand && plan.locked) return say(s, `${e.id} needs trust tier T${e.tier}.`);
  const filing = !hand && s.level >= 7 && file;
  if (filing && s.funds < PRICE.file) return say(s, "Not enough funds to file the ethics paperwork.");
  s.exps[e.id] = true;
  const cand = expCandidates(s, e, hand);
  if (sp(s).cohort) {
    const taken = [];
    let left = e.n, ok = 0;
    for (const x of cand) {
      const k = Math.min(left, x.c.fl[x.i]);
      if (!k) continue;
      x.c.fl[x.i] -= k; left -= k;
      const fl = zero(); fl[x.i] = k;
      if (!hand) {
        const p = subjP(e, x.b.health, x.b.stress);
        for (let j = 0; j < k; j++) ok += rnd() < p;
        taken.push({ box: x.b.id, born: x.c.born, emerged: x.c.emerged, fl: thin(fl, R.death) });
        x.b.stress = clamp(x.b.stress + R.stress, 0, 100); x.b.health = clamp(x.b.health + R.health, 0, 100);
      }
      if (!left) break;
    }
    for (const b of s.boxes) b.cohorts = b.cohorts.filter((c) => sum(c.fl));
    if (hand) { s.funds += plan.fee; return say(s, `${e.n} flies handed over for ${e.id}: +$${plan.fee}. The Mad Scientist waves a pipette.`); }
    s.running.push({ id: e.id, until: s.day + e.days + (filing ? 1 : 0), ok, taken });
  } else {
    const chosen = cand.slice(0, e.n);
    if (hand) {
      s.animals = s.animals.filter((a) => !chosen.includes(a));
      s.funds += plan.fee;
      return say(s, `${e.n} ${sp(s).plural} handed over for ${e.id}: +$${plan.fee}. They leave without looking back.`);
    }
    let ok = 0;
    for (const a of chosen) {
      ok += rnd() < subjP(e, a.health, a.stress);
      addStress(s, a, R.stress);
      a.health = clamp(a.health + R.health, 0, 100);
      a.busy = s.day + e.days + (filing ? 1 : 0);
    }
    for (const a of chosen) if (rnd() < R.death || a.health <= 0) kill(s, a, `did not survive ${e.id}`);
    s.running.push({ id: e.id, until: s.day + e.days + (filing ? 1 : 0), ok });
  }
  if (filing) s.funds -= PRICE.file;
  else if (!hand && s.level >= 7) s.unfiled++;
  if (!hand && e.risk === "High") event(s, rnd, { kind: "list" });
  say(s, `${e.id} started: ${e.days} days${filing ? " plus 1 for paperwork" : ""}.`);
}

function finishExp(s, rnd, r) {
  const e = lvl(s).exps.find((x) => x.id === r.id), max = expMax(s, e);
  if (r.taken) for (const t of r.taken) {
    const b = box(s, t.box);
    if (b && sum(t.fl)) b.cohorts.push({ born: t.born, mature: s.day, emerged: t.emerged, fl: t.fl });
  }
  if (e.mode === "scaled") {
    const f = Math.round((max.funds * r.ok) / e.n), t = Math.round((max.trust * r.ok) / e.n);
    s.funds += f; s.trust = Math.min(100, s.trust + t);
    return say(s, `${e.id} done: ${r.ok}/${e.n} usable. +$${f}, trust +${t}.`);
  }
  if (r.ok >= quota(e)) {
    s.funds += max.funds; s.trust = Math.min(100, s.trust + max.trust);
    if (e.id === "E7.2") memo(s, "Funder", "The rat ran the quarterly meeting. Nobody noticed. I am thinking about the next species. It wears ties.");
    return say(s, `${e.id} succeeded (${r.ok}/${quota(e)}): +$${max.funds}, trust +${max.trust}.`);
  }
  const pen = Math.ceil(max.trust / 3);
  s.trust = Math.max(0, s.trust - pen);
  say(s, `${e.id} failed (${r.ok}/${quota(e)} needed). Trust -${pen}.`);
  if (e.risk === "High" && s.level >= 5) extraInspection(s, "a failed High-risk experiment");
}

// ---------- inspections ----------
function extraInspection(s, why) {
  if (s.insp.some((i) => !i.done && i.kind === "extra")) return;
  s.insp.push({ day: s.day + 3, kind: "extra", done: false });
  memo(s, "Funder", `Because of ${why}, an extra inspection comes on day ${s.day + 3}.`);
}

export function ruleCheck(s) {
  const S = sp(s), mam = !S.cohort, occ = s.boxes.filter((b) => occupied(s, b));
  const res = rulesOf(s).map((r) => {
    let ok = true;
    if (r.id === "R1") ok = occ.every((b) => b.food > 0 && b.maxEmpty <= 1);
    if (r.id === "R2") ok = !mam || occ.every((b) => b.clean >= 30);
    if (r.id === "R3") ok = !mam || occ.every((b) => adults(s, b.id) <= S.cap);
    if (r.id === "R4") ok = !mam || (s.defects <= 1 && s.culls <= S.culls);
    if (r.id === "R5") ok = !mam || (occ.every((b) => b.enrich) && !s.flags.r5);
    if (r.id === "R6") ok = !mam || !s.flags.r6;
    if (r.id === "R7") ok = s.unfiled === 0;
    return { ...r, ok };
  });
  if (s.paperwork) res.push({ id: "B", name: "Bureaucrat paperwork", text: `${s.paperwork} form(s) missing.`, ok: false });
  return res;
}

function inspect(s, I) {
  I.done = true;
  s.visit = { who: "inspector", day: s.day };
  const fails = ruleCheck(s).filter((r) => !r.ok);
  const list = fails.map((r) => r.id).join(", ");
  for (const b of s.boxes) b.maxEmpty = b.empty;
  s.flags = {}; s.paperwork = 0; s.unfiled = 0;
  if (I.kind === "practice") return memo(s, "Inspector", fails.length ? `Practice inspection: would fail ${list}. No fine this time.` : "Practice inspection: all clear. Gold star, metaphorically.");
  if (!fails.length) { s.trust = Math.min(100, s.trust + 2); return memo(s, "Inspector", `Inspection passed. Trust +2.`); }
  const fine = PRICE.fine * s.level;
  s.funds -= fine; s.trust = Math.max(0, s.trust - 15); s.inspFails++;
  memo(s, "Inspector", `Inspection failed (${list}). Warning: fine $${fine}, trust -15.`);
  if (s.inspFails >= 2) lose(s, "Second failed inspection. Level lost.");
}

// ---------- events ----------
const occupiedBoxes = (s) => s.boxes.filter((b) => occupied(s, b));
const pickOne = (rnd, a) => a[Math.floor(rnd() * a.length)];

function event(s, rnd, ev) {
  const S = sp(s), d = s.day;
  switch (ev.kind) {
    case "block": {
      const r = pickOne(rnd, s.racks);
      s.block = { rack: r.id, until: d + (ev.days || 1) };
      return memo(s, "PA", `The Lazy Co-Worker is asleep on rack ${s.racks.indexOf(r) + 1}. ${ev.days || 1} day(s). No feeding, cleaning or moving there. Coffee ($${PRICE.coffee}) helps.`);
    }
    case "sick": {
      const k = s.keepers[0];
      if (!k) return;
      k.sickUntil = d + ev.days;
      return memo(s, "PA", `The keeper of Animal room ${k.room + 1} calls in sick for ${ev.days} day(s). Feed and clean by hand.`);
    }
    case "couple": {
      if (S.cohort) return;
      let m, f;
      if (ev.rx) m = s.animals.find((a) => a.src === "founder" && a.sex === "m" && a.g.H === 2 && a.g.D === 2);
      const pairs = s.boxes.map((b) => [matureMales(s, b.id)[0], inBox(s, b.id).find((a) => a.sex === "f" && mature(s, a) && !a.line)])
        .filter(([x, y]) => x && y && !x.line && (!m || x === m));
      if (!pairs.length) return;
      [m, f] = pickOne(rnd, pairs);
      const pay = ev.pay ?? 4 * S.box, fee = ev.fee ?? 2 * S.surplus;
      return memo(s, "Mad Scientist", `I am borrowing ${label(s, m)} and ${label(s, f)}. For science. Pay $${pay} and I will find another couple, or take the $${fee} surplus fee.`,
        "couple", [`Pay $${pay}`, `Accept $${fee}`], d + 2, { ids: [m.id, f.id], pay, fee });
    }
    case "botched":
      return memo(s, "Mad Scientist", `I may have botched an experiment. I need ${ev.n} ${S.plural} within 5 days. Or trust -5, the Funder says.`,
        "botched", [`Send ${ev.n}`, "Refuse"], d + 5, { n: ev.n });
    case "freezerOpen":
      if (!s.freezer) return;
      return memo(s, "Mad Scientist", "I left the freezer open. Oops. Thaw the embryos now, or lose them.", "freezerOpen", ["Thaw now", "Let it go"], d + 1);
    case "proposal":
    case "list":
      return memo(s, "Bureaucrat", ev.kind === "list" ? "A High-risk experiment! I need a complete list of animals. In triplicate." : "Your experiment proposal form is missing. Please file form EX-7b.",
        "paper", ["Print it (animal db)", `Keeper does it (${ev.kind === "list" ? "2 days" : "1 day"})`], d + 3, { days: ev.kind === "list" ? 2 : 1 });
    case "course":
      return memo(s, "Bureaucrat", "Trust is low. A compliance course is recommended. Strongly. By me.", "course", ["Take it (+3 trust)", "Skip (-3 trust)"], d + 3);
    case "mixup":
      if (S.cohort) return;
      return memo(s, "PA", "The keeper may have mixed up some sexes while cleaning. Check the cages?", "mixup", ["Check the cages"], d + 1);
    case "forget": {
      const b = pickOne(rnd, occupiedBoxes(s));
      if (!b) return;
      b.food = 0;
      return memo(s, "PA", `The keeper forgot to feed ${S.boxName} ${b.id}. Refill it by hand.`);
    }
    case "discontinued": {
      const c = pickOne(rnd, lvl(s).catalog);
      if (!c) return;
      s.disc[c.id] = true;
      return memo(s, "Edward Creek", `Discontinued: ${c.name}. It cannot be ordered this level.`);
    }
    case "delay":
      if (!s.orders.length) return;
      for (const o of s.orders) o.arrive += 1 + Math.floor(rnd() * 2);
      return memo(s, "Edward Creek", "Your shipment is delayed. A van was involved.");
    case "disease": {
      const b = pickOne(rnd, occupiedBoxes(s));
      if (!b || S.cohort) return;
      b.sick = true;
      const cost = S.medicine * inBox(s, b.id).length;
      return memo(s, "PA", `Disease in cage ${b.id}: health -5 per day. Medicine $${cost}, or isolate it (no breeding for 7 days).`,
        "disease", [`Medicine $${cost}`, "Isolate"], d + 3, { box: b.id });
    }
    case "escape": {
      if (S.cohort) {
        const b = pickOne(rnd, s.boxes.filter((x) => flyCount(x) > 20));
        if (!b) return;
        let n = 0;
        for (const c of b.cohorts) { const t = thin(c.fl, 0.05); n += sum(c.fl) - sum(t); c.fl = t; }
        return memo(s, "PA", `${n} flies escaped from bottle ${b.id}. They are in the coffee now.`);
      }
      if (rnd() > s.animals.length / 40) return; // scales with animal count
      const a = pickOne(rnd, s.animals.filter((x) => !x.line && weaned(s, x)));
      if (!a) return;
      kill(s, a, "escaped. It is somewhere in the walls now");
      return;
    }
    case "construction":
      return memo(s, "Facilities", `Construction work next door for ${ev.days} days. Ear defenders for the room cost $${PRICE.defenders}.`,
        "construction", [`Buy ear defenders $${PRICE.defenders}`, "Ignore"], d + 1);
    case "flood":
      return memo(s, "Facilities", "Water is coming through the ceiling over rack 1. Move the cages to free slots within 2 days?", "flood", ["Move the cages", "Leave them"], d + 2);
    case "mail":
      return s.mail.push({ id: s.nextMemo++, day: d, text: ev.text, answered: false });
  }
}

function resolve(s, rnd, m, c) {
  const S = sp(s);
  m.done = true;
  m.answer = c < 0 ? "ignored" : m.choices[c];
  const D = m.data;
  switch (m.kind) {
    case "couple": {
      const pair = s.animals.filter((a) => D.ids.includes(a.id));
      if (c === 0 && s.funds < D.pay) { m.done = false; return say(s, `Not enough funds ($${D.pay}).`); }
      if (c === 0) { s.funds -= D.pay; return say(s, "Mad Scientist: fine, I will borrow someone else's."); }
      s.animals = s.animals.filter((a) => !pair.includes(a));
      if (c === 1) s.funds += D.fee;
      return say(s, `The Mad Scientist took ${pair.map((a) => label(s, a)).join(" and ")}${c === 1 ? ` (+$${D.fee})` : ""}.`);
    }
    case "botched": {
      if (c === 0) {
        const pool = expCandidates(s, { risk: "Low" }, true);
        if (pool.length < D.n) { m.done = false; return say(s, `Not enough ${S.plural} to send.`); }
        s.animals = s.animals.filter((a) => !pool.slice(0, D.n).includes(a));
        return say(s, `${D.n} ${S.plural} sent to the Mad Scientist. He is moved, briefly.`);
      }
      s.trust = Math.max(0, s.trust - 5);
      return say(s, "The Mad Scientist complains to the Funder. Trust -5.");
    }
    case "freezerOpen":
      if (c === 0) return thaw(s);
      s.freezer = null;
      return say(s, "The freezer backup is lost.");
    case "paper":
      if (c === 0 && !s.up.db) { m.done = false; return say(s, "No animal db to print from. Buy one in the Office, or use keeper time."); }
      if (c === 0) return say(s, "Printed from the animal db. The Bureaucrat files it under F.");
      if (c === 1 && s.keepers[0]) { s.keepers[0].busyUntil = s.day + D.days; return say(s, `The keeper does paperwork for ${D.days} day(s). No chores in that room.`); }
      s.paperwork++;
      return say(s, "The paperwork is missing. It will count at the next inspection.");
    case "course":
      if (c === 0) {
        if (s.keepers[0]) s.keepers[0].busyUntil = s.day + 1;
        s.trust = Math.min(100, s.trust + 3);
        return say(s, "Compliance course taken. Trust +3. Certificate laminated.");
      }
      s.trust = Math.max(0, s.trust - 3);
      return say(s, "Course skipped. Trust -3.");
    case "mixup": {
      if (c === 0) return say(s, "You check every cage. Everything is where it should be. The keeper is relieved.");
      const m1 = pickOne(rnd, s.animals.filter((a) => a.sex === "m" && mature(s, a) && !a.line));
      const to = m1 && pickOne(rnd, s.boxes.filter((b) => b.id !== m1.box && inBox(s, b.id).some((a) => mature(s, a))));
      if (to) { m1.box = to.id; m1.nest = null; say(s, `${label(s, m1)} ended up in cage ${to.id}. Nobody knows how.`); }
      return;
    }
    case "disease": {
      const b = box(s, D.box);
      if (!b) return;
      const cost = S.medicine * inBox(s, b.id).length;
      if (c === 0 && s.funds < cost) { m.done = false; return say(s, `Not enough funds ($${cost}).`); }
      if (c === 0) { s.funds -= cost; b.sick = false; return say(s, `Medicine given in cage ${b.id}: -$${cost}.`); }
      if (c === 1) { b.isolate = s.day + 7; return say(s, `Cage ${b.id} isolated for 7 days.`); }
      return say(s, `Cage ${b.id} stays sick.`);
    }
    case "construction":
      if (c === 0 && s.funds < PRICE.defenders) { m.done = false; return say(s, `Not enough funds ($${PRICE.defenders}).`); }
      if (c === 0) { s.funds -= PRICE.defenders; return say(s, "Ear defenders fitted. The rats look ridiculous and calm."); }
      for (const a of s.animals) addStress(s, a, 20);
      return say(s, "Drilling all week. Stress +20 for every animal.");
    case "flood": {
      const r = s.racks[0], wet = s.boxes.filter((b) => b.rack === r.id);
      if (c === 0) {
        const free = freeSlots(s).filter((f) => f.rack !== r.id);
        if (free.length >= wet.length) {
          wet.forEach((b, i) => { b.rack = free[i].rack; b.slot = free[i].slot; });
          return say(s, "Cages moved to dry slots. Soggy, but fine.");
        }
        if (s.day < m.until) { m.done = false; return say(s, "Not enough free rack slots. Buy a rack first."); }
      }
      r.wetUntil = s.day + 5;
      return say(s, "Rack 1 is flooded: cleanliness 0 there for 5 days.");
    }
  }
}

function dailyEvents(s, rnd) {
  const L = lvl(s), d = s.day;
  for (const ev of L.events) if (ev.day === d) event(s, rnd, ev);
  for (const I of s.insp) {
    if (!I.done && I.day - 3 === d) memo(s, "Funder", `${I.kind === "audit" ? "Full audit" : I.kind === "practice" ? "Practice inspection" : "Welfare inspection"} on day ${I.day}. Rules: ${rulesOf(s).map((r) => r.id).join(", ")}. See the Welfare Handbook.`);
    if (!I.done && I.day === d) inspect(s, I);
  }
  if (L.mailEvery && d % L.mailEvery === 0) s.mail.push({ id: s.nextMemo++, day: d, text: MAILS[Math.floor(rnd() * MAILS.length)], answered: false });
  if (d - s.lastPunish >= 5 && s.mail.some((m) => !m.answered && d - m.day > 5) && rnd() < 0.1) {
    s.lastPunish = d;
    say(s, "Unanswered mail has consequences.");
    event(s, rnd, sp(s).cohort ? { kind: "block", days: 1 } : { kind: pickOne(rnd, ["couple", "block", "proposal"]), days: 1 });
  }
  if (L.randomEvery && rnd() < 1 / L.randomEvery) {
    const pool = ["sick", "mixup", "forget", "disease", "escape", "discontinued", "delay", "proposal"];
    if (s.freezer) pool.push("freezerOpen");
    const kind = pickOne(rnd, pool);
    event(s, rnd, { kind, days: 2 });
  }
  if (s.level >= 2 && s.trust < 25 && !s.once.course) { s.once.course = true; event(s, rnd, { kind: "course" }); }
  if (s.level >= 5 && s.trust < 25 && !s.once.extra) { s.once.extra = true; extraInspection(s, "low trust"); }
  for (const m of s.memos) if (!m.done && m.until >= 0 && d >= m.until) resolve(s, rnd, m, -1);
}

// ---------- arrivals ----------
export function freeSlots(s) {
  const out = [];
  for (const r of s.racks) for (let k = 0; k < sp(s).perRack; k++) if (!s.boxes.some((b) => b.rack === r.id && b.slot === k)) out.push({ rack: r.id, slot: k });
  return out;
}
function placeAnimals(s, list) {
  const S = sp(s);
  const b = s.boxes.filter((x) => adults(s, x.id) + list.length <= S.cap).sort((x, y) => adults(s, x.id) - adults(s, y.id))[0];
  if (!b) return false;
  for (const o of list) addAnimal(s, { ...o, box: b.id });
  return b;
}
function thaw(s) {
  if (!s.freezer) return;
  s.thaw = { day: s.day + 5, list: s.freezer };
  s.freezer = null;
  say(s, "Thawing the frozen line. Two breeders in 5 days.");
}

function arrivals(s, rnd) {
  const S = sp(s);
  for (const o of s.orders.filter((x) => x.arrive <= s.day)) {
    if (S.cohort) {
      const b = box(s, o.box) && flyCount(box(s, o.box)) < S.cap ? box(s, o.box) : s.boxes.slice().sort((x, y) => flyCount(x) - flyCount(y))[0];
      if (!b) { o.arrive++; continue; }
      const room = Math.min(o.n, S.cap - flyCount(b)), h = room >> 1;
      b.cohorts.push({ born: false, mature: s.day, emerged: s.day, fl: [h, 0, 0, room - h, 0, 0] });
      say(s, `Edward Creek: ${room} wild-type flies delivered to bottle ${b.id}${room < o.n ? ` (${o.n - room} did not fit)` : ""}.`);
    } else {
      const list = [];
      for (let i = 0; i < o.n; i++) {
        const g = {}, know = {};
        for (const l of S.loci) {
          const v = o.g[l] ?? 0;
          if (Array.isArray(v)) { const r = rnd(); g[l] = r < v[0] ? 0 : r < v[0] + v[1] ? 1 : 2; know[l] = v.slice(); }
          else { g[l] = v; know[l] = exact(v); }
        }
        list.push({ sex: o.sex, g, know, born: s.day - S.mature, src: "catalog" });
      }
      const b = placeAnimals(s, list);
      if (!b) { o.arrive++; say(s, `Edward Creek: no cage with room for ${o.n} ${S.plural}. The courier will try again tomorrow.`); continue; }
      say(s, `Edward Creek: ${o.n} ${o.name} delivered to cage ${b.id}.`);
    }
    s.orders = s.orders.filter((x) => x !== o);
  }
  for (const p of s.parcels.slice()) {
    let b = s.boxes.find((x) => !occupied(s, x));
    if (!b) { const f = freeSlots(s)[0]; if (f) b = addBox(s, s.racks.find((r) => r.id === f.rack), f.slot); }
    if (!b) { if (!p.waited) say(s, `${p.name} waits in the Office: no free bottle slot.`); p.waited = true; continue; }
    b.cohorts.push({ born: false, mature: s.day, emerged: s.day, fl: p.fl });
    b.food = MEDIUM_DAYS; b.nextLay = s.day;
    s.parcels = s.parcels.filter((x) => x !== p);
    say(s, `${p.name} arrived in bottle ${b.id}.`);
  }
  if (s.thaw && s.thaw.day <= s.day) {
    if (placeAnimals(s, s.thaw.list.map((o) => ({ ...o, born: s.day - S.mature, src: "house" })))) { say(s, "Thawed breeders are in a cage."); s.thaw = null; }
    else s.thaw.day++;
  }
  for (const r of s.running.filter((x) => x.until <= s.day)) {
    s.running = s.running.filter((x) => x !== r);
    finishExp(s, rnd, r);
  }
}

// ---------- tick ----------
export function tick(state) {
  if (state.over) return state;
  const s = structuredClone(state);
  const rnd = mkRng(s), S = sp(s);
  if (S.cohort) { for (const b of s.boxes) if (s.day >= b.nextLay && b.food > 0 && b.health >= 50 && b.stress < 50) lay(s, b, rnd); }
  else conceive(s);
  s.day++;
  if (S.cohort) tickFlies(s, rnd); else tickMammals(s, rnd);
  arrivals(s, rnd);
  s.funds -= sum(s.keepers.map((k) => k.wage));
  if (S.run) s.funds -= S.run * s.animals.filter((a) => weaned(s, a)).length;
  s.funds = round2(s.funds);
  dailyEvents(s, rnd);
  if (!s.over) settle(s, rnd);
  s.negDays = s.funds < 0 ? s.negDays + 1 : 0;
  if (!s.over && s.level && s.cleared !== null) {
    if (s.day >= closing(s)) { s.over = "closed"; say(s, "PA: Closing time. The level is over."); }
  } else if (!s.over) {
    const price = S.cohort ? S.ship + 2 * S.catalog : 2 * S.catalog;
    if (!subjects(s) && !s.orders.length && !s.parcels.length && !s.thaw && !s.running.some((r) => r.taken) && s.funds < price + (s.up.catalog ? 0 : PRICE.catalog))
      lose(s, `No ${S.plural} left and no money to buy more. Level lost.`);
    else if (s.negDays >= 10) lose(s, "Funds below zero for 10 days. Level lost.");
  }
  return s;
}

// ---------- display helpers ----------
export function geneText(s, a) {
  return sp(s).loci.map((l) => {
    const k = knownG(a.know[l]), up = l, lo = l.toLowerCase();
    if (k >= 0) return [up + up, up + lo, lo + lo][k];
    return `${up}? ${Math.round(a.know[l][1] * 100)}%`;
  }).join(" ");
}
export function phenoText(s, a) {
  const t = sp(s).loci.filter((l) => a.g[l] === 2).map((l) => LOCI[l].rec);
  return t.length ? t.join(", ") : "wild type";
}
// Preview for a cage: exactly one mature male; per female P(recessive) by locus, using what the player knows.
export function cagePreview(s, b) {
  const S = sp(s), an = inBox(s, b.id), males = an.filter((a) => a.sex === "m" && mature(s, a));
  const fem = an.filter((a) => a.sex === "f" && mature(s, a));
  if (males.length !== 1 || !fem.length) return { why: males.length > 1 ? "Two mature males fight: no breeding." : !males.length ? "No mature male." : "No mature female.", rows: [] };
  const m = males[0], k = ratio(fem.length), mean = ((S.litter[0] + S.litter[1]) / 2) * k;
  const rows = fem.map((f) => {
    const pr = {};
    for (const l of S.loci) pr[l] = pRec(m.know[l], f.know[l]);
    return { f, pr, due: f.preg?.due ?? null };
  });
  const why = overfull(s, b) ? "Overfull: no breeding." : b.isolate > s.day ? "Isolated: no breeding." : m.health < 50 || m.stress >= 50 ? "The male is not in the mood (health or stress)." : null;
  return { m, rows, mean, k, why };
}

// ---------- actions ----------
export function act(state, a) {
  if (state.over) return state;
  const s = structuredClone(state);
  const rnd = mkRng(s), S = sp(s), L = lvl(s);
  const needs = (cost) => {
    if (s.funds >= cost) return true;
    say(s, `Not enough funds ($${cost}).`);
    return false;
  };
  const b = a.box !== undefined ? box(s, a.box) : null;
  const sel = (a.ids || []).map((id) => s.animals.find((x) => x.id === id)).filter(Boolean);
  const chores = ["feed", "clean", "pet", "split", "empty", "move"];
  if (chores.includes(a.type) && b && blocked(s, b.rack)) { say(s, "The Lazy Co-Worker is in the way. Nothing moves on this rack."); return s; }
  if (a.type === "move" && sel.some((x) => blocked(s, box(s, x.box).rack))) { say(s, "The Lazy Co-Worker is in the way."); return s; }

  switch (a.type) {
    case "feed":
      if (!b) break;
      if (S.cohort) {
        if (!needs(PRICE.medium)) break;
        s.funds -= PRICE.medium; b.food = MEDIUM_DAYS;
        say(s, `Bottle ${b.id} fed. Medium good for ${MEDIUM_DAYS} days.`);
        if (s.level === 0) { s.tut.feed = true; clear(s); }
      } else { b.food = FOOD_DAYS; say(s, `Cage ${b.id}: food and water refilled.`); }
      break;
    case "clean":
      if (b && !S.cohort) { b.clean = 100; say(s, `Cage ${b.id} cleaned. It smells of nothing, briefly.`); }
      break;
    case "pet":
      if (!b) break;
      if (b.pet === s.day) { say(s, "They have been petted today. More would be weird."); break; }
      b.pet = s.day;
      if (S.cohort) b.stress = Math.max(0, b.stress - 5);
      for (const x of inBox(s, b.id)) x.stress = Math.max(0, x.stress - 5);
      say(s, S.cohort ? "You pet the bottle. The flies do not notice." : `You pet everyone in cage ${b.id}. Stress -5.`);
      break;
    case "split": {
      if (!b || !S.cohort) break;
      let nb = s.boxes.find((x) => x !== b && !occupied(s, x));
      if (!nb) {
        const f = freeSlots(s)[0];
        if (!f) { say(s, "No free bottle slot. Buy a rack, or empty a bottle."); break; }
        if (flyCount(b) + broodCount(b) < 2) { say(s, "Too few flies to split."); break; }
        if (!needs(S.box)) break;
        s.funds -= S.box;
        nb = addBox(s, s.racks.find((r) => r.id === f.rack), f.slot);
      } else if (flyCount(b) + broodCount(b) < 2) { say(s, "Too few flies to split."); break; }
      nb.reserve = b.reserve; nb.nextLay = b.nextLay; nb.food = Math.max(nb.food, 1);
      const half = (fl) => fl.map((n) => n >> 1);
      for (const c of b.cohorts) {
        const m = half(c.fl);
        c.fl = c.fl.map((n, i) => n - m[i]);
        if (sum(m)) nb.cohorts.push({ born: c.born, mature: c.mature, emerged: c.emerged, fl: m });
      }
      for (const e of b.brood) {
        const m = half(e.fl);
        e.fl = e.fl.map((n, i) => n - m[i]);
        if (sum(m)) nb.brood.push({ emerge: e.emerge, fl: m });
      }
      b.cohorts = b.cohorts.filter((c) => sum(c.fl));
      say(s, `Bottle ${b.id} split into bottle ${nb.id}.`);
      break;
    }
    case "empty":
      if (b && S.cohort) { b.cohorts = []; b.brood = []; b.reserve = false; say(s, `Bottle ${b.id} emptied. The flies are released into the drain, with dignity.`); }
      break;
    case "reserve":
      if (S.cohort && b) { b.reserve = !b.reserve; say(s, `Bottle ${b.id}: sepia flies ${b.reserve ? "reserved" : "released"}.`); }
      else if (sel.length) { const v = !sel[0].reserve; for (const x of sel) x.reserve = v && !x.line; say(s, `${sel.length} ${v ? "reserved" : "released"}.`); }
      break;
    case "coffee":
      if (blocked(s) && needs(PRICE.coffee)) { s.funds -= PRICE.coffee; s.block = null; say(s, "Coffee delivered. The Lazy Co-Worker leaves. The rack is free."); }
      break;
    case "courier":
      courier(s, rnd, true);
      break;
    case "move": {
      const to = box(s, a.to);
      if (!to || !sel.length) break;
      if (blocked(s, to.rack)) { say(s, "The Lazy Co-Worker is in the way."); break; }
      if (sel.some((x) => !weaned(s, x))) { say(s, "Unweaned pups stay with their mother."); break; }
      const moving = [...sel, ...s.animals.filter((x) => !weaned(s, x) && sel.some((m) => m.id === x.mother && m.box === x.box))];
      const add = sel.filter((x) => x.box !== to.id).length;
      if (adults(s, to.id) + add > S.soft) { say(s, `Cage ${to.id} would be above ${S.soft}. Even the soft cap has limits.`); break; }
      for (const x of moving) if (x.box !== to.id) { x.box = to.id; x.nest = null; if (weaned(s, x)) addStress(s, x, 5); }
      say(s, `${sel.length} moved to cage ${to.id}${moving.length > sel.length ? ` with ${moving.length - sel.length} pups` : ""}.`);
      break;
    }
    case "cull":
      for (const x of sel) { kill(s, x, null); if (!S.cohort) s.culls++; }
      if (sel.length) say(s, `${sel.length} culled. ${s.up.tags ? "They had names." : "Numbers, technically."} Culls this level: ${s.culls}.`);
      break;
    case "surplus": {
      const ok = sel.filter((x) => !x.line && !busy(s, x));
      s.animals = s.animals.filter((x) => !ok.includes(x));
      s.funds += ok.length * S.surplus;
      if (ok.length) say(s, `${ok.length} sent to the Mad Scientist as surplus: +$${ok.length * S.surplus}. The Courier collects.`);
      break;
    }
    case "sell": {
      if (!s.up.market) { say(s, "Buy the internal market first."); break; }
      const ok = sel.filter((x) => !x.line && !busy(s, x));
      s.animals = s.animals.filter((x) => !ok.includes(x));
      s.funds += ok.length * S.sale;
      if (ok.length) say(s, `${ok.length} sold on the internal market: +$${ok.length * S.sale}.`);
      break;
    }
    case "test": {
      if (S.cohort || s.level < 2) { say(s, "No gene tests for flies in v1."); break; }
      const price = s.up.sequencer ? S.test / 2 : S.test, days = s.up.sequencer ? 1 : 3;
      const todo = sel.filter((x) => x.testing <= s.day && S.loci.some((l) => knownG(x.know[l]) < 0));
      if (!todo.length) { say(s, "Nothing to test: genotypes already known."); break; }
      if (!needs(price * todo.length)) break;
      s.funds -= price * todo.length;
      for (const x of todo) x.testing = s.day + days;
      say(s, `${todo.length} gene test(s) sent: -$${price * todo.length}, results on day ${s.day + days}.`);
      break;
    }
    case "enrich":
      if (b && !b.enrich && needs(PRICE.enrich)) { s.funds -= PRICE.enrich; b.enrich = true; say(s, `Enrichment kit in cage ${b.id}. A tiny house. They love it.`); }
      break;
    case "medicine": {
      if (!b || !b.sick) break;
      const cost = S.medicine * inBox(s, b.id).length;
      if (needs(cost)) { s.funds -= cost; b.sick = false; say(s, `Medicine in cage ${b.id}: -$${cost}.`); }
      break;
    }
    case "buy": {
      const cost = PRICE[a.item];
      if (s.up[a.item] || cost === undefined) break;
      if (a.item === "sequencer" && s.level < 2) { say(s, "The gene sequencer comes with mammals (level 2)."); break; }
      if (!needs(cost)) break;
      s.funds -= cost; s.up[a.item] = true;
      if (a.item === "tags") for (const x of s.animals) x.name = NAMES[(x.id * 7) % NAMES.length];
      say(s, `Bought: ${a.item}. -$${cost}.`);
      break;
    }
    case "buyBox": {
      const r = s.racks.find((x) => x.id === a.rack);
      if (!r || s.boxes.some((x) => x.rack === a.rack && x.slot === a.slot) || !needs(S.box)) break;
      s.funds -= S.box;
      const nb = addBox(s, r, a.slot);
      say(s, `New ${S.boxName} ${nb.id}: -$${S.box}.`);
      break;
    }
    case "buyRack": {
      const room = a.room ?? 0;
      if (room >= s.rooms || s.racks.filter((r) => r.room === room).length >= RACKS_PER_ROOM) { say(s, "No space for another rack in this room."); break; }
      if (!needs(S.rack)) break;
      s.funds -= S.rack;
      s.racks.push({ id: s.racks.length + 1, room, wetUntil: -1 });
      say(s, `New rack in Animal room ${room + 1}: -$${S.rack}. ${S.perRack} empty slots.`);
      break;
    }
    case "buyRoom":
      if (s.rooms >= MAX_ROOMS) { say(s, "Facilities say no. The building has walls."); break; }
      if (!needs(PRICE.room)) break;
      s.funds -= PRICE.room;
      s.racks.push({ id: s.racks.length + 1, room: s.rooms, wetUntil: -1 });
      s.rooms++;
      say(s, `Animal room ${s.rooms} built, with one rack. It needs a keeper.`);
      break;
    case "hire": {
      const room = a.room ?? 0;
      if (s.level < 2) { say(s, "You are the keeper. Hiring starts with the promotion."); break; }
      if (room >= s.rooms || keeperOf(s, room)) break;
      s.keepers.push({ room, wage: PRICE.wage, sickUntil: -1, busyUntil: -1 });
      say(s, `Keeper hired for Animal room ${room + 1}: $${PRICE.wage} per day.`);
      break;
    }
    case "fire":
      s.keepers = s.keepers.filter((k) => k.room !== a.room);
      say(s, `Keeper of Animal room ${a.room + 1} let go. They take the good stapler.`);
      break;
    case "order": {
      if (!s.up.catalog) { say(s, "Buy the Edward Creek catalog first."); break; }
      const c = L.catalog.find((x) => x.id === a.item);
      if (!c || s.disc[c.id]) { say(s, "Discontinued."); break; }
      const n = a.n || 1, cost = S.cohort ? Math.round(n * S.catalog + S.ship) : n * S.catalog;
      if (!needs(cost)) break;
      s.funds -= cost;
      const delay = s.orderCount++ === 0 && L.firstOrderDelay ? L.firstOrderDelay : 0;
      s.orders.push({ arrive: s.day + S.shipDays + delay, n, item: c.id, name: S.cohort ? "flies" : c.name, g: c.g || {}, sex: a.sex, box: a.box });
      say(s, `Ordered ${n} ${S.cohort ? "flies" : c.name}${a.sex ? ` (${a.sex})` : ""}: -$${cost}, arrives day ${s.day + S.shipDays}.${delay ? " (Edward Creek: actually, a day later.)" : ""}`);
      break;
    }
    case "exp": {
      const e = L.exps.find((x) => x.id === a.id);
      if (e) runExp(s, rnd, e, !!a.hand, a.file !== false);
      break;
    }
    case "contract": {
      const c = L.contracts.find((x) => x.id === a.id);
      if (!c || s.contracts[c.id]) break;
      if (c.during && curGoal(s)?.id !== c.during) { say(s, `${c.id} is only open during ${c.during}.`); break; }
      const spec = { ...c, any: true };
      if (unitCount(s, units(s, spec)) < c.n) { say(s, `${c.id} needs ${c.n} matching ${S.plural}.`); break; }
      take(s, rnd, spec, c.n);
      s.contracts[c.id] = true;
      s.funds += c.fee;
      say(s, `${c.id} delivered to the Mad Scientist: +$${c.fee}.`);
      break;
    }
    case "memo": {
      const m = s.memos.find((x) => x.id === a.id);
      if (m && !m.done) resolve(s, rnd, m, a.choice);
      break;
    }
    case "reply": {
      const m = s.mail.find((x) => x.id === a.id);
      if (m && !m.answered) { m.answered = true; say(s, "Reply sent. Nothing changes."); if (s.level === 0) s.tut.mail = true; }
      break;
    }
    case "freeze": {
      if (!s.up.freezer) { say(s, "Buy a freezer first."); break; }
      const m = sel.find((x) => x.sex === "m"), f = sel.find((x) => x.sex === "f");
      if (!m || !f) { say(s, "Select one male and one female to freeze."); break; }
      s.freezer = [m, f].map((x) => ({ sex: x.sex, g: { ...x.g }, know: structuredClone(x.know) }));
      say(s, `Embryos of ${label(s, m)} x ${label(s, f)} frozen. One line stored.`);
      break;
    }
    case "thaw":
      thaw(s);
      break;
    case "tut":
      s.tut[a.key] = true;
      break;
  }
  return s;
}
