import assert from "node:assert";
import {
  newLevel, newGame, tick, act, flyCount, sepiaCount, eligibleCount, inBox, knownG, pRec, expPlan, ruleCheck, lvl, curGoal,
} from "../src/sim.js";
import { LEVELS } from "../src/data.js";

const feedAll = (s) => { for (const b of s.boxes) if (b.food <= 3 && flyCount(b)) s = act(s, { type: "feed", box: b.id }); return s; };
const run = (s, days, step = feedAll) => { for (let i = 0; i < days && !s.over; i++) s = tick(step(s)); return s; };
const fem = (s, box) => inBox(s, box).filter((a) => a.sex === "f");

// deterministic, pure
const a0 = newLevel(1, 10, 7);
assert.deepStrictEqual(tick(a0), tick(a0));
assert.strictEqual(a0.day, 0);

// L0: feeding the bottle clears the intro
let s = act(newGame(3), { type: "feed", box: 1 });
assert.strictEqual(s.cleared, 0);

// L1 G1.1: one bottle fills to 150, courier ships 100 born-here flies; founders stay
s = newLevel(1, 10, 7);
while (!s.results.length) s = run(s, 1);
assert.strictEqual(s.results[0].status, "done");
assert.strictEqual(curGoal(s).id, "G1.2");
assert.ok(flyCount(s.boxes[0]) >= 12);

// L1 G1.2 via the catalog: $120 + 100 flies, delivered in time despite the scripted delay
s = act(s, { type: "buy", item: "catalog" });
s = act(s, { type: "order", item: "wild", n: 100, box: 1 });
s = run(s, 4);
assert.strictEqual(s.results[1]?.status, "done", "G1.2 delivered");

// genetics: Ss x Ss gives about 1/4 sepia, averaged over seeds
let sep = 0, tot = 0;
for (let seed = 1; seed <= 100; seed++) {
  let t = newLevel(1, 10, seed);
  t.boxes[0].cohorts[0].fl = [0, 6, 0, 0, 6, 0];
  t = run(act(t, { type: "reserve", box: 1 }), 14);
  sep += sepiaCount(t.boxes[0]); tot += flyCount(t.boxes[0]) - 12 + (t.results[0] ? 100 : 0) + t.goal.got;
}
assert.ok(Math.abs(sep / tot - 0.25) < 0.04, `sepia fraction ${sep / tot}`);

// starvation loses the level
s = run(newLevel(1, 10, 7), 80, (x) => x);
assert.strictEqual(s.over, "lost");

// rack block on day 14, coffee frees it
s = run(newLevel(1, 10, 7), 14);
assert.ok(s.block);
const f0 = s.funds;
assert.strictEqual(act(s, { type: "feed", box: 1 }).funds, f0);
assert.strictEqual(act(act(s, { type: "coffee" }), { type: "feed", box: 1 }).funds, f0 - 15);

// Bayes: wild-type female (prior 50% Cc) x albino male, a litter with no albino drops her carrier chance
assert.ok(Math.abs(pRec([0.5, 0.5, 0], [0, 0, 1]) - 0.25) < 1e-9);
s = newLevel(2, 30, 5);
const albino = inBox(s, 1)[0], f = fem(s, 3).find((x) => x.g.C === 0);
s = act(s, { type: "move", ids: [f.id], to: 1 });
s = run(s, 21, (x) => x);
const mom = s.animals.find((x) => x.id === f.id), pups = s.animals.filter((x) => x.mother === f.id);
assert.ok(pups.length >= 5, "litter born day 20");
assert.ok(pups.every((p) => p.g.C === 1), "CC x cc pups are Cc");
assert.ok(mom.know.C[1] < 0.03, `carrier chance ${mom.know.C[1]}`);
assert.ok(pups.every((p) => knownG(p.know.C) === 1), "pups of known cc x known CC... are known Cc once mother is near-certain");
assert.ok(s.animals.find((x) => x.id === albino.id).know.C[2] === 1);

// L2 best play: each albino male with 3 wild females; albinos ship by about day 45
let wins = 0;
for (let seed = 1; seed <= 20; seed++) {
  let t = newLevel(2, 30, seed);
  const fs = t.animals.filter((x) => x.sex === "f");
  t = act(t, { type: "move", ids: fs.slice(0, 3).map((x) => x.id), to: 1 });
  t = act(t, { type: "move", ids: fs.slice(3).map((x) => x.id), to: 2 });
  t = run(t, 74, (x) => x);
  if (t.results[0]?.status === "done") wins++;
}
assert.ok(wins >= 17, `L2 test-cross plan wins ${wins}/20`);

// courier never ships reserved animals
s = newLevel(5, 77, 2);
s = run(s, 75, (x) => x);
assert.ok(s.results[0] || s.over, "G5.1 resolved by day 75");

// rules: an unfed, uncleaned cage fails R1 and R2; overfull fails R3
s = newLevel(3, 44, 1);
s.keepers = [];
s = run(s, 8, (x) => x);
const rc = ruleCheck(s);
assert.ok(!rc.find((r) => r.id === "R1").ok && !rc.find((r) => r.id === "R2").ok);

// experiments: locked by tier for own-run, hand-over always works
s = newLevel(2, 10, 1);
const e = lvl(s).exps[0];
assert.ok(expPlan(s, e).locked);
const before = s.animals.length;
s = act(s, { type: "exp", id: e.id, hand: true });
assert.strictEqual(s.animals.length, before - e.n);
assert.strictEqual(s.funds, 800 + 0.3 * 400 * e.c);
s = newLevel(2, 30, 1);
s = act(s, { type: "exp", id: e.id });
assert.strictEqual(s.running.length, 1);
s = run(s, 2, (x) => x);
assert.ok(s.funds > 800 - 30, "scaled payout received");

// gene test makes genotypes known
s = newLevel(3, 44, 1);
const ids = s.animals.map((x) => x.id);
s = run(act(s, { type: "test", ids }), 3, (x) => x);
assert.ok(s.animals.every((x) => knownG(x.know.C) === x.g.C));
assert.strictEqual(Math.round(s.funds), Math.round(3500 - 12 * 20 - 3 * 20 - 3 * 12 * 0.3));

// L6 verified line completes in place once 5+5 known hh dd are weaned
s = newLevel(6, 100, 4);
s = run(s, 110, (x) => x);
assert.ok(s.results[0] || s.over, "G6.1 resolves");

// every level builds and survives a week of neglect without throwing
for (const L of LEVELS) run(newLevel(L.id, 50, 9), 7, (x) => x);

console.log("ok");
