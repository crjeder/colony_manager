// Plays the T_min plan from LEVELS.md with a bot on many seeds: every level must be winnable.
// node test/balance.test.js [seeds] [level]: with a level, prints the log of its first lost game.
import assert from "node:assert";
import { newLevel, tick, act, inBox, knownG, weaned, curGoal, sp, adults, flyCount, occupied, freeSlots, eligibleCount } from "../src/sim.js";

const N = Number(process.argv[2] || 40), TRACE = Number(process.argv[3] || 0);
const A = (s, type, o = {}) => act(s, { type, ...o });
const is = (a, l, v) => knownG(a.know[l]) === v;
const ids = (list) => ({ ids: list.map((a) => a.id) });

function chores(s) {
  for (const m of s.memos.filter((x) => !x.done)) {
    if (m.kind === "flood" && freeSlots(s).filter((f) => f.rack !== 1).length < 6) s = A(s, "buyRack");
    s = A(s, "memo", { id: m.id, choice: m.kind === "paper" || m.kind === "disease" ? 1 : 0 });
  }
  for (const m of s.mail.filter((x) => !x.answered)) s = A(s, "reply", { id: m.id });
  if (s.block) s = A(s, "coffee");
  for (const b of s.boxes) if (sp(s).cohort ? b.food <= 2 && flyCount(b) : b.food <= 1 || b.clean < 50) s = A(A(s, "feed", { box: b.id }), "clean", { box: b.id });
  return s;
}
function newCage(s) {
  if (!freeSlots(s).length) s = A(s, "buyRack");
  const f = freeSlots(s)[0];
  if (!f) return [s, null];
  s = A(s, "buyBox", f);
  const b = s.boxes.find((x) => x.rack === f.rack && x.slot === f.slot);
  if (b && s.level >= 5) s = A(s, "enrich", { box: b.id });
  return [s, b];
}
// Junk goes to surplus at weaning, wanted pups to single-sex cages at the end of the 3 days of grace.
function wean(s, keep) {
  const S = sp(s), pups = s.animals.filter((a) => a.born >= 0 && weaned(s, a) && a.nest !== null);
  s = A(s, "surplus", ids(pups.filter((a) => !keep(a))));
  for (const p of pups.filter(keep)) if (s.day >= p.born + S.wean + 2) {
    let b = s.boxes.find((x) => adults(s, x.id) < S.cap && inBox(s, x.id).every((a) => a.sex === p.sex && a.born >= 0));
    if (!b) [s, b] = newCage(s);
    if (b) s = A(s, "move", { ...ids([p]), to: b.id });
  }
  return s;
}
function pair(s, m, fs) {
  let b = s.boxes.find((x) => !inBox(s, x.id).length);
  if (!b) [s, b] = newCage(s);
  return A(s, "move", { ...ids([m, ...fs].filter(Boolean)), to: b.id });
}
const old = (s, sex) => s.animals.filter((a) => a.sex === sex && a.born < 0);

