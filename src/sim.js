// D0 "Bottle Day" simulation. Pure: tick/act return a new state, no DOM, no storage.
// A fly group is 6 counts: [mSS, mSs, mss, fSS, fSs, fss]; sepia = ss = index 2 and 5.

export const VERSION = 2;
export const CAP = 150;
export const BOTTLE_COST = 40;
export const MEDIUM_COST = 5;
export const MEDIUM_DAYS = 10;
export const COFFEE_COST = 10;
export const SLOTS = 2;
export const BLOCK_FROM = 9; // Lazy Co-Worker sits on the rack on days 9, 10, 11
export const BLOCK_TO = 12;

export const GOALS = [
  { id: "G-a", name: "100 flies", sepia: false, count: 100, window: 24, payout: 300, trust: 5 },
  { id: "G-b", name: "40 sepia-eyed flies", sepia: true, count: 40, window: 24, payout: 400, trust: 5 },
];
export const overdueWindow = (g) => Math.ceil(0.25 * g.window);

const sum = (a) => a.reduce((x, y) => x + y, 0);
const zero = () => [0, 0, 0, 0, 0, 0];
const isSepia = (i) => i % 3 === 2;
const thin = (a, f) => a.map((c) => c - Math.ceil(c * f));

export const flyCount = (b) => sum(b.cohorts.map((c) => sum(c.fl)));
export const broodCount = (b) => sum(b.brood.map((e) => sum(e.fl)));
export const sepiaCount = (b) => sum(b.cohorts.map((c) => c.fl[2] + c.fl[5]));
export const blocked = (s) => s.day >= BLOCK_FROM && s.day < BLOCK_TO && !s.coffee;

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

export function newState(seed = 1) {
  return {
    version: VERSION,
    day: 0,
    rng: seed >>> 0,
    funds: 250,
    trust: 10,
    negDays: 0,
    coffee: false,
    nextId: 2,
    // SE-1: 6 m + 6 f, sepia carriers (Ss) by papers
    bottles: [
      { id: 1, slot: 0, food: MEDIUM_DAYS, reserve: false, nextLay: 0, brood: [],
        cohorts: [{ born: false, mature: 0, fl: [0, 6, 0, 0, 6, 0] }] },
    ],
    goal: { i: 0, start: 0, got: 0 },
    results: [],
    over: null, // null | "won" | "lost"
    log: ["Funder: SE-1 arrived. Keep them alive. Do not ask what happened to SE-0."],
  };
}

const say = (s, m) => { s.log.push(m); if (s.log.length > 6) s.log.shift(); };

function matureGroup(b, day) {
  const g = zero();
  for (const c of b.cohorts) if (c.mature <= day) c.fl.forEach((n, i) => (g[i] += n));
  return g;
}

// Random mating: offspring allele frequencies are the product of the parents' allele frequencies.
function parents(g) {
  const M = g[0] + g[1] + g[2], F = g[3] + g[4] + g[5];
  if (!M || !F) return null;
  const k = F / M <= 2 ? 1 : F / M <= 3 ? 0.9 : 0.75;
  return { M, F, k, pm: (g[1] + 2 * g[2]) / (2 * M), pf: (g[4] + 2 * g[5]) / (2 * F) };
}

function lay(s, b, rnd) {
  b.nextLay = s.day + 10;
  const p = parents(matureGroup(b, s.day));
  if (!p) return;
  let n = 0;
  for (let i = 0; i < p.F; i++) n += 60 + Math.floor(rnd() * 41);
  n = Math.min(CAP, Math.round(n * p.k));
  const fl = zero();
  for (let i = 0; i < n; i++) {
    const g = (rnd() < p.pm) + (rnd() < p.pf);
    fl[(rnd() < 0.5 ? 0 : 3) + g]++;
  }
  b.brood.push({ emerge: s.day + 10 + Math.floor(rnd() * 3), fl });
}

// What the Geneticist's Handbook would say about the next batch (L1: classes only, no letters).
export function preview(s, b) {
  const day = Math.max(b.nextLay, s.day);
  const p = parents(matureGroup({ cohorts: b.cohorts }, day));
  if (!p) return null;
  const n = Math.min(CAP, Math.round(80 * p.F * p.k));
  const q = p.pm * p.pf;
  return { day, n, q, sepia: Math.round(n * q) };
}

function pick(rnd, fl, n) {
  const take = zero(), rest = fl.slice();
  let tot = sum(rest);
  for (let k = 0; k < n && tot > 0; k++, tot--) {
    let r = Math.floor(rnd() * tot), i = 0;
    while (r >= rest[i]) r -= rest[i++];
    rest[i]--; take[i]++;
  }
  return [take, rest];
}

// Eligible: born here, emerged, matches the goal, not reserved.
function eligible(s, g) {
  const ent = [];
  for (const b of s.bottles)
    for (const c of b.cohorts)
      if (c.born)
        c.fl.forEach((n, i) => {
          if (n > 0 && (!g.sepia || isSepia(i)) && !(b.reserve && isSepia(i))) ent.push({ c, i });
        });
  return ent;
}
export const eligibleCount = (s, g = GOALS[s.goal.i]) =>
  g ? sum(eligible(s, g).map((e) => e.c.fl[e.i])) : 0;

function ship(s, rnd, g, want) {
  const ent = eligible(s, g);
  let tot = sum(ent.map((e) => e.c.fl[e.i]));
  const n = Math.min(want, tot);
  for (let k = 0; k < n; k++, tot--) {
    let r = Math.floor(rnd() * tot);
    for (const e of ent) {
      if (r < e.c.fl[e.i]) { e.c.fl[e.i]--; break; }
      r -= e.c.fl[e.i];
    }
  }
  return n;
}

function nextGoal(s, result) {
  s.results.push(result);
  if (s.goal.i + 1 >= GOALS.length) { s.over = result.status === "done" ? "won" : "lost"; return; }
  s.goal = { i: s.goal.i + 1, start: s.day, got: 0 };
  say(s, `Funder memo: goal ${GOALS[s.goal.i].id} active. ${GOALS[s.goal.i].name} in ${GOALS[s.goal.i].window} days.`);
}

// Courier rules: auto at open+2 eligible or at the deadline; manual call ships a partial batch.
function courier(s, rnd, manual) {
  const g = GOALS[s.goal.i], gs = s.goal, open = g.count - gs.got;
  const due = gs.start + g.window;
  if (!manual && eligibleCount(s, g) < open + 2 && s.day !== due) return;
  const n = ship(s, rnd, g, open);
  if (!n) { if (manual) say(s, "Courier: nothing eligible. He shrugs, which is his one joke."); return; }
  gs.got += n;
  say(s, `Courier took ${n} flies for ${g.id}. ${g.count - gs.got} to go.`);
  if (gs.got < g.count) return;
  const late = Math.max(0, s.day - due);
  const pay = Math.round(g.payout * (1 - late / overdueWindow(g)));
  s.funds += pay;
  s.trust = Math.min(100, s.trust + g.trust);
  say(s, `${g.id} complete: +$${pay}, trust +${g.trust}.`);
  nextGoal(s, { status: "done", day: s.day, pay });
}

function settle(s, rnd) {
  const g = GOALS[s.goal.i];
  courier(s, rnd, false);
  if (s.over || s.goal.i >= GOALS.length || GOALS[s.goal.i] !== g) return;
  if (s.day >= s.goal.start + g.window + overdueWindow(g)) {
    const fine = Math.round(0.25 * g.payout);
    s.funds -= fine;
    s.trust = Math.max(0, s.trust - 10);
    say(s, `${g.id} missed: -$${fine}, trust -10.`);
    nextGoal(s, { status: "missed", day: s.day, pay: -fine });
  }
}