const BOTS = {
  1(s) {
    if (s.day === 0) s = A(s, "split", { box: 1 });
    const g = curGoal(s)?.id;
    if (g === "G1.2" && eligibleCount(s) < 100 && !s.orders.length) s = A(A(s, "buy", { item: "catalog" }), "order", { item: "wild", n: 100, box: s.boxes[0].id });
    if (g === "G1.3") {
      const b = s.boxes.slice().sort((x, y) => flyCount(y) - flyCount(x))[0];
      if (s.funds > 250 && freeSlots(s).length && flyCount(b) > 8) s = A(s, "split", { box: b.id });
      if (eligibleCount(s) > 60) s = A(s, "courier");
    }
    if (g === "G1.4") {
      const se = s.boxes.filter((b) => b.cohorts.some((c) => c.fl[1] + c.fl[4] + c.fl[2] + c.fl[5]));
      if (s.parcels.length) s = A(s, "empty", { box: s.boxes[0].id });
      else if (se.length === 1) {
        if (s.boxes.every((b) => occupied(s, b))) s = A(s, "empty", { box: s.boxes.find((b) => b !== se[0]).id });
        s = A(s, "split", { box: se[0].id });
      }
    }
    return s;
  },
  2(s) {
    if (s.day === 0) {
      const m = old(s, "m").filter((a) => is(a, "C", 2)), f = old(s, "f");
      s = pair(pair(s, m[0], f.slice(0, 3)), m[1], f.slice(3));
    }
    return wean(s, (a) => a.g.C === 2);
  },
  3(s) {
    if (s.day === 0) s = A(s, "test", ids(s.animals));
    if (s.day === 3) {
      const m = old(s, "m").filter((a) => is(a, "C", 1)), f = old(s, "f").filter((a) => is(a, "C", 1));
      s = pair(pair(s, m[0], f.slice(0, 2)), m[1], f.slice(2));
    }
    return wean(s, (a) => a.g.C === 2);
  },
  4(s) {
    if (s.day === 0) s = A(s, "test", ids(s.animals));
    const byK = (x, y) => x.g.K - y.g.K;
    if (s.day === 3) s = pair(s, old(s, "m").sort(byK)[0], old(s, "f").sort(byK).slice(0, 3));
    s = wean(s, (a) => a.g.K !== 2);
    s = A(s, "test", ids(s.animals.filter((a) => a.born >= 0 && weaned(s, a) && knownG(a.know.K) < 0)));
    s = A(s, "surplus", ids(s.animals.filter((a) => a.born >= 0 && is(a, "K", 1))));
    return A(s, "courier");
  },
  5(s) {
    if (s.day === 0) for (const b of s.boxes) s = A(s, "enrich", { box: b.id });
    const first = curGoal(s)?.id === "G5.1";
    s = A(s, "reserve", ids(s.animals.filter((a) => (first ? a.g.H === 2 && a.g.D === 2 && !a.reserve : a.reserve))));
    return A(wean(s, (a) => a.g.H === 2), "courier");
  },
  6(s) {
    if (s.day === 0) s = A(s, "test", ids(s.animals));
    if (s.day === 3) {
      const ms = old(s, "m").sort((x, y) => y.g.H + y.g.D - x.g.H - x.g.D), het = old(s, "f").filter((a) => a.g.H + a.g.D === 3);
      s = pair(pair(s, ms[0], het.slice(0, 2)), ms[1], het.slice(2));
    }
    return wean(s, (a) => a.g.H === 2 && a.g.D === 2 && a.g.K !== 2);
  },
  7(s) {
    if (s.day === 0) {
      s = A(s, "surplus", ids(s.animals.filter((a) => !a.line)));
      s = A(s, "test", ids(s.animals));
    }
    if (s.day === 3) {
      const m = old(s, "m").sort((x, y) => x.g.K - y.g.K), f = old(s, "f").sort((x, y) => y.g.K - x.g.K);
      s = pair(pair(s, m[0], f.slice(0, 2)), m[1], f.slice(2));
    }
    return A(wean(s, (a) => a.g.K !== 2), "courier");
  },
};

for (let L = TRACE || 1; L <= (TRACE || 7); L++) {
  let win = 0, days = 0;
  for (let seed = 1; seed <= N; seed++) {
    let s = newLevel(L, [0, 10, 33, 44, 61, 77, 100, 100][L], seed * 7919);
    const out = [];
    while (!s.over && s.cleared === null) {
      s = tick(BOTS[L](chores(s)));
      out.push(`d${s.day} $${s.funds | 0} n${s.animals.length} cages${s.boxes.length} ${s.log.slice(-4).join(" / ")}`);
    }
    if (s.cleared !== null) { win++; days += s.day; }
    else if (TRACE) { console.log(out.join("\n")); process.exit(); }
  }
  console.log(`L${L}: ${win}/${N} won, mean day ${(days / win).toFixed(0)}`);
  assert.ok(win >= 0.75 * N, `L${L} is winnable`);
}
console.log("ok");