export function tick(state) {
  if (state.over) return state;
  const s = structuredClone(state);
  const rnd = mkRng(s);

  for (const b of s.bottles) if (s.day >= b.nextLay && b.food > 0) lay(s, b, rnd);
  s.day++;

  for (const b of s.bottles) {
    const due = b.brood.filter((e) => e.emerge <= s.day);
    b.brood = b.brood.filter((e) => e.emerge > s.day);
    for (const e of due) {
      const free = Math.max(0, CAP - flyCount(b)); // hard cap: the rest are lost
      const [fl] = sum(e.fl) <= free ? [e.fl] : pick(rnd, e.fl, free);
      if (sum(fl)) b.cohorts.push({ born: true, mature: s.day + 2, fl });
    }
    if (b.food > 0) {
      b.food--;
      if (b.food === 2) say(s, `PA: Bottle ${b.id} medium runs out in 2 days.`);
    } else {
      for (const c of b.cohorts) c.fl = thin(c.fl, 0.1);
      for (const e of b.brood) e.fl = thin(e.fl, 0.1);
      say(s, `Bottle ${b.id} is empty. The flies are not happy.`);
    }
    b.cohorts = b.cohorts.filter((c) => sum(c.fl));
  }

  if (s.day === BLOCK_FROM) say(s, "Lazy Co-Worker is asleep on the rack. 3 days. Coffee ($10) helps.");
  settle(s, rnd);
  s.negDays = s.funds < 0 ? s.negDays + 1 : 0;
  if (!s.over) {
    if (s.bottles.every((b) => !flyCount(b) && !broodCount(b))) { s.over = "lost"; say(s, "No flies left. Level lost."); }
    else if (s.negDays >= 10) { s.over = "lost"; say(s, "Funds below zero for 10 days. Level lost."); }
  }
  return s;
}

// actions: {type:"feed"|"split"|"reserve", id} | {type:"coffee"} | {type:"courier"}
export function act(state, a) {
  if (state.over) return state;
  const s = structuredClone(state);
  const rnd = mkRng(s);
  const b = s.bottles.find((x) => x.id === a.id);
  const needs = (cost) => {
    if (s.funds >= cost) return true;
    say(s, `Not enough funds ($${cost}).`);
    return false;
  };
  if ((a.type === "feed" || a.type === "split") && blocked(s)) {
    say(s, "The Lazy Co-Worker is in the way. Nothing moves on this rack.");
    return s;
  }
  if (a.type === "feed" && b && needs(MEDIUM_COST)) {
    s.funds -= MEDIUM_COST;
    b.food = MEDIUM_DAYS;
    say(s, `Bottle ${b.id} fed. Medium good for ${MEDIUM_DAYS} days.`);
  } else if (a.type === "split" && b) {
    const slot = [...Array(SLOTS).keys()].find((i) => !s.bottles.some((x) => x.slot === i));
    if (slot === undefined) say(s, "No free slot on the rack.");
    else if (flyCount(b) + broodCount(b) < 2) say(s, "Too few flies to split.");
    else if (needs(BOTTLE_COST)) {
      s.funds -= BOTTLE_COST;
      const half = (fl) => fl.map((n) => n >> 1);
      const nb = { id: s.nextId++, slot, food: MEDIUM_DAYS, reserve: b.reserve, nextLay: b.nextLay, cohorts: [], brood: [] };
      for (const c of b.cohorts) {
        const m = half(c.fl);
        c.fl = c.fl.map((n, i) => n - m[i]);
        if (sum(m)) nb.cohorts.push({ born: c.born, mature: c.mature, fl: m });
      }
      for (const e of b.brood) {
        const m = half(e.fl);
        e.fl = e.fl.map((n, i) => n - m[i]);
        if (sum(m)) nb.brood.push({ emerge: e.emerge, fl: m });
      }
      b.cohorts = b.cohorts.filter((c) => sum(c.fl));
      s.bottles.push(nb);
      say(s, `Bottle ${b.id} split into bottle ${nb.id}. $${BOTTLE_COST}, the Funder will not notice.`);
    }
  } else if (a.type === "reserve" && b) {
    b.reserve = !b.reserve;
    say(s, `Bottle ${b.id}: sepia flies ${b.reserve ? "reserved" : "released"}.`);
  } else if (a.type === "coffee" && blocked(s) && needs(COFFEE_COST)) {
    s.funds -= COFFEE_COST;
    s.coffee = true;
    say(s, "Coffee delivered. The Lazy Co-Worker leaves. Rack is free.");
  } else if (a.type === "courier") courier(s, rnd, true);
  return s;
}
